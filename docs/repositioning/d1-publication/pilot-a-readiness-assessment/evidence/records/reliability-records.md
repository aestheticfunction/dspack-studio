# Reliability backlog reconciliation (read-only, HEAD 0e343c52)

**Path prefixes**
- `D/` = /home/user/dspack-studio/docs/repositioning/d1-publication/
- `F/` = D/functional/
- `E/` = /home/user/dspack-studio/e2e/

"[read]" marks something I read in code, configs or logs that the docs do not state in those words. Nothing was modified and no tests were run. No memory notes were used.

## Findings to read first
1. **RO-4 has a second occurrence that the record never labels RO-4**: CSA-1, F/CONFIRMATION-FOUNDATION.md:276. The later docs still carry RO-4 without it.
2. **The block-bench timeout (item 6) recurred locally at least twice.** One is described in F/CONFIRMATION-FOUNDATION.md:388. The other is only in raw evidence, with an aggregate mention at F/PROJECT-DELETION-SAFETY.md:458. Neither is linked to checkpoint item 6.
3. **Item 1's mechanism is established**, not merely suspected: no Playwright config asks for the HTML reporter (F/CONFIRMATION-FOUNDATION.md:456; configs confirm).
4. **G2 has one variant that fails on the candidate too** ("the Sample opened" and left at once; RA-2). Any test copied from G2 must use the "another project" variant or it will be red.
5. **RO-1, IS-RL-15 and (possibly) item 2 share one symptom**: an expected A2UI 1.0 approval or Sample card is absent. That link is partly mine; see "Cross-item note".

---

## 1. CI failure-artifact collection
**(a) First recorded, and behavior**
- First stated in D/a6-1-corrections-review/REVIEW.md:24: "CI keeps no failure artifacts. The workflow uploads `playwright-report/`, which the run does not produce". Also :236-238 and :478 ("inherited workflow path").
- Became checkpoint item 1 at F/A6.1.md:789 ("Correct CI's failure-artifact collection and verify that diagnostic screenshots and traces are actually retained"), and F/A6-DECISIONS.md:136.
- Error text: "No files were found with the provided path: playwright-report/. No artifacts will be uploaded." Runs 49658699687 (`run-49658699687-test.txt:2500`) and 49664553880 attempt 1 (`run-49664553880-attempt1-test.txt:2366`), both in D/a6-1-corrections-review/ci/.

**(b) Later recurrences (every failed browser run whose log is kept)**

| Run | Where |
|---|---|
| 49863271135 att. 1 (unit failure; no browser suite had run) | F/a6-2-evidence/main-ci-failure/ci/run-49863271135-test.txt:1768; README there: "The run produced no artifacts" |
| 50339373413 (N7) | F/A6.3b.md:513 "the failing page's state was not kept" |
| 50604274911 att. 1 (RO-2) | F/L-2.md:761-762 "That is the reliability checkpoint's item 1, uncorrected" |
| Eight red inspector-safety runs: 51191939687, 51195812260, 51197322360, 51200610543, 51200660625, 51209050642, 51279923573, 51281201932 | F/inspector-safety-closure-evidence/ci/red/ (e.g. run-51195812260-test.txt:2592) |
| 51509795151 att. 1 (RO-2) | D/project-deletion-safety-review/REVIEW.md:736-737 "found no files, so the log is all that CI kept" |
| 51852296198 and 51883693694 (CSA-1) | F/CONFIRMATION-FOUNDATION.md:456 |
| 52037814039 (CSA-2, Q2) | D/confirmation-dialogs-review/ci/failed-52037814039-test.log:2398 |

**(c) Cause: established.** F/CONFIRMATION-FOUNDATION.md:456: "no Playwright configuration asks for the reporter that writes it, so there is nothing to upload. Playwright did write its own account of the failure under `test-results/`, which is not uploaded."

