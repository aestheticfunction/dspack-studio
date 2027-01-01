# H4: the pilot counts its requests, and pauses itself

1 January 2027. Increment 2 of [PRE-ACTIVATION-ASSESSMENT.md](PRE-ACTIVATION-ASSESSMENT.md) (section 5), by P-7 and P-8 of [A6-DECISIONS.md](A6-DECISIONS.md), section 57. **Implementation complete: independently accepted, merged as `a59efe3f`, and closed (section 10). Outstanding: that it works in a real deployment of the pilot. None has been made with it, and none is authorized.** *(Corrected at closure. Sections 1 to 9 are as they were reviewed, but for the marked corrections.)* Base: `725d84a6`. Evidence: [request-count-evidence/](request-count-evidence/).

**Until this is deployed, the facilitator's tally sheet stays in use.**

## 1. What it does

In each session the ledger keeps two counts: requests answered, and how many of them were busy or refused. At 1 in 10 over at least 20, it records a finding, `stop-rule:P1`. The pause that exists does the rest: nobody can generate until the operator names it. Then the count starts again from zero.

| File | What changed |
|---|---|
| `ledger.mjs` | Two new tables, made with `CREATE TABLE IF NOT EXISTS`; the class is the same, so there is no migration. Counting and judging, in one transaction. What `reconcile --accept` clears. Four figures for each session in `status` |
| `worker.mjs` | Tells the ledger when a request is let in, and what it was answered |
| `config.mjs`, `refusals.mjs` | The two numbers. One sentence |
| `pilot-operator.mjs` | `watch`. Against a Worker that does not count yet, it says so and names the tally sheet |

**`reserve`, `settle`, `hold`, `open` and `close` are as they were, line for line.** `reconcile` has two lines more, after everything it does with money. `tend`, which ends sessions and records a shutdown, has one more, after both. `stopped` has one more reason to stop, and none less.

## 2. When a count is lost

The owner's condition: the person keeps the answer they have, and nothing more is generated unseen. *(Added at closure, because the review could not find it: it came with the owner's assignment, in words that `PROMPT-H4.md` does not have. They are in [A6-DECISIONS.md](A6-DECISIONS.md), section 59.)*

**The existing pause is enough for this, once the ledger knows that a count is missing.** It stops everyone, survives a deployment and a rollback, is shown in `status`, and ends only by name. What it lacked was the knowledge: if the Worker cannot reach the ledger, the ledger hears nothing. So a request is now **written down before anything is sent for it, and crossed off in the same transaction that counts it.** The ledger treats money in the same way: reserve, then settle. That is the second table. A row is there only while its request is being answered.

| What fails | The person | The next request | The operator sees |
|---|---|---|---|
| The ledger cannot write the count | Has the answer | **Refused, at once, for everyone** | `uncounted:P1` |
| The Worker cannot reach the ledger | Has the answer | **Refused, at once, by that instance of the Worker,** until the ledger has been told. Another instance: the limit below | `uncounted:P1`, within 2 minutes of the request |
| The Worker dies with the request | – | The same limit. Its call pauses everyone already after 75 seconds, as before | Both |
| The request cannot be written down at the start | Refused as `paused`. **Nothing was sent,** so there is no answer to keep | Refused | `uncounted:P1` |
| The ledger cannot keep the counts at all | – | Refused, for everyone. **A shutdown and a settlement are still recorded:** a fault in the count undoes neither | `paused`, with nothing listed |

**The limit.** When the Worker that lost the count is also gone, or another instance serves the next request, the ledger learns of it only when the request's own time has passed: two calls and 30 seconds, **2 minutes** for the present model. Until then others can generate. Their requests are written down and counted, so they are not unseen. The ledger has the same tolerance for a call whose Worker died.

**Resuming:** `reconcile --accept uncounted:P1`. What is not known is counted as one request more, refused, as an unclear call counts for its whole reservation. A version that cannot write the count cannot be resumed on. *(Corrected at closure, N-2: naming it adds nothing for two kinds of loss: a request that could not be written down, and was not sent, and a press at a pause whose count failed. The count is then one refusal short for each.)*

