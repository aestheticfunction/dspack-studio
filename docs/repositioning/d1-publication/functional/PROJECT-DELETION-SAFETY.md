# Project Deletion Safety · IS-RL-10

**Implemented; a draft pull request at independent acceptance (section 16).** Sections 1 to 8 were written before any code or test of the increment: the baseline, the reconciliation of IS-RL-10 with the records, the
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

## 9. Failing first

The 48 tests of `e2e/composer-project-deletion.spec.ts` were committed (`07f516b`) at application code identical to `main`'s and run on `main`'s artifact: **38 failed and 10 passed**, each
failure on the assertion it was written for ([failing-first/summary.txt](project-deletion-safety-evidence/failing-first/summary.txt)).

| Test | At `main` |
|---|---|
| **D1** (PDS-AC1), 10 sizes, and every tenth or eightieth width from 280 to 2560 px | All 11 fail: the removing button shares all 72 px of Remove's columns |
| **D2** (PDS-AC2), 6 sizes by mouse and 6 by touch | All 12 fail: the project was removed |
| **D3** (PDS-AC3), Enter twice, Space twice, Enter held | All 3 fail: removed |
| **D6** (PDS-AC5, AC6), "Keep it" and Escape | All 3 fail: there is no button that cancels |
| **D7** (PDS-AC7), 3 sizes | All 3 fail: there is no question |
| **D9** (PDS-AC1, AC2), larger text at 4 sizes, and the page at half its size | All 5 fail |
| **D10**, a project made by hand with a kept screen | Fails: a double-click removed the project, its screen and its other records |
| **D4, D5, D8**: removing on purpose, leaving, a browser that does not focus a pressed button | All 10 pass: **controls**, what must stay as it was |

Three later commits changed the tests (section 10). Run again at `main`'s artifact with the first of them, the same 38 fail on the same assertions, and the controls, now 13, pass. The second added D12 and
D13, five tests about how the question is shown; there is no question at `main`, so they fail there and say nothing about the defect. The third added D14, on a page pinched larger: 3 tests, which fail at `main` because
the project is removed ([summary-with-D12-to-D14.txt](project-deletion-safety-evidence/failing-first/summary-with-D12-to-D14.txt)), and which **failed at the correction itself as it then stood**.

## 10. What was built

**The correction** (`120f285`, `33c7129`, `e893916`, `cb00979`): `apps/composer/app/views/projects-view.tsx`, and nothing else in the application.

| | |
|---|---|
| **Remove** | The same button, at the end of its row instead of right after Export. For a card that is not being asked about, this is the only change |
| **The question** | In the place of the card's buttons: *"Remove this project? Its screens and journeys go with it. This cannot be undone."* Then **Remove it** at the start and **Keep it** at the end ([pictures](project-deletion-safety-evidence/passing/pictures/)) |
| **"Keep it"** | As wide as Remove and 36 px more, measured in the button's own text size, so the 36 px stays when text is enlarged |
| **Focus** | Opens on "Keep it". "Keep it" and Escape give it back to Remove |
| **Leaving** | By a press elsewhere or by Tab, as before, once the press or the key is finished |
| **Removing** | `deleteProject`, called as before, at once. `projects.ts` and `state.tsx` are untouched |

**Why this does not rest on a distance alone.** A tap goes to the nearest control within its reach. Wherever Remove can be pressed or tapped from, "Keep it" is straight above, below or under that point,
because it covers Remove's columns and more than the reach beyond them, and asking moves the page up or down only. "Remove it" is at the same height as "Keep it" and always to the side. **So of the two, "Keep it" is always the nearer**, wherever the card or the page has
moved up or down, and however long the wait. The distance to "Remove it", 54.8 px at the least, comes on top.

**Five faults in the correction's own earlier forms were found by measuring, and are corrected in what is recorded here. The last is the finding itself, still open in one layout:**

