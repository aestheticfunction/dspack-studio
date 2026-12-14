# V5-6: making a composition from a Build screen

Status: **accepted as rules** by the product owner, subject to the V5 checkpoint review's seven changes (its section
4.11), which are made below and listed in section 8, and to **two owner decisions made at A3's pre-implementation
reconciliation, A3-I = I1 and A3-D = D1** (section 9; [../functional/A3.md](../functional/A3.md)). **Built as A3**, in
the experimental workspace, independently accepted, merged (`3f1bc85`) and closed
([../functional/A3.md](../functional/A3.md), section 20); not activated in production. Section 10 says where the build made a rule more
exact, and section 11 the owner's dispositions of the independent review, which change some of section 3's words.
**Section 12 is A4's amendment**: with data fields built, the fixed-text and rows lines of section 3 point at controls
that exist. A4 was independently accepted, merged (`caae8de`) and closed
([../functional/A4.md](../functional/A4.md), section 22); not activated in production. Its mapping is written against C5c's accepted input kinds even if it ships before
C5c's renders, so that converted drafts never need converting again.

The screen's **Reuse** section ([../v6/V6.0.md](../v6/V6.0.md), section 5) is the one place the conversion's control
goes; it replaces V4.1's bridge there.

**What this note holds to,** by the owner's direction:

- **Honest reporting.** The dialog and the draft's Inspector say what carried over, what did not, what was drawn as a
  wireframe, and what needs authoring.
- **Source provenance.** Where the composition came from is recorded and shown, and never trusted as evidence.
- **Consequential-action safeguards.** A consequential action is never runnable by agents because it was converted.
- **Exploration stays exploration.** A screen is not a composition, and converting does not make it one.
- **Nothing transfers.** No approval and no publication status transfer, and no synchronization is implied, in
  either direction or through an export.

The review's D1 found that a screen and a composition are different shapes, and that no converter exists: the only
conversion in the repository reads a block (`promoteBlock`, `packages/composer-core/src/compositions/promotion.ts`).
This note gives the conversion its rules, modelled on that one: what maps, what is refused, what needs authoring
afterwards, where provenance is kept, and what the two are to each other afterwards.

## 1. What can be converted

| Source | Converted | Why |
|---|---|---|
| **A screen kept in the project** (a Build result accepted into it) | Yes | It is the project's own work, with an id and a record of where it came from |
| **A design-system example** | Not directly | Make it the project's own screen first (V6's "Make it my screen", or keeping a Build result): it then converts like any other. One path, one provenance |
| **A screen built from a block** | Use "From a block" | The block is already parametric. Promotion keeps its data fields and examples; conversion would throw them away. The dialog says so and offers it |
| **A journey** | No | A journey is an order of screens. A composition is one definition with states, not a sequence of pages |
| **A step** | Its screen, if it has one | A waiting or removed step has nothing to convert |

