# D1: the designer-facing publication experience (planning)

**Status: a proposal for the product owner's evaluation.** Planning only (decision 216). No application code was changed. The next checkpoint is the owner's evaluation of the proposed experience, then an independent design critique, before any implementation.

## The problem

Composer can already make, check and approve governed screens, and S1 to S3 built a local authority that can publish an exact version to a group of agents, answer what each agent can find, and refuse to let a task complete when its confirmation has not been reviewed. A designer sees none of the second half. The experimental Library stops at "approved on this device"; publishing exists only as routes and tests; and the production build still reads like an engineering workbench.

## The proposal in one paragraph

Keep the Library as the designer's workspace and give every version **one lifecycle**, read left to right: Draft → Checks → Approved (per A2UI version) → Shared with agent groups → Agents can find it and complete tasks. Sharing is an action on an approved version, with its consequences stated. Each stage shows the authority's own answer, or says plainly that there is no authority connected. A separate **agent view** answers "can this group of agents do this job, and if not, why not?". Confirmation review is shown, never offered: it stays an engineering review outside Composer. The first increment runs against a **local, synthetic test authority**; the public Composer is never connected to anything.

## Documents

| Document | What it holds | Owner's deliverable |
|---|---|---|
| [AUDIT.md](AUDIT.md) | The current Composer in the browser at three widths: what exists where (interface, experimental, API only), findings, trunk test, goodwill, baseline ratings | 3 |
| [METHODOLOGY.md](METHODOLOGY.md) | Which gstack, pstack and tstack skills were inspected, applied and deferred, at which commits | 4 |
| [PRODUCT.md](PRODUCT.md) | Primary user and outcome, premises, the eight-step journey, where each thing lives, the mental model in designer terms | 5 |
| [DIRECTION.md](DIRECTION.md) | Three alternatives, their assessment, the recommendation, rejected scope, visual direction | 6, 7 |
| [WIREFRAMES.md](WIREFRAMES.md) | Annotated low-fidelity wireframes, flows and the interaction-state table | 8 |
| [PUBLICATION.md](PUBLICATION.md) | Publication and confirmation experience, the future certification workflow, the local synthetic demonstration | 9 |
| [PLAN.md](PLAN.md) | Capability map, increments, D1.1 with acceptance criteria, the uncoached walkthrough, owner decisions | 10, 11, 12, 13 |
| [screens/](screens/) | Eight screenshots from the audit | |

Deliverables 1 and 2 (the S3 merge, its production verification and the preserved final S3 review) are in [../s3/README.md](../s3/README.md), section 19, and [../s3/final-review/](../s3/final-review/).

The older folder [../d1/](../d1/) is unrelated: it holds the selectable-card label correction from the M1 workspace, which used the same short name.

## What this planning did not do

- No application code, authority, registry or test was changed.
- No authority deployment, provisioning, Cloudflare change, credential, endpoint, paid inference, model call, subagent or framework installation.
- No server state was simulated. No authority was running during the audit, only the two static Composer builds; approval dialogs were opened and closed without approving, each in a fresh browser profile.
