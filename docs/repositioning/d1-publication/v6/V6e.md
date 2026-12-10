# V6e: long journeys

The owner authorized V6e after V6d's integration ([ACCEPTANCE.md](ACCEPTANCE.md), section 12): section 10 of
[V6.0.md](V6.0.md) and its criteria 21 to 23, with O5 (the selected step remembered on this device). It changes how a
designer reorders and finds their place in a long journey. Overview, Storyboard, Screen and Walk through stay the
interaction model; nothing is added to them but the move itself. This file covers:

- what V6e built;
- how it meets criteria 21, 22, 23, O5 and R5;
- where it departs from V6.0's text, and why;
- every test it added or changed;
- its verification, its screens and its known limitations;
- the bounded plan for the V6 close ([V6-CLOSE.md](V6-CLOSE.md)).

| | |
|---|---|
| Based on | `main` at `e256f46`, #183's merge |
| Authorized by | The owner's acceptance of V6d and authorization of V6e (2026-12-10) |
| Commits | `5c74a50`, the tests, written to fail first; `b11841c`, the code; `1f8cca6`, two V6e assertions corrected and one V5 test updated for O5 (section 4); then #183's integration record, and this record with its screens and evidence |
| New | `apps/composer/experimental/shell/journeys/position.tsx` (the Move to step form, shared by the Inspector and Overview), `place.ts` (the remembered step) and `place.test.ts`; `e2e/composer-v6e.spec.ts` (11 tests, run at A2UI 0.9.1 and 1.0) |
| Edited | Under `apps/composer/experimental/`: `shell/journeys/model.ts`, `edits.ts`, `inspector.tsx`, `journey-stage.tsx`, `workspace.tsx`, `workspace-css.ts`; `workspace/storage.ts` (one device-only record kind). Their unit tests. The experimental Playwright config (the V6e spec in both A2UI projects). One V5 test (section 4) |
| Not built | The V6 close and everything it carries (section 7). F2, C5c, `x-source` provenance, the conversion, save and restore, and portability are not started |
| Unchanged | The default build. No journey, screen or flow format; no shared or synchronized record; no approval, publication, governance rule, catalog, emitter, renderer, protocol schema or pin. Walk through, the step sentence, moves-on rows and ends behave as in V5 |

---

## 1. What V6e built

### Move to step N, in the step's Inspector

A **Position** section, between the step's moves-on rows and Remove step:

- **"Step 18 of 20"**, the step's place now.
- **Move to step**, a number field with "of 20" beside it, and **Move**. Enter in the field moves too. Step 18 to step 2
  is one move.
- **Move earlier** and **Move later**, V5's two buttons, unchanged in name. At either end the one that cannot act is
  `aria-disabled` and keeps focus when pressed.
- A status line (`role="status"`): "Moved to step 2 of 20." Typing the step's own place says "It is already step 18."
  A failed save says "The move wasn't saved. The step is where it was."

A number outside the journey, a blank, a word, a fraction or a negative is refused with **"Enter a step from 1 to
20."**, under the field, tied to it by `aria-describedby` and `aria-invalid`; focus goes to the field to put it right,
and typing again clears it. Nothing moves.

After a move the step stays selected, focus stays on the control used, the step line and the strip follow it, the
strip scrolls its card whole into view, and Overview shows it selected and in view.

A move rewrites only the order of the journey's steps (`moveStepTo` in `model.ts`, one save through V5's `commit`).
Every step keeps its own fields: title, sentence, screen, moves-on, end. The journey keeps its id, name and
everything else. Walk through starts from the new first step.

**No keyboard shortcut.** Alt+Left and Alt+Right move through browser history; nothing on the strip, in Overview or in
the Inspector takes them, and no other browser-reserved combination is bound. The strip now ignores any arrow press
with Alt, Ctrl or Meta held, so the browser keeps them.

### Overview move

In Overview's bar, beside Cards and Outline, **Move step 9…** acts on the selected card.

- **By keyboard.** Move step 9… starts a move and puts focus on the cards. The arrow keys, Home and End choose the new
  place (down and up move a row), Enter puts it there, and Escape leaves it where it was. Leaving the cards cancels the
  move. Clicking a card during a move aims the move at it. Outside a move, the arrow keys select cards exactly as in V5,
  and Enter opens nothing during a move.
