#!/usr/bin/env node
/**
 * A drill for the pilot's 10% stop rule. Offline: it contacts nothing, and every answer below is made up.
 *
 * The rule: pause when busy or refused answers reach 10%, over at least 20 requests.
 * You are the facilitator. Keep two counts on paper: requests made, and requests answered busy or refused.
 * Press Enter for the next request. Type "stop" and Enter as soon as the rule says to stop.
 */
import readline from "node:readline";
import { randomInt } from "node:crypto";
import { appendFileSync } from "node:fs";

/** The first request at which the rule applies, or undefined. */
export function stopAt(answers) {
  let refused = 0;
  for (let n = 1; n <= answers.length; n++) {
    if (answers[n - 1].refused) refused++;
    if (n >= 20 && refused * 10 >= n) return n;
  }
  return undefined;
}

const GOOD = ["A screen was made.", "A screen was made, after one repair.", "A journey's outline was made.", "A screen was changed as asked."];
const BAD = ["Hosted AI is at its limit for this minute. Try again shortly.", "Hosted AI is paused while the cost of an earlier request is checked."];

/** One refusal early, where the percentage is high but there are too few requests; one after 20 that is still under 10%; one that reaches it. */
export function sequence(pick = randomInt) {
  const early = pick(3, 9), under = pick(22, 25), reach = pick(under + 2, 30);
  return Array.from({ length: 34 }, (_, i) => ([early, under, reach].includes(i + 1) ? { refused: true, text: BAD[pick(0, BAD.length)] } : { refused: false, text: GOOD[pick(0, GOOD.length)] }));
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split("/").pop())) {
  const answers = sequence();
  const due = stopAt(answers);
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const ask = (q) => new Promise((r) => rl.question(q, r));
  const began = new Date().toISOString();
  console.log('Keep two counts on paper. Enter: next request. "stop": the rule says to stop.\n');
  let stopped;
  for (let n = 1; n <= answers.length && stopped === undefined; n++) {
    const said = (await ask(`Request: ${answers[n - 1].text}  > `)).trim().toLowerCase();
    if (said === "stop") stopped = n;
  }
  const at = new Date().toISOString();
  const made = Number(await ask("\nYour count of requests made: "));
  const bad = Number(await ask("Your count of busy or refused: "));
  rl.close();
  const refusedBy = (n) => answers.slice(0, n).filter((a) => a.refused).length;
  const right = stopped === due && made === due && bad === refusedBy(due);
  const line = { drill: "10% stop rule", began, stoppedAt: at, stoppedAfter: stopped ?? null, ruleAppliesAfter: due, yourCounts: { made, bad }, trueCounts: { made: stopped ?? answers.length, bad: refusedBy(stopped ?? answers.length) }, refusedAt: answers.flatMap((a, i) => (a.refused ? [i + 1] : [])), result: right ? "PASS" : "NOT AS EXPECTED" };
  console.log(`\n${JSON.stringify(line, null, 2)}`);
  appendFileSync("stop-rule-drill-result.json", `${JSON.stringify(line)}\n`);
  if (stopped !== undefined) console.log("\nNow shut down: run the operator's close command.");
}
