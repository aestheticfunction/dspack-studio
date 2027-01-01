# Independent acceptance review: H4, the request count and the pause (PR #209)

**Implementation: ACCEPT.** No blocking defect was found. **Two things in it are decisions that the owner has not taken, and this review does not take them:** how long a lost count may go unseen (two minutes, section 4), and that a benchmark session's lost count pauses nothing (section 5). Neither needs a correction on engineering grounds. Each has a smallest change, named below, if the owner decides against it; that change would need its own review.

**Operational readiness: not established, and not accepted here.** Nothing in this review ran on Cloudflare. Section 11.

Made on 1 January 2027 (UTC), in one session that had not seen the implementer's work. `[run]`: made to happen here, in the local Workers runtime, output kept under [outputs/](outputs/). `[read]`: from the source or a record. `[github]`: read from GitHub by GET. Nothing in the candidate was changed, CI was not rerun, nothing was merged, deployed, provisioned, activated or paid for, and no model was called. Every provider in these probes is synthetic.

## 1. For the owner

| | What it is | This review's finding | If you decide against it |
|---|---|---|---|
| **The two minutes** | When the instance of the Worker that answered cannot tell the ledger, other instances go on generating until the request's own time has passed: 120 s from when it was asked | **Bounded detection latency, not a fail-open implementation.** At most 36 calls start in it, the lost request's own included; every one is reserved and settled; no spending limit is passed. One part is preventable: the instance does not try again until its next request (section 4) | **A bounded retry in `tell`**, about six lines in `worker.mjs`, no change to the ledger. It closes the passing-fault case to about a second. It cannot shorten the two minutes for a Worker that died |
| **A benchmark's lost count** | Shown as `uncounted`, and pauses nothing | **No effect on benchmark integrity, and no spending, accounting, shutdown or reconciliation safeguard is weakened** (section 5). It is wider than the assignment's exemption, which was for the percentage rule alone. It does not hold on two paths, and the record does not say so | **Delete the two `s.purpose = 'pilot'` filters** in `tendCounts` and `acceptCounts`: a benchmark's lost count then pauses and is named like a pilot's |
| **The changed test** | "At most eighteen calls start in a minute" now sends its 22 requests from two people | **Its purpose is kept, and it is stronger than before** against a limit made per session. Unchanged, it fails on the candidate at its last line only, because one person's 4 refusals in 22 now pause the pilot (section 7) | – |

My recommendation, for what it is worth to the decision: accept the two minutes for the supervised pilot, with the retry as an improvement that can wait; accept the benchmark exemption as built, with its two sentences corrected.

## 2. What was reviewed, and its identities

