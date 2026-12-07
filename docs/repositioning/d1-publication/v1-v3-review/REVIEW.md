# AF Composer V1–V3: independent visual checkpoint review

| | |
|---|---|
| Repository | `aestheticfunction/dspack-studio` |
| Pull request | #167 (draft), "Visual foundations V1–V3, experimental build" |
| Head reviewed | `df6e3f29887995a255d59ec4ed8ee5536c19cd75` |
| Base | `62402e36003f39d299ad86342d4f6244812cb1e5` |
| CI | run 47681725837, success at this head |
| Reviewed | 6 December 2026 |

## Verdict

**ACCEPT WITH CONDITIONS.**

There are no merge blockers. The head may merge to `main` as it stands: the work is behind the experimental
flag, the default build is unchanged, and the exact-head CI is green. The conditions are four small items
(section 5.2) that must be closed before V4's first feature commit, either as a follow-up to #167 or as V4's
opening commit. None needs another review round.

In one paragraph: the workspace (bar, one-row toolbar, stage, artboard) now reads as a creative tool, and
in the light appearance it is convincing. Lifecycle information survived the move of approval into Checks.
What holds the product back is no longer the workspace. It is everything around it: Projects, Build,
Surfaces, Preview, Flows and the three Design system pages still speak in the earlier engineering voice,
and they are now the loudest mismatch. The navigation consolidation the owner is leaning toward is the right
direction, and it should be done as "Build's own views on Build's own stage", not as a second row of tabs.

## 1. What was reviewed and how

- Built all three artifacts from the exact head (default, experimental, local-only). All builds exit 0; the
  default build's own check reports "30 files clean of 89 markers".
- Opened the experimental build in a fresh browser profile and formed a first impression before opening any
  of the PR's screenshots. Spot-checked two of the PR's screenshots against my own afterwards; they are
  truthful.
