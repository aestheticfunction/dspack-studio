# D1.3a: visual-experience reassessment

**Planning and prototyping only.** The owner's decision on D1.3a (sections 4 to 9) asks whether Composer feels like a
thoughtfully designed, professional creative application, not whether it passes its acceptance criteria. This document
answers from screenshots of the corrected experimental build, proposes two materially different directions with
throwaway prototypes, recommends one and bounds its implementation. **No production code was changed for it.** The
direction is the owner's choice.

| Part | Where |
|---|---|
| Screenshots of the corrected build, every evidence state | [screens/before/](screens/before/) (2×) |
| Screenshots of the prototypes at five widths | [screens/prototypes/](screens/prototypes/) (2×) |
| Throwaway HTML prototypes (open in a browser) | [prototypes/](prototypes/) |
| Every persistent sentence, classified | [INVENTORY.md](INVENTORY.md) |
| Raw measurements (CSS px) | [measures.json](measures.json) |

**Method.** gstack `design-review` (first impression, trunk test, goodwill reservoir, the checklist categories),
report-only. gstack `plan-design-review` (its seven passes as ratings, its state table, its decisions table). pstack
`principle-experience-first` (every control is justified; prototype in throwaway HTML before production code) and
`principle-subtract-before-you-add`. Applied by reading and by driving the build in Chromium. No framework was
installed, and no model, subagent or hook was used.

**Evidence base.** The experimental build at the remediation head, served locally, driven by a capture script with
synthetic data: a shadcn/ui project with the long name "Northwind Benefits Enrollment — Employee Self-Service", its
"Notification settings" composition, an Astryx project, a block accepted in Build, the Sample and Agents. Each
screenshot is named after the state it shows.

---

## 1. Summary

Composer's **canvas** is good: real governed instances, drawn by the design system's own renderer, with honest
refusals. The **frame around it** is not yet a creative application's. Four things make it read as an engineering
console:

1. **The header is a navigation problem, not a styling one.** It holds 12 items in a centred 1180 px box whose
   navigation wraps inside a single flex row. With a project open it is **173 px tall at 1440 px** (four rows of links).
   At 820 px it is **401 px tall, one link per row, and the page scrolls 70 px sideways**: Settings is cut off.
2. **The canvas has no stage.** A white 760 px artboard sits straight on the near-black workspace ground (18.6:1). The
   panels, toolbar and canvas share one background, separated by hairlines. Inside the artboard, the composition's own
   card makes a second frame.
3. **Status is said three times, and scope on every screen.** The status pill, the "Passes the design rules" chip and
   the inspector footer all say the same thing. "Kept in this browser…" sits under every Compositions view beside a
   "This device only" chip. [INVENTORY.md](INVENTORY.md): 18 of 88 sentences are Redundant.
4. **Two visual languages.** The shell's navigation and its buttons are uppercase, letter-spaced monospace
   ("SHOW THE COMPOSITIONS LIST", "CREATE DRAFT"). The workspace is sentence-case sans. The header's grid is centred,
   and the workspace's is full-bleed, so the logo sits 193 px in while the workspace starts at 16 px.

**Direction A, "One bar"**, consolidates in place: one app bar of at most two rows, one toolbar row, a stage. **Direction
B, "Gallery and document"**, changes the page model: compositions become a gallery of real thumbnails, and opening one
enters a focused document whose bar replaces the app bar. **B is recommended.** It is built on the same foundations,
and A's bar is its first step, so the first increment is useful whichever direction is chosen.

---

## 2. Evidence states

