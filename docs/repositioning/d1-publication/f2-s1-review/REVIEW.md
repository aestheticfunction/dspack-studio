# S1 on PR #188: targeted independent acceptance

**Verdict: ACCEPT `f2f25322044a53c726779d3a05da91364228b4c5`.** S1 is closed. I found no blocking finding and no
material discrepancy in the record's claims about the correction.

This review is limited to the changes since the head I accepted, `d736c066`, in `../f2-composer-acceptance-review/`
(`3c72efa`). It is read-only: nothing was modified, merged or deployed, and A3 was not started.

## Identities

| Item | Value | How verified |
|---|---|---|
| Revised head | `f2f25322044a53c726779d3a05da91364228b4c5`; PR open, draft, not merged | `git ls-remote` of `refs/pull/188/head` and `gh api`, at the start and the end |
| Accepted head | `d736c066b34a724f1308aee81e3654f8c800bb14` | Five commits since: `6c421f1`, `a9669bc`, `8442ee8`, `762f387`, `f2f2532` |
| Exact-head CI | Run 49044558093: success, first attempt; `protocol-p0` and `test` success; `production-hosted-ai-off` skipped | `gh api`; the `test` job log was read (`evidence/out/ci-extract.txt`) |
| Preserved review | `f2-composer-acceptance-review/` at the head: all 131 files byte-identical to `3c72efa` | Blob comparison of every file |

Environment: Linux, Node v22.23.5, pnpm 10.25.0, Playwright 1.61.1, container Chromium 158. Two clean worktrees with
frozen installs: the revised head and the accepted head, each with its default and experimental builds.

