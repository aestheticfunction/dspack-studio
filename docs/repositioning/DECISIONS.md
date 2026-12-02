# Decision register

Product-owner decisions on the Composer repositioning, recorded 2026-11-24, with the conditions attached and what M0 found that bears on each. The full analysis each decision was made on is in PROPOSAL.md, section F. These decisions do not authorize M1 or any later milestone.

| # | Decision | Condition or limit | M0 evidence since |
|---|---|---|---|
| D1 | Accepted: interface blocks evolve into compositions | | ADR draft R1 |
| D2 | Accepted: the interaction boundaries evolve | Composer stays an authoring, simulation, governance and publishing environment, never a production workflow execution platform | ADR draft R2 |
| D3 | Accepted: project-level interaction contracts | | ADR draft R3 |
| D4 | Accepted: expansion-first instantiation with verified bindings | Later data updates must not get around governance, with negative tests | ADR draft R4 sets the three rules and the tests; the Playground exploration shows a refused agent update |
| D5 | Accepted: Astryx as contracted (D5a) is the initial reference | D5b investigated and documented only; owner-authored purposes for the vertical identified | ASTRYX-D5B.md: two purposes needed (`loading-state`, `status-feedback`), one ruling (is a booking `destructive-action`?) |
| D6 | Accepted: staged protocol migration | Verified final A2UI 1.0 is required for the revised public release; 0.9.1-only during experimental development | PROTOCOL.md: 0.9.1 output passes an independent validator (17 of 17); the "1.0" output fails final 1.0 three ways and is upstream work |
| D7 | Accepted: AG-UI upgrade and live agent execution deferred | | |
| D8 | Deterministic and offline baseline only | A separately costed live evaluation proposal | BASELINE.md; LIVE-EVALUATION-PROPOSAL.md proposes a pilot of about $1 under a $5 ceiling |
| D9 | Accepted in principle: model tiering experiment | Execution and cost need separate authorization | Folded into the pilot's decision table |
| D10 | Accepted as a direction for prototyping | Not a final UI specification; three workspace approaches explored first | UX-EXPLORATION.md and the clickable prototype: recommends one workspace with three coordinated views |
| D11 | Accepted: experimental rollout | | |
| D12 | Cross-repository investigation and RFC drafts only | Implementation needs separate approval | M1 scope lists the drafts |
| D13 | The name Composer is kept | Qualified as Aesthetic Function Composer where appropriate | |
| D14 | Accepted in principle: IndexedDB persistence | Migration and backward-compatibility strategy reviewed before implementation | M1 starts with that design, not the migration |
| D15 | M0 on a working branch | Release freeze and production deployment boundaries stand | Five draft pull requests, nothing merged or deployed |
| D16 | Accepted: deterministic task-completeness checks | Supplemented by offline evaluation rubrics | The pilot's task-fit checklist is such a rubric |

## M0 execution choices made by the owner

| Date | Question | Answer |
|---|---|---|
| 2026-11-24 | How to package M0's pull requests | Separate branches, one draft pull request per concern |
| 2026-11-24 | May the Cloudflare configuration be read to verify the hosted AI cause | Yes, read-only (GET requests only) |

## Decisions now needed (for R0)

| # | Decision | Recommendation | Why now |
|---|---|---|---|
| N1 | Whether hosted AI should be turned back on, and for whom | Re-apply Access first, or accept public generation bounded only by the gateway's daily limit (HOSTED-AI-AVAILABILITY.md) | The public site can only replay samples today |
| N2 | Authorize the live pilot | Yes, at $5, after N1 | Every model-dependent threshold is provisional without it |
| N3 | Ship the example-integrity review (detect, then keep, restore or leave out) | Yes, in M1 | Existing projects may hold mis-attributed examples; fix (a) only stops new ones |
| N4 | Author `loading-state` and `status-feedback` for the Astryx project, and rule on whether booking is `destructive-action` | Author both; booking is not destructive | Needed before the hotel vertical's state surfaces exist |
| N5 | Adopt "one workspace, three coordinated views" | Yes, as the prototyping direction for M1 | Settles the Compose layout before M1 builds it |
| N6 | Authorize M1 as scoped in M1-SCOPE.md | | Stop point |

## After R0: the independent review (2026-11-25)

The owner accepted the independent review ([R0-REVIEW.md](R0-REVIEW.md)) with conditions, then gave final approval for the M0 remediation. Numbers are the review's section 8. They refine D4, D10 and D14 above and settle N5 and N6.

| # | Decision | Owner's answer | Condition or limit |
|---|---|---|---|
| 1 | Accept R0 with the revisions in the review's section 2 | Accepted | |
| 2 | Make the M0 revisions on the existing draft branches | Accepted | Replay provenance and ancestry; no duplicate or misleading examples; browser and agent paths consistent; availability messaging; production smoke stable with hosted AI on or off; headings; Checks; documents; corpus hash portability |
| 3 | Merge as #117 and one combined trust-fix pull request, in place of five | Accepted | The four original pull requests stay open as review records until the combined one is approved |
| 4 | Trust fixes may ship ahead of the repositioning | Accepted | The merge stays the owner's act; merging to `main` deploys production |
| 5 | Fix the live form-field defect | Accepted | Separately scoped; upstream behaviour confirmed first; no unrelated shared-renderer change |
| 6 | Immutable instances (one instance, one surface); no binding by tracing, I0, rule coverage or in-place updates in M1 (amends D4) | Accepted as the initial strategy | Not a permanent ban on incremental updates; keep entered data, focus and meaningful state across a replacement where appropriate; surface ids unique across sessions and instances; prove each repeated element's payload, not by position alone; separate message correctness from renderer fidelity; keep deterministic governance, version pins, fail-closed behaviour and confirmation of consequential actions |
| 7 | Verification levels 1a, 1b and 2 | Accepted | |
| 8 | Persist nothing before R1a (refines D14) | Accepted | |
| 9 | M1 only up to R1a | Scope accepted | **Implementation not authorized** |
| 10 | Protocol stages P0, P1, P2 | Separation accepted | P0 accepted in principle as a separately scoped task; P1 and P2 not authorized; final A2UI 1.0 remains a public-release requirement |
| 11 | Unified, canvas-first workspace (refines D10; settles N5) | Approved | Refined exploration in `prototypes/composer-workspace.html` |
| 12 | Uploading a Worker version on every branch push | Keep the current branch-build configuration for this milestone | Minimise pushes; how it could be turned off is documented in `docs/deployment.md`; no Cloudflare change authorized |
| 13 | Commit the review | Accepted | Without private links, session identifiers or inappropriate deployment details |
| 14 | Storage before the experimental build writes new shapes | Separate storage keys for the experimental application | Implementation deferred to the appropriate post-R1a milestone |
| 15 | Approved versions and newer drafts of one composition | May coexist | Approved versions are immutable; editing one creates a new draft; implementation deferred |
| 16 | An unbound input field | Keeps its local value for the lifetime of the surface and dispatches nothing | Verified against the pinned and current upstream renderers before the fix; no conflict found |
| 17 | When M1 to R1a and P0 may start | Not until the M0 remediation has been reviewed and verified | Supersedes N6 |
| 18 | One side panel below 1440 px, with the inspector breadcrumb | Keep the prototype's behaviour | Revisit through usability evaluation, not another design exercise |

All architectural conditions recorded above remain in effect.


## Library acceptance and the designer-first refinement (2026-11-26)

The owner accepted the corrected Library and decided the following. #128 (list semantics) and #127 (the Library, with R1 to R4) are merged and verified in production.

| # | Decision | Owner's answer | Condition or limit |
|---|---|---|---|
| 19 | Refine the workspace designer-first (D0) before any authoring | Approved | On the existing workspace; no new shell and no parallel governance; not merged or deployed without further approval. Record: [m1/d0/README.md](m1/d0/README.md) |
| 20 | First-run task T3 | Corrected: "Identify the approved version and explain whether it has been published for external agent consumption" | Passing checks, human approval and future publication stay distinct |
| 21 | Usability evaluation of D0 | Three to five designers, the five tasks ([m1/d0/USABILITY-SCRIPT.md](m1/d0/USABILITY-SCRIPT.md)) | Observations are kept apart from engineering verification. No AI evaluation is presented as a human usability test, and no participant is contacted without the owner |
| 22 | The af-site theme compiler | Intended to graduate into `dspack-gen` as the shared compiler | Subject to explicit licensing, ownership and cross-repository authorization. No duplicate generator, and no private af-site code in this repository. Plan: [THEME-INTEGRATION-PROPOSAL.md](THEME-INTEGRATION-PROPOSAL.md) |
| 23 | AF brand identity, workspace appearance and canvas design-system styling | Kept separate | Workspace themes never modify composition definitions, governance outcomes, design-system tokens or computed canvas styling |
| 24 | Workspace themes | AF dark during D0, as a temporary scope decision | Dark-only is not a permanent restriction. A later increment supports original AF, neutral light, neutral dark and custom themes through the shared compiler |
| 25 | Getting-started documentation | A future requirement: concise getting-started docs with working examples | Not an extensive documentation suite, and not part of D0 |

