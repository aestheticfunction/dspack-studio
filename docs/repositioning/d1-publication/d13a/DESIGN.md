# D1.3a: design and domain model

**Written before implementation**, as the owner's decision "Final D1.2 acceptance and D1.3a creative workspace"
asked: the domain model and the navigation comparison first, the acceptance criteria (AC47 onward) fixed before any
code. The objective, in the owner's words: "The next objective is creative capability, not additional governance
administration." One thin increment: one Composer workspace, compositions that belong to a project, a new composition
from scratch, and a project's own accepted Build blocks promoted into editable compositions. Device-local only.

Experimental build only. The default build, the public Composer and the local-only artifact's connected demonstration
keep their behaviour.

## 1. Method

Applied by reading, not by installing (no framework, hook, telemetry, additional model call, subagent or paid inference):

- **gstack office-hours**: premises stated and challenged; the narrowest useful wedge; alternatives compared (sections
  2 and 3).
- **gstack plan-design-review**: the seven passes (information architecture, interaction states, the designer's
  journey, generic-pattern risk, design-system alignment, responsive and accessible, unresolved decisions) applied to
  sections 3 to 9, with "What already exists" and "Not in scope" (sections 2 and 11). **design-review** runs after
  implementation, as a report only.
- **pstack**: *experience-first* (a designer opening their own project sees their own, empty or not, never someone
  else's); *subtract-before-you-add* (no new record format, no migration that moves bytes, no new navigation row);
  *model-the-domain* (one context type decides storage, binding and features, section 4); *boundary-discipline* (the
  context is resolved once, at the workspace's edge); *sequence-verifiable-units* (section 10); *prove-it-works*
  (every criterion has a test or a demonstration that drives the real build).

## 2. Premises, and what already exists

| # | Premise | Checked against |
|---|---|---|
| P1 | The Library is the Astryx sample. Every record it has ever written belongs to that sample | `runtime.ts` loads only the Astryx contract and sidecars; the scope label has read "Astryx sample · This device only" since D1.1a; storage keys name no project (review, section 13) |
| P2 | Composition authoring is design-system agnostic below the workspace | A blank shadcn composition loads, re-checks and passes through `composer-core` unchanged (probe, section 7). What is Astryx-bound is the workspace's binding (`runtime.ts`), its insert list (`template-editing.ts`) and its canvas scope |
| P3 | A project already has a stable identity | `StoredProject.id`, a `crypto.randomUUID()` set at creation and never changed by rename, duplicate or reload (`app/projects.ts`). Its Build data is already keyed by it (`composer.project.blocks.<id>` and the others) |
| P4 | A project's accepted Build blocks can be recognized exactly | `provenanceVerdict` (`composer-core` blocks): `madeWith` is true only when the record is trusted against a bundled sidecar, its call re-expands to the recorded digest and the surface is that expansion |
| P5 | Promotion already exists end to end | `promoteBlock` (`composer-core`), `promoteBlockDraft` (`authoring.ts`), the block list, confirmation and "From a block" section (`promotion-panel.tsx`) |
| P6 | Playground and Agents need tasks | Both run the sample's synthetic tasks (Reserve a hotel, Convert an estimate to a project) against the sample's compositions. A user's project has no tasks |

**What already exists and is reused unchanged:** the composition pipeline (loader, governor, re-check, instantiate,
host); versions and drafts (`createLibrary`, `editComposition`); authoring (`authoring.ts`); the record format and its
read statuses (`storage.ts`: missing, ok, malformed with a preserved copy, incompatible never overwritten,
unavailable); the device authority's per-protocol approval and withdrawal (`authority.ts`); the renderer registries
(`registries.ts`, native with a wireframe fallback for shadcn); block provenance (`app/block-provenance.ts`,
`blocks-runtime.ts`); the promotion UI.

## 3. Navigation: the split today and the smallest unified alternative

| | Today (split) | D1.3a (unified, chosen) |
|---|---|---|
| Header with no project open | Projects · **Library** · Settings | Projects · **Sample** · Settings |
| Header with a project open, on a project view | Projects · Library · Build · Preview · Surfaces · Flows · Catalog · Governance · Checks · chip · Export · Settings | Projects · Sample · Build · **Compositions** · Preview · Surfaces · Flows · Catalog · Governance · Checks · chip · Export · Settings |
| Where a project's compositions are | Nowhere: the Library shows the sample whatever project is open | **Compositions**, one of the project's destinations |
| The workspace with a project open | The project's navigation, chip and Export are hidden; the scope label says "Astryx sample" beside a shadcn project | The project's navigation, chip and Export stay. The workspace shows that project's compositions |
| The sample | The Library | **Sample**: the same workspace, the synthetic Astryx context, with its segments Compositions, Playground and Agents, and the connected demonstration in the local-only artifact. Scope label unchanged: "Astryx sample · This device only" |
| Rows of navigation | One header row; the Library's segments share it | One header row. No row, menu or sub-navigation is added |
| Governance, inventory, mapping, repository | Primary items, as loud as Build | Still one click away and unchanged, after a quiet divider that separates the making destinations (Build, Compositions, Preview, Surfaces, Flows) from the design-system ones (Catalog, Governance, Checks, Repository). Accessible, not dominant |

**Alternatives rejected:**

- *Scope the Library to the open project and keep the header as it is.* Two entries would still lead to two worlds,
  and the project's navigation would still disappear in the workspace.
- *Make the sample a project.* Its compositions are the local test authority's synthetic definitions, and its Agents
  and Playground run synthetic tasks. A user project would then carry synthetic authority state, which the owner
  excluded.
- *Put Playground and Agents in every project's navigation.* They would be empty in a project: there are no tasks to
  run (P6). They stay in the sample, which is the only context that has tasks.
- *A "More" menu for the design-system destinations.* That is another navigation layer. The divider gives the same
  hierarchy without one.

The Sample's entry keeps its place and its test identifier. Its label changes from "Library" to "Sample", because a
"Library" beside a project's "Compositions" would read as a library shared between projects, which it is not.

## 4. Domain model

**Context.** The workspace always works in exactly one context, resolved once by the shell and passed in:

```
WorkspaceContext =
  | { kind: "sample" }                                            // the synthetic Astryx sample (the connected demo)
  | { kind: "project"; id: <StoredProject.id>; name; referenceId: "astryx" | "shadcn" }
```

The context decides three things, and nothing else may decide them:

1. **Storage scope** (section 5).
2. **Binding**: the contract, profile, sidecar reference and base digest compositions are validated, checked and drawn
   with. The sample: the Astryx contract with the packaged compositions sidecar and the sample world. A project: its
   packaged reference's base contract, with the reference and `baseSha256` of that reference's blocks sidecar (the
   binding Build's blocks already use). A project starts with no packaged compositions.
3. **Features**: the sample has the segments Compositions, Playground and Agents, the guide, the Corpus, packaged-block
   promotion and, in the local-only artifact, the connected publication. A project has Compositions, New composition
   and promotion of its own accepted Build blocks. It never has a runner connection, Send for review, Publish, Agents
   or the Playground.

**Ownership.** A composition belongs to exactly one context, the one whose storage holds it. Nothing is shared,
merged or moved between contexts. The sample owns its packaged compositions, the authority's synthetic definitions,
and every record written before D1.3a (P1).

**Identity.**

| What | Identity | Never |
|---|---|---|
| A project | `StoredProject.id` (a UUID set at creation) | Its name, its reference's label, its position in the list |
| A composition | `(context, composition id)`. The id is a kebab-case slug made from the name at creation, unique in its context, and never changed afterwards | Its name (renaming a composition changes its name only) |
| A version | `(context, composition id, version number, content hash)`, as `composer-core` pins it | A number alone: approval, withdrawal and re-checks bind the hash (unchanged) |

**One draft per composition** (unchanged; `createLibrary`'s version rules): a composition has at most one draft, whose
number is one more than its highest version.

**Build provenance of a promoted composition.** The existing promotion record (composition, block, version, reference)
gains, in a project only, the accepted Build surface it came from (its example id) and that surface's expansion digest.
The draft's first example is the accepted surface's own content (the trusted call's values), so it opens showing what
was accepted. Everything else is as today: the report's mappable, conditional, computed and missing actions and what
is not carried; approval blocked until every block action is resolved; nothing approved automatically.

**Device approval is not server approval.** In a project, Approve records a person's decision on this device, as in
the sample. Nothing sends it anywhere; no project context has a connection; export does not carry it.

## 5. Storage and migration

**Keys.** Every record keeps its format, schema name and version; only the key gains a scope.

| Context | Per-context records (library, drafts, versions, approvals, promotions, authorization) and commitments | Device authority (IndexedDB) | Global records |
|---|---|---|---|
| Sample | `composer.experimental.workspace.<kind>`: the existing keys, unchanged | Database `composer.experimental.workspace`, unchanged | `onboarding`, `view`, `appearance`, and the new `context` (which context the workspace last showed) |
| Project | `composer.experimental.workspace.project.<uuid>.<kind>` | Database `composer.experimental.workspace.project.<uuid>` | Shared, as above |

The scope is applied by one wrapper around the key-value store, given to every read and write the workspace makes.
`storage.ts`, `authoring.ts` and `runtime.ts` keep their signatures. Global records pass through unscoped.

**Migration: an explicit rule, and nothing is moved.** *Every unscoped record is the sample's.* It was written by a
workspace that could show nothing but the sample (P1), whichever project was open at the time. So the sample keeps
reading the same keys, byte for byte, and no project reads or writes them. Historical work is never assigned to
whichever project happens to be open. There is no copy that could be interrupted half-way, no renumbering, no merge
and no second source of truth: the legacy record remains the only record. "Interrupted migration" reduces to this,
and is tested: a project context opened while legacy records exist, or a reload in the middle of a project write,
leaves every legacy record byte-identical.

**Conflicts.**

- *A malformed, incompatible or unavailable project record*: the existing statuses apply per scope. A malformed
  record is copied to its `.preserved` key before any overwrite; an incompatible record is never overwritten.
- *A stored version that no longer validates* (for example, if a later build changes the reference's base contract):
  left out and reported, never deleted (existing loader behaviour).
- *Two compositions given the same name*: the second gets the next free id (`-2`, `-3`). A promotion uses the same
  rule (`promotedId`).
- *Two projects with the same name*: distinct UUIDs, distinct storage.
- *Import*: an import always creates a new project with a new UUID, and `composerProjectExport` 0.1 carries no
  compositions, so an import can never overwrite or merge a composition.
- *Two tabs writing the same project's drafts*: the last whole-record write wins, as it does in the sample today
  (pre-existing, recorded in section 11; the device authority already avoids this for approvals and withdrawals).

## 6. Lifecycle

| Event | Behaviour |
|---|---|
| Create a project | No compositions. Compositions offers New composition and, when the project has accepted Build blocks, From a block |
| Open or switch | The workspace is mounted for that context and nothing carries over: selection, panels, hosts and checks are per context |
| Rename | Changes the name only. Every key is the UUID, so nothing moves and nothing is lost |
| Reload | The last project reopens as today; the workspace reopens on the context it last showed (the `context` record) |
| Delete | The confirmation states how many compositions on this device go with the project. The project entry is removed first and its records after, so an interrupted delete can leave only unreachable records, never a listed project with its compositions missing |
| Duplicate | Copies what it copies today (vocabulary, examples, flows, block provenance), not compositions or approvals: an approval is a decision about a project, and is not transferred. Stated in section 11 |
| Example session | Compositions explains that an Example is not kept and offers Duplicate to keep one. Nothing is stored under an Example's id |
| Imported or repository project | Compositions explains that compositions need a packaged design system (shadcn/ui or Astryx) |
| Export | Unchanged: `composerProjectExport` 0.1 has no compositions. The experimental export says so beside its button |

## 7. Catalog: what a project can compose with

**From the project's actual contract and renderers only.** The insert list is defined per binding:

- **Astryx**: the existing list (text, badge, button, text field, card, selectable card, dialog, confirmation dialog),
  unchanged for the sample and for Astryx projects.
- **shadcn/ui**: the contract components that can be placed with valid initial props in D1.3a: card with its header,
  title, description, content and footer; field with label; input; textarea; checkbox; switch; select; button; badge;
  separator; alert. The final list is whatever passes, one by one, the test that inserts each into a blank composition
  and runs its checks. Nothing from Astryx is offered in shadcn, and nothing from shadcn in Astryx.

**Native or wireframe, truthfully.** Each insertable component shows how it is drawn, read from the registry the canvas
actually uses: "Drawn by shadcn/ui" or "Drawn as a wireframe: this design system has no renderer for it here". Of
shadcn's 27 emitted names, 14 are wireframe-only (review, section 13, R17). Among them are Switch, Checkbox, Label,
Textarea and RadioGroup, so a shadcn preference form shows some wireframes. That is the truth, and it is shown.

**Not expanded.** No component, renderer, contract, emitter, gate, confirmation registry or approved definition is
added or changed.

**A blank composition.** One state, with a purpose chosen from the project's own contract intents (Astryx and shadcn
have different ones), a card root with a heading bound to one data field, and one example whose data fills it.
A template cannot name `Column`: it is the A2UI layout the emitter wraps a card's children in, not a component of
either contract, and lint refuses it at S2 (probe at `c8039f6`: `$.root: component 'Column' is not a component or
sub-component of the contract`, for both contracts). The card is the smallest valid root, and its children are laid
out in a Column. A blank composition can be honestly incomplete. An Astryx "data collection" state, for example, is
refused until it has a text field and a button (`rule.data-collection-requires-input-and-action`). The draft is kept,
and its checks say what is missing in the rule's own words.

## 8. Build to composition

- **What is offered.** In a project, "From a block" lists the project's accepted Build surfaces whose provenance
  verdict has `madeWith` true against that project's packaged reference, and whose block (that exact id and version)
  loads from the reference's bundled sidecar. Another project's surfaces are never read: provenance is read from
  `composer.project.blocks.<the active project's id>` only.
- **The sample** keeps promoting its packaged Astryx blocks, as since slice D. It has no Build.
- **Promotion** goes through `promoteBlockDraft` with the project's binding. The accepted intent's state is the
  composition's state, and the accepted call's values are its first example ("As accepted in Build"). The block's own
  examples follow, and the result is a draft in the active project. The confirmation and the report are the existing
  ones.
- **Scripted Build only** for the demonstrations: the routed `/api/models` the block-provenance spec already uses. No
  live inference.

## 9. Boundaries

- No server persistence, authority change, runner route, deployment or credential. The local runner stays synthetic,
  loopback-only and undeployable, and only the sample talks to it.
- No key material or synthetic credential reaches a project's records, which hold compositions, check evidence and
  device decisions only (the record validators already refuse anything else).
- The default build: the experimental code stays behind the literal flag, and the default artifact check (89 markers)
  and the default suites stay as they are. The deployable experimental artifact carries no runner marker.
- Protocol baselines: unchanged. A2UI 0.9.1 remains the default; the workspace's 1.0 option is as before.

## 10. Order of work

Each unit ends green before the next:

1. Context, scoped store and binding, with unit tests (isolation, legacy, interruption, identity).
2. The workspace takes its context: the sample unchanged (all D1.1a, D1.1b and D1.2 specs pass), a project on its own
   binding with its features.
3. The header: Compositions in the project's navigation, Sample, the divider; the lifecycle (switch, rename, delete,
   reload; Example and unsupported sources).
4. New composition and the per-binding insert list, with native or wireframe standing.
5. From a block for a project's accepted Build surfaces.
6. Demonstrations, screens, responsive and accessibility checks, design-review report, plans, exact-head CI.

## 11. Not in scope, and limitations carried forward

- **Not in scope**: Playground and Agents for a project; tasks; server or exported compositions (planned only, in this milestone's `PORTABILITY.md`); catalog
  expansion (planned only, in this milestone's `CATALOG.md`); the Playground
  against the authority, runner expansion, run history; any authority deployment, public connection or live
  inference; human research.
- **A project's vocabulary edits do not reach its compositions.** Compositions bind to the packaged reference's base
  contract, as Build's blocks do. A project whose vocabulary was changed in Catalog or Governance composes against the
  reference as packaged, and the workspace says so.
- **Duplicate does not copy compositions** (section 6).
- **Two tabs, one project**: the last whole-record write wins for drafts and approved versions (pre-existing in the
  sample).

## 12. Acceptance criteria

Fixed before implementation. Each is verified by the tests and demonstrations named in [README.md](README.md).

| # | Criterion |
|---|---|
| AC47 | **One workspace, one navigation.** In an experimental build, with a project open, Compositions is one of the project's destinations. The project's navigation, chip and Export stay visible in the workspace. The sample is reached as Sample. No navigation row, menu or sub-navigation is added. The design-system destinations follow a divider |
| AC48 | **Stable project identity.** A project's compositions are stored under its UUID, never its name or reference. After a rename and a reload, every composition, draft, device approval, withdrawal and promotion is there, unchanged |
| AC49 | **Isolation.** Between two projects (on the same or different design systems) and the sample, no composition, draft, version, approval, withdrawal, promotion, selection or check crosses, in storage or on screen, in either direction |
| AC50 | **Legacy preserved by rule.** Records written before D1.3a are the sample's and are read in place. Opening, writing in, interrupting or deleting a project leaves every one of them byte-identical. Nothing is renamed, renumbered, merged or dropped |
| AC51 | **New composition.** In a shadcn/ui or Astryx project: a name and a purpose (from that contract's intents) create draft v1. It has a unique id, one state, a card root with a heading bound to a data field, and one example. It opens on the canvas, its checks run, and an incomplete draft says what it lacks. It survives a reload |
| AC52 | **Catalog truth.** The insert list offers only the project's own contract components that can be placed validly. Each shows whether it is drawn natively or as a wireframe, from the registry the canvas uses. shadcn never offers an Astryx component, nor Astryx a shadcn one. No component, renderer or contract changes |
| AC53 | **A composition that works.** A shadcn/ui preference form and an Astryx form, each with example data, an interaction a person can perform on the canvas, passing checks, and an action shown and not run |
| AC54 | **Build to composition.** From a block lists exactly the active project's accepted Build surfaces proven to be a block expansion, never another project's. Promotion creates a draft in that project, records block, version, reference, source surface and expansion digest, opens with the accepted content as its first example, keeps the mappable, conditional and unresolved report, and approves nothing |
| AC55 | **Exact version identity.** Approve, re-check, withdraw and restore in a project bind the exact composition, version and content hash in that project. A composition with the same id in another context is unaffected |
| AC56 | **Device approval stays on the device.** In a project, approval is labelled as this device's. No Send for review, Publish, Agents, Playground or connection appears. The experimental export says it does not include compositions |
| AC57 | **Synthetic authority isolation.** The connected demonstration remains the sample's. A project context never opens a runner connection or reads connected records. The D1.1b and D1.2 journeys pass unchanged |
| AC58 | **Lifecycle.** Switching projects carries nothing over. Delete states and removes the project's compositions after the project. Duplicate states that compositions are not copied. Examples, imported and repository projects say why compositions are unavailable |
| AC59 | **The default and local-only artifacts.** The default build: the artifact check (89 markers), smoke and the default suites unchanged. The deployable experimental artifact carries no runner marker. The local-only artifact's isolation unchanged. No protocol baseline changes |
| AC60 | **Responsive and accessible.** The header, New composition and From a block at 1440, 1280, 1024 and 390 px: no horizontal overflow, 44 px targets on a phone, keyboard reachable, visible focus, the dialog contains and returns focus. The canvas keeps D1.1a's share at 1280 with one panel open (at least 60%) |
