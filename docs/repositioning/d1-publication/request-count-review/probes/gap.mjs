/**
 * Priority 2: a count that is lost, and how long the ledger takes to know. Two instances of the shipped Worker, "a" and
 * "b", and one ledger. The fault is outside the shipped code: instance b's call `answered` does not reach the ledger.
 */
import { pilot, recorder, gate, all, until, P1, P2, P3, OP, BODY, good, GOOD_USD, ITS_TIME } from "./harness.mjs";
const r = recorder("a lost count across two instances of the Worker: what passes before the ledger knows");
let p;
const errors = (rs) => rs.map((x) => x.json?.error ?? x.status);
const strip = ({ status, json }) => [status, json && { ...json, calls: json.calls.map(({ durationMs: _d, ...c }) => c) }];
const LOST = { answered: { mode: "unreached", times: -1 } };

r.section("1. Instance b cannot tell the ledger: the answer, and what each instance does next");
p = await pilot(); await p.open(); await p.open(P2);
const normal = strip(await p.propose(P1, "b"));
await p.seen("b");
await p.faults("b", LOST);
const t0 = p.now();
r.is("the person's answer is the same, byte for byte but for its duration", strip(await p.propose(P1, "b")), normal);
r.is("b asked, reserved, settled, and failed to tell", await p.seen("b"), ["may", "asked", "reserve", "settle", "answered"]);
let rows = await p.table("unanswered");
r.check("the ledger still holds it as under way, due two minutes after it was asked", rows.length === 1 && rows[0].due - t0 >= ITS_TIME && rows[0].due - t0 < ITS_TIME + 3000, rows.map((x) => x.due - t0));
r.is("the ledger knows nothing yet", [await p.state(), await p.count()], [{ paused: false, findings: [] }, [1, 0, false, 0]]);
let calls = p.provider.calls.length;
r.is("b refuses both people at once", errors([await p.propose(P1, "b"), await p.propose(P2, "b"), await p.propose(P1, "b")]), ["paused", "paused", "paused"]);
r.is("b tried to tell again each time, and asked the ledger nothing else", await p.seen("b"), ["answered", "answered", "answered"]);
r.is("no call was made for them, and they are not counted", [p.provider.calls.length, await p.count(), await p.count("P2")], [calls, [1, 0, false, 0], [0, 0, false, 0]]);
r.is("THE GAP: through instance a, both people still generate", errors([await p.propose(P1, "a"), await p.propose(P2, "a")]), [200, 200]);
r.is("their requests are written down and counted", [await p.count(), await p.count("P2")], [[2, 0, false, 0], [1, 0, false, 0]]);
await p.advance(rows[0].due - p.now() - 1500);
r.is("1.5 s before its time: still generating through a", [(await p.propose(P2, "a")).status, (await p.state()).paused], [200, false]);
await p.advance(rows[0].due - p.now() + 1);
r.is("at its time, with no help from b: refused through a, for everyone", errors([await p.propose(P2, "a"), await p.propose(P1, "a")]), ["paused", "paused"]);
r.is("the operator sees why", [await p.state(), (await p.count())[3]], [{ paused: true, findings: ["uncounted:P1"] }, 1]);
r.is("naming it counts the lost one as one more request, refused", [(await p.reconcile("uncounted:P1")).json.paused, await p.count()], [false, [4, 2, false, 0]]);
r.note("P1: two made, the press at the pause, and the lost one taken as refused = 4 requests, 2 refused");
r.is("b still cannot tell, and still refuses; a goes on", errors([await p.propose(P1, "b"), await p.propose(P1, "a")]), ["paused", 200]);
await p.faults("b", {});
r.is("once b reaches the ledger again, it goes on by itself; the late word counts nothing twice", [(await p.propose(P1, "b")).status, await p.count()], [200, [6, 2, false, 0]]);
await p.stop();

