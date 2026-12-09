# V6.0 exploration: one creative application

**Status: exploration for the product owner's checkpoint. Nothing here is built.** V6.0's specification and
acceptance criteria are in [V6.0.md](V6.0.md). This document gives the evidence and the alternatives behind them.

- **Current state.** Captured from the experimental build of `main` at `f0d1754` (V5 merged), served locally with
  every network request refused and one scripted model. Scripts, measurements and 47 screens are in [current/](current/).
- **Explorations.** A static prototype in [prototypes/](prototypes/): `v6.html` and its scenes, one CSS file and one
  script. It is not the application and imports none of its code. The pictures inside its artboards are drawn by hand
  to look like the shadcn/ui renderer's output. Its tokens approximate the workspace's own; implementation uses the
  workspace's T0–T4 tokens, not these. The prototype's 73 screens are in [screens/](screens/), and the measurements
  taken while capturing them are in `measured-prototypes.json`.
- **Methods.** The pinned collections recorded in [../METHODOLOGY.md](../METHODOLOGY.md), applied selectively
  (section 9). Nothing was installed; no hook, model call, subagent or paid inference was used.

---

## 1. Where Composer is after V5

V5 settled how a designer works with journeys: Overview, Storyboard, Screen, Outline and Walk through. Those are
not reopened here. Around them, the application still speaks in three dialects:

1. **The creative shell** of Compositions and Build's journeys: list, stage, Inspector, one toolbar, artboards.
2. **The legacy studio** inside Build: an `h1` "Create", a request form, explanatory paragraphs, and results stacked
   underneath as a document.
3. **The technical pages** of Design system (Catalog, Governance, Checks), the sample's Agents and Playground, and
   the connected Publish panel: tables, uppercase labels, monospace identifiers and paragraphs of explanation.

V6's job is to make these one application without losing anything the second and third dialects tell the truth
about.

### 1.1 Measured

All widths are CSS pixels. "Sideways" is how far the page scrolls horizontally; it should be 0.

| What | 1440 | 1024 | 820 | 390 | Screens |
|---|---|---|---|---|---|
| Application bar height | 57 | 57 | 96 (two rows) | 96 (two rows) | `current/screens/02-*` |
| "Opened …" notice height, below the bar on every Build visit after opening | 38 | 38 | 38 | **77** | `02-build-first-run-*` |
| Build: distance from the top of the stage to a result | **436** | — | — | **636** | `13-build-above-the-result-*` |
| Build: height of the stage holding one result | 1,365 | — | — | 1,662 | `03b-build-result-not-kept-full-*` |
| Build: Keep buttons beside the result | **0** (Keep is only in the list, and a replay of an existing screen has none) | | | 0 | `03-build-result-not-kept-*` |
| Storyboard at 390, with the notice: top of the artboard | | | | 298 of 844 | `14-storyboard-with-notice-390` |
| Storyboard at 390, with the notice: top of the strip | | | | 691 of 844 | `14-storyboard-with-notice-390` |
| Design system Catalog, sideways | 0 | — | 0 | **216** | `05-design-system-catalog-390` |
| Design system Governance, sideways | 0 | — | 0 | **334** | `07-design-system-governance-390` |
| Every other destination, sideways | 0 | 0 | 0 | 0 | `measured.json` |

### 1.2 What a designer meets, place by place

**Build, after a first result** (`current/screens/13-build-above-the-result-1440.jpg`):

- The word "Build" appears three times: in the bar, as the toolbar title and as the list's heading. Then an `h1`
  "Create" heads the stage.
- Between the top of the stage and the result:
  - a subtitle ("Results are newest first…");
  - a Starting points button;
  - the paragraph that bridges Build to Compositions;
  - "1 result. Latest: passed every check.";
  - the request box with A screen / A journey, Example replay, Options, Refine and Build;
  - "No model is connected." with its explanation;
  - "You asked for · example replay" and the purpose line;
  - a Technical details disclosure.
- The result is a full-width document region, not an artboard. It draws inside the stage like a page, not like the
  screens in the journey beside it.
- The decision a designer has to make, keep or discard, is not next to the result. It is in the list on the left:
  "Not kept · lost if you reload or leave this project", the request's first words, and Discard.