| State (owner's list) | Screenshot of the current build |
|---|---|
| Empty project | [04 at 1440](screens/before/04-empty-project-1440.jpg), [1280](screens/before/04-empty-project-1280.jpg), [1024](screens/before/04-empty-project-1024.jpg), [820](screens/before/04-empty-project-820.jpg), [390](screens/before/04-empty-project-390.jpg) |
| Creating a composition | [05](screens/before/05-new-composition-1440.jpg), [05b, purpose chosen](screens/before/05b-new-composition-purpose-1440.jpg), [06, the new draft](screens/before/06-new-draft-1440.jpg) |
| Populated shadcn/ui | [09 at 1440](screens/before/09-shadcn-populated-1440.jpg), [1280](screens/before/09-shadcn-populated-1280.jpg), [1024](screens/before/09-shadcn-populated-1024.jpg), [820](screens/before/09-shadcn-populated-820.jpg), [390](screens/before/09-shadcn-populated-390.jpg); [09a, list open](screens/before/09a-shadcn-list-open-1440.jpg) |
| Astryx | [15, refused](screens/before/15-astryx-refused-1440.jpg), [16, a form](screens/before/16-astryx-form-1440.jpg) |
| Structure and Inspector | [08](screens/before/08-structure-inspector-1440.jpg) |
| Insertion | [07](screens/before/07-insert-1440.jpg) |
| Checking and approval | [11](screens/before/11-approve-1440.jpg) (the remediated dialog) |
| From a block | [12, the list](screens/before/12-from-a-block-list-1440.jpg), [13, confirm](screens/before/13-from-a-block-confirm-1440.jpg), [14, the promoted draft](screens/before/14-promoted-draft-1440.jpg) |
| Narrow navigation | [10, phone drawer](screens/before/10-narrow-drawer-390.jpg), and the 820 and 390 shots above |
| The Sample | [01 at 1440](screens/before/01-sample-1440.jpg), [390](screens/before/01-sample-390.jpg) |
| Agents | [02](screens/before/02-agents-1440.jpg) |
| Long project name in Build | [03](screens/before/03-build-long-name-1440.jpg) |

---

## 3. First impressions (gstack design-review format)

**A populated shadcn/ui composition at 1440 × 900** ([09](screens/before/09-shadcn-populated-1440.jpg)).
- The product communicates **an internal tool that has a canvas in it**.
- I notice that the top fifth of the screen is navigation: 173 px of uppercase monospace links in four ragged rows,
  floating in a centred box that does not line up with anything below it.
- The first three things my eye goes to: the white artboard (the brightest thing by far), the green "Approve for A2UI
  0.9.1…" button, whose label is cut off, and the wall of navigation.
- One word: **console**.

**The Sample at 1440** ([01](screens/before/01-sample-1440.jpg)).
- It communicates **a design tool**. One header row, a list of compositions, a real "Hotels in Lisbon" screen.
- I notice that this is the best screen in the product, and that it navigates differently from a project: a segmented
  control (Compositions, Playground, Agents) where a project has ten text links.
- The first three things: "Hotels in Lisbon", the example-data chips, and the three "Approved in the sample" badges on
  the selected card.
- One word: **promising**.

**An empty project at 820 × 1180** ([04 at 820](screens/before/04-empty-project-820.jpg)).
- It communicates **something is broken**.
- I notice that the navigation is a vertical list of ten items, 401 px tall; Settings is clipped at the right edge; and
  the first content is a banner about a local agent, not the project.
- The first three things: the column of links, the truncated project chip, and "No compositions yet. Make one with New
  composition, in the Compositions list", which names a button that is not on screen.
- One word: **unfinished**.

---

## 4. Navigation and information architecture at five widths

Measured on the empty and populated shadcn/ui project with the long project name ([measures.json](measures.json)).
"Artboard top" is where the composition's frame starts, the measure of how much chrome stands above the work.

| Width | Header height | Link rows | Artboard top | Horizontal overflow | What happens |
|---|---|---|---|---|---|
| 1440 | **173** | 4 | 290 | 0 | Twelve items in a centred 1180 px box. The links wrap into a narrow column, because the chip, project and Export take the rest of the row |
| 1280 | **173** | 4 | 290 | 0 | Same |
| 1024 | **211** | 4 | 328 | 0 | Same, and the workspace's toolbar wraps to two rows |
| 820 | **401** | 10 (one per row) | **659** of 1180 | **70 px** | The links stack vertically; the project chip, Export and Settings do not wrap, and push the page sideways |
| 390 | **265** | 5 | **568** of 844 | 0 | Brand and project, then Export and Settings, then three rows of links, then the scope chip, then the banner. The work starts at two-thirds of the screen |

**The cause** is in `apps/composer/app/af-ui.css`. `.af-top__in` is a centred box (`max-width: var(--maxw, 1180px)`)
holding brand, navigation, the workspace's header slot, project, Export and Settings in one flex row. `.af-nav` is
`flex-wrap: wrap`. When the row is full, the navigation shrinks to its narrowest wrapping width and grows downward.
At 720 px and below a separate rule puts it on its own row, which is why 390 px is better than 820 px.

**Long project names.** The project chip truncates at about 170 px ("Northwind Benefits Enroll…") at every width. The
full name appears only in the banner and in a tooltip. In Build the chip also truncates ([03](screens/before/03-build-long-name-1440.jpg)).

**Information architecture.**
- **Twelve items at one level** with a project open: Projects, Sample, Build, Compositions, Preview, Surfaces, Flows,
  Catalog, Governance, Checks, Export, Settings. They are four different kinds of thing: where you are (Projects and
  the project), what you work on (Build to Flows), the project's vocabulary (Catalog to Checks, already set apart by a
  divider), and actions (Export, Settings). They are drawn identically.