r.section("2. The most that can start in the gap, under the 18 calls a minute");
p = await pilot(); await p.open(); await p.open(P2); await p.open(P3);
await p.faults("b", LOST);
const start = p.now();
await p.propose(P1, "b");
const due = (await p.table("unanswered"))[0].due;
let ok = 0;
const send = async (n, who) => { for (const x of await all(n, () => p.propose(who, "a"))) if (x.status === 200) ok += 1; };
await send(17, P2);
r.is("the minute's limit holds in the gap: an eighteenth after the lost one is refused", errors([await p.propose(P3, "a")]), ["rate-limited"]);
await p.advance(61_000);
await send(18, P3);
r.is("and again in the second minute", errors([await p.propose(P2, "a")]), ["rate-limited"]);
await p.advance(due - p.now() - 500);
r.is("half a second before the lost request's time: the limit, not yet the pause", errors([await p.propose(P2, "a")]), ["rate-limited"]);
await p.advance(501);
r.is("at its time: paused", errors([await p.propose(P2, "a")]), ["paused"]);
const st = await p.status();
r.is("calls started from the lost request to the pause, its own included", [p.provider.calls.length, ok], [36, 35]);
r.is("every one of them reserved and settled at its cost; nothing unclear", [Math.round(st.spent.pilot.totalUsd * 1e9), st.unclear.length, (await p.table("calls")).filter((c) => c.state !== "settled").length], [Math.round(36 * GOOD_USD * 1e9), 0, 0]);
r.is("the others were counted throughout", [await p.count("P2"), await p.count("P3")], [[20, 3, true, 0], [19, 1, false, 0]]);
r.note(`the gap lasted ${due - start} ms by the ledger's clock`);
r.is("findings", (await p.state()).findings, ["stop-rule:P2", "uncounted:P1"]);
r.note("P2's own refusals in the gap reached the stop rule as well: the count of the others keeps working while one is lost");
await p.stop();

r.section("3. Every spending limit still binds inside the gap");
p = await pilot(); await p.open(); await p.open(P2, { limitUsd: 0.046 });
await p.faults("b", LOST);
await p.propose(P1, "b");
r.is("a session's budget", errors([await p.propose(P2, "a"), await p.propose(P2, "a"), await p.propose(P2, "a")]), [200, "session-budget", "session-budget"]);
p.provider.reply = () => ({ reject: { message: "connection reset" } });
r.is("a call whose cost is not proven", (await p.propose(P1, "a")).json.error, "provider-unavailable");
p.provider.reply = () => ({ result: good() });
r.is("pauses everyone at once, as before", [errors([await p.propose(P1, "a"), await p.propose(P2, "a")]), (await p.status()).unclear.length], [["paused", "paused"], 1]);
await p.stop();

r.section("4. A passing fault heals by itself: b tells with its next request, and nothing is lost");
p = await pilot(); await p.open();
await p.faults("b", { answered: { mode: "unreached", times: 1 } });
r.is("first request, not told", [(await p.propose(P1, "b")).status, await p.count(), (await p.table("unanswered")).length], [200, [0, 0, false, 0], 1]);
r.is("second request through b: told first, then let in", [(await p.propose(P1, "b")).status, await p.seen("b").then((s) => s.slice(-6))], [200, ["answered", "may", "asked", "reserve", "settle", "answered"]]);
r.is("both counted, nothing written down, no finding", [await p.count(), (await p.table("unanswered")).length, await p.state()], [[2, 0, false, 0], 0, { paused: false, findings: [] }]);
await p.advance(ITS_TIME + 1000);
r.is("nor later", await p.state(), { paused: false, findings: [] });
await p.stop();

r.section("5. The ledger counted, and b never heard so: counted once");
p = await pilot(); await p.open();
await p.faults("b", { answered: { mode: "reply-lost", times: 1 } });
r.is("first request", [(await p.propose(P1, "b")).status, await p.count()], [200, [1, 0, false, 0]]);
r.is("second: b tells again what the ledger already has", [(await p.propose(P1, "b")).status, await p.count()], [200, [2, 0, false, 0]]);
await p.advance(ITS_TIME + 1000);
r.is("no finding later", await p.state(), { paused: false, findings: [] });
await p.stop();