| | Stated | Found |
|---|---|---|
| Pull request | #209, draft | `[github]` Open, draft, not merged. One commit. Head branch `claude/inspiring-mccarthy-3b7v4g` |
| Candidate | `03b52857` | `[github]` `03b52857d68af23664ee65a0c9466c6ed6322aa0`, tree `458702f9`, its one parent `725d84a6`, signature verified. 26 files, +2952 −26; outside `docs/`, 8 files |
| Baseline | `725d84a6` | `725d84a606bd08a657dd2c7d0f3ab19ab6ade3f4`: `main`, and the candidate's parent |
| CI | Run 53066755212, attempt 1 | `[github]` `success`, event `pull_request`, head `03b52857`. Attempt 2 does not exist (404), and it is the only run GitHub lists for that commit. It checked out `66a1cc12`, "Merge 03b52857 into 725d84a6", **whose tree is `458702f9`, the candidate's own**: what CI tested is the candidate, byte for byte. `test` and `protocol-p0` passed; `production-hosted-ai-off` is skipped on a pull request, as on every one |
| CI's totals | 2712 unit tests in `composer`, 123 of them `worker/pilot`, 76 `pilot-deploy`; 2921 page tests in six suites | `[github]` From the job's log: `composer` 2712 passed, 4 skipped (`main`'s run 53030651338: 2676 and 4); `pilot.test.mjs` 99 and `cost.test.mjs` 24; `pilot-deploy.test.mjs` 76; page tests 111, 294, 91, 2318, 97, 10, with 4 and 5 skipped, **the same six figures and the same skips as `main`'s run**. No failure, no retry |
| The candidate's evidence | 15 files and `SHA256SUMS` | `[run]` 15 of 15 verify. `session.txt`, `session-before.txt`, `rollback.txt` and `spending.txt` come out the same when their scripts are run again here (times aside) |

[ci/runs.txt](ci/runs.txt), [outputs/integrity/](outputs/integrity/).

**Read:** the assignment (`release/PROMPT-H4.md`) and the plan (`release/PLAN.md`), both at `d9eaf13c` on `claude/intelligent-ramanujan-27ueah`; `functional/PRE-ACTIVATION-ASSESSMENT.md`, section 5; `functional/A6-DECISIONS.md`, sections 55 to 57 (P-7, P-8); at the candidate, `functional/REQUEST-COUNT.md`, its evidence, and `functional/PILOT-A-OPERATIONS.md` whole; the diff of `apps/` line by line, and `ledger.mjs` and `worker.mjs` whole. Skill packs: [skills.md](skills.md).

**How the decisions bear on it.** P-7: at 10% generation pauses by itself and only the operator resumes; the increment must deal with requests at once, requests under way, persistence, repeated refusals and a rollback. P-8: a used-up budget is not a refusal. The plan's decision 1, accepted by dispatching the prompt unchanged: the pause acts on pilot sessions only. The assignment settles seven more points, among them (5) "Counting never changes an answer. If the count cannot be written, the person still gets the answer that was made."

**What the written assignment does not contain** is any requirement about what follows a lost count. The candidate's record gives one as "the owner's condition: the person keeps the answer they have, and nothing more is generated unseen", and builds its section 2, a second table and a second finding on it. I could not find that condition in any record I can read (finding U-3). The machinery is sound, and it is the subject of half of this review; its warrant should be written down at closure.

## 3. Priority 1: the rule itself

`[run]` The shipped entry and everything it imports, **unmodified**, in the Workers runtime (workerd, through miniflare), behind this review's own wrapper and harness, not the author's: its own keys, tokens, synthetic provider and clock. **Two instances of the Worker, each with its own module state, in front of one ledger**, which the author's harness does not have (finding N-1).

| [probes/rule.mjs](probes/rule.mjs), 98 checks, 98 passed | |
|---|---|
| The threshold | 19 requests with 5 refused: no pause. The 20th with 2 refused in all: answered, then everyone is refused on both instances and no call is made. 20 with 1 and then a refused 21st: no pause. Away from twenty: 29 with 2 is not, 30 with 3 is |
| The minimum | Nothing pauses under 20 requests, whatever the share |
| Whose session | A request is counted to the session it arrived in, also when that session was closed and a new one for the same person opened before the ledger heard of the answer |
| What counts | Unusable output, a declined request and a failed call are requests. Over the minute's limit and the gateway's busy answer are refused. A pause is one refusal for each pause and session, however often and through whichever instance the person presses; the next pause is another. Not counted: no sign-in, no session, ended, revoked, not POST, seven malformed bodies, loading the page, a used-up budget, also where only the second call did not fit |
| One request is one | A parse retry is one request with two calls; a repair is another request |
| At once | Ten at once, five through each instance, are ten: ten rows while under way, none after. Two at once, either of which crosses the threshold: one finding, one row in `findings` |
| Under way at the pause | They finish, are settled at their cost and counted; their second call is refused; nothing is left unclear |
| The operator | A participant cannot reconcile. Ten tries with no name or a wrong one clear nothing (`all`, `stop-rule`, `stop-rule:P2`, `uncounted:P1`, another case, a trailing space, `%`). The full name clears it; the count is then zero, and what it had come to is in the operator's acts |
| Shutdown | `close` does not clear the finding. After a shutdown and a new version no session opens for anyone until it is named |
| Kept | The counts and the finding survive a new version, a version that is off, and a rollback |
| One participant alone | 22 at once: 18 answered, 4 over the limit, then paused at 4 in 22 |
| Benchmark | Counted and shown (`stopRule: true` at 5 in 23), never paused by its own count |

The sentence a person reads, "Hosted AI is paused while earlier requests are checked. Tell your facilitator.", is true of every cause. No code was added: the benchmark harness's list of the pilot's refusals is unchanged and still matches.

`[run]` **The hand count.** From the answers of the candidate's scripted session alone ([outputs/author/session.txt](outputs/author/session.txt)), counted here without its table: 7 requests and 2 refused at stop A, 9 and 3 at B, 18 and 3 at C, 20 and 3 at D (paused), 21 and 4 at E, 2 and 0 at F. `status` says the same at all six.

## 4. Priority 2: the two minutes

### 4.1 What happens

`[run]` [probes/gap.mjs](probes/gap.mjs), 51 checks, 51 passed. Instance b answers a request and its word to the ledger (`answered`) does not arrive. The fault is outside the shipped code.

| | |
|---|---|
| The person | Has the same answer, byte for byte |
| Instance b | Refuses everyone from its next request on. It tries to tell the ledger again each time, and asks it nothing else |
| The ledger | Holds the request as under way until **120 004 ms** after it was asked: two calls of 45 s and 30 s of grace |
| Instance a, until then | **Lets both people generate.** Their requests are written down and counted |
| 1.5 s before that time | Still generating through a |
| At that time | Refused through a, for everyone, with no help from b: `uncounted:P1`. Measured from asked to paused: **120 008 ms** |
| With nobody asking at all | The ledger's own alarm, once a minute and not shortened for the test, writes the finding within the minute (60 s of real time in this run) |

### 4.2 The most that can pass

| | Bound | Measured |
|---|---|---|
| **Time** | 120 s from when the lost request was asked, so 30 to 120 s after its answer. Sooner if anything else stops first: its own unclear call at 75 s when the Worker died with a call under way, the stop rule on another session, any call whose cost is unproven | 120 008 ms; 75 s in the died-Worker run |
| **Calls** | 18 start in any minute, across all sessions, so **36 in the 120 s, the lost request's own one or two among them: 34 or 35 by others** | 36 started, 35 by others. A 37th half a second before the time was refused by the minute's limit, not yet by the pause |
| **Requests** | Those beyond the limit are refused, cost nothing, and are counted as refused to their own sessions | One of the other two people reached the stop rule by them inside the gap: `stop-rule:P2` beside `uncounted:P1` |
| **Money** | **No limit is raised or passed.** Each call is reserved at the most it can cost before it is sent. On paper 35 calls at the dearest a pilot call can be, 0.258048 USD (204 800 input tokens and 8 192 output tokens of Claude Haiku 4.5), are 9.03 USD of reservations, so the pilot's day limit of 8 USD binds first, and 4 USD for any one session or person's day. At "a few cents" a request (the operations guide, section 8): 1 to 2 USD | 36 of 36 settled at their cost, nothing unclear: 0.1323 USD in all at the harness's request size. A session limit and an unproven cost both stopped generation inside the gap exactly as outside it |
| **What is lost** | One request's outcome, in one session's count. The pause it might have caused comes at most that much later, or is replaced by the `uncounted` pause | – |

**The two minutes belong to the present model.** The time is twice the model's timeout plus 30 s. Only Claude Haiku 4.5 is allowed in a pilot session today. If the model choice (D-6) puts another there, the gap becomes 210 s (Haiku 5.5) or 270 s (Sonnet 5.6), and 72 or 90 calls, without a line of this code changing. That belongs in the decision.

### 4.3 What is unavoidable, and what is not

**Unavoidable.** A Worker that died cannot say so. The ledger can only tell a lost request from one still being answered once the longest a live request can take has passed; a shorter time would pause on requests that are merely slow. This is the tolerance the ledger already has for money, a call whose Worker died, 75 s, accepted with A7. And where the ledger cannot be reached at all, nobody generates: `may`, `asked` and `reserve` unreached each end in an error with no call `[run]`.

So the gap exists only where one instance's one call failed while the ledger went on answering others. That fault is passing by its nature.

**Preventable.** For exactly that passing fault the candidate does nothing until the next request happens to reach the same instance. When one does, the instance tells first and everything heals with no finding and no operator `[run]`. Nothing sends the next request there. The record says a first design that tried again at once was left out, to add less.

**Not fail-open.** The instance that failed stops itself at once. The ledger stops everyone by itself at a fixed time, needing neither a request nor the operator. Nothing else in between passes a limit or goes uncounted. And I found no path on which a pilot session's lost count is never found: a Worker that died, a reply that was lost on the way back (counted once), two lost at once, a late word after the finding, the ledger's instance ended in memory mid-request, a restart, and a rollback and return (section 6) were each tried.

### 4.4 The smallest change, if the two minutes are not accepted

Three tries instead of one, in the one function that tells:

```js
async function tell(env, counted) {
  for (const wait of [0, 250, 1000]) {
    if (wait) await new Promise((r) => setTimeout(r, wait));
    try {
      await ledgerOf(env).answered(counted);
      untold.delete(counted);
      return;
    } catch {
      // tried again below, and kept for the next request if all three fail
    }
  }
  untold.add(counted);
}
```

It is safe because telling twice counts once, which the candidate already guarantees and this review reproduced. It delays an answer by at most 1.25 s, and only when the ledger call failed. It changes nothing in the ledger and stores nothing new. One test and one control go with it. **It does not shorten the two minutes for a Worker that died**; nothing short of a heartbeat would, and I do not propose one.

## 5. Priority 3: the benchmark

`[run]` [probes/benchmark.mjs](probes/benchmark.mjs), 29 checks, 29 passed.

**The exemption is not only for the percentage rule.** The candidate exempts a benchmark session from two things: the rule (assigned, and accepted with the plan's decision 1), and **the pause for a lost count** (its own decision, declared in the pull request, not accepted by anyone yet).

| | |
|---|---|
| A benchmark answer whose count cannot be written | Answered, not paused, no finding, shown as `uncounted`. Generation goes on, each further answer uncounted too |
| An instance that cannot tell the ledger | **That instance refuses the benchmark as well**: its own guard does not ask what a session is for. The other instance goes on; when the time has passed, no finding |
| **Where the exemption does not reach** | A benchmark request that cannot be written down before it is sent, and a refusal at the door whose count cannot be written: each **is** a finding, `uncounted:A1`, and pauses everyone until named. The record states the exemption without this (finding N-3) |
| A benchmark's lost counts afterwards | Nothing clears them. No finding exists to name, and the rows stay in the ledger after the session ends (finding N-4) |

**Benchmark integrity is not touched by a lost count.** `[read]` The harness (`packages/block-bench/live`) reads refusal codes and each reply's own calls and usage; nothing in it, in the page or in the page tests reads `requests`, `refused`, `stopRule` or `uncounted`. The count feeds the stop rule and nothing else, and the stop rule does not act on a benchmark. What a lost count can do to a benchmark is interrupt it, on the paths above: the harness takes `paused` as a stop of the run, which can be resumed. It cannot change a measurement.

**Every other safeguard holds in a benchmark session while its counts are being lost** `[run]`: a call is reserved and settled at its cost; the session's own limit refuses at the same call as the arithmetic says (the 17th under 0.10 USD); 18 calls a minute; a call whose cost is unproven pauses; reconciliation matches 18 of 18, names the missing one and keeps its whole reservation; another model served is held; `close` shuts down and no session opens on that version again; a participant cannot open a benchmark session. The purposes and their ceilings are the same text as at `725d84a6`: `config.mjs` gains one constant and loses nothing.

One thing to know when scheduling: **a benchmark is never paused by its own count, and is paused by a pilot session's finding**, as by any unclear call, because the pause is one for all `[run]`. A benchmark run beside an open pilot session can therefore still be stopped halfway (finding N-8).

## 6. Priority 4: the table of requests under way

A request is written down before anything is sent for it (`asked`: a row of an id, the session, and by when it must be counted) and crossed off in the transaction that counts it (`answered`). `[run]` [probes/pending.mjs](probes/pending.mjs), 23 of 23, and [probes/rollback.mjs](probes/rollback.mjs), 31 of 31.

| | |
|---|---|
| A row | Three whole numbers. Under way: one row for each request. After any answer (made, unusable, declined, malformed, over the limit, busy, paused, a used-up budget): none |
| Its time | Two minutes for the pilot's model; 210 s for a benchmark on Haiku 5.5 |
| **One transaction** | The row goes only if the count **and its finding** are written. With the stop rule's finding made unwritable, the 20th request's count is not kept at 20 without it: the count stays at 19, the request is `uncounted`, and that pauses. No state exists in which the rule is met and nothing says so |
| Reconciliation | One transaction too. Naming a count's finding on a ledger that cannot count fails whole, the money of that same call included; without the name the money is reconciled |
| Told twice, named twice | Counted once. A word that arrives after the operator took the request for lost counts nothing more. The ids only go up and none is used again, so a late word can never meet another request's row |
| Named in advance | Clears nothing. A reconciliation that itself finds the lost count leaves it standing, and the next one clears it (finding N-5) |
| Interruption | The ledger's instance ended in memory with three requests under way: all three answered and counted from what was stored. A Worker that died: found by the time alone |
| What is stored | No address, prompt or answer, under way or after. A count is five whole numbers |

**With the version before the count** (its own files at `725d84a6`, Worker and ledger):

| | |
|---|---|
| The candidate deployed over the earlier ledger | Two new tables, empty. Every earlier table is the same row for row, no trigger added or removed, and the shutdown, the sessions, the unclear call and what was spent read the same. No new class, so no migration: the pilot's configuration is unchanged |
| Back to the earlier version with `stop-rule:P1` standing | It refuses everyone, lists the finding it does not know, reconciles its money and **cannot clear the finding**; no session opens. The counts it cannot see are untouched. On return only the name clears it |
| The same in the operator's order (`close` first) | Shut down, with the finding standing beside that |
| A lost count not yet found, then a rollback | **The earlier version does not look for it**: it generates and says nothing, and counts nothing, which is what the guide says of it (the tally sheet is then in use). On return the candidate finds it at its first look and pauses |
| An earlier Worker in front of the candidate's ledger | Generates **without being written down or counted**. That needs an earlier instance which still counts as on. With `close` before the deployment, as the guide requires, such an instance cannot generate `[run]` |
| The candidate's Worker in front of the earlier ledger | An error, and nothing is sent |

## 7. Priority 5: the one changed test

`[run]` The 67 tests of `pilot.test.mjs` as they are at `725d84a6`, run unchanged against the candidate's code: **66 pass and one fails**, "at most eighteen calls start in a minute", at its last line, `expected 503 to be 200`. No earlier test asserted the reworded sentence. So the assignment's second acceptance criterion holds but for this test, as the pull request says.

The failure is the new rule working: one person, 22 requests, 4 refused. This review sent the same 22 from one participant alone: 18 answered, 4 refused with no call and no cost, then `stop-rule:P1`, and the next minute's request refused.

**Its purpose is kept.** It still shows that 18 of 22 requests at once start a call, that the 4 others are refused as `rate-limited` with no call, that the provider saw 18, and that a request is answered again after a minute. The limit it guards is one count across all sessions (`reserve` is the same text as before), so two people test it at least as well: a limit mistakenly made per session would pass the old test and fail the new one.

**The single participant is protected elsewhere, three times:** the candidate's "a refused request can be the one that pauses it" (one person, 18 and 2), its control for the minute's limit, and this review's check above.

## 8. Priority 6: negative controls

| | |
|---|---|
| The candidate's | `[run]` **145 controls, 145 caught**, run whole here: the 86 there were, whose text is unchanged, and 59 new |
| Failing first | `[run]` The candidate's 99 tests against the code at `725d84a6`: **33 fail** (the 32 new ones and the extended privacy test) **and 66 pass** |
| This review's own | `[run]` [probes/controls.mjs](probes/controls.mjs): 24 rules taken out of the shipped bundle one at a time, each against this review's probes. **23 caught, 1 missed for a stated reason** |

The representative ones, each caught: after a failed write the request is not marked as lost at once (17 checks fail); a ledger that cannot record the finding does not stop; an instance that could not tell lets the next request in; a request past its time is not found; a request is counted each time it is told; a failing count takes the shutdown with it; the rule's finding is not one an earlier version stops for; a benchmark's lost count pauses like a pilot's; one price a nanodollar higher.

**The one missed:** removing the Worker's own check that a request was written down changes nothing, because the finding the ledger records at the same moment already refuses the request at `reserve`. Two lines enforce one rule. With both removed the request is sent uncounted, and the control is caught. The candidate's record says the same of its own first round.

**A control that improved a probe.** "A failing count takes the shutdown with it" first failed only checks that were not about a shutdown: my shutdown probe had never made the ledger's own look at the counts fail. It does now (a request past its time, and a finding that cannot be written), and then a version seen off with a session open is still recorded as a shutdown, `status` still answers, and the earlier version cannot be on again.

`[run]` [probes/failures.mjs](probes/failures.mjs), 47 of 47, with the fault as a trigger in the ledger's own database:

| | |
|---|---|
| A count that cannot be written | The answer is the same. **At once, with no time passing**: paused, `uncounted:P1`. Twelve attempts at once by two people through both instances: all refused, no call. A new session: refused. Money is still reconciled. Naming the finding on a ledger that still cannot write: an error, nothing resumed. After a new version: still paused. Mended: still paused until named |
| A refusal whose count cannot be written | The same refusal |
| A request that cannot be written down | Not sent |
| The finding cannot be written either | Nobody generates: an error, no call. `status`: paused, nothing listed. Not only in memory: still so after the ledger starts afresh |
| A shutdown while no count can be written | `close` answers and `status` reads it back as the operator's script requires; a rollback opens nothing. The switch seen off is a shutdown. `revoke`, closing one session, reconciling money, ending the pilot and a session's own end time all work |
| Five under way when the writes begin to fail | One finding, five shown, five requests and five refused when named |

## 9. Priority 7: what else it touches

| | |
|---|---|
| **The diff's reach** | `[run]` Every changed file is one the assignment names. Unchanged: `.github`, the four `wrangler` configurations, `app/`, `experimental/`, `worker/propose.mjs`, `worker/index.mjs`, the deployment checks, `packages/`, `e2e/`, the lockfile, `A6-DECISIONS.md`, `ROADMAP.md`. The operations guide changes in sections 3 to 5 only |
| **The public Worker** | `[run]` Its bundle is byte for byte the one at `725d84a6`, and contains nothing of the pilot. The pilot's bundle has the same eleven modules as before |
| **Spending, as text** | `[run]` `reserve`, `settle`, `hold`, `open`, `close`, `revoke`, `end` and eight smaller methods of the ledger, and `meteredAi` in the Worker, are the same text. `cost.mjs`, `access.mjs` and `operator.mjs` are the same files. `stopped` has one reason more and none less |
| **Spending, as behaviour** | `[run]` [probes/spend.mjs](probes/spend.mjs): 20 cases, 64 calls, on the earlier version's own Worker and ledger and on the candidate's, with every answer, stored call, finding, act, and what `status` says about money compared whole: **none differs**. The candidate's own 18 cases, run again: none differs |
| **The candidate's tests** | `[run]` `worker`, `pilot-deploy` and `hosted-ai-safety`: 375 of 375 in 7 files |
| **`watch`** | `[read]` It calls `status` and nothing else; the candidate's tests run it against the local Worker and assert the paths it asked |

## 10. Findings

### Blocking defects

None.

### For the owner's decision, not accepted by anyone yet

| | |
|---|---|
| **L-1** | The two minutes (section 4): 120 s and 36 calls today; 210 or 270 s with another pilot model |
| **L-2** | A benchmark's lost count pauses nothing (section 5) |
| **L-3** | One existing test was changed, against the assignment's criterion that none be (section 7). Sound |

### Nonblocking

None of these needs a change to code before acceptance. N-2 to N-5 are words in the candidate's record and the operations guide, to put right before the guide is used with participants.

| | Finding | Where | Suggested |
|---|---|---|---|
| **N-1** | **No test in the suite runs two instances of the Worker.** Its harness has one; "another instance" there is a restart with an edit. The behaviour between instances is what section 4 is about. This review's probes have two, and are not in CI | `worker/pilot/test/harness.mjs` | With the retry, if it is made; otherwise a later test |
| **N-2** | **"What is not known is counted as one more request, refused" is not true of every lost count.** For a request that could not be written down, and for a refusal at the door whose count failed, naming the finding adds nothing (`lost: 0`). An undercount of one refusal for each such failure | REQUEST-COUNT 2; the guide, section 5 | One clause |
| **N-3** | **"A lost count does not pause a benchmark session" has two exceptions** (section 5) | REQUEST-COUNT 2; the guide, section 4's table | One sentence, or L-2's change |
| **N-4** | **A benchmark's lost counts cannot be cleared, and their rows stay for good.** Each row holds a session and a time. The assignment's "kept" is the session and the counts, "no time for each request". The record discloses the row only for as long as a request is under way. A pilot's lost row stays until named | `ledger.mjs`, `acceptCounts`; REQUEST-COUNT 7 | Say so. H3's words should be read against it |
| **N-5** | **"Wait the two minutes, then reconcile once, naming it" needs a look in between.** If neither `status` nor `watch` has looked since the time passed, that reconciliation is what finds the lost count, and a name given in advance clears nothing: it takes a second one | The guide, section 5 | "Look at `status` first" |
| **N-6** | **Nothing records why a count was lost.** The Worker writes no log line, by design, and the finding carries a time and a code. The guide asks for the cause to be written down first | The guide, section 5 | Say what to note: the time, the session, whether an error page or a deployment fell in it |
| **N-7** | An instance that could not tell answers `paused` to every signed-in person, also one with no session, and skips the ledger's look at the switch for that request. Its refusals are not counted, which the record says | `worker.mjs`, `propose` | None |
| **N-8** | A benchmark beside an open pilot session is paused by the pilot's finding | The guide, section 10 | One sentence: not both at once |
| **N-9** | An answer waits for its count, as it waits for its settlement. A slow ledger is a slow answer. Stated by the record | REQUEST-COUNT 7 | None |

### Accepted limitations: decided before this review, and found as documented

| | |
|---|---|
| The rule pauses pilot sessions only | The plan's decision 1 |
| `close` does not clear the finding; only the operator resumes, by name | P-7; the assignment, 2 |
| A used-up budget is not counted | P-8 |
| A version without the count counts nothing, stays paused by a standing finding and cannot clear it | The assignment, 7 |
| A call whose Worker died pauses everyone after 75 s, not sooner | A7 |
| The pause is one for everyone | A7 |
| The tally sheet stays in use until this is deployed | A6-DECISIONS 56; the assignment |

### Unresolved verification gaps

| | |
|---|---|
| **U-1** | **Cloudflare itself.** Everything here is the local Workers runtime. Not seen: the two tables appearing in the real ledger with its shutdown, sessions and spending unchanged; a first request counted there; `watch` with the real `cloudflared` and Access; how instances are spread; the alarm. Left, as instructed, to the next separately authorized pilot deployment |
| **U-2** | **How often a word to the ledger fails on Cloudflare, and how.** It decides how often the pilot would pause for `uncounted`, and how much the retry of section 4.4 would be worth. Nothing local can show it |
| **U-3** | **The warrant for the lost-count machinery.** "The owner's condition" is cited by the record and is in no document I could read |
| **U-4** | The page tests were not run again here; CI's 2921 stand for them, and no file of the page changed |
| **U-5** | H3 (PR #210) and SW-1 (PR #211) were not read. The plan requires `main`'s CI on H3 and H4 together |
| **U-6** | Two services in one local process are two instances in module state, which the probes confirm by what each called. They are not two machines |

## 11. Operational readiness

**Not established.** This review accepts code. Before the count is relied on:

1. The owner's decisions on L-1 and L-2, and confirmation of L-3.
2. H3 accepted; both merged; `main`'s CI passed on the two together.
3. One authorized pilot deployment, hosted AI off, with the before-and-after comparison, at which U-1 is seen: the two tables, `requests` at 0 for each session, and everything else unchanged.
4. The guide's words put right (N-2 to N-6, N-8) before it is used with participants.
5. Everything the plan lists after that, each with its own authorization: the paid smoke test, the benchmark, the model, the credential disposition, activation.

**Until it is deployed the facilitator's tally sheet stays in use**, as the guide now says in section 4.

## 12. What this review did not do, and its own failures

It changed nothing in the candidate, posted nothing on the pull request, reran no CI, merged, deployed, provisioned and paid nothing, and read nothing at Cloudflare.

Its probes failed on their first runs in these places. Each was examined as a fault of the probe first, and each was one:

| Probe | First run | Cause |
|---|---|---|
| `rule.mjs` | 4 of 97 | Three wrong expectations of mine: calls already matched by an earlier reconciliation; a press at the pause that I had not counted; and a clock I moved six minutes while a request was under way, which made the ledger rightly take it for lost |
| `gap.mjs` | 1 failed, then a crash in its ninth section | A session limit I had set too high; and my harness did not expect the Worker to throw |
| `failures.mjs` | 1 of 42 | I expected a refusal at the door to be added back when named. It is not: finding N-2 |
| `benchmark.mjs` | 4 of 29 | Two slips of arithmetic on calls at once and on the minute's window; two that follow from section 5's second row |
| `pending.mjs` | 3 of 22 | Two slips of arithmetic; and a name given before the ledger had looked: finding N-5 |
| `spend.mjs` | 20 of 20 | My comparison did not blank the times inside the operator's acts |
| `isolation.mjs` | 1 of 26 | My bundler wrote each checkout's own path into comments |

Two of those wrong expectations became findings. None was a fault of the candidate.
