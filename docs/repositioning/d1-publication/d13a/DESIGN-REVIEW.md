# D1.3a: design review

**Report only.** This is gstack's design-review, applied by reading and by driving the experimental build in Chromium
at 1440, 1280, 1024 and 390 px. No framework, hook or additional model call was used.

The review ran after implementation, as DESIGN.md section 1 planned. Where it found a defect against an acceptance
criterion, the defect was fixed in D1.3a, test first, and is listed in section 1. Everything else is reported in
section 2 for a later decision, and was not changed.

Screens are in [screens/](screens/). Each is named after what it shows.

## 1. Found and fixed in D1.3a

Each fix has a test that failed before it.

| # | Finding | Criterion | Fix | Test |
|---|---|---|---|---|
| D1 | A shadcn/ui textarea, checkbox, switch and select were drawn **without the label the designer gave them**. The emitter draws an input's text as its label but drops the text of the others, so their accessible names were lost | AC52, AC53, AC60 | Each control sits in a Field whose FieldLabel the profile donates to the control as its label. The Select in shot 05 reads "How often"; the wireframe Switch reads "Email me a summary" | `new-composition.test.ts`: "draws each shadcn/ui control with the label the designer gave it" |
| D2 | For a shadcn/ui composition, the inspector said an element drawn on the canvas was **"Not on the canvas"**. The emitter folds a card's header, content and footer into the card, so the canvas cannot be mapped back to the template | AC52 | The inspector says nothing about presence it cannot know. Canvas Select is disabled, as before | `composer-d13a.spec.ts`, AC47 and AC51 to AC53: the card footer is selected in Structure, with no "Not on the canvas" |
| D3 | A labelled control's standing would have read **"Partly a wireframe"**: the Field and FieldLabel were counted although nothing draws them | AC52 | Only names the canvas draws count | `new-composition.test.ts`: "says how each is drawn" |
| D4 | A new Astryx data-collection draft, refused for **what its structure lacks**, was titled "this data breaks a design rule" and sent the designer to the example's data | AC51 | "Not shown: it breaks a design rule", and the advice offers Structure first. The Checks table and the checks bar ("Fix it in Structure or Examples") say the same | `composer-d13a.spec.ts`, AC51 and AC53, Astryx |
| D5 | At 390 px an **empty project had no way to open its Compositions list**, so New composition could not be reached | AC60 | "Show the Compositions list" on the empty canvas; closing the drawer returns focus to it | `composer-d13a.spec.ts`, AC60: "390 px: From a block" |
| D6 | At 390 px the project's header **overflowed to 811 px**, and the form's controls were 43 px | AC60 | The project's navigation wraps to its own row; controls are at least 44 px. scrollWidth is 390 | `composer-d13a.spec.ts`, AC60 at four widths |
| D7 | After a reload, a project **reopened on Build**, not on the Compositions it last showed | AC51 | The workspace's restore no longer races the project's own lifecycle | `composer-d13a.spec.ts`: "it survives a reload, and the project reopens on its Compositions" |

## 2. Open findings, for a later decision

**Since this review** ([REMEDIATION.md](REMEDIATION.md)): **O1** is resolved by condition 1 (no preselected purpose);
**O2** by condition 4 (the edit message clears when a check starts); **O7** by condition 3 (the report's detail behind
a disclosure). For **O6**, condition 6 makes the wireframes legible; drawing them natively stays a catalog decision
(CATALOG.md, A1 and A2). **O8, O9, O12 and O13** are taken up by the visual reassessment
([../d13a-visual/](../d13a-visual/)) and its content inventory; none is changed yet. The table below is as reviewed.

Ordered by how much they would help a designer. **[V]** verified in the build; **[P]** design preference;
**[pre]** behaviour that existed before D1.3a and is unchanged by it.

