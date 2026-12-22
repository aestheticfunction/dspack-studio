# Pre-Pilot recovery UX correction (R-1) — independent acceptance review

Pull request #198 of `aestheticfunction/dspack-studio`, draft, at the exact head
`95494f33f6deb5092ef6f37291c183e8db8c815f` (branch `claude/determined-hypatia-sehtfo`, base `main` at
`0f6dd7b542152a3f66abd2ddc5f03e9cacd93967`).

Read for this review: the final A6.3b review
([../a6-3b-corrections-review/REVIEW.md](../a6-3b-corrections-review/REVIEW.md), whose section 6 is R-1);
`functional/A6-DECISIONS.md` sections 16, 17 and 21 (F-3; R-1 recorded as a required pre-Pilot obligation; the owner's
authorization of this correction); `functional/RECOVERY-UX.md`, all of it; `functional/recovery-ux-evidence/`; the
pull request's description; the twelve commits; and the source the correction touches and calls
(`projects-home.tsx`, `words.ts`, `restore.ts`, `locks.ts`, `focus-later.ts`, `restore-rows.tsx`, `report.ts`).

Everything below that is stated as observed was run or read by me. **[run]** marks what I executed; **[read]** what
I read from the repository, from GitHub or from Cloudflare. Outputs are under `outputs/`, the probes that produced
them under `probes/`. What I did not establish, and my own errors, are in [LIMITATIONS.md](LIMITATIONS.md).

## 1. Verdict

**ACCEPT.**

The correction does what `A6-DECISIONS.md` section 21 authorized, and nothing else:

1. **R-1 is resolved for both actions** (section 2). Against the artifact built from `main` the candidate's tests
   fail where the final A6.3b review said the page fails. At the head an exception inside Finish restoring or Remove
   what was copied is presented: the status line stops being busy, an alert says what happened and what is safe, the
   next step is under it, focus is on the control to press, and nothing is thrown past the handler. I saw this under
   more faults than the candidate used, with every button reached by Tab, at Astryx and shadcn/ui and at A2UI 0.9.1
   and 1.0.
2. **What the designer is told is true in every state I could produce** (section 3): 260 fault cases against
   `restore.ts` at each design system, and the states the page can be left in.
3. **Nothing is removed, changed or listed by an exception** beyond what the sweep does on any showing of Projects;
   an exception is never taken as a confirmation; `restore.ts` and `locks.ts` are byte-identical (section 5).
4. **The tests are sound and the disclosed corrections to them are what they are said to be** (section 6). Ten of
   my twelve mutants fail the candidate's spec, each in the tests one would expect; the two that do not are
   accounted for (6.4, 6.6).
5. **Failing first, the controls, the regression runs and exact-head CI are as recorded** (section 7). CI run
   50634464804 tested a tree identical to the head's and passed without a rerun. My own complete run of the
   experimental suite had one failure in 1,122, in a test this pull request does not touch, which did not reproduce
   in 63 further runs at the head or in 63 at `main` (7.4).
6. **The default artifact is unchanged in content, production is unchanged, and the governing records are changed
   by addition only** (section 8).

**No material finding.**

On the two retained limitations I was asked to assess (section 9): **RU-RL-1** and **RU-RL-1a** are both inherited
from A6.3b, both outside what was authorized, and both correctly left alone. Neither is a condition of this verdict.
I exercised both, which the record had not. RU-RL-1 behaves as the record expects. **RU-RL-1a is real**: the record
says it was not observed failing, and I observed it, at the head and equally at `main`, for presses made from the
keyboard. I recommend the owner decide both before Pilot, RU-RL-1a and Check again first. Those are the owner's
decisions, on work this pull request was not authorized to do.

This verdict is on the candidate at `95494f3`. Nothing was implemented, corrected, merged, deployed or activated by
this review, the pull request and its branch were not changed, and I4 was not begun.

## 2. R-1, and whether it is resolved

### 2.1 What R-1 was, reproduced

The final A6.3b review (section 6) found that an exception inside Finish restoring (`act`) or Remove what was copied
(`confirmRemove`) in `projects-home.tsx` was not presented: Finish restoring left "Restoring “…”…" with
`aria-busy="true"` and no alert; Remove what was copied closed its confirmation and said nothing; focus could fall to
the page body; the rejection was unhandled. It classified this as not material, because the data and recovery rules
held and the way out stayed on screen, and the owner recorded it as a required pre-Pilot obligation
(`A6-DECISIONS.md` section 17) and then authorized its correction, R-1 only, by the F-3 pattern (section 21).

I built the experimental artifact from `main` at `0f6dd7b` and ran the candidate's spec against it [run].

| Spec | Against main's artifact | Where each failure is |
|---|---|---|
| As first committed (`35e6319`, 24 tests) | **16 failed, 8 passed** | F1, F2, F3 and R1, at Astryx and shadcn/ui, at A2UI 0.9.1 and 1.0: the alert is never shown |
| As at the head (28 tests, F4 included) | **20 failed, 8 passed** | The same 16, and F4 at all four combinations: the alert is never shown |

The 8 that pass are C1 and C2, the controls without a fault. In the 16 failing Finish restoring pages the status line
still read "Restoring “Pilot copy”…" when Playwright gave up, 30 seconds after the fault; in the 4 failing Remove
pages the status line said nothing and there was no alert with text. Both recovery buttons were on the page in all 20
(`outputs/browser/page-at-failure-at-base-artifact.txt`). That is R-1 as the final A6.3b review described it.

### 2.2 What was changed

One commit changes product code, `4e5eeb3`, in three files (`outputs/identity/scope-and-preservation.txt`):

- `projects-home.tsx` (+36, −2): a `try`/`catch` around `finishRestoring` alone and around `removeCopied` alone, and
  one new function, `unexpected`, which each `catch` calls and then returns. It clears the status line, sets the
  alert, runs the sweep with its own rejection caught (`sweep(true).catch(() => [])`), clears `restoring`, and asks
  for focus, after two frames, on the row's own button for the action or, if the row is gone, on Restore a copy….
  Each action also clears an alert already shown when it starts.
