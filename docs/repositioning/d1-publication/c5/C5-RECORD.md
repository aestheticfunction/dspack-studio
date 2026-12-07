# C5a and C5b: shadcn/ui's form controls, drawn as designed and shown, not operated

**Scope.** The owner authorized C5a and C5b "together as a separate catalog increment and pull request", after V4.1,
in this order:

1. correct the C5 contract;
2. establish the presentation mode through the existing Select renderer;
3. expand native shadcn/ui rendering through catalog groups A1 and A2.

> My preference is visually faithful controls rather than developer-oriented wireframe placeholders. Preserve
> existing bound-value behavior, accessibility, privacy, action semantics and emitted protocol compatibility. Controls
> that do not collect values must not mislead users into believing otherwise.

**Where it lives.**

- **Branch:** `claude/c5-native-form-controls`, stacked on V4.1 (`claude/vibrant-shannon-v2fuf0`, draft PR #171).
- **Activation:** experimental only. A default build never imports the new package.
- **The default artifact** is byte-identical, except the three names that always change (section 6).
- **Decision:** one finding needs the owner's decision, because fixing it changes a shared stylesheet in production
  (section 9). The owner has since authorized it as its own pull request, from a corrected statement (section 9, B1).
- **Every Select in the workspace stops changing.** On V4.1 the examples view's Select could be changed, though nothing
  collected it; here it is shown. A bound Select would stay operable, but no Select is bound in Composer today
  (section 3.2).
- **C5c,** actually collecting booleans, choices and long text, is not part of this increment (section 10).

## 1. What a person sees

A shadcn/ui preference form, built from the insert list:

| | Before (V4.1, experimental) | After (C5a and C5b) |
|---|---|---|
| Switch, Checkbox, Long text field, Separator | Four dashed wireframe boxes in a monospace face ("SWITCH · Email me a summary · ☐ defaultChecked") | Drawn as shadcn/ui draws them: a switch track and thumb, an outlined checkbox, a bordered text area with its resize handle, a hairline rule |
| Select | Native, and a person could choose an option that went nowhere | Native, in the state the design gives it. Pressing or typing changes nothing |
| Pressing a shown control | (Wireframes could not be pressed) | It takes focus, stays as it was, and a note under the canvas says why: "**Shown as designed.** “Email me a summary” doesn’t change here: whether it is on is not sent by any action." |
| Insert list | "Drawn as a wireframe" for Switch, Checkbox and Long text field | "Drawn by shadcn/ui" for all five. Each still says its value is not sent |
| Gallery thumbnail | "Partly a wireframe" | A picture of the native form, with no wireframe note: none is left in it |
| The design system's own examples (corpus) | RadioGroup, Switch, Checkbox, Textarea and Separator as wireframes | All native, at A2UI 0.9.1 and 1.0 alike |

### 1.1 The screens, before and after

Before is V4.1's experimental build at `c4d3ba3`; after is this increment. Both are at one CSS pixel per pixel, taken by
[evidence/shots-c5.cjs](evidence/shots-c5.cjs). The files are in [screens/before](screens/before) and
[screens/after](screens/after).

| | Before (V4.1) | After (C5a and C5b) |
|---|---|---|
| The preference form, 1440 px | ![Before: The preference form, 1440 px](screens/before/01-preference-form-1440.jpg) | ![After: The preference form, 1440 px](screens/after/01-preference-form-1440.jpg) |
| The form on the canvas | ![Before: The form on the canvas](screens/before/02-preference-form-canvas-1440.jpg) | ![After: The form on the canvas](screens/after/02-preference-form-canvas-1440.jpg) |
| The insert list | ![Before: The insert list](screens/before/04-insert-list-1440.jpg) | ![After: The insert list](screens/after/04-insert-list-1440.jpg) |
| The gallery | ![Before: The gallery](screens/before/05-gallery-1440.jpg) | ![After: The gallery](screens/after/05-gallery-1440.jpg) |
| The form at 390 px | ![Before: The form at 390 px](screens/before/06-preference-form-390.jpg) | ![After: The form at 390 px](screens/after/06-preference-form-390.jpg) |
| The design system's example, notification preferences, A2UI 0.9.1 | ![Before: The design system's example, notification preferences, A2UI 0.9.1](screens/before/07-corpus-notification-preferences-091.jpg) | ![After: The design system's example, notification preferences, A2UI 0.9.1](screens/after/07-corpus-notification-preferences-091.jpg) |
| The same example, A2UI 1.0 | ![Before: The same example, A2UI 1.0](screens/before/07-corpus-notification-preferences-10.jpg) | ![After: The same example, A2UI 1.0](screens/after/07-corpus-notification-preferences-10.jpg) |
| The expense report example, A2UI 0.9.1 | ![Before: The expense report example, A2UI 0.9.1](screens/before/07-corpus-expense-report-form-091.jpg) | ![After: The expense report example, A2UI 0.9.1](screens/after/07-corpus-expense-report-form-091.jpg) |
| The same example, A2UI 1.0 | ![Before: The same example, A2UI 1.0](screens/before/07-corpus-expense-report-form-10.jpg) | ![After: The same example, A2UI 1.0](screens/after/07-corpus-expense-report-form-10.jpg) |

Pressing a shown Switch keeps it as it was, and the note under the canvas says why:

![After: a pressed Switch and its note](screens/after/03-pressed-switch-1440.jpg)

On a shadcn/ui canvas, the existing Button, Input, Select and Card renders lose their fill and borders beside the new
controls: the pre-existing layer-order defect of section 9, visible in both columns.

## 2. The contract, corrected first

[../v4/C5.md](../v4/C5.md) was corrected before any code changed, as the owner asked. It now distinguishes "input
collection from legitimate canvas-local interactions such as tabs, disclosures and dialogs". Section 1 of that page
separates five kinds of element: collected input, canvas-local interaction, uncollected value entry, action and
display. Rule 2 now governs only controls that **enter a value**:

- **Operable:** a tab list, a disclosure, a dialog's opening and closing, and focus moving within a group. They enter
  no value, are never stored or sent, and reset when the example changes.
- **Shown:** a value-entry control whose value no action carries.
- **Bound:** a value bound to the surface's data model is collected in A2UI's sense, so it keeps today's behaviour.

## 3. Architecture: the seams, and the one chosen

The owner asked that the existing renderer and catalog-builder seams be evaluated before choosing an architecture.

| Seam | What it would mean | Verdict |
|---|---|---|
| **New renders in `packages/shadcn-renderers`** (the default build's own package) | Its stylesheet is compiled from its components' source (`@source "./components"`), so any new class changes `dist/shadcn.css`, which the **default artifact** serves. That is a shared stylesheet change in production | Not without the owner's approval, which this increment did not need (below) |
| **Renders inside the experimental workspace** | A second place where a design system's pixels are made, outside every renderer package: what `app/registries.ts` exists to prevent | Rejected |
| **A sibling renderer package, activated through the workspace's registry seam** | `packages/shadcn-form-renderers`: its own components and stylesheet. Activated where P2b's Spinner and Skeleton already are, in `experimental/workspace/registries.ts`, which builds on the application's registry | **Chosen** |

**No renderer is duplicated.**

- Each of the six new names has exactly one render, in the new package. None existed in `shadcn-renderers`.
- The existing Select is **wrapped, never copied**: `presentedSelect(registry.custom.Select)` renders the registry's
  own Select inside a guard.
- The one thing repeated is the `@theme inline` block that maps shadcn/ui's tokens to utilities. A test holds it
  identical to `shadcn-renderers`' (`styles-parity.test.ts`).
- Consolidating the package into `shadcn-renderers` is the production-activation decision (the catalog plan's step 5),
  not this increment.

### 3.1 The package

`packages/shadcn-form-renderers` holds:

- **Renders.** `LabelRender`, `SeparatorRender` (A1); `TextareaRender`, `CheckboxRender`, `SwitchRender` and
  `RadioGroupRender` (A2). Each is shadcn/ui's markup and classes, with the `data-slot` names shadcn/ui uses.
- **`presentedSelect`.** The existing Select, presented.
- **`withNativeForms(registry)`.** Returns a new registry: the six renders added (each wrapped by `withProvenance`, as
  every render is), and the Select presented. The registry it is given is not changed.
- **`presentation.ts`.** The mode (`operable` or `shown`), `SHOWN_PRESS`, and the words the note uses.
- **`shown-guard.tsx`.** The shown mode for a native control the package does not own.

### 3.2 The presentation mode (C5b)

| Control | Shown when | Why |
|---|---|---|
| Select | It has no setter (`selectPresentation`) | The binder gives a Select a setter only when its value is bound to the surface's data model. Bound, its value is collected, so today's behaviour is kept. shadcn/ui v3's catalog gives a Select no bindable value, so every Select in a Composer shadcn/ui project is shown |

**The bound Select, stated exactly** (corrected after review, B1). Its behaviour is preserved architecturally and by
unit tests: given a setter, the registry's own Select is rendered unchanged, not a copy (`registry.test.tsx`). It is
**not reachable through Composer's supported composition input model** today. The catalog gives a Select no bindable
value, and a composition's inputs are text, date and integer, so no Select in a Composer shadcn/ui surface is handed a
setter, and the browser spec does not exercise the operable branch. "Bound behaviour is preserved" therefore does not
mean "Selects behave as before": every Select a person meets in the workspace is shown.
| Textarea, Checkbox, Switch, RadioGroup | Always (`valueEntryPresentation`) | The catalog binds none of their values, and collecting a boolean, a choice or long text is C5c |

A shown control:

- **is drawn faithfully, in the state the design gives it.** A Switch's `checked` or `defaultChecked`; a RadioGroup's
  `defaultValue`, when one of its options has that value; a Select's `value` or `defaultValue`. The Checkbox is
  unticked, because the catalog has no ticked state (the catalog plan, A2).
- **keeps its name and role, and takes focus.** It is announced read-only:
  - `aria-readonly="true"` on the button-based controls and the Select;
  - the native `readOnly` on the Textarea, which assistive technology reads as read-only.
- **is never disabled, inert or hidden from assistive technology.** A control the design marks `disabled` is drawn
  disabled, because that is its design.
- **changes for nothing a person does.**
  - Button-based controls (Switch, Checkbox, radio items) never change state.
  - The Select's guard prevents the press and keys that would open or change it. Tab, Escape and shortcuts pass.
  - A change made anyway is stopped before React sees it, and the design's value is put back. This covers a script
    choosing for the person, as assistive technology may.
  - The Textarea is read-only.
- **says why.** A press dispatches `dspack:shown-press`, a bubbling DOM event that carries the control's kind and
  label, never a value. The workspace listens around the canvas (`shown-note.tsx`) and shows the note in the place
  where it says what a button would send. The press counts as that click's feedback, so the "preview only" note for
  a button does not replace it. The corpus view says the same, under its own canvas.

**Canvas-local interaction is untouched.** Nothing in the package changes tabs, disclosures or dialogs; there are no
shadcn/ui renders for them yet (groups B and C).

### 3.3 The stylesheet, and a defect it found

The package compiles its own stylesheet, `dist/shadcn-forms.css` (8 kB). The workspace's root module (`library.tsx`)
imports it, as the application's layout imports the default one. A module that only reads the registries needs no
compiled stylesheet, so their unit tests run before any CSS is built, as CI orders them.

The first native draws were almost invisible. An off Switch had no track, and the Checkbox and radio items had no
border. The cause is in the **default** stylesheet's cascade layers, not in the new renders:

1. `app/layout.tsx` imports shadcn/ui's stylesheet (`@layer properties`, `@layer theme`, `@layer utilities`)
   **before** Astryx's `reset.css` (`@layer reset`) and `astryx.css` (`@layer astryx-base`).
2. A layer's precedence is fixed by its first declaration, so the built order is
   `properties < theme < utilities < reset < astryx-base`, and `reset` and `astryx-base` beat `utilities`.
   (Corrected after review, B1: this said `astryx`, a layer that does not exist.)
3. Astryx's reset, `:where(*,:before,:after){border:0 solid}` and a transparent background for buttons, therefore
   overrides every layered Tailwind utility on the canvas that sets a border or a button's background.

The package sidesteps the defect without touching any shared file:

- Its utilities are emitted **unlayered** (`@import "tailwindcss/utilities.css";`), and unlayered styles win over
  every layer.
- They are **prefixed** (`sf:`, through `@import "tailwindcss/theme.css" layer(theme) prefix(sf);`), so not one of its
  rules can match the existing renders' class names.
- A unit test holds every class in every render to the prefix (`renders.test.tsx`, "class names").

The existing renders are unaffected, and so is the defect, which also shows in **production today** (section 9).

### 3.4 Activation

- `experimental/workspace/registries.ts`: `registryFor("shadcn", …)` returns
  `withNativeForms(withNativeLoading(base))`, one object per catalog. `wireframeFallbackNames` applies the
  application's rule to the registry the workspace draws with. The insert list, the gallery's "Partly a wireframe" and
  the canvas therefore always agree.
- **The default build is untouched.** It aliases the experimental directory to nothing, as before. `next.config.mjs`
  lists the package in `transpilePackages` only when `NEXT_PUBLIC_COMPOSER_EXPERIMENTAL` is `"1"`.
- `build:experimental` and `build:local` compile both packages' stylesheets. `build` (the default) does not.
- **Views that keep the application's registry,** in either build: Build's results, Build's starter pictures, and the
  Design system's preview. The Sample's Playground and Agents are Astryx, and are unchanged.

## 4. What does not change

- **Bound values.** A Select with a setter renders exactly the registry's Select (`registry.test.tsx`: identical
  markup). This is preserved by construction and in unit tests; no Select in a Composer surface is bound today
  (section 3.2).
- **Action semantics.** An action carries only declared, bound inputs, as before. The note after a button press lists
  what it would send, and never a shown control's state (`composer-c5.spec.ts`: the note does not contain "Weekly").
- **The protocol.** The emitted A2UI messages, the catalog, the contract and its digest, and approvals are unchanged.
  `emitted-parity.test.tsx` covers every property the catalog declares for the six names, at A2UI 0.9.1 and 1.0:
  - each property is either **drawn**, so changing it changes the markup;
  - or **not drawn**, with a reason, and changing it leaves the markup byte-identical. These are `name` everywhere; the
    Label's `htmlFor` and `asChild`; the Textarea's `readOnly`, since a shown Textarea is always read-only; and the
    Checkbox's and Switch's `value`.
  - The emitted corpus's instances of the six names are pinned by name and count, and each is drawn with its text and
    state.
- **Privacy.** A shown control holds no entered value. The press event and the note name the control, never a value.
- **Thumbnails stay wholly inert** (rule 5). The gallery draws the same native controls in a picture that takes no
  focus or pointer and says nothing. The test finds every control in a thumbnail inside an inert region hidden from
  assistive technology, tabs through the page thirty times without focus entering it, and finds no note.
- **Astryx.** Its registry is the application's, unchanged (`registries.test.ts`).

## 5. Accessibility

- **Roles and names.** `switch`, `checkbox`, `radiogroup` and `radio`, a `textbox`, and the Select's `combobox`, each
  named by its label. A decorative Separator has no role; a meaningful one is a `separator` with its orientation.
- **Read-only, not disabled.** Each shown control is announced read-only, is enabled, and takes focus.
- **Focus is visible.** A focused shown Switch draws shadcn/ui's own ring (a 2 px offset, then the ring colour), inside
  the workspace's focus outline.
- **No axe finding.** On a canvas of shown native controls: no WCAG 2.2 A or AA finding at 1440 and 390 px, and no
  horizontal overflow (`composer-c5.spec.ts`).
- **Contrast in both workspace appearances** (D1.3a condition 6). The rule now applies to the native controls.
  `composer-d13a.spec.ts` checks:
  - the native form has no contrast finding under a dark and a light workspace;
  - its colours are the same under both, since the canvas is the design system's.

  A test keeps the old guarantee for the wireframes that remain: the corpus's Progress beside a native Separator, under
  both appearances (`composer-c5.spec.ts`).
- **Motion.** The Switch's transition classes never run, since a shown switch never changes state.

## 6. The default artifact

The default build was rebuilt and compared with V4.1's head and with `main`. The results are in section 11.

`check-default-artifact.mjs` gained nine markers that only C5 produces. Each is present in `out-experimental` and absent
from `out`:

- the press event's name;
- the RadioGroup's and the switch thumb's slots;
- the prefixed radio classes;
- `data-shown-component`;
- `Presented(Select)`;
- the note's words, "Shown as designed";
- the corpus note's test id, `corpus-shown`;
- a rule only the new stylesheet compiles (`.sf\:translate-x-4{`).

`app/c5-isolation.test.ts` scans the application, `apps/web` and `shadcn-renderers`' source for any import of the
package or its names, and finds none.

## 7. Tests, failing first

**Failing first.** The browser spec `e2e/composer-c5.spec.ts` was run against V4.1's experimental build before any
implementation. All 7 tests failed, each for the absence it tests:

- no native switch;
- a Select that a person could change;
- no note.

The log is [evidence/1-c5-spec-on-v41.txt](evidence/1-c5-spec-on-v41.txt). The eighth test, axe at 390 px, was
added afterwards and was also run against V4.1 first, where it failed for want of a native control
([evidence/1b-c5-axe390-on-v41.txt](evidence/1b-c5-axe390-on-v41.txt)).

| Where | What |
|---|---|
| `packages/shadcn-form-renderers` (37 unit tests) | The mode and its words; each render's markup, role, state and read-only marking, and never `disabled`, `tabindex=-1`, `inert`, `aria-hidden` or a form `name`; the presented Select, operable when bound; the registry (added names, Select presented, others kept, input unchanged); emitted-prop parity at both versions; the stylesheet's prefix, unlayered utilities and theme parity |
| `apps/composer/experimental/workspace/registries.test.ts` | Which names the workspace draws as wireframes, and that they are not the application's; one registry per catalog; the "Partly a wireframe" rule; Astryx unchanged |
| `apps/composer/app/c5-isolation.test.ts` (12 tests) | No default-build source reaches the package |
| `e2e/composer-c5.spec.ts` (8 tests) | The Select shown, and nothing changes it; the preference form with no wireframe, each control native, fixed and never disabled, each press noted; the corpus at 0.9.1 and 1.0; a remaining wireframe legible beside native controls; thumbnails inert; axe at 1440 and 390 px |

**Tests changed by design, with their reasons.**

| Test | Was | Now | Why |
|---|---|---|---|
| `composer-d13a.spec.ts` AC52 | The insert list said the Switch is "Drawn as a wireframe" | "Drawn by shadcn/ui" | C5a draws it. The test's purpose, that the standing comes from the canvas's own registry, is unchanged |
| `composer-d13a.spec.ts` AC53 | A person could choose in the Select, and the action note left the choice out | Choosing changes nothing, and the Select is read-only | C5b. The note's guarantee, that it never carries the choice, is still tested in `composer-c5.spec.ts` |
| `composer-d13a.spec.ts` condition 6 | Wireframes legible under either workspace appearance | The native form has no contrast finding, and its colours do not change with the appearance | The form no longer has wireframes. The wireframe guarantee moved to `composer-c5.spec.ts`, on a wireframe that remains |
| `composer-v4.spec.ts`, "a thumbnail is never better than the canvas" | Inserting a Switch made the thumbnail "Partly a wireframe" | Inserting a Switch draws it natively, with no note. Adding a Progress, which has no render, brings the note back | Same rule, tested with a name that is still a wireframe |
| `new-composition.test.ts`, "says how each is drawn" | Switch, Checkbox and Long text field were wireframes | Native; a name with no render (Tabs) is still a wireframe | The insert list now asks the workspace's registry (`./registries`), not the application's |
| `composer-c5.spec.ts` `runChecks` helper | Waited for the check pill to leave "loading" | Also waits for the check result and the redraw that follows it | It failed 1 run in 4. The pill reads "preview", never "loading", until the result arrives, so the old wait passed at once. About 300 ms later the canvas redraws the checked version, and the redraw clears any note, so a press made before it lost its note. An instrumented run measured this. The redraw clearing notes is existing behaviour (D0.1). After the fix: 32 of 32 across four repeats |
| `apps/agent` `project.test.ts`, the `rediscover` block | vitest's 5 s default for each test | A 30 s budget for the block; every assertion unchanged | Not C5's code: nothing in `apps/agent` or its dependencies changed. `restoredConflict` re-scans the demo project five times and takes 4.3 to 4.8 s alone on an idle four-core machine. Under the parallel load of `pnpm test`, which C5's new package adds to, it timed out in CI on `ed82753` and locally. Reproduced with three busy cores (5.7 s, timed out), then passing under the same load ([evidence/2-agent-rediscover-under-load-before.txt](evidence/2-agent-rediscover-under-load-before.txt), [after](evidence/2b-agent-rediscover-under-load-after.txt)). The budget still fails a hang |

## 8. Known limitations

1. **The examples' own data.** Three emitted shadcn/ui examples carry values their options do not have. A shown
   control draws what the design gives it, so these draw nothing chosen. A test records the first.
   - `ex.notification-preferences`: the RadioGroup's `defaultValue` is `"monday"`, and its options are `digest-*`.
   - `ex.expense-report-form`: `"payroll"` against `reimbursement-*`.
   - `ex.invite-teammates`: the Select's `defaultValue` is `"member"`, and its options have labels but no values.

   This is upstream data (dspack-emit's example corpus), not a rendering choice.
2. **An example's own words.** `ex.notification-preferences` says "Changes are saved as you make them." That is the
   design system's authored copy. Composer draws it as written, and saves nothing. Pressing a control there says so
   ("… is not sent by any action").
3. **The Checkbox has no ticked state.** The catalog has no `checked` or `defaultChecked` for it (the catalog plan,
   A2), so it is always drawn unticked.
4. **RadioGroup and Label are drawn, not insertable.** They appear where a design system's examples or an agent's
   surface use them. Adding them to the insert list needs an options editor for RadioGroup (the catalog plan, A2).
5. **Other views keep the application's registry,** in both builds: Build's results, Build's starter pictures, and
   the Design system preview. There, these names are still wireframes, as before.
6. **The existing renders still lose borders and fills** through the layer-order defect (section 9). On a shadcn/ui
   canvas, the Button's fill, and the Input, Select and Card borders, are missing beside the new controls, which draw
   correctly. This is the same in production today.
7. **Group B (Avatar, Progress, Tabs, AspectRatio) and group C (overlays)** are not in this increment. Eight names
   remain wireframes in the workspace: DropdownMenu, Popover, Sheet, Avatar, AspectRatio, Tabs, Progress and Sonner.

## 9. Decision for the owner: the default stylesheet's layer order

**Finding.** In the default build, which is production, Astryx's reset layer outranks shadcn/ui's utilities on every
canvas, so the default shadcn/ui renders lose:

- **the Button's fill:** a primary button draws white, not near-black;
- **the Input's, Select's and Card's borders:** only their shadows remain.

The screens in section 1.1 show it beside the new controls, which draw correctly. The cause is the import order in
`apps/composer/app/layout.tsx` (section 3.3). It predates C5. No test caught it, because none compares a shadcn/ui
render's computed style with shadcn/ui's.

**Corrected after review (B1).** This section first proposed `@layer reset, astryx, theme, base, components,
utilities;`. It named three layers that do not exist, `astryx`, `base` and `components`, which it would create
empty. Tested, it works in Chromium only by accident: it leaves `astryx-base` above the utilities and moves `properties` above them too
([the review](../v41-c5-review/REVIEW.md), section 5.2). Do not use it.

**The stylesheet's real layers.** shadcn/ui's stylesheet declares `properties`, `theme` and `utilities`; Astryx's
`reset.css` declares `reset` and `astryx.css` declares `astryx-base`. Built, in both artifacts:

```
properties < theme < utilities < reset < astryx-base
```

**The corrected statement**, which names the five real layers and moves only `utilities`:

```css
@layer properties, theme, reset, astryx-base, utilities;
```

**It is subject to the correction's own record.** The owner authorized the correction as its own production pull
request, starting from this statement. That pull request's record, not this section, settles the final statement,
where it is declared and what it was verified against.

**The change is larger than fills and borders** (the review, section 5.4). Text fields gain padding and go from 16 to
14 px type; buttons gain padding and weight 500; card headings go to 18 px and weight 600. Content gets taller, and a
fixed-height canvas can clip. The correction follows the review's six guards:

1. computed-style tests of padding, type size, line height, weight, borders and backgrounds on a text field, a button
   and a card heading;
2. every fixed-height canvas, starting-point picture and gallery thumbnail re-measured;
3. an Astryx no-change test over a fixed set of Astryx pages, and the application chrome checked unchanged;
4. `apps/web`, which imports the same two stylesheets in another order, checked separately;
5. `properties` kept below `utilities`, and the `@supports` fallback path checked for a browser without `@property`;
6. the new package's unlayered utilities left as they are; moving them to the default layering belongs to
   consolidation (B3).

**Production impact.**

- **Visible:** every default shadcn/ui render regains shadcn/ui's own borders, fills, padding and type.
- **Who sees it:**
  - shadcn/ui projects on the public Composer;
  - the gallery's shadcn/ui thumbnails;
  - the Design system preview;
  - Build's shadcn/ui results.
- **Astryx.** Composer's Astryx renders set no class names of their own; Astryx's components are styled by
  `astryx.css`, in `astryx-base`. The review's experiment found no computed-style change on any Astryx page; a test
  must keep it so.
- **The workspace chrome** is styled by unlayered workspace CSS, so it is not affected.
- **The default artifact's stylesheet changes,** so the byte-identity check would report it as an intended change.

**Recommendation, now the owner's decision:** the fix as its own pull request, after this increment, integrated before
V5's visual baseline is set.

## 10. The C5c boundary

Nothing here collects a boolean, a choice or long text. The following are unchanged:

- no input kind;
- `InputSpec`'s node rule;
- the shadcn/ui emission profile;
- action payloads.

A shown control's value is in no payload. Making any of these controls operable is C5c, which remains the owner's
separate architectural decision. The presentation mode is the seam C5c would use: a value that becomes collected
makes its control operable through the same mode, as a bound Select would be (section 3.2). The four new renders have
no operable branch yet: C5c writes it, and the review's B3 and B4 go into the C5c note.

## 11. Verification

Run on the final tree of this increment, in the order CI runs them.

| Check | Command | Result |
|---|---|---|
| The package's tests | `pnpm --filter @dspack-studio/shadcn-form-renderers test` | 37 passed |
| Every package's tests | `pnpm test` | All pass, exit 0: the Composer app 1094, `composer-core` 939, the new package 37, `shadcn-renderers` 32 (unchanged), the authority 418 and 3 skipped (unchanged), the runner 35, `apps/agent` 59. Before the `rediscover` budget (section 7), one `apps/agent` test timed out under this command's parallel load, locally and in CI |
| Types | `pnpm -r typecheck` | Clean in every package |
| Default build | `pnpm --filter composer build` | `check-default-artifact`: "30 files clean of 98 markers" (V4.1's 89, and C5's nine) |
| Default artifact against V4.1's head (`c4d3ba3`) | A file-by-file comparison of the two `out` directories | 30 files each. 25 are byte-identical at the same path, every script and stylesheet among them, and the webpack runtime keeps its name. The two build manifests are identical under the new build id's directory. `index.html`, `404.html` and `index.txt` differ only in the build id and Next's per-build render key, and are equal once those are normalized |
| Default artifact against `main` (`f7abcea`) | By the step above, and V4.1's own comparison with `main` ([../v4.1/V4.1.md](../v4.1/V4.1.md), section 6) | Equal apart from the webpack runtime's name, the build id and the render key |
| Experimental build | `pnpm --filter composer build:experimental` | Builds; all nine C5 markers present |
| The C5 spec, repeated | `composer-c5.spec.ts`, four repeats | 32 of 32 |
| The whole experimental suite | Both projects, `--workers=4` | `composer-experimental`: 394 passed. `composer-experimental-a2ui-1.0`: 127 passed and 3 skipped (the suite's own skips). Together 521 and 3 skipped: V4.1's 513 and the 8 C5 tests |
| Exact-head CI | | Recorded in the pull request |
