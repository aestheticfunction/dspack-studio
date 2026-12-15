# An own project's Agents and Playground: assessment

**Adopted, and P1 implemented as A5: accepted, merged (`4e63493`) and closed** ([A5.md](A5.md), section 15;
[ROADMAP.md](ROADMAP.md), section 7.26). The owner adopted P1 and PG-1 to PG-5 at the functional planning checkpoint
(FR-6, [ROADMAP.md](ROADMAP.md), section 7.1). P1 is in the experimental workspace only, not activated. P3 (B0) and P4
remain unimplemented and unauthorized; a complete agent-facing input contract (A5.md section 13.5) is a prerequisite for
P4. Written at the V6 closure, against `main` at `e3160cf`, alongside the
conversion ([../v5/CONVERSION.md](../v5/CONVERSION.md)). It answers the owner's direction at the closure:

> Elevate N-9 from a usability observation to an explicit product requirement and evaluate it alongside
> screen-to-composition conversion. … Evaluate the smallest credible project-level Playground and Agents experience
> that could support Pilot A. … Determine whether a meaningful demonstration can be delivered without pulling the
> entirety of Pilot B into Pilot A.

**N-9** (the final V6 review): an own project has no route to Playground or Agents. From this checkpoint it is a
product requirement, delivered for Pilot A as roadmap step **A5** ([ROADMAP.md](ROADMAP.md)).

---

## 1. The journey, against today

The owner's seven steps, each checked in the code at `e3160cf`.

| # | Step | In an own project today | What closes it |
|---|---|---|---|
| 1 | Describe or create a screen with their design system | **Yes.** Build, with a model, or from examples without one (V6b) | — |
| 2 | Refine and keep it | **Yes.** Ask for a change, Try again, Keep (V6b, M1) | — |
| 3 | Convert it into a reusable composition | **No.** Planned; not built | A3, the conversion |
| 4 | Define its data and action contracts | **Partly.** Inputs, actions, states, transitions, parameters and example data can be authored on a draft. **No data field can be declared**: the template editor binds only fields already declared, and the example form never adds one. A converted composition would arrive with no data at all | A4, data fields ([ROADMAP.md](ROADMAP.md), section 2.3) |
| 5 | Check and approve an eligible version | **Yes, on this device.** Checks, Approval per A2UI version, withdrawal; eligibility is computed for own projects too | — |
| 6 | Experience how an agent discovers, selects, populates and presents it | **No.** The Agents and Playground destinations are the Sample's only (`isSample`, `workspace/library.tsx`) | A5 (this page) |
| 7 | Inspect why it is or is not available to an agent | **No** in the interface: own projects compute eligibility but show only the protocol part of it; the "Simulated agents on this device" box and the Agents page's "Not yet" reasons are the Sample's | A5 |

**So the gap is steps 3, 4, 6 and 7.** Steps 3 and 4 are the conversion and data fields. Steps 6 and 7 are this page.

### 1.1 What already exists and is not tied to the Sample

| Piece | Where | Sample-specific? |
|---|---|---|
| Discovery: what a simulated agent on this device can find, eligible and excluded with reasons | `workspace/discovery.ts`, `discover()` | **No.** It takes a `DiscoveryContext` (loaded library, checks, governor, authority) |
| The agent-facing description of an exact version (title, purpose, data, inputs and actions by name and kind, states, pins) | `composer-core/discovery`, `describeComposition` | No |
| Resolution of an exact reference through the governed host, never another version | `discovery.ts`, `authorizeReference`, `resolve()` | No |
| Eligibility: the one authoritative decision, with its findings (status, authority, withdrawn, stale, checks, safety, promotion, intent, protocol) | `workspace/eligibility.ts`, `composer-core/authority/eligibility.ts` | No: `origin` is "packaged" or "device" |
| The Agents page: "Could use now" cards drawn with the shared Thumbnail, "Not yet" cards with reasons, Open, Resolve as a local agent | `workspace/discovery-panel.tsx` (V6d) | **No**: it already takes `reference: "astryx" \| "shadcn"` |
| The device authority and per-project approvals | `workspace/authority.ts`, the project's storage | No |
| The Playground: a task run by a scripted planner, with tools, conditions and a consequential commitment | `workspace/playground.tsx`, `composer-core/tasks` | **Yes, by its tasks.** Only the Sample's two tasks exist (hotel booking, estimate) |
| Connected Publish (the local test authority) | Local-only artifact, D1.1b and D1.2 | Yes, and stays so |

**Why the Playground does not transfer.** A Playground run is a *task*: its steps, its tools, its business conditions,
one consequential action with a reviewed confirmation, and a commitment it must settle
(`composer-core/tasks/contract.ts`, `validateContract`). An own project has no task, and nothing lets a designer write
one. A Playground for an own project would need either a task written for them (fabricated readiness) or task
authoring (a programme of its own).

---

## 2. Options

