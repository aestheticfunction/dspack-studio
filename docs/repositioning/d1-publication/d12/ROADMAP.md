# After D1.2: a capability assessment (planning only)

**Planning only.** Nothing in this document is implemented, and nothing here is authorized. The owner asked for an
assessment of nine capabilities: what exists, the main constraint, the smallest useful increment, dependencies and a
sequence, with the planned D1.3 sequence challenged. Facts are from this repository at D1.2's head; where a number is
given, its source is named.

**Later: corrected and superseded in part.** The independent review of D1.2 found two figures here overstated
renderer coverage and one constraint misread a dependency (R17); section 1 and sections 2.1 and 2.3 are corrected in
place, each marked. The owner then accepted the review's revised creative-authoring sequence, which supersedes the
order in section 3: D1.3a joins one Composer workspace, a stable project identity for compositions, a new composition
from scratch and the promotion of a project's own accepted Build blocks into one increment; the authority-connected
Playground, runner execution and authoritative run history move outside the immediate D1.3 scope; no participant is
recruited. The revised plan is in [../PLAN.md](../PLAN.md). Section 3 is kept as written,
for the record.

## 1. Where things stand

| Area | What exists | Where |
|---|---|---|
| Astryx catalog | The packaged Astryx contract has **12 entries**, and the emitted A2UI catalog has **12 names**, but they are not the same set. The contract's `dropdown-menu` is not emitted and has no renderer. `Column`, a layout name, is emitted outside the contract's entries. `packages/astryx-renderers` draws all 12 emitted names. The upstream library, `@astryxdesign/core` 0.1.4, has **103 top-level modules**, and some of them are not components: `hooks`, `theme`, `utils`, `InteractiveRoleContext` and `SizeContext` | `apps/composer/astryx-project/astryx.dspack.json`; `apps/composer/app/demo/generated/emit.astryx.json`; the package's `dist` (corrected after the independent review, R17) |
| shadcn catalog | The shadcn/ui v3 contract has **34 entries**, and the emitted production catalog has **27 names**. **13** of the 27 have native renderer mappings. Two of those 13, Spinner and Skeleton, are native only in an experimental build: default production draws them as wireframes, so it has **11** native names. The other **14** emitted names are wireframe-only: DropdownMenu, Popover, Sheet, Separator, Avatar, AspectRatio, Tabs, Label, Textarea, Checkbox, Switch, RadioGroup, Progress and Sonner. Three more renderer files (List, SelectableCard, MetadataList) serve the neutral catalog, not these names. The earlier "16 of 34" overstated native coverage | `apps/composer/shadcn-v3-project/shadcn-ui.dspack.json`; `apps/composer/app/demo/generated/emit.shadcn.json`; `packages/shadcn-renderers/src/registry.tsx` and `native-loading.ts` (corrected, R17) |
| Any other catalog | Wireframe renderers that draw any A2UI catalog from its JSON alone, for presentation only | `packages/wireframe-renderers` |
| Compositions | The packaged sample: Hotel search and Hotel results, and the estimate-conversion drafts. Drafts, checks, approval on the device, states, transitions, dialogs, Structure view, inputs and actions (M1 authoring) | `packages/composer-core/src/compositions`, `apps/composer/experimental/workspace` |
| From a block | Promoting a Build block into a new draft composition, reporting what cannot be carried, never dropping it silently. The model is in composer-core, and the experimental Library already has the interface: a block list, a promotion confirmation, a promotion report and a "From a block" inspector section. What is missing is the link to a project's own accepted Build blocks | `packages/composer-core/src/compositions/promotion.ts`; `apps/composer/experimental/workspace/promotion-panel.tsx` (corrected, R17) |
| Build | Chat-driven creation from approved components through the governed pipeline (propose, S1 to S3, repair, emit). In production it runs scripted: hosted generation is off (`HOSTED_AI` "off") | `apps/composer/app/views/build-view.tsx`, `hosted-build.ts` |
| Design-system authorship | Repository (rediscovery through `dspack-export`, an authorship progress model), Inventory (component lifecycle), Mapper (component plans; the emitter judges), Governance, Validate. Repository work needs the local agent | `apps/composer/app/views`, `apps/agent` |
| Portability | Project export and import, format `composerProjectExport` **0.1**: identity plus the governed vocabulary (contract, mapping profile, design system), and flows | `apps/composer/app/project-portability.ts` |
| Upstream packages | `@aestheticfunction/dspack-spec` ^0.4.4, `dspack-gen` 0.5 (and `dspack-gen-theme` 0.6.0 for the theme compiler), `dspack-emit` ^0.9.0 everywhere except `packages/block-bench`, which is on ^0.7.0, and `dspack-export` ^0.5.0 | The workspaces' `package.json` files (block-bench corrected, R17) |
| Publication | A local, synthetic test authority with publication, discovery, task readiness and confirmation contracts (S1 to S3); the local runner and the connected workspace (D1.1b, D1.2). Confirmation contracts exist for Astryx only | `apps/authority`, `apps/composer-runner` |
| Navigation | Two worlds: the project workspace (default build) and the experimental Library ("Astryx sample · This device only"), joined only by the header | D1.1a, PD2 |

