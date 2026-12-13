# F2: implementation plan

**The implementation plan, now under way.** Prepared during A1's independent review (decision FR-4). F2's
implementation, the emitter release work (F2-T2) and the authority's toolchain pin (F2-T3) were authorized at A2-0's
integration. The emitter work stopped at a stop condition (section 10), the owner decided F2-L as **L1**, and the
revised release candidate was accepted (section 11) and **dspack-emit 0.10.0 is published** (section 12). F2-T3
stopped at the generator's own emitter (section 13); the owner decided F2-G as **G1**, and **the generator's release
candidate, dspack-gen 0.7.1, was independently accepted** (section 14) **and is published and verified**
(section 15). **F2-T3 was then resumed and Composer's F2 implementation is complete and verified locally, as a draft
pull request from `claude/vibrant-shannon-v2fuf0` for independent acceptance** (section 16). Not merged, not
deployed; `main` is unchanged.

| | |
|---|---|
| Implements | [F2.md](F2.md), whose decisions F2-T1, F2-T4, F2-T5 and F2-T6 the owner approved (FR-4) |
| Roadmap place | A2, after A1 and before A3 ([../functional/ROADMAP.md](../functional/ROADMAP.md)) |
| Facts | Re-read for this plan at A1's reviewed head, `14af99f` (section 1) |
| Changes production | Yes. The default build's shadcn/ui buttons. The Badge correction changes production too, in its own PR before F2 (section 3, decided) |

## 1. Where things stand today

Each line was checked for this plan, not carried over from F2.md.

| Fact | Today |
|---|---|
| Installed emitter | `@aestheticfunction/dspack-emit` 0.9.0. Its repository is `aestheticfunction/dspack-emit`, a sibling of this one |
| Packages on `^0.9.0` | Six: `apps/agent`, `apps/composer`, `composer-core`, `contracts`, `shadcn-form-renderers`, `shadcn-renderers`. `block-bench` is on `^0.7.0` (F2-T5 keeps it there) |
| The authority's pin | `TOOLCHAIN = { lint: "0.5.0", emit: "0.9.0" }` in `apps/authority/src/engine.ts`. `apps/authority/test/boundaries.test.ts` holds it equal to the installed versions. `prepared-gates.lock.json` records the toolchain `{ lint 0.5.0, emit 0.9.0, runtime r1a-3 }` in its inputs |
| The shadcn/ui contract | `packages/contracts/shadcn-v3.dspack.json`, "shadcn/ui" 3.2.0, 14 examples. `alert-dialog-action` declares no properties, and its description still says "confirms the destructive action". `tabs-list` declares `variant`, so a sub-component property has precedent. *(Corrected at A2-0's integration: the declaration has precedent, but no surface can use it; lint refuses it, section 10)* |
| The profile | `shadcn-v3.profile.json`, profile version 2. `Button.variant` has `targetEnum ["default", "primary", "borderless"]`; six source values map onto three |
| The renderers | `ButtonRender` draws `default` as outline and `borderless` as ghost. `AlertDialogRender` draws `actionVariant`, then primary. Its focus is `focus-visible:ring-1`. C5c-0 has not consolidated the renderer packages, so F2 is written against `packages/shadcn-renderers` as it is |
| What the Design system page says | shadcn/ui Button: "6 variants, 3 treatments" (Default; Destructive, Outline, Secondary; Ghost, Link), asserted by `e2e/composer-v6c.spec.ts`. shadcn/ui Badge: four variants drawn as one |
| Stored messages with retired values | `packages/replay/fixtures/fixture-006.json`: three `variant: "default"` |
| Baked artifacts | `packages/contracts/out/`: 15 files. The catalogs and reports for three contracts (the neutral/Astryx catalog, the older shadcn contract, shadcn/ui v3) at 0.9.1 and 1.0, and three surfaces |

## 2. What has changed since the design

F2.md was written against `f0d1754`. Four things have happened since, and each is now part of F2's work.

1. **V6 closed with today's buttons.** Its screens of shadcn/ui artboards show three treatments. F2 retakes a small,
   named set of screens, not V6's whole collection (section 7).
2. **The Design system page measures treatments from the drawing.** After F2, shadcn/ui's Button page should show six
   treatments and no collapse note. That is an intended change to one V6c assertion (section 6).
3. **A1's provenance compares surfaces.** F2 edits the surfaces of two examples, `ex.delete-project-confirmation` and
   `ex.delete-account-confirmation`: their `alert-dialog` gains `actionVariant: "destructive"` (L1; first planned as
   `variant` on the confirm action). After that:
   - a kept replay of either, made before F2, no longer matches its source. A later replay is named after the kept
     screen, not the sample (A1's problem 5 rule: provenance never implies the content is the same);
   - an unchanged copy (Make it my screen) of either no longer equals its source, so model context sends it as new
     material (A-2);
   - the copies' `x-source` records are unaffected. They name the design system as "shadcn/ui" 3.2.0, and F2 does not
     change that version: it corrects this project's declaration of shadcn/ui 3.2.0, not the upstream version.

   All three are correct behaviour, and F2 tests them (section 5).
4. **The Badge finding** (V6c): section 3.

## 3. The Badge finding: placement

**Finding.** shadcn/ui's catalog emits Badge's `variant` as `default`, `secondary`, `outline` or `destructive`.
`BadgeRender` keys its treatments on the neutral catalog's fourteen values (`neutral`, `info`, `success` and so on),
so all four fall back to `neutral` and draw the same secondary fill. Four of the contract's examples use Badges, all
four variants between them:
- `ex.support-ticket-queue`;
- `ex.workspace-members-directory`;
- `ex.order-detail-summary`;
- `ex.import-run-status`.

Between them they author eight Badges. **The default build draws two of them**, and draws those two alike:
`ex.order-detail-summary`'s "Delivered" (`secondary`) and `ex.import-run-status`'s "Needs attention"
(`destructive`), in both A2UI versions. `ex.support-ticket-queue`'s three are emitted as table-cell text, and
`ex.workspace-members-directory` is not emitted under the current profile. *(Corrected when A2-0 was built: this
paragraph first said all eight were drawn. See [../badge-rendering/BADGE.md](../badge-rendering/BADGE.md).)*

**What correcting it touches:** only `BadgeRender`. It needs four more keys, `default`, `secondary`, `outline` and
`destructive`, with shadcn/ui's own treatments. None collides with the neutral catalog's fourteen. It needs no emitter,
contract, profile, pin or runtime version, so it does not change `toolchainSha256`, and no approval is re-checked.

**Assessment.** It is neither part of F2's design nor a catalog correction:
- **Not a catalog correction:** the catalog is right. Waiting for a later catalog programme would leave production
  drawing four meanings alike for no reason.
- **Not F2's change set:** F2 is the owner-approved button-emphasis change, with a toolchain transition and a round of
  re-checks. Badge needs neither. Folding it in would widen an approved design, and would tie a renderer-only fix to a
  sibling-repository release.

**Recommendation (decision F2-B):** its own small production PR, **A2-0**, before F2, in the pattern of #177 and #178.
It would have failing-first tests, before-and-after screens of the four examples and the Design system's Badge page,
and the usual post-merge checks. If the owner prefers one PR, it can instead be the first commit of F2's PR, kept
separately identifiable. Either way it stays "with the renderer work", as FR-4 asks.

**Decided** at the owner's acceptance of the A1 review: **its own PR, A2-0, before F2**. It restores all four declared
treatments from the design system's own visual semantics, with no catalog, emitter or governance change. Before it is
implemented: confirm its effect on governed confirmation surfaces and any renderer-review requirement, and keep
before-and-after evidence of the eight Badges in the four packaged examples. Not started; it does not start during
A1's correction.

**Authorized** at A1's integration and built as A2-0, its own draft PR, separate from F2. The evidence covers the two
Badges actually drawn and all four variants side by side; the record is
[../badge-rendering/BADGE.md](../badge-rendering/BADGE.md).

**An input for F2 found while building A2-0.** In the dark appearance, white text on the theme's unmodified
`--destructive` is 2.77:1, below the 4.5:1 AA threshold. A2-0 draws the destructive Badge the way shadcn/ui does in
dark (`bg-destructive/60`), which measures above 5.7:1. The shadcn/ui Button's `destructive` variant uses the same
unmodified pair today, so F2's destructive treatment should be checked for contrast in dark, likely with the same
softening. Nothing in A2-0 changes the Button.

## 4. Sequence

Each step starts only on the authorization named.

| Step | What | Where | Needs |
|---|---|---|---|
| **0** | Re-measure F2's button table on today's `main`: every button on the shadcn/ui reference surfaces, with what the source says, what is emitted and what is drawn, at both A2UI versions. F2.md counted 18 buttons, 5 unfaithful, at `f0d1754` | This repository, as F2's first failing-first test | F2's implementation authorization |
| **A2-0** | The Badge correction (section 3) | This repository, its own PR | Decision F2-B |
| **1** | The emitter release, E1 to E7 together, proposed as 0.10.0 | `aestheticfunction/dspack-emit`, its own PR and release process | **F2-T2.** This session's GitHub access covers this repository only, so the sibling repository is attached with push access at that point |
| **2** | Before the release is cut: E7 shown from a packed build of the candidate (`npm pack`), installed into a scratch copy of this repository. Catalogs, messages and reports are byte-identical for every contract that uses none of E1 to E5 (the neutral/Astryx catalog and the older shadcn contract), at both versions, and the prepared gates' artifact digest is unchanged | Scratch worktree; nothing committed here | Part of step 1 |
| **3** | F2's PR in this repository, in separately identifiable commits (section 4.1) | This repository | F2's implementation authorization and **F2-T3** |
| **4** | Merge, then the usual checks: main CI, production deployment, default-artifact comparison, hosted AI off, authority absent, local-only isolation, performance watch | `main` | The owner's acceptance of F2's head |

**Stop conditions.** Any of these is reported to the owner, not worked around:
- **E7 fails:** the prepared gates' artifact digest would change, so the authority transition is larger than F2.md
  says;
- **Lint 0.5.0 refuses `alert-dialog-action`'s new property;** *(reached, section 10; resolved by the owner's
  decision F2-L, L1: the property is on the compound, and lint 0.5.0 accepts it)*
- **shadcn/ui 3.2.0's `AlertDialogAction` cannot be described truthfully,** whether it takes the treatment as a
  `variant` property or through `buttonVariants` (F2.md section 3.1);
- **Any existing assertion would need weakening.**

### 4.1 F2's commits in this repository

1. **Failing-first tests**: F2.md section 7's eleven and section 5's additions, against today's code.
2. **The toolchain, one commit (F2-T3)**:
   - the six packages move to `^0.10.0`, with the lockfile;
   - `TOOLCHAIN` in `apps/authority/src/engine.ts` **and in `packages/worker-runtime/src/engine.ts`**, which keeps
     its own copy and its own lock (found at the release-candidate checkpoint, section 11);
   - both locks rebuilt with `--update-lock`;
   - `boundaries.test.ts` and `worker-runtime`'s baseline test stay green.
3. **The contract and profile** (F2.md 3.1 and 3.2; under L1, `actionVariant` on `alert-dialog`):
   - lint run on the result;
   - the blocks sidecar re-bound to the new contract digest, and its ratchet re-run.
4. **The renderers** (F2.md 3.4):
   - the six treatments;
   - `link` with full target size;
   - trigger and confirm emphasis;
   - the 2 px offset focus ring.
5. **Regenerated artifacts**:
   - `packages/contracts/out/`;
   - the demo assets;
   - `fixture-006`, regenerated from its recorded request or retired with a stated reason, never hand-edited;
   - the P0 conformance baseline, re-recorded with the change stated.
6. **The record, evidence and screens.**

## 5. Tests beyond F2.md section 7

F2.md's eleven stand. These are added for what has changed since:

12. **Design system:** shadcn/ui Button's page shows six treatments, each named once, and no collapse note.
    Astryx's Button page is unchanged (four treatments).
13. **A1, a kept replay:** a kept replay of `ex.delete-account-confirmation` made under the old contract is, after F2,
    played under its own name. Its `x-source` record is unchanged.
14. **A1, model context:** an unchanged copy of the same example is sent as new material once its source has changed.
    A copy of an example F2 does not touch is still left out.
15. **Thumbnails:** a stored surface emitted under the old catalog draws in the shared Thumbnail, inert, with the
    re-check sentence where checks are shown (F2.md 3.5).
16. **The performance budget:** element counts exact, timings inside the watch ranges.

**If A2-0 lands:**
- Badge's four variants are four treatments on its page;
- the four examples draw them apart;
- the neutral catalog's fourteen Badge treatments are unchanged.

## 6. Existing assertions expected to change

Each is an intended consequence of an approved decision, named here in advance. Each will be explained in its commit.

| Test | Today | After | Decision |
|---|---|---|---|
| `e2e/composer-v6c.spec.ts`, "shadcn/ui Button: three treatments for six source variants…" | 3 treatments, collapse note | 6 treatments, no note | F2 decision 2 |
| `e2e/composer-v6c.spec.ts`, "shadcn/ui Badge: … one treatment" | 1 treatment | 4 treatments | F2-B; changes in A2-0, before F2 |

Two renderer tests in `packages/shadcn-renderers/src/shadcn-v3-surface.test.tsx` keep their assertions:
- "default, primary and borderless are three different buttons" becomes the test that old-catalog surfaces still draw.
  The renderer keeps drawing `default` as outline and `borderless` as ghost.
- "ex.expense-report-form: a `default` button is not drawn as the primary one" still holds: "Save draft" is emitted as
  `outline` instead of `default`, and is still drawn outlined.

Their titles and comments are reworded to say so; their assertions stay. Other assertions may turn out to depend on
the three-value vocabulary when the suites run against the new one. Each is listed the same way, in the PR, before it
is changed.

## 7. Verification and cost

- **Sibling repository:** its own CI on its PR.
- **This repository:**
  - focused runs while implementing (the renderer unit tests, the contract and gate tests, the V6c spec, the
    shadcn/ui browser specs);
  - one full local regression;
  - one exact-head CI run.
- **Default build:** compared with `main`'s file by file. The demo assets and the renderer chunk change, by design;
  every other difference is explained.
- **Screens:** a named set, in both appearances, at 1440 and 390 px:
  - shadcn/ui Button's Design system page;
  - both delete confirmations;
  - Invite people's dialog (its primary trigger);
  - a Build artboard with several button treatments;
  - keyboard focus on a filled button.

  V6's collection is not retaken.
- **Chromium only here.** The Safari, VoiceOver and iOS scripts gain F2's steps (contrast and focus on the six
  treatments). They are run on real devices under A8, not here.

## 8. Authorizations F2 needs

| # | Authorization | Status |
|---|---|---|
| F2-T1, T4, T5, T6 | The design | Approved (FR-4) |
| — | F2's implementation in this repository | **Authorized** at A2-0's integration; **stopped** at section 10's stop condition |
| F2-T2 | The emitter release in `aestheticfunction/dspack-emit` | **Authorized** within L1's revised scope. The revised candidate is ready (section 11); its draft PR and exact-head CI come next, then targeted independent acceptance before anything is merged, tagged or published |
| F2-T3 | The authority's toolchain pin moving with `composer-core` | **Authorized**, in F2's PR after the emitter is published. Rehearsed in scratch only (section 11) |
| **F2-B** | The Badge correction as its own PR, A2-0, before F2 | **Done**: merged (`07b6cdf`) and closed |
| **F2-L** | Where a confirm's emphasis is declared, now that lint refuses sub-component properties (section 10) | **Decided: L1**, a property on the `alert-dialog` compound. L2 and L3 not pursued; no dspack-gen change |

## 9. Not in F2

