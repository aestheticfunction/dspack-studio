# The V6 close: a bounded plan

The owner asked, at V6e's authorization ([ACCEPTANCE.md](ACCEPTANCE.md), section 12), for everything carried to the
V6 close to be consolidated into one bounded plan, so that the close finishes V6 rather than opening another visual
redesign. This is that plan. The owner authorized it at V6e's acceptance ([ACCEPTANCE.md](ACCEPTANCE.md), section 13)
and decided the four questions of section 3 before implementation began. What the close did, item by item, is in
[V6-CLOSE-RECORD.md](V6-CLOSE-RECORD.md).

**What the close is.** Corrections to what V6a to V6e built, already approved in substance, plus the integrated
regression, the final screens and the independent review the owner scheduled for the close.

**What it is not.** No new destination, view, navigation mode or visual direction. No change to the V5 workspace's
model (Overview, Storyboard, Screen, Outline, Walk through). No F2, C5c, `x-source` provenance, conversion, save and
restore, portability, native Tabs or catalog expansion; each keeps its own authorization. No infinite canvas, zoom,
pan or branching. No change to governance, approval, publication, the authority, the runner, protocol schemas,
catalogs, emitters, renderers or pins. The default build is unchanged.

---

## 1. The items

Every item carried to the close, where it was decided, and what "done" means. Nothing else enters the close.

### A. Interaction correctness

These are application corrections in shared code. They come first because the deferred focus move has already cost
several CI runs to test synchronization patches.

| # | Item | Decided | Done when |
|---|---|---|---|
| A1 | **The deferred focus move yields.** Composer's focus move after a mode switch (Edit and Walk through, a view change) must not override a more recent intentional focus change or navigation | Owner, at V6a's acceptance ([V6.0.md](V6.0.md) section 17); ACCEPTANCE.md sections 7, 8 and 11 | A failing-first test focuses something between the switch and the deferred move and keeps it; the waits that V6a and V6c added to tests for this move are removed, and those tests still pass |
| A2 | **R2: waiting by intent, not by DOM focus.** Whether the designer is still waiting on a draft is decided by interaction state; the draft is never switched under an open dialog or Inspector sheet; selection, text, scroll and editing context are kept | M1 review; ACCEPTANCE.md section 8 | Tests for an open New… dialog, an open Inspector sheet at 390 px, a selection in a text field and a scrolled stage while a retry settles |
| A3 | **R3: repeatable announcements and phone feedback.** The same outcome twice is announced twice; a visible, unintrusive completion signal on phones | M1 review | A test that settles two identical outcomes and reads two announcements; a 390 px screen of the completion signal, which covers no control |
| A4 | **R6: replacing a refused draft** is consistent and never destroys active work | M1 review | Tests for a refused draft replaced while its Inspector is open, and while a name is being typed |
| A5 | **Focus after contextual navigation** returns to where the designer came from | V6b review, carried | A test for each contextual link Build offers that leaves Build and comes back |

### B. The creative path (Build)

All approved in V6b's review conditions or carried from it ([ACCEPTANCE.md](ACCEPTANCE.md), sections 7 and 8).

| # | Item | Done when |
|---|---|---|
| B3 | **Refusals:** what is wrong, then what the designer can do, then the rationale behind a disclosure; the rule count matches the rules shown; a missing renderer or unsupported component is not worded as a rule breach; criterion 3 updated | Tests for a rule refusal, a renderer gap and an unsupported component; every gate and privacy safeguard unchanged |
| B4 | **The toast** is lifted only while the Keep bar is actually stuck, and never covers the Keep bar, the artboard's content, a focused control or an Inspector field | Measured with a tall draft, a short draft and a short window, at 1440 and 390 px |
| B5 + R1 + R4 | **Names and tries.** A kept screen's name is unique or told apart; a blank name keeps the proposed name; copied examples follow the same rule. The try number and settling information live on the draft's own record, so alternates stay told apart after leaving Build; the selected try is shown on the stage and in the Inspector; same-named source drafts are told apart, without version history | Tests across leaving Build and returning, and a reload |
| B6 | **Reuse:** where a screen cannot be carried, the action reads "Start a new composition…", with the name and a supported purpose filled in and nothing implying structure, actions or approval were carried. The conversion stays deferred | A test of the label, the prefilled fields and the absence of any carried-over claim |
| R5 | **A retried first request** reuses its original planning context, with no second planning call | A failing-first test with a synthetic planner that would answer differently the second time |
| F | **The first visit adapts:** with a model, describing a screen or journey leads; without one, examples and journey starting points lead; examples stay in both; on a phone the primary way to create is found without opening the list | Screens with and without a model at 1440 and 390 px; a test of the order |
| W | **Wording and identity carried from V6b's review:** busy states say why; "Example replay" worded accurately; the no-model outliner's splitting and naming; a step's draft named from the step's title; no duplicate live thumbnails behind New…; "Made by" from the model that answered, where known; L4, "Preview only, not run" leading with "This doesn't move the journey on" | One test per item; the thumbnail count behind New… measured |
| K | **A compact Keep bar on short windows**, only if it can be had without bringing back the accessibility fault the current bar fixed | Done or recorded as not done, with the reason; never at the cost of a target size or focus visibility |

### C. Accessibility and layout

| # | Item | Done when |
|---|---|---|
| C1 | **The stage is reachable by keyboard** when a screen has nothing to tab to (`scrollable-region-focusable`) | The rule is no longer excluded in B1's and V6e's axe runs, and they pass |
| C2 | **Repository's phone layout**, not measured in V6c | Measured at 390 and 320 px; nothing scrolls sideways; axe passes |

