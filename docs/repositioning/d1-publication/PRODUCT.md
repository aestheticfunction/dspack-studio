# D1 product definition

## 1. In the designer's words

> I design the screens an AI agent shows people when it does a job for them: comparing hotels, confirming a reservation, converting an estimate into a project. I want to build those screens in our design system, try them the way a person would, get them signed off, and then make them available to the agents that are allowed to use them. When an agent can't use one, I want to know why in words I understand, and what I can do about it.

That is the outcome D1 serves. Everything else (authorities, audiences, credentials, epochs, contracts) is how the system keeps that promise safely, and it should appear only where it changes what the designer can do.

## 2. Who it is for

| Person | What they need from Composer | In the pilot |
|---|---|---|
| **Designer** (primary) | Make and change compositions, test them, ask for approval, see where each version is shared and whether agents can use it | Does everything |
| **Approver** (a design lead or product owner) | Review an exact version, approve or decline it for an A2UI version, withdraw an approval | May be the same person |
| **Publisher** | Share an approved version with an agent group, end a share | May be the same person |
| **Agent builder** (reads only) | See what their agent will find, and why a task is or is not ready | Out of D1's main flow; served by the agent view |
| **Project administrator** | Roles, agent groups and credentials | Not a D1 user. Kept out of the designer's workspace |

The authority already separates author, approver and publisher (S1b, S1c). D1 must show who did what, and must let one person hold every role in the pilot without the interface pretending otherwise.

## 3. Premises

Stated so the owner can accept or reject each one (gstack office-hours, Phase 3).

1. **The composition is the designer's main object.** Tasks are declared in code and audiences are administration; a designer works on screens. *If rejected:* a task-first structure (Alternative C) becomes the spine.
2. **Publishing is a step in a version's life, not a separate product.** It belongs next to the version, with its consequences, not in an administration area. *If rejected:* a release area (Alternative B).
3. **Every server state is shown as the server answers it.** The interface never infers approval, publication or readiness from browser state. Browser-local work stays labelled "on this device".
4. **Confirmation review stays outside Composer for now.** A designer can see whether an exact version's confirmation has been reviewed and what that means, but cannot certify it. The registry stays source-controlled and unchanged.
5. **The first evaluation is local and synthetic.** D1 is demonstrated against a local test authority with synthetic people, agent groups and data. The public Composer is never connected to it.
6. **Doing nothing is costly.** Without D1 the publication half of the product is invisible: an owner evaluating Composer can approve on a device and simulate a run, but cannot see a version reach an agent.

## 4. The eight steps

| # | Step | Today | Gap | Needs its own screen? |
|---|---|---|---|---|
| 1 | **Create** a composition | Library: a draft from an approved version, or "Promote" a block [UI-exp]. Build makes surfaces, not compositions [UI] | Two unconnected starting points; no blank composition | No. A "New composition" action in the Compositions list |
| 2 | **Define** states and interactions | Inspector: states, inputs, actions, intent; Structure; canvas selection [UI-exp] | Good. Inputs and actions are found through selection, which first-time users miss | No. Stays in the workspace |
| 3 | **Test and simulate** | Example data on the canvas; Playground tasks [UI-exp] | Out of the box, no task can run (AUDIT T1) | Playground stays its own mode; reached from the version |
| 4 | **Validate and review** | Checks tab, "What changed" [UI-exp]; server `validate` [API] | No request-for-review, no reviewer view, no record of who checked what on the server | No. A review state on the version, and a review view for the approver |
| 5 | **Approve** an immutable version | "Approve… on this device" [UI-exp]; server `approve` per A2UI version [API] | The device and the server are different things; per-A2UI-version approval is easy to miss | No. The version's lifecycle panel |
| 6 | **Publish** for authorized agents | Nothing in the interface [API only] | Everything | No for the act (it is on the version); **yes** for the project's agent groups and what each can see |
| 7 | **Discoverability and readiness** | Agents tab, local only [UI-exp]; server discovery, MCP, `check_task` [API] | Server answers per agent group are not visible; "ready" vs "can complete" is not explained | **Yes**: an agent view, "what this agent group finds", per task |
| 8 | **Inspect outcomes** | Playground Inspect for simulated runs [UI-exp]; commitments and completeness [API] | No view of real runs | Later. A task's run history, after D1.1 |

## 5. Where each thing lives

- **The composition workspace** (canvas, list, inspector): steps 1 to 6. Making, testing, checking, approving and sharing a version are one loop, on one screen.
- **The project's sharing area**: agent groups, which versions each can see, and credentials' status. Read-mostly for designers; changes to groups and credentials are an administrator's.
- **The agent view**: what one agent group finds, per A2UI version, and each task's readiness, with every "no" explained and linked to the version that causes it. This grows out of today's Agents tab.

## 6. The mental model, in designer terms

| Designer's word | What it means | The system's term |
|---|---|---|
| **Composition** | A reusable screen an agent fills with data, with its states and what a person can do on it | Composition definition |
| **Version** | A numbered snapshot. A **draft** can change; an **approved** version never changes | Candidate, immutable stored definition |
| **Checks** | Whether the version follows the design rules, tried with its examples. Evidence, not permission | Validation, governance gates |
| **Approved for A2UI 0.9.1** | A person decided this exact version is fit for agents that speak A2UI 0.9.1 | Protocol-specific approval |
| **Shared with an agent group** | Agents in that group can find this exact version | Publication to an audience |
| **Agent group** | A named set of agents, each with its own key | Audience, credentials |
| **Task** | A job an agent does with several screens in order, such as "Reserve a hotel" | Task declaration |
| **Ready** | Each step of the task has exactly one screen the group can use | `ready` |
| **Can complete** | Also: the step that commits something (a reservation, a conversion) has a reviewed confirmation, the group's key may open a session and act, and no system change is under way | `executable` |
| **Confirmation review** | An engineering review that what the confirmation shows is exactly what will happen. Done outside Composer today, for each exact version | Confirmation-contract registry |
| **Withdrawn** | Approval taken back. Every share of that version ends and never comes back by itself; sharing again needs the approval restored (which is a new approval) and a new share | Withdrawal, restoration, publication ended |

A designer should be able to read the lifecycle of any version left to right: **Draft → Checks pass → Approved (per A2UI version) → Shared with (groups) → Agents can find it → Can complete tasks**, and see exactly where it stops and why.
