# V1 amendment: navigation and information architecture

The owner asked for this before the new application bar is built: should all eight destinations keep equal weight, or
is there a simpler model a designer can hold in their head? This record compares the current flat navigation with
three alternatives, recommends one for V1, and leaves one question for the V3 checkpoint.

**Constraints from the owner.**
- "Do not simply hide destinations inside menus to reduce the header's height."
- "The objective is to simplify the designer's mental model, not merely reduce the number of visible controls."
- For V1: "Keep the eight-destination model provisionally. Do not add another navigation level."
- A grouping that needs a substantial workflow change goes to the checkpoint rather than into V1.

**Method.**
- Throwaway HTML prototypes of the bar ([prototypes/](prototypes/)), in Composer's own dark workspace tokens.
- Each prototype was measured in Chromium at ten widths, with the reviewer's long project name ("Northwind Benefits
  Enrollment — Employee Self-Service") and a short one ("Northwind Benefits").
- The prototypes share one identity cluster, one set of utilities and one fitting rule, so the comparison is about the
  destinations.
- The fitting rule: one row when the content fits, measured rather than set by a breakpoint; otherwise two rows.
- Screens: [screens/nav/](screens/nav/).

## 1. What the eight destinations are

The question is what each destination works on. The code answers it.

| Destination | What it works on | Where in the journey ([../PRODUCT.md](../PRODUCT.md), section 4) | How often |
|---|---|---|---|
| **Build** | Generates a surface from a prompt; the designer accepts or rejects blocks | Create | Often, at the start of a project |
| **Compositions** | The project's reusable screens: create, edit, try with examples, check, approve on this device | Create, define, try, check, approve | Most often: D1.3's work happens here |
| **Preview** | Every surface Build produced, drawn in the design system or the wireframe; catalog export | Try | Now and then |
| **Surfaces** | The same surfaces as a list; edit one's structure by hand | Define | Now and then |
| **Flows** | Preview opened in flow mode (`PreviewView focus="flows"`): surfaces in order, walked step by step | Try | Rarely |
| **Catalog** | The design system's components; drills into a component and its mapping | Reference | Rarely |
| **Governance** | The design system's rules | Reference | Rarely |
| **Checks** | The project's surfaces judged against those rules; Build links here when it is blocked | Check | When something fails |

"How often" is inferred from the journey and from the walkthroughs in earlier records. Nothing was measured with
people, and no participant was recruited.

**What this shows.**
- **Preview, Surfaces and Flows are views of Build's output.** All three read the surfaces Build produced and accepted,
  not the project's compositions. Flows is literally Preview in another mode; the audit found the two showing the same
  page ([../AUDIT.md](../AUDIT.md), N4).
- **Catalog, Governance and Checks share one object: the design system's contract.** Checks applies the contract's
  rules to the project's surfaces. The existing divider already sets these three apart; it does not say why.
- **Build and Compositions are the two ways of making a screen**: generate one, or compose one. The review calls them
  two creative lines (REVIEW B3, point 5).
- **Preview is a page, not an action.** It has its own controls (registry, canvas appearance, export), and Flows shares
  its implementation. A Preview button would still lead to a full page, so it would be a destination dressed as an
  action. Inside Compositions, previewing is already contextual: the canvas is the preview.
- **Repository** appears only for a project connected to a local repository. It tracks the authorship of that
  repository's design system, so it belongs with the design-system destinations.

## 2. Before: the current navigation

The experimental build at `62402e3`. The default build has the same bar without Sample and Compositions.

**No project open.**
```
[AF] Composer   Projects*  Sample                                   Settings
```

**A project open.** The project's destinations, in a centred box of at most 1180 px:
```
[AF] Composer   Projects  Sample  Build  Compositions  Preview  Surfaces  Flows | Catalog  Governance  Checks
                (Repository, for a local-repository project)   [Compositions only: "This device only"]
                [chip: project name · source]   Export   Settings
```

**The Sample open.** The project's destinations, chip and Export disappear. The workspace adds its own scope label and
a segmented control:
```
[AF] Composer   Projects  Sample*   [Astryx sample · This device only]  Workspace: Compositions | Playground | Agents   Settings
```

Reached from inside views rather than from the bar: Component and Mapper (from Catalog), Surfaces and Checks (links in
Build), and the Projects page's line "Open the Sample or try a journey in the Playground".

