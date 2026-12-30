# A7: the corrections after the first CI run (pull request 207)

29 December 2026. Decisions: [A6-DECISIONS.md](A6-DECISIONS.md), sections 51 and 52. The increment they correct:
[A7-HOSTED-READINESS.md](A7-HOSTED-READINESS.md). Evidence: [a7-corrections-evidence/](a7-corrections-evidence/).

| | Correction | Section |
|---|---|---|
| 1 | A restore opens its project under the project list's lock | 2 |
| 2 | `close` is a durable shutdown that no rollback undoes | 3 |
| 3 | The benchmark's plan is read as decided; the usefulness sheet and the cost interval exist | 4, and [A7-BENCHMARK-ADDENDUM.md](A7-BENCHMARK-ADDENDUM.md) |
| 4 | Added the same day: Q2's cause, and two waits in a test's set-up | 8 |
| 5 | Added the same day: RO-2's cause, and the correction of its test | 9 |

**Nothing is merged, deployed, provisioned, activated or paid for. The public Composer's artifact holds the same code
and the same strings as `main`'s** ([compared](a7-corrections-evidence/outputs/default-artifact-same.txt)). **Three of its file names and two of its module numbers
differ because of this increment.** *(Corrected 30 December 2026: this said that only names that change with every build differ. The comparison's tool treated those numbers as
placeholders and did not report them. The full account: [A7-HOSTED-READINESS.md](A7-HOSTED-READINESS.md), section 14.4.)*

## 1. The first CI run, and what it was

Run 52419476652, attempt 1, on `920f611d`: 2,310 experimental page tests passed, 1 failed, 5 were skipped; the steps after it did not run. It was
not rerun. The failure: `e2e/composer-a6-3b-tabs.spec.ts:121` ("R8, N4"), two tabs restoring at once; one tab did not show What arrived.

**The artifact.** The owner supplied `playwright-test-results`. It is 6,020 bytes, SHA-256
`5f9f04c2ae82169f440148dfc9078f6a65e47af22db67fa6944e836bed841724`, **the digest GitHub records for ID 18111275931** of this run and commit. It is
[kept here](a7-corrections-evidence/ci-52419476652-attempt-1/), because GitHub deletes its copy on 5 January 2027.

**Its page, against the failures reproduced here.** Its one file holds the page as it was: "A restore of “Pilot copy” did not finish. Everything in
the file was copied to this browser, but the project was not added to your list.", with "Finish restoring" and "Remove what was copied". Compared
line by line with every natural failure on an unchanged build ([output](a7-corrections-evidence/outputs/artifact-comparison.txt)):

| Natural failures on unchanged builds | Against CI's page |
|---|---|
| 7 of 25 | **The same, line by line** |
| 10 of 25 | The same but for where one empty `alert` element stands |
| 8 of 25 | The same message and the same two actions, one step later in the test: five projects listed and not three, and this tab's own copy from the step before still open |

In all 25 the message is word for word CI's. 14 of these failures are the investigation's. 11 came from the build without the correction, while the
correction was tested. (They are not the 25 *traced* losses of the next table; that the numbers are equal is chance.)

**What is proven, and what is not.**

| | |
|---|---|
| The defect is inherited, not a regression of this branch | **Confirmed naturally on both**: the unchanged test failed 9 of 120 times on `main`'s build and 5 of 120 on the candidate's, with nothing arranged or instrumented (p = 0.41 for a difference) |
| Its cause | **Established.** All 25 traced losses, 3 of them natural, came from one write: the other tab's restore opening its own project |
| It is what happened in CI | **Strongly supported, not proven.** The same test, step and page. CI recorded no trace of events |
| The restored work | Complete in all 25 traced losses, and brought back by "Finish restoring". In 4 of them, all with the write held back on purpose, both restores had reported success, and only a later showing of Projects offered the missing one |

The whole investigation, with its scripts, traces, CI's complete logs and what was natural, arranged or forced:
[pr207-investigation-evidence.zip](a7-corrections-evidence/investigation/) and its report inside. It was made before the artifact arrived, and
says so.

## 2. Two restores at once

**What went wrong.** A restore adds its project to the list under a lock that all restores take. It then opens the project, and opening writes the
*whole* list again, to record when it was last opened. That second write took no lock. If another tab's restore had added its project just
before, the write put back a list without it.