- **Two navigation models for the same objects.** The Sample uses a segmented control; a project uses text links.
- **The Sample is a peer of Projects.** It is an example project. At the top level it costs a place in every
  project's navigation.
- **Scope is stated three times on one screen**: the "This device only" chip, the status pill ("Draft on this
  device") and the paragraph under the list ("Kept in this browser for this project…").

The owner's limits apply to every proposal below: no vertical stacks, no shrunken text or targets, and no new
navigation layers.

---

## 5. Canvas and hierarchy (design-review checklist)

**Visual hierarchy.** The brightest object (the white artboard) is the right one, but nothing else is ordered. The
title, status pill, primary action, protocol selector, Fit width and panel toggles share one weight and one row; a
second row carries example data, a second status chip, undo, redo and Select. The primary action is the only filled
control, and its label is truncated ("Approve for A2UI 0.9.1…").

**Separation.** The workspace ground (`--bg #131310`), the panels and the area around the artboard are one colour,
divided by 1 px lines (`--bg` against `--bg-1` is 1.05:1). The artboard is white at 18.6:1 against that ground, so it
glares rather than sits. Inside it, the composition's card has its own border, radius and shadow: a frame inside a
frame.

**Workspace theme against the design-system theme.** This part is right and must stay. The workspace appearance
(Settings) and the canvas's design system are independent (`canvasScopeFor` in `apps/composer/app/registries.ts`,
asserted by `e2e/composer-appearance.spec.ts`), and condition 6 keeps wireframes legible on either. What is missing
is a **stage**: a surface derived from the workspace's own tokens, so it follows any appearance. The prototypes use
`--stage: color-mix(in oklab, var(--bg) 90%, var(--fg) 10%)`. In the default dark appearance that is `#242420`, a
1.19:1 step from the panels: visible, and quiet. In a light appearance the same rule gives a light grey stage under a
white artboard. Nothing is hardcoded.

**Toolbar density.** 13 items in two rows, two of them status displays. pstack's "every control must be justified":

| Control now | Justified where it is? | In the directions |
|---|---|---|
| Title, version | Yes | Kept |
| Status pill | Yes | Kept; the only status |
| "Passes the design rules" chip | No: repeats the pill | Removed |
| Primary ("Approve for A2UI 0.9.1…") | Yes, but truncated | "Approve…"; the dialog names the protocol version, as it already does |
| "Preview A2UI" version select | Rarely changed | In the ⋯ menu; the version stays visible on the artboard's line ("shadcn/ui · light · A2UI 0.9.1") |
| Fit width | Rarely changed | In the ⋯ menu |
| Compositions and Inspector toggles | Yes | Icon toggles with names |
| Example data chips | Yes, but they belong to the canvas | On the artboard's line, as a menu |
| Undo, redo, Select | Yes | Kept, grouped |

