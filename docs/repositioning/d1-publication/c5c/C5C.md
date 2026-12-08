# C5c: collecting booleans, choices and long text (design note)

This is the roadmap's step 4′ ([../v4/ROADMAP.md](../v4/ROADMAP.md)): the C5c design note, written while V5 is in
review. **It is planning only.** It changes no code, contract, profile, emitter, renderer, gate, approval or authority,
and it authorizes nothing. C5c itself (step 5) waits for the owner's architectural decision, which section 9 prepares.

| | |
|---|---|
| Builds on | C5's contract ([../v4/C5.md](../v4/C5.md)); C5a and C5b, the shown mode ([../c5/C5-RECORD.md](../c5/C5-RECORD.md)); the catalog plan's group A2c ([../d13a/CATALOG.md](../d13a/CATALOG.md)) |
| Carries | The independent review's B3 (a written point of consolidation) and B4 (small corrections), and its section 4.5: what C5c must not inherit unchanged ([../v41-c5-review/REVIEW.md](../v41-c5-review/REVIEW.md)) |
| Order | The owner set V6 directly after V5 (the owner's fourth message, item 7). So C5c follows V6, which is the reordering the roadmap's R-1 foresaw. V6's cohesion does not depend on C5c or on the full catalog |
| Facts | Every statement about today's code was read at `main`, `90bb018`. File references are given so each can be checked |

## 1. What C5c is, and what it is not

**C5c makes a value-entry control operable because its value is collected.** A collected value is a declared input of
a composition: it is bound to one control, carried by an action, and judged by the checks. C5c adds three kinds of
value (a boolean, a choice, and long text) and everything that has to agree about them, end to end.

**It keeps the rule C5b established.** A control is operable when the binder hands it a setter, and shown otherwise.
That is one fact per instance, derived where the control is drawn, and it needs no list of component names. C5c
changes only who hands out setters: a bound value gets one, so its control becomes operable through the same mode.

**It also consolidates the renderer packaging (B3) and makes B4's corrections**, because C5c is the next change to the
package, and the review asked for both then.

**It is not:**
- drawing (C5a did it);
- shadcn/ui's groups B (display) and C (overlays), or Astryx's tranches;
- the default build (the roadmap's step 6, which needs the screen-reader pass, B5);
- Build: a Build result has no declared inputs, so its value-entry controls stay shown (section 3.8);
- any authority, runner, confirmation-registry or publication change (section 5).

## 2. Today

| What | Today | Where |
|---|---|---|
| Input kinds | `text`, `date` and `integer` | `packages/composer-core/src/compositions/schema.ts`, `InputSpec` |
| What an input binds to | A `text-input` node with a literal id, outside any `$each`. Anything else is refused: "… is a *component*, not a text-input" | `compositions/load.ts`, the inputs check |
| How it binds | The input's field gets `value` bound to `/input/<name>`, in the messages' own protocol dialect. The emitter never writes a value, and a value it did write is refused | `compositions/bindings.ts` |
| What a binding may be | The only data paths allowed are a `TextField`'s `value` and an action's context | `bindings.ts`, `bindingLayoutIssues` |
| What an action carries | Literal payload values (string, number, boolean, or a reference fixed at instantiation) and the named inputs in `carries` | `schema.ts`, `ActionSpec` and `PayloadValue` |
| Private values | `sensitive` on an input: it reaches the caller once, in the accepted action that carries it, and nowhere else; recorded events are redacted | `schema.ts`, `InputSpec.sensitive` |
| The shadcn/ui profile | Input maps to A2UI's `TextField`, whose `value` is declared dynamic (`structural`, `DynamicString`). Textarea, Checkbox, Switch, RadioGroup and Select map to custom components whose properties are static (`propMap`). Checkbox has no `checked` at all | `packages/contracts/shadcn-v3.profile.json` |
| The emitter (0.9.0) | A `propMap` property is emitted with a plain type: boolean, number or string. It cannot carry a binding | `@aestheticfunction/dspack-emit`, `dist/transform/mapping.js` |
| Setters | The binder passes a `set…` prop only when the property it sets is bound to a data path | `packages/a2ui-ingest/src/buildCatalog.tsx`, `onlyBoundSetters` |
| The renders | Textarea, Checkbox, Switch and RadioGroup are always shown (`valueEntryPresentation`). The Select is wrapped (`presentedSelect`), and a guard intercepts events on its real `select` (`ShownGuard`) | `packages/shadcn-form-renderers/src` |
| Activation | `withNativeForms(withNativeLoading(base))`, for shadcn/ui only, in the experimental build only | `apps/composer/experimental/workspace/registries.ts` |
| Theme | The form package's stylesheet repeats `shadcn-renderers`' `@theme inline` block; `styles-parity.test.ts` fails if they drift | `packages/shadcn-form-renderers/src/styles.css` |
| Astryx | Only `text-input` collects. A selectable card's selection is delivered state, not an input | C5.md, section 3 |
| The authority | Astryx only. A surface pins the SHA-256 of the contract, the profile, the toolchain, the interaction contract and the composition | `apps/authority/src/execution.ts`, the pins |

## 3. Collected values

### 3.1 The three kinds

| Value | Kind | Its value | Constraints | Binds to (shadcn/ui) |
|---|---|---|---|---|
| **Long text** | `text`, unchanged | A string | `maxLength` (already required), `minLength`, `required` | `text-input`, and now `textarea` |
| **A boolean** | `boolean`, new | `true` or `false`, never absent | `mustBeTrue` for an assertion such as consent. Not `required`, which would be ambiguous for a value that always exists | `checkbox`, `switch` |
| **A choice** | `choice`, new | One option's `value`, a string | `options`, declared on the input: `[{ value, label }]`, at least two, with unique values. `required` | `select`, `radio-group` |

**Long text is not a new kind.** It is a text value entered in a larger control. Making it a node rule, not a kind,
keeps every existing check of text values (length, sensitivity, redaction) as it is.

**A choice carries its option's value, never its label.** Labels are wording, and wording changes; a value is what an
agent acts on. The options are declared on the input, so the definition, not the template, is the source of truth. A
check refuses a template whose control draws options that differ from the input's.

**Several choices from one list** (A2UI's multiple selection) are not in C5c's first increment. They need a list value,
a different payload shape and a different control. They come later, if a composition needs them.

### 3.2 The node rule

The inputs check in `load.ts` gains a table: each kind lists the template components it may bind to. Everything else is
still refused, with a sentence that names the kind and the component. The rule that an input sits outside any `$each`
and binds one leaf path is unchanged.

### 3.3 Emission: what must become bindable

Each collected control's value property must be declared dynamic, as `TextField`'s `value` already is:

| Control | Property | Declared as |
|---|---|---|
| Textarea | `value` | `DynamicString` |
| Checkbox | `checked`, which does not exist yet | `DynamicBoolean` |
| Switch | `checked` | `DynamicBoolean` |
| Select, RadioGroup | `value` | `DynamicString` |

A dynamic property still accepts a literal, so a shown control keeps the state the design gives it.

**Open question, settled first in C5c-2 (section 6):** whether the profile alone can declare these, by moving each
property from `propMap` to `structural` with a Dynamic schema while its literal still passes through (the profile schema
has a `structuralPassthrough`), or whether the emitter must change. An emitter change is a change to a sibling
repository and a release of `dspack-emit`. It needs its own authorization, as P1a and P1b had.

### 3.4 Bindings and their checks

- `bindings.ts` attaches the input's path to the bound property of the node's component, read from one table
  (`TextField.value`, `Textarea.value`, `Checkbox.checked`, `Switch.checked`, `Select.value`, `RadioGroup.value`).
  It still refuses a value the emitter wrote.
- `bindingLayoutIssues` admits exactly the properties in that table, and nothing else.
- Both are written and read in the messages' protocol dialect, as today, so A2UI 0.9.1 and 1.0 stay alike.

### 3.5 Payloads and acceptance

- `carries` is unchanged. A boolean is carried as a JSON boolean; a choice as its option's value; long text as a string.
- Acceptance judges each carried value against its kind:
  - a boolean is a boolean, and is `true` where `mustBeTrue`;
  - a choice is one of the declared values;
  - text keeps its length rules.
  A refusal names the input and the rule, never the value.
- A consequential action may not carry a new kind until its confirmation contract is reviewed (section 5).

### 3.6 Privacy

- `sensitive` is allowed on every kind. A medical choice or a private note deserves it as much as a password does.
  Redaction and the single delivery work as they do for text.
- A shown control's sentence still names the kind of value ("whether it is on"), never the value.
- A thumbnail stays a picture: inert, drawn from authored example data, never stored or sent.
- Scenario data for the new kinds is authored and synthetic, as all example data is.
- Long text keeps a text field's rules for paste and drop when it is collected. When it is shown, paste and drop stay
  stopped, as C5b does.

### 3.7 The operable renders

The four new renders have no operable branch (the review's section 4.5). C5c writes it for the first time. It is new
work, not a flag:

| Control | Operable behaviour | Keyboard |
|---|---|---|
| Checkbox | Toggles through its setter | Space |
| Switch | Toggles through its setter | Space; Enter as well, which the APG's switch pattern allows |
| RadioGroup | Chooses through its setter | Arrow keys move and choose; Tab enters and leaves the group |
| Textarea | Types through its setter | As a text field |
| Select | The registry's own Select, which already has a bound behaviour | As today |

Each render keeps its name and role. A radio group without a label gets one from its field, or the check refuses the
composition (B4). Shown stays exactly as C5b drew it.

### 3.8 Where it is felt

| Place | What changes |
|---|---|
| **Compositions** | The Inspector declares a boolean, a choice or long text on a selected control, with an options editor for choices (as condition 5 gave the Select). Scenario data is edited per kind: a checkbox for a boolean, a picker for a choice |
| **Playground** | A collected control can be operated, and an action carries its value. The trace shows the value unless it is `sensitive` |
| **Build** | Nothing. A Build result is not a composition and declares no inputs, so its controls stay shown. A screen becomes collectable only through V5-6's conversion, when that is accepted |
| **A walkthrough** | Nothing. Walk through sends nothing, and keeps nothing between steps |

## 4. One package, one extension mechanism, one theme (B3)

**Today, three things accumulate** (the review's section 4.5): a package named for forms, with groups B and C to
follow; activation as nested wrappers, `withNativeForms(withNativeLoading(base))`; and a copy of the theme block per
package.

**What C5c does first, before any value is collected (C5c-0):**

1. **One experimental package for all of shadcn/ui's additions.** `shadcn-form-renderers` is renamed once, to a name
   that fits every group, and `shadcn-renderers/native-loading` moves into it. The name is the owner's choice (section
   9); `shadcn-renderers-next` is proposed.
2. **One ordered list of additions, applied by one function.** For example, `withAdditions(base, ADDITIONS)`, where
   each entry names the renders it adds and what it presents. A unit test holds the order and refuses two entries that
   draw the same name. `registries.ts` calls it once, and no wrapper is nested.
3. **One theme source.** The `@theme inline` block lives in one file that both stylesheets import. The parity test
   becomes a test that there is one source.
4. **The Select's shown mode moves inside the package's own Select.** `ShownGuard` and `presentedSelect` are then
   deleted, not extended. The guard exists only because the registry's Select could not be edited.

**The point of consolidation.** The experimental package is folded into `shadcn-renderers` at the default-build
decision (the roadmap's step 6), after the screen-reader pass (B5). No second sibling package, prefix or wrapper is
created before then.

**B4, in the same change:**

| B4 finding | Correction |
|---|---|
| `changesValue` stops every key but Tab, Escape and the modifiers, so F5 on a shown Select shows the sentence and does not reload | Stop only the keys that change or open a control: Space, Enter, the arrow keys, Home, End, Page Up and Page Down, and printable characters (type-ahead). Let function keys and browser shortcuts through |
| `ShownGuard` keeps the element it found when it mounted | Deleted with the guard (item 4). If the guard has to outlive C5c-0, it looks the control up on each event |
| Putting a Select back can blank it, when its property's value matches no option | Put back the drawn state, not the property's value |
| A radio group with no label has no accessible name (`ex.notification-preferences`) | Name it from its field's label; a check refuses a group that has neither |
| The sentence is written to two live regions, and the status line also contains "Dismiss" | One region speaks it. This predates C5, and is corrected where it is written |
| At A2UI 0.9.1 the examples view showed no action sentence after a press; at 1.0 it did | Investigated first, with a failing test if it is a defect |

## 5. Protocol and approval compatibility

| Concern | What C5c must keep |
|---|---|
| **A2UI 0.9.1 and 1.0** | Both protocols have dynamic booleans and strings. Bindings are written in the messages' own dialect. Both protocol baselines are re-run. The P0 conformance baseline is re-recorded, with the change stated, because shadcn/ui messages gain bindings |
| **Contract and profile digests** | The shadcn/ui profile changes, so its digest changes. Every approved shadcn/ui version is then re-checked before a host uses it, as after any contract change. Nothing approved carries over silently. Astryx's contract and profile do not change |
| **Existing compositions** | A composition with only `text`, `date` and `integer` inputs instantiates to the same messages under Astryx. Under shadcn/ui, only the catalog changes. A golden test holds both |
| **Approvals** | A definition with a new kind is a new version, approved as any other. No approval or publication status moves by a device export |
| **The authority** | Unchanged. It is Astryx only, and pins the toolchain it runs. C5c changes `composer-core`, but the authority stays on its pinned toolchain until a planned toolchain transition, which is its own decision. C5c does not modify the authority's pinned gates, its confirmation registry or its approved definitions |
| **Consequential actions** | None may carry a new kind until a confirmation contract shows that value, and the contract is reviewed. This matters to live agents (the roadmap's step 13), not to C5c's experimental increment |

## 6. Increments, if C5c is authorized

Each increment is experimental-build only, with tests that fail first, and leaves the default artifact unchanged.

| Increment | What | Default artifact |
|---|---|---|
| **C5c-0** | Consolidation (section 4) and B4. Nothing becomes operable | Unchanged: the package is not in the default build |
| **C5c-1** | `composer-core`: the kinds, the node table, the binding table, acceptance, privacy. Unit tests, and golden messages for every existing composition | `composer-core` is in the default build, so it is compared file by file, as V5 did |
| **C5c-2** | The shadcn/ui profile's bindable values; the open question in section 3.3 answered first; emitted-prop parity; both protocol baselines; the approval re-check | The profile is read by the default build: compared, and stated |
| **C5c-3** | The operable renders, keyboard and axe at 1440 and 390 px; the Compositions Inspector's declarations and options editor; scenario editors; the Playground | Unchanged |

**Then, separately:** the screen-reader pass (B5) in at least two screen readers, before the default-build decision
(step 6).

## 7. Tests C5c would need

| What | Test |
|---|---|
| The node table | Each kind binds only to its components. A text input on a checkbox, a boolean on a select and a choice on a text field are refused, by name |
| A choice's options | The template's options and the input's agree, or the composition is refused |
| Bindings | Each bound property is the only data path in the messages, in both dialects; a binding on any other property is refused |
| Acceptance | A wrong type, a choice outside its options and an unticked `mustBeTrue` are each refused; the refusal never contains the value |
| Privacy | A `sensitive` boolean and choice are redacted in recorded events and delivered once |
| Existing compositions | Golden messages unchanged under Astryx; under shadcn/ui, only the catalog differs |
| The mode rule | A bound control is operable; the same control unbound is shown; no list of names decides it |
| Renders | Keyboard per control, name, role and state; axe at 1440 and 390 px; a shown control unchanged by every key B4 lists |
| Consolidation | One ordered list; two entries drawing one name are refused; one theme source; `ShownGuard` gone |

## 8. Dependencies and gates

| Before | Needs |
|---|---|
| C5c (step 5) | This note and the owner's architectural decision; V5 accepted; V6, which the owner placed directly after V5 |
| C5c-2 | An answer to section 3.3's question. An emitter release, if one is needed, is its own authorization |
| The default build (step 6) | C5c decided, so production changes once, to the semantics that stay; B5; a production check after merge |
| Astryx tranche 1 (step 7) | C5c's decision, which its controls share: they collect or are shown, never neither |
| Portability groundwork (step 9) | C5c, so that the portable format carries input kinds that stay |
| Live agents (step 13) | C5c; an authority deployment decision, which is not authorized; reviewed confirmation contracts for any new kind in a consequential step |
| Pilot A, the design tool | Not C5c. Pilot A needs V5, V6, the rendering-fidelity correction, the model-access decision, save and restore, and B5 (the review's section 8.3) |
| Pilot B, live agents | C5c, among the rest of step 13 |

## 9. Decisions for the owner

| # | Decision | Recommendation |
|---|---|---|
| C5c-D1 | Long text: a new node for kind `text`, or a new kind | **A new node for `text`.** The value is text; only the control differs |
| C5c-D2 | A boolean's constraint | **`mustBeTrue`**, not `required`. A boolean always has a value |
| C5c-D3 | A choice in the first increment | **One option from a declared list**, carried as its value. Several choices later, if needed |
| C5c-D4 | `sensitive` on the new kinds | **Allowed on every kind** |
| C5c-D5 | The experimental package's name, and its point of consolidation | **Rename once** (`shadcn-renderers-next` proposed), and fold it into `shadcn-renderers` at step 6. No second sibling before then |
| C5c-D6 | Astryx's selectable card as a choice | **Not in C5c.** It is Astryx's own decision, with its tranche and, for the authority, a planned transition |
| C5c-D7 | An emitter release, if section 3.3 needs one | **Ask then**, with the evidence, as P1a and P1b were asked |
| C5c-D8 | Order | **C5c-0 to C5c-3 as in section 6**, after V6 |
