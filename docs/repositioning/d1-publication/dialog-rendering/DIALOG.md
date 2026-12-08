# Dialog and button rendering: draw what the catalog declares

The shadcn/ui catalog's Dialog declares a trigger, a description, a close control and a footer of actions besides its
title and body. Composer's renderer drew the title and the body alone. The invitation dialog, the first of the nine
starting points, had no button at all: nothing on the canvas could open it, dismiss it or send the invitations, and a
journey could not move on through it. And every shadcn/ui button was drawn as the primary, black one, whatever emphasis
the catalog gave it: a "Cancel" beside "Delete project" included.

Now the dialog draws every part the catalog declares, and each part works as a person expects: by pointer and
keyboard, with names, dismissal and focus. A button is drawn with the emphasis the catalog carries. What the catalog
does not carry cannot be drawn, and section 4 brings that to the product owner.

The V5 checkpoint review found both defects ([../v5-review/REVIEW.md](../v5-review/REVIEW.md), sections 2.5 and
4.6). The product owner authorized this correction as its own production pull request, separate from F1. It needs
targeted independent acceptance before it is merged.

## 1. What was wrong

These were measured on `main` at `264c435`, in the default build.

**The dialog.** The emitter sends the invitation dialog with all of its parts:

```json
{ "id": "root", "component": "Dialog", "triggerLabel": "Invite people", "title": "Invite people to Northwind",
  "description": "Each person receives an email invitation that expires in seven days.", "closeLabel": "Cancel",
  "child": "dialog_content_col", "footer": "button" }
```

`DialogRender` drew the title and `child` only, so `triggerLabel`, `description`, `closeLabel` and `footer` were never
drawn. The review describes the effect (section 4.6). On V5's artboard, in its thumbnail and in Walk through, the
dialog "draws no button at all". The Inspector still offers "Send invitations" as what moves the step on, but in Walk
through that button does not exist. The browser spec in section 3 shows the same in the default build's Preview and
in a journey: there is no Send invitations to press.

**The buttons' emphasis.** The two catalogs name emphasis differently:

- The neutral catalog names shadcn's own treatments: `primary`, `secondary`, `ghost` and `destructive`.
- shadcn/ui v3 carries A2UI's basic vocabulary instead: `default`, `primary` and `borderless`. The emitter projects
  shadcn's six variants onto it:
  - shadcn's `default` becomes `primary`;
  - `outline`, `secondary` and `destructive` become `default`;
  - `ghost` and `link` become `borderless`.

`ButtonRender` knew only the neutral names. An unknown name fell back to shadcn's default treatment, the primary one.
So every shadcn/ui v3 button was drawn primary. The review's F2 (section 2.5) lists the effect: "Cancel" drawn as the
primary button, and "Save draft" and "Submit for approval" both drawn primary.

## 2. The correction

Two components in `packages/shadcn-renderers` change: `DialogRender.tsx` and `ButtonRender.tsx`.

### 2.1 The dialog

| Part | What is drawn |
|---|---|
| Trigger (`triggerLabel`) | First, as AlertDialog's trigger is. It says that it opens a dialog (`aria-haspopup="dialog"`), which dialog (`aria-controls`), and whether that dialog is open (`aria-expanded`). The catalog gives it no emphasis, so it takes the outline treatment AlertDialog's trigger has (section 4) |
| Title | As before. It is the dialog's accessible name (`aria-labelledby`) |
| Description | Under the title, in muted text. It is the dialog's accessible description (`aria-describedby`) |
| Body (`child`) | As before |
| Close control (`closeLabel`) | First in the action row, outlined. It dispatches nothing, because the catalog gives it no action. It dismisses the dialog |
| Footer (`footer`) | After the close control. Its actions are their own components, built as the catalog references them, and they dispatch what they declare: Send invitations dispatches `send_invitations` |

**How it behaves.**

- **Drawing.** The dialog is drawn open, so its content shows on the canvas, as AlertDialog's does. Drawing it takes
  no focus.
- **Dismissal.** It is dismissed as the catalog says a Dialog can be: by its close control, or by Escape from inside
  it. Dismissing hides it and returns focus to the trigger.
- **Reopening.** The trigger opens it again and moves focus to its first control. When it is already open, the
  trigger moves focus into it.
- **Hidden, not removed.** Whatever someone chose in it is still there when it reopens.
- **Without a trigger.** Nothing could bring the dialog back, so it is not dismissed. Its close control is drawn and
  does nothing, as AlertDialog's cancel does.
