# D1.3a creative workspace: independent designer-first review

| | |
|---|---|
| Pull request | #166, `aestheticfunction/dspack-studio` |
| Reviewed head | `986b290aba23d2fc742bd1837fee75bf4184074d` |
| Base | `c8039f6b6e12f531ade96b605b7d374f71b464c6` |
| Exact-head CI | run 47582799292 (`pull_request`, success, head equals the reviewed head) |
| Decision | **ACCEPT WITH CONDITIONS** (section 15) |

The review was done directly in one session. Nothing was installed, no hooks, telemetry, extra models, subagents or
paid inference were used, and no tracked file was changed. The gstack and pstack methods named in the brief were
applied as review lenses only.

**How to read the evidence.** "Observed" means I saw it in the three artifacts built from the reviewed head (default,
deployable experimental, local-only), driven by scripted Chromium with persistent browser profiles. "Judgment" marks
a design opinion. Nothing here is human usability evidence: no person other than the reviewer used the product, and
no screen reader was used (keyboard, focus and axe only).

---

## 1. Executive creative-authoring assessment

**The central question.** Can a designer create an original interactive experience using the project's design
system, retain it, and return to it without relying on predefined sample compositions?

**Answer: yes in both design systems, with one trap at the first step and a clear difference in depth between them.**

- **Astryx: yes, fully.** I built "Delivery slot" from an empty project: selectable cards, a typed and labelled
  field, and a button whose action carries what was typed. Text stays editable after insertion. It was approved on
  the device and was there after a reload.
- **shadcn/ui: yes, as a first draft.** I built "Leave request": two native text fields, a wireframe checkbox and
  long text field, an alert and a footer button. It passes its checks, was approved on the device and survived a
  reload. Three limits make it shallower than the Astryx result: text typed at insertion cannot be changed
  afterwards, a Select always has the options Daily, Weekly and Monthly, and the button "would send nothing else"
  because shadcn fields are not typed inputs.
- **The trap.** New composition preselects Destructive action in both design systems. In shadcn/ui the resulting
  draft is refused, is not drawn, and cannot be completed: the rule asks for an alert dialog that the insert list
  does not offer, and the state's Purpose control does not apply a change. The only way out is to discard the draft
  and start again. This is finding O1, and it is more serious than the PR's own record says.

**What is strong.** Project identity, isolation, legacy preservation and synthetic authority isolation all held
under direct attack (sections 5, 6 and 9). The insert list is the best part of the authoring experience: it says
what can be added, what cannot and why, and whether each component is drawn natively or as a wireframe. Checks run
only on request and take about 40 ms, so they do not interrupt editing.

**What must change before integration.** Six narrow corrections, all inside the Composer's experimental workspace
code (section 12). None touches the authority, the runner, a shared package, storage layout or the accepted
architecture.

---

## 2. Exact reviewed head

- Head `986b290aba23d2fc742bd1837fee75bf4184074d`, base `c8039f6b6e12f531ade96b605b7d374f71b464c6`. The three
  artifacts were built from this head with exit status 0, and a base experimental artifact was built from the base
  for the legacy test.
- CI run 47582799292: jobs `test` and `protocol-p0` succeeded; `production-hosted-ai-off` was skipped, as designed
  for a pull request.
- The protected paths (authority, runner, shared packages, protocol baselines) have an empty diff between base and
  head.

---

## 3. Original-composition walkthroughs

Both walkthroughs started in a fresh browser profile with no stored state and no instructions beyond what the
screen says.

### 3.1 shadcn/ui: "Team leave" project, "Leave request" composition

| Step | Observed |
|---|---|
| Find where to start | Compositions sits beside Build in the project's navigation. The empty state says what a composition is, and a scope note says compositions are kept in this browser for this project |
| New composition, accepting the default | Purpose is preselected as **Destructive action** ([screen 01](screens/01-shadcn-new-composition-default-purpose-1440.jpg)). The draft opens "Not shown: it breaks a design rule", with the AlertDialog rationale ([screen 02](screens/02-shadcn-first-draft-refused-1440.jpg)) |
| Follow the advice | "Add what the rule asks for in Structure" cannot be followed: no alert dialog is in the shadcn/ui insert list |
| Change the purpose | The state's Purpose control returns to Destructive action after every choice, by mouse, keyboard or typing ([screen 03](screens/03-shadcn-purpose-control-reverts-1440.jpg)). In earlier runs the message read "Now judged as destructive action" after I chose Structured input |
| Recover | Discard draft, then New composition again with **Structured input**. The blank card is drawn, passes, and "can be approved" |
| Add fields | The insert popover lists "Can be added here" and "Cannot go here" with reasons, and says "Drawn by shadcn/ui" or "Drawn as a wireframe" for each ([screen 04](screens/04-shadcn-insert-list-1440.jpg)) |
| Edit what was added | For the card description, field labels, alert text and select items the inspector says "This element has nothing to set here" ([screen 05](screens/05-shadcn-form-text-cannot-be-edited-1440.jpg)). The only way to change the words is to remove the element and add it again |
| Interact on the canvas | I typed into First day and pressed Send request. The note read "Preview only, not run. Send request would send nothing else." ([screen 06](screens/06-shadcn-form-action-sends-nothing-typed-1440.jpg)) |
| Check and approve | Checks pass. The Approval tab says "Where this approval goes: Nowhere". The confirmation dialog, however, says the approval "lets the Playground use v1", and a project has no Playground |
| Return | After a reload the project reopened on Compositions with the approved v1. A later draft v2 and a second composition with the same name (stored as `leave-request-2`) were kept separately |