- C5c's runtime version and profile overlay (its own transition, after F2; F2-T4).
- Renderer package consolidation (C5c-0).
- Catalog expansion, including Astryx Dialog's Standard and Fullscreen reference specimens and native Tabs.
- Any change to Astryx's contract, profile or renderers.
- Any server approval, publication or authority deployment.

## 10. Stopped: lint refuses a property on a sub-component

F2 was authorized at A2-0's integration (F2-T2 and F2-T3 included). Its emitter work reached the release-candidate
checkpoint and then **met the second stop condition in section 4: lint refuses `alert-dialog-action`'s new property.**
Nothing is published, tagged or merged, the emitter's PR is not opened, and nothing in this repository changed
because of it.

**What was built first.** On `aestheticfunction/dspack-emit`, branch `claude/f2-button-emphasis` (pushed; no PR,
which is why no CI ran), from main `86b55d5` (0.9.0):

| Commit | What |
|---|---|
| `c03c2ca` | E1 to E7's tests, written first: 21 of 24 failed against 0.9.0 (the three that passed are the E6 misspelling control and both E7 locks) |
| `3ade4f8` | E1 to E5: property reads, value maps, closed vocabularies, report honesty for routed properties |
| `e18c86c` | 0.10.0 as a release candidate: docs, changelog and version; no dependency change |

On that branch: the emitter's 414 tests pass, types check, both A2UI versions validate, the json-render, sync and pack
checks pass, and the packaged pair emits byte-identical catalogs, messages and reports with 0.9.0 and the candidate.
E7's eight digests of Composer's production shadcn/ui profile are locked and unchanged.

**The finding** ([evidence/lint-sub-component-props.txt](evidence/lint-sub-component-props.txt), with its script).
Under the authority's lint, dspack-gen 0.5.0, gate S2 refuses **any** property on **any** sub-component:
"sub-component 'alert-dialog-action' does not declare props in this contract", even with F2's contract, which
declares it. Both delete confirmations pass S2 today and fail it with `variant: "destructive"` on their action.

- **It is not an old-version gap.** dspack-gen 0.6.0 and 0.7.0, the latest published, have the same rule.
- **It is the toolchain's design, not an oversight.** dspack-gen's generation schema, the grammar models are held to,
  gives every sub-component no properties at all (`branch(sub.id, null, …)`), and lint matches it. Composer's own
  Astryx contract records the same rule: "sub-components carry no props under grammar-constrained generation". A
  model could never state a confirm's variant on `alert-dialog-action`, even if lint allowed it.
- **Section 1's precedent was wrong.** `tabs-list` does declare `variant`, but no example uses it, and a surface that
  does fails S2 the same way (the evidence's control). The declaration exists; the toolchain does not let a surface use
  it. F2.md section 3.1 said lint "must accept the new sub-component property, as it does `tabs-list`'s. Confirm by
  running it, before the release is cut." Running it is what found this.

**What still holds.**
- **E2 to E7 are unaffected.** A trigger's emphasis is read from the `button` inside `alert-dialog-trigger` or
  `dialog-trigger`. `button` is a component, so its `variant` is in the grammar and checked by lint today. All five
  unfaithful buttons in F2's scope (below) are `button` components, inside a trigger or on their own, so the stop
  condition blocks none of them; it blocks only a confirm's declared emphasis.
- **The prepared gates' digest.** It is a hash of the Astryx artifact alone (catalogs, companions, gates and
  validators). Neither the emitter's nor lint's version enters it; they enter only the lock's `inputs.toolchain`. So
  any option below keeps the artifact digest, as section 4 planned. Each still changes `toolchainSha256`.
- **The button table**, re-measured on `07b6cdf` ([evidence/button-table-07b6cdf.txt](evidence/button-table-07b6cdf.txt)):
  per A2UI version, five buttons unfaithful in F2's scope (both delete triggers, "Start a return", the Invite people
  trigger, "Open full profile"), two outside it (the Sheet trigger, the Alert's action), the same at both versions.
  Both confirm actions are faithful **today**: the source gives the action no variant, and shadcn/ui draws that as its
  default. A destructive confirm is F2-T1's design decision, which the examples must state.
- **Upstream, AlertDialogAction takes no `variant`.** shadcn/ui 3.2.0's `AlertDialogAction` is
  `<AlertDialogPrimitive.Action className={cn(buttonVariants(), className)} …>`: its treatment comes through
  `className={buttonVariants({ variant })}`. Whatever carries the declaration must describe it that way.

**Options for the owner** (decision F2-L):

| | Where the confirm's emphasis is declared | Emitter candidate | Toolchain | Truthful to shadcn/ui |
|---|---|---|---|---|
| **L1** (recommended) | A property on the compound, `alert-dialog`, for example `actionVariant`, described as how shadcn/ui applies it (`className={buttonVariants({ variant })}` on `AlertDialogAction`), with an `x-drift` note as Astryx's data-properties already carry | E1 dropped; E3/E4's value map and default extended from property reads to `self.props` reads. E2, E5, E6, E7 unchanged | **No dspack-gen change**: the compound's property is in the grammar and lint checks its six values | Yes, with the drift stated, as the contract already does elsewhere |
| L2 | On `alert-dialog-action`, as planned | As built | **A dspack-gen release**: lint and the generation grammar admitting declared sub-component properties, for every contract; a second toolchain change (lint) alongside the emitter's | Yes |
| L3 | Not declared yet: F2 ships six variants and trigger emphasis; confirms stay as the source draws them (primary) | E1 dropped; the rest as built | No change | Yes |
| L4 | Inside the action, as a nested `button` (`asChild`) | As built (E2 reads it) | No change | **No**: `AlertDialogAction` would merge `buttonVariants()` with the Button's own classes, and the contract says the action takes text |

**Recommendation: L1.** It keeps F2-T1's explicitly declared destructive confirms, lets a model state them (L2 needs
a grammar change to do that), needs no new dspack-gen release, and is honest about shadcn/ui's API. It changes F2.md
section 3.1's placement and the release candidate (E1 out, E3/E4 widened), so the candidate's checks and its tests
are redone before the reviewer sees it.

**Not yet done, held for the decision:** the packed candidate installed in a scratch copy of this repository, its
byte-identity for the Astryx and older shadcn contracts at both versions, and the lock rebuilt with the new emitter
version. They test the candidate, and the decision changes it. *(The owner decided **L1**; all three were then done
on the revised candidate, section 11.)*

**Acceptance criteria F2 adds at the owner's direction**, beside F2.md section 7's tests (whose item 8 already asks
for 4.5:1 text and a 3:1 focus ring for all six treatments on a light and a dark canvas):
- **The destructive Button's text contrast** in both appearances and over the supported backgrounds (page, card,
  dialog). Unsoftened, dark `--destructive` under white text is 2.77:1 (A2-0's measurement); F2's destructive
  treatment must reach 4.5:1, as A2-0's Badge does with its softened fill.
- Six visibly distinct treatments; trigger and confirm emphasis; focus visibility and target size; both A2UI versions;
  stored-message compatibility; A1's provenance and model-context behaviour when the two delete examples change; the
  exact approval and toolchain transition, never carrying approval across a changed identity.

## 11. L1 adopted: the revised release candidate

The owner decided F2-L as **L1** and kept F2-T2 and F2-T3 in effect within the revised scope: E1 removed, E3 and E4
extended to the compound's own `self.props` read, E2, E5, E6 and E7 kept, the release still 0.10.0. No lint release,
grammar change, protocol change, authority deployment or activation. F2.md is revised to match (sections 3.1 to 3.3,
7 and 8), with the invalid `tabs-list` precedent corrected.

**The representational difference, recorded.** shadcn/ui 3.2.0's `AlertDialogAction` takes no `variant`; a destructive
confirm is written `className={buttonVariants({ variant: "destructive" })}`. DSPack states that variant as the
compound's `actionVariant`, because the grammar gives a sub-component no properties. The contract says so in the
property's `x-drift` note. **The sub-component-property limitation** (a design system whose sub-components carry their
own design properties) is recorded as a future architectural consideration for catalog expansion and repository
import, ROADMAP section 7.8. No dspack-gen change is authorized.

### 11.1 The candidate

On `aestheticfunction/dspack-emit`, branch `claude/f2-button-emphasis`, after the first candidate (`e18c86c`,
section 10):

| Commit | What |
|---|---|
| `45b295d` | L1's tests, written first. The confirm route becomes a `self.props.actionVariant` read with a value map, a default and `requires: "sub(alert-dialog-action)"`; E1's spelling must now be refused |
| `1ab3a26` | One more refusal test, and two corrections to the new tests (a 1.0 catalog states its properties directly; the undeclared-property refusal is matched by its two facts, not their order). No existing assertion changed. Against `e18c86c`, 36 of the 42 tests fail |
| `9ac63d0` | The implementation: E1's selector removed; a `self.props` read opts in to the property read when it carries `valueMap`, `default` or `requires`; `requires` parsed, checked against the compound's declared sub-components and evaluated over the compound's subtree; contract validation checks that every value the contract allows reaches the destination's vocabulary; E5 reports a verbatim read `maps-cleanly` and a mapped one `synthesis-defaults` |
| `9e23116` | The changelog and the profile guide, rewritten for L1, with E1's withdrawal stated |

Packed: `aestheticfunction-dspack-emit-0.10.0.tgz`, sha256 `8d2fcb20…c43826`, 131 files; packing `9e23116` again gives
the same bytes. No dependency changed.

### 11.2 The owner's semantic requirements, each tested

All at both A2UI versions where the requirement concerns output, in `src/f2-button-emphasis.test.ts` (42 tests).

| Requirement | How it is shown |
|---|---|
| Declared by the designer, never inferred from labels | A "Delete" confirm with no `actionVariant` is `primary`; a "Continue" confirm with `destructive` is `destructive` |
| Accepted by the existing lint and grammar | dspack-gen 0.5.0 passes both deletes with `actionVariant: "destructive"`; 14 of 14 examples keep their verdicts; the grammar offers the six values on `alert-dialog` ([evidence/lint-compound-action-variant.txt](evidence/lint-compound-action-variant.txt)) |
| `confirmVariant` is a structural enum, not bindable | Both catalogs declare `{ "type": "string", "enum": [the six] }` with no dynamic type; a binding `{ path }` is refused at emission |
| Undeclared means `primary` | An alert dialog stating nothing, or `default`, is emitted `confirmVariant: "primary"` |
| Declared `destructive` maps to `destructive` whatever the label | As above, and the rest of the AlertDialog instance is exactly today's production instance |
| Invalid values and bindings fail closed | `"fancy"` and a binding are refused, naming the route, the selector and the value; an invalid value is refused even when the dialog has no confirm action |
| No confirm synthesized for an emphasis | With the action removed, the messages equal the unstated case: no `confirmVariant`, no `confirmLabel`, one `surface-prop-dropped` warning naming `alert-dialog-action`, and a `dropped` fidelity entry |
| Multiple dialogs, nested structures | Three sibling dialogs each carry their own; a nested dialog is flattened into the outer one, as today, and never lends its emphasis to it |
| Profile errors fail closed at load | `requires` naming a sub-component the compound does not declare, an undeclared property, a value map that leaves a contract value outside the vocabulary, `requires` on a non-property route, two selectors, an open destination, and E1's spelling are all refused |
| Renderer precedence and old catalogs | Unchanged in the emitter; the renderer's `confirmVariant`, then `actionVariant`, then primary is F2's renderer work (F2.md 3.4, test 6) |
| Confirmation messages and execution unchanged | Every property of every instance other than the emphasis is identical, the confirm action included (below, and test 10 in F2.md) |

### 11.3 The checkpoint

Evidence in [evidence/rc-l1/](evidence/rc-l1/README.md).

| Check | Result |
|---|---|
| Emitter tests, types, both A2UI versions, json-render, sync, pack | 28 files, 432 tests pass; types check; the CLI transforms at 0.9.1 and 1.0; every json-render gate passes; the contract pins are in sync; every pack smoke passes |
| Lint and grammar acceptance of the revised examples | As in 11.2 |
| Packed candidate in a scratch copy of this repository (`07b6cdf`) | Installed for the six `^0.9.0` consumers only; `block-bench` stays on 0.7.0 |
| Byte-identity | **36 of 36 identical**: catalog, report (JSON and Markdown), mapping and every packaged example's messages for Astryx, the older shadcn contract and today's production shadcn/ui pair, at both versions |
| Prepared gates | **Artifact digest unchanged**, `038449ff…`, in both locks (the authority's and `worker-runtime`'s). Only `inputs.toolchain.emit` changes, 0.9.0 to 0.10.0, once `TOOLCHAIN` moves and each lock is rebuilt with `--update-lock` |
| Toolchain identity and approvals | `toolchainSha256` changes (`42eae5b4…` to `47e0106a…`); contract and profile digests do not. An approval made under 0.9.0 reads "needs re-check" with only "toolchain" changed, the host will not show it until re-checked, and gates prepared under one version are refused under the other. **Nothing carries over silently.** Installing the emitter without moving the pin fails the authority's and `worker-runtime`'s own tests |
| Older emitters | The published 0.9.0 **refuses at load** each new route feature (`valueMap`, `default`, `requires` on a route) and F2's whole revised profile. The candidate loads them, and refuses a route that cannot translate every contract value. The Button's six values alone are profile-only and load under 0.9.0, as F2.md section 2 found |
| E5 for C5c | Sufficient. C5c's verbatim `Switch.checked` route: 0.9.0 reports `cannot-represent` with a false dropped-property warning; the candidate reports `maps-cleanly`, "carried verbatim", with no warning. The bindable catalog slot is identical under both |
| What F2's revised pair changes | In the 14 packaged examples, only the emphasis: six Buttons get their source's variant, the two delete dialogs gain `triggerVariant: "destructive"` and Invite's dialog `triggerVariant: "primary"`, both deletes gain `confirmVariant: "destructive"`. Every other property is identical; the three declared casualties are refused the same way |
| Consumers' unit suites against the candidate | composer-core 1,019, contracts 2, shadcn-renderers 51, shadcn-form-renderers 37, agent 66, Composer 1,319 of 1,320 (below) |

**The unchanged artifact digest and the changed toolchain identity are different things.** The artifact is the gates
the authority runs, built only from the Astryx contract and profile, and it is byte-identical. The toolchain identity
is part of every approval's pins, and it changes. That is why each approval needs a person again, even though the
gates themselves did not change.

### 11.4 Observations, not corrected here

- **A timing-dependent Composer test.** `experimental/workspace/withdrawal.test.ts`, "through the authority, the same
  interleaving keeps both…", asserts which of two concurrent withdrawals reaches the shared record first. It failed
  twice in a row with the candidate installed (both withdrawals kept, generation 2, order reversed), then passed 4 of 4;
  with 0.9.0 installed it passed 3 of 3. A withdrawal does not use the emitter. Recorded for its own small fix; it is
  outside F2.
- **A misleading refusal message.** With `TOOLCHAIN` moved but the lock not rebuilt, `prepare-gates` rightly refuses,
  but says "the artifact built from these inputs (038449ff…) is not the one the lock names (038449ff…)": the same
  digest twice, because only the recorded toolchain differs. A wording fix for F2's PR or later; the refusal itself is
  correct.
- **A second pin.** `packages/worker-runtime` keeps its own `TOOLCHAIN` and lock. F2's toolchain commit moves both
  (section 4.1).

### 11.5 What happens next

1. The emitter branch is pushed and its **draft PR** opened, with this evidence; its exact-head CI runs.
2. **Targeted independent acceptance** of the candidate. Nothing is merged, tagged or published before it.
3. After acceptance and the owner's word: merge, tag and publish 0.10.0 (F2-T2).
4. Then F2's PR in this repository (section 4.1), with F2-T3's pin move against the published package.