- With no model, the result is a replay of an example the project already has ("Already one of this project's…"),
  so it cannot be kept at all. The list shows an unkept result with no way to keep it. The tour says as much: "This
  replay is a screen the project already has, so there is nothing new to keep."
- The empty list's three sentences (a screen, a journey, a composition) stay on screen after the first result.

**Build, journey stops** (V5): good. On a phone, the "Opened …" notice and the two-row bar push the artboard to 298
px and the strip to 691 px of an 844 px screen.

**The notice.** `app/state.tsx` raises about 70 different messages through one `notice` string. They are of four
kinds, all rendered the same way: one bordered box, `role="status"`, under the bar, until the next one replaces it.

| Kind | Examples | What it needs |
|---|---|---|
| A fact about the project | "Opened “Benefits enrollment”. This project works in your browser; connect the local agent to work on real files." | To be findable whenever wanted, not repeated on every visit. The chip already says "This device only" |
| A confirmation | "Contract saved." "Flows saved." "Duplicated as …" | To be said once and go away |
| Progress | "Saving: the flows…" | To sit at the control that started it |
| A refusal or failure | "Accept refused: …" "Emit failed: …" "Saved for this session, but this browser's storage is full…" | To stay until resolved, near its cause, with what to do |

**Design system** (`05-`, `06-`, `07-`, `08-`):

- A centred page with a segmented control (Catalog, Governance, Checks) and Export catalog, not the shell the rest of
  the project uses.
- **Catalog** is a table of identifiers, property names, state chips ("DESCRIBED", "NEEDS PROPS", "BARE") and mapping
  chips ("→ BUTTON", "CASUALTY") in uppercase monospace. Nothing shows what a component looks like. Selecting a row
  opens an editor of its description.
- **Governance** is a long page of intents, each a paragraph of rule prose with an identifier, beside a "Governance
  impact" column that names gates (S1–S3).
- **Checks** opens with "VALIDATE CONTRACT + SURFACES" and a gate table whose severity column wraps to
  "erro / r / ACKNO / WLEDG / ED". The answer a designer wants (is anything wrong, and what) is the third thing on the
  page.
- At 390 px, Catalog and Governance scroll sideways.

**The sample's Agents** (`10-sample-agents-1440`):

- Two paragraphs say nearly the same thing: "A local evaluation, from this device's approvals…" and "Evaluated now,
  from this device's approvals, each time it is asked. Not published: no external agent can see any of this."
- Then a full-width Ask again button.
- Then one card per version, each with the same three buttons: Resolve as a local agent, Test in Playground and
  Open. Twelve buttons for four versions.

**The sample's Playground** (`10-sample-playground-1440`) is the closest to the shell already. One legacy term
remains: "Open Estimate review v1 in the Library".

**The connected Publish panel** (`../d11b/screens/02-v4-publish-panel-1440.jpg`, `../d12/screens/`) is the most
safety-critical text in the product. It is accurate and dense. V6 keeps every fact and safeguard in it and changes
only its layout grammar.

**Thumbnails.** Five separate implementations draw small pictures of screens:

| Site | File | Behaviour |
|---|---|---|
| Build's starting points | `experimental/shell/build-studio.tsx` (`bs-thumb`) | Its own |
| The sample's showcase | `experimental/shell/sample-showcase.tsx` (`sc-frame`, `sc-thumb`) | Its own |
| Journeys: the strip, Overview, list, picker | `experimental/shell/journeys/canvas.tsx` (`bw-thumb`) | V5's "hushed" thumbnail: inert, hidden, no focusable descendants, live regions silenced, mounted near view |
| The Compositions gallery | `experimental/workspace/gallery-view.tsx` (`cg-thumb`) | Inert, but the final V5 review counted 15 live regions inside |
| Projects | `experimental/shell/projects-home.tsx` | The sample's cover |

None frames a dialog: a thumbnail of a confirmation crops away the actions that make it a confirmation. This is V5's
known limitation 4.

### 1.3 Summary of the assessment

| Destination | Speaks the creative shell? | Main problem |
|---|---|---|
| Projects | Yes | Fine |
| Build: journeys | Yes | The notice and bar on phones |
| Build: making a screen | **No** | The result is under a form; Keep is elsewhere; no-model replays cannot be kept |
| Compositions | Yes | Thumbnail live regions |
| Design system | **No** | A technical catalog, not a design system; sideways scroll on phones |
| Sample: Compositions | Yes | — |
| Sample: Playground | Mostly | "Library" |
| Sample: Agents | **No** | Repetition: two paragraphs, three buttons per card |
| Connected Publish | Mostly | Density; layout grammar differs from the Inspector's |