**Technical knowledge a designer would need here, and should not:**

1. That the purpose decides which rule the draft is judged by, and that the first purpose in the list is the one
   least likely to produce a drawable first draft.
2. That text typed in the insert form is final in shadcn/ui.
3. Raw property names in the inspector (Class name, As child, Dir, Type).
4. That a shadcn/ui field is not a typed input, so nothing typed is carried by an action.

### 3.2 Astryx: "Grocery delivery" project, "Delivery slot" composition

| Step | Observed |
|---|---|
| New composition, accepting the default | Destructive action again; the draft is refused. Here it is recoverable: a confirmation dialog can be inserted. Its title was drawn as "Cancel this delivery??" (a doubled question mark) |
| New composition with Scheduling | The blank card is drawn and passes |
| Add content | Two selectable cards, a field and a button. Text stays editable in the inspector after insertion |
| Declare a typed field | Name, kind, required and private can be set. The button's action then carries it |
| Interact on the canvas | "Preview only, not run. “Confirm slot” would send notes for the driver Leave with the porter." ([screen 07](screens/07-astryx-delivery-slot-approved-action-1440.jpg)) |
| A safeguard the design system refuses | Marking the step consequential was refused with a plain reason |
| Check, approve, return | Approved on this device for A2UI 0.9.1; A2UI 1.0 reads "Not approved" separately. After a reload the project reopened on Compositions |

**Technical knowledge a designer would need here, and should not:**

1. The same purpose knowledge as in shadcn/ui.
2. Data fields cannot be declared in the workspace: a new composition has only `title`. Adding a field to the
   example as JSON was accepted and then made the example fail until I removed it.
3. A selectable card "goes in a list", and no list can be inserted.

### 3.3 What a blank first draft does, by purpose

Observed by creating one draft per purpose in each design system.

| Design system | Blank draft passes | Refused, and can be completed | Refused, and cannot be completed from the insert list |
|---|---|---|---|
| shadcn/ui (11 purposes) | 9, including Structured input | none | Destructive action, Record collection |
| Astryx (6 purposes) | Scheduling, Structured editing | Destructive action, Data collection (needs a field and a button; the canvas says "Not shown" until both exist) | Record collection, Transactional review |

---

## 4. AC47 to AC60

| AC | Disposition | Basis (observed unless marked) |
|---|---|---|
| AC47 One workspace, one navigation | **Met** | Compositions is a project destination; chip and Export stay visible; Sample is reached as Sample; the design-system destinations follow a divider; no navigation layer was added |
| AC48 Stable project identity | **Met** | Records are keyed by UUID. Rename and reload changed nothing in a project's records |
| AC49 Isolation | **Met** | Three projects with the same name and the same composition id; nine switches and Sample visits changed only the global `context` and `view` records |
| AC50 Legacy preserved by rule | **Met** | Section 6: byte-identical through first load, project writes, rename, duplicate, delete and an interrupted delete |
| AC51 New composition | **Met as written; condition 1** | The draft is created, checked and survives a reload, and an incomplete draft says what it lacks. For two purposes per design system what it lacks cannot be added, and the default purpose is one of them in shadcn/ui |
| AC52 Catalog truth | **Met; condition 6** | Only the project's own valid components are offered, with the canvas registry's native or wireframe standing. On the white shadcn/ui canvas the wireframe's own label is close to invisible |
| AC53 A composition that works | **Met** | Both forms built from scratch (section 3). The shadcn/ui action honestly sends nothing typed |
| AC54 Build to composition | **Met; conditions 2 and 3** | Section 7. One offered resolution fails without a message |
| AC55 Exact version identity | **Met** | Approve, withdraw and restore bind the content hash in the project's own database; tampered approved content reads "not approved"; races wrote only to their own project |
| AC56 Device approval stays on the device | **Met, with one wording exception; condition 4** | No Send for review, Publish, Agents, Playground or connection appears in a project. The approval dialog's sentence mentions the Playground |
| AC57 Synthetic authority isolation | **Met** | Section 9. Switching away from the Sample during an unresolved connected operation was not exercised |
| AC58 Lifecycle | **Met** | Delete states the count and removes keys and database; duplicate says compositions stay with the original; Example, imported and repository projects each say why Compositions is unavailable |
| AC59 Default and local-only artifacts | **Met** | Section 11 |
| AC60 Responsive and accessible | **Met at the four stated widths; condition 6 and refinements** | Section 10. 820 px is outside AC60 and is poor |