## 2. The nine capabilities

### 2.1 Expanded Astryx and shadcn catalogs

- **Exists:** Astryx has 12 contract entries and 12 emitted names, which differ by `dropdown-menu` (not emitted, no renderer) and `Column` (emitted, not a contract entry). The upstream library has 103 top-level modules, not all components. shadcn has 27 emitted names, 13 of them native (11 in default production, without the experimental Spinner and Skeleton) and 14 wireframe-only.
- **Main constraint:** a component is usable only when four things agree: its contract entry (with rules the gates
  enforce), a renderer for A2UI 0.9.1 and 1.0, the A2UI catalog export (`dspack-emit`) and the conformance baseline.
  On the authority side, a contract change is a rules change: the authority's prepared gates are pinned at build time
  (S1a), so new components reach agents only through a governed transition, and existing approvals are re-judged.
- **Smallest increment:** three to five Astryx components that the existing compositions visibly lack (for example a
  heading, an empty state and a banner), device-side in the experimental build, each with contract entry, renderer
  in both A2UI versions, accessibility mapping and conformance. No authority change.
- **Dependencies:** `dspack-spec` and `dspack-emit` releases if the contract format needs anything new; the P0
  conformance harness; for agents, the authority's transition.
- **Sequence:** pull, not push. Add components when a composition being made needs them (2.2, 2.3), not as a
  catalog-completion project.

### 2.2 Compositions from scratch

- **Exists:** every composition starts from another (a draft of a version) or from a promoted block. There is no
  blank start.
- **Main constraint:** a composition is more than a layout: parameters, scenarios with data, data checks, states and
  the declarations agents rely on. A blank start has to produce something the checks can judge from the first save.
- **Smallest increment:** "New composition" with a name, one state and one Column, created as a draft through the
  existing `editComposition` path, then authored with the existing tools. Device-only.
- **Dependencies:** none outside the workspace; project scope (2.7) decides where it lives.
- **Sequence:** cheap, and best right after 2.7, so that a new composition belongs to a project and not to the sample.

### 2.3 Editable compositions from Build output

- **Exists:** block promotion (Build output to a composition draft) in composer-core, with an explicit report of what
  is carried, what is mappable and what is unresolved. The experimental Library's promotion interface (block list,
  confirmation, report, "From a block") is already implemented; it is not yet tied to a project's own accepted blocks.
- **Main constraint:** Build output is a surface, not a definition: its actions and computed ids may not bind, and its
  cross-field constraints have no place in a 0.2 or 0.3 composition. The promotion report is honest about this; the
  designer needs a place to resolve it.
- **Smallest increment:** connect the existing promotion interface to the open project's own accepted Build blocks, so
  that a promoted draft belongs to the project its block came from.
- **Dependencies:** Build runs scripted in production (hosted generation off), so this is testable only with the
  scripted examples or the local agent.
- **Sequence:** the strongest designer story after D1.2 ("I made a screen; now I want agents to use it"), but it lands
  in the sample Library unless 2.7 comes first.

### 2.4 Design-system repository import

- **Exists:** the Repository, Inventory, Mapper and Governance views, through the local agent and `dspack-export`'s
  rediscovery, in the default build.
- **Main constraint:** rendering. A design system Composer has no renderers for can be drawn only by the wireframe
  renderers, which are presentation-only. And the authority's confirmation contracts are Astryx-only ("contracts
  other than Astryx" is deferred in PLAN.md section 7).
- **Smallest increment:** none new for import itself. The gap is joining it to compositions: let the Library show a
  project's own contract, with wireframe rendering labelled as such.
- **Dependencies:** 2.7 (project scope); renderers or a renderer strategy for each imported system.
- **Sequence:** after 2.7. Without project-scoped compositions, an imported design system has nowhere to put its
  compositions.

### 2.5 DSPack import and export

- **Exists:** project export and import (`composerProjectExport` 0.1) carrying the contract, profile and flows.
  Compositions and their versions are not in it; they live in the experimental Library's device storage.
- **Main constraint:** compositions are not part of a project yet, so they cannot travel with it, and the format would
  need a new, versioned section for them (with immutability of approved versions preserved on import).
- **Smallest increment:** an additive section in the export for a project's compositions and drafts, read back
  without trusting device approvals as anything but "approved on that device".