**Panel weight.** The inspector is mostly prose: "It has no id. Give it one to bind a typed field or an action, or
to keep track of it while the structure changes" above the Id field, a green paragraph in the footer, and a breadcrumb
of links ([08](screens/before/08-structure-inspector-1440.jpg)). The list panel's cards carry a summary and up to four
badges each, then a four-line paragraph. Structure lists every node in two lines, with icons for elements a designer
did not place (Select trigger, Select content).

**Spacing and grid.** Inside the workspace the 16 px gutter is consistent. The header uses another grid (centred,
24 px gutters), so nothing in it aligns with the panels.

**Typography.** Three faces, which is fine. Oswald for the wordmark, IBM Plex Sans for content. The problem is IBM
Plex Mono, uppercase and letter-spaced, used for navigation and for the shell's buttons: it reads as a terminal and
competes with the content, and it puts two button languages side by side ("CREATE DRAFT" beside "Cancel" in
[05b](screens/before/05b-new-composition-purpose-1440.jpg)).

**Interaction states.** Well covered and truthful: refused, wireframe, checking, changed since the last check, approved
on this device, from a block. The visual treatment of the refused state is strong ([15](screens/before/15-astryx-refused-1440.jpg));
the same long rule text then appears again in the Checks table beside it.

**Content on the canvas.** Wireframe placeholders print implementation words ("SWITCH", "defaultChecked"). They come
from the shared `packages/wireframe-renderers`; designer words ("Switch · off") need a package change, listed in
section 12 as an owner decision.

**Responsive.** At 820 px the page overflows; at 390 px the artboard starts at 568 of 844 px. The panels themselves
behave well: one panel below 1440 px, drawers with a scrim and focus containment on a phone.

---

## 6. Content density

Every visible sentence of six words or more outside the canvas, across 17 states, is classified in
[INVENTORY.md](INVENTORY.md).

| Class | Sentences | Words | What happens |
|---|---|---|---|
| Essential | 49 | 987 | Stays, often shorter |
| Contextual | 15 | 284 | Shown only at its moment |
| Technical | 6 | 211 | Behind "Technical details" |
| Redundant | 18 | 323 | Removed |