---

## 5. Project identity and persistence

All observed in the experimental artifact.

- **Keys.** The Sample keeps the unscoped `composer.experimental.workspace.<kind>` records and the
  `composer.experimental.workspace` database. A project uses
  `composer.experimental.workspace.project.<uuid>.<kind>` and its own database
  `composer.experimental.workspace.project.<uuid>`.
- **Same names, same ids.** Three projects named "Alpha" (two shadcn/ui, one Astryx), each with a composition whose
  id is `checkout`, kept distinct content hashes and separate databases ([screen 12](screens/12-projects-same-name-1440.jpg)).
- **Rename, reload, duplicate, delete.** Rename and reload changed no project record. Duplicate creates a new UUID
  with no compositions and says so. Delete states the count ([screen 13](screens/13-delete-states-compositions-1440.jpg)),
  removes the project's keys and database, and leaves the others intact.
- **Projects that cannot hold compositions.** An Example, an imported project and a simulated repository project
  each show a reason. An imported project gets a new UUID and `source.kind: "imported"`; the export contains no
  composition content. D1.3a supports the two packaged design systems only, and says so.
- **Races.** Under six-times CPU throttling, switching project during a check wrote nothing to either project, and
  switching during an approval wrote only to the project that was approved.
- **Approval identity.** Withdraw and restore are bound to the content hash in the project's database. Content
  altered under an approved version reads as not approved.
- **Catalog and Governance edits (section 4 of the brief).** A Governance intent added to a project appears in
  Governance and in Build, and does not appear among New composition's purposes. The scope note under the list says
  compositions are "checked and drawn with shadcn/ui as packaged: vocabulary changes made in Catalog or Governance
  do not apply to them".
- **Malformed and newer records in a project.** A malformed drafts record shows a notice and is copied once to
  `<key>.preserved` in the project's own scope before it is replaced. A record from a newer version is never
  overwritten.
- **Accepted limitation.** Two tabs on one project: the last whole-record write wins. This is documented and
  accepted for this increment; I propose no change.

**One observation, not a defect of the model.** Deleting a project that was opened in the same tab leaves its
database deletion pending until the tab reloads or closes, because the workspace still holds a connection to it.
The localStorage keys go immediately and the state is consistent after a restart, including when I killed the
browser during a delete.

---

## 6. Legacy-work preservation

**Method.** I built the base (`c8039f6`, D1.2) experimental artifact and created real state in it: a draft v5 with a
marker and an extra example, a version approved on the device and then withdrawn, a second approved version, and a
block promotion. I recorded every localStorage value and the whole Sample database, then served the D1.3a artifact
on the same origin and compared after each step.

| Step in the D1.3a build | Legacy localStorage keys identical | Sample database identical | Other change |
|---|---|---|---|
| First load | 8 of 8 | yes | new global `context` record only |
| Create a project, author and approve in it | 8 of 8 | yes | project-scoped keys and database only |
| Rename and duplicate the project | 8 of 8 | yes | global `view` only |
| Delete the project | 8 of 8 | yes | project keys and database removed |
| Kill the browser during a delete, restart | 8 of 8 | yes | state consistent |
| Open the Sample and view each legacy composition | 8 of 8 | yes | none |

The Sample showed every legacy item with its correct standing: the draft with its marker, the withdrawn approval as
withdrawn, the approved version as approved, and the promotion with its source
([screen 14](screens/14-sample-legacy-work-in-place-1440.jpg)). The rule "every legacy unscoped record belongs to the
Sample and remains in its original storage" holds. Nothing was migrated, renamed, renumbered, merged or dropped.

---

## 7. Build-to-composition

Observed in a shadcn/ui project with a scripted Build that produced an accepted "auth-form" surface.

**What works.**

- "From a block you accepted in Build" lists the project's own accepted surface and nothing else
  ([screen 08](screens/08-from-a-block-offered-1440.jpg)).
- The promoted draft is a draft. It is not approved, it opens as "not checked", and it is blocked from approval with
  "Not ready to approve: 4 things from the block to resolve" ([screen 10](screens/10-promoted-draft-unresolved-1440.jpg)).
- The `promotions` record holds block, version, reference, the source surface and the expansion digest.
- A second promotion of the same surface makes `auth-form-2` with its own record.
- **Negative cases, each not offered:** another project's surface; a copy of the provenance without the example; a
  copy into a project on the other design system; and tampering with the digest, the call, the surface, the
  reference, the base digest, the version, the block id or the stored example.
