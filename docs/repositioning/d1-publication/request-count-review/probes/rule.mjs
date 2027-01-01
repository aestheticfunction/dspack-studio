/**
 * Priority 1 and 5: the threshold, the minimum of twenty, whose session a request belongs to, what counts, requests at
 * once, what the operator's reconciliation does, and one participant alone. The shipped code, unmodified, two instances.
 */
import { pilot, recorder, gate, all, until, P1, P2, OP, BODY, PROSE, good, GOOD_USD } from "./harness.mjs";
const r = recorder("the stop rule, through the shipped Worker (two instances, one ledger)");
let p;
const statuses = (rs) => rs.map((x) => x.status);
const errors = (rs) => rs.map((x) => x.json?.error ?? x.status);
const made = async (n, who = P1, via = "a") => statuses(await all(n, () => p.propose(who, via))).every((s) => s === 200);
const limited = async (n, who = P1, via = "a") => errors(await all(n, () => p.propose(who, via))).every((e) => e === "rate-limited");
const nextMinute = () => p.advance(61_000);
const two = async () => { p = await pilot(); await p.open(); await p.open(P2); };
/** P1 at nineteen requests with `refused` of them refused by the minute's limit; then the next minute. */
const nineteen = async (refused) => {
  await two();
  await made(refused - 1, P2);
  await made(19 - refused);
  await limited(refused);
  const c = await p.count();
  await nextMinute();
  return c;
};

r.section("1. Nineteen requests, five refused: under the minimum, no pause");
await two();
await made(4, P2); await made(14); await limited(5);
r.is("P1's count", await p.count(), [19, 5, false, 0]);
r.is("not paused, no finding", await p.state(), { paused: false, findings: [] });
await nextMinute();
r.is("the next minute, P2 is answered", (await p.propose(P2)).status, 200);
await p.stop();

r.section("2. The twentieth request with two refused in all: answered, then everyone is paused, on both instances");
r.is("at nineteen", await nineteen(2), [19, 2, false, 0]);
r.is("the twentieth is answered", (await p.propose()).status, 200);
r.is("P1's count", await p.count(), [20, 2, true, 0]);
r.is("P2's count is its own", await p.count("P2"), [1, 0, false, 0]);
r.is("paused, one finding", await p.state(), { paused: true, findings: ["stop-rule:P1"] });
let calls = p.provider.calls.length;
r.is("P1 and P2, through a and through b", errors([await p.propose(P1, "a"), await p.propose(P2, "a"), await p.propose(P1, "b"), await p.propose(P2, "b")]), ["paused", "paused", "paused", "paused"]);
r.is("the page is told", (await p.models()).json.hosted.error, "paused");
r.is("no call was made for them", p.provider.calls.length, calls);
r.is("the sentence is true of this pause", (await p.propose()).json.message, "Hosted AI is paused while earlier requests are checked. Tell your facilitator. Examples and local models still work.");
await p.stop();

r.section("3. Twenty with one refused, then a refused twenty-first: two in twenty-one is under one in ten");
await two();
await made(18); await limited(1); await nextMinute(); await made(1);
r.is("twenty, one refused", await p.count(), [20, 1, false, 0]);
await made(17, P2); await limited(1);
r.is("twenty-one, two refused", await p.count(), [21, 2, false, 0]);
r.is("not paused", await p.state(), { paused: false, findings: [] });
await p.stop();

r.section("4. Whole numbers, away from twenty: 29 with 2 is not, 30 with 3 is");
await two();
await made(18); await limited(1); await nextMinute();
await made(9, P2); await made(9); await limited(1);
r.is("twenty-nine, two refused", [await p.count(), (await p.state()).paused], [[29, 2, false, 0], false]);
await limited(1);
r.is("thirty, three refused", [await p.count(), await p.state()], [[30, 3, true, 0], { paused: true, findings: ["stop-rule:P1"] }]);
await p.stop();

