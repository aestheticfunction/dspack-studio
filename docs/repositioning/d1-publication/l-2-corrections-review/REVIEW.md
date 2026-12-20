# L-2 — targeted independent acceptance review of the corrections

Pull request #197 of `aestheticfunction/dspack-studio`, draft, at the exact head
`d702f800fd24c0fb5f10a6f4bd5680b2a0931e27` (branch `claude/dazzling-sagan-jlnn5t`, base `main` at `c899d6f`).

This is the second round. The first review ([../l-2-review/REVIEW.md](../l-2-review/REVIEW.md), commit `04505a9`, of
the head `e588bf1`) returned TARGETED REVISIONS REQUIRED and asked for R-1, R-2 and R-3. Read for this round: that
review; `functional/A6-DECISIONS.md` section 19 (the owner's authorization of the F-1 and F-2 corrections only);
`functional/L-2.md` section 20; `functional/l-2-evidence/revision/`; `functional/ROADMAP.md` section 7.45; the pull
request's description; the five commits `30c054b`, `2f8db43`, `5b41ca6`, `aa39c97` and `d702f80`.

Everything below that is stated as observed was run or read by me in this round. Outputs are under `outputs/`, the
probes that produced them under `probes/`. What I did not establish, and my own errors, are in
[LIMITATIONS.md](LIMITATIONS.md).

## 1. Verdict

**ACCEPT.**

The three required revisions are done, and each is shown with its control, which I reproduced:

1. **L13's coverage is restored at both A2UI versions, with nothing weakened** (R-1). With N1's refusal-branch guard
   removed, the restored L13 fails at A2UI 0.9.1 and 1.0, on the head's code and on the base's. It passes on both
   unchanged. No assertion, timeout or other test was removed or changed.
2. **The record is corrected, by addition** (R-2), and the corrections say what I measured.
3. **G1, R6 and R7 pin the three decisions** (R-3) at Astryx and shadcn/ui and at A2UI 0.9.1 and 1.0. Each fails under
   its mutant, alone, at all four combinations.

On the departure from AC-8: the record states that AC-8 is still not met as written in one respect, because A5's
spec is changed. I find the coverage of both N1 branches equivalent to what A5 accepted, and L13's hold stronger in
one respect (2.2). That is sufficient, in my judgement, to accept the documented qualification. The decision to accept
it is the owner's.

The production implementation is unchanged: `discovery.ts` is the same blob at every commit of the round, and so the
first review's findings on the obligation, the boundaries and the existing semantics stand.

Not conditions of this verdict: the two reliability observations **RO-1** and **RO-2** (section 6), a third thing I
ran into myself (6.4), and the observations of section 7.

This verdict is on the candidate at `d702f80`. Nothing was implemented, merged, deployed or activated by this review.
The pull request and its branch were not changed, and no other increment was begun.

## 2. The required revisions

### 2.1 R-1: L13 restored

What changed (`outputs/identity/test-diff-facts.txt`). In `e2e/composer-a5-lifecycle.spec.ts`, +73 −3: an init script
and helper are added; L13 calls the new helper where it called `evaluationHeldAfterReads`; two comment lines are
replaced; one line is added before the drain. No `expect`, timeout or test is removed. L14, `evaluationHeldAfterReads`
and `readsBeforeLastHashing` are textually identical at `e588bf1` and `d702f80`. `e2e/a5-gate.ts`,
`simulation-lifecycle.ts` and the Playwright configuration are the same blobs.

What I ran (`outputs/controls/browser-l13-controls.txt`). The revision's spec, against six artifacts: the one I built
at `d702f80`, the base's, and the four N1 controls built for the first review (the application code is byte-identical
at `e588bf1` and `d702f80`). With them, the first review's own probe RV-N1, and A5's spec as accepted (`59ccf00`'s
file) where the code is the base's.

