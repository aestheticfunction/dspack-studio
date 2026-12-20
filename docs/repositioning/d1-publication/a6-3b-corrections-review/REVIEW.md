# A6.3b corrections F-1 to F-3 — targeted independent acceptance review

| | |
|---|---|
| Reviewed | Draft pull request #196 of `aestheticfunction/dspack-studio`, branch `claude/eloquent-einstein-lctngn` |
| Exact commit | `14d14c3293a0840213657921256ab9eaf4e8df95` |
| Base | `main` at `e2ecfde444dac1baed658836c1b78b8d59c0d600` (also the merge base) |
| Earlier review | [../a6-3b-review/REVIEW.md](../a6-3b-review/REVIEW.md), commit `756311c0bd20b5d152843671688c9416de5ba794`, of `6c9f2fe7a9ef3bcce8a268b22b5740a54fda3852`: TARGETED REVISIONS REQUIRED |
| Authorization | `A6-DECISIONS.md` section 16: F-1, F-2 and F-3 only |
| Candidate's record | `A6.3b.md` section 22; `a6-3b-evidence/corrections/` |

## Verdict

**ACCEPT — ready for product-owner merge authorization.**

The three authorized corrections do what the owner authorized and nothing else. No material finding remains.

- **F-1 is closed.** Save a copy now reads the promotions record through the same function as the approval gate.
  In 36 record states I tried, it stops exactly when the real approval cannot know the block information.
- **F-2 is closed.** Tests now pin every qualification and note before the download, including the blocked state and
  its screens-and-journeys file. The mutant that survived every test at `6c9f2fe` is now caught.
- **F-3 is closed.** A restore that throws now ends with an alert and advice, a status line that is not busy, and a
  usable Restore a copy button. The handler removes nothing itself; the sweep's existing rules decide what stays.

Two things the candidate disclosed and did not change are classified here, as asked:

- **Exceptions inside Finish restoring and Remove what was copied are not presented** (section 6). This is **not
  material and can safely be deferred**: nothing is removed or changed, the row and both actions stay on screen, and
  the same action succeeds when pressed again. It should be recorded as an open item.
- **The confirmation after the screens-and-journeys file downloads** says "Saved a copy of …" (section 7). This is a
  wording improvement, not a disclosure defect: everything is said before the press.

Merging remains the owner's decision. Nothing here authorizes a merge, a deployment or an activation.

How to read the evidence words: **[run]** means I ran it for this review; **[read]** means I read it in the source,
the candidate's evidence or a log. Outputs are under `outputs/`; my scripts and probes are under `probes/`.

## 1. What changed since `6c9f2fe`

Five commits **[read]**, `outputs/identity/preservation.txt`:

| Commit | What |
|---|---|
| `6c1428f` | The first review preserved, documents only |
| `aa999a7` | The authorization and the plan, documents only |
| `178430a` | The tests, with no source change |
| `58888a5` | The corrections |
| `14d14c3` | The record and evidence, documents only |

Outside `docs/`, seven paths changed, 742 lines added and 8 removed:

- **Source, four files, 46 lines added:** `portability/save-copy.ts` (F-1), `shell/projects-home.tsx` (F-3),
  `portability/words.ts` (F-3's sentences; the stop's type), `scripts/check-default-artifact.mjs` (one marker).
- **Tests, three files:** `portability/a6-3b-corrections.test.ts` (23 tests), `e2e/composer-a6-3b-corrections.spec.ts`
  (15 tests, run at both A2UI versions), and the spec's name added twice to the experimental Playwright configuration.
  Removing that name gives the earlier configuration back exactly.

Nothing changed under `apps/composer/app/`, `packages/`, `apps/authority/`, `.github/`, the lockfile or any package
manifest. A6.2's saver, `restore.ts`, `locks.ts`, the whole `workspace/` directory (the gate and `promotionsRead`
among it), the Save a copy dialog and the recovery rows are byte-identical to `6c9f2fe`.

## 2. F-1: RD-5 across saving and restoring

**The correction [read].** `prepareOnce` asks `promotionsRead`, the function the gate and the protected writers
use. Where it answers "expected-missing", A6.2's saver is handed a record that cannot be read, so its existing
`promotions-unreadable` stop applies. No second policy exists: one function decides.

**What I ran.**