- **Partly carried behaviour is stated before and after promotion.** The report names the four checks between
  fields that a composition cannot carry, and the promoted draft repeats them as an item to resolve. Nothing
  unsupported disappeared silently.

**Defects.**

1. **"Remove them" does nothing and says nothing (condition 2).** For the provider buttons in the shadcn/ui
   promotion, the offered action throws an uncaught "that element is not in this state" and leaves the draft
   unchanged ([screen 11](screens/11-remove-them-does-nothing-1440.jpg)). The same action works on the Sample's
   Astryx block, and removing the part by hand in Structure works. The code is older than D1.3a; D1.3a is what makes
   this path reachable for a shadcn/ui project.
2. **The report is taller than the panel (O7, condition 3).** At 1440 × 900 the report is 765 px tall. When it
   opens, its heading is scrolled out of view and the "Not carried" paragraph dominates
   ([screen 09](screens/09-promotion-report-heading-clipped-1440.jpg)).

**Observations.**

- Altering only `blockSchemaSha256` in the stored provenance still offers the surface. The expansion digest and the
  call are what is verified. I judge this low risk on one device; it should be decided before provenance travels
  between devices (section 14).
- Two promotions of one surface appear as two identical "Account access" entries in the list.
- Resolving the four field checks means removing the repeated fields, which leaves a sign-in screen with a title,
  an intro, one button and a separator. That is honest, and it shows how much of this block a composition cannot
  carry today.

**The owner's proposal for "Not carried".** I support the disclosure, on one condition: the count and kind stay
visible outside it, in one line, before the Promote button. For this block that line is "Not carried: 4 checks
between fields". The promoted draft already repeats the detail as an item to resolve, so the disclosure hides
nothing that matters.

---

## 8. Interaction quality and design findings

### 8.1 Do repeated checks interfere with creative iteration?

**Observed: no.** A check runs only when asked. After an edit the canvas keeps drawing the draft and the status
reads "Preview · not checked". One check took about 40 ms. Approval requires a fresh check, which is the right place
for the cost.

Two things make the check feel less trustworthy than it is: the stale message (O2) and the loss of what was typed on
the canvas (O5).

### 8.2 The fourteen open findings in the PR's design review

Classification: **Blocker** means it materially prevents the authorized journey and belongs in the correction.
**Correct now** means small, warranted and within the correction the owner offered. **Later** means a pre-existing
limitation or a reversible visual refinement.

| # | Finding | Reproduced | Classification |
|---|---|---|---|
| O1 | New composition preselects Destructive action | Yes, and worse than recorded: in shadcn/ui the draft cannot be completed and the Purpose control does not apply a change | **Blocker** (condition 1) |
| O2 | A stale edit message stays after the checks pass | Yes: "Added a separator. The checks need to run again." beside "Passes the design rules" ([screen 18](screens/18-stale-message-after-passing-check-1440.jpg)) | **Correct now** (condition 4) |
| O3 | An interaction can be lost to a finishing check | Partly. A value typed 70 to 130 ms after pressing the check was gone when it settled, with no busy indication. I cannot separate this from O5, which loses the value on any re-check | **Later**, with O5. The evidence does not warrant a separate correction |
| O4 | Canvas selection is unavailable for shadcn/ui | Yes. Select is disabled with its reason; Structure selection works | **Later** (its own increment) |
| O5 | A shadcn/ui control's value is not kept when the canvas re-renders | Yes. The typed value and the action note are gone after a re-check | **Later**. Needed before shadcn/ui compositions take typed input |
| O6 | Wireframe controls in a shadcn/ui form | Yes | **Later** (catalog group A). The label contrast inside them is condition 6 |
| O7 | "From a block" is long in the list panel | Yes; section 7 | **Correct now** (condition 3) |
| O8 | The same empty state twice | Yes | Later, visual |
| O9 | Two button styles in one form | Yes | Later, visual |
| O10 | A long rule shown three times | Yes | Later. One sentence of what is needed would also help condition 1 |
| O11 | The State menu truncates | Yes ("Start (on the c…") | Later, visual |
| O12 | The shell's banner takes a row | Yes | Later (shell) |
| O13 | The phone header is 219 px with a project open | Yes: 219 px at 390 × 844; the canvas starts at 503 px | Later (shell consolidation). Section 10 |
| O14 | Resizing with both panels open keeps both | Yes: canvas share 0.569 at 1440, 0.516 at 1280, 0.395 at 1024 ([screen 17](screens/17-both-panels-after-resize-1024.jpg)) | Later. Identical in the Sample; a fresh load is correct |

**The owner's offer on O1, O2, O3 and O7.** The evidence warrants O1, O2 and O7. It does not warrant O3 on its own.

