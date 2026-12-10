# V6c coverage baseline: what Composer covers of its two design systems today

The owner asked V6c to record, as a baseline for catalog expansion and design-system import, how much of Astryx and
shadcn/ui Composer covers today ([ACCEPTANCE.md](ACCEPTANCE.md), section 9). This file is that record. It changes
nothing: no catalog contract, emitter profile, protocol schema, renderer package or toolchain pin was edited to make
it.

Every figure here is computed, not typed in. They come from the functions the Design system destination itself uses
(`apps/composer/experimental/design-system/model.ts`: `componentEntries`, `countsOf`, `categoriesOf`, `behaviourOf`,
`emittedTreatments`), applied to each project's real contract, its emit report from `projectEmit`, and the registry
the experimental workspace draws with (`wireframedNames` in `experimental/workspace/registries.ts`). The destination
shows the same counts on screen. The one figure measured in the browser is how many treatments the renderer draws
alike (section 5).

| | |
|---|---|
| Measured on | V6c's head, from `main` at `4b3d955` (#181's merge) |
| Contracts | `apps/composer/shadcn-v3-project/shadcn-ui.dspack.json` and `apps/composer/astryx-project/astryx.dspack.json` (byte-identical to their copies in `packages/contracts/`) |
| Registry | The experimental workspace's, which adds the native Spinner and Skeleton that the default build keeps as wireframes (P2b's review, B1) |
| Protocols | A2UI 0.9.1 and 1.0, both emitted by `projectEmit` |

## 1. The denominators

These are separate counts, and each is counted against the one before it:

1. **Described.** The components the project's DSPack contract declares. This is the design system *as the contract
   describes it*, not the upstream library. shadcn/ui publishes more components than its contract describes; D12's
   roadmap counted 103 top-level modules in the upstream Astryx library, not all of them components. Neither upstream
   is recounted here.
2. **Representable.** A described component the A2UI catalog can carry. It is either *mapped* to a catalog component,
   or it *dissolves* when a screen is emitted and what it holds is emitted instead ("drawn through its contents").
3. **Gap.** A described component the catalog cannot carry. The emitter records why. Nothing is drawn for it.
4. **Catalog entries.** The component names the emitted A2UI catalog declares: the mapped components, plus the
   structural `Text` and `Column` where the contract has no component of its own for them.
5. **Drawn natively** or **wireframe.** Of the mapped components, those the workspace's registry has a renderer for,
   and those it draws as the honest wireframe.
6. **Behaviour.** Of the mapped components, what a person can do with each in a running screen (section 4).

A natively drawn control is not necessarily an operable one: drawing (5) and behaviour (6) are separate counts.

## 2. The figures

| | shadcn/ui | Astryx |
|---|---|---|
| **Described** by the contract | **34** | **12** |
| Representable | 30 of 34 | 11 of 12 |
| — mapped to a catalog component | 25 | 11 |
| — drawn through its contents | 5 | 0 |
| **Gaps** | **4** of 34 | **1** of 12 |
| Catalog entries, A2UI 0.9.1 | 27 (25 mapped + `Text` + `Column`) | 12 (11 mapped + `Column`) |
| Catalog entries, A2UI 1.0 | 27, the same names | 12, the same names |
| Mapped and **drawn natively** | **17** of 25 | **11** of 11 |
| Mapped and drawn as a **wireframe** | **8** of 25 | 0 of 11 |
| Shown in the gallery as Drawn | 22 (17 natively + 5 through their contents) | 11 |
| **Collects a value** | **1** of 25 | **1** of 11 |
| Sends an action | 2 of 25 | 2 of 11 |
| Shown, not operable (presentation-only) | 5 of 25 | 1 of 11 |
| Presents content, takes no input | 17 of 25 | 7 of 11 |
| Categories the contract declares | 7, plus "Other" for 4 components with none | 7 |

The Design system toolbar reads, for a new project: shadcn/ui, "34 components · 22 drawn · 8 wireframe · 4 gaps";
Astryx, "12 components · 11 drawn · 0 wireframe · 1 gap".

## 3. Each component

### shadcn/ui (34)

