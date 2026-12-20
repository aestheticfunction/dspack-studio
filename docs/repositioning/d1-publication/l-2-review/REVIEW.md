# L-2 — independent acceptance review

Pull request #197 of `aestheticfunction/dspack-studio`, draft, at the exact head
`e588bf1c87129b53222bb2e15ef09884f9b5043f` (branch `claude/dazzling-sagan-jlnn5t`, base `main` at `c899d6f`).

Governing records read: `functional/A6.3-ARCHITECTURE.md`; `functional/A6-DECISIONS.md` sections 12.2, 14, 17 and 18
(the authorization of L-2 alone); the A6.3a review's probes D5 and D6, from which the obligation comes;
`functional/L-2.md` sections 1 to 19 (baseline, reconciliation, L2-RD-1 to RD-7, AC-1 to AC-10, RL-1 to RL-5, and
what was built and observed); `functional/l-2-evidence/`; the pull request's description; `functional/ROADMAP.md`
section 7.44.

Everything below that is stated as observed was run or read by me. Outputs are under `outputs/`, the probes that
produced them under `probes/`. What I did not establish, and my own errors, are in [LIMITATIONS.md](LIMITATIONS.md).

## 1. Verdict

**TARGETED REVISIONS REQUIRED.**

The correction itself is right and I ask for no change to it. `discovery.ts` at the head satisfies the L-2
authorization-safety obligation, keeps its boundaries, and changes no answer where nothing changes during a call. The
earlier records are preserved and the residual window is stated, not claimed closed.

The revisions are to tests and to the record only:

1. **The adapted L13 no longer tests what L13 was accepted to test, and the record's reason for that is not correct**
   (finding F-1). With the guard it protects removed from the head's build, the adapted L13 passes at both A2UI
   versions. The record says the guard now matters only in the residual window, "where the page's gate cannot hold
   anything". I held that state in the real page with the candidate's own gate, unchanged, and a test with L13's own
   steps and assertions fails there when the guard is removed: the withdrawn version becomes usable again. So
   equivalent browser coverage does not remain, and it can be kept.
2. **Three decisions of the plan are pinned by no test** (finding F-2): the order of the two confirming reads
   (L2-RD-1), that `resolve` authorizes again only once the rendering has finished (L2-RD-4), and that a confirming
   read that throws rejects the call (L2-RD-7). Each has a one-change mutant that passes the candidate's 72 unit
   tests and its browser spec.

F-1 is the reason for the verdict. F-2 alone I would have recorded with an ACCEPT; since the tests are open, it
belongs in the same revision.

Nothing was implemented, merged, deployed or activated by this review, the pull request and its branch were not
changed, and no other increment was begun.

## 2. Findings

### F-1 (required). A5's L13: the browser no longer discriminates N1's refusal branch, and it still can

What N1 is. In `simulation-lifecycle.ts`, `show()` sets aside any evaluation still pending when the showing's own
authorization refuses the version (`this.evaluations++` in the refusal branch) or fails (the same in the failure
branch). Without the first, an older evaluation that answers "usable" arrives after the refusal and makes a withdrawn
version usable again. A5's corrections review found that defect; L13 and L14 are its accepted browser tests. L-2 does
not change `simulation-lifecycle.ts` (its blob is the same at `59ccf00` and `e588bf1`).

What I ran (`outputs/negative-controls/browser-controls.txt`, `n1-unit-controls.txt`; builds in `build-mutants.txt`):

