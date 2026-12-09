# Composer's roadmap: V6, Pilot A, and the capabilities after them

**Updated after V5's integration (`f0d1754`), with V6.0 planned.** This replaces the C5 checkpoint's version of this
page. The owner's direction for it:

- **V6 is the final major visual milestone.** After it, the work turns to capabilities: catalog coverage, portability
  and repository import. A further visual milestone starts only from evidence from actual users.
- **Two pilots, kept apart.** Pilot A is designer evaluation. Pilot B is live agent consumption and publication.
  Pilot A does not depend on the whole catalog or portability roadmap.
- **Expansion stays scheduled.** Substantial Astryx and shadcn/ui expansion, DSPack import and export, and importing
  existing design system repositories each have a place below.

**Everything not marked done is proposed.** Each step needs its own authorization, and none begins automatically.
Nothing activates the experimental workspace publicly.

The V6.0 records are on the V6.0 pull request; links to them are pinned to its commit `c74875d` until it merges.

## 1. Where things stand

| Step | What | Status |
|---|---|---|
| V1–V4.1 | One application bar; the stage and artboard; Projects; Compositions' gallery; Build's first run | Merged and verified in production |
| C5a and C5b | The shown mode; shadcn/ui groups A1 and A2 drawn natively, experimental only | Merged (`90bb018`) |
| The layer order | A production correction: shadcn/ui's utilities outrank Astryx's reset | Merged (#173), verified in production |
| D4 | The step's sentence | Merged (#174), verified |
| F1 | The phone canvas's containment | Merged (#177), verified |
| The dialog drawing | Dialogs drawn with their actions | Merged (#178), verified |
| **V5** | Build and its journeys: Overview, Storyboard, Screen, Outline, Walk through | **Accepted without conditions, merged (`f0d1754`), verified** ([../v5/ACCEPTANCE.md](https://github.com/aestheticfunction/dspack-studio/blob/c74875d/docs/repositioning/d1-publication/v5/ACCEPTANCE.md)) |
| **V6.0** | The specification, design exploration and 28 acceptance criteria | **Written, awaiting the owner's checkpoint** ([V6.0.md](https://github.com/aestheticfunction/dspack-studio/blob/c74875d/docs/repositioning/d1-publication/v6/V6.0.md)) |
| F2 | The technical design for button emphasis | **Written, awaiting approval** ([F2.md](https://github.com/aestheticfunction/dspack-studio/blob/c74875d/docs/repositioning/d1-publication/f2/F2.md)) |
| The conversion | Rules, amended after the V5 checkpoint review | **Accepted as rules; built later** ([CONVERSION.md](https://github.com/aestheticfunction/dspack-studio/blob/c74875d/docs/repositioning/d1-publication/v5/CONVERSION.md)) |
| Pilot A's save and restore | A bounded plan | **Written** ([SAVE-AND-RESTORE.md](https://github.com/aestheticfunction/dspack-studio/blob/c74875d/docs/repositioning/d1-publication/pilot-a/SAVE-AND-RESTORE.md)) |
| C5c | Collected values: the design note, revised for P1 to P4 | **Planning only** ([../c5c/C5C.md](../c5c/C5C.md)) |

## 2. The sequence

After V6 the work runs on three tracks. They share people, not prerequisites, except where a row says so.

- **Production** says whether a step changes what the public Composer draws. Each such step is its own pull request,
  with a post-merge production check.
- **Experimental first** means the step reaches the default build only by a later decision of its own.

### 2.1 V6

| # | Step | Depends on | Production | Planned in |
|---|---|---|---|---|
| 1 | **V6**, in five increments: V6a the shell and notices, V6b Build, V6c Design system, V6d the sample, Playground, Agents and Publish, V6e long journeys; then the close | V5 integrated; the owner's V6.0 decisions | No | V6.0.md |

### 2.2 Track A: Pilot A, the design tool

| # | Step | Depends on | Production | Planned in |
|---|---|---|---|---|
| A1 | **F2. Button emphasis**: six variants, declared destructive confirms, the triggers' own emphasis, a visible focus ring, one emitter release and its toolchain transition | The owner's approval of its design and its emitter release. **May run beside V6**: it changes the default renderer package and the toolchain, V6 the experimental shell | **Yes.** The default build's shadcn/ui buttons change | F2.md |
| A2 | **The screen-to-composition conversion**, from V6's Reuse section | V6 (its place) and A1 (the rendering it converts) | No | CONVERSION.md |
| A3 | **Save and restore** a project with its compositions. P6 (finalized separated from approved) first; the default build's reader notice (P4) one release before the saver | V6 (the project chip); A1 (a real release difference to test); A2 (its provenance travels) | P4's notice: yes, small | SAVE-AND-RESTORE.md |
| A4 | **The screen-reader pass (B5)** on the experimental build the pilot uses, in at least two screen readers | V6 and A2, so the pass covers what participants will use | No | [../v41-c5-review/REVIEW.md](../v41-c5-review/REVIEW.md), section 8.3 |
| A5 | **Pilot A** | A1 to A4; the owner's decision on model access; the owner's decisions on where the experimental workspace is reachable and who takes part | Yes, in whatever form the activation decision takes | Section 7 |

**Pilot A does not need:** C5c, native controls in the default build, any Astryx tranche, shadcn/ui groups B and C,
DSPack portability beyond A3, repository import, or an authority.

### 2.3 Track C: capabilities

The owner's priority after V6. Each is experimental first.

| # | Step | Depends on | Production | Planned in |
|---|---|---|---|---|
| C1 | **C5c. Collected values**: boolean, choice and long text; the runtime version raised (its toolchain transition); the shadcn/ui overlay profile | V6; A1's emitter release (for its report correction); the owner's architectural decision (C5C.md, section 10) | No. The default build keeps the base profile | [../c5c/C5C.md](../c5c/C5C.md) |
| C2 | **shadcn/ui's native controls in the default build**: A1, A2, the Select's shown mode, and C5c's overlay becoming the profile | C1; A4 (B5); the layer order (done) | Yes | [../d13a/CATALOG.md](../d13a/CATALOG.md), section 2 |
| C3 | **Astryx tranche 1. Forms and feedback** (10 components) | C1, whose kinds its controls share | No. Not authority-supported | CATALOG, section 3 |
| C4 | **DSPack portability**: the format beyond Pilot A's copy, its import report and compatibility policy, Duplicate with compositions (P3), provenance verification (P5) | C1, so the format carries input kinds that stay; A3, which it extends | Experimental first | [../d13a/PORTABILITY.md](../d13a/PORTABILITY.md) |
| C5 | **shadcn/ui group B** (display), then **Astryx tranche 2** (records, scheduling, states), then **shadcn/ui group C** (overlays) | Group B: C2's activation pattern. Tranche 2: C3. Group C: group B, plus checks of focus, dismissal and layering | Experimental first, each | CATALOG |
| C6 | **Importing a design system repository**: a design note, then a team's tokens, components and rules as a project's design system, with compositions | V6's Design system (its home); C4 (its import rules, "nothing approved on arrival"); a renderer strategy for a system Composer has no renderers for (wireframes, labelled so); the shared theme compiler | No. Experimental first | [../PLAN.md](../PLAN.md), "D1.3, later steps" |

**Order within the track:** C1, then C2 and C3 in either order, then C4, C5 and C6. Pilot A's evidence may reorder C3
to C6. It is the evidence the owner asked for before further product investment.

### 2.4 Track B: live agents and Pilot B

| # | Step | Depends on | Production | Planned in |
|---|---|---|---|---|
| B1 | **Live agent consumption and publication**: agents read and use published compositions through a deployed authority | An authority deployment decision, which is **not authorized**; C1, so no agent consumes a control that only looks collected; V6's Publish experience; C4 of the catalog plan, the governed authority transition, for any Astryx tranche component in a consequential step, with a reviewed confirmation contract | Yes. The first step that deploys an authority | [../PUBLICATION.md](../PUBLICATION.md) |
| B2 | **Pilot B** | A5; B1; its own deployment and release decision | Yes | Section 7 |

## 3. The dependencies, drawn

A solid arrow is a dependency. A dotted arrow is an order chosen, not a dependency.

```mermaid
flowchart LR
  V5["V5 · done"] --> V6["1 · V6"]
  V6 --> A2["A2 · Conversion"]
  F2["A1 · F2"] --> A2
  V6 --> A3["A3 · Save and restore"]
  F2 --> A3
  A2 --> A3
  V6 --> A4["A4 · B5"]
  A2 --> A4
  F2 --> A5["A5 · Pilot A"]
  A3 --> A5
  A4 --> A5
  V6 --> C1["C1 · C5c"]
  F2 --> C1
  C1 --> C2["C2 · Native controls in production"]
  A4 --> C2
  C1 --> C3["C3 · Astryx tranche 1"]
  C1 --> C4["C4 · DSPack portability"]
  A3 --> C4
  C2 --> C5["C5 · Group B, tranche 2, group C"]
  C3 --> C5
  C4 --> C6["C6 · Repository import"]
  V6 --> C6
  C1 --> B1["B1 · Live agents"]
  V6 --> B1
  A5 --> B2["B2 · Pilot B"]
  B1 --> B2
  A5 -.-> C3
```

## 4. Why this order

- **V6 closes the visual programme.** It gives every capability after it a coherent place to land: Build's Reuse
  section for the conversion, the project chip for save and restore, Design system's rail for new components and
  imported systems, and the Publish experience for live agents.
- **Pilot A's track is short on purpose.** F2, the conversion, save and restore, and B5 are what a designer needs to
  judge the tool honestly: buttons that look as the design system says, a way to make a reusable composition from a
  screen, and a way to keep work between sittings. Nothing on it waits for the catalog or portability programmes.
- **F2 is the only production change on track A**, and it can run beside V6. It carries C5c's one emitter need, so C5c
  needs no release of its own (F2.md, section 6).
- **C5c leads the capabilities.** It fixes input semantics before the default build (C2), the Astryx contract (C3), the
  portable format (C4) and live agents (B1), so each changes once.
- **Two toolchain transitions, not one.** F2's moves the emitter before Pilot A; C5c's raises the runtime version
  later. Combining them would make C5c a Pilot A prerequisite. Every approval today is local or synthetic, so the
  second transition costs a second re-check (C5C.md, section 3.4).
- **Repository import comes last among the capabilities.** It needs V6's Design system, portability's import rules,
  and an honest way to draw a system Composer has no renderers for.
- **Live agents stay apart.** They alone need an authority deployment, which is not authorized.

## 5. The programmes, one by one

| Programme | Done | Next | Then | Waits on |
|---|---|---|---|---|
| **The visual programme** | V1 to V5 | V6 | None planned. A further milestone only from Pilot A's evidence | The owner's V6.0 checkpoint |
| **Rendering fidelity** | The layer order; F1; the dialog drawing | F2 (A1) | Native Tabs, when its renderer is scheduled | F2's design approval and emitter release |
| **Reuse** | Compositions, From a block, Used in | The conversion (A2) | C5c's kinds in its mapping | V6; F2 |
| **Input semantics beyond text (C5c)** | The shown mode; the design note, revised | C1 | C2, C3, C4 and B1, which it unblocks | V6; F2's release; the owner's architectural decision |
| **shadcn/ui coverage** | Groups A1 and A2, experimental | C2 | C5: groups B and C | C1; B5 |
| **Astryx coverage** | The 12 components of D1.3a | C3: tranche 1 | C5: tranche 2; then the authority transition (catalog decision C4) | C1 |
| **Portability** | The plan, P1 to P6 | A3: Pilot A's bounded save and restore | C4: DSPack portability | V6, F2 and the conversion for A3; C1 for C4 |
| **Repository import** | Repository projects build against a repository's files through the local agent | C6: a design note | C6: the implementation | V6; C4; a renderer strategy |
| **Live agents** | The local authority (S1 to S3), the local runner, the Agents view: synthetic and local | B1 | B2 | An authority deployment decision |
| **Evaluation** | Deferred to the pilots | A5 | B2 | Track A; the activation and participant decisions |

**Decisions this page asks for:**

| # | Decision | Recommendation |
|---|---|---|
| R-3 | After V6, three tracks: Pilot A's prerequisites, capabilities, live agents | Accept |
| R-4 | No visual milestone after V6 without evidence from Pilot A | Accept |
| R-5 | Pilot A's prerequisites are exactly A1 to A4, plus the model-access, activation and participant decisions | Accept |
| R-6 | F2 may run beside V6, by its own authorization | Accept |
| R-7 | C5c is not a Pilot A prerequisite, and leads the capability track after V6 | Accept |

R-1 (V6 before C5c) and R-2 (the C5c note prepared during V5's review) were taken earlier.

## 6. Navigation: the decision

The owner took the review's recommendation ([../v1-v3-review/REVIEW.md](../v1-v3-review/REVIEW.md), section 7).

- **Three places in a project: Build, Compositions, Design system.** Export stays an action and Settings a utility.
- **Surfaces, Preview and Flows are Build's, not global destinations.** V5 made them Build's list, stage and
  storyboard, with Walk through as a mode of the same stage.
- **Design system** becomes one place with a rail in V6 (V6.0, decision V6-B1): Components by category, Rules,
  Checks, and Export catalog as an action. No tabs and no second row. The default build's Catalog, Governance and
  Checks are unchanged.
- **There is no second global navigation row**, and every existing route keeps resolving.

## 7. Human evaluation: in the pilots

External human evaluation happens in the pilots, by the owner's direction. It is not a prerequisite for V6.

- **Pilot A** asks whether a design-system team can explore screens, shape a journey, make and approve a composition,
  and understand what an agent would do with it.
- **Pilot B** asks whether an agent, through a deployed authority, correctly uses an approved composition.
- Participant recruitment stays outside this work until the owner authorizes it.
- Until then, each increment is checked by browser inspection, before-and-after screens, failing-first tests and the
  owner's visual checkpoints.

## 8. Unchanged boundaries

Every boundary of the earlier increments holds:

- the experimental, default and local artifacts stay separate;
- the default build is unchanged until a step marked "Production: yes" is authorized;
- hosted AI stays off in production;
- no authority is deployed;
- no paid inference, no participants, and no external credentials or customer data;
- no change to the authority, the runner, the contract, the emitter, the protocol baselines or the confirmation
  registry, unless a step's own authorization says otherwise. F2 is the first step whose authorization must name the
  authority's toolchain pin (F2.md, section 5);
- no device export transfers server approval or publication status.

No second sibling renderer package, prefix, wrapper or theme copy is added before C2, at which the experimental
package is folded in ([../c5c/C5C.md](../c5c/C5C.md), section 5).