- **Inline, not modal.** The dialog stays inline and non-modal (`aria-modal="false"`), as AlertDialog has always been
  on the canvas: there, the governed content is visible evidence rather than an overlay. No portal and no Radix
  dependency enter the bundle.

The neutral catalog's Dialog has only a title and a body, and it is drawn as before.

### 2.2 The buttons' emphasis

`ButtonRender` now reads both vocabularies:

| Catalog name | Catalog | Drawn as shadcn's |
|---|---|---|
| `primary`, or none | both (the catalog's declared default is `primary`) | default (the primary, filled button) |
| `secondary` | neutral | secondary |
| `ghost` | neutral | ghost |
| `destructive` | neutral | destructive |
| `default` | shadcn/ui v3 | **outline** |
| `borderless` | shadcn/ui v3 | **ghost** |

The shadcn/ui v3 catalog's `default` stands for outline, secondary and destructive alike. It is drawn as outline:
of the seven buttons the reference surfaces emit as `default`, five are outline in their source and two are secondary.
The neutral catalog's four names keep the treatment they had.

### 2.3 A button sets its own ink

The first version of the correction drew `default` buttons outlined, and its tests passed. Then axe's contrast rule,
run over every button the correction redraws, found "Open full profile" at **1.32:1**: pale on white.

- **The cause.** shadcn's outline and ghost treatments set no text colour, so a button drawn with them takes the
  colour of what it sits in. "Open full profile" sits in a Sheet, which the default build draws as a wireframe, in
  the wireframe's pale ink.
- **Failing first.** The test was written first and run against that version. It failed: the unit check for each
  emphasis's own ink, and the browser contrast check
  ([evidence/04-ink-unfixed.txt](evidence/04-ink-unfixed.txt)).
- **The fix.** Outline, ghost and the dialog's outlined trigger and close control now set `text-foreground`, as
  primary, secondary and destructive already set their own ink.
- **The stylesheet is unchanged.** `text-foreground` was already in the compiled stylesheet, because AlertDialog uses
  it, so the stylesheet's bytes are identical to main's (section 9).

### 2.4 What does not change

| | |
|---|---|
| The confirmation | `AlertDialogRender` is not changed. Its trigger, cancel, confirm and action are tested unchanged (section 3) |
| The authority | Nothing in `packages/authority`, and not its confirmation registry, pinned gates or approved definitions |
| The emitter, the catalog contract, the toolchain | Not changed. No release, no contract change, no new package |
| The stylesheet | Byte-identical to main's |
| The neutral catalog's buttons | The same treatments. Ghost now sets its own ink (`text-foreground`). On every reference surface, the only markup that changes is the redrawn shadcn/ui v3 buttons and the dialog; the six Astryx surfaces are identical (section 6) |

The renderers are shared, so every build that draws through the shadcn/ui registry draws the dialog and the buttons
this way, the experimental build included. That is intended: V5's artboard draws through the same registry. The experimental suites that cover it pass
(section 10).

**The exhibit draws through the same registry.** `apps/web`, the exhibit, imports the same `shadcnRegistry`
(`apps/web/app/design-system.tsx`), so its built artifact changes too. Nothing a visitor sees changes: the 14 buttons
it draws in its shadcn/ui mode keep their treatments, and it draws no Dialog. It deploys only by manual dispatch
(`deploy-exhibit.yml`), so merging this does not publish it. Section 9 gives the figures.

## 3. Tests, failing first

The tests were committed first (`5a95ce4`) and run against the unchanged renderer. They failed there and pass now.

**Unit tests** (`packages/shadcn-renderers/src/shadcn-v3-surface.test.tsx`). They render the shipped examples as the
emitter sends them, at A2UI 0.9.1 and at 1.0:

- **The invitation dialog draws its parts.** Its buttons are the trigger, Cancel and Send invitations, in that order.
  The trigger names the dialog it controls, and that the dialog is open. The description is drawn and is the
  dialog's accessible description. Cancel and Send invitations come after the body, in the dialog. Cancel is not
  primary and Send invitations is.
- **The expense report's buttons differ.** Save draft (`default`) is not drawn as the primary button; Submit for
  approval is.
- **Each catalog's vocabulary stays distinct.**
  - shadcn/ui v3's `default`, `primary` and `borderless` are three different buttons, and an omitted variant is
    `primary`.
  - The neutral catalog's four names keep their treatments.
  - Every emphasis sets its own ink.

On the unchanged renderer, 5 tests failed and 5 passed
([evidence/01-unit-unfixed.txt](evidence/01-unit-unfixed.txt)). Then the ink check failed on the first version: 3
failed and 8 passed ([evidence/04-ink-unfixed.txt](evidence/04-ink-unfixed.txt)). The package now passes 39 of 39.

**Browser spec** (`e2e/composer-dialog-rendering.spec.ts`). It runs in the default build's `composer-product` project
and checks the controls as a person meets them, by role and name:

| Test | `main` | Corrected |
|---|---|---|
| The invitation dialog draws its trigger, description, close control and action, each named; drawing it takes no focus | Fails | Passes |
| Send invitations dispatches `send_invitations`; the close control dispatches nothing | Fails | Passes |
| Keyboard and dismissal: the trigger takes focus to the dialog's first control (Role); Tab goes on to Cancel, then Send invitations; Cancel and Escape close it and return focus to the trigger; it reopens with focus inside and keeps what was chosen; nothing is dispatched | Fails | Passes |
| A journey moves on through the dialog's own action: pressing Send invitations advances the flow to its second step | Fails | Passes |
| A `default` button is not drawn as the primary one (fill, ink and border, on the expense report and in the dialog) | Fails | Passes |
| Every button the correction redraws, on all seven surfaces, keeps its text legible where it is drawn (axe `color-contrast`) | Fails | Passes |
| The confirmation is unchanged: its trigger, Keep project and Delete project and all data, and the confirm's action | Passes | Passes |

On `main`: 6 failed, 1 passed ([evidence/02-spec-unfixed.txt](evidence/02-spec-unfixed.txt)). Corrected: 7 passed
([evidence/03-spec-fixed.txt](evidence/03-spec-fixed.txt)). The spec is in the `composer-product` project, which CI
runs on every pull request.

## 4. F2, button emphasis: what is drawn, and what needs the owner

These are all the buttons the shadcn/ui reference surfaces draw in the default build, with the treatment their shadcn/ui
source gives them and what the emitter sends:

| Surface | Button | shadcn/ui source | Emitted | `main` | Corrected | Faithful to the source |
|---|---|---|---|---|---|---|
| Delete project | Cancel | outline | `default` | primary | **outline** | Yes |
| Delete project | Delete project (the confirmation's trigger) | destructive | AlertDialog `triggerLabel`, no emphasis | outline | outline (not changed) | **No: needs the owner (B)** |
| Delete project | Keep project (the confirmation's cancel) | AlertDialogCancel (outline) | `cancelLabel` | outline | outline (not changed) | Yes |
| Delete project | Delete project and all data (the confirm) | AlertDialogAction, no variant (shadcn: primary) | `confirmLabel` | primary | primary (not changed) | Yes, to the source; see C |
| Delete account | the confirmation's trigger, cancel and confirm | destructive; AlertDialogCancel; AlertDialogAction | as above | outline, outline, primary | not changed | As above |
| Expense report | Save draft | outline | `default` | primary | **outline** | Yes |
| Expense report | Submit for approval | none (primary) | omitted | primary | primary | Yes |
| Notification preferences | Restore defaults | outline | `default` | primary | **outline** | Yes |
| Order detail | Download invoice | outline | `default` | primary | **outline** | Yes |
| Order detail | Start a return | **secondary** | `default` | primary | **outline** | **Closer, not exact: needs the owner (A)** |
| Invitation dialog | Invite people (the trigger) | none (primary) | Dialog `triggerLabel`, no emphasis | not drawn | **outline** | **Drawn; emphasis needs the owner (B)** |
| Invitation dialog | Cancel (the close control) | DialogClose, no treatment given | `closeLabel` | not drawn | **outline** | The source gives none; drawn as the confirmation's cancel is |
| Invitation dialog | Send invitations | none (primary) | omitted | not drawn | **primary** | Yes |
| Customer context | Open full profile | **secondary** | `default` | primary | **outline** | **Closer, not exact: needs the owner (A)** |
| Import run | Pause import | outline | `default` | primary | **outline** | Yes |
| Import run | Retry rejected rows | none (primary) | omitted | primary | primary | Yes |

**What is drawn now, safely.** These cases need no emitter or contract change:

- Every distinction the catalog carries is drawn: `primary`, `default` (outline) and `borderless` (ghost).
- The neutral catalog's primary, secondary, ghost and destructive are drawn as before.
- The correction draws ten buttons differently or for the first time:
  - six now match their source exactly;
  - one, the dialog's Cancel, has no treatment in its source and is drawn outlined, as the confirmation's cancel is;
  - three are A and B below.

**What needs the owner.** None of these is done here. As first written, this section said each needs an emitter
release, a catalog-contract change or both. The independent review corrected that for A, and its correction is kept:
A needs no emitter release, B and C need one, and C also needs the contract to declare the confirm's variant
([../177-178-review/F2-PREREQUISITE.md](../177-178-review/F2-PREREQUISITE.md), sections 3.1 to 3.3).

- **A. Telling outline, secondary and destructive apart.**
  - The emitter sends all three as `default`, so the renderer cannot know which one a button was.
  - Today this affects two secondary buttons: Start a return and Open full profile. They are drawn as outline, which
    is closer to secondary than the primary treatment was. No plain destructive `Button` is among the reference
    surfaces; the destructive ones are confirmation triggers, which is B.
  - Corrected: drawing them exactly needs no emitter release and no contract change. The contract already
    declares all six of shadcn/ui's variants. It is the profile that maps six onto three, and the vocabulary is
    profile data: `dspack-emit` 0.9.0 writes the profile's `targetEnum` into the catalog as it is. The profile
    and the catalog change, and with them the profile digest that approvals pin.
- **B. A trigger's emphasis.**
  - Neither the catalog's Dialog nor its AlertDialog has a property for its trigger's emphasis.
  - In the source, Delete project and Delete account are destructive, and Invite people is shadcn's default, which
    is primary.
  - All three are drawn outlined, the treatment AlertDialog's trigger has always had. For Invite people this is my
    choice where the catalog is silent: drawn inline above an open dialog whose action is primary, a primary trigger
    would put two primary buttons on the canvas.
  - The owner may prefer primary. That is a one-line renderer change.
  - Drawing each trigger as its source does needs a trigger-emphasis property in the profile, filled from the
    variant of the Button the trigger holds. The profile's selector grammar cannot read that today, so it needs an
    emitter release. The contract already states each trigger's Button and does not change.
- **C. The confirmation's confirm.**
  - "Delete project and all data" is drawn primary. That is faithful to the source: the source's AlertDialogAction
    has no variant, and shadcn's AlertDialogAction is drawn primary.
  - The review calls it "a plain primary". The catalog's own description calls `confirmLabel` "the destructive
    confirm action", and tags AlertDialog `destructive`. The neutral catalog has an `actionVariant` for this; the
    shadcn/ui v3 catalog does not.
  - Drawing it destructive would follow the catalog's prose rather than the source. That is the owner's decision, and
    it belongs with B because it touches the confirmation, which this correction leaves unchanged.
  - It needs both: the contract to declare `variant` on `alert-dialog-action`, and an emitter release whose
    selector can read a sub-component's property.

**Recommendation, as first made.** Accept the correction as it stands, and decide A, B and C together, as one change
set the roadmap places before Pilot A. Corrected above: the change set is one profile and catalog change for all
three, one emitter release for B and C, and one contract addition for C.

### 4.1 The owner's decisions on F2

The owner accepted the direction of [F2-PREREQUISITE.md](../177-178-review/F2-PREREQUISITE.md): Composer should
faithfully preserve the design system's visual and semantic properties. The decisions, in the order of that
record's section 6:

1. **C: declared, never inferred.** The confirm actions of the two delete confirmations
   (`ex.delete-project-confirmation`, `ex.delete-account-confirmation`) are declared destructive in the contract.
   This is an intentional declaration. No treatment is ever inferred from a label.
2. **The vocabulary.** `Button.variant` carries six values: `primary`, `secondary`, `outline`, `destructive`, `ghost`
   and `link`. `default` and `borderless` are retired from the new vocabulary.
3. **`link`** gets its own visual treatment, not ghost's.
4. **Triggers keep their source's emphasis**, the invitation dialog's primary trigger included. Two primary actions
   in different regions of one canvas are accepted.
5. **One change set.** The emitter and catalog change are planned as one coherent change set, and its technical
   design is approved explicitly before implementation starts.
6. **Approvals are re-checked, not migrated.** When the pinned toolchain or contract identities change, each affected
   composition is re-checked and explicitly reapproved. Approval standing never moves silently.

And with them:

- **Backward compatibility.** Surfaces emitted under the existing catalog keep drawing: `default` outlined and
  `borderless` as ghost, as this correction draws them.
- **Focus.** Every button treatment has a visible focus indicator. The weak one on filled buttons (section 13, M1) is
  fixed in the same change set.
- **C5c.** F2's emitter and toolchain requirements are coordinated with C5c's planning. All of C5c is not a
  prerequisite for F2 or for Pilot A.
- **Placement.** F2 remains a separate prerequisite for Pilot A.
- **What is authorized.** The product direction and the planning only. No emitter release, contract change or
  authority transition is authorized by these decisions.

## 5. Both A2UI versions

- **The unit tests** run each case at 0.9.1 and at 1.0, from the same shipped example (section 3). Both versions pass;
  on the unchanged renderer, both failed.
- **The equivalence suite** in the experimental build (`composer-p2b`) passes. It checks that the seven governed cases
  render the same DOM and the same pixels at 0.9.1 and 1.0, and pass axe at 1.0 (section 10).
- **A probe** in the experimental build opened the invitation dialog at each version and pressed Send invitations
  ([evidence/07-a2ui-versions-probe.txt](evidence/07-a2ui-versions-probe.txt)). The probe's spec is recorded as
  [evidence/a2ui-versions-probe.spec.ts.txt](evidence/a2ui-versions-probe.spec.ts.txt) and is not committed as a
  test.
  - The buttons were the same at both versions: Invite people, Cancel and Send invitations.
  - At 1.0, the renderer wrote the action message `{"version":"1.0","action":{"name":"send_invitations","context":[]}}`.
  - At 0.9.1, the reference corpus shows no action note. It shows one at 1.0 only, as the `composer-p2b` spec expects.

## 6. What a person sees: markup, pixels and accessibility

These compare `main` and the corrected build, default artifact, at 1440 and 390 px. They cover all 17 reference
surfaces: 11 shadcn/ui and 6 Astryx.

**Markup** ([evidence/08-markup.txt](evidence/08-markup.txt)).

- At each width, 7 shadcn/ui surfaces differ and 10 are identical. All 6 Astryx surfaces are among the identical ones.
- In each surface that differs, only the redrawn buttons' own markup differs, or, for the invitation dialog, the
  dialog's.
- The two confirmations (Delete account and Delete project) draw their AlertDialog identically. On Delete project,
  only the page's Cancel button differs.

**Pixels** ([evidence/09-pixels.txt](evidence/09-pixels.txt)).

- 20 frames are identical. 12 changed at the redrawn buttons only. The invitation dialog's 2 frames grew by the parts
  it now draws: from 376 to 502 px tall at 1440, and from 433 to 579 at 390.
- A control run, `main` against `main`, found 34 of 34 frames identical
  ([evidence/10-pixels-control.txt](evidence/10-pixels-control.txt)). The comparison therefore reports only real
  change.
- At 390 px, the overflow F1 corrects is the same before and after (67, 82 and 25 px). F1 is a separate pull request.

**Accessibility** ([evidence/11-axe.txt](evidence/11-axe.txt)): axe, WCAG 2.0 to 2.2 A and AA, over the canvas of
every surface the correction changes.

- The violations are the same before and after, node for node, on every surface.
- All of them are `color-contrast` in the wireframe stand-ins: the default build draws a wireframe for components
  shadcn/ui's registry does not yet draw natively (Textarea, RadioGroup, Switch, Checkbox, Separator, Avatar,
  Progress, Sheet). None is in a button or in a part of the dialog. They predate this correction and are outside it.
- The invitation dialog passes one more rule than before, now that it has controls.
- Dismissed, it has no violations. Reopened, it is the same as open.
- The spec's own contrast check covers the redrawn buttons, and it passes (section 3).

## 7. Screens

All are in [screens/](screens/). Each screen was opened and checked against its caption before it was recorded. The
captions, sizes and full SHA-256 digests are in [screens/screens.txt](screens/screens.txt).

Two captions were corrected during that check. The scratch record's caption for `before-1440-customer-context.jpg` had
been copied from the "after" caption: it said the button was outlined. In fact it shows Open full profile drawn as the
primary, black button. Each caption now says how the button is drawn, not only what the catalog calls it.

| Screen | Shows |
|---|---|
| `before-1440-invite-dialog.jpg`, `before-390-invite-dialog.jpg` | `main`: the dialog's title and body only |
| `after-1440-invite-dialog.jpg`, `after-390-invite-dialog.jpg` | Corrected: the trigger, title, description, body, Cancel (outlined) and Send invitations (primary) |
| `after-1440-invite-dialog-dismissed.jpg` | After Cancel by keyboard: the dialog is hidden and the trigger has focus |
| `after-1440-invite-dialog-reopened.jpg` | Reopened by the trigger: focus is on Role, and the role chosen earlier is kept |
| `before-1440-journey-step-1.jpg`, `after-1440-journey-step-1.jpg` | A journey's first step, without and with Send invitations |
| `after-1440-journey-step-2.jpg` | After Send invitations: `send_invitations` dispatched, and the journey is on Review the order |
| `before-` and `after-1440-expense-report.jpg` | Save draft goes from primary to outlined; Submit for approval stays primary |
| `before-` and `after-1440-delete-project.jpg` | The page's Cancel goes from primary to outlined; the confirmation is unchanged |
| `before-` and `after-1440-order-detail.jpg` | Download invoice and Start a return go from primary to outlined |
| `before-` and `after-1440-customer-context.jpg` | Open full profile goes from primary to outlined, in its own ink, inside the wireframe Sheet |

## 8. Mutations

Each mutation was applied to the corrected source, run, and restored byte for byte. The unit runs are in
[evidence/05-mutations-unit.txt](evidence/05-mutations-unit.txt); for the browser runs, the default artifact was built
with the mutation and the spec run against it ([evidence/06-mutations-browser.txt](evidence/06-mutations-browser.txt)).

| | Mutation | Unit | Browser |
|---|---|---|---|
| M1 | The footer is not built | Caught (both versions) | Caught (5 tests) |
| M2 | Never dismissed: Cancel and Escape do nothing | Not caught (a static render has no events) | Caught (keyboard and dismissal) |
| M3 | The trigger of an open dialog leaves focus where it is | Not caught (as M2) | Caught (keyboard and dismissal) |
| M4 | `default` drawn as the primary button again | Caught (3 tests) | Caught (emphasis) |
| M5 | The description is not the dialog's accessible description | Caught (both versions) | Caught (the first test) |
| M6 | Dismissing does not return focus to the trigger | Not run (as M2) | Caught (keyboard and dismissal) |

Every mutation is caught by at least one suite. The browser mutations ran before the contrast test was added, so
against the spec's first six tests. The ink defect has its own failing-first run (section 2.3).

## 9. The default artifact

The default build is compared at `main` (`264c435`) and at the corrected head (`1a12ae4`), each built with `pnpm
--filter composer build` ([evidence/12-default-artifact.txt](evidence/12-default-artifact.txt)).

| | |
|---|---|
| Files | 30 and 30; 23 byte-identical at the same path |
| The renderer chunk (`451`) | 681,682 → 683,393 bytes (+1,711). Of its differences, 282 are minified names renumbered after the ones the change adds, and 12 are code, all in `ButtonRender`'s variant table and `DialogRender` ([evidence/13-chunk-diff.txt](evidence/13-chunk-diff.txt)) |
| The webpack runtime | Renamed: it names the renderer chunk's new hash. Same size |
| The build manifests | Renamed with the build id; same bytes |
| `index.html`, `404.html`, `index.txt` | Once the build id and the runtime's file name are set aside, each differs in one 21-character identifier. A second build of the same commit changes that identifier too, so it is per build, not code ([evidence/14-pages-diff.txt](evidence/14-pages-diff.txt)) |
| Stylesheets | Byte-identical |
| `check-default-artifact` | 30 files clean of 98 markers |

No new dependency, file or route enters the default artifact.

**The exhibit's artifact.** The independent review built `apps/web` at `main` and at a trial merge of this correction
with F1:

| | |
|---|---|
| Files | 35 and 35; 28 byte-identical ([../177-178-review/evidence/web-main.sha](../177-178-review/evidence/web-main.sha), [../177-178-review/evidence/web-combo.sha](../177-178-review/evidence/web-combo.sha)) |
| The renderer chunk | Grows by the same 1,711 bytes as Composer's |
| What a visitor sees | Unchanged. The 14 buttons it draws in its shadcn/ui mode have identical treatments before and after, and it draws no Dialog ([../177-178-review/evidence/exhibit-buttons.txt](../177-178-review/evidence/exhibit-buttons.txt)) |
| Deployment | Only by manual dispatch of `deploy-exhibit.yml`. Merging does not publish the exhibit, and it is not deployed separately for this correction |

## 10. Regressions

| Suite | Result |
|---|---|
| `shadcn-renderers` unit tests | 39 of 39 |
| Default build: `composer-smoke` and `composer-product` (smoke, surfaces, flows, governance, p2b-default, layer order, and this spec) | 71 passed ([evidence/15-regressions-default.txt](evidence/15-regressions-default.txt)) |
| Experimental build: `composer-p2b`, `composer-renderer-fidelity`, `composer-blocks-a11y`, `composer-c5`, `composer-v4`, `composer-layer-order-workspace` | 74 passed ([evidence/16-regressions-experimental.txt](evidence/16-regressions-experimental.txt)) |

The full suites run in CI on the exact head (see the pull request).

## 11. Scope and limits

- **Browser.** Verified in Chromium only, the browser the suites use. Firefox and Safari were not tested.
- **Assistive technology.** Roles, names, descriptions, focus and keyboard were checked through the accessibility tree
  and axe. No screen reader was run.
- **Not modal.** The dialog does not trap focus and does not cover the page. That is deliberate on the canvas, as for
  AlertDialog (section 2.1). A modal presentation would be a separate product decision.
- **Escape on the trigger.** Escape dismisses the dialog only while focus is inside the panel. With focus on the
  trigger of an open dialog, Escape does nothing. V5's Walk through reads that state, and V5's integration verifies
  its outcome.
- **The email field.** The invitation dialog's email field is a Textarea. The default build draws it as a wireframe,
  which offers no control. This is unchanged, and so are its four contrast findings.
- **Not examined here:**
  - The import run's third button, "Download error report", sits in an Alert's action slot. The emitter flattens the
    Alert and records that as a documented casualty, so the button never reaches the renderer.
  - Whether V5's Inspector and artboard now agree on what moves the invitation step on. That is for V5's remediation
    to verify.
- **The confirmation's own ink.** `AlertDialogRender`'s trigger and cancel, which this correction does not touch, set
  no ink of their own either. No reference surface draws a confirmation inside a wireframe, and axe finds nothing on
  either confirmation. If the owner wants the fix, it is one class, made in the confirmation's own change (section 4,
  B and C).

## 12. Evidence

Everything is in [evidence/](evidence/). The numbered files are the results cited above. The scripts that produced
them are kept beside them so they can be rerun:

- `markup.cjs`, `pixels.cjs`, `pixels-control.cjs`, `axe.cjs`, `axe-sheet.cjs` and `screens.cjs` serve the two
  builds from `out-dlg-before` and `out-dlg-after`.
- `mutate.py` and `mutate-browser.sh` apply the mutations.
- `a2ui-versions-probe.spec.ts.txt` is the probe's spec.

The scripts' temporary directories now point at the system temporary directory, where before they pointed at a local
scratch path. Nothing else in them is changed.

## 13. Acceptance, and what is left for maintenance

The independent review accepted this correction at `056a275`, with no blocker and one condition on the record: the
exhibit ([../177-178-review/REVIEW.md](../177-178-review/REVIEW.md), section 3.1). Sections 2.4 and 9 now meet it,
and section 4 carries the review's correction about A. The product owner accepted the review and authorized the
integration.

The review's five refinements are not conditions. They are kept here as maintenance, and no CI cycle is started for
them alone:

| | Refinement | Where it goes |
|---|---|---|
| M1 | A keyboard-focused filled button shows a 2 px outline in its own near-white ink and a 1 px grey ring, which is weak on a white canvas. The same on `main`; this correction improves the seven outlined buttons | F2's change set, which gives every treatment a visible focus indicator (section 4.1) |
| M2 | After a journey step advances by keyboard, focus falls to the document body. The same on `main` for any button that advances a step | V5's integration, which verifies that focus moves meaningfully after keyboard progression |
| M3 | The thumbnail crops the dialog's actions | The shared thumbnail mechanism, planned for V6.0 |
| M4 | Escape on the trigger of an open dialog does nothing | Stated in section 11. V5's integration verifies the outcome in Walk through |
| M5 | At 320 px the dialog is 19 px wider than its frame | Contained by F1 (#177), merged first. Verified at this integration |