Methods reused from my F2 review (gstack `design-review`, `qa`, `gate-integrity`; pstack `blast-radius` and its proof
rules; tstack's proof rules). The skill texts were not fetched again.

## 1. Production change

Against `d736c06`, only two production lines changed, both in `packages/shadcn-renderers`:

- `AlertDialogRender.tsx`: `flex justify-end gap-2 pt-2` becomes `flex flex-wrap justify-end gap-2 pt-2`.
- `DialogRender.tsx`: `flex justify-end gap-2` becomes `flex flex-wrap justify-end gap-2`.

Everything else outside `docs/` is tests: `e2e/support/fit.ts` (new) and five specs. The class is present in the
built stylesheet.

## 2. The correction at 390 and 360 px

My own probe (`evidence/scripts/q1-s1.spec.ts.txt`) does not use the author's `fit.ts`. It keeps every shipped
shadcn/ui example as a screen in Build and measures, at first sight, against every horizontally clipping ancestor:

- every line box of text;
- every button;
- every button's ring (2 px after a 2 px gap).

Full table: `evidence/out/q1-summary.txt`.

| Project deletion | Accepted `d736c06` | Revised `f2f2532` |
|---|---|---|
| Build Edit 390: overflow / text lines cut / buttons cut / rings cut | 87 / 7 / 3 / 3 | **0 / 0 / 0 / 0** |
| Build Edit 360 | 117 / 7 / 3 / 3 | **0 / 0 / 0 / 0** |
| Walk through 390 and 360, at rest | 87 and 117 overflow, 7 lines cut | **0, nothing cut** |
| Walk through, Tab: Keep project, then the confirm, each ring | whole only after the frame scrolls | **whole, frame never scrolls** |
| Dialog width at 390 / 360 | 382.9 / 382.9 | 286 / 256.1 |

- **The page:** it never scrolls sideways.
- **Other examples:** account deletion at 360 px goes from 5 px overflow to 0. Every other example's figures are
  identical before and after.
- **Order detail at 360 px:** one line and two buttons are cut, identically on both heads. This is inherited and not
  S1's.
- **Default build Preview at 390 px:** project deletion overflow goes from 105 to 0
  (`evidence/out/d3-compare.txt`).
- **Pictures:** `evidence/screens/q1-revised-edit-delete-project-confirmation-{390,360}.png` and
  `q1-revised-walk-{390,360}-confirm-focused.png`. The actions stack right-aligned, Keep project above the confirm,
  and the focused confirm's ring is whole.

## 3. Test integrity

- **Failing first, reproduced** (`evidence/out/failing-first.txt`). I copied the revised head's S1 tests onto the
  accepted head's builds:
  - **Default build:** 5 failed. The 768 and 1440 px tests pass as controls.
  - **Experimental build:** 4 failed and 2 skipped by design (Build draws 0.9.1).

  The record says "4 failed, 2 passed" for the default build before one test was split in two. Seven tests, five
  failing, is consistent with that.
- **What fails:** the Build failures come from the cut lists (for example, "Deleting a project removes…" cut by
  90.7 px), not from the overflow bound.
- **The 360 px allowance:** the allowance is on `overflow` only (23 px, below the card's 24 px padding). The cut and
  ring lists stay strict (`toEqual([])`) at every width, and they detect the real defect. The allowance therefore
  cannot hide clipped words, buttons or rings. It admits only the card's own padding and border. At 390 px the bound
  stays at 1 px. My probe measured 0 px in Edit at 360; CI's 3 px is a font difference.
- **Re-pointed tests:** each still asserts what it did, on a surface that is still genuinely wide. The fixtures are
  `ex.expense-report-form`, `ex.order-detail-summary`, and relabelled copies of project deletion and the invitation
  dialog.
  - **Containment guard:** it now checks project deletion as a surface that fits, which is stricter.
  - **The 320 px precondition:** inverted from "wider than the content box" to "fits it". That follows the intended
    behaviour; the containment checks after it are unchanged.
  - **No skips:** none were added.
- **On the revised head:** the affected specs pass. Default build (F2 buttons, canvas containment, layer order): 56
  passed. Experimental build (F2 experimental, V6a, V5 journeys): 63 passed, 2 skipped. Renderer unit tests: 107.
  Default-artifact check: clean (`evidence/out/targeted-suites.txt`).

## 4. Desktop, keyboard, semantics, shared renderer

I reran my F2 review's probe D3 unchanged on the revised default build and compared it with the accepted head's
evidence (`evidence/out/d3-compare.txt`).

- **At 1440 px:** every shipped and realistic confirmation and dialog has identical button geometry and paint, in
  light and dark.
- **Extreme labels at 1440 px:** the only change is my extreme-label fixture. Its Cancel used to sit 292 px off the
  panel's left edge, unreachable. It now stacks in view. That is an improvement to the inherited I2 limit. At 390 px
  that fixture still overflows by 234 px; I2 remains deferred.
- **Semantics:** the dispatch results of my probe are identical to the accepted head's for all five surfaces. That
  covers what Space and a pointer send, the Tab order, Escape, and the invitation dialog closing with focus returned.
- **Walk through:** Enter on Keep project leaves the walk on step 1. Enter on the confirm advances it to step 2.
- **Exhibits site, which shares the renderer:** the author's measurements and pictures show its dialog stacking at
  390 px with nothing cut, and 1440 px unchanged. CI's web suite passed (109, 4 skipped). I did not rebuild it.

## 5. Performance

No reason to doubt the author's attribution, so I did not repeat it (`evidence/out/performance-attribution.txt`).

- **What is measured:** the journey is Astryx, which never draws the two shadcn/ui footers.
- **Variance at the same code:** run 49041575432 at `762f387` already contains the fix and gave an Overview ratio of
  1.55. The exact head, whose only further change is one test file, gave 1.74.
- **One correction to the PR body:** it says the ratio was "1.44" on `d736c06`. That was the author's local figure;
  CI on `d736c06` gave 1.67.
- **Watch item:** 1.74 is above the 1.40 to 1.70 watch range and within the 2.1 limit. It continues a drift that was
  already on `main` (1.70). It is not S1's and not a merge condition.

## 6. Findings

- **Blocking:** none.
- **Nits, not conditions:**
  1. The PR body's "1.44 on `d736c06`" should read 1.67 (CI).
  2. The 360 px allowance is the right shape. A tighter bound (say 8 px, the measured Preview figure) would also
     pass, but the cut lists are what guarantee the result.

Deferred as agreed: Edit cannot pan its artboard (I1), extreme single labels (I2), and Safari, iOS and VoiceOver (A8).

## Limits and my own slip

- Chromium on Linux only; no real device or screen reader.
- I did not rebuild the exhibits site or rerun the full suites.
- My probe's first run hung: after the 390 px walk advanced to step 2, the 360 px walk resumed on step 2, which has no
  "Keep project". I stopped it and split the probe so each walk starts in a fresh project. The rerun overwrote the first run's log, so only the passing run's log is kept.

## Evidence

`evidence/out/` holds the summaries named above, `evidence/out/probe/` the raw probe data, `evidence/out/logs/` the run
logs, `evidence/scripts/` the probe and wrapper configs as `.txt`, and `evidence/screens/` seven pictures.
`evidence/SHA256SUMS` covers every file under `evidence/` except itself. Scratch paths are shortened to `<scratch>`.