**What goes wrong** (measured in [../d13a-visual/README.md](../d13a-visual/README.md), section 4):
- The bar is 173 px tall at 1440 and 1280, in four rows of links.
- At 820 px it is 401 px tall, with one link per row, and pushes the page 70 px sideways.
- At 390 px it is 265 px, and the work starts two-thirds of the way down the screen.
- Twelve items of four different kinds look the same: where you are, what you work on, the design system, and actions.
- The Sample uses a segmented control; a project uses links. Two navigation models for the same kind of thing.
- The header's content changes with the destination. Only Compositions portals in a scope label, so the header's
  height changes as you move between destinations.

## 3. The alternatives

Each was drawn as a prototype. All use the same identity cluster: the mark, "Projects", then the project chip, whose
second line says where the work is kept and the design system. All use the same utilities: Export for the project,
Settings for the application, set apart.

| | **Flat** (today, consolidated) | **A. Grouped bar** | **B. Places and views** | **C. Menu and action** |
|---|---|---|---|---|
| Prototype | the review's [a-one-bar.html](../d13a-visual/prototypes/a-one-bar.html) | [nav-a-grouped.html](prototypes/nav-a-grouped.html) | [nav-b-places.html](prototypes/nav-b-places.html) | [nav-c-menu.html](prototypes/nav-c-menu.html) |
| Top level | Eight peers, one divider | The same eight, in one level: the project's screens, then a labelled "Design system" group | Three places: Build, Compositions, Design system | Four destinations, a "Design system" menu, and a Preview button |
| Second level | None | None | A row of views under each place: Generate, Surfaces, Flows, Preview under Build; Catalog, Governance, Checks under Design system | A menu holding Catalog, Governance and Checks |
| What it claims about the model | Nothing: eight unrelated places | Two kinds of thing: your screens, and the design system that governs them | Three places, and views of each | Five things, plus a box of secondary ones |

Screens at 1440, 1366, 1024, 820, 390 and 320 px, with the long name:
- A: [1440](screens/nav/nav-a-grouped-1440.jpg), [1366](screens/nav/nav-a-grouped-1366.jpg),
  [1024](screens/nav/nav-a-grouped-1024.jpg), [820](screens/nav/nav-a-grouped-820.jpg),
  [390](screens/nav/nav-a-grouped-390.jpg), [320](screens/nav/nav-a-grouped-320.jpg).
- B: [1440](screens/nav/nav-b-places-1440.jpg), [1366](screens/nav/nav-b-places-1366.jpg),
  [1024](screens/nav/nav-b-places-1024.jpg), [820](screens/nav/nav-b-places-820.jpg),
  [390](screens/nav/nav-b-places-390.jpg), [320](screens/nav/nav-b-places-320.jpg).
- C: [1440](screens/nav/nav-c-menu-1440.jpg), [1366](screens/nav/nav-c-menu-1366.jpg),
  [1024](screens/nav/nav-c-menu-1024.jpg), [820](screens/nav/nav-c-menu-820.jpg),
  [390](screens/nav/nav-c-menu-390.jpg), [320](screens/nav/nav-c-menu-320.jpg).

## 4. Measurements

Measured in Chromium. "Chrome" is everything above the page: the bar, plus B's row of views. "Visible" counts
destinations wholly inside the bar without scrolling. C's three menu items are counted as not visible. Every
alternative had 44 px targets and chrome text of at least 12 px at every width. No item overlapped another, except in
C at 320 px (14 px).

