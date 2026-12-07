# V5 design exploration: Build and Flows, rethought

**Exploration only. Nothing here is implemented, and V5's implementation has not begun.** The owner authorized V5 to
start once the preceding increments are accepted and integrated, and allowed its design exploration to be prepared
earlier. Those increments are V4.1 (#171) and C5a and C5b.

**Next:** the owner approved direction A with C's step sentence and outline. [V5.0.md](V5.0.md) settles the review's
D1 to D5 and layout findings and gives the amended plan and criteria; [CONVERSION.md](CONVERSION.md) holds V5-6's rules.

> One significant concern from the V4 screenshots is the current Flows page. I find it overly complicated, visually
> dated and difficult to understand. … V5 should fundamentally rethink it rather than simply relocate its controls into
> the new workspace.

The three directions are static wireframes in [prototypes/](prototypes), and the screens are in [screens/](screens).
Each page is marked "Exploration · not built". The screens were taken with `prototypes/shoot.cjs`, at 1440 and 390 px,
with no horizontal overflow at either width.

## 1. What a flow is, and is not

A direction is only honest if it draws what the model actually holds. `packages/composer-core/src/flows.ts` defines a
flow as follows:

| A flow has | What it means |
|---|---|
| An ordered list of steps | Linear. One step follows another. There is no other path |
| A title for each step, and its screen (`surfaceId`) | Each step shows one of the project's screens, with that screen's own example data |
| `advanceOn`: action names | In Preview, pressing one of the screen's own buttons with that action moves the walkthrough to the next step |
| `terminal` | The step that ends the walkthrough (the last step by default) |
| `on` | **Reserved** branching annotation: validated, never executed |

What a flow does **not** do:

- **No state.** Nothing typed or chosen on one step reaches the next. Each step shows its own example.
- **No running.** An action only moves the walkthrough on; it never calls anything.
- **No branches.** Branching is reserved, not built.

The owner's rule follows from this: "Do not imply that a visual journey executes live workflows, carries state or
performs real actions unless those capabilities actually exist."

## 2. Today

The Flows page ([screens/00-today-flows-1440.jpg](screens/00-today-flows-1440.jpg), from the V4 review) is the
legacy Preview page opened in flow mode. From top to bottom, it shows:

1. an explanatory paragraph;
2. a renderer toggle (SHADCN, WIREFRAME, CANVAS: LIGHT) and a wireframe count;
3. Export catalog;
4. the flows, as upper-case buttons, with two flows of the same name side by side;
5. Edit and a red "delete" link;
6. every reference surface as a chip with its id;
7. a numbered step bar with Prev and Next;
8. finally, the screen.

![Today: the Flows page at 1440 px](screens/00-today-flows-1440.jpg)

Its problems:

- **Where am I?** The step being shown is a highlighted button among others. The screen it shows is below the fold.
- **What happens next?** Nothing says which button moves the walkthrough on.
- **How do I change it?** Editing is a separate form behind Edit. Steps are chosen from a menu of ids.
- **Engineering on the surface.** Renderer, canvas, catalog export and surface ids sit at the top level.
- **Separate from Build's result.** Build's journey outline produces results stacked one after another, each with
  "Use it for this flow step". Nothing then offers to walk the journey (V4 review, section 7). Build's Surfaces and
  Preview are further pages again.

## 3. Three directions

All three reuse V1–V3's workspace: the application bar, the creative toolbar, a contextual list on the left, the stage
and its artboard, and the Inspector. All three follow the roadmap's decision: Surfaces becomes Build's list, Preview
becomes its stage, and Flow becomes a mode of the stage. All three move ids, renderer choice and protocol details
under **View** or **Technical details**.

### A. Storyboard on the stage

[a-storyboard.html](prototypes/a-storyboard.html) · [1440](screens/a-storyboard-1440.jpg) ·
[390](screens/a-storyboard-390.jpg) · walkthrough: [a-walk.html](prototypes/a-walk.html),
[1440](screens/a-walk-1440.jpg), [390](screens/a-walk-390.jpg)

| Edit | Walk through |
|---|---|
| ![Direction A: the storyboard, in Edit](screens/a-storyboard-1440.jpg) | ![Direction A: Walk through](screens/a-walk-1440.jpg) |

- **The list:** Build's left list holds the project's **Journeys** and **Screens**. The design system's examples sit
  behind a closed disclosure.
- **The stage, for a journey:**
  - a line that says where you are: "Step 2 of 3 · Notification settings", and what happens there;
  - the step's screen on the **artboard**, as large as on the Compositions stage;
  - under it, a **storyboard strip**: one card per step, a thumbnail and a title. Between cards, the words of the
    button that moves on ("Send invitations"), then "+ Add a step".
- **Choosing and ordering:** the selected card is outlined. Cards reorder by dragging, or with Move left and Move right
  from the keyboard.
- **The Inspector edits the selected step:**
  - its title, and "What happens here";
  - its screen, chosen by picture;
  - **Moves on when the person presses**: that screen's own buttons, as checkboxes. The note beside them: "In a
    walkthrough, pressing it shows the next step. Nothing is saved or sent, and nothing carries to the next step."
- **Walk through** is a mode of the same stage. A banner says "Step 2 of 3" and keeps the honesty sentence in view.
  The button that moves on is outlined. Previous and Next are always available, and Exit (Esc) returns to the same
  step in Edit. Shown controls behave as C5 made them: they do not change, and say so.

### B. Journey map

[b-map.html](prototypes/b-map.html) · [1440](screens/b-map-1440.jpg) · [390](screens/b-map-390.jpg)

![Direction B: the journey map](screens/b-map-1440.jpg)

- **The board:** the stage is a pannable, zoomable board of screen pictures, joined by labelled connections, with a
  minimap.
- **Editing:** connections are drawn with Connect, and the Inspector lists "Connections out".
- **Branches:** a dashed note shows where a branch would go, and says that flows reserve branching but do not run it.

### C. Journey script

[c-script.html](prototypes/c-script.html) · [1440](screens/c-script-1440.jpg) · [390](screens/c-script-390.jpg)

![Direction C: the journey script](screens/c-script-1440.jpg)

- **The journey is a document:** a title and summary, then one section per step. Each section has the step's number,
  title, what happens, and "Moves on when …" in a sentence, beside its screen.
- **Editing in place:** steps are reordered with arrows, and "+ Add a step here" sits between sections.
- **Walk through** opens the walkthrough.

## 4. Compared

| Criterion (the owner's brief) | A. Storyboard | B. Map | C. Script |
|---|---|---|---|
| Where am I, what happens next, how do I change it | **Strong.** The where-line, the selected card, the moving button named on the strip and in the Inspector | Good overview; "next" reads from arrows; the current step's screen is small | Good: every step and its sentence are visible; editing is spread down the page |
| A prominent artboard | **Yes.** One large screen, as on Compositions | No. Many small screens; reading one needs zoom | Partly. Every screen is mid-sized; none is the focus |
| Contextual editing controls | **Inspector, as on Compositions** | Inspector, plus drawing connections on the board | Inline, per section |
| Selection, ordering, navigation between steps | **Strip: click, drag, keyboard Move** | Spatial; keyboard order on a 2-D board must be designed | Arrows; document order |
| A distinct preview or walkthrough mode | **Yes, on the same stage** | Yes, as an overlay | Yes, as a separate view |
| One experience for screens and journeys | **Yes.** A screen is a one-card journey's stage; Compositions has the same layout | Weak. The map has no equivalent for a single screen | Partly. Screens are not documents |
| Does not imply running or carried state | **Yes.** No arrows that look like logic; the moving button is named as a button | **At risk.** Lines and arrows between screens read as a workflow engine and invite branches the model doesn't run | Yes |
| Phone (390 px) | Artboard first; the strip becomes a horizontal rail; the Inspector becomes a sheet | Poor. A board does not fit a phone | **Best.** The document stacks |
| Accessibility | A list of steps with `aria-current`, plus the Inspector's form fields | Hardest: a 2-D board, connection drawing and zoom all need keyboard equivalents | Easiest: document order |
| What it costs | Moderate. Reuses the stage, the Inspector and the gallery's inert thumbnails | High. Pan, zoom, minimap, connection editing | Low to moderate |
| Room to grow | A branch could later show as a fork in the strip, if `on` is ever authorized | Built for branches | Branches don't fit a document |

## 5. Recommendation: A, borrowing from C, with B kept back

**Direction A.** It is the only one that keeps one prominent artboard, and it makes a journey and a screen the same
document as a composition (list, stage, Inspector). It names exactly what moves a walkthrough on: a button the screen
already has. Nothing suggests a workflow engine.

**From C:**

- "What happens here", the step's own sentence, shown on the stage and edited in the Inspector;
- an **Outline only** view of the strip, a document of the steps' sentences, for writing a journey before its screens
  exist. Build's journey starter already makes that outline, and it becomes the strip's first state, with steps
  waiting for their screens.

**From B:** nothing in V5. A map is the right view only once branches run, and branching is reserved
(`on`). Drawing connections before then would promise logic the model does not have.

## 6. What V5 would include, if authorized

Build becomes one document workspace:

- **The left list** holds the project's Journeys and Screens. Kept screens are what "Surfaces" listed. The design
  system's examples are behind a closed disclosure.
- **New…** creates any of three things:
  - a screen: Build's prompt and starters, as today;
  - a journey from an outline: Build's journey starter;
  - a journey from screens already kept: choose them in order.
- **The stage** shows the selected screen or step on an artboard, drawn with the workspace's registry, so C5's native
  controls appear here too.
- **A screen in the list** offers **Make this a composition**. That is the true bridge V4.1 deferred.
- **View** holds the renderer, the canvas appearance and the A2UI version. **Technical details** holds ids, surface
  ids and action names. Export catalog moves to Design system.
- **The legacy pages** (Surfaces, Preview, Flows) stay reachable for the default build. The experimental workspace no
  longer shows them.

### Acceptance criteria (proposed)

The owner made the complete flow experience an explicit visual criterion. V5 is accepted when, in the experimental
build:

1. **Create.** A designer creates a journey three ways: from an outline, from screens already kept, and blank. A step
   whose screen does not exist yet is shown as waiting, never as an error.
2. **Edit.** They add, remove, rename and reorder steps, by pointer and by keyboard. They choose each step's screen by
   its picture, and write what happens there.
3. **Moving on.** They choose what moves each step on from that screen's own buttons, in the buttons' own words, and
   mark the last step.
4. **Walk through.** They walk the journey on the same stage, with the step count and position, Previous and Next,
   the declared buttons moving it on, an end state, and Exit (Esc) back to the same step in Edit.
5. **Honest wording.** "Walk through", never "run". The banner says nothing runs and nothing carries over. No control
   or wording suggests that data passes between steps.
6. **Progressive disclosure.** Ids, action names, the renderer, the canvas appearance and the A2UI version are only
   under View or Technical details.
7. **Widths and access.** 1440, 1024 and 390 px with no horizontal overflow. Axe-clean with no exceptions. Usable by
   keyboard alone. Focus moves predictably between Edit and Walk through. Reduced motion respected.
8. **One workspace.** Build and Compositions share the same list, stage and Inspector, with toolbar items in the same
   places.
9. **Nothing else changes.** No change to what a flow is, except the optional step description below. No new
   storage. Every existing flow opens and walks as before. Before-and-after screens of every flow path.

## 7. Decisions for the owner

| # | Decision | Recommendation |
|---|---|---|
| V5-1 | The direction | A, with C's step sentence and outline; B deferred |
| V5-2 | A step's "What happens here" | An optional `description` on a step: an additive field in `flowStepSchema` and in the browser's `parseFlow`, which must stay rule-identical. Older builds drop it, as unknown keys are dropped today |
| V5-3 | The design system's examples in Build | Behind a closed disclosure in Build's list. They are reference, not the project's work |
| V5-4 | Branching | Stays reserved and unbuilt. No map until it is authorized |
| V5-5 | Order of work | V5.0 failing-first tests, then (a) the document workspace with screens, (b) the journey Edit mode, (c) Walk through, (d) the three ways to create, (e) responsive, accessibility and evidence. One draft pull request, stopping at the V5 checkpoint |

## 8. What this exploration did not do

- **Nothing was built.** It ran no experiment with people, and no external evaluation, which is deferred to the live
  pilot.
- **The prototypes' screens are drawn by hand** to show layout, not rendered by Composer. Their content comes from the
  V4 review's own journey ("Bring a teammate on board").