| Build | Test | A2UI 0.9.1 | A2UI 1.0 |
|---|---|---|---|
| Base code, refusal-branch guard removed | L13 as accepted (`59ccf00`'s spec) | **fails** | **fails** |
| Base code, refusal-branch guard removed | L13 as adapted (`18e73b9`) | fails | fails |
| **Head code, refusal-branch guard removed** | **L13 as adapted** | **passes** | **passes** |
| Head code, refusal-branch guard removed | this review's RV-N1 (`probes/zz-review-n1.spec.ts`) | **fails** | **fails** |
| Head code, unchanged | RV-N1 | passes | passes |
| Head code, failure-branch guard removed | L14 as adapted | fails | fails |
| Base code, failure-branch guard removed | L14 as accepted, and as adapted | fails | fails |
| Head code, each guard removed in turn | the lifecycle's unit tests (21) | refusal: case 1 fails; failure: cases 2 and 4 fail | |

So the candidate's own statements are confirmed: the adapted L14 still catches the loss of the failure-branch guard;
the adapted L13 does not catch the loss of the refusal-branch guard; the unit test (case 1) does. L14's coverage is
equivalent. L13's is not.

What the record says about it (L-2.md section 13.1, "For the reviewer"): since L-2 the held evaluation confirms and so
refuses too; the guard "still matters for an evaluation that confirmed before the withdrawal and arrives after the
showing's refusal, which is RL-1's residual window, where the page's gate cannot hold anything"; the reduction is "a
consequence of the correction". Section 15 (E-7) and section 16 (AC-8) repeat it.

Why that is not correct. The lifecycle's `evaluate()` awaits `discover()` and `authorizeReference()` together.
`discover()` evaluates every version in turn; `authorizeReference()` evaluates one. An evaluation whose authorization
has finished, confirmed and usable, is still pending while discovery hashes. That is not the residual window: the
authorization's final reads were made before the withdrawal, and the answer is held by the caller, not by `discovery.ts`.
And the page's gate can hold it. RV-N1 uses `e2e/a5-gate.ts` as it is: it holds every digest of one revision and
releases them one at a time, oldest first, until the revision has made all six of its authority reads and a digest is
still queued. Measured the same way at both A2UI versions (`outputs/a5-n1/rv-n1-head-obs.txt`):

```
one revision, unheld: 6 authority reads, 30 digests, in order RddddddRddddddddddddRddddRddddRddddR
held, released one at a time (reads so far / digests queued): 1r/1q … 5r/2q 6r/1q
```

From there RV-N1's steps and assertions are L13's. On the head's build with the refusal-branch guard removed it fails
on L13's own assertion, "nothing added or removed, even for a moment", with `-sim-unavailable, +sim-show`: after the
showing refused the withdrawn version, the older evaluation arrived and "Show it" was offered again
(`outputs/negative-controls/nc-n1b-rv-n1-obs.txt`). On the head's build as it is, RV-N1 passes: the product behaves
correctly.

What this means for acceptance. The product is not at fault and the unit test still protects the branch. But an
accepted browser test of an accepted safety correction was changed into one that cannot fail for the defect it was
written for, AC-8 is not met as written, and the record explains this with a statement that measurement contradicts.
The candidate left the decision to the reviewer and the owner (section 19, item 1). Mine is that it should not be
accepted as it stands, because keeping the coverage is a small test-only change.

Required:

- **R-1.** In `e2e/composer-a5-lifecycle.spec.ts`, N1's refusal branch is again covered by a browser test that fails
  when the refusal-branch guard is removed from the head's build and passes at the head, at both A2UI versions, shown
  with that control. Holding the evaluation after its authorization's confirming read, while discovery is still
  pending, is one way and is shown to work by RV-N1; the candidate may find a better one. RV-N1 is a probe, not a
  proposed test: where it holds depends on discovery outlasting the authorization, which should be measured in the
  build under test as L13's helper does.
- **R-2.** L-2.md sections 13.1, 15 (E-7) and 16 (AC-8) are corrected, by addition as the record's practice is: the
  guard matters whenever an evaluation is pending after its authorization confirmed, which includes while discovery
  runs, and the page's gate can hold that.

### F-2 (same revision). Three of the plan's decisions are not pinned by any test

I ran 29 one-change mutants of `discovery.ts` against the candidate's 72 unit tests: its own eleven, reproduced, and
eighteen of mine (`probes/mutation-unit.py`, `outputs/mutation/unit-mutants-first-pass.txt`). All eleven of the
candidate's are caught, by the same cases it records. Of mine, thirteen are caught and five are not. I built four of
those five and ran the candidate's browser spec and A5's whole lifecycle spec against each
(`outputs/negative-controls/browser-controls-discovery.txt`):

| Mutant | Decision it breaks | 72 unit tests | Browser (`composer-l2`, A5 lifecycle; 40) | This review's unit probe |
|---|---|---|---|---|
| V-06 the confirming authority read is made before the evaluation | L2-RD-1 | not caught | **caught**: B1 fails at all four combinations, "drawn after the withdrawal" | caught |
| **V-07** the gate is confirmed before the confirming authority read, not after it | L2-RD-1: "reads the authority again and then, in the same synchronous task as its answer, the promotion gate's state again" | not caught | not caught (40 pass) | caught |
| **V-09** `resolve` authorizes again while the host renders, not after it | L2-RD-4: "after `host.show`" | not caught | not caught (40 pass) | not caught (see LIMITATIONS.md, 3) |
| **V-18** a confirming authority read that throws is taken as no change | L2-RD-7: "a read that throws is handled as the first read's always was" | not caught | not caught (40 pass) | caught |
| V-15 the second authorization's `unknown` and `altered` answers are ignored | none: the definitions do not change inside a call | not caught | not built | not caught |

V-06 is caught by the suite as a whole, in the browser only. V-15 is equivalent. V-07, V-09 and V-18 survive everything
the candidate runs:

- **V-07** widens the promotion gate's residual from none to one IndexedDB transaction, and makes RL-1's sentence about
  the gate ("its last read and the answer are in one synchronous task") untrue without any test noticing.
- **V-09** lets a withdrawal that commits late in a rendering go unseen, which is the second half of the obligation.
  The unit tests inject their change as `host.show` starts, so they pin "not before the rendering" (V-08 is caught)
  but not "after it".
- **V-18** answers `ok` when the confirmation could not be read.

The head's code is right in all three. This is about whether a later change could undo them silently.

Required in the same revision:

- **R-3.** Unit tests in `l2-in-flight.test.ts` that fail under each of V-07, V-09 and V-18, shown with those
  controls: a gate change during the confirming authority read; a change after the second authorization would have
  finished had it started with the rendering (a host whose `show` is held); and an authority that throws at the
  confirming read, at `authorizeReference` and at `resolve`'s second authorization.

### F-3 (no change required). The unexplained inspector failure: narrowed, not explained, and not L-2's

Section 3.6. Its cause is not established by me either. The evidence does not implicate L-2; the same signature is
recorded before L-2. It should be carried as its own open item outside L-2.

## 3. What was verified

### 3.1 The L-2 authorization-safety obligation

The obligation (A6.3a review, probes D5 and D6; A6-DECISIONS sections 12.2, 14, 17, 18): `authorizeReference` and
`resolve` decided once; a change to the device's approvals or to the block information after their gate read was not
seen; `resolve` did not authorize again after `host.show`.

The correction (`3edf4ea`, `discovery.ts` only, +24 −5) is as the record describes. I read it and traced it
(`probes/zz-review-l2.test.ts`, sections A and B; `outputs/unit/unit-probe-notes-strengthened.txt`). The probe runs
the real functions against a traced authority and traced storage, at Astryx and shadcn/ui and A2UI 0.9.1 and 1.0, on
an ordinary and a promoted composition, and injects one blocking change at **every** event of the call (each digest,
each authority read, each storage read, the host's emission), for eight kinds of change: a withdrawal; a withdrawal
and restoration in the other A2UI version; and six kinds of damage or conflict in the block information. The same
probe runs `59ccf00`'s `discovery.ts` beside it.

| | Positions | Refused in the call | Answered `ok`, change after the final reads (the residual) | Answered `ok` with awaited work still to come (the defect) |
|---|---|---|---|---|
| `authorizeReference`, base | 448 | 152 | 56 | **240** |
| `authorizeReference`, head | 616 | 544 | 72 | **0** |
| `resolve`, base | 840 | 152 | 56 | **632** |
| `resolve`, head | 1,624 | 1,552 | 72 | **0** |

At the head, every `ok` across a change is at the call's last authority read or after it, or at its last gate read:
exactly RL-1 as written. In every such case the next call refuses (72 of 72). There is no position at which the head
answers `ok` across a blocking change with any awaited step left. In `resolve`, no rendering is returned across a
change at any position before the second authorization's final reads.

In the real page (`outputs/browser/l2-spec-base-and-head.txt`): the candidate's `composer-l2.spec.ts` passes 12 of 12
against the head's artifact as I built it (B2: 16 held positions at each of four combinations, drawn at none) and
fails 8 of 12 against the base's (B1 "drawn after the withdrawal" at all four; B2 drawn at all ten of its positions
at all four), with the control B0 passing at both.

**Satisfied.**

### 3.2 Authorization and resolution boundaries

- **What is confirmed.** The two records other tabs share and eligibility reads: the authority (IndexedDB) and the
  promotion gate's state, `promotionState`, which carries A6.3b RD-5's restore-record rule. Six of the eight kinds
  of change I injected are gate changes, including the restore-record case; all are seen. The caller's own context
  (hosts, checks, approval generations, governor, loaded library) is per tab and is not re-read, as L2-RD-6 says.
- **The gate's snapshot.** It is taken in the same synchronous task as the evaluation's own gate read. In every trace
  the two reads are adjacent (`…APP…`), and the confirmation's gate read is the call's last event (`…AP`). The
  candidate's mutation M7 (snapshot after the evaluation) is caught.
- **Whole record, not generation** (L2-RD-3). A protocol approval elsewhere does not raise the generation; comparing
  by generation alone is caught by the candidate's A4 (R-M6).
- **Bounded** (L2-RD-2). Across 1,056 pairs of changes, a call makes at most three authority reads and never answers
  `ok` from inputs it could not confirm; it refuses with the one new sentence only when two consecutive confirmations
  differ.
- **A refusal is immediate** (L2-RD-5) and is never turned into `ok` by a second evaluation (R-M11 caught).
- **`resolve`.** It authorizes again after `host.show` and before looking at the host's answer, and returns the
  authorization's own code, reason and reasons and no messages. It withdraws nothing: no write was made by either
  function in any run (3.3).
- **Scope.** Outside `docs/`, the pull request changes five files: `discovery.ts`, the new unit file, the new browser
  spec, A5's lifecycle spec, and two lines of the experimental Playwright configuration that add the new spec to its
  two projects (`outputs/artifacts/diff-scope.txt`). No exported type or signature changes; `discover` is unchanged.

**Correct.**

### 3.3 Existing authority semantics and legitimate workflows

- **No change during the call: no change in the answer.** Head against base over 4,320 states (8 authority states × 9
  block-information states × 5 references × 3 calls × 2 design systems × 2 A2UI versions): **0 differences, 0
  writes** (probe section E). Codes, reasons, reason lists, generations and messages are equal.
- **A change elsewhere is not refused.** One change that does not concern the reference (another version's approval or
  withdrawal, another composition's block entry, block information genuinely absent), at every position of both
  functions: never refused by either build (probe section C). The head evaluates once more where it must (two or three
  authority reads; `resolve` four or five).
- **Two changes elsewhere inside one call refuse once**, by design (L2-RD-2, RL-4): 140 of 352 pairs. The next call
  answers `ok`. In a person's session this ends the step as any refusal does; it needs two commits inside one
  authorization.
- **Callers.** `session.ts`, `agent-interface.ts`, `discovery-panel.tsx` and `simulation-lifecycle.ts` are unchanged
  and receive the answers through the functions they already call. A read that throws rejects the call at whichever
  read it is (probe section F), which the callers already handle for the first.
- **Cost, for the record.** An unchanged `authorizeReference` now makes two authority reads where it made one; an
  unchanged `resolve` four where it made one. Each read is one readwrite IndexedDB transaction.

**Preserved.**

### 3.4 A5's L13 and L14, and the departure from AC-8

- The cause is as recorded: at the base a revision makes 5 authority reads with 4 digests after the last; at the head
  the last read is the confirmation and nothing is hashed after it. `59ccf00`'s L13 and L14, unchanged, fail at the
  head at both versions waiting for a held digest (4 of 4) and pass at the base (`outputs/browser/a5-l13-l14.txt`).
- The change (`18e73b9`) is test-only: one helper, two comments. No assertion, timeout or other test changed. The
  adapted L13 and L14 pass at the base and at the head; the whole spec passes at the head, 28 of 28.
- **L14: equivalent coverage remains.** **L13: it does not, and it can** (finding F-1).

### 3.5 Failing-first evidence, E-1 and E-2

- `discovery.ts` at `78f4712`, `c418605` and `059a5a2` is byte-identical to `59ccf00`'s (blob `41b1c0f4`). The tests
  were committed before the correction.
- Each of those three commits' test file against that code: **48 failed, 24 passed**, each time, every failure on its
  intended assertion (the call "AUTHORIZED" or "RESOLVED" across the change; R5's `refused` where `ineligible` is
  expected), the controls C0, R3, R4 and A3a to A3c passing (`outputs/unit/failing-first-unit.txt`).
- **E-1.** `78f4712`'s tests against the head's code: 68 pass and A1b fails four times, only on the text it guessed
  (`"no-such-block"`); its code assertion holds. `c418605` replaces the guess with what the gate itself answers for
  that change. The assertion that matters is unchanged. What it now proves about the reasons is that they are passed
  through, not what they say; the wording is the gate's, A6.3a's, not L-2's. Not a weakening.
- **E-2.** The mutation "a third evaluation is allowed" passes all 72 of `c418605`'s tests and fails `059a5a2`'s A4
  four times ("expected 4 to be less than or equal to 3"). The tightening was needed and is a strengthening
  (`outputs/unit/original-tests-at-head.txt`).
- Both corrections were made with the correction already written (E-1's failure is at the head's code; E-2 follows a
  mutation run) and committed before it. The record says so. Failing-first holds for them in the sense that matters:
  each corrected file fails at the base on the same 48.
- One leftover: A1b's helper is still named `blockUnavailable` though it now injects a conflict. Cosmetic.

### 3.6 The unexplained inspector failure

The candidate's second complete experimental run failed `composer-authority.spec.ts:131` once, at A2UI 1.0: the
inspector's gate for Hotel results v1 said "A person has not approved it for A2UI 1.0", where the worker's fixture
had approved it. I did not presume a cause.

What I established:

1. **The failing path does not run the changed code.** `library.tsx` imports one type from `discovery.ts` and nothing
   else. The inspector's gate is its own effect: `authority.read()`, then `agentEligibility`. The functions L-2
   changed are called only from the session, the agent interface, the discovery panel and the simulation, none of
   which that test opens.
2. **The changed code writes nothing.** Zero writes in every run of the probe (3.3). The message needs the record the
   page read to lack that approval; nothing in L-2 can remove one.
3. **What the message means.** It is produced only when the record read holds no approval of that version, definition
   and A2UI version (composer-core `protocolApproval`). I reproduced the kept failure page word for word by deleting
   the record from the restored store before the application loaded (`outputs/inspector/inspector-control-obs.txt`).
   In that state the application also writes an empty record on its first read (`authority.ts`, migration of an
   absent record). So the failure is what the page shows when its context's store does not hold the fixture's record
   at its first read.
4. **The saved state held it; whether the test's context did is not known.** The candidate's kept
   `fixture-state-worker-5.json` holds the approval. The record infers "the test started from a record that held the
   approval". That is one step further than the evidence: the file was right; the restoration of it into that test's
   new browser context is Playwright's, and was not observed.
5. **Not reproduced.** From the kept file: 300 of 300 new contexts held the record (two processes at once); the test's
   own steps 80 of 80 in the 1.0 project, the record read directly at the gate each time and before the application
   loaded in 40 (`outputs/inspector/`). In my one complete run of the experimental suite at the head the test passed
   at both versions (3.7).
6. **The same signature is recorded before L-2.** `v6/B1.md` (10 December): in a complete run, in the A2UI 1.0
   project, the Library showed "Not approved for A2UI 1.0" where the worker fixture's approval was expected; alone it
   passed; "its cause is not established". Different test, same fixture, same symptom, code that predates L-2.

What I conclude: L-2 is not a necessary cause and nothing implicates it. The cause is somewhere between the fixture's
saved state and the page's first read of its store, in a complete run under load: the restoration into the new
context, or something not yet seen. I cannot exclude an application cause, and say so, but the read path I examined
has no way to lose a record that is present. It is not "environmental" on any evidence I have, and it is not
explained. It has now been recorded twice in ten days. It should be an open item of its own, outside L-2, and it is
not a condition of this verdict.

### 3.7 Negative controls, regression, CI, isolation and production

- **Negative controls.** The candidate's eleven mutations of the correction: all caught, by the cases it records.
  Mine: F-2. The candidate's two N1 controls: reproduced, and extended to the base and to RV-N1 (F-1). Every mutated
  file was restored and compared byte for byte.
- **Regression at the head, run by me** (`outputs/regression/`): `pnpm test`, every package, exit 0, Composer **2,372**
  (`l2-in-flight.test.ts` 72 within it), composer-core 1,104, authority 421 with 3 skipped; `pnpm -r typecheck`, exit
  0. The experimental suite, both A2UI versions, complete, once: **1,088 passed, 5 skipped, 1 failed**. The failure
  is my own setup and not the product: D1.1a's AC36 reads a file the build generates, which the worktree I ran from
  did not hold (`ENOENT`); alone, with the file present, it passes at both versions
  (`outputs/regression/full-experimental-at-head.txt`; LIMITATIONS.md, my own errors, 8). The inspector test, the L-2
  spec and A5's L13 and L14 passed at both versions in that run. The local-only, agent-mode, smoke and real-agent
  suites I read in CI's log and did not run.
- **CI run 50532291157** (`outputs/ci/ci-run-50532291157.txt`), read through the API: event `pull_request`, attempt 1,
  concluded success, `head_sha` the exact head. It is the only run for this head and this branch; nothing was rerun.
  The job checked out the merge commit `24a2470`, whose tree (`65ad56ed`) is identical to the head's, so what CI
  tested is the head's content. Unit totals as above. Experimental: **1,089 passed, 5 skipped**, with no retries
  configured and no failed or flaky mark in the log. The exhibit's suite 109 with 4 skipped; smoke and product 131; agent mode 90; local-only 69; real agent 10; `protocol-p0` success; `production-hosted-ai-off` skipped, as it runs only on a push to `main`.
- **Artifact isolation** (`outputs/artifacts/`). I built the default, experimental and local-only artifacts of
  `59ccf00` and of the head in one worktree. Default: the same 30 files; three differ only in per-build identifiers;
  the L-2 sentence is in none; `check-default-artifact` reports 30 files clean of 135 markers at both. Experimental:
  the differing region of the one chunk that changed is the two functions; the other differences are chunk hashes and
  a generated timestamp. Local-only carries all four runner markers and the experimental artifact none. No workflow,
  Wrangler configuration, manifest, lockfile or script changes.
- **Production, read only** (`outputs/production/production-read-only.txt`). Deployment `48470200`, created before
  this work, serves version `c5ba85c6` at 100%. The two versions uploaded for this branch (19:20 and 19:54 UTC) are
  preview aliases and are not deployed. There is no D1 database. `GET /api/authority` answers 404. The scripts the
  production page references do not carry the L-2 sentence. No account value is recorded. Nothing was written.

### 3.8 Earlier records and the retained transactional limitation

- **Records** (`outputs/preservation/`). Between `59ccf00` and the head: 66 files added, 5 modified, none deleted or
  renamed. The two modified records are pure additions: A6-DECISIONS (+21, section 18) and the roadmap (+16, section
  7.44). Every earlier review directory and evidence directory has the same tree at both commits (55 compared, 0
  different).
- **Checksums.** From a clean extract of the head: 48 manifests, 47 verifying in full, the 48th being the inherited
  `a6-2-evidence/main-ci-failure` at 27 of 28, as at `59ccf00` (47 manifests, 46 in full) and on `main` (45, 44). The L-2
  evidence manifest verifies, 62 of 62.
- **The two commits before L-2's own** (`405c255`, `59ccf00`) are A6.3b's closure, documents only, on which the branch
  starts, as the record states. The preserved A6.3b final review has the same tree as the reviewer's own commit
  `5a90040`.
- **RL-1 is retained and stated**, in the code's comment and in the record: a writer that commits after a call's
  final reads is not seen by that call; closing it needs a transaction across localStorage and IndexedDB, which is
  not authorized. No transaction is claimed anywhere. My sweep finds the residual exactly where RL-1 puts it and
  nowhere else (3.1).

## 4. What the revision should and should not do

It should do R-1, R-2 and R-3, each shown with its control, re-run the suites, and stop again. It should not change
`discovery.ts`, any caller, any product rule or any earlier record other than by addition. A targeted review of the
revision need only cover those three items, the unchanged correction's blob, and the regression.