| Option | What a designer gets | Reuse | Cost | Verdict |
|---|---|---|---|---|
| **P1. The project's Agents, with "Try it as an agent would"** | The Agents destination in their own project: what a simulated agent on this device could use now and why not (step 7); and, on one composition, a deterministic walk through discover, choose, fill and show (step 6). No model, no task, nothing leaves the page | Discovery, eligibility, resolution, the governed host, the Thumbnail, the V6d Agents page, the example-data form | Small to medium: enable the destination for projects, one new panel, wording | **Recommended** for Pilot A |
| **P2. A generic one-composition task**, so the Playground runs on any composition | A Playground run with a made-up task around the composition | Playground, planner | Medium | **Rejected.** `validateContract` requires a consequential action, a tool and a commitment. A generic task would either fail it or invent them, which is fabricated task readiness |
| **P3. Designer-authored tasks** | A designer writes a task over their compositions (steps, tools, conditions, one consequential action and its confirmation), and the Playground runs it | Tasks, planner, Playground, confirmation registry | Large | **Deferred to Track B as B0.** Valuable, but it is the start of what Pilot B tests |
| **P4. Model-driven selection and filling** | A model reads the agent-facing descriptions, chooses a composition for a request and proposes data | P1, plus a model | Medium, and needs model access | **An open product decision** (owner, [ROADMAP.md](ROADMAP.md) section 7.3): a candidate enhancement before Pilot A, evaluated after P1 and FR-7 as a bounded, non-consequential, single-composition simulation. Not authorized; not yet a prerequisite; not deferred to Pilot B by default. Never the only way the simulation works |

---

## 3. P1 in detail: the smallest credible version

### 3.1 Where it lives

- An own project gets the **Agents** destination, beside Compositions, in the experimental workspace. No Playground
  destination appears for a project, and no disabled one: it is simply not there until P3 (decision PG-2).
- The Sample keeps its Agents, Playground and connected Publish exactly as they are.
- On a composition's Approval section, own projects get the same "Simulated agents on this device" line the Sample
  has, with its reasons and a link to the Agents page.

### 3.2 What the Agents page shows

The V6d page, unchanged in form, evaluated from the project's own library and approvals:

- **Could use now:** each eligible exact version, with its picture, name, version and standing.
- **Not yet:** each version that is not, with its reasons in the designer's words (a draft; checks not run under
  today's rules; not approved for this A2UI version; withdrawn; a private value; a transition that names no state…),
  and a way to the place each is addressed.
- One sentence, as today: "Evaluated from this device's approvals when asked; nothing is published, and no agent
  outside this page sees it."

### 3.3 "Try it as an agent would"

From a "Could use now" card (its More menu, replacing "Resolve as a local agent" for projects with a clearer name), a
panel in four steps. Each step is real: it calls what an agent's request would call, on this device.

| Step | What the designer sees | Uses |
|---|---|---|
| **1. What an agent finds** | The version's agent-facing description, in words first and as the machine-readable answer one disclosure deeper: its purpose, the data it needs, its inputs and actions by name and kind, its states. Nothing else: no example values unless the designer asks, never private values or authoring records | `discover()`, `describeComposition` |
| **2. Choosing it** | The other versions an agent could choose for the same purpose, if any. **The designer chooses**, and the panel says so: "In this simulation you choose. An agent would choose from these descriptions." | Discovery's eligible list (decision PG-3) |
| **3. Filling it** | The composition's own example data, chosen from its scenarios, editable in the existing example-data form, checked by the composition's own data checks. A value that fails is refused with the check's reason, as in Compositions | The scenarios; `expand.ts` (decision PG-4) |
| **4. Showing it** | The surface as the governed host draws it for that exact version and data, or its refusal with the rule. Pressing an action says what would be sent ("would send *choose* with *hotelId*"); nothing runs. For an action the composition marks as consequential: "An agent can't commit this from a composition alone. A task decides it, after a confirmation step." | `resolve()`, the governed host |

The panel's heading says what it is: **"Agent simulation · on this device · nothing is sent."**

### 3.4 The five distinctions

The owner asked that these stay distinct. Where each is said in the product:

| | What it is | Where a designer meets it | What it never claims |
|---|---|---|---|
| **A design walkthrough** | Build's Walk through: the screens of a journey in order, with their actions | Build | That an agent is involved, or that anything is sent |
| **An agent simulation** | P1: what a simulated agent on this device could find, and how one version would be filled and shown | The project's Agents page | That an agent outside the page sees it, or that an action ran |
| **Device-local approval** | A person's decision on this device, per A2UI version, that lets simulated agents here use a version | A composition's Approval section | That it is an authority's approval, or that it travels with an export (it does not; [../pilot-a/SAVE-AND-RESTORE.md](../pilot-a/SAVE-AND-RESTORE.md)) |
| **Authoritative publication** | Through an authority, to an audience. Today only the local test authority in the local-only build, on the Sample | Connected Publish, Sample only (decision PG-5) | Nothing in an own project offers it in Pilot A |
| **Actual agent execution** | An agent running a task with tools to a commitment | The Sample's Playground (scripted); the local runner (local-only); live agents later (B1) | P1 runs no task and no tool |

