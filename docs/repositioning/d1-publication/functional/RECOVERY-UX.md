# Recovery UX · Finish restoring and Remove what was copied, when they throw

**Accepted, merged (`697aa66`) and closed: the required pre-Pilot recovery UX obligation is satisfied; RU-RL-1 and RU-RL-1a are required pre-Pilot corrections (section 20).** Sections 1 to 8 were written before any code, sections 9 to 19 record the candidate, and section 20 its acceptance, integration and closure. The authorization is
[A6-DECISIONS.md](A6-DECISIONS.md), section 21. The obligation is the final A6.3b review's **R-1**
([../a6-3b-corrections-review/REVIEW.md](../a6-3b-corrections-review/REVIEW.md), sections 6 and 10), recorded by the
owner as a **required pre-Pilot recovery UX obligation** (A6-DECISIONS section 17), separate from the pre-Pilot A
reliability checkpoint and its six items and separate from L-2, and carried unchanged through L-2's closure
(A6-DECISIONS section 20; [L-2.md](L-2.md), section 21.9).

| | |
|---|---|
| Code baseline | `main` at `0f6dd7b542152a3f66abd2ddc5f03e9cacd93967` (L-2's merge) |
| Closure-record reference | `4e6d683b23c3dc1c19e2e0449249349cf35d4c04` (L-2's formal closure, with `9ba5de8` and `04d9d3c`), on which this branch starts |
| Branch | `claude/determined-hypatia-sehtfo` |
| Authorized | **R-1 alone**: an unexpected exception inside **Finish restoring** (`act`) or **Remove what was copied** (`confirmRemove`) in `projects-home.tsx`, presented to the designer by the established F-3 pattern |
| Not done, and not authorized | A recovery redesign; any change of storage or lock semantics; the accepted one-showing recovery visibility limitation (not revisited); U-1, U-2 and every other optional wording refinement; I4, the reliability checkpoint, the catalog assessment, A7, A8 and any activation, each separately authorized; a merge, a deployment or an activation of this work; self-acceptance |
| Evidence | [recovery-ux-evidence/](recovery-ux-evidence/), with a SHA256SUMS manifest |

This record is written in two parts. Sections 1 to 8 were written **before any code**: the baseline, the reconciliation
of R-1 with the source and the accepted recovery contract, the acceptance criteria, the retained limitations and the
plan. The sections after them record what was done and observed.

## 1. Baseline, verified before anything else

Saved in [recovery-ux-evidence/identity/](recovery-ux-evidence/identity/) and
[recovery-ux-evidence/production/](recovery-ux-evidence/production/).

| What | Found |
|---|---|
| `origin/main` | `0f6dd7b`, a merge of `c899d6f` and `d702f80` (L-2's accepted head). Its tree `de91f59c` equals `d702f80`'s |
| `4e6d683` | On `claude/dazzling-sagan-jlnn5t`, not on `main`. It and its two parents over `main` (`9ba5de8`, the preserved final L-2 review; `04d9d3c`, the main-CI failure evidence) change 116 paths, all under `docs/` |
| This branch | **Fast-forwarded from `0f6dd7b` to `4e6d683`**, so the three outstanding closure commits are kept as they are, as L-2 started from A6.3b's closure. The code under `apps/`, `packages/` and `e2e/` and the Playwright configurations equal `0f6dd7b`'s |
| The file R-1 names | `apps/composer/experimental/shell/projects-home.tsx`, blob `700fabf7`, last changed by F-3's `58888a5`; identical to A6.3b's accepted head `14d14c3`. L-2 did not change it |
| Governing records | `A6-DECISIONS.md` has its twenty sections. The final A6.3b review's tree here equals `5a90040`'s (`49425461`); the final L-2 review's equals `90d25b0`'s (`3d8e21dd`) |
| Checksums, from a clean extract of `4e6d683` (L-2's `tools/manifests.sh`, unchanged) | **52 manifests; 51 verify in full.** The 52nd is the inherited `a6-2-evidence/main-ci-failure/SHA256SUMS` at 27 of 28, as acknowledged in A6-DECISIONS 11.3. L-2's evidence, `main-ci-failure/` and `closure/` manifests verify in full |
| Production (read-only, 11:58 UTC) | Deployment `20694888` serves version `40cab3b9` at 100% (L-2's merge build), as L-2's closure recorded; `HOSTED_AI` off |
| Toolchain | Node 22.23.5, pnpm 10.25.0. `pnpm install --frozen-lockfile` clean |
| Composer units at the baseline | **2,384 of 2,384** pass (118 files), as main CI run 50604274911 attempt 2 |

## 2. The obligation, as recorded

The final A6.3b review, section 6, read and ran both paths (`unit-probe-notes.txt` J; `browser-r2-notes.txt` C,
identical at both A2UI versions):

| | Finish restoring throws | Remove what was copied throws |
|---|---|---|
| Storage | Nothing removed. Nothing changed, unless the list entry had already been added; then the project is listed with all its content and the next sweep only drops the journal | Nothing removed, nothing changed. The only exception path is before the first removal |
| What is said | Status line stays "Restoring “Pilot copy”…" with `aria-busy="true"`; still so after 15 seconds; no alert | The confirmation closes; nothing is said; no alert |
| The row | Still shown, with its sentence and both actions enabled | Still shown, with both actions enabled |
| Focus | Fell to the page body in two of three faults | Fell to the page body |
| Recovery | The same button pressed again, with no reload, listed the project | The same action chosen again removed what was copied |

It also recorded each case as a page error (`TypeError: injected: …`): the rejection escapes `void act(a)` unhandled.
The review classified R-1 as not material because "the data and recovery rules hold in full and the way out stays on
screen", and suggested correcting it before Pilot, "the change is the size of F-3's". The owner recorded it as a
required pre-Pilot recovery UX obligation (A6-DECISIONS section 17).

## 3. Reconciliation

### 3.1 What the current source does

| | `act`, kind `finish` (`projects-home.tsx:181`) | `confirmRemove`, kind `remove` (`:203`) |
|---|---|---|
| Before the call | `setRestoring(true)` (every row button `disabled`, Restore a copy `aria-disabled`); status "Restoring “…”…", busy | Confirmation closed; `setRestoring(true)`; status untouched |
| The call | `await finishRestoring(a.id, d)` in `try … finally`, no `catch` | `await removeCopied(a.id, d)` in `try … finally`, no `catch` |
| On an outcome | `opened(…)` for `restored`; otherwise `settle(finishSentence(…))` and focus to the row's Finish restoring, or Restore a copy | `settle(removeSentence(…))`; focus to Restore a copy |
| On an exception | `finally` clears `restoring` only: the busy status stays; no alert; the disabled button lost focus to the body; the rejection is unhandled | `finally` clears `restoring`; nothing said; the focus move after the branch is skipped; the rejection is unhandled |

Every refusal the recovery functions can name is an outcome with a sentence (`finishSentence`, `removeSentence`):
storage reads and removals that fail are answered as refusals or as "removed, something left". What reaches the
exception path is a rejection from the browser's Web Locks or Web Crypto, or a failed clock or timer
(review section 6). `restore.ts` itself is not in question: no path in `finishRestoring` or `removeCopied` removes
copied content and then throws (`dropKey` and `removeProjectRecords` do not throw; the journal of a listed restore is
dropped only after its commit returns `restored`).

### 3.2 The established F-3 pattern

F-3 (`onRestoreFile`, A6.3b.md section 22.5) is: a `catch` around the recovery call **alone**; in it, `setStatus(null)`,
the existing alert (`import-error`, `role="alert"`) with a sentence that says only what is true in every case and what
to do next (`RESTORE.unexpected`), then the existing sweep, `sweep(true).catch(() => [])`, so the rows and the list are
derived again under their own rules. It removes nothing, finishes nothing and calls no recovery action; the existing
`finally` makes the controls usable again. Its sentence is a marker of `check-default-artifact`.

### 3.3 Against the accepted recovery contract

| Accepted rule | Source | What the correction must keep |
|---|---|---|
| Preserve on uncertainty; an unexpected exception never authorizes uncertain cleanup | A6.3-D3; A6-DECISIONS section 16 (F-3) | The `catch` removes nothing, finishes nothing and calls no recovery action; only the existing sweep runs, under its own rules |
| Removal only by the designer's confirmed action, inside the lock, for an unlisted id | A6.3-D4, RD-8 | An exception is never treated as confirmation; a retry of Remove asks again |
| An unconfirmed registry commit never authorizes deleting staged content; no second add; a listed project keeps its content | A6.3-D1, RD-1; A6.3b's invariants (section 15) | Unchanged: `restore.ts`, `locks.ts`, `project-registry.ts` and every storage reader and writer are not touched |
| Rows derived again on every showing; actions stay available | RD-1, RD-2 | The row stays, or is derived again by the sweep; its actions are re-enabled by the existing `finally` |
| The one-showing recovery visibility limitation | Accepted for Pilot (A6-DECISIONS section 16) | Not revisited |

### 3.4 Reconciliation decisions, named for the reviewer

Each is the smallest reading of R-1 that follows F-3. None widens the contract. Each can be reversed on its own.

| | Decision | Why |
|---|---|---|
| **RU-RD-1** | A `catch` around `finishRestoring` alone in `act`, and around `removeCopied` alone in `confirmRemove`'s `remove` branch. Neither wraps the outcome handling that follows a returned outcome | F-3's shape exactly (3.2) |
| **RU-RD-2** | In each `catch`: `setStatus(null)`; the existing alert with the action's own sentence (RU-RD-5); `sweep(true).catch(() => [])`; nothing else runs | F-3's steps. The sweep is the only thing that may change storage, under A6.3-D3 |
| **RU-RD-3** | Focus, after the alert: to the row's own button for the action (`restore-finish-…` or `restore-remove-…`) if the row is still shown, otherwise to Restore a copy…, through the existing `focusLater` | The retry control, where the designer was. `act` already sends focus to the row's Finish restoring after a returned outcome that is not `restored`; Restore a copy is the existing fallback in both |
| **RU-RD-4** | A Finish restoring or Remove what was copied clears an alert already shown (`setFailure(null)`) when it starts | `onRestoreFile` does the same. Without it, a second unexpected failure leaves the same alert node with the same text, which a screen reader is not obliged to announce again; with it the alert is inserted anew each time |
| **RU-RD-5** | Two sentences, in `RESTORE` beside F-3's, each saying only what is true in every case, with an empty name handled. Finish: "Finishing the restore of “*name*” stopped because of a problem Composer didn’t expect. Nothing that was copied was removed." and "Check your projects below. If “*name*” isn’t there and its restore is still shown, use Finish restoring again." Remove: "Removing what was copied from “*name*” stopped because of a problem Composer didn’t expect. The file you chose is not affected." and "If the restore is still shown below, use Remove what was copied again." | F-3's form (what happened; what is safe; what to do in each state the designer can be in). "Nothing that was copied was removed" holds by construction (3.1) and is pinned by unit tests; for Remove, what was removed before an exception is not claimed |
| **RU-RD-6** | The new sentences' ASCII parts ("use Finish restoring again", "use Remove what was copied again") become markers of `check-default-artifact`, as F-3's sentence is | The default artifact must not carry them |
| **RU-RD-7** | "Remove from the list" (`confirmRemove`'s `unlist` branch), Check again, and the sweep after a returned outcome are not changed | R-1 names Finish restoring and Remove what was copied. Anything else observed is recorded for the owner, not corrected (section 5) |

### 3.5 Material decisions and invariants

**None found that the authorized scope cannot satisfy.** The correction is presentation only, in one component and its
sentences; no storage, lock, journal or registry rule is reached.

## 4. Acceptance criteria

| | Criterion |
|---|---|
| **RU-AC-1** | An exception inside Finish restoring (faults: the digest rejects; the registry lock cannot be requested; the restore's own lock cannot be requested) leaves the status line **not busy** and not "Restoring …", and shows the alert (`role="alert"`) with RU-RD-5's Finish sentences |
| **RU-AC-2** | An exception inside Remove what was copied (the restore's lock cannot be requested) shows the alert with RU-RD-5's Remove sentences; the status line is not busy |
| **RU-AC-3** | Focus is on the row's own button for the action after the alert, never on the page body; the row's actions and Restore a copy… are usable |
| **RU-AC-4** | No page error: the rejection is handled |
| **RU-AC-5** | Data: an exception removes nothing and changes nothing the sweep would not change on any showing; every copied key keeps its text; the project is not listed unless the commit had added it; other projects and the project list are unchanged |
| **RU-AC-6** | Retry: with the fault gone and no reload, the same button again lists the project (Finish) or, after a new confirmation, removes only what was copied (Remove). With the fault still present, a second press shows the alert again, inserted anew |
| **RU-AC-7** | Keyboard: each action is reached, used, failed and retried by keyboard alone |
| **RU-AC-8** | Controls: with no fault, Finish restoring and Remove what was copied do exactly what they did (What arrived opens; "Removed what was copied from “…”." and focus on Restore a copy…) |
| **RU-AC-9** | At both packaged design systems (Astryx, shadcn/ui) and both A2UI versions (0.9.1, 1.0) |
| **RU-AC-10** | Scope: in source, only `projects-home.tsx` and `words.ts` change, and the marker script; no storage, lock or recovery module; the default artifact unchanged in content and clean of the new markers; experimental and local-only isolation hold |
| **RU-AC-11** | Regression: every suite passes locally and in CI at the exact head, logs read, nothing rerun to pass |

## 5. Retained limitations

| | Limitation |
|---|---|
| **RU-RL-1** | The sweep after a **returned** outcome (`settle`, in `onRestoreFile`, `act` and `confirmRemove`) and Check again (`act`, kind `check`) are not guarded: a Web Locks rejection inside that sweep, after the recovery call itself succeeded, would leave the line set before it. Outside R-1 (RU-RD-7); to be confirmed and recorded with what was observed |
| **RU-RL-2** | "Remove from the list" (`unlist`) calls the application's `deleteProject`, not a recovery function; not reached by R-1 |
| **RU-RL-3** | The faults that reach these paths can be produced only by injection into the browser's own objects (review section 6); the evidence is injection, not a real Web Locks or Web Crypto failure |
| **RU-RL-4** | Announcement is evidenced by the alert's role and by its re-insertion, in Chromium; no screen reader is run (A8's obligations, R28 and N29, not executed) |
| Carried | The one-showing recovery visibility limitation, accepted for Pilot; U-1, U-2, T-1, T-2 and A6.3b's O-1 to O-7; RL-1 to RL-5 and L-1, L-3 to L-8; RO-1, RO-2 and RO-3; the mutation-script concern; the reliability checkpoint's six items; I4; the typed-input assessment; A8; A6.3-D2's, D5's and D12's limitations; the unsigned-file limitation; the strip limit 1.35 and the Overview limit 2.1 with its 1.40 to 1.70 watch, nothing recalibrated |

## 6. Affected files

| | Files |
|---|---|
| Changed | `apps/composer/experimental/shell/projects-home.tsx` (`act`, `confirmRemove`); `apps/composer/experimental/portability/words.ts` (RU-RD-5's sentences); `apps/composer/scripts/check-default-artifact.mjs` (RU-RD-6) |
| New | `apps/composer/experimental/portability/recovery-ux.test.ts`; `e2e/composer-recovery-ux.spec.ts` |
| Configuration | `playwright.composer-experimental.config.ts`: the new spec in both projects' `testMatch` |
| Records | this record; [recovery-ux-evidence/](recovery-ux-evidence/); [A6-DECISIONS.md](A6-DECISIONS.md), section 21; [ROADMAP.md](ROADMAP.md), section 7.47 |
| Unchanged by design | `restore.ts`, `locks.ts`, `restore-rows.tsx`, `report.ts`, `save-copy.ts`, `runtime.ts`, `storage.ts`; every file under `app/` (the project registry among them); every package; dependencies, workflows, timeouts and thresholds |

## 7. Implementation sequence

| Step | What |
|---|---|
| 1 | The unit tests and the browser spec, committed at code identical to `4e6d683`, run there and seen to fail on the intended assertions, with their controls passing |
| 2 | The correction (RU-RD-1 to RD-6) |
| 3 | The new tests pass; bounded negative controls, each removing one part of the correction in a rebuilt artifact and caught by a named test |
| 4 | Regression: `pnpm test`, typecheck, the experimental suite at both A2UI versions, smoke and product, agent mode, local-only and the real agent; the isolation comparison of the three artifacts at base and head; the marker checks |
| 5 | The draft pull request, exact-head CI read, and the stop at the independent acceptance checkpoint |

## 8. Acceptance matrix, planned

Evidence types: **U** unit with the real restore, sweep, journal and registry; **FI** fault injection into the page's
own browser objects (SubtleCrypto, LockManager), never into Composer's code; **B** real browser against the built
experimental artifact; **KB** keyboard alone; **FF** failing first; **NC** negative control.

| Criteria | Planned evidence |
|---|---|
| RU-AC-1, AC-3, AC-4, AC-6 | B, FI, FF at both systems and both A2UI versions: Finish restoring with each of the three faults; the alert, the status line, focus, page errors; a second press with the fault present; the retry without it |
| RU-AC-2, AC-3, AC-4, AC-6 | B, FI, FF: Remove what was copied with the restore's lock rejecting; then confirmed again without the fault |
| RU-AC-5 | U: an exception at each awaited point of `finishRestoring` and `removeCopied`, then the sweep: every key compared; and B: storage compared before and after each press |
| RU-AC-7 | B, KB, FF: one Finish and one Remove case driven by keyboard alone |
| RU-AC-8 | B controls, passing at the baseline and at the head |
| RU-AC-1 to AC-7 | NC, rebuilt artifacts at A2UI 0.9.1, both systems: a `catch` that leaves the status busy; one that shows no alert; one that removes what was copied; one that moves no focus; one that does not clear the earlier alert |
| RU-AC-10 | The diff; the default, experimental and local-only artifacts built at base and head and compared; `check-default-artifact`; `check-experimental-deploy` |
| RU-AC-11 | The local suites and CI at the exact head |

## 9. What was built

Saved in [recovery-ux-evidence/identity/scope-at-code-head.txt](recovery-ux-evidence/identity/scope-at-code-head.txt).
Three product files changed, in commit `4e5eeb3`: 53 lines added and 2 removed. No storage, lock or recovery module
changed; nothing under `app/`, `packages/` or `.github/`; no dependency.

| Commit | What |
|---|---|
| `626a9ea` | Sections 1 to 8 of this record, A6-DECISIONS section 21, roadmap 7.47; no source |
| `35e6319` | The tests, at code identical to `4e6d683` (failing first, section 10); the spec in both projects' `testMatch` |
| `49ae668` | Two own test errors corrected before the correction was committed (section 15, E-3 and E-4) |
| `4e5eeb3` | The correction |
| `1663f13` | F4, added after the correction for the one control that survived (section 12); the control evidence |

| File | Change |
|---|---|
| `experimental/shell/projects-home.tsx` | `unexpected(said, retry)`: `setStatus(null)`; `setFailure(said)`; `await sweep(true).catch(() => [])`; `setRestoring(false)`; `focusLater(row's button ?? Restore a copy, { frames: 2 })`. In `act` (kind `finish`), a `catch` around `finishRestoring` alone calls it; in `confirmRemove` (kind `remove`), a `catch` around `removeCopied` alone. Both actions begin with `setFailure(null)`. The outcome handling after a returned outcome, `unlist`, Check again and `onRestoreFile` are unchanged |
| `experimental/portability/words.ts` | `RESTORE.unexpectedFinish(name)` and `RESTORE.unexpectedRemove(name)`, the sentences of RU-RD-5, with the unnamed forms |
| `scripts/check-default-artifact.mjs` | Two markers: "use Finish restoring again", "use Remove what was copied again" (137 in all) |

**What the designer now sees.** Finish restoring that stops unexpectedly: the status line is empty and not busy; the
alert, "Finishing the restore of “Pilot copy” stopped because of a problem Composer didn’t expect. Nothing that was copied
was removed." and "Check your projects below. If “Pilot copy” isn’t there and its restore is still shown, use Finish
restoring again."; the row with both actions enabled and focus on its Finish restoring; or, where the project had been
listed, its card and no row, with focus on Restore a copy…. Remove what was copied: the confirmation closes; the alert,
"Removing what was copied from “Pilot copy” stopped because of a problem Composer didn’t expect. The file you chose is
not affected." and "If the restore is still shown below, use Remove what was copied again."; focus on the row's Remove
what was copied, which asks again. No page error in either.

## 10. Failing first

Saved in [recovery-ux-evidence/failing-first/](recovery-ux-evidence/failing-first/). Against `4e6d683`'s code (the
tests' commit `35e6319` changes no source; the experimental artifact built from `4e6d683`):

| | Result | What failed |
|---|---|---|
| Unit, `recovery-ux.test.ts` | **5 failed**, 10 passed | S1, all five: `RESTORE.unexpectedFinish` / `unexpectedRemove` is not a function. D1 to D5 at both design systems pass: the data rules hold before the correction, as the review found |
| Browser, A2UI 0.9.1 and 1.0 | **16 failed**, 8 passed | F1, F2, F3 and R1, both design systems, both versions: `import-error` not found after 30 seconds. Each page snapshot at the failure: for F1 to F3 the status line still "Restoring “Pilot copy”…", for R1 nothing said (`page-at-failure-summary.txt`). C1 and C2 pass |
| F4 (added later, section 12) | **4 failed** of 4 | No alert, both design systems, both versions (`browser-F4-at-4e6d683.txt`) |

The S1 file as corrected (E-3) also fails 5 of 15 at `4e6d683`'s code (`unit-corrected-S1-at-4e6d683-code.txt`).

## 11. Passing, at the head

Saved in [recovery-ux-evidence/passing/](recovery-ux-evidence/passing/).

| | Result |
|---|---|
| Unit, `recovery-ux.test.ts` | **15 of 15** |
| Browser, `composer-recovery-ux.spec.ts`, both design systems, A2UI 0.9.1 and 1.0 | **24 of 24** before F4; **120 of 120** repeated five times; F4 **12 of 12** repeated three times; the whole spec, 28 tests, in the full suite (section 13) |
| Typecheck | Clean, every package |

What the browser tests establish, per criterion: RU-AC-1 and AC-2 (the alert and its `role`, the next step, not busy,
the status line not "Restoring …"); AC-3 (focus on the row's own button, or on Restore a copy… when the row is gone;
both actions and Restore a copy usable); AC-4 (no `pageerror` from the fault onwards); AC-5 (every stored key compared
before and after each press); AC-6 (a second press under the fault inserts the alert anew, shown by a mark on the old
element that the new one does not carry; the retry with no reload lists or removes); AC-7 (F1 and R1 by keyboard alone:
Enter on the focused button, Tab to the confirmation's Remove, Enter); AC-8 (C1, C2); AC-9 (both design systems, both
A2UI versions).

## 12. Controls

Saved in [recovery-ux-evidence/negative-controls/](recovery-ux-evidence/negative-controls/), with the scripts in
[recovery-ux-evidence/tools/](recovery-ux-evidence/tools/). Each browser control is one change to `projects-home.tsx`,
the experimental artifact rebuilt, the spec run at A2UI 0.9.1 for both design systems, the file restored from git and its
SHA-256 checked against `HEAD`'s; each record holds its diff and every result.

| Control | What it removes | Caught by | Result |
|---|---|---|---|
| NC-1 | `setStatus(null)`: the busy line left | F1 to F3, at `aria-busy` | **Caught**, 6 of 12 failed (R1 sets no busy line; C1, C2 pass) |
| NC-2 | `setFailure(said)`: no alert | F1 to F3, R1, at the alert | **Caught**, 8 of 12 |
| NC-3 | A `catch` that calls Remove what was copied before telling the designer (uncertain cleanup) | F1, F2, at the row (gone) | **Caught**, 4 of 12. F3 passes: its fault (the restore's lock) also stops the removal, so nothing can be removed |
| NC-4 | The focus move | F1, F2, R1, at focus | **Caught**, 6 of 12. F3 passes: with that fault the button is never disabled, so focus never leaves it (as the review saw) |
| NC-5 | `setFailure(null)` at both starts: the earlier alert kept | F1 to F3, R1, at "inserted anew" | **Caught**, 8 of 12 |
| NC-6 | The sweep in the `catch` | — then F4 | **Survived** the first spec (0 of 12): the rows only change when the exception lands after the registry add. **F4 added** for that case; rerun with F4: **caught**, F4 at both design systems, at the project's card |
| MU-1 (unit) | `restore.ts`: Finish restoring drops what was copied when its commit throws | D3, D4 | **Caught**, 4 failed |
| MU-2 (unit) | `restore.ts`: Remove what was copied removes before asking for its lock | D5 | **Caught**, 2 failed |

MU-1 and MU-2 change a module the correction does not touch: they show that D1 to D5 see an exception becoming a
cleanup, the rule the correction must keep. Not run as a control: the two-frame wait (E-6), whose failure is a race.

## 13. Regression

Saved in [recovery-ux-evidence/regression/](recovery-ux-evidence/regression/). Every browser run used the head's
artifacts from `isolation/build-both.sh` (the served experimental artifact checked equal, file for file, to the one built
at `1663f13`) and the wrapper of section 15, E-1. The code and tests at every run are those of `1663f13`; nothing outside
`docs/` changed after it.

| Run | At | Result |
|---|---|---|
| The Composer units, at the baseline | `4e6d683` | **2,384 of 2,384** (118 files) |
| The repository's `pnpm test` (CI's unit step) | `1663f13` | Every package passes. Composer **2,399** (119 files: the baseline's 2,384 and the 15 new), composer-core 1,104, authority 421 and 3 skipped, block-bench 305, shadcn-renderers 107, agent 66, shadcn-form-renderers 37, composer-runner 35, replay 25, a2ui-ingest 24, worker-runtime 19, wireframe 11, agui-bridge 10, web 6, scenarios 5, contracts 2, a2ui-versions 2 |
| `pnpm -r typecheck` | `1663f13` | passes |
| Experimental, A2UI 0.9.1 (the first of two parts, E-1) | `1663f13` | **818 of 818**, 27.8 min |
| Experimental, A2UI 1.0 (the second part) | `1663f13` | **299 passed, 5 skipped**, 0 failed, 12.1 min (the 5 skips are the suite's own, as at L-2) |
| The complete experimental suite, both parts | `1663f13` | **1,117 passed, 5 skipped, 0 failed** (1,122: L-2's 1,094 and the 28 new). The 28 recovery UX tests and every A6.3b, F-3 and L-2 spec among them |
| Local-only | `1663f13` | **69 of 69** |
| Smoke and product | `1663f13` | **131 of 131** |
| Agent mode | `1663f13` | **90 of 90** |
| Against the real local agent | `1663f13` | **10 of 10** |
| Every checksum manifest, from a clean extract | `85616ec` | **53 manifests, 52 in full**; the 53rd is the inherited `a6-2-evidence/main-ci-failure` (27 of 28, as at the baseline). This evidence's own 57 of 57 (`identity/manifests-at-85616ec.txt`) |

Exact-head CI runs the unit step, the experimental suite at both A2UI versions and the other browser jobs once more
(section 17).

## 14. Isolation

Saved in [recovery-ux-evidence/isolation/](recovery-ux-evidence/isolation/). `build-both.sh` built the default,
experimental and local-only artifacts at the code head `1663f13` and at the base `4e6d683` (code identical to `main`
`0f6dd7b`), in the repository's directory.

| Artifact | Found |
|---|---|
| Default | **Unchanged.** 30 files at both; 27 byte-identical; the other three (`404.html`, `index.html`, `index.txt`) equal once the build id and Next's render key are normalised; **0 differences unexplained** (`compare-artifacts.py`, A6.2's, copied; `explain-default.txt`). `check-default-artifact`: 30 files clean of **137** markers at the head (the two new ones of RU-RD-6 among them), clean of 135 at the base. R-1's sentences in no file |
| Experimental | 58 files at both (the build manifests under each build id's directory); 50 byte-identical. Of the 8 that differ, 5 (`404.html`, `index.html`, `index.txt`, chunks `373` and `822`) are equal once the build id, the render key, `generatedAt` and chunk hashes are normalised; `compare-artifacts.py` leaves 3, each accounted for here. The webpack runtime is the same program: equal once content hashes are placeholders, under one consistent renaming of one-letter locals (`i→d, c→i, d→c`; `webpack-runtime.py`). Two chunks differ in content (`changed-chunks.py`): **`113`**, one module (`57113`, `projects-home.tsx`): 28 differing regions, **8 in content, and they are the correction** (`unexpected`, the two `setFailure(null)`, the two `try`/`catch`), 20 renamings; **`271`**, module `22454` (`words.ts`): 9 regions, **1 in content, the two sentences**, 8 renamings, and module `62037`: 13 renamings, no content. R-1's sentences in chunk `271` only |
| Local-only | The same: the same two chunks, the same content regions, identical to the experimental artifact's; the runtime under one renaming (`c↔d, l↔f`) |
| Deploy guards | `check-experimental-deploy --local-artifact`: the local-only artifact carries all 4 runner markers, the experimental none; `check-experimental-deploy`: configs and artifact pass; at both |

## 15. Departures from the plan, and own errors

Each is kept in the evidence; nothing was rerun to pass.

| | What | Disposition |
|---|---|---|
| **E-6** | **RU-RD-3's focus move, as first written, raced the busy state.** It asked `focusLater` for one frame while `restoring` was still true (the caller's `finally` clears it), so the row's Finish restoring could still be disabled when the move ran, and `focus()` on a disabled button does nothing. The first run of the spec at the correction (before commit `4e5eeb3`) had 1 of 12 Finish cases fail at focus (F2, Astryx, A2UI 1.0: `inactive`) | Refined before the correction was committed: `unexpected` clears `restoring` itself before asking for the move, and the move waits two frames. A refinement of RU-RD-3's means, not of its target. Since then: 24 of 24, 120 of 120 repeated five times, F4 12 of 12 three times, and the full suite (section 13). The run's log file was overwritten by the next run; the outputs that read it are kept verbatim from the session's transcript (`passing/first-head-run-from-session-log.txt`). Not run as a negative control: its failure is a race, not a deterministic loss |
| **E-7** | **F4 added after the correction.** NC-6 (the sweep in the `catch` removed) survived the spec as first written: F1 to F3 and R1 fault before anything is listed, so the rows do not change whether the sweep runs or not | F4 added in `1663f13`: a one-shot fault on the settle wait after the registry add, so the project is listed when the exception lands; then the card is shown and the row gone only if the sweep ran. F4 fails at `4e6d683` (4 of 4) and catches NC-6 (both design systems). The plan's matrix (section 8) did not include it |
| E-1 | **This container's browser.** `@playwright/test` 1.61.1 expects `chromium_headless_shell-1228`; the container has `/opt/pw-browsers/chromium` | As L-2's E-4: every local browser run went through a wrapper outside the repository that changes only the browser, the trace (off) and the output directory (`tools/wrapper.config.ts`, with the `package.json` it needs). A first attempt at the full experimental suite in one background job was stopped before it finished, because the job's time limit was shorter than the suite; the suite was run again per project (section 13). The repository's configurations are unchanged but for the new spec's name in `testMatch` |
| E-2 | The unit tests D1 to D5, as first written, compared the registry's entries in stored order; the registry puts a new entry first | Fixed before the tests' commit `35e6319`, by comparing sorted ids; the committed tests' first run at the base is the one recorded |
| E-3 | **S1's last test contradicted its own equality tests.** It forbade any sentence ending "was removed.", while RU-RD-5's Finish sentence ends "Nothing that was copied was removed." | Corrected in `49ae668`, before the correction was committed: neither sentence says "Restored" or "was added", and the Remove sentence does not say "removed". Re-run at `4e6d683`'s code: still 5 of 15 failing, all S1 (`failing-first/unit-corrected-S1-at-4e6d683-code.txt`; the diff in `failing-first/test-corrections.diff`) |
| E-4 | **The retry assertion compared every stored key**, `composer.lastProject.v1` included, which the application rightly sets when the restored project opens | Corrected in `49ae668`: that key is left out of the comparison and asserted to equal the restored project's id. In the first run at the correction it failed 11 of 12 Finish cases (`passing/first-head-run-from-session-log.txt`) |
| E-5 | The summary of the failing-first pages (`failing-first/page-at-failure-summary.txt`), as first written, counted alert text in the test's source and expected values that Playwright prints beside the page | Fixed before its output was committed: it reads the YAML page snapshot only |
| E-8 | `isolation/webpack-runtime.py`, as first written, treated a property or object key (`r.d`, `{a:`) as a local to be renamed, and failed; the outputs first saved (`webpack-runtime-*.txt`) were from that version. Its message also printed the base's text on both sides | Fixed: properties and object keys are compared literally, and the message prints each side's own text. The outputs were written again from the fixed script against the same artifacts; both now find one consistent renaming |
| E-9 | `isolation/changed-chunks.py`, as first written, compared a 325 KB chunk with `difflib` whole and did not finish in time | Stopped; it splits each chunk by webpack module id, trims the common ends of each differing module, and classes each region as a renaming or a change of content |

None changes what was authorized, any accepted product rule, or the plan's design: RU-RD-1, RD-2 and RD-4 to RD-7 are as
written before the code; RU-RD-3's target is as written and its means refined (E-6). The matrix gained F4 (E-7).

## 16. Retained limitations, at the head

| | As observed |
|---|---|
| **RU-RL-1** | **Confirmed in source, not exercised, not changed.** After a returned outcome, `settle` awaits `sweep(true)` unguarded in `onRestoreFile`, `act` and `confirmRemove`; Check again sets "Checking…" (busy) and awaits `sweep(true)` with no `catch` or `finally`. A Web Locks or storage rejection there, after the recovery call itself returned, would leave the line set before it and reject the handler. Outside R-1 (RU-RD-7) |
| **RU-RL-1a** (newly observed) | `act`'s existing path after a returned outcome that is not `restored` asks `focusLater` for one frame before its `finally` clears `restoring`: the order E-6 found racing in the new path. Not observed failing (A6.3b's specs pass in the full suite), not changed: outside R-1. For the owner |
| **RU-RL-2** | As written: "Remove from the list" calls the application's `deleteProject`, not reached by R-1 |
| **RU-RL-3** | As written: every fault is injected into the page's own `SubtleCrypto.prototype.digest`, `LockManager.prototype.request` or, for F4, one `setTimeout` of 50 ms after the registry add; none into Composer's code |
| **RU-RL-4** | As written: announcement is evidenced by `role="alert"` and by the alert's re-insertion (an element mark the new one does not carry), in Chromium; no screen reader was run |
| Carried | Unchanged, as listed in section 5 |

## 17. Exact-head CI

In the pull request's description, read from the job logs at GitHub, as L-2's and A6.3b's were: a commit recording it
would move the head away from the run.

## 18. Acceptance matrix, as observed

| Criterion | Evidence | Observed |
|---|---|---|
| **RU-AC-1** | F1, F2, F3; B, FI, FF; NC-1, NC-2 | The status line not busy and not "Restoring …"; the alert with RU-RD-5's Finish sentences; failing at `4e6d683`, where the line stays "Restoring “Pilot copy”…" and nothing is said |
| **RU-AC-2** | R1; B, FI, FF; NC-2 | The alert with the Remove sentences, not busy; failing at `4e6d683`, where nothing is said |
| **RU-AC-3** | F1 to F4, R1; NC-4 | Focus on the row's own button, or on Restore a copy… when the row is gone (F4); actions usable |
| **RU-AC-4** | F1 to F4, R1 | No `pageerror` from the fault onwards |
| **RU-AC-5** | D1 to D5 (U, both design systems); F1 to F4, R1 (stores compared); NC-3, NC-6; MU-1, MU-2 | Nothing removed or changed by an exception beyond what the sweep would change on any showing; every copied key keeps its text; listed only where the commit had added it (D4, F4) |
| **RU-AC-6** | F1 to F3, R1; NC-5 | A second press under the fault inserts the alert anew; with the fault gone, no reload, Finish lists the project and opens it, Remove asks again and removes only that restore |
| **RU-AC-7** | F1 and R1 by keyboard alone | Reached, used, failed and retried by keyboard |
| **RU-AC-8** | C1, C2 | Unchanged behaviour without a fault, passing at `4e6d683` and at the head |
| **RU-AC-9** | Every browser test above | Astryx and shadcn/ui, A2UI 0.9.1 and 1.0. The negative controls ran at A2UI 0.9.1 only, as planned |
| **RU-AC-10** | `identity/scope-at-code-head.txt`; section 14 | Only `projects-home.tsx`, `words.ts` and the marker script in source; `restore.ts`, `locks.ts`, `restore-rows.tsx`, `app/`, `packages/`, `.github/` and the lockfile unchanged; the default artifact unchanged but for per-build values and clean of the new markers; isolation holds |
| **RU-AC-11** | Section 13; section 17 | Locally: every suite passes at `1663f13`'s code, the complete experimental suite with no failure, nothing rerun to pass. Exact-head CI in the pull request's description (section 17) |

Evidence types as in section 8. Whether any criterion is accepted is the independent reviewer's decision.

## 19. Stop: the independent acceptance checkpoint

The work stops at a **draft pull request**, at the independent acceptance checkpoint. Nothing is self-accepted, merged,
deployed or activated. I4, the reliability checkpoint and its six items, the catalog assessment, A7, A8 and activation
are not begun; the one-showing limitation is not revisited; no wording refinement is made. Production was read at the
start and at the end, read-only, and is unchanged (deployment `20694888` serving version `40cab3b9` at 100%, `HOSTED_AI` off, at 11:58 and at 13:47 UTC; the only new version is the preview Cloudflare's Git integration uploads for every pushed branch, `bb1453ec` under this branch's alias; `production/`). For the reviewer, in order of weight:

1. **E-6, the focus move's refinement**: RU-RD-3's means changed after the first run at the correction (re-enable,
   then two frames), before the correction was committed; and RU-RL-1a, the same one-frame order in A6.3b's existing
   path, recorded and not changed.
2. **E-7, F4**: a test added after the correction, for the one control the spec as planned did not catch (the sweep in
   the `catch`); it fails at the base.
3. **E-3 and E-4**: two of the new tests corrected after they were committed, in their own commit before the
   correction's, each re-run against the base.
4. **RU-RL-1** to **RL-4** as written before the code, RU-RL-1 confirmed in source.

## 20. Recovery UX accepted, integrated and closed

Sections 1 to 19 stand as written; nothing in them is rewritten here. Where they understated something, the correction
is added here (20.7). Evidence: [recovery-ux-evidence/closure/](recovery-ux-evidence/closure/).

### 20.1 Acceptance

The owner accepted the independent review of the candidate and authorized, following the established merge and closure
procedure (L-2.md, section 21):
- the merge of #198 at its exact accepted head `95494f33f6deb5092ef6f37291c183e8db8c815f`;
- its verification on `main` and in production, and of artifact isolation;
- the increment's formal closure, with the instruction that, if main CI failed, the evidence was to be preserved and
  the work stopped before closure, with no rerun unless authorized.

The owner also directed:
- that **RU-RL-1 and RU-RL-1a** be recorded at closure as **required pre-Pilot corrections**, retaining the
  independent review's measured findings;
- that the **V6a R3 intermittent failure** be recorded as **RO-4**, alongside RO-1 to RO-3, separately from the
  original six-item reliability checkpoint;
- that the **surviving mutation-coverage observations** be retained as **optional test hardening**;
- that every existing obligation and performance threshold be preserved.

The authorization does not extend to any further correction, to I4, to deploying experimental functionality or to
activating anything.

| Review | Commit | Verdict |
|---|---|---|
| The independent acceptance review of #198 at `95494f3` | `66092bda1dab50b1fd30621001c51bf04cdd50cb` (`claude/beautiful-franklin-94w8ou`, parent `0f6dd7b`) | **ACCEPT. No material finding.** R-1 resolved for both actions at both design systems and both A2UI versions; the sentences true in 260 fault cases per design system; nothing removed, changed or listed by an exception; ten of its twelve mutants caught, the other two accounted for; failing first, controls, regression and exact-head CI as recorded; the default artifact unchanged in content. RU-RL-1 and RU-RL-1a exercised: inherited, outside the authorized scope, not conditions of the verdict, and recommended to the owner before Pilot |

### 20.2 Before merging

Every check was read directly ([closure/merge/](recovery-ux-evidence/closure/merge/), from
[closure/tools/premerge.sh](recovery-ux-evidence/closure/tools/premerge.sh); its first version's check of the two
governing records was wrong, 20.10).

| Check | Result |
|---|---|
| The pull request | #198 at `95494f33f6deb5092ef6f37291c183e8db8c815f`, the accepted head. Base `main` at `0f6dd7b542152a3f66abd2ddc5f03e9cacd93967`, unmoved, and the merge base. Open, draft, mergeable and `clean`; 12 commits. No reviews or review comments; one issue comment, from the Cloudflare bot |
| Exact-head CI | Run 50634464804 at the accepted head, attempt 1, the only run for the branch: `test`, `protocol-p0` ("baseline unchanged") and Workers Builds succeeded. `production-hosted-ai-off` was skipped, as on every pull request, and is not counted as a pass. The last commit that changes code or tests is `1663f13`; nothing outside `docs/` changed after it |
| The review | `66092bd`, parent `0f6dd7b`, adds only `recovery-ux-review/`: **105 tracked files, 104 of 104 checksums** from a clean extract, none unlisted; tree `b08de4ef`. It names `95494f3` as the exact head and its verdict reads "**ACCEPT.**". It was absent from the accepted head |
| Governing and earlier records | Every record preserved at L-2's closure `4e6d683` is unchanged at the accepted head (`L-2.md`, `l-2-evidence/`, A6.3b's, A6.3a's, A6.2's and the architecture's records and evidence, V6's acceptance); all **43** review directories there are unchanged. `A6-DECISIONS.md` (+19, −0) and `ROADMAP.md` (+10, −0) changed by addition only. From a clean extract of the accepted head, **53 manifests, 52 in full**, this evidence's 58 of 58 among them; `a6-2-evidence/main-ci-failure/` stays at 27 of 28, the acknowledged inheritance. From a clean extract of the review, its own 104 of 104 |
| Scope | From `0f6dd7b`, outside `docs/`: `projects-home.tsx` and `words.ts` (modified), `check-default-artifact.mjs` (two markers), `recovery-ux.test.ts` and `composer-recovery-ux.spec.ts` (new), `playwright.composer-experimental.config.ts` (the new spec in both projects). Nothing under `apps/composer/app/`, `packages/`, the authority, the runner, `.github/`, the lockfile or a `package.json` |
| Production | At 20:38:51Z, immediately before the merge, deployment `20694888` served `40cab3b9` at 100%, with `HOSTED_AI` "off", no D1 database, no Worker routes on the zone and `/api/authority` 404. Preview uploads were not deployed: this branch's (`bb1453ec`, `f8ea83d7`, `0f7bbf6e`) and the review branch's (`d7634f04`) |
| Performance at the accepted head | Strip **1.0233**; Overview **1.7270**, above the 1.40 to 1.70 watch range and below the 2.1 limit, not reported before (20.6) |

No change was made to the candidate after its acceptance.

### 20.3 The merge

#198 was marked ready and merged by merge commit **`697aa664cd1762df12b2ef3d895adcc45e20c90e`**
(2026-12-20T20:39:19Z). The merge call was pinned to the accepted head with `sha`.

| | |
|---|---|
| Parents | `0f6dd7b542152a3f66abd2ddc5f03e9cacd93967` (`main`) and `95494f33f6deb5092ef6f37291c183e8db8c815f` (the accepted head) |
| Tree | `2fed69f33921d2b96d9039a8b5da5d997dfa7812`, the accepted head's. `git diff 95494f3 697aa66` is empty: no unreviewed change entered `main` |

The review was then preserved, unedited, on the implementation branch: `e843901` (parent `697aa66`) adds only
`recovery-ux-review/`, 105 files, tree `b08de4ef`, equal to `66092bd`'s and byte-identical to its extract, 104 of 104
checksums from a clean extract. It is not on `main`, so the merge's tree stays the accepted head's.

Evidence: [closure/merge/merge.txt](recovery-ux-evidence/closure/merge/merge.txt) and
[closure/preserved/](recovery-ux-evidence/closure/preserved/).

### 20.4 Main CI

Run **50677108627** on the merge (`push`, attempt 1) **succeeded**, 20:39:21Z to 21:24:53Z, every job on its first
attempt. Nothing was rerun. Every result below was read from the job logs
([closure/ci/main/](recovery-ux-evidence/closure/ci/main/)).

| Check | Result |
|---|---|
| Unit tests | Composer **2,399** (119 files, `recovery-ux.test.ts` among them); composer-core **1,104**; authority **421** (3 skipped); block-bench 305; shadcn-renderers 107; agent 66; shadcn-form-renderers 37; composer-runner 35; replay 25; a2ui-ingest 24; worker-runtime 19; wireframe 11; agui-bridge 10; web 6; scenarios 5; contracts 2; a2ui-versions 2 |
| Types and gates | `pnpm -r typecheck`: 18 packages `Done`. `prepare-gates: artifact 038449ff… matches its lock` |
| Interop | Independent agent: "2 A2UI versions, 8 journeys, **190/190** checks passed". S3 interop **4 of 4** |
| Browser suites | web **109 passed, 4 skipped**; smoke and product **131**; agent mode **90**; experimental **1,117 passed, 5 skipped**, at both A2UI versions; local-only **69**; real local agent **10**. No failed, flaky, retried or did-not-run line; "Upload Playwright report on failure" skipped, as when nothing fails |
| Default artifact | `check-default-artifact: 30 files clean of 137 markers` |
| Isolation | `check-experimental-deploy: out-local carries all 4 runner markers; out-experimental carries none` |
| Performance | Strip **1.0254** (limit 1.35). Overview **1.6909** (limit 2.1), inside the 1.40 to 1.70 watch range |
| Protocol P0 | **"baseline unchanged"**. S3 validators: MCP 146 (1 n/a), A2UI 166, AG-UI 128, every control ok |
| Hosted AI off | **Ran on `main` and passed**: 20 rounds from 20:39:45Z to 20:49:18Z, spanning the deployment at 20:41:42Z |
| Workers Builds | Passed: build `4c8f3dac`, version `fc49c96c` |

**Every required check has a passing result on `697aa66`, from one attempt.**

### 20.5 Production

Every check was read-only: GET requests to Cloudflare's API and the live site, and the repository's own verifier and
specs, unmodified ([closure/production/](recovery-ux-evidence/closure/production/)). The correction adds nothing to
the default artifact, so production is compared with a default build of the merged tree
([closure/isolation/](recovery-ux-evidence/closure/isolation/)).

| Check | Result |
|---|---|
| Deployment | The existing integration deployed the merge: Workers Builds uploaded **`fc49c96c-882b-4292-995d-39f5db2fb482`**, and deployment **`a24faa66-eb40-4561-86cc-65a1232af676`** has served it at 100% since 20:41:42Z, 2 min 23 s after the merge. Nothing was deployed by hand and no setting changed. Bindings (`HOSTED_AI` and `BETA_OPERATOR_LOG` "off", `AI`, `ASSETS`, `PROPOSE_RATE_LIMIT`), compatibility date 2026-08-08 with `nodejs_compat`, and handler `fetch` are identical to `40cab3b9`'s. Unchanged at 21:27:00Z, after main CI |
| The served artifact | The merged default build against `main`'s (`0f6dd7b`), built in the same directory: 30 paths, 27 byte-identical, the three pages equal once the build id and render key are normalised, **0 differences unexplained**. Production serves 24 of the 30 local files byte for byte; its three pages equal the local ones once the build id, render key, entry-chunk names and the edge's analytics beacon are masked; the three local names it does not serve are the entry chunks. **Against L-2's closure mirror of `40cab3b9`, 26 of production's 29 served files are byte-identical**; the other three are the pages. Mirrored again after main CI: byte-identical to the first reading. **The deployed default artifact is the merged default build, unchanged in content** |
| Isolation, as served | The repository's `check-default-artifact`, unmodified, over production's 29 served files: **clean of all 137 markers**, the two new ones among them. None of R-1's phrases is served ("stopped because of a problem Composer didn", "use Finish restoring again", "use Remove what was copied again", `unexpectedFinish`, `unexpectedRemove`), nor "Finish restoring", "Remove what was copied", "Restore a copy", "Save a copy", "didn’t expect", the restore's lock namespace, the experimental workspace's storage namespace, A5's "Try it as an agent would", `composer-runner`, `local-runner`, `approvedToStore`, `/api/authority` or "block information" |
| Isolation, as built | At the merge: `check-default-artifact` clean of 137 markers (135 at `0f6dd7b`); `check-experimental-deploy`, with and without `--local-artifact`, passes. The merge's experimental and local-only builds against the head's (the same code): the correction's two chunks, `113` and `271`, **byte-identical**; the webpack runtime the same program under one renaming; everything else per-build values. R-1's sentences in chunk `271` of the experimental and local-only builds only, and in no file of the default build |
| Hosted AI | Off: `production-hosted-ai-off` ran on `main` and passed (20.4). The repository's verifier, unmodified: `HOSTED_AI` "off" on `fc49c96c`, the active version, and on the latest upload (`c6f20409`, then `21d5cdd3` after main CI, previews from this branch, not deployed); `/api/models` offers only `scripted`; `/api/propose` is refused (503 "unavailable") before any provider call |
| Authority | Absent: no D1 database; no Worker routes on the zone; `/api/authority` and `/api/authority/health` return 404 |
| Production smoke | **31 of 32** against the live site. The failure is the clean-load test, the known environmental exception: this session's proxy refuses `static.cloudflareinsights.com` (20 refusals), and Chromium also logged its own `/favicon.ico` 404, which the site has never served. The probe shows the same lines as L-2's ([prod-404-probe.txt](recovery-ux-evidence/closure/production/prod-404-probe.txt)) |
| Production rendering | **54 of 54** |
| A6a's default build | A6a's default spec against the live site: **11 of 11** |
| Previews | `c6f20409` and `21d5cdd3`, from pushing `e843901` and `19bd31c` to the implementation branch, were not deployed |

**The correction was not exercised through production**, and it is not present there: it is experimental only. Its
acceptance rests on the independent review, the failing-first and passing tests, the negative controls, the regression
evidence and artifact isolation.

### 20.6 Every CI run, candidate to `main`

Each row was read from the run's own `test` log ([closure/ci/ci-history.txt](recovery-ux-evidence/closure/ci/ci-history.txt)).
CI runs on `main` and on pull requests. The pull request was opened at `95494f3`, and the commits before it were pushed
without one, so they had no run.

| Run | Attempt | Head | What the head is | Result: Composer units; experimental browser tests; strip / Overview |
|---|---|---|---|---|
| 50634464804 | 1 | `95494f3` | **the accepted head**; the only pull-request run | passed; 2,399; 1,117 (5 skipped); 1.0233 / **1.7270** |
| 50677108627 | 1 | `697aa66` | **`main`, the merge** | passed; 2,399; 1,117 (5 skipped); 1.0254 / 1.6909 |

On both rows `protocol-p0` passed with "baseline unchanged" and Workers Builds passed. `production-hosted-ai-off` was
skipped on the pull-request run (it runs only on `main`) and is not a pass there; it ran on `main` and passed. No run
was repeated.

**The Overview watch.** One reading was above the 1.40 to 1.70 watch range and below the 2.1 limit: **1.7270 at
`95494f3`, the accepted head.** It was not reported before: the pull request's description and this record did not
give the performance strip at the time (20.10). It is recorded here as an excursion. `main` measured 1.6909. The watch
and the limits are unchanged; nothing was recalibrated and no run was repeated for it.

### 20.7 Final dispositions

| Finding | Disposition |
|---|---|
| The correction (`4e5eeb3`), with F4 (`1663f13`) | **Accepted** by the independent review. **The required pre-Pilot recovery UX obligation**, the final A6.3b review's R-1 (A6-DECISIONS section 17), **is satisfied**: an unexpected exception during Finish restoring or Remove what was copied is presented by the F-3 pattern, with the busy state cleared, the recovery controls available and focus on the control to press, at both design systems and both A2UI versions |
| **RU-RL-1**: Check again, and the sweep after a returned outcome, are not guarded (review section 9.2) | **A required pre-Pilot correction**, at the owner's direction. Not corrected here. The review's measured findings, at the head, identically at Astryx and shadcn/ui and at A2UI 0.9.1 and 1.0 (its P4, 16 tests): **Check again** under every Web Locks request rejecting shows "Checking…" with `aria-busy="true"` still after 5 seconds, no alert, a page error and an unhandled rejection; focus stays on Check again; it needs no timing, the same single condition as R-1's own cases. **Finish restoring after a returned refusal**, with its sweep's lock request then rejecting: "Restoring “Pilot copy”…" with `aria-busy="true"` still after 5 seconds, the refusal never said, focus on the page body, a page error. **Remove what was copied after a successful removal**, with its sweep's lock request then rejecting (two unfinished restores): nothing said, the removed restore's row still shown, focus on the page body, a page error. **Projects' first showing** under every Web Locks request rejecting: no rows, nothing said, two page errors. In all four the data and recovery rules hold, nothing is removed that was not confirmed, and the way out stays on screen. The two after a returned outcome need the fault to begin in the short interval between the action's return and its sweep; Check again does not |
| **RU-RL-1a**: the one-frame focus move after a returned refusal of Finish restoring (review section 9.3) | **A required pre-Pilot correction**, at the owner's direction, as an accessibility item (A6.3b's R27 and N28; P-7, WCAG 2.4.3). Not corrected here. The review's measurement, with a real refusal and no injected fault, focus read 300 ms after the busy line clears: **at the head, focus left on the page body after 22 of 1,300 presses of Enter (1.7%)**; **at `main` `0f6dd7b`, 5 of 400 (1.2%)**; with E-6's first order on this path (its M10), 9 of 400; **by click, none of 3,800**. On the corrected exception path as committed, **0 of 2,600** presses (1,300 by Enter, 1,300 by click); with E-6's first order there (M10), 14 of 400 by Enter. It is inherited (A6.3b's lines, unchanged since `a335bb9`); it needs no fault, only a returned refusal, the keyboard and the losing side of a race of a few percent; the designer loses their place, not their work |
| **RO-4**, the V6a R3 intermittent failure (review section 7.4, its G-1) | **Recorded as a distinct, unresolved pre-Pilot reliability observation**, alongside RO-1 to RO-3, **separate from the original six-item reliability checkpoint** and not one of its items. `e2e/composer-v6a.spec.ts:611`, "R3: Edit's scroll region is named for its screen", in the A2UI 0.9.1 project, failed once in the review's complete experimental run at the head: after the viewport was narrowed to 320 px, `getByTestId('bw-stage').getByRole('region', { name: /Invite a teammate/ })` was not found within 5 seconds. It uses no recovery control; its spec, the journeys' sources and helpers are the same blobs at `0f6dd7b` and `95494f3`. Repeated under the suite's two workers: **117 of 117 at the head's artifact and 117 of 117 at `main`'s**, the test itself 63 of 63 at each. It passed in exact-head CI, in main CI, and in this increment's own complete run; the review found no earlier record of it failing. One failure in 64 runs at the head, none in 63 at `main`'s artifact. Cause not established; not attributed to the browser, the environment or the application. Any investigation is separately authorized |
| **Optional test hardening**: the surviving mutation-coverage observations (review sections 6.4, 6.6, 7.3) | **Retained as optional test hardening**, at the owner's direction. Not implemented. The two mutants of the review's twelve that the candidate's spec does not catch: **M12 (T-1)**, a `catch` that runs Finish restoring again by itself, 28 of 28 passing (every fault in the spec persists, so a second call fails as the first did); **M10 (T-2)**, E-6's first focus order, 28 of 28 and 168 of 168 repeated (only repeated presses show the race). Retained beside them as the review wrote them: **T-3** (the focus assertion runs before the two-frame move has settled; with a wrong target, F3 passed once in four), **T-4** ("by keyboard alone" puts focus on the button by script; the Tab order is not exercised), **T-5** (the candidate's negative controls ran in one A2UI project) |
| I-1 (the next step beside the alert, outside `role="alert"`, F-3's markup), I-2 (What arrived not opening by itself when the exception follows the listing), I-3 (`removeCopied` answering "removed" with keys left when listing the stored keys throws, in the unit probe only) | Recorded as the review's inherited observations, as it wrote them. Not authorized, not implemented. I-3 is for whoever next opens `restore.ts` |
| P-1 (the test corrections and the correction committed three seconds apart), P-2 (E-6's first-run evidence from the session's transcript) | Recorded as the review wrote them: disclosed in the record (E-3, E-4, E-6) and established by the review's own runs |
| **The automatic post-merge review** (20.10) | **Recorded for the owner, beside RU-RL-1a.** Not one of the accepted reviews; not authorized, not implemented; no reply posted |
| **The performance excursion** (20.6) | **Recorded**: Overview 1.7270 at `95494f3`, above the 1.40 to 1.70 watch range and below the 2.1 limit, not reported before. Nothing recalibrated or rerun |
| Retained | RU-RL-2 to RU-RL-4 as written (section 5); every limitation, obligation and deferral of 20.9 |

**Corrections to sections 16 and 18, by addition.** Section 16 says of RU-RL-1 "confirmed in source, not exercised"
and of RU-RL-1a "not observed failing". Both were true of what this increment ran, and both are superseded by the
review's measurements above: **RU-RL-1 is exercised, and RU-RL-1a is observed failing, at the head and at `main`**.
Section 16 also stated RU-RL-1 as one item; it has two parts that differ in reach: Check again needs no timing, the
sweep after a returned outcome does. Section 18's RU-AC-11 row is completed by 20.4 and 20.6.

The accepted architecture is not widened, no storage, lock or recovery rule is changed, and no accepted decision is
reopened.

### 20.8 Recovery UX is closed

- **The correction is merged and formally closed:** merged at `697aa66`, its tree the accepted head's, and verified on
  `main` (run 50677108627, attempt 1, every job passing) and in production.
- **The required pre-Pilot recovery UX obligation (the final A6.3b review's R-1) is satisfied.**
- **RU-RL-1 and RU-RL-1a are required pre-Pilot corrections**, not begun; each needs its own authorization.
- **It is experimental only.** It is in no artifact production serves, and nothing was activated.
- The next roadmap increment has not begun.

### 20.9 Carried, and every deferral, unchanged

Nothing below was decided, implemented, dropped or rescheduled by the closure, except where 20.7 records the owner's
dispositions.

- **RU-RL-1 and RU-RL-1a, required pre-Pilot corrections** (20.7). RU-RL-2 to RU-RL-4 as written.
- **RO-1, RO-2, RO-3 and RO-4**, unresolved pre-Pilot reliability observations, separate from the checkpoint. RO-2
  is recurring and requires targeted investigation. Any investigation, and whether any joins the checkpoint, is
  separately authorized.
- **The mutation-script concern** (L-2.md 21.7), for the pre-Pilot reliability assessment.
- **The pre-Pilot A reliability checkpoint**, recorded, not authorized, with its **six** items, unchanged:
  1. CI failure-artifact collection, with screenshots and traces retained;
  2. the intermittent Sample Agents presentation at A2UI 1.0;
  3. the inherited disclosure test race;
  4. the unexplained stage-height failure;
  5. the two optional F-1 mutation-coverage gaps (A6.2's);
  6. the block-bench dry-run timeout on `main`.
- **Optional test hardening**: T-1 to T-5 of the review (20.7). L-2's final review's O-1 deferred.
- **I4**, **the typed-input assessment**, **the catalog assessment**, **A7**, and **A8's obligations**: real-device
  and assistive-technology evidence, R28 and N29 among them, not executed; no screen reader has been run (RU-RL-4).
- **L-2's RL-1 to RL-5**, RL-1's residual window among them; **L-1 and L-3 to L-8**; A6.3-D2's, D5's and D12's
  limitations; the unsigned-file limitation; **the one-showing recovery visibility limitation**, accepted for Pilot and
  not revisited; U-1 and U-2 and every optional wording refinement not made; A6.3b's O-1 to O-7 and T-1, T-2 deferred;
  the review's I-1 to I-3.
- **The existing performance thresholds and watches:** strip limit 1.35; Overview limit 2.1 with its 1.40 to 1.70
  watch range; L-2's excursions and this one recorded; nothing recalibrated.
- Activation, hosted AI, authority provisioning, package publication and paid inference: not authorized.

### 20.10 Discrepancies, errors and decisions

- **Production served the merge while main CI was running.** The existing integration deploys on push to `main`,
  independently of CI, as at every earlier closure. What it deployed is the merged default build, unchanged in content,
  with the correction absent (20.5). Main CI then passed. Nothing was deployed by hand.
- **The production version changed** from `40cab3b9` to `fc49c96c`, through the existing integration, as the merge's
  build. Its content equals the merged default build apart from per-build values, 26 of its 29 served files are
  byte-identical to `40cab3b9`'s, and its configuration is identical.
- **An Overview reading above the watch range, not reported before** (my omission). At `95494f3` (run 50634464804, the
  accepted head) 1.7270, below the 2.1 limit. Neither the pull request's description nor this record gave the
  performance strip at the time, the same omission L-2's closure recorded; it is recorded here as an excursion.
  Nothing was recalibrated or rerun.
- **The automatic post-merge review.** Eight minutes after the merge, GitHub's Copilot reviewer, started automatically
  (run 50677104987, "Running Copilot Code Review", on `95494f3`), posted a review on #198 (20:47:56Z, "COMMENTED").
  It was not requested and is not one of the accepted reviews. Its one comment, on `projects-home.tsx` line 194 (the
  new focus move): if the designer moves to another enabled control while the recovery call or the sweep is still
  pending, the move can take focus back to the retry button, because `focusLater` notices only interactions after it
  is asked (`focus-later.ts`), and it suggests capturing the interaction state before the action starts. **Read
  against the source, the mechanism holds:** `focusLater` records the focused element when the move is asked for and
  goes ahead if focus is still there, so a control reached during the pending call reads as the starting point; the
  module's own `mark()` and `actedSince()` serve that case and the new path does not use them. A6.3b's existing path
  after a returned outcome has the same property. **It was not exercised** here, and the independent review's record reports no case that moves focus while the
  action is pending. It is recorded for the owner beside RU-RL-1a, which concerns the
  same focus moves; it is not corrected, as no further correction is authorized, and no reply was posted
  ([closure/post-merge/automatic-review.txt](recovery-ux-evidence/closure/post-merge/automatic-review.txt)).
- **The Cloudflare account id, in a summary I truncated.** The first reading of the Workers Build's check-run summary
  cut it at 300 characters, leaving part of the account id in a dashboard link that the redaction (whole id only) did
  not match. It was found before anything was committed; the file was read again with the dashboard links removed,
  and no file of this evidence holds the id or that part of it. Separately, the same search found the id in three
  committed files of A6.3a's evidence (`a6-3a-evidence/ci/check-runs.json`, `corrections/ci/check-runs-457407c.json`,
  `r1/ci/check-runs-5575b61.json`, from 17 and 18 December), already on `main`. They are preserved records and are
  not changed here; **whether to redact them is the owner's decision.**
- **Two tooling errors of mine, before their output was committed.** `premerge.sh` first checked the governing records
  for addition by comparing their first lines, which a section inserted mid-file (roadmap 7.47) fails; it now checks
  that no line was removed, and the committed output is the corrected one. `compare-artifacts.py` was first called
  without its label argument, and failed; it was called again with it.
- **The hosted-AI verifier's network.** Run unmodified with `NODE_USE_ENV_PROXY=1` and a placeholder token the proxy
  replaces, as at L-2's closure.
- **The favicon 404.** As at earlier closures, the clean-load smoke test logged Chromium's own `/favicon.ico` 404
  beside the beacon refusal. Not new.
- **Names.** "R-1" is A6.3a's supplemental correction, A6.3b's final review's recovery finding (this increment's
  obligation), and L-2's first required revision. The review's mutants are M0 to M12; this increment's negative controls
  are NC-1 to NC-6 and MU-1, MU-2. The review's T-1 to T-5 are not A6.3b's T-1 and T-2.
- **The status line above section 1 is edited in place** to say that the increment is closed, as L-2's and A6.3b's
  were at their closures. The header table and sections 1 to 19 are otherwise unchanged.
- **Redaction.** The Cloudflare account id is replaced with `<account>` wherever it would appear in the committed copy;
  the Workers Build summary is kept without its dashboard links.
- **Not verified:** the correction in production (it is not there); Firefox, Safari, real iOS and VoiceOver; any
  screen reader. Chromium only.
- **Decision:** the closure records follow L-2's pattern: documentation-only commits on the implementation branch after
  the merge, with no new pull request:
  - `e843901` preserves the review, unedited;
  - `19bd31c` commits the closure readings gathered while main CI ran;
  - the closure commit records the rest.

**Next:** the next roadmap increment requires its own authorization; nothing in it has started. Before Pilot,
RU-RL-1 and RU-RL-1a (required corrections), the reliability checkpoint's six items, RO-2's targeted investigation,
RO-1, RO-3 and RO-4, the mutation-script concern, I4, the typed-input assessment and the catalog assessment each need
their own authorization, and A8's real-device verification remains. No experimental activation, hosted AI, authority
provisioning, package publication or paid inference.