- **The first review's reproduction, now corrected [run]** (`outputs/unit/unit-probe-notes.txt`, section F). A project
  made through the product's own writers, saved, restored, its promotions record removed:
  - the gate holds the block-made draft, as before;
  - Save a copy is **blocked**, with `promotions-unreadable: expected-missing`;
  - preparing writes nothing to storage;
  - the only file offered has no `compositions` member and does not mention the composition or `promotedFrom`;
  - restored, that file gives a project with no compositions, so nothing can be approved through it.
- **Every state [run]** (section H). Six states of the promotions record against five of the restore record for a
  restored project, and six for a project made here: 36 in all. I compared Save a copy with the **real approval**
  rather than with `promotionsRead` itself. In 22 states the approval cannot know the block information, and Save a
  copy is blocked in all 22. In the other 14 it is ready with no stop. Wherever a ready copy was offered and the gate
  held the draft for its block items, the copy carried `promotedFrom`.
- **Legitimate projects are not held [run].** A project made here with no promotions record still saves (A6.3-D6). A
  restored project with its record saves and the promotion travels. A restored project missing only its optional
  conversions record saves. A restore always writes the promotions record, even for a file with no compositions, so no
  ordinary restored project meets the stop.
- **In the page [run]** (`outputs/browser/browser-r2-notes.txt`, A), identical at A2UI 0.9.1 and 1.0:
  - blocked from the card and from the chip; no Save button; the alert has `role="alert"`;
  - by keyboard the order is Technical details, Cancel, Save screens and journeys only;
  - no horizontal overflow at 320 pixels (`outputs/screens/r2-save-blocked-320.png`);
  - nothing downloads and nothing is written until the fallback is chosen;
  - the record put back, Save a copy is ready again and the promotion travels.
- **A record lost while the dialog is open and ready [run].** Pressing Save downloads nothing; the dialog says the
  project changed and shows the blocked state (A6.3-D8). The promotions and restore records are both among D8's inputs.
- **No other way out [read].** Duplicate copies screens, journeys and vocabulary, never composition records, so it
  cannot carry an unheld draft. The older Export remains only for agent projects and writes no compositions.