| Component | Contract category | State | A2UI name | Behaviour | Variants → treatments |
|---|---|---|---|---|---|
| Button | Interactive | Drawn | Button | Sends | 6 → 3 (section 5) |
| Alert Dialog | Overlay | Drawn | AlertDialog | Sends | — |
| Dialog | Overlay | Drawn | Dialog | Presents | — |
| Card | Other | Drawn | Card | Presents | — |
| Input | Interactive | Drawn | TextField | **Collects** | — |
| Badge | Other | Drawn | Badge | Presents | 4 → 4 in the catalog → **1** drawn (section 5) |
| Dropdown Menu | Interactive, Overlay | Wireframe | DropdownMenu | Presents | — |
| Table | Other | Drawn | Table | Presents | — |
| Popover | Overlay | Wireframe | Popover | Presents | — |
| Tooltip | Overlay | **Gap** | — | — | — |
| Sheet | Overlay | Wireframe | Sheet | Presents | — |
| Field | Form | Through its contents | — | — | — |
| FieldSet | Form | Through its contents | — | — | — |
| FieldGroup | Form | Through its contents | — | — | — |
| Form | Form | Through its contents | — | — | — |
| Separator | Layout | Drawn | Separator | Presents | — |
| Avatar | Content | Wireframe | Avatar | Presents | — |
| Accordion | Interactive | **Gap** | — | — | — |
| Scroll Area | Layout | Through its contents | — | — | — |
| Aspect Ratio | Layout | Wireframe | AspectRatio | Presents | — |
| Tabs | Navigation, Interactive | Wireframe | Tabs | Presents | — |
| Breadcrumb | Navigation | **Gap** | — | — | — |
| Pagination | Navigation | **Gap** | — | — | — |
| Label | Other | Drawn | Label | Presents | — |
| Textarea | Interactive | Drawn | Textarea | Shown, not operable | — |
| Checkbox | Interactive | Drawn | Checkbox | Shown, not operable | — |
| Switch | Interactive | Drawn | Switch | Shown, not operable | — |
| Radio Group | Interactive | Drawn | RadioGroup | Shown, not operable | — |
| Select | Interactive, Overlay | Drawn | Select | Shown, not operable | — |
| Alert | Feedback | Drawn | Alert | Presents | 2 → 2 |
| Progress | Feedback | Wireframe | Progress | Presents | — |
| Skeleton | Feedback | Drawn (experimental registry) | Skeleton | Presents | — |
| Spinner | Feedback | Drawn (experimental registry) | Spinner | Presents | — |
| Sonner | Feedback, Overlay | Wireframe | Sonner | Presents | — |

Categories, with the number of components in each (a component can be in two): Interactive 10, Overlay 8, Form 4,
Layout 3, Content 1, Feedback 5, Navigation 3, and Other 4 (Card, Badge, Table and Label, which the contract gives no
category).

### Astryx (12)

| Component | Contract category | State | A2UI name | Behaviour | Variants → treatments |
|---|---|---|---|---|---|
| AlertDialog | Overlay | Drawn | AlertDialog | Sends | — |
| Dialog | Overlay | Drawn | Dialog | Presents | 2 → 2 |
| Button | Action | Drawn | Button | Sends | 4 → 4 |
| Badge | Feedback & Status | Drawn | Badge | Presents | 14 → 14 |
| Card | Container | Drawn | Card | Presents | 12 → 12 |
| TextInput | Data Input | Drawn | TextField | **Collects** | — |
| DropdownMenu | Action, Overlay | **Gap** | — | — | — |
| Table | Table & List | Drawn | Table | Presents | — |
| Text | Content | Drawn | Text | Presents | — |
| List | Table & List, Container | Drawn | List | Presents | — |
| SelectableCard | Container, Data Input | Drawn | SelectableCard | Shown, not operable | 13 → 13 |
| MetadataList | Content | Drawn | MetadataList | Presents | — |

Categories: Action 2, Overlay 3, Container 3, Content 2, Data Input 2, Feedback & Status 1, Table & List 2.

### The five gaps, in the emitter's words

| System | Component | Why the catalog cannot carry it | Blocked on |
|---|---|---|---|
| shadcn/ui | Tooltip | A hover- or focus-revealed label; A2UI names no hover or visibility event, so two renderers could not agree which event reveals it | A2UI upstream |
| shadcn/ui | Accordion | Repeated items with nested named parts and no cross-sibling key, a shape the emitter's vocabulary does not yet express (dspack-emit#34) | The emitter |
| shadcn/ui | Breadcrumb | A trail of links with `aria-current`; A2UI has `openUrl` but no link vocabulary | A2UI upstream |
| shadcn/ui | Pagination | Page links; the same missing link vocabulary | A2UI upstream |
| Astryx | DropdownMenu | The contract's `items` array declares no item shape (labels, actions, separators) | The contract |