### 3.5 What P1 does not do

- No model, no request typed to an agent, no planner. (P4, later and optional.)
- No task, tool, condition, confirmation or commitment. (P3, Track B.)
- No publication, audience, authority, endpoint or network request.
- No new eligibility rule: availability is `agentEligibility`'s answer, nothing else.
- No change to approval, the authority, the confirmation registry or approved definitions.

---

## 4. Dependencies

| Dependency | Needed for P1? | Why |
|---|---|---|
| **The conversion (A3)** | For its *value*, not to build it | Without it, a project's compositions come only from a blank or a block. With it, the designer's own screen becomes the thing an agent finds |
| **Data fields (A4)** | **Yes, for step 3 to mean anything** | A converted composition has no data; a blank one has one `title`. "Filling it" needs declared fields |
| **Task definitions** | No | P1 runs no task. Needed for P3 and a project Playground |
| **Typed bindings** | Display bindings: yes, that is A4. Input values beyond text: no | P1 fills the composition's data and shows its inputs; it collects no values |
| **C5c** | No | The conversion refuses screens whose inputs need it (radio groups) until C5c; P1 inherits that |
| **Model access** | No | P1 is deterministic. Only P4 needs a model |
| **Save and restore (A6)** | No, to work. Yes, for participants to keep their work | Restored compositions arrive as drafts or unapproved here, so the Agents page says "Not yet: not approved on this device" until the designer approves again. That is the honest answer, and the restore report should say so |
| **Structured provenance (A1)** | Indirectly | The conversion records the screen's source; P1 can show it in step 1's "Made from" line |
| **An authority deployment** | **No** | Nothing is published |

## 5. Pilot A without Pilot B

**Yes: a meaningful demonstration does not need Pilot B.** With A3, A4 and A5, a designer in their own project can:

1. make a screen with their design system and keep it (today);
2. convert it into a composition, with an honest report of what carried over (A3);
3. declare its data and bind its text to it (A4);
4. check it and approve it on their device (today);
5. see that a simulated agent on their device could now use it, or why not, and how to fix that (A5);
6. see exactly what an agent would be told about it, fill it with their example data and see it drawn by the governed
   host, with its actions shown as what would be sent (A5).

What Pilot A does **not** show, and leaves to Track B: an agent completing a task across compositions with tools and
a consequential commitment in the designer's project (B0, then B1), and any agent outside the page finding it (B1).
Pilot A's script should say so plainly to participants, using the five distinctions.

---

## 6. Acceptance criteria, in outline

For A5's own specification when it is authorized. Each is verifiable.

1. An own project shows an Agents destination in the experimental workspace; the default build is unchanged.
2. No Playground destination, enabled or disabled, appears for an own project.
3. The Agents page lists exactly `discover()`'s eligible and excluded versions for the project, re-evaluated on each
   visit and on Ask again; each excluded version shows every eligibility reason in words and links to where it is
   addressed.
4. A withdrawal, a rule change or a lost approval is reflected on the next evaluation without a reload.
5. "Try it as an agent would" is offered only on an eligible exact version, and refuses a version that stops being
   eligible while the panel is open, saying why.
6. Step 1 shows the agent-facing description and nothing more: no private values, no authoring records, no example
   values unless asked.
7. Step 3 uses only the composition's own scenarios and declared fields; a value its data checks refuse is refused
   with their reason; nothing is invented.
8. Step 4 draws through the governed host for the exact version and data, or shows the refusal with its rule.
9. Pressing an action in step 4 dispatches nothing, sends nothing, and says what would be sent; a consequential
   action says it cannot be committed from a composition alone.
10. Every screen of the feature names it an agent simulation on this device; none says or implies "published",
    "live" or "an agent used this".
11. The Sample's Agents, Playground and connected Publish behave exactly as before.
12. No network request is made by the feature (asserted in a browser test), and no change is made to approval, the
    authority, the confirmation registry or approved definitions.
13. Keyboard, focus and screen-reader names as in V6's criteria; desktop, tablet and phone; light and dark.

## 7. Decisions

| # | Decision | Recommendation |
|---|---|---|
| PG-1 | An own project gets the Agents destination with "Try it as an agent would" (P1), experimental and device-local, as A5 | Adopt |
| PG-2 | No Playground for an own project until designer-authored tasks (P3, as B0 in Track B); none shown meanwhile | Adopt |
| PG-3 | In the simulation the designer chooses the composition, and the panel says so; model-driven choice only as P4, after FR-7 | Adopt |
| PG-4 | Filling uses only the composition's own example data and declared fields | Adopt |
| PG-5 | Connected Publish stays the Sample's, in the local-only build; an own project publishes nowhere in Pilot A | Adopt |
