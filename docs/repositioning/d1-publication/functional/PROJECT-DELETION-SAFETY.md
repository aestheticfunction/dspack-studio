# Project Deletion Safety · IS-RL-10

**In progress.** Sections 1 to 8 were written before any code or test of the increment: the baseline, the reconciliation of IS-RL-10 with the records, the
source and the independent reviews, the decisions, the acceptance criteria, the limitations and the plan. The sections after them record what was done and
observed. The authorization is [A6-DECISIONS.md](A6-DECISIONS.md), section 32.

| | |
|---|---|
| Code baseline | `main` at `b7c2a666817ffbbd9dca0f8e25c46aba9a3b1990` (Inspector Interaction Safety's merge, #200) |
| Closure-record reference | `3cdbcdf301c1ecdf0e6c4f7f654d27f944129650` (its formal closure, with `54c2315` and `9bdd193`), on which this branch starts |
| Independent evidence | [../inspector-safety-review/](../inspector-safety-review/) (section 12) and [../inspector-safety-revisions-review/](../inspector-safety-revisions-review/) (sections 8 and 12), preserved unedited |
| Branch | `claude/zealous-feynman-l46w63` |
| Scope | **The default build's Projects page, which production serves.** One control: a project's Remove |

## 1. Baseline, verified before anything else

| What | Found |
|---|---|
| `3cdbcdf` | Not on `main`. It and its two parents over `main` change paths **under `docs/` only**. This branch was **fast-forwarded from `b7c2a66` to `3cdbcdf`**, the established procedure (INSPECTOR-SAFETY.md, section 1) |
| Checksums, from a clean extract of `3cdbcdf` ([identity/manifests-at-the-start.txt](project-deletion-safety-evidence/identity/manifests-at-the-start.txt)) | 67 manifests, 66 in full; the 67th is the inherited `a6-2-evidence/main-ci-failure/SHA256SUMS` at 27 of 28 (A6-DECISIONS 11.3) |
| Production, GET only, 01:13 UTC on 24 December ([production/before.txt](project-deletion-safety-evidence/production/before.txt)) | Deployment `7af27b50`, version `e8270b08` at 100%, as the closure recorded; `HOSTED_AI` "off"; `/api/models` `scripted` only; `/api/authority` 404; no D1 database |
| What production serves | Its 29 files are byte-identical to the closure's reading, and **the chunk that holds the Projects page is byte-identical to the one built here from `main`**. So the defect is shown to be in production without pressing anything there |
| Main's three artifacts | Built here; `check-default-artifact` clean of 138 markers, both deployment guards pass ([isolation/builds-main.txt](project-deletion-safety-evidence/isolation/builds-main.txt)) |

## 2. The finding, as recorded

| Where | What it says |
|---|---|
| INSPECTOR-SAFETY.md, section 36 | "Really remove?" takes Remove's place at the same left edge. A second press removes the project at every place and every size, a desktop's among them. The build production serves; the project cannot be recovered |
| The first independent review, section 12.2 | **High.** The removing button is under all 21 points of the pressed control; every size, 320 × 568 to 1920 × 1080; mouse and tap; 100 ms or 1 s apart. **No recovery in the product.** The default build only |
| INSPECTOR-SAFETY.md 51.9; A6-DECISIONS, section 31 | **A priority production correction**, needing its own authorization; now authorized |

## 3. Reconciliation

### 3.1 The source

`apps/composer/app/views/projects-view.tsx`. One conditional draws either Remove or "Really remove?" in the same place in a wrapping row of five buttons. React
reuses the one `<button>` for both, so it also keeps the focus. The confirmation is that one button: there is no question apart from it, and no button that cancels.

### 3.2 Reproduced

On loopback, on the default artifact built from `main`, with three disposable projects in a fresh browser profile
([baseline/](project-deletion-safety-evidence/baseline/), by [probes/](project-deletion-safety-evidence/probes/)):

| | The records and the review | Observed here |
|---|---|---|
| Repeated by mouse and by tap | Removes, at every size | **Removes at 16 of 17 sizes, 27 of 27 double presses at each**: mouse, tap, and a 16 px contact; 0 to 3,000 ms apart; the middle and both edges |
| "Every size" | Every size tried | **Nearly.** At windows 488 to 552 px wide the longer "Really remove?" wraps to the next line, 194 px away, and a second press does nothing. No size the records tried is in that band |
| A time after which it is safe | 1 s tried | **None.** 3 seconds apart removes as well. A delay would not have been a correction |
| **More than two presses** | Not tried | **The next card moves into the place.** At 1440 × 900, 4 presses at one place removed 2 projects, and 6 removed all 3 |
| **The keyboard** | Not tried | **Enter pressed twice, Space pressed twice, or Enter held down removes the project**: the focus is still on the button that has become the other |
| Escape | Not recorded | Does nothing: the question stays |
| Leaving | Not recorded | Tab, Shift+Tab and a press anywhere else on the page each cancel; nothing stored changes |
| What removal does | - | Removes the project's entry and every record under its id; the focus falls to the page |

So the records are right in kind and in severity. They are a little too wide on the sizes, and they do not have the keyboard or the further presses.

**The experimental and local-only builds do not have this page**: neither artifact contains its text. They draw another one, whose dialog is IS-RL-12's and not this increment's.

### 3.3 What separation is enough, and how that is known

The first review suggested the inspector's form "with 18 px and more between the two". **That is superseded by what came after it**:

- A browser moves a tap that lands on nothing pressable to a control near it: in this Chromium by up to 12 px with a narrow contact and 15 px with any contact of 16 px or more, along each
  axis ([reach.txt](inspector-safety-revisions-evidence/reach/reach.txt)). The first tap can be moved as well as the second, so two buttons that one repeated tap cannot reach are **more than twice** 16 px apart
  (INSPECTOR-SAFETY.md, sections 42 and 43: 36 px).
- **18 to 29.8 px did not hold** for a tap from outside the edge: IS-RL-16. 36 px did, in 1,259 second taps of the second independent review.
- A distance that opens only above or below can be closed by a scroll between the presses (INSPECTOR-SAFETY.md, section 47). A distance to the side cannot, because the page scrolls up and down only.
- With the page shown at less than about 0.9 of its size, 36 px is less than twice the reach on the screen (the second review's N-15).

So a number of pixels is necessary and not sufficient. What this correction relies on is in PDS-D1 to PDS-D3.

## 4. Decisions

| | Decision |
|---|---|
| **PDS-D1** | **Where Remove was pressed there is only the way out.** Remove stands at the end edge of its row, wrapped or not. The question takes the place of the card's buttons, with its two choices in two columns: "Remove it" at the start; "Keep it" at the end, over Remove's columns **and 36 px beyond them**. So a repeated press or tap, one from just outside Remove's edge included, meets "Keep it" itself, or the question's words, or nothing |
| **PDS-D2** | **The two can never share a column.** The first column ends 8 px before "Keep it" begins, so 44 px or more from Remove, whatever the window's width, the card, the text's size, or the time between the presses. The page scrolls up and down only. One rule serves every card, because every card's Remove and "Keep it" stand at its end |
| **PDS-D3** | **The focus moves to "Keep it"**, so a repeated or held key cancels. Going on needs Shift+Tab, or the pointer moved and pressed: a different action, not the same one again |
| **PDS-D4** | **No timer, no press ignored, no pointer tracked.** "Remove it" acts at once on any press or key aimed at it |
| **PDS-D5** | The question says what is lost and that it is final. "Keep it" and Escape cancel and give the focus back to Remove. **Leaving still cancels**, by Tab, Shift+Tab, or a press anywhere else, as before |
| **PDS-D6** | **Nothing moves that need not.** The card's buttons keep their space, unseen and out of the tab order, while the question stands over it, so a card changes height only when the question is the taller. The page is scrolled only if the question would be out of view, and by the least that shows it |
| **PDS-D7** | "Remove it" must work in browsers that do not focus a pressed button (Safari; Firefox on a Mac). So leaving is judged by where a press or the focus lands, not by the question losing the focus |
| **PDS-D8** | **Scope in source: `projects-view.tsx` alone**, its styles in the file as the page's others are. `af-ui.css` is shared with the experimental and local-only builds, so it is not edited. `projects.ts` and `state.tsx`, which remove the project, are not touched; nor are the two test ids other specs use |

**Considered, not chosen:** a delay before the button acts (excluded; 3 seconds apart removes at `main`); ignoring a press near the last one (a deliberate press lost without a word); a dialog in
the middle of the window (it can stand under the pointer: IS-RL-12); typing the project's name (safe, and too much for this bounded correction; it also puts a keyboard over a phone's page); "Really remove?" moved within the row (nowhere in a wrapping
row is safe at every width); undo after removal (it would change what removal means and stores).

## 5. Acceptance criteria

On the default artifact, at sizes from 280 × 653 to 2560 × 1440. "Unchanged" means every stored record, byte for byte.

| | Criterion |
|---|---|
| **PDS-AC1** Placement | Wherever Remove can be pressed (each card, each page scroll, every window width from 280 to 2560 px): "Remove it" is **36 px or more to the side** of the pressed box, and "Keep it" covers Remove's columns and 36 px beyond. The same with the text at 130%, 150% and 200%, and at page zooms of 50% and 200% |
| **PDS-AC2** Repeated for real | By mouse, by tap and by a 16 px contact; 0 to 3,000 ms apart; in the middle, 1, 3 and 6 px inside each edge, and 1 to 15 px outside it; and 3 to 10 presses in a row: **no project is removed and the data is unchanged** |
| **PDS-AC3** The keyboard, repeated | Enter twice, Space twice, Enter held: the same |
| **PDS-AC4** Deliberate removal | "Remove it" pressed by mouse, tap, Enter and Space removes at once: that project and every record under its id, as before, and nothing else. Pressed twice, it still removes only that one |
| **PDS-AC5** Cancelling | "Keep it", Escape, Tab, Shift+Tab, and a press elsewhere: each closes the question; the data is unchanged |
| **PDS-AC6** Focus | It opens on "Keep it"; Shift+Tab reaches "Remove it"; "Keep it" and Escape give it back to Remove; leaving leaves it where the person went. Both buttons and the question are in view when it opens, wherever the window can hold them |
| **PDS-AC7** Accessibility | The question names itself to a screen reader and says what is lost; no axe finding; no horizontal overflow from 320 px; the targets keep their height |
| **PDS-AC8** Browsers that do not focus a pressed button | With that behaviour imitated in Chromium, "Remove it" still removes |
| **PDS-AC9** Evidence | AC1 to AC3 fail at `main`'s artifact on those assertions. Each part of PDS-D1 to D7, taken away in a rebuilt artifact, is caught |
| **PDS-AC10** Semantics | No line of `projects.ts` or `state.tsx` changes. Every existing spec that removes a project passes with none of its lines changed |
| **PDS-AC11** Artifacts | The default artifact changes in the one chunk that holds the Projects page, by this correction alone, beside per-build values. **The experimental and local-only artifacts do not change.** All guards pass |
| **PDS-AC12** Regression and record | `pnpm test`, typecheck and every browser suite; performance thresholds untouched (strip 1.35; Overview 2.1, watch 1.40 to 1.70); historical evidence unedited; new evidence checksummed; production read before and after, GET only; exact-head CI read from the job logs |

## 6. Limitations known at the start

| | |
|---|---|
| **PDS-RL-1** | Chromium, with emulated sizes, keys and touch. Real devices, other browsers and screen readers stay A8's |
| **PDS-RL-2** | A window turned or resized between the two presses can move the columns. That is not a repeated press at one place on one page, and is not covered |
| **PDS-RL-3** | After a project is removed the focus falls to the page, as before. Recorded, not changed: it is not this finding |
| **PDS-RL-4** | **The repository's production smoke removes a project** (`composer-prod-smoke.spec.ts`, "project lifecycle"), in its own browser profile. It is not run against production here, because the authorization excludes destructive actions there. The owner's to direct for the closure |

## 7. Affected files

| File | Change |
|---|---|
| `apps/composer/app/views/projects-view.tsx` | PDS-D1 to D7 |
| `e2e/composer-project-deletion.spec.ts` (new), `playwright.composer-smoke.config.ts` | The tests, in the project that runs on the default artifact and never on a deployed one |
| `docs/` | This record, its evidence, A6-DECISIONS section 32, the roadmap |

## 8. Sequence

| Step | What |
|---|---|
| 1 | This plan, before any code |
| 2 | The tests, committed at code identical to `main`, seen to fail at `main`'s artifact on the intended assertions |
| 3 | The correction |
| 4 | Passing, repeated; the sweeps; the negative controls; the independent review's own probe, unedited |
| 5 | Regression, isolation, checksums, production, push, a draft pull request, exact-head CI. Stop at independent acceptance |
