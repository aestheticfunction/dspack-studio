# A6.3b — independent acceptance review

**Persistence, recovery and the Save and Restore experience, with the test-only correction to N7**

| | |
|---|---|
| Repository | `aestheticfunction/dspack-studio` |
| Pull request | #196, open, **draft**, base `main` |
| **Reviewed commit** | **`6c9f2fe7a9ef3bcce8a268b22b5740a54fda3852`** (branch `claude/eloquent-einstein-lctngn`) |
| Base and merge base | `e2ecfde444dac1baed658836c1b78b8d59c0d600` (`main`, A6.3a's merge) |
| Last commit changing product code | `efc1b60` (`a335bb9` before it). `2ac4a5a`, `3b678be` and `7a14f06` change tests only; the rest change documents |
| Architecture checkpoint | `64587c753c14517580e3478bdc2bdd8a2da043a1` |
| A6.3b's checkpoint before any code | `61ce94e` |
| Reviewed on | 2026-12-19 |
| Reviewer's changes to the pull request | none: nothing was pushed to its branch, commented, merged, deployed or activated |

## Verdict

**TARGETED REVISIONS REQUIRED.**

A6.3b does what the accepted architecture and the owner's decisions require almost everywhere this review exercised
it: the restore's state machine, the registry confirmation, the sweep, both recovery actions, storage failures, the
two-tab behaviour, the dialogs, isolation, regression and the exact-head CI all hold, and the N7 correction is a sound
test-only change. One material defect remains:

- **F-1. The fail-closed state of RD-5 does not reach Save a copy.** A restored project that has lost its record of
  which compositions came from blocks is held, as RD-5 decided. Save a copy of that project is offered as ready, says
  nothing before the download, and writes a copy without the block provenance. Restoring that copy makes a project in
  which the block-made draft, its block items never resolved, **is offered approval and is approved by the real
  approval**. Reproduced in this review's unit probes and, through the page alone, in the experimental artifact at both
  A2UI versions. The same record made unreadable instead of absent stops the save, with the product's own sentence "A
  copy that left this out would be missing work you made, so Composer does not make one." No test of the candidate
  covers the case.

The precondition is narrow: one stored record of a restored project must be lost outside the product. It is also
exactly the precondition RD-5 was decided for, and the record of checkpoint 7 says the project then behaves "exactly as
for an unreadable record". It is not an architectural defect; the correction is confined to one function of one new
file (section 13). Two smaller items belong with it (F-2, F-3). Nothing else found is material.

The one-showing recovery visibility limitation is **compatible with the accepted architecture and acceptable for
Pilot** (section 9). The original N7 failure's cause remains **probable, not established** (section 8).

The pull request stays a draft. Authorizing the correction, and anything after it, is the product owner's decision.

## 1. What was reviewed, and how

Read at the reviewed commit: `A6.3-ARCHITECTURE.md` (sections 4 to 7, 9 to 11, 13 and 14); `A6-DECISIONS.md` sections 4,
8.5 and 11 to 15; the closure records `A6.2.md` and `A6.3a.md` and both A6.3a reviews; all of `A6.3b.md`; the pull
request's description; the product source under `apps/composer/experimental/portability/`, `shell/` and `workspace/`
that the pull request adds or changes; its unit tests and browser specs; and the summaries and tooling of every folder
of `a6-3b-evidence/` (failing first, passing, negative controls, isolation, cross-artifact, regression, CI, N7).

Evidence classes used below: **[run]** this review ran it and kept the output; **[CI]** read from the downloaded logs
of the named run; **[read]** established by reading the code or record.

This review did not rely on the candidate's tests. It wrote a unit probe of 123 tests and four browser probes of its
own, ran 57 single-change mutants against the candidate's unit tests and four of the survivors against its browser
specs, built five further mutants into the artifact as page-level controls for N7, built the default artifact of
`main` and of the head at one path and compared them, ran the candidate's cross-artifact spec, and read production
through read-only requests. Everything is in `probes/` and `outputs/`; [README.md](README.md) maps them.

## 2. Identities, governing records and deferred obligations

- **The commit.** #196 is open and a draft at `6c9f2fe`, base `main` at `e2ecfde`, twelve commits; `main` has not moved
  **[run]**.
- **Checksums.** From a clean extract of `6c9f2fe`: 43 manifests, 42 verify in full. A6.3b's evidence is 251 of 251,
  with its nested manifests 9 of 9 (`ci/a51cdd4-failure`) and 73 of 73 (`n7/investigation`); every file under
  `a6-3b-evidence/` is listed in a manifest. The one manifest that does not verify in full is inherited: A6.2's
  `main-ci-failure`, 27 of 28, whose `production/prod-specs.log` was never committed **[run]**
  (`outputs/identity/manifests-at-6c9f2fe.txt`).
- **Preserved unedited** **[run]** (`outputs/identity/preservation.txt`): the A6.3 architecture and its evidence, the A6
  and A6.2 architectures, `A6.2.md` and its evidence (as at `64587c7`); `A6.3a.md` and its evidence (as at `b534210`);
  the first A6.3a review (tree of `7b080a2`) and the corrections review (tree of `3637a97`). `A6.3b.md`'s 153 lines at
  `61ce94e`, the plan written before any code, are lines 1 to 153 at the head.
- **Extended, never rewritten.** `A6-DECISIONS.md` gained 22 lines since `b534210` and lost none (section 15, the
  authorization). `ROADMAP.md` gained its section 7.41 and changed four status lines. The pull request's first two
  commits (`09ea49e`, `b534210`) are A6.3a's formal closure; the three lines they remove from `A6.3a.md` are its
  superseded status sentence.
- **Scope.** Outside `docs/` the pull request adds 20 files and changes 22. None is under `apps/composer/app/`,
  `packages/`, `apps/authority/`, `.github/`, a package manifest, the lockfile or a deployment configuration.
- **Deferred obligations, still recorded and not claimed as met:** the six pre-Pilot A reliability items; L-2 (the
  separately authorized pre-Pilot authorization-safety obligation); A8's real-device and assistive-technology
  verification (R28 and N29 are recorded as not executed); O-1 to O-3; I-1 to I-6. A6.3b's own section 17 and 18 state
  what is not verified. The roadmap describes #196 as "at the independent acceptance checkpoint", not as accepted.

## 3. The seven checkpoints

| # | Checkpoint | Decision | This review | Result |
|---|---|---|---|---|
| 1 | Quota and storage failures | D5 | A write made to fail at each of the restore's nine writes leaves no key of the new id, nothing listed, every existing key and entry byte-identical; "storage is full" only for `QuotaExceededError` **[run]**. The candidate's browser cases with real quota pass here **[run]** | Reconciled |
| 2 | Concurrent restores and other registry writers | D2 | The restore's lock is held for its whole life and the list's lock only around its own add; R8, N4 and N5 pass here; a lock wrapper that ignores "not granted", or does not wait, fails N5, N6, N7 and N13 **[run]**. No claim is made against writers that take no lock | Reconciled |
| 3 | Interruption around the registry commit | D1 | Eight add answers by seven registry states: never a second add; "restored" only when the entry is the restore's own at both reads; content removed only on a definite refusal with a readable list that lacks the id; unreadable, foreign or duplicate: unconfirmed, everything kept **[run]** | Reconciled |
| 4 | Cleanup without deleting a live restore | D3 | Stage by listed by lock by registry: the sweep removes only what never reached "staged", not listed, with the lock granted and the list readable; a held lock, an unreadable journal or list: preserved. Without Web Locks: no restore, no removal, no recovery action **[run]** | Reconciled |
| 5 | Rollback failures and retry | D3, D4, D14 | Each of the seven recorded keys altered or removed: Finish restoring refuses and changes nothing; Remove what was copied removes that id's keys only and never writes the list **[run]** | Reconciled |
| 6 | Older builds | D12 | The candidate's cross-artifact spec (R20, R23, N25) passes here against artifacts this review built **[run]**. Real historical builds remain unverified, as the record says | Reconciled |
| 7 | Promotion-record safety | D6, D7 accepted; D14's question | The gate and the protected writers fail closed for a restored project whose record is missing **[run]**. **Save a copy does not: F-1** | **Not reconciled** |

## 4. Save, restore, persistence and recovery against the architecture

All of this section is **[run]** in `probes/zz-review-a63b.test.ts` (123 of 123 pass;
`outputs/unit/review-probes-observations.txt`), with the real `restoreCopy`, `sweepRestores`, `finishRestoring`,
`removeCopied` and `prepareCopy` over a store double and a lock double.

- **Registry confirmation (D1, RD-1).** The matrix of section 3 row 3. An entry absent after an `ok` or unconfirmed
  add, or present and then gone at the settled read: "did not finish", journal "staged", all seven content keys kept.
  No approval or authorization key is ever written.
- **Interrupted restores (D3, architecture section 5).** The sweep's every destructive step runs inside the restore's
  lock. A journal whose inner id differs from its key is treated as unreadable and preserved. A completed restore whose
  entry was later removed is offered by name and listed only by the designer's explicit Finish restoring.
- **Recovery actions (D4).** Finish restoring refuses when busy, without Web Locks, with an unreadable list, when the
  id is listed, and when any recorded key no longer hashes as recorded. An unconfirmed or refused add during Finish
  restoring keeps everything.
- **Storage failures (D5).** Section 3 row 1. The restore also skips an id that is already listed or already holds
  keys.
- **Multi-tab coordination (D2, D8).** In real pages: the candidate's two-tab spec passes here, and Save a copy's
  press-time comparison changes for every key the copy reads and for no other. The comparison includes the project's
  whole list entry, so another tab merely opening the project reads as "changed"; that errs on the safe side (O-6).

## 5. Content, provenance, approval boundaries and existing projects

- **Existing projects.** Byte-identical before and after a restore, a failed restore at any write, a sweep and both
  recovery actions; no existing entry of the list changes **[run]**. The binding member is read only as an own
  `reference` of a plain object on an imported project; every other project resolves as before **[read]**, and RD-5
  cannot affect a project without a restore record **[run]**.
- **What a copy carries.** Sentinels planted in other projects' keys, the Sample, approvals, authorization, device
  preferences, a journal and the restore notice never reach the file; the restore record's name and date do not travel
  **[run]**. A restored finalized version is "not approved on this device" and agents see nothing usable until a person
  approves it here (R3, R6, R7 pass here) **[run]**.
- **Provenance in the ordinary case.** A block-made draft travels with its promotion entry, and the restored project
  refuses its approval while its block items are unresolved **[run]** (unit control and browser control C).

### F-1. A restored project that lost its block-information record is saved, and restored, without its gate

**Material. [run]** `outputs/unit/review-probes-observations.txt` (lines F), `outputs/browser/rd5-save-observations.txt`,
`outputs/screens/rd5-*.png`.

RD-5 (A6.3b.md section 2 row 7, section 3.1) answers A6.3-D14's question: for a project that holds a restore record a
missing promotions record "is not a genuine absence (A6-D12: a missing required promotion entry must not bypass a
gate). The gate blocks, and the writers refuse, exactly as for an unreadable record." The gate and the writers read
the record through `promotionsRead`. Save a copy does not: `save-copy.ts:153` hands the saver
`readRecord("promotions", store)`, for which a missing record is an empty one.

