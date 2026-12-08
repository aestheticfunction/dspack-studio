# F2: carrying button emphasis from the design system to the canvas

**Status: recorded, not started. A prerequisite for Pilot A, separate from #178. Nothing here is implemented.**

| | |
|---|---|
| Recorded with | The acceptance review of #177 and #178, [REVIEW.md](REVIEW.md) |
| Depends on | #178 merged. It leaves the renderer able to draw what the catalog carries today |
| Blocks | Pilot A |
| Owner decisions needed | Five, listed in section 6 |

## 1. The decision behind this

The owner's stated preference is to preserve the design system's intended visual and semantic properties, and not
to introduce arbitrary styling decisions in Composer. #178 is accepted with its current scope and no emitter or
contract change.

This record covers what #178 could not do without one: the distinctions A, B and C of DIALOG.md section 4.

## 2. What is lost today, and where

The shadcn/ui v3 contract (`packages/contracts/shadcn-v3.dspack.json`, shadcn/ui 3.2.0) already states almost
everything. The loss happens in the profile and, for two cases, in what the profile's grammar can read.

| | What the design system says | Where it is lost | Drawn after #178 |
|---|---|---|---|
| **A** | `Button.variant` has six values: `default`, `destructive`, `outline`, `secondary`, `ghost`, `link` | The profile maps six onto three. `outline`, `secondary` and `destructive` all become `default`. `ghost` and `link` both become `borderless` | Start a return and Open full profile, secondary in the source, are outlined |
| **B** | A trigger's emphasis is the variant of the Button inside it: destructive for Delete project and Delete account, none (shadcn's primary) for Invite people | Dialog and AlertDialog carry the trigger as `triggerLabel`, a string. The inner Button's variant is dropped | All three triggers are outlined |
| **C** | The confirm action, `AlertDialogAction`, has no variant in the two destructive examples | Nothing is lost. The source says nothing, and the catalog's prose says "the destructive confirm action" | Primary, which is faithful to the source |

The three-value vocabulary in A is the A2UI basic catalog's (`default`, `primary`, `borderless`, the same at 0.9
and 1.0). It was a choice of the profile, not a limit of the protocol: this repository's neutral catalog already
carries `primary`, `secondary`, `ghost` and `destructive` on Button, and an `actionVariant` on AlertDialog, at both
A2UI versions and through the same emitter.

## 3. Recommended correction

One change set, in four parts. It preserves outline, secondary and destructive distinctly, carries each trigger's
emphasis explicitly, and lets a confirmation be destructive only where the contract says so.

### 3.1 The contract: one addition, for C only

- **A and B need no contract change.** The source already declares the six Button variants and already states each
  trigger's Button.
- **C.** Declare `variant` on the `alert-dialog-action` sub-component. The contract's schema allows a
  sub-component to declare properties: `tabs-list` declares `variant` today. Then state `variant: "destructive"`
  on the confirm action of the examples the owner decides are destructive. Today those would be
  `ex.delete-project-confirmation` and `ex.delete-account-confirmation`.
- **Never from text.** The confirm's treatment comes from that declared property and from nothing else. A label
  that reads "Delete" does not make a button destructive, in the emitter or in the renderer. Where the property
  is absent the confirm stays primary, as shadcn/ui draws it.

### 3.2 The profile: one wider vocabulary, used in three places

- **A.** `Button.variant` carries `primary`, `secondary`, `outline`, `destructive`, `ghost` and `link`. The map is
  one to one: shadcn's `default` becomes `primary` and the other five keep their names.
- **Do not reuse the word `default`.** In today's catalog `default` means outlined. In shadcn/ui it means primary.
  A value that changes meaning between two catalog versions would silently redraw anything stored with it.
  Leaving `default` and `borderless` out of the new vocabulary makes an old value recognisable as old.
- **B.** Dialog and AlertDialog each gain `triggerVariant`, with the same vocabulary, filled from the variant of
  the Button inside the trigger. Absent in the source means shadcn's own default, `primary`.
- **C.** AlertDialog gains `confirmVariant`, filled from `alert-dialog-action`'s declared `variant`. Absent means
  `primary`.
- The mapping report then classes `Button.variant` as mapped one to one, not as lossy.

One consequence to accept knowingly: Invite people becomes a primary trigger, as its source says, drawn above an
open dialog whose own action is primary. #178 chose outline there to avoid two primary buttons on one canvas.
Following the source is the owner's stated preference, and the trigger and the action are in different regions.

### 3.3 The emitter: one release, for B and C

- **A needs no emitter change.** The vocabulary is profile data. `dspack-emit` 0.9.0 writes the profile's
  `targetEnum` into the catalog as it is, and its profile schema accepts any list of strings. DIALOG.md says A
  needs a release. It does not, though it should still ship in this change set (section 4).
- **B and C need a new selector.** The profile's selector grammar is closed: `self.text`, `self.props.<prop>`,
  `sub(<id>).text`, `.label`, `.firstText`, `.subtreeText`, `.children`, and `synthesized.action`. It can read a
  sub-component's text and never its properties. Two forms are needed:
  - a sub-component's own property, for `alert-dialog-action`'s `variant`;
  - a property of the component a trigger holds, for the Button inside `dialog-trigger` and
    `alert-dialog-trigger`.
- The routed value goes through the same value map as `Button.variant` and is checked against the destination's
  vocabulary. A value outside it should be refused, not passed through.
- Whether the new selectors are an addition to profile version 2 or a version 3 is the emitter owner's call.

