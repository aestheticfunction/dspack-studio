/**
 * Priorities 2, 4 and 6: deployment over the earlier ledger, rollback to the version before the count, and instances of
 * different versions at once. The earlier version is its own files at 725d84a6, bundled from a checkout of that commit;
 * the candidate is the shipped code, unmodified.
 */
import { pilot, recorder, all, BASE, CAND, P1, P2, ITS_TIME } from "./harness.mjs";
const r = recorder("the version before the count (725d84a6) and the candidate (03b52857) over one ledger");
let p;
const errors = (rs) => rs.map((x) => x.json?.error ?? x.status);
const OLD = { a: BASE, b: BASE };
const NEW = { a: CAND, b: CAND };
const names = async () => (await p.sql("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE '\\_%' ESCAPE '\\' AND name <> 'sqlite_sequence' ORDER BY name")).map((x) => x.name);
const dump = async () => Object.fromEntries(await Promise.all((await names()).map(async (t) => [t, JSON.stringify(await p.table(t))])));
const triggers = async () => (await p.sql("SELECT name FROM sqlite_master WHERE type = 'trigger' ORDER BY name")).map((x) => x.name);

r.section("1. The candidate deployed over the earlier version's ledger");
p = await pilot(OLD); await p.open(); await p.open(P2);
await all(3, () => p.propose()); await p.propose(P2);
p.provider.reply = () => ({ reject: { message: "connection reset" } });
await p.propose(P2);
const closed = (await p.act("close")).json;
const was = await dump();
const wasTriggers = await triggers();
const wasStatus = await p.status();
r.is("the earlier version's tables", Object.keys(was), ["acts", "calls", "facts", "findings", "people", "sessions"]);
r.is("its status has no count", "requests" in wasStatus.sessions[0], false);
await p.deploy({ HOSTED_AI: "off", HOSTED_AI_UNTIL: "" }, NEW);
const is = await dump();
const isStatus = await p.status();
r.is("the candidate's tables", Object.keys(is), ["acts", "calls", "counts", "facts", "findings", "people", "sessions", "unanswered"]);
r.is("the two new ones are empty", [is.counts, is.unanswered], ["[]", "[]"]);
r.is("every earlier table is the same, row for row", Object.keys(was).filter((t) => was[t] !== is[t]), []);
r.is("no trigger added or removed", await triggers(), wasTriggers);
const money = ({ shutdown, findings, unclear, unchecked, spent, revoked, sessions }) => JSON.stringify({ shutdown, findings, unclear, unchecked, spent, revoked, sessions: sessions.map(({ requests: _a, refused: _b, stopRule: _c, uncounted: _d, ...s }) => s) });
r.is("the shutdown, the sessions, the unclear call and what was spent read the same", money(isStatus) === money(wasStatus), true);
r.is("the shutdown on record", isStatus.shutdown, closed.shutdown);
r.is("each session shows its count, at zero", isStatus.sessions.map((s) => [s.requests, s.refused, s.stopRule, s.uncounted]), [[0, 0, false, 0], [0, 0, false, 0]]);
await p.stop();

r.section("2. Back to the version before the count while a stop-rule finding stands (the worst case: still on)");
p = await pilot(NEW); await p.open(); await p.open(P2);
const here = p.version;
await all(18, () => p.propose()); await all(2, () => p.propose());
r.is("the rule is met", await p.state(), { paused: true, findings: ["stop-rule:P1"] });
await p.advance(61_000);
await p.deploy({}, OLD);
let calls = p.provider.calls.length;
r.is("the earlier version refuses both people", errors([await p.propose(), await p.propose(P2, "b")]), ["paused", "paused"]);
let st = await p.status();
r.is("its status says paused, and lists the finding it does not know", [st.paused, st.findings], [true, ["stop-rule:P1"]]);
let rec = (await p.reconcile("stop-rule:P1")).json;
r.is("its reconciliation cannot clear it, though its money is reconciled", [rec.matched, rec.findings, rec.paused], [18, ["stop-rule:P1"], true]);
r.is("still refused, no session opens, and no call was made", [(await p.propose()).json.error, (await p.act("close", { code: "P1" })).status, (await p.open()).json, p.provider.calls.length], ["paused", 200, { refused: "paused" }, calls]);
r.is("the counts it cannot see are untouched", (await p.table("counts")).map((c) => [c.session, c.requests, c.refused, c.met]), [[1, 20, 2, 1]]);
await p.deploy({}, NEW);
r.is("the candidate again: the count and the finding as they were; only the name clears it", [await p.count(), (await p.reconcile()).json.paused, (await p.reconcile("stop-rule:P1")).json.paused], [[20, 2, true, 0], true, false]);
await p.stop();

