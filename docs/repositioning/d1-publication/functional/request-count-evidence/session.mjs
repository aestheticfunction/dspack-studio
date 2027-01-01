/**
 * One scripted session, answer by answer. It prints what each request was answered, and counts nothing itself: the count
 * in REQUEST-COUNT.md was made by hand from these lines, and is compared with what `status` says at each stop.
 *   node session.mjs            this version          node session.mjs --before   the version before the count
 */
import { BASE, before, harness } from "./before.mjs";
const { ONE, TWO, REQUEST, answer, pilot } = harness;
const old = process.argv.includes("--before");
console.log(old ? `The Worker at ${BASE.slice(0, 8)}, before the count` : "The Worker with the count");
const p = await pilot({ edits: old ? before : [] });
await p.open();
await p.open(TWO);
const PROSE = { result: answer({ content: [{ type: "text", text: "Here you are:" }] }) };
const user = REQUEST.messages[0];
let n = 0;
/** P1 sends one request; the provider answers as given. */
const ask = async (what, { reply = { result: answer() }, body = REQUEST } = {}) => {
  const calls = p.provider.calls.length;
  p.provider.reply = () => reply;
  const res = await p.propose(ONE, body);
  n += 1;
  console.log(`${String(n).padStart(3)}  ${what.padEnd(34)} ${res.status} ${(res.json.error ?? "a proposal").padEnd(21)} provider calls: ${p.provider.calls.length - calls}`);
};
const stop = async (name) => {
  const { paused, findings, sessions } = await p.status();
  const { requests, refused, stopRule } = sessions[0];
  console.log(`     ---- ${name}. status: paused ${paused}, findings [${findings}], P1 ${JSON.stringify({ requests, refused, stopRule })}`);
};
await ask("a screen");
await ask("a screen");
await ask("prose, twice", { reply: PROSE });
await ask("the model declines", { reply: { result: answer({ stop_reason: "refusal", content: [] }) } });
await ask("no message in it", { body: { ...REQUEST, messages: [] } });
await ask("a repair", { body: { ...REQUEST, messages: [user, { role: "assistant", content: "{}" }, user] } });
for (let i = 0; i < 12; i++) await p.propose(TWO);
console.log("     (P2 makes twelve requests, so that the minute's eighteen calls are made)");
await ask("one too many this minute");
await ask("pressed again");
await stop("A");
await p.advance(61_000);
console.log("     (the next minute)");
await ask("the connection fails", { reply: { reject: { message: "connection reset" } } });
for (let i = 0; i < 3; i++) await ask("pressed while paused");
await stop("B");
await p.act("reconcile", { entries: p.log() });
console.log("     (the operator reconciles; nothing is named)");
for (let i = 0; i < 9; i++) await ask("a screen");
await stop("C");
for (let i = 0; i < 2; i++) await ask("a screen");
await stop("D");
await ask("pressed while paused");
await ask("pressed while paused");
await stop("E");
await p.act("reconcile", { entries: p.log(), accept: ["stop-rule:P1"] });
console.log("     (the operator names stop-rule:P1)");
await ask("a screen");
await ask("a screen");
await stop("F");
await p.stop();