- **Dependencies:** 2.7; a format decision (0.1 additive, or 0.2).
- **Sequence:** with or right after 2.7.

### 2.6 AI-assisted creation

- **Exists:** the governed pipeline runs in the browser and in the local agent; hosted generation is off in
  production; scripted examples stand in.
- **Main constraint:** paid inference is not authorized, and generated output must still pass every gate. The value
  is in drafts a designer then authors, not in output agents use directly.
- **Smallest increment:** none without the owner's decision on inference. With it: a generated draft composition,
  through promotion (2.3), never approved by generation.
- **Dependencies:** an inference decision; 2.3.
- **Sequence:** after 2.3, behind an explicit decision.

### 2.7 Unified navigation and persistence

- **Exists:** the project workspace and the experimental Library side by side; the Library is labelled "Astryx sample
  · This device only" (PD2) and stores drafts and device approvals in browser storage.
- **Main constraint:** a contract on both sides. A project would own its compositions; the Library would show the open
  project's; storage keys, the sample world and the authority's stored definitions would need one identity rule
  (PD14 already defines one for versions).
- **Smallest increment:** one navigation (the project's), with Compositions, Playground and Agents as the project's
  segments, for the two packaged projects only, still device-local. No server persistence.
- **Dependencies:** a decision on where compositions live (device, export file, or later a server), and on the sample
  world's place in a project.
- **Sequence:** first. It is the precondition for 2.2 to 2.5 to mean anything to a designer with their own system.

### 2.8 Live AI planning

- **Exists:** the Playground's planner interface with scripted planning; S2's server-side task registry and synthetic
  adapter on the local authority; no live model agent.
- **Main constraint:** a live planner is paid inference, and its behaviour is non-deterministic, so it cannot be the
  basis of a test. It is also an agent, so on the authority it must hold a credential, which the browser never does.
- **Smallest increment:** an evaluation, not a feature: run a live planner against the local authority from the
  runner side, with synthetic keys, and compare its choices with the scripted planner's. Needs authorization.
- **Dependencies:** an inference decision; the runner's boundaries (keys stay in the runner).
- **Sequence:** independent of the design work; only when the owner wants evidence about live agents.

### 2.9 Pilot readiness

- **Exists:** everything above is local: the authority has never been deployed, by decision.
- **Main constraint:** a pilot with real designers on their own design system needs 2.7, at least one of 2.2 or 2.3,
  and either device-only work or a deployed authority with production authentication, which reopens every
  deployment-hardening decision (PLAN.md section 7).
- **Smallest increment:** a device-only and local-authority pilot: the walkthroughs (Parts A, B and C) with three to
  five designers, on the packaged sample, once the owner permits recruiting. That is evidence the project still has
  none of (no human session has taken place).
- **Dependencies:** the owner's permission to recruit.
- **Sequence:** before more product breadth, not after.

## 3. The planned D1.3, challenged

PLAN.md defines D1.3 as "one product": unified navigation; project-scoped persistence if the contract work is
authorized; and the Playground against the local authority, with completeness and run history.

**Keep:** unified navigation and project scope (2.7). Every authoring capability above depends on it, and the scope
label "Astryx sample · This device only" is the clearest limit a designer meets today.

**Move out of D1.3: the Playground against the authority, with run history.** It is the largest trust change left in
D1: it means starting sessions, actions and settlement for an agent's key, which the browser must never hold, so the
runner would have to act as an agent on the page's behalf. It answers "what happens when an agent runs this", which
D1.2 deliberately stops short of (observed, not executed). It is also the least needed by the next designer goal,
which is making their own compositions. Run history is worth having once runs exist; it should follow a decision on
how a run is started, not lead it.

**Add before D1.3's build: the first human sessions.** Parts A, B and C of the walkthrough are written and none has
been run. Two assumptions D1.2 now depends on (that a staging group is noticed and used; that "observed" is not read
as "tested") are exactly what sessions answer.

**Recommended order:**

| Step | What | Why first |
|---|---|---|
| 1 | Human sessions, Parts A to C (needs permission to recruit) | Cheapest evidence; none exists |
| 2 | D1.3a: one navigation and project-scoped compositions, device-local (2.7), with export (2.5) | Precondition for everything that follows |
| 3 | D1.3b: compositions from Build output (2.3) and from scratch (2.2), inside a project | The designer's own screens, not the sample's |
| 4 | Catalog additions pulled by those compositions (2.1) | Pull, not push |
| 5 | Design-system import joined to compositions (2.4), wireframe-labelled where no renderer exists | Needs 2 and 3 |
| 6 | Decisions: inference (2.6, 2.8), execution from the Playground, deployment for a pilot (2.9) | Each changes a boundary |

The owner decides the sequence; this is a recommendation with its reasons.