**The alternative that avoids a release is not recommended.** `triggerVariant` and `confirmVariant` could be
declared as properties of the dialog itself in the contract and read with `self.props`. shadcn/ui has no such
properties, so the contract would describe an API the design system does not have. That is the kind of invention
the owner's preference rules out.

### 3.4 The renderers

- `ButtonRender` draws all six. It keeps accepting `default` as outline and `borderless` as ghost, the mapping
  #178 adds, so a surface emitted under the old catalog still draws.
- `DialogRender` and `AlertDialogRender` draw their trigger with `triggerVariant`, and fall back to outline when
  it is absent, which is today's treatment.
- `AlertDialogRender` draws the confirm with `confirmVariant`, and falls back to primary.
- `link` needs a decision: its own underlined treatment, or ghost as now.
- The focus indicator on filled buttons is fixed in the same change. Today a focused primary button's outline is
  its own near-white ink and cannot be seen on a white canvas ([REVIEW.md](REVIEW.md) section 3.5). A destructive
  button would have the same fault.

## 4. What the change touches, and why it should happen once

| Area | Effect |
|---|---|
| Emitter release | A new `@aestheticfunction/dspack-emit` version. Six workspace packages depend on `^0.9.0` and move together: `apps/agent`, `apps/composer`, `composer-core`, `contracts`, `shadcn-form-renderers`, `shadcn-renderers`. `block-bench` is on `^0.7.0` and needs its own decision |
| Toolchain pin | `TOOLCHAIN` in `apps/authority/src/engine.ts` is `{ lint: "0.5.0", emit: "0.9.0" }`, and `boundaries.test.ts` holds the installed versions to it. The pin, the lockfile and the installed version change in one commit |
| Toolchain identity | The authority's toolchain is the two versions and the prepared-gates digest. A new emitter version is a new toolchain epoch, and `toolchainSha256` changes for every project, on either design system. The prepared gates are built from the Astryx contract and profile only, so their own digest should not change. Confirm that, do not assume it |
| Catalog contract | `catalog.shadcn-v3.v0_9_1.json` and `catalog.shadcn-v3.v1_0.json` both change: a wider `Button.variant`, and three new properties. The neutral and Astryx catalogs do not |
| Digests that approvals pin | Workspace approvals pin `contractSha256`, `profileSha256` and `toolchainSha256`. A changes the profile digest. B changes the profile and toolchain digests. C changes all three. Every approved shadcn/ui v3 composition needs a stated path: re-approval, or a recorded migration |
| Profile copies | `packages/contracts/shadcn-v3.profile.json` and `apps/composer/shadcn-v3-project/shadcn-v3.profile.json` are held identical by `reference-sync.test.mjs`. Both change |
| Blocks sidecar | `apps/composer/experimental/blocks/shadcn-v3.blocks.json` binds the contract's digest (`992b51b8…`). C changes the contract, so the sidecar is re-bound and `blocks-ratchet` re-run. A and B alone do not touch it |
| Protocol | No protocol change. A catalog defines its own properties at A2UI 0.9.1 and at 1.0, and the neutral catalog already carries a wider vocabulary at both. Emit and gate both versions, re-run the protocol check, and confirm the 1.0 action message for a dialog's action is unchanged |
| Lint | `dspack-lint` 0.5.0 reads the source. A and B leave the source alone. C adds a declared property on a sub-component: confirm lint accepts it, as it does for `tabs-list` |
| Generation | The model-facing catalog offers six values where it offered three. Scripted and replay fixtures, `composer-core`'s tests, the block benchmark and the gateway corpus are regenerated or re-run |
| Deployment | A merge to `main` redeploys the production Composer. Wherever an authority is deployed, its toolchain epoch must match the Composer that is live |

Doing A alone first is possible and cheap. It is not recommended: it changes the catalog and the profile digest
once, and B and C would change them again with a toolchain epoch on top. One change set means one catalog version,
one round of re-approval and one epoch.

## 5. Acceptance, when it is done

- A table of every button on the shadcn/ui reference surfaces: what the source says, what is emitted, what is
  drawn. Every row faithful. Today that is 18 buttons, of which 5 are not: two secondary, three triggers.
- A test, failing first, for each of A, B and C, at both A2UI versions.
- A control proving the confirm's treatment ignores its label: a confirm labelled "Delete" with no declared
  variant is drawn primary, and one labelled "Continue" with `variant: "destructive"` is drawn destructive.
- A surface emitted under the old catalog still draws, with `default` outlined and `borderless` ghost.
- Contrast and focus indicators measured for all six treatments, on a light and a dark canvas.
- The default artifact's change stated, and the exhibit's: the exhibit draws through the same registry.
- The authority's boundary tests, the prepared-gates lock and the toolchain epoch shown consistent with the
  installed emitter.
- The effect on every approved composition stated, with the path taken.

## 6. Decisions for the owner

1. **C.** Should the two delete confirmations' confirm actions be declared destructive in the contract? If not, C
   closes as "primary, faithful to the source" and the catalog's prose is corrected to stop calling it destructive.
2. **The vocabulary.** The six names in section 3.2, with `default` and `borderless` retired.
3. **`link`.** Its own treatment, or ghost.
4. **The emitter release** and its selector forms, including whether the profile version moves to 3.
5. **Approvals.** Re-approve the affected compositions, or record a migration.

## 7. Placement

After #177 and #178 are merged. Before Pilot A, because a designer in Pilot A would otherwise judge shadcn/ui
surfaces on which a destructive trigger and a secondary action both look like an ordinary outlined button. It is
independent of V5 remediation in code, but V5's screens should be recorded after it, not before. If C5c-0 moves
the renderer packages first, this change is written against the moved packages.
