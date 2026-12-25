# Project Deletion Safety · IS-RL-10

**Accepted with a qualification to PDS-AC2, merged as `2cbb171`, in production and formally closed (section 30).** Sections 1 to 8 were written before any code or test of the increment: the baseline, the reconciliation of IS-RL-10 with the records, the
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

## 21. Failing first

37 tests, D15 to D18, written before the correction and run at the artifact built from `172449a`: **17 fail, 20 pass** ([failing-first/](project-deletion-safety-revisions-evidence/failing-first/)). Each places Remove, presses ten
times at one place of the screen, and records every control a press reached, every stored record, byte for byte, and any download. So three to ten presses are all covered: a copy made by any of them stays, and every press is recorded.

| | What | At `172449a` |
|---|---|---|
| **D15** (18 tests) | Remove 0 to 48 px below the application bar, in 3 px steps, at 8 sizes, by a finger-wide and by a narrow tap | **11 of 16 fail.** 33 of 399 places, 18 to 45 px below the bar, at 7 of the 8 sizes: Duplicate at 640 × 360, 1024 × 480 and 1024 × 768; Export at 280 × 653, 412 × 915, 600 × 960 and 844 × 390 |
| | The same by mouse, at 2 sizes | Pass, as the review found: a control |
| **D16** (5 tests) | The page pinched to 2, 2.5 or 3 times, at 4 sizes, Remove at 27 places of what is seen | **2 fail**: 1024 × 768 pinched to 2 and to 3, 9 of 54 places, 10 to 20% down, Duplicate |
| **D17** (11 tests) | Cancelled by "Keep it", Escape, Enter or a press on the bare page: how far Remove is from where it was pressed | **4 fail**, at 1024 × 768. The other 7 are controls: the middle of the window at 4 sizes; the person has scrolled; left by Tab; left by another card's Export |
| **D18** (3 tests) | Asked near the top of what a pinched page shows | Pass: controls. They hold the review's m1 and m2 (section 25) |

**Three more tests of D17 were written after the correction** (`4b1aaab`), because changes of one line to it passed all 96 (n02, n07 and n08 in section 25). They ask on a page pinched larger, draw it sideways and down with one finger, and cancel. **All 3 fail at `172449a` too**
([final-tests-at-172449a.txt](project-deletion-safety-revisions-evidence/failing-first/final-tests-at-172449a.txt), all 40 in one run): the focus given back pulled what is seen sideways by 129 to 351 px. The control in which the person has scrolled had never scrolled Remove out of the window, and now does.

**Four more, D19, came from this increment's own sweep** (`68e0e79`), which found that the correction as first made still let a third tap through. The finger is in the 8 px between Remove and the row of buttons above it, where the browser gives a tap to
whichever button is nearer. **A card lifts by 2 px under the pointer: it was lifted for the first tap, which Remove got, and at rest for the third, which Duplicate or Export got.** The page had not moved. D19 taps six times there, at 4 sizes: **all 4 fail at
`172449a`, and at the correction as first made** ([D19-at-172449a.txt](project-deletion-safety-revisions-evidence/failing-first/D19-at-172449a.txt), [D19-at-00bf1b1.txt](project-deletion-safety-revisions-evidence/failing-first/D19-at-00bf1b1.txt)).

**No test could have seen it before.** Every browser suite of the repository asks for reduced motion, and then no card lifts. D19 is the first here to run with motion as most people have it.

So **44 tests, 24 of them failing first; the spec has 103.**

The review's own probe, unedited, also found F-1 here before anything was changed, at `172449a`.

## 22. What was built

`00bf1b1` and `8029ce9`, in `apps/composer/app/views/projects-view.tsx` and nothing else in the application.