**Decided here: a lost count does not pause a benchmark session.** It is shown, as `uncounted`. The reason is the one given for the rule itself: a pause halfway would leave a paid stage incomplete.

*(Corrected at closure, N-3 and N-4.)* **That holds for the count of an answer. Two losses do pause a benchmark, and everyone with it, as `uncounted:A1`, until it is named:** a request that cannot be written down before it is sent, and a press at a pause whose count cannot be written. An instance of the Worker that could not tell the ledger also refuses a benchmark, until it has told it.
**A benchmark's lost counts are never cleared:** there is no finding to name. Each leaves a row in the ledger for good, with its session and the time by which it was due.

## 3. What counts

As the assignment has it. Where it left room:

- **Whoever was let in is counted,** also if the session ends before the answer. Only a malformed request and a used-up budget are then left out.
- **A used-up budget is left out also when a first call was made** and only the second did not fit ("any budget refusal").
- **`paused` counts once for each pause and each session.** A press that meets the same pause again is neither a request nor a refusal. A request that was already under way is always a request.
- **While the ledger cannot be told, that Worker's `paused` answers are not counted.** Nothing could write them.
- *(Added at closure.)* **While generation is already paused, a malformed request is a press like any other.** It is answered `paused` before it is read, so it counts once for that pause. Otherwise a malformed request is never counted.

## 4. The count made by hand

A scripted session of 27 requests ([session.txt](request-count-evidence/session.txt)). This count was made by hand, from the answers alone, and then compared with what `status` said:

| Requests | Answered | Requests | Busy or refused |
|---|---|---|---|
| 1, 2 | Proposals | 2 | 0 |
| 3 | Prose, twice: one request, two calls | 3 | 0 |
| 4 | Declined by the model | 4 | 0 |
| 5 | Malformed: not counted | 4 | 0 |
| 6 | A repair | 5 | 0 |
| 7, 8 | This minute's limit | **7** | **2** |
| 9 | The connection failed: generation pauses | 8 | 2 |
| 10 | Paused | 9 | 3 |
| 11, 12 | The same pause | **9** | **3** |
| 13 to 21 | Proposals. 3 in 18, and not yet 20 requests | **18** | **3** |
| 22, 23 | Proposals. **3 in 20: pause** | **20** | **3** |
| 24 | Paused: another pause | 21 | 4 |
| 25 | The same pause | **21** | **4** |
| | *The operator names it* | 0 | 0 |
| 26, 27 | Proposals | **2** | **0** |

**`status` says the same at all six stops** (bold). On the version before the count, requests 24 and 25 are answered with proposals ([session-before.txt](request-count-evidence/session-before.txt)).

## 5. Verification

Everything ran in the local Worker runtime, with made-up people and a stand-in for the model. No request left the machine.

| | Result |
|---|---|
| **Failing first** | On the base's own sources the 32 new tests of the Worker, the extended privacy test and the 4 new tests of the script fail; the other 162 pass (`before-*.txt`). Most fail because `status` shows no count. That the old version does not pause is shown by section 4 |
| After it | `worker/pilot` 123 of 123, `pilot-deploy.test.mjs` 76 of 76 (`after-*.txt`) |
| **Negative controls** | **145, all caught** ([controls.txt](request-count-evidence/controls.txt)): the 86 there were, unchanged, and 59 new. **The one asked for, a failed write followed by another request, is "after a failed write, the next request is let through".** In the first round 8 of the new ones were missed, each for a fault in the control or in how its test failed. One showed that two lines enforce the same rule, so it now takes out both |
| **Spending** | 18 cases on both versions, with every answer, every stored call and every reconciliation compared: **none differs.** The comparison sees a price changed by one nanodollar ([spending.txt](request-count-evidence/spending.txt)) |
| **Deployment and rollback** | With the earlier version's own files: its tables are the same, row for row, under this one. Back on it, the finding still stops generation and cannot be cleared ([rollback.txt](request-count-evidence/rollback.txt)) |
| Every workspace's unit tests; type checks; the page test that shows the pilot's refusals | Pass: 2712 in `composer`, 12 of 12 page tests ([local-verification.txt](request-count-evidence/local-verification.txt)) |