**Unchanged and outside this round.** A restored project that has lost **both** its promotions record and its
restore record reads as a project made here, in the gate and in Save a copy alike (section H, "promotions=missing
restore=missing"). That is the first review's O-4, deferred by the owner. The correction neither widens nor narrows
it; the two paths still agree.

## 3. F-2: every qualification before the download

F-2 was a test gap, and the correction is tests only **[read]**; the dialog and its sentences are unchanged.

- **What exists to disclose [read].** The saver has two qualifications (conversions not included; history incomplete)
  and three kinds of note (identical duplicate; leftover draft copy; provenance without a composition, for promotions
  and for conversions).
- **What the tests now pin [read, run].** C7: the prepared copy carries exactly the saver's notes and qualifications.
  C8, in the page for both design systems and both A2UI versions: each of the two qualifications and the four note
  sentences is visible in "Before you save", a note region placed before the Save button, with nothing downloaded
  before the press, and the file is as they say. C2: the blocked state's alert, "Nothing was downloaded…", and the
  fallback's "This file will have no compositions at all…" are visible before anything downloads.
- **Do the tests bite [run]?**
  - S05, which survived every test at `6c9f2fe`, and S04 are both caught by C7 (`outputs/mutation/unit-campaign.txt`).
  - Rebuilt into the page, each of these fails the test meant to see it, at the assertion that names it
    (`outputs/mutation/page-summary.txt`): no qualification shown (D2); the note region's role removed (D7); the
    fallback's disclosure removed (D4); "Nothing was downloaded" removed (D5).
- **One small remainder.** An identical duplicate in the drafts record is not exercised in the page; it uses the same
  sentence and the same code path as the versions case that is.

## 4. F-3: an unexpected exception during a restore

**The correction [read].** A `catch` around `restoreCopy` alone: clear the status line, show the alert
"The restore stopped because of a problem Composer didn’t expect. The file you chose is not affected." with
"Check your projects below. If the project isn’t there and no unfinished restore is shown, choose the file again.",
then run the existing sweep. It calls no recovery action and removes nothing.

**Is it understandable?** Yes. It says what happened, that the file is safe, and what to do in each of the three
states the designer can then be in (project listed; unfinished restore shown; neither).

**Does it compromise recovery or data [run]?** No.

- **An exception at every awaited point** (`outputs/unit/unit-probe-notes.txt`, section I). I injected a rejection at
  each call of each dependency of `restoreCopy` in turn, then ran the sweep the handler runs: 14 exceptions. In every
  one, no key or list entry of another project changed. A restore that had reached "staged" kept every key and was
  offered as "did not finish". A restore already listed kept all its content. Only a restore that never reached
  "staged" and was never listed was removed, by the sweep, under its lock.
- **In the page, with the fault still present while the handler's own sweep runs** (`browser-r2-notes.txt`, B), three
  faults, both A2UI versions:

  | Fault | Alert and advice | Status line | Row | Storage |
  |---|---|---|---|---|
  | Digest rejects | shown | not busy | none | unchanged |
  | Registry lock rejects | shown | not busy | "did not finish" | every copied key kept, not listed |
  | The restore's own lock rejects | shown | not busy | none | unchanged |

  In each, Restore a copy was usable, focus stayed on it, no page error was raised, and there was no overflow at 320
  pixels. After a reload without the fault, Finish restoring listed the staged restore, and in the other two cases the
  same file restored.
- **Do the tests bite [run]?** Rebuilt into the page: a handler that leaves the status busy (P2), one that skips the
  sweep (P4), and a sentence without "The file you chose is not affected" (W1) each fail C9 to C11 at the assertion
  that names them. The candidate's own control, a handler that deletes what was written, fails C10 **[read]**.
- **One survivor.** A handler whose sweep does not read the project list again (P6) passes every test. It matters
  only if the project was listed before the exception, which in a browser needs the settling timer to fail. The unit
  test C12 covers the data rule for that case. Optional.

## 5. Test integrity

- **Failing first [run].** `178430a` changes no source: outside `docs/` it adds the two test files and the
  configuration entry, and the committed tests are identical at the head.
  - Unit, at `178430a`: **4 failed, 19 passed**, the four being F-1's (`outputs/unit/failing-first-unit-at-178430a.txt`).
  - Browser, against an artifact I built from `178430a`: **16 failed, 14 passed** of 30. The 16 are C2 (4) and C9 to
    C11 (12); the controls and F-2's tests pass, as they should (`outputs/browser/failing-first-browser-at-178430a.txt`).
  - F-2's tests pass on the uncorrected code by design; they are shown to bite by mutation, above.
- **Passing at the head [run].** `pnpm test` exits 0: Composer 2,300 tests in 117 files, every other package as in CI.
  The A6.3b, A6a-experimental and A6.3a browser specs: see section 8.
- **My negative controls [run].** 13 unit mutants of the corrected lines and of `promotionsRead`: 11 caught, 2
  survived. Four rebuilt artifacts carrying nine page-level changes: 8 caught, each at the assertion that names it,
  and 1 survived (P6, above).
  - Survivor K10: `promotionsRead` treating an unreadable restore record as "no restore". The product does the right
    thing (section H shows those states held), but no test pins it. It is in `runtime.ts`, which this round did not
    change. Optional.
  - Survivor W1 at unit level is caught in the page.
- **The candidate's controls [read].** Nine, each recorded with its diff, build and run, and each file restored to its
  committed hash. The summaries match the outputs.
- **Nothing weakened [read].** No existing test, helper, threshold or timeout was changed. The fault injection is in
  the page's own browser objects, not in Composer's code.

## 6. Finish restoring and Remove what was copied: the remaining error handling

**What it is [read].** `act` (Finish restoring) and `confirmRemove` (Remove what was copied) in `projects-home.tsx`
still run in `try … finally` with no `catch`, the pattern F-3 corrected for Restore a copy. This code is unchanged
since `6c9f2fe`. The first review's F-3 named `onRestoreFile` only and did not identify these two; the candidate
found them, left them alone as outside its authorization, and recorded them for the owner (section 22.11).

**What actually happens [run]** (`unit-probe-notes.txt` J; `browser-r2-notes.txt` C; identical at both A2UI versions).

| | Finish restoring throws | Remove what was copied throws |
|---|---|---|
| Storage | Nothing removed. Nothing changed, unless the list entry had already been added; then the project is listed with all its content and the next sweep only drops the journal | Nothing removed, nothing changed. The only exception path is before the first removal |
| What is said | Status line stays "Restoring “Pilot copy”…" with `aria-busy="true"`; still so after 15 seconds; no alert | The confirmation closes; nothing is said; no alert |
| The row | Still shown, with its sentence and both actions enabled | Still shown, with both actions enabled |
| Focus | Fell to the page body in two of three faults | Fell to the page body |
| Other controls | Restore a copy usable | Restore a copy usable |
| Recovery | The same button pressed again, with no reload, listed the project; every copied key had the text it had | The same action chosen again removed what was copied; nothing else changed |
| Locks | None left held | None left held |

Storage failures do **not** take this path: reading or removing that throws is answered as a refusal or as
"removed, something left", with its sentence (section J, eight cases). Reaching the exception needs the browser's Web
Locks or Web Crypto call itself to reject, or the clock or timer to fail. I could produce it only by injection.

**Against the accepted recovery contract.**

| Rule | Held? |
|---|---|
| Preserve on uncertainty; an exception never authorizes cleanup (A6.3-D3; section 16) | **Yes.** Nothing is removed |
| Removal only by the designer's confirmed action, inside the lock, for an unlisted id (A6.3-D4, RD-8) | **Yes.** An exception removes nothing |
| No second add; a listed project keeps its content (A6.3-D1, RD-1) | **Yes** |
| Rows derived again on every showing, and the actions stay available (RD-1, RD-2) | **Yes.** The row never leaves, and a reload derives it again |
| The designer is told the outcome | **No, in this case only.** A stale busy line, or silence |

**Classification.** An inherited presentation limitation of the same kind as the first review's F-3, which was not
material. It is **not material to acceptance** and **can safely be deferred**, because the data and recovery rules
hold in full and the way out stays on screen. It is outside the F-1 to F-3 authorization, so the candidate was right
not to change it.

**What makes the deferral safe is recording it.** I recommend the owner record it as an open item, and I suggest
correcting it before Pilot: the change is the size of F-3's, and a status line that says "Restoring…" with
`aria-busy="true"` when nothing is happening is untrue to a screen-reader user. Neither is a condition of this verdict.

## 7. The screens-and-journeys confirmation wording (UX)

**What happens [run].** After the fallback file downloads, the Projects status line and the notice inside the project
both say "Saved a copy of “Pilot copy”.", the sentence used for a full copy (`outputs/screens/r2-after-fallback-download-1280.png`).

**Before the press, everything is said [run]:** the heading and the button both read "Save screens and journeys
only"; the text says "This file will have no compositions at all…"; the file name ends
`-screens-and-journeys.composerproject.json`; nothing has downloaded. So A6.3-D9's separate, disclosed choice and
F-2's "before download" are met. This is not a disclosure defect.

**The consideration.** "A copy" is the product's word for the file that holds compositions. A designer who comes back
later, or who hears only the status line, could believe a full copy exists. They would learn otherwise only on
restoring it, where What arrived lists "15 screens, 1 journey" and does not say that compositions were absent.

**Assessment.** A wording improvement, low risk, not material. A sentence of its own would close it, for example:
"Saved the screens and journeys of “Pilot copy”. Compositions are not in that file." It is the existing wording,
unchanged since `6c9f2fe`; F-1 only lets one more kind of project reach it.

Two smaller wording points in the same blocked state, also existing and unchanged:

- "…not only the one above" refers to a composition named above. For this stop nothing is named above.
- "This project cannot be saved yet" suggests it will become savable. For a lost record the product offers no way to
  make it so; the designer's route is the file the project was restored from.

## 8. Exact-head CI, artifact isolation, production

**CI run 50453912394 [read from the logs]** (`outputs/ci/ci-run-50453912394.txt`): `pull_request` event, attempt 1,
head `14d14c3…`, **success**.

- `test`: every step succeeded; only "Upload report on failure" was skipped. `protocol-p0`: success, "baseline
  unchanged". `production-hosted-ai-off`: skipped, as it runs only on a push to `main`.
- Unit: Composer 2,300 in 117 files; the log names `a6-3b-corrections.test.ts` with 23 tests.
- Browser: web 109 passed and 4 skipped; smoke 131; agent mode 90; **experimental 1,077 passed, 5 skipped of 1,082**;
  local demonstration 69; real local agent 10.
- `check-default-artifact`: 30 files clean of 135 markers. `check-experimental-deploy`: passed.
- **Performance: strip 1.0790 against 1.35; Overview 1.6032 against 2.1**, inside the 1.40 to 1.70 watch range.
- The experimental reporter prints no test names. That the 30 new browser tests passed there is inferred from the
  totals (1,052 before, 1,082 now, none failed), not read by name.

A green run is not, alone, proof of the product; sections 2 to 6 are my own checks.

**The same specs here [run]** (`outputs/browser/browser-regression-head.txt`): 138 of 138 passed, none failed or
retried, with two workers. The A6.3b specs: 77 (the earlier 47 across five files, N7 among them and passing, and the
30 new corrections tests). The A6.3a specs: 56. The A6a experimental spec: 5.

**Artifact isolation [run]** (`outputs/artifacts/`).

- `main`'s default artifact and the head's, built at one path: 30 files each, the same total size, 25 byte-identical.
  The other five are equal once Next's own per-build identifiers are written the same.
- The head's default artifact is clean of the 135 markers and of every one of my 33 words, the new sentence among
  them. The experimental and local-only artifacts carry it.
- Both deployment checks pass at the head.

**Production [run, read-only]** (`outputs/production/`): unchanged. Deployment `cd6501a0-8431-4fcd-8963-ee242cc05d53`
serves version `7907a785-ee86-4d45-9a51-25fceffdb624` at 100%, created 2026-12-18. `HOSTED_AI` is "off"; no D1
database and no durable object binding; `/api/authority` answers 404. The served files hold none of A6.3b's words. The
pull request's preview upload (`c2c0ea30`) is in no deployment.

## 9. Records and what is preserved

- **Checksums [run].** From a clean extract of `14d14c3`: 45 manifests, 44 verifying in full. A6.3b's is 346 of 346,
  the corrections' 94 of 94, the preserved first review's 69 of 69. The one exception is the inherited
  `a6-2-evidence/main-ci-failure`, 27 of 28, as before.
- **The first review [run].** Its directory's tree in the pull request equals `756311c`'s, 70 files.
- **Governing records [run].** `A6.3b.md`'s first 640 lines and `A6-DECISIONS.md`'s first 523 are identical to
  `6c9f2fe`'s; section 22 and section 16 are additions. Every other record under `functional/` is unchanged, except:
  - `ROADMAP.md` gains section 7.42, and section 7.41's status row gains the words "Superseded by section 7.42";
  - `a6-3b-evidence/README.md` gains one index row, and its manifest that row's new hash and the corrections' entries.
- **N7.** Its file is unchanged since the correction `7a14f06`. The accepted disposition stands; I did not revisit it.
- **The one-showing limitation.** `restore.ts` and `locks.ts` are unchanged. Accepted for Pilot; not revisited.
- **Deferred and retained, as recorded.** O-1 to O-7; R28 and N29 under A8, not executed; the six pre-Pilot
  reliability items; L-2; Firefox and Safari not run.
- **Thresholds.** `LIMIT = { strip: 1.35, overview: 2.1 }` is unchanged, and the file that holds it is unchanged.

## 10. Findings

| | Finding | Material | Status |
|---|---|---|---|
| F-1 | Save a copy did not apply RD-5 | was material | **Closed** |
| F-2 | No test pinned the saver's notes before download | no | **Closed** |
| F-3 | A restore that threw left a busy status and no alert | no | **Closed** |
| R-1 | An exception inside Finish restoring or Remove what was copied is not presented | no | Inherited; **defer, and record** (section 6) |
| U-1 | The confirmation after the screens-and-journeys file says "Saved a copy" | no | UX; optional (section 7) |
| U-2 | "…not only the one above" and "…cannot be saved yet" in the blocked state | no | UX; optional (section 7) |
| T-1 | No test pins RD-5 for an unreadable restore record (K10) | no | Test gap; optional |
| T-2 | No test pins that the handler reads the project list again (P6) | no | Test gap; optional |

Carried from the first review and already decided by the owner: O-1 to O-7 deferred; N7 accepted; the one-showing
limitation accepted for Pilot; A8's obligations and the pre-Pilot items open.

**For the owner, with the merge decision:** record R-1 as an open item and say when it is to be corrected. U-1, U-2,
T-1 and T-2 can join the deferred list.

What this review did not establish is in [LIMITATIONS.md](LIMITATIONS.md).