*Workflows today [read], all in /home/user/dspack-studio/.github/workflows/*

| File | Upload step | `if:` | path | retention |
|---|---|---|---|---|
| ci.yml:100-106 | "Upload Playwright report on failure", name `playwright-report` | `failure()` (:101) | `playwright-report/` (:105) | 7 days |
| deploy-composer.yml:83-89 | `deploy-composer-playwright-report` | `failure()` (:84) | `playwright-report/` | 7 days |
| deploy-exhibit.yml:76-82 | `deploy-exhibit-playwright-report` | `failure()` (:77) | `playwright-report/` | 7 days |
| deploy-composer-experimental.yml | none | n/a | n/a | n/a |

*Configs today [read]*
- Across all 8 `playwright*.config.ts` there is no `reporter`, `screenshot`, `video` or `outputDir`.
- The only `trace` setting is `trace: "off"` at playwright.composer-local.config.ts:27.
- `retries` is 0 in CI-run suites, except smoke (`process.env.CI ? 1 : 0`, playwright.composer-smoke.config.ts:27). The two production configs use 1.
- So correcting the path alone would upload `test-results/**/error-context.md` (the logs name these files) but no screenshots or traces. Those need `use.screenshot` and `use.trace`.
- `test-results/` and `playwright-report/` are both gitignored.
- [my inference] ci.yml runs six Playwright configs in sequence into the default output directory. A later suite normally clears the earlier output, but a failed step stops the job, so the failing suite's output should be what remains. Not tested.

**(d) Probe/evidence:** no probe; the logs above. Per-run `error-context.md` survives only for local runs (listed under RO-1, RO-2, IS-RL-15).

**(e) Disposition:** recorded, not authorized, uncorrected. Last carried at F/CONFIRMATION-RECEIPTS.md:440 ("that a failed CI run keeps no Playwright report"); also F/CONFIRMATION-DIALOGS.md:353 and F/ROADMAP.md:1339, :1358.

---

## 2. Intermittent Sample Agents presentation at A2UI 1.0
**(a) First occurrence (local)**
- F/A6.1.md:315-322: full experimental suite on three workers (config sets two), 945 passed, 1 failed.
- E/composer-v6d.spec.ts:232, "14: inert, hidden, quiet, no dialog semantics; near view only, at most four at once…", A2UI 1.0, viewport 1440x900 [read].
- Assertion at line 250: `getByTestId('discovery-eligible-hotel-results-1').locator('[data-thumbnail]')` "element(s) not found", 20,000 ms.
- F/A6.1.md:319-320: "The message does not tell an absent card from a card whose thumbnail was not mounted, and the error context was not kept."

**(b) Recurrence, the first in CI**
- Run **49658699687** at `f01fb86a`, not re-run: E/composer-playground.spec.ts:561, "at 1280 px: the composition starts within 240 px; axe, keyboard and no horizontal overflow", A2UI 1.0.
- Failing line 568: "Test timeout of 180000ms exceeded … waiting for getByTestId('agents-more-hotel-results-1')".
- F/A6.1.md:777-780; D/a6-1-corrections-review/ci/failures-extract.txt (first block).
- No later recurrence of either test: I searched all preserved docs/logs for these failures. (The a5-review "attempt1-no-browser" failures predate this and had no browser.)

**(c) Cause: not established.**
- An early attribution ("approval seed missing in that worker") was withdrawn: F/A6.1.md:320-322; D/a6-1-review/REVIEW.md:484-503.
- Candidates named only as inference, D/a6-1-corrections-review/REVIEW.md:286-289: "the worker-scoped approval fixture, and the Agents panel taking whichever discovery result arrives last **[I]**".
- Not reproduced: 10/10, 20/20, 120/120, 60/60 focused and 34/34 under load (F/A6.1.md:323-326, :782-785).

**(d) Evidence:** F/a6-1-evidence/passing/browser-experimental-full.txt:946, :964-985; D/a6-1-corrections-review/ci/run-49658699687-test.txt:2461; results/browser-four-ci-failed-tests*.txt and browser-v6d-232.txt in the same review. No dedicated probe script.

**(e) Disposition:** recorded, not authorized (F/A6-DECISIONS.md:136; last enumerated at F/INTERACTION-READINESS.md:1494). D/a6-1-corrections-review/REVIEW.md:329-331: "seen twice during A6.1 and never diagnosed".

---

## 3. Inherited disclosure-test race
**(a) First occurrence**
- CI run **48761902150** at `deafe80`, 2026-12-11: composer-v6c.spec.ts:430, "at 390 and 320 px the older pages scroll no sideways either…", A2UI 0.9.1.
- Failed at line 446, 60 s timeout, `ds-open-mapping` "element is not visible".
- D/v6/evidence/v6-close-c1.txt:184-196; D/v6-c1-review/REVIEW.md:109-123. That test is now at E/composer-v6c.spec.ts:434.

**(b) Later, matching by signature**
- Both in run **49664553880** attempt 1 at `33c870b`, A2UI 0.9.1 (F/A6.1.md:770-774):
  - E/composer-v1-bar.spec.ts:269, "V1.7 at 1440 px: the bar keeps its height…". 60 s timeout at E/workspace.ts:108 (from spec line 293), `bw-open-preview` "element is not visible", 114 retries.
  - E/composer-v4.spec.ts:63, "the bar has Build, Compositions and Design system…", 1280x800 [read]. Line 92 expected ["Open Preview", "Open the surface editor"], received [].
- No recurrence found since.

**(c) Cause**
- *Established for the V6c case* by commit `236db0d`: "the test read the disclosure in between, then pressed its summary and closed it again" (D/a6-1-corrections-review/ci/earlier-disclosure-failure-48761902150.txt). Fixed for that one test only, by waiting for focus.
- *For the A6.1 pair: mechanism by code reading, not demonstrated.* D/a6-1-corrections-review/REVIEW.md:264-279: "The shared Build helper was not given the same wait"; "I did not reproduce it". F/A6.1.md:774: "**the cause is not conclusively established**".
- *Still present today [read]:* `showOlderPages` at E/workspace.ts:97-105 is still an unsynchronized `if (!(await …isVisible())) await …summary.click()`. Its comment still says "The disclosure is closed whenever Build is drawn afresh", which the review says is not what the application does. The same read-then-click pattern is in the `ds-older-pages` branch (E/workspace.ts:~86). Users: composer-v4.spec.ts, composer-v1-bar.spec.ts, workspace.ts.

**(d) Probe:** D/a6-1-corrections-review/probes/browser/older-pages.rspec.ts. Result in results/browser-older-pages-probe.txt: 0 ms on 8 of 8; helper left it open 20 of 20 with frames delayed 0/40/120/300 ms.

**(e) Disposition:** recorded, not authorized ("Review the inherited disclosure test race", F/A6.1.md:791).

---

## 4. Unexplained stage-height failure
**(a) First and only occurrence**
- Run **49664553880** attempt 1 at `33c870b`: E/composer-v2-stage.spec.ts:265, "390 px: below a short composition, the stage reaches the bottom of the window and the page is no longer for it", A2UI 0.9.1, 390x844 (limit = height - 40 = 804).
- Failing line 282: `expect(seen.bottom).toBeLessThan(height - 40)`, Expected < 804, Received 1072.984375. F/A6.1.md:775-776; D/a6-1-corrections-review/ci/run-49664553880-attempt1-test.txt:2295.

**(b) Recurrence:** none found.

**(c) Cause: "Cause unestablished."** The reviewer noted that all three attempt-1 failures fell "within about 90 seconds of each other, which suggests one transient condition on that runner **[I]**, but nothing in the log says what" (D/a6-1-corrections-review/REVIEW.md:283-285). It measured "269 px taller than allowed" after choosing the empty scenario.

**(d) Evidence:** the log above; no dedicated probe. Repeats: 60/60 and 34/34 (shared with item 2).

**(e) Disposition:** recorded, not authorized (F/A6.1.md:792).

---

## 5. Two optional A6.1 F-1 coverage gaps (T-1, T-2)
**(a) First recorded:** D/a6-1-corrections-review/REVIEW.md:378-381
- T-1: "no committed test pins two differing definitions at one id and version on a discard straight after load" (mutant N2, "Identity by id and version, not by content": **Not detected**, :365).
- T-2: "no committed test pins a kept version beside an opened device version on a discard straight after load" (mutant N5, "A kept version dropped whenever the list holds anything": **Not detected**, :368).
- These are unit-level gaps, not failures. No CI run applies.

**(b) Recurrence:** n/a.

**(c) Status:** "coverage notes on correct code. They do not affect acceptance" (:383).

**(d) Probes:** D/a6-1-corrections-review/probes/unit/r6-f1-boundary.probe.test.mts; probes/mutations.mjs; results/r6-mutant-N2-by-key.txt and r6-mutant-N5-drops-when-nonempty.txt.

**(e) Disposition:** "Optional; **recorded and deferred** to the reliability checkpoint" (F/A6.1.md:804; F/A6-DECISIONS.md:135). Still open: apps/composer/experimental/workspace/a6-1-f1.test.ts has no commits since `5cb1ddb` [read]. No e2e spec.
- *Naming traps:* some docs label this item "(A6.2's)" (F/A6.3b.md:1021, F/RECOVERY-UX.md:540), but it originates in A6.1. "T-1/T-2" is reused for different gaps in A6.3b (F/A6.3b.md:993) and Recovery UX (F/A6-DECISIONS.md:689; warned at F/RECOVERY-UX.md:595).

---

## 6. Block-bench dry-run timeout on main
**(a) First recorded**
- Run **49863271135** attempt 1 on `main` at `fbe5a5e`: packages/block-bench/live/dry-run.test.ts:41, "runs on the approved sidecars with no allowance, and refuses a draft sidecar or block unless allowed, marking that run provisional".
- "Test timed out in 5000ms" (ran 5,450 ms). F/A6.2.md:805-808. Added as item 6 at F/A6.2.md:953 and F/A6-DECISIONS.md:308. It is a unit test, so no e2e spec.

**(b) Later re-observations, same test, local, on overloaded machines**
- Project Deletion Safety corrections: F/project-deletion-safety-revisions-evidence/regression/pnpm-test-second-run-on-a-busy-machine.txt:860 (file 127,581 ms) and :862, :878-879. In the text only as an aggregate, F/PROJECT-DELETION-SAFETY.md:458: 23 of the 24 failures "by running out of time" and "All 24 passed when the run was made alone".
- CSA-1 correction: F/CONFIRMATION-FOUNDATION.md:388, "ran past its five seconds while my own runs had the machine at nearly three times its capacity. Alone it passes, in 1.6 seconds". Log: F/confirmation-correction-evidence/unit/pnpm-test-summary.txt:30-31.
- No second CI occurrence found.

**(c) Cause**
- For the CI run, **not established**: "Runner contention is consistent with these timings but not shown by them" (F/A6.2.md:886-894).
- Timings: earlier CI 3,533 / 2,336 / 2,769 ms; attempt 2 3,692 ms; alone 768 / 674 / 681 ms.
- The CSA-1 instance is headed "explained" by its author (machine load). These local instances show load *can* produce it; they do not prove it for CI.

**(d) Evidence:** F/a6-2-evidence/main-ci-failure/ (README.md with the timing table; ci/run-49863271135-test.txt:1173, :1207-1208). No probe.

**(e) Disposition:** recorded, not authorized. "The test's timeout, the CI workflow and the thresholds are unchanged" (F/A6.2.md:956).

---

# Separately recorded observations

## RO-1: inspector failure
**(a) First occurrence:** D/v6/B1.md:190 (10 December, local, four workers). "D1.1a's AC14 at 820 px in the A2UI 1.0 project": the Library showed "Not approved for A2UI 1.0". Matches the title at E/composer-d11a.spec.ts:339, `AC14: no axe finding at ${w} px…`; that is the only AC14 test with a width in its title [read], and B1.md gives no line number.

**(b) Second occurrence, where the name was given**
- L-2's second complete local run (19 December, worker 5): E/composer-authority.spec.ts:131, "one gate in the inspector: Hotel search v1 asks for a private value, Hotel results v1 is eligible…", A2UI 1.0, 1440x900.
- Failing line 158: gate stayed `data-eligible="false"`, "A person has not approved it for A2UI 1.0", 5 s. F/L-2.md:326-331. Named RO-1 at F/L-2.md:585-594.
- No third occurrence recorded. Never in CI.

**(c) Cause: not established, "Not attributed"** to Playwright, browser or application (F/L-2.md:593).
- Known: the path does not run `discovery.ts`; the worker's *saved* state held the approval; whether the test's *context* did is not known (D/l-2-review/REVIEW.md:278-281); deleting the record before load reproduces the page word for word (:273-277).
- Not reproduced: 40/40, 300/300 restorations, 80/80.

**(d) Probes/evidence:** D/l-2-review/probes/zz-review-inspector.spec.ts, idb-restore-stress.mjs; D/l-2-review/outputs/inspector/. F/l-2-evidence/regression/browser-experimental-full-second-run.txt:983; F/l-2-evidence/regression/second-run-failure/ (error-context, fixture-state-worker-5.json); F/l-2-evidence/revision/inspector/second-run-report.json.gz.

**(e) Disposition:** "distinct, unresolved pre-Pilot reliability observation", separate from the six (F/A6-DECISIONS.md:638; F/L-2.md:849).

## RO-2: recurring keyboard-focus failure
**Test:** E/composer-v6d.spec.ts:102, "13 and 26: Ask again keeps keyboard focus while it asks, and says so". Always the A2UI 0.9.1 project and a complete experimental run.

**(a)/(b) All five recorded occurrences**

| # | Where run | Failing line | Citation |
|---|---|---|---|
| 1 | Local, A4's first full run (869 passed, 2 failed) | **Not recorded** ("A4's record gives the test and not the line") | F/A4.md:463; D/l-2-corrections-review/REVIEW.md:338 |
| 2 | Local, A6.3b corrections at `58888a5` | Words never read "Checking… (unavailable)"; focus stayed | F/A6.3b.md:797-809; log F/a6-3b-evidence/corrections/regression/browser-experimental-full.txt:761 |
| 3 | Local, L-2 revision | Line 131 | F/L-2.md:606-621; log F/l-2-evidence/revision/regression/browser-experimental-full-at-revision.txt:768 |
| 4 | **CI run 50604274911 attempt 1**, `main` at `0f6dd7b` | Line 131; line 129 (focus) passed | F/L-2.md:751-755; log F/l-2-evidence/main-ci-failure/ci/main/run-50604274911-test.txt:2370 |
| 5 | **CI run 51509795151 attempt 1**, PR 201 at `172449a` | Line 131; line 129 passed | D/project-deletion-safety-review/REVIEW.md:732-737; F/PROJECT-DELETION-SAFETY.md:403; F/A6-DECISIONS.md:939 |

- Error: `Expected value: "Checking… (unavailable)"`, `Received array: ["Ask again"]`.
- A search of preserved failure logs finds no sixth. (D/v6/evidence/v6d-failing-first-ask-again.txt is the intended failing-first run, not a recurrence.) F/JOURNEY-DELETION-SAFETY.md:351: "RO-2 did not occur in either run, which explains nothing about it."
- **The name misleads:** in every instance with a kept log, focus held and the *"says so"* half failed.

**(c) Cause: not established.**
- A4 called it "sensitive to load" (F/A4.md:463); the later review calls that "a reasonable reading and it is not established" (D/l-2-corrections-review/REVIEW.md:341).
- Measured alone: busy words stand "5 to 21 ms, median about 14 ms, where an animation frame is 16.7 ms. In 30 of 40 runs they stood for less than one frame" (:340).
- Open distinction: "a busy state too brief for the sampler" or "one that never appeared" (:341).
- A separate product question is whether anyone can perceive about 14 ms (:342).

**(d) Probes/evidence:** D/l-2-corrections-review/probes/zz-review-v6d.spec.ts, v6d-timing-summary.py; D/l-2-corrections-review/outputs/ro/ro-2-v6d-timing-alone.txt; F/l-2-evidence/revision/regression/v6d/ and F/a6-3b-evidence/corrections/regression/v6d/ (repeat.sh, `failure-in-full-suite/error-context.md`); F/project-deletion-safety-revisions-evidence/ci/attempt-1-failure-excerpt.txt.

**(e) Disposition:** "**unresolved, recurring pre-Pilot reliability and accessibility issue requiring targeted investigation**" (F/A6-DECISIONS.md:639; F/L-2.md:850); "Unresolved, five recorded occurrences, cause not established" (F/A6-DECISIONS.md:954). Investigation needs its own authorization.

## RO-3: withdrawal-test ordering expectation
**(a) First recorded:** D/l-2-corrections-review/REVIEW.md:361-383 (6.4), one local `pnpm test` at `d702f80`. Unit test apps/composer/experimental/workspace/withdrawal.test.ts:46, "through the authority, the same interleaving keeps both, and concurrent withdrawals never overwrite each other". It "expects the one started first to take generation 1. In that run the other took it." Named RO-3 at F/L-2.md:851.

**(b) Recurrence:** none in a suite. The probe showed the other order in 12 of 900.

**(c) Cause: explained by code reading, not instrumented.** "each withdrawal hashes its definition before it reaches the authority's queue, so which one is queued first depends on which hash finishes first. The order the test expects is usual and is not guaranteed" (:379-381). The named property held 900 of 900. "No product defect is shown" (F/L-2.md:851).

**(d) Probe/evidence:** D/l-2-corrections-review/probes/zz-review-race.test.ts; D/l-2-corrections-review/outputs/regression/pnpm-test-and-typecheck.txt.

**(e) Disposition:** F/A6-DECISIONS.md:640, distinct, unresolved, separate from the six. No e2e spec.

## RO-4: "V6a R3"
**(a) First recorded:** D/recovery-ux-review/REVIEW.md:385-398 (G-1), local complete run at the head. E/composer-v6a.spec.ts:611, "R3: Edit's scroll region is named for its screen", A2UI 0.9.1, viewport narrowed 1440x900 to 320x800. Failing line 627, `await expect(region).toBeVisible()`, 5,000 ms; region `/Invite a teammate/` in `bw-stage` not found. Named RO-4 at F/A6-DECISIONS.md:687 and F/RECOVERY-UX.md:499.

**(b) Unlabelled recurrence**
- F/CONFIRMATION-FOUNDATION.md:276 (CSA-1, local, at `9ae53d7d`, A2UI 0.9.1): "failed once … while the machine was overloaded by my own parallel runs. It then passed 17 times out of 17 here and 28 out of 28 at `main`."
- Log: F/confirmation-foundation-evidence/found/I4-and-R3-at-9ae53d7d.txt:20 (9.2 s, `toBeVisible() failed`). Repeats: regression/R3-again-here.txt and R3-again-main.txt.
- Never seen in CI. So the recorded "once in 64 runs" is out of date.

**(c) Cause: not established; not attributed.** Both occurrences were local; the second is recorded as under overload.

**(d) Probe/evidence:** D/recovery-ux-review/probes/v6a-r3-runs.sh; D/recovery-ux-review/outputs/regression/ (experimental-complete-at-head.txt:684, :1135; v6a-r3-x60-*.txt).

**(e) Disposition:** distinct, unresolved, separate from the six (F/A6-DECISIONS.md:687-688).

## IS-RL-15: fixture/storage timing
**(a) First recorded:** F/INSPECTOR-SAFETY.md:696-701, in three local repeats, A2UI 1.0, two tests failed in **set-up**: P2 at 320x568 and P3 at 844x390 of E/composer-inspector-safety.spec.ts (IS-RL-8 describe, now :1075; P2 :1146, P3 :1184; at the time :1051 and :1070). Error: `getByTestId('pg-frame')` "element(s) not found", 5,000 ms; the page showed "Not approved for A2UI 1.0".

**(b) Recurrence:** none recorded. The reviewer saw none in 411 runs of tests (D/inspector-safety-review/REVIEW.md:575-578).

**(c) Cause: not established.**
- The first draft said "The likely cause is in Playwright 1.61.1" (storage restore waits for the request, not the transaction). Corrected at F/INSPECTOR-SAFETY.md:907: "An unconfirmed observation; its cause is not established… it was never seen to."
- Forced: record lost 16 of 16 with the commit held. Unmodified: 0 missing in 776.
- Not excluded: the app reading late, or the fixture captured before its own write was durable (D/inspector-safety-review/REVIEW.md:593-596).

**(d) Probes/evidence:** F/inspector-safety-final-evidence/passing/storage-state/ (late.cjs, restore.cjs, gap.cjs, results.txt, failure-1.txt, failure-2.txt). Fixture: E/a2ui-version.ts.

**(e) Disposition:** retained as an unconfirmed reliability observation (F/A6-DECISIONS.md:870, :894; F/INSPECTOR-SAFETY.md:1137). Suggested discriminating check: the fixture asserts that approvals arrived before each test (D/inspector-safety-review/REVIEW.md:597-599).

## Mutation-script concern
**(a) First recorded:** GitHub's automatic Copilot review on #197, 2026-12-20T09:00:11Z: "a runner startup failure can print `caught: yes` even when no assertions ran" (F/l-2-evidence/main-ci-failure/post-merge/automatic-review.txt). In the docs at F/L-2.md:854 and :910-918; F/A6-DECISIONS.md:643; F/ROADMAP.md:1090.

**Code [read]:** F/l-2-evidence/tools/mutations.py:56-60 and mutations-review.py:46-49. The `except` branch appends "(no report…)" to `failed`, then prints `'yes' if failed`.

**(b) Recurrence:** none. **(c) Cause:** established by reading. "**No recorded mutation result was affected**" (F/L-2.md:854).

**(d) Contrast:** D/l-2-review/probes/mutation-unit.py:101 and D/l-2-corrections-review/probes/mutation-unit-r2.py:113 return `None` on a missing report, i.e. keep it distinct. Recorded outputs: F/l-2-evidence/mutations/ and F/l-2-evidence/revision/mutations/.

**(e) Disposition:** recorded for the pre-Pilot reliability assessment; scripts unchanged. Evidence tooling only, no product or CI effect.

## CF-N3: incorrect restore-failure message
**(a) First recorded:** F/CONFIRMATION-FOUNDATION.md:643, after the CSA-1 merge, from the automatic review of #203 on library.tsx:1575: "While a restoration runs, the canvas can ask again and a second one can be confirmed. The approval is restored once and rightly, but the second can then say 'Not restored: it changed in another tab', which is untrue. Seen in 3 of 4 trials with the processor slowed 20 times, 0 of 4 without."
- [read] The raw output shows the untrue "changed in another tab" text twice and "Not restored: the approval of v4 is not withdrawn" once. So the "another tab" wording appeared in 2 trials, not 3.

**(b) Recurrence:** none beyond that measurement. No e2e test covers it.

**(c) Cause: identified in the review comment:** the version menu and canvas can reopen the confirmation while a restoration is pending; refuse that "while `lifecycleBusy` is true, as the inspector's opener already does". Message sources [read]: apps/composer/experimental/workspace/withdrawal.ts:71 and :84; library.tsx:1658-1660. `lifecycleBusy` is at library.tsx:447, passed at :2994.

**(d) Probe/evidence:** F/confirmation-foundation-closure-evidence/post-merge/automatic-review-probe.spec.ts (test "1 restore again while restoring, N ms"), merge-slowed-20-times.jsonl, merge.jsonl, comments.txt.

**(e) Disposition:** assigned to the reliability checkpoint (F/A6-DECISIONS.md:1128, :1161). Not corrected.

## "Q2" outline failure
**(a) First recorded:** CSA-2's first CI run **52037814039** attempt 1 at `74165177`, E/composer-confirmations.spec.ts:142, `Q2 Discard the outline 390x844 pinched to 3`, at **both** A2UI versions. `Expected: >= 6, Received: 0`, then line 217, now `expect(tried).toBeGreaterThanOrEqual(6)` at about :229. F/A6-DECISIONS.md:1137; F/CONFIRMATION-DIALOGS.md:311 ("Nothing acted wrongly; nothing was checked there either").

**(b) Recurrence:** none. Passed in run 52056601705 at `35803639` and in main CI 52089938765 (F/A6-DECISIONS.md:1147, :1153); 8 of 8 in the review.

**(c) Cause: not established.** Reviewer: both versions failed "in one run, about an hour apart: that pattern looks like a condition of that run more than a rare race. This is a reading, not a finding" (D/confirmation-dialogs-review/REVIEW.md:77). The diagnostic also changes the test's timing.

**(d) Evidence/probes:** D/confirmation-dialogs-review/ci/failed-52037814039-test.log:2342-2380; probes/rv-q2-control.spec.ts.txt and rv-q2.config.ts; outputs/q2-repeat.log.txt, q2-control.log.txt. A diagnostic is committed: E/confirmations.ts:412 logs `Q2 not pressed: …`.

**(e) Disposition:** "It is kept for the reliability checkpoint" (F/CONFIRMATION-DIALOGS.md:315, :353; F/A6-DECISIONS.md:1161).

## The two CSA-3 page-test additions
Assigned at F/CONFIRMATION-RECEIPTS.md:440 and F/A6-DECISIONS.md:1198. The gaps are disclosed at F/CONFIRMATION-RECEIPTS.md:262-263; the suite "still has no test of either" (:417). Both are coverage gaps, not failures; "Not a material defect" for each (D/recoverable-removals-review/REVIEW.md:128, :147). Neither is in E/composer-receipts.spec.ts.

**Probe file:** D/recoverable-removals-review/probes/rv-contract.spec.ts (helpers rv-lib.ts, config rv.config.ts, runner run-contract.sh.txt).

**A. Removal identity at the press, delayed edit application (control f)**
- `G1a an edit applied late: Remove pressed ${n} times, ${gap} ms apart, at one place, before the removal is applied` (:61; n/gap = 2/0, 3/40, 6/100, 2/250).
- `G1b an edit applied late: two different Removes pressed in one step take those two examples, by their ids` (:92). Also G1c (:122): the last two examples' Removes leave one.
- Technique: slows `crypto.subtle.digest` in the page (1,500 ms for G1a, 400 ms for G1b).
- Results (REVIEW.md:134-143): the candidate removed only "two". `main` removed 2, 3, 2 and 4 examples; G1b on `main` removed "two" and **"none"**, a wrong example. Raw: outputs/contract-main.jsonl.
- *Porting caution [read]:* outputs/contract-main.log.txt says "6 passed" because `RV_BASELINE=1` inverts the expectations. `main` showing the fault is what "passes" there. Remove the BASELINE branches when porting.

**B. Project guard `within` (control i)**
- `G2 an example's receipt in a project: the workspace left, ${via} opened, and the first project again` (:187) with via = "another project". Path: Projects page, open another project (lands on Build), return.
- Guard: apps/composer/experimental/shell/project-chip.tsx:59. Unit tests only: experimental/confirm/receipts.test.ts:196-203 and experimental/workspace/example-receipts.test.ts:119-121.
- With the guard: receipt gone, both versions. Guard removed (probes/control-i-guard-out.diff, built by mut-build.sh.txt, run at 0.9.1): receipt **still there**, test fails (outputs/control-i-guard-out.jsonl and .log.txt).
- `main` has no receipts, so G2 is skipped on `main`; the comparison is against the guard-removed build, not `main`.
- *Variant warning:* via = "the Sample" fails on the candidate too, at both versions (outputs/contract-corrected-0.9.1.log.txt, contract-corrected-1.0.log.txt). That is accepted finding **RA-2**, "A receipt survives the Sample opened and left at once"; it lapses after 300 ms or more (REVIEW.md:201).
- Severity bound: "Even without it, nothing could be restored into another project" (REVIEW.md:158).