r.section("5. Ten requests at once, five through each instance, are ten");
p = await pilot(); await p.open();
let release = gate(p);
let sent = all(10, (i) => p.propose(P1, i % 2 ? "a" : "b"));
r.check("all ten are with the provider at once", await until(() => p.provider.calls.length === 10), p.provider.calls.length);
r.is("ten are written down, none counted yet", [(await p.table("unanswered")).length, await p.count()], [10, [0, 0, false, 0]]);
release();
r.is("all answered", statuses(await sent), Array(10).fill(200));
r.is("ten counted, none left written down", [await p.count(), (await p.table("unanswered")).length], [[10, 0, false, 0], 0]);
await p.stop();

r.section("6. Two at once, either of which crosses the threshold: one finding");
r.is("at nineteen, three refused", await nineteen(3), [19, 3, false, 0]);
calls = p.provider.calls.length;
release = gate(p);
sent = [p.propose(P1, "a"), p.propose(P1, "b")];
await until(() => p.provider.calls.length === calls + 2);
release();
r.is("both answered", statuses(await Promise.all(sent)), [200, 200]);
r.is("count, and exactly one finding", [await p.count(), await p.state(), (await p.table("findings")).length], [[21, 3, true, 0], { paused: true, findings: ["stop-rule:P1"] }, 1]);
await p.stop();

r.section("7. What is not a request");
p = await pilot();
r.is("no session", (await p.propose()).json.error, "no-session");
await p.open();
r.is("not signed in", (await p.request("/api/propose", { method: "POST", body: BODY })).status, 401);
r.is("another person without a session", (await p.propose(P2)).json.error, "no-session");
r.is("not POST", (await p.propose(P1, "a", BODY, { method: "PUT" })).status, 405);
const image = [{ role: "user", content: [{ type: "image", source: {} }] }];
const malformed = [];
for (const body of ["not json", {}, { ...BODY, maxCalls: 3 }, { ...BODY, messages: [] }, { ...BODY, messages: image }, { ...BODY, messages: [{ role: "assistant", content: "x" }] }, { ...BODY, messages: [{ role: "user", content: "  " }] }]) malformed.push((await p.propose(P1, "a", body)).status);
r.check("seven malformed requests are refused", malformed.every((s) => s >= 400), malformed);
await p.models();
r.is("none of it is counted, and nothing stays written down", [await p.count(), (await p.table("unanswered")).length], [[0, 0, false, 0], 0]);
r.is("no call was made", p.provider.calls.length, 0);
await made(1);
await p.act("close", { code: "P1" });
r.is("closed", (await p.propose()).json.error, "session-closed");
await p.act("revoke", { code: "P1" });
r.is("revoked", (await p.propose()).json.error, "revoked");
r.is("still one", await p.count(), [1, 0, false, 0]);
await p.stop();
// Budgets (P-8): a used-up session budget, at the door and on a second call.
p = await pilot(); await p.open(P1, { limitUsd: 0.046 });
await made(1);
r.is("three presses on a used-up session budget", errors([await p.propose(), await p.propose(), await p.propose()]), ["session-budget", "session-budget", "session-budget"]);
r.is("not counted", await p.count(), [1, 0, false, 0]);
await p.stop();
p = await pilot(); await p.open(P1, { limitUsd: 0.0455 });
p.provider.reply = () => PROSE;
let res = await p.propose();
r.is("a first call made, the second no longer fits", [res.json.error, res.json.calls.length], ["session-budget", 1]);
r.is("not counted either, and nothing left written down", [await p.count(), (await p.table("unanswered")).length], [[0, 0, false, 0], 0]);
await p.stop();

r.section("8. Presses while paused: one for each pause and session; the next pause is another");
await two();
for (const pause of [1, 2]) {
  p.provider.reply = () => ({ reject: { message: "connection reset" } });
  r.is(`pause ${pause}: a call fails, which pauses everyone`, (await p.propose()).json.error, "provider-unavailable");
  p.provider.reply = () => ({ result: good() });
  r.is("five presses, through both instances", errors(await all(5, (i) => p.propose(P1, i % 2 ? "a" : "b"))), Array(5).fill("paused"));
  r.is("P1: the failed one and one refusal", await p.count(), [2 * pause, pause, false, 0]);
  await p.models(P2);
  r.is("P2: loading the page is nothing", await p.count("P2"), [pause - 1, pause - 1, false, 0]);
  r.is("P2 presses twice", errors([await p.propose(P2), await p.propose(P2, "b")]), ["paused", "paused"]);
  r.is("P2: one", await p.count("P2"), [pause, pause, false, 0]);
  await p.advance(6 * 60_000);
  r.is("the operator reconciles", (await p.reconcile()).json.paused, false);
}
await p.stop();

