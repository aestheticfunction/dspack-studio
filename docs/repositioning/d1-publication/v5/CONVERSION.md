# V5-6: making a composition from a Build screen

Status: **accepted as rules** by the product owner, subject to the V5 checkpoint review's seven changes (its section
4.11), which are made below and listed in section 8. **Not implemented.** It is built after V6 and the
rendering-fidelity work (#178, merged, and F2), and before Pilot A, of which a first cut is a prerequisite. Its mapping
is written against C5c's accepted input kinds even if it ships before C5c's renders, so that converted drafts never
need converting again.

Until it is built, a screen's Inspector keeps V4.1's bridge. V6 moves the bridge into the screen's **Reuse** section
([../v6/V6.0.md](../v6/V6.0.md), section 5), which is the one place the conversion's control will go.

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
| `inputs` | One per **text field with a literal id**: `name` from its id, `node` its id, `kind` `text` (or `date` for a date field the contract has). `maxLength` is the contract's limit for that field where it has one; otherwise **120, set by the conversion**, and the report says so for each field | A designer adjusts kinds and limits afterwards |
| `actions` | One per **button with a literal id**: `name` as the composition's emission derives it from the id, `node` its id, `states` the one state | A journey's `advanceOn` names the screen's actions, not the composition's, so nothing a journey holds is affected |
| | An **AlertDialog's** confirmation: one action on the dialog's node, `consequential` | As inserting a Confirmation dialog does in Compositions. If the composition's checks then need a confirmation state, that is listed as authoring needed (section 3). The report says that **agents cannot run this action until its confirmation step is reviewed**, as the local demonstration already tells them; converting never adds an entry to the authority's confirmation registry |
| `scenarios` | **One**, "As kept from Build": empty data, `expect: "ok"` | So the draft can be checked at once |
| `constraints` | None | |

**Controls whose value is not sent** stay on the screen and stay unsent, as C5 decided and the template editor's
palette says: a checkbox, a switch, a select and a long text field in shadcn/ui ("Whether it is ticked is not sent").
The report lists each.

## 3. Refused, and needing authoring

Two outcomes are kept apart, as block promotion keeps them (`promotionIssues`):

**Refused: no draft is made.** The dialog says why, in plain words, and offers what to do instead.

| Reason | What the dialog offers |
|---|---|
| The screen holds a **radio group** | No honest input semantics until **C5c's choice kind** is accepted and built. The refusal names it, and lifts when it lands: "Replace it in Build, or wait for choice fields (C5c)" |
| An **action-bearing part of the screen is not drawn** by the renderer (for example a dialog footer, before #178 drew shadcn/ui's) | The conversion would declare actions on controls nobody can see. Refused until the renderer draws them: "This screen's ‹part› is not drawn yet, so its actions cannot be declared." With #178 merged, shadcn/ui's dialogs convert; the rule stays for any renderer that lacks a part |
| The screen **does not pass the design system's rules now** (a declared casualty, a failing gate) | "Open this screen" |
| The screen was **built from a block** | "From a block", which keeps its data fields |

**Made, with authoring needed.** The draft is created and opens in Compositions with the list in its Inspector, as a
promoted draft does. It cannot be approved until its checks pass.

| What the report says | Why |
|---|---|
| "Every text is fixed. To let an agent fill it, bind it to data in the template." | The point of a composition is different data each time. Converting gives the starting layout; binding is the designer's choice, made in the template editor |
| "Rows drawn one by one. To repeat them for each item, replace them with a list bound to data." | Literal rows are not inferred into `$each` |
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
- Browser: convert a shadcn/ui screen with a text field, a switch and two buttons; the draft opens with one input, two
  actions, the switch listed as not sent, and "Every text is fixed"; approval is refused until checks pass; the screen
  and its journeys are unchanged.
- Browser: a screen with a radio group is refused with its reason, which names C5c; a screen from a block offers
  "From a block"; a screen with an undrawn action-bearing part is refused and names it.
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
