# D1.3a: catalog expansion plan

**A plan only. Nothing here is implemented or authorized.** D1.3a composes with each project's catalog as it is: no
component, renderer, contract, emitter, gate, confirmation registry or approved definition was added or changed
(DESIGN.md, section 7; AC52). This plan is for the owner's decision on the next step of D1.3 ([../PLAN.md](../PLAN.md),
"D1.3, later steps").

**Corrected after the independent D1.3a review** ([../d13a-review/REVIEW.md](../d13a-review/REVIEW.md), section 14.1,
accepted by the owner). The first version called shadcn/ui group A "renderer-only". That is true for **drawing** and
false for **collecting what a person enters**. Section 2 now keeps the two apart and splits group A. The facts below
were re-checked at this head against the emitted catalog (`packages/contracts/out/catalog.shadcn-v3.v0_9_1.json`) and
`packages/composer-core/src/compositions`.

It follows the D1.2 review's recommendation ([../d12-review/REVIEW.md](../d12-review/REVIEW.md), "Recommendation,
briefly"):

- scope the expansion by composition archetype, not by upstream module count;
- start with shadcn/ui's wireframe-only names, which need no contract change;
- then add Astryx in two tranches, each justified by two or three reference compositions.

## 1. Four standings, kept apart

Every surface that names a component keeps these four apart. The expansion would blur them if nothing did.

| Standing | Meaning | Today |
|---|---|---|
| **Native** | Drawn by the design system's own components | shadcn/ui: 13 of 27 emitted names (11 in the default build; Spinner and Skeleton only in an experimental build). Astryx: all 12 emitted names |
| **Wireframe** | Drawn by Composer's neutral wireframe renderer, and labelled as a wireframe | shadcn/ui: the 14 names in section 2 |
| **Device-local authoring** | Can be placed in a draft and approved on this device | The D1.3a insert lists (section 4) |
| **Authority-supported** | In the authority's pinned gates. A consequential step also needs a reviewed confirmation contract | Astryx only. Changing it is a governed toolchain transition, never a side effect of a renderer |

A new component can reach the first three without touching the authority. The fourth does not come with it.

D1.3a already shows the first two standings truthfully. Each insertable reads "Drawn by shadcn/ui", "Drawn as a
wireframe: shadcn/ui has no renderer for it here" or "Partly a wireframe", from the registry the canvas draws with
(`drawnBy`, `experimental/workspace/new-composition.ts`). Only names the canvas actually draws count. A field's label
is folded into its control, so a labelled Switch reads as wholly a wireframe.

## 2. shadcn/ui: the 14 wireframe-only names

**Drawing them natively is renderer work.** All 14 names are in the contract
(`packages/contracts/shadcn-v3.dspack.json`, 34 entries) and in the emitted catalog, so drawing one needs a component in
`packages/shadcn-renderers/src/components` and a registry entry, with props taken from the emitted corpus
(`emitted-corpus.ts`, `emitted-prop-parity.test.tsx`). No contract digest changes and no approval needs a re-check.

**Collecting what a person enters is not renderer work.** Today a composition's typed input can bind only to a
`text-input` node (`compositions/load.ts`: "… is a *component*, not a text-input"), its kinds are `text`, `date` and
`integer` (`compositions/schema.ts`, `InputSpec`), and an action carries only bound inputs. A control drawn natively
whose value nobody reads is decoration that looks like input.

### Native drawing and input collection, kept apart

Four things are assessed for each name, separately: **native rendering**, **interaction semantics**, **accessibility**
(name, role, state, keyboard) and **data binding** (what the emitted catalog lets a value be, and whether an action can
carry it).