### 8.3 Findings the PR does not record

| # | Finding | Evidence | Classification |
|---|---|---|---|
| N1 | **The state's Purpose control does not apply a change.** The handler reads the select's value after the edit queue has run, by which time the controlled select has been reset, so the edit is a no-op | `state-editor.tsx`, the Purpose `onChange`; observed with mouse, keyboard and typing in both design systems. Older than D1.3a, and no browser test covers it | **Blocker**, part of condition 1 |
| N2 | **Purposes that cannot be completed are offered without warning** | Section 3.3 | Part of condition 1 |
| N3 | **shadcn/ui text set at insertion cannot be edited**, a Select always has Daily, Weekly and Monthly, and an Alert's body is a fixed placeholder | `template-editing.ts` (`newShadcnElement`), `editableContent` handles Astryx text only; observed in the inspector. Not documented in the PR | Condition 5 |
| N4 | **"Remove them" fails without a message** | Section 7 | Condition 2 |
| N5 | **The approval dialog says the approval "lets the Playground use v1"** in a project | Observed in both design systems | Condition 4 |
| N6 | **Wireframe labels on the white shadcn/ui canvas have a contrast of about 1.2 to 1** | axe, workspace scope; visible in [screen 06](screens/06-shadcn-form-action-sends-nothing-typed-1440.jpg) | Condition 6 |
| N7 | **The header at 820 px is 401 px tall** | Section 10 | Later; first item for the shell consolidation |
| N8 | Data fields cannot be declared in the workspace; only `title` exists | Section 3.2 | Later; say so in the README |
| N9 | Raw properties (Class name, As child, Dir, Type) are shown for shadcn/ui elements | Observed | Later |
| N10 | The insert popover's reason for a disabled position can name the wrong thing: for Card content it read "Before and After unavailable: A description goes in the card's header" | [screen 04](screens/04-shadcn-insert-list-1440.jpg) | Later, wording |
| N11 | A long project name wraps the 1440 px header to three rows | [screen 07](screens/07-astryx-delivery-slot-approved-action-1440.jpg) | Later (shell) |

### 8.4 The purpose default: the owner's proposal

The owner proposes preselecting Structured input for shadcn/ui and Data collection for Astryx.

- **shadcn/ui, Structured input.** Observed: the blank draft is drawn and passes. This is a good first experience.
- **Astryx, Data collection.** Observed: the blank draft is still refused and shows "Not shown" until both a field
  and a button exist. It can be completed, which Destructive action in shadcn/ui cannot, but the first screen is
  still a refusal.

**Judgment.** An explicit purpose choice, with no preselection, gives the more understandable first experience. The
purpose decides which rule judges the draft, and a designer who has chosen it understands the refusal that follows.
A preselected value hides that the choice exists. Two additions make either option safe:

1. Each purpose carries one line saying what its rule will ask for.
2. A purpose that cannot be completed with the components available is listed as unavailable with its reason, the
   way the insert popover already lists "Cannot go here".

If a default is kept, Structured input is right for shadcn/ui. For Astryx, Data collection is acceptable only with
the Purpose control repaired, because the designer must be able to change course without discarding the draft.

---

## 9. Synthetic authority isolation

Observed in the local-only artifact with the runner started.

- A project composition with the id `hotel-results`, which is also the connected Sample's id, made **zero**
  requests to the runner, including after a reload.
- The authority's state was unchanged (sequence 22, v4 live).
- Approving in the project added only project-scoped keys, and the approval reads as this device's.
- The Sample stayed connected and its D1.1b and D1.2 journeys were unaffected. The exact-head CI run passed the
  D1.1b and D1.2 suites. The only older browser spec the PR edits is `composer-library.spec.ts`, six lines, for
  the Sample rename.
- **Not exercised:** switching to a project while a connected operation in the Sample is unresolved. My attempt to
  stage one did not produce an unresolved operation.

No authority, runner or shared-package file changed.

---

## 10. Responsive and accessibility evidence

Measured with the PR's own conventions: canvas share is the width of `.cl-canvas` over the viewport, and axe is
scoped to the workspace.

| Width | Layout | Header height, project Compositions | Canvas share, one panel open | Horizontal overflow |
|---|---|---|---|---|
| 1440 × 900 | wide | 97 px | n/a (both panels fit) | none |
| 1280 × 800 | medium | 97 px | 78.1% list, 73.4% Inspector | none |
| 1024 px | medium | 173 px | 72.7% list, 66.8% Inspector | none |
| 820 × 1180 | narrow | **401 px** | drawers | none |
| 390 × 844 | narrow | 219 px | drawers | none |

