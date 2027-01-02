/**
 * Every spending result, on this version and on the one before the count: the same acts, and what the ledger wrote and
 * answered compared whole, but for ids and times. In none of them is the stop rule reached, or a count lost.
 */
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { before, harness } from "./before.mjs";
const { ONE, TWO, OPERATOR, REQUEST, answer, pilot } = harness;
const PROSE = { result: answer({ content: [{ type: "text", text: "Here you are:" }] }) };
const config = (from, to) => ["config.mjs", from, to];
/** One unclear or breaching answer, and then the log read twice: once as it is, once with every finding named. */
const unclear = (reply, over) => async (p) => {
  p.provider.reply = () => reply;
  const out = [await p.propose()];
  p.provider.reply = () => ({ result: answer() });
  out.push(await p.propose(TWO));
  await p.advance(6 * 60_000);
  const entries = over === null ? [] : p.log(undefined, () => over ?? {});
  const found = await p.act("reconcile", { entries });
  out.push(found, await p.act("reconcile", { entries, accept: found.json.findings }), await p.propose(TWO));
  return out;
};
const again = (n) => async (p) => {
  const out = [];
  for (let i = 0; i < n; i++) out.push(await p.propose());
  return out;
};
const CASES = {
  "calls settled at their cost": [{}, again(3)],
  "a parse retry": [{}, async (p) => ((p.provider.reply = () => PROSE), [await p.propose()])],
  "a model that declines": [{}, async (p) => ((p.provider.reply = () => ({ result: answer({ stop_reason: "refusal", content: [] }) })), [await p.propose()])],
  "a request with no bound": [{}, async (p) => [await p.propose(ONE, { ...REQUEST, messages: [] })]],
  "a session's budget": [{ limitUsd: 0.05 }, again(4)],
  "a participant's budget": [{ swap: ["participant: usd(8)", "participant: usd(0.05)"] }, again(4)],
  "the day's budget": [{ swap: ["day: usd(8)", "day: usd(0.05)"] }, again(4)],
  "the pilot's budget": [{ swap: ["total: usd(30)", "total: usd(0.05)"] }, again(4)],
  "eighteen calls a minute": [{}, async (p) => { const out = []; for (let i = 0; i < 20; i++) out.push(await p.propose(i % 2 ? ONE : TWO)); return out; }],
  "a transport error, logged at a cost": [{}, unclear({ reject: { message: "connection reset" } })],
  "a transport error, logged without one": [{}, unclear({ reject: { message: "connection reset" } }, { status: 500, cost: undefined })],
  "a busy gateway": [{}, unclear({ reject: { message: "Too Many Requests", status: 429 } }, { status: 429, cost: undefined })],
  "no usage": [{}, unclear({ result: answer({ usage: undefined }) })],
  "another model": [{}, unclear({ result: answer({ model: "claude-sonnet-5-6" }) })],
  "more than was reserved": [{}, unclear({ result: answer({ usage: { input_tokens: 90_000, output_tokens: 5 } }) })],
  "a cost that differs": [{}, unclear({ result: answer() }, { cost: 0.004 })],
  "a call the log does not have": [{}, unclear({ result: answer() }, null)],
  "a benchmark session": [{ purpose: "benchmark-a" }, async (p) => [await p.propose(OPERATOR), await p.propose(OPERATOR)]],
};
const scrub = (text) => text.replace(/[0-9a-f]{8}-[0-9a-f-]{27}/g, "<id>").replace(/"(durationMs|until|reserved_at|lapses_at|done_at|checked_at|at|openedAt|expiresAt|expires)":\d+/g, '"$1":"<time>"').replace(/Hosted AI is paused while [^.]*\./g, "<paused>");
const play = async ([{ limitUsd, swap, purpose }, acts], base) => {
  // A changed limit is changed in the file as that version has it.
  const edits = (base ? before : []).map((edit) => [...edit]);
  if (swap && base) edits.find(([file]) => file === "config.mjs")[2] = edits.find(([file]) => file === "config.mjs")[2].replace(...swap);
  else if (swap) edits.push(config(...swap));
  // The comparison's own control: one nanodollar more for each token read, on this version alone.
  if (!base && process.argv.includes("--control")) edits.push(config("input: 1050, output: 5250", "input: 1051, output: 5250"));
  const p = await pilot({ edits });
  if (purpose) await p.open(OPERATOR, { purpose });
  else for (const who of [ONE, TWO]) await p.open(who, limitUsd ? { limitUsd } : {});
  const answers = (await acts(p)).map(({ status, json }) => [status, json]);
  const { paused, findings, unclear: held, unchecked, sessions, spent } = await p.status();
  const db = new DatabaseSync(join(p.dir, readdirSync(p.dir, { recursive: true }).find((f) => /PilotLedger.[0-9a-f]{64}\.sqlite$/.test(f))), { readOnly: true });
  const calls = db.prepare("SELECT session, purpose, model, state, why, input_bound, reserved_nanos, nanos, input_tokens, output_tokens, served, lapses_at - reserved_at AS lasts, checked_at IS NULL AS unchecked FROM calls ORDER BY rowid").all();
  await p.stop();
  return { calls: calls.length, text: scrub(JSON.stringify({ answers, paused, findings, held, unchecked, sessions: sessions.map(({ code, state, limitUsd: of, usd, calls: n }) => ({ code, state, of, usd, n })), spent, calls })) };
};
let different = 0;
for (const [name, what] of Object.entries(CASES)) {
  const [now, then] = await Promise.all([play(what, false), play(what, true)]);
  const same = now.text === then.text && now.text.length > 100;
  if (!same) different += 1;
  console.log(`${same ? "the same" : "DIFFERENT"}  ${name} (calls in the ledger: ${now.calls})`);
  if (!same) console.log(`  now  ${now.text}\n  then ${then.text}`);
}
console.log(`${Object.keys(CASES).length} cases, ${different} different`);
process.exit(different === 0 ? 0 : 1);
