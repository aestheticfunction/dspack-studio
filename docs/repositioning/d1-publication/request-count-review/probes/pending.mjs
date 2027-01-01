/**
 * Priority 4: the table of requests under way (`unanswered`): what one row is, when it goes, what one transaction holds,
 * telling twice, naming twice, an interruption, and what is stored. The shipped code, unmodified.
 */
import { pilot, recorder, gate, all, until, P1, P2, OP, BODY, PROSE, good, ITS_TIME } from "./harness.mjs";
const r = recorder("the table of requests under way");
let p;
const errors = (rs) => rs.map((x) => x.json?.error ?? x.status);
const breakWrite = (name, sql) => p.sql(`CREATE TRIGGER probe_${name} ${sql}`);

r.section("1. One row for each request under way, and none after any kind of answer");
p = await pilot(); await p.open(); await p.open(P2);
let release = gate(p);
const one = p.propose();
await until(() => p.provider.calls.length === 1);
let rows = await p.table("unanswered");
r.is("a row: an id, the session, and by when it must be counted; nothing else", [rows.length, Object.keys(rows[0]).sort(), rows[0].session], [1, ["due", "id", "session"], 1]);
r.check("due two minutes after it was asked (two calls of 45 s and 30 s)", Math.abs(rows[0].due - p.now() - ITS_TIME) < 5000, rows[0].due - p.now());
release(); await one;
const kinds = [];
p.provider.reply = () => PROSE; kinds.push((await p.propose()).json.error);
p.provider.reply = () => ({ result: good({ stop_reason: "refusal", content: [] }) }); kinds.push((await p.propose()).json.error);
p.provider.reply = () => ({ result: good() });
kinds.push((await p.propose(P1, "a", { ...BODY, messages: [] })).json.error);
await all(14, () => p.propose(P2));
kinds.push((await p.propose()).json.error);
await p.advance(61_000);
p.provider.reply = () => ({ reject: { message: "Too Many Requests", status: 429 } }); kinds.push((await p.propose()).json.error);
p.provider.reply = () => ({ result: good() });
kinds.push((await p.propose()).json.error);
r.is("unusable, declined, malformed, over the limit, busy, paused", kinds, ["provider-unavailable", "declined", "invalid-request", "rate-limited", "busy", "paused"]);
r.is("no row is left", (await p.table("unanswered")).length, 0);
r.is("the ids only go up, and none is used twice", (await p.sql("SELECT seq FROM sqlite_sequence WHERE name = 'unanswered'"))[0].seq, 20);
await p.stop();

r.section("2. A benchmark on a slower model gets that model's time");
p = await pilot({ vars: { HOSTED_MODEL: "anthropic/claude-haiku-5.5" } }); await p.open(OP, { purpose: "benchmark-a" });
release = gate(p, () => ({ result: good({ model: "claude-haiku-5-5" }) }));
const slow = p.propose(OP);
await until(() => p.provider.calls.length === 1);
rows = await p.table("unanswered");
r.check("two calls of 90 s and 30 s", Math.abs(rows[0].due - p.now() - 210_000) < 5000, rows[0].due - p.now());
release(); await slow;
await p.stop();

r.section("3. One transaction: the row goes only if the count and its finding are written");
p = await pilot(); await p.open(); await p.open(P2);
await all(1, () => p.propose(P2)); await all(17, () => p.propose()); await all(2, () => p.propose());
r.is("nineteen, two refused", await p.count(), [19, 2, false, 0]);
await p.advance(61_000);
await breakWrite("stop", "BEFORE INSERT ON findings WHEN NEW.key LIKE 'stop-rule:%' BEGIN SELECT RAISE(ABORT, 'probe'); END");
r.is("the twentieth is answered", (await p.propose()).status, 200);
r.is("the count that met the rule is not kept without its finding: nineteen still, the request uncounted, and paused for that", [await p.count(), await p.state(), (await p.table("counts")).filter((c) => c.session === 1).map((c) => c.met)], [[19, 2, false, 1], { paused: true, findings: ["uncounted:P1"] }, [0]]);
await p.sql("DROP TRIGGER probe_stop");
r.is("named: the lost one is taken as refused, which meets the rule; that is the next finding", [(await p.reconcile("uncounted:P1")).json.findings, await p.count()], [["stop-rule:P1"], [20, 3, true, 0]]);
r.note("19 + the lost one, taken as refused = 20 requests, 3 refused");
await p.stop();