**The correction, in one place.** `opened` in `apps/composer/experimental/shell/projects-home.tsx` now opens the project while it holds the same
lock. "Restore a copy" and "Finish restoring" both go through it.

- **A fresh read.** Opening reads the list, changes one entry and writes it, all in one step inside the lock.
- **No re-entry, no deadlock.** The restore has let go of the list's lock and of its own before the opening asks. Nothing asks for a second lock
  while it holds this one, and what runs inside does not wait for anything.
- **Recovery is as it was.** If the browser refuses the lock, nothing is written. The page says that the project was restored, and its card opens
  it, with What arrived.
- **Not touched:** the public build, the project store, and the ordinary writers of the list: creating, renaming, duplicating, removing and
  opening a project, and loading Composer, which reopens the last one. They still take no lock. That is outside this correction's scope and
  stays with SW-1. If such a writer in a third tab drops the entry while the opening waits its turn, the project that was open before is shown, with "That
  project could not be found.", and Projects then offers "Finish restoring". It was so before the correction too.

**Verified.**

| | Result |
|---|---|
| New tests, `e2e/composer-a6-3b-opening.spec.ts`: another tab holds the lock when the opening is due. No race has to be won | On the unchanged build **15 of 15 failed**; on the final one 15 of 15 passed (each test three times) (`opening-before.txt`, `opening-after.txt`) |
| What they check | The opening waits. Its read and its write are in one hold of the lock, and the read has the other tab's project. Both projects are listed, each with all of its own records, none naming the other; a copy saved from each equals the file it came from. No restore's lock or journal is left |
| **The unchanged CI test, repeated on the corrected build** | **160 of 160 passed on the final build**: 80 with no load added, 80 beside four busy loops on four cores ([output](a7-corrections-evidence/outputs/repeats-final.txt)) |
| The same moments, on the build without the correction | 154 of 160 passed; **6 failed, all on the same step as CI** (1 and 5) |
| A first set, before an import of the correction was changed (section 5) | Corrected: 160 of 160. Without the correction: 155 of 160, and 5 failed on that step (2 and 3) ([output](a7-corrections-evidence/outputs/repeats.txt)) |
| The rest of the restore, recovery and readiness page tests | Section 6 |

The two builds ran side by side, one worker each, with the test's own timeouts and no retries. Other checks of this work
ran on the machine at times in both halves of both sets, so "idle" means only that no load was added on purpose. The original test and its helpers are unchanged.

Corrected with it: [A6.3-ARCHITECTURE.md](A6.3-ARCHITECTURE.md), section 7, whose "80 of 80" covered the adding and not the opening; and
[ONE-TAB.md](../pilot-a/ONE-TAB.md), section 2, which said that the project list could not be lost from. Its words for the facilitator gained two
sentences: the list can lose a project, and an unfinished restore is finished, not removed.

## 3. A shutdown that a rollback cannot undo

**What went wrong.** The switch is part of a deployed version. A rollback restores the version, so it restores `on`. Inside the original window:

| Shut down by | After the rollback, before the correction | Now |
|---|---|---|
| The dashboard's switch alone, and nobody asked in between | A request reached the (synthetic) model | The same. **The accepted exception; an unsupported procedure** |
| The dashboard's switch alone, with no session open | The operator could open a session on it | The same: the ledger records nothing then. **Part of the exception**; no ended session comes back |
| The dashboard's switch, and the ledger saw it while a session was open | The session stayed closed, but the operator could open another on it | The version is off |
| `close` | The same | **The version is off, and no session can be opened on it** |

**The correction, in four points.**

1. **The ledger keeps the time of the last shutdown.** The database itself refuses to move it back, replace it or delete it.
2. **`close` without a code records it**, and so does the ledger when it sees the switch off while a session is open.
3. **A version counts as on only if it was uploaded after that.** Cloudflare tells the Worker when its version was uploaded, through the
   version-metadata binding. A missing, malformed or equal time counts as off, and so does one more than a minute ahead
   (Cloudflare's clock and the Worker's may differ by that much). The Worker's version and the ledger's must both count.
4. **The operator's script reads the shutdown back** and fails loudly if it does not hold. The deployment check requires the binding.

Turning hosted AI on again takes a new version, which a new end time needs anyway. The Worker has no Cloudflare credential and asks Cloudflare
nothing.

**Calls under way.** After a shutdown no new call is reserved, a retry included. A call already sent is still settled at its cost, or keeps its whole
reservation if its cost is not proven, and is still compared with the gateway's log.