- `words.ts` (+13): `RESTORE.unexpectedFinish(name)` and `RESTORE.unexpectedRemove(name)`.
- `check-default-artifact.mjs` (+4): two markers, so the default artifact must not carry the new sentences.

Nothing else in the product changes. `restore.ts`, `locks.ts`, `restore-rows.tsx`, `focus-later.ts`, `report.ts`,
`save-copy.ts`, the workspace runtime and storage, the project registry and every package are the same blobs or
trees at the base and at the head. The `catch` wraps the recovery call and nothing after it, which is F-3's shape
(`onRestoreFile`, unchanged, beside it).

### 2.3 At the head

My own probe (`probes/zz-review-recovery-ux.spec.ts`; **68 of 68**, at Astryx and shadcn/ui, at A2UI 0.9.1 and 1.0)
[run] uses more faults than the candidate's spec and reaches each button by the Tab key. Its faults go into the
page's own `SubtleCrypto`, `LockManager` and `setTimeout`, never into Composer's code.

| Action | Faults I used | What the page did, in every one |
|---|---|---|
| Finish restoring | The digest rejects; the registry lock cannot be requested; the restore's lock cannot be requested; every Web Locks request rejects; a lock request rejects after its work was done; the settling wait throws after the registry add | The alert with the Finish sentence, `role="alert"`; the next step under it; the status line empty and `aria-busy="false"`; no page error and no unhandled rejection; no Composer lock held or waiting; Restore a copy… enabled, and both of the row's buttons where the row is still shown |
| Remove what was copied | The restore's lock cannot be requested; every Web Locks request rejects; the lock request rejects after its work was done | The same, with the Remove sentence; the confirmation closed |

The same holds for a row left by an earlier session (found again after a reload, so reached with no restore in this
showing) and for a row whose journal cannot be read, where the unnamed sentence is used (P1b, P2b). From the page's
first change after the press to the alert took between 17 and 134 ms
(`outputs/browser/probe-observations-summary.txt`).

**R-1 is resolved for both actions.** Every element the final review listed is gone: the untrue busy line, the
silence, the focus on the page body and the unhandled rejection.

## 3. What the designer is told

| | First sentence (the alert) | Next step (under it) |
|---|---|---|
| Finish restoring | Finishing the restore of “Pilot copy” stopped because of a problem Composer didn’t expect. Nothing that was copied was removed. | Check your projects below. If “Pilot copy” isn’t there and its restore is still shown, use Finish restoring again. |
| Remove what was copied | Removing what was copied from “Pilot copy” stopped because of a problem Composer didn’t expect. The file you chose is not affected. | If the restore is still shown below, use Remove what was copied again. |

With no readable name: "Finishing a restore stopped…", "…If the project isn’t there…" and "Removing what this
restore copied stopped…". No empty quotation marks.

**Accurate.** A sentence shown after an exception cannot know how far the action got, so each must be true in every
state. I checked that against `restore.ts` itself, with a fault at every awaited or storage call of each function,
once and persisting, at both design systems (`probes/zz-review-recovery.test.ts`,
`outputs/unit/unit-probe-notes.txt`) [run]:

- **Finish restoring, 86 fault cases per design system.** It rejects from the restore's lock request, the digest,
  the clock, the registry lock request and the settling wait, and from nothing else; a storage failure always comes
  back as an outcome, which the existing code presents. In every case the copied keys were identical after the
  action, after the handler's sweep and after a retry. So "Nothing that was copied was removed" is true in all of
  them. In 6 of the rejecting cases the project was already listed when the exception arrived (the registry lock or
  the restore's lock rejecting after its work, or the settling wait); in the others it was not. The next step covers
  both: look at the projects, and only if it is not there and the row is still shown, press again.
- **Remove what was copied, 174 fault cases per design system.** It rejects only from the restore's lock request:
  before its work, with nothing removed, or after its work, with everything removed. Never with part removed. The
  sentence says nothing about what was removed, which it cannot know, and the next step is conditional on the row
  still being shown. In the page, with the request rejecting after its work, the row was gone, focus went to Restore
  a copy…, and nothing the alert said was false.

**Actionable.** Each says what happened, what is safe, and what to do, and the control it names is the one focus
lands on (section 4). The retry it advises works (4.5).

**In the alert, and beside it.** `role="alert"` is on the first sentence only. The next step is a plain paragraph
after it, outside the live region, followed by Dismiss and then the recovery group. That markup is F-3's and is not
changed by this pull request (the lines are the base's), so a screen reader announces "…stopped… Nothing that was
copied was removed." by itself; the advice is the next thing in reading order, and focus is already on the button it
names. I record it as an inherited observation (I-1, section 10), not a finding against this correction: the
authorization asks for F-3's pattern, and this is F-3's pattern.

## 4. Busy state, keyboard focus, announcements, confirmation and retry

All of this section was observed at Astryx and at shadcn/ui, and at A2UI 0.9.1 and 1.0, with identical results
(`outputs/browser/probe-observations-summary.txt`; 80 observations) [run].

### 4.1 Busy state

The status line's `aria-busy` went from "true" to "false" and its text to nothing in every Finish restoring fault;
Remove what was copied sets no busy line. `restoring`, which disables Restore a copy… and the row's buttons, is
cleared by `unexpected` itself, before the focus move, and again by the caller's `finally`. After every fault Restore
a copy… was enabled, and so were both of the row's buttons wherever the row was still shown.

### 4.2 Keyboard and focus

- **Reached by Tab.** From the top of the document, 13 Tab presses reach the row's buttons; the order ends New
  project, Restore a copy…, Dismiss, Finish restoring, Remove what was copied. Every press in P1 and P2 was Tab, then
  Enter. The candidate's "by keyboard alone" tests put focus on the button by script and then press Enter (6.6); mine
  add the Tab.
- **Where focus lands.** On the row's Finish restoring after a Finish fault, and on the row's Remove what was copied
  after a Remove fault, when the row is still shown. On Restore a copy… when the exception arrived after the project
  was listed or after everything was removed, so the row is gone. Never on the page body, in any case.
- **How.** While the action runs the button is disabled, so focus leaves it; the page's own events show the blur and
  then, about 30 ms later, the focus on the same button (for example `73:blur`, `104:focus`). With the restore's own
  lock rejecting, the action fails before the button is ever drawn disabled and focus never leaves it.
- **Repeated.** 2,600 presses of Finish restoring under a digest fault, 1,300 by click and 1,300 by Enter, across the
  four combinations: focus left the button during every press and was back on it after every one (6.4, 9.3).
- **At 320 px** nothing scrolls sideways with the alert and the row shown. Dismiss returns focus to Restore a copy….

### 4.3 Announcements

The alert has `role="alert"` and is inserted into the document when the exception is caught: one node added, none
changed in place. Pressed again with the fault still present, the old node is removed and a new one added, because
each action clears the alert when it starts. A live region whose text does not change need not be announced again;
a new node is. That is what the candidate's "inserted anew" assertion pins, and my observer saw the same from inside
the page. The status line is `role="status"` and was empty, so it announces nothing that contradicts the alert.

No screen reader was run, by the candidate (RU-RL-4) or by me. What is established is the markup and its changes in
Chromium, not what any assistive technology says.

### 4.4 Confirmation

Remove what was copied asks before it removes, with Keep it focused. After an exception the dialog is closed and
nothing is taken as confirmed: chosen again, it asks again, with Keep it focused again; Keep it keeps every key and
reaches no recovery call (the fault's counter did not move). Confirmed again with the fault still present, a new
alert is inserted and nothing is removed. An exception is never a confirmation, in the code (the `catch` only calls
`unexpected`) and in the page.

### 4.5 Retry

With the fault gone and no reload: Finish restoring pressed again lists the project once, with every copied key as it
was, and What arrived opens; Remove what was copied chosen and confirmed again removes that restore only, says
"Removed what was copied from “Pilot copy”.", clears the alert, and returns focus to Restore a copy….

When the exception arrived after the project was listed, the sweep shows the project's card and drops the row; the
card opens the project. What arrived does not open by itself then (0 of 8); it is reached through the project's
chip, as `report.ts` has it for any project opened later. Inherited behaviour, recorded as I-2.

## 5. Project content, journal integrity and the registry's confirmation

The invariants of `A6-DECISIONS.md` section 21: staged content, existing projects and journal integrity preserved;
the registry confirmation requirements unchanged; an unexpected exception never authorizes uncertain cleanup; an
unconfirmed registry commit is never treated as authorization to delete staged content.

- **In the code.** Neither `catch` removes, writes or calls a recovery function. The only thing that can change
  storage after an exception is the sweep, `sweepRestores`, which is the same blob as at the base and runs under the
  rules it has on any showing of Projects (A6.3-D3). `restore.ts` and `locks.ts` are unchanged, so no storage, lock,
  journal or registry rule is touched.
- **In `restore.ts`, under 260 fault cases per design system** (section 3): after an exception from Finish restoring
  the copied keys were identical after the action, after the handler's sweep with the fault still present, and after
  a retry; the project was listed at most once; a second staged restore and an existing listed project were
  untouched. After an exception from Remove what was copied the project list's text never changed and the other
  restore and the listed project were untouched.
- **In the page.** After each fault that arrives before the commit, every stored key was as before, journal included
  (the view state a page writes when it is shown is left out of the comparison, as in the candidate's). After each
  fault that arrives after the registry add, the project was listed once with all its copied keys, and the sweep had
  dropped the journal of a listed project, as it does on any showing. An unconfirmed commit therefore ends, after the
  exception, as either "listed, content kept" or "not listed, content kept, row offered"; in no case was staged
  content deleted.
- **Under mutation.** A `catch` that deletes the restore's keys itself fails the candidate's spec, for Remove and
  for Finish restoring (M7, M8, section 7.3).

## 6. Test integrity

### 6.1 What the tests are

- `recovery-ux.test.ts`, 15 unit tests: S1 (5), the four sentences by exact equality and what neither may say; D1 to
  D5 at both design systems (10), an exception at each awaited point of `finishRestoring` and `removeCopied`, then
  the sweep. D1 to D5 pass before and after the correction, by design: they pin that `restore.ts` need not change.
- `composer-recovery-ux.spec.ts`, 14 tests, run in both A2UI projects (28): F1 to F3 (Finish restoring under three
  faults), F4 (the exception after the project is listed), R1 (Remove what was copied), C1 and C2 (no fault), each at
  both design systems.

No existing test, helper or assertion is changed by the pull request. The experimental Playwright configuration at
the head, with the new spec's name taken out, is the base's byte for byte. The new spec has no skip, no `fixme`, no
`only`, and the experimental configuration sets no retries [read]
(`outputs/identity/scope-and-preservation.txt` for the rest).

### 6.2 E-3: S1's last unit test contradicted its own equality tests

As first committed (`35e6319`) it forbade any sentence ending "was removed.", while the Finish sentence, fixed in the
plan before any code (`626a9ea`, RU-RD-5) and required by S1's own equality test, ends "Nothing that was copied was
removed." The correction (`49ae668`, +4 −2) drops that one pattern for the Finish sentence and forbids "removed"
anywhere in the Remove sentence.

Verified [run] (`outputs/unit/failing-first-unit.txt`): the first-committed file against the head's code fails
exactly that one test, 1 of 15; against the base's code both versions fail the same 5, all S1, because
`RESTORE.unexpectedFinish` does not exist. So the test was wrong, not the sentence, and the fix did not turn a
failure of the product into a pass: the sentence is the one written down before the test. Whether the sentence is
true is not a matter of this test at all; it is section 3's, and it is true in every case I could produce.

### 6.3 E-4: the retry assertion compared `composer.lastProject.v1`

After a successful retry the restored project opens, and the application records it as the last one opened. The first
version compared every stored key outside the restore and so would have failed on that key. The correction (+3 −1)
leaves that one key out of the comparison **and asserts that it equals the restored project's id**. That is a
stronger statement than before, not a weaker one. Every other key is still compared. The key is the application's own
record of the last project opened, in code this pull request does not change.

### 6.4 E-6: the focus move, as first written, raced the busy state

The record says the first version asked for focus after one frame while `restoring` was still set, that 1 of 12
Finish cases failed at focus in the first run, and that it was refined before the commit: `unexpected` clears
`restoring` itself, and the move waits two frames. The first run's log was overwritten; what is kept is from the
session's transcript. The record did not run this as a negative control, "its failure is a race".

I rebuilt that first order (M10: no `setRestoring(false)` before the move, one frame) and measured it
(`outputs/controls/`) [run]:

| On the exception path | Presses by Enter that left focus on the page body | By click |
|---|---|---|
| As committed: `restoring` cleared, then two frames | **0 of 1,300** | 0 of 1,300 |
| E-6's first order (M10): one frame, `restoring` still set | **14 of 400** (3.5%) | 0 of 400 |

So E-6 is as the record says. The first order is a race, lost a few times in a hundred keyboard presses on this
machine, and the refinement removes it as far as 2,600 presses can show. The candidate's spec does not detect it:
against M10 it passed 28 of 28, and 140 of 140 repeated five times (T-2). One press per test seldom loses the race.
The record's reason for not running it as a negative control is therefore right, and this measurement is what stands
behind the refinement instead. The same race is still in the path the correction did not touch (RU-RL-1a, 9.3).

### 6.5 E-7: F4 was added after the correction

The record's NC-6 (the handler's sweep removed) survived the spec as first written, because F1 to F3 and R1 fault
before anything is listed and the rows do not then depend on the sweep. F4 was added in `1663f13`: one fault on the
settling wait after the registry add, so the project is listed when the exception arrives.

Verified [run]: F4 fails against main's artifact at all four combinations (2.1). Against my mutants, F4 alone fails
when the sweep is called so that it does not derive the list again (M11, `sweep(false)`: 4 failed, 24 passed, each at
the project's card), and F4 fails with the rest when the `catch` is undone (M1). A test added after the code is
weaker evidence of failing-first than one written before it; here it is supported by its failing at the base and
under two mutants, and the record discloses the order.

### 6.6 What the tests do not pin

None of these is a defect of the correction. Each is a place where the candidate's tests would not notice a change
that mine, or a reading, does.

| | What | Evidence |
|---|---|---|
| T-1 | **A `catch` that runs the recovery action again by itself** passes the candidate's spec, 28 of 28 (M12). Its faults persist, so a second call fails as the first did. RU-RD-2 says nothing else runs in the `catch` | `outputs/controls/spec-m12-finish-catch-retries.txt`. My probe does not tell it apart either (68 of 68): every fault in it persists or arrives after the commit. With a fault that happens once, before the commit, such a handler would list the project while saying the action stopped; no test here uses one, and I did not build one |
| T-2 | **E-6's first order** passes the candidate's spec, 168 of 168 (6.4). Only repeated presses show it | `outputs/controls/spec-x5-at-m10-e6-original-order.txt` |
| T-3 | **The focus assertion is made as soon as the alert is shown**, before the two-frame move has run. With focus sent to the wrong control (M4), F3 passed once in four: that fault leaves focus on the button until the move runs, and the assertion got in first. F1, F2 and R1 caught it every time (15 of 28 failed) | `outputs/controls/spec-m4-focus-restore-a-copy.txt` |
| T-4 | **"By keyboard alone"** means focus is put on the button by script and Enter is pressed. The Tab order to the row is not exercised. My probe reaches every button by Tab (4.2) | `composer-recovery-ux.spec.ts`, the `press` helper of F1 to F3 |
| T-5 | **The candidate's own negative controls ran in one A2UI project** (12 or 14 tests each). Mine ran in both (28) | `recovery-ux-evidence/negative-controls/` |

## 7. Failing first, controls, regression and CI

### 7.1 Failing first

- **Unit** [run]: at `49ae668` (tests corrected, code identical to `main`) 5 failed, 10 passed; the first-committed
  file at the same code, the same 5. At the head, 15 of 15.
- **Browser** [run]: section 2.1. As first committed, 16 failed and 8 passed against main's artifact, which is the
  record's figure; as at the head, 20 and 8.
- **Order of commits** [read]: the plan and the sentences (`626a9ea`, 12:01 UTC), the tests (`35e6319`, 12:10), the
  two test corrections (`49ae668`, 12:19:43), the correction (`4e5eeb3`, 12:19:46). The last two are three seconds
  apart, so the correction existed in the working tree when the tests were corrected, as E-3, E-4 and E-6 say. The
  commit order therefore shows less than it appears to. I rely on my own runs of each test version against each code
  version, above, not on the order.

### 7.2 Positive controls

- C1 and C2 (no fault) pass at main's artifact and at the head: Finish restoring and Remove what was copied do what
  they did.
- D1 to D5 pass at the base's code and at the head's.
- The candidate's spec at the head: **84 of 84** (three times 28). My probe at the head: **68 of 68**, and
  68 of 68 again as published (LIMITATIONS.md, error 11).
- **M0**, the head unchanged, built in the same worktree and the same way as the mutants: **28 of 28**. So a mutant's
  failures are the mutation's.

### 7.3 Negative controls

Twelve mutants of my own, one change each to the head's `projects-home.tsx`; the experimental artifact rebuilt; the
candidate's spec run against it in both A2UI projects; the file put back and compared with the head's
(`probes/mutants.py`, `outputs/controls/`) [run]. Each mutant artifact differs from the head's in the page's chunk
and otherwise only in the files in which the unchanged control M0 differs too, which are per-build values
(`outputs/controls/mutant-artifacts.txt`).

| | The one change | Candidate's spec, of 28 | Where it fails |
|---|---|---|---|
| M1 | Finish restoring's `catch` throws again (the correction undone for that action) | **16 failed**, 12 passed | F1 to F4, all four combinations, at the alert. R1, C1, C2 pass |
| M2 | Remove what was copied's `catch` throws again | **4 failed**, 24 passed | R1, at the alert. Every Finish test passes |
| M3 | Each action says the other's sentences | **20 failed**, 8 passed | F1 to F4 and R1, at the alert's text |
| M4 | Focus always to Restore a copy…, never the row's own button | **15 failed**, 13 passed | F1, F2 and R1 everywhere, F3 in three of four, at `toBeFocused`. F4 passes: there Restore a copy… is the right target (6.6, T-3) |
| M5 | The alert not cleared when Finish restoring starts | **12 failed**, 16 passed | F1 to F3, at "inserted anew" |
| M6 | The alert not cleared when Remove what was copied starts | **4 failed**, 24 passed | R1, at "inserted anew" |
| M7 | Remove's `catch` deletes the restore's keys itself (an exception taken as a confirmation) | **4 failed**, 24 passed | R1: the row is gone |
| M8 | Finish restoring's `catch` deletes the restore's keys itself (uncertain cleanup) | **16 failed**, 12 passed | F1 to F3: the row is gone. F4: a row where none should be |
| M9 | The handler's sweep without its own `catch` | **8 failed**, 20 passed | F3, "the exception is handled" (a page error); R1, at focus. Both use the restore's lock, which the sweep also requests |
| M10 | E-6's first order: `restoring` not cleared before the move, one frame | 0 failed, **28 passed** | Survives one run. A race, measured in 6.4 |
| M11 | The handler's sweep called so that it does not derive the list again (`sweep(false)`) | **4 failed**, 24 passed | F4, at the project's card |
| M12 | Finish restoring's `catch` runs the recovery action again by itself | 0 failed, **28 passed** | Survives (6.6, T-1) |

Ten of twelve are caught, each by the tests one would expect and by no others: a change to one action fails that
action's tests and leaves the other's passing (M1 and M2, M5 and M6, M7 and M8). The two invariants the
authorization names in so many words, no cleanup on an exception and no exception taken as a confirmation, are M7
and M8, and both are caught at both design systems and both A2UI versions.

The candidate's NC-1 to NC-6 I did not rerun as such. M1 and M2 undo more than NC-1 and NC-2 do; M4 is a harder case
than NC-4 (a wrong target, not a missing move); M5 and M6 split NC-5 by action; M7 and M8 are NC-3's idea for both
actions with a direct deletion; M11 is NC-6's with the sweep kept but not relisting. Where they overlap, the results
agree with the record's.

**Sentences.** S1 pins all four by exact equality, so any change of wording fails a unit test. I did not run word
mutants for that reason.

### 7.4 Regression, run by me at the head

| | Result |
|---|---|
| `pnpm test` | Exit 0. Composer 2,399 in 119 files, with `recovery-ux.test.ts` (15); composer-core 1,104; authority 421 and 3 skipped; every other package as in CI |
| `pnpm -r typecheck` | Exit 0 |
| The complete experimental suite, both A2UI projects | **1,116 passed, 1 failed, 5 skipped** of 1,122 (32.5 m). All 28 recovery tests passed. The one failure is not a recovery test and did not reproduce (below) |

**One test failed in my complete run, and it is not the candidate's** (`outputs/regression/`) [run]. It is
`composer-v6a.spec.ts`, "R3: Edit's scroll region is named for its screen", in the 0.9.1 project: after the viewport
is narrowed to 320 px, the stage's scroll region named for the screen was not found within five seconds. The test
makes a project, seeds a screen, opens it on Build and narrows the window; it uses no recovery control. Its spec file,
`keyboard-scroll`, the journeys' sources and the helpers are the same at `0f6dd7b` and at `95494f3`, and of what the
pull request changes it reaches only `projects-home.tsx` and the sentences' module, to make the project, not the lines
changed. I then ran it by itself 60 times and its whole spec file three times, at the head's artifact and at the
artifact built from `main`, under the suite's two workers (`probes/v6a-r3-runs.sh`): **117 of 117 at the head and 117
of 117 at `main`'s artifact; the test itself 63 of 63 at each.** It passed in CI's run at the exact head (7.5), and it
is named as passed in the candidate's complete run and in the four earlier increments' complete runs whose reporter
names tests; I found no record of it failing. So: one failure in 64 runs of it at the head and none in 63 at `main`'s
artifact, in code this pull request does not change, not reproduced. I did not find its cause and I did not run the
complete suite a second time. I class it as an intermittent test in my environment (G-1, section 10), not as a
regression and not as the candidate's.

Not run by me: the local-only suite, agent mode, smoke and product, the exhibit's suite and the real agent. They
are in CI's log (7.5) and in the candidate's evidence, whose totals I read (69, 90, 131, 10).

### 7.5 CI run 50634464804

Read through the REST API and from the two job logs (`outputs/ci/`).

- `ci`, on `pull_request`, attempt 1, `head_sha` `95494f33f6deb5092ef6f37291c183e8db8c815f`, **success**, 13:59:49 to
  14:51:59 UTC. It is the only run for the branch and for the commit. Nothing was rerun.
- Jobs: `test` success, every step success ("Upload Playwright report on failure" skipped, as it is when nothing
  fails); `protocol-p0` success; `production-hosted-ai-off` skipped: it runs only on a push to `main`.
- It checked out `6e8df31`, the merge of the head into `0f6dd7b`. **The merge's tree is the head's tree**
  (`2fed69f3…`); the base is an ancestor of the head. CI tested exactly the candidate's files.
- Unit: Composer 2,399 in 119 files, `recovery-ux.test.ts (15 tests)` named; the other packages as in my run.
- Playwright: 109 passed and 4 skipped; 131; 90; **experimental "Running 1122 tests using 2 workers", 1,117 passed,
  5 skipped (32.3 m)**; local-only 69; real agent 10. No failed, flaky, interrupted or did-not-run line in any step,
  and no retry is configured for the experimental suite.
- `check-default-artifact: 30 files clean of 137 markers`; "out-local carries all 4 runner markers; out-experimental
  carries none".
- The experimental step's reporter prints no test names. That the 28 recovery tests are among the 1,122 follows from
  the configuration at the head, which lists 1,122 tests, 28 of them this spec's
  (`outputs/regression/experimental-test-list-at-head.txt`); and my own complete run, whose
  reporter names every test, names all 28 as passed (`outputs/regression/experimental-complete-at-head.txt`).

## 8. Artifact isolation, production and the governing records

### 8.1 Artifacts

I built the default, experimental and local-only artifacts at `0f6dd7b` and at `95494f3` and compared them with my
own script (`probes/build-artifacts.sh`, `probes/artifact-compare.py`, `outputs/artifacts/`) [run].

| Artifact | Base against head |
|---|---|
| **Default** (what production serves) | 30 files in both, the same total size (3,817,616 bytes). 27 byte-identical; `404.html`, `index.html` and `index.txt` equal once per-build values are written the same. **No difference in content.** None of the correction's phrases in any file, at the base or at the head |
| Experimental | 58 files. 50 byte-identical; 6 equal but for per-build values. Two differ: the page's chunk (113) in 9 regions, which are exactly the correction (`unexpected`, the two `setFailure(null)`, the two `try`/`catch`); and the sentences' chunk (271) in 1 region, the two new sentences |
| Local-only | The same two chunks and regions; the webpack runtime the same program under a renaming of identifiers |

Both guards pass at the head: `check-default-artifact` ("30 files clean of 137 markers"; 135 at the base) and
`check-experimental-deploy`, with and without `--local-artifact`. My builds' chunk names equal the ones in the
candidate's evidence, so the builds reproduce in another directory.

**The guard catches the new markers** (`probes/marker-guard.sh`, `outputs/artifacts/marker-guard.txt`) [run]. In a
scratch copy: clean as built; with either new marker planted in a chunk of the default artifact it exits 1 and names
the marker; given the experimental artifact as if it were the default it exits 1 and names both.

### 8.2 Production configuration

Read only, GET requests only, at the start and at the end (`outputs/production/`) [run]. The two reads are
the same but for their time. Deployment `20694888`, made 2026-12-20T08:55:53Z, before this pull request's first
commit of code, serves version `40cab3b9` at 100%. `HOSTED_AI` is "off" and `BETA_OPERATOR_LOG` is "off"; there is no
D1 database; `/api/authority` answers 404. The six scripts the served page references carry none of the correction's
phrases. The versions uploaded from this branch (`bb1453ec`, `f8ea83d7`, `0f7bbf6e`, alias
`claude-determined-hypatia-sehtfo`) are in no deployment: they are the preview uploads behind the "Workers Builds"
check on the commit. Nothing was deployed or activated, by the candidate or by me.

### 8.3 The governing records and the evidence

`outputs/identity/scope-and-preservation.txt`, `outputs/preservation/manifests.txt` [run].

- **Scope by commit.** Twelve commits. The first three are L-2's closure records, documents only, which section 21
  names as preserved and incorporated. `626a9ea` is documents only: the plan, written before any code, and at the
  head its sections 1 to 8 are as then but for the status line and one blank line. `35e6319` adds the two test files
  and the spec's name to the configuration. `49ae668` changes tests only. `4e5eeb3` changes the three product files
  of 2.2 and nothing else. `1663f13` adds F4 and evidence. The last four are documents and evidence only.
- **Governing records, by addition.** `A6-DECISIONS.md` at the head begins with all 646 lines it had at L-2's
  closure `4e6d683`, unchanged; section 21 is added after them (+50, −0). `ROADMAP.md` +27, −0. No accepted decision
  is rewritten.
- **Earlier reviews preserved.** The trees of `a6-3b-review`, `a6-3b-corrections-review` and `l-2-review` are the
  base's; `l-2-corrections-review` is as the closure commit added it.
- **Checksums.** From a clean extract of `95494f3`: 53 manifests, 52 verify in full. The 53rd is the inherited
  `a6-2-evidence/main-ci-failure` (27 of 28; one file was never committed), as earlier reviews recorded.
  `recovery-ux-evidence/SHA256SUMS` verifies 58 of 58 and lists every file in its directory.
- **The candidate's evidence against its files.** The totals its summaries state are the totals in the files (16
  failed and 8 passed; 4 of 4 for F4; 24 of 24; 120 of 120; 12 of 12; 818 and 299 with 5 skipped, which make 1,122;
  69; 131; 90; 10), and its failing-first figures are the ones I got.

## 9. RU-RL-1 and RU-RL-1a

The candidate retains two limitations that touch the same rows (`RECOVERY-UX.md` sections 5 and 16). It confirmed
RU-RL-1 in source and did not exercise it; it observed RU-RL-1a in source and did not see it fail. I exercised both.

### 9.1 What they are assessed against

| Requirement | Where it is accepted |
|---|---|
| **The required outcome of this correction**: "The designer receives a clear, actionable outcome; any busy state is cleared; the appropriate recovery controls remain available", for an unexpected exception during Finish restoring or Remove what was copied | `A6-DECISIONS.md` section 21. Its scope is those two actions, "R-1 only" |
| **The recovery rules**: what reached "staged" is kept and offered; nothing is removed outside the sweep's rules or the designer's confirmed removal; an exception or an unconfirmed commit authorizes no cleanup | A6.3-D3, RD-8; `A6-DECISIONS.md` sections 16 and 21 |
| **Keyboard and focus**: the recovery rows are reached and used by keyboard; focus is not left on the page body. A6.3b treated focus left on the body after a refused restore as a WCAG 2.4.3 failure and corrected it (P-7) | `A6.3b.md` R27 and N28, P-7 |
| **The final A6.3b review's test of materiality for R-1 itself**: not material "because the data and recovery rules hold in full and the way out stays on screen" | `a6-3b-corrections-review/REVIEW.md` section 6 |

### 9.2 RU-RL-1: the sweep after a returned outcome, and Check again, are not guarded

In `projects-home.tsx`, `settle` (after an outcome that Finish restoring, Remove what was copied or Restore a copy
**returned**) awaits `sweep(true)` with no `catch`; Check again sets "Checking…" as busy and awaits `sweep(true)`
with no `catch` and no `finally`; the sweep at Projects' first showing is unguarded too. These lines are the base's.
`sweepRestores` rejects if a Web Locks request for a restore's lock rejects, or if listing the stored keys throws.

Observed at the head, identically at both design systems and both A2UI versions (P4, 16 tests)
(`outputs/browser/probe-observations-summary.txt`) [run]:

| | Fault | What the page did | Data | The way out |
|---|---|---|---|---|
| **P4a Check again** | Every Web Locks request rejects, from before the press | "Checking…" with `aria-busy="true"`, still so after 5 seconds; no alert; a page error and an unhandled rejection. Focus stays on Check again, which the action itself does not disable | Unchanged | Pressed again without the fault: "Checked again.", not busy |
| **P4b Finish restoring, returned refusal** | The content no longer matches, so Finish restoring returns a refusal; then the lock request of its sweep rejects | "Restoring “Pilot copy”…" with `aria-busy="true"`, still so after 5 seconds; the refusal is never said; focus on the page body; page error | Unchanged | Both buttons enabled. Pressed again without the fault: the refusal sentence, not busy, focus on Finish restoring |
| **P4c Remove what was copied, removed** | Two unfinished restores; the removal succeeds; then the lock request of its sweep rejects | Nothing is said; the row of the removed restore is still shown; focus on the page body; page error | The chosen restore fully removed (0 keys left); the other untouched | Chosen again on the stale row without the fault: "Removed what was copied from “Pilot copy”.", row gone |
| **P4d Projects' first showing** | Every Web Locks request rejects from the start | No rows shown; nothing said; two page errors | The restore's keys (journal included) and the list's ids unchanged | The row is shown again on the next showing with locks working |

**Against the requirements.**

- *Recovery rules:* hold in full in all four. Nothing is removed that the designer did not confirm; nothing is listed
  that was not committed; every way out is still there.
- *Clear outcome, busy state cleared:* not met in P4a and P4b (an untrue busy line that does not clear) and in P4c
  (silence, and a row that is no longer true). These are the same failures R-1 was, on paths R-1 does not name.
- *Focus:* on the page body in P4b and P4c.
- *The final review's test of materiality:* met, as it was for R-1. The data and recovery rules hold and the way out
  stays on screen.

**How reachable.** The two parts differ, and the record states them as one.

- **Check again (P4a)** fails under the same single condition as R-1's own cases: the browser's Web Locks requests
  rejecting once Projects is shown. It needs no timing. A designer who meets R-1's alert under that condition and is
  shown a row with Check again would meet P4a by pressing it. Check again is offered on every row that cannot be
  finished: with Web Locks present, the unreadable-journal and registry-unreadable rows.
- **The sweep after a returned outcome (P4b, P4c)** needs the fault to *begin* between the recovery call's last lock
  request and the sweep that follows it, a short interval, because a fault present earlier makes the
  recovery call itself reject, which is now R-1's corrected path. P4c also needs a second unfinished restore, since
  the sweep requests a lock only for a journal that is still there. My probe had to count lock requests to hit it.

Like R-1's, these faults were produced only by injection (RU-RL-3). I know of no ordinary condition in which a Web
Locks request for a valid name rejects in a top-level page.

**Assessment.** RU-RL-1 is an **inherited limitation**, accurately recorded as outside R-1, and correctly left
unchanged: the authorization is "R-1 only", and guarding Check again or `settle` would have been unauthorized work.
It is **not a material finding against this correction**. It does not weaken what the correction establishes, and
the accepted recovery rules are intact under it.

It is, though, the same kind of thing the owner chose to require before Pilot when it was called R-1, and Check
again in particular sits one button away from the corrected actions under the same fault. I recommend the owner
decide it explicitly rather than leave it implied: either accept it as a named Pilot limitation, or authorize the
same bounded correction for Check again (and, if wanted, for `settle`). The change would again be the size of F-3's.
Two corrections to the record would make that decision easier, neither a condition: RU-RL-1 is "confirmed in source,
not exercised", and it is now exercised (the table above); and the record should separate Check again, which needs
no timing, from the sweep after a returned outcome, which does.

### 9.3 RU-RL-1a: the one-frame focus move after a returned refusal

After Finish restoring **returns** an outcome that is not "restored" (a refusal, for instance), `act` asks
`focusLater` for the row's Finish restoring after one frame, and only then does its `finally` clear `restoring`.
While `restoring` is set the button is disabled, and `focus()` on a disabled button does nothing. This is the order
E-6 found racing in the new path and refined there. The lines are A6.3b's, unchanged since `a335bb9`. The record says:
"Not observed failing (A6.3b's specs pass in the full suite), not changed: outside R-1. For the owner."

**I observed it failing.** P5 presses Finish restoring again and again while it returns a refusal ("What was copied
from “Pilot copy” is no longer as it was copied, so Composer did not add it. Nothing was removed; restore the file
again."), and records where focus is 300 ms after the busy line clears. No fault is injected for this: the content
is changed so that the refusal is real (`outputs/rl/summary.txt`) [run].

| Artifact | Path | By Enter: focus left on the page body | By click |
|---|---|---|---|
| Head `95494f3` | Returned refusal (the existing one-frame move) | **22 of 1,300** (1.7%) | 0 of 1,300 |
| `main` `0f6dd7b` | The same | **5 of 400** (1.2%) | 0 of 400 |
| M10 (on this path, the head's code) | The same | 9 of 400 | 0 of 400 |
| Head `95494f3` | Exception, as committed (two frames) | 0 of 1,300 | 0 of 1,300 |
| M10 | Exception, E-6's first order (one frame) | 14 of 400 (3.5%) | 0 of 400 |

What this shows:

- **It is real, and it is inherited.** On the returned-refusal path, focus ended on the page body in 31 of 1,700
  presses made with the Enter key, and in none made by click. The artifact built from `main` does the same
  (5 of 400, against 22 of 1,300 at the head). The pull request did not introduce it and does not change it.
- **It is not an effect of my probe's order.** The lost presses are scattered through each series (presses 21, 47 and
  100 of one series of a hundred, 87 of another, 42 of a third), and the result is the same with the Enter series run
  first.
- **The corrected path does not have it.** On the exception path as committed, focus was on Finish restoring after
  every one of 2,600 presses. On the same path with E-6's first order restored (M10), it was lost in 14 of 400 Enter
  presses. So E-6's refinement does what the record says it does. It suggests the same refinement for the existing
  path; I did not build that.
- **Only the keyboard.** Every loss was a press made with Enter; none of 3,800 clicks lost focus. I did not
  establish why the two differ.

**Against the requirements.**

- *This correction's required outcome:* not engaged. That is about an unexpected exception, and the exception path
  is free of the race.
- *The recovery rules:* not engaged. Nothing is stored, removed or listed differently; the refusal is said (the
  status line has it); both buttons are enabled.
- *Keyboard and focus (A6.3b's R27 and N28; P-7, WCAG 2.4.3):* **not always met.** After a returned refusal of Finish
  restoring made from the keyboard, focus is sometimes on the page body, between 1 and 3 times in a hundred on this
  machine. A6.3b treated focus left on the body after a refused restore as a failure worth correcting. The designer
  loses their place, not their work: the row is 13 Tab presses from the top of the document.

**How reachable.** More than R-1 or RU-RL-1, in one respect: it needs no fault. Any returned refusal of Finish
restoring will do, and those are the outcomes A6.3b designed for (the content changed, the journal or the registry
unreadable, the restore busy in another tab, storage full). Less, in another: it needs one of those uncommon
outcomes, the keyboard, and the losing side of a race of a few percent.

**Assessment.** RU-RL-1a is an **inherited limitation**, correctly left unchanged ("R-1 only"), and **not a
material finding against this correction**. But the record understates it. "Not observed failing" was true of what
the candidate ran; it is not true of the code. One press seldom loses the race, so a test that presses once
passes, which is also why the candidate's spec does not notice E-6's first order (6.4).

I recommend the owner take it up before Pilot, as an accessibility item in its own right, with the measurement
above: either authorize the refinement E-6 made (clear `restoring` before the move, wait two frames),
or accept it by name. I also recommend that the record's line be corrected by addition when this increment is
closed. Neither is a condition of this verdict, because neither is within what this pull request was authorized to
do.

### 9.4 The two, side by side

| | RU-RL-1, Check again | RU-RL-1, sweep after a returned outcome | RU-RL-1a |
|---|---|---|---|
| Introduced by this pull request | No | No | No |
| In its authorized scope | No | No | No |
| Needs an injected fault | Yes, the same one as R-1 | Yes, and timed to the short interval between the action's return and its sweep | **No** |
| What the designer meets | "Checking…" that never clears; nothing said | "Restoring…" that never clears, or silence and a stale row; focus on the body | Focus on the body after a refusal made by keyboard, a few times in a hundred |
| Data and recovery rules | Hold | Hold | Not engaged |
| The way out | On screen; press again | On screen; press again | Tab back to the row |
| Requirement not met | Clear outcome and busy state cleared, on an action R-1 does not name | The same | A6.3b's keyboard and focus requirement, intermittently |
| Classification | Inherited limitation | Inherited limitation | Inherited limitation |
| Material to this verdict | No | No | No |
| Recommended to the owner | Decide before Pilot: correct as R-1 was, or accept by name | Record; lowest priority of the three | Decide before Pilot: correct as E-6 was, or accept by name |

## 10. Findings

**Material findings: none.**

"Inherited" means present at `main` `0f6dd7b` in lines this pull request does not change. "Optional" means an
improvement the candidate or the owner may take or leave. None of these is a condition of the verdict.

| | What | Class | Material | Where |
|---|---|---|---|---|
| **RU-RL-1** | Check again, and the sweep after a returned outcome, are not guarded: under a Web Locks rejection the busy line does not clear, or nothing is said and a row is stale. Exercised here; data and recovery rules hold | Inherited limitation, recorded by the candidate | No | 9.2 |
| **RU-RL-1a** | After a returned refusal of Finish restoring made from the keyboard, focus is sometimes left on the page body. **Observed here**, at the head and at `main`; the record says "not observed failing" | Inherited limitation, recorded by the candidate; the record understates it | No | 9.3 |
| I-1 | The next step is a paragraph beside the alert, not inside `role="alert"`, so only the first sentence is announced as an alert | Inherited (F-3's markup) | No | 3 |
| I-2 | When the exception arrives after the project was listed, What arrived does not open by itself; it is reached through the project's chip | Inherited (as for any project opened later) | No | 4.5 |
| I-3 | `removeCopied` can answer "removed", with nothing left over, while 5 of 8 keys remain, if listing the stored keys throws while reads and removals work. Seen in the unit probe only, with an injected storage fault. A returned outcome, not an exception; `restore.ts` is unchanged | Inherited; outside R-1 | No | `outputs/unit/unit-probe-notes.txt` |
| T-1 | A `catch` that runs the recovery action again by itself passes the candidate's spec | Optional (a test could pin "nothing else runs") | No | 6.6 |
| T-2 | The spec does not detect E-6's first order (168 of 168 passed against it); only repeated presses do | Optional | No | 6.4 |
| T-3 | The focus assertion runs before the two-frame move has settled, so one case in four passed with a wrong target | Optional | No | 6.6 |
| T-4 | "By keyboard alone" puts focus on the button by script; the Tab order is not exercised by the candidate's tests | Optional | No | 6.6 |
| T-5 | The candidate's negative controls ran in one A2UI project | Optional; mine ran in both | No | 6.6 |
| G-1 | One test outside the correction (`composer-v6a.spec.ts` R3) failed once in my complete run of the experimental suite and passed 63 of 63 when repeated, at the head and at `main`'s artifact alike; it passed in CI. Cause not found | Inherited; an intermittent test in my environment | No | 7.4 |
| P-1 | The commits of the test corrections and of the correction are three seconds apart, so the commit order alone does not show failing first. Disclosed by the record (E-3, E-4, E-6); established by my runs instead | Record | No | 7.1 |
| P-2 | E-6's first-run evidence is from the session's transcript; the log was overwritten. Disclosed. I measured the reconstructed order | Record | No | 6.4 |

## 11. What remains, and whose it is

- **The owner's:** to accept this verdict or not; to merge, and to close the increment, by the owner's own
  procedure. Nothing here does either.
- **The owner's, before Pilot, and separately authorized if taken:** RU-RL-1a and RU-RL-1 (9.4). My recommendation
  is to correct RU-RL-1a as E-6 was corrected and Check again as R-1 was, each a few lines, or to accept each by
  name. I-3 is for whoever next opens `restore.ts`.
- **At closure, by addition to the record:** that RU-RL-1 was exercised and RU-RL-1a observed, with the figures of
  section 9.
- **Unchanged and not touched by this review:** the accepted one-showing recovery visibility limitation; the
  optional wording refinements (U-1, U-2); the reliability checkpoint's items and RO-1 to RO-3; I4, the catalog
  assessment, A7, A8 and activation. No screen reader has been run by anyone (RU-RL-4); A8 holds that obligation.