r.section("4. Reconciliation is one transaction too: a count that cannot be cleared undoes the money of that same call");
p = await pilot(); await p.open();
await p.propose();
await breakWrite("c", "BEFORE INSERT ON counts BEGIN SELECT RAISE(ABORT, 'probe'); END");
await p.propose();
r.is("two calls not yet compared with the gateway's log", (await p.status()).unchecked, 2);
const failed = await p.reconcile("uncounted:P1");
r.check("naming the finding on a ledger that cannot count: an error", failed.status >= 500, failed.status);
r.is("and nothing of that call was kept, the money included", [(await p.status()).unchecked, (await p.state()).findings], [2, ["uncounted:P1"]]);
r.is("without the name, the money is reconciled", [(await p.reconcile()).json.matched, (await p.status()).unchecked], [2, 0]);
await p.stop();

r.section("5. Named twice, told twice");
p = await pilot(); await p.open();
await p.faults("b", { answered: { mode: "unreached", times: 1 } });
await p.propose(P1, "b");
await p.advance(ITS_TIME + 1000);
const early = (await p.reconcile("uncounted:P1")).json;
r.is("named before the ledger has looked: this reconciliation is what finds it, and a name given in advance clears nothing", [early.findings, early.paused, await p.count()], [["uncounted:P1"], true, [0, 0, false, 1]]);
r.is("named once it stands", [(await p.reconcile("uncounted:P1")).json.paused, await p.count()], [false, [1, 1, false, 0]]);
r.is("named again: nothing more", [(await p.reconcile("uncounted:P1")).json.paused, await p.count()], [false, [1, 1, false, 0]]);
r.is("the instance tells at last what was already taken as lost: nothing more", [(await p.propose(P1, "b")).status, await p.count()], [200, [2, 1, false, 0]]);
await p.stop();

r.section("6. The ledger's instance is ended in memory while requests are under way");
p = await pilot(); await p.open();
release = gate(p);
const sent = all(3, (i) => p.propose(P1, i % 2 ? "a" : "b"));
await until(() => p.provider.calls.length === 3);
await p.evict();
release();
r.is("all three are answered", errors(await sent), [200, 200, 200]);
r.is("and counted, from what was stored", [await p.count(), (await p.table("unanswered")).length, await p.state()], [[3, 0, false, 0], 0, { paused: false, findings: [] }]);
await p.stop();

r.section("7. What is stored for the count");
p = await pilot(); await p.open(); await p.open(P2);
release = gate(p);
const marked = p.propose(P1, "a", { ...BODY, system: "MARK-SYSTEM", messages: [{ role: "user", content: "MARK-PROMPT" }] });
await until(() => p.provider.calls.length === 1);
const during = JSON.stringify([await p.table("counts"), await p.table("unanswered"), await p.table("findings"), await p.table("acts")]);
release(); await marked;
await all(18, () => p.propose(P2)); await all(3, () => p.propose(P2));
await p.reconcile("stop-rule:P2");
const everything = JSON.stringify(await Promise.all(["counts", "unanswered", "findings", "acts", "calls", "sessions", "people", "facts"].map((t) => p.table(t))));
r.check("while a request is under way and after: no address, no prompt, no answer", ["MARK-", "review.test", "p1@", "a form", "component"].every((m) => !during.includes(m) && !everything.includes(m)), [during.length, everything.length]);
r.is("a count is five whole numbers", await p.table("counts"), [{ session: 1, requests: 1, refused: 0, paused: 0, met: 0 }]);
r.is("what the operator's act keeps of a cleared count", JSON.parse((await p.table("acts")).filter((a) => a.act === "accept")[0].detail), { finding: "stop-rule", code: "P2", counts: [{ session: 2, requests: 21, refused: 4 }] });
r.note("P2: 17 made and 4 over the limit, the marked request having used one of the minute's eighteen calls");
await p.stop();
r.done();