r.section("3. The same in the operator's order: close, then the earlier version");
p = await pilot(NEW); await p.open();
const on = p.version;
await all(18, () => p.propose()); await all(2, () => p.propose());
await p.act("close");
await p.rollback({ vars: on.vars, code: { ...on.code, ...OLD } });
r.is("the earlier version, as it was uploaded: it is shut down, and the finding stands beside that", [(await p.propose()).json.error, (await p.open()).json, (await p.status()).findings], ["session-closed", { refused: "shut-down" }, ["stop-rule:P1"]]);
await p.deploy({}, OLD);
r.is("the earlier version uploaded anew and on: no session opens while the finding stands", (await p.open()).json, { refused: "paused" });
await p.stop();

r.section("4. A lost count that the ledger has not found yet, and then a rollback");
p = await pilot(NEW); await p.open(); await p.open(P2);
await p.faults("b", { answered: { mode: "unreached", times: -1 } });
await p.propose(P1, "b");
r.is("written down, not yet due", [(await p.table("unanswered")).length, await p.state()], [1, { paused: false, findings: [] }]);
await p.deploy({}, OLD);
await p.advance(ITS_TIME + 60_000);
r.is("the earlier version does not look for it: it generates, and says nothing", [(await p.propose()).status, (await p.propose(P2, "b")).status, (await p.status()).paused, (await p.status()).findings], [200, 200, false, []]);
r.is("it counts nothing, and leaves the row where it is", [(await p.table("counts")).length, (await p.table("unanswered")).length], [0, 1]);
await p.deploy({}, NEW);
r.is("the candidate again: found at its first look, and paused until named", [await p.state(), (await p.propose()).json.error], [{ paused: true, findings: ["uncounted:P1"] }, "paused"]);
r.note("the earlier version counts nothing in any case (the tally sheet is then in use); the lost count is not forgotten, only not looked at");
await p.stop();

r.section("5. A lost-count finding standing at the rollback");
p = await pilot(NEW); await p.open();
await p.faults("b", { answered: { mode: "unreached", times: -1 } });
await p.propose(P1, "b");
await p.advance(ITS_TIME + 1000);
r.is("found", await p.state(), { paused: true, findings: ["uncounted:P1"] });
await p.deploy({}, OLD);
r.is("the earlier version is paused by it and cannot clear it", [(await p.propose()).json.error, (await p.reconcile("uncounted:P1")).json.findings, (await p.propose()).json.error], ["paused", ["uncounted:P1"], "paused"]);
await p.stop();

r.section("6. Instances of different versions at once (a deployment in progress)");
// The ledger is the candidate's; instance b is still the earlier Worker.
p = await pilot({ a: CAND, b: BASE }); await p.open();
r.is("an earlier Worker in front of the candidate's ledger: it generates", (await p.propose(P1, "b")).status, 200);
r.is("without writing the request down or counting it", [await p.seen("b"), await p.count(), (await p.table("unanswered")).length], [["may", "reserve", "settle"], [0, 0, false, 0], 0]);
r.is("the candidate's instance beside it counts", [(await p.propose(P1, "a")).status, await p.count()], [200, [1, 0, false, 0]]);
r.note("this needs an earlier-version instance that still counts as on. The next check shows what `close` before a deployment does to it");
await p.stop();
p = await pilot({ a: CAND, b: BASE }); await p.open();
const before = p.version.vars.CF_VERSION_METADATA;
await p.act("close");
await p.advance(5_000);
// The candidate is uploaded after the shutdown and turned on; instance b keeps the upload time it had before it.
await p.deploy({}, { a: CAND, b: BASE, varsB: { CF_VERSION_METADATA: before } });
r.is("a session opens on the new version", (await p.open()).json.opened, "P1");
calls = p.provider.calls.length;
r.is("the earlier instance, uploaded before the shutdown, cannot generate", [(await p.propose(P1, "b")).status >= 400, p.provider.calls.length], [true, calls]);
r.note(`it answered: ${JSON.stringify((await p.propose(P1, "b")).json?.error)}; seeing it ends the open session, as a version that does not count always did`);
await p.stop();
// The other way round: the candidate's Worker in front of the earlier ledger.
p = await pilot({ a: BASE, b: CAND }); await p.open();
const res = await p.propose(P1, "b");
r.check("the candidate's Worker in front of the earlier ledger: an error, and nothing is sent", res.status >= 500 && p.provider.calls.length === 0, [res.status, res.threw ?? res.json?.error, p.provider.calls.length]);
r.is("the earlier instance beside it still works as before", [(await p.propose(P1, "a")).status, p.provider.calls.length], [200, 1]);
await p.stop();
r.done();