The other page tests were left to CI: no page's file changed.

**One existing test had to change, although none was to.** "At most eighteen calls start in a minute" sent 22 requests from one person, 4 of them refused. That is 18% of more than 20, so by this rule the pilot must pause, and the test's last request was refused. The 22 now come from two people. **Its assertions and numbers are as they were.** The privacy test was extended, as asked.

**Two tables, and not one.** The second is the one of section 2.

## 6. Seen only at the next authorized deployment

- The two tables appear in the real ledger, and its shutdown, its sessions and what was spent are the same before and after. `status` then shows `requests` for each session, at 0.
- `watch` with the real `cloudflared` and Access: it was run only against the Worker in the local runtime.
- A first request on Cloudflare itself is counted. That needs a session and a paid call, each with its own authorization.

## 7. Limits

- **The stop rule is as good as its two numbers.** With few people it is reached mainly through the 18 calls a minute.
- **`watch` only tells.** If nobody watches, generation is paused all the same.
- **An answer waits for its count,** as it already waits for its settlement. If the ledger is slow, so is the answer.
- **What is stored for the count:** for each session its number, the two counts, and two marks (this pause is counted; the rule applied). While a request is being answered, also its session and by when it must be counted. That row is deleted with the count. *(Corrected at closure, N-4: if the count is lost, a pilot session's row stays until the operator names it, and a benchmark's stays for good.)*

## 8. For the independent reviewer

```bash
git diff 725d84a6 -- apps
pnpm install --frozen-lockfile
pnpm --filter composer exec vitest run worker lib/pilot-deploy.test.mjs lib/hosted-ai-safety.test.mjs
node apps/composer/worker/pilot/test/controls.mjs "stop rule" "count lost" watch privacy     # all of them without a name: about 3 minutes
E=docs/repositioning/d1-publication/functional/request-count-evidence
node $E/session.mjs; node $E/session.mjs --before; node $E/rollback.mjs; node $E/spending.mjs   # need 725d84a6 in the clone
```

Worth attacking: a way to generate after a lost count that section 2 does not name; a request counted twice, or to the wrong session; whether `tendCounts`, which runs at every request beside what records a shutdown, can still hold one up; and whether the 2 minutes are acceptable.

## 9. How gstack, pstack and tstack were applied

Read as text from public copies; nothing of theirs was run. Revisions: [request-count-evidence/README.md](request-count-evidence/README.md).

| | Where it shows |
|---|---|
| pstack `tdd` | The tests were written and failed before the code |
| pstack `principle-make-operations-idempotent` | "What if the previous run crashed at every possible point?" gave section 2. An answer told twice is counted once |
| pstack `principle-boundary-discipline` | The Worker says what was answered. Only the ledger judges |
| pstack `principle-subtract-before-you-add` | The existing pause, findings and `reconcile`; no spending function touched. A first design that let the Worker try again at once was left out |
| gstack `review/gate-integrity` | The changed test is named in section 5. No exception is swallowed: each becomes a finding, or stops the Worker that met it |
| tstack `full-stop` | Its guardrail only: never merge. It ends at the draft, for review |

## 10. Accepted, merged and closed (1 January 2027)

| | |
|---|---|
| The independent review | `00edaae6`: **ACCEPT, for the implementation.** No blocking defect. Preserved unedited: [../request-count-review/REVIEW.md](../request-count-review/REVIEW.md) |
| The merge | Pull request 209 at the accepted head `03b52857`, as `a59efe3f0445d7ee90536049a58cd001321d57f3`. **`main`'s tree is `458702f9`, the one that was reviewed and that CI had tested** |
| CI | The pull request: 53066755212. `main`: 53096956655, with the ten-minute check that hosted AI stays off. **Each passed on its first and only attempt,** with the same counts: 2712 unit tests in `composer`, 123 of them `worker/pilot`; 2921 page tests; none failed |
| Public Composer | Deployed by its usual path as `7377036d`. **The same Worker code and settings, and the same 29 files,** but for the identifiers that every build draws anew. Hosted AI off |
| The pilot | Still `f64d0099`, off. Its settings, hostname, Access and gateway as before. **Nothing ran its Worker or its ledger** from just before the merge until after `main`'s CI. What the ledger holds can be read only with the operator's sign-in, and was not |
| Everything else | `af-site`, the exhibit and `regular-superhero`: the same versions, settings and hostnames. Credit unchanged |