---

# Cross-item note
- *Documented:* RO-1's two occurrences share the 1.0 fixture and symptom (D/l-2-review/REVIEW.md:286-288).
- *My inference:* IS-RL-15 (1.0 approvals missing in set-up) and item 2 (1.0 card missing) fit the same family: E/a2ui-version.ts's worker-scoped approval state apparently not present at the page's first read. No document I found links IS-RL-15 to RO-1 or item 2. If they are linked, one discriminating fixture check would serve all three.
- N7 (run 50339373413) is another intermittent CI failure, not on your list. It was corrected test-side, with its cause "probable, not confirmed" (F/A6.3b.md:533-554).

# Could not locate
- The exact failing line for RO-2 occurrence 1 (A4), and any kept log of it.
- Any CI screenshot, trace or error-context for any failed CI run.
- Any recurrence of item 4, or of item 2 after run 49658699687, or of item 3 after run 49664553880.
- Any dedicated probe for items 2, 4 and 6.
- The exact spec line for RO-1's first occurrence (B1.md names only "D1.1a's AC14 at 820 px").
- Any document that connects CONFIRMATION-FOUNDATION.md:276 to RO-4, or the local block-bench timeouts to checkpoint item 6.
- I searched preserved docs and logs only. I did not query GitHub, so occurrences in CI runs whose logs were not preserved would not appear here.