818 of 1,805 words of classified prose leave the persistent surfaces. Every statement of a limit (this device only,
not approved, not published, nothing runs) survives once, in the status or at the decision. The redundancy has four
patterns: status said three times; scope on every view; instructions in place of controls; generated filler ("…, made
in Composer on this device").

---

## 7. Trunk test and goodwill

**Trunk test** (what site, what page, the major sections, my options, where am I, how do I search).

| Screen | Result | What fails |
|---|---|---|
| Populated, 1440 (now) | PARTIAL, 4 of 6 | Sections in four ragged rows; the project name truncated; search only in the closed list panel |
| Populated, 820 (now) | FAIL, 3 of 6 | Sections are a 401 px column with Settings clipped; the work starts below the middle of the screen; no search |
| Populated, 390 (now) | PARTIAL, 4 of 6 | The work starts at 568 px; no search |
| A, 1440 and 390 | PARTIAL, 5 of 6 | Search remains in the list panel |
| B gallery, 1440 and 390 | PASS, 6 of 6 | |
| B document, 1440 and 390 | PARTIAL, 5 of 6 | The project's sections are one step back, by design |

**Goodwill**, one uncoached path through a new composition at 1440 px, with the rubric's own weights.

```
Goodwill: 70
  Project opens on Compositions   70 → 60  (−5 ambiguous: twelve items in four ragged rows;
                                            −5 a banner and a paragraph before any content)
  Empty state                     60 → 60  (−5 an instruction to press a button that is elsewhere;
                                            +5 upfront about limits: this device only)
  New composition                 60 → 70  (+5 upfront about limits: purposes that cannot be completed are marked;
                                            +5 top task obvious: one form, an explicit purpose)
  Insert                          70 → 70  (+5 each option says how it is drawn;
                                            −5 the popover covers the canvas it edits)
  Checks                          70 → 65  (−5 the same status in three places; the primary's label truncated)
  Approve dialog                  65 → 70  (+5 upfront about limits: this device only, not published)
  From a block                    70 → 65  (−5 two long reports, in the list and the inspector, beside a refusal)
  FINAL: 65
```

The fills are all in what Composer says. The drains are all in how it is framed.

---

## 8. Ratings (gstack plan-design-review dimensions)

| Dimension | Now | A | B | What a 10 is |
|---|---|---|---|---|
| Information architecture | 4 | 6 | 8 | One place per object; the work never competes with navigation; one navigation model for Sample and projects |
| Interaction state coverage | 7 | 7 | 7 | Unchanged by either direction. B adds gallery states (empty, refused thumbnail, from a block), designed in section 9 |
| User journey and emotional arc | 5 | 6 | 8 | A project opens on its work; making, checking and approving happen without leaving the canvas |
| AI-slop risk (generic look) | 6 | 7 | 7 | A distinctive frame. B's gallery is a common pattern; real renders, not placeholders, keep it specific |
| Design system alignment | 6 | 8 | 8 | One button language; one grid from the bar to the panels |
| Responsive and accessibility | 3 | 7 | 8 | At most two bar rows at every width, no overflow, the work in the first screen on a phone, 44 px targets |
| Unresolved design decisions | — | | | Section 12 |

---

## 9. Two directions

### Common foundations (both directions)

1. **One app bar, full-bleed.** No centred box. At 1360 px and wider: one row, 56 px. From 701 to 1359 px: an
   identity row and a destinations row that scrolls horizontally, with a fade at its edge; 95 px. At 700 px or less:
   the same two rows, with Export and Settings as named icons and the breadcrumb's root hidden. Text and targets stay
   full size. Nothing stacks vertically, and no navigation layer is added.
2. **A stage** derived from the workspace tokens, a white-or-themed artboard with a soft shadow, and a meta line above
   it: example data, the design system, its canvas theme and the A2UI version.
3. **One status place.** A pill with a dot ("Draft · checks pass"). "This device" is in the bar, and moves into the
   pill where the bar hides it. The "Passes the design rules" chip and the inspector's status footer go.
4. **Subtraction first** ([INVENTORY.md](INVENTORY.md)): the 18 Redundant sentences go, and the Contextual and
   Technical ones move to their moment, before anything is added.
5. **One button language**: sentence case, IBM Plex Sans. Navigation in sans, not uppercase mono.
6. **One toolbar row** at 1024 px and wider: title, version, status, Select, undo, redo, panel toggles, ⋯, primary.
7. **Layers, not a node dump.** One line per element, in the designer's words ("Field · How often", "Select · Daily,
   Weekly, Monthly"); parts a designer did not place are folded into their parent.
8. **Inspector tabs**: Element, Examples, Checks. The Approval tab's content moves to where approval happens: the
   Approve dialog, which already says what is recorded, and the version menu, where each version's status and
   Withdraw would live (decision 4).

### Direction A: One bar

Prototype: [prototypes/a-one-bar.html](prototypes/a-one-bar.html). Screens:
[1440](screens/prototypes/a-one-bar-1440.jpg), [1280](screens/prototypes/a-one-bar-1280.jpg),
[1024](screens/prototypes/a-one-bar-1024.jpg), [820](screens/prototypes/a-one-bar-820.jpg),
[390](screens/prototypes/a-one-bar-390.jpg).

**The idea.** Keep today's page model, and consolidate. The bar carries the breadcrumb (Projects / the project, with
its design system), "This device", the destinations, Export and Settings. Beneath it, the workspace keeps its two
panels: the left panel's Compositions and Structure tabs, and the Inspector.