| Build | Restored L13 | L14 (unchanged) | RV-N1 (first review's probe) | L13 / L14 as accepted by A5 |
|---|---|---|---|---|
| Revision, unchanged | **passes**, both versions | passes, both | passes, both | (cannot run at the head; first review, 3.4) |
| Base (`59ccf00`'s code) | passes, both | passes, both | passes, both | pass, both |
| **Head code, refusal-branch guard removed** | **fails**, both: `-sim-unavailable, +sim-show` | passes, both | fails, both | |
| Head code, failure-branch guard removed | passes, both | **fails**, both: `-sim-unreadable, +sim-show` | passes, both | |
| Base code, refusal-branch guard removed | **fails**, both | passes, both | fails, both | L13 fails, L14 passes, both |
| Base code, failure-branch guard removed | passes, both | fails, both | | L13 passes, L14 fails, both |

Every row agrees with L-2.md section 20.7. The restored L13 fails on L13's own assertion ("nothing added or removed,
even for a moment"), with the same two nodes as RV-N1 and as A5's original at the base: after the showing refused the
withdrawn version, the older evaluation arrived and "Show it" was offered again. It agrees with the accepted L13 on
every build where the accepted one can run, and with RV-N1 on every build.

How it holds, checked independently (`outputs/browser/attribution-diagnostic.txt`, from an instrumented copy of the
revision's spec, `probes/zz-review-attribution.spec.ts`). The new init script labels each digest and each read of the
authority store by its call stack. In the built, minified artifact, at both A2UI versions:

- The six digests and two reads of the evaluation's authorization carry `Object.ao [as authorizeReference]`: the
  function is minified to `ao`, and the name survives as the property it is called through.
- The twelve digests and one read of its discovery carry `aL.evaluate` and not `authorizeReference`.
- The other twelve digests and three reads carry neither.
- One unheld revision: 36 events, 6 authority reads and 30 digests, the same totals as the first review counted and
  the record states. The order of events differs from the one printed in section 20.6; reads are logged when they
  answer, so the order varies with timing. The counts do not.
- Held: the authorization makes all six digests and both reads, the second being its confirmation, while discovery
  waits at its first digest.

So the state L13 now holds is the one F-1 asked for: an evaluation whose authorization has confirmed the version
usable, still pending. It is reached by construction, not by where a count of reads happens to fall.

If a later build lost either name, the test would fail and not pass: the helper requires at least one authorization
read and one discovery digest in the unheld revision, and waits for the authorization's reads while discovery is
held. I did not build such an artifact to show this; it is read from the helper (LIMITATIONS.md, 3).

Stability (`outputs/browser/lifecycle-and-l2-at-revision.txt`). The restored L13 alone, 15 times at each version, two
workers, while my unit mutation run used the other processors: **30 of 30**, 13.8 to 17.2 seconds each. A5's whole
lifecycle spec and the L-2 spec at the revision: **40 of 40** (28 and 12).

**Done.**

### 2.2 The qualification to AC-8: is the coverage equivalent or stronger?

AC-8 said the accepted callers' tests pass unchanged. They do not: A5's spec is changed, in L13's hold (this round)
and in the helper L13 and L14 shared (`18e73b9`, the first round). The record says so and does not claim AC-8 is met
(section 20.5, 20.12; ROADMAP 7.45, "Carried, unchanged").

What equivalence needs is that each test still fails for the defect it was accepted to catch, and still passes
without it, with the same assertions.

| | A5 as accepted, on the base's code | The revision, on the head's code | The revision, on the base's code |
|---|---|---|---|
| L13, refusal-branch guard removed | fails, both versions | fails, both | fails, both |
| L14, failure-branch guard removed | fails, both | fails, both | fails, both |
| L13 and L14, guards in place | pass, both | pass, both | pass, both |
| Assertions and timeouts after the hold | A5's | A5's, plus one: discovery was still held when released | the same |

- **Equivalent**, for both branches: the same defect produces the same failure on the same assertion, at both
  versions.
- **Stronger in one respect.** The accepted L13 held the evaluation at a point found by counting reads in the build
  under test. L-2 moved that point, which is how the first round lost the coverage without any test failing. The
  restored L13 holds the evaluation's discovery itself and checks, before it goes on, that the authorization made its
  confirming read and that discovery is held; it then asserts on release that discovery was still held. A change in
  the number or order of reads no longer moves it silently.
- **Different in one respect, and not weaker for N1.** The accepted L13's evaluation was held with both of its halves
  unfinished. The restored one is held with its authorization answered and its discovery unfinished. In both, the
  evaluation's answer "usable" is formed before the withdrawal and delivered after the showing's refusal, which is
  what the guard must set aside.
- **A dependence it did not have.** The hold now reads call stacks, which needs the browser's asynchronous stack
  traces and the operation's name in the build (section 7, O-2). The suite runs one browser, Chromium, and the test
  fails loudly if either is missing.

**Equivalent for both branches, and stronger for L13 in how it finds its hold. Sufficient, in my judgement, to accept
the documented qualification.**

### 2.3 R-2: the record's corrections

Section 20.5 corrects, by addition, section 13.1's sentence, E-7, section 18's AC-8 row with section 19's item 1, and
section 13.2's inference about the inspector failure. I checked each against what I measured:

- The guard matters whenever an evaluation is pending after its authorization confirmed, which includes while
  discovery runs; that is not RL-1's residual window; the page can hold it. Correct, and it is what 2.1 shows.
- "The reduced coverage was a consequence of where the adapted helper held, not of the correction." Correct.
- My reference to "16 (AC-8)" was wrong: section 16 does not mention L13. The record noticed, and took it to mean
  section 18's AC-8 row, which is what I meant (LIMITATIONS.md, my own errors, 1).
- The worker of the failing inspector test, which rested on the candidate's report in the first round, can now be
  checked: `revision/inspector/second-run-workers.tsv` has one row per result, and its only failing result has
  `workerIndex` 5 (`outputs/preservation/revision-evidence-spot-checks.txt`).

Sections 1 to 19 of L-2.md are otherwise as they were at `e588bf1`. One paragraph above section 1, the document's
status line, is edited in place to say where the work now stands (section 7, O-3).

**Done.**

### 2.4 R-3: G1, R6 and R7

In `l2-in-flight.test.ts`, +153 −1 (the import line). Two hunks of additions; no earlier line of the file is altered.
84 tests where there were 72: G1, R6 and R7 at each of the four combinations of Astryx and shadcn/ui with A2UI 0.9.1
and 1.0.

At the head: **84 of 84** (`outputs/unit/revised-file-at-base-code.txt`). Against `59ccf00`'s `discovery.ts`: **60
failed, 24 passed**: the first round's 48, and G1, R6 and R7 four times each, on the messages the record gives.

My 29 mutants of the first round, and three new ones, against the revised file
(`outputs/mutation/unit-mutants-revised-file.txt`; `discovery.ts` restored and compared byte for byte):

| Mutant | First round (72 tests) | Now (84 tests) |
|---|---|---|
| **V-07** the gate is confirmed before the confirming authority read | not caught | **caught by G1 alone**, 4 of 4: "expected 'AUTHORIZED across the change' to be 'ineligible'" |
| **V-09** `resolve` authorizes again while the host renders | not caught | **caught by R6 alone**, 4 of 4: "while the host renders, only the first authorization has read the authority: expected 4 to be 2" |
| **V-18** a confirming read that throws is taken as no change | not caught | **caught by R7 alone**, 4 of 4: "promise resolved … instead of rejecting" |
| The 24 caught before (R-M1 to R-M11, V-01 to V-05, V-08, V-10 to V-14, V-16, V-17) | caught | all still caught, each by at least the cases that caught it before |
| V-06 the confirming read is made before the evaluation | not caught by a unit test; caught in the browser by B1 | the same |
| V-15 (equivalent) | not caught | the same |
| V-21 (new) a throw inside `resolve`'s second authorization is taken as the first authorization's answer | | caught by R7, 4 of 4 |
| V-19, V-22 (new) V-07 and V-18 at the second evaluation only | | not caught (section 7, O-1) |

Reading the three tests:

- **G1** damages the block information as the second authority read begins, so the change lands while the confirming
  read is in flight. The right order (gate after that read) sees it; the wrong one does not. Its control, another
  composition's entry landing at the same point, is still authorized, so the test does not pass by refusing
  everything. It runs an ordinary and a promoted composition.
- **R6** holds the rendering at its last step and requires that the authority has been read no more than a first
  authorization alone reads. Then, with a withdrawal committed while the rendering is held, the call must refuse and
  return no messages; with none, the held rendering must equal an unheld one. It sees V-09 where my first-round probe
  could not, for the reason section 20.7 gives. Its detection of a concurrent authorization waits a fixed 200 ms
  (section 7, O-4).
- **R7** throws at the first read (the control, as before L-2), at the confirming read, and at the fourth read of
  `resolve`, and requires each call to reject after exactly that many reads. Readable again, the version authorizes
  and resolves.

Legitimate behaviour is preserved in each: every one of the three has a positive control that passes at the head.

**Done.**

## 3. Preservation

- **The production implementation.** `discovery.ts` is blob `a7fb3e6b` at `e588bf1`, `30c054b`, `2f8db43`, `5b41ca6`,
  `aa39c97` and `d702f80`. So are `simulation-lifecycle.ts`, `e2e/a5-gate.ts`, `e2e/composer-l2.spec.ts` and the
  experimental Playwright configuration (`outputs/identity/scope-and-preservation.txt`). Outside `docs/`, the round
  changes the two test files and nothing else: no source, workflow, manifest, lockfile, configuration or script.
- **The built artifacts say the same** (4.4): the chunk that carries discovery is byte-identical to the reviewed
  head's.
- **L14** is textually unchanged, passes at the revision and the base, and fails at both versions with the
  failure-branch guard removed (2.1).
- **Existing coverage.** The 72 earlier unit tests are untouched and pass. The 24 mutants caught before are caught
  now. The lifecycle spec's other 24 tests and the L-2 spec's 12 pass (both A2UI versions counted).
- **The first review** is preserved in the pull request unedited: the tree of `l-2-review/` at `d702f80` is `04505a9`'s
  (`e7257056`), 67 files, and its 66 checksums verify from a clean extract. `30c054b`, which adds it, has `e588bf1` as
  its parent and adds nothing else.
- **Earlier records and evidence** (`outputs/preservation/records-unchanged.txt`). Between `e588bf1` and `d702f80`:
  102 files added, 7 modified, none deleted. A6-DECISIONS (+22) and the roadmap (+15) are pure additions. L-2.md is
  +241 −2, the two removed lines being the status paragraph. The L-2 evidence manifest keeps all 62 of its earlier
  entries with the same checksums but its own README's, and adds 35, all under `revision/` or `tools/`.
- **RL-1 to RL-5** stand as written (section 20.12). Nothing in the round narrows or widens the transactional
  limitation, and nothing claims it closed.

## 4. Controls, regression, CI, isolation, evidence and production

### 4.1 Negative controls

Browser: 2.1. Unit: 2.4. Every control of the record that I reran gave the record's result. The four N1 artifacts are
the first review's builds; the revision's own controls rebuilt theirs (`revision/controls/`), and the two sets agree.

### 4.2 Regression, run by me at `d702f80`

`outputs/regression/`.

- **`pnpm -r typecheck`:** exit 0, 18 packages.
- **`pnpm test`:** every package passed but Composer, which was **2,383 passed and 1 failed of 2,384** in my first
  run, and **2,384 of 2,384** in my second. The L-2 file was 84 of 84 in both. The one failure is an older test that
  this pull request does not touch, and I did not presume a cause: section 6.4.
- **The L-2 unit file alone, ten more times:** 10 of 10, 84 tests each.
- **The complete experimental suite, both A2UI versions, once:** **1,089 passed, 5 skipped, none failed**, of 1,094,
  in 33.4 minutes, with the repository's two workers and no retries
  (`outputs/regression/full-experimental-at-revision.txt`). L13 and L14, the L-2 spec, the inspector test and V6d's
  test passed at both versions. The five skipped are in the A2UI 1.0 project, the same number as in CI's run.

### 4.3 CI run 50561990795

`outputs/ci/ci-run-50561990795.txt`, read through the API. Event `pull_request`, attempt 1, concluded success,
`head_sha` the exact head. The job checked out the merge commit `dbfb1cd`, whose parents are `c899d6f` and `d702f80`
and whose tree (`de91f59c`) is identical to the head's, so what CI tested is the head's content.

- Unit: Composer **2,384** in 118 files, the L-2 file 84; composer-core 1,104; authority 421 with 3 skipped; agent 66.
- Experimental: **1,089 passed, 5 skipped**; in the log, 981 passed marks and 5 skipped marks in the step's dot
  lines and no failed, flaky or timed-out mark; no retries are configured. With no failure, V6d's test and the
  inspector test passed there (neither is among the skipped).
- The exhibit's suite 109 with 4 skipped; smoke and product 131; agent mode 90; local-only 69; real agent 10;
  `check-default-artifact` 30 files clean of 135 markers; `check-experimental-deploy` passes; `protocol-p0` success;
  `production-hosted-ai-off` skipped, as it runs only on a push to `main`.
- Three runs exist for the branch, one per pushed head: `e588bf1`, `aa39c97` (the superseded head, also success) and
  `d702f80`. Each is attempt 1. Nothing was rerun.

The pull request's description states the same figures.

### 4.4 Artifact isolation

`outputs/artifacts/artifact-comparison.txt`. I built the default, experimental and local-only artifacts at `d702f80`
in the worktree and at the path where the first review built `e588bf1`'s, and compared them file by file.

- **Default:** the same 30 files; 27 byte-identical; the other three differ in two per-build tokens each. The L-2
  sentence is in none. `check-default-artifact`: 30 files clean of 135 markers.
- **Experimental:** 58 files; 52 byte-identical, **the discovery chunk `337.e52c8174b0b9a10d.js` among them**. Two
  chunks differ only in a generated timestamp, and with them their hashes, the webpack runtime that lists the hashes,
  and the three pages that name the runtime and the build.
- **Local-only:** the same, with its discovery chunk `972.6a0f8854680e06c2.js` byte-identical. Its webpack runtime
  also differs in local variable names (`i` and `c`), as the record says; I did not reduce that further than seeing it
  (LIMITATIONS.md, 6).
- `check-experimental-deploy`: the local-only artifact carries all four runner markers and the experimental none;
  configurations and artifact pass.

A test-only round should leave the served code the same, and it does.

### 4.5 Evidence integrity

`outputs/preservation/manifests.txt`. From a clean extract of `d702f80`: **49 manifests, 48 verifying in full**; the
49th is the inherited `a6-2-evidence/main-ci-failure` at 27 of 28, as at every earlier head. `l-2-evidence` verifies
**97 of 97** and leaves no file of its directory unlisted. `l-2-review` verifies 66 of 66.

Spot checks of the revision's evidence against my own runs (`outputs/preservation/revision-evidence-spot-checks.txt`):
the controls' outputs, the mutation outputs, the 60-of-84 run, the attribution counts, the isolation findings and the
complete run's log each say what section 20 says they say, and what I found. The SHA-256 values the controls print for
the restored `discovery.ts` and `simulation-lifecycle.ts` are those of the files at `d702f80`.

### 4.6 Production, read only

`outputs/production/`. Deployment `48470200`, created on 19 December before any of this work, serves version
`c5ba85c6` at 100%, at the start of this review and at its end. The versions uploaded for the pull request's branch
(00:55 and 00:57 UTC on 20 December) are preview aliases and are not deployed. There is no D1 database.
`GET /api/authority` answers 404. The scripts the production page references do not carry the L-2 sentence. No account
value is recorded. Nothing was written.

One thing of my own to state: publishing the first review on `claude/keen-albattani-yjsl5i` caused the repository's
Cloudflare integration to upload a preview version for that branch (version 718, 23:07 UTC on 19 December). It is a
preview alias, not a deployment. Publishing this review will do the same (LIMITATIONS.md, 9).

## 5. The procedural departures

Section 20.11 records five, E-8 to E-12, and a note on V-06. Each is accurate as far as I can check it.

| | What the record says | What I find |
|---|---|---|
| E-8 | The round's plan was not committed before its tests. Failing first is claimed only in the sense that each new test fails at the base's code and under its mutant | Consistent with the commits: the two test commits are dated 00:17:20Z and the first commit holding section 20 is 00:52:59Z. Nothing in the history precedes the tests with a plan, and the record does not claim otherwise. The kept report of the revision's complete run begins at 00:14:19Z, three minutes before the test commits, which agrees with it. What it does claim, I reproduced (2.1, 2.4). This is a real departure from A6.3b's practice, stated plainly, and I have no way to check when the tests were first run. Since both the failing and the passing state of every new test are reproducible from the commits, I do not treat it as a defect of the evidence |
| E-9 | L13 holds discovery, identified by stack, and not at the point R-1 suggested | R-1 allowed another way. The way chosen is better than my probe's: it does not depend on discovery outlasting the authorization unaided, which the record measured it does not in this build (2.1, 2.2) |
| E-10, E-11 | Two tooling corrections: a runtime comparison that was too strict; a printed digest that includes paths | Both concern the round's own tools and were corrected or bounded before use. I compared artifacts with my own script (4.4) |
| V-06 | Still not caught by a unit test | As the first review found; caught in the browser by B1. It was not one of F-2's three |
| E-12 | A miscount in 20.7 ("26" for 24) corrected in place in `d702f80`, before any review; RO-1's row extended in the same commit | The commit changes L-2.md only, +5 −3, and is exactly that. 3 + 24 + 2 is 29 |

Not listed as a departure, and small: the status paragraph (section 7, O-3).

## 6. Reliability observations

Two observations are recorded here at the owner's direction, **RO-1** and **RO-2**, for pre-Pilot reliability and
accessibility assessment. **Neither has an established cause.** Neither is a condition of L-2's acceptance, and
neither is L-2's: the round changes no application code.

### 6.1 RO-1: the inspector failure

As the first review's F-3 and L-2.md section 20.8 record it, which I checked and find accurate.

| | |
|---|---|
| What | In a complete experimental run, in the A2UI 1.0 project, a page read no 1.0 approval for a version the worker's fixture had approved: `composer-authority.spec.ts:131`, the inspector's gate, "A person has not approved it for A2UI 1.0" |
| Seen | Twice: `v6/B1.md` (10 December; a different test, the same fixture, the same symptom) and L-2's second complete run (19 December, worker 5) |
| Not reproduced | Alone, 40 of 40; in the first review, 300 of 300 restorations of the kept state and 80 of 80 repetitions; every other complete run, including mine in this round and CI's two at `aa39c97` and `d702f80` |
| Known | Its path does not run `discovery.ts`, and L-2 writes nothing. The message means the record the page read held no such approval. The worker's saved state held it |
| Not known | Its cause: somewhere between the fixture's saved state and the page's first read of its store, in a complete run. Not attributed to Playwright, the browser or the application |
| Status | Open. Recorded in L-2.md 20.8, A6-DECISIONS 19 and ROADMAP 7.45 as RO-1 |

### 6.2 RO-2: V6d's keyboard-focus test, "Ask again keeps keyboard focus while it asks, and says so"

Recorded here as **RO-2**. L-2.md section 20.9 describes this failure accurately and leaves its carrying to the owner;
it does not yet carry the name.

| | |
|---|---|
| What | `e2e/composer-v6d.spec.ts:102`, "13 and 26: Ask again keeps keyboard focus while it asks, and says so". The test focuses Ask again, presses Enter, and samples every animation frame for 1.5 seconds: which element has focus, and what the button says. It requires that focus never leaves the button (it cites WCAG 2.2 SC 2.4.3) and that the button was seen saying "Checking…" while unavailable. In each failure the words seen were only "Ask again": the busy state was never sampled |
| Seen | **Three times in the record**, each in a complete experimental run, each in the A2UI 0.9.1 project: A4's first full run (`A4.md`, section 15); A6.3b's corrections round (`A6.3b.md`, section 22.9); L-2's revision (`L-2.md`, section 20.9). It did not occur in my complete run in this round or in CI's |
| Which assertion | In the two instances whose logs are kept, the words (`Expected value: "Checking… (unavailable)"`, `Received array: ["Ask again"]`, line 131). The focus assertion two lines above it had passed: focus stayed on the button. A4's record gives the test and not the line |
| Not reproduced | Alone: 12 of 12 (A4); 20 of 20 at each of two builds (A6.3b); 20 of 20 at the revision and at the reviewed head (L-2). In this round, alone and instrumented, 20 of 20 at each version. It passed in CI's runs at `e588bf1`, `aa39c97` and `d702f80`, and in the first review's complete run |
| Known | L-2 and its revision do not reach it: the artifact's code is the reviewed head's (4.4), and the instances at A4 and A6.3b predate L-2. Each recorded instance is at A2UI 0.9.1 and in a complete run. **Measured in this round, the test run alone** (`outputs/ro/ro-2-v6d-timing-alone.txt`): the busy words appear about 2 ms after the key press and stand for 5 to 21 ms, median about 14 ms, where an animation frame is 16.7 ms. In 30 of 40 runs they stood for less than one frame. The sampler saw them in all 40 |
| Not known | **Its cause.** The records call it "sensitive to load" and say the test "samples a transient state that can last less than a frame". That is a reasonable reading and it is not established: no failing instance has shown how long the busy state lasted, or whether it was shown at all. My measurement shows the state is short enough that a frame-by-frame sampler could miss it; it does not show that this is what happened. The evidence does not distinguish a busy state too brief for the sampler from one that never appeared, and those differ for a person: in the second, a keyboard or assistive-technology user who pressed Enter would get no sign that anything was asked |
| Why accessibility | The test is V6d's automated evidence for two things a keyboard or assistive-technology user depends on: Ask again is never disabled, so focus is kept under the designer's hand (the test cites WCAG 2.2 SC 2.4.3), and the control says that it is asking and cannot be pressed twice. Its title files it under V6's criteria 13 and 26. A test that fails now and then without a known cause is weaker evidence for both, and the half that fails is the "says so". A second question follows from the measurement and does not depend on the failures: on the Sample, the indication stands for about a seventieth of a second, and whether a person or a screen reader can perceive that is for the assessment to say |
| Status | Open. For pre-Pilot reliability and accessibility assessment, with RO-1. Nothing was rerun to make it pass and nothing was changed |

### 6.3 The reliability checkpoint's six items, kept separately

The pre-Pilot A reliability checkpoint is **recorded, not authorized**, and has **six** items (ROADMAP sections 7.33
and 7.36; A6-DECISIONS). They are unchanged by this round, and RO-1 and RO-2 are not among them and are not added to
them here:

1. Correct CI's failure-artifact collection and verify that screenshots and traces are retained.
2. Investigate the intermittent Sample Agents presentation at A2UI 1.0.
3. Review the inherited disclosure test race.
4. Investigate the unexplained stage-height failure.
5. Retain the two optional F-1 mutation-coverage gaps.
6. The block-bench dry-run timeout on `main` (run 49863271135, attempt 1), cause unestablished.

The roadmap and A6-DECISIONS are changed in this round by addition only, so the lines that state these six are as
they were. Whether RO-1 or RO-2 joins the checkpoint, and any investigation of either, is the owner's to authorize.

### 6.4 A third thing, which I ran into: an order-sensitive unit test

Not asked for, and not an RO unless the owner makes it one. In my first `pnpm test` at `d702f80`, one Composer unit
test failed (`outputs/regression/pnpm-test-and-typecheck.txt`):

`experimental/workspace/withdrawal.test.ts`, "the race, failing-first > through the authority, the same interleaving
keeps both, and concurrent withdrawals never overwrite each other". Two withdrawals are started together and the test
expects the one started first to take generation 1. In that run the other took it.

I did not presume a cause.

- **It is not L-2's.** The test, `withdrawal.ts`, `authority.ts`, `runtime.ts` and `storage.ts` are the same blobs on
  `main`, at `e588bf1` and at `d702f80`. None imports `discovery.ts`.
- **Reproduced.** The same interleaving, 300 times in a process, three processes, on an idle machine
  (`probes/zz-review-race.test.ts`): the second withdrawal took generation 1 in **12 of 900**. The repository's own
  test alone, in 40 separate processes: 40 of 40 passed.
- **The property the test is named for held every time**: both withdrawals were kept, at generation 2, in 900 of 900,
  and in the failing run (`a.ok && b.ok` passed on the line before).
- **What I read, and did not instrument:** each withdrawal hashes its definition before it reaches the authority's
  queue, so which one is queued first depends on which hash finishes first. The order the test expects is usual and
  is not guaranteed.
- It passed in CI's three runs for this branch, in the revision's recorded run, in the first review's run and in my
  second.

So: an older test asserts an order that the code does not promise, and fails about once in 75 in my probe. No product
defect is shown. It is a reliability observation about the unit suite, found by this review, with a cause that is
likely but not instrumented. Whether to record it with RO-1 and RO-2 is the owner's decision.

## 7. Observations, none a condition

- **O-1. Two narrower mutants survive.** V-19 confirms the gate before the confirming read at the second evaluation
  only; V-22 takes a throwing confirming read as no change at the second evaluation only. G1 and R7 exercise the
  first evaluation. Both mutants need a deliberate `evaluation === 2` condition in a loop whose two passes run the
  same statements, so no single slip produces them, and they also pass my own probe. R-3 asked for V-07, V-09 and
  V-18, and those are met. A throw at the third read after one change, and a gate change during the second
  confirming read, would close them. Optional.
- **O-2. L13's hold reads call stacks.** It depends on the operation being called through a property named
  `authorizeReference` in the built artifact and on the browser reporting asynchronous frames. Both hold in the
  build under test at both versions (2.1), and the helper fails loudly without them. If the test is ever run in a
  browser without such stacks, or the lifecycle's operations are restructured, it will fail and need its attribution
  revisited. That is the right direction of failure.
- **O-3. The status paragraph.** Section 20 says sections 1 to 19 stand and nothing in them is rewritten. That is
  true of the numbered sections. The status paragraph above section 1 is edited in place (two lines replaced by
  three). It is a status line and the edit is accurate; the earlier text is in the history.
- **O-4. R6's fixed wait.** R6 waits 200 ms for an authorization "begun now" to finish before it counts reads. On a
  machine slow enough that a concurrent authorization had read nothing in 200 ms, R6 could pass under V-09. It cannot
  fail on correct code for that reason, and under V-09 it failed 4 of 4 here with the count at 4.
- **O-5. The printed order in 20.6** is one run's; mine differs in order and agrees in every count (2.1).

## 8. What remains, and whose it is

- Acceptance of the AC-8 qualification, merge, deployment and activation: the owner's. Nothing here is activated.
- RO-1 and RO-2: open, for pre-Pilot assessment. The name RO-2 is not yet in the functional record; adding it, by
  addition, belongs to whoever closes L-2.
- The observation of 6.4, and O-1: the owner's to carry or not.
- RL-1 to RL-5, the six-item reliability checkpoint, R-1 (the recovery UX obligation), I4, the typed-input
  assessment and A8: unchanged, each separately authorized.
