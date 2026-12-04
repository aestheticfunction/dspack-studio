# D1 product definition

**Revised after the independent critique** ([REVISION.md](REVISION.md)); the version it reviewed is at `aff1cdb`. The designer's outcome is unchanged. What changed: the composition is home for craft, but what agents get is an observation with its own place (the Agents segment); the journey gains a send step; the vocabulary follows decision 222.

## 1. In the designer's words

> I design the screens an AI agent shows people when it does a job for them: comparing hotels, confirming a reservation, converting an estimate into a project. I want to build those screens in our design system, try them the way a person would, get them signed off, and then publish them to the agents that are allowed to use them. When an agent can't use one, I want to know why in words I understand, and what I can do about it.

That is the outcome D1 serves. Everything else (authorities, audiences, credentials, epochs, contracts) is how the system keeps that promise safely, and it should appear only where it changes what the designer can do.

## 2. Who it is for

| Person | What they need from Composer | In the pilot |
|---|---|---|
| **Designer** (primary) | Make and change compositions, test them, send a version for approval, see where each version is published and what agents are offered | Does everything |
| **Approver** (a design lead or product owner) | Review an exact version, approve or decline it for an A2UI version, withdraw an approval | May be the same person |
| **Publisher** | Publish an approved version to an agent group, stop publishing it; create groups and issue test keys (outside the designer's flow) | May be the same person |
| **Agent builder** (reads only) | See what their agent will find, and why a task is or is not ready | Out of D1's main flow; served by the agent view |
| **Tenant admin** | Grants roles; lists and revokes keys; can end publications. There is no project administrator role (R13) | Not a D1 user. Kept out of the designer's workspace |

The authority already separates author, approver and publisher (S1b, S1c), and lets one person hold all three in the pilot (decision 127). D1 shows the signed-in person's roles as last reported. It cannot show who did what or when: the authority's state reads carry neither (PD15).

## 3. Premises

Stated so the owner can accept or reject each one (gstack office-hours, Phase 3).

1. **The composition is the designer's main object for craft.** Tasks are declared in code and audiences are administration; a designer works on screens. It is not the object for "what do agents get", which is an observation about a task, a group and a moment, shown in the Agents segment (critique §1.7). *If rejected:* a task-first structure (Alternative C) becomes the spine.
2. **Publishing happens to a version, in the workspace, not in a separate product.** It belongs next to the version, with its consequences, in a Publish panel. It is not a straight line of stages: approval and publication fan out by A2UI version and by group (critique M1). *If rejected:* a release area (Alternative B).
3. **Every authority state is shown as the authority answers it.** The interface never infers approval, publication or readiness from browser state, and shows no fact the authority does not supply. Browser-local work stays labelled "on this device"; packaged approvals read "in the sample".
4. **Confirmation review stays outside Composer for now.** A designer can see whether an exact version's confirmation has been reviewed and what that means, but cannot certify it. The registry stays source-controlled and unchanged.
5. **The first evaluation is local and synthetic.** D1.1a needs no authority at all; D1.1b, if authorized, uses a local test authority with synthetic people, agent groups and data. The public Composer is never connected to it.
6. **Doing nothing is costly.** Without D1 the publication half of the product is invisible: an owner evaluating Composer can approve on a device and simulate a run, but cannot see a version reach an agent.

## 4. The journey, as the authority requires it

| # | Step | Today | Gap | Where, after D1 |
|---|---|---|---|---|
| 1 | **Create** a composition | A draft from an approved version, or "Promote" a block [UI-exp] | No blank composition; tasks are fixed in code, so D1's honest promise is "change a governed screen" | The Compositions segment. Creation from blank is deferred |
| 2 | **Define** states and interactions | Inspector, Structure, canvas selection [UI-exp] | Good | Unchanged |
| 3 | **Try it** | Example data on the canvas; Playground tasks [UI-exp] | Out of the box no task can run, and the repair taught does not hold on an authority (AUDIT T1) | D1.1a: a sample world in which "Reserve a hotel" completes on first visit, with no editing and no approval |
| 4 | **Check it here** | Checks tab [UI-exp] | Checks here and the authority's checks run under different pinned rules | Checks tab: this device; and, in D1.1b, the authority per A2UI version |
| 5 | **Send for approval** | Nothing [API only: candidate and validation] | The authority stores only final versions; nothing in the interface sends one | D1.1b: makes the exact version immutable under a number that can never hold other content; does not approve it |
| 6 | **Approve**, per A2UI version | "Approve… on this device" [UI-exp]; `approve` [API] | The device and the authority are different things; the A2UI version recorded was set by a header control and never named | D1.1a: the device action names its A2UI version. D1.1b: the authority's approval, per A2UI version, in the Publish panel |
| 7 | **Publish** to an agent group | Nothing [API only] | Everything | D1.1b: the Publish panel. D1.1a says plainly that it needs a connected authority |
| 8 | **See what agents get** | Agents tab, local only [UI-exp]; discovery, MCP, `check_task` [API] | Offers, selection, screens in place and eligibility are not visible, and "ready" is easily read as "go" | The Agents segment: local evaluation in D1.1a; the authority's observations, dated and with the test key, in D1.1b and D1.2 |
| 9 | **Stop publishing, withdraw, restore** | Device withdrawal and restoration [UI-exp] | No authority equivalent in the interface | D1.1b: the Publish panel's rows; withdrawal asks for a reason |
| 10 | **Inspect outcomes** | Playground Inspect for simulated runs [UI-exp] | No view of real runs | Later (D1.3) |

## 5. Where each thing lives

- **The workspace's three segments**, one frame (decision 221): **Compositions** (canvas, list, inspector: making, trying, checking, approving, and in D1.1b sending and publishing a version), **Playground** (trying a task with a simulated agent), and **Agents** (what agents get: local evaluation on this device; the authority's observations when connected).
- **The Publish panel**, in the inspector beside the version: This version; Approved for; Published to; Confirmation step; What agents get.
- **Reference material**: Corpus, reachable from settings or technical material, unchanged.
- **Not in D1:** a Sharing area, a Tasks destination, group and key administration.