The source is the screen's stored example: `{ id, intent, name, prompt, description, surface: { dspackSurface,
system, intent, root } }`.

## 2. How it maps

The result is a **draft, version 1**, in Compositions. Nothing is approved by converting.

| Composition field | From the screen | Notes |
|---|---|---|
| `id` | Minted from the screen's name, unique among the project's compositions | As `promotedId` does |
| `name` | The screen's name | Cut at 80 characters, the schema's limit, on a word |
| `summary` | The screen's description, else its prompt | Cut at 240 |
| `status`, `version` | `draft`, 1 | |
| `parameters`, `data` | Empty | A screen has no data fields: every word on it is literal |
| `states` | **One state**: `purpose` is the screen's intent, `guard` is `always`, `template` is the screen's `root` | Node for node: `component`, `id`, `props`, `text` and `children` carried as they are |
| `inputs` | One per **text field with a literal id that a composition can bind today**: `name` from its id, `node` its id, `kind` `text` (or `date` for a date field the contract has). `maxLength` is the contract's limit for that field where it has one; otherwise **120, set by the conversion**, and the report says so for each field. **A3-I = I1 (section 9):** the composition loader binds a typed input to a `text-input` node only, which is Astryx's text field. shadcn/ui's text field is the contract's `input`: it is carried as it is, with its id and properties, **no typed input is declared for it**, and it is listed with the controls whose value is not sent | A designer adjusts kinds and limits afterwards |
| `actions` | One per **button with a literal id**: `name` as the composition's emission derives it from the id, `node` its id, `states` the one state | A journey's `advanceOn` names the screen's actions, not the composition's, so nothing a journey holds is affected |
| | An **AlertDialog's** confirmation: one action on the dialog's node, `consequential` | As inserting a Confirmation dialog does in Compositions. If the composition's checks then need a confirmation state, that is listed as authoring needed (section 3). The report says that **agents cannot run this action until its confirmation step is reviewed**, as the local demonstration already tells them; converting never adds an entry to the authority's confirmation registry |
| `scenarios` | **One**, "As kept from Build": empty data, `expect: "ok"` | So the draft can be checked at once |
| `constraints` | None | |

**Controls whose value is not sent** stay on the screen and stay unsent, as C5 decided and the template editor's
palette says: a checkbox, a switch, a select and a long text field in shadcn/ui ("Whether it is ticked is not sent").
The report lists each. By A3-I = I1 a shadcn/ui **text field** is one of them until its typed input has its own
decision: the report says what is typed in it is not sent, and that a text field from this design system cannot take
typed input in a composition yet. Nothing says or implies that its value is checked, sent, or required before another
action (the delete-project screen's "type the project name to confirm" is drawn, and nothing more).

## 3. Refused, and needing authoring

Two outcomes are kept apart, as block promotion keeps them (`promotionIssues`):

**Refused: no draft is made.** The dialog says why, in plain words, and offers what to do instead.

| Reason | What the dialog offers |
|---|---|
| The screen holds a **radio group** | No honest input semantics until **C5c's choice kind** is accepted and built. The refusal names it, and lifts when it lands: "Replace it in Build, or wait for choice fields (C5c)" |
| An **action-bearing part of the screen is not drawn** by the renderer (for example a dialog footer, before #178 drew shadcn/ui's) | The conversion would declare actions on controls nobody can see. Refused until the renderer draws them: "This screen's ‹part› is not drawn yet, so its actions cannot be declared." With #178 merged, shadcn/ui's dialogs convert; the rule stays for any renderer that lacks a part |
| The screen **does not pass the design system's rules now** (a declared casualty, a failing gate) | "Open this screen" |
| The screen was **built from a block** | "From a block", which keeps its data fields |
| **Two parts of the screen share a literal id** (A3-D = D1, section 9), or two ids would be one id once emitted | A composition needs each id on one part only, so that an action or a typed field is found on exactly one. The refusal names the ids and offers "Open this screen". **Nothing is renamed, dropped or namespaced.** shadcn/ui's Tabs example is the packaged case: each trigger and its panel share an id, which the design system's rules allow and a composition does not |

**Made, with authoring needed.** The draft is created and opens in Compositions with the list in its Inspector, as a
promoted draft does. It cannot be approved until its checks pass.

| What the report says | Why |
|---|---|
| "Every text is fixed. To let an agent fill it, bind it to data in the template." | The point of a composition is different data each time. Converting gives the starting layout; binding is the designer's choice, made in the template editor. **Until A4 (data fields) is built, a draft cannot be given a data field, so A3's report says exactly that** and does not send the designer to bind anything (section 9) |
| "Rows drawn one by one. To repeat them for each item, replace them with a list bound to data." | Literal rows are not inferred into `$each`. Until A4, the report says a list data field is needed and cannot be added yet |
| "Two buttons send the same action." | A composition maps each button node to its own action; the designer chooses which to keep |
| "The confirmation needs its own state." | When the composition's rules for a consequential action ask for one |
| "Buttons without an id, or text fields without one." | They cannot be declared; each is named |
| "Drawn as a wireframe: ‹component›." | Each part the renderer does not draw natively is listed, so the designer knows which parts of the draft are not yet what agents' renderers will show |
| "Text fields limited to 120 characters by the conversion: ‹names›." | Only where the contract gives no limit (section 2) |
| "Agents cannot run ‹action› until its confirmation step is reviewed." | For each consequential action (section 2) |

## 4. Provenance

- **The definition is not changed.** No field is added to the composition schema: approved definitions, the
  authority's pinned gates and the confirmation registry are untouched, and a converted composition's hash is
  computed exactly as any other's.
- **A device record says where it came from**, in the experimental workspace's storage, beside the existing promotion
  record (`storage.ts`, `Promotion`): the composition's id, the screen's id, the project, the date, and a digest of
  the screen's surface as it was converted. The digest is in **the same canonical form as a definition's hash**,
  `sha256:loader-json/1` (the hex SHA-256 of the exact JSON text as stored, `apps/authority/src/engine.ts`), and the
  record names the form. A new record kind, version 1, validated as the others are, and
  recovering from a malformed record by ignoring it.
- **Shown, not trusted.** The composition's Inspector says "Made from the screen *Notification settings* on 9 Dec, on
  this device". It is a note, not evidence: approval does not read it.
- **Export.** A project's Export today does not include compositions or their approvals, and it carries no provenance
  record either. When a copy of a project carries its compositions (Pilot A's save and restore,
  [../pilot-a/SAVE-AND-RESTORE.md](../pilot-a/SAVE-AND-RESTORE.md)), it carries this record **as provenance only**:
  never as approval or publication status, which no device export transfers.

## 5. Afterwards: two separate things

- **No sync, in either direction.** Editing the composition never changes the screen; keeping a new version of the
  screen never changes the composition. Both say so where it matters.
- **The screen stays a screen**, in every journey that uses it, with its name. Its Inspector adds one line: "A
  composition was made from this screen. Open it."
- **The composition is a composition**: versioned, checked and approved in Compositions, never a journey step.
- **When the screen changes or goes**, the composition's Inspector says "The screen it was made from has changed
  since" (the digest differs) or "has been removed". Information only: there is nothing to merge.
- **Converting the same screen again** says a composition was already made from it and offers to open that one; if the
  designer goes on, the new one gets a unique name.

## 6. Where it appears

In the screen's Inspector's **Reuse** section (V6), "Make a composition from this screen…" replaces the bridge's
link. No other place offers it. It opens a dialog that
shows, before anything is created: what carries over, what does not, what will need authoring, and that the two will
not stay in step. "Make the draft" creates it and opens it in Compositions; Cancel leaves everything as it was.

## 7. Tests, when it is built

- Unit: each mapping row from a fixture screen; each refusal; each authoring line; ids unique; a definition made by
  conversion has the same shape and hash rules as one made by hand.
- Unit: the provenance record round-trips, rejects unknown fields, and is ignored when malformed.
- Browser: convert a shadcn/ui screen with a text field, a switch and two buttons; the draft opens with **no typed
  input, the text field and the switch both listed as not sent** (A3-I = I1), two actions, and "Every text is fixed";
  approval is refused until checks pass; the screen and its journeys are unchanged. A genuine typed input is shown with
  an Astryx screen.
- Browser: a screen with a radio group is refused with its reason, which names C5c; a screen from a block offers
  "From a block"; a screen with an undrawn action-bearing part is refused and names it; **a screen whose parts share an
  id is refused and names the ids** (A3-D = D1).
- Unit: the packaged Tabs example and a fixture with two action-bearing parts under one id are refused; nothing is
  renamed.
- Unit: the report lists every wireframe-drawn part, each field limited by the conversion, and each consequential
  action with "agents cannot run it until its confirmation step is reviewed"; the digest names
  `sha256:loader-json/1`.
- Unit: the confirmation registry and every approved definition are byte-identical before and after a conversion.
- No change to the default build, the authority, or any approved definition.

## 8. Amendments after the V5 checkpoint review

| # | The review's change (section 4.11) | Where |
|---|---|---|
| 1 | Dialogs: no actions on buttons nobody can see | Section 3, a refusal for any undrawn action-bearing part; shadcn/ui's dialogs convert since #178 |
| 2 | Wireframe-drawn parts listed in the report | Section 3 |
| 3 | The 120-character limit said as the conversion's, the contract's limit used where it has one | Sections 2 and 3 |
| 4 | A consequential action: agents cannot run it until its confirmation step is reviewed | Sections 2 and 3; no registry entry is added |
| 5 | The digest names its canonical form, the definition hash's | Section 4: `sha256:loader-json/1` |
| 6 | Export and provenance agree | Section 4: Export carries no provenance today; a project copy that carries compositions carries it as provenance only |
| 7 | The radio-group refusal tied to C5c by name | Section 3 |

The owner's direction added the principles at the top, the place in V6's Reuse section (section 6), and the timing:
after V6 and the rendering-fidelity work, before Pilot A.

## 9. The owner's decisions at A3's reconciliation

A3's pre-implementation reconciliation ([../functional/A3.md](../functional/A3.md), sections 2 and 3) ran this note's
mapping through the real loader and checks and found two rows that do not fit a current composition invariant. The
owner decided both. They amend this note only where stated; everything else stands.

| Decision | What it changes here | What it does not change |
|---|---|---|
| **A3-I = I1** | Section 2: a typed input is declared for a text field a composition can bind today (`text-input`). A shadcn/ui text field (`input`) is carried as it is and listed as not sent, in its own words. Section 7's shadcn/ui browser test expects no typed input, the text field and the switch listed as not sent, and both button actions | The composition loader's accepted input nodes, the authority, the password safeguards, the runtime version, the toolchain pins and the prepared-gates locks. Astryx's mapping, with the contract's limit and the 120-character fallback |
| **A3-D = D1** | Section 3: a fifth refusal, for a literal id on more than one part. No draft, no provenance record; the ids are named; "Open this screen" | The source screen: nothing is renamed, removed or namespaced. A screen that passes Build's rules is not thereby convertible |

**Recorded with I1: a discrepancy in earlier records.** [../v4/C5.md](../v4/C5.md) (section 3's table) and D1.3a's
record describe a shadcn/ui text field's value as bindable in a composition. The merged loader does not admit it: a
typed input binds a `text-input` node, and shadcn/ui's is `input`. That is true of a blank shadcn/ui composition as
well as a converted one. Those records are not edited here; this note and A3's record say what the code does.

**A separate, later decision: native typed input for shadcn/ui.** Not implemented by A3, and not assumed to come with
A4. It needs its own authorization, because it changes what an instance is accepted as. What it has to settle:

| | |
|---|---|
| The loader's acceptance rule | Which nodes a typed input may bind, per design system, in `composer-core`, which the authority runs too |
| Password safeguards | `authority/safety.ts` reads `text-input` only; an `input` drawn as a password would have to be covered before any is bound |
| Input values across rendering | The canvas does not keep a shadcn/ui control's typed value across a re-render (D1.3a's O5) |
| Runtime version and toolchain | `COMPOSITIONS_RUNTIME_VERSION` moves with any change to what an instance is accepted as, and with it the toolchain identity |
| Prepared-gates locks and approvals | The locks are re-prepared, and every existing approval's standing goes through the transition |

**When:** to be revisited before Pilot A, preferably after A4 and before A5's evaluation scenarios are final, when it is
known whether the designer-to-agent demonstration needs a shadcn/ui form that collects text.

**Recorded with D1: identity for compound components.** A design system may give two parts of one compound component
the same id by design (a tab and its panel). Compositions identify a part by one literal id. A longer-term identity
model (a part addressed through its compound parent, or ids scoped to it) would let such screens convert, and matters
again for repository import, where ids come from someone else's code. Not designed here and not implemented.

## 10. As built (A3)

Where the build had to make a rule above more exact. None changes a rule; the full record is
[../functional/A3.md](../functional/A3.md).

| Rule | As built |
|---|---|
| Section 1, a design-system example | The Reuse section shows for an example too, with no button: "A composition is made from a screen of your own. Make this example your screen first, then make a composition from it." |
| Section 2, `id` and `name` | When another composition in the project already has the screen's name, the new one is numbered ("‹name› 2") within 80 characters, and its id is minted from that name. Section 5's "the new one gets a unique name" is this |
| Section 2, `summary` | A screen with neither a description nor a prompt gets a fixed sentence saying it was made from a screen kept in Build |
| Section 2, `inputs` | A text field drawn as a password is declared `sensitive` by the conversion, in advance (the editor's own declare step does not set the flag; the existing safeguard then asks for it). The report says what a person types in it while the composition is in use is never recorded; text already written into the screen is carried as it is |
| Section 2, `actions` | An action is declared for a button with a literal id **that the emission sends an action from**. A button with an id that sends nothing as drawn gets none, and the report names it |
| Section 3, refusals | Every reason that applies is given at once. A screen built from a block is given only the block's path |
| Section 3, "The confirmation needs its own state" | Today's checks ask for no such state at conversion, so the line has no occasion and is never said. An AlertDialog without an id is listed as a confirmation without an id; nothing is declared or invented for it |
| Section 3, the report's groups | What carries over; drawn, but not sent; left for you to author; drawn as a wireframe; checks and approval; when agents use it. One heading for each, in the dialog and the Inspector alike (section 11, N2) |
| Section 3, the Inspector's list | Read from the draft as it stands each time, not stored: a line goes when the designer has resolved it, judged from the draft's own declarations and the governed attachment, never from what the conversion would declare (section 11, S1 and S2). The device record holds provenance only |
| Section 4, the record | `{ composition, screen: { id, name }, project, at, surface: { form, sha256 }, source? }`. The screen's name is kept so a removed screen can still be named. `source` is the screen's own A1 source, where it has a structured one. The record and the draft are written together or not at all, and discarding the draft removes its record |
| Section 6, opening the draft | Compositions opens it with its Inspector on "From a screen" and a one-time notice that the screen is unchanged |

## 11. The owner's dispositions of the independent review (A3)

The independent review ([../a3-review/REVIEW.md](../a3-review/REVIEW.md)) accepted A3's architecture, scope, mapping,
governance, I1, D1 and artifact isolation. The owner disposed of its findings as below; these supersede the words in
section 3's table and section 9's D1 row where they differ. No rule about what is converted, refused or declared changes.

| | Disposition, as built |
|---|---|
| **S1** | The Inspector's list reads the draft's own declared actions, matched to what is drawn by the governed attachment. A part given an id stays listed until its action is declared ("“‹label›” has an id, but no action is declared for it."); a declaration nothing sends is named; the checks line is the attachment's verdict. The list explains; it is not an authority |
| **S2** | Each typed field is named on its own: drawn with no typed field declared on it, or declared and carried by no action ("No action sends what is typed in “‹label›”. … or leave it if it is not meant to be sent."). A field left unsent on purpose is still allowed wherever the checks allow it |
| **S3** | The Parameters sentence says only what the definition holds: "This composition declares no parameters.", and, with no data fields either, that the text it shows is fixed in its template |
| **S4** | A refusal never offers to open the screen it was opened from: Close returns to it. The shared-ids refusal says the screen cannot be converted as it stands, and for Tabs that the design system gives a tab and its panel one id by design; nothing offers a rename no control can make. The radio-group refusal names no internal milestone: "Replace it in Build, or wait until compositions can hold a choice between options." This supersedes D1's "offers the screen" and section 3's "Open this screen" |
| **N1** | The approval dialog of a draft made from a screen whose list is not empty adds: "Passing checks does not mean every intended interaction is complete. Approval does not resolve the remaining authoring items or establish suitability for an agent task." A sentence, not a gate |
| **N2** | What stands before checks and approval ("Checks and approval") is apart from what agents may run ("When agents use it") |
| **N5** | In a project's store, a conversion record naming another project is read as malformed (not shown, never a source) and refused before writing. The record's schema, digest form, storage layout and export are unchanged; portability is A6's |
| Others | N4 and N6 corrected in the record; N3 and N7 to N9 deferred |

## 12. A4's amendment: data fields exist

A4 ([../functional/A4.md](../functional/A4.md)) builds data fields, bindings and "Repeat for each item" in the
experimental workspace; accepted after its corrections (S1, S2, SF1, O1, O3, O4), merged at `caae8de` and closed
(A4.md, section 22). The conversion itself is unchanged: what is converted, refused and declared, the record, and
the dialog's groups are as sections 1 to 11 have them. What changes is what the report and the draft's list say about
data, which section 3 wrote for a time when a draft could not be given a field. These supersede section 3's first two
rows and section 9's words on them.

| | As built in A4 |
|---|---|
| "Every text is fixed…" | "Every text is fixed, as it was kept. To let an agent fill some of it, add a data field in Compositions, then choose it for the text it fills. Text that should stay the same needs nothing." Said while the draft declares no data field. It is guidance: fixed text is allowed, and nothing asks that a text be bound |
| Data fields, one by one | Once fields are declared, each is read on its own from the draft's references, in every state: a field nothing reads is named until something does; a list until something is repeated for it; a repeated list's item fields until something reads them. Declaring or binding one field changes no other line |
| "Rows drawn one by one…" | Read from the draft's template as it stands, with what can be done today: "add a List data field, select one row and choose “Repeat for each item”, then remove the other rows." The line goes when the rows are no longer written one by one |
| Rows whose words cannot be bound | A shadcn/ui table's cells, head and caption are not editable as text in Compositions. For such rows the report says a row can be repeated but every repeated row would show the same words there. It does not offer the repeat as a resolution |
| Rows written into a value | A table's row data or a select's options are that part's own value: said as such, and not repeatable yet |
| An example that does not fit the declared fields | Under "Checks and approval", never as authoring. An example expected to be refused for its data is not named |
| A reference to nothing declared | Named, with where it is. The editor refuses an edit that would add one; the loader's acceptance is unchanged |
| Coverage | Actions and typed fields are still read for a one-state draft as its first example draws it (section 11, S1 and S2). For any other draft the list holds its data lines and says, in a line of its own, that its actions and typed fields are not listed there |
| **C1** | A typed field counts as carried only when exactly one part sends the carrying action, as the governed attachment counts it. With two dispatchers it is still named as not sent |
| An optional field a text needs (the A4 review's S2) | A text that joins an optional field with other text, or shows an optional number, needs a value to be drawn. Where an example gives none, under "Checks and approval": "The example “As kept from Build” gives no value for “Subtitle”, so it cannot be drawn. “Subtitle” is optional, but the text of the text “heading” joins it with other text, so it needs a value to be drawn. Supply a value in that example, or change how the text uses this field under “What it shows”." Otherwise, as authoring, ending "A use that draws that text without a value is refused. Change how the text uses this field under “What it shows”, or leave it if every use will give a value." An example is named only where its expansion was refused for that value: an example that draws without it, because the text is in a repeat over no items or a branch not taken, is not named (the A4 corrections review's SF1). Not said where a fallback, the state's guard or a condition ensures the value. Before, such a draft got only the coverage line saying it cannot be drawn as its first example gives it |
| A row whose button has a declared action (the A4 review's S1) | The rows line is as above. Repeating such a row is refused, and since the review the refusal says only that this is not supported yet: “This element contains a button (“Book”) with a declared action. Repeating elements with declared actions is not supported here yet.” It no longer sends the designer to a control that does not exist. The list does not yet say this before the designer tries; that is recorded as a limit, not changed |
| Unchanged | Section 11's per-action and per-input lines; N1's sentence in the approval dialog; N2's two groups; the record; every refusal |

The list still explains and is no authority: no check and no approval rule reads it.
