# Composer's visual programme and what follows it: the roadmap after the V3 checkpoint

The owner accepted the independent V1–V3 checkpoint review ([../v1-v3-review/REVIEW.md](../v1-v3-review/REVIEW.md)) and
authorized V4.0 and V4. This page is the roadmap that decision set. It supersedes the sequence in
[../v1-v3/REVIEW.md](../v1-v3/REVIEW.md), section 5, where the two differ, and it keeps the three longer-running
programmes in view, so they are not lost behind the visual work.

## 1. Sequence

| Step | What | Status |
|---|---|---|
| V1–V3 | One application bar; the stage and artboard; the creative toolbar, Layers and Inspector | Accepted, merged (`c0379bf`), verified in production ([../v1-v3/ACCEPTANCE.md](../v1-v3/ACCEPTANCE.md)) |
| **V4.0** | The review's four conditions, C1 to C4, before V4's first feature commit ([V4.0.md](V4.0.md)) | This pull request, its own commit |
| **C5** | The catalog's input-semantics decision, before gallery thumbnails ([../d13a/CATALOG.md](../d13a/CATALOG.md)) | The rendering and behaviour contract is recorded in [C5.md](C5.md) and holds for V4's thumbnails. Drawing shadcn/ui's form controls natively, and a read-only mode for controls whose value is not collected, are architectural and brought back to the owner (C5a, C5b) |
| **V4** | The front door and the gallery: Projects and the Sample entry; a composition gallery with inert thumbnails; New composition as a dialog, From a block inside it; the bar's three places; Build's first-run experience | Built in this pull request, in its own commits after V4.0's ([V4.md](V4.md)); stops at the V4 checkpoint |
| V5 | Build and Compositions as documents: Surfaces becomes Build's left list, Preview its stage, Flow a mode of that stage; the composition name becomes the sibling switcher | Waits for the owner's V4 checkpoint |
| V6 | Design system as one destination with three tabs (Catalog, Governance, Checks); the Sample and Agents on the same grid; a design-review pass at five widths | Waits for V5 |
| Live pilot | The first evaluation with designers outside this work | See section 3 |

Nothing activates the experimental workspace publicly. Each step stays behind the experimental build until the owner
authorizes otherwise.

## 2. Navigation: the decision

The owner took the review's recommendation ([../v1-v3-review/REVIEW.md](../v1-v3-review/REVIEW.md), section 7).

- **Three places in a project: Build, Compositions, Design system.** Export stays an action and Settings a utility.
- **Surfaces, Preview and Flows are Build's, not global destinations.** In V5 Surfaces becomes Build's left-hand list,
  Preview becomes its stage, and Flow becomes a mode of the stage: the same layout as Compositions, so a designer
  learns one workspace and finds it in both places.
- **V4's interim arrangement.** A single segmented control on Build's own toolbar reaches Build's views. It is not
  global navigation: it sits where the Compositions toolbar sits (built as described in [V4.md](V4.md), section 6). **There is no second global navigation row**, and no
  menu of places. Every existing route keeps resolving, and every existing capability stays reachable.
- **Design system** reaches Catalog, Governance and Checks in V4 as they are today. V6 makes it one destination with
  three in-page tabs, and redesigns those pages.
- **Build earns its place.** Promoting Build to one of three places comes with a first-run redesign in V4, not only a
  wording and type pass (the owner's direction, and the review's caution in section 7.3).

## 3. Human evaluation: deferred to the live pilot

External human evaluation is deferred to the live pilot by the owner's direction. It is **not** a prerequisite for V4,
V5 or V6. The moderated session that [../v1-v3/REVIEW.md](../v1-v3/REVIEW.md), section 5, proposed "before V4" is
withdrawn (amended there). Participant recruitment stays outside this work. Until the pilot, each increment is checked
by browser inspection, before-and-after screens, failing-first tests and the owner's visual checkpoints.

## 4. Programmes kept in view

These are not part of V4.0 to V6, and none is started by them. They are listed so the visual programme does not
crowd them out.

| Programme | Where it is planned | What V4 does for it |
|---|---|---|
| **Catalog expansion** | [../d13a/CATALOG.md](../d13a/CATALOG.md): native controls for each design system's components, one by one, with the input-semantics decision (C5) first | V4 records C5's rendering and behaviour contract ([C5.md](C5.md)) and applies it to the gallery's inert thumbnails. It adds no component and does not begin the expansion; groups A1 and A2, drawn in a read-only mode, are the recommended next step once the owner decides C5a and C5b |
| **Importing an existing design system repository** | [../d13a/PORTABILITY.md](../d13a/PORTABILITY.md) and the D1.3 plan: bring a team's own design system (tokens, components, rules) into Composer as a project's design system | Nothing new. New project keeps the two packaged design systems and, as before V4, connecting a repository through the local agent, which builds against a repository's files but does not bring its design system into Composer. **Import…** on Projects is the existing project-file import, not this programme. Nothing is offered that does not exist |
| **DSPack import and export** | [../d13a/PORTABILITY.md](../d13a/PORTABILITY.md): a project's compositions and drafts as a portable package; an imported report may keep a gate closed but never opens one, and no server approval or publication is carried by a device export | Nothing. Export keeps its behaviour and wording, now in a project card's menu; the gallery says that a project's Export does not include its compositions or their approvals |

## 5. Unchanged boundaries

Every boundary of the earlier increments holds: the experimental, default and local artifacts stay separate; the
default build is unchanged; hosted AI stays off in production; no authority is deployed; no paid inference, no
participants, no external credentials or customer data; no authority, runner, contract, emitter, renderer-package,
protocol-baseline or confirmation-registry change.