- **What is announced.** A polite live region:
  - at the start: "Moving step 9, “Step 9 title”. Use the arrow keys, Home and End to choose its new place; Enter puts
    it there; Escape leaves it where it was.";
  - each aim: "Step 9, moving: now step 4 of 12, before “Step 4 title”." ("after …" when it goes later; "back at step
    9, where it was" on its own place);
  - the end: "Moved to step 5 of 12." or "Step 9 left where it was."
- **What is shown.** The moving card has a dashed border; a 4 px bar marks the gap it would go to, before or after a
  card. A bar fixed to the bottom of the stage repeats the state ("Moving step 10. Now step 5 of 20") with the keys,
  **Put it here** and **Cancel**, so the move can also be finished by pointer.
- **By pointer** (mouse or pen). Dragging a card shows the same bar at the gap under the pointer: the nearer half of
  the nearest card decides before or after. Releasing moves it; Escape, or releasing where it started, leaves it. The
  stage scrolls when the pointer nears its top or bottom. A press that moves less than 6 px is still a click. A drag
  selects no text, starts no native drag, and neither selects nor opens the card it ends on; the thumbnails stay inert
  and nothing is dispatched.
- **On touch** (`pointer: coarse`), the control reads **Move step 9 to…** and opens the same Move to step form as the
  Inspector, with Cancel. A touch drag across the cards scrolls them and never starts a move.

### The strip's continuation

Under the strip, at its two ends, **"← 16 earlier"** and **"1 later →"**: the number of cards not wholly visible on
each side, recounted as the strip scrolls, resizes or follows the selection. A side with none shows nothing. Both are
`aria-hidden`: the strip's listbox already announces "step 18 of 20", so nothing is said twice. The selected card is
kept whole in the strip when navigating and after a move.

### The remembered step (O5)

Reloading, or reopening the project, brings Build back to the journey it last showed, on the step that was selected.

- **Kept by the step's id**, so reordering never changes which step comes back. If the step was removed, the step that
  took its place comes back (or the new last one).
- **Per project, on this device only.** One record kind, `journeyPlace`, through the project's scoped store: journey
  id, step id and position, and nothing else (no title, sentence, screen or anything typed). It is removed with the
  project's other records when the project is deleted. Another project never sees it.
- **Forgotten** when Build leaves the journeys for anything else, so a reload returns to that instead.
- **Ignored safely** when the journey is gone, the record is malformed or an id could leave its scope: Build opens at
  its start, without an error. Storage that the browser refuses leaves Build as V5 had it.
- **Not kept** for the sample's example workspace. It is never in the flow, so the default build, the local agent's
  save route and every shared record are untouched. Within a session, V5's rule is unchanged: another journey opens at
  its first step.

---

## 2. The acceptance criteria

| # | Criterion ([V6.0.md](V6.0.md), section 12) | How V6e meets it | Evidence |
|---|---|---|---|
| 21 | Move to step N: step 18 to 2 in one action; Earlier and Later work; no Alt+arrow or browser-reserved shortcut; out-of-range refused; the step stays selected, whole in the strip and in Overview; the move announced | Section 1. Journeys of 3, 9, 12 and 20 steps, first to last and back, forward and backward across several positions; every step's fields, the journey's fields, moves-on, ends and Walk through's order kept | V6e tests 1–4; unit tests in `model.test.ts`; screens 02, 03, 04 |
| 22 | Overview move by keyboard (Move, arrows, Enter, Escape) and pointer, with live messages; touch offers Move to… | Section 1. Live messages give the proposed position and its neighbour; V5's keys outside a move | V6e tests 5–7; screens 05, 06, 07, 08 |
| 23 | The strip shows continuation counts at its ends | Counted at 1440, 820 and 390 px, on the first, middle and last step, and after scrolling by hand; earlier + later + whole cards always 20 | V6e test 8; screen 01 at every width |
| O5 | The selected step persists across reloads, on this device only (owner decision) | Section 1: by id, after a move elsewhere, a removed step, another journey, leaving the journeys, a removed journey, a malformed record, another project | V6e test 9; `place.test.ts`; `storage.test.ts` |
| 24 (R5) | The Tabs thumbnail keeps the honest fallback, tagged and legible | Unchanged since V6a: native Tabs does not exist yet, so Tabs keeps its wireframe and its tag. V6a's test 14 still covers it | `composer-v6a.spec.ts` test 14, in the full suite |
| 26 | Light and dark: axe colour contrast in both appearances | Axe at WCAG 2.2 A and AA, every rule including contrast, while moving in Overview and in the Inspector's Position section, dark and light; no horizontal scroll at 1440, 1024, 820 and 390 px. One rule is left out, as in B1's spec: `scrollable-region-focusable` on the stage, carried to the close (section 7). The moving card's first look, at reduced opacity, failed contrast and was replaced by a dashed border before commit | V6e tests 10, 11 |
| 27 | V5 is not regressed | V5's journeys, layout and drawing specs pass; one V5 test changed, for O5 (section 4) | Section 6 |
| 28 | Boundaries | `check-default-artifact` clean and the default build unchanged apart from per-build ids; the local-only isolation passes; no contract, catalog, emitter, pin, authority or runner change | Section 6 |

---

## 3. Departures from V6.0's text

1. **The live message's wording.** V6.0 section 10 gave "Step 14, moving. Now before step 4." V6e says "Step 14,
   moving: now step 4 of 20, before “Step 4 title”." It states the proposed position in the same terms the result
   uses ("Moved to step 4 of 20."), and names the neighbouring step, which a number alone does not identify. This is
   the owner's "meaningful announcements of the current and proposed positions".
2. **One Move control in Overview's bar, not one on each card.** Each card is an option in V5's listbox, and an option
   cannot hold its own button without becoming nested interactive content (axe's `nested-interactive`). One control
   acting on the selected card also adds no tab stop or element per card, so the mounted-element budget is unchanged
   in kind (section 6). Selecting a card and pressing Move is the same two steps as a per-card button.
3. **A visible moving bar.** Not in V6.0's text: while a keyboard move is under way, a bar at the bottom of the stage
   shows where the card would go, with Put it here and Cancel. It gives a sighted keyboard user the same state the
   live region gives a screen reader, and a pointer way to finish a move started by keyboard.
4. **Touch is detected by `pointer: coarse`.** A device whose primary pointer is coarse gets Move to… and no drag; a
   mouse or pen gets the drag. A laptop with a touch screen and a mouse gets the drag and the keyboard move, and can
   still use the Inspector's Move to step.

---

## 4. Tests

**Written first** (`5c74a50`), against `main`'s code ([evidence/v6e-failing-first.txt](evidence/v6e-failing-first.txt)):

- `model.test.ts`: 5 new tests (moving step 18 to 2 keeping every field; forward and backward to the ends; the same
  or an outside position leaves the journey as it is; reading a typed position; the moving and moved words). All 5
  failed (39 others passed).
- `place.test.ts`: 5 new tests (kept by id and found after a move; a removed step; a removed journey, a malformed
  record, another project or an unsafe id; forgotten when Build leaves the journeys and removed with the project; a
  store that throws). The file failed to load: `place.ts` did not exist.
- `storage.test.ts`: 1 new test (the `journeyPlace` record holds two ids and a position and nothing else). It failed.
- `e2e/composer-v6e.spec.ts`: 11 tests. Run against `main`'s build in the `composer-experimental` project, all 11
  failed, each on a control or message V6e adds.

**The browser tests** (each runs at A2UI 0.9.1 and 1.0, so 22 runs):

1. Move to step N takes step 18 to 2 of 20 in one move and keeps everything else; Move earlier and Move later; focus
   on the control used; the step selected, whole in the strip and in view in Overview.
2. Outside positions refused with the range ("21", "0", "two", blank, "2.5", "-1"); the same position; Enter in the
   field; Alt+Left and Alt+Right taken by nothing on the strip, in the field, on Earlier or in Overview.
3. Journeys of 3, 9 and 12 steps, first to last and back, and across several positions.
4. A step's moves-on, its end and Walk through's order survive a move.
5. Overview by keyboard: Move…, the arrows, Home, End, rows, Enter, Escape, leaving the cards, the bar's buttons, and
   V5's keys outside a move, with every live message.
6. The pointer: a drag to a new place; a short press is a click; Escape and dropping in place leave it; no text
   selected, nothing opened, nothing drawn or dispatched.
7. On touch (390 × 844, `hasTouch`): Move to… instead of a drag, refusal of an outside position, and a touch drag that
   only scrolls.
8. The strip's counts at 1440, 820 and 390 px, visual only, and the selected card whole.
9. O5: the step back after a reload, by its id, in every case of section 1.
10. and 11. Axe while moving, in Overview and the Inspector, dark and light; no sideways scroll at four widths.

**Changed in `1f8cca6`**, each listed; no assertion was removed or weakened:

- **V6e test 1:** the second press on Move earlier, at the first step, is now made with the keyboard (Enter), because
  Playwright will not click an `aria-disabled` button; the test still checks that focus stays and nothing moves.
- **V6e test 5:** after ArrowDown from the first place, the expected message is "back at step 5, where it was" when
  four cards fit across a row (so one row down is the card's own place), and "now step 5 of 12" otherwise. The test
  had assumed a row width.
- **`composer-v5-journeys.spec.ts`, "a stale name stays until Remove"** (about line 494): after a reload the test
  clicked the journey and pressed ArrowRight to reach step 2. With O5, the reload brings the journey back on step 2
  itself, so the test now checks "Step 2 of 3" directly. That is O5's intended behaviour, accepted by the owner; the
  rest of the test, about the stale name, is unchanged.

**Unit totals:** Composer's unit tests are 1,277, eleven more than `main`'s 1,266.

---

## 5. Screens

36 screens in [screens-v6e/](screens-v6e/), at 1440 × 900, 1024 × 768, 820 × 1180 and 390 × 844 (touch), dark and light
(the light files end in `-light`). A twenty-step journey throughout.

| Screen | Shows | Widths |
|---|---|---|
| `01-storyboard-continuation` | Step 18 selected; the strip's "16 earlier" and "1 later" (at 390, step 10: "9 earlier", "10 later") | All four |
| `02-position` | The Inspector's Position section: "Step 18 of 20", Move to step, Move earlier and later (at 390, in the Inspector sheet) | All four |
| `03-moved` | After Move to step 2: the status, the step whole in the strip, "16 later" | 1440, 1024, 820 |
| `04-out-of-range` | "40" refused: "Enter a step from 1 to 20." under the field | 1440 |
| `05-overview-moving` | A keyboard move under way: the dashed card, the bar at its gap, the moving bar with Put it here and Cancel | 1440, 1024, 820 |
| `06-overview-drag` | A pointer drag held over its new place | 1440 |
| `07-overview-move-to` | Touch: Move step 9 to… opens the form | 390 |
| `08-overview-moved` | Touch: after the move, the card at step 2 and selected | 390 |

---

## 6. Verification

| Check | Result |
|---|---|
| Composer's unit tests | 1,277 of 1,277 (79 files) |
| Types | `tsc --noEmit` clean |
| V6e's browser tests | 22 of 22 (both A2UI projects) |
| The journeys' existing tests, run on V6e's build | V5's journeys, layout and drawing specs, V6a, V6b and B1: all passed once the V5 test of section 4 expected O5's restored step |
| The full experimental suite, locally, at `b0fac7e`'s code (both A2UI projects, 4 workers) | 749 passed, 3 skipped (the existing guards for the older protocol version), none failed or flaky; 10.5 minutes |
| The V5 budget, locally | Counts exactly 6 / 12 and 6 / 20. Strip 1.09, Overview 1.63: inside both watch ranges. The stage has 4 more elements on the strip (531 and 598 at 12 and 20 steps, against 527 and 594) and 3 more in Overview (831 and 1,368, against 828 and 1,365): the strip's two counts and their wrapper, and Overview's live region and the move's wrapper. Timing thresholds unchanged |
| Default artifact | "30 files clean of 98 markers"; byte-identical to `main`'s default build apart from Next's three per-build ids ([evidence/v6e-default-artifact.txt](evidence/v6e-default-artifact.txt)) |
| Local-only artifact | "out-local carries all 4 runner markers; out-experimental carries none" ([evidence/v6e-local-artifact.txt](evidence/v6e-local-artifact.txt)) |
| Visual inspection | All 36 screens read: counts match what is off screen; the moved step whole and selected; the drop bar, the dashed card and the moving bar legible in both themes; the out-of-range message under its field |

Exact-head CI is recorded in the pull request's description.

---

## 7. Known limitations

- **Chromium only.** WebKit is not installed here and installing it is not authorized; Firefox was not run.
- **No screen reader.** The announcements are checked as text in the live region and the status line; how a screen
  reader voices them was not heard.
- **Touch is inferred from `pointer: coarse`** (section 3, item 4); a hybrid device gets the drag.
- **The drag is mouse and pen only.** On touch the move is Move to…, by design.
- **The stage's scroll region is not reachable by keyboard** when a screen has nothing to tab to
  (`scrollable-region-focusable`). V6e's axe runs leave that one rule out, as B1's do; it is corrected at the close,
  and the exclusion is removed then.
- **The remembered step is per device.** By design (O5): it is never shared, synchronized or exported.

---

## 8. What stays scheduled

[V6-CLOSE.md](V6-CLOSE.md) gathers everything carried to the V6 close into one bounded plan: B3 to B6, M1's
refinements R1 to R6, the first visit's hierarchy, the deferred-focus correction, the stage's keyboard reach,
the toast and repeatable announcements, Repository's phone layout, the element-count baselines, browser and
accessibility verification, and the remaining wording and identity refinements. F2, C5c, `x-source` provenance, the
conversion, save and restore, and portability keep their own authorizations.