**Desktop.** One 56 px bar and one toolbar row: the artboard starts at **182 px** at 1440 (now 290). Both panels fit at
1440; one panel below 1440, as now.

**Narrow.** 1280 to 701 px: a 95 px bar of two rows, the destinations scrolling; the artboard at 221 to 250 px. At 390
px: the bar's two rows, the title and version, the status and primary, the tools, then the stage; the artboard at
**298 px** (now 568). Panels are drawers, as now.

| Width | Bar | Artboard top | Overflow |
|---|---|---|---|
| 1440 | 56 | 182 | 0 |
| 1280 | 95 | 221 | 0 |
| 1024 | 95 | 250 | 0 |
| 820 | 95 | 250 | 0 |
| 390 | 95 | 298 | 0 |

**Decisions it makes.** Destinations stay where they are; the composition list stays a panel; the editor always
shares the screen with project navigation.

**Trade-offs.** The smallest change, and every route, test id and habit survives. But the bar still carries twelve
items, and the list of compositions remains a narrow column of cards with prose. It fixes the frame without changing
how the work feels.

**Truthfulness.** Unchanged statements, said once: "This device" in the bar (in the status at phone width), the status
pill, the A2UI version on the artboard's line, the Approve dialog's own text (condition 4).

**Scope.** The shell's header and the workspace's toolbar, both in `apps/composer`. Experimental build first.

### Direction B: Gallery and document

Prototypes: [prototypes/b-gallery.html](prototypes/b-gallery.html) and
[prototypes/b-document.html](prototypes/b-document.html). Screens: gallery
[1440](screens/prototypes/b-gallery-1440.jpg), [1280](screens/prototypes/b-gallery-1280.jpg),
[1024](screens/prototypes/b-gallery-1024.jpg), [820](screens/prototypes/b-gallery-820.jpg),
[390](screens/prototypes/b-gallery-390.jpg); document [1440](screens/prototypes/b-document-1440.jpg),
[1280](screens/prototypes/b-document-1280.jpg), [1024](screens/prototypes/b-document-1024.jpg),
[820](screens/prototypes/b-document-820.jpg), [390](screens/prototypes/b-document-390.jpg).

**The idea.** Two modes, as creative tools have them. **Compositions is a page**: a gallery of cards, each a real,
inert thumbnail of the composition's first screen with its name, purpose and status line, under the same bar as A.
"From a block you accepted in Build" is a section of the gallery. **Opening a composition enters a document**: its own
bar replaces the app bar (back to Compositions, the project and the name as a breadcrumb, version, status, tools,
primary), with Layers on the left and the Inspector on the right. The left panel's Compositions tab is no longer
needed.

**Desktop.** The document bar is the only chrome: the artboard starts at **130 px** at 1440 (now 290). The gallery
shows the work before any panel.

**Narrow.** The document bar wraps to two rows below 1360 px (93 px; artboard at 155 to 167 px). At 390 px the
breadcrumb collapses to a back button and the name; status and primary sit on one row and tools on the next (129 px);
the artboard at **191 px** (now 568). The gallery is one column.

| Width | Gallery bar | Document bar | Artboard top (document) | Overflow |
|---|---|---|---|---|
| 1440 | 56 | 56 | 130 | 0 |
| 1280 | 95 | 93 | 167 | 0 |
| 1024 | 95 | 93 | 167 | 0 |
| 820 | 95 | 93 | 155 | 0 |
| 390 | 95 | 129 | 191 | 0 |

**Decisions it makes.** Compositions is a place, not a panel. Project navigation is one step away while editing.
Thumbnails are drawn by the real renderer.

**Trade-offs.** The canvas gets the most room, the hierarchy is clearest, and the list becomes something worth
looking at. It costs more: a page and a mode replace a panel, From a block moves, and some tests change their path
(their test ids can stay). Thumbnails cost rendering time and must be inert. Moving between compositions takes a
step back to the gallery, where today the list sits beside the canvas.