Acceptance criteria F2 adds under L1, beside section 10's: the confirm's emphasis is the alert dialog's declared
`actionVariant`, read through the published emitter; a dialog without a confirm action carries no confirm emphasis;
the two delete examples' new surfaces flow through A1's provenance and model-context rules as section 5 describes.

## 12. F2-T2: releasing 0.10.0

The owner accepted the targeted independent review of the candidate (`00d3e04`, preserved unedited in
[../f2-emitter-rc-review/](../f2-emitter-rc-review/REVIEW.md); 36 of 36 checksums verify) and authorized F2-T2. F2-T3,
Composer's dependency, the two toolchain pins and both prepared-gates locks are **not** moved.

### 12.1 Done

| Step | Result |
|---|---|
| Release gates | PR #48 at the accepted head; exact-head CI green (run 48961908036, 432 tests); `main` has no branch protection, rules or rulesets; no review threads; version 0.10.0; no `v0.10.0` tag; the registry's latest is 0.9.0 and 0.10.0 does not exist |
| Release housekeeping | One release-only commit, `7de6c70`, dates the changelog heading, as 0.8.0's and 0.9.0's release commits did. `CHANGELOG.md` is not in the package (`files`: `dist`, `src`, `LICENSE`, `README.md`), and packing `7de6c70` gives the reviewed bytes exactly (`8d2fcb20…c43826`). Its CI: green (run 48967569385, 432 tests) |
| Merge | Squash-merged, as the repository's releases are, pinned to `7de6c70`: **`2017b47`**, parent `86b55d5`. Its tree is `7de6c70`'s; against the accepted `9e23116` the only difference is the changelog heading |
| Main CI | Green on `2017b47` (run 48967715017, 432 tests, every step) |

### 12.2 The tag and the release

