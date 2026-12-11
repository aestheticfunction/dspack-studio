# V6: the final independent product and design review

**Target:** draft PR #185 at `69183f474eafaeeba11b032206e9c41ceb050a62`, on `main` at
`ed8c481930110d7276941330a884d2a3412465d4`. Exact-head CI run 48714068132.

**Verdict: ACCEPT WITH CONDITIONS.** One bounded condition (section 6, finding C-1). No merge blocker.

| Question | Answer |
|---|---|
| Is V6 ready to integrate? | Yes, with C-1 corrected. It is a small regression the close itself introduced; nothing else stands in the way. |
| Is the visual redesign sufficiently complete? | Yes. End it here. |
| Is Composer ready for Pilot A now? | No. Only after its existing prerequisites (section 8). |

This review changed no implementation code, merged nothing, deployed nothing and started no further milestone.

---

## 1. Executive product assessment

Composer now reads as one professional, designer-facing application. The original concern (dated, uninviting, confusing)
is resolved:

- **It says what it is.** The first page leads with "Design the screens your agents show people", shows a real journey
  drawn beside it, and gives the product's model in three steps that match the navigation: explore in Build, make it
  reusable in Compositions, approve it for agents.
- **It invites making something.** With a model, Build's first visit asks "What do you want to make?". With none, it
  leads with examples and says why in one line. Neither asks for words it cannot use.
- **It is one application.** One top bar, one layout (list, stage, Inspector), one vocabulary for status, in both
  appearances and at every width I checked.
- **It is honest.** Wireframes are labelled, gaps are named, an example replay is never presented as generation,
  approval on this device is never presented as publication, and the simulated agent is called simulated.

Where it is still thin is capability, not design, and each gap is already scheduled:

- **The middle of the creative path.** A kept screen does not become a composition: only its name and purpose carry
  over. The product says so plainly, but this is where the promised path (explore, make reusable, approve) breaks.
- **What an agent receives** is only visible in the Sample. A designer's own project has no Playground or Agents.
- **Work lives in this browser only** until save and restore exists.

---

## 2. Exact head and evidence

| Check | Result |
|---|---|
| PR #185 | Open, draft, mergeable. Head and base match the request; the base is the tip of `main` |
| CI 48714068132 | Success on the exact head, first attempt. `test` and `protocol-p0` passed; `production-hosted-ai-off` skipped as configured |
| CI counts | Composer unit 1,302; experimental suite 803 passed, 3 skipped; smoke 81; agent mode 82; local 59; web 109 passed, 4 skipped |
| My builds | Experimental, local-only and default at the head; default and experimental at the base. All exit 0 |
| How I looked | Fresh Chromium profile per run, my own fixtures, my own synthetic model answering on loopback. No paid inference |

The first impression (section 3) was written before I read `V6-CLOSE-RECORD.md`, the two manual scripts or any of the
implementation's screens. The notes are preserved unedited in `evidence/out/first-impression-notes.txt`.

---

## 3. Independent first impression

What a newcomer understands, from the product alone:

| Question | Understood? | From what |
|---|---|---|
| What Composer is | Yes | The first page's heading and its drawn journey |
| Why they would use it | Yes | "Checked against its own rules as you work", and deciding which versions an agent may use |
| What they can create | Yes | Build's list defines screen, journey and composition in three sentences |
| How to begin | Yes | Three ways to start a project; then one primary action in Build, in view on a phone |
| Screen, journey, composition | Mostly | Screen and journey are clear at once. Composition stays abstract until the Sample is opened |
| Why rules and approval matter | Mostly | A refusal names the rule and what to do; "Approve it for agents" says why. The consequence is only seen in the Sample's Agents page |
| What an agent receives | Partly | The Sample's Agents page shows it well ("Could use now", "Not yet", each with a reason). An own project cannot reach it |

Three things a newcomer would still have to be told: what "A2UI 0.9.1" means, why Compositions starts empty after
screens have been kept, and that Playground and Agents exist only in the Sample.

---

## 4. The integrated designer experience

**Projects and onboarding.** Clear proposition, one dialog to create a project (name, design system, optional
description), honest note that some shadcn/ui components are wireframes. Arrival in Build is immediate.