**Truthfulness.** A thumbnail is the governed instance from the same pipeline, or a card that says "Not shown" and
why: never a placeholder image or an illustration. Each card's status line uses the existing statuses ("Draft ·
checks pass", "Draft · 4 things to resolve", "Make a composition from it"). The document's status says "this device".
Condition 3's summary and disclosure move with From a block into its confirmation.

**Scope.** As A, plus the Compositions page, the document bar and the gallery's thumbnails, all in
`apps/composer/experimental/workspace`. No contract, emitter or shared-package change.

### How each direction handles every evidence state

Prototypes cover the populated editor (A and B) and the gallery (B). The other states are specified here, not
prototyped.

| State | Now | A | B |
|---|---|---|---|
| Empty project | Banner; list panel's empty state; canvas's empty state naming a button elsewhere ([04](screens/before/04-empty-project-1440.jpg)) | One empty state on the canvas, with New composition beside it | The gallery's empty state with New composition; From a block below if any |
| Creating a composition | A form in the list panel; "CREATE DRAFT" in mono ([05b](screens/before/05b-new-composition-purpose-1440.jpg)) | The same form, in the workspace's button style | A dialog over the gallery. Condition 1 unchanged: an explicit purpose, its requirement, purposes that cannot be completed marked |
| Populated shadcn/ui | [09](screens/before/09-shadcn-populated-1440.jpg) | [A at 1440](screens/prototypes/a-one-bar-1440.jpg) | [B at 1440](screens/prototypes/b-document-1440.jpg) |
| Astryx | Refusal on the canvas; the rule's text again in Checks ([15](screens/before/15-astryx-refused-1440.jpg)) | The refusal card on the stage; one sentence of what it needs, the rule under Technical details | Same, on the document's stage; the gallery card says "Not shown" and why |
| Structure and Inspector | Two-line node tree; prose-heavy inspector ([08](screens/before/08-structure-inspector-1440.jpg)) | Layers outline; Element tab | Same |
| Insertion | The Add popover covers the canvas ([07](screens/before/07-insert-1440.jpg)) | Anchored to Layers' Add, over the left panel | Same |
| Checking and approval | Three status places; truncated primary ([11](screens/before/11-approve-1440.jpg)) | One pill ("Checking…", then the result); "Approve…" opens the existing dialog | Same |
| From a block | List section with a disclosure (condition 3), long inspector report ([12](screens/before/12-from-a-block-list-1440.jpg), [14](screens/before/14-promoted-draft-1440.jpg)) | Unchanged in the list panel, shorter by the inventory | A gallery section; Promote opens the confirmation with condition 3's summary and disclosure |
| Narrow navigation | 401 px at 820; 265 px at 390 ([04 at 820](screens/before/04-empty-project-820.jpg)) | Two bar rows, 95 px | Same bar on pages; the document bar in the editor |
| The Sample | Segmented control and a scope chip ([01](screens/before/01-sample-1440.jpg)) | The same bar, with the Sample's destinations as its links | Same; its compositions as a gallery |
| Agents | A 760 px column on a 1440 px page, the same sentence twice ([02](screens/before/02-agents-1440.jpg)) | On the bar's grid; one explanatory sentence | Same |

---

## 10. Recommendation

**Direction B, built in order: the common foundations, with A's bar first.**

- The owner's question is whether Composer feels like a creative application. A makes the frame competent. B makes
  the work the subject: a gallery of real screens, and a document with nothing above it but its own bar.
- The measures favour B where it matters: the artboard at 130 px instead of 182 at 1440, and 191 instead of 298 on a
  phone; a trunk test that passes on the gallery.
- The risk is contained. B's pages use A's bar, so step 1 is the same either way, and the owner can stop after
  step 3 with Direction A complete.
- What B does not change: the authority, publication and Sample boundaries, the canvas's independence from the
  workspace theme, every truthful statement, and every acceptance criterion D1.3a passes today.

---

## 11. Bounded implementation plan