**Verified**, in Cloudflare's own runtime, with a synthetic provider and a restart for each version.

| | Result |
|---|---|
| New tests: rollback inside the original window; opening a session again; the same version still live; equal, absent, malformed and future times; two versions live at once; a request that began before the shutdown; a clock that runs ahead; calls under way; a version that would forget the shutdown; the runtime's own metadata binding | Before the correction **14 of 15 failed**. After it all pass (`shutdown-before.txt`, `shutdown-after.txt`) |
| Of those 14 | Three failed only because a line they change did not exist yet, and two only because `status` did not yet report a shutdown (closing one person's session; an older version that was off). The one that passed states what already held: after `close`, the retry of a call already sent is refused, and a failed call keeps its reservation |
| Negative controls | 21 new ones, each taking away one rule of the shutdown, and the 65 from before: **86 of 86 caught** (`pilot-controls.txt`) |

**Four lines in three existing tests changed, in what they set up and not in what they assert.** Two tests closed one person's session with a bare
`close`, which is now a shutdown, so they name the person's code. Two edits of the ledger's source quote a line that has changed. The test
harness gives each version its upload time, and a rollback brings the old one back.

**What rests on documentation.** That the upload time survives a rollback, and that saving a setting makes a new version, was read in extracts of
Cloudflare's documentation and not tried. The format of the time is an inference from its API.

**One thing was read from the account**, by GET, on 29 December. The public Worker's version `65b2b753` was created on 25 November at
`12:54:15.13553Z`, and was restored by a rollback at 22:42 that evening ([output](a7-corrections-evidence/outputs/version-created-on.txt)). Cloudflare's API still gives 12:54:15 as its time of creation, in the
format the Worker expects. So a rollback did not change that time in the API. **It does not show what the binding inside a restored Worker says.**

**The rehearsal in
[PILOT-A-OPERATIONS.md](PILOT-A-OPERATIONS.md), section 9, is mandatory before any paid call. It costs nothing. If it does not hold, the work stops
for a decision.** A wrong format leaves the pilot off, not on.

No version without this correction was ever deployed, so no rollback can reach one.

## 4. The benchmark

The five readings, the sheet and the interval are in [A7-BENCHMARK-ADDENDUM.md](A7-BENCHMARK-ADDENDUM.md), with five points I had to settle, in its
section 2. The plan and its folder are not edited.

| | Result |
|---|---|
| New tests (`usefulness.test.ts`) and the sheet's own in a browser (`e2e/usefulness-sheet.spec.ts`) | Pass |
| Before the change | 30 of the 41 unit tests fail on the old harness, and the 6 of the sheet cannot start. The 5 that pass state what already held, or test the interval's own new file (`benchmark-before.txt`) |
| Negative controls | 51 of 51 caught (`benchmark-controls.txt`) |
| Paid calls | None |

## 5. The independent reviews

**The first.** Four reviewers each read one part of the uncommitted work against the owner's brief: the restore, the shutdown, the benchmark, the records. For each,
a second reader tried to refute what was found. **34 findings; 33 stood, some of them the same thing seen twice.** All were settled before this was
committed.

**Two would have made the work wrong as delivered.**

| | Then |
|---|---|
| The restore correction broke an existing unit test, which fixes what the shell may import from the portability directory. CI would have stopped there | The test is untouched. The lock's name now reaches the shell through a module that the test already allows. The build changed with it, so the repeats of section 2 were made again on the final one |
| A journey's *plan* that nobody answered was not counted as a failed build, though the report said so | It is one, in both rates, and it is named. The report also counts the journeys built from the product's own outline |

**The rest, in code.** All in the benchmark: an S5 built all the same no longer counts as a valid build in the interval, and is not rated; `summary.json` holds no
verdict for an incomplete stage; an unfinished arm has no interval; the report says when the interval reaches past the limit, and when a killed
run's calls are not on record; ratings that answer what was not asked are refused. Two rules of the shutdown had no test of their own and have one now.

**In the records and the operator's steps.** Four of these matter in use:

- **The accepted exception is wider than it was described when the owner accepted it.** With no session open, a switch turned off in the dashboard alone is
  never recorded as a shutdown, so the version can be on again at any time inside its window, and not only for about a minute. No ended session
  comes back, and only the operator can open a new one. It is documented and not changed: the four points that were authorized say "while a
  session is open".
- Row 9 of the rehearsal would have passed even if the ledger's own check once a minute never ran. Its order is changed, so that it cannot.
- The accepted runbook gives the dashboard's switch as its first emergency stop. It is checksummed and stays as it is; the operator's steps now
  withdraw that part of it by name.
- Deleting the gateway as containment would lose the log that `reconcile` needs. It is now the last resort, and says so.

The finding that did not stand: GitHub's own run record, inside the preserved evidence, quotes a commit message with its co-author line. That is
already public in the commit, and the evidence is kept unedited.

**The second** read what the first had changed: three reviewers, each with a second reader. **13 findings, 12 of them stood; none would have stopped the
delivery.** Two were in the benchmark's report, and both are rare:

| | Now |
|---|---|
| A journey's plan turned away by an error page of the network's edge, and not by the Worker, kept its whole reservation and was still not counted as a failed build | It is one, as a screen's is |
| A stage whose ceiling cut off its very last build was called complete, and decided | It is incomplete and decides nothing |

The rest were in the records, and are corrected in place: how to go on after a pause (`reconcile` first), what `versions view` prints, a criterion that was called met without saying
that Cloudflare is still to show it, a figure in the addendum, and outputs that were not kept. Two findings asked for the new restore tests to be run again on the final
build. One second reader upheld that and the other did not. They were run again.

**A last check** by two readers found that a stage whose ceiling had cut a build off could still be called complete, if the rest was then run under the same
ceiling, or if the Worker's own budget had cut it off. Neither makes it complete now. It also found one wrong label in the report, and three
sentences here to correct.

Each change to the benchmark since the first review, and each of the two shutdown rules, has its own test and its own negative control. The tests of the second review and of
the last check were seen to fail before their changes. The change of the lock's import is held by the existing test, which failed before it.

## 6. Local verification

Every step of CI's main job, in a cloud container and not on CI's own machines. CI's separate conformance job, which these corrections do not touch,
was not run here. The totals are in `verification.txt`.

| Check | Result |
|---|---|
| Unit tests, every workspace | 4,942 pass. Composer 2,646; block-bench 422; authority 421, with 3 interoperability tests run separately |
| Type checks, contract gates, copy check | Pass |
| The independent agent against the local authority | 4 of 4 |
| Page tests: main site | 111 pass, 4 skipped as in CI (three need a live model, one is a manual benchmark) |
| Page tests: public Composer | 294 pass |
| Page tests: agent | 91 pass |
| Page tests: experimental, A2UI 0.9.1 and 1.0 | 2,318 pass, 5 skipped as on `main`. The test that failed in CI is one of those that pass |
| Page tests: local-only; agent on both builds | 97 pass; 10 pass |
| Artifact and isolation checks: public, experimental, pilot, local-only | Pass |
| The public build beside `main`'s | 30 files with the same code and strings (`default-artifact-same.txt`). *(Corrected 30 December 2026: three file names and two module numbers differ because of this increment, and not from build to build.)* |
| Production, read only, on 29 December | The same version live, hosted AI off, every proposal refused |

The sheet's two page tests match both the main site's configuration and the experimental one, so they run, and are counted, in both.

**The first full run had passed, and CI would have failed all the same.** It ran in the working folder, where earlier builds had left two built stylesheets that
the sheet needs. A clean checkout has neither, and there the sheet could not be made: 1 unit test file and its page tests failed
(`clean-checkout-before.txt`). The owner would have met the same failure. The sheet now makes them first, as Composer's own build does.

Everything above was then run again in a clean checkout, from the lockfile and in CI's order (`tools/clean-checkout.sh`), with one exception. Of the experimental page
tests, only the restore, hosted and sheet files were run again there (96 pass). The full 2,318 are from the run before the fix. The experimental build they tested is the final code's:
built again, it differed only in the time stamped on its sample data and in names that each build gives.

**No assertion of an existing test was changed, and no test that is on `main` was edited.** In the pilot's own tests, first delivered in this pull request, four lines of
set-up follow the new code: two name a parameter that was renamed, and two end one person's session with `close --code`, because `close` alone is now the
shutdown. Their harness gives every version an upload time. CI's workflow, the public checks, the time limits and the exclusions are unchanged. One existing test setting changed: the
experimental suite's list has the two new page tests added. The scan of every added line, and of the two archives, found no credential, no real address and
no account number.

## 7. Where it stops

One push and one CI run. If that run fails, its evidence is preserved and the work stops: no rerun, no correction. If it passes, the work stops at
independent acceptance. The branch is not merged and nothing is deployed. *(What came of it: sections 8 and 9. Merged and closed on 30 December 2026: [A7-HOSTED-READINESS.md](A7-HOSTED-READINESS.md), section 14.)*

## 8. Q2: why the rerun failed, and the two waits (added 29 December 2026)

The push of section 7 was made, and its run, 52505885283, **failed twice**: attempt 1 on RO-2 (`e2e/composer-v6d.spec.ts:102`), and attempt 2, the one rerun the owner
authorized, on **Q2**: `e2e/composer-confirmations.spec.ts:142`, "Discard the outline", pinched to 3, at A2UI 1.0. This section is about Q2 only. The decision:
[A6-DECISIONS.md](A6-DECISIONS.md), section 53.

### 8.1 The cause

**A race in the test's set-up, inherited from `main`. It is neither a regression of this branch nor a fault that ordinary use was seen to meet.**

Opening an outline gives its heading the focus two animation frames later. The test filled a title, took the focus from everything and scrolled the panel to "Discard" by
script, all with no key, press or wheel. When the browser drew late, the focus move came after that, and the browser put the panel back at its top to show the heading. At
three times larger only the lower part of the screen is seen, so the test could not reach the button at any of its places.

| Confidence | In | Why |
|---|---|---|
| Very high | The mechanism | 232 traced set-ups: the panel was put back in all 30 where the focus move came after the test had taken the focus away, and in none of the other 202 |
| High | That it is what failed in this run | CI's own lines show the heading focused and the panel at 0, after a set-up that had just taken the focus from everything. CI keeps no trace of events |
| **Likely, not proven** | **CSA-2's earlier failure, run 52037814039** | The same test, pinch and result, at both versions. The lines that say why did not exist yet ([CONFIRMATION-DIALOGS.md](CONFIRMATION-DIALOGS.md), section 18.2) |

### 8.2 Natural, arranged and induced

The unchanged test on the unchanged builds. **No failure came up under normal or even load, on either build.**

| | How | Candidate `eeebc8e1` | `main` `92c73fa2` |
|---|---|---|---|
| **Natural** | Nothing arranged | 0 of 20 failed | 0 of 20 failed |
| **Loaded evenly** | 8, then 16 busy threads on 4 processors | 0 of 24 failed | 0 of 24 failed |
| **Arranged** | Only the browser's drawing process slowed, by processor scheduling. Nothing put in the page, the application or the test | 10 of 16 failed | 11 of 16 failed |
| **Induced** | The page's own frames held for 1.2 seconds | Every time | Every time |

All 21 arranged failures give CI's diagnosis: the same reasons and places, the panel at 0, the heading focused. One figure differs, by 2 px sideways. That CI's shared machines draw late by
chance is plausible and was not measured.

### 8.3 A second control with the same race

**"A data field's Remove"**, pinched to 2, in the same file. Adding a data field gives the focus back to "Add a data field…" a moment later, and the test went on before that.
With drawing slowed, its unchanged test failed 7 of 18 times. It has not been seen to fail in CI. "Remove this screen…" also gets a late focus; it moves nothing, and
its test passed 6 of 6. Only the controls of this file were looked at.

### 8.4 The correction

**Two waits in `e2e/confirmations.ts`, and nothing else.** Before it goes on, the set-up waits for the focus move that the application is documented to make: the outline's heading,
and the button that adds a data field. They use the suite's ordinary limit, and each adds a check, that the focus arrives. **No assertion, timeout, required press, place or test
is changed, no retry or skip is added, and the application is the same.**

A change to the application's focus helper was considered and is not proposed: it serves many places, and could drop focus moves that keyboard users need.

**Verified again on the change as committed**, in a cloud container ([q2/verification.txt](a7-corrections-evidence/q2/verification.txt)):

| Check | Result |
|---|---|
| The confirmations tests, whole, A2UI 0.9.1 and 1.0 | **318 of 318 pass** |
| Drawing slowed: "Discard the outline", pinched to 3 | Without the waits 3 of 10 failed on this branch's build; **with them 0 of 12 on this branch's build and 0 of 12 on `main`'s** |
| Drawing slowed: "A data field's Remove", pinched to 2 | Without 3 of 10 failed; with them **0 of 12 and 0 of 12** |
| Control: something covers the button | Still fails, 2 of 2: "COVERED" at all six places |
| Control: a build that never focuses the heading | Fails, 2 of 2, at the new wait. So this focus is now protected |
| Control: a build that focuses the heading again 1.5 seconds later, a real fault | Fails, 2 of 2: the waits do not hide it |

The investigation's own figures, on the same two lines, were 21 of 32 before and 0 of 32 after, and 7 of 18 before and 0 of 18 after.

### 8.5 Kept for A8

**Scrolling by assistive technology.** A finger, the wheel, the scrollbar, a pinch, Tab and typing are not undone by the late focus move. **A scroll that sends the page no key,
press or wheel event is:** the person is put back at the top of the outline, with its heading focused. Nothing they wrote is lost or changed. It was made only by script; no assistive
technology was tried. It would have to fall within about 0.03 seconds of opening the outline, or up to 1.3 seconds at twenty times slower. **A8 looks at it with real assistive technology.**

**RO-2 is not part of this section.** Its cause was not established when this was written, and it can still fail a run. *(Later the same day: section 9.)*

Evidence, in [a7-corrections-evidence/q2/](a7-corrections-evidence/q2/): the investigation's report, the correction, its verification, CI's lines and kept page for attempt 2,
and an archive of every run's log with the traces and the probes. **This is a local commit. No push and no CI run is authorized with it.** *(Later the same day the owner authorized its push together with section 9's correction, and one CI run.)*