## The independent D0 audit and D0.1 (2026-11-27)

The owner accepted the independent designer-first audit of D0 as the authoritative review for this increment, with targeted corrections before authoring (D0.1, [m1/d0/d01/README.md](m1/d0/d01/README.md)). The architecture is not reopened, and no further comprehensive review is commissioned.

| # | Decision | Owner's answer | Condition or limit |
|---|---|---|---|
| 26 | Layout criteria | 200 px stays the preferred desktop target at 1280 × 800, for approved **and** draft versions. The phone target becomes a provisional **about 300 px** (was 260). At least 60% canvas at 1280 with one panel | Readable controls come before any pixel target; deviations are reported, never bought with smaller type or targets. One consistent measurement reference before and after |
| 27 | Readability floors in the experimental workspace | 12 px labels and toolbar text, 14 px guide and inspector reading text, 44 px primary phone targets, contrast at least 4.5:1, sentence case preferred, a quieter workspace that recedes behind the design | The solid accent is for meaningful primary actions only. Draft status is said separately from passing checks. The legacy production application is not redesigned |
| 28 | A neutral, customizable working environment | A product requirement before broad external designer evaluation | It covers type scale, face and weight, case and tracking, spacing and density, elevation and borders, semantic status colours, and an independent canvas surround, through the shared compiler plan ([THEME-INTEGRATION-PROPOSAL.md](THEME-INTEGRATION-PROPOSAL.md)), subject to its own authorization |
| 29 | The Compositions panel and first run | The list comes before the guide, which stays compact and expandable and can be hidden at any time | Usability task 1 names Hotel results and still starts on Projects. A minimal contextual Library entry on the experimental Projects page is allowed; no landing-page redesign |

## D0.1 acceptance and the first authoring increment (2026-11-27)

The owner accepted D0 and D0.1 as the experimental workspace foundation. #129 is merged and verified in production. Engineering acceptance is not human usability validation: the sessions are still to be held.

| # | Decision | Owner's answer | Condition or limit |
|---|---|---|---|
| 30 | D0.1's layout trade-offs | Accepted | Readability, target sizes and hierarchy come before canvas-position targets. Kept: sentence-case workspace type, the minimum sizes, contextual onboarding, list prominence, the checks, approval and publication distinction, plain refusals, progressive disclosure, canvas first. Measurement references stay consistent |
| 31 | Composition authoring A1 to A4 | Authorized after #129's production verification | Extend the workspace; no parallel editor, pipeline or shell. No template editing, input or action declaration, block promotion, Playground, publication, theme work or paid inference. Not merged or deployed without approval. Record: [m1/authoring/README.md](m1/authoring/README.md) |
| 32 | An authoring walkthrough for designers | Prepared alongside the first-run script ([m1/authoring/AUTHORING-WALKTHROUGH.md](m1/authoring/AUTHORING-WALKTHROUGH.md)) | Human observations kept apart from tests and AI assessments; no one recruited or contacted; it may run alongside development |
| 33 | Authoring before the shared theme compiler | Accepted | The neutral, customizable workspace stays a requirement before broad external designer evaluation (decision 28). The compiler's graduation into `dspack-gen` stays subject to its own authorization |

## A1–A4 acceptance and shared workspace theming (2026-11-27)

The owner accepted A1 to A4. #130 is merged and verified in production. The shared theme compiler and a customizable workspace come next, before structure authoring. Record: [m1/appearance/README.md](m1/appearance/README.md).

| # | Decision | Owner's answer | Condition or limit |
|---|---|---|---|
| 34 | **Approval withdrawal** | A requirement, recorded now; implementation deferred | An approved definition stays immutable, but its authorization can be withdrawn. Withdrawal keeps the exact version and its history, stops any later authorized consumption and invalidates runtime authorization. Restoring approval needs an explicit human decision. It never silently authorizes a fallback version. It is distinct from supersession. Packaged and local (this-device) approvals stay distinct. **Implemented before external agent consumption or publication** |
| 35 | Workspace theming before structure authoring | Accepted | Template and tree editing, input and action declaration, and block promotion wait for T1 to T4 |
| 36 | The theme compiler graduates into `dspack-gen` | Approved under Apache-2.0, AF keeps ownership (T1, `dspack-gen` 0.6.0, published 2026-11-27 with npm provenance) | Only the compiler, its schema, constraints, solver, tests and documentation move. af-site stays private; no other af-site code, asset, font, credential or configuration moves. The optional hosted natural-language theme generation stays out, and no paid inference is added |
| 37 | One compiler, pinned exactly | af-site (T2) and Composer (T3) consume it; the canvas design system stays independent | Pinned to `npm:@aestheticfunction/dspack-gen@0.6.0` (to the reviewed commit until publication). No consumer copies, forks or re-implements it. Publishing the package needs the owner |
| 38 | Workspace appearances (T4) | Aesthetic Function, Ember and Slate stay; Neutral dark, Neutral light and Custom are added, with density, text size, label case, header type and canvas surround | Experimental build only. Kept as a user preference: a validated closed-enum proposal, never token values. The three governed themes keep `composer.appearance.v1`. Inclusion in project export is deferred. Deterministic controls only; no natural-language generation |
| 39 | What an appearance may never change | Composition definitions, hashes, governance outcomes, approvals, check records, design-system tokens, the canvas's computed styling, and the colour scheme Astryx or shadcn/ui surfaces inherit | Held by test (`e2e/composer-appearance.spec.ts`) |
| 40 | Usability enhancements for later | Side-by-side version comparison, and a mobile preview of a composition | Recorded only; not scheduled |

Still deferred: template and tree editing; input and action declaration; block promotion; the Playground; publication and execution; protocol tracks; paid inference. Synthetic data only.

## Shared theme compiler acceptance and release (2026-11-27)

The owner accepted T0 to T4 as implemented and authorized the sequential release: `dspack-gen` #60 merged and published as 0.6.0, then af-site, then Composer, each pinned to the published package. Record: [m1/appearance/README.md](m1/appearance/README.md).

| # | Decision | Owner's answer | Condition or limit |
|---|---|---|---|
| 41 | Provenance comments in the released compiler | Kept, citing AF's internal decision-record identifiers | Identifiers only: no record contents, sensitive information or credentials. Byte-identity with the incubation compiler is preserved |
| 42 | The six workspace appearances and the five workspace choices | Kept | Experimental only. Readability, accessibility and phone interaction requirements still apply; appearance stays independent of the design system's styling and never alters definitions, governance outcomes, approval records or computed canvas styling. Human visual and usability acceptance is still outstanding |
| 43 | Approval withdrawal (decision 34) | Scheduled before external agent consumption and publication | Withdrawal never mutates or deletes the approved definition |
| 44 | Side-by-side version comparison and mobile split-preview authoring | Future usability enhancements | Neither is a prerequisite for the next advanced-authoring increment |

## Theme integration closeout and advanced composition authoring (2026-11-27)

The owner accepted the shared theme compiler release and its integration: dspack-gen 0.6.0 at `cd8755d`, af-site #131 at `18ca634`, dspack-studio #131 at `c40c83e`. Human visual and usability acceptance remains outstanding. The next increment, interaction authoring, is recorded in [m1/interaction/README.md](m1/interaction/README.md).