- **D1 to D7** (the PR's failing-first findings) are fixed as described. I confirmed D1 (labels drawn and named), D2
  (no false "Not on the canvas"), D4 (the refusal's title and advice), D5 (the empty project can open its list at
  390 px), D6 (no overflow at 390 px) and D7 (reload returns to Compositions). Removing the D1 fix
  and the D3 fix in source made their unit tests fail (section 11).
- **Keyboard.** New composition can be completed by keyboard at every width, and focus returns to the opener. The
  drawers are `role="dialog"` with `aria-modal="true"`, kept focus through 40 Tab presses, and returned focus on
  Escape. From a block is 44 px tall and reachable at 390 px ([screens 15 and 16](screens/16-list-drawer-390.jpg)).
- **The 219 px phone header (O13).** Observed: no overflow, and the canvas starts at 503 of 844 px
  ([screen 15, 390 px](screens/15-project-composition-390.jpg)). Judgment: usable
  for looking, poor for authoring; acceptable for this increment because the shell consolidation is already planned.
- **820 px.** The navigation stacks one item per row, the header is 401 px, and the canvas starts at 640 of 1180 px
  ([screen 15](screens/15-project-composition-820.jpg)). This is outside AC60's widths. It is the worst layout I
  measured and should lead the shell consolidation.
- **Both panels open, then resized (O14).** Reproduced; see section 8.2.

**Material accessibility defect.** The wireframe renderer's labels on the white shadcn/ui canvas measure 1.19 to
1.26 to 1. The designer's own label on a checkbox, switch, long text field or separator is in the page and
effectively unreadable. The shell and the workspace chrome are clean under axe.

**Small targets at 390 px, outside the surfaces AC60 names.** One control in the list drawer is 43 px tall, the
"Select it" links in the Inspector sheet are 21 px, and the brand link is 23 px. These are later refinements.

---

## 11. Regression and exact-head CI

**Reported totals, verified in the CI logs of run 47582799292.**

| Suite | Result |
|---|---|
| Composer units | 1015 in 64 files |
| composer-core | 937 |
| Authority | 418 passed, 3 skipped |
| Runner | 35 |
| Experimental browser | 419 passed, 3 skipped |
| Local-only browser | 56 |
| Default browser | 106 passed, 4 skipped; the two further default suites, 50 and 82 passed |
| Default artifact check | "30 files clean of 89 markers" |
| Experimental deploy check | "out-local carries all 4 runner markers; out-experimental carries none" |
| protocol-p0 and S3 interop | pass |

Not verified separately: the PR's figure of 419 workspace unit tests in 37 files. The Composer total that contains
them is verified.

**Order of work.** The AC55 browser test was added in commit `522410e`, after the full local experimental run
recorded in the PR, and only documentation commits follow it. The exact-head CI run includes that test.

**The Sample rename assertion.** `composer-library.spec.ts` now expects "Astryx sample", the navigation text
"Sample" and "Open the Sample". This is an intended rename, not a weakened assertion.

**The default artifact.** None of the D1.3a strings is in it, its navigation has no Compositions entry and no
divider, and the 89-marker check passes on my build as well as in CI. The class `af-nav__link--group` is present in
the default stylesheet and as an inert string in the default script. It has no effect there. I accept it.

**Negative controls.** I made nine temporary one-line mutations, ran the five D1.3a unit files (38 tests at
baseline), and restored each. Every one was caught:

| Mutation | Caught |
|---|---|
| The project scope ignores the project id | yes |
| The project store maps to the legacy keys | yes |
| Every kind is treated as global | yes |
| Promotion skips the "made with" verdict | yes |
| Promotion ignores a missing example | yes |
| Promotion does not record the Build source | yes |
| D1: the control's label is dropped | yes |
| D3: the drawn standing counts undrawn names | yes |
| Composition ids are not made unique | yes |

**Gap.** No test covers the Purpose control (N1) or "Remove them" on a shadcn/ui promotion (N4). Both are
reachable in the authorized journey.

---

## 12. Genuine material blockers and conditions

One finding is a genuine blocker of the authorized journey. The other five are conditions I judge necessary before
integration because they are either silent failures or statements the product makes that are not true. All six are
narrow and stay inside the Composer's experimental workspace.

| # | Condition | Why | Smallest acceptable correction |
|---|---|---|---|
| 1 | **The first draft must not be a dead end** (O1, N1, N2). **Blocker** | Accepting the default in shadcn/ui produces a draft that cannot be drawn, completed or re-purposed | (a) The Purpose control applies the chosen value. (b) Destructive action is not preselected: an explicit choice, or the owner's defaults. (c) A purpose that cannot be completed with the insert list says so where it is chosen. One browser test per design system |
| 2 | **"Remove them" works or fails visibly** (N4) | An offered resolution does nothing and logs an uncaught error | Catch the failure and show the reason, or remove the repeated part correctly when it sits under a "Shown when" branch. One test on a shadcn/ui promotion |
| 3 | **The promotion report fits its panel** (O7) | The heading is out of view when the report opens | "Not carried" behind a disclosure, with a one-line summary of count and kind before Promote; the heading in view on open |
| 4 | **Two statements made true** (O2, N5) | "The checks need to run again" beside a pass; "lets the Playground use v1" where there is no Playground | Clear the edit message when a check starts. Project wording for the approval dialog |
| 5 | **shadcn/ui inserted text is editable, or its fixed nature is stated** (N3) | A designer discovers after the fact that labels, descriptions, alert text and select options cannot be changed | Preferred: a Text control for shadcn/ui text nodes and option items. Minimum: say so in the insert form and the inspector ("To change this text, remove the element and add it again") and in the README's limits |
| 6 | **Wireframe labels are legible on the shadcn/ui canvas** (N6) | Contrast of about 1.2 to 1 on the designer's own labels | A foreground colour for wireframe text that meets 4.5 to 1 on the light canvas, and one axe check on a shadcn/ui form that contains wireframes. The spec's two axe checks run on a blank draft, which has none |

Conditions 5 and 6 may instead be recorded as known limitations by an explicit owner decision. Conditions 1 to 4
should not be deferred.

**Not blockers.** O3, O4, O5, O6 and O8 to O14; the 820 px header; data-field declaration; and the same-tab
database deletion that completes on reload.

---

## 13. Nonblocking refinements

In suggested order.

1. Lead a refusal with one sentence of what the draft needs; keep the rule's full rationale once (O10).
2. Shell consolidation, starting with 820 px, then the 219 px phone header and long project names at 1440 px (N7,
   O13, N11), and the banner row (O12).
3. Keep canvas values across a re-check for shadcn/ui, and say "Checking…" over the canvas while a check runs (O5,
   O3).
4. Close one panel when a resize crosses the wide breakpoint (O14).
5. Let a designer declare data fields, or state in the README that a new composition has one (N8).
6. Hide or rename raw shadcn/ui properties in the inspector (N9).
7. Distinguish repeated promotions of one surface in the list, for example by date.
8. Close the workspace's database connection before deleting a project's database.
9. The doubled question mark in the Astryx confirmation title; the mismatched reason in the insert popover (N10);
   the duplicated empty state (O8); the two button styles (O9); the truncated State menu (O11); the small
   targets listed in section 10.

---

## 14. Catalog and portability recommendations

Planning review only. Nothing was implemented.

### 14.1 Catalog

C1 to C4 are sound as decisions. One claim in C1 needs correcting: group A is described as "renderer-only". That is
true for drawing and false for behaviour.

**Group A, by the four standings.** All six names are in the shadcn/ui contract and in the emitted catalog
(`catalog.shadcn-v3.v0_9_1.json`), so none needs a contract or emitter change to be drawn.

| Name | 1. Native rendering | 2. Wireframe today | 3. Device-local authoring | 4. Authority support | Needs more than a renderer? |
|---|---|---|---|---|---|
| Label | Renderer only; `text` is bindable | yes | Inserted as part of a field | none (Astryx only) | No |
| Separator | Renderer only; display | yes | Insertable today | none | No. Needs `decorative` handled for assistive technology |
| Textarea | Can be drawn | yes | Insertable today | none | **Yes, to collect a value.** Its props are static: there is no bindable value, and composition inputs know text, date and whole number only |
| Checkbox | Can be drawn | yes | Insertable today | none | **Yes.** The emitted catalog has no `checked` property at all, so even a displayed state needs an emitter or profile change; collecting it needs a boolean input kind |
| Switch | Can be drawn | yes | Insertable today | none | **Yes, to collect a value**, as for Textarea |
| RadioGroup | Can be drawn | yes | **Not insertable today** | none | **Yes.** It needs an insert entry, an editor for its options (see N3) and a value |

**Recommendations.**

1. **Split group A.** A1 is Label and Separator, renderer only. A2 is Textarea, Checkbox, Switch and RadioGroup:
   native drawing first, value collection as a separate, later decision that changes the emitter or profile and the
   composition input kinds.
2. **Native appearance must not imply input.** When an A2 control is drawn natively and its value is not collected,
   the insert list and the action note must say so, as the note does today ("would send nothing else"). A native
   checkbox that can be ticked and is then ignored is worse than a wireframe.
3. **Assess four things per name, separately,** in each group's record: interaction semantics, accessibility (name,
   role, state, keyboard), data binding, and native rendering.