| # | Finding | Recommendation |
|---|---|---|
| O1 | **New composition preselects Destructive action [V].** It is the first intent in both contracts. A designer who accepts the default gets a destructive-action screen, honestly refused until it has a confirmation | Preselect the design system's form intent (shadcn/ui: Structured input; Astryx: Data collection), or require a choice |
| O2 | **A stale edit message [V, pre].** "Added a footer with a button. The checks need to run again." stays after the checks have run and passed, beside "checks pass" (shot 05). D1.3a makes it routine, because a new composition is built by successive inserts | Clear the edit message when the checks next run |
| O3 | **An interaction can be lost to a finishing check [V, pre].** A choice made on the canvas while a re-check finishes is replaced with the re-checked instance. Seen while capturing shot 05; the specs wait for the pass | Keep the canvas inert until the instance it shows is the checked one, or say "Checking…" over it |
| O4 | **Canvas selection is unavailable for shadcn/ui compositions [V].** The emitter folds a card's parts. Select is disabled with its reason, and Structure selection works | A source map from the emitter, or a canvas selection that walks the template. Its own increment |
| O5 | **A shadcn/ui control's value is not kept when the canvas re-renders [V].** The value lives only in the drawn control (shot 05's Weekly), and it resets on the next edit or check | Acceptable for previewing an interaction. Needed before a shadcn/ui composition can take typed input in the Playground |
| O6 | **Wireframe controls in a shadcn/ui form [V].** Long text field, Checkbox, Switch and Separator are labelled wireframes and are not interactive (shot 05) | [CATALOG.md](CATALOG.md), group A |
| O7 | **"From a block" is long in the list panel [V].** The report of what is not carried (four field checks) runs past a screen at 1440 px, so Promote is below the fold (shot 08) | Put "Not carried" behind a disclosure, as Technical details are |
| O8 | **The same empty state twice [V, P].** "No compositions yet" is in the list and on the canvas (shots 01 and 02) | Keep the list's; the canvas can say only where New composition is |
| O9 | **Two button styles in one form [V, P].** "CREATE DRAFT" uses the shell's uppercase mono button, and "Cancel" sentence case (shot 02) | One style for the workspace's forms |
| O10 | **A long rule shown three times [V, pre].** A blank Astryx draft's refusal shows the rule's rationale as its lead, again under Technical details, and again in the Checks table (shot 06) | Lead with one sentence of what it needs; keep the full rationale once, under Technical details |
| O11 | **The State menu truncates [V, pre]** ("Start (on the c…", shots 04 and 05) | Wrap, or a tooltip |
| O12 | **The shell's banner [V, pre].** "Opened “Settings”. This project works in your browser; connect the local agent to work on real files." takes a row above the workspace on every project view | Out of D1.3a's scope (the shell); noted for the default-build cleanup (PD9) |
| O13 | **The phone header is 219 px tall with a project open [V].** No overflow, but the canvas starts low | The single-bar consolidation of the shell, already planned |
| O14 | **Resizing with both panels open [V, pre].** Narrowing a 1440 px window to 1280 or 1024 px with both panels open keeps both open (canvas share 0.516 and 0.395). This is identical in the Sample. D1.1a's measure, on a fresh load, holds (section 3) | Close one panel when the width crosses 1440 px, as a fresh load does |

## 3. Measurements

From the D1.3a demonstration's shadcn/ui preference form, on a fresh load (`screens/13` and `14`). D1.1a's criterion
is at least 60% for the canvas at 1280 px with one side panel open.

| Width | Panels | Canvas share |
|---|---|---|
| 1280 | Compositions closed, Inspector open | **73.4%** |
| 1024 | Compositions closed, Inspector open | **66.8%** |
| 390 | Empty project | Header 219 px tall; scrollWidth 390 (no horizontal overflow) |

Axe is clean at 1440, 1280, 1024 and 390 px for the header, New composition and the list, and at 390 px for From a
block. These checks are in `composer-d13a.spec.ts`, AC60.

## 4. The seven passes, briefly

| Pass | Verdict |
|---|---|
| Information architecture | One header row. Compositions is a project destination, and the Sample is reached as Sample. Nothing was added but the divider (shot 01) |
| Interaction states | Empty, creating, refused (honestly incomplete), passing, approved on this device, and promoted. Every one has a screen, and a test where it matters |
| The designer's journey | Create, add, check, interact and reload work in both design systems (shots 03 to 07, 13 and 14). O1 and O2 are the roughest edges |
| Generic-pattern risk | The insert list is each design system's own. Purposes are each contract's own intents, with their own descriptions (shot 02) |
| Design-system alignment | Native and wireframe drawing is stated per insertable, from the registry the canvas uses (shot 04) |
| Responsive and accessible | Four widths, 44 px targets on a phone, the form and drawer contain and return focus, axe-clean (D5, D6). O13 remains |
| Unresolved decisions | O1, O7 and the catalog and portability plans' decisions |
