# The V6 close: the record

The close of V6, as planned in [V6-CLOSE.md](V6-CLOSE.md) and authorized at V6e's acceptance
([ACCEPTANCE.md](ACCEPTANCE.md), section 13). One consolidated draft pull request on `claude/vibrant-shannon-v2fuf0`,
based on `main` at `ed8c481` (V6e's merge), with groups A, B, C and D in separate commits. Its head and exact-head CI
run are in the pull request's description. It stops for the final independent review and the owner's acceptance and is
not merged before that review.

**The final review** ([../v6-final-review/REVIEW.md](../v6-final-review/REVIEW.md), at `2efce6c`) accepted V6 with one
bounded condition, C-1, a notice that never left. The owner accepted its verdict and product assessment; C-1 is corrected
on this pull request (section 11) and goes to a targeted independent acceptance. **V6 is recorded as the final major
visual milestone**, subject to C-1's closure and the final integration.

Everything here is in the experimental build (and the local-only build, which contains it). The default build's
application files are unchanged (section 7). No gate, rule, approval, publication, confirmation, protocol schema,
catalog, emitter, renderer, pin, authority or runner changed.

---

## 1. Closure against every item

| # | Item | Result | What changed | Tests and evidence |
|---|---|---|---|---|
| A1 | The deferred focus move yields | **Done** | `focus-later.ts`: every deferred focus move in the experimental workspace goes through one helper. A move happens only if focus has not moved since it was asked for (or was lost), no key, press or wheel turn happened since, and no newer move was asked for. A fallback move never displaces another. The six compensating waits V6a and V6c added to the V5 journey tests are removed; the readiness wait for the resize observer stays | `composer-v6-close.spec.ts` A1 (failing first); `focus-later.test.ts` (10); [evidence/v6-close-a-failing-first.txt](evidence/v6-close-a-failing-first.txt) |
| A2 | R2: waiting by intent, not DOM focus | **Done** | A settled Try again is shown only to a designer still waiting on it: the repeated draft on the stage; nothing pressed, typed or scrolled since; no dialog or sheet open; nothing selected; focus on Try again or nowhere. Otherwise the draft, text, selection and scroll stay | A2: New… open, the Inspector sheet at 390 px, a selection in a field, a scrolled stage |
| A3 | R3: repeatable announcements, phone feedback | **Done** | Announcements are cleared and set again, so the same outcome twice is said twice, under the name the draft had when Try again was pressed. A try that is ready and not shown takes the Keep bar's sentence, with Show, covering no control | A3; screen `21-build-draft-notice-docked-390` |
| A4 | R6: replacing a refused draft | **Done** | A passing try replaces a refused draft only once the designer has moved on from it | A4: its Inspector open; a name being typed |
| A5 | Focus after contextual navigation | **Done** | After a Used in link, focus goes to the journey's name; after "Leave it waiting", to the step's Choose a screen…; arriving in Build with focus nowhere, to the page's name, as a fallback that never overrides V6a R1's return to an older page's link | A5 |
| B3 | Refusals | **Done** | What is wrong, then what to do, then why behind a closed disclosure. The count is the rules named. A component the design system can't draw is said as a gap in what it draws; one it doesn't have is said as such; neither as a broken rule. Criterion 3 amended | B3 (three cases); V6b's criterion 3 test; [evidence/v6-close-b-failing-first.txt](evidence/v6-close-b-failing-first.txt) |
| B4 | The toast | **Done** | While a draft is on Build's stage, the toast is docked in its Keep bar, in room of its own. Elsewhere it is placed clear of the bars at the window's foot, the Inspectors and the focused control (`toast-place.ts`) | B4: a tall draft, a short draft, a short window and a journey, at 1440 and 390 px |
| B5 + R1 + R4 | Names and tries | **Done** | A kept name is made unique; a blank name keeps the proposed one; an example's copy is never offered the example's name. Tries, their numbers and their settling live with the project's drafts (`session.ts`), so alternates stay told apart after leaving Build. The selected try is shown on the stage and in the Inspector, and a change names the try it came from. No version history | B5, R1 and R4, across leaving Build and a reload |
| B6 | Reuse | **Done** | "Start a new composition…" opens New composition with the screen's name and, where New composition offers it, its purpose, and says its layout, actions and approval are not carried. The conversion stays deferred; no conversion control exists | B6; V5's Reuse test |
| R5 | A retried first request's plan | **Done** | Try again of a first request reuses the plan it was made with and makes no second planning call. In the shared `app/state.tsx` this is gated to the experimental build | R5, with a synthetic planner that would answer differently the second time |
| F | The first visit adapts | **Done** | With a model: "What do you want to make?" leads, with Describe a screen… and Outline a journey…; the examples follow. With none: the examples lead, with one short line saying why, then the guided build, then the journeys. On a phone the primary way to start is in view without opening the list | F at 1440 and 390 px, both cases; D3's ordering test; screens 02 and 10 |
| W1 | Busy states say why | **Done** | Draft it and another draft's Try again carry a description saying a draft is being made | W1 |
| W2 | "Example replay" worded accurately | **Done** | With a hosted model available, choosing Example replay is said as a choice, not as "no model is connected" | W2 |
| W3 | The no-model outliner | **Done** | A journey written as a list of clauses is outlined as its steps (`outliner.ts`), with nothing invented | W3; `outliner.test.ts` |
| W4 | A step's draft named after the step | **Done** | | W4 |
| W5 | No duplicate live thumbnails behind New… | **Done** | No thumbnail starts drawing behind an open modal dialog or sheet; drawing resumes once it closes | W5 (the count measured) |
| W6 | "Made by" from the answering model | **Done** | Made by names the model that answered, where the reply says. Where nothing was drafted, the label is "Answered by" (D3) | W6; B3's unsupported-component test |
| W7 | L4: "Preview only, not run" | **Done** | Walk through says a dialog's opener or Cancel "doesn't move this journey on" | W7 |
| K | A compact Keep bar on short windows | **Not done** | Section 4 | Section 4 |
| C1 | The stage reachable by keyboard | **Done** | Where a scroll container scrolls and nothing in it takes Tab, it becomes a named region with a tab stop (`useKeyboardScroll`). Applied to Build's stage and the journey's main area. The `scrollable-region-focusable` exclusions in B1's and V6e's axe runs are removed; both run every rule | C1 (two); [evidence/v6-close-c1-negative-control.txt](evidence/v6-close-c1-negative-control.txt) |
| C2 | Repository's phone layout | **Done** | Measured with the demo repository through the local agent: its two columns made the older page's body scroll sideways at 390 and 320 px. They now stack below 680 px; axe passes at 390, 320 and 1440 px | C2; [evidence/v6-close-c2-repository.txt](evidence/v6-close-c2-repository.txt); three `c2-repository-*` screens |
| D1 | Element baselines re-recorded | **Done** | 531 / 831 and 598 / 1,368, the close's own counts (section 6) | [evidence/v6-close-d1-budget.txt](evidence/v6-close-d1-budget.txt) |
| D2 | The integrated regression | **Done locally**; CI in the pull request | Section 7 | Section 7 |
| D3 | Final screens | **Done** | 114 screens, read as one product; six corrections (section 3) | `screens-close/`; [evidence/v6-close-d3-screens.txt](evidence/v6-close-d3-screens.txt) |
| D4 | Browsers and assistive technology | **Recorded** | Chromium only; two manual scripts (section 5) | [V6-SAFARI.md](V6-SAFARI.md), [V6-VOICEOVER.md](V6-VOICEOVER.md) |
| D5 | The performance watch | **Done** | Row 7 (V6e's merge) recorded; no CI run started for it | [V6.0.md](V6.0.md) section 16 |
| D6 | The independent review | **Pending** | The close stops for it | |

**Kept as recorded, not chased.** V6a's unexplained local click timeout and V6c's unexplained unit-test failure did not
recur in the close's runs. Neither has an invented cause.

---

## 2. What a designer now meets

- **First visit with a model:** "What do you want to make?", two ways to start, then examples and journeys. Composer
  reads as a place to make things.
- **First visit with none:** the examples first, with one line saying why and how to change it, then the guided build
  and the journeys to start from. Nothing implies an example replay is live generation.
- **Drafting:** Try again never takes the designer's work, focus, selection or scroll; a try that arrives while they
  are elsewhere waits in the Keep bar's sentence. Tries keep their numbers and are told apart.
- **Refusals:** what is wrong in a sentence, what to do, and why only on request.
- **Overlays:** notices, the Keep bar, sheets and dialogs cover no actionable content and interrupt nothing.

---

## 3. The final screens, read as one product (D3)

`screens-close/` holds every V6 destination at 1440, 1024, 820 and 390 px, dark and light, and the representative
states at 1440 and 390 px:

| Screens | Widths | What they show |
|---|---|---|
| `01-projects` | all four, both | Projects |
| `02-build-first-visit-model` | all four, both | Build's first visit with a model |
| `03-build-draft` | all four, both | A draft on the stage, with its Keep bar |
| `04-journey-storyboard` | all four, both | A journey in Storyboard |
| `05-design-system` | all four, both | Design system's components |
| `06-compositions` | all four, both | Compositions |
| `07-playground` | all four, both | Playground |
| `08-agents` | all four, both | Agents |
| `09-connected-publish` | all four, both | Connected Publish, through the local runner (local-only build) |
| `10-build-first-visit-no-model` | 1440, 390, both | Build's first visit with no model |
| `11-build-refused` | 1440, 390, both | A refused draft |
| `12-build-unavailable` | 1440, 390, both | A request for a component the design system does not have |
| `13-journey-overview` | 1440, 390, both | Overview |
| `14-walk-through` | 1440, 390, both | Walk through |
| `15-new-dialog` | 1440, 390, both | New… |
| `16-design-system-button`, `17-…-rules`, `18-…-checks` | 1440, 390, both | A component, Rules, Checks |
| `19-build-two-tries`, `20-journey-position`, `21-build-draft-notice-docked` | one each | Two tries; a twenty-step journey's Position; a notice docked in the Keep bar at 390 px |
| `c2-repository-*` | 390 before and after, 320 after | Repository on a phone (C2) |

**Six corrections the screens found**, each with a test that failed first
([evidence/v6-close-d3-screens.txt](evidence/v6-close-d3-screens.txt)):

1. A rule refusal's sentence broke after its colon, leaving the rule and a lone period on the next line.
2. A drawing gap's sentence broke the same way after "It needs".
3. Where nothing was drafted, the Inspector said "Made by" over a model that made nothing; it says "Answered by".
4. At 390 px a draft's long name pushed the panel toggles onto a second toolbar row (129 px). The name now
   ellipsizes, its meta wraps under it, and the toggles stay on the one row (B1's accepted truncation).
5. New…'s Options, note and no-model line started 14 px left of the request's text; they line up with it.
6. With no model, "Walk me through a first build" sat between the heading and the line saying why; the why now comes
   first, then what the examples are, then the guided build.

**Seen and left as they are**, with the reason:

- **"Not kept" appears in four places** on a draft (toolbar, stage, list, Inspector). Each panel can be shown alone
  (the list and Inspector are sheets on a phone), so each says it. Reducing it is a visual change best decided with
  users.
- **The Tooltip gap card** gives its catalog reason in the catalog's own technical words. It is honest, and rewording
  it is catalog work.
- **With no model, the journeys sit below the fold on a phone.** The examples lead, by the owner's direction for F.
- **The quiet guided-build button** sits slightly in from the copy above it: its own padding, which is its target.
- **The wordmark** is upper-case in the dark screens and plain in the light ones: the light screens use the "plain"
  header appearance, a setting, not a defect.

---

## 4. K: not done

**What K asked:** a compact Keep bar on short windows, only if it can be had without bringing back the fault the
current bar fixed. **It is not done**, and nothing was traded for it. **The owner accepted it as a documented
limitation** after the final review, which found no material usability or accessibility defect in the bar as it is. It is
not to be redesigned.

**What the bar measures now** (Chromium, the close's final build, a passing draft selected):

| Window | Layout | Keep bar | Bar height | Buttons |
|---|---|---|---|---|
| 1440 × 900, 1024 × 768 | Fixed frame, the stage scrolls | Stuck to the stage's foot | 60 px, one row | 40 px |
| 390 × 844 | Fixed frame | Stuck | 110 px: the sentence on its own row, as V6b set it | 44 px |
| 1440 × 600 | Fixed frame | After the artboard | 60 px, one row | 40 px |
| 640 × 512, 844 × 390 | The page scrolls as a document | After the artboard | 60 px, one row | 40 px |

**Why there is nothing left to compact.** On every window 600 px tall or less, the bar is already one 60 px row: its
40 px buttons with 10 px above and below, and the sentence beside them. A compact version could only remove that padding
(about 16 to 20 px) or the sentence. The sentence now carries two things a designer needs: "Try N is ready" with Show
(A3), and the docked notice (B4). The padding is what keeps the 40 px targets clear of the bar's edge.

**Why it stays after the artboard.** At 640 × 512 the page scrolls as a document under a stuck application bar of
96 px. A stuck 61 px Keep bar as well would leave 512 − 96 − 61 = 355 px for the artboard, the case V6b corrected because
the bar covered the artboard's lower fields. Sticking only the buttons, with the sentence left in the flow, would split
one labelled group across two layout contexts, which needs `display: contents` on an element with `role="group"`. WebKit
has a history of dropping such elements from the accessibility tree, and this environment has no WebKit to check the
current behaviour. A bar that might lose its grouping for VoiceOver users is the trade the owner ruled out.

**What a designer gets:** on a short window, the Keep bar directly after the artboard, one row, reached by scrolling or by
Tab, with its targets and visible focus unchanged.

---

## 5. Browsers and assistive technology (D4)

**Checked:** Chromium (Playwright's), at the widths above, in both appearances, with axe in the suites that run it.

**Not checked:** WebKit (Safari, iOS), Firefox, any screen reader. Axe results and assertions on live-region text are
not screen-reader testing and are not presented as such.

**Scripts for the owner or a tester:**

- [V6-SAFARI.md](V6-SAFARI.md): about 30 minutes. R2, A1, B1's compact toolbar, V6e's moves, C1, B4 and C-1, inert
  thumbnails and focus return, with a table to record each result; then an iOS section on a real iPhone, and storage
  observations made over days, recorded apart from the checks. It uses `e2e/manual/serve-synthetic-model.mjs`, a loopback-only
  server for the experimental build that answers with a scripted model, so a draft can be made in Safari without any
  paid inference.
- [V6-VOICEOVER.md](V6-VOICEOVER.md): the first visit, a draft and Try again, a refusal, keeping, a journey and its
  moves, the Storyboard strip, Walk through and its heading, the panels and stage, and one pass over the headings and
  landmarks of Compositions, Design system, Playground and Agents, with what VoiceOver should say.

The final review's additions to both scripts (its section 8) are made. **No manual verification has been performed**:
neither script has been run.

Running both is a **Pilot A readiness requirement** (section 9).

---

## 6. Measurement (D1, D5)

**The new baselines.** The V5 budget's stage-element baselines are now 531 / 831 (twelve steps, strip / Overview) and
598 / 1,368 (twenty), in place of V5's 1,056 / 1,357 and 1,123 / 1,894. The tolerance stays 1.25, so the gate is now at
most 663 / 1,038 and 747 / 1,710 elements, where it was 1,320 / 1,696 and 1,403 / 2,367. The mounted counts stay exact (6,
12, 6, 20). The timing method, the watch ranges and the limits (strip 1.35, Overview 2.1) are unchanged. The same counts
were measured on V6e's merge in CI. The close's own changes leave them as they are (section 7).

**The watch.** Row 7, V6e's merge: strip 1.06, Overview 1.56, inside both ranges.

---

## 7. Verification (D2)

**The full local regression,** on the close's final tree (one run, after every correction):

| Check | Result |
|---|---|
| Composer unit tests | 1,302 of 1,302 |
| Types (`tsc --noEmit`) | Clean |
| Experimental suite, both A2UI projects | 803 passed, 3 skipped (the existing guards for the older protocol version), none failed or flaky, in 18.2 minutes. V5 budget: counts exact (6 / 12, 6 / 20; stage 531 / 831 and 598 / 1,368), strip 1.01, Overview 1.40 |
| Default build | `check-default-artifact`: "30 files clean of 98 markers". Built in the same worktree as `main`'s default build (`ed8c481`), 24 of its 30 files are byte-identical; the other six differ only by Next's build id, its per-build request id and the webpack runtime's file name, whose content is byte-identical. Built in another worktree, three entry chunks also differ in webpack module ids, which Next derives from absolute paths; with those set aside they are the same |
| Web, smoke and agent-mode suites on the default build | Web 109 passed, 4 skipped; smoke 81 passed; agent mode 82 passed |
| Local-only build | "out-local carries all 4 runner markers; out-experimental carries none"; the local suite 59 passed |

None failed or flaky. The commands, counts and the byte comparison are in
[evidence/v6-close-full-regression.txt](evidence/v6-close-full-regression.txt).

**Exact-head CI** is in the pull request's description.

---

## 8. Every test change

**New:** `e2e/composer-v6-close.spec.ts` (A1 to A5, B3 to B6, R1, R4, R5, F, W1 to W7, C1, C2, D3, and C-1's four tests,
section 11), each written to fail first; `focus-later.test.ts`; `outliner.test.ts`. C-1's correction changed no existing
test; its first CI run led to one test change, in `composer-v6c.spec.ts` (section 11, "CI").

**Existing tests changed**, each to the new behaviour, none loosened:

| File | Change | Why |
|---|---|---|
| `composer-v5-journeys.spec.ts` | Six waits for Composer's deferred focus move removed, and the `frames` helper with them; the resize-observer readiness wait kept | A1 makes the application yield; the waits compensated for its absence |
| `composer-v5-journeys.spec.ts` | Reuse: "Start a new composition…", and only the name and purpose go with it | B6 |
| `composer-v6b-b1.spec.ts`, `composer-v6e.spec.ts` | The `scrollable-region-focusable` exclusion removed from their axe runs | C1 fixes the defect; both now run every rule |
| `composer-v6b.spec.ts`, criterion 3 | What is wrong first, then what to do, the rationale behind a disclosure | B3 |
| `composer-v6b.spec.ts`, first visit | With a model the first heading is "What do you want to make?", the examples' heading after it | F |
| `composer-v6b.spec.ts`, criteria 1, 2 and 6 | Made by is exactly the answering model | W6 |
| `composer-v6b.spec.ts`, two M1 tests | The first try is "Try 1" once a second exists | R1, R4 |
| `composer-v6b.spec.ts`, criterion 5 | An example's copies are named "… 2" and "… 3", never the example's own name | B5 |
| `composer-v5-drawing.spec.ts` | The stage-element baselines (section 6) | D1, the owner's decision 4 |

In the close's own spec, two tests had their setup corrected before they passed (W4 and W5) and two measurements were
corrected without loosening what is asserted (B4's short draft, W5's phone sheet); the B evidence file states each.

---

## 9. Limitations and Pilot A readiness requirements

**Limitations that remain:**

- Chromium only; no screen reader (section 5).
- K (section 4).
- A drag in Overview works with mouse and pen; on touch, the move is Move to… (V6e, accepted).
- The remembered step and drafts are on this device only, by design.
- The Tabs component keeps its honest wireframe until native Tabs exists.
- Rules that apply to a whole category show the rule's general wording on a component's page (V6c).
- Hosted generation stays off in production; every model answer in these tests and screens is synthetic.

**Pilot A readiness requirements**, as the owner confirmed them after the final review. None has been met yet:

1. **Structured provenance**, so what a screen came from survives the conversion and save and restore.
2. **F2 and renderer fidelity.**
3. **Screen-to-composition conversion.** Central to the product proposition: without it a pilot tests two separate
   tools. Its priority within the agreed implementation sequence is kept.
4. **Save and restore**, since work lives in one browser's storage.
5. **Appropriate model access**, so participants can use the creative path, not examples only.
6. **Real Safari, VoiceOver and iOS touch verification:** the Safari script in real Safari on macOS, the VoiceOver
   script with VoiceOver, and the script's iOS section on a real iPhone, each recorded. The storage observations
   (section 10 of the Safari script) are recorded separately, over days, and are not checks of one sitting.

Each of 1 to 5 is under its own authorization; none is started.

**For functional planning, not this pull request:** an own project has no Playground or Agents destination (the final
review's N-9); a participant sees them only in the Sample. Whether an own project should have them is evaluated during
functional planning, not as another visual milestone.

---

## 10. Criteria not met

- **K** is not done (section 4); the owner accepted it as a documented limitation.
- **D6**, the independent review: done ([../v6-final-review/REVIEW.md](../v6-final-review/REVIEW.md)), accepted by the
  owner with its one condition, C-1, now corrected and awaiting its targeted acceptance (section 11).
- Every other item in [V6-CLOSE.md](V6-CLOSE.md) is done. The departures from V6.0 recorded at V6a to V6e stand as
  accepted; the close adds none beyond criterion 3's amendment (B3), which the owner directed.

---

## 11. The final review's condition, C-1: a notice that never left

**The finding** ([../v6-final-review/REVIEW.md](../v6-final-review/REVIEW.md), section 6). After some ordinary mouse
actions the notice stayed on screen for good: "Kept…" after keeping a draft shorter than the stage with the mouse, and
"Opened…" when a project's first draft was refused. A regression from `main`, introduced by B4's docking.

**Reproduced here first**, at `69183f4`'s code, with a frame-by-frame probe of the notice's node, its place and the
pointer events it received (evidence: [evidence/v6-close-c1.txt](evidence/v6-close-c1.txt)), matching the reviewer's trace
(`evidence/out/c6-toast-trigger.txt` in the review):

- **Keeping a short draft.** On Keep the notice was drawn in the Keep bar for one frame, under the resting pointer, and
  Chromium sent it `mouseover` with no move of the pointer, so it counted as hovered. The bar then went, and the notice
  was drawn anew floating, where it ignores the pointer: no leave ever came, and its six seconds never ran. Nine seconds
  later it was still there.
- **A refused first draft.** "Opened…" floated, then was drawn anew in the refused draft's bar under the pointer still
  resting where **Draft it** had been pressed: `mouseover`, no move, held. Twelve seconds after the draft it was still
  there.

**The correction** (`apps/composer/experimental/shell/notices.tsx`, the toast only):

1. **The pointer holds the notice only by moving over it.** The hover hold now begins on `mousemove` over the notice,
   not on `mouseenter`. A notice drawn under a pointer that does not move is not being looked at; one the designer moves
   the pointer onto is held as before, and released when the pointer leaves.
2. **A change of place ends the hover hold.** Docking, undocking or moving to another draft's bar draws the notice anew;
   the old node's hover goes with it, so the hold is cleared there and the time left runs. The pointer holds the new node
   again by moving onto it. In the same place, focus holds the notice only if focus is still in it: Chromium says
   `blur` when a focused node goes, but a browser that does not would otherwise leave the same kind of hold behind. No
   path found here moves the notice while focus is in it; Safari step 6.2 and the existing focus checks cover it.

Nothing else changed: the notice's places (B4), its six seconds, Escape, its one button, failures and refusals (which are
never toasts and stay until dismissed) and every announcement are as they were.

**Tests** (`e2e/composer-v6-close.spec.ts`, "C-1", every press a real pointer press that leaves the mouse where it
pressed):

| Test | At `69183f4`'s code | Corrected |
|---|---|---|
| Keeping a short draft: "Kept" is still there at three seconds, gone by six | **Failed**: still there | Passed |
| Keeping a short draft with another left, then showing that one: the notice moves into its bar and is gone within eight seconds of Keep | **Failed**: still there | Passed |
| A refused first draft: "Opened" moves into the draft's bar under the pointer and is gone within eight seconds of opening | **Failed**: still there | Passed |
| The control: a pointer moved onto the notice holds it past seven seconds; moved off, the notice stays at least the second left, then goes | Passed | Passed |

The probe, run again on the corrected build, shows "Kept" gone at 6.2 s and "Opened" at 5.9 s.

**Adjacent checks**, on the corrected build: the whole close spec, V6a's (criterion 17's notices and their held
failures among them) and V6b's specs, and the two toast checks in the D1.3a and V5 journey specs (section 7 of the
evidence file); Composer's unit tests; types; the default and local-only artifact checks. The full regression and the
screens were not repeated, as the owner directed; the correction changes no layout.

**Safari:** steps 6.4 to 6.6 of [V6-SAFARI.md](V6-SAFARI.md) repeat the two cases and the control with a real mouse.

**CI.** The first exact-head run, on `deafe80`, passed everything but one test of 810 in the experimental suite:
`composer-v6c.spec.ts`, "at 390 and 320 px the older pages scroll no sideways either", which timed out pressing "Open
the mapper" in Design system's rail because the button was hidden. C-1 does not reach that path: Design system has no Keep
bar, so the notice never changes place there, and a floating notice was held the same way before and after. The test
passed 6 of 6 locally on the corrected build.

The cause, most likely: on Back from an older page, Design system draws the rail at once, but opens its Technical details
with the deferred focus move that puts focus back on the link (A1), a frame or two later. Recorded frame by frame here, the
rail showed with Technical details closed for about 30 ms, and about 160 ms with the processor slowed six times. The test
reads whether Technical details is open and, if not, presses its summary; read inside that gap, the press lands after the
application has opened it and closes it again. A person cannot press within those frames, and the gap could not be hit
from outside the page here, so this rests on the timeline and CI's failure, not on a reproduction.

**The change**, test only: after Back, the test now expects focus on the link that opened the older page, as the test
before it already does at 1440 px. That is what V6c specifies, and it holds only once Technical details is open. No
assertion removed or loosened. The test passed 6 of 6 again, and the whole V6c spec, 32 tests over both A2UI versions,
passed. The application is unchanged; opening Technical details with the rail rather than with the focus move would close
the gap in the application too, and is left as it is, outside C-1's bounds.

**N-1 to N-9**, the review's nonblocking observations, are kept as they are, for evaluation with real users or with the
functional work they belong to; none is implemented here. N-1 (the floating notice sits over the panel toggles for its
six seconds) is unchanged by C-1.