- Built my own fixtures by using the product: a shadcn/ui project with a long name ("Northwind Benefits
  Enrollment — Employee Self-Service") holding an approved version, a withdrawn-and-restored approval and a
  draft; an Astryx project with a refused data-collection draft; the Sample; and the local connected
  workspace against the local test authority.
- Captured and measured each state in the default dark and the neutral light appearance at 1440, 1280, 1024,
  820 and 390 px (40 captures, plus state-specific ones). All screenshots in `screens/` are mine.
- Read `REVIEW.md`, `V1.md`, `V2.md`, `V3.md`, `NAVIGATION.md` and `PLAN.md` in
  `docs/repositioning/d1-publication/v1-v3/` at the PR head, and the diffs of `d13a/CATALOG.md` and
  `d13a/PORTABILITY.md`.
- Regression evidence: exact-head CI (unit 1,049 in `apps/composer`; experimental browser suite 475 passed,
  3 skipped; local 56; smoke 50; agent 82). I also ran the three new V1–V3 specs locally against my own
  build of the head: **50 of 50 pass**. This container has a newer Chromium than the repository pins, so I
  pointed the run at the installed browser through a temporary untracked config; no test, limit or tracked
  file was changed.
- Default build untouched, checked independently: 26 of 30 files are byte-identical to the pre-change
  default build; the other four differ only by build id and chunk hash. No default file contains any V1–V3
  marker.

Not done, by instruction: no tooling installed, no other models or delegated passes, no paid inference, no
protocol or security re-audit, no participants. No implementation code was modified.

## 2. First impression (fresh profile, before the PR's screenshots)

**Projects page** ([01](screens/01-projects-first-visit-1440.jpg)). The bar is calm and correct. The page
under it is not from the same product: an uppercase hero line, monospace uppercase labels and buttons, an
orange "AI generation is not available" box, and a Sample card whose eyebrow reads "SAMPLE · EXPERIMENTAL ·
THIS DEVICE ONLY". This is the first thing a designer sees, and it says "developer console".

**Sample workspace** ([02](screens/02-sample-at-rest-1440.jpg)). This is the screen that shows where the
product is going. One bar, one toolbar row (name, version, status, one primary action), a stage that is
clearly distinct from the chrome, and an artboard that is the brightest and largest thing on screen. I
understood what I was looking at, what state it was in and what I could do next without reading anything
twice.

**Project workspace, light** ([19](screens/19-light-shadcn-draft-1440.jpg)). The strongest single view in
the build. Hierarchy is right: artboard first, then the name and status, then the primary action. It could
sit beside current design tools without looking out of place.

Two things undercut it on first sight, both visible in the same screenshot:

1. The artboard shows wireframe placeholders ("SWITCH / defaultChecked", "TEXTAREA / 3") that read as debug
   output. On a stage this prominent, they are now the most noticeable thing in the product.
2. The left panel ends with a paragraph of governance prose about what Export does not include. It is on
   every Compositions screen.

## 3. Holistic assessment of V1–V3

| Dimension | Assessment |
|---|---|
| Visual hierarchy | **Good in the workspace.** Artboard, then name and status, then one primary. Weak outside it: the other pages have no dominant element, only stacked labels and boxes. |
| Application cohesion | **Split.** The bar is shared everywhere, which helps. But there are two visual languages: the new workspace, and the earlier pages (uppercase monospace labels, dashed buttons, rule-line eyebrows). Moving between Compositions and Build feels like changing products ([14](screens/14-build-1440.jpg)). |
| Typography | **Good in the workspace**: one family, sentence case, nothing under 12 px in the bar or toolbar. The earlier pages still mix a condensed display face, monospace caps and a text face. |
| Density | **Right on the stage.** Too heavy in the Inspector, where an authoring foot of about 300 px repeats the toolbar ([04](screens/04-shadcn-draft-checks-pass-1440.jpg)); it takes roughly 40% of the phone drawer. Catalog, Governance and Checks are very long reference pages (8,123 px and 13,328 px tall). |
| Navigation | **The bar works; the list is too long.** Eight destinations plus Export and Settings. A long project name pushes the bar to two rows from 1280 px down (section 4). Three of the five left-hand destinations are empty until Build has run. |
| Artboard prominence | **Achieved.** The stage colour and the artboard's shadow do their job in both appearances. At 1440 px the artboard starts 164 px from the top. |
| Toolbar clarity | **Good.** The status sentence plus one primary action is the right model, and the version menu is clean and keyboard-correct. Weak points: the status is said several more times elsewhere; Undo and Redo live in the Inspector's header; "More" holds one item. |
| Layers and Inspector | **Not yet a pair.** The left panel is still labelled "Structure" and lists internal parts ("Select trigger", "Select content"). The Inspector's tab set changes by context (draft: Details, Examples, Checks; approved: Design, Checks; Sample and local: Design, Checks, Publish). Splitters work and are accessible. This is V5's subject and can wait for it. |

### 3.1 "One status" is not yet one

V3's aim is that a version's standing is stated once. On a passing draft it is currently stated four times:
the status pill, the "Passes the design rules" pill on the examples line, the Checks tab, and the
Inspector's foot ([04](screens/04-shadcn-draft-checks-pass-1440.jpg)). On the refused Astryx draft the
failure is stated five times: status, the "Not shown" pill, the card on the stage, the Checks table and the
red foot ([09](screens/09-astryx-refused-1440.jpg), [10](screens/10-astryx-what-fails-1440.jpg)). The
wording also drifts between them:

- Toolbar: "Draft on this device · not checked". Foot: "Changed since its last check. Run the checks before
  it can be approved."
- The Approval section now lives inside the Checks tab, and still says "Its latest checks fail: open Checks
  to see which examples, and why."

## 4. States, appearances and widths

Measurements are identical in dark and light. No state overflows sideways at any width. Toolbar controls
are 32 px tall at 1024 px and above, 44 px at 820 and 390 px; bar destinations are at least 44 px.

Height of bar / toolbar / top of artboard, in px:

| State | 1440 | 1280 | 1024 | 820 | 390 |
|---|---|---|---|---|---|
| Sample, first visit | 57 / 44 / 164 | 57 / 44 / 164 | 57 / 44 / 164 | 57 / 98 / 240 | 96 / 146 / 345 |
| shadcn/ui project (long name), draft and approved | 57 / 44 / 164 | 96 / 44 / 203 | 96 / 44 / 203 | 96 / 50 / 231 | 96 / 98 / 297 |
| Astryx project, refused | 57 / 44 / 164 | 96 / 44 / 203 | 96 / 44 / 203 | 96 / 50 / 231 | 96 / 98 / 297 |
| Local connected Sample | 67 / 44 / 174 | 67 / 44 / 174 | 67 / 44 / 174 | 67 / 98 / 250 | 106 / 146 / 355 |

These reproduce the PR's figures. (The PR's lower Sample figures at 820 and 390 px are with the first-visit
guide link dismissed.)