Each increment is independently reviewable, lands in the experimental build only, keeps `check-default-artifact`
clean, and changes no contract, emitter or shared package. Tests are written first and fail before the change. No
component expansion.

| # | Increment | Tests (failing first) | Size |
|---|---|---|---|
| V1 | **One app bar** (both directions). Full-bleed, at most two rows; destinations scroll; icons at 700 px or less; the full project name in its accessible name and tooltip. Behind the experimental flag; the default build is unchanged until decision 2 | Bar height ≤ 56 px at 1360 and wider, ≤ 96 px below; no horizontal overflow at 1440, 1280, 1024, 820 and 390 with the long-name fixture; every destination reachable by keyboard with `aria-current`; targets ≥ 44 px; axe clean; focus not obscured at 320 × 256 (the reason the header is static on short windows) | M |
| V2 | **Stage, artboard, one status, subtraction.** The stage token; the artboard's meta line; the Redundant sentences removed and the Contextual and Technical ones moved | `composer-appearance.spec.ts` (canvas independence) green in every appearance; condition 6's ≥ 4.5:1 test green; no literal colour in the new rules; each limit statement (this device, not approved, not published, nothing runs) asserted present exactly once per screen | M |
| V3 | **One toolbar row, Layers, Inspector tabs.** Approval content moved per decision 4 | Toolbar on one row at 1024 and wider; artboard top ≤ 190 px at 1440; canvas share ≥ 60% at 1280 with one panel (D1.1a's measure); the D1.3a and remediation suites green with their test ids kept | M |
| — | *Owner checkpoint: Direction A is complete here* | | |
| V4 | **Compositions gallery** (B). Inert thumbnails from the real pipeline or an honest "Not shown" card; From a block as a section; New composition as a dialog | A thumbnail renders the same governed instance as the canvas; a refused composition shows "Not shown" with the reason; thumbnails have no focusable descendants; keyboard order; one column at 390; a measured time budget for twelve cards | L |
| V5 | **Document mode** (B). The document bar; back to the gallery returns focus to the card; reload reopens the composition | Back and focus; reload; 390 px layout; the limit statements (this device, not published) present in the document | M |
| V6 | **Sample and Agents on the same grid**, then a design-review pass at five widths with screenshots, for the owner | Existing Sample, Agents and Playground suites green; axe at five widths | S |

**Not in this plan:** component expansion, designer words in wireframes (decision 5), the default build's adoption
of the bar (decision 2), and any change to authority, publication or the runner.

---

## 12. Decisions for the owner

| # | Decision needed | Recommendation | If deferred |
|---|---|---|---|
| 1 | Direction | **B**, in the order of section 11 | V1 to V3 are common; start there |
| 2 | When the default build adopts the bar | After V1 has been reviewed in the experimental build, as its own small change | The two builds' headers differ for a while |
| 3 | The Sample's place | Inside Projects, as an example project, not a top-level peer. Test ids can stay | It keeps a top-level slot in every project's bar |
| 4 | The Approval tab | Its content moves to the Approve dialog and the version menu | Keep four tabs; V3 is otherwise unchanged |
| 5 | Designer words in wireframes ("Switch · off", not "SWITCH defaultChecked") | Yes, as a separate change to `packages/wireframe-renderers` | Implementation words stay on the canvas |
| 6 | Thumbnails: live or captured | Live, inert, drawn on demand as cards scroll into view | V4 waits |
| 7 | Sticky bar | Sticky at every width on windows taller than 600 px, static on shorter ones. Today it is also static at 960 px wide or less, because it could be 401 px tall | The bar scrolls away on narrow windows, as now |

---

## 13. What was not done

- No production code was changed for this reassessment; the prototypes are throwaway HTML with static copies of
  what the shadcn/ui renderer draws.
- No usability participants were recruited, and no model, subagent or framework was used.
- gstack's design-review "then fixes them" half and plan-design-review's per-issue questions were not used: the owner
  asked for proposals and a single checkpoint.