---

## 2. What V6 must decide

Six questions carry the programme. Each has alternatives below.

1. **Where a result appears, and where the designer decides about it** (priority A).
2. **What no model means for making things** (priority A).
3. **What the Design system destination is for a designer** (priority B).
4. **How one thumbnail serves five places and frames what matters** (priority C).
5. **What happens to the notice and the explanatory copy** (priority D).
6. **How a step moves a long way in a long journey** (priority E).

---

## 3. Build: where a result appears

### A1. A result is a draft artboard (recommended)

A result appears where every other screen appears: on the stage, as an artboard. It is a **draft**, with a dashed
warning outline and "Draft · not kept" beside the title. One bar sits directly under it: **Keep it? Try again ·
Discard · Keep screen**. The request becomes its caption. Who made it, its purpose, its checks and Technical details
move to the Inspector, together with "Keep it as" (name) and "Put it into" (a journey, optional).

The request form leaves the stage. **New…**, already the list's primary action, opens a dialog with A screen / A
journey, the request box and the examples. The list gains a "Drafts · not kept" group above Journeys and Screens.

- Screens: `02-build-draft-{1440,1024,820,390}` in dark and light; `02b-build-draft-inspector-390`; `05-build-new-*`.
- **For:**
  - One place for every screen, draft or kept.
  - The decision is next to the thing decided.
  - The legacy studio disappears without a new surface.
  - The toolbar title becomes the draft's name, so "Create" and two of the three "Build"s go.
  - Refusal has an obvious home (A1-refused below).
- **Against:** a designer who wants to fire several requests in a row opens New… each time. Try again covers
  repeating the same request; a second, different request is a second dialog.

**A1-refused.** A refused result is still a draft artboard. Keep is not offered, and the reason, in the rule's words,
comes before anything else in the Inspector. The finding's gate and code are under Technical details. Try again and
Discard remain. Screens: `03-build-draft-refused-{1440,390}`.

### A2. A tray of results under the stage

Results collect in a horizontal tray along the bottom of the stage, each with its own Keep and Discard. The request
form stays at the top of the stage, collapsed to one line after the first result. Screen: `90-alt-a2-tray-1440`.

- **For:** several results side by side; quick firing of requests.
- **Against:**
  - A second strip under the stage competes with V5's journey strip, which already lives there.
  - Keep and Discard multiply, one pair per card.
  - The form keeps a permanent place.
  - It reintroduces the "results under a form" shape the owner asked to remove, only shorter.

### A3. A docked prompt bar

A request bar docked at the bottom of the stage, like a chat composer. The newest result replaces the artboard
above it. Screen: `91-alt-a3-prompt-bar-1440`.

- **For:** fastest repeat; familiar from AI tools.
- **Against:**
  - The bar is permanent chrome in every Build view, including journeys, where it has nothing to do.
  - On a phone it fights the keyboard and the journey strip.
  - It makes Build read as a chat with a model. With no model, Composer cannot honestly offer that.

**Recommendation: A1.** It is the only option that subtracts rather than rearranges. It also generalizes: a draft is
the same thing whether it comes from a model, a replay, Try again or an outline step.

---

## 4. Build: making things with no model

Today, with no model, Build replays the closest worked example through the full checks. The request's words are not
followed, and a replay of a screen the project already has cannot be kept. A designer assembling a journey from
examples meets steps that wait, results that cannot be kept, and explanations of why.

### N1. Examples are first-class starting points (recommended)

- **An example opens directly.** Selecting one from Examples in the list puts it on the stage as an example, read-only,
  with a band: "An example from shadcn/ui. Use it in a journey as it is, or make your own copy to change."
- **Two actions follow:**
  - **Use in a journey…** puts the example itself into a journey as a step, marked as an example, as V5 already allows
    behind its disclosure.
  - **Make it my screen** copies it into the project as the designer's screen, under a name they choose. It is then
    an ordinary screen, with "From the shadcn/ui example ‹name›" recorded as where it came from.
- **No replay is involved,** so nothing can be unkeepable.
- Screens: `04-build-example-{1440,390}` in dark and light.