| | |
|---|---|
| **The width of "Keep it"** | The first form measured it in the card's text size, not the button's. With text at 130 to 200%, the two came as near as 22.9 px. D9 found it |
| **Leaving lost the next press** | The second form left when a press *started*. The question can be up to 27 px taller than the buttons, so the card became shorter under a press on another card's control, and **that press did nothing**: 6 of 18 at 320 × 568 and at 1440 × 900, 3 of 18 at 390 × 844, none at `main` ([controls/earlier-forms/](project-deletion-safety-evidence/controls/earlier-forms/)). No test held it. It now leaves when the press is finished, and **D11** was added |
| **13 bytes in the experimental artifact** | The third form gave the focus back through `react-dom`'s `flushSync`. The import alone stayed in a build that does not have this page, against PDS-AC11. `33c7129` uses a layout effect instead |
| **The page moved further than it takes** | The fourth form kept the question clear of the application bar, and so does the page's own `scroll-padding`: the bar was counted twice, and the page moved by up to 59 px when nothing had to. A negative control found it, by passing every test. **D12 and D13** were added, D12 failed, and `e893916` takes the allowance out |
| **On a page pinched larger, the second tap still removed the project** | The fifth form passed all 56 tests, all 20 controls and the independent review's probe. But the premise of sections 3 and 4, *"the page scrolls up and down only"*, does not hold when the page is pinched larger: what is seen can then move sideways over it, and **`scrollIntoView`, with which the question was brought into view, moves it**. With two columns of cards (a tablet, a phone on its side) and Remove near the left of the screen, the question moved what is seen by up to 565 px of the screen and brought "Remove it" under the finger: **14 of 48 ordinary double taps removed the project** ([controls/earlier-forms/fifth-form-pinched.txt](project-deletion-safety-evidence/controls/earlier-forms/fifth-form-pinched.txt)). With one column it moved by up to 78 px and removed nothing. **D14** was written, failed at all 3 sizes, and `cb00979` works the move out itself: up or down only |

**Departures from the plan, in the tests:**

| | |
|---|---|
| A tap 1 px inside Remove's edge need not ask | At `main` too, such a tap does not always press it: a button's pressed look is 3% smaller. That it asks is required from 3 px inside. Where it does ask, the second tap is always checked |
| At the pressed place, the card's own text is allowed | The test first refused it. It now refuses any control but "Keep it" |
| A tap from above, in a narrow card | It can reach Duplicate, which is right above Remove there. The test then writes its projects again |

## 11. Passing

On the default artifact built at `cb00979`, by the repository's Chromium, on loopback, with disposable projects.

| What | Result |
|---|---|
| **The spec, 59 tests** | **59 of 59, three times** ([spec-1 to 3](project-deletion-safety-evidence/passing/)), and once more in the smoke suite |
| **One press, then what is under the pressed place** ([repeated-presses.txt](project-deletion-safety-evidence/passing/repeated-presses.txt)) | 17 sizes, 280 × 653 to 2560 × 1440; every card, every 48 px of page scroll, 578 places: **"Remove it" is under none of them**, and 54.8 px or more to the side |
| **Pressed twice for real**, at the same 17 sizes | 27 double presses at each (mouse, tap, 16 px contact; 0 to 3,000 ms apart; the middle and both edges): **none of 459 removed anything**. At `main`, 432 of 459 did |
| **Every second width** from 280 to 1400 px, every 16th to 2560 ([widths.txt](project-deletion-safety-evidence/passing/widths.txt)) | 54.8 px or more to the side, at 280 and 898 px wide |
| **The cards' text at 130, 150 and 200%** | 46.5 px or more |
| **The page at 80, 125, 150 and 200%** | 42.8 px or more on the screen |
| **The page at 50%** | **24.4 px on the screen**, 48.8 in the page's own pixels. The reach does not shrink with the page, so here the distance alone would not do (N-15). "Keep it" still covers 18 px beyond Remove on the screen, more than the 16 px reach, and that carries it: none of 201 repeated sequences at that zoom, from up to 15 px outside the edge, removed anything |
| **Pressed again in other ways** ([pressed-again.txt](project-deletion-safety-evidence/passing/pressed-again.txt)): from up to 15 px outside every edge, moved by up to 4 px and the page scrolled by up to 160 px between presses, 2 to 10 presses | 1,760 sequences at 13 sizes, and at a page zoom of 50% and text at 200%: 1,332 opened the question, 5,674 presses in all. **No project removed.** Nothing else changed either, unless the page was scrolled between presses and another control, Duplicate or Open, came under the pointer |
| **The page pinched larger**, 1.25 to 3 times, 4 sizes, with Remove at the left, a quarter across, in the middle and at the right of what is seen ([pinched.txt](project-deletion-safety-evidence/passing/pinched.txt)) | 381 double taps, all of which asked: **none removed anything**, what is seen moved sideways by 0 px, and "Remove it" was 102.5 px of the screen or more to the side. At `main`, [48 of 48](project-deletion-safety-evidence/baseline/pinched.txt) removed the project |
| **The keyboard, leaving, focus** ([behaviour.txt](project-deletion-safety-evidence/passing/behaviour.txt)), 3 sizes | Enter twice, Space twice and Enter held remove nothing. Escape, Tab and a press elsewhere cancel with every stored record unchanged. Shift+Tab goes to "Remove it". After a removal no record is left under the id |
| **A press that leaves the question** ([press-elsewhere.txt](project-deletion-safety-evidence/passing/press-elsewhere.txt)) | Does what it was aimed at, 108 of 108 |
| **The independent review's own probe, unedited** ([review-probe/](project-deletion-safety-evidence/review-probe/)) | `zz-accept-inventory.spec.ts`, its IS-RL-10 case, 7 sizes by mouse and tap, run from a copy outside the repository. **At `main`: all 21 points at every place, and removed, 14 of 14. At the head: no point at any place, never removed** |