| Width | Name | A: chrome / rows / visible | B: chrome / rows / visible | C: chrome / rows / visible | Flat (review's prototype) |
|---|---|---|---|---|---|
| 1920 | both | 45 / 1 / 8 of 8 | 90 / 1 / 3 of 3 places | 45 / 1 / 5 of 8 | — |
| 1440 | short | 45 / 1 / 8 | 90 / 1 / 3 | 45 / 1 / 5 | 56 |
| 1440 | long | **45 / 1 / 8** | 90 / 1 / 3 | 45 / 1 / 5 | 56, clears by 4 px |
| 1400 | long | 89 / 2 / 8 | 90 / 1 / 3 | 45 / 1 / 5 | **overlaps by 18 px** |
| 1366 | short | 45 / 1 / 8 | 90 / 1 / 3 | 45 / 1 / 5 | fits |
| 1366 | long | 89 / 2 / 8 | 90 / 1 / 3 | 45 / 1 / 5 | **overlaps by 36 px** |
| 1360 | long | 89 / 2 / 8 | 90 / 1 / 3 | 45 / 1 / 5 | **overlaps by 40 px** |
| 1280 | both | 89 / 2 / 8 | 90 / 1 / 3 | 45 / 1 / 5 | 95, two rows |
| 1024 | both | 89 / 2 / 8 | 90 / 1 / 3 | 89 / 2 / 5 | 95 |
| 820 | both | 89 / 2 / 8 | 134 / 2 / 3 | 89 / 2 / 5 | 95 |
| 390 | both | 89 / 2 / 4, current in view | 134 / 2 / 3 | 89 / 2 / 4; the open menu pushes the page 146 px sideways | 95; current hidden |
| 320 | both | 89 / 2 / 3, current in view | 134 / 2 / 3 | 89 / 2 / 3; page pushed 216 px | — |

The flat column is the review's own measurement of its prototype (REVIEW B3). Its overlaps come from switching to two
rows at a fixed 1360 px. The other three alternatives switch only when the content does not fit, and none overlaps
except C at 320 px.

The raw figures for A, B and C are in [screens/nav/measurements.json](screens/nav/measurements.json).

## 5. Evaluation

| Criterion | Flat | **A. Grouped bar** | B. Places and views | C. Menu and action |
|---|---|---|---|---|
| **Discoverability** | Every destination visible, but nothing says how they relate | Every destination visible, and the label says what the last three are for | A place's views are visible only inside that place. Surfaces and Flows are no longer visible from Compositions | Catalog, Governance and Checks are behind a closed menu; when one of them is current, it is not visible in the bar |
| **Task frequency** | The most-used destinations (Compositions, Build) look the same as the rarest | The two creative destinations lead; the rarely used design-system destinations are set apart under a label | Matches frequency best: two of three places are creative | Matches frequency, at the cost of hiding |
| **Information hierarchy** | One level, four kinds of thing drawn alike | Identity, the project's screens, the design system, actions: each drawn differently, all in one level | The clearest hierarchy, at the cost of a second level | Hierarchy made by hiding, not by grouping |
| **Navigation effort** | One click to anything | One click to anything | One click to a place; two to another place's view | Two clicks to Catalog, Governance or Checks |
| **Responsive behaviour** | Overlaps at 1360 to 1400 px with a long name (fixed breakpoint); scrolls blind on phones | One row at 1440 with both names and at 1360 with the short name; two rows below; no overlap; the current destination in view at 390 and 320 | Always two bars' worth of chrome (90 to 134 px), the most of any | The fewest pixels on desktop. On a phone the menu overflows the page sideways, and the hidden destinations stay hidden |
| **Workflow change** | None | None: the same destinations, routes and test ids, in the same order | Substantial: Surfaces, Flows and Preview become views of Build; the route to each changes; Build's own links and the specs' paths change | Moderate: three destinations move into a menu; Preview's meaning changes |
| **Within the owner's V1 limits** | Yes | Yes | **No**: it adds a level | **No**: it hides destinations to reduce the bar |

## 6. Recommendation

**V1 adopts A, the grouped bar.**

It is the only alternative that simplifies the model without hiding anything or adding a level. Every destination is
still one click away, under the same route and test id. The bar says, in one level, what a designer works on and what
governs it.

**Answers to the owner's questions.**

| Question | Answer |
|---|---|
| Are Surfaces, Flows and Preview contextual views of Build? | **Yes, in substance.** All three work on what Build produced, and Flows is Preview in another mode. Making them views of Build is alternative B, which adds a level and changes the route to three destinations. It goes to the **V3 checkpoint**, as the owner's decision already asks ("whether Surfaces and Flows are destinations or views of Build") |
| Do Catalog, Governance and Checks belong under one Design system destination? | **They belong together, and A says so** with a visible "Design system" label on their group. Making them one destination with tabs is a second level (B); putting them in a dropdown hides them (C). Neither is right for V1 |
| Should Build and Compositions remain the primary creative destinations? | **Yes.** They lead the bar, in today's order. Opening a project still lands on Build |
| Is Preview better as a contextual action or mode? | **Not as an action.** It is a page with its own controls, and Flows shares it. The honest simplification is to merge Preview and Flows into one destination with a mode, which is a workflow change for the checkpoint. Inside Compositions, preview is already contextual: the canvas |
| Are secondary destinations better served by dropdowns, contextual tabs or another pattern? | **By a labelled group in the same level.** Dropdowns cost a click and hide the current destination; contextual tabs are a second level. Export and Settings are actions, not destinations: they sit apart at the right, Settings divided from Export because it belongs to the application, not the project |

**What A does to the bar, in all three contexts.**

| Context | After |
|---|---|
| No project | `[AF] Composer  Projects*  …  Settings`. The Projects page gains a **Sample** section of its own, distinct from the designer's projects and from the read-only examples: "Open the Sample" and "Try a journey in the Playground" |
| A project | `[AF] Composer  Projects / [project name · This device · design system]  Build  Compositions  Preview  Surfaces  Flows │ Design system  Catalog  Governance  Checks (Repository)  Export │ Settings` |
| The Sample | `[AF] Composer  Projects / [Astryx sample · This device · Sample]  Compositions  Playground  Agents  Settings`. The Sample's three destinations become the bar's destinations, in the same style as a project's. The segmented control goes. Playground and Agents appear nowhere else |

**What changes for the designer.**
- **The Sample is no longer a top-level peer** (owner's decision 3). It is one click further away: Projects, then
  "Open the Sample". In exchange, it stops occupying a place in every project's bar, and inside it the bar shows its own
  destinations as a project's bar does.
- **"This device" is part of the project's identity**, on every destination, instead of a label that appears on
  Compositions only. The bar is therefore the same height on every destination.
- **The full project name** is in the chip's accessible name and tooltip, and on the Projects page. The chip truncates
  at 240 px.
- At widths where the identity row would not fit, the brand word and the utilities' words go, and their accessible
  names stay: Export and Settings become named icons. The "Projects" crumb and "This device" always stay.

## 7. Before-and-after maps

**Before** (project open, experimental build):
```
Composer
├── Projects
├── Sample ──────────────── its own header: Workspace: Compositions | Playground | Agents
├── Build ─── links to Surfaces, Checks
├── Compositions ───────── adds "This device only" to the header
├── Preview
├── Surfaces
├── Flows (= Preview, flow mode)
├── │ Catalog ─── Component, Mapper
├── Governance
├── Checks
├── (Repository)
├── [project chip]
├── Export
└── Settings
```

**After V1** (A):
```
Composer
├── Projects ──────────── your projects · Sample (Open the Sample; Playground) · examples
│   ├── / project name · This device · design system
│   │   ├── Build ─── links to Surfaces, Checks
│   │   ├── Compositions
│   │   ├── Preview
│   │   ├── Surfaces
│   │   ├── Flows
│   │   └── Design system
│   │       ├── Catalog ─── Component, Mapper
│   │       ├── Governance
│   │       ├── Checks
│   │       └── (Repository)
│   └── / Astryx sample · This device · Sample
│       ├── Compositions
│       ├── Playground
│       └── Agents
├── Export   (a project's action)
└── Settings (the application's)
```

Every destination of the "before" map is in the "after" map, with the same route and test id. The Sample's test id
moves with it to its entry on the Projects page. "Design system" is a label, not a destination: nothing is behind it.

**For the V3 checkpoint, not authorized now** (B, places and views):
```
Composer / Projects / project
├── Build:          Generate · Surfaces · Preview and flows
├── Compositions
└── Design system:  Catalog · Governance · Checks
```
This reduces the project's top level from eight to three. It also changes the route to six destinations and adds a
level. It is the honest way to reduce the count, and the owner's decision to make.

## 8. What V1 takes from this

These become V1's acceptance criteria in [PLAN.md](PLAN.md):

1. One level; the same eight destinations, plus Repository where it applies, with their routes and test ids.
2. The Design system group carries a visible label; the first group carries an accessible name ("Screens").
3. One row when the content fits, measured; two rows otherwise; never more.
4. No overlap and no horizontal page overflow from 320 to 1920 px, with both names.
5. The current destination is in view on load. A focused destination scrolls fully into view. An edge fades only when
   more lies beyond it.
6. 44 px targets and chrome text of at least 12 px.
7. The same height on every destination at a given width and context.
8. "Projects" and "This device" survive at 390 and 320 px.
9. All three contexts are drawn and tested.
10. The Sample's entry on the Projects page ships in the same increment as its removal from the bar.

## 9. Limits of this exploration

- The prototypes are static pages with placeholder bodies. They show the bar's layout and fitting rule, not the
  product's behaviour. Behaviour is proved in V1.
- Frequency is inferred from the journey, not measured with people.
- B's and C's second level and menu were drawn only far enough to measure and judge them. They are not designs.
- The review's flat prototype was not re-measured here; its figures are the review's.