r.section("6. Found late, then told late: the finding stands until named, and the request is counted once, as answered");
p = await pilot(); await p.open();
await p.faults("b", { answered: { mode: "unreached", times: 1 } });
await p.propose(P1, "b");
await p.advance(ITS_TIME + 1000);
r.is("the ledger finds it", await p.state(), { paused: true, findings: ["uncounted:P1"] });
r.is("b's next request tells, and meets the pause", [(await p.propose(P1, "b")).json.error, await p.count()], ["paused", [2, 1, false, 0]]);
r.is("naming it adds nothing more, because nothing is lost any longer", [(await p.reconcile("uncounted:P1")).json.paused, await p.count()], [false, [2, 1, false, 0]]);
r.is("the act records that none was lost", JSON.parse((await p.table("acts")).filter((a) => a.act === "accept").at(-1).detail), { finding: "uncounted", code: "P1", lost: 0 });
await p.stop();

r.section("7. Two lost at once in one instance are both told later");
p = await pilot(); await p.open();
await p.faults("b", { answered: { mode: "unreached", times: 2 } });
let release = gate(p);
let sent = [p.propose(P1, "b"), p.propose(P1, "b")];
await until(() => p.provider.calls.length === 2);
release();
r.is("both answered", errors(await Promise.all(sent)), [200, 200]);
r.is("neither counted", [await p.count(), (await p.table("unanswered")).length], [[0, 0, false, 0], 2]);
r.is("the next request tells both", [(await p.propose(P1, "b")).status, await p.count(), (await p.table("unanswered")).length], [200, [3, 0, false, 0], 0]);
await p.stop();

r.section("8. The Worker dies with its request: the unclear call pauses first, as before; the lost count follows");
p = await pilot(); await p.open(); await p.open(P2);
p.provider.reply = () => new Promise(() => {});
p.propose(P1, "b").catch(() => {});
await until(() => p.provider.calls.length === 1);
await p.deploy({});
p.provider.reply = () => ({ result: good() });
await p.advance(70_000);
r.is("70 s later others still generate: the tolerance the ledger already had for a call", [(await p.propose(P2, "a")).status, await p.state()], [200, { paused: false, findings: [] }]);
await p.advance(6_000);
r.is("after 75 s its call is unclear, and that pauses everyone", [(await p.propose(P2, "a")).json.error, (await p.status()).unclear.map((c) => c.state), (await p.state()).findings], ["paused", ["reserved"], []]);
await p.advance(ITS_TIME - 76_000 + 3000);
r.is("after two minutes its count is lost as well", await p.state(), { paused: true, findings: ["uncounted:P1"] });
await p.advance(6 * 60_000);
r.is("one reconciliation, naming it, settles both", (await p.reconcile("uncounted:P1")).json, { matched: 1, resolved: 1, waiting: 0, findings: [], paused: false });
r.is("counted as one request, refused", await p.count(), [1, 1, false, 0]);
await p.stop();

r.section("9. Where b cannot reach the ledger before anything is sent, nothing is sent");
for (const method of ["may", "asked", "reserve"]) {
  p = await pilot(); await p.open();
  await p.faults("b", { [method]: { mode: "unreached", times: -1 } });
  const res = await p.propose(P1, "b");
  r.check(`${method} unreached: an error, and no call`, res.status >= 500 && p.provider.calls.length === 0, [res.status, res.json?.error ?? res.threw ?? null, p.provider.calls.length]);
  if (method === "reserve") {
    r.is("  its request was written down and is crossed off as failed: a request, not a refusal", [await p.count(), (await p.table("unanswered")).length], [[1, 0, false, 0], 0]);
  }
  await p.stop();
}

r.section("10. With nobody asking, the ledger's own look finds it (its alarm, once a minute, unshortened)");
p = await pilot(); await p.open();
await p.faults("b", LOST);
await p.propose(P1, "b");
await p.advance(ITS_TIME + 1000);
const began = Date.now();
const found = await until(async () => (await p.table("findings")).length > 0, 75_000);
r.check("the finding appears with no request and no status asked", found, `${Date.now() - began} ms of real time; findings read straight from the ledger's table`);
r.is("it is the lost count", (await p.table("findings")).map((f) => f.key), ["uncounted:P1"]);
await p.stop();
r.done();