## 12. Negative controls

Each is one change to the head's source, built, and run against the whole spec ([controls/summary.txt](project-deletion-safety-evidence/controls/summary.txt); each change is a `.diff` beside its run). **All 22 are caught.**

| | What is changed | Failed, of 59 | Caught by |
|---|---|---|---|
| c01 | Remove not at the end of its row | 31 | D1 at every size; D2, D9, D14: removed, by mouse and by tap |
| c02 | No extra width on "Keep it" | 14 | D1 at every size, D9 |
| c03 | Half of it: 18 px, not 36 | 14 | D1 at every size, D9 |
| c04 | Its width in pixels, not in the text's size | 4 | D9: text at 130 to 200% |
| c05 | The two buttons changed over | 35 | D1, D2, D9, D10, D14: removed |
| c06 | The two changed over, **and "Remove it" deaf for the first half second** | 33 | D1 at every size, D14; **D2: removed by a second press half a second after the first**; D4, D8, D10: a deliberate press does nothing |
| c07 | The focus on "Remove it" | 6 | D3: Enter twice, Space twice and Enter held each remove; D6 |
| c08 | The focus not moved | 4 | D3, D6 |
| c09, c10 | The focus not given back; given back before Remove is shown again | 3 each | D6 |
| c11 | Escape | 1 | D6 |
| c12 | A delay of half a second, with the buttons in the right place | 7 | D4, D8, D10: a deliberate press does nothing |
| c13 | Leaving does not cancel | 18 | D5, D11, and the tests that leave between cases |
| c14 | Leaving when a press starts | 3 | D11: the press on another card is lost |
| c15 | Leaving when the question loses the focus | 4 | D8: nothing can be removed in a browser that does not focus a pressed button; D11 |
| c16 | Not brought into view | 6 | D1 at 4 sizes, D12 |
| c17 | Moved further than it takes | 12 | D12, D13, D1 at 8 sizes |
| c18 | The card's own buttons still there, under the question | 4 | D7, D5 |
| c19 | The question below the buttons, not over them | 5 | D13, D12 |
| c20 | It does not say that it is final | 3 | D7 |
| c21 | Brought into view by `scrollIntoView`, as in the fifth form | 3 | **D14: removed, on a page pinched larger**, at the two sizes with two columns; moved sideways at the third |
| c22 | Not kept clear of the application bar | 2 | D12 |

c17 and c19 stand for what two controls of an earlier round showed: **c19, and a c17 that took away an allowance for the application bar, then passed all 51 tests.** D12 and D13 were written for them.
**c06 and c12 are why there is no delay.** With the buttons changed over, a delay of half a second only means that the second press removes the project when it comes half a second later. With them in the right place it only
makes a deliberate press do nothing.

## 13. Regression, isolation, production

