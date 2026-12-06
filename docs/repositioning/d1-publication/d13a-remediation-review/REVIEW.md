# Final independent review: D1.3a remediation, and visual-direction critique

| | |
|---|---|
| Repository | `aestheticfunction/dspack-studio`, PR #166 |
| Reviewed head | `c53edeba2bf21a52c0cba26bcd655dcdf258352d` |
| Previously reviewed head | `986b290aba23d2fc742bd1837fee75bf4184074d` ([the first review](../d13a-review/REVIEW.md)) |
| Base | `c8039f6b6e12f531ade96b605b7d374f71b464c6` |
| Exact-head CI | Run [47610566476](https://github.com/aestheticfunction/dspack-studio/actions/runs/47610566476), `pull_request`: `test` and `protocol-p0` succeeded |
| Method | Performed directly in one session. I built the experimental and default artifacts at both heads, served them locally and drove them with one-shot browser scripts. No installations, additional models, subagents, councils or paid inference. No tracked file of the application was changed |

This report returns **two separate decisions**.

| | Decision |
|---|---|
| **A. D1.3a remediation** | **ACCEPT.** All six conditions are met at the reviewed head. The shared-package exception is necessary and narrow. Nothing blocks integration |
| **B. Visual direction** | **Direction B, incrementally, is the right direction.** V1 to V3 are ready for the owner's authorization **with the adjustments in section B6**. Three of them matter: the one-row bar collides with itself between 1360 and 1440 px with a long project name; the prototype's targets are 32 to 40 px against the plan's own 44 px rule; and the gallery prototype draws a normal thumbnail for a composition the real build refuses to show |

Nothing in part B is a correctness finding against D1.3a.

---

# Part A. D1.3a remediation

## A1. Disposition of the six conditions

Everything below was observed at `c53edeb` in an experimental artifact I built myself (exit 0), unless a row says
otherwise. "Old head" means the same steps in an artifact built from `986b290`.

| # | Condition | Disposition | What I observed |
|---|---|---|---|
| 1 | First draft and purpose selection | **Met** | No purpose is preselected in either design system. Creating without one is refused in place, with focus moved to the control. Purposes that cannot be completed are disabled and say why. The state's Purpose control applies the chosen value |
| 2 | Remove them | **Met** | In a real shadcn/ui promotion the repeated provider buttons inside the conditional branch are removed, the change is reported, and Undo restores the draft exactly. No page error |
| 3 | Promotion report | **Met** | Heading, count-and-kind summary and Promote are all in view at 1440 × 900, 1280 × 800 and 390 × 844. The full explanation is behind "What this means" |
| 4 | Truthful messages | **Met** | "The checks need to run again" clears when a check starts, and survives when an edit lands during a check. A project's approval no longer mentions the Playground |
| 5 | Editable shadcn/ui content | **Met** | Field label, description, alert text, select option and button label were each edited, drawn and kept after a reload. An option was added. Ids, bindings, actions and version identity are unchanged |
| 6 | Canvas contrast | **Met** | On a real composition with four kinds of wireframe control, the lowest wireframe text contrast is **6.37:1**, under dark and light workspace appearances alike. Native rendering is pixel-identical to the old head |

### Condition 1, in detail

- **Both design systems:** the purpose control opens on "Choose a purpose" with an empty value. Create without a
  purpose shows "Choose what its first screen is for.", moves focus to the control and creates nothing
  ([screen](screens/r01-c1-purpose-required-1440.jpg)).
- **shadcn/ui:** nine purposes can be chosen. Two sit in a group "Can't be completed here yet" and are disabled:
  "Destructive action — needs an alert dialog" and "Record collection — needs a table".
- **Astryx:** four can be chosen (Destructive action, Scheduling, Structured editing, Data collection). Two are
  disabled: "Record collection — needs a table" and "Transactional review — needs a list".
- **A valid purpose creates the expected draft.** shadcn/ui Structured input gave draft v1 with "checks pass". Astryx
  Data collection still gave "Not shown: it breaks a design rule" until its field and button exist, so the design
  rules are unchanged.
- **The state's Purpose control applies the value.** Changed by pointer and by keyboard, the value is applied and
  stored, the draft keeps its id, version and content, and the status reads "Now judged as preference settings. The
  checks need to run again." Changing back works, and both survive a reload.
- **Negative control at the old head:** the same change left the control and the stored draft at Structured input
  while the message claimed "Now judged as structured input." That is the late-read defect; it does not occur at the
  reviewed head.
- **A draft made dead by the old default is recoverable.** A shadcn/ui Destructive action draft created at the old
  head opens with "Needs an alert dialog, which can't be added here yet." Its current purpose stays selectable, it can
  be re-purposed to Structured input, and it then passes. It cannot be set back, which is correct.
- The owner's acceptance of explicit selection over a preselected default is reflected: nothing is preselected,
  including the new-state purpose in the States editor.

### Condition 2, in detail

Fresh project, scripted Build, accept, Compositions, From a block, Promote, then "Remove them":

- The `providers` repeat inside the footer's "Shown when" branch is removed (one repeat becomes none). The branch, the
  footer and the separator stay. Buttons go from three to two. Data, actions and examples are unchanged. The stored
  content after the change equals the content before minus exactly that repeat.
- Status: "Removed the part repeated for each item in "providers". Undo brings it back. The checks need to run again."
  ([screen](screens/r03-c2-remove-them-done-1440.jpg)).
- Undo restores the draft byte for byte. The sibling action "Remove that part" also works.
- On a draft that had been promoted **by the old head** and carried over, the action also works; its stored promotion
  record and the other drafts are untouched.
- No uncaught error, silent no-op or unreported change in any run. I did not stage the refusal path in the browser;
  the unit test "never throws: a part that is gone, or that other declarations depend on, says why" covers it and
  fails against the old code.

### Condition 3, in detail

- The report is **387 px tall** (765 px at the old head). At 1440 × 900 with two compositions above it, the heading
  sits at 396 to 441 px and Promote at 725 to 757 px ([screen](screens/r02-c3-promotion-report-1440.jpg)).
- Visible summary: "4 things to resolve before it can be approved." and "Not carried: 4 checks between fields".
- "What this means" opens by keyboard and holds the purpose sentence, the data mapping, "Nothing is mapped for you"
  and the full not-carried sentence.
- **The older walkthrough assertion.** `e2e/composer-promotion.spec.ts` now asserts the visible summary
  ("5 things to resolve"), opens the disclosure, and asserts the original explanatory text ("Nothing is mapped for
  you") inside it. Both the summary and the original content are still checked. The content assertion is
  `toContainText`, which does not require visibility; that is the same strength it had before the change.

### Condition 4, in detail

- "Added a separator. The checks need to run again." is gone 60 ms after a check starts and stays gone.
- An edit confirmed 88 ms after a check started kept its message, and the status read "changed since its last check"
  until the next check. The inspector's content-edit message and the promotion status behave the same way.
- A project's approval dialog now reads "It stays in this browser, for this project. Nothing is published, and no
  agent gets anything." ([screen](screens/r04-c4-approve-in-a-project-1440.jpg)). The Approval tab says "Where this
  approval goes: Nowhere". Approval remains recorded on the device only, and nothing implies publication. The Sample's
  wording is unchanged.

### Condition 5, in detail

On a leave-request draft (v3, with approved v1 and v2 behind it):

- Edited and drawn: a field label, a description, an alert title, a select option ("Daily" to "Annual leave"), a
  button label and a select's field label ([screen](screens/r05-c5-text-edited-1440.jpg)). All kept after a reload.
- Added an option ("Sick leave"). "Option" is offered only beside an existing option.
- Every id is identical before and after. Inputs, actions, data and examples are equal. The version number is
  unchanged. The approved-versions record and the device approvals in IndexedDB are identical.
- Approved v2 shows "This version is approved and cannot change. Create a draft to change what it shows." with no
  text control.
- An empty label is refused in words: "A label cannot be empty: a person needs to know what this is."
- **Not falsely advertised.** The select's placeholder node and trigger show "This element has nothing to set here."
  The README now says only a text field's value can be bound and sent, and names the placeholder limit.

### Condition 6, in detail

- Composition: leave-request v3, with a checkbox, a long text field, a switch and separators drawn as wireframes
  ([light workspace](screens/r06-c6-wireframes-light-workspace-1440.jpg),
  [dark workspace](screens/r07-c6-wireframes-dark-workspace-1440.jpg)).
- I measured every text node inside the canvas against its actual painted background: 29 nodes, 21 of them wireframe
  text. **Lowest wireframe ratio 6.37:1** (the 10 px kind tags). Lowest other text 4.83:1 (shadcn/ui's own
  description colour). Nothing is under 4.5:1. The figures are identical under the default dark, neutral light and
  neutral dark workspace appearances.
- axe colour-contrast on the canvas: 0 violations, 0 incomplete, 23 passes.
- So the reported 6.37:1 holds for rendered composition content, not only for workspace chrome.
- **Native rendering is unchanged.** Canvas content is pixel-identical between the old and reviewed heads for a native
  shadcn/ui card, a native Astryx card and the Sample's canvas.
- **Workspace appearance stays independent of the canvas.** shadcn/ui and Astryx canvases are pixel-identical between
  dark and light workspace appearances.

## A2. Shared-package scope exception

The remediation changes `packages/composer-core/src/compositions/promotion.ts` and its unit tests. I read the exact
diff.

| Question | Finding |
|---|---|
| Conditional branch part identity | `promotionPartKey` now walks a "Shown when" node's children under `.then` and `.else`, the same paths `template.ts` uses for Structure and removal. Before, it produced a key that removal could not resolve, which is the cause of condition 2's failure. The fix belongs where the key is made |
| The additive summary | `PromotionReport` gains `notCarriedSummary: string[]`, built from counts ("4 checks between fields", "2 other purposes"). Nothing existing is renamed, removed or reworded |
| Callers and consumers | One consumer outside tests: the experimental promotion panel. The report is computed on demand and is never stored |
| Stored promotion identity and provenance | The composition `promoteBlock` returns is unchanged, so the stored promotion record (composition, block, version, reference, source and expansion digest) is unaffected. A draft promoted by the old head opened, resolved and kept its record at the reviewed head |
| Existing promotion behaviour | The earlier Astryx part-key test still passes unchanged. shadcn/ui promotion now resolves where it threw |
| Authority, protocol and default build | The authority imports none of the promotion functions, and the string "promot" does not occur in `apps/authority/src`. `protocol-p0` is green with "baseline unchanged". All 18 script chunks of the default artifact are **byte-identical** between the two heads |

**Assessment: necessary and appropriately narrow.** Fixing the key in the workspace instead would have left two
definitions of a part's identity. I agree with the owner's provisional acceptance. This is not a precedent for further
shared-package work.

## A3. Targeted regression and CI

**Failing-first evidence, checked.**

- **Units, reproduced.** I put the eight implementation files back to `986b290`, kept the new tests and ran them:
  workspace 9 failed and 17 passed; composer-core 2 failed and 7 passed. That is **11 of the 12 new unit tests
  failing**, as reported. The twelfth, "an approved version's text cannot be edited", passes at both heads: it
  protects a rule that already held. At the reviewed head all 35 pass. The files were restored and the tree was clean.
- **Browser, not re-run.** The committed record shows six of six failing at the old head, and each first failure
  matches a defect I observed there in the first review.
- **The distinction asked for is preserved.** The combined conditions 2 and 3 browser test fails first on the report
  layout at the old head (heading not in the viewport, line 612). It does **not** independently reach the removal
  failure there. The removal failure at the old head is shown by the two unit tests and by my own observation of the
  uncaught error in the first review.

**CI totals, read from the exact-head log.**

| Suite | Result |
|---|---|
| Composer units | 1025 passed (64 files) |
| composer-core | 939 passed (48 files) |
| Authority | 418 passed, 3 skipped |
| Runner / agent | 35 / 59 passed |
| Experimental browser | 425 passed, 3 skipped |
| Default browser | 106 passed, 4 skipped |
| Smoke / agent suite / local runner | 50 / 82 / 56 passed |
| Independent agent | 190 of 190 |
| Default artifact isolation | "30 files clean of 89 markers" |
| Experimental deploy check | `out-local` carries all 4 runner markers; `out-experimental` carries none |
| `protocol-p0` | Conformance and interoperability pass; baseline unchanged |

**Changed-file scope.** Outside documentation the change touches nine workspace files (two of them tests), two
browser specs and the two composer-core files. Authority, runner, agent, web, `apps/composer/app`, scripts, contracts,
renderers, the A2UI packages and `.github` have an empty diff.

**Local-test overlap and the `apps/agent` timing observation.** Accepted as documented: the exact-head CI is green and
the focused tests pass in isolation. I did not alter those tests or their limits, and did not re-run the historical
suite or the mutation catalogue.

## A4. Observations that do not block

None of these is a condition. Each is small and can ride with later work.

1. **One insert hint still overstates.** The shadcn/ui Checkbox hint reads "An option a person ticks, saved with the
   form." It predates the remediation and nothing sends a checkbox's value. The revised catalog already sets the rule
   that fixes it (section B7).
2. **The action note names the button by its id.** After the label became "Request leave", the note still read "Send
   request would send nothing else."
3. **A select still shows raw "Value" and "Default value" properties** with "Add a field" (N9 in the first review).
4. **The canvas shows "Select…" while Structure lists an undrawn "Choose one" node.** The inspector says honestly that
   it has nothing to set.
5. **Purpose hints quote the contract's sentences** ("The requested UI collects structured values…"), which were
   written for agents. They are accurate; they are not yet a designer's words.

## A5. Decision A

**ACCEPT** at `c53edeba2bf21a52c0cba26bcd655dcdf258352d`. All six conditions are met, the scope exception is sound,
and the previously closed criteria (project identity, persistence, legacy preservation, synthetic authority isolation)
were not reopened and are not disturbed by this diff.

---

# Part B. Visual direction

This is a planning critique. I opened both HTML prototypes at 1440, 1280, 1024, 820, 390 and 320 px and compared them
with the application built at the reviewed head. I used the pinned gstack design-review and plan-design-review
definitions, with pstack's experience-first and subtract-before-you-add. A green test suite says nothing about how
the product looks, and none of the ratings below rests on one.

## B1. The evidence, checked

**Current application (measured by me, long project name "Northwind Benefits Enrollment — Employee Self-Service").**

| Width | Header on Compositions | Artboard top | Sideways overflow |
|---|---|---|---|
| 1440 | 173 px, four rows of links | 290 in the proposal; 378 in my session | 0 |
| 1280 | 173 px | 290; 378 | 0 |
| 1024 | 211 px | 328; 492 | 0 |
| 820 | **401 px**, one link per row | **659** of 1180 | **70 px** |
| 390 | 265 px | 568 of 844 | 0 |

- The header heights and the 70 px overflow reproduce exactly ([1440](screens/v01-current-editor-1440.jpg),
  [820](screens/v02-current-editor-820.jpg)).
- My artboard figures at 1024 and wider are higher than the proposal's because my session still showed the "Opened …"
  notice and the toolbar had wrapped. The proposal's figures are the better case, so its argument is not inflated.
- Two things the proposal does not say. **The header changes height between destinations**: 97 px on Build and 173 px
  on Compositions at 1440. And the navigation links are **34 px tall**, under the 44 px the plan requires of the
  replacement.

**Static prototypes (measured by me from the HTML).** These are pictures of a design, with hand-copied canvas content.
They prove layout arithmetic, not behaviour.

| Width | A: bar / artboard top | B gallery: bar | B document: bar / artboard top | Overflow |
|---|---|---|---|---|
| 1440 | 56 / 182 | 56 | 56 / 130 | 0 |
| 1280 | 95 / 221 | 95 | 93 / 167 | 0 |
| 1024 | 95 / 250 | 95 | 93 / 167 | 0 |
| 820 | 95 / 250 | 95 | 93 / 155 | 0 |
| 390 | 95 / 298 | 95 | 129 / 191 | 0 |

These match the proposal. The committed prototype screenshots match what the HTML renders.

**Content inventory.** My recount agrees: 100 texts, of which 12 are labels and 88 are persistent sentences; 49
Essential, 15 Contextual, 6 Technical, 18 Redundant. The 818 words proposed for movement or removal are the
Contextual, Technical and Redundant classes together (284 + 211 + 323). The classification is careful and I agree
with most of it. Three rows need care, and all three are about a limit losing its place before its new place exists.

| Row | Text | Concern |
|---|---|---|
| 24 | "Kept in this browser… Export does not include compositions… vocabulary changes made in Catalog or Governance do not apply" | Classed Redundant and split between an Export dialog and Catalog and Governance. Export downloads directly today; there is no dialog. The sentence can only go when its destination ships **in the same change** |
| 52 | "This element shows content only…" | Removed on the grounds that absence of controls says it. That is weak for wireframe controls that look like inputs. Keep it for those until the catalog's input rule lands |
| 61 | Why only some surfaces are offered | Removing it leaves a short list with no reason. Prefer showing the others disabled with the reason on them, which is an interaction fix, not more prose |

The reduction is right in principle. The test for each removed sentence should be "where does a person now learn
this, at the moment it matters", answered by an element on the screen and not by a new paragraph.

## B2. Independent assessment of the current build, A and B

Ratings are mine, 0 to 10, at 1440 px unless noted. The prototype columns rate static pictures.

| Dimension | Now | A, one bar | B, gallery and document | Why |
|---|---|---|---|---|
| First impression | 3 | 6 | 8 | Now: a wall of uppercase links and a notice before any work. A: tidy. B: the work is the first thing seen |
| Visual hierarchy | 3 | 6 | 8 | B's document has one title, one status, one primary action. A keeps three rows of chrome in the left panel |
| Overall cohesion | 4 | 7 | 7 | Both share one grid and one bar. B has two bar types to keep consistent |
| Navigation readability | 2 | 6 | 6 | Same bar in both. In B's document the project's destinations are one step away |
| Content density | 3 | 6 | 7 | B's gallery is sparse with two items; that is honest, not a fault |
| Canvas prominence | 3 | 6 | 8 | Artboard starts at 290+ now, 182 in A, 130 in B |
| Type, spacing, alignment | 4 | 6 | 7 | The move from uppercase monospace to sentence-case sans does most of the work. Some chrome text is 11 px |
| Workspace versus canvas theme | 5 | 7 | 8 | The stage, the artboard edge and the line "shadcn/ui · light · A2UI 0.9.1" make the boundary visible |
| Reads as a creative tool | 3 | 6 | 8 | B looks like a product for making screens. Now it looks like a console |

- **A** ([screen](screens/v03-prototype-a-one-bar-1440.jpg)) is a competent consolidation. It fixes the header and
  leaves the editor's structure as it is. It would be a clear improvement and a modest one.
- **B** ([gallery](screens/v04-prototype-b-gallery-1440.jpg), [document](screens/v05-prototype-b-document-1440.jpg))
  changes what the page is about. In the document the composition's name is the page title, the status sits beside it,
  Approve is the single filled button, and the artboard sits on a stage. It holds at
  [820](screens/v06-prototype-b-document-820.jpg) and [390](screens/v07-prototype-b-document-390.jpg), where today's
  build fails.
- **Defects visible in B's pictures.** The selected-element tag ("Field label") overlaps the select above it at every
  width I viewed. The Layers row "Select · Daily, Weekly, Monthly" runs into the panel edge with no ellipsis. At 390 px the project
  name is absent from the document altogether.

**B is the stronger direction, and I recommend it.** The owner's preference is well founded.

## B3. Navigation

The 401 px tablet header and the 70 px overflow are removed by both directions. The harder question is whether a
scrolling row of destinations fixes the information architecture or only makes it fit.

**What the proposal actually does with twelve items.** It is better than "twelve in a scrolling row":

| Level in the brief | Proposal | Assessment |
|---|---|---|
| Project identity | Breadcrumb: Projects / project chip with its design system | Right. It is the one thing that was missing a place |
| Primary creative destinations | Build, Compositions, Preview, Surfaces, Flows in the row | Five peers of equal weight; see below |
| Design-system management | Catalog, Governance, Checks after a divider | Right grouping, weakly marked |
| Contextual composition tools | The document bar (B) | Right, and it is why B needs no extra level |
| Secondary project actions | Export and Settings as utilities | Right. Settings is the application's, not the project's; keep them visually apart |

So the row holds **eight** destinations, not twelve. Projects became the breadcrumb root, Sample left the bar
(decision 3) and two became utilities. That is real subtraction, and it adds no new level.

**Where it falls short.**

1. **The one-row bar collides with itself.** With the long project name, the last destination overlaps the utilities
   by 40 px at 1360, 36 px at 1366 and 18 px at 1400, and clears by 4 px at 1440. "Checks" prints over "Export"
   ([screen](screens/v09-prototype-bar-1366-long-name-overlap.jpg)). 1366 px is among the commonest laptop widths.
   With a short name it fits. The switch to two rows must follow whether the content fits, not a fixed 1360 px.
2. **The scroll hides without telling.** All eight fit from 820 to 1359 px, so the row only scrolls on phones. At
   390 px three of eight are off-screen, and at 320 px five are. The scrollbar is hidden, the fade is on the right
   only and never goes away, a current destination late in the row is not brought into view on load
   ([screen](screens/v10-prototype-bar-390-current-destination-hidden.jpg)), and "Checks" stays clipped even when it
   has keyboard focus. Each is fixable; none is fixed in the prototype.
3. **Targets and text are under the plan's own rule.** Export and Settings are 38 × 36, the project chip is 36 tall,
   document tools 38 × 36, Approve 36 tall, the version control 32, inspector tabs 40, the example-data control 32.
   The design-system badge and the binding glyph are 11 px. The plan's V1 test says 44 px. The prototype should not be
   read as meeting it.
4. **At 700 px and below the "Projects" crumb disappears.** The only route back to the project list is the logo, whose
   accessible name is "Composer". The "This device" marker also leaves the bar, so the gallery on a phone
   ([screen](screens/v08-prototype-b-gallery-390.jpg)) no longer says where the work is kept.
5. **Eight same-weight peers is still the underlying problem.** Build, Surfaces, Flows and Preview are one creative
   line (generate, accept, arrange, look). Compositions is a second one. The bar presents them as five unrelated
   places. I do not recommend a new menu level to fix this, and the brief rules one out. I recommend the checkpoint
   after V3 ask one question: whether Surfaces and Flows are places, or views of what Build produced. That is where
   the count comes down honestly.

**Recommendation.** Keep the single row for V1; it is the smallest change that removes today's failure. Make
points 1 to 4 acceptance criteria (section B6). Do not add a hierarchy level.

## B4. Direction B

**Does a gallery improve discovery?** Yes. Today a composition is a text card in a 264 px side list, with a paragraph
of description. A picture, a name, a purpose and one status line is how a designer recognizes their own screens. It
also gives "Compositions" a landing page, which it lacks.

**Are real thumbnails useful?** Yes, on three conditions the plan mostly states: drawn by the real pipeline, inert,
and never out of step with the canvas.

**The prototype breaks its own rule.** The card "Account access · Draft · 4 things to resolve" shows a normal drawn
sign-in form ([screen](screens/v04-prototype-b-gallery-1440.jpg)). In the real build that promoted draft is "Not
shown: a button sends an action that is not declared". A reader of the prototype would expect exactly the obsolete
successful preview the owner has ruled out. V4's test already says a refused composition shows "Not shown"; the
picture should be corrected before it is used to brief the work.

**Does opening a composition focus the work?** Yes. This is B's best property, and the document bar is what earns it.

**Does switching become cumbersome?** Somewhat. Today the list sits beside the canvas and switching is one click. In B
it is back to the gallery, find the card, open it, and the panels' state is lost on the way. For a project with four
or five related screens that is a real cost. **The simplest fix adds no level:** make the composition's name in the
document bar the switcher (a menu of siblings, each with its status). The breadcrumb's last segment is already there.

**A simpler coherent alternative, considered.** Keep A's editor and make the gallery the Compositions landing page,
with no separate document bar. It delivers discovery and thumbnails at lower cost, and it is exactly where the plan
stands after V4. It gives up the focused document, which is what makes B read as a creative tool. I would not choose
it, and it is a sound stopping point if V5 disappoints.

**Where From a block belongs.** In the prototype it is a gallery section whose card looks like a composition card and
puts an action ("Make a composition from it") where the others put a status. A block is not a composition. It is a
way to start one. It belongs **inside New composition**, as a second way to begin beside a blank one, with the
promotion report shown there. If the gallery also announces accepted blocks, it should be a compact row that cannot
be mistaken for a card. Condition 3's result must be kept wherever the report lands: heading, summary and Promote in
view at 390 px.

**How each state should appear in the gallery.**

| State | Card |
|---|---|
| No compositions | No empty grid. One sentence and the primary action, with From a block beside it if a block is accepted |
| Refused by a design rule | The thumbnail area says "Not shown" and the rule's reason. Never a picture |
| Draft | The drawn draft, with "Draft · checks pass", "Draft · changed since its last check" or "Draft · not checked" |
| Approved | "Approved · v2 · this device". If a newer draft exists, both are named, and the picture is labelled with the version it shows |
| Unresolved promotion | "Draft · 4 things to resolve", and "Not shown" whenever the canvas would say so |

**Sample, Playground and Agents.** The Sample is not an ordinary project: it alone is connected to the Playground and
Agents, and approvals there have consequences a project's do not (condition 4 exists because of that difference).
Inside Projects it needs its own section and label, apart from user projects and from the existing read-only
examples. Its bar should carry Playground and Agents as destinations that appear nowhere else. The prototypes show no
Sample bar and no Projects page; V1 changes the bar for all three contexts, so V1 must draw all three.

## B5. The owner's seven provisional decisions

| # | Decision | Assessment | Adjustment |
|---|---|---|---|
| 1 | Direction B, incrementally | **Agree** | Add sibling switching to V5's scope, and correct the gallery prototype's refused card before V4 is briefed |
| 2 | Default adoption only after experimental visual acceptance | **Agree** | The proposal's own wording is looser ("after V1 has been reviewed"). Use the owner's. The default build has fewer destinations and needs its own five-width check and a clean default-artifact check when it adopts the bar |
| 3 | Sample inside Projects, explicitly identified | **Agree** | V1 already assumes it: its row has no Sample. Either V1 includes the Sample's new entry and bar, or V1 keeps Sample reachable until V6. It must not vanish in between |
| 4 | Approval content moved to contextual approval and version controls, nothing lost | **Agree** | Write the ledger first: each statement on today's Approval tab, its new place, and a test. An approved version's standing must be readable at rest, without opening a dialog. A version menu with rich content is a new control with focus handling, so size V3 for it |
| 5 | Designer-facing wireframe words as separate package work | **Agree** | It changes a shared package and what wireframes draw everywhere. It needs its own scope authorization and its own check on the default artifact |
| 6 | Real, inert, on-demand thumbnails | **Agree** | "Truthful" needs a definition in the test: the thumbnail shows what the canvas would show for that version now, or "Not shown". Nothing is cached across sessions. No focusable descendants, hidden from assistive technology, with the card named by its text |
| 7 | Sticky bars only where they do not obscure content or focus | **Agree** | The proposal's rule is window height over 600 px. Add a share rule: sticky chrome takes at most a fifth of the viewport's height, otherwise static. The document bar is 129 px at 390 and 161 px at 320. Set scroll padding to the bar's height so focus is never under it |

## B6. Recommended adjustments to V1 to V3

Only changes that materially improve the product. Each is phrased as an acceptance criterion, since the plan is
already test-first.

**V1, one app bar.**

1. **No two bar items overlap** from 320 to 1920 px, with the long-name and a short-name fixture, tested at 1360,
   1366 and 1400 as well as the five standard widths. The one-row layout applies when the content fits.
2. **The row behaves when it scrolls:** the current destination is in view on load; a focused destination is fully in
   view; an edge fades only when more lies beyond it, on either side.
3. **Targets are 44 px and chrome text is at least 12 px**, named for each control: destinations, project chip,
   utilities. The prototype's 36 to 38 px is not the specification.
4. **The bar is drawn and tested in three contexts:** no project, a project, and the Sample.
5. **The route to Projects and the device-local marker survive at 390 px.**
6. **The bar is the same height on every destination** at a given width.

**V2, stage, artboard, one status, subtraction.**

1. **Move before remove.** A sentence leaves only in the change that ships its destination. Rows 24, 52 and 61 are the
   test cases.
2. **"Each limit present exactly once per screen" is asserted at 390 px as well as 1440.**
3. **The selection tag never covers neighbouring content.**
4. **New chrome text on the stage meets 4.5:1 in every workspace appearance**, measured on the rendered page as
   condition 6 was.

**V3, one toolbar row, Layers, Inspector tabs.**

1. **The approval ledger** of decision 4, with each statement asserted in its new place.
2. **Artboard-top criteria at 820 and 390**, not only "≤ 190 px at 1440". Tablet is where today's build fails; the
   prototype reaches 155 and 191.
3. **The single status keeps every state it replaces**, including "changed since its last check" from condition 4.
4. **From a block does not move in V3.** It moves with the gallery, so condition 3's layout test keeps its meaning
   until then.

V4 to V6 stay behind the owner's checkpoint. Nothing here widens V1 to V3 into them.

## B7. Catalog and portability

Both corrected records are sound for planning. The five distinctions are kept apart:

| Distinction | Where the records hold it |
|---|---|
| Native appearance | Group A is split. A1 (Label, Separator) is renderer-only. A2 is "drawn" only |
| Meaningful interaction | Assessed per name. "Native appearance must not imply input" is stated as a rule |
| Data binding and action payloads | A2c and decision C5: input kinds, emission and payloads are their own design, outside any renderer group. The same split is applied to Astryx tranche 1 |
| Device-local authoring | The insert-list table says how each element is drawn and that only a text field's value is bound and sent |
| Authority support | "Drawn by shadcn/ui" never reads as supported by an authority; support stays Astryx only until a governed transition |

Portability keeps *finalized* (immutable content) apart from *approved* (a device decision), never says "verified",
refuses by name, never renumbers and keeps promotion gates closed by default. Those are the right rules.

Three adjustments, for planning only:

1. **A2 before C5 leans on a sentence.** A native checkbox that can be ticked and is then ignored would be explained
   by "what is entered is not sent". The record itself says that is worse than a wireframe. Either decide C5 before A2
   ships, or draw A2's controls in a fixed, non-interactive state until their values are collected.
2. **Today's Checkbox and Switch insert hints already contradict the rule** (observation 1 in A4). Correct them when
   A2 is taken up.
3. **One factual slip in the portability record.** It says the `unresolved` report is "the report the device keeps
   today in its `promotions` record". The record keeps the block, version, reference and source digest; the report is
   re-derived from the block each time. Exporting it would therefore be a **new** serialized record, and the import
   rule should say that a travelling report can keep a gate closed but can never open one.

No implementation of either record is authorized, and none was attempted.

## B8. Decision B

- **Recommended direction: B, gallery and document, delivered in the plan's order**, with the owner's checkpoint
  after V3 and Direction A complete at that point.
- **Material information-architecture concerns:** the one-row bar's collision between 1360 and 1440 px; the scroll
  row's hidden destinations on phones; eight same-weight peers, to be examined at the checkpoint without adding a
  level; composition switching in document mode; From a block presented as if it were a composition; the Sample's
  identity inside Projects.
- **Readiness:** V1 to V3 are **ready for the owner's visual implementation authorization, with the B6 adjustments
  written into their acceptance criteria.** None of the adjustments changes the plan's shape or size class, except
  that V3 should be sized for a real version menu.
- **No visual implementation was performed or is implied by this review.**

---

## What was not done

- No tracked application file was modified. Temporary restorations for the failing-first check were reverted, and the
  tree was verified clean.
- No merge, deployment, authority change, visual implementation, catalog expansion, portability implementation, live
  inference or participant recruitment.
- The browser failing-first run and the full historical suite were not repeated, as instructed.
- The refusal path of "Remove them" was verified by its unit test, not staged in the browser.
- The prototypes are static pages. Ratings of them are ratings of pictures; behaviour remains to be proved in V1 to
  V3.