| # | Decision | Owner's answer | Condition or limit |
|---|---|---|---|
| 45 | af-site production deployment | A merge to af-site `main` deploys production automatically (Workers Builds), as #131 did | Future merge authorizations for af-site are deployment authorizations; the manual `deploy.yml` is no longer the only path |
| 46 | dspack-gen 0.6.0 changelog wording ("0.6.0 — unreleased") | Corrected in the next appropriate release | No version is published only to correct it |
| 47 | Interaction authoring | Authorized on an isolated branch: Structure view, canvas selection, contextual input and action authoring | Extends A1 to A4. No parallel schema, editor, shell or pipeline; no layout or template-tree editing; not merged or deployed without approval |
| 48 | Element identity | Definition-level: a template node's literal id, or its state and template path | Rendered ids are never stored or used as identities; which item was picked comes from the instance's own binding evidence |
| 49 | Private (sensitive) fields | A private field is masked on screen (the contract's `type: "password"`), and a version with an unmasked private field is not approved here | The packaged approved Hotel search v1 is immutable and stays unmasked; its drafts must mask before approval |
| 50 | Safeguards in the editor | A confirmation cannot be turned off; a consequential action sends fixed values only; a repeated action sends its own item's values only | The editor never relaxes a safeguard; the host's stale-action refusal, once-per-surface and idempotency are unchanged |
| 51 | Declarations are unique | One input per name and per node, one action per name and per node, an action named as the emitter names its node | Added to the core loader; every packaged composition already complies |

## Interaction authoring acceptance, sensitive-field rule and approval withdrawal (2026-11-27)

The owner accepted interaction authoring; #132 is merged (`7927694`) and verified in production. Human usability evaluation remains outstanding.

| # | Decision | Owner's answer | Condition or limit |
|---|---|---|---|
| 52 | A draft with an unmasked private (sensitive) input cannot be approved | Approved (decision 49 confirmed) | The packaged Hotel search v1 stays immutable with its historical evidence, and its unmasked private field stays named as a limitation |
| 53 | Historical approvals and current safety rules | Before external agent consumption, every approved version must satisfy the current sensitive-data requirements | A historical approval never exempts a version from current safety checks. Synthetic data only; sensitive values are never persisted, put in diagnostics or carried into replacements |
| 54 | Automatic af-site production deployment on merge (decision 45) | Acknowledged and accepted | Future af-site merge authorizations account for it. No other website or Cloudflare change is authorized |
| 55 | Interaction-authoring deferrals | Accepted: input starting values, nested repeats, canvas selection with conditions, direct keyboard selection on the canvas | Structure remains the keyboard route to every selectable element. The schema is not expanded only to lift these |
| 56 | Approval withdrawal (decision 34) | Implemented on this device as an authorization-lifecycle decision ([m1/withdrawal/README.md](m1/withdrawal/README.md)) | The definition and its check evidence never change. Restoring needs an explicit decision and a check issued after the withdrawal. A packaged approval is withdrawn by a local record only. Withdrawal is not supersession, and no substitute is authorized |
| 57 | Template and component-tree editing | Authorized after #132's verification, on the existing schema, loader, expansion and pipeline | Separate from withdrawal; not merged or deployed without approval |

## Visual template editing (2026-11-27)

Implemented after #132's verification, stacked on approval withdrawal. Record: [m1/template/README.md](m1/template/README.md).

| # | Decision | Answer | Condition or limit |
|---|---|---|---|
| 58 | Content | Text and labels are parts of the existing template language (fixed text, declared fields, both joined); props are the contract's own | No expressions, code or props outside the contract. An element with an id changes in every state that shows it |
| 59 | Identity | Literal ids are unique across states and never emitted alike. A rename updates every reference in one operation or is refused | Bindings are by id, so structural changes never redirect them; emitted ids are never stored |
| 60 | Insertion | Text, Badge, Button, Text field, Card and Selectable card, where they fit | A button is declared with its action and a text field with its input, in the same edit. Dialogs, tables, menus and details lists are not insertable yet |
| 61 | Removal | Dependencies are said first and resolved in the same edit, never silently | Refused without resolution |
| 62 | Recovery | A session-only undo and redo of element and structure edits | No comprehensive history or collaboration |

## Authoring review acceptance and professional authoring refinement (2026-11-28)

The independent visual authoring review was accepted as the reference for this increment. Its Priority 1 corrections were merged with #133 and #134. Record: [m1/refinement/README.md](m1/refinement/README.md).

| # | Decision | Owner's answer | Condition or limit |
|---|---|---|---|
| 63 | J1 Structure row labels | Content first, with a semantic component icon; the component name where nothing is shown | The full type, label and behaviour stay in the accessible name and tooltip. The term Structure is kept |
| 64 | J2 Side panels (amends decision 18) | One panel at a time stays the default from 900 to 1439 px. From 1280 px the designer may choose Structure and the inspector together, in compact widths (about 248 and 312 px) | Single-panel mode keeps at least 60% canvas. The chosen pair may give about 56%, if the composition stays usable and nothing overflows. The phone's modal sheets are unchanged |
| 65 | J3 Component picker | Show the supported insertable components; tell compatible from incompatible, with reasons | The five components not yet insertable are not listed as choices until their authoring exists. No search or categories at this count |
| 66 | J4 Withdrawal access | Reachable through composition-level version management whatever element is selected; never in the Structure toolbar | Explicit confirmation, safe default focus and every withdrawal safeguard are kept |
| 67 | Undo placement | Undo and Redo with the canvas controls (on a phone, in the open sheet) | Their scope is unchanged (decision 62) |
| 68 | Known-invalid placement | The picker and Move to try each choice on a copy through the loader before it is offered | The interface prevents known-invalid choices; the loader stays the authority on confirm |
| 69 | The draft's next step | Run checks and Approve beside the draft chip when the inspector is closed; Approve confirms in place | Approval keeps its existing confirmation and meaning |
| 70 | Carried forward | Decision 56's withdrawal follow-ups and decisions 52 and 53's sensitive-data requirement are open | For the milestone before external agent consumption; not resolved by presentation work |

## State, transition and dialog authoring (2026-11-28)

These slices were authorized after #135 and #136 were verified. Record: [m1/states/README.md](m1/states/README.md).

| # | Decision | Answer | Condition or limit |
|---|---|---|---|
| 71 | State authoring | Create, duplicate, rename, reorder and remove states, and set each state's purpose and condition, on drafts, through the existing schema (composer-core `states.ts`) | References follow in one step or the change is refused. Removal says what depends on the state first. The last state stays. A confirmation state is not duplicated |
| 72 | Conditions | Typed controls over declared fields only: always, or all of *is given*, *is empty*, *has at least N items* (lists) | No expressions. States the data can never choose are reported |
| 73 | Transitions | Represented as the schema allows: the states an action is sent from, its confirmation, and the conditions by which the data chooses the next state | A next-state declaration (`leadsTo`, intent only) is proposed in [m1/states/TRANSITIONS-PROPOSAL.md](m1/states/TRANSITIONS-PROPOSAL.md), awaiting approval |
| 74 | Dialogs | Dialog and Confirmation dialog are insertable where the contract's rules hold: a confirmation only in a destructive state (one per state), a dialog elsewhere; never nested, never repeated | A confirmation is declared with its consequential action; generic action labels are refused |
| 75 | Undo and state edits | State edits are not part of Undo (decision 62 unchanged) | An undo step conflicting with a later state edit is refused, with the reason |

## Block promotion (2026-11-28)

Slice D of the advanced-authoring increment, authorized after #135 and #136 were verified. It is independent of slices A to C. Records: [m1/promotion/README.md](m1/promotion/README.md) and [m1/safeguards/README.md](m1/safeguards/README.md).

| # | Decision | Answer | Condition or limit |
|---|---|---|---|
| 76 | Block promotion | A packaged block becomes a new draft composition (composer-core `promotion.ts`, from the unchanged `upcastBlock`): a new stable id, version 1, props as data, examples as examples, one state for its first intent | The block is never changed. Nothing is approved or published by promoting |
| 77 | Unresolved interactions | Each block action is mappable, conditional, computed or no longer sent. Nothing is mapped for the designer. Approval is refused until each is declared or explicitly removed, through ordinary undoable edits | A missing source block keeps approval blocked. A whole conditional part can now be removed in Structure |
| 78 | Provenance | Kept on this device in a validated `promotions` record, beside the composition, not in it | The strict 0.2 schema is unchanged. Discarding a promotion with no approved version removes it |
| 79 | Not carried | What a 0.2 composition cannot declare (checks between fields, further intents) is said in the confirmation and the inspector | Never dropped silently. Carrying it would need a schema extension, not proposed here |
| 80 | Safeguards before discovery | The exact requirements for cross-tab withdrawal and restoration, stale authorization, pre-withdrawal commitments and sensitive data in historical approvals are recorded with a narrow implementation | Not implemented here. Recommended as one small increment before agent-facing discovery, starting with the authorization-record race |

## Final authoring closeout (2026-11-28)

Authorized with the acceptance of #137 to #139.

| # | Decision | Answer | Condition or limit |
|---|---|---|---|
| 81 | Transition intent | Optional `leadsTo` on an action, and `title` (≤ 60) and `description` (≤ 240) on a state, as composition schema 0.3 ([m1/transitions/README.md](m1/transitions/README.md)) | Intent only: never navigation or authorization. Targets validated and kept in step by rename and remove. Each target must be reached by an example before approval. 0.2 definitions keep their meaning and hashes; 0.2 refuses the new fields |
| 82 | Checks a promoted block had | A check between fields that a composition cannot carry blocks approval while the composition still reads every field it constrains; it is resolved only when it no longer reads one | Fails closed: field reading is over-approximated, and unknown kinds of check always block |
| 83 | Cross-tab authorization (R1) | The authorization record is kept in IndexedDB. Each change is one serialized transaction applying exactly one change; restore is compare-and-set. Tabs re-read on a broadcast and before showing ([m1/safeguards/README.md](m1/safeguards/README.md)) | No new dependency or service. Fails closed where IndexedDB is unavailable. A restoration elsewhere needs this tab's own check |
| 84 | Stale authorization (R2) | Record version 2: a persistent generation, withdrawals bound to the exact definition, restored withdrawals kept in history; every approval a tab holds is bound to the generation read before its check | Ordering never uses the wall clock. A version-1 record migrates with every entry withdrawn |
| 85 | Agent eligibility (R4) | One gate, `agentEligibility`, evaluated when asked and never stored: approved; authority available; not withdrawn, and its authorization not stale (an approval obtained before a withdrawal never counts, even after a restoration); checked under current pins, sensitive-data rules, nothing unresolved from a block, intended states reached | Not publication. Hotel search v1 is byte-identical, previewable and ineligible. A field drawn as a password must be private before a new approval |
| 86 | Pending commitments (R3) | A commitment names the version, definition and approval it was accepted under; it is kept before acceptance and re-attached settle-only after a reload; a duplicate is refused while one is open | Metadata only. Local and synthetic: nothing is executed |
| 87 | Safeguards corrections (findings on #141) | Unreadable legacy authorization evidence blocks every approval and is kept as it is; migrated legacy withdrawals match by composition and version; an approval is bound to the generation its checks began under; withdrawals are distinct per exact definition and never erase one another; two tabs cannot approve different definitions as the same version; a kept commitment key is never accepted again, an open commitment kept by another host refuses a second, and a terminal outcome is never overwritten | The commitment journal is for local synthetic use only: localStorage has no cross-tab transaction. Real consequential dispatch needs the server-side record first |

## Local agent-facing discovery (2026-11-28)

Authorized after #141, within the experimental workspace and the local synthetic boundary. Records: [m1/discovery/README.md](m1/discovery/README.md), [m1/discovery/SERVER-AUTHORIZATION-PROPOSAL.md](m1/discovery/SERVER-AUTHORIZATION-PROPOSAL.md).

| # | Decision | Answer | Condition or limit |
|---|---|---|---|
| 88 | Local discovery | `discover` returns the eligible exact versions and every other version with reasons, as `composer.local-discovery/1`, evaluated from the authority at each request with `agentEligibility` as the only gate | Minimum exposure: names and kinds, never values; examples only on request. Not published, no endpoint |
| 89 | Exact-version resolution | `resolve` takes composition, version and definition hash; refuses unknown, altered and ineligible references; never substitutes a version; renders through a fresh governed host | A reference obtained before a withdrawal is refused after it |
| 90 | Server-side boundary | Proposed, not implemented: server-owned immutable versions, authoritative approvals and withdrawals with generations, request-time eligibility, publication separate from approval, durable commitments | Browser-local approvals never become server approvals by copying; client claims are never trusted |


## Interactive Playground (2026-11-28)

Authorized after #143, within the experimental workspace and the local synthetic boundary. The server-side authorization proposal (decision 90) is accepted as the direction for external consumption only. Record: [m1/playground/README.md](m1/playground/README.md).

| # | Decision | Answer | Condition or limit |
|---|---|---|---|
| 91 | The Playground destination | The Library and the Playground are two destinations of the same canvas-first frame: conversation on the left, the rendered composition at the centre, the execution inspector on the right. "Test in Playground" launches an exact eligible version from the Library and its Agents view | No parallel schema, renderer, workflow engine or governance. Publish stays unavailable |
| 92 | The simulated agent | Deterministic and scripted: a request starts a scripted task only if it begins with one of the task's declared phrases (decision 96, superseding matching by single words), or it is refused as unsupported. Each step chooses an exact version only from the agent catalog (eligible descriptors; never excluded versions, reasons or drafts) and only if it meets the step's declared needs | No model, no free-language interpretation, no substitute when nothing fits. Tools are synthetic fixtures |
| 93 | A Playground session | One governed host per session (`include` adds a composition resolved later). The next screen is chosen only by returned data through the existing state selection; `leadsTo` is compared, never followed: matches, does not match, none declared, refused | Isolated examples are marked and never evaluated as transitions. Nothing is persisted but commitment metadata |
| 94 | The local acceptance boundary | Before each action the authority is read and the exact version evaluated, and the host accepts or refuses it in the same synchronous step. Before each new screen, and again once it is prepared, the same check; a tool answer is presented only through it. A withdrawal makes the session's host refuse the composition for good; an accepted commitment may still be reconciled | Two tabs are not atomic: an action read as authorized here can be accepted at the instant another tab withdraws. Unavailable authority refuses new actions |
| 95 | Simulated consequential actions | The existing commitment lifecycle with synthetic outcomes only: confirmation first, pending, succeeded, failed (retry is a new surface and key), unknown (reconciled by key), duplicate and conflict refused, kept across a reload settle-only | The localStorage journal is not transaction-safe. No reservation, payment, account or other external transaction occurs |

## Interactive Playground refinement (2026-11-29)

The independent product-design review of #144 is accepted as the reference for this increment ([m1/playground/README.md](m1/playground/README.md)). Owner decisions J1 to J8.

| # | Decision | Answer | Condition or limit |
|---|---|---|---|
| 96 | J1 Task matching | A request starts a task only if it begins with one of the task's declared phrases, on word boundaries; the rest is said to be unread. Explicit Start, Start again and Library launches name the task directly | Negated, unrelated or ambiguous requests start nothing. No natural-language understanding is implied |
| 97 | J2 Negative tests | Ended, withdrawn, waiting and preview screens are inert records. Duplicate, stale and conflicting tests are named controls through the same authorization and host path, sent only when the host must refuse them | Never a way to send an accepted action again. No private value is kept for them |
| 98 | J3 Experience and Inspect | Two arrangements of one run; Experience by default | Switching never changes the run, its version, typed values, conditions or authority |
| 99 | J4 Real withdrawal | Kept, set apart under "Real change on this device", and said to be real before confirmation | Restoration stays an explicit checked decision in the Library. No simulated authorization path |
| 100 | J5 Phone navigation | A taller header so the Library and Playground switch keeps 44 px targets | Canvas position never outweighs accessible targets |
| 101 | J6 Private values | Cleared once accepted for use, including when the next screen is refused, and when a screen stops being usable; kept on a validation refusal before acceptance | Never recorded, persisted or exposed anywhere |
| 102 | J7 Projects entry | One contextual line in the experimental Projects page | No change to the default application |
| 103 | J8 Second reference task | Convert Estimate to Project, after the hotel behaviour is lifted out of the session | The lift is done here (task declarations); the second task and task planning are not begun |

## Task planning and completeness (2026-11-29)

Authorized after the Playground acceptance and the #144 merge, within the experimental workspace and the local synthetic boundary. Record: [m1/tasks/README.md](m1/tasks/README.md).

| # | Decision | Answer | Condition or limit |
|---|---|---|---|
| 104 | Task declarations | A task is a bounded, developer-authored contract (`composer.task-contract/1`): steps and their requirements, tools, preconditions, conditions, the consequential action, recovery and completion. Behaviour is separate, scripted per task | No second engine, renderer, authorization or governance path; no workflow builder; no designer task authoring implied |
| 105 | Planner interface | A planner proposes selections and next steps from the agent catalog and the run's non-private memory; the scripted planner is the one implementation | A planner is never an authority: the session validates every proposal and refuses, applying nothing, what leaves the contract |
| 106 | Selection modes | Fixed (a named composition) or by capability (exactly one composition whose declared data, inputs and actions meet the step) | Not semantic selection. Ambiguity or no match stops the step; nothing is substituted; a pinned run uses its exact version |
| 107 | Second reference task | Convert an estimate to a project, on three new packaged drafts authored and checked through the existing lifecycle | Synthetic records and outcomes only; approved by a person on each device; no rule weakened, no historical definition changed |
| 108 | Completeness | Declared, machine-checkable requirements (tool, action, commitment) evaluated read-only over the run's own redacted trace (`composer.task-completeness/1`), correlated to one entity | Independent of authorization. Synthetic prerequisites, diagnostic, refused, stale, duplicate and recovered evidence never counts; a success alone never completes a task |
| 109 | Statuses | Not started, in progress, completed, incomplete, pending, unknown, failed, cancelled | Completion stays valid after a later withdrawal, with a note |
| 110 | Presentation | A task chooser with each task's preflight; per-task test conditions; an Inspect "Task" tab: objective, status, requirements with evidence links, what did not count, notes, machine-readable contract and evaluation | No governance dashboard; Experience unchanged except the chooser |
| 111 | Trace export | `composer.playground-trace/2`: version 1 plus task records, selection mode and candidates, tool outputs, synthetic markers and the commitment key in tool input | Version 1 fields keep their meaning; redaction unchanged |
| 112 | A run that stops | When a run stops before its end (nothing meets the next step, or a proposal is refused), the screen still shown becomes an inert record, "Screen as it was when the run stopped" | Nothing on it is sent any more |

## Protocol P0 and the local agent interface (2026-11-29)

Authorized after #145. Records: [protocol-check/p0/README.md](protocol-check/p0/README.md), [protocol-check/p0/agent-interface/README.md](protocol-check/p0/agent-interface/README.md), [m1/discovery/SERVER-AUTHORIZATION-RECOMMENDATION.md](m1/discovery/SERVER-AUTHORIZATION-RECOMMENDATION.md).

| # | Decision | Answer | Condition or limit |
|---|---|---|---|
| 113 | P0 pin | A2UI upstream `36725ee` (v1.0 "current"; `specification/v1_0` unchanged since M0's `1dbe86a`), 28 file hashes, exact validator versions | Re-pinned and re-run before any release claim; no tags exist upstream |
| 114 | P0 baseline | Five A2UI validators with positive and negative controls, on the hotel and enterprise compositions; a non-blocking CI job that reports changes from the committed baseline | A check whose controls fail counts for nothing; diagnostic rows are never conformance |
| 115 | Result categories | Schema conformance, renderer processing fidelity, transport and authorization evidence are reported separately | Visual rendering in an upstream renderer is not evidenced by P0 |
| 116 | Local agent interface | Read-only, MCP-shaped (2026-07-28, stateless) over the existing discovery, eligibility, exact-reference, contract and completeness interfaces; a function, not an endpoint | No credentials, endpoint, rendering, actions or commitments; never accepts a submitted trace; browser-local authority said in every answer |
| 117 | Recommended protocol sequence | Proposed for the owner, not decided: P2a renderer upgrade first (web_core 0.16.x reads today's 0.9.1 correctly), then P1a catalogs, P1b messages, P2b dual-version rendering and actions | Each step separately authorized; 0.9.1 output byte-identical throughout |

## P0 acceptance and renderer-first interoperability (2026-11-29)

P0 and the local agent-interface proof accepted; #146 merged. Records: [p2a/README.md](p2a/README.md), [p2a/AGUI-P2B-RECOMMENDATION.md](p2a/AGUI-P2B-RECOMMENDATION.md), [m1/discovery/SERVER-AUTHORIZATION-RECOMMENDATION.md](m1/discovery/SERVER-AUTHORIZATION-RECOMMENDATION.md).

| # | Decision | Answer | Condition or limit |
|---|---|---|---|
| 117 | Protocol sequence | **Approved** (was proposed): P2a renderer upgrade, P1a 1.0 catalogs, P1b 1.0 messages, P2b dual-version rendering, actions and AG-UI compatibility, then a release gate at a freshly verified upstream pin | Each stage separately reviewed and authorized; historical 0.9.1 output byte-identical throughout; P0's headless results are not visual fidelity |
| 118 | P2a scope | `@a2ui/web_core` and `@a2ui/react` 0.16.1 in `a2ui-ingest`, still consuming 0.9.1 catalogs and messages; the basic-catalog delegation, no longer published upstream and used by no registry, now fails closed; one catalog build per registry and catalog content (`catalogFor`), because 0.16 defines a permanent custom element per component implementation and a build per mount grew that set without bound | No 1.0 emission; no regenerated expected outputs; a focused PR, not merged or deployed without approval |
| 119 | Private-input transport | A2UI action payloads carry entered private values even though Composer's trace is redacted. Before external consumption, verify renderer-to-host messages, transport and infrastructure logs, model and agent context, diagnostics and audit, tool adapters, and commitments and evidence, with synthetic values | No end-to-end privacy claim from local trace redaction alone |
| 120 | AG-UI for P2b | Proposed: a version-aware envelope adapter in `agui-bridge` (one supported-versions constant, consistent batches, fail closed), `@ag-ui/core` 1.0.x upgraded first and separately; the toolkit's version-neutral envelope kept, its 0.9 generation helpers unused | No fork, no new transport, no claim of upstream toolkit 1.0 support |
| 121 | Server authorization | The Cloudflare architecture accepted in principle (separate Worker, SQLite Durable Object per project, D1 directory, Access for people, scoped revocable agent credentials, synthetic adapters first), with the refinements recorded | Access identity alone never authorizes approval or publication; nothing provisioned; synthetic data only |

## S0 acceptance and the S1 authorization (2026-11-30)

The S0 server-side authorization plan is accepted, subject to the refinements below. Merged as #154 at its approved head `05d5c28`. Record: [s0/README.md](s0/README.md), with its [runtime probe](s0/runtime-probe/README.md). The plan's own option numbers (O1 to O14) are given with each decision.

| # | Decision | Answer | Condition or limit |
|---|---|---|---|
| 122 | S0 architecture | **Accepted**, with the refinements in decisions 123 to 132 | The planning is not repeated. Nothing is provisioned |
| 123 | O1 Bundled contract | **Approved:** validators compiled at startup, and one design-system contract bundled with the server, for the initial synthetic pilot | A pilot constraint, not a permanent one: Composer keeps the direction of supporting customer-provided design systems. Dynamic compilation of a customer's contract is not implemented now |
| 124 | O2 Project authority | **Approved:** one SQLite-backed Durable Object per project is the authoritative project store. D1 is the directory, including explicitly defined tenant-level identity facts. Either required authority being unavailable, or refusing, refuses the request | **The cross-storage race is not accepted unexamined.** S0's "one accepted window" (an in-flight grant completing after its tenant admin is removed) is withdrawn. S1b defines the effective ordering of tenant-admin revocation, person disablement and in-flight project grants. The documented guarantee must match the implementation, with tests for both orders of each race. Where immediate revocation cannot be guaranteed across the two stores, the limitation is stated and the smallest safe alternative proposed |
| 125 | O3 Pin-bound approvals | **Approved:** when an applicable server toolchain pin changes, eligibility is suspended until a person approves again | Historical approvals and their validation evidence are kept, never mutated or silently carried forward. A future deployment preflight identifies the approvals a build would suspend |
| 126 | O4 Final-form candidates | **Approved:** a submission is a final-form, immutable composition definition | Its `status` field is data, never evidence of server authorization. No local approval or check record is imported as server authority. Every packaged sample goes through the same candidate, validation and explicit approval lifecycle |
| 127 | O9 Separation of duties | **For the one-person synthetic pilot,** one authenticated person may hold the author, approver and publisher roles | The operations and permissions stay distinct. Different people are not required now, and enforcing separation later must not need an identity redesign. Manual settlement of unknown commitments remains an S2 decision |
| 128 | O14 Development dependencies | **Approved:** the pinned Cloudflare runtime and testing dependencies identified in S0, confined to the runtime-test or authority package where practical; `jose` for cryptographic JWT verification; the existing pinned governance dependencies the authority needs | No unrelated workspace dependency is upgraded. No methodology-framework installation, telemetry or additional model calls |
| 129 | O5 Publications (direction) | Accepted as the direction: a publication binds a specific approval identity, and a restoration does not revive an earlier publication | Not implemented now (S1c) |
| 130 | O6 Commitments after a withdrawal (direction) | Accepted as the direction: commitments accepted before a withdrawal keep their recovery semantics | Dispatch after a withdrawal is revisited before any real external tool is authorized |
| 131 | O7 Private inputs (direction) | Accepted as the direction: the initial server execution pilot refuses compositions that require private inputs | Not implemented now (S2) |
| 132 | O8 Duplicate guard | **To be revisited before S2.** The guard must eventually identify the underlying consequential business operation, independently of protocol, session, surface and credential identity. A new or rotated agent credential must not permit a duplicate execution | S2 documents the difference between transport idempotency, pending-operation locking and durable business-operation uniqueness. S0's credential-scoped partial index is not the final production guarantee |
| 133 | Not yet authorized | No account, hostname, retention, real credential or infrastructure decision. O10 to O13 stay open | Each is decided before the increment that needs it |
| 134 | S1a authorized | Engine portability and shared authority rules, as S0 plans them: an explicit eager-compilation option with the lazy default kept; the pure authority, eligibility and safety rules moved into composer-core behind narrow compatibility exports; the packaged browser approval explicit and separate from future server authority; a permanent Worker-runtime compatibility test | No change to local product behaviour, historical hashes, pins, verdicts, fixtures or protocol outputs. Task, host and execution rules are not extracted ahead of their increments. A separate draft PR, not merged or deployed without approval |
| 135 | The Worker startup gate | Reproduce the probe with pinned, reproducible dependencies. Node and Worker identical for all 12 packaged checks and their scenarios, at both A2UI versions; no validator code generated from a request; correct negative controls; a realistic bundled entry point and its startup profile; repeated cold-start measurements; CPU profile and wall-clock reported separately. **Engineering target 700 ms** for the representative authority startup profile, against Cloudflare's documented **1 s** limit | Local wall-clock measurements are not proof that a production deployment is eligible. If startup approaches the limit without reasonable margin, work stops and recommends build-time validator compilation. Sibling packages are not modified or released for that without further authorization |
| 136 | S1b, conditionally authorized | Once S1a passes its gates, on a separate branch stacked on the exact verified S1a head: the local authority as S0 plans it, with decisions 123 to 128 and the security requirements of this authorization (transactional checks at the point of mutation, no transaction held across an external await, the O2 ordering verified, fail-closed identity, tenant and project isolation, validation never approving, no implicit trust of local or packaged approvals, stale pins authorizing nothing, withdrawal and restoration ordering, no client-supplied value echoed into refusals, records, logs or diagnostics, proven with synthetic canaries) | Local signing keys and the real verification code, never an authentication bypass. Invocation logging off in the proposed configuration; local logging tests do not establish production privacy. A separate draft PR, not merged or deployed without approval. S1a is not merged to begin S1b |
| 137 | S1 is local only | Nothing is provisioned (no Worker, Durable Object namespace or D1 database), no Access application or service token, no account plan, spending limit or permission change, no deployment workflow, no hosted AI or paid inference, no real tool or customer data, no S1c, S2 or S3, no OpenUI or other protocol | The authority is not exposed through the public Composer deployment. The existing public application and its production safeguards are kept |

## S1a acceptance and the S1b security remediation (2026-12-01)

The independent security review of S1a ([aestheticfunction/dspack-studio#155](https://github.com/aestheticfunction/dspack-studio/pull/155) at `884a9d3`) and S1b ([aestheticfunction/dspack-studio#156](https://github.com/aestheticfunction/dspack-studio/pull/156) at `19d7f70`) is accepted. Record: [s1b/review/REVIEW.md](s1b/review/REVIEW.md), with the review's probes; dispositions in [s1b/README.md](s1b/README.md), section 14.

| # | Decision | Answer | Condition or limit |
|---|---|---|---|
| 138 | Toolchain transitions and approval rollback (review B1) | **Explicit human reauthorization is required after a toolchain transition.** Returning to a previously used set of pins never silently revives an approval suspended by an intervening transition. A durable, monotonically increasing toolchain epoch, recorded in the directory as explicit, audited transition events, is the authority for which build may authorize. Approvals and restorations bind the toolchain identity and epoch; standing requires the current pins and the current epoch | Historical approvals and validation evidence are kept. Fail closed on an unknown, unavailable or incompatible toolchain state. Older builds and stale observations authorize nothing. An incomplete transition is never described as applied; an activation barrier stops authority being created while one is pending. Implemented and exercised locally only; the deployment preflight and activation requirements are recorded, not run. Refines decision 125 and S0's AUTH-6 |
| 139 | S1a | **Accepted** in principle: its functional, artifact-integrity and local startup gates | Both PRs stay in draft during the S1b remediation. The failed Cloudflare preview check on `884a9d3` remains an unresolved verification gap; its cause is not established, and no empty commit is made to retrigger it |
| 140 | Startup optimization (B2 of the S1a decision) | Unnecessary; not authorized | Existing startup evidence is reused unless the remediation adds a material startup dependency or significantly changes the bundle |
| 141 | Cross-storage revocation (review B2) | The incomplete-delivery window can affect **any number** of in-flight requests, not one. A configurable 10-second principal lifetime is retained for initial synthetic testing, and is provisionally acceptable for a private synthetic pilot subject to independent review of the complete revocation-ordering guarantee | The observation time is stamped before the first directory read; a separate, narrow future tolerance applies; expired or implausibly future-dated observations are refused, rechecked in the authorizing commit. No hard real-time guarantee is claimed: the bound depends on clock agreement. What must be verified before real external execution is recorded |
| 142 | Directory transactions (review B3 and B4) | Every tenant-level directory write enforces the actor's current standing, its target's expected state and the tenant's last-admin protection inside the same atomic D1 transaction that applies it. A write that changes nothing is answered as unchanged, never as done; fences, epochs and audit correspond to what committed | No prior Worker-level check or project fence is relied on for directory-local authorization. No atomicity is simulated with separately awaited writes |
| 143 | Test trust root and storage immutability (review N1, N2) | Closed in S1b. The deployment build has no configurable key set: the only trust root is the issuer's published keys, and local tests serve their keys from that address. Every guarded object table also refuses an insert that would collide with an existing row, so replacement semantics cannot bypass insert-only guarantees | Tested in the Worker runtime's own SQLite. Legitimate idempotent submission is unchanged |
| 144 | Deferred review findings | N3: verify raw artifact bytes at the integrity boundary before authority deployment. N4: sequence-aware directory index updates and bounded retries before S1c acceptance. N5: one-person pilot permissions and invitation trust assumptions explicitly accepted. N6: verify authoritative D1 read behaviour during infrastructure validation. N7: strengthen import-boundary coverage before authority deployment. N8: isolate-wide runtime approval objects must never become server authority during S2 extraction | Not implemented in S1b; each is a gate on the increment named |

## Final S1a and S1b acceptance and integration (2026-12-01)

The independent follow-up review of the S1b remediation is accepted. It found every required finding resolved and no remaining merge blocker. Record: [s1b/review/FOLLOW-UP.md](s1b/review/FOLLOW-UP.md). The reviewers' probes, including the recovered final privacy probe, are in [s1b/review/probes/](s1b/review/probes/), with their provenance in [s1b/review/PROBES.md](s1b/review/PROBES.md).

| # | Decision | Answer | Condition or limit |
|---|---|---|---|
| 145 | S1a and S1b accepted | **Accepted at the exact reviewed heads:** S1a `884a9d325867e221a337227a59a3944eec199768` ([aestheticfunction/dspack-studio#155](https://github.com/aestheticfunction/dspack-studio/pull/155)) and S1b `c0a9dcee61b42e7ee025e53317f7e46e57c39288` ([aestheticfunction/dspack-studio#156](https://github.com/aestheticfunction/dspack-studio/pull/156)). Integrated in sequence with merge commits: **S1a as `f8355cd`**, and **S1b as `21fb2a2`**. The S1b PR's head `d010d0f` is `c0a9dce` with `main` merged in; its tree is identical to `c0a9dce`'s | No further S1b implementation cycle. Integration evidence: [s1b/README.md](s1b/README.md), section 17 |
| 146 | The S1a preview failure | **Accepted as a documented upload-failure exception.** The Workers Builds log for `884a9d3` shows the compile, typecheck, static export and artifact-isolation check passing, then HTTP 503 from the Worker versions API at 2026-11-30T23:19:36.648Z, Ray ID `a62d93d7ce63e911-LHR`. No preview retry was made | The infrastructure cause remains unverified. This replaces decision 139's open verification gap |
| 147 | Residual review observations | **Accepted as recorded** in FOLLOW-UP.md: build identity is manual; the transition drain has no floor in code; tenant-level operations are not build-gated; directory point-in-time recovery is left to the account owner; object `meta` rows are guarded only against lowering | Each is carried into decision 148 or 149. The preserved privacy-probe observation is closed by the recovered final probe |
| 148 | Required in S1c | 1. Authority build identity derived automatically, or enforced by the build.<br>2. An enforced transition drain floor covering the longest permitted principal lifetime and the clock assumptions across concurrently operating builds.<br>3. An explicit build and transition policy for tenant-level operations.<br>4. N4: ordered directory-index updates and bounded retries | S1c implementation is subject to separate authorization |
| 149 | Before any authority deployment | 1. Raw prepared-artifact byte verification (N3).<br>2. Wider import-boundary verification (N7).<br>3. Authoritative D1 read verification (N6).<br>4. Tested point-in-time recovery and epoch reconciliation.<br>5. Object metadata replacement protection.<br>6. Production timing, privacy and revocation-delivery verification | No authority deployment or provisioning is authorized |
| 150 | The authority stays undeployed | Integrating S1a and S1b deploys only the public Composer, through its existing automatic Workers Builds path. The authority has no production route, binding, resource, deployment workflow or public exposure | Verified after each merge (s1b/README.md, section 17) |

## S1c: publication and scoped agent credentials (2026-12-01)

S1c is authorized after the S1a and S1b integration and the acceptance record. It is implemented locally from `main` at `871f01b`, as S0's S1c, with O5 and O13 approved, the follow-up review's residual findings addressed and N4 resolved. Nothing is deployed or provisioned. Record: [s1c/README.md](s1c/README.md).

| # | Decision | Answer | Condition or limit |
|---|---|---|---|
| 151 | O5 Publications | **Approved and implemented.** A publication is separate from approval and binds one exact immutable definition, one A2UI version, the approval that stands (id and generation), the toolchain epoch and build, and one audience of the project, each checked in the commit that writes it. Publication never approves. A withdrawal ends it in the same transaction; a toolchain transition ends it when the object learns the new epoch; revocation is durable. A restoration, reapproval or rollback never revives one; a fresh publication is an explicit publisher request | Nothing is substituted: a newer approval or definition is never published in place of the one named. At most one live publication per definition, A2UI version and audience |
| 152 | O13 Agent credentials | **Approved for local synthetic implementation, and implemented:** at most 90 days; scopes `discover`, `session`, `act`, closed and explicit; rotation overlap at most seven days, never extending the expiry; at most two live secrets; revocation invalidates every secret; one tenant, project and audience per credential; no wildcard | Pilot implementation constraints only. No production credential is authorized. The only agent route is `GET /agent/v1/whoami`; it grants nothing |
| 153 | Credential secrets | Generated in the Worker from the runtime's cryptographic random source (256 bits); only the SHA-256 reaches and is stored by the project's object; the plaintext is returned once, on issuance or rotation; hashes are compared in constant time; every unauthenticated agent request gets one byte-identical answer. D1 holds only routing locators, never a secret or hash | A credential id is public (S0 4.1); that a known id reaches the object is not hidden |
| 154 | Build identity and transition policy | **The build identity is derived:** the bundler's digest of every bundled file, the directory migrations, the bundler's version and options and the runtime settings, combined with the gate-preparation lock. The hand-raised `AUTHORITY_VERSION` is removed. **Policy:** any change to anything the Worker bundles, or to how it is built, is a new build needing a drained transition and fresh approvals and publications. No compatible-build exemption | A narrower identity would need a reviewed manifest proving that the excluded code cannot affect any decision; not in S1c |
| 155 | Transition drain floor | Each epoch records its principal bounds (longest lifetime, widest future tolerance). Every Worker and object configured beyond its active epoch's bounds refuses to serve. The drain floor is max(lifetime) + 2 × max(tolerance) + 1 s across the outgoing and incoming epochs, enforced in code and in the directory's schema. Zero, negative and insufficient drains are refused, as are an undrained activation and a second epoch inserted active | Assumes every clock within the tolerance of true time, and begin and activation timed on one operator clock. A locally verified bound, not a production guarantee, until clock skew is measured where the authority runs |
| 156 | Barrier and tenant-level policy | The barrier also stops publication, credential issuance and credential rotation. Stopping is never barred: withdrawals, publication and credential revocations, role revocations and reads continue. Creating an audience and granting a role are not barred: neither binds an epoch. Tenant-level writes that raise standing (project creation, invitation, re-enabling a person) are applied only by the active epoch's build, checked in their own D1 transaction; reductions are never stopped | A pending barrier does not stop tenant-level writes: they bind no toolchain epoch |
| 157 | N4 resolved | Directory index writes are sequence-aware: newer-only, a revocation is a tombstone, the schema refuses anything that does not move forward, and a locator's project never changes. Retries back off (1 s × 4ⁿ, at most an hour apart) and stop after 8 attempts; an exhausted delivery is recorded (state, audit row, authority read). An index delays access and never grants it | Closes decision 144's N4 condition before S1c acceptance |
| 158 | Who may stop | Tenant admins may revoke publications and credentials and list credentials, as they may withdraw; they may not publish, issue or rotate. Revoking a publisher's role does not revoke the credentials they issued: credentials are the project's | An extension of S0's publisher-only rows, for review |
| 159 | Deferred from S1c | Not implemented: `usage_counters` and agent-authentication rate limiting; auditing refused agent authentications (now logged with closed fields only); scopes beyond recording (no agent operation needs one yet); discovery, sessions and MCP. Added before any authority deployment, beside decision 149: clock skew measured with each epoch's tolerance set at or above it; the directory's triggers verified in production D1; credential abuse limits; an operator procedure for exhausted index rows | Decision 132 unchanged. No S2a, S2b or S3 |

## S1c acceptance and the S2a authorization (2026-12-01)

The independent S1c security review is accepted. It found no blocking finding and no remaining merge blocker. Record: [s1c/review/REVIEW.md](s1c/review/REVIEW.md), with its probes in [s1c/review/probes/](s1c/review/probes/) and their provenance in [s1c/review/PROBES.md](s1c/review/PROBES.md). Integration and production verification: [s1c/README.md](s1c/README.md), section 13.

| # | Decision | Answer | Condition or limit |
|---|---|---|---|
| 160 | S1c accepted | **Accepted at the exact reviewed head** `8deafbfa01d280bec2715fcecaac763a10fbe23d` ([aestheticfunction/dspack-studio#158](https://github.com/aestheticfunction/dspack-studio/pull/158)), base `871f01b`, verified by CI run 46669119394. **Merged as `b547831`**, a merge commit pinned to that head, whose tree is identical to it. The five product decisions accepted with S1c remain approved | The reviewed tree was not modified before the merge. This record is a separate documentation commit in the S2a PR |
| 161 | S1c production verification | Main CI on `b547831` (run 46754766239) passed. The public Composer deployed as version `ec2b4d25`, active and latest, with `HOSTED_AI` `"off"` on both; public hosted generation is unavailable. A2UI 0.9.1 remains the default; experimental features stay isolated; the default artifact check is clean; protocol baselines are unchanged. Production smoke: 32 of 33, the one failure being only the accepted analytics-beacon and favicon exceptions, with the expected optional local-agent probe | The authority stays undeployed (decision 150): no Worker, database, namespace, route, binding or deployment workflow |
| 162 | The S1c review's observations | **Deferred, not waived.** Mandatory before the first authority deployment:<br>1. Close the build-identity coverage gap the review demonstrated by changing `tsconfig.json`.<br>2. Bind build identity to the deterministic executable output and the relevant configuration, without circular self-hashing.<br>3. Activation tooling obtains trusted current time itself and never accepts an operator-supplied timestamp.<br>4. Strengthen the directory index tables against collision and replacement (`INSERT OR REPLACE`).<br>5. Require the active epoch's build for binding a first sign-in's identity.<br>6. Privacy-safe authentication identifiers, abuse limits, usage counters and bounded security logging.<br>7. Review defence-in-depth storage enforcement of credential expiry and the live-secret limit.<br>8. Every earlier deployment requirement stands (decisions 149 and 159) | Not implemented in S2a |
| 163 | Stopping and superseded builds (clarification of decision 156) | Stopping operations remain available while a transition is pending. A build the active epoch does not name (incompatible or superseded) refuses every project operation, stopping included; tenant-level reductions work from any build | The barrier and a superseded build are distinct conditions |
| 164 | N4 | **Accepted as resolved** (decision 157) | |
| 165 | S2a authorized | Conditional on the S1c integration and production verification, which succeeded. S0's S2a, from the verified `main`: a behaviour-preserving extraction of the shared execution and task rules into composer-core. No new architecture planning | S2a is opened as a separate draft PR and stops there: no S2a merge, no S2b. Decision 132 unchanged; O6 to O8 must be resolved before S2b |

## S2a: the shared execution and task rules in composer-core (2026-12-01)

Implemented from the verified `main` at `b547831`, as S0's S2a, under decision 165. A draft for independent review; no S2a merge and no S2b. Record: [s2a/README.md](s2a/README.md).

| # | Decision | Answer | Condition or limit |
|---|---|---|---|
| 166 | Acceptance rules as pure functions | `judgeAction`, `judgeSettle` and `inputIssue` (eight issue codes) in `composer-core/src/compositions/acceptance.ts` hold the host's checks in the host's order, over plain data. They return a code with structured detail: declared names and limits, issued ids, keys and statuses, never a value or field name a client sent. The host supplies its own state, keeps its state, typed values, journal, commitment and log, and builds its existing reason strings from the detail | The functions own no authorization state, write nothing, invoke nothing, execute nothing, create no commitment and read no storage, clock or process-wide state. The journal's refusals stay with the host: persistence outcomes, after the rules |
| 167 | N8 disposition | **A favourable judgment is not authorization.** The rules judge only the state the caller supplies. The host's process-wide registry of issued approvals stays in the host and is never an input: a judgment is given pins, never an approval object. Client-sent authorization evidence is never read. A future server supplies its own verified, transactionally current records: publication and derived standing, approval identity and generation, toolchain epoch, credential identity, standing and scope, session and issued-surface authority, and commitment and duplicate-operation state | Enforced by tests (registry, storage, clock, randomness and network absent from `acceptance.ts`; client evidence ignored; a judgment accepting what the host refuses). None of the server records is built in S2a; no browser-local approval store or runtime approval cache enters the reusable rules |
| 168 | Tasks in composer-core | `@dspack-studio/composer-core/tasks`: task contracts and validation, the declarative and validation half of planning, run records, completeness, and both reference tasks with their synthetic tools, moved verbatim (import paths only). The workspace keeps the `Planner` interface, the scripted planner and the Playground session; its moved files are narrow re-exports | One task engine: each re-exported name is composer-core's own object. The module imports nothing outside the package and is not imported by any default build |
| 169 | S2a evidence | 70 host cases and 24 task journeys recorded before any S2a change reproduce exactly. Host and pure functions agree on all 70 cases with the state as data. 52 mutations of order, rules, detail, N8 and the task rules each fail a test. Every existing suite passes unedited; the default build is unchanged | The host golden was re-recorded once with the pre-extraction host when four ordering cases were added; normalising session ids, the earlier cases are unchanged. The first mutation run caught 48 of 52; the four survivors were gaps in the new tests (a canary judged against the wrong surface; two completeness rules no real run reaches), closed before the record was taken again |
| 170 | Observations kept unchanged | A value's length is checked before trimming; a missing payload value reads `undefined`; a one-bound range would read "between undefined and …" | Preserved exactly by a behaviour-preserving extraction. Any change is a later product decision |

## S2a acceptance and the S2b authorization (2026-12-02)

The independent S2a review is accepted. It found S2a a behaviour-preserving extraction, with no merge blocker. Record: [s2a/review/REVIEW.md](s2a/review/REVIEW.md), with its probes in [s2a/review/probes/](s2a/review/probes/) and their provenance in [s2a/review/PROBES.md](s2a/review/PROBES.md). Integration and production verification: [s2a/README.md](s2a/README.md), section 10.

| # | Decision | Answer | Condition or limit |
|---|---|---|---|
| 171 | S2a accepted | **Accepted at the exact reviewed head** `d3003fbe52fbec494b95dead1aae817904723999` ([aestheticfunction/dspack-studio#159](https://github.com/aestheticfunction/dspack-studio/pull/159)), base `b547831`, verified by CI run 46764210977. **Merged as `57bd911`**, a merge commit pinned to that head, whose tree is identical to it. The extracted execution and task rules are accepted as behaviour-preserving, reusable decision functions | The reviewed tree was not modified before the merge. This record is a separate documentation commit in the S2b PR |
| 172 | S2a production verification | Main CI on `57bd911` (run 46786373930) passed. The public Composer deployed as version `d0b02528`, active and latest, with `HOSTED_AI` `"off"`; public hosted generation is unavailable. A2UI 0.9.1 remains the default; experimental features stay isolated; the default artifact check is clean; protocol baselines are unchanged. Production smoke: 32 of 33, the one failure being only the accepted analytics-beacon and favicon exceptions, with the expected optional local-agent probe | The authority stays undeployed (decision 150) |
| 173 | The review's evidence, and one correction | The review's two probes are recovered from its transcript and reproduce (the same differential digest; 5 of 5). Evidence the reviewer reproduced is kept distinct from evidence only reported (the 48 earlier recorded mutations, the authority suite). **Corrected:** S2a's record said no private value is in either golden. The host golden holds the synthetic private input once, in an accepted action's returned values; the task-journey golden holds none | Historical evidence is not rewritten: the correction is marked in place. Not every judgment result is suitable for logging. An acceptance's `values`, a payload-value refusal's `expected` and the host's reason strings are never logged, persisted or returned by a server |
| 174 | Local behaviours kept | The three intentionally unchanged local validation and wording behaviours remain: length checked before trimming, `undefined` in a payload reason, one-bound range wording (decision 170) | Any change is a later product decision |
| 175 | S2b authorized | Conditional on the S2a integration and production verification, which succeeded. S0's S2b from the verified `main`, as amended by the S2b decisions that follow (O6, O7, O8, sessions and surfaces, shared rules, messages and privacy, scope, commitments and outbox, adapters, completeness, AG-UI) | A concise execution design is recorded before implementation. S2b stops at a draft PR: no S2b merge, no authority deployment, no S3 |

## S2b: durable execution, as decided (2026-12-02)

The product owner's decisions for S2b, recorded before implementation with the execution design ([s2b/DESIGN.md](s2b/DESIGN.md)). They amend S0's S2b and decide O6 to O8. Everything here is local and synthetic.

| # | Decision | Answer | Condition or limit |
|---|---|---|---|
| 176 | O6 Withdrawal and accepted commitments | **Approved for local synthetic execution.** A withdrawal, a publication revocation, a credential revocation and a superseded toolchain each prevent new consequential acceptance. A commitment accepted before them is a durable fact: it may still be dispatched, reconciled and settled. Its recovery never depends on the originating credential, and never authorizes a revoked credential to read anything. Terminal outcomes never change. A commitment accepted but not yet dispatched is dispatched after such an event, in the order it was accepted | Not generalized to real external tools: dispatch after withdrawal, emergency holds and cancellation for real tools need a separate authorization |
| 177 | O7 Private inputs | **Approved:** the server refuses compositions requiring private inputs, before a session or an executable surface exists and before any action. It checks the expanded instance, not only the declarations. No private value reaches server persistence, the outbox, tool records, traces, diagnostics or logs. The hotel journey uses a distinct non-private candidate (`hotel-search` v2), with its own server validation, approval and publication | Historical browser private-input behaviour is unchanged. The packaged v1 and its approvals are untouched. Vault handles and direct private renderer paths remain deferred |
| 178 | O8 Business-operation identity | **Decision 132 is mandatory; S0's credential-scoped guard is superseded.** Three identities are distinct: retry (the surface's action slot), commitment or attempt (the key, also the adapter's idempotency key), and operation. The operation is declared by the server's task registry and derived from server-owned records, hashed with its kind and its namespace. It never depends on the A2UI version, composition or definition version, session, surface, credential or any client key. Estimates: the estimate this session's own records reviewed as Approved. Hotels: a server-owned booking intent, reused for the same details across retries, sessions, surfaces and credentials; a new reservation needs an explicit new intent, confirmed on a fresh screen | The namespace is the project. Uniqueness across projects that could address the same external entity is not provided, and is recorded as a limitation |
| 179 | Durable uniqueness and failure | Operation uniqueness is atomic in the acceptance transaction and backed by a partial unique index. Pending or unknown: locked. Succeeded: locked for good. Failed: only with proof of no effect (the adapter's answer, or a fence), which permits a fresh, explicitly confirmed attempt with a new key and the same operation. An ambiguous timeout is `unknown`, never failure | Terminal outcomes never change. A person's settlement as failed needs the adapter's no-effect evidence |
| 180 | Sessions and surfaces | As S0's S2b. A session binds tenant and project, credential and audience, one A2UI version, exact references, the task and its version, the toolchain epoch, and an expiry (24 hours, bounded by the credential's). A surface binds its publication, approval id and generation, epoch, session, expected actions and a server-issued id, and expires after 15 minutes (bounded by the session). Each is verified against current authoritative state, transactionally, at creation, issuance and acceptance. A publication is usable only while its derived standing is live | No restoration, republication, reapproval, rollback or credential rotation revives an invalidated surface. Opening sessions, issuing surfaces and consequential acceptance are refused during a pending transition; ending sessions, reads, tool calls and recovery continue |
| 181 | Shared rules at the server boundary | The server uses S2a's `judgeAction` and `judgeSettle` and duplicates no rule. Before calling them it validates complete pin records, explicit booleans and persisted shapes, refuses missing or corrupt records, and passes deep-frozen state rebuilt from its own tables | A favourable judgment is never authorization. No browser approval registry or local journal is imported |
| 182 | Messages and privacy | A data-oriented `parseActionMessage` in composer-core validates the version, envelope, action fields, catalog and surface line against server-recorded metadata. The host delegates to it with its wording unchanged. Agent refusals use the closed codes and an allowlisted detail. The judgment result is never persisted or logged whole | Excluded everywhere: client values and field names, issued `expected` literals, accepted `values`, browser reason strings, tool summaries, private values. Canary tests must reach each path they test |
| 183 | Scope and the agent API | Only S0's S2b agent routes and the administrative settlement operations. `session` scope for sessions, surfaces, tools and reads; `act` for actions. A credential is necessary, not sufficient: credential, session, project and audience ownership are exact | No S3 discovery or MCP. No request carries approval evidence, an outcome, a commitment result or a trace. The synthetic renderer confirmation tests the action contract; it is not proof of a real person's consent |
| 184 | Commitments and outbox | S0's prepare, commit, respond. A consequential acceptance writes the commitment, the operation state, the first history and audit rows and the outbox row in one transaction, with nothing awaited; the alarm is re-armed from the outbox on every wake. Bounds: 8 attempts, 5 due rows per alarm, 100 open commitments per project, bounded backoff, explicit exhaustion. One alarm serves the execution and index queues, alternating which goes first | Manual settlement needs a person with `approver` and the adapter's evidence |
| 185 | Stateful synthetic adapters | A separate Durable Object class with its own records of keys and its own business state. The same key never produces a second effect; status by key; a fence turns "never seen" into proven no effect. Distinct synthetic result identities. Faults for tests only, never through a route | No real tool or external system. Exactly-once acceptance, operation uniqueness and effect idempotency are kept distinct |
| 186 | Task memory, completeness and AG-UI | Task memory is reconstructed from server records; fixtures are frozen copies. Evidence comes only from surfaces the server issued, actions it accepted, results its adapters reported and commitments it owns, correlated exactly (a narrowly scoped `owns` option of `evaluateCompletion`; local behaviour unchanged). AG-UI: the runtime compatibility check comes first; if it fails, JSON ships and AG-UI is reported blocked | Wrong-entity results, refusals, stale surfaces, duplicates and unrelated commitments never count. Completion reached stays historical evidence after a later withdrawal |
| 187 | S2b as implemented | Decisions 176 to 186 hold as built. Recorded refinements ([s2b/DESIGN.md](s2b/DESIGN.md), section 9): task memory is rebuilt from the session's tool records (no table); the latest booking intent for the same details is always reused, a new one only after the last one for them succeeded, and the confirmation screen must be issued after the intent was held; a pending transition and an ended publication refuse before anything is prepared; the surface's own approval row is validated whenever the judgment's state is rebuilt; a person settles only to `succeeded` or `failed`; AG-UI passed its compatibility check and is delivered through a narrow `agui-bridge` server entry | A draft for independent review ([s2b/README.md](s2b/README.md)). No S2b merge, no authority deployment, no S3 |