## 9. RO-2: its cause, and the correction of its test (added 29 December 2026)

**RO-2** is `e2e/composer-v6d.spec.ts:102`, "13 and 26: Ask again keeps keyboard focus while it asks, and says so". It failed attempt 1 of run 52505885283. The owner had it investigated ahead of A8, on
the unchanged candidate `eeebc8e1` and `main` `92c73fa2`, accepted the finding, and authorized a correction of the test only: [A6-DECISIONS.md](A6-DECISIONS.md), section 54.

### 9.1 The cause

**The test did not wait for its own watcher, and looked for a state that is real but very short. Inherited from `main`: the test, its helpers, the panel and the discovery code are the same on both. The
application did what it should in every traced press.**

With nothing arranged, the button says "Checking…" for about 5 to 22 ms. The test started a watcher that looks once a frame, and pressed Enter without waiting for it to begin. Usually it began 2 to 7 ms *after* the press and its
first look fell inside those milliseconds. Two things break that:

| | What happens | Traced |
|---|---|---|
| **A. The watcher begins too late** | The answer is back before its first look | 9 of 24, only the test runner slowed; every miss was this |
| **B. The watcher begins first, and no frame is drawn in time** | After an input Chromium puts other work off until it has drawn, for about 50 ms at most. Then the evaluation goes on and ends, and the next frame finds "Ask again" | 33 of 88, only drawing slowed; every miss was this |