**Build.**

- **First visit** adapts as specified, at 1440 and 390 px.
- **Drafting** is one dialog and one Keep bar. The Inspector follows the order a designer asks in: what you asked for,
  who made it, its purpose, its checks, what to keep it as.
- **Two passing drafts** are "Try 1" and "Try 2". Neither is called better. The numbers survive leaving Build.
- **Refused:** what is wrong, what to do, and why behind a disclosure. **Not drafted:** the request is kept.
- **Example replay** is worded as a choice when a model is available, and never as generation.
- **Toward compositions:** "Start a new composition…" opens a form prefilled with the name and purpose and says the
  layout, actions and approval are not carried. Honest; the conversion is the scheduled work.

**Journeys.** Outline, then Overview, Storyboard, Screen and Walk through. On a fourteen-step journey: move by number,
by Move earlier and later, by Overview's keyboard move and by pointer drag all worked; the strip says how many steps are
off its edge; the selected step is kept across views and a reload. Walk through says nothing is sent, moves on when the
chosen action is pressed, and Escape returns to Edit.

**Compositions** (Sample). Gallery, authoring, structure and Inspector are polished. Version menu, Create draft and
Withdraw approval are clear. Withdrawal is confirmed in the Inspector with its consequences spelled out.

**Design system.** Components with specimens and Drawn, Wireframe and Gap labels; Rules in sentences with the source
behind Technical details; Checks run in the browser. The four states (described, drawn natively, drawn as a specimen,
operable) are told apart.

**Playground and Agents** (Sample). "Real: the screens. Simulated: the agent and its tools." This is where Composer's
distinct value is easiest to see.

**Publish.** A tab of a composition's Inspector, not a destination. Experimental build: "Not published. Publishing
needs a connected authority." Local-only build without its runner: "Can't reach the authority… nothing can be sent."

**Transitions between destinations:**

| Transition | Result |
|---|---|
| Screen to journey ("Used in" link) | Opens the journey on that step, focus on the journey's name |
| Screen to Compositions (Reuse) | Works; carries name and purpose only, and says so |
| Approval to eligibility | Withdrawing v4 of "Hotel results" moved it from "Could use now" (4 to 3) to "Not yet" (4 to 5) in Agents, and the Playground's task fell back to v3 |
| Design system from a refusal | The not-drawn refusal points to Design system for what the system draws |
| Leaving and returning to Build | Drafts, try numbers and the selected step are kept; a reload with an unkept draft asks first |

---

## 5. The V6 close, criterion by criterion

Each row is from my own probes unless it says otherwise. Outputs are in `evidence/out/`.