| | |
|---|---|
| **When Remove is pressed** | Where its card stands on the screen is noted, and again once the question is in view |
| **When the question is cancelled** | By "Keep it", Escape, Enter, or a press on a bare part of the page: the page is moved so that the card stands where it stood. By measuring, not by undoing a sum, because the browser moves the page as well |
| **If the person has scrolled meanwhile** | The page is not put back. After "Keep it" or Escape, Remove is brought into view if it is not, up or down only |
| **If the person left by a key, or by pressing another control** | Nothing is moved, as before |
| **The focus given back** | Without moving the page |
| **How the question is asked** | Unchanged (PDS-D12). Its code to bring itself into view moved into a function of its own, now used twice |
| **The card** (`8029ce9`, **PDS-D13**, decided on what the sweep found) | **A project's card no longer lifts by 2 px under the pointer.** Its border, its background and its corner mark still show which card is under it. Every other card lifts as before. This is the one change here that a person can see without pressing Remove |

**Why the later presses cannot reach another control.** At one place there are two states. Closed, with Remove under the finger: a press asks. Open, exactly as the review verified it: a press reaches "Keep it", the question's words, or no
control. A cancel leads back to the first state, with Remove where it was: to the pixel, since the card does not lift. So the tenth press can do what the second could, and no more.

**Not broader than the authorization allows.** One file, no change to the layout or to the two buttons, nor to `projects.ts` or `state.tsx`. The first investigation took 35 minutes of the two hours. A first form also held off the browser's own
movement while closing; no case was found that needed it, and it was taken out before anything was pushed. The lift was looked into after that, when the sweep had found it, for 55 minutes more: an hour and a half in all.

## 23. Corrections of the record

By addition. Sections 1 to 16 stand as written, and are wrong or too narrow in these places. The figures are the review's.