With the order made certain, the words were missed 80 of 80 times or seen 80 of 80 times, as the order says, on both builds and at both versions. The key was received, discovery ran and the state was set in
every traced press.

### 9.2 Natural and arranged

The unchanged test on the unchanged builds. **It never failed naturally or under even load. Every failure here was arranged.**

| | How | Candidate | `main` |
|---|---|---|---|
| **Natural** | Nothing arranged | 0 of 16 failed | 0 of 16 failed |
| Natural, traced | Nothing arranged but the trace | 0 of 12 | 0 of 12 |
| Loaded evenly, traced | 12 busy threads on 4 processors, two workers as in CI | 0 of 18 | 0 of 18 |
| **Arranged** | Only the test runner slowed, by processor scheduling | 7 of 12 failed | 7 of 12 failed |
| **Arranged** | Only the browser's drawing slowed or paused, from outside | 2 of 56 failed | 1 of 56 failed |

*(Added 30 December 2026.)* **The independent review then saw it fail with nothing arranged for it.** On a machine that its other probes were loading, the original test failed **2 of 60** runs, 30 at each A2UI version,
both at 1.0 and with CI's message; the corrected test passed 60 of 60 ([the review](../a7-hosted-readiness-review/REVIEW.md), section 5). So "never failed naturally" holds for the runs above and not in general. It
supports the cause, and it is not CI's own machine.