| Item | Verdict | What I checked |
|---|---|---|
| A1 deferred focus yields | **Closed** | Entering Walk through then Tab at once; Next three times without pause; Escape then a card; three view switches then typing; focus moved by script a frame or a task later. The newer action stood in every case, and with nothing in between the move was still made (`c9`) |
| A2 waiting by intent | **Closed** | A settled Try again with New… open and a request being typed; the Inspector sheet open at 390 px with a name being typed; a mouse selection in a field; a scrolled stage; focus tabbed on to Keep. Nothing moved, and the bar said "Try 2 is ready" with Show. With nothing done, the new try was shown (`c1`, a2) |
| A3 announcements and phone feedback | **Closed** in Chromium | The same failure twice changed the live region twice (cleared, then set). At 390 px a waiting try shows as a sentence in the Keep bar with a 62 × 44 px Show. Not heard in a screen reader |
| A4 refused drafts | **Closed** | A passing try stays beside a refused draft while it is in use or the designer is away, and replaces it once they have moved on (four cases) |
| A5 focus after contextual links | **Closed**, one refinement | Used in: focus on the journey's name. Refinement N-5 below |
| B3 refusals | **Closed** | A rule, a component the system cannot draw and one it does not have each read correctly, with one named rule for a count of one. Refinement N-6 |
| B4 the notice | **Not closed: C-1** | Placement is as specified. One case never leaves (section 6) |
| B5, R1, R4 names and tries | **Closed** | Second keep of a name becomes "… 2"; a blank name keeps the proposed one; try numbers survive leaving Build |
| B6 Reuse | **Closed** | Label, prefill and the sentence about what is not carried |
| R5 retried first request | **Closed** | My planner would have answered differently a second time; it was called once across a retry and a failed retry |
| F first visit | **Closed** | Both cases, 1440 and 390 px |
| W1 to W7 | **Closed** | "Made by" followed the model my reply named (`stub-model-A`, then `stub-model-B`); where nothing was drafted the label is "Answered by" and names the planner. The rest by reading and by the spec |
| K compact Keep bar | **Not done, acceptably** | Section 6 |
| C1 stage by keyboard | **Closed** | The stage and a journey's main area become a named region and a tab stop when they scroll and hold nothing tabbable; Page Down and End scroll them; the ring is visible. axe with every rule: clean in 15 states |
| C2 Repository on a phone | **Closed** | On the real page, with a copy of the demo repository through the local agent on loopback: one column at 390 and 320 px, nothing scrolls sideways. `main` scrolled its body 230 and 300 px |
| D1 baselines | **Closed** | 531 / 831 and 598 / 1,368 with tolerance 1.25; CI's run measured exactly these. Mounted counts exact; timing limits 1.35 and 2.1 unchanged |
| D2 regression | **Closed** | Exact-head CI green |
| D3 final screens | **Closed** | 114 screens; a sample of 18 matches my own captures |
| D4 browsers and assistive technology | **Recorded honestly** | Chromium only. Section 8 |
| D5 performance watch | **Closed** | CI: strip ratio about 1.0, Overview about 1.61, inside both ranges |

**The six removed waits.** One `frames()` helper call and five `expect(heading).toBeFocused()` lines that existed only to
let Composer's focus move land before the test moved focus. They were compensation, not readiness: with A1 the
application itself yields, which my probes confirm independently of the spec. Twelve assertions that the heading takes
focus remain. The resize-observer wait, which is real readiness, stays.

**Both protocol versions.** A draft drew identically and kept at A2UI 0.9.1 and 1.0; Walk through moved on the same way.

---

## 6. Visual and accessibility findings

### C-1. A notice that never leaves (bounded acceptance condition)

**What happens.** After some ordinary mouse actions the notice stays on screen indefinitely. `main` does not do this.

| Case, 1440 × 900, mouse | Head | `main` |
|---|---|---|
| Keep a draft shorter than the stage (its Keep bar sits after the artboard) | "Kept…" still shown at 20 s | Gone at 6.1 s |
| Open a project, describe a screen at once, first draft refused | "Opened…" still shown at 20 s | — |
| Keep a tall draft (Keep bar stuck to the foot) | Gone by 9 s | Gone at 6.1 s |
| Keep by keyboard | Gone at 6.1 s | Gone at 6.1 s |
| 390 px, touch | Gone at 6.1 to 6.2 s | — |

**What the designer sees.** The notice sits at the top right over the List toggle and half of the Inspector toggle
(the pointer passes through it, so they still work). When another draft is selected it moves into that draft's Keep bar
and stays there. It leaves only when the pointer crosses it while docked, or on Escape with focus inside it.
Screens `22` and `23`.

**Cause.** `notices.tsx`. For one frame the notice is drawn docked in the Keep bar, under the resting pointer, and is
marked as hovered. The bar then goes away and the notice floats, where it ignores the pointer, so no leave event ever
arrives and its timer never runs. Traced frame by frame in `evidence/out/c6-toast-trigger.txt`.

**Why it is a condition.** It is a regression from `main`, introduced by B4's docking, in the area the owner directed
specifically (overlays never obscure actionable content), and persistent notices were one of V6's own targets.

**Bounded correction for the implementer.** Clear the hover hold when the notice's dock changes. Add a test, failing
first, that presses Keep with a real pointer on a short draft and expects the notice gone within about eight seconds.
Add the same step to the Safari script. A targeted check of that one change is enough; no further full review.

### K. The compact Keep bar: an acceptable limitation

