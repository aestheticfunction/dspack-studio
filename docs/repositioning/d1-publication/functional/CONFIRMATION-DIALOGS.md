# Shared Confirmation Dialogs · CSA-2

**Sections 1 to 7 are the plan, written before any code or test of the increment. Accepted, merged as `efa45d91` and formally closed (section 18).** The authorization is [A6-DECISIONS.md](A6-DECISIONS.md), section 43. The standard is [CONFIRMATION-SAFETY.md](CONFIRMATION-SAFETY.md) ("the standard" below), sections 4 to 6 and 8 to 10. It extends [CONFIRMATION-FOUNDATION.md](CONFIRMATION-FOUNDATION.md) (CSA-1), which stays as accepted.

| | |
|---|---|
| Code baseline | `main` at `d1a0f92ddb869b528ee083353fb734120652adff` (#203) |
| Records it starts on | CSA-1's closure, `claude/beautiful-cray-yd4ikn` at `6722ec15` |
| Branch | `claude/focused-cori-vf099u` |
| Builds | The experimental and local-only ones. **The default (production) artifact is not to change** |
| Timebox | 4.5 hours of active work, begun 21:40 UTC, 26 December 2026; CI excluded |

## 1. Baseline, verified first

| What | Found |
|---|---|
| `main`, #203, its CI | As the authorization names them: `d1a0f92d`, merged 18:49:36 UTC; run 51992465771, attempt 1, passed |
| The closure's branch | `6722ec15`, two commits on `main`, **under `docs/` only**. This branch was made at `main` and fast-forwarded to it, the established procedure |
| Checksums, from a clean extract of `6722ec15` ([baseline/](confirmation-dialogs-evidence/baseline/)) | 86 manifests, 85 in full; the other is the inherited `a6-2-evidence/main-ci-failure`, 27 of 28 |
| Production, GET only ([production/](confirmation-dialogs-evidence/production/)) | Deployment `1d5a2ee2`, version `867f251b` at 100%; the 29 files served are byte-identical to the closure's list; hosted generation off; no authority |
| `main`'s three artifacts, built here | All three build |

## 2. What is converted

All of it is under `apps/composer/experimental/`, so none of it is in the default artifact.

| Order | Finding | The control | Where |
|---|---|---|---|
| **A** | **CF-N4** | Escape after a press on a question's own words, on all nine of CSA-1's questions and the Playground's | `confirm/question.tsx` |
| **B** | **IS-RL-11** | The approval dialog. It is opened from: the Checks tab (`approve-protocol`, the Sample's and a project's); the bar's primary action (`draft-approve`, `primary-approve-protocol`); the same in the phone's sheet (`sheet-primary`); and, connected, the version menu (`version-approve`) | `workspace/library.tsx` |
| **C** | **IS-RL-12** | **Remove what was copied** and **Remove from list** (one dialog); **Remove…**, a project; **Discard draft vN…** | `shell/projects-home.tsx`, `shell/restore-rows.tsx`; `workspace/library.tsx` |
| **D** | **IS-RL-14**, last | The connected dialog: **Approve for A2UI…**, **Stop publishing…**, **Publish to an agent group…** | `workspace/connected/panel.tsx` |

**The connected dialog is one component with six kinds.** Send for approval, Restore and Withdraw are drawn by it too, so its drawing changes for all six. The words, the handlers, the authority's calls and Withdraw's required reason do not change. This is not an extension of what is authorized: to convert three kinds and leave three would take a second component.

**Left out:** dialogs that are forms and confirm nothing that is lost (New project, Save a copy, New composition, What arrived); the default build's own; CSA-3's and CSA-4's controls.

## 3. CF-N4: its cause

The question listens for Escape, and lets it pass when the focus is in "another field or dialog". After a press on the question's words, the browser gives the focus to the nearest thing around them that can hold it: **the panel**, which contains the question. The test took that for another field, so Escape went on to the panel, and on a phone closed it. **The panel around the question is not another field.** The Playground's helper has the same test.

## 4. Decisions

| | Decision |
|---|---|
| **SD-D1** One dialog | `confirm/dialog.tsx`, beside CSA-1's question: a native modal dialog that asks one thing. The placement is chosen by a pure function, `confirm/dialog-place.ts`, measured and applied before anything is painted. **CSA-1's `place.ts` and `put.ts` are not changed** |
| **SD-D2** Who keeps what | The dialog knows words, two buttons, where the pointer pressed, and the focus. Eligibility, authority, storage, publication and execution stay in the handlers it is given. **No handler's decisions change** |
| **SD-D3** The place pressed | **The acting button is at least 36 px clear of the pressed box** (CSA-1's `GAP`), to its side or above or below it, from the moment it is in the document. The pressed place then holds the dialog's words, or the page behind it, which a modal dialog makes inert. The safe choice is kept off it too where it can be: a repeated press would cancel, and the next would reach the page |
| **SD-D4** A tall dialog in a short window | The words scroll inside the dialog; the two buttons do not. Both are then seen at 320 to 390 px of height |
| **SD-D5** A pinched page | The dialog is placed in what is seen, as narrow as that if it can be. If the acting button cannot be both seen and clear, it is outside what is seen, and words by the safe choice say where (the standard, section 5) |
| **SD-D6** Answered once | The press that acts disables both buttons in the same step, or closes the dialog. The acting button's place then holds the words of what was done, over whatever comes to it (CSA-1's `AnsweredOver`) |
| **SD-D7** While it runs | An act that takes time keeps the dialog, its buttons disabled, as today. Escape does nothing then, and reaches nothing behind it |
| **SD-D8** Escape | It cancels the dialog alone, wherever the focus is. Nothing behind it hears it |
| **SD-D9** The focus | On the safe choice, given without scrolling; the acting button is one Tab after it. Cancelled, it returns to what asked; after the act it goes where each handler already sends it |
| **SD-D10** Not used | A timer, an ignored press, a delay, following the pointer, or a condition on what is visible |

## 5. Acceptance criteria

The standard's own, for CSA-2: **CSA-AC1 to AC6 and AC8 to AC13** (its section 9). AC7 is CSA-3's.

## 6. Limitations known at the start

- Chromium on Linux, at emulated sizes and an emulated pinch. Real devices, other browsers and screen readers are A8's.
- A person who scrolls or pans between two presses can bring the acting button to the place pressed. Accepted before (CC-RL-1).
- A press repeated on the **safe choice** cancels and then reaches the page. CSA-1's CF-RL-6 is the same; it is measured here and reported.
- CF-N3 goes to the reliability checkpoint, CF-N5 to A8 and CF-N6 is deferred, by the owner's decision.

## 7. Sequence

A, B, C, then D; for each, the tests first, failing against `main`'s artifacts, then the change. D stops for the owner's decision if it needs more than its drawing changed. Then the full local verification, the evidence, one draft pull request and one CI run. **It stops at independent acceptance.**

---

# The results

Added after the work; sections 1 to 7 stand as they were written.

## 8. What was made

The application changed last at `1bd33c97`; the commits after it hold tests, evidence and records. All of it is under `apps/composer/experimental/`.

| Finding | Control | Now |
|---|---|---|
| **CF-N4** | Escape after a press on a question's own words | It cancels the question alone, on all nine of CSA-1's questions and the Playground's; the panel stays, on a phone too. One rule, `escapes()` in `confirm/question.tsx`, used by both |
| **IS-RL-11** | The approval dialog, every route: the Checks tab, the bar, the phone's sheet, and the version menu where connected | The shared dialog |
| **IS-RL-12** | **Remove what was copied**, **Remove from list**, **Remove…** a project, **Discard draft vN…** | The same |
| **IS-RL-14** | **Approve for A2UI…**, **Stop publishing…**, **Publish to an agent group…** | The same. **Send, Restore and Withdraw are drawn by that one component too, so they changed with it** (section 2). Withdraw still needs its reason first |

**The shared part**, `experimental/confirm/`: `dialog.tsx` (the dialog), `dialog-place.ts` (where it stands; boxes only, 53 unit tests with CSA-1's), `put-dialog.ts` (measures, places, gives the focus), `pressed.ts` (the box pressed; moved out of the version menu). It is given words, two buttons and a handler. **Nothing in it knows of approval, storage, publication or an authority.**

**What a person meets**

- The dialog stands as near the middle as it can with its acting button 36 px or more from the place pressed, from the moment it is in the page.
- Its two buttons are always in view. Long words scroll above them, by key too.
- On a pinched page it stands inside what is seen, and opening it moves nothing. Where the acting button cannot be both seen and clear, words beside the safe choice say where it is.
- After the act, the words of what was done hold the button's place.

**D needed no architectural or domain change**, so it did not stop: `panel.tsx` lost its own `<dialog>` and passes the same words and the same handlers to the shared one.

## 9. Where the work departed from the plan

| | What, and why |
|---|---|
| SD-D1, "`put.ts` is not changed" | **It is, slightly.** Two of its functions are now exported, and one of three lines was added (`focusAfter`). From `question.tsx`, four names that were private are exported (`Answer`, `Run`, `sayOver`, `useSeenHeld`), two small functions added (`alone`, `isSaid`), and one flag: words already announced elsewhere are only seen. `place.ts` is not changed |
| SD-D8, Tab | Not in the plan. **Tab goes round inside the dialog, either way.** Two reasons: over a phone's sheet the sheet's own Tab handler caught the key, and nothing moved; and an existing test goes from Cancel to the acting button by Shift+Tab, which worked when the acting button was drawn first. The test is unchanged |
| SD-D9, the focus after an act | The plan kept what each handler did. **After an approval the focus went back to the button that asked, by then "Create draft"**, so a key held down pressed that. It now goes to the version's status, or, in a phone's sheet that covers it, to the tab shown |
| SD-D9, the page after an act | After a **press** the focus is given without moving the page; after a **key** the page is brought to it, as before (section 10, the pinched page) |
| SD-D5, held | CSA-1's CF-D13 (what is seen is held while a question stands) applies to the dialog too. The plan had not said so |
| A refused act | The words of the refusal are shown, as before. A refused discard now also gives the focus back, to the version's button; before, it was lost |

### Faults of this work, found and corrected before the pull request

| Found by | What | Corrected |
|---|---|---|
| M2, pinched | Opening the dialog moved what is seen, by up to 195 px across and 273 px down | It is opened in a corner of what is seen, then placed |
| M2, pinched to 3 | The safe choice could be outside what is seen | It is now part of what "shown" means |
| M3 | Over a phone's sheet, Tab did nothing | SD-D8 above |
| M4, Enter held | After an approval in the Checks tab, the browser gave the focus back to what asked for a moment, and a held key asked again. Nothing was approved by it | The dialog gives up the focus as it closes |
| M2, pinched | Cancelling a discard moved the page to the version's button | The focus is given without scrolling |
| **M7, written after looking for it** | **Pinched, taps that went on after an act met what had come to the place**: the examples after a discard, Restore a copy after a removal, and **a remaining project, which opened**. Nothing stored changed ([found/](confirmation-dialogs-evidence/found/)) | `focusAfter`; and what is seen is held |
| `composer-authoring.spec.ts`, unedited | Shift+Tab from Cancel | SD-D8 above |

### Mistakes in the new tests, corrected

They are listed because the first failing-first runs hold them ([failing-first/](confirmation-dialogs-evidence/failing-first/)); the final tests were run against `main` again.

- L2 looked for three routes by the wrong name. **Four of the 14 connected failures in the first run at `main` were that mistake**, not the application.
- M1 compared how far the page was scrolled. Content that arrives late above the control changes that; it now compares where the control stands.
- After a cancelled restore dialog, the focus was expected on "Restore a copy". It returns to what asked.
- M3 at A2UI 1.0 asked that 20 px or more of a long dialog's words not fit at 360 × 320. That version's words are shorter: 8 px do not. It now asks that some do not.
- "Nothing wider than the window" failed at 280 px on Projects. **The page itself is 296 px wide there, at `main` too** (SD-N2). It now asks that the dialog makes it no wider.
- **M1 and M6 could fail on a busy machine.** The probe looked for the acting button for 14 frames from the moment it was set, and a press that came later than that was "never seen". It happened once in the sweeps, at A2UI 1.0 with CI's fonts. Pressed 500 ms late on purpose, the old probe sees nothing and the corrected one sees the button. It now looks until it has seen it.
- Looking for more of the same kind found two: "Remove from the list" and the project menu did not wait for Projects' late picture (SD-N1), and M4 and M7 took what is stored after a fixed 350 ms. They wait for the picture, and until nothing more is being stored. **The final specs were then run whole again** (section 10).
- "Enter held" asked that nothing at all be pressed afterwards. A held key is pressed on whatever has the focus; it now asks that nothing stored changes and nothing is asked again.

## 10. Failing first, and corrected

| | `main`, `d1a0f92d` | here |
|---|---|---|
| **CF-N4**: Escape after a press on the words, nine questions at three sizes, and the Playground's | **28 of 28 fail** | 28 of 28 pass |
| **IS-RL-11, IS-RL-12**: `composer-confirm-dialogs.spec.ts`, A2UI 0.9.1 | **69 of 114 fail** | 114 of 114 pass |
| The same, A2UI 1.0 | Not run | 114 of 114 pass, with CI's fonts |
| **IS-RL-14**: `composer-local-confirm-dialogs.spec.ts`, the local-only build | **10 of 28 fail** | 28 of 28 pass, with this machine's fonts and with CI's |

**What repeated presses did at `main`** ([failing-first/](confirmation-dialogs-evidence/failing-first/)):

| | |
|---|---|
| Approve, from the Checks tab | **Approved**, at 320 × 568, 844 × 390 and 360 × 320; at 390 px wide with wider letters, or pinched to 2 or 3 |
| Approve a draft, from the phone's sheet | **Approved**, at 320 × 568 with wider letters |
| Discard draft | **Discarded**, at 320 × 568 |
| Remove from list | **Removed**, at 320 and 390 px wide, and pinched to 2 |
| Remove what was copied | **Removed**, at 390 px wide with wider letters, or pinched to 2 or 3 |
| Remove a project | **Removed**, at 390 px wide with wider letters |
| Publish to an agent group | **Published**, at 390 × 844; its button 4.6 px away at 844 × 390 |
| Stop publishing | **Stopped**, at 390 × 844 |

Some of these depend on where the control stands and on the gap; each happened in the runs kept here. The other failures at `main` are a button nearer than 36 px, a pinched page that moved, the focus, or a missing description. **The 63 that pass there** (45, and 18 connected) are acts aimed at and sizes where the two never met, which must keep passing.

## 11. The criteria

| | Result | |
|---|---|---|
| **CSA-AC1** | **Met** | 1,148 sequences of 2, 3 or 6 presses at six sizes, over both A2UI versions, in the middle, 1 and 6 px inside the edges, and by tap 6 to 15 px outside them where no other control is as near: nothing acted, nothing stored changed. The sweeps (280 to 1920 px wide, gaps of 1 and 3 seconds, a processor slowed four times, reduced motion, CI's fonts, pinches): **3,142 sequences more, and none acted** ([sweeps/](confirmation-dialogs-evidence/sweeps/)). The connected four: 12 of 12 cases, and nothing was asked of the authority. This is of the control that asks; for the safe choice pressed on, see SD-RL-3 |
| **CSA-AC2** | **Met** for the seven controls | 360 sequences pinched to 2, two controls to 3 and one to 1.5 as well, at the left and right and near the top, middle and foot of what is seen; every one at 1.5 and at 3 in the sweeps, 252 sequences more. **Not run pinched: the connected dialogs** (section 15) |
| **CSA-AC3** | **Met** | The least distance is 36.0 px, from the moment the button is in the document. Rounding hides nothing: **346 openings measured without it, with CI's fonts, at three sizes: 36.14 px at the least** ([clearance-not-rounded-ci-fonts.jsonl](confirmation-dialogs-evidence/passing/clearance-not-rounded-ci-fonts.jsonl)) |
| **CSA-AC4** | **Met** | Opening moves nothing, pinched included. Cancelled, the control is where it was pressed and what is seen is as it was |
| **CSA-AC5** | **Met** | Enter and Space two and three times, Enter held; Escape from the safe choice, from the acting button and after a press on the words; Tab and Shift+Tab stay in the dialog. The focus returns to what asked, or for a menu's item to the menu's button |
| **CSA-AC6** | **Met** | Pressed six times on the acting button, each acts once; then ten more presses at and around its place reach no control and change nothing. Connected: **one request to the authority**, and the authority holds it once |
| **CSA-AC8** | **Met** | An open data-field editor keeps what was typed; a question open in the inspector is cancelled when a dialog asks |
| **CSA-AC9** | **Met** | Mouse, tap, Enter and Space, each at once, through the handler that was there |
| **CSA-AC10** | **Met** in Chromium | Role, name and description, target height, axe with no finding; nothing cut or overflowing at 280, 320, 360, 390, 568 and 740 px wide. The two restore dialogs say what will happen in the question itself, so they have no separate description, as before |
| **CSA-AC11** | **Met** | Section 13 |
| **CSA-AC12** | **Met** | The acting button was outside what is seen in 16 openings: 4 in the spec, 12 in the sweeps, 6 of those pinched to 3. Each time words that are seen say where the button is, it is enabled, and one Tab brings it into view |
| **CSA-AC13** | **Met** | The seven acts carried out at `main` and here, at both versions: **every entry left in the browser's storage is the same**, 14 of 14, but for generated names and times ([stored/](confirmation-dialogs-evidence/stored/compared.txt)). The connected acts send the same requests, checked by the same test at `main` and here. The handlers now also return the sentence they already showed; none decides, stores, publishes or runs differently |

**The owner's particular points**

| | |
|---|---|
| Tall dialogs, 320 to 390 px of height | 844 × 390, 740 × 360, 640 × 320, 568 × 320 and 360 × 320: both buttons in view, the words scrolled above them |
| Letter widths | Letters 0.6 and 1.2 px further apart; and **the whole spec again with CI's own fonts**, at both versions |
| Motion | The shared spec runs with motion on; a sweep repeats 38 of its tests reduced, and the connected spec ran whole both ways |
| CSA-1 | Its own spec, unchanged but for CF-N4's added tests, passes: 159 of 159 at each A2UI version. CFR-1's, F-7's and the sticky bar's tests are in it |

## 12. Negative controls

Each takes one part of the correction away in a scratch copy, builds it, and runs the tests named for it ([controls/](confirmation-dialogs-evidence/controls/)). **All 14 are caught.**

| Decision | What was taken away | Tests that failed |
|---|---|---|
| SD-D3; S2 | Every dialog in the middle of the window, as before | **2** of 3: M1 |
| SD-D5; S4 | Opened where the browser would open it: a pinched page moves | **2** of 2: M2 |
| SD-D5; section 5 | Not said where an acting button outside what is seen is | **1** of 1: M2 |
| SD-D9; S8 | The focus starts on the acting button | **2** of 2: M3 |
| SD-D8 | What is behind the dialog hears Escape and Tab | **2** of 2: M3 |
| SD-D8 | Tab does not go round in it | **1** of 1: M3 |
| SD-D6; S6 | Nothing holds the acting button's place once it has acted | **2** of 4: M4 |
| SD-D4 | A tall dialog is as tall as its words, and leaves the window | **2** of 4: M3 |
| SD-D9; S8 | After an approval, the focus goes to the button that is the next step now | **2** of 2: M4 |
| SD-D9; S8 | Closed, the focus goes back to what asked until its owner moves it | **1** of 3: M4 |
| CF-D13; S4 | The browser's own scroll anchoring stays on while a dialog stands | **1** of 1: M7 |
| SD-D9; S4 | After a press that acts, the focus may move the page | **3** of 3: M7 |
| SD-D6; S1 | Pressed again while it runs, it acts again (the local-only build) | **4** of 4: L2 |
| S7 | A question already open stays under it | **1** of 1: M5 |

**Two were not caught at first, and the spec was changed, not the control.** At the sizes it used, no dialog was tall enough for its words to be cut, though short windows were asked for: 568 × 320 and 360 × 320 were added. And the focus given back for a moment to what asked was met only by chance: it is now looked at whenever the page changes. The corrected build passes both.

The scratch copy skips the type check that `next build` runs; the checkout's own builds and `tsc` do not.

## 13. The builds

Built from the commit of section 8 in the folder `main`'s were built in, with no uncommitted application file; every guard passes ([isolation/](confirmation-dialogs-evidence/isolation/)). Compared with `main`'s:

| Artifact | What differs |
|---|---|
| **Default (production)** | **Nothing but build identifiers.** 27 of 30 files are byte-identical; the other three are `404.html`, `index.html` and `index.txt`. Its guard: 30 files, none of 138 markers of experimental code |
| Experimental | The modules that hold the converted controls (Projects; its menus; Compositions, with its version menu) and `experimental/confirm/`. Elsewhere only the minifier's names and webpack's numbers |
| Local-only | The same, and the connected panel. Its guard: the local-only markers are in this artifact and not in the experimental one |

No workflow, deployment configuration, dependency or performance threshold was changed. The two Playwright configurations each gained the name of a new spec, nothing else.

## 14. Existing tests

No existing test, limit or threshold was changed. `composer-confirmations.spec.ts` gained CF-N4's test (Q10) and nothing else; a helper in `confirmations.ts` gained an optional setting, its value unchanged where it is not given.

| | Result |
|---|---|
| The existing specs that open one of these dialogs, A2UI 0.9.1 | **623 of 624.** The other, `composer-a6-3b-tabs.spec.ts` N6, compares two tabs' lists of projects and opens no dialog before it fails. It failed once, with the machine at nearly four times its capacity; **alone, 8 of 8 here and 8 of 8 at `main`**, side by side. Its cause was not established ([N6-again.txt](confirmation-dialogs-evidence/regression/N6-again.txt)) |
| Those of them that run at A2UI 1.0, with CI's fonts | **406 of 407**, and 3 skipped by their own conditions. The other, `composer-interaction-readiness.spec.ts` K6, did not find the app within 5 seconds of loading it, at nearly five times the machine's capacity; **alone, 6 of 6 here and 6 of 6 at `main`** ([dialog-openers-a2ui-1.0-ci-fonts.txt](confirmation-dialogs-evidence/regression/dialog-openers-a2ui-1.0-ci-fonts.txt)) |
| CSA-1's own spec | 159 of 159 at each A2UI version |
| The existing local-only specs, on the local-only build | 69 of 69 |
| The Composer's unit tests | 2,465 of 2,468 while six browser runs shared the machine; the other three, all in `conversion.test.ts`, met their 5-second limit. That file alone, its limit unchanged: 37 of 37 |
| `pnpm -r typecheck` | No errors |

**The complete suites, at both versions, with the performance tests and their thresholds, are CI's**, by the owner's instruction not to run all of it here as well.

## 15. Not measured, and what remains

**Not verified.** Each is a combination that was not run, not one that was run and failed.

| | |
|---|---|
| The connected dialogs | Pinched (M2, M7), with other letter widths (M6) and with a slowed processor. They were pressed at 390 × 844, 844 × 390 and 1440 × 900, with this machine's fonts and CI's, with motion and with it reduced, against the repository's synthetic authority. They are drawn by the same component as the seven that were |
| A2UI 1.0 | The sweeps, but for CI's fonts. The shared spec and CSA-1's ran at both versions |
| The section 6 gaps | Each gap, hold and number of presses was used, in rotation over the places pressed; **not every combination at every place** |
| Slowed processor | × 4, at two sizes. Not × 6 |
| A list open inside a dialog | Publish's group and Withdraw's reason are the browser's own lists. Escape there should close the list first; Chromium's list cannot be driven in these runs |
| A turn of the phone, or the on-screen keyboard, between two presses | If the window changes size, the dialog is drawn in the middle again, and the acting button may then stand where the finger is. As in the standard's section 12 |

**What remains, as limitations**

| | |
|---|---|
| **SD-RL-1** | Chromium on Linux, sizes and pinch emulated. Real devices, other browsers, browser zoom and screen readers are **A8's** |
| **SD-RL-2** | A person who scrolls or pans between two presses can bring the acting button to the place pressed. CC-RL-1, accepted, is the same |
| **SD-RL-3**, for the owner to weigh | **The safe choice pressed on and on** cancels, and the presses after it reach the page. Measured with 2, 3 and 6 presses ([stored/](confirmation-dialogs-evidence/stored/)): **no acting button was reached**, at `main` or here, and with a mouse at 1440 × 900 nothing but the safe choice. At 390 × 844, taps that go on after "Keep it" can reach **Finish restoring, which then finishes the restore**, and a project's card, which opens it. **Both as at `main`.** One is new here: after Cancel on the phone's sheet, "Add a data field", whose form opens; nothing is stored. CSA-1's CF-RL-6 is of this kind, but there nothing authored changes. The standard says nothing of what holds the safe choice's place once it has cancelled, so nothing was added |
| **SD-RL-4** | **A key held down** through an act is pressed on whatever has the focus next. Measured: the tab or status shown, "New project" (its form opens; nothing is made), "Restore a copy" (its file chooser). Nothing stored changes, and nothing is asked again |
| **SD-RL-5** | The words that say where the acting button is do not follow a scroll. CF-RL-5 is the same |
| **SD-RL-6** | After a refused approval the focus is on the version's status or the tab, not on the button that asked. Before, it was that button, or lost |

All earlier limitations and follow-ups stand: CC-RL-1, CF-RL-1 to CF-RL-7 (CF-RL-7, that the connected dialogs were CSA-2's, is now done), CF-N1, CF-N2, and what was assigned to A8 and to the reliability checkpoint. **CF-N3** goes to that checkpoint, **CF-N5** to A8 unconfirmed, and **CF-N6** stays deferred.

## 16. New findings, for the owner

None is corrected here.

| | What | Consequence | For Pilot A |
|---|---|---|---|
| **SD-N1** | On Projects, the picture beside the introduction is drawn after the page and is taller than the place kept for it: at 390 px wide, 280 px becomes 460 px. The rows for an unfinished restore move down by about 180 px. As at `main` | A tap aimed in that moment meets something else. The dialog still asks before anything goes | Low. A place of the right height would end it |
| **SD-N2** | At 280 px wide, Projects is 296 px wide: two buttons of the header do not fit. From 300 px it fits. As at `main` | It scrolls sideways | Low. The narrowest folded phones only |

## 17. State

| | |
|---|---|
| Completed | A, B, C and D, in that order, with their tests; the evidence; this record. About 3 h 55 min of the 4.5 hours |
| Pull request | One draft, opened when this record was committed. It starts the one CI run; the result is not in this record, which was written before it |
| Next | If CI passes, **independent acceptance**. If it fails, the result is kept and the work stops for the owner's decision; it is not run again |
| Not done, by instruction | A merge, a deployment, an activation, CSA-3's receipts, PJS-1, CSA-4. Production was only read |
| Practices | gstack, pstack and tstack were **read as text at fixed revisions; nothing of them was installed or run** ([skills/revisions.md](confirmation-dialogs-evidence/skills/revisions.md) says what was taken from each) |

## 18. Accepted, integrated and closed

Sections 1 to 17 stand as written. Evidence: [confirmation-dialogs-closure-evidence/](confirmation-dialogs-closure-evidence/).

### 18.1 Acceptance

The owner accepted CSA-2 at `35803639bb6933a828e954b85a2aa9cf223698c9` on the independent review ([../confirmation-dialogs-review/REVIEW.md](../confirmation-dialogs-review/REVIEW.md), `a21c5813`, **ACCEPT**), and authorized the merge, its verification and this closure. The review is preserved unedited at `115bfc45`: 36 of 36 checksums.

| Finding | Now |
|---|---|
| **RV-1**, the CI history was in no record | **Written: section 18.2** |
| **RV-2**, which is **SD-RL-3** | **Accepted by the owner as Class 3B, within its documented conditions**: section 18.4 |
| **RV-3**, **RV-4**, **RV-5** | **A8**: section 18.5 |

### 18.2 The pull request's CI, the failure and its authorization (RV-1)

Section 43 of the decisions allowed one run, and said that the work stops if it fails. It failed, and the work stopped.

| | First run | Second run |
|---|---|---|
| Run | **52037814039**, attempt 1 | **52056601705**, attempt 1 |
| Head | `7416517733952d2fc3a3703cae2c2225c250e06b` | `35803639bb6933a828e954b85a2aa9cf223698c9`; the merge tested was `bca3b199`, tree `1519e43d` |
| Result | **Failed**, at the experimental browser tests | **Passed**, every job that runs on a pull request |
| Units; web; smoke; agent | 4,647; 109, 4 skipped; 294; 91 | The same |
| Experimental | **2 failed**, 2,131 passed, 5 skipped | 2,133 passed, 5 skipped |
| Local-only; local agent | **Did not run** | 97; 10 |
| Logs | Preserved with the review, in [ci/](../confirmation-dialogs-review/ci/), and byte-identical to GitHub's as downloaded here | The same |

- **What failed:** one of CSA-1's tests, `Q2 Discard the outline 390x844 pinched to 3`, once at each A2UI version. It pressed none of its six places (`Expected: >= 6`, `Received: 0`). Nothing acted wrongly; nothing was checked there either. The log did not say why each place was passed over. The failure did not come back in repeated local runs, here or at `main`.
- **What the owner then authorized**, on 27 December 2026: **one test-only diagnostic commit and one new CI run**, with every assertion, threshold and required press kept, no wait, retry or skip added, and no change to the application, the builds or the workflows.
- **What was done:** `35803639` changes `e2e/composer-confirmations.spec.ts` and `e2e/confirmations.ts`, and nothing else. The test now says in the log why it does not press a place. **The application is the same in both runs**: the trees of `apps/`, `packages/` and `.github/` are identical at both heads.
- **What it found: nothing to explain.** In the second run, and in main CI, all six places were pressed every time.
- **The cause is not established.** The passing runs do not show that it is gone, and the review notes that the diagnosis changes that one test's timing a little. No evidence of a fault of the product was found. **It is kept for the reliability checkpoint.** If it comes back, the log's lines that begin `Q2 not pressed:` say what was found.
- **Added 29 December 2026. It came back, and the cause is established:** a race in the test's own set-up, which `main` has too. It is not a fault an ordinary use of the
  product was seen to meet. The lines above did their work: they gave the diagnosis. **That this first failure had the same cause is likely, not proven:** its log says only that
  nothing was pressed. The cause, the evidence and the two waits that correct it: [A7-CORRECTIONS.md](A7-CORRECTIONS.md), section 8.

### 18.3 The merge, main CI, the artifacts and production

Before merging: the candidate, `main`, the reviewed tree and the required CI were as accepted; no review comment stood.

| | |
|---|---|
| **Merge commit** | **`efa45d91c8317f1caf9c13e8b0f6db7d4d33ed7e`**, 2026-12-27T09:44:14Z, the call pinned to the accepted head |
| Parents | `d1a0f92ddb869b528ee083353fb734120652adff` and `35803639bb6933a828e954b85a2aa9cf223698c9` |
| **Tree** | `1519e43da5cd094c3444871c14e5d5b989a876e7`, **the accepted head's** and the tested merge's |
| **Main CI** | Run **52089938765**, `push`, **attempt 1: every job passed**, to 11:56:44Z. Nothing was rerun. Its counts are the accepted head's |
| Performance | Strip 1.0788, Overview 1.6546; at the accepted head 1.0335 and 1.6601 (limits 1.35 and 2.1). Nothing recalibrated |
| Default artifact, built at the merge | Against `main`'s before it: per-build values only; unexplained 0. **It carries nothing of CSA-2** |
| Experimental and local-only | Against the accepted head's: per-build values and, in one file, the minifier's one-letter names; unexplained 0. The guards pass |
| **Deployment** | The existing integration deployed the merge: deployment **`e26020f2`**, version **`a09b9a5d`**, 100% since 09:46:30Z. Its settings are `867f251b`'s. Nothing was deployed by hand |
| **Served** | 29 files: the 24 scripts, style sheets and fonts are byte-identical to before; the pages differ in the build id and render key. Clean of the 138 markers. The same 29, byte for byte, after main CI |
| Hosted AI; authority | **Off**; **absent**, `/api/authority` 404 |

**Production's behavior does not change with CSA-2, and no connected execution is activated or authorized.**

### 18.4 SD-RL-3, accepted as Class 3B

The safe choice of a dialog, pressed on and on, cancels, and later taps can reach the page. What was measured, on emulated phones:

- **Finish restoring**, after "Keep it" on Remove what was copied: it finishes the restore, so the copy the person chose to keep joins the list of projects, from which it can be removed. Seen once at `main` and once here in this record's evidence; the review did not reach it in 9 sequences on each.
- **A project's card**, after "Keep it": the project opens. The same at `main`.
- **"Add a data field"**, after Cancel on the phone's sheet: its form opens, and nothing is stored. **Correction to section 15, which calls it new here: it is not.** The review reached it at `main`.

No acting button was reached, at `main` or here. The acceptance covers these conditions and no others.

### 18.5 What the acceptance does not cover, and what is carried

The review's evidence is emulated Chromium on Linux, partly on a newer Chromium than CI's. Its section 3 says what it did not run and its section 7 which criteria it read and did not repeat. **It could not establish which five experimental tests are skipped**: the log does not name them, only that their number was the same in both runs. It is the same in main CI.

| | |
|---|---|
| **To A8** | **RV-3**: after Remove project at 844 × 390 the page stood 204 px from where it was, its cause not established; so "nothing moves after an act" was shown pinched, and does not hold there. **RV-4**: in the Checks tab, with the control partly under the panel's tabs, it stood 11 or 26 px away after cancelling, not compared with `main`. **RV-5**: three Enters at once on a project menu's "Remove…" leave the focus on the page body, as at `main`. **CF-N5**, CFR-4, CFR-5, CF-RL-1, and everything assigned before: real devices, browsers, screen readers, browser zoom |
| **To the reliability checkpoint** | **The unexplained Q2 failure** (explained on 29 December 2026: section 18.2); **CF-N3**; that a failed CI run keeps no Playwright report; O-4 and all assigned before |
| **To connected-execution readiness**, not Pilot A | **Not verified:** Publish and Stop publishing on a pinched page; Withdraw with wider letters and with a slowed processor; any of them beyond the sizes tried. The review filled Approve and Withdraw pinched to 2 and 3, and Approve, Publish and Stop with wider letters and at four times slower. To carry with it: repeated taps where Withdraw asks can reach the dialog's own Reason list; no reason was chosen by them, and the acting button stayed disabled |
| Deferred, or kept as they are | CF-N6; SD-N1, SD-N2 (at `main` too); CF-N1, CF-N2 |
| Limitations that stay | SD-RL-1, SD-RL-2, SD-RL-4 to SD-RL-6; CC-RL-1 to CC-RL-3; CF-RL-1 to CF-RL-6; O-1 |
| The inherited exception | `a6-2-evidence/main-ci-failure`, 27 of 28. Every other manifest verifies in full |

### 18.6 Found after the merge, not corrected

GitHub's automatic Copilot reviewer posted four comments at 09:55Z, after the acceptance, which did not consider them ([post-merge/](confirmation-dialogs-closure-evidence/post-merge/)). They do not reopen CSA-2, and no reply was posted.

| | |
|---|---|
| **SD-N3**, for the owner to place | **Remove project may not be announced to a screen reader**: its words are shown with announcing turned off. Read in the source, where it looks right; not tried. At `main` before, nothing was said or shown at all |
| **SD-N4**, for the owner to place | **When a discard is refused, the page may scroll on a pinched page**: the focus goes to the version's button by the ordinary call, not the one that holds the page still. Read in the source; not tried. Nothing is discarded |
| Two on the evidence tools | That `what-changed.py` can take a changed number for one of webpack's, and that `mirror.py` can miss a file only an entry script names. **Neither affects a result here**: asked again without those allowances, no difference beyond the per-build values and one-letter names, and no reference to a file not mirrored ([tools-checked.txt](confirmation-dialogs-closure-evidence/isolation/tools-checked.txt)). The tools stay as they are |

### 18.7 Closed

**CSA-2 is merged and formally closed, and the plan is ready to go on to CSA-3, which needs its own authorization.** Nothing in CSA-3, CSA-4, the reliability checkpoint, A7 or A8 has begun. The records are documentation-only commits on the implementation branch after the merge, with no new pull request: `115bfc45` the review, then the closure.