Pushing the annotated tag `v0.10.0` from this session was refused by its git proxy (HTTP 403), and creating it through
GitHub's REST API was refused by the session's API proxy ("Write access to this GitHub API path is not permitted
through this proxy", HTTP 403). Neither was retried or worked around. **The owner pushed the tag.**

| Check | Result |
|---|---|
| Tag | Annotated tag object `938b8f116cc4abb12bfb9260eb1b6af830a92318`, `v0.10.0`, message "dspack-emit 0.10.0: button emphasis for dspack-studio F2 (L1)", pointing at `2017b4709a1c777c10bbfaf0c4a98eb433d4f405` |
| Release workflow | Run 48971698382 (push of tag `v0.10.0`, commit `2017b47`): success. Tag matches package.json, `npm ci`, demo install, 432 tests, build, `npm publish --access public` with provenance (Sigstore transparency-log index 4369533162) |
| Main CI on `2017b47` | Run 48967715017, success (`test`; the `publish` check also succeeded) |
| Registry | `@aestheticfunction/dspack-emit@0.10.0`, `latest` = 0.10.0, 131 files, gitHead `2017b47`, shasum `a1261a801299eee6c217d4ea93cd6d7c9f03a9f4`, tarball https://registry.npmjs.org/@aestheticfunction/dspack-emit/-/dspack-emit-0.10.0.tgz. The first lookup right after publishing returned 404; it resolved within a minute |
| Published tarball | SHA-256 `8d2fcb208aedb9c77144311f2829e45cb028657b42ec2d98a4e2b61c0ac43826`, byte-identical to the reviewed package. There is no archive-level difference to account for |
| File by file | All 131 files identical to the review's `evidence/out/packed-0.10.0-file-hashes.txt`; no file added, missing or changed |
| Install and boundary smoke | The emitter's own `scripts/pack-test.sh`, run against the registry package (only its build and pack lines replaced): pack-and-install, profile-as-data, v2, browser-boundary, bin and strict-surface smokes all OK |

Evidence: `f2/evidence/release-0.10.0/`.

**Composer is unchanged.** dspack-studio `main` is still `07b6cdf`; no emitter dependency, authority pin,
worker-runtime pin or prepared-gates lock moved, and no F2 Composer PR exists. F2-T2 is complete. F2-T3 (Composer's
dependency, the authority's pin, the locks and F2's Composer PR) waits for its own authorization.

### 12.3 Observations recorded at the release, not part of it

| Observation | Where it goes |
|---|---|
| The concurrent-withdrawal assertion (`withdrawal.test.ts`) depends on which hash settles first | A separate maintenance item |
| `prepare-gates` prints the same digest twice when only the recorded toolchain differs | A targeted wording fix in F2's Composer PR |
| A nested alert dialog's confirm label can come from the inner dialog's action, while the emphasis is the outer's own (review O-1) | An existing limitation, not an L1 regression; kept for future compound-support work |
| A verbatim route cannot carry one binding valid at both A2UI versions (review section 8) | C5c's own design |
| Browser and renderer acceptance of the six variants, trigger and confirm emphasis, focus and contrast | F2's Composer PR |

## 13. F2-T3: stopped at the generator's own emitter

F2-T3 (Composer's integration) is stopped before its pull request. The accepted design cannot be integrated as
written: the generator Build runs carries its own emitter, and that emitter refuses the revised profile. This is the
stop condition "the implementation requires a material deviation from the accepted F2 design". Nothing is pushed to a
pull request, merged or deployed.

### 13.1 Done before the stop (commits on `claude/vibrant-shannon-v2fuf0`, no pull request)

| Commit | What | State |
|---|---|---|
| `72e00f4` | Dependency only: the six consumers on the published `^0.10.0`, both toolchain pins, both prepared-gates locks. `block-bench` stays on `^0.7.0` | Complete. Checkpoint in 13.2 |
| `e68d43b` | Failing-first tests: renderer, provenance, lock diagnostic, two browser specs | Complete. Results before any fix in [evidence/t3/failing-first/](evidence/t3/failing-first/) |
| `7f6aee1` | The gate preparation's refusal lists what differs, not one digest twice | Complete. 6 of 6 tests; refusal and exit code unchanged ([before](evidence/t3/failing-first/prepare-gates-diagnostic-before.txt), [after](evidence/t3/failing-first/prepare-gates-diagnostic-after.txt)) |
| `f4462d4` | Renderer: six treatments, trigger and confirm emphasis, link, focus ring, dark destructive | Complete at unit level: 105 of 105. Not yet checked in a browser |
| `92eac91` | Contract and profile (L1), copies in `packages/contracts`, blocks sidecar re-bound | **Not integrable**: 13.3 |

### 13.2 The dependency-only checkpoint (`72e00f4`)

| Check | Result |
|---|---|
| Installed package | The registry's `@aestheticfunction/dspack-emit@0.10.0`, not a packed substitute |
| Existing outputs | 36 of 36 catalogs, messages and reports byte-identical between 0.9.0 and 0.10.0 ([identity-compare.txt](evidence/t3/dependency-only/identity-compare.txt)) |
| Prepared-gates artifact digest | Unchanged, `038449ff6372c0dff99a5ed419a311418f8e9ea87046f98568eb11fa2620aea6`, in both packages |
| Toolchain identity | Changes: `42eae5b4…` under 0.9.0, `47e0106a…` under 0.10.0 |
| Approvals | Each approval made under 0.9.0 reads "needs re-check"; none carries over ([transition-result.txt](evidence/t3/dependency-only/transition-result.txt)) |
| Prepared gates from the previous toolchain | Refused: the authority's boundary test fails before the pin moves and passes 17 of 17 after; `prepare-gates` exits 1 in both packages until the lock is rebuilt deliberately |
| Unit suites | All pass: contracts 2, shadcn-renderers 51, composer-core 1,019, shadcn-form-renderers 37, agent 66, worker-runtime 19, authority 418 (3 skipped), Composer 1,320 |

### 13.3 What stopped it

**Build generates through dspack-gen's `runPipeline`, and dspack-gen brings its own emitter.** Composer pins
dspack-gen 0.5.0, which depends on `dspack-emit ^0.7.0`. So there are two emitters in the workspace:

| Emitter | Used by | Version today | After `72e00f4` |
|---|---|---|---|
| Composer's own (`composer-core`'s emit seam, the renderers' tests, the Design system, the reference corpus, the authority) | Named in the toolchain identity | 0.9.0 | 0.10.0 |
| The generator's (inside dspack-gen 0.5.0) | Build, in the browser and in the local agent: its gate after lint, and the messages Build's artboard draws (`surfaceMessages`, through `agui-bridge`) | 0.7.0 | 0.7.0 |

Emitter 0.7.0 does not know the routes F2 adds, and refuses the whole profile when it loads it:

```
ProfileParseError: profile v2 surface syntax is invalid (2 issues): /surface/routes/6/from/0:
'sub(alert-dialog-trigger).label.props.variant' is not a selector …
```

With the revised profile, measured ([evidence/t3/generator-emitter/](evidence/t3/generator-emitter/)):

| Check | Result |
|---|---|
| The pinned generator's pipeline on the 14 shadcn/ui examples | 11 throw `ProfileParseError`; the other 3 are the declared casualties, refused before the profile is read |
| Composer's unit suite | 11 of 1,332 fail: the shadcn-v3 blocks ratchet (9, this error) and the generation request goldens (2, see 13.5) |
| In the application | Every Build in a shadcn/ui project would end in this error, in the default build too |
| Astryx | Unaffected: its profile is unchanged |

Refusing is the correct behaviour for an older emitter, and the release review confirmed it for 0.9.0. What nobody
checked is that an older emitter is still on Build's path. The plan (sections 1 to 9), the release-candidate
rehearsal (11.3) and the release review all ran Composer's suites with the candidate installed **and today's
profile**, and checked the revised examples with lint alone. The pipeline was never run with the revised profile until
the blocks ratchet did it here.

No published generator can read the revised profile either: the latest, dspack-gen 0.7.0, depends on
`dspack-emit ^0.9.0`, and 0.9.0 refuses it the same way.

### 13.4 What was measured for the options

A scratch copy of each generator, with a chosen emitter beneath it. Nothing in the repository's install was changed.

| Generator | Emitter beneath | Today's Astryx (6 examples) | Today's shadcn/ui (14) | Revised shadcn/ui (14) |
|---|---|---|---|---|
| 0.5.0 (pinned) | 0.7.0 (as installed) | 6 pass | 11 pass, 3 declared casualties | 11 thrown |
| 0.5.0 | 0.10.0 | Identical, byte for byte | 13 identical; **`ex.orders-table-loading` now fails** | 10 pass, 3 casualties, the same 1 fails |
| 0.7.0 (latest) | 0.9.0 (as published) | 6 pass | 11 pass, 3 casualties | 11 thrown |
| 0.7.0 | 0.10.0 | Identical to 0.7.0 over 0.9.0 | Identical to 0.7.0 over 0.9.0 | 11 pass, 3 casualties |

The one failure under 0.5.0 over 0.10.0 is structural, not a defect in either package. Generator 0.5.0 emits one set of
messages and checks it against both A2UI versions' catalogs; since emitter 0.8.0 the 1.0 catalog is its own, and a
0.9.1-form Spinner (`aria-label`) is not valid in it
([detail](evidence/t3/generator-emitter/orders-table-loading-gen-0.5.0-over-0.10.0.txt)). Generator 0.7.0 was written
for that and passes.

### 13.5 A second, smaller consequence: the generation request goldens

`apps/composer/app/hosted-build.test.ts` hashes the request Build sends a model against
`packages/block-bench/results.json`. The contract is part of that request, and F2 adds `actionVariant` to
`alert-dialog` and to the two delete examples, so the two shadcn-v3 generation hashes change. That is the intended
effect of L1 (a model is offered the six values), and it would follow under any option below. F2.md's file table says
`block-bench` is unchanged, which is right for its goldens (source surfaces) and its emitter dependency, and wrong for
these two request hashes. Re-recording them is a hash update only: no model is called.

### 13.6 Options (decision F2-G)

| | What | Needs | Leaves |
|---|---|---|---|
| **G1** (recommended) | A dspack-gen patch release, 0.7.1, whose only change is its dependency: `dspack-emit ^0.10.0`. Composer's generator and both lint pins move from 0.5.0 to it, as a third isolated commit in this same toolchain transition | A dspack-gen change and release, with its own checkpoint (byte-identity of lint verdicts, request bytes and pipeline reports for today's contracts) and review, as the emitter had. The lint pin moves, so the toolchain identity changes for a second reason; approvals already need a re-check under F2 | One emitter everywhere. It also ends today's split, where the toolchain identity names 0.9.0 while Build's messages come from 0.7.0 |
| G2 | No release: move Composer to the published dspack-gen 0.7.0 and add a workspace override that puts emitter 0.10.0 beneath it | The same lint-pin move as G1, and an override: the generator would run over an emitter it was not published with, in this repository only | A standing override to remove later; the identity would say "gen 0.7.0" for a combination nobody published |
| G3 | Keep dspack-gen 0.5.0 and override its emitter to 0.10.0 | Nothing released; no lint-pin move | **A regression**: any surface with a Spinner fails A2UI 1.0's instance gate in Build (13.4). Not recommended |
| G4 | Hold F2's contract and profile. Integrate only what stands alone: the dependency move, the diagnostic and the renderer | Nothing | No visible change: the catalog still carries three treatments. F2 waits for the generator |

Not offered: handing the generator a cut-down profile its emitter can read while Composer draws from the full one. It
would put two profiles behind one project and gate a surface against a catalog other than the one it is drawn with.

G1 and G2 both contradict two standing instructions: "do not change dspack-gen" (G1) and "no additional lint
release" / the lint pin staying at 0.5.0 (both). That is why this is the owner's decision and not an implementation
detail.

### 13.7 Decisions taken so far without explicit guidance

For the eventual completion report; none is final until the pull request is reviewed.

1. The dependency commit comes before the failing-first tests (the plan, 4.1, had tests first), so the dependency-only
   transition can be assessed on its own.
2. `fixture-006` is an Astryx fixture and F2 does not touch it; left as found.
3. Composer stores no emitted messages, so there is no stored-message re-check to test. Compatibility is tested by
   drawing a catalog from before F2 and by the instance gates.
4. Buttons draw their keyboard ring in `--foreground`, not `--ring`: measured in Chromium, `--ring` is 2.62:1 against
   the light canvas, under the 3:1 required. The theme token is unchanged; other controls' rings stay as they are and
   are recorded as an observation.
5. The 3:1 is measured against the gap and the surface around the button, not against every button fill.
6. A source value already in the catalog's vocabulary (`actionVariant: "primary"`) passes the released emitter; the
   contract's closed enum at the lint gate refuses it. A test that assumed the emitter refuses it was corrected, and a
   lint-gate test added (`f2-source-vocabulary.test.ts`).
7. Buttons are 36px high, shadcn/ui's own size: above WCAG 2.2 AA's 24px, below the 44px Composer uses for its chrome.
8. The default build's Preview and Build's artboard draw A2UI 0.9.1 only, so A2UI 1.0 browser evidence comes from the
   experimental reference corpus.
9. `Design system`'s model test now expects six treatments at the catalog level, the same planned change as the
   browser test's.

### 13.8 Not done

Browser verification of the renderer; before-and-after screens; contrast and focus measurements in the record; the
full regression; artifact checks; the Safari, VoiceOver and iOS script steps; the pull request and its CI. They wait
for F2-G, because every one of them depends on Build drawing the revised catalog.

## 14. F2-G decided: G1, and the generator release candidate (dspack-gen 0.7.1)

**Status: a review-ready generator candidate; nothing merged, tagged or published.** The owner accepted the F2-T3 stop
report and decided F2-G as **G1**. The candidate is the draft pull request aestheticfunction/dspack-gen#62 at
`b0df6bb`, with exact-head CI green (run 48985917752). **Nothing in this repository changed** but these records: the
generator and lint pins are not moved here until the package is independently accepted, published and verified.
Evidence: [evidence/g1/](evidence/g1/).

### 14.1 The owner's decisions

| | Decision |
|---|---|
| F2-G | **G1.** A supported dspack-gen release compatible with the published dspack-emit 0.10.0, proposed as 0.7.1. This **supersedes** the earlier restriction against a dspack-gen dependency release and a lint-pin transition for F2. It does not authorize grammar expansion, unrelated generator features, or publication before independent acceptance |
| The F2 work so far | Preserved as it stands: `72e00f4` to `c1723ae` on `claude/vibrant-shannon-v2fuf0`. Not reverted, not merged, no broken pull request |
| Before the release | A measured 0.5.0 → 0.7.0 compatibility assessment, on clean installs, with scripted adapters only. Stop for a decision if the upgrade needs unrelated behaviour changes, materially raises model-request cost, weakens governance or breaks compatibility. **None of the four occurred** (14.3) |
| The candidate | Based on 0.7.0; the emitter dependency and lockfile, the version and changelog, targeted regression tests, and explained expected-output updates only (there were none). Failing-first coverage, including a Spinner at A2UI 1.0 |
| The generator-to-Composer path | The packed candidate through Composer's actual Build pipeline in a scratch copy, not lint alone (14.5) |
| The lint and toolchain move | Rehearsed in scratch only, kept distinct from the emitter-only checkpoint of 13.2 (14.6) |
| `block-bench` | The affected deterministic shadcn/ui request records in `results.json` may be regenerated offline when the contract lands, with their content compared, byte counts and token estimates updated, historical evidence preserved, and its emitter dependency kept. **Two request-hash changes were expected; anything more is reported before it is accepted.** There is more: 14.7, decision F2-BB |
| Still required before Composer's acceptance | Every F2 browser, accessibility, provenance, generated-artifact, governance and performance check. Not started as a substitute for the generator work |
| Provisionally accepted | The foreground-coloured focus ring (13.7, item 4), subject to measured contrast and fidelity. `fixture-006` left unchanged (item 2). The corrected source-value test must prove refusal through the whole governed pipeline: it does, in the generator's own suite (14.4) and Composer's (`f2-source-vocabulary.test.ts`) |
| Not authorized | Merging, tagging or publishing the generator; committing the generator and lint transition here; a Composer deployment; hosted AI; C5c; a wider grammar; A3 |

### 14.2 Methods: the external skills used

Read from clones of the three repositories; nothing installed, no script of theirs run, none of their defaults followed
where they would merge, publish, deploy or call another model. Revisions are newer than the pins in
[../METHODOLOGY.md](../METHODOLOGY.md), which stay as that record's.

| Collection | Revision read | Used | How |
|---|---|---|---|
| gstack (`garrytan/gstack`) | `151bdac2f13520e14cfba15f6d3e56b6116b9863` | `ship`: pre-flight, tests, version and changelog steps. `review`: the scope-drift check and the critical pass | The candidate's diff was checked against "dependency only" file by file; the changelog entry says what does and does not change; the version follows the repository's own precedent (0.3.1) |
| pstack (`cursor/plugins`, folder `pstack`) | `c6a1d764ee9eb0308ee099e17c04e566c76128b9` | `blast-radius`; the principles attack-the-premise, prove-it-works, explain-the-number, sequence-verifiable-units, fix-root-causes, encode-lessons-in-structure | The premise attacked: "the toolchain Composer names is the toolchain that runs". It had failed twice (the lint rule, then the generator's emitter) and failed a third time here (`block-bench`, 14.7). Every changed number is attributed to one cause (generator, emitter or contract). The lesson is in structure: the generator's pack test and a unit test now state which emitter the package resolves |
| tstack (`t3dotgg/tstack`) | `1b7c50ecfdd85154180fa0282a75a7f635ea451e` | `file-pr` | The pull request leads with the problem, then the change, then the verification |

Not used: `arena`, `council` and `swarm` (other models); gstack's browser and deploy skills; `ci-audit` and
`test-audit` (not this task). Two lines of `file-pr` were not followed: naming the model in the pull request (this
repository's rule forbids it) and opening it ready for review (the owner asked for a draft).

### 14.3 Compatibility: dspack-gen 0.5.0 → 0.6.0 → 0.7.0 → the candidate

Clean `npm` installs of each published version, and the same deterministic probe over each
([evidence/g1/assessment/](evidence/g1/assessment/)): Composer's Astryx contract (6 examples), the shadcn/ui
production pair as on `main` (14 examples) and the F2 pair. Per example: a fresh run, each A2UI version alone, 1.0
messages, a refinement, a repaired run, an exhausted repair, no repair budget; plus an adapter failure and a
non-surface answer. A recording adapter keeps the exact request a model would receive. No model, no network.

| Compared | Result |
|---|---|
| Runtime requirements and dependency tree | Identical across 0.5.0, 0.6.0 and 0.7.0 but for the generator's version and its emitter (0.7.0, 0.7.0, 0.9.0) |
| Public exports | 0.6.0 adds the `./theme` subpaths; 0.7.0 adds none. Nothing removed. The browser-safe entry is unchanged |
| Built files | 0.5.0 → 0.6.0: no change under `dist/`. 0.6.0 → 0.7.0: the orchestrator, the new `emitter-gates` module and the report's type. `dist/{core,repair,adapters,audit,eval}` is byte-identical from 0.5.0 to the candidate |
| Lint rules, findings, severities, verdicts | Identical |
| Generation schema, compiled context, contract digest | Identical |
| System prompt, few-shot examples, model request bytes | Identical, fresh and refining |
| Repair loop and terminal refusals | Identical: the same attempts, repair text, outcomes and exit codes |
| Pipeline events | The same sequences |
| Audit report | **Changed in 0.7.0, for runs that emit:** each validation states `instancesGated`; the catalog of the version the messages are not written in is gated at A1 and A2 and no longer at A3. Under 0.5.0 that second A3 was a duplicate, because emitter 0.7.0's "1.0" catalog had the 0.9.1 components |
| A2UI 0.9.1 and 1.0 | 0.9.1 messages by default, as before. `a2uiMessageVersion: "1.0"` is opt-in and Composer does not pass it |
| Emitter 0.9.0 → 0.10.0 beneath 0.7.0 | Nothing differs for today's contracts |
| Published 0.7.0 → the packed candidate | Nothing differs for today's contracts. For the F2 pair, 66 of 66 emitting runs go from thrown to passed |
| The F2 contract's own effect (same generator and emitter) | Each generation request grows by 603 bytes (the `alert-dialog` line in the system text, +75; the `actionVariant` enum in the schema, +528), and by 695 and 741 for the delete intent, whose few-shot examples now declare it. Over the 22 recorded requests: +13,496 bytes of 4,970,683 (0.27%), +3,059 of 1,179,899 estimated tokens (0.26%). Direct lint is identical; emitted messages change for 8 examples |

**The four stop conditions.** Unrelated behaviour: none; the one difference from 0.5.0 is the report's gate list, and
no Composer test depended on its old shape. Model-request cost: unchanged by the generator; +0.27% from F2's contract,
which is F2's intended effect. Governance: not weakened; the removed check was a duplicate, and Composer's own emit
seam already gates messages only against the catalog of their own version. Compatibility: nothing breaks for today's
contracts.

**Who reads the changed report shape here.** The receipt view in `apps/web` lists gates per version, so it will show
A1 and A2 for the 1.0 catalog; `apps/agent`'s fixture recorder and `agui-bridge` pass it through.

### 14.4 The candidate

aestheticfunction/dspack-gen#62, branch `claude/emit-0.10-compat`, two commits on `main` (`3cf66d5`):

| Commit | What |
|---|---|
| `c15135a` | Tests first: `src/run/emit-0.10-f2.test.ts` (15 tests) and `fixtures/f2/`, byte copies of this repository's F2 contract and profile at `92eac91` with their hashes. On dspack-emit 0.9.0, 10 of the 15 fail: 9 with the `ProfileParseError` of 13.3 and 1 on the declared range. The 5 that pass are refusals made before the profile is read |
| `b0df6bb` | Version 0.7.1; `@aestheticfunction/dspack-emit` `^0.10.0`; the lockfile's own version, the declared range and the emitter's entry, nothing else; the changelog; the pack test now requires exactly one dspack-emit in the packed install, at 0.10, and runs the F2 pair through it |

No generator source changed. The tests cover, through the complete pipeline: both delete confirmations with their
declared emphasis; the six confirm emphases and the omitted one; the six Button variants; refusal at lint gate S2 of
an out-of-vocabulary value, of a catalog-vocabulary value in the source position and of a data binding, with exit 2
and nothing emitted; refusal of emphasis on the action sub-component; a repaired run; the three declared casualties;
and a Spinner surface gated at A2UI 0.9.1 and, with 1.0 messages, at 1.0.

| Check | Result |
|---|---|
| `npm test` | 22 files, 198 tests pass; no golden or expected output changed |
| `npm run test:pack` | Passes, including the new emitter step |
| Build, lint CLI golden (exit 2), CLI smoke, `check:sync`, eval golden and thresholds | Pass |
| Packed candidate | `aestheticfunction-dspack-gen-0.7.1.tgz`, SHA-256 `8bc0b160453f4a4229818d74eb8adc4cc15744caa85f347669deb6b27968b2a6`, 98 files; repacking gives the same bytes. Against published 0.7.0 only `package.json` (version, emitter range) and `CHANGELOG.md` differ |
| Exact-head CI on `b0df6bb` | Run 48985917752: `test` (198 tests, pack test with the emitter step, every other step) and `demo-e2e` (the flagship demo against dspack-emit's `main`, 1 passed) both succeed |
| Version | A patch, on the repository's precedent: 0.3.1 only admitted dspack-emit `^0.6.0` |

`demo:e2e` was not run locally; CI ran it.

### 14.5 Through Composer, in scratch

Two scratch copies, neither committed. **S1** isolates the generator: `main` (`07b6cdf`) with published 0.7.0 in the six
generator consumers and both lint pins at 0.7.0. **S2** is the integration: the F2 branch (`c1723ae`) with the packed
0.7.1 candidate in the same six and both lint pins at 0.7.1.

| | S1: `main` + generator 0.7.0 | S2: the F2 branch + the packed candidate |
|---|---|---|
| Resolution | — | Composer, the agent, `apps/web`, the authority, `worker-runtime` and `composer-core` resolve generator 0.7.1, whose emitter is 0.10.0, **the same physical copy** as the direct emitter. No override |
| Unit suites | Every suite passes with the counts of `main`, and no assertion changed. So the generator alone moves no request record | Every suite passes but two things F2's contract causes (14.7): the two request-record tests in `apps/composer` (1,330 of 1,332 pass) and `block-bench`. The nine blocks-ratchet tests that stopped F2-T3 pass |
| Type checks | — | Pass, every package |
| Prepared gates | The committed lock is refused; rebuilt, only `lint` changes; artifact digest unchanged | 14.6 |

**Build in a browser (S2, Chromium, emulation only):**

| Suite | Result |
|---|---|
| Default build, and the default-artifact check | Builds; 30 files clean of all 98 markers |
| The smoke project (the whole in-browser Build loop: propose, S1 to S3, repair, emit, render, refine; replay; flows; export and import; Astryx through the same product) | All pass |
| F2's button spec on the default build | Pass: six different buttons on a page, a card and a dialog in both appearances, each label at 4.5:1; the shipped confirmations and triggers in light; a press dispatching what it did; the link-styled button; 390 px. **Fail, 9:** the keyboard-ring tests (an outline is still drawn beside the ring), one hover contrast in light, and two dark-appearance fills |
| The layer-order spec | 1 of 13 fails: it looks for `button.bg-primary`, which F2's renderer no longer draws |
| Agent mode (the local agent's pipeline in Node) | 90 of 90 pass |
| Experimental build, eight Build and Design system specs (F2's experimental button spec, V6b, blocks, the reference corpus at 0.9.1 and 1.0 for both design systems, V6c, A1, renderer fidelity, receipts) | 99 of 101 pass. **Fail, 2:** the axe scan of the Button component page, light and dark: its stage now scrolls and holds nothing focusable (`scrollable-region-focusable`). The likely cause is the page drawing six treatments where it drew three; not checked against a build without F2's contract |

The twelve failures are in F2's renderer, its tests and the Design system page that draws its result, all written
before a browser could draw the revised catalog. None involves the generator: they are CSS, selectors and a page's
height. They belong to F2's Composer verification (13.8), which the owner asked not to begin here, and are recorded so
that work starts from them. The browser runs had `block-bench` on the candidate's toolchain in the scratch copy (14.7);
it takes no part in what a browser draws. Not run: the rest of the experimental suite, the local-only build, any
browser but Chromium. Summaries: [evidence/g1/browser/](evidence/g1/browser/).

### 14.6 The lint and toolchain transition, rehearsed in scratch

Kept apart from 13.2's emitter-only checkpoint: that one is committed (`72e00f4`); this one is not, and will not be
until the generator is published.

| | `main` | Emitter only (13.2, committed) | With the candidate (scratch) |
|---|---|---|---|
| Generator | 0.5.0 | 0.5.0 | 0.7.1 |
| Lint pin (authority and `worker-runtime`) | 0.5.0 | 0.5.0 | 0.7.1 |
| Emitter | 0.9.0 | 0.10.0 | 0.10.0 |
| The generator's own emitter | 0.7.0 | 0.7.0 | 0.10.0 |
| Prepared gates' artifact digest | `038449ff…0aea6` | the same | the same |
| Toolchain identity | `42eae5b4…7766` | `47e0106a…f502` | `0ae459ed…3a76` |

| Check | Result |
|---|---|
| The committed locks against the moved pins | Refused in both packages, naming the field: the lock says lint 0.5.0, the inputs give 0.7.1; and that every server approval needs a person again |
| Locks rebuilt | Pass; the only line that changes is `lint`; the artifact digest matches the committed one |
| Approvals | An approval made under `main`'s toolchain and one made under the emitter-only checkpoint both read current before, and **needs re-check** (`changed: ["toolchain"]`) under the candidate's. The host refuses to show the composition until it is re-checked; the re-check passes and pins the new identity. Nothing carries over |
| Stale prepared gates | Gates prepared under either earlier toolchain are rejected by a governor on the candidate's, and the reverse |
| Generation-time and authority-time lint | Both import the lint from the same package, 0.7.1, whose lint code is byte-identical to 0.5.0's |
| Generated output | The generator alone: none changes but the report's gate list (14.3). The contract: F2's intended changes. Unexpected: one recorded value in `block-bench` (14.7) |

So a designer's approvals are re-checked twice in name but once in practice: the emitter and the lint pin move in the
same pull request here, each in its own commit.

### 14.7 `block-bench`: more than two hashes, and it cannot keep its emitter

**The correction.** The stop report said "two shadcn/ui request hashes". It is two *tests*. The schema is part of every
request, so the F2 contract changes **all 22** recorded shadcn/ui generation requests, and some recorded outputs and
drafts. The owner authorized two and asked to be told of more before accepting them; nothing is committed.

**The finding.** `block-bench` reads the shipped shadcn/ui contract, profile and blocks from `apps/composer`, and loads
the profile with **its own** emitter, 0.7.0. That emitter refuses the revised profile. At `c1723ae`, eight of its tests
fail and four of its suites cannot load. Section 13.3 counted only Composer's own suite and missed this; F2-T5's premise
(F2.md: "a benchmark harness, not a reader of the catalog") is wrong. So `results.json` cannot be regenerated, and the
package's tests cannot pass, while it stays on emitter 0.7.0 and reads the live profile.

**Measured, in scratch, with `block-bench` on generator 0.7.1 and emitter 0.10.0** and its own `bench` script
([evidence/g1/block-bench/](evidence/g1/block-bench/)):

| Cause | What changes in `results.json` |
|---|---|
| The toolchain alone (`main`'s contracts) | **One value of about 1,500:** `ex.orders-table-loading` at A2UI 1.0, gate A3, `true` → `false`. Its messages are written in the 0.9.1 form, and a 0.9.1 Spinner is not a valid instance of the real 1.0 catalog; under emitter 0.7.0 the "1.0" catalog was the 0.9.1 one, so the old `true` compared a thing with itself. Requests: 0 of 320 values. Astryx: nothing |
| F2's contract alone (same toolchain) | shadcn/ui requests: 158 of 320 values, in all 22 generation records (hash, bytes, system, schema and message sizes, token estimates); the 4 planning records are unchanged. Outputs: 16 of 201 values (the two delete examples and others whose buttons now carry a variant). Drafts: 5 of 110. Parity: none. Astryx: nothing |

The request content was compared, not only its hash: the system text changes in one line (the `alert-dialog`
description); the schema gains the `actionVariant` enum in six places; the few-shot messages change only for the delete
intent, whose two examples now declare `actionVariant: "destructive"`. Totals over the 22: body bytes 4,970,683 →
4,984,179 (+0.27%); estimated tokens 1,179,899 → 1,182,958 (+0.26%). These are deterministic regenerations; no model ran,
and the recorded live runs, which carry their own toolchain identity, are not touched.

With that toolchain and the regenerated records, `block-bench` passes 292 of 292 and Composer's request-record tests
47 of 47.

**Decision F2-BB, put to the owner** (decided as **BB1**: 14.10):

| | Option | Consequence |
|---|---|---|
| **BB1 (recommended)** | Move `block-bench` to the generator and emitter Composer uses (0.7.1, 0.10.0) and regenerate its deterministic records with its own script | One toolchain everywhere. The records change as measured above: F2's 22 requests and their outputs, and the one A3 value, which becomes true to the 1.0 catalog. Reverses "keep block-bench's emitter", and F2-T5 |
| BB2 | Keep its emitter; give it a frozen copy of the pre-F2 contract and profile; move the request-record oracle for Build's tests somewhere that follows the live contract | The benchmark stops measuring the product's contract. More code than BB1 |
| BB3 | Edit the hashes by hand and leave its tests failing | Not acceptable: the owner ruled it out, and so do the tests |

### 14.8 Corrections to earlier records

| Record | Was | Is |
|---|---|---|
| The F2-T3 stop report, and 13.5 | Two shadcn/ui request hashes change | Two tests; 22 request records, and outputs and drafts (14.7) |
| 13.3 | Eleven of Composer's 1,332 tests fail at `c1723ae` | Also eight of `block-bench`'s, with four suites unable to load |
| F2.md, F2-T5 | `block-bench` does not read the catalog, so it can stay on its emitter | It loads the shipped profile with its own emitter (14.7) |
| 13.4, option G1 | "Under G1 … the first step is measuring what else differs" | Measured: 14.3 |

### 14.9 Risks, decisions taken without the owner, and what comes next

**Risks and limits.**

- The candidate's fixtures are a snapshot of a contract that is not yet on this repository's `main`. If F2's contract
  changes before it merges, the generator's fixture is stale, not wrong: it still proves the emitter's range.
- The generator's pack test names emitter 0.10 on purpose, so the next emitter move must change it deliberately.
- `apps/composer` keeps an alias to generator 0.6.0 for the theme compiler, which brings an unused emitter 0.7.0 into
  the lockfile. It emits nothing. Moving the alias to 0.7.1 would remove it; not done, not asked.
- The receipt view in `apps/web` will list A1 and A2, not A3, for the catalog of the version the messages are not in.
- Twelve browser failures in F2's own renderer work are now known (14.5). None is fixed.
- Chromium only. No real device, Safari or assistive technology.
- The independent reviews of the emitter did not cross this boundary; this record is the first evidence that does.

**Decisions taken without explicit guidance.**

1. The candidate carries the F2 contract and profile as fixtures (11,000 lines of JSON) so its tests can run without
   this repository. The alternative, a small synthetic profile, would not prove the shipped one loads.
2. The pack test asserts which emitter the package resolves. That is a test change beyond "targeted regression tests"
   in the narrowest reading; it is the structural form of the lesson that stopped F2-T3.
3. Scratch S1 was added to separate the generator's effect from the contract's.
4. `block-bench` was moved to the candidate's toolchain **in scratch only**, to measure 14.7.
5. The 0.7.1 changelog heading says "unreleased", as the emitter's did before its release commit.

**Next, each needing the owner's word.**

1. Targeted independent acceptance of aestheticfunction/dspack-gen#62 at `b0df6bb`.
2. Release housekeeping, merge, the tag (which this session cannot create: the owner pushed the emitter's), publication
   by the release workflow, and verification of the published package against the packed candidate's file hashes
   ([evidence/g1/candidate/packed-0.7.1-file-hashes.txt](evidence/g1/candidate/packed-0.7.1-file-hashes.txt)).
3. ~~Decision F2-BB~~: decided, BB1 (14.10).
4. Then, here: the generator and lint pins in their own commit, `block-bench` moved and regenerated (14.10), F2's renderer corrections and
   the whole of 13.8, and the draft pull request.

### 14.10 F2-BB decided: BB1

The owner decided F2-BB as **BB1** on the report of 14.7. **Nothing is done yet**: the move and the regeneration are held
until dspack-gen 0.7.1 is independently accepted, published and verified, and then belong to F2's Composer pull request.
aestheticfunction/dspack-gen#62's review target, `b0df6bb`, does not change for it.

| | Decision |
|---|---|
| F2-BB | **BB1.** `block-bench` moves to the generator and emitter Composer uses, in F2's integration |
| Supersedes | The earlier rule that `block-bench` keeps its emitter (F2-T5's dependency boundary, FR-4), and the limit of two regenerated request records (14.1) |
| Accepted as measured | The 22 affected shadcn/ui generation request records, and the request-byte increase of 0.27% (14.7) |
| Versions | The **published and verified** dspack-gen 0.7.1 and dspack-emit 0.10.0; never the packed candidate or a local copy |
| How | Regenerate the deterministic records with `block-bench`'s own script (`pnpm --filter @dspack-studio/block-bench bench`). No hash is edited by hand to satisfy an assertion |
| Preserved | The recorded live-model results, which carry their own toolchain identity, and the benchmark's method |
| Explained | Every changed measurement and gate verdict, attributed to the toolchain or to F2's contract, as 14.7 did in scratch. The one verdict expected to change is `ex.orders-table-loading` at A2UI 1.0, gate A3, `true` → `false`. Anything beyond what 14.7 measured is reported before it is accepted |
| Not allowed | A live model or any inference cost; a frozen pre-F2 contract kept only to hold an older dependency (BB2) |

In F2's Composer pull request this is its own commit, after the generator and lint pins and before the renderer
corrections, so the regenerated records can be checked against 14.7's measurements on their own.

## 15. Releasing dspack-gen 0.7.1

**Status: published and verified.** (Written first at "merged; not tagged": 15.8 records the tag, the release and the
verification.) The owner accepted the independent review of the candidate
([../f2-g1-generator-review/REVIEW.md](../f2-g1-generator-review/REVIEW.md), from `d7e36ab`, preserved unedited) and
authorized the release. Everything up to the tag is done and verified. **This session cannot create the tag**: the git
transport and the REST API both refused it through this session's proxy, as they did for dspack-emit 0.10.0, so it
waits for the owner. Composer is unchanged. Evidence: [evidence/release-0.7.1/](evidence/release-0.7.1/).

### 15.1 The owner's decisions at the release authorization

| | Decision |
|---|---|
| The release | Merge, tag, publish and verify dspack-gen 0.7.1 from aestheticfunction/dspack-gen#62, accepted at `b0df6bb` |
| Release housekeeping | Date the changelog heading (the changelog is in the package). The only packaged difference allowed from the reviewed candidate; no new review for it; anything more needs renewed acceptance |
| The tag | Annotated `v0.7.1` on the verified merge commit, after main CI. The REST API is allowed if the git transport refuses and the credentials legitimately permit it; no repeated attempts after a refusal |
| Publication | Only through the release workflow; stop and report if the tag does not start it |
| F2-BB1, added | `block-bench` emits messages **separately for each A2UI version** and validates each against its own catalog (the review's S-2, option 1). Not the misleading cross-version comparison, and not its bare `false` as though Spinner were unsupported at 1.0. Failing-first tests; genuine invalid instances still fail; passed, failed and not-executed gates stay distinct; records regenerated by the established script; the changed method explained; live-model history preserved; no historical outcome silently rewritten; no model calls. A correction to benchmark validity, not a redesign. **Recorded now, implemented with BB1** (15.5) |
| The twelve browser failures | F2 Composer acceptance requirements: six keyboard focus, one destructive hover contrast, two dark-canvas fills, one stale layer-order selector, two scrollable-region keyboard access (14.5) |
| The review's optional nits | Do not justify another candidate cycle |
| The theme alias | Recorded apart from the runtime emission path; no theme-dependency consolidation in this release (15.6) |
| Not authorized | Composer's generator and lint pins; BB1; the twelve failures; the F2 Composer pull request; dspack-emit; any generator behaviour; hosted AI; inference; a deployment; C5c; A3 |

### 15.2 Preflight

| Check | Result |
|---|---|
| The review | Read; its 50 recorded checksums verify (52 files) |
| aestheticfunction/dspack-gen#62 | At the accepted `b0df6bb`, base `3cf66d5` (`main`), mergeable, no reviews or review comments, no blocking finding in the review |
| Exact-head CI on `b0df6bb` | Run 48985917752: `test` and `demo-e2e` succeed |
| Protections | `main` is not protected and the repository has no rulesets; nothing to satisfy or bypass |
| Version and conflicts | `package.json` 0.7.1; no `v0.7.1` tag; the registry lists up to 0.7.0 |
| Release workflow | `.github/workflows/release.yml`, active: on a `v*` tag, checks the tag against `package.json`, runs `npm ci`, `npm test` and `npm run build` on Node 24, and publishes with provenance through npm trusted publishing |

### 15.3 The release-ready commit

`e315df62ebc9f65db9fd0946e3e479b00ad2bca1` on `claude/emit-0.10-compat`, "release: 0.7.1". Its whole diff
([evidence/release-0.7.1/release-commit-diff.txt](evidence/release-0.7.1/release-commit-diff.txt)):

```diff
-## 0.7.1 — unreleased
+## 0.7.1 — 2026-12-12
```

The date follows the repository's convention (`## 0.7.0 — 2026-11-29`).

| Check | Result |
|---|---|
| Packed twice | SHA-256 `11c68afdce971c969c9916f552ab5e44272b75e31d59300d58f5a1c223ccce3f` both times, 98 files |
| Against the reviewed candidate's 98 file hashes (the PR's list, which equals the reviewer's) | **97 identical; only `CHANGELOG.md` differs**, and only in that heading line. `package.json`, every export, every dependency and all production source are byte-identical |
| The F2 pipeline from an install of this package | 13 of 13 checks pass (the verification script below, run before publication to prove the script itself) |
| Exact-head CI on `e315df6` | Run 49000932762: `test` and `demo-e2e` succeed |

### 15.4 Merge, main CI and the tag

| Step | Result |
|---|---|
| Merge | Squash, as releases 0.4.0 to 0.7.0 were, pinned to `e315df6`: `1d427e0318d9b171130e9d01195d3cee52cf63b3`, "chore: dspack-emit ^0.10.0 (0.7.1) (#62)". Parent `3cf66d5`. **Its tree equals the release-ready tree** (`07d3486e…`). As with every earlier merge, GitHub records the merging account as its author |
| Main CI on `1d427e0` | Run 49001102299: `test` and `demo-e2e` succeed |
| The tag, by git | Annotated tag made locally on `1d427e0`; `git push` refused with HTTP 403 by this session's proxy |
| The tag, by the REST API | Creating the tag object refused: "Write access to this GitHub API path is not permitted through this proxy" (HTTP 403). Not retried |
| Left behind | Nothing: the local tag was deleted, no remote tag or ref exists, no release workflow ran, and the registry's latest is still 0.7.0 |

A correction: the authorization recalls the REST API as "used successfully for the emitter release". It was refused then
too (12.2); the owner pushed `v0.10.0`.

**For the owner, from a clone of dspack-gen after `git fetch origin main`:**

```bash
git tag -a v0.7.1 1d427e0318d9b171130e9d01195d3cee52cf63b3 -m "dspack-gen 0.7.1: dspack-emit ^0.10.0 (dependency only)"
```

```bash
git push origin v0.7.1
```

**After the tag, prepared and proven on the release-ready package:**
[evidence/release-0.7.1/published-verify.sh](evidence/release-0.7.1/published-verify.sh) downloads the registry's
0.7.1 into an empty directory, records its tarball hash and per-file hashes for comparison with
[release-ready-file-hashes.txt](evidence/release-0.7.1/release-ready-file-hashes.txt), installs it, asserts exactly one
dspack-emit (0.10) with no override, runs the pack test's own smokes (lifted verbatim from `scripts/pack-test.sh`), then
[published-f2.mjs](evidence/release-0.7.1/published-f2.mjs): the generator's F2 test file case for case through the
published package's public exports, covering both delete confirmations, the six confirm emphases and the omitted one,
the six Button variants, refusals at S2, the action sub-component, repair, the three casualties, every other example,
and the Spinner and a delete confirmation at A2UI 1.0. The workflow packs on Node 24, so the comparison is file by
file, not by tarball hash. Registry integrity, the `gitHead` and the provenance attestation are read from the registry.

### 15.5 F2-BB1's added correction: version-correct validation in `block-bench`

What the review found (its section 6): `block-bench` emits each example once, in the 0.9 form, and validates those
messages against both catalogs. Against the real 1.0 catalog, 0.9-form Spinner messages fail A3, so the record says
"Spinner fails at 1.0" when the truth is "this check compared one version's messages with another version's catalog".
Under emitter 0.7.0 the comparison happened to pass because the "1.0" catalog was the 0.9.1 one.

The decision, for BB1's commit in F2's Composer pull request:

1. Emit each example once per A2UI version (0.9.1 messages, and 1.0 messages through the emitter's own 1.0 form), and
   validate each only against its own version's catalog.
2. Tests first: the current comparison fails a test that states the new rule; a genuinely invalid 1.0 instance still
   fails A3 against the 1.0 catalog; passed, failed and not-executed gates remain three distinct states.
3. Regenerate the deterministic records with `pnpm --filter @dspack-studio/block-bench bench`, and explain in
   `RESULTS.md` what the per-version columns now compare.
4. The expected effect: `ex.orders-table-loading`'s 1.0 A3 stays `true`, now for a real reason, instead of turning to
   the misleading `false` measured in 14.7. Any other change is reported before it is accepted.
5. Recorded live-model runs and historical outcomes are not rewritten. No model is called.

### 15.6 The theme alias, apart from emission

`apps/composer` keeps `dspack-gen-theme: npm:@aestheticfunction/dspack-gen@0.6.0` for the theme compiler only. That
package declares dspack-emit `^0.7.0`, so the lockfile holds an emitter 0.7.0 beneath the alias. **It is not on the
emission path**: the theme code imports no emitter (the review checked), and every runtime emission and gate in Build,
the agent, the authority and `worker-runtime` resolves the generator's own 0.10.0. Moving the alias is a separate
theme-dependency question; it is not part of this release or of F2.

### 15.7 What is left before F2-T3 resumes

1. ~~The owner pushes `v0.7.1`~~: done (15.8).
2. ~~The published package verified~~: done (15.8).
3. Then, with the owner's authorization: Composer's generator and lint pins in their own commit; BB1 with 15.5; the
   twelve browser failures; the rest of 13.8; and F2's draft Composer pull request.

### 15.8 Published and verified

| Check | Result |
|---|---|
| Tag | Annotated `v0.7.1` (tag object `0443c60`), pushed by the owner, message "dspack-gen 0.7.1: dspack-emit ^0.10.0 (dependency only)", on `1d427e0318d9b171130e9d01195d3cee52cf63b3`, the verified merge commit |
| Release workflow | Run 49005966715, started by the tag: tag matches `package.json`, `npm ci`, `npm test`, build and "Publish (public, with provenance)" all succeed |
| Main CI | Run 49001102299 on `1d427e0`: both jobs succeed |
| Registry | `@aestheticfunction/dspack-gen@0.7.1`; `latest` now 0.7.1; `gitHead` `1d427e0`; 98 files; declares dspack-emit `^0.10.0`, other dependencies as in 0.7.0 |
| Integrity | The downloaded tarball's SHA-512 equals the registry's `sha512-oqHoEXgS…03y7Q==` and its SHA-1 the registry's `a63301f9…3bbc` |
| Provenance | SLSA v1 and npm publish attestations for that SHA-512, built by `.github/workflows/release.yml` at `refs/tags/v0.7.1`, source commit `1d427e0`, invocation run 49005966715 |
| Tarball | SHA-256 `11c68afdce971c969c9916f552ab5e44272b75e31d59300d58f5a1c223ccce3f`: **the same bytes as the release-ready package packed here**. The Node 24 release environment made no archive-level difference |
| File by file | All 98 files equal the release-ready hashes. Against the reviewed candidate, only `CHANGELOG.md` differs (the authorized heading). Nothing unexplained |
| Installed | A clean install resolves dspack-gen 0.7.1 and exactly one dspack-emit, 0.10.0, beneath it; no override |
| Package-boundary smokes | The pack test's own smokes against the registry install: root, `./core`, `./adapter-types`, `./theme`; types; theme packaging; the emitter step. All OK |
| F2 through the published pipeline | 13 of 13: both delete confirmations (trigger and confirm destructive, gated per version), six confirm emphases and the omitted one as primary, six Button variants, S2 refusals of out-of-vocabulary, catalog-word and bound emphasis, the sub-component refusal, repair, the three casualties, the other 11 examples, the Spinner at 0.9.1 by default and at A2UI 1.0 with 1.0 messages (A1 to A3 against the 1.0 catalog), and a delete confirmation at 1.0 |

No discrepancy. Evidence: [evidence/release-0.7.1/](evidence/release-0.7.1/) (`published-verify.txt`,
`published-file-hashes.txt`, `published-vs-release-ready.txt`, `published-vs-reviewed.txt`, `installed-tree.txt`,
`attestations.json`).

## 16. F2-T3 resumed: Composer's F2 implementation, review-ready

**Status: implemented and verified locally; a draft pull request, for independent acceptance. Not merged, not
deployed.** With both packages published and verified (sections 12 and 15), the owner authorized F2-T3's resumption
through a review-ready pull request: the generator and lint transition, BB1 with its version-correct validation, the
twelve browser failures, and the rest of F2's acceptance evidence. Evidence:
[evidence/t3-resume/](evidence/t3-resume/) and [evidence/bb1/](evidence/bb1/).

### 16.1 The owner's authorization, and what it keeps out

| | |
|---|---|
| Authorized | Composer's generator consumers to `^0.7.1` and both lint pins, in their own commit, from the published registry packages; both prepared-gates locks rebuilt by their own script; BB1 (`block-bench` on Composer's generator and emitter, each A2UI version's messages gated against that version's catalog, deterministic records regenerated by the bench script); all twelve browser failures; the six treatments measured in a browser; the contract-to-renderer path through Build itself; generated artifacts, provenance and governance evidence; the full regression; a draft pull request with exact-head CI |
| Held | The existing commits and their failing-first evidence are kept as they are: no history rewritten to tidy the branch. The theme alias and its inactive emitter 0.7.0 stay outside F2 |
| Not authorized | Merging or deploying; a generator or emitter change; hosted AI or paid inference; C5c; sub-component grammar; catalog expansion; nested-dialog extraction; the concurrent withdrawal test; A3 or later |

### 16.2 Methods: the external skills used

Read from clones of the three repositories at their current revisions. Nothing was installed and none of their scripts
or binaries was run; each method was applied with this repository's own tools (vitest, Playwright with the container's
Chromium, axe).

| Collection | Revision | Skill | What it contributed |
|---|---|---|---|
| gstack | `ec8f2ba` | `design-review` | The six treatments judged as a hierarchy, at rest, under the pointer and under focus, in both appearances, from what a browser paints and not from class names. It is why ghost and link are reported as differing only by ink at rest (16.13) |
| gstack | `ec8f2ba` | `qa-only` | Report what is found before fixing it: each of the twelve failures was reproduced and attributed before any change (16.6) |
| gstack | `ec8f2ba` | `review`, `ship` | A scope-drift pass over the diff against the authorization, and the pull request's commit breakdown |
| pstack | `c6a1d76` | `blast-radius` | Consumers found by import, not by manifest: the exhibits site draws with the same renderers (16.10); `block-bench`'s records; both engines' pins |
| pstack | `c6a1d76` | `principle-test-behavior-not-implementation` | The layer-order test finds the confirm by role and name; the Build test asserts what is emitted and drawn, not which helper ran |
| pstack | `c6a1d76` | `principle-explain-the-number`, `show-me-your-work` | Every changed number in `block-bench`'s records and in the default build's files is attributed to one cause (16.5, 16.9) |
| tstack | `1b7c50e` | `file-pr` | The pull request leads with the problem and what a reviewer should check first |

Not used: the multi-model skills, the deploy skills and gstack's browser binaries. `file-pr`'s lines about naming the
model and opening the pull request ready for review are not followed (this repository's rules, and the owner's draft).

### 16.3 The commits

History is kept as it was made. One consequence a reviewer should know: the contract and profile (`92eac91`) were
committed before the generator moved (`e7f8a03`), while F2-T3 was stopped at section 13, so the commits between those
two are not each green on their own; the head is.

| Group | Commits | What |
|---|---|---|
| Emitter transition | `72e00f4` | dspack-emit `^0.10.0` in six consumers, both `TOOLCHAIN.emit` pins, both locks. Dependency only (13.2) |
| Lock diagnostic | `7f6aee1` | The refusal that named the same digest twice now names what differs. No enforcement change |
| Failing-first tests | `e68d43b` | Renderer, contract and browser tests written before the change |
| Contract and profile | `92eac91` | F2-L1: `actionVariant` on `alert-dialog`; six Button variants carried; triggers' own emphasis; `confirmVariant` structural |
| Renderer | `f4462d4` | Six treatments, one focus ring, shared by Button and both dialogs |
| Generator and lint transition | `e7f8a03` | dspack-gen `^0.7.1` in four consumers, the two exact pins, both `TOOLCHAIN.lint` pins, both locks. Toolchain only (16.4) |
| BB1 | `81c9b55`, `3b4c964`, `363aa07` | `block-bench` on the same generator and emitter; failing-first tests; per-version gates and the regenerated deterministic records (16.5) |
| Renderer and accessibility corrections | `78cb0c5`, `ba5b46d`, `6f0e963` | The twelve browser failures (16.6) |
| Acceptance tests | `9e15fc0`, `1f52cb7`, `dc016a4`, `c203016` | The button table as an assertion; disabled and pressed; Build end to end; two test corrections found by the full regression |
| Records and evidence | The documentation commits | This file, the roadmap, the Safari and VoiceOver scripts, and the evidence |

### 16.4 The generator and lint transition (`e7f8a03`): toolchain only

Installed from the registry: `@aestheticfunction/dspack-gen@0.7.1` and `@aestheticfunction/dspack-emit@0.10.0`. No
packed candidate, no scratch substitution, no override.

| Check | Result |
|---|---|
| What moved | `apps/composer`, `apps/agent`, `apps/web`, `packages/composer-core`: dspack-gen `^0.5.0` → `^0.7.1`. `apps/authority`, `packages/worker-runtime`: the exact pin `0.5.0` → `0.7.1`. `TOOLCHAIN.lint` `0.5.0` → `0.7.1` in both engines. Direct emitter consumers stay `^0.10.0` |
| Physical resolution | Every consumer's generator resolves to 0.7.1 and loads emitter 0.10.0; all seven direct emitter consumers resolve to 0.10.0 (`resolved-tree-final.txt`, after BB1). `pnpm.overrides` is empty. The lockfile names emitter 0.9.0 and generator 0.5.0 nowhere. Emitter 0.7.0 and generator 0.6.0 remain only beneath the theme alias, off the emission path (15.6) |
| Stale locks | Before `--update-lock`, both packages refuse to prepare their gates: the lock records lint 0.5.0 and the engine 0.7.1 (`stale-lock-refusal.txt`). The refusal now names the differing input (`7f6aee1`) |
| Rebuilt locks | `node scripts/prepare-gates.mjs --update-lock` in both: the one line that changes is `inputs.toolchain.lint` (`lock-diff.txt`) |
| Artifact digest | `038449ff6372c0dff99a5ed419a311418f8e9ea87046f98568eb11fa2620aea6`, unchanged across main, the emitter move and the generator move |
| Toolchain identity | Three distinct values over the same contract and profile: {lint 0.5.0, emit 0.9.0} `42eae5b4…7766`; {0.5.0, 0.10.0} `47e0106a…f502`; {0.7.1, 0.10.0} `0ae459ed…3a76` |
| Earlier approvals | An approval made under main's toolchain, and one made under the emitter-only checkpoint, each read "needs-recheck [toolchain]" under this one, are refused until re-checked, and the re-check passes. Nothing carries over (`transition-published.txt`, 4 of 4) |
| Stale prepared gates | Gates prepared under either earlier toolchain are refused by this governor, and this toolchain's gates by either earlier governor |
| Unchanged outputs | With the pre-F2 contract (scratch, never committed): 23 of 23 generated contract files identical to main's (catalogs, reports and surfaces at both A2UI versions, timestamps removed) (`toolchain-only-outputs.txt`) |
| Unchanged requests | With the pre-F2 contract, `hosted-build.test.ts` compares the request bodies Build sends under generator 0.7.1 with the hashes recorded under generator 0.5.0: equal. The generator's move changes no request byte; every unit suite passes on that tree (`toolchain-only-unit-suites.txt`) |
| Version-correct reports | Build's default (0.9.1 messages): A1 to A3 at 0.9.1 with the instance gate run; at 1.0, A1 and A2 with the instance gate reported as not run, never as passed |
| Generation-time and authority-time lint | One lint: the generator Build runs and the version both engines pin and check at start-up are 0.7.1. `boundaries.test.ts` holds each pin equal to the installed version |

This checkpoint is separate from the emitter-only one (13.2) and from F2's own contract change, which does change
artifact identities (16.9).

### 16.5 F2-BB1 (`81c9b55`, `3b4c964`, `363aa07`)

`block-bench` now runs on Build's toolchain (generator `^0.7.1`, emitter `^0.10.0`; it was `^0.5.0` and `^0.7.0`), and
its A2UI checks compare like with like.

| | |
|---|---|
| The defect | The bench emitted each surface once, in the 0.9 form, and gated those messages against both catalogs. Against the real 1.0 catalog that is one version's messages against another version's catalog |
| Failing first (`3b4c964`) | 13 tests state the rule; 10 fail before the correction. The 3 that pass are controls (the emitter's own cross-version verdicts; the recorded size and action names staying the 0.9.1 ones) (`failing-first.txt`) |
| The correction (`363aa07`) | `protocolChecks` emits once per A2UI version and gates each version's messages against that version's catalog. A version whose messages cannot be emitted is recorded `{ notExecuted }`, never as a verdict. One rule, `a2uiGatesAllPass`, replaces "every recorded verdict is true" in the leak table, the report and the drafts test: a gate that never ran is not a pass |
| Spinner | `ex.orders-table-loading` passes A1 to A3 at both versions, from its own messages. Its recorded 1.0 A3 stays `true`; the uncorrected check on this toolchain would have recorded `false` |
| Invalid instances | An unknown component and a wrong-typed property each still fail A3 at each version |
| Records | Regenerated with `pnpm --filter @dspack-studio/block-bench bench`. No model called. `benchVersion` 1 → 2, with an `a2uiChecks` note stating the method; `RESULTS.md` says what the per-version checks compare |
| shadcn/ui requests | All 22 generation request records change, because the F2 contract (`actionVariant` on `alert-dialog`) is part of every request: 4,970,683 → 4,984,179 bytes, **+13,496 (+0.272%)**, the figure measured in scratch (14.7); estimated tokens +3,059. Planning requests: 0 of 4 change |
| shadcn/ui outputs | 21 size values, each traced to F2's declared emphasis: the two delete confirmations, and the buttons whose source variant is now carried instead of collapsed (`output-differences.txt`) |
| Gate verdicts | None differs from the committed record |
| Astryx | No value changes |
| Live-model history | Nothing under `packages/block-bench/live/` changed. No historical outcome is rewritten; regenerated values are deterministic measurements, and the record says so |
| Suite | 305 of 305 (`suite.txt`); on the moved toolchain before regeneration only the drift test failed, as it must |

### 16.6 The twelve browser failures

Reproduced first (default build: 24 passed, 10 failed; experimental: 2 axe failures), then corrected. No assertion was
removed or loosened; where one changed, the change is stated.

| Failures | Cause | Correction |
|---|---|---|
| Six: keyboard focus on page, card and dialog, light and dark | The ring's `outline-none` is a Tailwind utility, so it sits in a layer, and Composer's own unlayered `:focus-visible { outline }` beat it: a green outline, 2.4:1 on a light canvas, drawn around the ring | The renderer's stylesheet keeps a host's outline off the ring's buttons, unlayered and specific, so it holds in any host. Where colours are forced and a box shadow is not drawn, those buttons get an outline. A new browser test checks both |
| One: destructive under the pointer, light | `hover:bg-destructive/90` painted a paler red than at rest: 4.34:1 under the white label | The fill deepens under the pointer: 5.41:1 |
| One: destructive in the dark theme | The 60% alpha fill painted one red on a card (the trigger) and another in the dialog (the confirm) | The same 60%, mixed with the canvas colour, opaque: one red wherever it is drawn |
| One: outline on a dark card | The canvas colour on a card lighter than the canvas read as a well | In the dark theme the outline shows the surface it is on, as shadcn/ui's own dark outline does |
| One: the layer-order test | It looked for `button.bg-primary`: the confirm, when shadcn/ui's default drew it. F2 declares that confirm destructive | The test finds the alert dialog's "Delete project and all data" by role and name, and checks the same geometry and type with the declared treatment's fill and ink |
| Two: `scrollable-region-focusable` on the Button page, light and dark | Treatments are inert so they can be read; Button has six, the page is taller than the window, and the keyboard could not scroll it | The stage takes the behaviour the journey stage already has (V6 close, C1): while it scrolls and holds nothing to tab to, it is a named region and a tab stop with the workspace's focus outline. Nothing is excluded from the axe scan. A browser test reaches it by Tab and scrolls it with the keys |

One sibling assertion was re-pointed: two failing-first assertions on the same dark button contradicted each other
(the canvas colour everywhere, and the card's colour on a card). The second is kept as written; the first now states
what a dark outline paints in each place.

After: default F2 and layer-order 35 of 35; experimental V6c and F2 37 of 37 (`browser/`).

### 16.7 Measured: the six treatments

From what Chromium paints (fills composited, colours read back from a pixel), in Preview's canvas of the default
build, on a page, a card and a dialog, light and dark. Before is main at `07b6cdf` built from its own checkout.
`browser/capture/measurements.txt` holds every row; `browser/screens/` the photographs.

| | Before | After |
|---|---|---|
| Distinct treatments of the six variants | 3 of 6, in all six places | **6 of 6**, in all six places |
| Unfaithful buttons on the reference surfaces (the button table) | 10 rows: five buttons at each A2UI version | **0**. Of the table's 40 rows across both A2UI versions: 34 evaluated and source-faithful, 2 not applicable, 4 outside F2 (a Sheet is not drawn natively; an Alert's action is a declared casualty). The 34, in light and dark, are 68 source-matched renderings (`button-table-after.txt`; section 17.6) |
| Label contrast, lowest | not the defect | Light destructive `#e7000b` under `#fafafa`: **4.57:1** (5.41 under the pointer). Dark destructive `#9d3f42` under `#fafafa`: 6.24 (7.79). Every other pair 13.96 to 19.9. axe colour-contrast findings: 0 |
| Focus indicator | None drawn by the renderer (the host's outline only) | A ring 2 px wide at a 2 px offset; ring against the gap and against the surface 16.97 to 19.9:1 (needs 3:1). The host's outline is not drawn with it |
| Size | 36 px high | 36 px high, all six; widths equal within a place |
| Under the pointer | - | Each filled treatment changes fill; link underlines; label contrast stays above 4.5:1 |
| Pressed | - | shadcn/ui states no pressed style: drawn as under the pointer; a pointer press draws no ring |
| Disabled | - | Half opacity, no pointer events, same fill, ink, border and size, not focusable, no press dispatched. Measured by disabling the drawn element: the profile carries Button's `variant` only, so no screen brings a disabled button to the canvas (as before F2) |
| Link | Drawn as ghost | A `button` element of full height and its own width, underlined under the pointer; its action type is unchanged |

**Triggers and confirmations** (shipped examples, both A2UI versions, `after-shipped-*.json`, `after-corpus-*.json`):
both delete confirmations draw a destructive trigger and a destructive confirm with an outline cancel; Invite
teammates draws a primary trigger; Download invoice is outline and Start a return secondary; Open full profile
secondary. An undeclared confirm labelled "Delete account" is primary: nothing is inferred from a label. A message
without the new fields (a stored message, or the neutral catalog's `actionVariant`) draws as it did.

**The plan's named screens, before and after** (`browser/screens/before-*` and `after-*`, 49 each, at 2×; scripts
`browser/capture/capture-named.*.txt`): the Design system's Button page at 1440 and 390 px in both workspace
appearances; Build's artboard for a screen of six buttons, both delete confirmations and the invite dialog; the default
build's Preview at 390 px on a light and a dark canvas; and the exhibits site's project deletion drawn with shadcn/ui,
with its first two tab stops. What they show: the Button page went from three drawn treatments ("Default";
"Destructive, Outline, Secondary"; "Ghost, Link") to six, each named alone; the six-button screen's secondary and
destructive buttons are no longer drawn as outline; both delete confirmations draw a destructive trigger and confirm;
on the exhibits site the focused Cancel shows the ring and not the host's green outline. In the Build photographs
"dark" and "light" name the workspace's appearance: the artboard keeps its own light canvas; a dark canvas is in the
Preview photographs and the six-treatment ones.

This is Chromium emulation. It is not a device and not a screen reader: the Safari, iOS and VoiceOver steps for F2 are
added to the scripts ([../v6/V6-SAFARI.md](../v6/V6-SAFARI.md) section 12, [../v6/V6-VOICEOVER.md](../v6/V6-VOICEOVER.md)
section 9) and are **not run**. A8 is not claimed.

### 16.8 Through Build itself (`dc016a4`)

`apps/composer/app/f2-build-pipeline.test.ts` drives Build's own entry, `streamHostedBuild`, with the installed
dspack-gen 0.7.1 over the installed dspack-emit 0.10.0 and the shipped contract and profile, from a request to what the
canvas draws: request → scripted generation → lint → emission → version-correct gates → report → the registry's
drawing. No model is called (the scripted adapter, and a stub at `/api/propose`). 28 of 28.

| Covered | Result |
|---|---|
| Scripted replay of a delete confirmation | Refused once (an unknown component, at S2), repaired, kept with `actionVariant: destructive`, emitted with `triggerVariant` and `confirmVariant` destructive and its action unchanged, gated A1 to A3 at 0.9.1 with the 1.0 instance gate not run, drawn destructive |
| Both delete confirmations as a model's proposal | Pass; the request names `actionVariant` and never the catalog's `confirmVariant` or `triggerVariant` |
| Refinement | A scripted refinement of a kept confirmation keeps its emphasis |
| Six confirm emphases; six Buttons on one screen | Each emitted and drawn as itself |
| Undeclared confirm labelled "Delete account" | Primary |
| Invalid and prohibited | The catalog's word `primary`, an unknown word, and a binding on the confirm; `primary` on a Button; a property on `alert-dialog-action`: refused on every attempt (three attempts, two repair turns), nothing emitted |
| Repair | A bad proposal then a good one passes, in two requests |
| Casualties | The three declared casualties are refused at the gate with the profile's own sentence, as before |
| Spinner | The loading screen passes |
| Astryx | Build passes; neither `confirmVariant` nor `triggerVariant` appears in its request or messages |
| Generated demo artifacts, 0.9.1 and 1.0 | Delete confirmations destructive; Invite's trigger primary; only the three casualties refused; the Spinner emitted; the same emphasis at both versions |

In the browser the same path is exercised by the default build's Preview and Build (`composer-f2-buttons.spec.ts`, 26
tests), the experimental reference corpus at both A2UI versions (`composer-f2-buttons-experimental.spec.ts`), and the
local-only and agent-mode suites of the full regression (16.11).

### 16.9 Generated artifacts, provenance and governance

| | Result |
|---|---|
| Contract and profile | The revised shadcn/ui contract passes the pinned lint (0.7.1); `check:sync` and `drift-check` pass; catalogs build at both A2UI versions |
| Block sidecars | `shadcn-v3.blocks.json` rebound to the revised contract; the ratchet test passes |
| Default build against main, file by file | 30 files each. 19 byte-identical. The pages and manifests differ only by build id and chunk names. The renderer chunk grows 1,979 bytes (`confirmVariant` 0 → 3 occurrences, `triggerVariant` 0 → 6). The generator chunk shrinks 72,869 bytes: main carried two emitters, this carries one. The renderer stylesheet grows 2,084 bytes: the ring, the forced-colours outline, the opaque destructive fills, the dark outline, the link underline (`default-build-compare.txt`) |
| A1 provenance | Each shipped example differs from its pre-F2 self by its alert dialog's declared emphasis alone; each is named as itself with its source record unchanged; a replay kept after F2 is still named after its sample (`f2-provenance.test.ts`, 7 of 7) |
| Exact model context | A copy made before F2 of an example F2 changed is sent as new material; an unchanged copy made after F2 is left out; a copy of an untouched example is still left out. The exact comparison is unchanged |
| Stored messages | Messages without `confirmVariant` or `triggerVariant`, and the neutral catalog's `actionVariant`, draw as before (renderer unit tests, both A2UI versions) |
| Approval identity | An approval's pins name the contract's, the profile's and the toolchain's hashes (`PIN_FIELDS`), and two pins are the same only when every field is. The two toolchain moves change the toolchain's hash for every approval and leave the artifact digest: demonstrated in 16.4. F2's contract and profile change the shadcn/ui hashes, so an approval made against the earlier ones cannot equal one made against the revised ones; that rests on the same comparison, held by the existing pin tests. The packaged compositions are Astryx's, whose contract and profile F2 does not touch. Re-checking is explicit; nothing is approved on a designer's behalf |
| P0 protocol conformance | `run.sh`: "baseline unchanged" against `baseline.p2b.json` (`p0-conformance.txt`). The plan expected a re-recording; none was needed |
| fixture-006 | Unchanged, and verified untouched: it is on the Astryx catalog and holds no AlertDialog and nothing of shadcn/ui |
| The authority's confirmation contracts | Astryx Sample definitions; the shadcn/ui renderer cannot reach them (as recorded at A2-0) |

### 16.10 Blast radius

By import, not by manifest.

| Consumer | What changes | Checked by |
|---|---|---|
| `apps/composer` (default, experimental, local-only) | The six treatments, the ring, both dialogs; Build's generator and emitter | 16.6 to 16.9, 16.11 |
| `apps/web`, the exhibits site | It draws with the same renderers when a visitor selects shadcn/ui. The treatment each neutral-catalog button gets is unchanged; the focus ring (1 px → 2 px at a 2 px offset), the destructive fills and the dark outline change there too. Its generator moves to 0.7.1 | The web suite; before and after screens (`browser/screens/*-web-*`) |
| `packages/shadcn-form-renderers` | Imports the registry; no code change | Its unit tests |
| `packages/block-bench` | Toolchain and records (16.5) | Its suite |
| `apps/authority`, `packages/worker-runtime` | Pins and locks only (16.4) | Their suites; the S3 interop test |
| `apps/agent` | Generator and emitter versions | Its unit tests; the agent-mode browser suite |
| Astryx, and every other renderer family | Nothing | Astryx request and message checks (16.8); `block-bench`'s Astryx records unchanged; the V6c Astryx pages |

### 16.11 Verification

One full local regression: CI's own steps, in CI's order, started at `dc016a4`. It found two defects in F2's own
tests, corrected in `c203016` and re-run; everything else ran once.

| CI step | Result |
|---|---|
| Install (frozen lockfile); contracts `build:catalogs`, `check:sync`, `drift-check` | Pass |
| `pnpm test`, every package | First run at `dc016a4`: one failure, `block-bench`'s `per-version.test.ts` over vitest's 5 s limit beside the other suites (`c203016`). **At `2911a77`: pass.** a2ui-versions 2, contracts 2, agui-bridge 10, a2ui-ingest 24, composer-core 1025, replay 25, wireframe-renderers 11, shadcn-renderers 107, worker-runtime 19, block-bench 305, authority 418 (3 skipped, as on main), scenarios 5, shadcn-form-renderers 37, composer-runner 35, web 6, agent 66, composer 1360 |
| `pnpm -r typecheck` | First run: one error, a possibly-undefined value in F2's own measurement test (`c203016`). **At `2911a77`: pass** |
| Web build; web Playwright suite | Pass; 109 passed, 4 skipped |
| S3 interop | 4 of 4, with `AGENT_CHROMIUM` set (below) |
| Composer build; smoke and product suite | Pass; 113 passed |
| Agent-mode suite | 90 passed |
| Experimental build; experimental suite | Pass; **815 passed, 3 skipped** |
| Local-only build; local-artifact isolation; local-only suite | Pass; "out-local carries all 4 runner markers; out-experimental carries none"; 59 passed |
| Agent-experimental suite | 10 passed |
| Deployable isolation check | "configs and artifact pass" |
| P0 protocol conformance | "baseline unchanged" (16.9) |

The browser suites ran at `dc016a4`. The two commits after it change one test's time limit, one type annotation in a
test, and documentation; the unit tests and the typecheck were re-run at `2911a77`.

**Performance watch** (the experimental suite's V5 budget, unchanged thresholds): strip ratio 1.00, Overview ratio
1.44, inside the 1.40 to 1.70 watch range and under the 2.1 limit. Mounted thumbnails exact: 12 steps, strip 6 and
Overview 12; 20 steps, strip 6 and Overview 20. Element counts 531, 831, 598 and 1368, within the 1.25 tolerance.
Summary: `full-regression.txt`.

Environment, stated plainly:

- **Browser:** the container's pre-installed Chromium, the one the repository's Playwright pin resolves to here. No
  other browser was installed. Everything in a browser above is Chromium emulation.
- **One substitution:** the S3 interop test starts an independent agent with a clean environment, which looks for its
  browser under the user's Playwright cache; this container keeps it under `/opt/pw-browsers`. Run with
  `AGENT_CHROMIUM` pointing there, it passes 4 of 4. CI installs the browser itself and needs no such setting.
- **Not run here:** Safari, iOS and VoiceOver (scripts updated, not executed); the production smoke against the
  deployed site (nothing is deployed).
- **No model was called** anywhere: scripted adapters and stubs only.

Exact-head CI is recorded in the pull request's description, so that recording it needs no further push.

### 16.12 Decisions taken without explicit guidance

| Decision | Why |
|---|---|
| A dark outline shows the surface it is on | The canvas colour on a lighter card read as a well; shadcn/ui's own dark outline is near-transparent. One of two contradictory failing-first assertions was re-pointed and the change stated (16.6) |
| Destructive fills are opaque, through three small utilities in the renderer's stylesheet, and deepen under the pointer | One red on every surface; the label stays above 4.5:1 under the pointer |
| The host's focus outline is suppressed on the ring's buttons in the renderer's stylesheet, with an outline where colours are forced | The ring must be the only indicator in any host, and must not vanish in forced colours |
| The layer-order test checks the destructive confirm's tokens, found by role and name | The owner asked for a stable semantic locator; the declared treatment is what the surface now draws |
| The Design system stage reuses the journey stage's keyboard behaviour | One mechanism for a scrolling stage with nothing to tab to; no axe exclusion |
| Disabled is measured by disabling the drawn element; pressed is asserted equal to under-the-pointer | The profile carries Button's `variant` only (as before F2); shadcn/ui states no pressed style |
| `per-version.test.ts` has a 60-second limit on one test | It emits and gates every worked example of both references at both versions; beside the other suites it took 8.7 s against vitest's 5 s default. Nothing it asserts changed |
| The P0 baseline was not re-recorded | The conformance run reports it unchanged |
| Evidence capture scripts are kept beside the evidence as `.txt` | They are not tests; no suite should pick them up |
| The Safari and VoiceOver scripts gain F2 steps | The plan asked for them; they are scripts, not results |
| History kept as made, with the commit-order caveat stated (16.3) | The owner asked that history not be rewritten to tidy it |

### 16.13 Limitations and observations

- **Chromium emulation only.** Not a device, not Safari, not a screen reader. A8 is not claimed.
- **Light destructive is 4.57:1.** It passes 4.5:1 by a narrow margin; it is shadcn/ui's own token pair.
- **Ghost and link differ at rest only by ink shade** (`#09090b` and `#18181b` on a light canvas); the underline
  appears under the pointer. That is shadcn/ui's design. A designer reading a static screen may not tell them apart.
- **Button's `disabled` and `size` are not carried by the profile**, as before F2. Catalog expansion.
- **The exhibits site changes too** when a visitor selects shadcn/ui: the ring, the destructive fills and the dark
  outline. Its treatments per button do not.
- **One dead CSS rule** in the built stylesheet (`.dark\:bg-input\/30`), generated from a class name quoted in a
  comment in `ButtonRender.tsx`. Harmless; not worth a push.
- **Commits between `92eac91` and `e7f8a03` are not each green** (16.3).
- **Carried, unchanged:** the nested alert-dialog action extraction limit; the concurrent withdrawal test's timing;
  the theme alias and its emitter 0.7.0; C5c's binding representation; an omitted Badge variant drawing as neutral.

### 16.14 What comes next

Independent acceptance of the pull request. Merging and deploying need the owner's own authorization; so do C5c, A3
and everything after.

## 17. S1: the project-deletion confirmation at phone width

### 17.1 The owner's decision

The independent F2 Composer review (`3c72efa` on `claude/af-composer-d1-critique-kt764z`, preserved unedited at
[../f2-composer-acceptance-review/REVIEW.md](../f2-composer-acceptance-review/REVIEW.md) with its 129 checksummed
evidence files) was accepted, with no architectural or governance defect reopened. The owner decided that its finding
**S1**, the mobile confirmation overflow F2 introduced, is resolved **before** pull request #188 merges. Every other
accepted finding stays accepted. Not authorized: merging, deploying, A3, a foundational package change, hosted AI,
or any claim of Safari, iOS or VoiceOver validation. The emitter, generator, contract, profile, benchmark method and
toolchain identities are unchanged.

### 17.2 Cause

F2's shared Button class carries shadcn/ui's `whitespace-nowrap`, so Cancel's label no longer wraps. Both dialog
footers in `@dspack-studio/shadcn-renderers` were single, non-wrapping flex rows (`flex justify-end gap-2`), and the
dialog panel (`max-w-lg … p-6`) is as wide as its content. The row's two buttons therefore set the dialog's minimum
width: the review measured 345 px on main and about 383 px with F2. At 390 px the drawing ran past its frame, and in
Build's Edit, which cannot pan its inert artboard, the cut text and part of the confirm label could not be reached.

### 17.3 The correction (`a9669bc`)

One class in each footer: `flex flex-wrap justify-end gap-2` (AlertDialogRender, line 73; DialogRender, line 139).

- **Container-aware, not viewport-aware.** The footer's minimum width becomes its longest single action, so the
  dialog fits whatever room its own container gives it: a phone window, a narrow artboard in a wide desktop window,
  or a thumbnail. Where both actions fit, the row is exactly as before.
- **Order kept.** The actions wrap in document order, right-aligned: Cancel above the confirm. Visual order, reading
  order and Tab order stay the same.
- **Not chosen:** shadcn/ui's own `flex-col-reverse sm:flex-row sm:justify-end` footer. It switches on the window's
  width, so a narrow artboard in a desktop window would keep the overflow, and it reverses the visual order of the
  actions against their Tab order. Container queries were also not used: they need a sized container, which would
  stop the dialog shrinking to its content.
- **Unchanged:** the six Button treatments, sizes and semantics; labels, actions and payloads; the confirmation
  emphasis; focus rings; dismissal; both A2UI versions; historical messages. No overflow is hidden, no text shrunk,
  no label truncated, and the shared Button class is untouched.

### 17.4 Failing first, then passing

New tests: `e2e/support/fit.ts` measures, for each text node and button, whether it lies inside every clipping
ancestor and the window, and whether a 4 px focus ring would; the S1 tests use it.

| Suite | At `d736c06` | With the correction |
|---|---|---|
| Default build, `composer-f2-buttons.spec.ts` S1 (360, 390, 768, 1440; narrow drawing in a 1440 window; longer labels) | 4 failed (360, 390, narrow drawing, longer labels), 2 passed (768, 1440) | 7 of 7 pass (the long-label case is now two tests, 17.7) |
| Experimental, `composer-f2-buttons-experimental.spec.ts` S1 (Build Edit and Walk at 360 and 390; corpus at 390 at both A2UI versions) | 4 failed, 2 skipped by design (Build at 1.0) | 4 pass, 2 skipped by design |

### 17.5 Measured, before and after

`overflow` is how far the drawing extends past its visible area, in px. Before is the reviewed head `d736c06`; after
adds the correction. Evidence: `evidence/s1/before/` and `after/` (`*-measured.json` and photographs at 2×), scripts
in `evidence/s1/scripts/`.

| Where | Before: overflow / cut | After: overflow / cut |
|---|---|---|
| Preview, delete project, 390, light and dark | 105 / 10 texts or buttons, 3 rings | **0 / none** |
| Preview, delete project, 360 | 135 / 13 | **8 / none** (the card's own padding and border pass the edge; no text, button or ring) |
| Build Edit, 390 | 87 / 10 | **0 / none** |
| Build Edit, 360 | 117 / 10 | **0 / none** |
| Walk through, 390, confirm focused | 87 / 10 | **0 / none**, its ring whole |
| Preview, delete project, 768 and 1440 | 0 | 0, pixel-identical |
| Preview, delete account, 390 | 0 | 0 (visible change, 17.6) |
| Preview, invitation dialog, 390 | 0 | 0, pixel-identical |
| Exhibits site, project deletion with shadcn/ui, 1440 | 0 | 0, pixel-identical |
| Exhibits site, 390 | 0 | 0 (visible change, 17.6) |

The before figures agree with the review's. The document never scrolls sideways, before or after. At 1440 the
desktop control is one row, an 8 px gap, 36 px buttons and a 25 px right inset, as before.

### 17.6 What else changes, and the button table

- **Account deletion at 390 px stacks its actions.** Before, its card was 320 px wide in a 308 px column and drew 12
  px into the canvas padding; nothing was cut. Now it fits, and its two actions (220 px together, 208 px of room)
  take a line each.
- **The exhibits site's dialog at 390 px stacks its actions.** Before, the panel was 271 px, its one-row minimum,
  in 258 px of room inside the card, spilling 13 px into the card's padding. Now it fills the column, with Cancel
  above Delete Account. The exhibits site at 1440 is unchanged.
- **Build's list and Inspector thumbnails.** A thumbnail lays the screen out about 240 px wide, so a delete dialog
  there now draws narrow and tall with stacked actions, where it used to overflow and be framed whole. The artboard
  at 768 is pixel-identical; at 1440 only the thumbnails differ.
- **The button table, restated.** It has 40 rows across both A2UI versions: **34** evaluated and source-faithful,
  **2** not applicable, **4** outside F2. The 34, measured in light and dark, are **68** independently verified
  source-matched renderings. Section 16.7's cell said "0 of 40 rows in scope"; it now says this.

### 17.7 Longer labels, and the limit that remains

- Labels that fit the dialog one at a time ("Keep this project for now" and "Delete project and all data", at 390 px)
  take a line each; nothing is cut.
- A single label wider than the room the dialog has (about 206 px for a button at 390 px in Preview) still widens the
  dialog to that one label, never to the whole row. shadcn/ui's Button does not wrap its label; that is the review's
  inherited I2 item, unchanged here. No shipped label reaches it. Arbitrary labels and translation are not covered.

### 17.8 Tests whose fixtures S1 invalidated

Several existing tests used the shipped delete-project and invitation dialogs *because* they overflowed at phone
width. S1 makes both fit, so those tests now point at surfaces that are still genuinely wide. No assertion was
weakened.

| Test | Was | Now |
|---|---|---|
| F1 canvas containment: wide-surface list | included delete project | `ex.expense-report-form`, `ex.order-detail-summary`; the fits guard now checks delete project as fitting |
| F1: Tab into a scrolled frame | delete project | `ex.long-labels`, a delete-project copy with longer dialog labels (the expense form's buttons are each wider than the frame) |
| F1: Build, and the frame following the window | delete project | an expense report, built by the scripted planner, and `ex.expense-report-form` |
| V5 journeys at 320 px | invitation dialog overflows | the precondition now states the dialog fits its frame |
| V5 journeys at 300 px | invitation dialog | the same dialog with a 222 px send label, still wider than its frame, its button whole |
| V6a R3 | the expense screen in Edit at 320 | an invitation screen with a long send label |

### 17.9 Verification

- Renderer unit tests 107 of 107; Composer unit tests 1,360 of 1,360; workspace typecheck clean.
- Default suite (`playwright.composer-smoke.config.ts`): 120 of 120.
- Experimental, targeted (v5 drawing, journeys and layout; v6a; v6b; v6b-b1; v6c; v6-close; v6e; layer order;
  renderer fidelity; p2b; c5; F2 experimental; A1 experimental): 273 passed, 2 skipped, 3 failed on fixture
  assumptions (17.8), which then passed.
- Exhibits site (`playwright.config.ts`): 109 passed, 4 skipped.
- Exact-head CI: recorded on the pull request.

Chromium only. Not a device, not Safari, not a screen reader.

### 17.10 Recorded for later, not done

- **Edit cannot pan its inert artboard** (the review's I1). S1 removes the case F2 made worse; content wider than
  the artboard is still unreachable in Edit. A designer-experience item, not redesigned here.
- **A single label wider than the dialog's room** still widens it (I2, 17.7).
- **At 360 px** the delete-project card's padding and border can pass the drawing's edge: 8 px in Preview locally,
  0 px in Build's Edit locally and 3 px there on CI's fonts. Nothing the card holds is cut, in either place.
- **First CI run at `762f387`** ([run 49041575432](https://github.com/aestheticfunction/dspack-studio/actions/runs/49041575432)):
  818 experimental tests passed and one failed, the new S1 Edit test at 360 px. It had allowed 1 px of overflow and
  CI measured 3 px, with no word, button or ring cut. The test now allows the card's padding at 360 px, below its
  24 px, as the default build's Preview test already did, and keeps 1 px at 390 px. No accepted assertion changed.

## 18. F2 accepted, integrated and closed

### 18.1 Acceptance

- **The consolidated F2 Composer review** (`3c72efa`) accepted F2 with one condition, S1 (section 17).
- **The targeted S1 review** (`ce26592`, on `claude/af-composer-d1-critique-kt764z`) accepted
  `f2f25322044a53c726779d3a05da91364228b4c5` with no blocking and no should-fix finding. It is preserved unedited under
  `d1-publication/f2-s1-review/`: all 40 files byte-identical to `ce26592`, including `evidence/out/`, which
  `.gitignore` would otherwise exclude; its 38 `SHA256SUMS` entries verify.
- **The owner** accepted that review and authorized the merge, production verification and F2's closure.

### 18.2 Before merging

| Check | Result |
|---|---|
| The pull request | aestheticfunction/dspack-studio#188 at `f2f2532`, the accepted head; base `main` at `07b6cdf`, the expected baseline; GitHub reported it mergeable and clean |
| Exact-head CI | Run 49044558093: `test`, `protocol-p0` and the Workers Builds check passed; `production-hosted-ai-off` skipped, as on every pull request |
| Reviews and findings | No unresolved review or review comment on the pull request; no blocking or should-fix finding in either independent review |
| Deployment configuration | The pull request changes no Wrangler configuration, workflow, header or redirect file |
| Description | Corrected before merging: the Overview ratio of 1.44 on `d736c06` was my local figure; CI on `d736c06` measured 1.67 (run 49018040007), and on `762f387` 1.55 |

### 18.3 The merge

#188 was marked ready and merged by merge commit `afe90c16ce7262050c32153957435e099c4978ca`, pinned to the accepted
head. Its parents are `07b6cdf` and `f2f2532`, and its tree (`865d13f`) is the accepted head's tree. No code changed
in the merge.

### 18.4 Main CI

Run 49059567916 on the merge passed all four checks: `test` (03:03:55Z to 03:41:33Z), `protocol-p0`,
`production-hosted-ai-off` and the Workers Builds check. Each was read from its log, not its colour
(`evidence/merge/main-ci.txt`).

| Check | Result |
|---|---|
| Contracts | Catalogs built; sync and drift checks passed |
| Unit tests | composer-core 1,025; shadcn-renderers 107; block-bench 305; Composer 1,360; agent 66; authority 418 (3 skipped); the rest as on earlier merges. The S3 interop test passed 4 of 4 |
| Types | `pnpm -r typecheck` passed |
| Browser suites | web 109 (4 skipped); default artifact 30 files clean of 98 markers; smoke and product 120; agent mode 90; experimental 819 (5 skipped), including the Design system page's six treatments; local-only isolation (only `out-local` carries the 4 runner markers); local-only 59; against the real agent 10. None failed or flaky |
| Protocol P0 | "baseline unchanged"; every catalog check passes at A2UI 0.9.1 and 1.0; S3 interop validators pass (MCP 146, A2UI 166, AG-UI 128, controls ok). The rows changed against the older historical baselines are the usual report |
| Hosted AI off | "Hosted generation is off." |
| Performance watch | Strip 0.98, Overview 1.55 (medians 331 and 514 ms at 12 and 20 steps); mounted counts exactly 6, 12, 6 and 20; stage elements unchanged (531, 831, 598, 1,368). Inside the 1.40 to 1.70 watch range and the 2.1 limit; nothing recalibrated. S1's merge leaves the CI figure 1.74 on `f2f2532` looking like runner variation, as the targeted review found |

### 18.5 Production

| Check | Result |
|---|---|
| Deployment | The Workers Builds check on `afe90c1` (build `aa0bb8f7`) names version `d3579040-6ead-4dd8-ae61-2069199b1b02`. It is the newest deployment's only version, at 100% of traffic, uploaded automatically (`version_upload`) |
| The served artifact | A default build of the merged tree: `check-default-artifact` 30 files clean of 98 markers. Of its 30 files, 22 are byte-identical on production by their own names, including the renderer chunk that carries S1's footer (`414.0aa0a706907b97ff.js`, with `flex flex-wrap justify-end gap-2`) and the stylesheet (`31d4f04958e0faa5.css`, with `.flex-wrap`). The other eight are the build-dependent pages, manifests and build-named entry chunks, as at every earlier merge |
| Production smoke | 31 of 32; the one failure is the accepted exception: this session's proxy refuses the Cloudflare analytics beacon |
| F2 and the earlier corrections, against production | 54 of 54: `composer-f2-buttons` (six variants on page, card and dialog in light and dark, each label 4.5:1; keyboard ring 2 px, 2 px off, 3:1; hover; disabled; pressed; forced colours; the shipped confirmations' destructive triggers and confirms with Cancel outlined; Invite people primary, Download invoice outlined, Start a return secondary; a press dispatches what it did; S1 at 360, 390, 768 and 1440 px, a narrow drawing in a wide window, and longer labels), canvas containment, dialog rendering and Badge rendering |
| Hosted AI | Off: `HOSTED_AI` is `off` on the active version, and `/api/models` offers only `scripted` |
| Authority | Absent: no D1 database, no authority Durable Object namespace, no Worker routes |
| Experimental and local-only | Production's chunks carry no experimental or local-runner marker; the experimental workspace's deploy workflow has not run. The Design system destination, where shadcn/ui Button's page shows six treatments, exists only in the experimental build: main CI's experimental suite checks it (`composer-v6c.spec.ts`), and production exposes no such destination |
| Historical messages | Covered by the renderer's unit tests on main CI (`f2-button-emphasis.test.tsx`: a message without the new emphasis draws as before) and, against production, by the dialog-rendering spec's emphasis and unchanged-confirmation tests |
| Astryx | Unaffected: the containment guard's Astryx frames at 1440 and 390 px pass against production |
| The exhibits site | Not part of this deployment. `studio.aesthetic-function.com` deploys only through its own `deploy-exhibit` workflow (docs/deployment.md); its newest deployment is from 2026-08-04, so it still serves its earlier build, and nothing was deployed to it. Its shared-renderer behaviour with F2 and S1 was checked locally before merging, at both heads, in the S1 verification |

Evidence: `f2/evidence/merge/` (`main-ci.txt`, `production-cloudflare.txt`, `production-served.txt`,
`production-smoke.txt`, `production-corrections.txt`).

### 18.6 F2 is closed

A2, F2, is complete: six source-faithful shadcn/ui Button variants, declared destructive confirmations, triggers'
own emphasis, visible focus, emitter 0.10.0, generator 0.7.1, `block-bench` aligned with version-correct validation
(BB1), and S1, all on `main` and in production.

### 18.7 Deferred, unchanged

- Edit-mode artboard panning (I1).
- A single label wider than the dialog's room (I2).
- The inherited order-detail clipping at 360 px (one line and two buttons, identical before and after S1).
- The Overview performance watch (section 18.4).
- Real Safari, iOS and VoiceOver validation, under A8.
- The nested alert-dialog action-extraction limitation.
- The concurrent withdrawal test's timing (maintenance).
- Broader component coverage (Track C).