r.section("9. One request is one: a parse retry, a repair, a declined request");
p = await pilot(); await p.open();
p.provider.reply = () => PROSE;
res = await p.propose();
r.is("prose twice: one request, two calls", [res.status, res.json.calls.length, await p.count()], [502, 2, [1, 0, false, 0]]);
p.provider.reply = () => ({ result: good() });
const user = BODY.messages[0];
r.is("a repair is a request", [(await p.propose(P1, "a", { ...BODY, messages: [user, { role: "assistant", content: "{}" }, user] })).status, await p.count()], [200, [2, 0, false, 0]]);
p.provider.reply = () => ({ result: good({ stop_reason: "refusal", content: [] }) });
r.is("declined by the model is a request, and not a refusal", [(await p.propose()).json.error, await p.count()], ["declined", [3, 0, false, 0]]);
await p.stop();

r.section("10. The gateway's busy answer is busy, and pauses by itself as before");
p = await pilot(); await p.open();
p.provider.reply = () => ({ reject: { message: "Too Many Requests", status: 429 } });
r.is("busy", [(await p.propose()).json.error, await p.count()], ["busy", [1, 1, false, 0]]);
r.is("paused by its unclear call, with no finding", [(await p.state()), (await p.status()).unclear.length], [{ paused: true, findings: [] }, 1]);
await p.stop();

r.section("11. Only the operator resumes, by the finding's full name; then the count is zero");
await nineteen(2); await made(1);
r.is("a participant cannot reconcile", (await p.act("reconcile", { entries: [], accept: ["stop-rule:P1"] }, { as: P1 })).status, 404);
for (const names of [[], ["all"], ["stop-rule"], ["stop-rule:"], ["stop-rule:P2"], ["uncounted:P1"], ["STOP-RULE:P1"], ["stop-rule:P1 "], ["%"], ["stop-rule:%"]]) {
  const out = (await p.reconcile(...names)).json;
  r.check(`naming ${JSON.stringify(names)} clears nothing`, out.paused === true && out.findings.join() === "stop-rule:P1" && (await p.propose()).json.error === "paused", out.findings);
}
// The twenty calls were matched by the first reconciliation above; each of those ten tries pressed once, and the first press of a pause is one request, refused.
r.is("its name clears it", (await p.reconcile("stop-rule:P1")).json, { matched: 0, resolved: 0, waiting: 0, findings: [], paused: false });
r.is("the count starts again", await p.count(), [0, 0, false, 0]);
const acts = (await p.table("acts")).filter((a) => a.act === "accept").map((a) => JSON.parse(a.detail));
r.is("what it had come to is in the operator's acts", acts, [{ finding: "stop-rule", code: "P1", counts: [{ session: 1, requests: 21, refused: 3 }] }]);
await nextMinute(); await made(1);
r.is("generation goes on", [await p.count(), await p.state()], [[1, 0, false, 0], { paused: false, findings: [] }]);
await p.stop();

r.section("12. Closing does not clear it; no session opens until it is named");
await nineteen(2); await made(1);
await p.act("close", { code: "P1" });
r.is("open again", (await p.open()).json, { refused: "paused" });
r.is("the shutdown", typeof (await p.act("close")).json.shutdown, "string");
await p.deploy();
await p.reconcile();
r.is("after a shutdown and a new version, for either person", [(await p.open()).json, (await p.open(P2)).json], [{ refused: "paused" }, { refused: "paused" }]);
r.is("named", (await p.reconcile("stop-rule:P1")).json.paused, false);
r.is("then a session opens, at zero", [(await p.open()).status, await p.count()], [200, [0, 0, false, 0]]);
await p.stop();

r.section("13. The counts and the finding survive a restart, a deployment that is off, and a rollback");
await nineteen(2);
const on = p.version;
await p.deploy({});
r.is("after a deployment, at nineteen", await p.count(), [19, 2, false, 0]);
await made(1);
for (const [name, next] of [["a new version", () => p.deploy({})], ["a version that is off", () => p.deploy({ HOSTED_AI: "off" })], ["a rollback", () => p.rollback(on)]]) {
  await next();
  r.is(name, [await p.count(), await p.state()], [[20, 2, true, 0], { paused: true, findings: ["stop-rule:P1"] }]);
}
await p.stop();