**Outline with no model.** An outline already turns a goal into steps. With no model, each step is filled at once
with the closest example, chosen by the same matcher the replay uses today. The step is marked "Suggested example",
with **Change…** beside it to choose another example or one of the project's screens. A step waits only when nothing
fits. Screens: `06-build-outline-no-model-{1440,390}`.

With a model, nothing changes: requests make drafts, and outline steps can be built.

### N2. Keep replays but make them keepable

Every replay becomes keepable by copying under a new name.

- **For:** small change.
- **Against:**
  - It hides the fact that the request's words were not followed behind a successful-looking draft.
  - It encourages duplicates of the same example.

### N3. Hide Build's request box with no model

With no model, the request box disappears and only examples are shown.

- **For:** honest.
- **Against:** the first-run guided build (V4.1's A2) and the outline lose their no-model path. The owner asked for
  the no-model path to work, not to disappear.

**Recommendation: N1.** The request box stays in New… with its existing no-model note. With no model, the outline
fills steps instead of leaving them waiting.

**Owner decision (O2).** "Make it my screen" creates a copy under the designer's name. Is a copy of an example a
"screen I made" for the project's purposes? It already passes the checks, and its provenance is recorded. The
alternative is to keep examples only as journey steps, and never as the designer's screens.

---

## 5. Build: the rest of the path

**Editing a kept screen** keeps V5's Screen stop. In the Inspector (`07-build-screen-reuse-*`):

- **Used in**, which V5 already lists, becomes links that open each journey on that step.
- **Reuse**, a new section:
  - "Start a composition from this screen…", which is V4.1's bridge, unchanged in behaviour: it opens Compositions'
    New composition with this screen as the starting block where a block exists.
  - The sentence "Converting the screen itself comes later, here." This is the place for the future
    screen-to-composition action (CONVERSION.md). V6 reserves it; it builds no converter.

**Layers** distinguishes identically labelled controls by their role and container: "Delete account · opens the
dialog" and "Delete account · in the dialog, confirms" (refinement 4).

**Organizing into journeys** keeps V5. The only additions are "Put it into" on a draft, and Use in a journey… on an
example.

**Walk through's last step** (refinement 7) replaces Next with **Finish the journey**. Finishing opens V5's existing
end state. Screen: `10-walk-last-step-{1440,390}`.

---

## 6. Design system

### B1. One place with its own rail, led by pictures (recommended)

Design system takes the same shell as Build and Compositions. Its list is a **rail**:

- Components, with the catalog's own categories (Actions, Inputs, Overlays, Layout, Data display) and counts;
- Rules (today's Governance), with a count;
- Checks, with "2 to look at" or "All pass";
- **Export catalog…** as an action at the rail's foot.

It shows **one** set of contextual navigation, not tabs beside the bar's places.

- **Components** is a gallery (`20-ds-components-*`). Each card is a **specimen**: the component drawn by the project's
  own renderer from a one-node surface through the existing browser emission path, labelled with its category and an
  honest state:
  - **Drawn**: the renderer draws it natively.
  - **Wireframe**: Composer draws an honest wireframe because the native renderer lacks it. Tabs is today's example.
  - **Gap**: the A2UI catalog cannot represent it. It is shown as a dark card with the reason, never drawn as if it
    could be. Tooltip is today's example.

  Filters: All, Drawn, Gaps. A search field heads the rail.
- **A component** (`21-ds-component-*`) leads with its specimens, one per meaningful variant. Its Inspector, in
  order:
  - Use it for;
  - Not for;
  - Rules that apply (links to Rules);
  - In use (screens and compositions in this project);
  - a closed **Technical details** disclosure: properties, A2UI mapping, the catalog entry's text, and the existing
    editor of its description, as it is today.
- **Rules** (`22-ds-rules-*`) lists intents as named cards: name, one-line summary, rule count. Each opens to the
  full prose. Identifiers move to Technical details.
- **Checks** (`23-ds-checks-*`) leads with the outcome: "All 11 examples pass", or "2 to look at", with plain cards
  for each finding. The gate table is under a disclosure, unchanged. "Validate contract + surfaces" becomes **Run
  checks**.

**For:**
- A designer sees the design system first, and the vocabulary second.
- The governance and technical capabilities are all still there, one disclosure deeper.
- The same shell fixes the sideways scroll.
- Export moves to an action, which is what it is.

**Against:** specimens need a variant list per component. Where the catalog has none, the card shows one default
specimen. The specimen is a contract surface emitted in the browser, so a component the emitter refuses must say so
(Gap), which is exactly the honesty wanted.

### B2. Restyle the tabs

Keep Catalog, Governance and Checks as tabs. Restyle the table as cards with small specimens. Screen:
`92-alt-b2-tabs-1440`.

- **For:** smallest change.
- **Against:** a second level of navigation inside a place that the shell elsewhere does with a list. Export stays a
  toolbar button competing with the tabs. Phones still need a separate fix.

### B3. Fold the design system into Build

Show components as a palette inside Build.

- **Rejected:** it turns Build into a spatial editor, which the owner excluded. It also hides rules and checks, which
  must stay visible.

**Recommendation: B1.**

**Owner decision (O3).** Specimens are surfaces emitted in the browser and drawn by the real renderer; they are not
screenshots. Is that acceptable for components whose only variant is default? The alternative is a typographic card
with no picture.

---

## 7. The sample, the Playground, Agents and connected Publish

These keep their behaviour and every safeguard. They take the shell's grammar.

**Agents** (`40-sample-agents-*`):
- A gallery of the versions a local agent could use, each a thumbnail with its version and status.
- One sentence, not two: "Evaluated from this device's approvals when asked; nothing is published."
- "Not yet", with each reason, as today.
- Per card, one action: **Open**. Test in Playground and Resolve as a local agent move into the card's **More** menu.
  Both stay; neither is removed.
- Ask again moves to the toolbar.

**Playground** (`41-sample-playground-1440`): the same, with "Library" changed to "Compositions".

**Connected Publish** (`42-connected-publish-1440`, local runner only):
- The Inspector's Publish tab uses the same facts-then-actions layout as a draft's Inspector.
- **Every safeguard, confirmation and word that D1.1b and D1.2 established stays:**
  - status;
  - per-version approval;
  - Withdraw approval…;
  - See every task;
  - Stop publishing…;
  - "Observed elsewhere";
  - what the authority records.
- Only the layout grammar changes.
- The prototype's "Seen by" line stands in for D1.2's observation fact and is not a new claim.

---

## 8. Thumbnails, the notice, and long journeys

### C. One Thumbnail

Today's five implementations become **one shared component**, generalized from V5's hushed thumbnail in
`journeys/canvas.tsx`. It keeps every V5 guarantee and adds three things (`30-thumbnails-*`):

1. **Fitting.**
   - **Fit width, top** for pages: today's behaviour.
   - **Frame the dialog** when the surface's root is a dialog or alert dialog: the picture scales so that the whole
     dialog, actions included, is inside the frame, centred over a dimmed page.
   - Fitting is computed from the drawn bounds, not guessed.
2. **Dialog semantics neutralized.** Inside a thumbnail, a dialog has no `role="dialog"`, `aria-modal` or focus trap.
   It is a picture.
3. **Honest states, all in one place:**
   - **Partly wireframe**: a corner tag;
   - **Drawing…**: a skeleton, on demand;
   - **Refused now**: no picture, with the reason;
   - **Unavailable**: nothing to draw, with the reason.

A concurrency cap and the existing near-view mounting keep the V5 budget.

**Alternatives considered:**
- **Static images captured at save time.** Rejected: not the real governed rendering, they go stale, and they add
  storage.
- **A canvas or bitmap snapshot.** Rejected: private data could persist in pixels, and it is not governed rendering.

### D. The notice and the copy

**Alternatives for "Opened …":**

| | What happens | For | Against |
|---|---|---|---|
| D1 | **A transient toast** that says "Opened ‹name›" and links Project details (the chip's popover) **(recommended)** | Says it once; costs no space after | A toast must be accessible: `role="status"`, not stealing focus, pausing on hover and focus, and kept long enough to read |
| D2 | **Remove it**, and rely on the chip | Simplest | Loses the moment of saying "this works in your browser" to a new user |
| D3 | **A one-line strip** that collapses after the first visit | Familiar | Still chrome, still two lines on a phone |

The facts move to the project chip. "This device only" is already on it. Its popover (`11-project-chip-*`) holds:
- where the project is kept;
- connect the local agent;
- Rename;
- **Export…**, moved here from the bar's end;
- All projects.

**The other notices** follow their kind (section 1.2):
- confirmations are toasts;
- progress sits at its control;
- refusals and failures stay, inline near their cause, with `role="alert"` for failures, until resolved or
  dismissed.

All of this applies to the experimental build only. The default build keeps its notice box.

**Copy rules after work begins:**
- The empty list's three sentences show only while the list is empty.
- The Build-to-Compositions bridge sentence moves to the screen's Reuse section.
- Onboarding copy does not return once the project has a kept screen.
- One heading per level: the bar names the place, the toolbar names the thing selected.

### E. Long journeys

| | What | For | Against |
|---|---|---|---|
| E1 | **Move to step N** in the step's Inspector: a number field, a Move button, and Earlier and Later with Alt+← and Alt+→ **(recommended)** | Direct; keyboard-first; one control; works at 390 px | Not drag |
| E2 | **Drag in Overview**, with a keyboard equivalent: Space picks up, arrows move, Enter drops, Escape cancels, and a live message says "Step 14 of 20, moving. Now before step 4." | Spatial and fast on desktop | Only in Overview; needs care on touch |
| E3 | **Drag on the strip** | Visible in context | The strip shows six of twenty steps at a time; long moves need auto-scroll; the strip is one tab stop with arrows already used for selection |

Screens: `08-build-move-to-position-*`, `08b-build-move-inspector-390`, `09-build-overview-move-1440`.

**Recommendation:** E1 always, and E2 as its desktop companion. **Not** E3. After any move, the moved step stays
selected and scrolled into view in the strip and in Overview.

**Owner decision (O5).** Whether a journey's selected step persists across reloads (the V5 review's N2). It needs a
storage field on the flow or the device. The recommendation is the device, not the flow, so the default build and
the agent's save route are untouched.

---

## 9. Phone

`12-phone-today-390` and `12b-phone-v6-390` show the same journey step. The prototype's 18 px "Exploration" band is
excluded from the "after" figure, since the application has no such band.

| | Today (measured) | V6 (prototype) |
|---|---|---|
| Chrome above the artboard | 298 px: bar, notice, toolbar, line | About 150 px: bar, places, toolbar, line |
| The Keep decision on a draft | In the list sheet | A sticky bar under the artboard |
| Design system | Scrolls sideways (216 and 334 px) | One column; the rail is a sheet |

---

## 10. Methods, and ratings before building

| Method | How it was applied |
|---|---|
| pstack experience-first | Each place starts from one question. Build: "Is this the screen I want?" Design system: "What can I use, and how does it look?" Agents: "Which versions could an agent use, and why not the others?" |
| pstack subtract-before-you-add | The headings, the notice, the second Agents paragraph, the per-card buttons, the Create studio and the Design system tabs each go. V6 adds a dialog (New…) and a rail, and both replace something |
| pstack model-the-domain | A draft is a draft, from any source. An example is not a screen until it is copied. The notice has four kinds. A component's state is Drawn, Wireframe or Gap |
| pstack boundary-discipline | Experimental build only. No change to the contract, the emitter, the catalog, the authority, the default build or the runner's routes |
| gstack plan-design-review | The seven passes as ratings, below. "Empty states are features"; "subtraction default" |
| gstack design-review | Trunk test (where am I, what can I do, what is this) on each current screen; the answers fed section 1.2 |
| gstack office-hours and plan-ceo-review | Scope: V6 is the last visual milestone. Section 11 of V6.0.md lists what it will not do |
| tstack | Its testing principles for the failing-first tests in V6.0.md, section 14 |

| Pass | Today | V6 plan | What a 10 needs |
|---|---|---|---|
| 1. Information architecture | 5 | 8 | Design system in the shell; one heading per level; Export in its place |
| 2. Interaction states | 6 | 8 | Draft, refused, example, suggested and unavailable states, all specified |
| 3. Journey | 5 | 8 | New → draft → keep → journey → reuse with no dead ends; no-model journeys without waiting steps |
| 4. AI-slop risk | 7 | 9 | No decorative cards; every card is a screen, a component or a version |
| 5. Design system | 6 | 9 | One thumbnail; one panel grammar; workspace tokens only |
| 6. Responsive and accessibility | 6 | 8 | No sideways scroll; sheets; Move to position; toasts accessible |
| 7. Unresolved decisions | — | — | V6.0.md, section 15 |