| Window | Bar | Buttons | Reached |
|---|---|---|---|
| 640 × 512, 844 × 390, 1440 × 600 | 60 px, one row, after the artboard | 40 px | By scrolling, or by Tab (11 presses from the page's name), fully in view with a 2 px ring |
| 390 × 844 | 110 px | 44 px | Stuck to the foot; 477 px of artboard visible above it |
| 320 × 568 | 162 px, buttons stacked | 44 px | After the artboard |

I found no material usability or accessibility defect, so I do not reopen it. The owner's preference (accessible
controls and reachable content over a smaller number) is what the product does. One note for the iOS check: at
844 × 390, a phone on its side, the buttons are 40 px, not the 44 px used at phone width.

### Accessibility, as far as automation goes

- **axe, every rule:** clean on 13 destinations and states at each of four sizes, in both appearances, and in the C1 and
  C2 states. The one result is a moderate best-practice `heading-order` in the Playground (h1 then h3), which `main` has
  too.
- **Sideways scrolling:** none, at 1440, 1024, 820, 390 and 320 px.
- **Focus:** visible on every control I tabbed to; dialogs and sheets return it.

This is not screen-reader testing, and none was done.

### Nonblocking refinements, for evaluation with real users

| # | Observation |
|---|---|
| N-1 | Even when it leaves on time, the floating notice sits over the two panel toggles for its six seconds |
| N-2 | Older wording survives in places: "older pages" lines in Build and Design system; "block", "From a block" and "Catalog or Governance" in an own project's Compositions empty state and New composition dialog |
| N-3 | Connect and Repository (reached only for a repository project) are still in the earlier upper-case style |
| N-4 | The Tooltip gap card speaks in catalog terms (`client_to_server`, an issue number). The record already leaves this as catalog work |
| N-5 | Cancelling New composition opened from a screen's Reuse leaves the designer in Compositions with focus on the page body, not back on the screen |
| N-6 | A reply that names a component outside the catalog is worded as "still breaks shadcn/ui's rules… after several tries". Only a model that ignores the schema can produce it. A planner that names no purpose makes the Inspector show a default one for a request nothing was drafted for |
| N-7 | "Not kept" appears in four places on a draft. The record leaves it for users to judge; I agree |
| N-8 | Walk through's heading reads "Step 1 of 6, · Step A" to assistive technology |
| N-9 | An own project has no route to Playground or Agents |

None of these is a reason to continue the visual redesign.

---

## 7. Test integrity and artifact boundaries

| Check | Result |
|---|---|
| Skips, `only`, `fixme`, retries | None added. Retries stay 0 |
| Existing specs | Test counts unchanged in all five changed files. Every changed assertion follows an intended change of behaviour (Reuse wording, refusal order, try numbering, copy names, first-visit heading, "Made by") |
| Axe exclusions | The two `scrollable-region-focusable` exclusions are removed, not moved |
| Failing first, reproduced | The head's close spec against my build of `main`: 49 of 54 fail. Four of the five that pass are controls; the fifth is behaviour `main` already had |
| Element baselines | Tightened to the measured counts; the gate now allows about half what it did |
| Default artifact | 30 files at head and base, same total size. 27 byte-identical; the other three differ only by the build id, a per-build key and the runtime chunk's file name |
| Shared file | `app/state.tsx` gains nine lines for R5, gated to the experimental build; the default application chunk is byte-identical |
| Marker checks, on my build | "30 files clean of 98 markers"; "out-local carries all 4 runner markers; out-experimental carries none" |
| Changed paths | `apps/composer/experimental` (29), `apps/composer/app` (1), the experimental Playwright config (1), tests and documents. Nothing under authority, runner, agent, packages, catalogs, renderers, emitters, pins, workflows or the lockfile |
| Safeguards | Approval, withdrawal with its confirmation, refusal gates, the unkept-draft prompt and the Publish tab's authority wording all behave as before |

---

## 8. Pilot A readiness

**Not verified by anyone yet:** Safari, WebKit, Firefox, any screen reader, any real device or real touch. Axe results and
live-region text are not screen-reader testing.

**The two manual scripts are adequate** as written: concise, specific, each step with an expected result, and honest that
they are scripts and not results. I recommend these additions before they are run:

| Add to | Step |
|---|---|
| Safari | Keep a short draft with the mouse; the "Kept" notice leaves in about six seconds (C-1) |
| Safari, iOS | Reload or switch away with an unkept draft: iOS does not reliably ask first |
| Safari, iOS | The on-screen keyboard against the Keep bar and the Inspector sheet's fields; the Keep bar with the phone on its side |
| Safari | A project left for more than a week, and Private Browsing: Safari can clear a site's stored data, and projects live only there |
| VoiceOver | Storyboard's strip (a listbox driven by the active descendant), which VoiceOver in Safari has handled poorly in the past |
| VoiceOver | One pass over headings and landmarks in Compositions, Design system, Playground and Agents; the script covers Build and journeys only |
| VoiceOver | How the Walk through heading is spoken (N-8) |

**Are the planned prerequisites sufficient for a useful design-tool pilot?** Yes, with this emphasis:

| Prerequisite | Assessment |
|---|---|
| Screen-to-composition conversion | The most important. Without it the pilot tests two separate tools, and the product's central path cannot be walked |
| Save and restore | Essential, not optional: work is in one browser's storage |
| Appropriate model access | Needed for the creative path; with none, a participant can only use examples |
| Structured provenance | Needed before conversion and save and restore, so what a screen came from survives both |
| F2 | Needed where pilot tasks touch the components it corrects |
| Browser and assistive-technology verification | Required, as recorded |

Two things to decide when planning the pilot, neither a new prerequisite: choose tasks inside what the design system draws
natively (22 of shadcn/ui's 34 components are drawn, 8 are wireframes, 4 are gaps), and tell participants that Playground
and Agents are seen in the Sample. Live agent consumption and publication remain Pilot B.

---

## 9. Recommendation

**End the visual redesign and proceed to functional capability development.** V1 to V6 set out to make Composer
inviting, coherent and honest for a designer, and it now is. What remains between this build and a useful pilot is
capability, in the order the owner has already scheduled it.

### Findings by class

| Class | Items |
|---|---|
| Merge blockers | None |
| Bounded acceptance conditions | **C-1**, the notice that never leaves |
| Pilot A readiness requirements | The Safari script, the VoiceOver script and an iOS touch check, run and recorded, with the additions above; structured provenance, F2, conversion, save and restore, model access |
| Nonblocking refinements for real users | N-1 to N-9; the 40 px Keep-bar buttons on a phone held sideways; the Playground's heading order |
| Already scheduled capability work | F2 and renderer fidelity; C5c; native Tabs and wider component coverage; Astryx and shadcn/ui expansion; provenance; conversion; save and restore; portability; repository import; live agents and authority deployment |

---

## Evidence and limits

- `screens/`: 28 of my own captures and six contact sheets (four of my sweep, two sampling the implementation's screens).
- `evidence/out/`: every probe's output, the CI extract, the default-artifact comparison, the close spec's run against
  `main`, and the unedited first-impression notes.
- `evidence/scripts/`: the probes and the build script, as text.
- `evidence/SHA256SUMS`: hashes of all of the above.

**Limits.**

- Chromium on Linux only. No Safari, WebKit, Firefox, screen reader or real device; touch was emulated.
- Every model answer came from my own stub. The local agent ran on loopback only, for Repository, with a copy of the
  demo project.
- I did not rerun the full suites; I relied on exact-head CI for them.
- Publication through the authority was not exercised beyond the Publish tab; I relied on CI's local suite and the
  implementation's screen for the connected state.
- My own project used shadcn/ui; Astryx was seen through the Sample. Project import and export were not exercised.

**Slips in my own probes, corrected before use.**

- My first "light" captures were dark (wrong appearance setting); the sweep was redone.
- A check of what the notice covers first said "nothing", because a floating notice ignores the pointer; the overlap was
  then measured by geometry.
- A plan I wrote for the unavailable case lacked the field that triggers it; it was rerun.
- One focus case moved focus in the same task as the press, before the application asked for its move. That cannot be
  told apart from the starting state and is not a finding.
- The first run of the close spec against `main` failed on my command's arguments and was rerun.
