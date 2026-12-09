# C5c: collecting booleans, choices and long text (design note)

This is the C5c design note, for the roadmap's step C1 ([../v4/ROADMAP.md](../v4/ROADMAP.md)). **It is planning only.**
It changes no code, contract, profile, emitter, renderer, gate, approval or authority, and it authorizes nothing. C5c
itself waits for the owner's architectural decision, which section 10 prepares.

**Revised after the V5 checkpoint review** ([../v5-review/REVIEW.md](../v5-review/REVIEW.md), section 5). Its four
points P1 to P4 are settled in section 3, and its section 5.2 and 5.3 changes are made where they belong. Section 11
maps each to where it was made.

| | |
|---|---|
| Builds on | C5's contract ([../v4/C5.md](../v4/C5.md)); C5a and C5b, the shown mode ([../c5/C5-RECORD.md](../c5/C5-RECORD.md)); the catalog plan's group A2c ([../d13a/CATALOG.md](../d13a/CATALOG.md)) |
| Carries | The independent review's B3 (a written point of consolidation) and B4 (small corrections), and its section 4.5: what C5c must not inherit unchanged ([../v41-c5-review/REVIEW.md](../v41-c5-review/REVIEW.md)) |
| Coordinated with | F2's technical design, which plans the one emitter release both need ([F2.md at `c74875d`](https://github.com/aestheticfunction/dspack-studio/blob/c74875d/docs/repositioning/d1-publication/f2/F2.md), section 6) |
| Order | After V6, by the owner's direction: step C1, leading the capability track ([../v4/ROADMAP.md](../v4/ROADMAP.md)). **C5c is not a prerequisite for Pilot A** (section 9) |
| Facts | Read at `main`, `f0d1754`, merged into this branch. The emitter's behaviour was tested, not inferred (section 3.4) |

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
- F2's button emphasis, or the dialog drawing #178 merged (section 5);
- shadcn/ui's groups B (display) and C (overlays), or Astryx's tranches;
- the default build (the roadmap's step C2, which needs the screen-reader pass, B5);
- Build: a Build result has no declared inputs, so its value-entry controls stay shown (section 4.8);
- any runner, confirmation-registry or publication change, or a deployment of the authority.

## 2. Today

| What | Today | Where |
|---|---|---|
| Input kinds | `text`, `date` and `integer` | `packages/composer-core/src/compositions/schema.ts`, `InputSpec` |
| Text length | `maxLength` is required and capped at 500. `maxLength` counts the untrimmed value, `minLength` the trimmed one | `schema.ts`; `acceptance.ts`, `inputIssue` |
| What an input binds to | A `text-input` node with a literal id, outside any `$each`. Anything else is refused: "… is a *component*, not a text-input" | `compositions/load.ts`, the inputs check |
| How it binds | The input's field gets `value` bound to `/input/<name>`, in the messages' own protocol dialect. The emitter never writes a value, and a value it did write is refused | `compositions/bindings.ts` |
| What a binding may be | The only data paths allowed are a `TextField`'s `value` and an action's context | `bindings.ts`, `bindingLayoutIssues` |
| **Carried values** | **Strings, all of them.** A carried value that is not a string is refused (`not-text`); accepted `values` are `Record<string, string>`, each `String(value).trim()`. An `integer` reaches the caller as `"42"` | `acceptance.ts`, `judgeAction` |
| Private values | `sensitive` on an input: it reaches the caller once, in the accepted action that carries it, and nowhere else; recorded events are redacted | `schema.ts`, `InputSpec.sensitive` |
| The shadcn/ui profile | Input maps to A2UI's `TextField`, whose `value` is a structural slot declared `DynamicString`. Textarea, Checkbox, Switch, RadioGroup and Select map to custom components whose properties are static (`propMap`). The contract declares Checkbox's `checked`; the profile drops it | `packages/contracts/shadcn-v3.profile.json` |
| The emitter (0.9.0) | A `propMap` property is emitted with a plain type. A structural slot carries any schema, and a route can copy a source property into it | `@aestheticfunction/dspack-emit`, `dist/transform/mapping.js` |
| **Who reads the profile** | **The default build does**: its demo assets are emitted from it at build time (`apps/composer/scripts/demo-assets.mjs`), and Build loads it in the browser (`app/hosted-build.ts`) | Section 3.3 |
| Setters | The binder passes a `set…` prop only when the property it sets is bound to a data path | `packages/a2ui-ingest/src/buildCatalog.tsx`, `onlyBoundSetters` |
| The renders | Textarea, Checkbox, Switch and RadioGroup are always shown (`valueEntryPresentation`). The Select is wrapped (`presentedSelect`), and a guard intercepts events on its real `select` (`ShownGuard`) | `packages/shadcn-form-renderers/src` |
| Activation | `withNativeForms(withNativeLoading(base))`, for shadcn/ui only, in the experimental build only | `apps/composer/experimental/workspace/registries.ts` |
| Theme | The form package's stylesheet repeats `shadcn-renderers`' `@theme inline` block; `styles-parity.test.ts` fails if they drift | `packages/shadcn-form-renderers/src/styles.css` |
| Astryx | Only `text-input` collects. A selectable card's selection is delivered state, not an input | C5.md, section 3 |
| **The authority** | Astryx only. It depends on `@dspack-studio/composer-core` as `workspace:*` and runs its code from source: `instantiate`, `judgeAction`, `judgeSettle`, `parseActionMessage`, `loadCompositions`, `pinsFor`, `recheck` and the governor, whose emitter `composer-core` imports itself | `apps/authority/src/engine.ts`, `execution.ts` |
| The runtime version | `COMPOSITIONS_RUNTIME_VERSION` is `r1a-3`. It is part of `toolchainSha256` and of the prepared gates' lock. Its rule: "Raise it with any change to what an instance is accepted as" | `compositions/governance.ts`; `prepared/index.ts` |

## 3. The four points settled

### 3.1 P1. The authority shares the runtime, so the runtime version is raised

**The fact** (section 2): the authority runs `composer-core`'s acceptance, binding and governance code from source.
C5c-1 changes the binding layout and what an instance is accepted as. By the runtime version's own rule, that change
raises it.

**The decision this note recommends: raise `COMPOSITIONS_RUNTIME_VERSION` in C5c-1 (the review's option 1)**, to
`r1a-4`, and plan the transition now:

- **`toolchainSha256` changes for every composition on both design systems**, Astryx's included. Every approval,
  packaged or device-made, needs a re-check and a person's approval again. "Nothing approved carries over silently"
  covers Astryx as well as shadcn/ui.
- **The prepared gates' lock is rebuilt** (`--update-lock`). Its inputs record the runtime version, and the loader
  refuses a lock built under another one. Its artifact digest does not change: the runtime version is not an input to
  the compiled validators. A test shows it.
- **The authority's own pins otherwise stay:** its contract, profile, gates, confirmation registry and approved
  definitions are not modified. Nothing is deployed, so no server approval exists to re-approve. A deployed authority
  would take the change through its toolchain transition, a decision of its own.
- **The authority's behaviour on what exists today is shown unchanged.** A golden test, failing first: the authority's
  instantiation, acceptance and settlement of every existing definition, in both dialects, produces byte-identical
  messages, judgments and records before and after C5c-1.

**Why not the other two.** Not raising it (option 2) would mean the authority runs new acceptance code under an old
pin, and needs an amendment to a rule that exists for exactly this. Pinning a built `composer-core` for the authority
(option 3) is the only real isolation, but it is a packaging change larger than C5c. If the owner wants it, it is its
own step, before C5c-1.

**The emitter is the same story.** `composer-core` imports `emitSurface` itself, so the authority moves with any
emitter `composer-core` installs. F2 records that for its own release (F2.md, section 5).

### 3.2 P2. The wire table

**The rule: a value keeps the type its control writes into the data model, from the control to the caller.**
Acceptance checks that type and refuses another. It never coerces.

| Kind | Control writes | In the data model | In the action's context | In accepted `values` | What a host or agent receives | What is recorded |
|---|---|---|---|---|---|---|
| `text` (and long text) | A string | string | string | string, trimmed, as today | string | The value, or `[sensitive]` |
| `date` | A string | string | string | string, `YYYY-MM-DD`, as today | string | As today |
| `integer` | A string (a text field) | string | string | **string, as today** (`"42"`), for compatibility | string | As today |
| `boolean` (new) | `true` or `false` | boolean | boolean | **boolean** | boolean | The value, or "provided" when sensitive |
| `choice` (new) | One option's `value` | string | string | string, one of the declared values, **not trimmed** (values are exact) | string | The value, or "provided" when sensitive |

- **`values` becomes `Record<string, string | boolean>`.** The authority's `execution.ts` consumes it, so the change
  is part of P1's transition, under the raised runtime version. Its only use today, reading which values are present
  and the material of a confirmation, is checked by the golden test in 3.1.
- **A wrong type is refused, by name.** A string `"true"` for a boolean, a number for a choice, or a boolean for text
  is `invalid-input`, with a new code per kind (`not-a-boolean`, `not-an-option`) beside today's `not-text`.
- **Both A2UI versions are checked, not assumed.** A failing-first test sends a bound boolean through a 0.9.1 and a 1.0
  surface and reads the type that reaches `judgeAction`. The 0.9.1 action-sentence difference (B4) is investigated
  first, because it may be the same code path.

### 3.3 P3. The default build reads the profile: an experimental overlay until step C2

**The fact:** the default build emits its shadcn/ui example messages from `shadcn-v3.profile.json` at build time, and
Build loads it in the browser (section 2). Changing that profile at C5c-2 would change production's shadcn/ui
catalog and messages before the roadmap's step C2, which the note's own principle forbids: production changes once, to
the semantics that stay.

**The decision this note recommends: an experimental overlay profile.**

- A **complete second profile file**, `shadcn-v3.profile.collect.json`, is the base profile plus C5c's changes to
  value-entry properties. It is a whole file, not a patch, so it has its own stable digest.
- The **experimental build** reads it, behind the flag. **The default build keeps the base profile** and is unchanged
  at C5c-2.
- **A test holds the overlay to the base:** the two files are equal except for the properties C5c names (section
  4.3). The base is changed only by its own steps (F2 first), and the overlay is regenerated from it.
- **At step C2 the overlay becomes the profile.** Its digest is already the one experimental compositions were
  approved under, so nothing approved in the experimental build changes again, and production changes once.

**C5c-1 does not reach the default build.** The default build imports `composer-core` only through its root,
`/blocks` and `/flow-fixtures`. None of the three reaches a file under `compositions/`, where C5c-1's changes are
([evidence/default-reach.txt](evidence/default-reach.txt), from [evidence/default-reach.py](evidence/default-reach.py)).
C5c-1 still compares the default artifact file by file, as V5 did, because a static trace is not a build.

### 3.4 P4. The emitter: no release for C5c

**Answered by a probe of the installed emitter**, before authorization as the review asked (F2.md's
[evidence/emitter-probe.txt at `c74875d`](https://github.com/aestheticfunction/dspack-studio/blob/c74875d/docs/repositioning/d1-publication/f2/evidence/emitter-probe.txt), item 1):

- A value-entry property moved from `propMap` into a structural slot declared `DynamicBoolean`, and routed from the
  source's own property (`self.props.checked`), gives `{"$ref":"#/$defs/DynamicBoolean"}` in the 0.9.1 catalog and
  the `common_types.json` reference in the 1.0 catalog. All three gates pass at both versions, and a literal
  `checked: true` still passes through. **The profile alone can do it.** `structuralPassthrough` is not needed.
- **One fault:** the emitter's report then calls the property `cannot-represent` and warns
  `dropped-prop:switch.checked`. That is false, and Composer turns that class into a warning finding, so the product
  would say something untrue. **F2's emitter release corrects it** (F2.md, E5). C5c-2 waits for that release; the
  alternative, shipping with a known false warning, is not recommended.

**One transition each, not one for both.** The review asked that the runtime version, the profile digest and the
emitter version move in a single step. With F2 before Pilot A and C5c after it, that would make C5c a Pilot A
prerequisite, which the owner has ruled out. So:

| Transition | When | What moves |
|---|---|---|
| **F2's** | Before Pilot A | The emitter version (with E5 for C5c), the shadcn/ui contract and profile |
| **C5c's** | After V6 and Pilot A's prerequisites | The runtime version (`r1a-4`) and the shadcn/ui overlay. No emitter change |

Each is complete on its own: one lock rebuild, one round of re-checks. Every approval today is local or synthetic,
so a second round costs a second re-check, while one combined step would delay Pilot A by all of C5c.

## 4. Collected values

### 4.1 The three kinds

| Value | Kind | Its value | Constraints | Binds to (shadcn/ui) |
|---|---|---|---|---|
| **Long text** | `text`, unchanged | A string | `maxLength` (already required), `minLength`, `required` | `text-input`, and now `textarea` |
| **A boolean** | `boolean`, new | `true` or `false`, never absent | `mustBeTrue` for an assertion such as consent. Not `required`, which would be ambiguous for a value that always exists | `checkbox`, `switch` |
| **A choice** | `choice`, new | One option's `value`, a string | `options`, declared on the input: `[{ value, label }]`, at least two, with unique values. `required` | `select`, `radio-group` |

**Long text is not a new kind.** It is a text value entered in a larger control, so every existing check of text
values (length, sensitivity, redaction) stays as it is. Two rules are added:
- **The cap stays 500** for every text input in C5c's first increment. Raising it is a schema change for every text
  input, and nothing asks for it yet.
- **Newlines.** A textarea's value keeps `\n`; `\r\n` is normalized to `\n` before checking. A single-line text
  input refuses a newline (`invalid-input`, `has-newline`), which today nothing does. A trace, a receipt and a
  confirmation show a newline as a line break, never as an escape.

**A boolean is never absent.** Each boolean input declares a `default` (false unless stated), and instantiation seeds
the data model with it, in both dialects. A question that may go unanswered is a **choice** ("Yes", "No"), not a
boolean. An indeterminate checkbox is not supported. A check refuses `mustBeTrue` with a default of true: a
pre-ticked consent.

**A choice has one source of truth: the input.** The control draws its options **from** the input's declared
`options`, so the template and the input cannot disagree. A control's own options in the template are refused when
it is bound. Option values follow a grammar (`^[a-z0-9][a-z0-9_-]{0,63}$`) and a list has at most 50 options. An
unselected choice that is not `required` is carried as the empty string, never as absent. **Options that come from
data** ("choose one of these results") are the common agent case and are not in this increment; the schema is left
open for them.

**Several choices from one list** (A2UI's multiple selection) are not in C5c's first increment. They need a list
value, a different payload shape and a different control.

**Scenario data covers both values of a boolean.** A composition with a boolean input needs scenarios where it is
true and where it is false, or a state reachable only when it is true is never checked. The checks refuse a
composition whose scenarios cover only one.

### 4.2 The node rule, per design system

The inputs check in `load.ts` gains a table **per design system**: each kind lists the template components it may bind
to. For shadcn/ui, section 4.1's last column. For Astryx, only `text-input` collects, and Astryx's selectable card is
refused by name as a choice control (C5c-D6). Everything else is still refused, with a sentence that names the kind and
the component. The rule that an input sits outside any `$each` and binds one leaf path is unchanged.

### 4.3 Emission: what becomes bindable, in the overlay

| Control | Property | Declared as |
|---|---|---|
| Textarea | `value` | `DynamicString` |
| Checkbox | `checked`, which the profile drops today | `DynamicBoolean` |
| Switch | `checked` | `DynamicBoolean` |
| Select, RadioGroup | `value` | `DynamicString` |

Each moves from `propMap` to a structural slot with that schema, and is routed from the source property (section 3.4).
A dynamic property still accepts a literal, so a shown control keeps the state the design gives it. These six
properties are the only differences between the overlay and the base profile.

### 4.4 Bindings and their checks

- `bindings.ts` attaches the input's path to the bound property of the node's component, read from one table
  (`TextField.value`, `Textarea.value`, `Checkbox.checked`, `Switch.checked`, `Select.value`, `RadioGroup.value`).
  It still refuses a value the emitter wrote.
- `bindingLayoutIssues` admits exactly the properties in that table, and nothing else.
- Both are written and read in the messages' protocol dialect, as today, so A2UI 0.9.1 and 1.0 stay alike.

### 4.5 Payloads and acceptance

- `carries` is unchanged. The wire is section 3.2's table.
- Acceptance judges each carried value against its kind: a boolean is a boolean, and is `true` where `mustBeTrue`; a
  choice is one of the declared values; text keeps its length rules and the newline rule. A refusal names the input
  and the rule, never the value.
- A consequential action may not carry a new kind until its confirmation contract is reviewed (section 6).

### 4.6 Privacy

- `sensitive` is allowed on every kind. A medical choice or a private note deserves it as much as a password does.
  Redaction and the single delivery work as they do for text.
- **Low-cardinality values leak by inference**, so:
  - a `mustBeTrue` refusal reveals that the value was false; the refusal's sentence says that a confirmation is
    needed, and a sensitive boolean may not declare `mustBeTrue`;
  - a sensitive value may not be read by a guard or by any state selection;
  - traces and receipts record only that a sensitive value was provided;
  - a confirmation contract never echoes it;
  - a sensitive choice's options are public; only the selection is private.
- A shown control's sentence still names the kind of value ("whether it is on"), never the value.
- A thumbnail stays a picture: inert, drawn from authored example data, never stored or sent.
- Scenario data for the new kinds is authored and synthetic, as all example data is.
- Long text keeps a text field's rules for paste and drop when it is collected. When it is shown, paste and drop stay
  stopped, as C5b does.

### 4.7 The operable renders

The four new renders have no operable branch (the review's section 4.5). C5c writes it for the first time:

| Control | Operable behaviour | Keyboard |
|---|---|---|
| Checkbox | Toggles through its setter | Space |
| Switch | Toggles through its setter | Space; Enter as well, which the APG's switch pattern allows |
| RadioGroup | Chooses through its setter | Arrow keys move and choose; Tab enters and leaves the group |
| Textarea | Types through its setter | As a text field |
| Select | The package's own Select, with a bound behaviour and a shown mode (section 5) | As today |

Each render keeps its name and role. A radio group without a label gets one from its field, or the check refuses the
composition (B4). Shown stays exactly as C5b drew it.

### 4.8 Where it is felt

| Place | What changes |
|---|---|
| **Compositions** | The Inspector declares a boolean, a choice or long text on a selected control, with an options editor for choices (as condition 5 gave the Select). Scenario data is edited per kind |
| **Playground** | A collected control can be operated, and an action carries its value. The trace shows the value unless it is `sensitive` |
| **Build** | Nothing. A Build result is not a composition and declares no inputs, so its controls stay shown |
| **The conversion** | Its mapping is written against these kinds ([../v5/CONVERSION.md](../v5/CONVERSION.md)): a converted radio group is refused until the choice kind exists, and a converted checkbox is shown until the boolean kind exists. The conversion is scheduled before Pilot A, so it ships with the refusals and gains these mappings at C5c |
| **A walkthrough** | Nothing. Walk through sends nothing, and keeps nothing between steps |

## 5. One package, one extension mechanism, one theme (B3)

**Today, three things accumulate** (the review's section 4.5): a package named for forms, with groups B and C to
follow; activation as nested wrappers, `withNativeForms(withNativeLoading(base))`; and a copy of the theme block per
package.

**What C5c does first, before any value is collected (C5c-0):**

1. **One experimental package for all of shadcn/ui's additions.** `shadcn-form-renderers` is renamed once
   (`shadcn-renderers-next` proposed), and `shadcn-renderers/native-loading` moves into it.
2. **One ordered list of additions, applied by one function**, `withAdditions(base, ADDITIONS)`. A unit test holds the
   order, refuses two entries that draw the same name, and **refuses an addition that replaces a base render without
   saying so**. `registries.ts` calls it once, and no wrapper is nested.
3. **One theme source.** The `@theme inline` block lives in one file that both stylesheets import. **The default
   build's compiled stylesheet is shown byte-identical** before and after the move, because `shadcn-renderers`'
   stylesheet is in the default build. #173's layer-order specs are extended to the renamed package.
4. **The Select's shown mode moves inside the package's own Select.** `ShownGuard` and `presentedSelect` are then
   deleted, not extended, **once** the package's Select passes C5b's whole shown-mode list unchanged, and also touch
   (the native picker), label clicks, type-ahead, and F5 passing through.

**F2 and the dialog renderer.** The dialog drawing is merged (#178). F2's button emphasis is a production change in
`shadcn-renderers`, the default package, not in the experimental one C5c-0 renames
([F2.md](https://github.com/aestheticfunction/dspack-studio/blob/c74875d/docs/repositioning/d1-publication/f2/F2.md)).
F2 comes first, as a Pilot A prerequisite, so the packages are not churned twice. C5c-0 then moves F2's renders with
everything else if any of them live in the experimental package.

**The point of consolidation.** The experimental package is folded into `shadcn-renderers` at the default-build
decision (the roadmap's step C2), after the screen-reader pass (B5). No second sibling package, prefix or wrapper is
created before then.

**B4, in the same change:**

| B4 finding | Correction |
|---|---|
| `changesValue` stops every key but Tab, Escape and the modifiers, so F5 on a shown Select shows the sentence and does not reload | Stop only the keys that change or open a control: Space, Enter, the arrow keys, Home, End, Page Up and Page Down, and printable characters (type-ahead). Let function keys and browser shortcuts through |
| `ShownGuard` keeps the element it found when it mounted | Deleted with the guard (item 4). If the guard has to outlive C5c-0, it looks the control up on each event |
| Putting a Select back can blank it, when its property's value matches no option | Put back the drawn state, not the property's value |
| A radio group with no label has no accessible name (`ex.notification-preferences`) | Name it from its field's label; a check refuses a group that has neither |
| The sentence is written to two live regions, and the status line also contains "Dismiss" | One region speaks it. This predates C5, and is corrected where it is written |
| At A2UI 0.9.1 the examples view showed no action sentence after a press; at 1.0 it did | Investigated first, with a failing test if it is a defect (section 3.2) |

## 6. Protocol and approval compatibility

| Concern | What C5c must keep |
|---|---|
| **A2UI 0.9.1 and 1.0** | Both have dynamic booleans and strings (section 3.4). Bindings are written in the messages' own dialect. Both protocol baselines are re-run. The P0 conformance baseline is re-recorded, with the change stated, because shadcn/ui messages gain bindings. In C5c-2, check against both version schemas in the repository that a custom component may declare a dynamic boolean, that 1.0's catalog validation accepts it, and how each dialect seeds the data model |
| **Digests** | The experimental overlay has its own profile digest (section 3.3). The runtime version changes `toolchainSha256` for both design systems (section 3.1). Every approved version, Astryx's included, is re-checked before a host uses it. Nothing approved carries over silently |
| **Existing compositions** | A composition with only `text`, `date` and `integer` inputs instantiates to the same messages under Astryx and under the base shadcn/ui profile. A golden test holds both |
| **Approvals** | A definition with a new kind is a new version, approved as any other. No approval or publication status moves by a device export |
| **The authority** | It moves with `composer-core`, under the raised runtime version (section 3.1), with its execution of every existing definition shown byte-identical. Its pinned gates' compiled artifact, its confirmation registry and its approved definitions are not modified. It is not deployed |
| **Consequential actions** | None may carry a new kind until a confirmation contract shows that value, and the contract is reviewed. This matters to live agents (the roadmap's Pilot B), not to C5c's experimental increment |

## 7. Increments, if C5c is authorized

Each increment is experimental-build only, with tests that fail first.

| Increment | What | Default artifact |
|---|---|---|
| **C5c-0** | Consolidation (section 5) and B4. Nothing becomes operable | The theme move is shown byte-identical in the default stylesheet; otherwise unchanged |
| **C5c-1** | `composer-core`: the kinds, the node table, the binding table, the wire (3.2), acceptance, privacy; the runtime version raised and the lock rebuilt (3.1). Unit tests; golden messages for every existing composition; the authority's golden test | Not reached by import (3.3). Compared file by file, as V5 did |
| **C5c-2** | The overlay profile (3.3); emitted-prop parity; both protocol baselines; the approval re-check. Needs F2's emitter release (3.4) | Unchanged: the default build keeps the base profile |
| **C5c-3** | The operable renders, keyboard and axe at 1440 and 390 px; the Compositions Inspector's declarations and options editor; scenario editors; the Playground | Unchanged |

**Then, separately:** the screen-reader pass (B5) in at least two screen readers, before the default-build decision
(step C2).

## 8. Tests C5c would need

| What | Test |
|---|---|
| The node table | Each kind binds only to its components, per design system. A text input on a checkbox, a boolean on a select, a choice on a text field and a choice on Astryx's selectable card are refused, by name |
| A choice's options | A bound control draws the input's options; a template that declares its own on a bound control is refused |
| Bindings | Each bound property is the only data path in the messages, in both dialects; a binding on any other property is refused |
| The wire | For each kind, the type at each column of section 3.2, at both versions; `"true"` for a boolean and `3` for a choice are refused, never coerced |
| Acceptance | A choice outside its options, an unticked `mustBeTrue`, and a newline in a single-line field are each refused; the refusal never contains the value |
| A boolean's default | An untouched boolean is carried as its default, in both dialects |
| Privacy | A `sensitive` boolean and choice are redacted in recorded events and delivered once; a sensitive boolean cannot declare `mustBeTrue`; no guard reads a sensitive value |
| Scenarios | A composition whose boolean is true in every scenario is refused |
| Existing compositions | Golden messages unchanged under Astryx and the base shadcn/ui profile |
| The authority | Its instantiation, acceptance and settlement of every existing definition are byte-identical before and after C5c-1 |
| The lock | Rebuilt under `r1a-4`; its artifact digest unchanged |
| The overlay | Equal to the base profile except section 4.3's six properties |
| The mode rule | A bound control is operable; the same control unbound is shown; no list of names decides it |
| Renders | Keyboard per control, name, role and state; axe at 1440 and 390 px; a shown control unchanged by every key B4 lists |
| Consolidation | One ordered list; two entries drawing one name are refused; an undeclared replacement is refused; one theme source, the default stylesheet byte-identical; `ShownGuard` gone |

## 9. Dependencies and gates

| Before | Needs |
|---|---|
| C5c | This note and the owner's architectural decision (section 10); V6, which the owner placed first |
| C5c-2 | F2's emitter release, with E5 (section 3.4) |
| The default build (step C2) | C5c decided, so production changes once, to the semantics that stay; B5; a production check after merge |
| Astryx tranche 1 | C5c's decision, which its controls share: they collect or are shown, never neither |
| The broader portability programme | C5c, so that the portable format carries input kinds that stay. **Pilot A's bounded save and restore does not wait for it** |
| Live agents (Pilot B) | C5c; an authority deployment decision, which is not authorized; reviewed confirmation contracts for any new kind in a consequential step |
| **Pilot A, the design tool** | **Not C5c.** Pilot A needs V5, V6, F2, the conversion, the model-access decision, save and restore, B5, and the activation and participant decisions |

## 10. Decisions for the owner

| # | Decision | Recommendation |
|---|---|---|
| C5c-D1 | Long text: a new node for kind `text`, or a new kind | **A new node for `text`**, with the cap at 500 and the newline rule (4.1) |
| C5c-D2 | A boolean's constraint | **`mustBeTrue`**, with a declared default seeded at instantiation |
| C5c-D3 | A choice in the first increment | **One option from a declared list**, drawn from the input, carried as its value |
| C5c-D4 | `sensitive` on the new kinds | **Allowed on every kind**, with 4.6's inference rules |
| C5c-D5 | The experimental package's name, and its point of consolidation | **Rename once** (`shadcn-renderers-next` proposed), and fold it in at step C2 |
| C5c-D6 | Astryx's selectable card as a choice | **Not in C5c.** Refused by name in Astryx's node table |
| C5c-D7 | An emitter release | **None for C5c.** Its values are profile-only (3.4); the report correction rides in F2's release |
| C5c-D8 | Order | **C5c-0 to C5c-3 as in section 7**, after V6 and F2 |
| C5c-D9 | The authority's shared runtime (P1) | **Raise the runtime version in C5c-1**, with the golden test over every existing definition |
| C5c-D10 | The wire (P2) | **Section 3.2's table:** booleans typed, `integer` kept a string, no coercion |
| C5c-D11 | The default build and the profile (P3) | **The experimental overlay**, which becomes the profile at step C2 |
| C5c-D12 | Transitions (P4) | **Two, F2's then C5c's**, so C5c is not a Pilot A prerequisite |

## 11. What the V5 checkpoint review asked, and where it is

| Review | Where |
|---|---|
| P1, the authority's shared runtime | 3.1; C5c-D9 |
| P2, the wire | 3.2; C5c-D10 |
| P3, the default build and the profile | 3.3; C5c-D11; the default-reach evidence |
| P4, the emitter, answered before authorization | 3.4; C5c-D7 and D12; F2's probe |
| "One transition" | 3.4: two, with the reason |
| Long text: cap, newlines, the two lengths | 2; 4.1 |
| Boolean: never absent, default, choice for unanswered, pre-ticked consent | 4.1 |
| Choice: one source, grammar and limits, unselected, data-driven options left open | 4.1 |
| Sensitive: inference, guards, traces, confirmations, public options | 4.6 |
| Consolidation: default stylesheet bytes, layer-order specs, undeclared replacement | 5 |
| The Select guard's deletion criteria | 5, item 4 |
| Both A2UI versions, and B4's 0.9.1 sentence first | 3.2; 6 |
| Approval compatibility covers Astryx | 3.1; 6 |
| The authority's golden test | 3.1; 8 |
| C5c-1's default-build call sites | 3.3, with the evidence |
| F2 and the dialog renderer placed | 1; 5 |
| D6 per design system | 4.2 |
| The conversion named | 4.8 |
| Scenario data covers both values | 4.1; 8 |