Through the page, in the artifact built from `6c9f2fe`, at A2UI 0.9.1 and at 1.0:

| Step | Observed |
|---|---|
| Control: a project restored from a copy with a block-made draft | Approval is not offered (`draft-resolve`); What arrived names the block items |
| 1. That project's promotions record is removed | RD-5 holds it: approval is not offered; "This project's block information can't be read…" |
| 2. Save a copy of it | The dialog is **ready**. No "Before you save". The file's item carries no `promotedFrom`; the original copy's did |
| 3. That copy restored | What arrived says nothing of blocks; the stored promotions record is an explicit empty one; the draft's primary action is **`draft-approve`**; a person's approval goes through: "Approved on this device for A2UI 1.0" |
| Comparison: the same record malformed instead of removed | Save a copy is **blocked**: "The record of which compositions came from blocks could not be read on this device. Nothing was downloaded. A copy that left this out would be missing work you made, so Composer does not make one." |

What it contradicts: A6-D12; A6.2-D5 ("unreadable authored-content or promotion records stop the save"); checkpoint
7 as A6.3b recorded it; and the purpose of disclosing every qualification before the download, since the copy silently
lacks something the project is known to require. A designer whose restored project is held has an obvious thing to
try, Save a copy and Restore a copy, and that is the path that clears the hold.