4. **Fix N3 before or with A2.** RadioGroup and Select are not useful with fixed options.
5. **Keep the four standings in the product's words.** "Drawn by shadcn/ui" must never read as "supported by an
   authority". Authority support stays Astryx only until a governed transition.
6. **Astryx tranches.** All 18 tranche components, and Link, Spinner and Heading, exist in `@astryxdesign/core`
   0.1.4. Tranche 1 changes the contract, so C3's approval re-check and C4's separate authority decision are right.
   Record collection and Transactional review cannot be completed today (section 3.3); tranche 2 and a list or
   table insert are what would open them.

### 14.2 Portability

The plan (an additive `compositions` section on format 0.1, always imported into a new project, no approvals
carried) is the right shape. Eight points need a decision before implementation.

| Topic | What the plan says | Gap found | Recommendation |
|---|---|---|---|
| Binding of imported compositions | The section's `reference` must equal the imported project's design system | Today an imported project has `source.kind: "imported"` and Compositions is unavailable in it. The plan would deliver compositions into a project that cannot open them | Give the project a separate, explicit composition binding (`reference` and `baseSha256`) set only when the file's reference is one of the two packaged systems. `source.kind` stays "imported". This is not support for arbitrary imported design systems, and the product must keep saying so |
| Finalized content without approval | It reads "Approved on another device: not approved here" | The file carries no approval, so that sentence asserts something the device cannot verify. Also, today a version in the approved list with no device approval reads "Approved on this device · not for A2UI 0.9.1", which would be false for imported content | A distinct standing: **"Finalized · not approved on this device"**. The content is immutable and keeps its number. It can be approved here after its checks pass here. The product never says it was approved elsewhere. In the model, separate *finalized* (immutable content) from *approved* (a device decision bound to a hash) |
| One-draft rule | Version numbers are kept; duplicate ids make the file malformed | Nothing covers two drafts of one composition, or a draft numbered below a finalized version | At most one draft per composition, and it must be the highest version. Otherwise refuse that composition by name. Never renumber |
| Hash verification | Recompute; a mismatch refuses that composition | The hash proves the file is internally consistent, not who wrote it | Keep the rule. Word it as "does not match its own hash", never as "verified" |
| Base-digest compatibility | `baseSha256` travels | The import rules do not say what a mismatch does | Equal: import. Different: import the content, mark every version "made with a different release of the design system; run the checks here", and allow no approval until a check passes here. Never refuse silently |
| Provenance | `promotedFrom` travels | The receiving project does not hold the Build surface or its example, so the provenance cannot be re-proven. The list of things to resolve lives in the device's `promotions` record: if it does not travel, an imported promoted draft could lose its approval gate | Carry the unresolved report with the draft, or keep the gate closed with a reason when it cannot be re-derived. Label provenance "from another device, not verified here" unless the same file's block provenance and example verify on import. Decide whether `blockSchemaSha256` is part of that verification (section 7) |
| Partial import | Per-composition refusal; whole-section refusal on a reference mismatch | A transient notice is the only record | An import report kept on the project: each composition as imported or refused, with its reason |
| Silent loss in older builds | The section is passed over and dropped; a later default build should say so | The reviewed build itself would drop the section silently, and format 0.1 gives older builds nothing to warn on | Ship the reader's notice ("This file has compositions; this build does not keep them") in the experimental and default builds one release before the exporter writes the section. The default-build change is its own decision. The export screen states that older builds drop compositions |