The 17 arranged failures give CI's result exactly: line 131, only "Ask again" seen, the focus kept. That CI's shared machines are sometimes late in this way is plausible and was not measured.

### 9.3 The seven occurrences

| # | Where | A2UI | What is kept |
|---|---|---|---|
| 1 | A4's first complete local run | 0.9.1 | The test's name. Not the failing line |
| 2 | A6.3b's corrections, local | 0.9.1 | The log and the page |
| 3 | L-2's revision, local | 0.9.1 | The log and the page |
| 4 | CI run 50604274911, attempt 1, `main` | 0.9.1 | The log |
| 5 | CI run 51509795151, attempt 1 | 0.9.1 | The log |
| 6 | CI run 52216685161, attempt 1 | 1.0 | The log and the page |
| **7** | **CI run 52505885283, attempt 1** | 1.0 | The log and the page ([kept here](a7-corrections-evidence/ro2/)) |

**The mechanism is established. That it caused each of these is not proven.** Occurrences 2 to 7 failed at the same line, with the same words and the focus kept, and it is what the mechanism gives. None of them holds any
timing, so none can say whether it was A or B. Of the first, not even the line is known.

### 9.4 The correction

**One test, and no application change.** The watcher is in place, and has looked once, before Enter is pressed: this closes A. It reads the button's words and its unavailable state together, whenever either changes, and not once a
frame: this closes B. **Every assertion is as it was, and so are the 1.5 seconds watched, the focus read at each frame, and what must hold at the end.** No retry, no longer timeout, and nothing holds the state open.

