# D1.3a: catalog expansion plan

**A plan only. Nothing here is implemented or authorized.** D1.3a composes with each project's catalog as it is: no
component, renderer, contract, emitter, gate, confirmation registry or approved definition was added or changed
(DESIGN.md, section 7; AC52). This plan is for the owner's decision on the next step of D1.3 ([../PLAN.md](../PLAN.md),
"D1.3, later steps").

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

**Renderer work only.** The contract (`packages/contracts/shadcn-v3.dspack.json`, 34 entries), the profile, the
emitter and its 27 emitted names stay as they are, so no contract digest changes and no approval needs a re-check.
Each name gets a component in `packages/shadcn-renderers/src/components` and an entry in its registry, with its
props taken from the emitted corpus (`emitted-corpus.ts`, `emitted-prop-parity.test.tsx`).

Grouped by the archetype that needs it first:

| Group | Names | Archetype | Reference compositions that would use it |
|---|---|---|---|
| **A. Forms** | Label, Textarea, Checkbox, Switch, RadioGroup, Separator | A form, a settings page | The D1.3a preference form (Switch, Checkbox, Textarea, Separator today as wireframes); a contact form; a choice between plans (RadioGroup) |
| **B. Display** | Avatar, Progress, Tabs, AspectRatio | A record detail, a record list, a status | A profile detail (Avatar, Tabs); an upload or onboarding status (Progress); a media card (AspectRatio) |
| **C. Overlays** | DropdownMenu, Popover, Sheet, Sonner | An overlay task, status feedback | A row's actions (DropdownMenu); a filter panel (Sheet, Popover); a saved confirmation (Sonner) |

**Order: A, then B, then C.**

- **A** turns D1.3a's own preference form from part-wireframe into native.
- **B** is display only.
- **C** goes last because overlays carry focus, dismissal and layering rules. These need their own accessibility
  checks, as the dialog renderers did (`dialog-render.test.tsx`).

**What makes this a production change.** The shadcn renderers are the default build's renderers too
(`apps/composer/app/registries.ts`). A native Switch would replace the wireframe Switch on the public Composer. Spinner
and Skeleton set the precedent (P2b, R-B1): native renders activated only by an experimental build until a manual
review. Each group should follow it:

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
- keyboard and focus;
- reduced motion where it animates (Progress, Sonner).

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
contract expresses headings through `text`'s display types, as its own description says.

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
| shadcn/ui (projects; new in D1.3a) | Description, Text field, Long text field, Checkbox, Switch, Select, Button, Badge, Separator, Alert, Footer with a button | Native except: Long text field, Checkbox, Switch and Separator are drawn as wireframes |

## 5. Decisions for the owner

| # | Decision | Recommendation |
|---|---|---|
| C1 | Start with shadcn group A | Yes: renderer-only, no digest change, and it turns D1.3a's own demonstration native |
| C2 | How shadcn renderers reach the default build | Experimental activation first, as Spinner and Skeleton did. Then a separate production decision per group |
| C3 | Astryx tranche 1 | Authorize as its own increment with its three reference compositions. It changes the contract, so it carries the approval re-check and is not authority-supported until a planned transition |
| C4 | The authority transition for a new Astryx contract | A separate decision, after tranche 1 is accepted on its own terms |