| Where | What it says | Corrected |
|---|---|---|
| **Section 14, PDS-AC2** | "Yes, since `cb00979`" | **Not met at `172449a`.** Its first clause, that no project is removed, was. Its second, "the data is unchanged" for 3 to 10 presses in a row, **was not**, with Remove 15 to 45 px below the application bar, or near the top of what a pinched page shows. 61 of 2,310 sequences of six presses reached Duplicate (35) or Export (26), at 8 of 17 sizes, and **35 changed what is stored**; pinched, 22 of 1,260, and 18. No project was removed and no existing project's records changed: copies were added, or a file was downloaded. The correction made it: at `main` nothing moves, and there the second of those presses removes the project |
| **Section 11, "Pressed again in other ways"** | "No project removed. Nothing else changed either, unless the page was scrolled between presses" | True of the 1,760 sequences, and **wider than what they sampled**. None of them had Remove in that band |
| **Section 11, "The page pinched larger"; section 12** | 381 double taps; all 22 controls caught | True. They tap **twice**; F-1 takes three |
| **Section 10** | "At the pressed place, the card's own text is allowed": a test that refused it was relaxed | That test had met the movement F-1 comes from (the review's F-7). What a third press then reaches was not asked |
| **Section 15, PDS-RL-5** | The next card's Export, "or Open, at 540 px wide" | **Wider.** After "Remove it", a further press at its place reaches the next card's **Export at 14 of 22 sizes** (196 of 528 sequences by mouse and tap) and downloads that project's file **once for every further press**: nine times in 162 of them. It reaches **Open** at 500 × 800, 540 × 720 and 544 × 700, and once at 320 × 568 (39 sequences). No other project was removed in 704 sequences, and no stored record of another project changed. **Still a retained limitation**, for the consolidated confirmation correction |
| **Section 12, "All 22 are caught"** | Each part of the design has a control | **Three calls had none** (the review's F-3): the question's focus without a scroll (m1), what is seen and not the window (m2), the focus given back (m4). All three have one now (section 25) |
| **Section 13, "Exact-head CI"** | "In the pull request's description" | At `172449a`, run 51509795151: **attempt 1 failed on one test, RO-2; attempt 2, one rerun of the failed `test` job that the owner authorized, on the same commit with nothing changed, passed every step.** Attempt 1 never ran the local-only and real-agent steps, so for those the claim rests on attempt 2 |

**RO-2: the fifth recorded occurrence, the second in CI.** `e2e/composer-v6d.spec.ts:102`, at A2UI 0.9.1, in attempt 1: the focus stayed on the button and the words "Checking…" were never sampled, the form recorded before ([A6-DECISIONS.md](A6-DECISIONS.md),
section 20). Alone, the test passes 20 of 20 at `main`'s experimental artifact and 20 of 20 at that head's. **Its cause is not established. Neither the rerun's pass nor those 40 establish or resolve it.** It stays an unresolved, recurring pre-Pilot reliability and
accessibility issue, and its investigation needs its own authorization. The evidence: the job logs of both attempts are in the review, byte for byte as GitHub gave them (`outputs/ci/`); the excerpt of the failure, the request of the rerun and the two runs of 20
are in [ci/](project-deletion-safety-revisions-evidence/ci/).

## 24. Passing

On loopback, with disposable projects, at the default artifact built from `8029ce9`, the last commit that changes the application, unless a line says otherwise.

| What | Result |
|---|---|
| **The spec, 103 tests** | **103 of 103, three times** ([passing/](project-deletion-safety-revisions-evidence/passing/), and in the smoke suite) |
| **Three to ten presses at one place** (D15, D16) | **0 of 565 places, in each run**, reached another control or changed anything, against 42 at `172449a` ([observations](project-deletion-safety-revisions-evidence/passing/observations-summary.txt)) |
| **Beside Remove, with motion** (D19, and [probes/in-the-gap.mjs](project-deletion-safety-revisions-evidence/gap/)) | **D19 passes at its 4 sizes. The probe: 0 of 280 sequences** reached another control or changed anything. At `00bf1b1` 26 of 275 did, and at `172449a` 26 of 275: Export, or Duplicate |
| **The review's under-the-bar probe, unedited** | **2,310 sequences of six presses at 17 sizes: no project removed, no other control reached, no stored record different** ([review-probes/at-8029ce9/](project-deletion-safety-revisions-evidence/review-probes/at-8029ce9/)). At `172449a`, 61 of 2,310 reached Duplicate or Export |
| **Its pinch probe** | 553 sequences at 6 sizes, pinched 1.8 to 3.5 times: nothing removed, nothing moved sideways, nothing stored changed, and in the 445 of six taps no other control was reached. At `172449a`, in 22 of 1,260 |
| **Its probes of deliberate use and of repeated presses** | Deliberate use: 200 checks of 200, and the records left after a removal are identical to `172449a`'s. Repeated presses at 8 sizes: 912 sequences whose first press asked, by mouse, tap and key: nothing removed, nothing changed. (Of 153 more, tapped from outside Remove, 34 changed what is stored, each because its **first** tap was nearer to Duplicate and was given to it. That is not a repeated press, and is so at `172449a` too) |
| **This increment's own sweep** ([one-place](project-deletion-safety-revisions-evidence/passing/one-place/)): three to ten presses at one place, from up to 15 px outside every edge, mouse and tap, 0 to 700 ms apart, Remove anywhere in what is seen and half the time near its top; pinched to 2, 2.5 and 3; text at 200%; the page at 50%; and without the browser's scroll anchoring, as in Safari | **1,340 sequences, 8,682 presses: nothing removed, no other control reached, nothing stored changed, nothing downloaded, and each of the 2,913 times that Remove was shown again it stood where it was pressed**. At `172449a`: the same seeds, 1,338 sequences and 8,682 presses: 26 reached another control, 21 changed what is stored, 20 files were downloaded, and Remove stood elsewhere 204 times of 3,155 ([there](project-deletion-safety-revisions-evidence/failing-first/one-place/)) |

**At the correction as first made, `00bf1b1`,** the review's probes were run in full too ([review-probes/at-00bf1b1/](project-deletion-safety-revisions-evidence/review-probes/at-00bf1b1/)). Under the bar: 2,300 sequences, none reached another control. Pinched: 1,468 and 94, nothing removed,
nothing moved sideways; of 1,180 of six taps **one had also reached Duplicate, before its first tap on Remove**: the probe draws the page into place with short drags, and one of them was most likely taken as a tap (the same size three times more: 0 of 108). "Remove it" pressed again: 704, exactly one project
removed each time. Deliberate use: 200 checks of 200. Windows with scrollbars: 2,860 double presses, nothing removed.

**What the sweep's first run found there** ([passing/at-00bf1b1/one-place/](project-deletion-safety-revisions-evidence/passing/at-00bf1b1/one-place/)): in 2 of 1,313 sequences a press reached Export or Duplicate. That is the lift, corrected since (section 21). In 3, Remove did not come back to where it was pressed: one of those had made copies, which move every card; the other two are one place,
met twice, 33.5 px away with the page at 50%, and nothing else was reached. **Those two did not come back in 12 runs of the same seed, and their cause is not established.** The generator of its places also repeated itself, after 220 numbers at one seed; it was replaced, and the sweep run again.

## 25. Negative controls

Each one change to the corrected source, built, and run ([controls/summary.txt](project-deletion-safety-revisions-evidence/controls/summary.txt), each `.diff` beside its run).

| | What is changed | Failed | Caught by |
|---|---|---|---|
| **n01** | The page is not put back | 15, and the 4 of D17 | D15 (11 tests), D17 |
| **n02** | The focus given back moves what is seen (the review's m4) | 3 | D17, the three added |
| **n03** | Put back by a sum: only what asking moved, not what the browser moves on closing | 12 | D15 (8 tests), D17 |
| **n04** | Put back though the person has scrolled | 4 | D17's control, and the three added |
| **n05** | Put back also when another control is pressed | 1 | D17's control |
| **n06** | Not put back after a press on the bare page | 1 | D17 |
| **n07** | Remove not brought into view after a scroll | 1 | D17's control |
| **n08** | Its place measured by the window, not by what is seen | 2 | D17, two of the three added |
| **n09** | The card lifts again: the correction as first made | 4 | D19 |
| **m1** | The review's: the question takes the focus with a scroll | 1 | D18 |
| **m2** | The review's: the question brought into the window, not into what is seen | 3 | D18 |

n01 to n05, n07, n08, m1 and m2 were run against the first 96 tests, and then against all of D17 in its final form; n06 against all 99. **n02, n07 and n08 had passed all 96.** That is why three tests were added and one control made to scroll further. All but n09 are changes to `00bf1b1`,
before the card's lift was taken away; they were not run again after it.

**The original 22 were carried over** to the source as it now is and run against the original 59 tests. **All 22 are caught.** Twenty fail exactly the tests they failed then. c16
fails one size of D1 more and c17 one fewer, the same three times out of three ([compared](project-deletion-safety-revisions-evidence/controls/original-22-against-the-recorded-runs.txt)). Why is not established. It is not how the question is asked:
[probes/asking.mjs](project-deletion-safety-revisions-evidence/asking/at-172449a-against-corrected.txt) finds the page, the question and its two buttons **in the same place, to half a pixel, at 102 of 102 places** at `172449a` and at `00bf1b1` (PDS-D12). Since `8029ce9` the card, with all that is in it, is 2 px lower than a lifted one.

## 26. Regression, isolation, production

| What | Result |
|---|---|
| `pnpm test`, `pnpm -r typecheck` ([regression/](project-deletion-safety-revisions-evidence/regression/)) | **4,598 unit tests** pass, 3 skipped as before; typecheck passes. This is the third run. Two made while browser suites and probes filled the machine failed 22 and 2 tests, 23 of the 24 by running out of time; the other is one assertion in the experimental code (`simulation-lifecycle.test.ts:301`), which this branch does not change. All 24 passed when the run was made alone, and those two runs are kept beside it |
| Every browser suite, none failed, none flaky, none retried | Experimental **1,587**, 5 skipped as before (A2UI 0.9.1: 527 and 526; 1.0: 265 and 269). Smoke **234**: the 190 there were and these 44. Web 109, 4 skipped as before. Agent 90. Agent with the experimental build 10. Local-only 69. Smoke and agent are at `8029ce9`; the others ran on artifacts built at `00bf1b1`, which differ from `8029ce9`'s in per-build values only |
| Existing tests | **No line of any existing test changed**, the 59 that the review read among them: lines were only added |
| **Default artifact** ([default.txt](project-deletion-safety-revisions-evidence/isolation/default.txt), [against 172449a](project-deletion-safety-revisions-evidence/isolation/default-against-172449a.txt)) | 30 files. 25 are byte-identical to `main`'s; three pages and the runtime differ in per-build values only. **One chunk differs, `414`, in one module, in 7 places, all in the Projects view**: 12 statements out and 93 in against `main`, 19 out and 41 in against `172449a`. Clean of 138 markers |
| **Experimental and local-only artifacts** | **Unchanged**: per-build values only, against `main` and against `172449a` |
| Deployment guards | Both pass |
| **Production, GET only** ([before](project-deletion-safety-revisions-evidence/production/before.txt), [after](project-deletion-safety-revisions-evidence/production/after.txt)) | 13:10 and 16:45 UTC: the same deployment (`7af27b50`) and version (`e8270b08`) at 100%, and the same 29 files, byte for byte. Hosted AI off, `/api/models` scripted only, no authority. **Nothing was pressed there, and the verifier's one POST was not sent** |
| Manifests, from a clean extract | 70 in the repository now. **69 verify in full**, among them the review's, 210 of 210, and the 136 of this increment's first evidence, untouched. The other, `a6-2-evidence/main-ci-failure`, is 27 of 28 as on `main` ([identity/](project-deletion-safety-revisions-evidence/identity/manifests-at-the-end.txt)) |
| Performance | No threshold touched: strip 1.35; Overview 2.1, watch 1.40 to 1.70 |
| Exact-head CI | In the pull request's description: a commit that recorded it would move the head |

## 27. Acceptance criteria

PDS-AC1 to AC12 as section 5 wrote them, checked again at `8029ce9`; none was changed.

| | Met | By |
|---|---|---|
| PDS-AC1 | Yes, as in section 14 | D1, D9, D14; the pinch probe |
| PDS-AC2 | **Yes, both clauses.** At `172449a`, only the first (section 23) | D2, D9, D10, D14, D15, D16, **D19**; the review's under-the-bar and repeated-press probes; the sweep |
| PDS-AC3 | Yes | D3; the review's repeated keys |
| PDS-AC4 | Yes | D4, D10; the review's probe of deliberate use |
| PDS-AC5 | Yes | D5, D6, D11, D17 |
| PDS-AC6 | Yes. PDS-RL-8 says when Remove, given the focus back, is cut off by the window's edge: as it was when pressed | D1, D6, D12, D13, D17, D18 |
| PDS-AC7 | Yes | D7; the same probe's axe checks |
| PDS-AC8 | Yes | D8; c15 |
| PDS-AC9 | Yes: the 22 controls, carried over | Section 25 |
| PDS-AC10 | Yes. `projects.ts` and `state.tsx` untouched; no line of any other spec changed | D4, D10; the records left after a removal, in the same probe |
| PDS-AC11 | Yes | Section 26 |
| PDS-AC12 | Yes, with CI in the pull request | Section 26 |
| **PDS-AC13** | **Yes** | D15, D19; the under-the-bar probe; the sweep |
| **PDS-AC14** | **Yes** | D16; the pinch probe; the sweep, pinched |
| **PDS-AC15** | Yes, but for PDS-RL-10: where the first press also closed something else | D17; the sweep's measure |
| **PDS-AC16** | Yes | Sections 21 and 25: n01, n03 and n02, one for each part; n09 for the lift; m1 and m2 |

## 28. Retained, and for the owner

Sections 6 and 15 stand, PDS-RL-5 as corrected in section 23. Nothing deferred is discharged here.

| | |
|---|---|
| **PDS-RL-5** | As in section 23. Not changed by this revision: after a removal the next card takes the place, and a further press reaches its first button. **For the consolidated confirmation correction** |
| **PDS-RL-6** | With Enter or Space held on Remove the question opens and closes until the key is let go. Nothing is removed, and the page now comes back each time |
| **PDS-RL-7** | The confirmations corrected earlier, in the experimental build, were never measured on a page pinched larger. The review widens what that assessment has to ask: **whether closing a confirmation moves what is seen, not only opening it, and with three and more presses, not two.** Not examined and not changed here |
| **PDS-RL-8** (new) | Remove comes back to where it was pressed, so if the window's edge cut it off then, it is cut off again, with the focus on it. It is moved into view only if the person had scrolled |
| **PDS-RL-9** (new) | A press on "Keep it" away from Remove's place also moves the page back, by as much as asking had moved it |
| **PDS-RL-10** (new) | **Where the first press on Remove also closes something else**, another card's question or a Rename field left open, that moves the cards, as it did before this correction, by up to 19 px as measured. A cancel brings Remove back to where it was after that, not to where it was pressed. In 160 sequences of six presses with another question open, none reached another control or changed anything ([another-card/](project-deletion-safety-revisions-evidence/another-card/)) |
| **PDS-RL-11** (new) | **Every browser suite asks for reduced motion**, so nothing in them shows what motion does. D19 alone does otherwise. Whether the confirmations corrected before this one stand on cards or panels that move under the pointer was not examined. For the consolidated confirmation correction |
| **PDS-RL-4** | The production smoke's "project lifecycle" test removes a project it made itself. Run against local artifacts only. The owner's to direct at the closure |
| **RO-2** | Unresolved (section 23) |

**For A8**, beside section 15: F-1 on a real phone and tablet, pinched and not, now that it is corrected; Safari, which does not move the page by itself for what grows or shrinks (imitated in Chromium, section 24), and whose double-tap zoom can move what is
seen between two taps; what VoiceOver and TalkBack say when the question closes, and what their double-tap does when repeated; other browsers, a hardware keyboard on a phone, switch access.

**Unchanged and not begun:** IS-RL-11 to IS-RL-16, N-9 and every other confirmation; everything section 15 and A6-DECISIONS, sections 26, 31 and 32, carry; A7; A8.

## 29. The stop

Pull request 201, still a draft, at **targeted independent acceptance** of PDS-TR-1 and PDS-TR-2. Nothing was merged, deployed or activated, no authority was changed, and no destructive action was tried on production.

## 30. Accepted with a qualification, integrated and closed

Sections 1 to 29 stand as written; where they are wrong or too narrow, this section says so (30.6). Evidence: [project-deletion-safety-closure-evidence/](project-deletion-safety-closure-evidence/). The two evidence directories before it are sealed and unchanged.

### 30.1 Acceptance

The owner accepted the final independent review and authorized, by the established procedure (INSPECTOR-SAFETY.md, section 51), the merge of #201 pinned to `536efd1e722ac379391daddfc7440d072928d0a7`, its verification and the formal closure, **with an explicit qualification to PDS-AC2**. If main CI failed, the evidence was to be preserved and the work stopped before closure, with no rerun.

| Review | Commit (`claude/sleepy-knuth-8spyqs`) | Verdict |
|---|---|---|
| The first, at `172449a` | `c0aeca0729a9a10345300c24b911dfd9cbdc0fd3` | **TARGETED REVISIONS REQUIRED**: F-1. Answered by PDS-TR-1 and PDS-TR-2 |
| **The final, at `536efd1`** | `e17f25de89257051dd3143063262a3b4e62f5ed9` | **ACCEPT.** Both revisions resolved; what was accepted before is preserved. G-1 left to the owner's judgement |

### 30.2 PDS-AC2: accepted with two retained exceptions

**PDS-AC2 is not unconditionally satisfied, and this record does not say that it is.** This replaces "Yes, both clauses" in section 27.

- **First clause, no project is removed: met**, without exception in anything the review ran at the head.
- **Second clause, the data is unchanged: met on a list with nothing else open** and no scroll between the presses. **Not met with a Rename field left open when Remove is first pressed.** The two cases are retained by the owner's decision:

| Retained exception | What happens (the final review, section 6.1) | At the head | Elsewhere |
|---|---|---|---|
| **G-1** | A Rename field is open, and a finger-wide tap lands 2 to 4 px above Remove. It asks; closing the field has moved Remove 5 px lower; after the cancel, the third tap at that place is given to **Duplicate or Export** | **18 of 124** such sequences: copies in 11, a download in 7. Pressed inside Remove: 0 of 1,011 | Less often than at `172449a`: 7 sequences against 46 in the run that has both |
| **G-2** | The Rename field is open on a project whose name takes three lines or more. Closing it moves Remove out from under the first press: **nothing is asked**, and the presses that follow at that place **make copies** | **26 of 324** sequences, 130 copies | The same at `172449a`. At `main` before this, the same presses removed the project in 190 of 324 |

No project was removed in either. **The same two exceptions qualify PDS-AC13**, where section 27 says only "Yes". Both are carried into the **consolidated confirmation assessment**, with the Rename field's own movement when it closes, which any control pressed after it would meet. Neither is corrected here.

### 30.3 G-4: a retained consequence of respecting a deliberate scroll

A scroll of 2 px or more between asking and cancelling is taken as the person's, and the page is left where they put it (PDS-D10). In the band below the application bar, where asking moves the page, a later tap at the first place can then reach Duplicate or Export, as at `172449a`: with the page moved 12 px in between, **9 of 108 sequences** there, 0 of 108 elsewhere, none by mouse, no project removed.
**Retained as what that decision costs, not as a defect.** A8 is to try it with a page still coasting from a flick.

### 30.4 The merge and main CI

Before merging ([merge/](project-deletion-safety-closure-evidence/merge/)): #201 at the accepted head, base `main` at `b7c2a666817ffbbd9dca0f8e25c46aba9a3b1990`, unmoved; mergeable and `clean`; exact-head CI (run 51630693640, attempt 1) passed; no review or review comment; nothing outside `docs/` changed after `8029ce9`; every governing record and review directory unchanged, or changed by addition only.

| | |
|---|---|
| **Merge commit** | **`2cbb1718e8a2eaead6282da9544ed6231d932cda`**, 2026-12-24T22:41:30Z, the call pinned to the accepted head |
| Parents | `b7c2a666817ffbbd9dca0f8e25c46aba9a3b1990` and `536efd1e722ac379391daddfc7440d072928d0a7` |
| **Tree** | `21a09a4c6a1d62af2e725f46d3ce054fbd3bacaf`, **the accepted head's**; the diff between the two is empty |
| The final review | Preserved unedited at `c477909`: tree `ae469e1e`, as at `e17f25d`; **277 of 277**. The first review: tree `87bac310`; **210 of 210** |
| **Main CI** | Run **51680158810**, `push`, **attempt 1: every job passed**, 22:41:40Z to 00:26:21Z. Nothing was rerun |
| Counts | Units 4,602 with the interop step's 4 (Composer 2,419); web 109, 4 skipped; smoke 234; agent 90; experimental 1,587, 5 skipped; local-only 69; real local agent 10. None failed, flaky or retried |
| Performance | Strip 1.131 (limit 1.35); Overview 1.597 (limit 2.1, watch 1.40 to 1.70). Nothing recalibrated |
| Hosted AI off | Ran on `main` and passed, across the deployment. That CI job sends its own refused POST to `/api/propose`, as at every merge |

**Every CI run of this pull request** ([ci/ci-history.txt](project-deletion-safety-closure-evidence/ci/ci-history.txt)): 51509795151 at `172449a`, attempt 1 **failed on RO-2**, attempt 2, the one authorized rerun, passed; 51630693640 at `536efd1`, passed. Both attempts' logs are preserved in the first review's `outputs/ci/`.

### 30.5 Artifacts and production

| Check | Result |
|---|---|
| **Default artifact**, built at the merge, against `main`'s before it | **The intended change and no other**: 30 files, one chunk (`414`) different, in the Projects view; the rest identical or different in per-build values only; unexplained 0. Equal to the accepted code's build likewise |
| **Experimental and local-only** | **Unchanged in content**, against `main` and against the accepted code: 52 of 58 files byte-identical each, the rest per-build values only; unexplained 0 |
| Guards | 30 files clean of 138 markers; both deployment guards pass |
| **Deployment** | The existing integration deployed the merge: version **`caa33ea7-ece6-4d9c-9f87-f879d6f1c000`**, deployment **`579347bf-8625-473c-aed7-59ab7fe04eff`**, 100% since 22:44:32Z. Settings identical to `e8270b08`'s. Nothing was deployed by hand |
| **Served** | Chunk `414` byte-identical to the merge's local build, with the new question and without "Really remove?". The three pages equal the local ones once per-build values are masked. The 29 served files are clean of 138 markers. The same 29 at 00:31Z, after main CI |
| Hosted AI; authority | **Off**, `/api/models` scripted only; **absent**, `/api/authority` 404, no D1 database |
| The page, loaded twice | Loads; only the known noise (the analytics beacon refused by this session's proxy, the favicon, the local agent probe) |

**Read-only.** GET requests, and the page loaded with nothing pressed. **Not run against production**: the production smoke, which removes a project and stays unauthorized (PDS-RL-4), and the other live-site specs that earlier closures ran, because they write to or clear the browser's storage. The correction was therefore **not exercised in production**; the bytes served are those the local and CI suites exercised.

### 30.6 What the final review and the merge add to this record

| Where | Added |
|---|---|
| Section 28, **PDS-RL-10** | **Too narrow.** Remove moves by up to 26.5 px with another question open and up to **54 px** with a Rename field, not "up to 19 px". "None reached another control" is true of the 160 sequences run, all with a question open, and not of a Rename field (30.2); with a question open, the review met 2 in 220 taps just above Remove |
| Sections 19 and 22 | That a later press cannot reach another control holds only while nothing but the question moves the card |
| Section 28, PDS-RL-5 | Slightly narrower at the head: the next card's Export at 10 of 22 sizes, 14 at `172449a`. Still retained |
| Section 28, PDS-RL-11 | D19 is not alone in running with motion: two other tests do, neither on a confirmation (G-8) |
| Section 24, the 33.5 px; section 25, c16 and c17 | Not chance, not reproduced, cause not established (G-6). In the review's environment both controls fail the same tests from either source (G-5) |
| **PDS-AC15**, found after the merge | GitHub's automatic Copilot reviewer (22:49:31Z, unrequested) read that **a page drawn sideways only is not seen as moved by the person**. **Confirmed** on the merge's build: pinched to 2 at 1024 × 768 and 844 × 390, drawn sideways only, a cancel moved the page 47 px vertically, back to where Remove was pressed; the sideways place was kept. No press, no project and no stored record is involved. **A third exception to a criterion, to PDS-AC15 and not to PDS-AC2. Not corrected: no implementation is authorized.** For the owner to place; carried to the consolidated confirmation assessment until then ([post-merge/](project-deletion-safety-closure-evidence/post-merge/)). No reply was posted |

### 30.7 Final dispositions

| Finding | Disposition |
|---|---|
| **IS-RL-10** | **Corrected, accepted and in production**: a repeated press on Remove no longer removes the project |
| F-1; PDS-TR-1; PDS-TR-2 | Resolved, with G-1, G-2 and G-4 retained as above |
| **For the consolidated confirmation assessment** | **G-1 and G-2**; the sideways-only case (30.6); PDS-RL-5; PDS-RL-7, with whether closing moves what is seen, three presses and more, a card that moves under the pointer, motion as most people have it, and something else open at the first press; PDS-RL-6 and PDS-RL-8 to PDS-RL-11 |
| **RO-2** | **Unresolved; its cause is not established.** Five recorded occurrences, the fifth in attempt 1 at `172449a`. The passes since, on `main` too, explain nothing. Its investigation needs its own authorization |
| Remaining pre-Pilot confirmation corrections | IS-RL-16, IS-RL-11 to IS-RL-14 and N-9: preserved, none implemented |
| **A8** | **Retained in full, mandatory before Pilot, not begun**, with what section 28 and the final review's section 12 add: the band below the bar with a finger, a page still coasting (G-4), a Rename field left open (G-1, G-2), Safari's return of the page on a cancel, a browser's own zoom |
| Carried unchanged | Everything INSPECTOR-SAFETY.md sections 51.9 and 51.10 carry but IS-RL-10; PDS-RL-1 to PDS-RL-4; the thresholds; `a6-2-evidence/main-ci-failure`, 27 of 28 |

**Project Deletion Safety is merged and formally closed, with PDS-AC2 qualified as in 30.2.** Hosted AI is off and no authority is deployed. **The next increment requires its own authorization**; nothing in it has started.

The status paragraph above section 1 is edited in place, as at the earlier closures. The records are documentation-only commits on the implementation branch after the merge, with no new pull request: `c477909` the review, `b6ed806` the readings taken while main CI ran, and the closure commit.