## 6. The mental model, in designer terms

Provisional until tested with designers (PD7, decision 222).

| Designer's word | What it means | The system's term |
|---|---|---|
| **Composition** | A reusable screen an agent fills with data, with its states and what a person can do on it | Composition definition |
| **Version** | A numbered snapshot. A **draft** can change; a **final** version never does | Draft; immutable definition |
| **Checks pass here** | The version follows the design rules on this device, tried with its examples. Evidence, not permission | Validation, governance gates |
| **Approved on this device** | A person approved it here, for one A2UI version, so the Playground can use it. No agent outside the page gets anything | Device approval record |
| **Approved in the sample** | It came approved with the sample. No person here approved it | Packaged approval (an accepted residual, decision 223) |
| **Sent** | Stored on the authority, locked under its number; not approved | Candidate |
| **Approved for A2UI 0.9.1** | An approver on the authority decided this exact version is fit for agents that speak A2UI 0.9.1 | Protocol-specific approval |
| **Published to** *group* | The group may be offered this exact version | Publication to an audience |
| **Agent group** | A set of agents, each with its own key, named by its slug | Audience, credentials |
| **Offered to** *group* | The authority lists this exact version to the group now | Discovery |
| **Task** | A job an agent does with several screens in order, such as "Reserve a hotel" | Task declaration |
| **Screens in place** | Every step of the task has exactly one screen the group can use | `ready` |
| **Eligible to run** | Also: the confirmation step is reviewed, the asking key may start and act, and no rules change is under way. Permission at a moment, never a promise that the run succeeds | `executable` |
| **Confirmation step, reviewed by engineering** | A review that what the confirmation shows is exactly what will happen, per exact version, done outside Composer | Confirmation-contract registry |
| **Stop publishing** | The publication ends; the approval stands | Publication revoked |
| **Withdrawn** | Approval taken back, for every A2UI version. Every publication of that version ends and never comes back by itself; restoring is a new approval, per A2UI version | Withdrawal, restoration |

A designer should be able to answer three questions about any version from one status sentence and one panel: is it official, who gets it, and does it work for them.
