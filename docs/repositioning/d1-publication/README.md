# D1: the designer-facing publication experience (planning)

**Status: revised after the independent critique, and accepted.** The owner accepted the critique, **APPROVE WITH REVISIONS**, with all eight major findings, and revised the plan as recorded in [REVISION.md](REVISION.md) (decisions 219 to 230). **Only D1.1a is authorized**, once this planning record is merged: a truthful workspace and a first success, in the experimental build, with no authority. D1.1b, the local runner, any authority connection, D1.2, D1.3 and production deployment are not authorized. The next checkpoint after D1.1a is an independent designer-first browser critique of the implemented experience.

**Later:** D1.1a and D1.1b were each accepted and merged ([d11b/ACCEPTANCE.md](d11b/ACCEPTANCE.md)). The owner then authorized a lean D1.2 on the local test authority only ([PLAN.md](PLAN.md), section 3.3), implemented for independent review in [d12/](d12/README.md) and not merged. D1.3 and production deployment of the authority are not authorized.

## The problem

Composer can already make, check and approve governed screens, and S1 to S3 built a local authority that can publish an exact version to a group of agents, answer what each agent can find, and refuse to let a task run when its confirmation step has not been reviewed. A designer sees none of the second half. The experimental Library stops at "approved on this device"; publishing exists only as routes and tests; the Library's header carries two navigation systems and contradictory scope labels; and the first Playground visit is a refusal.

## The proposal in one paragraph, as revised

Keep the composition workspace as the designer's home and keep the canvas primary. Give each version **one version picker, one status sentence and at most one next action**, backed by a **Publish panel** organized by the designer's questions (This version, Approved for, Published to, Confirmation step, What agents get), instead of a permanent lifecycle strip. Show **what agents get** as dated observations in a peer **Agents** segment, beside Compositions and Playground. Say the workspace's scope once, truthfully, at every width. Make the first Playground run succeed with a **sample world built from the authority's own synthetic, non-private and reviewed definitions**, labelled "Approved in the sample". The confirmation step is shown and explained, never offered for review. D1.1a does all of this on the device alone; publication against a local, synthetic test authority (D1.1b) waits for its own authorization; the public Composer is never connected to anything.

## Documents

| Document | What it holds |
|---|---|
| [REVISION.md](REVISION.md) | The accepted critique: its provenance and disclosure, where each finding went, the minor refinements by increment, and the earlier decisions amended |
| [PLAN.md](PLAN.md) | Capability map, increments (D1.1a authorized), acceptance criteria AC1 to AC46 by increment, the revised walkthrough, owner decisions PD1 to PD21, deferred requirements |
| [PUBLICATION.md](PUBLICATION.md) | Interface rules, distinctions, situations and code sentences, the status model, the future certification workflow, the runner's boundaries |
| [WIREFRAMES.md](WIREFRAMES.md) | Low-fidelity wireframes W1 to W6, flows F1 to F4, the interaction-state table |
| [DIRECTION.md](DIRECTION.md) | The three alternatives, the assessment (no totals), the revised recommendation, rejected scope, visual direction |
| [PRODUCT.md](PRODUCT.md) | Primary user and outcome, premises, the journey as the authority requires it, where things live, the vocabulary |
| [AUDIT.md](AUDIT.md) | The browser audit of Composer after S3, with the critique's two corrections |
| [METHODOLOGY.md](METHODOLOGY.md) | gstack, pstack and tstack at recorded commits: applied, inspected, deferred |
| [critique/](critique/) | The independent critique, preserved unedited: [CRITIQUE.md](critique/CRITIQUE.md), [EVIDENCE.md](critique/EVIDENCE.md), the disposable [prototype](critique/prototype/index.html), screens |
| [screens/](screens/) | Eight screenshots from the audit |
| [d11a/](d11a/README.md) | D1.1a as implemented (experimental build): changes by item, the acceptance matrix, before and after measurements and screens, deviations, and the [walkthrough](d11a/WALKTHROUGH.md) for human sessions, which have not taken place |
| [d11b/](d11b/README.md) | D1.1b as implemented; accepted and merged as `3667e86` ([ACCEPTANCE.md](d11b/ACCEPTANCE.md)). It covers:<br>- the local demonstration runner and the connected workspace in a local-only artifact;<br>- the runner's boundaries, the acceptance matrix, negative controls, measurements, a report-only design review and limitations;<br>- the [walkthrough](d11b/WALKTHROUGH.md) for human sessions, which have not taken place.<br>D1.1b was authorized by the owner after D1.1a's acceptance. |
| [d12/](d12/README.md) | D1.2 as implemented, lean, for independent review, not merged. It covers:<br>- the connected Agents view per agent group, test key and A2UI version, task inspection and exact-version navigation, in the local-only artifact;<br>- the [design](d12/DESIGN.md), the "publish what you tested" [concept](d12/CONCEPT.md), demonstrations, measurements, a report-only design review and limitations;<br>- the [walkthrough](d12/WALKTHROUGH.md), Part C, for human sessions, which have not taken place;<br>- a planning-only [capability assessment](d12/ROADMAP.md) that challenges the D1.3 sequence. |
| [d13a/](d13a/README.md) | D1.3a, accepted and merged ([ACCEPTANCE.md](d13a/ACCEPTANCE.md)), with the [catalog](d13a/CATALOG.md) and [portability](d13a/PORTABILITY.md) plans. Its reviews are in [d13a-review/](d13a-review/) and [d13a-remediation-review/](d13a-remediation-review/); the visual reassessment that led to V1 to V3 is in [d13a-visual/](d13a-visual/README.md) |
| [v1-v3/](v1-v3/PLAN.md) | V1 to V3, the visual foundations (experimental build): the [plan](v1-v3/PLAN.md), [navigation](v1-v3/NAVIGATION.md), [V1](v1-v3/V1.md), [V2](v1-v3/V2.md), [V3](v1-v3/V3.md) and the [checkpoint review guide](v1-v3/REVIEW.md). Accepted and merged as `c0379bf` ([ACCEPTANCE.md](v1-v3/ACCEPTANCE.md)) |
| [v1-v3-review/](v1-v3-review/REVIEW.md) | The independent V1–V3 checkpoint review, preserved unedited with its 26 screens and [provenance](v1-v3-review/PROVENANCE.md) |
| [v4/](v4/ROADMAP.md) | The [roadmap](v4/ROADMAP.md) after the V3 checkpoint (navigation decision, human evaluation deferred to the live pilot, the programmes kept in view) and [V4.0](v4/V4.0.md), the review's four conditions |

Deliverables 1 and 2 of the planning brief (the S3 merge, its production verification and the preserved final S3 review) are in [../s3/README.md](../s3/README.md), section 19, and [../s3/final-review/](../s3/final-review/).

The older folder [../d1/](../d1/) is unrelated: it holds the selectable-card label correction from the M1 workspace, which used the same short name.

## What this planning did not do

- No application code, authority, registry, test, workflow or deployment was changed. D1.1a is a separate pull request.
- No authority deployment, provisioning, Cloudflare change, credential, endpoint, paid inference or framework installation.
- No server state was simulated. No authority was running during the audit or the critique.
- The first version used no model call or subagent. The critique disclosed eight read-only reader passes within its own session ([REVISION.md](REVISION.md), section 1); none has been used since, and none is authorized.
- No participant was contacted.