The Design system destination shows each of these reasons on the component's card and page. It draws nothing for a
gap.

## 4. What a person can do with each control

Behaviour is read by `behaviourOf` from the emitted catalog entry, and, for shadcn/ui's five value-entry controls,
from the renderer package's presentation rule:

- **Collects a value**: the entry's `value` is bound to the screen's data. shadcn/ui's Input and Astryx's TextInput,
  both as `TextField`. **These are the only two controls in either system whose value a screen collects today.**
- **Sends an action**: the entry carries an action. Button and AlertDialog in both systems. In Composer it says what
  it would send and sends nothing.
- **Shown, not operable**: the control is drawn, and a person cannot change it.
  - shadcn/ui's Textarea, Checkbox, Switch, RadioGroup and Select: shadcn/ui v3's catalog gives none of them a
    bindable value, so the renderer draws each in the state the screen gives it and lets no one change it (C5b, in
    `packages/shadcn-form-renderers/src/presentation.ts`). A Select would be operable if a screen could bind its
    value; in a shadcn/ui project today none can.
  - Astryx's SelectableCard: the catalog carries its selection as a plain boolean (`isSelected`), with no binding and
    no action, so the screen's data says whether it is selected and choosing it collects nothing. V6c found that the
    destination's first reading called this "Presents content", because the property is declared inside the entry's
    `allOf`; it was corrected, with a test that failed first (V6c.md, section 3).
- **Presents content**: everything else. It takes no input.

Making the shown controls collect values is C5c's subject (#176, planning only). Nothing in V6c changes it.

## 5. Variants and treatments

A **variant** is what the contract declares (Button's `variant`: default, destructive, outline, secondary, ghost,
link). A **treatment** is what the project draws. Two things can collapse variants:

1. **The catalog.** `emittedTreatments` emits a specimen for each variant and groups those whose emitted messages
   are identical. shadcn/ui's Button: the six variants are emitted as three treatments, Default; Destructive,
   Outline and Secondary; Ghost and Link. This is the collapse F2 is to remove, and V6c does not change it.
2. **The renderer.** Once every treatment is drawn, the page compares the drawings and merges those drawn alike. This
   is measured in the browser, not listed. shadcn/ui's Badge: the catalog keeps its four variants apart, and the
   renderer draws all four alike, so the page shows one treatment and says so.

| System | Component | Declared variants | Emitted treatments | Drawn treatments |
|---|---|---|---|---|
| shadcn/ui | Button | 6 | 3 | 3 |
| shadcn/ui | Badge | 4 | 4 | **1** |
| shadcn/ui | Alert | 2 | 2 | 2 |
| Astryx | Button | 4 | 4 | 4 |
| Astryx | Badge | 14 | 14 | 14 |
| Astryx | Card | 12 | 12 | 12 |
| Astryx | SelectableCard | 13 | 13 | 13 |
| Astryx | Dialog | 2 | 2 | 2 |

The browser figures for shadcn/ui's Button and Badge and Astryx's Button are asserted by `e2e/composer-v6c.spec.ts`.
The other drawn counts were read from the pages during V6c's inspection.

## 6. A2UI 0.9.1 and 1.0

`projectEmit` emits each project's catalog for both versions. For both systems the two catalogs name the same
components, and every surface checked passes in both. No component is representable in one version and not the
other. The destination's specimens are drawn from the 0.9.1 messages, the version the workspace draws with; the
component page's mapping line says the component maps to the same A2UI name in both versions, which these figures
confirm.

## 7. What this baseline is for

For catalog expansion and design-system import, the measures to move, in the order they matter to a designer:

1. **Gaps**: 4 in shadcn/ui and 1 in Astryx. Three of shadcn/ui's wait on A2UI itself, one on the emitter, and
   Astryx's on its own contract.
2. **Wireframes**: shadcn/ui's 8 mapped components without a renderer. Tabs is the one V6's refinement 5 waits on.
3. **Collected values**: 1 control in each system. shadcn/ui's 5 shown controls are C5c's.
4. **Collapsed treatments**: shadcn/ui's Button (F2) and Badge (its renderer).
5. **Described**: the contracts' 34 and 12 against the upstream libraries, which this file does not count. Counting
   them is the first step of the expansion programme.

The Design system destination shows each of these from the project's data. When a contract, emitter or renderer
changes, its counts change with it, with no edit to the destination.
