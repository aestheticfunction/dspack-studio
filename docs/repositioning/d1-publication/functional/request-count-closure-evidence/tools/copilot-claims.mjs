/** Copilot's six comments on pull request 209, made after the merge, each tried on the merged code in the local runtime. Made-up people, a stand-in for the model. Run from anywhere. */
const ROOT = new URL("../../../../../../", import.meta.url);
const { pilot, ONE, TWO, OPERATOR, REQUEST, answer } = await import(new URL("apps/composer/worker/pilot/test/harness.mjs", ROOT).href);
const { run } = await import(new URL("apps/composer/scripts/pilot-operator.mjs", ROOT).href);
const say = (what, value) => console.log(`   ${what}: ${typeof value === "string" ? value : JSON.stringify(value)}`);
const all = (n, send) => Promise.all(Array.from({ length: n }, send));
const seen = async (p, code) => { const { paused, findings, sessions } = await p.status(); const s = sessions.filter((x) => x.code === code).at(-1); return { paused, findings, requests: s.requests, refused: s.refused }; };
const NO_COUNT = [["ledger.mjs", "INSERT OR REPLACE INTO counts ", "INSERT OR REPLACE INTO no_such_table "]];
const NO_ROW = [["ledger.mjs", "INSERT INTO unanswered ", "INSERT INTO no_such_table "]];
const UNTOLD = [["worker.mjs", "await ledgerOf(env).answered(counted);", 'throw new Error("the ledger was not reached");']];

console.log("1. Naming a lost count on a ledger that cannot write counts takes that reconciliation's money back with it");
let p = await pilot({ edits: NO_COUNT });
await p.open(); await p.propose();
say("naming it", (await p.act("reconcile", { entries: p.log(), accept: ["uncounted:P1"] })).status);
say("calls not yet compared", (await p.status()).unchecked);
say("the same without the name", (await p.act("reconcile", { entries: p.log() })).json);
say("calls not yet compared", (await p.status()).unchecked);
await p.stop();

console.log("2. `watch` started without a sign-in");
say("it", await run(["watch"], { accessToken: () => { throw new Error("no sign-in"); }, log: () => {}, wait: async () => false }).then(() => "goes on", (e) => `ends at once, and says: ${e.message}`));

console.log("3. A benchmark request that cannot be written down");
p = await pilot({ edits: NO_ROW });
await p.open(OPERATOR, { purpose: "benchmark-a" });
say("answer", (await p.propose(OPERATOR)).json.error); say("status", await seen(p, "A1"));
await p.stop();

console.log("4. A press at a pause whose count cannot be written, then named on a mended version");
p = await pilot();
await p.open();
p.provider.reply = () => ({ reject: { message: "connection reset" } }); await p.propose();
await p.restart({}, NO_COUNT); await p.propose(); await p.restart({}, []);
say("before", await seen(p, "P1")); await p.act("reconcile", { entries: p.log(), accept: ["uncounted:P1"] }); say("after", await seen(p, "P1"));
await p.stop();

console.log("5. A malformed request");
p = await pilot();
await p.open(); await p.open(TWO);
await all(19, () => p.propose());
const BAD = { ...REQUEST, messages: "none" };
say("not paused, answer", (await p.propose(ONE, BAD)).json.error); say("status", await seen(p, "P1"));
await p.advance(61_000);
p.provider.reply = () => ({ reject: { message: "connection reset" } }); await p.propose(TWO);
p.provider.reply = () => ({ result: answer() });
say("paused already, by the other person's unclear call", await seen(p, "P1"));
say("malformed now, answer", (await p.propose(ONE, BAD)).json.error); say("status", await seen(p, "P1"));
say("again, answer", (await p.propose(ONE, BAD)).json.error); say("status", await seen(p, "P1"));
await p.stop();

console.log("6. An instance that could not tell the ledger of a benchmark's answer");
p = await pilot({ edits: UNTOLD });
await p.open(OPERATOR, { purpose: "benchmark-a" });
say("answers", [(await p.propose(OPERATOR)).status, (await p.propose(OPERATOR)).json.error]); say("status", await seen(p, "A1"));
await p.stop();