| What | Result |
|---|---|
| `pnpm test`, `pnpm -r typecheck` ([regression/](project-deletion-safety-evidence/regression/)) | **4,598 unit tests** pass, 3 skipped as before; typecheck passes |
| Every browser suite, at the head's artifacts, no failure, none flaky, none retried | Experimental **1,587**, 5 skipped as before (A2UI 0.9.1: 527 and 526; 1.0: 265 and 269). Smoke **190**: the 131 there were and these 59. Web 109, 4 skipped as before. Agent 90. Agent with the experimental build 10. Local-only 69 |
| **Three runs that do not count, all by this session's scheduling** | The smoke suite first had 1 failure of 190: its Settings test expects no local agent, and the web suite, started beside it, was running one ([kept](project-deletion-safety-evidence/regression/smoke-first-run-with-an-agent-running.txt)). The web and agent suites first refused to start, because servers left by a stopped run held their ports. Each was run again in full, alone on its port |
| Existing tests | **No line of any existing spec changed.** One spec added, and its name in the smoke configuration |
| **Default artifact** ([isolation/default.txt](project-deletion-safety-evidence/isolation/default.txt)) | 30 files at `main` and at the head. 25 are byte-identical; three pages and the runtime differ in per-build values only. **One chunk differs, `414`**, which holds the application's views: with the minifier's local names made one, 11 statements out and 70 in, **in 6 places, all of them in the Projects view**. Clean of 138 markers |
| **Experimental and local-only artifacts** | **Unchanged**: no difference beyond per-build values ([experimental.txt](project-deletion-safety-evidence/isolation/experimental.txt), [local.txt](project-deletion-safety-evidence/isolation/local.txt)). The A6.2 tool, unchanged, exits 1 on one file in each, the runtime: the same program with one-letter names given out differently, as recorded at L-2 |
| Deployment guards | Both pass |
| **Production, GET only** ([before](project-deletion-safety-evidence/production/before.txt), [after](project-deletion-safety-evidence/production/after.txt)) | Read at 01:13 and 02:19 UTC on 24 December: the same deployment `7af27b50`, version `e8270b08` at 100%; `HOSTED_AI` "off"; `/api/models` scripted only; `/api/authority` 404; no D1 database; the 29 files it serves byte-identical in both readings. **Nothing was pressed there, and the verifier's one POST was not sent** |
| Manifests, from a clean extract | **68, 67 in full**: the 67 there were, verifying as at the start, and this increment's ([manifests-at-the-end.txt](project-deletion-safety-evidence/identity/manifests-at-the-end.txt)). The other is still the inherited 27 of 28 |
| Performance | No threshold touched: strip 1.35; Overview 2.1, watch 1.40 to 1.70 |
| Exact-head CI | In the pull request's description: a commit that recorded it would move the head |

## 14. Acceptance criteria

| | Met | By |
|---|---|---|
| PDS-AC1 | Yes. At a page zoom of 50%, 48.8 px in the page's pixels and 24.4 on the screen (section 11) | D1, D9, D14; the widths; the pinched page |
| PDS-AC2 | Yes, since `cb00979` | D2, D9, D10, D14; the 459 double presses; the 1,332 other sequences; the review's probe |
| PDS-AC3 | Yes | D3; the keyboard probe |
| PDS-AC4 | Yes | D4: mouse, tap, Enter, Space, and pressed twice; D10 |
| PDS-AC5 | Yes | D5, D6, D11 |
| PDS-AC6 | Yes | D1, D6, D12, D13 |
| PDS-AC7 | Yes | D7 |
| PDS-AC8 | Yes | D8; c15 |
| PDS-AC9 | Yes | Sections 9 and 12: all 22 controls |
| PDS-AC10 | Yes | D4, D10. `projects.ts` and `state.tsx` untouched; no line of any existing spec changed |
| PDS-AC11 | Yes | Section 13 |
| PDS-AC12 | Yes, with CI in the pull request | Section 13 |

## 15. Retained, and for the owner

Section 6 stands. Added:

| | |
|---|---|
| **PDS-RL-5** (new) | **"Remove it" itself pressed twice.** The project aimed at is removed, and the next card moves into the place, so the second press reaches that card's first button: Export, which downloads a file, or Open, at 540 px wide. No other project is removed, however many times it is pressed; at `main`, 4 presses there removed a second one ([removed-twice.txt](project-deletion-safety-evidence/passing/removed-twice.txt)) |
| **PDS-RL-6** (new) | With Enter held down on Remove the question opens and closes until the key is let go. Nothing is removed. It can be left open at the end, on "Keep it" |
| **PDS-RL-7** (new) | **The confirmations corrected before this, in the experimental build, were never measured on a page pinched larger.** They rest on a distance to the side and on the page moving up and down only (INSPECTOR-SAFETY.md, section 47), the premise that failed here. Whether opening one of them moves what is seen sideways is not known. Not examined and not changed: they are outside this authorization. For the consolidated confirmation correction, or A8 |

**For A8**, beside PDS-RL-1: VoiceOver and TalkBack on the question; a real finger on a phone, and on a page pinched larger; Safari, where leaving by a tap on the bare page may not be reported to the page, so the question stays until it is answered.

**For the owner, at the closure:** PDS-RL-4. The production smoke's "project lifecycle" test removes a project it made itself, in its own browser profile. It was run here against the local artifact only.