What it is not: it needs the loss of exactly one stored record outside the product, which nothing in Composer causes;
it gives nothing to someone who can already edit storage or the unsigned file (A6-DECISIONS 8.4 characterizes that and
does not claim to prevent it); and a project made here whose record was never written is unaffected (A6.3-D6's
accepted "genuinely absent").

## 6. Disclosure of every saver qualification before the download

- Both qualification codes of A6.2's saver and all three note codes have a sentence; the dialog renders every one in
  "Before you save", a `note` region that precedes the Save button in the document, and the technical details open by
  default when there is anything to say **[read]**. Observed at 1440, 390 and 320 pixels for the unreadable
  conversions record: the note is above the button at every width **[run]** (`outputs/browser/ui-observations.txt`).
- The text downloaded is the prepared object's text, and a project that changed since the dialog opened is not
  downloaded (D8) **[run]**.
- The blocked save offers no primary action; the screens-and-journeys file is a separate, plainly described choice
  (D9) **[run]**.

**F-2 (not material; test coverage).** Removing the saver's notes from the prepared copy fails no unit test and no
browser spec of the candidate (mutant S05, `outputs/mutation/`). The product does say them: a promotions entry whose
composition is no longer there produced "This device records that a composition … came from a block, but that
composition is no longer here. This copy leaves the record out." above the button, and the file left it out **[run]**
(`outputs/browser/notes-observations.txt`). A6.2-D5's "with a note" should be pinned by a test.

