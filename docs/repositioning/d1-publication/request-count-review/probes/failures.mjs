/**
 * Priority 6 (and 1, 3): the ledger itself cannot write a count. The shipped code is unmodified; the fault is a trigger
 * put into the ledger's own database from outside, which aborts the write. Then: what the person gets, what every later
 * attempt to generate gets on either instance, what the operator can still do, and whether a shutdown is still recorded.
 */
import { pilot, recorder, gate, all, until, P1, P2, P3, OP, good, GOOD_USD, ITS_TIME } from "./harness.mjs";
const r = recorder("count writes that fail in the ledger: later generation, reconciliation and shutdown");
let p;
const errors = (rs) => rs.map((x) => x.json?.error ?? x.status);
const strip = ({ status, json }) => [status, json && { ...json, calls: json.calls.map(({ durationMs: _d, ...c }) => c) }];
/** From now on this write aborts, as a failing disk or a constraint would make it. */
const breakWrite = (table, on = "INSERT") => p.sql(`CREATE TRIGGER probe_${table}_${on.toLowerCase()} BEFORE ${on} ON ${table} BEGIN SELECT RAISE(ABORT, 'probe: ${table} cannot be written'); END`);
const mend = async () => { for (const { name } of await p.sql("SELECT name FROM sqlite_master WHERE type = 'trigger' AND name LIKE 'probe\\_%' ESCAPE '\\'")) await p.sql(`DROP TRIGGER ${name}`); };
const shutdownFact = async () => (await p.sql("SELECT value FROM facts WHERE name = 'shutdown'"))[0]?.value;

r.section("1. The count of an answer cannot be written");
p = await pilot(); await p.open(); await p.open(P2);
const normal = strip(await p.propose());
await breakWrite("counts");
r.is("the person's answer is the same", strip(await p.propose()), normal);
r.is("at once, with no time passing: paused, and the operator is shown why", [await p.state(), await p.count()], [{ paused: true, findings: ["uncounted:P1"] }, [1, 0, false, 1]]);
let calls = p.provider.calls.length;
const tries = await all(12, (i) => p.propose(i % 3 ? P1 : P2, i % 2 ? "a" : "b"));
r.is("twelve attempts at once, both people, both instances: all refused", [...new Set(errors(tries))], ["paused"]);
r.is("a new session", (await p.open(P3)).json, { refused: "paused" });
r.is("the page is told", [(await p.models(P1, "a")).json.hosted.error, (await p.models(P2, "b")).json.hosted.error], ["paused", "paused"]);
r.is("no call was made after the failed write", p.provider.calls.length, calls);
r.is("money is still reconciled: both calls match the gateway's log", (await p.reconcile()).json, { matched: 2, resolved: 0, waiting: 0, findings: ["uncounted:P1", "uncounted:P2"], paused: true });
r.note("uncounted:P2 is P2's refusal at the door, whose count could not be written either");
const named = await p.reconcile("uncounted:P1", "uncounted:P2");
r.check("naming them on a ledger that still cannot write: an error, and nothing is resumed", named.status >= 500 && (await p.state()).paused === true && (await p.propose()).json?.error === "paused", [named.status, named.threw ?? named.json]);
r.is("what was reconciled about money before is kept", (await p.status()).unchecked, 0);
await p.deploy({});
r.is("a new version of the same code, the write still failing: paused", [(await p.propose()).json.error, (await p.state()).paused], ["paused", true]);
await mend();
r.is("mended, and still paused: only the names clear it", [(await p.propose()).json.error, (await p.reconcile("stop-rule:P1")).json.findings], ["paused", ["uncounted:P1", "uncounted:P2"]]);
r.is("named", (await p.reconcile("uncounted:P1", "uncounted:P2")).json.paused, false);
r.is("P1: one made, one refusal at the pause, and the lost one taken as refused", await p.count(), [3, 2, false, 0]);
r.is("P2: its refusal at the pause could not be written, and naming the finding adds nothing for it", await p.count("P2"), [0, 0, false, 0]);
r.note("OBSERVATION: a refusal at the door whose count failed is not taken as 'one more request, refused' when named; only a request that was written down is");
r.is("generation goes on, and is counted", [(await p.propose()).status, await p.count()], [200, [4, 2, false, 0]]);
await p.stop();

r.section("2. A refusal whose count cannot be written is the same refusal");
p = await pilot(); await p.open(); await p.open(P2);
await all(18, () => p.propose(P2));
await breakWrite("counts");
let res = await p.propose();
r.is("over the minute's limit", [res.status, res.json.error, res.json.calls], [429, "rate-limited", []]);
r.is("and then paused", [(await p.propose(P2, "b")).json.error, (await p.state()).findings], ["paused", ["uncounted:P1", "uncounted:P2"]]);
await p.stop();

