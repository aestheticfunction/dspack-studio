#!/usr/bin/env node
/**
 * The operator's commands for Pilot A (A7, H-6; docs/repositioning/d1-publication/functional/PILOT-A-OPERATIONS.md).
 *
 *   node apps/composer/scripts/pilot-operator.mjs status
 *   ... open --email ADDRESS --code P1 --minutes 90 [--purpose pilot] [--limit-usd 4]
 *   ... close [--code P1]                 one session, or all of them; final
 *   ... revoke --code P1 | --email ADDRESS   that person, for good
 *   ... reconcile [--accept FINDING]...   compares the ledger with the gateway's own log, and clears only what is named
 *   ... end --confirm "end the pilot"     the whole pilot, for good
 *
 * It signs in as the operator with `cloudflared access token`, so the operator's Access sign-in is the only authority it
 * has. `reconcile` also reads the pilot gateway's log, with CLOUDFLARE_API_TOKEN (AI Gateway: Read) and
 * CLOUDFLARE_ACCOUNT_ID. Nothing is written to a file, and no address, prompt or answer is printed: a row of the log is
 * reduced to its id, time, model, status, cost and call before it is sent.
 */
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { GATEWAYS, PILOT_HOST } from "../worker/pilot/config.mjs";

const BASE = `https://${PILOT_HOST}`;
const API = "https://api.cloudflare.com/client/v4";
const PER_PAGE = 50;
const ACTS = ["status", "open", "close", "revoke", "reconcile", "end"];

const signIn = () => execFileSync("cloudflared", ["access", "token", `-app=${BASE}`], { encoding: "utf8" }).trim();

/** One row of the gateway's log, less what is not needed. The gateway gives the metadata back as text or as an object. */
export function rowOf(row) {
  let metadata = row.metadata;
  try {
    if (typeof metadata === "string") metadata = JSON.parse(metadata);
  } catch {
    metadata = undefined;
  }
  const call = metadata?.call;
  return { id: row.id, at: row.created_at, model: row.model, status: row.status_code, ...(typeof row.cost === "number" ? { cost: row.cost } : {}), ...(typeof call === "string" ? { call } : {}) };
}

/** Every row of the pilot gateway's log since `since`, newest first, or an error: part of a log reconciles nothing. */
export async function gatewayLog({ fetchImpl = fetch, token, accountId, since }) {
  if (!token || !accountId) throw new Error("set CLOUDFLARE_API_TOKEN (AI Gateway: Read) and CLOUDFLARE_ACCOUNT_ID to read the gateway's log");
  const rows = new Map();
  for (let page = 1; ; page++) {
    const res = await fetchImpl(`${API}/accounts/${accountId}/ai-gateway/gateways/${GATEWAYS[0]}/logs?per_page=${PER_PAGE}&page=${page}&order_by=created_at&order_by_direction=desc`, { headers: { authorization: `Bearer ${token}` } });
    const body = await res.json().catch(() => null);
    if (!res.ok || !body?.success || !Array.isArray(body.result)) throw new Error(`the gateway's log could not be read (${res.status}); nothing was reconciled`);
    if (body.result.some((row) => !Number.isFinite(Date.parse(row.created_at)))) throw new Error("the gateway's log holds a row whose time cannot be read; nothing was reconciled");
    for (const row of body.result) if (Date.parse(row.created_at) >= since) rows.set(row.id, rowOf(row));
    if (body.result.length < PER_PAGE || body.result.some((row) => Date.parse(row.created_at) < since)) return [...rows.values()];
  }
}

export async function run(argv, { env = process.env, fetchImpl = fetch, accessToken = signIn, log = console.log } = {}) {
  const [act, ...rest] = argv;
  if (!ACTS.includes(act)) throw new Error(`one of: ${ACTS.join(", ")}`);
  const text = { type: "string" };
  const { values } = parseArgs({ args: rest, options: { email: text, code: text, purpose: text, minutes: text, "limit-usd": text, confirm: text, accept: { type: "string", multiple: true } } });
  const token = accessToken();
  const ask = async (name, body) => {
    const res = await fetchImpl(`${BASE}/api/pilot/${name}`, { method: "POST", redirect: "manual", headers: { "content-type": "application/json", "x-composer-pilot": "operator", "cf-access-token": token }, body: JSON.stringify(body) });
    const answer = await res.json().catch(() => null);
    if (res.ok && answer) return answer;
    throw new Error(`${name} was refused: ${answer?.refused ?? answer?.error ?? `${res.status}, and no answer from the pilot's Worker`}`);
  };
  const body = {
    status: {},
    open: { email: values.email, code: values.code, purpose: values.purpose ?? "pilot", minutes: Number(values.minutes), ...(values["limit-usd"] === undefined ? {} : { limitUsd: Number(values["limit-usd"]) }) },
    close: values.code === undefined ? {} : { code: values.code },
    revoke: values.email === undefined ? { code: values.code } : { email: values.email },
    end: { confirm: values.confirm },
  }[act];
  if (act !== "reconcile") {
    const answer = await ask(act, body);
    log(JSON.stringify(answer, null, 2));
    return 0;
  }
  const { logsSince } = await ask("status", {});
  const entries = await gatewayLog({ fetchImpl, token: env.CLOUDFLARE_API_TOKEN, accountId: env.CLOUDFLARE_ACCOUNT_ID, since: logsSince });
  const answer = await ask("reconcile", { entries, accept: values.accept ?? [] });
  log(JSON.stringify(answer, null, 2));
  if (answer.findings.length > 0) log("Nobody can generate until each finding is explained. Record why, then name it: reconcile --accept <finding>");
  return answer.paused ? 1 : 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  run(process.argv.slice(2)).then(
    (code) => process.exit(code),
    (error) => {
      console.error(`pilot-operator: ${error instanceof Error ? error.message : String(error)}`);
      process.exit(2);
    },
  );
}
