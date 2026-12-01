/**
 * PRIV-1 and acceptance criterion 8: no client-controlled value or field name appears in a refusal, a stored record
 * or a log line. A unique marker is put in every client-controlled position the S1b API has; afterwards it must be
 * absent from every response, every log line the Worker and its objects wrote, and every byte the local runtime
 * persisted (both databases, their journals, everything under the state directory).
 *
 * Legitimate submitted content is told apart from echo: a second marker is put in the summary of a definition that
 * is accepted. It is the definition, so it is stored and served back by the definitions read, and nowhere else: not
 * in any other table, response or log line.
 *
 * This is local evidence for the code's own handling. It is not evidence about a production deployment's logs or
 * storage (Cloudflare's own request handling, analytics and account audit are outside it).
 */
import { createRequire } from "node:module";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import sidecar from "@dspack-studio/contracts/astryx.compositions.json";
import { hex, persistedBytes, token } from "./harness";
import { World, type Person, type Tenant } from "./world";

type Json = Record<string, any>;
const { DatabaseSync } = createRequire(import.meta.url)("node:sqlite") as typeof import("node:sqlite");

const ECHO = `cnry${hex(16)}`;
const ECHO_HEX = hex(32);
const LEGIT = `lgit${hex(16)}`;
const markers = [ECHO, ECHO_HEX];

let w: World;
let t: Tenant;
let projectId: string;
let owner: Person;
const responses: Array<{ what: string; text: string }> = [];

const candidate = (definition: Json, extra: Json = {}) => ({ sidecarVersion: "0.2", reference: (sidecar as Json).reference, baseSha256: (sidecar as Json).baseSha256, definition, ...extra });
const packaged = (id: string, version: number) => structuredClone((sidecar as Json).compositions.find((c: Json) => c.id === id && c.version === version));

async function send(what: string, who: Person | null, method: string, path: string, body?: unknown, headers?: Record<string, string>, raw?: string) {
  const r = raw !== undefined ? await w.a.request(method, path, { token: who ? await who.token() : undefined, raw, headers: { "content-type": "application/json", ...headers } }) : await w.call(who, method, path, body, headers);
  responses.push({ what, text: r.text });
  return r;
}

beforeAll(async () => {
  w = await World.create();
  t = await w.tenant("privacy");
  projectId = await t.project("canary");
  owner = await t.person("owner");
  for (const role of ["viewer", "author", "approver"]) await t.grant(projectId, owner, role);
  const sha = (await send("packaged", owner, "POST", t.path(projectId, "candidates/packaged"), { composition: "hotel-results", version: 1 })).json.result.definitionSha256;
  const P = (rest: string) => t.path(projectId, rest);

  // Unknown fields: names and values.
  await send("unknown key", owner, "POST", P("candidates/packaged"), { composition: "hotel-results", version: 1, [ECHO]: 1 });
  await send("unknown value", owner, "POST", P("candidates/packaged"), { composition: "hotel-results", version: 1, extra: ECHO });
  await send("unknown key, tenant route", t.admin, "POST", `/admin/v1/t/${t.tenantId}/projects`, { slug: "fine-slug", [ECHO]: ECHO });
  // Known fields with values the schema refuses.
  await send("slug", t.admin, "POST", `/admin/v1/t/${t.tenantId}/projects`, { slug: `${ECHO}!` });
  await send("email", t.admin, "POST", `/admin/v1/t/${t.tenantId}/people`, { email: ECHO });
  await send("role", t.admin, "PUT", P(`members/${owner.personId}`), { role: ECHO });
  await send("protocol", owner, "POST", P("definitions/hotel-results/1/validations"), { definitionSha256: sha, protocolVersion: ECHO });
  await send("hash", owner, "POST", P("definitions/hotel-results/1/validations"), { definitionSha256: ECHO, protocolVersion: "0.9.1" });
  await send("restated hash", owner, "POST", P("definitions/hotel-results/1/validations"), { definitionSha256: ECHO_HEX + ECHO_HEX, protocolVersion: "0.9.1" });
  await send("reason", owner, "POST", P("definitions/hotel-results/1/withdrawals"), { definitionSha256: sha, reasonCode: ECHO });
  await send("validation id", owner, "POST", P("definitions/hotel-results/1/approvals"), { definitionSha256: sha, protocolVersion: "0.9.1", validationId: ECHO_HEX, expectedGeneration: 0 });
  await send("withdrawal ids", owner, "POST", P("definitions/hotel-results/1/restorations"), { definitionSha256: sha, protocolVersion: "0.9.1", validationId: ECHO_HEX, withdrawalIds: [ECHO_HEX] });
  await send("version", owner, "POST", P("candidates/packaged"), { composition: "hotel-results", version: ECHO });
  await send("packaged composition", owner, "POST", P("candidates/packaged"), { composition: ECHO, version: 1 });
  await send("generation", owner, "POST", P("definitions/hotel-results/1/approvals"), { definitionSha256: sha, protocolVersion: "0.9.1", validationId: ECHO_HEX, expectedGeneration: ECHO });
  await send("schema", owner, "POST", P("candidates/packaged"), undefined, undefined, JSON.stringify({ schema: ECHO, composition: "hotel-results", version: 1 }));
  // The path and the query.
  await send("tenant id", owner, "GET", `/admin/v1/t/${ECHO}/p/${projectId}/definitions`);
  await send("project id", owner, "GET", `/admin/v1/t/${t.tenantId}/p/${ECHO_HEX}/definitions`);
  await send("composition", owner, "POST", P(`definitions/${ECHO}/1/validations`), { definitionSha256: sha, protocolVersion: "0.9.1" });
  await send("person", t.admin, "PUT", P(`members/${ECHO_HEX}`), { role: "viewer" });
  await send("person, revoke", t.admin, "DELETE", P(`members/${ECHO_HEX}/viewer`));
  await send("person, disable", t.admin, "POST", `/admin/v1/t/${t.tenantId}/people/${ECHO_HEX}/disable`);
  await send("query", owner, "GET", P(`definitions?${ECHO}=${ECHO}`));
  await send("audit cursor", owner, "GET", P(`audit?after=${ECHO}`));
  await send("route", owner, "GET", `/admin/v1/${ECHO}`);
  // Headers.
  await send("headers", owner, "GET", P("definitions"), undefined, { "User-Agent": ECHO, "X-Echo": ECHO, Referer: `https://${ECHO}.example/` });
  await send("origin", owner, "POST", P("candidates/packaged"), { composition: "hotel-results", version: 1 }, { Origin: `https://${ECHO}.example` });
  await send("token", null, "GET", P("definitions"), undefined, { "Cf-Access-Jwt-Assertion": ECHO });
  // Verified identities carrying the marker: claims of a person, and a stranger whose subject and email are it.
  const claims: Person = { ...owner, token: () => token(w.keys, { sub: owner.sub, email: owner.email, extra: { name: ECHO, groups: [ECHO] } }) };
  await send("claims", claims, "GET", P("definitions"));
  const stranger: Person = { name: "s", sub: ECHO, email: `${ECHO}@example.test`, personId: "", token: () => token(w.keys, { sub: ECHO, email: `${ECHO}@example.test` }) };
  await send("stranger whoami", stranger, "GET", "/admin/v1/whoami");
  await send("stranger project", stranger, "GET", P("definitions"));
  // Definitions that are refused carry nothing into storage.
  const draft = { ...packaged("project-setup", 1), summary: ECHO };
  await send("draft", owner, "POST", P("candidates"), candidate(draft));
  await send("invalid definition", owner, "POST", P("candidates"), candidate({ ...draft, status: "approved", states: ECHO }));
  await send("conflicting definition", owner, "POST", P("candidates"), candidate({ ...packaged("hotel-results", 1), status: "approved", summary: ECHO }));
  await send("other contract", owner, "POST", P("candidates"), candidate({ ...draft, status: "approved" }, { reference: { name: ECHO } }));

  // Legitimate content: a definition that is accepted, with the second marker in its summary.
  const legit = { ...packaged("conversion-review", 1), status: "approved", summary: `Conversion review ${LEGIT}` };
  const accepted = await send("legit submit", owner, "POST", P("candidates"), candidate(legit));
  expect(accepted.status).toBe(200);
  await send("legit validate", owner, "POST", P("definitions/conversion-review/1/validations"), { definitionSha256: accepted.json.result.definitionSha256, protocolVersion: "1.0" });
  await send("legit read", owner, "GET", P("definitions"));
  await send("legit authority", owner, "GET", P("authority"));
  await send("legit audit", owner, "GET", P("audit"));
  await w.dispose();
});
afterAll(() => w.dispose({ remove: true }));