r.section("14. A request belongs to the session it arrived in, also when that session ends and a new one opens before it is counted");
p = await pilot(); await p.open();
await p.faults("b", { answered: { mode: "slow", ms: 2500, times: -1 } });
const late = p.propose(P1, "b");
r.check("its call is settled, and it is still written down", await until(async () => (await p.status()).sessions[0].usd > 0), (await p.table("unanswered")).length);
await p.act("close", { code: "P1" });
r.is("its call is matched", (await p.reconcile()).json.matched, 1);
r.is("a new session for the same person opens meanwhile", (await p.open()).json.opened, "P1");
r.is("answered", (await late).status, 200);
r.is("counted to the session it arrived in, not the new one", [await p.count("P1", 0), await p.count("P1", 1)], [[1, 0, false, 0], [0, 0, false, 0]]);
await p.stop();

r.section("15. Requests under way at the pause finish at their cost and are counted; their second call is refused");
await nineteen(2);
calls = p.provider.calls.length;
const releases = [];
const replies = [{ result: good() }, PROSE, PROSE, { result: good() }];
p.provider.reply = (_c, n) => (n > calls + 4 ? { result: good() } : new Promise((done) => (releases[n - calls - 1] = () => done(replies[n - calls - 1]))));
sent = [];
for (let i = 0; i < 4; i++) { sent.push(p.propose(P1, i % 2 ? "a" : "b")); await until(() => releases.length === i + 1); }
releases[0]();
r.is("the twentieth is answered, and that pauses", [(await sent[0]).status, await p.state()], [200, { paused: true, findings: ["stop-rule:P1"] }]);
releases[1](); releases[2]();
const mids = [await sent[1], await sent[2]];
r.is("two with prose: their one call is reported, the second refused", mids.map((x) => [x.status, x.json.error, x.json.calls.length]), [[503, "paused", 1], [503, "paused", 1]]);
releases[3]();
r.is("the last, already with the provider, is answered", (await sent[3]).status, 200);
r.is("each is a request; this pause is one refusal", await p.count(), [23, 3, true, 0]);
r.is("a press now adds nothing", [(await p.propose()).json.error, await p.count()], ["paused", [23, 3, true, 0]]);
const st = await p.status();
r.is("nothing unclear, four calls, all settled at their cost", [st.unclear, p.provider.calls.length - calls, Math.round(st.spent.pilot.totalUsd * 1e9)], [[], 4, Math.round((calls + 4) * GOOD_USD * 1e9)]);
await p.stop();

r.section("16. One participant alone: twenty-two at once, as the changed test sent them before");
p = await pilot(); await p.open();
const burst = await all(22, () => p.propose());
r.is("eighteen answered, four over the minute's limit", [burst.filter((x) => x.status === 200).length, burst.filter((x) => x.json?.error === "rate-limited" && x.json.calls.length === 0).length, p.provider.calls.length], [18, 4, 18]);
r.is("that is 4 in 22: paused", [await p.count(), await p.state()], [[22, 4, true, 0], { paused: true, findings: ["stop-rule:P1"] }]);
await nextMinute();
r.is("the next minute's request, which the earlier test expected to be answered", [(await p.propose()).json.error, p.provider.calls.length], ["paused", 18]);
r.is("the eighteen cost what they cost, the refused nothing", Math.round((await p.status()).spent.pilot.totalUsd * 1e9), Math.round(18 * GOOD_USD * 1e9));
await p.stop();

r.section("17. A benchmark session is counted and shown, and not paused by the rule");
p = await pilot(); await p.open(OP, { purpose: "benchmark-a" });
await made(18, OP); await limited(5, OP);
r.is("counted, the rule shown as met, nothing paused", [await p.count("A1"), await p.state()], [[23, 5, true, 0], { paused: false, findings: [] }]);
await nextMinute();
r.is("and it goes on", [await made(1, OP), await p.count("A1")], [true, [24, 5, true, 0]]);
await p.stop();
r.done();