| Name | Emitted properties (this head) | Native rendering | Input collection |
|---|---|---|---|
| **Label** | `text` (bindable), `htmlFor`, `asChild` | Renderer only. Must keep its association with the control, as the Field's label donation does today | Not an input |
| **Separator** | `orientation`, `decorative` | Renderer only. `decorative` must reach assistive technology: no role when decorative, `separator` when not | Not an input |
| **Textarea** | `label`, `value`, `defaultValue`, `placeholder`, `rows`, `maxLength`, `disabled`, `readOnly`, `required`, `name`: all static | Can be drawn | **Needs more.** No bindable value, and inputs bind only to `text-input`. Collecting it changes `InputSpec`'s node rule and the shadcn/ui emission |
| **Checkbox** | `label`, `disabled`, `required`, `name`, `value`; **no `checked` or `defaultChecked`** | Can be drawn, unticked only | **Needs more.** Even a displayed ticked state needs an emitter or profile change; collecting it needs a boolean input kind |
| **Switch** | `label`, `checked`, `defaultChecked`, `size`, `disabled`, `required`, `name`, `value`: all static | Can be drawn, in a fixed state | **Needs more.** A boolean input kind and a binding |
| **RadioGroup** | `label`, `options`, `name`, `defaultValue`: all static | Can be drawn | **Needs more.** It is **not insertable today**; it needs an insert entry, an editor for its options (condition 5 added one for a Select's options, and RadioGroup would follow it) and a choice input kind |

### The groups, corrected

| Group | Names | What it needs | Archetype and reference compositions |
|---|---|---|---|
| **A1. Display parts of a form** | Label, Separator | Renderer only | Every form; the D1.3a preference form's Separator |
| **A2. Form controls, drawn** | Textarea, Checkbox, Switch, RadioGroup | Renderer, plus an insert entry and options editor for RadioGroup. **Drawing only** | The D1.3a preference form (Switch, Checkbox, Textarea today as wireframes); a choice between plans (RadioGroup) |
| **A2c. Form controls, collected** | The same four | A separate design and decision: `InputSpec` node rule and kinds (boolean, choice, long text) in `composer-core`, the shadcn/ui emission profile or emitter (Checkbox's `checked`, bindable values), action payloads, and the checks that judge them | A contact form whose message is sent; preferences whose choices are sent |
| **B. Display** | Avatar, Progress, Tabs, AspectRatio | Renderer only for drawing. Tabs has selection state, kept on the canvas; Progress's value would need binding to move | A profile detail (Avatar, Tabs); an upload or onboarding status (Progress); a media card (AspectRatio) |
| **C. Overlays** | DropdownMenu, Popover, Sheet, Sonner | Renderer, plus focus, dismissal and layering checks, as the dialog renderers had (`dialog-render.test.tsx`). A DropdownMenu's items send actions, so they need declared actions like buttons | A row's actions (DropdownMenu); a filter panel (Sheet, Popover); a saved confirmation (Sonner) |

**Order: A1, then A2, then B, then C. A2c is its own decision** (C5).

> **A1 and A2 done in the experimental build (C5a and C5b, after V4.1).** All six names are drawn natively in the
> experimental workspace, and every value-entry control is **shown**: drawn in the state the design gives it,
> read-only to assistive technology, never disabled, and unchanged by anything a person does. The existing Select
> joins them. They live in a sibling package, `packages/shadcn-form-renderers`, with its own stylesheet, so the
> default build's renderers and stylesheet are unchanged.
>
> Steps 1 to 4 below are done: experimental activation, before-and-after screens, axe at 1440 and 390 px, and
> emitted-prop parity. Step 5, the default build, is not. RadioGroup is drawn but not yet insertable.
>
> The record is [../c5/C5-RECORD.md](../c5/C5-RECORD.md).

- **A1** is the only group that is renderer-only in every sense.
- **A2** turns D1.3a's preference form from part-wireframe into native, under one rule: **native appearance must not
  imply input.** A native checkbox that can be ticked and is then ignored is worse than a wireframe.
  - *Corrected after the final review (B7) and the owner's decision:* a sentence is not enough to keep that rule.
    **Do not ship native controls whose look implies that their values are collected.** Either decide input semantics
    (C5) before A2's controls become interactive, or draw them **non-interactively**, in a fixed state, until their
    values are collected.
  - While a control's value is not collected, its insert entry says so ("Drawn by shadcn/ui · what is entered is not
    sent"), and the action note says what the button would send, as it does today.
  - Today's Checkbox and Switch insert hints already contradict this rule ("An option a person ticks, saved with the
    form"). The visual increment V2 corrects them ([../v1-v3/PLAN.md](../v1-v3/PLAN.md)); it changes no control.
- **B** is display.
- **C** goes last because overlays carry focus, dismissal and layering rules.

**What makes this a production change.** The shadcn renderers are the default build's renderers too
(`apps/composer/app/registries.ts`). A native Switch would replace the wireframe Switch on the public Composer. Spinner
and Skeleton set the precedent (P2b, R-B1): native renders activated only by an experimental build until a manual
review. Each group follows it:

1. Experimental activation first.
2. Before and after screens of the wireframe and native renders.
3. Axe at 1440 and 390 px.
4. Emitted-prop parity.
5. A separate decision before the default build draws them, with a post-merge production check.

**Tests per name:**

- parity with the emitted corpus;
- the name leaves `wireframeFallbackNames` (`registry-parity.test.ts`);
- the D1.3a standing changes from "Drawn as a wireframe" to "Drawn by shadcn/ui", which is the same test with a new
  expectation;
- for A2, the insert entry and the action note say the value is not sent, and an action's payload is unchanged by
  what is ticked or typed;
- keyboard, focus, and name, role and state for assistive technology;
- reduced motion where it animates (Progress, Sonner).

**Standings stay in the product's words.** "Drawn by shadcn/ui" never reads as "supported by an authority". Authority
support stays Astryx only, until a governed transition.

## 3. Astryx: two tranches, about 18 components

**The contract changes, so this is a governed transition.** The Astryx contract
(`packages/contracts/astryx.dspack.json`) has 12 entries and 6 intents:

- entries: alert-dialog, dialog, button, badge, card, text-input, dropdown-menu, table, text, list, selectable-card,
  metadata-list;
- intents: destructive-action, scheduling, structured-editing, record-collection, data-collection,
  transactional-review.

`astryx-renderers` draws its 12 emitted names. dropdown-menu is in the contract but not emitted; Column is emitted but
is not in the contract.

Upstream `@astryxdesign/core` 0.1.4 has 103 modules. Every candidate below exists in it (checked in the installed
package).

| Tranche | Components | Archetypes | Reference compositions (two or three each) |
|---|---|---|---|
| **1. Forms and feedback** (10) | Switch, CheckboxInput, CheckboxList, RadioList, Selector, TextArea, NumberInput, Field with FieldStatus, Divider, Banner | data-collection, structured-editing, and the error state of each | Notification preferences (Switch, CheckboxList, Selector, Divider). A data-collection form with validation (TextArea, NumberInput, RadioList, Field and FieldStatus, Banner for an error). The D1.3a Astryx form, rebuilt with labelled fields |
| **2. Records, scheduling and states** (8) | DateInput, SegmentedControl, TabList, Avatar, Token, StatusDot, ProgressBar, EmptyState | record-collection, scheduling, a record detail, and the empty and loading states | A record list with status and an empty state (Avatar, Token, StatusDot, EmptyState). A scheduling step (DateInput, SegmentedControl). A record detail with sections and progress (TabList, ProgressBar) |

Link and Spinner are candidates for either tranche if a reference composition needs them. Heading is not counted: the
contract expresses headings through `text`'s display types, as its own description says. The review confirmed that
all 18 tranche components, and Link, Spinner and Heading, exist in `@astryxdesign/core` 0.1.4.

**The same split applies to Astryx.** Tranche 1's controls (Switch, CheckboxInput, CheckboxList, RadioList, Selector,
TextArea, NumberInput) are worth having for what they collect, and today only `text-input` can be bound, as text, date
or integer. Tranche 1 therefore either includes the input-kind work of A2c, under the same decision, or ships its
controls as drawn-only with the same "what is entered is not sent" wording. It cannot quietly do neither.

**What tranche 2 opens.** Record collection and Transactional review cannot be completed with today's insert lists
(the review, section 3.3, and condition 1's marking). Tranche 2, with a list or table insert, is what would open them.

**What each Astryx tranche changes, in order:**

1. **The contract**: the components, their props, accessibility rules and composition rules. Its digest changes.
2. **The emission profile and the emitter's output** for Astryx, regenerated and pinned as before. The protocol
   baselines are re-run and any change is recorded.
3. **The renderers** in `packages/astryx-renderers`, one per emitted name, each with its accessibility mapping.
4. **The workspace's Astryx insert list**, with the same rule as D1.3a: each entry must pass, placed in a blank
   composition, its own checks.
5. **Approvals.** Every composition is bound to the contract it was checked with. Existing device approvals stay
   valid for the old binding, but a re-check under the new contract is needed before they are used against it. This is
   the existing re-check behaviour, and it must be shown, not silently passed.
6. **The authority.** Its pinned gates reference the current contract and toolchain. A new contract reaches the
   authority only through a planned toolchain transition (the durable transition authority from S1b, B1), under its own
   authorization. Its confirmation registry and approved definitions are not changed by a tranche. A new component is
   usable in a consequential step only after a reviewed confirmation contract covers it.

Until step 6 is authorized, a tranche has the native and device-local authoring standings, not authority-supported.
The workspace says so.

## 4. Where D1.3a stands, for comparison

| Insert list | Components | Standing |
|---|---|---|
| Astryx (sample and projects; unchanged) | Text, Badge, Button, Text field, Card, Selectable card, Dialog, Confirmation dialog | All native |
| shadcn/ui (projects; new in D1.3a) | Description, Text field, Long text field, Checkbox, Switch, Select, Button, Badge, Separator, Alert, Footer with a button; Option, after a select's option (remediation, condition 5) | Native except: Long text field, Checkbox, Switch and Separator are drawn as wireframes. Only the Text field's value can be bound and sent |

## 5. Decisions for the owner

| # | Decision | Recommendation |
|---|---|---|
| C1 | Start with shadcn/ui group A1 | Yes: Label and Separator are renderer-only, with no digest change. *Corrected:* the first version proposed all of group A as renderer-only |
| C1b | Then A2, drawn only | Yes, under the rule that native appearance must not imply input: decide C5 first, or draw A2's controls non-interactively until their values are collected. Saying it in the insert list and the action note is necessary but not sufficient (*corrected*, final review B7) |
| C2 | How shadcn renderers reach the default build | Experimental activation first, as Spinner and Skeleton did. Then a separate production decision per group |
| C3 | Astryx tranche 1 | Authorize as its own increment with its three reference compositions. It changes the contract, so it carries the approval re-check and is not authority-supported until a planned transition. Decide with C5 whether its controls collect values |
| C4 | The authority transition for a new Astryx contract | A separate decision, after tranche 1 is accepted on its own terms |
| C5 | Input collection beyond text fields (boolean, choice, long text) | Its own design: `InputSpec` node rule and kinds, the emission profile or emitter, action payloads and their checks. Not part of any renderer group. *Direction set by the owner before V4:* visually faithful controls, honestly non-interactive where their value is not collected. The rendering and behaviour contract, and the two decisions it leaves (C5a, C5b), are in [../v4/C5.md](../v4/C5.md) |