## 7. Interaction, accessibility, responsive layout and recovery guidance

Observed by this review at 1440, 390 and 320 pixels **[run]** (`outputs/browser/ui-observations.txt`,
`outputs/screens/`), and by the candidate's accessibility spec, which passes here (axe at WCAG 2.2 AA, keyboard,
names and roles, reflow, 24-pixel targets):

- Each dialog is a native modal dialog named by its heading, opens with focus on its title, and returns focus to what
  opened it (to the project chip when the opener is gone). Nothing scrolls sideways at any width.
- A refused file says why, that "Nothing was added to your projects", and leaves focus on Restore a copy.
- The row for a restore that did not finish is a named group: "A restore of "Pilot copy" did not finish. Everything in
  the file was copied to this browser, but the project was not added to your list.", with **Finish restoring** and
  **Remove what was copied**, each button's accessible name carrying the project's name; at 390 and 320 pixels the
  buttons stack at full width, 44 pixels high. Remove asks first ("The file you chose is not affected."), with focus on
  **Keep it**; Escape keeps everything and returns focus to the button.
- What arrived says that the copy and every other project are unchanged, what arrived, that nothing is approved on
  this device, and which compositions have block items to resolve.
- The words avoid "verified", "authentic" and "complete", and do not promise persistence **[read]**.

**F-3 (not material).** `projects-home.tsx` runs the restore in `try … finally` with no `catch`. If the restore throws,
the status line stays at "Reading the copy…" (or, later, "Restoring…") and no alert is shown. Observed by making the browser's
digest reject: nothing was written and the button stayed usable **[run]**; in the unit probe, a digest that fails after
staging leaves a "staging" journal that the next showing removes **[run]**. A secure context always has the digest,
and production is HTTPS, so this is hard to reach; one sentence in a `catch` would close it.

Not established here: real devices, Safari, Firefox, iOS and VoiceOver. Those are A8's (section 14).

## 8. N7: the failure, the investigation and the correction

**The failure [CI].** Run 50339373413 at `a51cdd4` failed once: N7's second part found no "did not finish" row within
its five seconds. The page's state was not retained. The earlier runs at `61bffc9` and `087c4b7`, with identical
product code, passed.

**The cause is probable, not established.** The candidate's investigation did not reproduce the failure in 92 natural
repetitions; this review did not reproduce it either: the N7 of `a51cdd4`, unchanged, passed 20 of 20 here, two at a
time, and a copy of the corrected file with its idle waits removed passed 15 of 15 **[run]**. What is established is
that the mechanism exists and produces the same symptom when forced: with the restore's lock held by another page,
Projects shows no row, changes nothing, and offers the row on the next showing once the lock is free **[run]**
(`outputs/browser/one-showing-observations.txt`, P1). From the code alone **[read]**, a second ordering is possible
and would be covered by the same wait: a Projects click that lands while the reloaded page is still on its momentary
start-up Projects (`app/composer.tsx:452`) would not mount Projects again, so the start-up look would be the only one.
This review did not observe it. Neither ordering can be told apart from the other, or from an unidentified third cause,
on CI's evidence. The symptom is consistent with lock contention between looks; nothing more is claimed.

