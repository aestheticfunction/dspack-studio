/**
 * This review's own negative controls. Each takes one rule out of the SHIPPED code in the bundle (REVIEW_MUTATE: an exact
 * text, matched once, replaced), runs one of this review's probes, and expects that probe to fail. No file is changed.
 * A control that leaves its probe passing means the probe does not see that rule.
 *   node controls.mjs            all      node controls.mjs <words of a name>   those
 */
import { spawnSync } from "node:child_process";
const C = [
  // The stop rule itself.
  ["the rule records no finding", "rule.mjs", [['this.find(now, "stop-rule", session);', "void 0;"]]],
  ["one in ten becomes more than one in ten", "rule.mjs", [["refused2 * STOP_RULE.oneIn >= requests", "refused2 * STOP_RULE.oneIn > requests"]]],
  ["no minimum of twenty", "rule.mjs", [["requests >= STOP_RULE.requests && ", ""]]],
  ["every press while paused is counted", "rule.mjs", [["|| again && atDoor) return;", ") return;"]]],
  ["a used-up budget counts as a request", "rule.mjs", [['var NOT_COUNTED = ["invalid-request", "session-budget", "participant-budget", "day-budget", "pilot-budget"];', 'var NOT_COUNTED = ["invalid-request"];']]],
  ["the minute's limit is not counted as refused", "rule.mjs", [['var REFUSED = ["busy", "rate-limited", "paused", "uncounted"];', 'var REFUSED = ["busy", "paused", "uncounted"];']]],
  ["any name clears a count's finding", "rule.mjs", [[".filter(({ key }) => accept.includes(key)).map(({ key }) => key.split(\":\"));", ".filter(({ key }) => accept.length > 0).map(({ key }) => key.split(\":\"));"]]],
  ["a benchmark session is paused by the rule", "rule.mjs", [['.purpose === "pilot") this.find(now, "stop-rule", session);', '.purpose !== "") this.find(now, "stop-rule", session);']]],
  // A failed count write, and generation asked for after it.
  ["after a failed write the request is not marked as lost at once", "failures.mjs", [['this.sql.exec("UPDATE unanswered SET due = ? WHERE id = ?", now, id);', "void 0;"]]],
  // Two lines enforce this one: the Worker's own check, and the finding the ledger records when it cannot write the request down, which `reserve` then refuses by.
  ["a request that was not written down is sent all the same (the Worker's check alone)", "failures.mjs", [['  if (!id) return refused("paused");', ""]]],
  ["a request that was not written down is sent all the same (both lines)", "failures.mjs", [['  if (!id) return refused("paused");', ""], ['this.atomically((now) => this.find(now, "uncounted", session));', "void 0;"]]],
  ["a ledger that cannot record the finding does not stop", "failures.mjs", [["return this.uncountable || this.one(", "return this.one("]]],
  // A shutdown while counts fail.
  ["a failing count is not kept apart from what records a shutdown", "failures.mjs", [["      this.uncountable = true;", '      throw new Error("the counts failed");']]],
  // The gap between instances.
  ["an instance that could not tell the ledger lets the next request in", "gap.mjs", [['  if (untold.size > 0) return refused("paused");', ""]]],
  ["a request past its time is not found", "gap.mjs", [["AND s.purpose = 'pilot'\", now)) this.find(now, \"uncounted\", session);", "AND s.purpose = 'pilot'\", now)) void 0;"]]],
  ["a request is counted each time it is told", "gap.mjs", [['this.one("DELETE FROM unanswered WHERE id = ? RETURNING session", id);', 'this.one("SELECT session FROM unanswered WHERE id = ?", id);']]],
  ["a request's time is five minutes, not two", "gap.mjs", [["now + CALLS_PER_REQUEST * modelFor(model).timeoutMs + LAPSE_GRACE_MS", "now + 300000"]]],
  // Rollback.
  ["the rule's finding is not among the findings an earlier version stops for", "rollback.mjs", [['this.find(now, "stop-rule", session);', "void 0;"]]],
  ["a lost count pauses nothing, so nothing waits for the candidate's return", "rollback.mjs", [["AND s.purpose = 'pilot'\", now)) this.find(now, \"uncounted\", session);", "AND s.purpose = 'pilot'\", now)) void 0;"]]],
  // The benchmark's exemption.
  ["a benchmark's lost count pauses like a pilot's", "benchmark.mjs", [["WHERE u.due <= ? AND s.purpose = 'pilot'\", now))", 'WHERE u.due <= ?", now))']]],
  // Spending: the comparison with 725d84a6 sees a change in the candidate alone.
  ["one price is a nanodollar higher", "spend.mjs", [["input: 1050, output: 5250", "input: 1051, output: 5250"]]],
  ["nineteen calls a minute", "spend.mjs", [["var CALLS_PER_MINUTE = 18;", "var CALLS_PER_MINUTE = 19;"]]],
  ["nineteen calls a minute, seen in the gap as well", "gap.mjs", [["var CALLS_PER_MINUTE = 18;", "var CALLS_PER_MINUTE = 19;"]]],
  // The table of requests under way.
  ["the row is deleted outside the count's transaction", "pending.mjs", [['const asked = this.one("DELETE FROM unanswered WHERE id = ? RETURNING session", id);\n        if (asked) this.count(now, asked.session, answer);', 'const asked = this.one("SELECT session FROM unanswered WHERE id = ?", id);\n        if (asked) { this.ctx.storage.sql.exec("DELETE FROM unanswered WHERE id = ?", id); try { this.count(now, asked.session, answer); } catch {} }']]],
];
const want = process.argv.slice(2);
const chosen = C.filter(([name]) => want.length === 0 || want.some((w) => name.includes(w)));
let missed = 0;
for (const [name, probe, mutate] of chosen) {
  const run = spawnSync(process.execPath, [probe], { env: { ...process.env, REVIEW_MUTATE: JSON.stringify(mutate) }, encoding: "utf8", timeout: 600_000 });
  const out = `${run.stdout}${run.stderr}`;
  const fails = out.split("\n").filter((l) => l.startsWith("FAIL")).map((l) => l.slice(5).split("  [")[0]);
  const threw = /must match exactly once|no such entry/.test(out) ? "THE CONTROL DID NOT APPLY" : run.status !== 0 && fails.length === 0 ? (out.split("\n").find((l) => /Error/.test(l)) ?? "the probe stopped").trim().slice(0, 140) : "";
  const caught = run.status !== 0 && threw !== "THE CONTROL DID NOT APPLY";
  if (!caught) missed += 1;
  console.log(`${caught ? "caught" : "MISSED"}  ${name}  (${probe}: ${fails.length} checks fail${threw ? `; ${threw}` : ""})`);
  for (const f of fails.slice(0, 3)) console.log(`          ${f}`);
  if (fails.length > 3) console.log(`          ... and ${fails.length - 3} more`);
}
console.log(`\n${chosen.length} controls, ${missed} missed`);
process.exitCode = missed ? 1 : 0;