**Unchanged and not begun:** IS-RL-11 to IS-RL-16, N-9 and every other confirmation; IS-RL-2 to IS-RL-5, IS-RL-9, N-10, N-13; the reliability items; A7 and A8 in full; every obligation A6-DECISIONS, sections 26 and 31,
carry.

## 16. The stop

A draft pull request, at **independent acceptance**. Nothing was merged, deployed or activated, no authority was changed, and no destructive action was tried on production.

## 17. The independent review, and what it leads to

Sections 1 to 16 stand as they were written. Where the review shows one of them wrong, section 23 says so.

The review of `172449a` ([../project-deletion-safety-review/](../project-deletion-safety-review/), published at `c0aeca0`, preserved unedited, 210 of 210 checksums): **targeted revisions required**. It found no way to
remove a project without meaning to, in 14,592 sequences unpinched and 1,573 pinched. It found one thing the correction does besides, **F-1**. The owner accepted the verdict and authorized its two revisions, and nothing else
([A6-DECISIONS.md](A6-DECISIONS.md), section 33).

**F-1.** Remove stands 15 to 45 px below the application bar and is tapped three times or more at one place. The first tap asks, and the page moves to bring the question out from under the bar. The second reaches "Keep it", which
cancels. The page stays where it was moved to, so the third reaches what stands there now: **Duplicate, which copies the project, or Export, which downloads it.** It was reproduced here with the review's own probe before anything was changed.

## 18. F-1, reconciled

| Cause | Where |
|---|---|
| **The page that asking moved is not put back when the question is cancelled** | `RemoveQuestion`'s `scrollBy`. Nothing undoes it |
| **The browser moves the page as well** when a card grows or shrinks, to keep what is read in place (scroll anchoring). It chooses again each time, so what it does on closing need not undo what it did on asking | The review saw it at 640 × 360 without naming it: "the rest of the movement came when the question closed" |
| **The focus given back moves what is seen**, on a page pinched larger | `focus()` without `preventScroll`: the review's control m4 |

The second and third are why taking away one call, as m4 did, left cases of each kind.

## 19. Decisions

| | Decision |
|---|---|
| **PDS-D9** | **Cancelling puts the page back.** After "Keep it", Escape, or a press on a bare part of the page, Remove stands on the screen where it stood when it was pressed. So there are only two states, and each press at one place leads from one to the other or changes nothing: **the third press is the first again**, and so is every later one. The argument does not depend on the size of the window, on where Remove stood, on how far the page is pinched, or on time |
| **PDS-D10** | **Not when the person has moved on.** If they have scrolled the page since it asked, or left by a key or by pressing another control, the page stays where it is: putting it back would move what they are now using |
| **PDS-D11** | The focus goes back to Remove without moving the page. Only if the person had scrolled is Remove brought into view, up or down only, by the same rule as the question |
| **PDS-D12** | **How the question is asked does not change**: its place, its two buttons, the focus, the least move that shows it. No delay, and no press ignored |

**Considered, not chosen:** not moving the page when asking (the question would open under the bar: PDS-AC6); drawing the question over the card so that nothing grows (a different design, and what the review verified would need
verifying again); only giving the focus back without a scroll (m4: it leaves every unpinched case).

## 20. Acceptance criteria of the revision

PDS-AC1 to AC12 stand as written and are checked again. Added:

| | Criterion |
|---|---|
| **PDS-AC13** Repeated, near the bar | Remove's top anywhere from the bar's foot to 50 px below it, at the sizes the page can be scrolled that far; by mouse, by a narrow and by a finger-wide contact; three to ten presses at one place: **each reaches Remove, the question's own buttons or words, or no control; every stored record is byte for byte what it was; nothing is downloaded** |
| **PDS-AC14** Repeated, pinched larger | The same with the page pinched, with Remove near the top of what is seen and elsewhere |
| **PDS-AC15** The page | After a cancel, Remove stands where it was pressed. After the person has scrolled, or has left by a key or another control, the page is not moved, and after "Keep it" or Escape Remove has the focus and is in view |
| **PDS-AC16** Evidence | The new tests fail at `172449a` on those assertions. Each of the three parts of section 18, taken away again, is caught. The calls no test held (the review's m1 and m2) gain a test or are named |

**Files:** `projects-view.tsx`, the spec, `docs/`. **Sequence:** this plan; the tests, seen to fail at `172449a`; the correction; the sweeps, the review's own probes and the controls; the record by addition; regression, isolation, checksums,
production (GET only), exact-head CI. Stop at targeted independent acceptance.