**Kept as the plan has it, and confirmed against the current build.**

- Examples travel because they are authored content in the definition. Runtime session values never travel; today
  they are not stored at all (O5).
- No device approval, withdrawal, check evidence, server approval, publication record, credential, key material or
  connection state travels. The current export contains no composition content of any kind.
- Add one negative test to the plan: exporting a project whose composition id equals a connected Sample
  composition's id writes no authority field.

---

## 15. Readiness for D1.3a integration

**ACCEPT WITH CONDITIONS.**

D1.3a delivers what it was authorized to deliver. A designer can create an original interactive composition in
their own project in both packaged design systems, keep it, and return to it. Project identity, isolation, legacy
preservation, the default artifact and synthetic authority isolation held under direct attack, and the exact-head
CI is green with the reported totals.

It should not be integrated as it stands, because the default path through New composition in shadcn/ui ends in a
draft that cannot be drawn, completed or re-purposed, and because five smaller points are silent failures or untrue
statements.

**Conditions:** the six in section 12, as one narrowly scoped correction inside the experimental workspace.
Conditions 1 to 4 are required. Conditions 5 and 6 are required unless the owner records them as known limitations.

**Verification of the correction.** Targeted tests for conditions 1 and 2, the existing AC54 and AC60 tests
extended for conditions 3 and 6, and an exact-head CI run. A second full review is not needed: none of the
conditions touches storage, identity, promotion provenance, the authority or the default build.

**Limits of this review.** One reviewer, scripted Chromium only, no human participants, no screen reader. Switching
away from an unresolved connected operation was not exercised. The catalog and portability sections review plans,
not implementations.

No tracked application file was modified. Nothing was merged, deployed, provisioned or connected, and no later
milestone work was started.