Evidence: [request-count-closure-evidence/](request-count-closure-evidence/).

**The owner's dispositions** ([A6-DECISIONS.md](A6-DECISIONS.md), section 59):

| | Disposition |
|---|---|
| **L-1, the time a lost count may go unseen** | **Accepted, for the supervised Pilot A only.** To be looked at again with the final pilot model and budgets |
| **L-2, the benchmark** | **Accepted as implemented: counted and shown only.** Every safeguard of money, accounting, shutdown and reconciliation must stay whole. The two paths that still pause it, and the rows that stay, are now in section 2 |
| **L-3, the changed test** | Accepted |
| **N-1, N-7, N-9, and trying again at once** (the review's section 4.4) | Deferred. Not implemented |
| **N-2 to N-6, N-8** | Words, corrected here and in [PILOT-A-OPERATIONS.md](PILOT-A-OPERATIONS.md), sections 4, 5 and 10 |

**L-1, as it was measured by the review, with two instances of the Worker before one ledger:**

| | |
|---|---|
| **When it can happen** | One instance fails to tell the ledger, and another serves the next requests. The first refuses everyone from its next request on |
| **How long** | **120 seconds** from when the lost request was asked (measured: 120 008 ms). 75 seconds if the Worker died during a call |
| **How much** | **36 calls at most,** the lost request's own included; 35 by others were measured. All 36 were reserved, settled and explained, for 0.1323 USD at the test's request size. The other requests are counted |
| **What limits the money, whatever the count does** | Each call is reserved at the most it can cost before it is sent: at most 0.258048 USD for the present model. **Every limit binds as at any other time:** 4 USD a session and a person's day, 8 USD a participant, 8 USD a day, 30 USD the pilot, 18 calls a minute. 35 of the dearest calls would be 9.03 USD, so the day's 8 USD stops them first. A call whose cost is unproven still stops everyone at once |
| **What is lost** | The outcome of one request in one session's count |
| **It depends on the model** | Twice the model's time limit, and 30 seconds. **Claude Haiku 4.5: 120 s and 36 calls. Haiku 5.5: 210 s and 72. Sonnet 5.6: 270 s and 90.** Choosing another model changes it without a line of this code changing |

**Copilot,** started by GitHub when the pull request left draft, made six comments after the merge. Each was tried on the merged code (`merge/copilot-claims.txt`). **All six describe what the code does. None lets anything be generated or spent that should not be.** They are left unanswered on the pull request.

| | Known before |
|---|---|
| A benchmark is paused by a request that cannot be written down; an instance that could not tell refuses a benchmark too | Yes: N-3 and N-7, accepted with L-2 |
| Naming a press at a pause that could not be counted adds nothing | Yes: N-2, corrected above |
| Naming a lost count where counts cannot be written takes the whole reconciliation back, its money included. *Copilot calls this serious* | Yes: the review's section 6. **Nothing is lost:** the calls stay uncompared at what they were, and the same command without the name reconciles them |
| **`watch` started without a sign-in ends at once and says so.** It waits for a new sign-in only once it has run | **No.** In the guide now. Not corrected in the code |
| **A malformed request counts as a press while generation is already paused** | **No.** In section 3 now. Composer sends none. At most one request and one refusal for each pause, as for a press. Not corrected in the code |

**Operational readiness is outstanding.** It needs the separately authorized deployment of the pilot, and there what section 6 lists. **Until then the tally sheet stays in use.**
