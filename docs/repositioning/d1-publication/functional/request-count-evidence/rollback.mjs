/**
 * The ledger of the version before the count, then this version deployed over it, then a rollback. The stored tables are
 * read from the disk. The earlier version is its own four files from git, not an imitation.
 */
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { before, harness } from "./before.mjs";
const { ONE, TWO, pilot } = harness;
const p = await pilot({ edits: before });
const tables = () => {
  const file = readdirSync(p.dir, { recursive: true }).find((f) => /PilotLedger.[0-9a-f]{64}\.sqlite$/.test(f));
  const db = new DatabaseSync(join(p.dir, file), { readOnly: true });
  const names = db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE '\\_cf%' ESCAPE '\\' AND name <> 'sqlite_sequence' ORDER BY name").all();
  return Object.fromEntries(names.map(({ name }) => [name, db.prepare(`SELECT * FROM "${name}"`).all()]));
};
const say = (what, value) => console.log(`${what}: ${typeof value === "string" ? value : JSON.stringify(value)}`);
const many = (n, who) => Promise.all(Array.from({ length: n }, () => p.propose(who)));
const seen = async () => (({ on, paused, findings, sessions }) => ({ on, paused, findings, P1: sessions.filter((s) => s.code === "P1").map(({ state, requests, refused }) => ({ state, requests, refused })) }))(await p.status());

console.log("1. The version before the count: a session, spending, and a shutdown on record");
await p.open();
await many(3);
await p.act("close");
await p.act("reconcile", { entries: p.log() });
const was = tables();
say("   tables", Object.keys(was).join(", "));

console.log("2. This version is deployed over it");
await p.restart({}, []);
await p.models();
const is = tables();
say("   tables", Object.keys(is).join(", "));
say("   new", Object.keys(is).filter((t) => !(t in was)).map((t) => `${t} (${is[t].length} rows)`).join(", "));
say("   every earlier table, row for row, is the same", Object.keys(was).every((t) => JSON.stringify(was[t]) === JSON.stringify(is[t])));

console.log("3. A session reaches the stop rule on it");
await p.advance(61_000);
await p.open();
await p.open(TWO);
const here = p.version;
await many(1, TWO);
await many(17, ONE);
await many(2, ONE);
await p.advance(61_000);
await many(1, ONE);
say("   status", await seen());

console.log("4. Back to the version before the count, while it is still on: the worst case, since `close` comes first");
await p.restart({}, before);
say("   a request", (await p.propose()).json.error);
say("   status", await seen());
say("   reconcile, naming it", (await p.act("reconcile", { entries: p.log(), accept: ["stop-rule:P1"] })).json);
say("   a request", (await p.propose()).json.error);

console.log("5. The same rollback in the operator's order: this version, `close`, then the earlier one");
await p.rollback(here);
say("   status", await seen());
await p.act("close");
await p.rollback({ vars: { ...here.vars }, edits: before });
say("   a request", (await p.propose()).json.error);
say("   open", (await p.open()).json);

console.log("6. This version again, uploaded now: the count and the finding are still there, and only the name clears it");
await p.restart({}, []);
say("   status", await seen());
say("   open", (await p.open()).json);
say("   reconcile, naming it", (await p.act("reconcile", { entries: p.log(), accept: ["stop-rule:P1"] })).json);
say("   open", (await p.open()).status);
say("   a request", (await p.propose()).status);
await p.stop();