Waiting for the watcher alone would not have been enough: B is what happens when the watcher is first.

**What the test establishes has changed, and the owner accepted it.** It shows that the button said "Checking…" and was unavailable at the same moment. **It no longer suggests that a frame drew it.**
The old test seemed to show that, by chance of timing. To show it, a test would have to hold the state open.

**Verified on the change as committed** ([ro2/verification.txt](a7-corrections-evidence/ro2/verification.txt)):

| Check | Result |
|---|---|
| The whole spec, A2UI 0.9.1 and 1.0 | **44 of 44 on this branch's build and 44 of 44 on `main`'s** |
| Only the test runner slowed | Without the correction 11 of 20 failed; **with it 0 of 32**, half on each build |
| Only drawing slowed | Without it 1 of 20 failed; **with it 0 of 32**, half on each build |
| The watcher before the key | **32 of 32 traced runs**, half of them with the test runner slowed: in place 2 to 20 ms before the key, its first look read "Ask again", and it saw the words and the unavailable state together |

| Six builds, each with one fault in the button, at both versions | |
|---|---|
| It never says or marks that it is checking | Fails, 2 of 2 |
| It says "Checking…" and is not marked unavailable | Fails, 2 of 2 |
| It is marked unavailable and does not say so | Fails, 2 of 2 |
| It is really disabled, so the focus is lost | Fails, 2 of 2, on the focus |
| The press does nothing | Fails, 2 of 2 |
| It never comes back | Fails, 2 of 2 |

### 9.5 A separate observation, for A8

**This is genuine, it is the same on `main`, and it did not cause RO-2. The correction of the test does not address it. No application change is made now.**

- **"Checking…" may not be perceived.** At its usual length it is drawn for one to three frames. If asking takes long, it stays as long.
- **Nothing says that asking has finished.** If the results are the same, nothing visible changes, and no live region announced anything in 136 traced presses. While the state stands, the browser's accessibility tree gives
  "Checking…", unavailable and focused, and it is probably too short to be spoken. No screen reader was tried.
- **Pressing again does no harm.** While it is checking, further presses start nothing. After that they only read again; what is stored was the same before and after, and the focus stayed.

**A8 verifies this on real devices and with real screen readers.** Pilot A gets no new condition from it.

### 9.6 Where it stands

**Q2 and RO-2 are corrected here and not closed.** Each closes when its correction is independently accepted, merged and verified. ***(30 December 2026: all three hold, and both are closed.** The run authorized below, 52601665076,
passed every step on its first attempt. [A7-HOSTED-READINESS.md](A7-HOSTED-READINESS.md), section 14.)*

The owner authorized one push of both corrections and exactly one new CI run. If it fails, its evidence is preserved and the work stops: no rerun, no further correction. If it passes, the work stops at independent
acceptance. Nothing is merged, deployed, provisioned, activated or paid for.

Evidence, in [a7-corrections-evidence/ro2/](a7-corrections-evidence/ro2/): the investigation's report, the correction, its verification, CI's lines and kept page for attempt 1, and an archive of every run's log with the traces,
the probes and the scripts.