r.section("3. A request that cannot be written down before it is sent is not sent");
p = await pilot(); await p.open();
await breakWrite("unanswered");
res = await p.propose();
r.is("refused, with no call", [res.json.error, p.provider.calls.length], ["paused", 0]);
r.is("paused, and shown", [await p.state(), (await p.status()).unclear, (await p.table("calls")).length], [{ paused: true, findings: ["uncounted:P1"] }, [], 0]);
await mend();
r.is("named: nothing was lost, so nothing is added", [(await p.reconcile("uncounted:P1")).json.paused, await p.count()], [false, [0, 0, false, 0]]);
r.note("OBSERVATION: that first refusal is counted nowhere: neither as a request nor as refused");
await p.stop();

r.section("4. The finding cannot be written either");
p = await pilot(); await p.open(); await p.open(P2);
await p.propose();
await breakWrite("counts");
await p.sql("CREATE TRIGGER probe_findings_insert BEFORE INSERT ON findings WHEN NEW.key LIKE 'uncounted:%' BEGIN SELECT RAISE(ABORT, 'probe: findings cannot be written'); END");
r.is("the answer is still given", (await p.propose()).status, 200);
calls = p.provider.calls.length;
const after = await all(6, (i) => p.propose(i % 2 ? P1 : P2, i % 2 ? "a" : "b"));
r.check("nobody generates after it: refused, or an error, and no call", after.every((x) => x.json?.error === "paused" || x.status >= 500) && p.provider.calls.length === calls, errors(after));
let st = await p.status();
r.is("status: paused, with nothing listed, and the request shown as uncounted", [st.paused, st.findings, st.unclear, st.sessions[0].uncounted], [true, [], [], 1]);
await p.deploy({});
r.is("the pause is not only in memory: after the ledger starts afresh it is still paused", [(await p.status()).paused, errors([await p.propose(P2)]).every((e) => e === "paused" || e >= 500), p.provider.calls.length], [true, true, calls]);
await p.stop();

