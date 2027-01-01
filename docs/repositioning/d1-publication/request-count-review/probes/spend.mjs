/**
 * Priority 7: the same acts on the version before the count (its own files at 725d84a6, Worker and ledger) and on the
 * candidate, and everything about money compared whole: each answer, each stored call, each finding, what `status` and
 * `reconcile` say. In none of the cases is the stop rule reached or a count lost; those differ by design.
 * With REVIEW_MUTATE (see controls.mjs) the candidate alone is changed, to show that the comparison sees it.
 */
import { pilot, recorder, gate, all, until, BASE, CAND, P1, P2, OP, BODY, PROSE, good } from "./harness.mjs";
const r = recorder("spending: 725d84a6 and the candidate, act for act");
const unclear = (reply, rows = (p) => p.logRows()) => async (p, out) => {
  p.provider.reply = () => reply;
  out.push(await p.propose());
  p.provider.reply = () => ({ result: good() });
  out.push(await p.propose(P2, "b"));
  await p.advance(6 * 60_000);
  const found = await p.act("reconcile", { entries: rows(p) });
  out.push(found, await p.act("reconcile", { entries: rows(p), accept: found.json.findings }), await p.propose(P2), await p.propose());
};
const CASES = {
  "three calls settled at their cost": [{}, async (p, out) => { for (let i = 0; i < 3; i++) out.push(await p.propose(P1, i % 2 ? "a" : "b")); }],
  "a parse retry": [{}, async (p, out) => { p.provider.reply = () => PROSE; out.push(await p.propose()); }],
  "a model that declines": [{}, async (p, out) => { p.provider.reply = () => ({ result: good({ stop_reason: "refusal", content: [] }) }); out.push(await p.propose()); }],
  "a request with no bound": [{}, async (p, out) => { out.push(await p.propose(P1, "a", { ...BODY, messages: [] }), await p.propose(P1, "a", { ...BODY, messages: [{ role: "user", content: [{ type: "image" }] }] })); }],
  "a session's limit": [{ limitUsd: 0.046 }, async (p, out) => { for (let i = 0; i < 4; i++) out.push(await p.propose()); }],
  "a second call that no longer fits": [{ limitUsd: 0.0455 }, async (p, out) => { p.provider.reply = () => PROSE; out.push(await p.propose(), await p.propose()); }],
  "a limit met early by calls at once": [{ limitUsd: 0.1 }, async (p, out) => { const release = gate(p); const sent = all(6, () => p.propose()); await until(async () => (await p.table("calls")).length === 2); release(); out.push(...(await sent).sort((x, y) => x.status - y.status)); }],
  "eighteen calls a minute, two people": [{}, async (p, out) => { for (let i = 0; i < 20; i++) out.push(await p.propose(i % 2 ? P1 : P2, i % 3 ? "a" : "b")); await p.advance(61_000); out.push(await p.propose()); }],
  "a transport error, logged at a cost": [{}, unclear({ reject: { message: "connection reset" } })],
  "a transport error, not in the log": [{}, unclear({ reject: { message: "connection reset" } }, (p) => p.logRows(p.provider.calls.slice(1)))],
  "a busy gateway": [{}, unclear({ reject: { message: "Too Many Requests", status: 429 } }, (p) => p.logRows(undefined, (_c, i) => (i === 0 ? { status: 429, cost: undefined } : {})))],
  "an answer without usage": [{}, unclear({ result: good({ usage: undefined }) })],
  "another model served": [{}, unclear({ result: good({ model: "claude-sonnet-5-6" }) })],
  "more used than was reserved": [{}, unclear({ result: good({ usage: { input_tokens: 90_000, output_tokens: 5 } }) })],
  "a cost that differs in the log": [{}, unclear({ result: good() }, (p) => p.logRows(undefined, (_c, i) => (i === 0 ? { cost: 0.004 } : {})))],
  "a call logged twice": [{}, unclear({ result: good() }, (p) => [...p.logRows(), { ...p.logRows()[0], id: "row-again" }])],
  "a call nobody reserved": [{}, unclear({ result: good() }, (p) => [...p.logRows(), { id: "row-stranger", at: p.stamp(), model: "anthropic/claude-haiku-4.5", status: 200, cost: 0.5 }])],
  "a shutdown while a call is under way": [{}, async (p, out) => { const release = gate(p); const sent = p.propose(); await until(() => p.provider.calls.length === 1); out.push(await p.act("close")); release(); out.push(await sent, await p.propose(), await p.open(P1)); }],
  "a session that runs out of time": [{ minutes: 5 }, async (p, out) => { out.push(await p.propose()); await p.advance(6 * 60_000); out.push(await p.propose(), await p.propose(P2)); }],
  "a benchmark session": [{ purpose: "benchmark-a", limitUsd: 0.05 }, async (p, out) => { for (let i = 0; i < 3; i++) out.push(await p.propose(OP)); }],
};
const scrub = (text) => text.replace(/[0-9a-f]{8}-[0-9a-f-]{27}/g, "<id>").replace(/"(durationMs|until|reserved_at|lapses_at|done_at|checked_at|at|openedAt|expiresAt|expires|now|logsSince)":\d+/g, '"$1":"<t>"').replace(/\d{4}-\d\d-\d\dT[\d:.]+Z/g, "<time>").replace(/Hosted AI is paused while [^.]*\./g, "<the paused sentence>");
async function play([over, acts], code) {
  const p = await pilot({ a: code, b: code });
  const { purpose, ...rest } = over;
  if (purpose) await p.open(OP, { purpose, ...rest });
  else for (const who of [P1, P2]) await p.open(who, rest);
  const out = [];
  await acts(p, out);
  const st = await p.status();
  const calls = await p.sql("SELECT session, purpose, model, day IS NOT NULL AS dated, state, why, input_bound, reserved_nanos, nanos, input_tokens, output_tokens, served, lapses_at - reserved_at AS lasts, checked_at IS NULL AS unchecked, log IS NOT NULL AS logged FROM calls ORDER BY rowid");
  const findings = (await p.sql("SELECT key, nanos, log IS NOT NULL AS logged FROM findings ORDER BY key")).filter((f) => !/^(stop-rule|uncounted):/.test(f.key));
  const acted = (await p.table("acts")).map((a) => [a.act, JSON.parse(a.detail)]);
  await p.stop();
  return { calls: calls.length, text: scrub(JSON.stringify({ answers: out.map(({ status, json }) => [status, json]), on: st.on, shutdown: st.shutdown !== null, paused: st.paused, findings, unclear: st.unclear, unchecked: st.unchecked, spent: st.spent, ended: st.ended, sessions: st.sessions.map(({ code: c, purpose: pu, state, endedBy, limitUsd, usd, calls: n }) => ({ c, pu, state, endedBy, limitUsd, usd, n })), calls, acted })) };
}
let different = 0, total = 0;
for (const [name, what] of Object.entries(CASES)) {
  const [then, now] = [await play(what, BASE), await play(what, CAND)];
  const same = then.text === now.text && now.text.length > 200;
  total += now.calls;
  if (!same) different += 1;
  r.check(`${name}  (calls in the ledger: ${now.calls}; ${now.text.length} characters compared)`, same, same ? "" : `\n  725d84a6  ${then.text}\n  candidate ${now.text}`);
}
r.note(`${Object.keys(CASES).length} cases, ${different} different; ${total} calls in all`);
r.done();