| State | Finding | Screens |
|---|---|---|
| Sample | The best-resolved context. Three destinations fit one row down to 820 px. At 390 px there are six rows of chrome above the artboard, but the artboard is still on the first screen. | [02](screens/02-sample-at-rest-1440.jpg), [03](screens/03-sample-version-menu-1440.jpg), [23](screens/23-dark-sample-390.jpg) |
| shadcn/ui project, draft | Clear at 1440 px. From 1280 px the long name forces a second bar row, costing 39 px. | [04](screens/04-shadcn-draft-checks-pass-1440.jpg), [19](screens/19-light-shadcn-draft-1440.jpg), [21](screens/21-dark-shadcn-draft-1024.jpg), [24](screens/24-light-shadcn-draft-390.jpg) |
| shadcn/ui project, approved | Calm and legible; the quiet "Create draft" primary is right. | [06](screens/06-shadcn-approved-1440.jpg), [20](screens/20-light-shadcn-approved-1280.jpg) |
| Astryx project, refused | Truthful and impossible to miss, but over-stated (section 3.1). The Checks table squeezes the rule text into a narrow column that runs past 20 lines, and the text is contract prose. | [09](screens/09-astryx-refused-1440.jpg), [10](screens/10-astryx-what-fails-1440.jpg), [22](screens/22-light-astryx-refused-820.jpg), [25](screens/25-dark-astryx-refused-390.jpg) |
| Local connected workspace | Works, and the toolbar's "Published to concierge-test" with "See what agents get" is the right pattern. The identity chip has three lines and raises the bar by 10 px. The Publish panel is dense and cramped. Both belong to V6. | [12](screens/12-local-connected-1440.jpg), [13](screens/13-local-publish-panel-1440.jpg), [26](screens/26-local-connected-390.jpg) |

### 4.1 The 1024 px toolbar limitation

Confirmed as documented, with one correction to the record
([11](screens/11-draft-1024-inspector-open.jpg)). With the Inspector open at 1024 px the toolbar grows to
51 px, the name is cut to "Notificat…" at its 85 px minimum, and the status wraps inside a pill wider than
its text. Decision 16 says the status breaks after the "·". It does not: it breaks as "Draft on this /
device · checks pass". On the phone it breaks as "Draft on this device · / checks pass", leaving a dangling
"·".

This does not need to wait for V5. "On this device" is already said by the bar's chip directly above, on
every screen. Shortening **draft** statuses to "Draft · checks pass", "Draft · not checked" and "Draft ·
checks fail" should remove the wrap at 1024 px and on the phone (estimated from the measured widths, not built).
Approved statuses should keep "on this device",
because there the qualifier carries a real claim about how far the approval reaches.

## 5. Findings

### 5.1 Merge blockers

None.

### 5.2 Conditions (close before V4's first feature commit)