**The correction [read] [run].** `7a14f06` changes one file, `e2e/composer-a6-3b-tabs.spec.ts` (+30, −3): N7's three
showings wait until the page has reopened its project and `navigator.locks.query` shows no holder or waiter for that
restore's lock. No assertion, timeout, retry setting, product file or other test changed
(`outputs/identity/n7-correction-scope.txt`). The wait is a precondition, not a retry: it cannot make a missing row
appear.

**Whether the corrected test still tests the product.** Its passing in CI was not taken as proof. Five product
mutants were built into the artifact and N6 and N7 run against each **[run]** (`outputs/page-controls/`):

| Mutant | Corrected N7 | N6 |
|---|---|---|
| m1: the sweep removes content that reached "staged" | **fails**, at the row | passes |
| m2: the sweep never offers the row | **fails**, at the row | passes |
| m3: the sweep looks without taking the restore's lock | passes | **fails**: the live restore is cleaned |
| m4: the sweep leaves what never reached "staged" | **fails**, at the removal | **fails** |
| m5: the sweep drops the journal of a staged, unlisted restore | **fails**, at the row | passes |

Further, a lock wrapper whose waiting request does not wait fails N7 (mutant L02). The candidate's own controls (NC1
to NC3, at the level of test hooks) agree. The corrected N7 passed 15 of 15 here beside its uncorrected copy, and the
exact-head run passed (section 10).

**Conclusion.** The correction is within its authorization, removes a timing assumption of the test rather than a
check, and leaves N7 able to catch the regressions it exists for. It does not establish why run 50339373413 failed.
What N7 no longer exercises is the one-showing behaviour itself; no test of the candidate asserts it for a "staged"
restore (O-2).

## 9. The one-showing recovery visibility limitation

**What it is [run].** When Projects looks for restores that did not finish, it asks for each restore's lock without
waiting, and a restore whose lock is held is left alone for that showing. Projects looks once when it is shown and
after its own actions. So a row can be missing for one showing if another look, or a live restore, holds the lock at
that instant. While the lock was held here: no row; that restore's keys unchanged; not listed. Once freed: still no row
on the same showing after three seconds, and no control to look again (Check again exists only on a row); the row on
the next showing; Finish restoring then listed the project with all seven keys.

**How often.** Forty simultaneous reloads of two pages, each followed at once by Projects, produced no missing row
here **[run]**. The window is the brief time a look holds the lock (this review did not measure it), and it only
matters for a restore interrupted between "staged" and its registry commit.

**Compatible with the accepted architecture: yes.** Section 5 of the architecture rules "Its lock is held | Live. Left
alone", and A6.3-D3 requires cleanup to acquire and hold the lock and to preserve whatever may be an active restore.
A look cannot tell another look from a live restore without a new signal, and waiting for the lock would make Projects
wait on a restore in progress. The behaviour is the rule applied, not a departure from it. Mutant m3 shows what the
alternative costs: without the lock a live restore in another tab is cleaned.

**Acceptable for Pilot: yes, as a disclosed limitation.** Nothing is lost, removed, listed or changed; the designer's
file is untouched; the row returns at the next showing; a designer who restores the file again in the meantime gets a
new project, and the earlier attempt is still offered afterwards. It fails toward preserving. A6.3b.md section 17
discloses it. Two optional improvements are in section 13 (O-1, O-2); neither is a condition of acceptance.

## 10. Test integrity, regression, CI and performance thresholds

- **The candidate's tests at the head [run].** `pnpm test`: exit 0, every package passes, Composer 116 files and 2,277
  tests, no tracked file changed. A6.3b's browser specs and the rewritten A6a spec, both A2UI projects: 52 of 52.
- **Mutation [run]** (`outputs/mutation/summary.txt`). 57 single-change mutants across `restore.ts`, `save-copy.ts`,
  `runtime.ts`, `authoring.ts`, `context.ts`, `locks.ts` and `storage.ts`: **47 caught** by A6.3b's unit tests. Of the
  ten that survive them: the two lock-wrapper mutants (L01, L02) are caught by the browser specs; two are equivalent in
  effect (R04, covered by the settled read; C02, an array cannot own the member); and six are gaps (S05, which is F-2;
  R25, R27, R31, R35, T01; section 13, O-3).