### D. Measurement and final verification

| # | Item | Done when |
|---|---|---|
| D1 | **Element-count baselines re-recorded.** The budget's baselines are still V5's (1,056 / 1,357 / 1,123 / 1,894 stage elements); V6 measures about half (531 / 831 / 598 / 1,368 on V6e). The proposal: record the close's measured counts as the new baselines and keep the 1.25 tolerance, so the gate tightens to about 1.25 × the close's counts. The mounted counts stay exact, and the timing limits (1.35 and 2.1) and method are unchanged | The new baselines in `composer-v5-drawing.spec.ts`, with the measurement they came from |
| D2 | **The integrated regression:** Composer's unit tests, types, the default build's suites, the experimental suite at both A2UI versions, the local-only suite, `check-default-artifact`, the isolation check | Green exact-head CI |
| D3 | **Final screens:** every V6 destination at 1440, 1024, 820 and 390 px, dark and light | One folder, read and listed in the close's record |
| D4 | **Browsers and assistive technology** (decisions 2 and 3 below) | Recorded honestly: what was checked, where, and what was not |
| D5 | **The performance watch** keeps its rows from merges that happen anyway (rows 7 onward); no CI run is started for it | The rows recorded |
| D6 | **The independent review** of the integrated V6, scheduled by the owner for the close | Its findings preserved and answered before final acceptance |

**Kept as recorded, not chased:** the unexplained local click timeout (V6a) and the unexplained unit-test failure
(V6c) stay recorded without an invented cause; if either recurs during the close, it is investigated then.

---

## 2. The sequence

1. **A, interaction correctness**, with failing-first tests. A1 first, because it removes the cause of the
   synchronization patches; then A2 to A5.
2. **C, accessibility and layout.**
3. **B, the creative path**, in the order B3, B4, B5 with R1 and R4, B6, R5, F, W, K.
4. **D, measurement and verification**: re-record the baselines after A to C settle the stage, then the full local
   run, the screens, the draft pull request and exact-head CI.
5. **Stop** for the independent review and the owner's final V6 acceptance.

Focused tests during each group; one full local run before pushing; one exact-head CI unless a failure needs a fix.
Corrections found by the screens are batched before CI.

---

## 3. The owner's decisions

Asked at V6e's checkpoint, decided at its acceptance (2026-12-11), and recorded here before any implementation.

| # | Question | Decision |
|---|---|---|
| 1 | One pull request or two | **One consolidated pull request.** Groups A, B, C and D stay separately identifiable in its commit history. No intermediate acceptance unless a genuine architectural or product decision arises |
| 2 | WebKit | **Chromium-only verification is accepted in this environment.** The close provides a concise manual Safari script covering R2, B1 and the relevant interaction scenarios. Actual Safari verification remains a **Pilot A readiness requirement**; nothing is reported as verified in WebKit |
| 3 | A screen-reader pass | **A concise VoiceOver script.** Actual assistive-technology testing remains a **Pilot A readiness requirement**. Axe results and live-region text assertions are not presented as equivalent to screen-reader testing |
| 4 | The baselines' tolerance | **The new measured baselines with the existing 1.25 tolerance.** The mounted-thumbnail counts stay exact; the calibrated timing method and the timing thresholds (1.35 and 2.1) are unchanged |

**The owner's further directions for the close**, recorded with the decisions:

- **A1 is an application correction.** The deferred focus move has caused enough test corrections and CI cycles: the
  application changes, so that a deferred focus never overrides a more recent intentional interaction, selection,
  navigation or editing operation. Compensating waits are removed where genuinely obsolete; waits that express a real
  application readiness stay; no assertion is weakened.
- **Draft arrivals and retries** keep the designer's active document, typed text, selection, scroll position and
  editing context. The remaining M1 refinements are implemented as specified, without a version-history system.
- **The first visit (F)** finally answers the owner's original concern that Composer's landing was dated, uninviting
  and confusing: with a model, describing a screen or journey is the dominant start; without one, examples and journey
  starting points that work lead; examples stay in both; the primary way to create is immediately found, phones
  included; limitations are explained briefly and in context; example replay is never implied to be live generation.
  Composer should read as a creative application with governance underneath, not a governance application with
  creativity added.
- **Reuse stays honest;** the conversion stays deferred.
- **Overlays:** notices, announcements, sticky bars, dialogs, sheets and the Keep bar never obscure actionable content
  or interrupt active work. Target sizes and focus visibility are never traded for less chrome.
- **D:** every V6 destination at the specified widths in both appearances, including first visits, creative work, long
  journeys, refused and unavailable states, Design system, Compositions, Playground, Agents and connected Publish,
  reviewed as one product. Focused failing-first tests; visual corrections batched before pushing; one final full local
  run; one exact-head CI unless a genuine failure needs a fix; no CI run only for documentation or the performance
  watch.
- **The checkpoint:** the close's own draft pull request with closure against every item here, green exact-head CI,
  the final screens, the new baselines, the three artifacts verified, the Safari and VoiceOver scripts, the remaining
  limitations and Pilot A readiness requirements, and an account of any criterion not met. Then a stop for the final
  independent review and the owner's acceptance; the close is not merged before that review.

---

## 4. After the close

V6 is the last major visual milestone. After its acceptance, no further visual milestone starts without evidence from
actual users ([V6.0.md](V6.0.md) and the owner's roadmap direction). The work turns to Pilot A's functional
prerequisites (structured provenance, F2, the conversion, and save and restore, each under its own authorization) and
the scheduled capability tracks.