| # | Condition | Why |
|---|---|---|
| C1 | **Make every version action reachable from the version menu.** Add "Discard draft…" to a draft's menu (today a draft's menu has no actions, and Discard exists only in the Inspector's foot, so it cannot be reached while the Inspector is closed). On an approved version that already has a newer draft, offer "Open draft vN" (today the toolbar shows no primary and nothing points to the draft). | V3's model is that version actions live with the version. Two actions break it. |
| C2 | **Reconcile the status wording.** Fix the two strings in section 3.1, and either implement decision 16's break after "·" or adopt the shorter draft statuses in section 4.1 and correct the decision text. | Small, user-visible contradictions introduced by the consolidation. |
| C3 | **Decide the duplicate Approve now, not in V5.** Recommendation: the toolbar owns Approve, Run checks and the status sentence; remove the Inspector's authoring foot. | It repeats the toolbar, costs about 300 px of the panel, and is the main source of the "said four times" problem. |
| C4 | **Update the roadmap record.** Replace "Before V4, if the owner authorizes it: a short moderated session with three to five designers" (the PR's `REVIEW.md`, section 5) with the owner's direction: human evaluation is deferred to the live pilot and is not a prerequisite for V4. Record the navigation direction from section 7 of this review. | The written plan should match the decision that was made. |

### 5.3 Nonblocking refinements

| # | Refinement |
|---|---|
| R1 | Move the Export paragraph out of the left panel's foot (to the Export page, or behind one "About export" link). |
| R2 | Refused state: state the failure once on the stage in one plain sentence with "Show what fails"; in the Checks tab, stack each rule's text under its name instead of a squeezed column. |
| R3 | Signal that the status opens details (a chevron or info glyph). Today only a tooltip says so. Clicking it also scrolls the page by about 53 px and leaves a sliver of the "Opened …" notice under the bar. |
| R4 | The "Opened …" notice returns after every reload. Show it once per project open. |
| R5 | "More" holds only "Fit width" in a project. Give it at least two items (C1's actions are candidates) or remove it until it has them. |
| R6 | Put Undo and Redo in one fixed place on the toolbar. Today they are in the Inspector's header, or on the examples line when the Inspector is closed. The Select tool also changes position between widths. |
| R7 | Replace the native A2UI select with the same menu pattern as the version menu. |
| R8 | "Passes the design rules" on the examples line reads as a second overall status. Word it per example, or omit it when it equals the overall status. |
| R9 | Two different things are called "Checks": the Design system page and the Inspector tab. Rename one. |

### 5.4 Work that belongs to V4–V6

| Belongs to | Item |
|---|---|
| V4 | Projects page and Sample card in the workspace's voice (section 2). Gallery with truthful thumbnails. New composition dialog with "From a block" inside it. The three-place bar and the first step of the Build consolidation (section 7). |
| V5 | Name as sibling switcher. "Structure" becomes Layers and hides internal parts. One Inspector tab set across contexts. The permanent selection line. Stored panel widths. Build's result opened on the same stage (section 7). |
| V6 | Sample, Playground and Agents on one grid ([18](screens/18-sample-agents-1440.jpg)). Local identity chip on two lines. Local Publish panel. |
| **Unowned** | **The Design system pages (Catalog, Governance, Checks) and the Build, Surfaces, Preview and Flows pages are not assigned to any of V4–V6.** They are where the engineering voice now lives ([14](screens/14-build-1440.jpg), [15](screens/15-surfaces-1440.jpg), [16](screens/16-flows-1440.jpg), [17](screens/17-project-checks-1440.jpg)). Section 8 assigns them. |
| Catalog | Wireframe placeholders on the artboard. This is the catalog expansion; see section 9 for why it now matters to V4. |

## 6. Lifecycle after moving approval into Checks

The consolidation has **not** hidden important lifecycle information. Two actions are harder to reach than
they should be (C1).

| Need | Where it is now | Discoverable? |
|---|---|---|
| Standing of this version | Status pill, always visible; version-menu rows; list badges | Yes |
| Approve | Toolbar primary | Yes |
| What approval means and where it goes | Click the status: Checks opens at the Approval section ("This version", per-A2UI approval, "on this device only", "Where this approval goes: Nowhere…") ([05](screens/05-status-opens-approval-1440.jpg)) | Yes, once you know the status is clickable (R3) |
| Approve dialog's honesty text | Unchanged: "It stays in this browser, for this project. Nothing is published, and no agent gets anything." | Yes |
| Withdraw approval | Version menu and the Approval section; confirmation is a sticky panel with both buttons visible ([07](screens/07-approved-version-menu-1440.jpg), [08](screens/08-withdraw-confirm-1440.jpg)) | Yes |
| Restore approval | Toolbar primary and version menu | Yes |
| Create draft | Quiet toolbar primary and version menu | Yes |
| Approve for another A2UI version | Status reads "… · not for A2UI 1.0"; primary becomes "Approve for A2UI 1.0…" | Yes |
| **Discard draft** | Inspector's foot only | **No while the Inspector is closed** (C1) |
| **Go to the newer draft from an approved version** | Version menu rows only; no primary, no pointer | **Weak** (C1) |

Keyboard: the version menu opens on Enter with focus on the checked row, arrow keys and End work, and
Escape returns focus to the menu button. The status is a real button with a visible focus ring.

## 7. Navigation: recommendation

### 7.1 The designer's jobs

A designer comes to Composer to do four things:

1. **Make a screen** from a description, and look at what came out.
2. **Shape reusable compositions** that agents will use: edit, try with examples, check, approve.
3. **Consult or adjust the design system**: what components exist, what the rules are, whether the system
   itself is sound.
4. **Hand off**: export.

The current bar offers eight destinations for the first three jobs. Four of them (Build, Preview, Surfaces
and Flows) belong to job 1: one makes the screen and three show what was made. On a new project Preview,
Surfaces and Flows hold nothing of the project's own and point the designer back to Build
([15](screens/15-surfaces-1440.jpg), [16](screens/16-flows-1440.jpg)). Flows is the Preview page in
another mode. Three top-level destinations that have nothing to show until a fourth has been used is the
clearest sign that they are not destinations.

### 7.2 Recommended model

**Three places: Build, Compositions, Design system.** Export stays an action; Settings stays a utility. I
agree with the owner's direction.

Where I differ from prototype B is in how Build's views are reached. B puts a second row of tabs under the
bar ("Generate · Surfaces · Preview and flows"). That trades eight top-level items for three plus a new
navigation level. The better model already exists in the product, in the Compositions workspace:

| Workspace part | In Compositions (today) | In Build (recommended) |
|---|---|---|
| Left panel | List of compositions | **Surfaces**: what this project has built or authored, with reference surfaces as starting points |
| Stage and artboard | The open composition | **Preview**: the selected surface. Preview stops being a place; it is what the stage shows. |
| Toolbar | Name, version, status, primary | Name, status, primary ("Add to project"), and the registry and canvas choices now on the Preview page |
| A mode on the stage | Examples | **Flow**: step through an ordered set of surfaces. One toggle, shown when there is something to step through. |
| Entry | New composition | **The prompt**. It is the page when nothing has been built, and stays docked once something has. |

So Surfaces becomes Build's list, Preview becomes Build's stage, and Flows becomes a mode of that stage.
There is no second navigation row and no new level: the designer learns one layout and finds it in both
places. The empty pages disappear, because before the first build there is only the prompt and the reference
surfaces to start from.

**Design system** becomes one destination with three in-page tabs (Catalog, Governance, Checks). A level is
acceptable here: these are reference pages consulted occasionally, not a workflow.

Effects on the bar, estimated from the measured widths: with three destinations the bar should fit one row
down to roughly 1150 px even with the long project name, returning about 39 px to the artboard at 1280 px,
and all three destinations would be visible on a phone without a scrolling row. This also makes the
1024 px problem smaller.

### 7.3 What V4 should do, and what it should not

- **Do in V4:** reduce the bar to Build, Compositions, Design system. Keep the existing Preview, Surfaces
  and Flows routes resolving, so nothing breaks, but reach them from inside Build. As an interim, a single
  segmented control on Build's own toolbar (Result · Surfaces · Flow) is acceptable, because it sits where
  the Compositions toolbar sits and is not global navigation.
- **Do not in V4:** add a second global row, or a menu of places (alternative C). Do not rebuild Build's
  result as a document yet; that is V5's subject and will be cheaper once document mode exists.
- **One caution.** Build becomes one of three primary places, and it is currently the least designer-like
  screen in the product ("PROVIDER", "CONTEXT", "scripted: deterministic, zero model calls", a shell
  command in the body copy). Promoting it without at least a wording and type pass would make the product's
  face worse. V4 should include that pass; the structural rebuild can follow in V5.

## 8. The V4–V6 recommendations, reviewed

The PR's sequence (V4 gallery, V5 document mode, V6 unified Sample and Agents) is sound and I would keep
it. Adjustments:

| PR recommendation | Assessment |
|---|---|
| V4: real inert thumbnails or "Not shown" | Agree. See section 9: thumbnails will expose the catalog gap. |
| V4: "From a block" inside New composition; New composition dialog | Agree. |
| V4: carry the Surfaces and Flows decision | Agree, and decide it now as in section 7 rather than carrying it open. |
| V5: resolves the 1024 px row | **Pull forward.** The shorter draft status fixes most of it now (C2). |
| V5: decide the duplicate Approve | **Pull forward** (C3). |
| V5: permanent selection line, stored panel widths, name as switcher | Agree; these belong to document mode. |
| V6: Sample, Agents and the local Publish panel on the same grid | Agree. |
| Before V4: moderated session with three to five designers | **Remove as a step** (C4). Deferred to the live pilot by the owner. Checkpoint reviews like this one stand in until then. |
| (missing) Build, Surfaces, Preview, Flows pages | Assign: wording and type pass in V4, structural move onto the stage in V5. |
| (missing) Design system pages | Assign to V6, or a short V7, as one tabbed destination in the workspace's voice. |

### Recommended execution sequence

1. **V4.0, opening commit:** conditions C1–C4. Small, no new surface area.
2. **V4, gallery and front door:** Projects page and Sample card in the workspace's voice; Compositions
   gallery with truthful thumbnails; New composition dialog; three-place bar; Build wording and type pass
   with its views reached from Build's toolbar.
3. **V5, document mode:** name as switcher; Layers and one Inspector tab set; selection line; panel widths;
   fixed Undo and Redo; Build's result opened on the same stage, with Surfaces as its list and Flow as its
   mode.
4. **V6, Sample and Agents:** Sample, Playground, Agents and the local connected Publish panel on the one
   grid; Design system as one tabbed destination.
5. **Live pilot:** external human evaluation happens here.

Each of V4, V5 and V6 should end at a checkpoint like this one, on the experimental build, with the default
build proven unchanged.

## 9. Catalog expansion and portability corrections

Both remain explicit in the roadmap at this head.

- `PLAN.md`, section 9, "Planning corrections", states both, and states that nothing is implemented.
- **Portability** (`d13a/PORTABILITY.md`, 18 lines changed): the unresolved promotion report is re-derived
  from its source block, not serialized; an imported report may keep a gate closed but can never open one.
- **Catalog** (`d13a/CATALOG.md`, 14 lines changed): do not ship native controls whose look implies their
  values are collected; decide input semantics (C5) before the controls become interactive, or draw them
  non-interactively until then.

One planning note. Neither correction has a slot in V4–V6, which is correct for portability. The catalog is
different: V2 made the artboard the most prominent thing in the product, and V4 will put thumbnails of it
on the gallery. Every shadcn/ui composition with a switch, checkbox or textarea will then show wireframe
placeholders in its thumbnail. I recommend taking the C5 decision before V4's thumbnails are judged, so the
gallery is not assessed on placeholder drawings.

## 10. Screens

All captured by me from my own build of the head.

| # | File | Shows |
|---|---|---|
| 01 | [01-projects-first-visit-1440.jpg](screens/01-projects-first-visit-1440.jpg) | Projects, fresh profile |
| 02 | [02-sample-at-rest-1440.jpg](screens/02-sample-at-rest-1440.jpg) | Sample workspace at rest |
| 03 | [03-sample-version-menu-1440.jpg](screens/03-sample-version-menu-1440.jpg) | Version menu |
| 04 | [04-shadcn-draft-checks-pass-1440.jpg](screens/04-shadcn-draft-checks-pass-1440.jpg) | Draft, checks pass, Inspector open |
| 05 | [05-status-opens-approval-1440.jpg](screens/05-status-opens-approval-1440.jpg) | Status opens the Approval section in Checks |
| 06 | [06-shadcn-approved-1440.jpg](screens/06-shadcn-approved-1440.jpg) | Approved version |
| 07 | [07-approved-version-menu-1440.jpg](screens/07-approved-version-menu-1440.jpg) | Approved version's menu |
| 08 | [08-withdraw-confirm-1440.jpg](screens/08-withdraw-confirm-1440.jpg) | Withdraw confirmation |
| 09 | [09-astryx-refused-1440.jpg](screens/09-astryx-refused-1440.jpg) | Astryx, refused |
| 10 | [10-astryx-what-fails-1440.jpg](screens/10-astryx-what-fails-1440.jpg) | Refused, "Show what fails" |
| 11 | [11-draft-1024-inspector-open.jpg](screens/11-draft-1024-inspector-open.jpg) | 1024 px with the Inspector open |
| 12 | [12-local-connected-1440.jpg](screens/12-local-connected-1440.jpg) | Local connected workspace |
| 13 | [13-local-publish-panel-1440.jpg](screens/13-local-publish-panel-1440.jpg) | Local Publish panel |
| 14 | [14-build-1440.jpg](screens/14-build-1440.jpg) | Build |
| 15 | [15-surfaces-1440.jpg](screens/15-surfaces-1440.jpg) | Surfaces |
| 16 | [16-flows-1440.jpg](screens/16-flows-1440.jpg) | Flows |
| 17 | [17-project-checks-1440.jpg](screens/17-project-checks-1440.jpg) | Design system: Checks |
| 18 | [18-sample-agents-1440.jpg](screens/18-sample-agents-1440.jpg) | Sample: Agents |
| 19 | [19-light-shadcn-draft-1440.jpg](screens/19-light-shadcn-draft-1440.jpg) | Light, draft, 1440 px |
| 20 | [20-light-shadcn-approved-1280.jpg](screens/20-light-shadcn-approved-1280.jpg) | Light, approved, 1280 px |
| 21 | [21-dark-shadcn-draft-1024.jpg](screens/21-dark-shadcn-draft-1024.jpg) | Dark, draft, 1024 px |
| 22 | [22-light-astryx-refused-820.jpg](screens/22-light-astryx-refused-820.jpg) | Light, refused, 820 px |
| 23 | [23-dark-sample-390.jpg](screens/23-dark-sample-390.jpg) | Dark, Sample, 390 px |
| 24 | [24-light-shadcn-draft-390.jpg](screens/24-light-shadcn-draft-390.jpg) | Light, draft, 390 px |
| 25 | [25-dark-astryx-refused-390.jpg](screens/25-dark-astryx-refused-390.jpg) | Dark, refused, 390 px |
| 26 | [26-local-connected-390.jpg](screens/26-local-connected-390.jpg) | Local connected, 390 px |