describe("PRIV-1: the markers", () => {
  // Answered, with the marker ignored: extra claims and headers are not read, a stranger has no tenants, and revoking
  // a role nobody holds changes nothing (and names no one).
  const IGNORED = ["claims", "stranger whoami", "headers", "person, revoke"];

  it("every echo position was refused or ignored, never accepted as data", () => {
    const accepted = responses.filter((r) => r.what !== "packaged" && !r.what.startsWith("legit") && !IGNORED.includes(r.what) && JSON.parse(r.text).ok === true);
    expect(accepted.map((r) => r.what)).toEqual([]);
  });

  it("appear in no response", () => {
    for (const r of responses) for (const m of markers) expect([r.what, r.text.includes(m)]).toEqual([r.what, false]);
  });

  it("appear in no log line", () => {
    expect(w.a.logs.length).toBeGreaterThan(40);
    for (const line of w.a.logs) for (const m of [...markers, LEGIT]) expect(line.includes(m)).toBe(false);
  });

  it("appear in no persisted byte: databases, journals, anything the runtime wrote", () => {
    const files = persistedBytes(`${w.dir}/state`);
    expect(files.some((f) => f.file.includes("/do/"))).toBe(true);
    expect(files.some((f) => f.file.includes("/d1/"))).toBe(true);
    for (const f of files) for (const m of markers) expect([f.file, f.bytes.includes(Buffer.from(m))]).toEqual([f.file, false]);
  });
});

describe("legitimate submitted content is kept where it belongs, and only there", () => {
  it("is stored only in the definition's own text", () => {
    const files = persistedBytes(`${w.dir}/state`).filter((f) => f.file.endsWith(".sqlite"));
    const holders: string[] = [];
    for (const f of files) {
      const db = new DatabaseSync(f.file, { readOnly: true });
      try {
        const tables = db.prepare(`SELECT name FROM sqlite_master WHERE type = 'table'`).all() as Array<{ name: string }>;
        for (const { name } of tables) {
          const rows = db.prepare(`SELECT * FROM "${name}"`).all() as Json[];
          for (const row of rows) for (const [col, v] of Object.entries(row)) if (typeof v === "string" && v.includes(LEGIT)) holders.push(`${f.file.includes("/do/") ? "do" : "d1"}:${name}.${col}`);
        }
      } finally {
        db.close();
      }
    }
    expect([...new Set(holders)]).toEqual(["do:definitions.definition_json"]);
  });

  it("is served back only as the definition", () => {
    const with_ = responses.filter((r) => r.text.includes(LEGIT)).map((r) => r.what);
    expect(with_).toEqual(["legit read"]);
  });
});