- **No weakened test [read].** The nine existing specs the pull request touches change for the renamed control and the
  two new dialogs only. A6a's experimental spec is rewritten as A6.3-D10 requires (the standing warning it tested no
  longer exists in this build): seven tests become five, and the invariants that still apply are kept (a new identity;
  the Sample and other projects byte-identical; refused and cancelled restores write nothing). A6a's default-build spec
  is unchanged. No `skip`, `fixme`, `only` or retry in A6.3b's specs. The Playwright configuration changes its
  `testMatch` lists only: retries 0, two workers and the 60-second limit are as on `main`.
- **Exact-head CI [CI]** (`outputs/ci/summary-run-50399262317.txt`). Run 50399262317, `pull_request`, head `6c9f2fe`,
  first attempt, success. `test`: every step succeeded and the failure-report upload was skipped. Unit totals as above
  (composer-core 1,104; authority 421 passed, 3 skipped; block-bench 305). Browser: web 109 passed, 4 skipped; smoke and
  product 131; agent mode 90; **experimental 1,047 passed, 5 skipped of 1,052**; local-only 69; real local agent 10.
  `protocol-p0`: success, "baseline unchanged". `production-hosted-ai-off` did not run: it runs on pushes to `main`. The
  reporter prints no test names, so N7's pass in that run is inferred from the totals and the absence of any failure.
- **Performance thresholds preserved.** `e2e/composer-v5-drawing.spec.ts` is unchanged from `main`: strip 1.35, Overview
  2.1 **[run]**. At the head CI measured strip 1.1255 and Overview 1.6155 **[CI]**, below both limits and inside the
  Overview watch range. This review proposes no change to any threshold.

## 11. Artifact isolation and production configuration

