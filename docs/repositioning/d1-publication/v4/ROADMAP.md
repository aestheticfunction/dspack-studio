# Composer's roadmap: the visual programme and the programmes after it

**Updated at the C5 checkpoint** (C5a and C5b, with V5's design exploration). This replaces the V4 version of this page.
**Amended with the C5c design note:** the owner moved V6 directly after V5 (R-1, taken in the owner's fourth message),
split the live pilot in two, and the C5c note (4′) is written ([../c5c/C5C.md](../c5c/C5C.md)).
The owner asked for "concrete proposed sequencing and dependencies rather than leaving these programmes as an
indefinite wishlist". Section 2 is that sequence. Section 5 reads it programme by programme.

**Everything after the rows in review is proposed.** Each step still needs its own authorization, and none begins
automatically. Nothing activates the experimental workspace publicly.

## 1. Where things stand

| Step | What | Status |
|---|---|---|
| V1–V3 | One application bar; the stage and artboard; the creative toolbar, Layers and Inspector | Accepted, merged (`c0379bf`), verified in production ([../v1-v3/ACCEPTANCE.md](../v1-v3/ACCEPTANCE.md)) |
| V4.0 and V4 | The review's conditions C1 to C4; the Projects front door; the Compositions gallery with inert thumbnails; New composition; the bar's three places; Build's first run | Accepted, merged as #169 (`f7abcea`), verified in production |
| V4.1 | K2 to K5: the Projects story, a Build that leads with what works, the bridge from Build to Compositions, results in view and in focus ([../v4.1/V4.1.md](../v4.1/V4.1.md)) | Accepted, merged as #171 (`1955170`) |
| C5a and C5b | The C5 contract corrected; the "shown" presentation mode, through the existing Select renderer; shadcn/ui groups A1 and A2 drawn natively, in the experimental build only ([../c5/C5-RECORD.md](../c5/C5-RECORD.md)) | Accepted with B1 corrected, merged as #172 (`90bb018`) |
| V5 exploration | Three directions for Build and its journeys, compared, with a recommendation and proposed acceptance criteria ([../v5/EXPLORATION.md](../v5/EXPLORATION.md)) | Done, docs only. Direction A approved |
| **The layer order** | Step 3 below | Draft #173, awaiting its targeted acceptance |
| **V5.0, D4 and V5** | Step 4 below: V5.0's decisions, the step's sentence (D4), and V5 itself | Drafts #174 (D4) and #175 (V5, stacked on #173 and #174), awaiting acceptance |
| **C5c design note** | Step 4′ below ([../c5c/C5C.md](../c5c/C5C.md)) | Written, docs only. **C5c is not implemented** |

## 2. The proposed sequence

One order, so that every programme has a place in it.

- **Production** says whether a step changes what the public Composer draws. Each such step is its own pull request,
  with a post-merge production check.
- **Experimental first** means the step reaches the default build only by a later decision of its own.

| # | Step | Depends on | Production | Planned in |
|---|---|---|---|---|
| 1 | **V4.1** | V4 | No | [../v4.1/V4.1.md](../v4.1/V4.1.md) |
| 2 | **C5a and C5b** | 1 | No. The default artifact is unchanged | [../c5/C5-RECORD.md](../c5/C5-RECORD.md) |
| 3 | **The stylesheet's layer order.** A pre-existing production defect: Astryx's reset outranks shadcn/ui's utilities, so the default shadcn/ui renders lose their fills and borders | The owner's decision ([C5-RECORD](../c5/C5-RECORD.md), section 9). Independent of 1 and 2 in code; proposed after 2 so that its screens compare against the accepted controls | Yes, small | C5-RECORD, section 9 |
| 4 | **V5. Build and its journeys**, direction A: one document workspace for screens and journeys, a storyboard on the stage, and Walk through as a mode of the same stage | 1 and 2 accepted and integrated; decisions V5-1 to V5-5 | No | [../v5/EXPLORATION.md](../v5/EXPLORATION.md) |
| 4′ | **C5c design note**, docs only, prepared while V5 is in review | 2, whose shown mode it builds on; the owner's go-ahead to prepare it | No | [../c5c/C5C.md](../c5c/C5C.md) |
| 5 | **C5c. Collected values.** Boolean, choice and long-text input kinds; `InputSpec`'s node rule; the shadcn/ui emission profile (Checkbox's `checked`, bindable values), or the emitter and a release of it; action payloads; the checks that judge them; the privacy rules for each new kind. RadioGroup becomes insertable here, with an options editor like the Select's, or on its own if C5c is declined | 4′ and the owner's architectural decision; 4, so that the controls already draw the same way in Build, in Compositions and in a walkthrough; 8 comes first, by the owner's order | No. Experimental first; the protocol baselines are re-run | [../c5c/C5C.md](../c5c/C5C.md); [../d13a/CATALOG.md](../d13a/CATALOG.md), group A2c; [C5.md](C5.md) |
| 6 | **shadcn/ui's native controls in the default build**: A1, A2 and the Select's shown mode (the catalog's step 5) | 3 merged; 5 decided, so that production changes once, to the semantics that stay | Yes | CATALOG, section 2 |
| 7 | **Astryx tranche 1. Forms and feedback** (10 components) | 5, whose decision its controls share: they collect values or are shown, never neither. A contract digest change, the emitter's output regenerated and pinned, and approvals re-checked | No. Experimental first, and not authority-supported | CATALOG, section 3 |
| 8 | **V6. Application-wide cohesion**: Design system as one destination (Catalog, Governance, Checks); the Sample, Playground and Agents on the same grid; the connected Publish experience; a design review at five widths | 4 accepted. **Directly after V5, by the owner's direction**, before 5. Its cohesion does not depend on the full catalog: the Design system it redesigns shows the catalog as it stands, and 6, 7 and 11 add to it later | No | Section 6 |
| 9 | **Portability groundwork**: separate *finalized* from *approved* in the model (P6); the reader's notice in the default build (P4) | 5, so that the portable format carries input kinds that will stay | P4: yes, small | [../d13a/PORTABILITY.md](../d13a/PORTABILITY.md), section 7 |
| 10 | **DSPack export and import**: the additive `compositions` section on format 0.1, the import report and the base-digest rule; decisions P1, P2, P3 and P5 | 9, released one release earlier (P4); V5's additive step description (V5-2) | Experimental first | PORTABILITY |
| 11 | **shadcn/ui group B** (display), then **Astryx tranche 2** (records, scheduling and states), then **shadcn/ui group C** (overlays) | Group B: 6, whose activation pattern it repeats. Tranche 2: 7 accepted. Group C: B, plus checks of focus, dismissal and layering | Experimental first, each | CATALOG |
| 12 | **Importing a design system repository**: a design note, then a team's tokens, components and rules as a project's design system, with compositions | 8, for the Design system destination it lands in; 10, for its import report and "nothing approved on arrival"; a renderer strategy for a system Composer has no renderers for (drawn as wireframes, and labelled so); the shared theme compiler, for tokens. Device-local, as compositions are | No. Experimental first | [../PLAN.md](../PLAN.md), "D1.3, later steps" |
| 13 | **Live agent consumption and publication**: agents read and use published compositions through a deployed authority | An authority deployment decision, which is **not authorized**; 5, so that no agent consumes a control that only looks collected; 8, for the connected Publish experience; C4, the governed authority transition, for any Astryx tranche component used in a consequential step, with a reviewed confirmation contract for that step | Yes. The first step that deploys an authority | [../PUBLICATION.md](../PUBLICATION.md); CATALOG, decision C4 |
| 14 | **Two pilots, and external evaluation.** **A, the design tool**; **B, agents use what was approved** | A: 4, 8 and 3; a decision on model access; save and restore of a project with its compositions, as a bounded part of 9 that transfers no approval; B5; the owner's authorization of participants and of the environment. B: A, 5, 13 and its own deployment and release decision, publication and confirmation safeguards, and C4 for any Astryx tranche component in a consequential step | Yes | Section 7; [../v41-c5-review/REVIEW.md](../v41-c5-review/REVIEW.md), section 8.3 |

## 3. The dependencies, drawn

A solid arrow is a dependency, or the order the owner set (V6 before C5c). The dotted arrow leads to pilot B only.

```mermaid
flowchart LR
  V41["1 · V4.1"] --> C5["2 · C5a and C5b"]
  C5 --> L["3 · Layer order"]
  C5 --> V5["4 · V5"]
  C5 --> N["4′ · C5c note"]
  N --> C5c["5 · C5c"]
  V5 --> C5c
  L --> D["6 · shadcn/ui in the default build"]
  C5c --> D
  C5c --> T1["7 · Astryx tranche 1"]
  V5 --> V6["8 · V6"]
  C5c --> P["9 · Portability groundwork"]
  P --> X["10 · DSPack export and import"]
  V5 --> X
  D --> B["11 · Group B, tranche 2, group C"]
  T1 --> B
  V6 --> C5c
  V6 --> R["12 · Repository import"]
  X --> R
  C5c --> LIVE["13 · Live agents"]
  V6 --> LIVE
  V6 --> PILOT["14 · Pilots A and B"]
  LIVE -.-> PILOT
```

## 4. Why this order

- **The visual programme leads.** V5 is the owner's priority, and it needs nothing undecided once V4.1 and C5 are
  accepted.
- **C5c comes before everything that fixes input semantics in place:**
  - the default build (6);
  - the Astryx contract (7);
  - the portable format (9 and 10);
  - live agents (13).

  Each of them then changes once, rather than once for shown controls and again for collected ones.
- **C5c comes after V5, and after V6 by the owner's direction.** Collected values then appear in one coherent
  workspace. A walkthrough already says that nothing carries between steps before any value can be entered. V6 does
  not wait for C5c, the default build or Astryx tranche 1: its cohesion does not depend on the full catalog.
- **The layer-order fix is small and stands alone.** It repairs production now. It is also the precondition for drawing
  the new controls in the default build beside neighbours that draw correctly.
- **Repository import comes late.** It needs a home (V6's Design system), import rules (portability), and an honest way
  to draw a system Composer has no renderers for.
- **Live agents come last among the programmes that build something.** They alone need an authority deployment, which
  is not authorized. They also need V6's connected Publish experience to present them.

## 5. The programmes, one by one

| Programme | Done | Next in the sequence | Then | Waits on |
|---|---|---|---|---|
| **shadcn/ui coverage** | Groups A1 and A2 drawn natively in the experimental build, and the Select shown (C5a and C5b) | 3, then 6 | 11: group B, then group C | The layer-order decision; C5c; a default-build decision for each group |
| **Astryx coverage** | The 12 components of D1.3a | 7: tranche 1 | 11: tranche 2; then C4, the authority transition | C5c; C4 is a separate decision, after tranche 1 |
| **Input semantics beyond text (C5c)** | The shown mode, which is the seam C5c would use (C5a and C5b); the design note (4′, [../c5c/C5C.md](../c5c/C5C.md)) | 5, after V6 | 6, 7, 9 and 13, which it unblocks | The owner's architectural decision ([C5C.md](../c5c/C5C.md), section 9) |
| **Importing a design system repository** | Repository projects build against a repository's files through the local agent. They cannot hold compositions | 12: a design note | 12: the implementation, experimental first | V6; portability; a renderer strategy |
| **DSPack import and export** | The plan and its decisions P1 to P6 ([PORTABILITY](../d13a/PORTABILITY.md)) | 9: P6 and P4 | 10 | C5c; P4 shipped one release earlier |
| **Live agent consumption and publication** | The local authority (S1 to S3), the local runner (D1.1b) and the Agents view (D1.2): synthetic and local only | 13 | 14 | An authority deployment decision; C5c; V6; C4 for Astryx components |
| **V6** | — | 8, directly after V5 | 14 | V5 |
| **External evaluation** | Deferred to the pilots | 14 | — | V6; the decisions on public activation and participants |

**Decisions this page asks for:**

- **R-1. Taken.** V6 (8) moves directly after V5, before C5c (5).
- **R-2. Taken.** The C5c design note (4′) is prepared while V5 is in review. Its own decisions are C5c-D1 to C5c-D8
  ([../c5c/C5C.md](../c5c/C5C.md), section 9).

The layer-order fix and V5-1 to V5-5 are asked for in their own records.

## 6. Navigation: the decision

The owner took the review's recommendation ([../v1-v3-review/REVIEW.md](../v1-v3-review/REVIEW.md), section 7).

- **Three places in a project: Build, Compositions, Design system.** Export stays an action and Settings a utility.
- **Surfaces, Preview and Flows are Build's, not global destinations.** In V5, Surfaces becomes Build's left-hand list,
  Preview becomes its stage, and Flow becomes a mode of the stage. This is the same layout as Compositions, so a
  designer learns one workspace and finds it in both places. The V5 exploration recommends a storyboard on that stage
  and Walk through as its mode ([../v5/EXPLORATION.md](../v5/EXPLORATION.md), section 5).
- **V4's interim arrangement.** A single segmented control on Build's own toolbar reaches Build's views. It is not
  global navigation: it sits where the Compositions toolbar sits (as built in [V4.md](V4.md), section 6).
  - **There is no second global navigation row**, and no menu of places.
  - Every existing route keeps resolving, and every existing capability stays reachable.
- **Design system** reaches Catalog, Governance and Checks as they are today. V6 makes it one destination with three
  in-page tabs, and redesigns those pages.
- **Build earns its place** with a first-run redesign (V4, refined in V4.1), not only a wording and type pass.

## 7. Human evaluation: deferred to the live pilot

External human evaluation is deferred to the live pilot by the owner's direction. It is **not** a prerequisite for V5
or V6.

- The moderated session that [../v1-v3/REVIEW.md](../v1-v3/REVIEW.md), section 5, proposed "before V4" is withdrawn
  (amended there).
- Participant recruitment stays outside this work.
- Until the pilot, each increment is checked by:
  - browser inspection;
  - before-and-after screens;
  - failing-first tests;
  - the owner's visual checkpoints.

## 8. Unchanged boundaries

Every boundary of the earlier increments holds:

- the experimental, default and local artifacts stay separate;
- the default build is unchanged until a step marked "Production: yes" is authorized;
- hosted AI stays off in production;
- no authority is deployed;
- no paid inference, no participants, and no external credentials or customer data;
- no change to the authority, the runner, the contract, the emitter, the protocol baselines or the confirmation
  registry, unless a step's own authorization says otherwise.

C5 adds a sibling renderer package and changes no existing renderer package. No second sibling package, prefix,
wrapper or theme copy is added before the default-build decision (6), at which the sibling is folded in
([../c5c/C5C.md](../c5c/C5C.md), section 4).