r.section("5. A shutdown while no count can be written at all");
p = await pilot(); await p.open(); await p.open(P2);
const on = p.version;
await p.propose();
for (const [table, ons] of [["counts", ["INSERT", "UPDATE", "DELETE"]], ["unanswered", ["INSERT", "UPDATE", "DELETE"]]]) for (const o of ons) await breakWrite(table, o);
await p.sql("CREATE TRIGGER probe_findings_insert BEFORE INSERT ON findings WHEN NEW.key LIKE 'uncounted:%' OR NEW.key LIKE 'stop-rule:%' BEGIN SELECT RAISE(ABORT, 'probe: findings cannot be written'); END");
r.check("a request now: refused or an error, and no call", ["paused", 500].includes(errors([await p.propose(P2)])[0]) && p.provider.calls.length === 1, p.provider.calls.length);
const closed = await p.act("close");
r.is("close: answered, both sessions ended, a shutdown time given", [closed.status, closed.json.closed, typeof closed.json.shutdown], [200, ["P1", "P2"], "string"]);
st = await p.status();
r.is("status reads it back, as the operator's script requires", [st.on, st.shutdown === closed.json.shutdown, st.sessions.map((s) => s.state), st.sessions.map((s) => s.endedBy)], [false, true, ["closed", "closed"], ["operator", "operator"]]);
r.check("the shutdown is in the ledger's own table", Number(await shutdownFact()) > 0, await shutdownFact());
await p.rollback(on);
r.is("a rollback to the version that was on: the sessions stay ended, and none opens", [(await p.propose()).json.error, (await p.open(P3)).json], ["session-closed", { refused: "shut-down" }]);
r.is("no call since", p.provider.calls.length, 1);
await p.stop();
// The other shutdown: the switch seen off while a session is open.
p = await pilot(); await p.open();
const on2 = p.version;
await p.propose();
for (const [table, ons] of [["counts", ["INSERT", "UPDATE", "DELETE"]], ["unanswered", ["INSERT", "UPDATE", "DELETE"]]]) for (const o of ons) await breakWrite(table, o);
await p.deploy({ HOSTED_AI: "off", HOSTED_AI_UNTIL: "" });
r.is("a version that is off, seen with a session open", (await p.propose()).json.error, "unavailable");
r.check("is recorded as a shutdown, whatever becomes of the counts", Number(await shutdownFact()) > 0, await shutdownFact());
await p.rollback(on2);
r.is("and the earlier version cannot be on again", [(await p.propose()).json.error, (await p.open()).json], ["session-closed", { refused: "shut-down" }]);
await p.stop();
// The same while the ledger's own look at the counts fails: a request past its time, and a finding that cannot be written.
// (This review's control showed that the checks above never made that look fail; these do.)
p = await pilot(); await p.open();
const on3 = p.version;
await p.faults("b", { answered: { mode: "unreached", times: -1 } });
await p.propose(P1, "b");
await p.advance(ITS_TIME + 1000);
await p.sql("CREATE TRIGGER probe_findings_insert BEFORE INSERT ON findings WHEN NEW.key LIKE 'uncounted:%' BEGIN SELECT RAISE(ABORT, 'probe: findings cannot be written'); END");
await p.deploy({ HOSTED_AI: "off", HOSTED_AI_UNTIL: "" });
r.is("a version that is off, seen with a session open, while the look at the counts fails", (await p.propose()).json?.error, "unavailable");
r.check("is recorded as a shutdown all the same", Number(await shutdownFact()) > 0, await shutdownFact());
st = await p.status();
r.is("status answers: off, the session ended by the switch, paused with nothing listed", [st.on, st.sessions[0].state, st.sessions[0].endedBy, st.paused, st.findings], [false, "closed", "switch-off", true, []]);
await p.rollback(on3);
r.is("and the earlier version cannot be on again", [(await p.propose()).json?.error, (await p.open()).json, p.provider.calls.length], ["session-closed", { refused: "shut-down" }, 1]);
await p.stop();
p = await pilot(); await p.open();
await p.faults("b", { answered: { mode: "unreached", times: -1 } });
await p.propose(P1, "b");
await p.advance(ITS_TIME + 1000);
await p.sql("CREATE TRIGGER probe_findings_insert BEFORE INSERT ON findings WHEN NEW.key LIKE 'uncounted:%' BEGIN SELECT RAISE(ABORT, 'probe: findings cannot be written'); END");
const closed3 = await p.act("close");
st = await p.status();
r.is("the operator's shutdown, and its reading back, while that look fails", [closed3.json.closed, st.shutdown === closed3.json.shutdown, st.on, st.sessions[0].state, st.paused], [["P1"], true, false, "closed", true]);
await p.stop();
// The rest of what the operator does.
p = await pilot(); await p.open(); await p.open(P2);
await p.propose();
for (const [table, ons] of [["counts", ["INSERT", "UPDATE", "DELETE"]], ["unanswered", ["INSERT", "UPDATE", "DELETE"]]]) for (const o of ons) await breakWrite(table, o);
r.is("revoke", [(await p.act("revoke", { code: "P2" })).json, (await p.propose(P2)).json.error], [{ revoked: "P2" }, "revoked"]);
r.is("close one session", (await p.act("close", { code: "P1" })).json, { closed: ["P1"] });
r.is("reconcile the money", (await p.reconcile()).json.matched, 1);
r.is("end the pilot", [(await p.act("end", { confirm: "end the pilot" })).json, (await p.status()).ended], [{ ended: true }, true]);
await p.stop();
p = await pilot(); await p.open(P1, { minutes: 10 });
for (const [table, ons] of [["counts", ["INSERT", "UPDATE", "DELETE"]], ["unanswered", ["INSERT", "UPDATE", "DELETE"]]]) for (const o of ons) await breakWrite(table, o);
await p.advance(11 * 60_000);
r.is("a session still ends at its time", [(await p.propose()).json.error, (await p.status()).sessions[0].state], ["session-expired", "expired"]);
await p.stop();

r.section("6. An instance that could not tell the ledger does not hold up the operator");
p = await pilot(); await p.open();
await p.faults("b", { answered: { mode: "unreached", times: -1 } });
await p.propose(P1, "b");
r.is("through that same instance: status, and the shutdown", [(await p.status("b")).paused, typeof (await p.act("close", {}, { via: "b" })).json.shutdown, (await p.status("b")).sessions[0].state], [false, "string", "closed"]);
await p.stop();

r.section("7. Several under way when the writes begin to fail: one finding, each of them shown, each taken as refused when named");
p = await pilot(); await p.open();
const release = gate(p);
const sent = all(5, (i) => p.propose(P1, i % 2 ? "a" : "b"));
await until(() => p.provider.calls.length === 5);
await breakWrite("counts");
release();
r.is("all five answered", errors(await sent), [200, 200, 200, 200, 200]);
r.is("one finding, five uncounted", [await p.state(), await p.count()], [{ paused: true, findings: ["uncounted:P1"] }, [0, 0, false, 5]]);
await mend();
r.is("named: five requests, five refused", [(await p.reconcile("uncounted:P1")).json.paused, await p.count(), (await p.table("unanswered")).length], [false, [5, 5, false, 0], 0]);
await p.stop();
r.done();