- **Default artifact [run]** (`outputs/artifacts/`). `main`'s and the head's, each built at one path: 30 files each,
  the same total size; every chunk, stylesheet and asset byte-identical; the five files that differ (the two per-build
  manifests' directory, `index.html`, `404.html`, `index.txt`) differ only in Next's per-build identifiers.
  `check-default-artifact`: 30 files clean of 134 markers. The eleven markers A6.3b added are each absent from the
  default artifact and present in the experimental and local-only ones. Twenty-two of this review's own A6.3b words
  and identifiers: none in the default artifact.
- **`check-experimental-deploy`** passes at the head **[run]**; in CI the local-only artifact carries the four runner
  markers and the experimental one none **[CI]**.
- **Production [run]** (`outputs/production/`), read-only, 2026-12-19: deployment `cd6501a0` serves version `7907a785`
  at 100%. It was created at 2026-12-18T10:40Z, after A6.3a's merge and before A6.3b's first commit (`61ce94e`,
  12:23Z); every later version is an upload in no deployment. `HOSTED_AI` is `off`; no D1 database and no
  durable-object binding; `/api/authority` answers 404. The served files contain none of A6.3b's words. Nothing was
  deployed or activated by the pull request or by this review.

## 12. Departures and reconciliation decisions

P-1 to P-8 and RD-1 to RD-12 were read against the code. Each is implemented as recorded, with one exception: RD-5's
"exactly as for an unreadable record" is not true of Save a copy (F-1). P-5 (the existing unreadable-record sentence
used for RD-5) is truthful where it is shown. RD-12's presence-only content check and RD-2's "no Web Locks, no restore"
behave as described **[run]**.

## 13. Findings

| | Finding | Material | Where | Needs the owner's authorization |
|---|---|---|---|---|
| **F-1** | A restored project that lost its promotions record is saved with nothing said and without block provenance; the restored copy's block-made draft is approved | **yes** | `portability/save-copy.ts:153` | yes, as a bounded correction inside A6.3b's own files |
| F-2 | No test pins that the saver's notes are said before the download | no | tests | with F-1 |
| F-3 | A restore that throws leaves "Reading the copy…" and no alert | no | `shell/projects-home.tsx`, `onRestoreFile` | with F-1, if the owner wants it |

**The correction, as one bounded change** (none of it implemented here):

1. **`save-copy.ts`, `prepareOnce` (F-1).** Give the saver the promotions record as the gate reads it: where
   `promotionsRead` answers "expected-missing", hand A6.2's saver a record that cannot be read, so that its existing
   `promotions-unreadable` stop and the dialog's existing blocked state apply, with the screens-and-journeys file still
   offered as the separate choice. No change to A6.2's saver, the portable format, the gate, or any sentence.
2. **Tests, failing first.** A unit test that a restored project without its promotions record cannot be prepared as
   ready, with the made-here project of A6.3-D6 as the control that still can; a browser test of the four steps of
   section 5. `probes/zz-review-a63b.test.ts` (section F) and `probes/zz-review-rd5-save.spec.ts` can be used as they
   are.
3. **F-2.** One test that a saver note appears in "Before you save" (`probes/zz-review-notes.spec.ts`).
4. **F-3**, if authorized: a `catch` in `onRestoreFile` that says the restore did not finish and shows the rows again.
5. **The record.** RD-5's row and section 17 of `A6.3b.md` state what Save a copy does in that state.

**Optional improvements; none is a condition of acceptance:**

- **O-1** Where a look is not granted a restore's lock, look once more shortly after, or offer Check again without a
  row. The owner reserved this decision (A6.3b.md section 17).
- **O-2** A test that asserts the one-showing behaviour for a "staged" restore: held, no row and nothing changed; free,
  the row on the next showing. This review's `probes/zz-review-one-showing.spec.ts` does so.
- **O-3** Tests for the surviving mutants: an unbound imported project with no vocabulary is offered no row (R27,
  which protects existing projects); Finish restoring refuses an orphan whose records do not read (R31); an unreadable
  journal of a listed project offers no removal (R25); Remove what was copied removes the journal last (R35); a
  journal with an unknown stage is unreadable (T01).
- **O-4** RD-5 is keyed on the restore record. A restored project that loses both that record and its promotions
  record reads as never promoted. Keying on the list's binding member instead would cover it. Recorded for the owner;
  the present behaviour is as RD-5 was decided.
- **O-5** Finish restoring of content without a journal lists the project with an empty description (the restore
  record does not keep one). Cosmetic.
- **O-6** Save a copy's press-time comparison includes `lastOpenedAt`, so another tab opening the project reads as a
  change. Safe, slightly noisy.
- **O-7** N6, N13 and the recovery spec show Projects soon after a reload, as N7 did. None has failed; they share the
  exposure, as section 17 says. A flake there would be the test's timing, not the product.

## 14. Inherited limitations and A8 obligations

**Inherited, unchanged by A6.3b, not findings against it:** the 27-of-28 manifest of A6.2's `main-ci-failure`; registry
writers that take no lock, and simultaneous unrelated list changes across tabs outside the Pilot A model (D2); the
unsigned file, in which provenance can be removed deliberately and the hash recomputed (A6-DECISIONS 8.4); a project
made here whose promotions record is absent reads as never promoted (A6.3-D6); real historical builds unverified (D12);
no guaranteed persistence, quota or atomic restoration (D5); the six pre-Pilot A reliability items, L-2, O-1 to O-3 of
A6.3a and I-1 to I-6.

**A8, established and not discharged here:** real devices; Safari and Firefox, including their quota and Web Locks;
iOS; VoiceOver and other assistive technology (R28, N29). Everything in this review ran in Chromium.

## Verdict

**TARGETED REVISIONS REQUIRED.** A6.3b is not yet ready for the product owner's merge authorization.

- **Verified:** the reconciliation of checkpoints 1 to 6; the restore's commit, sweep and recovery against the
  architecture and D1 to D5; existing projects, approval boundaries and what a copy carries; disclosure of the saver's
  qualifications and notes; the dialogs' interaction, accessibility in Chromium and layout at three widths; the N7
  correction and its ability to catch regressions; isolation of the default artifact; the exact-head CI; production
  untouched; governing records preserved; every performance threshold unchanged.
- **F-1 must be corrected:** it is a way, in the candidate's own new code, for a block-made draft with unresolved
  block items to be approved after the one loss RD-5 was decided to fail closed on, with nothing said before the
  download. The change is small and bounded.
- **F-2** belongs in the same correction; **F-3** if the owner wants it.
- **The one-showing limitation** is compatible with the architecture and acceptable for Pilot as disclosed.
- **N7's original failure** has a probable cause, not an established one.

A targeted review of the correction would need only F-1's change, its failing-first tests, the unchanged default
artifact and an exact-head CI run.
