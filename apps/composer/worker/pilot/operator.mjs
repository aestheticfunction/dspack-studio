/**
 * The operator's acts, over HTTP (apps/composer/scripts/pilot-operator.mjs is their client). The caller has already
 * been verified as the one operator this deployment names. A custom header and a JSON body are required, which no other
 * site's page can send, so a link or a form cannot act for them.
 */
import { isOperator } from "./access.mjs";
import { json } from "../propose.mjs";

const MAX_BODY = 4 * 1024 * 1024;
const text = (value, max) => (typeof value === "string" && value.length > 0 && value.length <= max ? value : undefined);
const number = (value) => (typeof value === "number" && Number.isFinite(value) ? value : undefined);
const email = (value) => (text(value, 254)?.includes("@") ? value.trim().toLowerCase() : undefined);

/** One row of the gateway's log, less everything that is not needed; undefined when it cannot be read. */
function entryOf(row) {
  const id = typeof row?.id === "string" && /^\S{1,100}$/.test(row.id) ? row.id : undefined;
  const at = Date.parse(row?.at);
  if (!id || !Number.isFinite(at)) return undefined;
  return { id, at, model: text(row.model, 100), status: number(row.status) ?? 0, cost: number(row.cost), call: text(row.call, 100) };
}

/** `version` is what the Worker's own version says; the ledger answers for its own. */
export async function operatorAct(request, env, act, ledger, version) {
  if (request.method !== "POST" || request.headers.get("x-composer-pilot") !== "operator" || !/^application\/json\s*(;|$)/i.test(request.headers.get("content-type") ?? "")) {
    return json(400, { error: "invalid-request", message: "Use the operator's script." });
  }
  let body;
  try {
    const raw = await request.text();
    body = raw.length <= MAX_BODY ? JSON.parse(raw) : undefined;
  } catch {
    body = undefined;
  }
  if (typeof body !== "object" || body === null) return json(400, { error: "invalid-request", message: "Expected a JSON object." });

  const answer = async () => {
    switch (act) {
      case "status":
        return { ...(await ledger.status()), worker: { on: version.on, uploaded: version.uploaded === undefined ? null : new Date(version.uploaded).toISOString() } };
      case "open": {
        const who = email(body.email);
        if (!who) return { refused: "invalid-request" };
        return ledger.open({ who, operator: isOperator(who, env), code: text(body.code, 3), purpose: text(body.purpose, 20), minutes: number(body.minutes), limitUsd: body.limitUsd === undefined ? undefined : (number(body.limitUsd) ?? -1) });
      }
      case "close":
        return ledger.close(body.code === undefined ? {} : { code: text(body.code, 3) ?? "" });
      case "revoke":
        return body.email === undefined ? ledger.revoke({ code: text(body.code, 3) }) : email(body.email) ? ledger.revoke({ who: email(body.email) }) : { refused: "invalid-request" };
      case "end":
        return body.confirm === "end the pilot" ? ledger.end() : { refused: "invalid-request" };
      case "reconcile": {
        const entries = Array.isArray(body.entries) ? body.entries.map(entryOf) : [undefined];
        if (entries.includes(undefined)) return { refused: "invalid-request" };
        return ledger.reconcile({ entries, accept: Array.isArray(body.accept) ? body.accept.filter((k) => typeof k === "string") : [] });
      }
      default:
        return undefined;
    }
  };
  const result = await answer();
  if (result === undefined) return json(404, { error: "not-found", message: "No such endpoint." });
  return json(result.refused ? 409 : 200, result);
}
