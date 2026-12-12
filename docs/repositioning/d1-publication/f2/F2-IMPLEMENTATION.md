# F2: implementation plan

**A plan only. Nothing here is implemented, released or moved.** Prepared during A1's independent review, as the owner
asked when approving F2's design (decision FR-4). No emitter change or release, no contract or profile edit, and no
authority pin moves until the owner separately authorizes F2's implementation, the emitter release (F2-T2) and the
authority's toolchain pin (F2-T3), after A1's acceptance.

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
   `ex.delete-account-confirmation`: their confirm actions gain `variant: "destructive"`. After that:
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
- **Lint 0.5.0 refuses `alert-dialog-action`'s new property;**
- **shadcn/ui 3.2.0's `AlertDialogAction` cannot be described truthfully,** whether it takes the treatment as a
  `variant` property or through `buttonVariants` (F2.md section 3.1);
- **Any existing assertion would need weakening.**

### 4.1 F2's commits in this repository

1. **Failing-first tests**: F2.md section 7's eleven and section 5's additions, against today's code.
2. **The toolchain, one commit (F2-T3)**:
   - the six packages move to `^0.10.0`, with the lockfile;
   - `TOOLCHAIN` in `engine.ts`;
   - the lock rebuilt with `--update-lock`;
   - `boundaries.test.ts` stays green.
3. **The contract and profile** (F2.md 3.1 and 3.2):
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
| F2-T2 | The emitter release in `aestheticfunction/dspack-emit` | **Authorized**, release candidate first, then targeted independent acceptance before publishing; stopped with F2 |
| F2-T3 | The authority's toolchain pin moving with `composer-core` | **Authorized**, in F2's PR after the emitter is published |
| **F2-B** | The Badge correction as its own PR, A2-0, before F2 | **Done**: merged (`07b6cdf`) and closed |
| **F2-L** | Where a confirm's emphasis is declared, now that lint refuses sub-component properties (section 10) | **Needed now** |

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
version. They test the candidate, and the decision changes it.

**Acceptance criteria F2 adds at the owner's direction**, beside F2.md section 7's tests (whose item 8 already asks
for 4.5:1 text and a 3:1 focus ring for all six treatments on a light and a dark canvas):
- **The destructive Button's text contrast** in both appearances and over the supported backgrounds (page, card,
  dialog). Unsoftened, dark `--destructive` under white text is 2.77:1 (A2-0's measurement); F2's destructive
  treatment must reach 4.5:1, as A2-0's Badge does with its softened fill.
- Six visibly distinct treatments; trigger and confirm emphasis; focus visibility and target size; both A2UI versions;
  stored-message compatibility; A1's provenance and model-context behaviour when the two delete examples change; the
  exact approval and toolchain transition, never carrying approval across a changed identity.
