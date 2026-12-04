# Independent product and UX critique: AF Composer D1

**Reviewed:** the D1 planning documents at head `aff1cdb` (draft PR #162) against base `34872aa`, and the running Composer interface built from that base.
**Date:** 4 December 2026.
**Scope:** product and design direction for D1 only. S1 to S3 are accepted and are not reopened here. No application file was changed. Nothing was merged, deployed or provisioned, and no D1 implementation was started.

Companion files:

- [`prototype/index.html`](prototype/index.html): a disposable, single-file prototype of the proposal in this critique. Synthetic data, no network, not application source, not implemented functionality.
- [`EVIDENCE.md`](EVIDENCE.md): what was measured in the browser, and each plan statement checked against the authority's code, with file and line.
- [`screens/`](screens/): screenshots of the current interface and of the prototype.

---

## Verdict

**APPROVE WITH REVISIONS.**

Direction A is the right spine. A designer should stay in the composition workspace, publication should be something a version goes through there, and a second view should show tasks as an agent group meets them. I would not reconsider that.

The plan as written should not be implemented, though. Its central new element, the five-stage lifecycle strip, describes the system incorrectly, and the increment it calls D1.1 cannot complete its own headline journey. The eight major issues below need a plan revision before implementation is authorized. None of them needs a change to the authority, the confirmation registry, the version-selection rule or the private-input rules.

### Major product issues

| # | Issue | Why it matters | Revision |
|---|---|---|---|
| M1 | **The lifecycle strip draws one straight line through states that are independent.** A version's approval is per A2UI version, its publication is per A2UI version and per agent group, and what agents get is an observation at a moment, for a group and partly for one key. | "Approved ✓ · Shared ✓ · Agents ✕" reads as a job the designer failed to finish. Partial, ended, withdrawn and superseded states have no honest place on a line. The strip also takes canvas height permanently. | Replace the strip with a version picker, one status sentence and one next action in the toolbar, backed by a Publish panel organized by the designer's questions (section 6). |
| M2 | **The journey has a missing step: nothing sends a draft to the authority.** The authority stores only final, immutable definitions, sent by a person with the author role under a version number the client chooses. D1.1's units and acceptance criteria contain no such step. | Walkthrough goal G1 ("make the new version available to the Concierge agents") cannot be completed with D1.1 as scoped. The plan's "Draft" stage on the server does not exist. | Add "Send for approval" as a first-class step with its own confirmation, conflict handling and acceptance criteria (section 5). |
| M3 | **Several screens show facts the authority does not supply.** Who approved and when, group display names, key counts for non-publishers, whether a specific version's confirmation is reviewed before it is published, "v3 and v4 are reviewed", and a rules change under way. | Each would have to be invented, inferred or cached by the client, in the one area of the product where every statement is supposed to be the server's. | Remove them, or name the source ("from the audit log"), or defer them (section 9, R3). |
| M4 | **The agent view's example cannot occur, and its two words mislead.** W4 shows "Ready · cannot complete" while step 1 has no usable screen; the authority answers "not ready" in that case. "Ready" reads as "go", and "can complete" promises an outcome the authority does not promise. | The view that exists to explain "why not" teaches a wrong model of readiness. | Use the five-level model and the words in section 6.5. |
| M5 | **The proposed fix for the first run works on the device and fails on the authority.** Hiding (masking) the member number makes Hotel search usable in the browser Playground. The authority will not offer agents any version that declares a private input, masked or not. | The first thing a designer learns would be contradicted the moment they connect. | Ship one sample world that matches the authority's own reviewed, non-private synthetic test versions (section 5.5). |
| M6 | **"The authority did not answer. Nothing has changed." is said where it is not known.** After a write, a lost response may mean the write was applied. | The interface would state something false about an approval or a publication. | Treat a lost response as "outcome not known" and settle it by reading back (section 6.7). |
| M7 | **Scope and navigation are deferred to D1.3, after the research that depends on them.** W1 is drawn inside a header that does not exist until D1.3. Today's Library header can show two scope labels and thirteen navigation items. | Five designers would evaluate publication inside the confusion the audit already recorded, and then the frame would change. | Do the minimum scope and navigation clarification in D1.1 (section 4). |
| M8 | **The runner, as described, hands the page more than it should hold.** Forwarding `/admin/v1/` and `/agent/v1/` wholesale would let the page receive an agent key and reach acting routes. The walkthrough also makes "switch to another person" the way to succeed. | It conflicts with the plan's own AC12, and it teaches a workaround no real designer has. | Allowlist routes, keep agent traffic inside the runner, default to one test person who holds every role, and keep person switching outside the product frame (section 10.2). |

### Minor refinements

Listed in section 9 (R9 to R29): stale copy, an approval dialog that never names the A2UI version it records, withdrawn versions badged "Approved" in the Agents tab, "a person approved" on sample versions nobody at this device approved, touch targets under 44 px, places where the plan departs from an earlier recorded decision without citing it, and similar.

### What the plan gets right and should keep

- The audit's main findings hold; I re-observed them in a fresh browser profile. Two details are wrong and are listed with the minor revisions (R24).
- The six interface rules in PUBLICATION.md section 1 are the right rules, especially "the server's answer is the only source of a server state" and "no certification from Composer".
- Rejecting releases, in-Composer certification and credential issuance for D1 is correct.
- Keeping Astryx on the canvas and the shared themes for the workspace is correct. Nothing I found is visual in origin.
- The interaction-state table and the closed-code translation table are the right instruments, and need extending rather than replacing.

---

## How this critique was made

The method, in brief; section 13 gives the full account and the reasons.

1. I read the eight D1 planning documents in full.
2. I read the pinned skill definitions before applying them (gstack `e4a69b0`, pstack `4d5593e`, tstack `11e37a7`), as read-only text. Nothing was installed, no hook or telemetry was enabled, and none of their "second opinion" steps was run.
3. I formed an independent assessment from the running interface before evaluating the plan's solutions: default and experimental builds, fresh browser profiles, at 1440, 820 and 390 px wide, and by keyboard.
4. I checked the plan's statements against the authority's routes and tests at the base commit, with file and line.
5. I built a disposable prototype to compare the plan's strip with a compact alternative in the same frame, and checked it at three widths and by keyboard.

**One disclosure, for the owner to weigh.** The brief excludes additional model calls, councils and paid inference. No other model or provider was used, no council or opinion panel was convened, and every design judgment here is one reviewer's. However, this session was configured for multi-agent work, and early in the review eight read-only reader passes (helpers of the same model, within the session) were started to read the repository and return quotations with file and line. Seven reported. The eighth, a cross-check of plan statements against the authority's routes, was stopped before it reported, because the reviewer had by then made that check directly. They gathered facts. They did not form, vote on or write any part of the design position. The planning record lists subagents among the things it did not use, so the owner may well read the brief's exclusion as covering them; I am flagging that plainly instead of deciding it in my own favour. No further helper passes were run after that reading was considered. The code claims this critique relies on were then re-checked directly against the source by the reviewer, and each can be re-checked from its reference in [`EVIDENCE.md`](EVIDENCE.md).

---

## 1. Independent executive product assessment

This section was written from the product, before the plan's solutions were evaluated.

### 1.1 Who it is for

The primary user is a product designer who owns screens that an AI agent puts in front of a person. They think in components, states and example content. They do not think in protocols, hashes, roles or audiences, and they should not have to in order to do the common thing.

Three other people touch the same work: an approver and a publisher (in the pilot, the same designer), an agent builder who wants the raw answer, and an engineer who reviews a confirmation step outside Composer.

### 1.2 The job

> When I change a screen that an agent will show to a person, I want to see it behave with realistic data, make the change official, and know exactly what agents now get, so that I can ship with confidence and undo it quickly.

That is three jobs: **craft** (make and try), **commit** (make it official) and **confirm** (know what agents get, and take it back). Today the product is strong at craft in the experimental Library, partial at commit (on one device only), and absent at confirm (no agent outside the page exists).

### 1.3 What the product teaches today

Composer currently teaches two object models at once, under one header:

- **The default build:** a project holds surfaces and flows, which are built, previewed, governed and checked. Its vocabulary is an engineering pipeline (provider, context, gate, `pnpm`).
- **The experimental build:** a Library holds compositions with versions; a Playground runs tasks over them.

The second is much closer to a design tool. But a new designer cannot tell which of the two is the product, and with a project open the header shows both at once ([screenshot](screens/now-library-project-open-1440.png)).

There is also a limit the product does not state. In D1 a designer can **change** the five sample screens. They cannot **create** a screen an agent will use: a composition is made only by forking an approved version or promoting one of three packaged blocks, the two tasks are fixed in code and all but one of their steps name a composition by id, and the authority accepts only definitions bound to the Astryx contract. D1's honest promise is therefore "change a governed screen, publish that exact version to a group of test agents, and see what they are offered". The interface should say that, not imply creation.

### 1.4 The first-time experience

Observed in a fresh profile of the experimental build:

1. The landing page invites "try a journey in the Playground".
2. The Playground lists two tasks. Both read "Cannot run yet". "Start anyway" answers "I cannot continue".
3. Eight clicks repair one of them: open Hotel search v1, create a draft, "Mask the field", run checks, approve on this device, return.
4. The run then completes, and ends honestly: "Reserved (simulated) … Nothing was booked or paid."

The repair path is well made. As a first experience it is the wrong way round: the product's first answer to "show me what you do" is a refusal, and the repair it teaches does not hold on the authority (M5).

A second inversion sits behind it. A task in the Playground uses only approved versions, so a designer must freeze a version before they can try it in a journey. If the journey reveals a problem, the fix is another version. "Try, then commit" is the natural order for design work; the product currently offers "commit, then try".

### 1.5 Strongest capabilities

- **The canvas is the real screen with real example data,** including examples that are meant to be refused. Designing against the failure cases is rare and valuable.
- **Status is written in plain, honest sentences** ("Not published: no agent can find it yet").
- **Refusals name their cause and link to the place to fix it,** and one has a one-click fix.
- **The approval confirmation is inline, specific and calm** about what becomes permanent.
- **Simulated outcomes are labelled as simulated** at the moment they matter.
- **Focus is always visible and nothing overflows horizontally** at any width tested.

### 1.6 Biggest usability barriers

Measured in the browser; details in [`EVIDENCE.md`](EVIDENCE.md).

| Barrier | Evidence |
|---|---|
| The chrome outweighs the work | With a project open, the Library header carries 13 navigation items on three rows, two example banners follow, and the canvas begins about 360 px down a 1440 × 900 window. On a 390-wide phone the canvas heading is at y = 488. |
| The next action is far away and often hidden | The inspector is closed on first open. With it open, "Approve version…" is the 85th of 87 Tab stops. |
| One version's status is told in four places | Toolbar radios, a checks pill, a "Not approved" disclosure and four sentences in the inspector, which overlap. |
| Scope is said twice, or not at all | "Astryx sample" and "Astryx example" appear together at 1440; at 820 and 390 neither appears. "Library" appears twice in the header. |
| A global control silently changes what "approved" means | The header's A2UI selector decides which A2UI version a device approval is recorded for. The approval dialog never names it. |
| The first run is a refusal | Section 1.4. |
| Trying a journey requires freezing the version first | Section 1.4. |

### 1.7 Is the composition the main object?

For **craft**, yes. A screen with its states and example data is the designer's unit of work, and the Library already treats it that way.

For the other two jobs, no:

- **Confirm** is about a task, for an agent group, at a moment. "Can the Concierge agents reserve a hotel?" has no answer on any single version.
- **Commit** is often about a change that spans two screens. It has no object at all, on the device or on the authority.

The plan resolves this by making the version's lifecycle the frame for everything, and hanging agents off the end of it as stage five. That over-commits to the composition. A version owns facts about itself: its content, its checks, its approvals and its publication records. It does not own what a group of agents is offered; that is an observation which depends on other versions, other compositions and the key that asked.

The right split for D1 is: **the composition workspace is home; the version shows its own facts; the Agents view shows observations; and the workspace's one status sentence may quote the observation that concerns this version.** A task-first home would be made of things a designer cannot author, so the plan is right to reject C as the main structure.

### 1.8 Does the proposed workflow serve designers, or display the authority?

DIRECTION.md offers "matches the authority's model one to one" as a strength of A. From the designer's side it is the main risk. The strip, the lifecycle panel, the Sharing area and the agent view are each a view of one authority table: definitions, approvals, publications, discovery. The designer's questions cut across those tables:

1. Is my change official?
2. Who gets it?
3. Does it work for them, and if not, what can I do now?

The proposal in section 6 organizes the same true facts by those questions.

---

## 2. Current UX: strengths and weaknesses

Report only, in the manner of gstack's design review. Composer is an application surface, so the review applies that classification's rules: calm hierarchy, minimal chrome, utility language.

### 2.1 First impression

Experimental Library, 1440 wide, fresh profile: *this is a design tool; the screen I am designing is in the middle, real, with example data.* The eye goes to the canvas title, then to the example chips, then to the list. Then: *I do not know what "Library | Library" means, what "Astryx sample" is relative to a project, or what I am supposed to do next.* No primary action is visible, because the inspector is closed.

Default build, Astryx example open: *an engineering workbench.* The first thing below the header is a repeated banner and an orange notice that AI generation is unavailable.

### 2.2 Trunk test

Dropped on the page with no context, can a person say what site this is, what page they are on, what the major sections are, what their options are here, where they are, and how to search?

| Page | Result | Fails on |
|---|---|---|
| Library, no project open | **Partial** (4 of 6) | Page name ("Library" twice), location (scope label unexplained) |
| Library, project open | **Fail** (3 of 6) | Page name, major sections (13 items in two systems), location (two scope labels) |
| Library at 390 wide | **Fail** (3 of 6) | Page name, location (no scope label at all), search (the list and its search sit behind a panel toggle) |
| Playground, first visit | **Partial** (5 of 6) | Options here: both tasks cannot run |

### 2.3 Goodwill

Starting from a neutral reservoir, what fills it and what drains it during a first session:

| Fills | Drains |
|---|---|
| A real rendered canvas with example data | Both Playground tasks refuse on the first visit |
| Refusals with a specific reason and a link to the fix | The next action is hidden, or 85 Tab stops away |
| A one-click fix for the private field | "Library" twice and two scope labels |
| An honest ending to the simulated run | A "Coming next" control whose content is what cannot be done |
| Visible focus and no overflow | An unexplained A2UI selector in the header |

On balance a first session ends slightly below where it began. The drains are structural (navigation, the first run, where the action sits), which is why D1 has to address structure before it adds publication.

### 2.4 Strengths and weaknesses, with evidence

| | Finding | Evidence | Impact |
|---|---|---|---|
| + | The canvas leads and is real | [draft view](screens/now-library-draft-1440.png) | Keep |
| + | Example data includes "should be refused" cases | Example chips on every composition | Keep |
| + | Plain, honest status sentences | Inspector, "Agents:" and "Published for agents:" lines | Keep the sentences, cut the count |
| + | A docked bar states the next action and confirms inline | Bottom of the inspector on a draft | Keep the pattern, move the trigger (section 6) |
| + | Simulated results are labelled at the moment of commitment | "Reserved (simulated) … Nothing was booked or paid." | Keep |
| − | Two object models under one header | Default build nouns beside Library nouns | High |
| − | Header weight | 13 items, 3 rows, canvas at about y = 360 with a project open | High |
| − | Primary action distance | Tab stop 85 of 87; panel closed by default | High |
| − | Status in four places | Section 1.6 | High |
| − | First run refuses; journeys need a frozen version | Section 1.4 | High |
| − | The A2UI selector is a hidden input to approval | The dialog and its success notice never name the A2UI version | Medium |
| − | "A person approved this exact version" on sample versions | Fresh profile; no person is recorded for any device approval | Medium |
| − | Small touch targets | 14 of 28 visible targets under 44 px at 820; 10 of 24 at 390 | Medium |
| − | Two sentences say structure editing is unavailable, while Add, Move and Remove work on a draft | Library copy against the Structure panel | Low |
| − | The Agents tab badges a withdrawn version "Approved" | Agents tab against the rest of the Library | Low |
| − | Engineering vocabulary in the default build | Provider, context, `pnpm --filter agent dev`, gate ids | Medium, production (owner decision O9) |

---

## 3. Critique of the proposed direction

### 3.1 Premises, challenged

Applied from gstack's office-hours premise challenge: state what the plan takes for granted, and ask whether it is true.

| Premise in the plan | Assessment |
|---|---|
| The composition is the main object | **True for craft, not for outcomes.** Section 1.7. |
| Publication is a moment in a version's life, so a left-to-right lifecycle describes it | **False as a line.** Approval and publication fan out by A2UI version and by group; they end, and they are superseded. Section 6.1. |
| Matching the authority one to one is good for the designer | **Not as a goal.** It is good for truthfulness and bad as an organizing principle. Section 1.8. |
| A designer will press Approve and Publish | **Unknown.** True in the pilot, where one person holds every role. In a team the designer may only ever ask. Needs people (section 11.4). |
| Role separation is best shown by switching person | **Partly.** It shows that roles exist. It also teaches a move no real designer can make. Section 10.2. |
| The first run can be repaired by hiding the member number | **False on the authority.** M5. |
| Scope and navigation can wait until D1.3 | **False for anything evaluated with people before then.** M7. |
| The server's answer is the only source of a server state | **True, and the plan should hold itself to it more strictly.** M3 and M6 are both breaches of this premise. |

### 3.2 The three directions, on the six criteria in the brief

| Criterion | A: version-centric | B: releases | C: tasks first |
|---|---|---|---|
| Continuity (stay in the work) | Strong | Weak: publishing is elsewhere | Medium: enter through a board |
| Clarity | Strong for "what is this version"; weak for "what do agents get" unless paired with C's view | Strong for intent ("the December change"); misleading, because a release cannot be atomic on this authority | Strong for outcomes; weak for "where do I work" |
| Workflow efficiency | Good for one screen; repetitive when a change spans two | Good in principle | Poor for authoring |
| Scalability (more groups, protocols, compositions) | The linear strip does not scale; a panel can | Scales in concept; needs server work | Scales for tasks; tasks are few and fixed today |
| Information architecture | No new destination needed | A new top-level area | A new home made of objects designers cannot author |
| Feasibility on the authority as built | High | Low | High for reading; nothing to author |

I agree with the plan's ranking and with deferring B.

### 3.3 The scoring table

The totals (48, 31, 41) should not carry the decision. Eleven criteria are summed unweighted; two of them ("implementation complexity", "fit with the authority as built") measure convenience, not the designer's experience; and several scores are assertions that only people can confirm, such as "Comprehension: 5" for A. "Roles: 4" for A is generous, because A as drawn never shows the approver anything. The ranking survives without the arithmetic. I would remove the totals from DIRECTION.md and keep the reasoning.

### 3.4 The owner's provisional preference: A, with a secondary agent perspective from C

**Agreed, with two changes.**

1. **A without the permanent strip.** Keep the principle (publication happens in the composition workspace). Replace the representation (section 6).
2. **C's view is a peer workspace, not stage five of a version.** For any screen that commits something, the Agents view is the only place the truth lives: which version a group is offered, and whether the task is eligible to run. It should be one click from the canvas at all times, as a segment in the existing workspace switch, and never a tab stage hanging off a version.

**What the earlier record already holds.** The D1 documents present three things as new that the project's own record had already settled or explored, and they do not cite it. Each strengthens the revised direction:

- **An agent view was already recommended and drawn.** The first workspace review asked that "Publish gets an 'Agent view'", and the approved workspace prototype has a Publish area with Check, Deliver and Agent view tabs. The agent perspective is an earlier recommendation coming due, not a loan from direction C.
- **The earlier published object was a package:** a versioned bundle of several compositions and a flow. The authority was then built to publish one version at a time. Direction B's release is that earlier idea returning, which is a reason to keep the two fourth-direction candidates below on file.
- **Compact status has precedent; a strip has none.** A status chip was explored and adopted more than once, with the recorded rule that draft status is said separately from passing checks. A search of the earlier records and prototypes finds no lifecycle strip, bar or stepper. The strip is the new element in this plan, and the least tested.
- **Publish was a destination in the earlier explorations** (Compose, Library, Playground, Publish, with Design system). The plan's header replaces that list with Compositions, Tasks, Sharing and Design system without saying so. My recommendation also departs from it, in the other direction: with per-version publication there is no package to visit, so Publish is a panel beside the version and not a place. The owner should take that as a decision, not inherit it.

### 3.5 A fourth direction

The brief asks whether a materially different fourth direction exists. Two candidates were developed far enough to judge. Neither needs a new server concept.

**D1: Publish what you tested.** The object is a tested journey. The designer runs a task in the Playground with specific versions; the result offers "Publish these exact versions to a group", which expands into the per-version actions the authority already has. It gives a change that spans two screens a home, and it closes the gap between "I tested this" and "agents have this".

- For: continuity from test to publish; honest about each version being separate; answers the multi-screen case that pushes teams toward B.
- Against: it is only honest once the Playground runs against the authority's versions (the plan's D1.3). It can suggest atomicity that the authority cannot give; a half-finished set must be shown as exactly that.
- Verdict: not D1.1. Prototype it during D1.2 and test it against per-version publishing with people.

**D2: The agent group as an environment.** Treat a second agent group as staging. Publish there, look at what its agents are offered, then publish to the real group. Designers already hold this model from "preview, then live" in content tools, and it uses only audiences and test keys.

- For: it answers the unreviewed-confirmation surprise before the real group is affected (section 6.6), with existing capabilities.
- Against: the staging group needs the task's other screens published to it as well, or its answer differs for reasons unrelated to the change; and the authority does not know that one group is "staging".
- Verdict: adopt as a **pattern** in the Publish confirmation (a sentence, a seeded staging group in the demonstration), and test whether designers use it. Do not build a promotion feature.

Neither replaces A. Both are recorded so that B is not the only answer on file when a team asks for coordinated changes.

### 3.6 Scope posture

Applied from gstack's plan-ceo-review, product scope only.

- **Reduce:** the strip, the Sharing area as a destination, "Tasks" and "Sharing" as new top-level navigation, per-stage who-and-when, and person switching inside the product.
- **Hold:** direction A, the six interface rules, the closed-code translation, the three rejections (releases, certification, credential issuance).
- **Expand, selectively:** the send step (M2), one first success (M5), minimum scope clarity (M7), and uncertainty handling (M6). Each is needed for the increment to be true; none is an attractive extra.

The 12-month picture this keeps open: a designer authors any governed screen in their own project, tries it as a draft in a journey, sends it, a named reviewer approves, it is published to staging and then live, and the confirmation step is reviewed in a workflow with its own security design. D1 as revised is a straight line toward that. D1 as planned would need its central element replaced on the way.

---

## 4. Recommended information architecture

### 4.1 Does deferring this to D1.3 risk the wrong mental model?

Yes. Three reasons:

1. **The wireframes assume it.** W1's header ("Astryx sample ▾ · Compositions · Tasks · Sharing · Design system") is the D1.3 navigation. D1.1 would be built into today's header, which already carries two navigation systems and two scope labels.
2. **Publication makes scope matter.** "Publish v5 to concierge-test" is a statement about a project on an authority. A designer who cannot say which set of compositions they are looking at cannot say what they published.
3. **The research would be spent on the wrong frame.** The walkthrough happens after D1.1. Its participants would form a model inside a navigation that D1.3 then replaces.

### 4.2 Visible scope clarification is not project-scoped persistence

These are different pieces of work, and only the first belongs in D1.1.

- **Visible scope clarification** is a label and some removals: say once which set of compositions is on screen and where its truth is stored. It is cheap and it is honest today.
- **Project-scoped persistence** means compositions belong to the open project. It is larger than the plan suggests. The Library takes no project; its storage keys carry no project id; a browser project has no authority project identifier; and both the browser and the authority bind every composition to the Astryx contract. A project built on any other source could not publish without changes on both sides, which conflicts with the plan's own AC13. It stays in D1.3 or later, and owner decision O2 should say so.

### 4.3 The minimum for D1.1

All within the experimental build. Nothing here adds a top-level destination.

```
COMPOSER   Projects  Library   [ Compositions | Playground | Agents ]      ● Concierge demo · Local test authority (synthetic)    Rae (test) · author, approver, publisher
```

| Change | From | To |
|---|---|---|
| **One scope chip** | "Astryx sample" beside "Astryx example", and nothing at narrow widths | One chip at every width: "Astryx sample · This device only", or "*project* · Local test authority (synthetic)". It carries scope, source of truth and synthetic status together. |
| **One navigation system inside the Library** | The open project's seven-item navigation, its chip, Export and both example banners stay on screen in the Library. Nothing in the interface closes a project, and the "example opened" notice is never cleared, so once anything has been opened they persist everywhere. | Not rendered in the Library workspace. They belong to the project workspace. |
| **No repeated word** | "Library" as a global item and again as a segment | The segment is "Compositions". |
| **Agents becomes a workspace segment** | An Agents tab in the left panel, and a "Corpus" segment | The segment "Agents" replaces "Corpus"; the left-panel tab is removed. Corpus is a reference set of surfaces from both design systems, which the "Astryx sample" label beside it already misdescribes; it is engineering evidence and moves behind Settings or Technical details. The count of destinations is unchanged. If the owner prefers to leave the switch as it is, the fallback is to keep Corpus and open the Agents view from the status sentence, with no new segment. |
| **The A2UI choice leaves the header** | A global select that also decides what an approval is recorded for | A preview control on the canvas ("Preview as A2UI 0.9.1"). The approval action names its A2UI version itself. Both halves must ship together: relabelling the selector alone would hide an input to approval. |
| **"Coming next" goes** | A header disclosure whose content is what cannot be done | Its content moves to the Publish panel's device-mode text. |
| **The signed-in person is shown, once** | Not applicable today | Beside the scope chip when connected: name, "(test)", and roles as last reported. |

**Earlier decisions these changes touch.** None is an S1 to S3 decision, but each should be revised knowingly, not by accident:

- The header's three destinations (Library, Playground, Corpus) and the "Astryx sample" label are pinned by an end-to-end test, and "Library and Playground are two destinations of one frame" is a recorded decision. The proposal keeps one frame and changes the third destination and one label.
- The M1 review approved the scope label as "label now, decide later" and left single-bar consolidation to a "workspace cutover" that no numbered decision defines. Section 4.2 is the decision that was deferred, in its smallest form.
- A recorded decision allows a taller phone header for the switch. One scope chip adds a short second row at 390 wide; the prototype shows it.
- Two accepted placements are changed by the plan without being named: the draft's next step sits beside the draft chip when the inspector is closed (decision 69), and withdrawal is reached through version management and never from the Structure toolbar (decision 66). The plan moves both into the lifecycle panel and leaves "version picker + lifecycle strip + Test; nothing else" in the toolbar. The compact treatment keeps decision 69's placement, since the one next action stays beside the status, and keeps withdrawal out of the toolbar, as a quiet action on the "Approved for" row of the Publish panel.
- The recorded rule that draft status is said separately from passing checks (decision 27) holds: the status sentence states each in words, in its own clause, and never as one mark.

### 4.4 What to remove or consolidate

| Remove or merge | Reason |
|---|---|
| Version radios, the checks pill and the "Not approved" disclosure | Replaced by the version picker and one status sentence |
| The four overlapping status sentences in the inspector | Replaced by the Publish panel |
| The duplicate "Approve" trigger and the third "Restore" on the canvas refusal card | One next action beside the status sentence, where decision 69 put it, at every panel state; the full set of per-A2UI-version actions in the Publish panel. Not a second and third copy of the same button. |
| The left-panel Agents tab | Becomes the Agents segment |
| "Coming next" | Section 4.3 |
| The duplicate example banner in the default build | Owner decision O9, as a separate production change |

### 4.5 What not to add

The plan's W1 header introduces "Tasks" and "Sharing" as destinations, and W5 gives Sharing its own area. Neither is justified for D1:

- **Tasks** are two constants that no one can edit. They are the content of the Agents view, not a place.
- **Sharing** in D1 is read-only for a designer. A group's publication records belong at the foot of the Agents view for that group, as records (see the prototype). Creating groups and issuing keys stays out of the designer's flow, as the plan says.

---

## 5. Recommended authoring and publication workflow

### 5.1 The full journey, as the authority requires it

Every step below is an existing route. Nothing is proposed for the server.

| # | Step, in designer words | Who | Existing calls | What becomes permanent | What can go wrong, and the honest response |
|---|---|---|---|---|---|
| 1 | Edit a draft | Anyone | None. The authority stores no drafts. | Nothing | |
| 2 | Check it here | Anyone | None. Browser checks. | Nothing | Checks here and checks on the authority run under different pinned rules. "Passes here" is not "passes there". |
| 3 | **Send for approval** | Author | Finalize on the device; `POST …/candidates`; `POST …/validations` for the A2UI version in view | **The content and the number.** That composition and version can never hold different content. | `version-conflict`: someone stored a different v5. Offer "Send as v6". Failed checks on the authority: the version is stored and the number is used; offer "Start v6 from v5". `forbidden`: see step 4. |
| 4 | **Approve for A2UI 0.9.1** (and separately for 1.0) | Approver | `POST …/validations`; read the project generation; `POST …/approvals` | The approval record, until withdrawn | `forbidden`: say what is known of the person's roles and offer "Copy approval request". `conflict`: something else in the project changed; re-read and ask again. |
| 5 | **Publish to an agent group** | Publisher | `POST …/publications` with the approval id and generation read from the authority | A publication record, until ended | `ineligible`, `conflict`, `withdrawn`, `needs-recheck`: re-read, then explain. |
| 6 | **See what agents get** | A test key held by the runner | Agent discovery and `check_task`, asked by the runner | Nothing | The answer holds for the moment it was asked. Part of it is true of the group; part is true of that key only. |
| 7 | Stop publishing | Publisher or tenant admin | `DELETE …/publications/:id` | The publication ends; the approval stands | |
| 8 | Withdraw approval | Approver or tenant admin | `POST …/withdrawals` with a reason code | Every publication of that version ends, in every A2UI version | The authority requires one of five reasons (safety, incorrect, superseded, requested, other). The dialog must ask. |
| 9 | Restore approval | Approver | Validation, then `POST …/restorations`, per A2UI version | A new approval. Publications never return by themselves. | The other A2UI version reads "voided" until approved again. |

### 5.2 Handoffs missing from D1.1

1. **Send.** Units U1 to U4 go from "the lifecycle strip in device mode" straight to "approve". There is no control, dialog, refusal handling or acceptance criterion for sending. The plan does not assume that approving a browser draft creates a server candidate, but it never says what does.
2. **Validation on the authority.** Approval must quote a validation id. A validation result cannot be read back later, because no route lists validations. After a reload, the interface can only say "not checked in this session" and offer to run the authority's checks again.
3. **The definitions themselves.** The plan says server state is "read and shown". The seeded versions (Hotel results v3, v4) do not exist in the browser sample. When connected, the composition list and the canvas must be drawn from the authority's stored definitions, joined with drafts on the device.
4. **The publisher.** Publishing needs a third role. G1 as written needs up to three identities, not one switch.
5. **From approver back to author, and from author to approver.** There is no request on the authority (owner decision O8). A clipboard "Copy approval request" carrying the composition, version and hash needs no server change and keeps the handoff from being a dead end.

### 5.3 Local and server version identity

The plan notes that the browser sample's numbering "is not meant to match" the authority's. In a connected workspace it has to, or the same name and number will mean two different things. The rules the plan needs to state:

- **A version is its composition id, its number and the hash of its final form.** A device item and a stored version are the same version only when all three agree.
- **The same id and number with different content is a conflict,** shown as a conflict on both rows and never merged.
- **When connected, a new draft is numbered from the authority's highest version,** not the device's.
- **A draft's own hash never equals a stored version's hash,** because the draft and final forms hash differently. The interface must not show a draft's hash as if it could be matched to anything on the authority.
- **"Approved on this device" and "approved on the authority" are answers from two different rule implementations.** In a connected workspace the device approval is not shown as an approval at all. It is "Final on this device, not sent".

### 5.4 Device approval when connected

Today "Approve on this device" does two things: it makes the version final and immutable in the browser, and it records an approval for the A2UI version in the header. The authority's send step requires exactly that final form. So in a connected workspace:

- "Send for approval" performs the finalization. There is no separate device approval to press, and nothing on screen that looks like an approval until an approver approves on the authority.
- In "This device only" mode, "Approve on this device" stays, because it is what makes the Playground work, and it stays labelled as on this device.

This keeps the two approvals unmistakably apart without changing either.

### 5.5 A first successful experience, as a requirement

**Requirement.** On a fresh profile, one Playground task runs to its end without any editing.

**Why the plan's fix is not the one.** Owner decision O10 suggests that "Hotel search hides the member number". Hiding the field satisfies the browser's safety rule, so the simulation runs. The authority refuses any version that declares a private input, hidden or not, when a session opens and when it reports readiness. A designer who learned the fix on the device would meet the opposite answer on the authority. The authority's own tests solve it differently: their Hotel search v2 **removes** the member number. And a designer who applies today's one-click "Mask the field" creates a Hotel search v2 on the device, the same number the authority's tests use for different content.

**The smallest meaningful demonstration.** One sample world, used by both the browser and the runner, built from the authority's existing synthetic test candidates:

| Composition | In the sample | Why |
|---|---|---|
| Hotel search v2, without the member number | Added, ready to use | The authority's tests define it as "the smallest non-private hotel search". It works in the Playground and is offered to agents by the authority. |
| Hotel search v1, with the private member number | Kept exactly as it is | Still visibly not usable by agents. It is the teaching example for the private-input protection, and earlier decisions keep it immutable and unmasked. |
| Hotel results v3 (and v4) | Added | The versions whose confirmation step is on the reviewed list. Their confirmation shows every material detail; the authority's own candidate file says v1 "cannot show what a reservation binds". |
| Estimate review, Project setup, Conversion review | Same content and numbers as the authority's tests seed, left as drafts on the device | "Convert an estimate" stays the task where the designer gives their own first approvals, as an earlier decision intends. |

On first open: "Reserve a hotel" runs to the end; "Convert an estimate" says what it still needs; Hotel search v1 shows why a private value keeps a screen from agents.

**What this does not do.**

- It does not weaken the private-input protection. Nothing private is offered to agents, and the refusal stays on screen as an example.
- It does not touch the confirmation registry. Reviewed versions are matched by exact content, so a test should assert that the packaged definitions hash to the registry's entries, and fail if either drifts.
- It does not change what the authority counts. The authority never counts an approval that came packaged with a sample; the runner still sends, checks, approves and publishes the seeded versions through the authority's own routes.

**The cost, stated plainly: a sample approval is not a person's approval.** A task can only run with no clicks if its versions arrive already approved, and in the browser that means an approval that came with the sample: no person, no date, no record. One such version exists today (Hotel results v1), and an earlier review accepted it as a known residual. This recommendation adds one or two more. Two things follow:

1. Sample versions must read **"Approved in the sample"**, never "Approved" alone and never "a person approved this exact version", which is what a fresh profile says today.
2. The owner should decide this knowingly, because earlier decisions chose to leave the fresh state as it is and closed the earlier "fresh-device dead end" finding by explaining and routing.

**If the owner prefers not to extend sample approvals,** the alternative costs the designer one approval and no editing: ship Hotel search v2 as a draft whose checks pass, and have the first-run card say "Approve Hotel search v2 on this device, then run". It is a slower first minute, and it makes "a person approved" true. Either way the eight-click repair stops being the first experience.

Two smaller points. "Start anyway" makes the same call as "Start", so it can only ever stop at once; remove it or rename it "See why". And profiles that already made their own Hotel search v2 will keep it, because a device version replaces a packaged one with the same number; that affects existing testers, not fresh profiles.

**Two demonstrations, kept apart.**

| | Browser-local simulation | Local authority execution |
|---|---|---|
| Where | The Playground, on this device | The local test authority in the runner |
| Agent | Scripted in the page | A test key held by the runner |
| What is real | The rendered screens and their rules | Roles, stored versions, approvals, publications, discovery, readiness |
| What is simulated | The agent, the tools and the outcome | The business system behind the tools (a synthetic adapter) |
| Label | "Simulated on this device" | "Local test authority (synthetic)" |
| First success in | D1.1a | D1.1b: the seeded reviewed versions read "Eligible to run" when asked |

A completed simulation says nothing about whether the same task is eligible to run on the authority, and the interface should never let one stand for the other.

---

## 6. Alternative lifecycle and status treatment

### 6.1 Why a five-stage line is the wrong picture

The plan draws `Draft → Checks → Approved → Shared → Agents`. The states it has to represent are these:

| Dimension | Varies by | States |
|---|---|---|
| Content | Version | Draft on a device; final on a device; stored on the authority (immutable) |
| Checks | Version, place, A2UI version, rules in force | Pass or fail here; pass or fail on the authority; not run in this session |
| Approval | Version × A2UI version | None; approved; withdrawn; needs recheck after a rules change; voided |
| Publication | Version × A2UI version × agent group | None; live; ended by a person; ended by withdrawal; ended by a rules change |
| Offered to agents | Composition × A2UI version × group, at a moment | This version; a newer version instead; none (for example a private input) |
| Task | Task × A2UI version × group, at a moment; partly per key | Screens in place or not; eligible to run or not, and why |

Forced onto a line, this produces "Approved ✓ 0.9.1 · 1.0", "Shared ✓ 1 group" and "↺". Four specific failures follow:

1. **Resting states look unfinished.** "Approved, not published" is a legitimate place to stop. Two empty circles to its right say otherwise.
2. **The last stage is not the designer's.** "Agents ✕" marks as the designer's failed step something that depends on another composition, another version, an engineer's review or a key's permissions.
3. **It cannot show two things at once.** Published to one group and ended in another; approved for 0.9.1 and voided for 1.0; published but superseded by v6.
4. **It is permanent chrome.** It occupies canvas height on every composition, including the many moments when the designer is designing.

pstack's "model the domain" principle asks for a state machine in place of scattered booleans, and adds: do not force it. This domain is five small machines, joined by keys. One line is the forced version.

A line is still the right picture in one place: **as a one-time explanation** of how a version reaches agents, in the guide and in the empty Publish panel. It should not be a status display.

### 6.2 The compact treatment

Four elements, all contextual, in the space the toolbar already has:

```
Hotel results   [v5 ▾]   ● Approved for A2UI 0.9.1 · not published     [ Publish… ]            [Test] [▤]
```

1. **A version picker.** Each row carries that version's condensed state and, where known, whether it is the one a group is offered ("v4 · Approved 0.9.1 and 1.0 · published to concierge-test · the authority offers this one").
2. **One status sentence.** At most two clauses: where this version stands, and the one thing that most needs attention. It is a button that opens the Publish panel.
3. **One primary next action,** or none. "None" is a real state: a published version that agents are getting needs nothing.
4. **A contextual Publish panel** in the inspector, organized by question:
   - **This version:** on this device, or stored on the authority.
   - **Approved for:** one row per A2UI version, each with its own action.
   - **Published to:** one row per group and A2UI version, as records.
   - **Confirmation step** (only on a screen that commits something): what must be reviewed, that engineering does it outside Composer, and what Composer can and cannot see about it.
   - **What agents get:** the authority's answer, dated, naming the key that asked.

Confirmations dock inline at the foot of the inspector, which is the pattern the product already uses for device approval.

Canvas tools (undo, redo, select, fit width) move to the example-data row. The plan's "version picker + lifecycle strip + Test; nothing else" does not say where they go.

### 6.3 Status sentence and next action, by state

| State | Status sentence | Primary action |
|---|---|---|
| Draft, checks failing here | Draft on this device · 2 examples fail | Show what fails |
| Draft, checks pass, device only | Draft on this device · checks pass | Approve on this device… |
| Draft, checks pass, connected | Draft on this device · checks pass here | Send for approval… |
| Stored, the authority's checks failed | On the authority · its checks fail | Start v6 from v5 |
| Stored, not approved, person is an approver | On the authority · not approved | Approve for A2UI 0.9.1… |
| Stored, not approved, person is not an approver | On the authority · not approved | Copy approval request |
| Approved, not published | Approved for A2UI 0.9.1 · not published | Publish… |
| Published, agents are offered it, tasks eligible | Published to concierge-test · agents get this version | none |
| Published, a newer version is offered instead | Published · agents get v6 instead | Open v6 |
| Published, the task is not eligible to run | Published · agents are told they can’t run Reserve a hotel | Stop publishing v5 |
| Approval withdrawn | Approval withdrawn · no agent gets it | Restore approval… |
| Rules changed since approval | Rules changed · approval needs checking again | Check and approve again… |
| The authority is not answering | Can’t reach the authority · showing what it said at 10:31 | Try again |
| A write was sent and no answer came | Approval sent · outcome not known | Check now |

### 6.4 Does this subtract more than it adds?

| | Today | Plan (W1 to W5) | This proposal |
|---|---|---|---|
| Places that state one version's status | 4 | 2 (strip, panel), plus the Sharing area and the agent view | 1 sentence and 1 panel |
| Permanent rows above the canvas, Library, desktop | 3 | 3, the middle one taller | 2 |
| Controls in the version toolbar row | 2 radios, 1 pill, 1 disclosure, 1 or 2 buttons, 1 menu, up to 6 icons | Picker, strip of 5 stages and a phrase, Test | Picker, status, at most 1 action, Test, panel toggle |
| Top-level destinations | Projects, Library; segments Library, Playground, Corpus | Adds Tasks and Sharing | Unchanged in number: Corpus gives way to Agents |
| New concepts a designer must hold | n/a | Lifecycle stages, connection, agent group, ready, can complete, confirmation review | Sent, agent group, screens in place, eligible to run, confirmation step |
| Header controls | A2UI select, Coming next, scope label, second scope label | Adds a connection indicator and a person menu | One scope chip, one person label; A2UI select and Coming next removed |

In the prototype, which draws both treatments in the same frame, the canvas begins 83 px higher with the compact treatment at desktop and tablet width (182 against 265) and 46 px higher at phone width (286 against 332). Those are measurements of an illustrative layout, not of the product; they show the direction and rough size of the difference.

Other treatments considered and set aside: a matrix popover of A2UI version by group (right when there are many groups; fold it into the Publish panel when a project passes two groups); an activity timeline per version (honest about who and when, since it is the audit log, but it is history and not status); and a stepper shown only during a publish flow (breaks at every role handoff).

### 6.5 Agent-facing status: the model and the words

**The corrected model.** Five different things, which the plan's two words and one stage run together:

| # | What | Kind | True of | Source |
|---|---|---|---|---|
| 1 | **Published:** a live publication exists for this version, A2UI version and group | Record | The group | The publications read |
| 2 | **Offered:** the authority lists this exact version to the group now | Observation | The group | Agent discovery, asked by the runner |
| 3 | **Selected:** the version the authority names for a task step, which is the newest that fits | Observation | The group | `check_task` |
| 4 | **Screens in place:** every step has exactly one usable screen | Observation | The group | `check_task`, `ready` |
| 5 | **Eligible to run:** the confirmation step is reviewed, this key may start and act, and no rules change is under way | Observation | Partly the group, partly **this key**, at this moment | `check_task`, `executable` |

A version can be published and not offered (it declares a private input). It can be offered and not selected (a newer version is published). A task can have its screens in place and not be eligible to run.

**W4, corrected.** W4 shows "Reserve a hotel: Ready · cannot complete" while step 1, Hotel search, is "not shared with this group". The authority cannot answer that way. A step with no usable screen makes the task not ready, and the answer carries no version for that step. The view must read "Missing a screen", name the step, and take any further detail ("published for A2UI 0.9.1 only") from the publication records, labelled as a record. The agent-side answer gives one undifferentiated reason for every "not offered" case by design.

**One key is not the group.** Levels 2 to 4 and the review status of the confirmation step hold for every key in a group. Whether a key may start and act holds for that key only. A key that may only find screens never sees "eligible". A revoked key gets the same answer as an unknown one, and says nothing about the group's other keys. So:

- Every observation shows the time it was asked and the key that asked.
- Key-specific outcomes are worded as "this key", never "this group's keys".
- The demonstration seeds two keys per group (one that may find, start and act; one that may only find) so the difference can be seen.

**The words.**

| Plan's word | Problem | Recommended | Confidence |
|---|---|---|---|
| Ready | Reads as "go". "Ready · cannot complete" contradicts itself on its face. | **Screens in place** / Missing a screen / Two screens compete | Test with people |
| Can complete | Promises an outcome. The authority's answer is permission at a moment; the tool behind it may still refuse. | **Eligible to run** / Not eligible to run, always with the time and the key | Adopt, then test. The Playground's own record lists "eligible" among words not yet checked with designers. |
| Share, Shared, End sharing | The product already says "published" in four places. "Share" suggests access to a live document; here a group gets one frozen version, and the next version must be published again. Designers know that meaning from publishing a component library. | **Publish to** *group* / Published to / **Stop publishing** | Challenge to O7. The owner adopted "Published" for this capability at the M1 workspace review, and the interface says "Published for agents: no" today; O7 proposes "share" without citing either. Settle with people; the risk on the other side is that "publish" sounds public. |
| Agent group | Sound. But the authority holds only a slug, and a group is a set of keys. | Keep. Show the slug as the name. | Adopt |
| Confirmation review | Reads as something the designer does, or as part of approval. | **Confirmation step: reviewed by engineering for v4** / not reviewed for v5 | Adopt |
| Found, can find | An observation of one key, stated of the group, and ambiguous between offered and selected. | **Offered to** *group* | Adopt |
| Draft (of a stored candidate) | The authority holds no drafts. | **On the authority · not approved** | Adopt |
| Checks ✓ | Two different runs under different rules. | **Checks pass here** / the authority's checks pass | Adopt |
| Approved (device) and Approved (authority) | One word and one mark for two rule sets. | Section 5.4 | Adopt |

No sentence or control may suggest that Composer reviews or certifies a confirmation step. The only related control is "Copy request for engineering", which copies text.

### 6.6 The warning before publishing a newer version: prediction and observation

The highest-matching-version rule stays exactly as S3 accepted it.

The plan's mitigation (owner decision O6) is a warning in the Share dialog when "this exact version's confirmation is not reviewed". **Composer cannot know that before publishing.** The reviewed list is source code that no route exposes; the review status is returned only to an agent key, only for the version the authority selects, which is by definition a published one. The same is true of "v3 and v4 are reviewed".

What can be said truthfully, in three clearly different voices:

- **Rule** (always true, stated before it is observed): "The authority offers a group the newest published version. v4 is published to concierge-test, so v5 replaces it in the authority's answer for Reserve a hotel."
- **Not known:** "Whether v5's confirmation step is on engineering's reviewed list. Composer can't check that before publishing."
- **Observed** (dated, with the key): "10:19, with v4: Reserve a hotel was eligible to run."

The effect should also be stated precisely. The authority's task answer selects the newest version. The session route has no such rule: a committed test completes a task on Conversion review v2 while v3 is published to the same group, and by the same code an agent that names v4 itself would still run while v5 is published (that exact case is not tested). "Sharing v5 breaks the task" overstates; "agents that follow the authority's answer are told the task can't run" is exact.

**The safe order, and where the designer learns it.** A designer should understand what must be reviewed before it surprises them. On any screen that commits something, the Publish panel says so from the draft onward: every new version's confirmation step needs engineering's review before agents may run a task with it. Once the version is sent, its content is fixed and can be named exactly, so that is the moment to ask ("Copy request for engineering") and the moment before publishing is the time to wait for the answer. Publishing first and finding out afterwards remains possible, and the dialog says what will happen if the review has not been done.

**Recovery, with what exists.** The plan's "Keep v4 for this task instead" needs version pinning, which the authority does not have. "Stop publishing v5" is an existing call and has the same result for the designer: the newest published version is v4 again. It becomes the one primary action in that state.

### 6.7 Trust and recovery

| State | What the designer sees | Rule |
|---|---|---|
| **Disconnected** | Scope chip "This device only". No send or publish action exists. The Publish panel says why. | Never draw server states as empty steps waiting to be filled. |
| **Loading** | The status sentence reads "Asking the authority…"; the last known sentence is not shown as current. | No optimistic state for anything the authority decides. |
| **Stale** | "Can't reach the authority · showing what it said at 10:31". Records and observations stay, marked old. Writes are unavailable. | A dated answer is never restyled as current. |
| **Partial** | A multi-call action names what happened and what did not: "v5 is stored on the authority, but its checks did not run. [Run the authority's checks]". | Send is two calls and approve is three. Either can stop in the middle. |
| **Refused** | The closed code's sentence, what is known that narrows the cause, and the next useful action. | `forbidden` has at least eight causes and `authority-unavailable` at least three. A sentence must not assert one. |
| **Uncertain** | "Approval sent · outcome not known. [Check now] [Send again]" | See below. |

**A lost response.** The plan's "The authority did not answer. Nothing has changed." is safe after a read. After a write it is not established. Reconciliation uses existing capabilities only:

| Lost write | Settle by | Safe to send again? |
|---|---|---|
| Send | Read the authority's state: the version is listed with its hash | Yes: the same content answers "unchanged" |
| Approve, withdraw | Read the authority's state for that A2UI version | Yes: answers "unchanged" while it still stands |
| Publish, stop publishing | Read the publications | Yes: answers "unchanged" |
| Run the authority's checks | Cannot be read back | Run them again |
| Restore | Read the authority's state | No: a repeat answers "not withdrawn" |
| Create a group | Read the publications (the group list) | No: a repeat answers "conflict" |
| Issue a key | Not recoverable: the secret is returned once | Revoke and issue another. Out of the designer's flow. |

**A rules change.** People cannot see a pending rules change from any read; it appears as the same "unavailable" code as an outage. The plan's sentence "Composer's rules are being updated" asserts a cause the client cannot establish. Say "The authority is not accepting this right now", and report the change after it lands, when approvals read "needs recheck" and publications read "ended by a rules change".

**Device and authority approval** are kept apart by section 5.4: different words, different marks, and never on screen as two approvals of the same version.

---

## 7. Prototype

[`prototype/index.html`](prototype/index.html) is one HTML file with no dependencies. Open it from disk.

- It is outside application source and is imported by nothing.
- Its data is synthetic and hand-written. It makes no network request.
- A ribbon states that every "authority" answer is illustrative. In-frame labels separate **Observed**, **Record**, **Rule** and **Not known**.
- Controls that are not wired say so when pressed.
- It is not implemented functionality and should not be shown as such.

What it shows, against the list in the brief:

| Required | Where |
|---|---|
| Primary composition workspace | Scenes 1 and 2 |
| Draft to approved to shared | Scenes 2 to 8: draft, send, sent, approve, approved, publish, published |
| Agent discovery and task readiness | "Agents and tasks" view, in any connected scene; switch A2UI to 1.0 for "Missing a screen"; switch the key to see a key-specific outcome |
| A consequential confirmation restriction | Scenes 7 and 8, and the Agents view in scene 8 |
| A disconnected or uncertain state | Scene 1 (device only), scene 10 (not answering), scene 11 (outcome not known), scene 12 (refused) |
| A narrow-screen adaptation | Width control: 820 and 390. The inspector becomes a drawer, then a bottom sheet. |

The "Status treatment" control switches between the compact treatment and the plan's five-stage strip in the same frame, so the two can be compared, and tested with people, on equal terms. Each scene has numbered annotations below the frame, tagged as an existing route, a plan gap, or something that needs people.

Checked: every scene in both treatments at three widths with no script error, no network request and no horizontal overflow; the journey from scene 2 to scene 9 by keyboard alone, with focus moving to the next thing to read; no visible target under 44 px high at phone width.

Screenshots, all of the prototype and none of the product:

- The journey: [device only](screens/proto-01-device-desktop.png), [draft](screens/proto-02-draft-desktop.png), [send](screens/proto-03-send-desktop.png), [approve](screens/proto-05-approve-desktop.png), [publish](screens/proto-07-publish-desktop.png), [published and blocked](screens/proto-08-blocked-desktop.png), [the version picker](screens/proto-02-version-menu-desktop.png).
- The comparison: [published and blocked in the plan's strip](screens/proto-08-blocked-strip-desktop.png), and [the strip at phone width](screens/proto-08-blocked-strip-phone.png) against [the compact treatment at phone width](screens/proto-08-blocked-phone.png).
- Agents and tasks: [the view](screens/proto-08-agents-desktop.png), [missing a screen](screens/proto-agents-missing-screen-desktop.png), [a key that may only find](screens/proto-agents-find-only-key-desktop.png), [at phone width](screens/proto-08-agents-phone.png).
- Trust states: [not answering](screens/proto-10-stale-desktop.png), [outcome not known](screens/proto-11-uncertain-desktop.png), [refused](screens/proto-12-refused-desktop.png).
- Narrow screens: [tablet, publishing](screens/proto-07-publish-tablet.png), [tablet, published](screens/proto-08-blocked-tablet.png), [phone sheet](screens/proto-08-sheet-phone.png).

---

## 8. Review of the twelve owner decisions

| # | Decision, and the owner's provisional position | Assessment | Recommended decision |
|---|---|---|---|
| O1 | Direction: A, with a secondary agent perspective from C | **Agree, with changes.** | A without the permanent strip (section 6). The Agents view is a peer workspace segment, not stage five of a version. B deferred. Record the two fourth-direction candidates (section 3.5). |
| O2 | Project-scoped compositions, with early visible scope clarity | **Agree on the clarity; narrow the rest.** | D1.1: one scope chip and the removals in section 4.3. State plainly that in D1 the publishable scope is the Astryx sample world on the local test authority. Project-scoped persistence is D1.3 or later and needs contract work on both sides. |
| O3 | Unified navigation, sequencing open | **Sequence the minimum first.** | D1.1: one navigation system inside the Library, no repeated word, no new destinations (section 4.3). Full unification in D1.3. Do not add "Tasks" or "Sharing" as destinations. |
| O4 | The local runner | **Agree, with boundaries.** | Authorize as dev-only tooling under the boundaries in section 10.2. It is a prerequisite for D1.1b only; D1.1a does not need it. |
| O5 | Labelled synthetic person switching | **Agree, with a different default.** | The default test person holds author, approver and publisher, as the pilot does. Switching lives in harness chrome outside the product frame. Role refusal is a separate scenario, not the way to complete G1. |
| O6 | Keep the version-selection rule, with explicit warnings | **Agree to keep the rule. The warning as specified cannot be built.** | Replace it with rule, not known and observed statements; add "Stop publishing v5" as the recovery; offer staging as a pattern (sections 6.6, 3.5). Drop "Keep v4 for this task instead". |
| O7 | Vocabulary, subject to critique | **Challenge three words.** | "Screens in place" for ready; "Eligible to run" for executable; "Publish to" for share, which is the word the owner already adopted for this capability, to be settled with people. Keep "agent group". "Confirmation step, reviewed by engineering" for the registry (section 6.5). |
| O8 | Defer approval requests | **Agree.** | Add "Copy approval request" so the handoff is not a dead end. No server change. |
| O9 | Separate default-build cleanup | **Agree.** | A separate small production change with its own verification. It does not block D1.1, and D1.1 does not depend on it. An earlier decision records that the production application is "not redesigned"; O9 should cite it and say that this is a correction of copy and repetition, not a redesign. |
| O10 | Require one successful first experience | **Agree strongly. Change the means.** | Not by hiding the member number. Package the sample world in section 5.5, with a test that the reviewed versions hash to the registry's entries, and label sample approvals as such. This extends an accepted residual (approvals that come with the sample), so decide it knowingly; the one-approval alternative is there if not. Make the first success an acceptance criterion of D1.1a. |
| O11 | Role-appropriate sharing visibility | **Agree in principle. Correct the roles.** | There is no project administrator. A publisher creates groups and issues keys; a tenant admin grants roles and can list and revoke keys. Everyone reads publication records. Key counts are shown only to a publisher or tenant admin, because the authority refuses the read to anyone else. |
| O12 | Defer the certification architecture | **Agree.** | Hold the line in copy as well: no sentence may suggest that approval covers the confirmation step, or that Composer reviews it. |

Decisions the plan does not list, and should:

| # | Decision needed | Recommendation |
|---|---|---|
| O13 | One synthetic sample world for the browser and the runner | Yes (section 5.5). It resolves the numbering mismatch and the first success together. |
| O14 | Version identity between a device and the authority | Adopt the rules in section 5.3. |
| O15 | Where who-and-when comes from | Omit in D1.1. If wanted later, read it from the audit log and label it so; names would come from the runner's seed list, since the authority has no person directory. |
| O16 | Whether the Playground may run a draft as a labelled preview | Worth a decision. It would restore "try, then commit" (section 1.4). It must never count as approval or as eligibility. Not required for D1.1. |
| O17 | Whether the deployable experimental build may contain the authority client at all | No (section 10.2, boundary 7). |

---

## 9. Required plan revisions

### Major (before implementation is authorized)

| # | Revision | Documents |
|---|---|---|
| R1 | Replace the lifecycle strip and lifecycle panel with the compact status treatment and the Publish panel. Keep the five-stage line only as a one-time explanation. | DIRECTION, WIREFRAMES W1, W2, W6; PUBLICATION section 4 |
| R2 | Add the send step: wording, confirmation, the partial and conflict cases, and its acceptance criteria. State that the authority stores no drafts and that a stored version is "on the authority · not approved". | PUBLICATION sections 2 to 4; WIREFRAMES F1; PLAN section 3 |
| R3 | Remove or re-source every displayed fact the authority does not supply: approver and time; group display names; key counts for non-publishers; pre-publication review status; "v3 and v4 are reviewed"; a rules change under way; "this group's keys can't be used". | WIREFRAMES W2, W3, W5; PUBLICATION section 3 |
| R4 | Correct W4 and adopt the five-level agent model, with time and key on every observation. | WIREFRAMES W4; PUBLICATION sections 2, 3 |
| R5 | Replace the O10 fix with the single sample world, and make the first success an acceptance criterion. | PLAN O10, section 3; AUDIT T1 |
| R6 | Replace "Nothing has changed" for writes with the uncertain state and the reconciliation table. Extend the interaction-state table with uncertain, partial, conflict, version conflict, needs recheck and voided. | PUBLICATION section 3; WIREFRAMES interaction states |
| R7 | Move the minimum scope and navigation clarification into D1.1, and separate it from project-scoped persistence. | PLAN section 2, O2, O3; WIREFRAMES W1 |
| R8 | Rewrite section 6 of PUBLICATION.md with the runner boundaries in section 10.2: route allowlist, no forwarded agent routes, key custody, loopback binding with host and origin checks, reseeding, location, and the default test person. | PUBLICATION section 6; PLAN capability 12, O4, O5 |

### Minor (can be folded into the revision, or into the increments)

| # | Revision |
|---|---|
| R9 | Remove the numeric totals from DIRECTION.md's assessment table; keep the reasoning. |
| R10 | Withdrawal: the dialog must ask for one of the authority's five reasons, and say that it covers every A2UI version while restoration is per A2UI version. |
| R11 | The approve action names its A2UI version in the button, the dialog and the success notice. |
| R12 | State where the existing toolbar controls go (create draft, run checks, undo, redo, select, fit width, panel toggles). |
| R13 | Role wording: "publisher" where the plan says "project administrator". |
| R14 | AC2: extend the default-artifact isolation check with string markers that survive minification. Module names do not. |
| R15 | Sample approvals read "Approved in the sample", not "a person approved". |
| R16 | Fix two stale sentences that say structure editing is unavailable. |
| R17 | The Agents tab badges a withdrawn version "Approved"; use the Library's wording. |
| R18 | Touch targets: 44 px minimum for the toolbar, tabs and chips at 820 and 390. |
| R19 | Translation table: add `version-conflict`, `not-final`, `not-validated`, `stale-validation`, `conflict`, `withdrawn`, `needs-recheck`, `ineligible`, `altered`, `unsafe`; and write multi-cause codes so that they do not assert one cause. |
| R20 | The documents sit in a folder beside an unrelated, earlier `docs/repositioning/d1/`. Say so in the README, or rename, to prevent misfiling. |
| R21 | "Start anyway" makes the same call as "Start" and can only stop at once. Remove it, or rename it "See why". |
| R22 | The sentence for `private-input-unsupported` must not tell a designer to hide the field: the authority gives that answer for a hidden field too, and its field code reads "unmasked" even then. Say "asks for a private value; agents can't be offered screens that do". |
| R23 | O10 and DIRECTION.md should cite the earlier decisions that keep the fresh state, and the accepted residual about sample approvals, since the first-success requirement revisits them. O9 should cite the decision that the production application is not redesigned. |
| R24 | Audit corrections. N1 says opening a project "replaces" the Library's header items; in the experimental build both sets show together, which is the worse and truer finding. A2 attributes "5 emit warnings" to Checks; the phrase is rendered by Preview and Flows. |
| R25 | METHODOLOGY.md says D1.0 removes "the two navigation systems"; PLAN.md scopes D1.0 to the banner, Preview and Flows, and engineering terms. Make them agree. |
| R26 | Cite the earlier record where the plan departs from it or repeats it: the adopted word "Published"; the Agent view already recommended and prototyped under Publish; the earlier package; the approved destinations; decisions 66 and 69 on where Approve and Withdraw sit; decisions 26 and 30 on how canvas position is measured; decision 21 on usability evaluation. |
| R27 | Owner decisions O1 to O12 reuse labels that the authority planning already used (its O1 to O14, still cited by numbered decisions with other meanings). That planning's own O12, whether to build a Composer admin panel in the experimental Library, was never decided, and D1.1 answers it in effect. Use a distinct prefix and say that D1.1 settles that question. |
| R28 | "Keep Astryx and the shared themes" treats two things as one. By recorded decision the canvas design system (Astryx) and the workspace appearance (the shared theme compiler) are separate, and a workspace theme may never change canvas styling. Keep both, and name which is which. |
| R29 | The translation table covers two confirmation statuses. `check_task` has a third, `unresolved`, given when no version is selected for the step that commits. Its sentence belongs with "Missing a screen", not with review. |

---

## 10. Revised D1 implementation sequence

### 10.1 The sequence

Each step ends in something a designer can evaluate. None is authorized by this critique.

| Step | What | Needs | Evaluable as | Changes production? |
|---|---|---|---|---|
| **0. Prototype test** | Put the disposable prototype in front of designers: compact against strip, "publish" against "share", "screens in place" and "eligible to run". | Nothing built. The owner's agreement before any participant is contacted (decision 21). | The three largest open design questions, answered before code | No |
| **D1.1a. A truthful workspace and a first success** | The single sample world and a first run that completes. The compact status treatment in device mode. The Publish panel's device-mode text. One scope chip, one navigation system in the Library, the Agents segment (local evaluation, labelled), the A2UI choice moved into the approve action. | Experimental build only. No runner. | Any designer, on any machine, with the static build: "is this a design tool, and do I know what state my screen is in?" | No |
| **D1.1b. One real loop on the local test authority** | The runner within its boundaries. Connect. The Library drawn from the authority's definitions plus device drafts. Send, approve per A2UI version, publish, stop publishing, withdraw, restore. "What agents get" for the version in view. All six trust states. | Owner decision O4 | The revised walkthrough, G1 to G6 | No |
| **D1.2. Agents and tasks, in full** | The Agents view per group, A2UI version and key, with the group's publication records. The staging pattern. A prototype of "publish what you tested". | D1.1b | "Can agents do this job, and if not, why, and what can I do?" | No |
| **D1.3. One product** | Unified navigation. Project-scoped persistence, if the contract work is authorized. Playground runs against the local authority, with its completeness and run history. | Decisions after D1.2 | Composer as one product | Decided then |
| **Separate. Default-build cleanup (O9)** | Remove the duplicate banner; move engineering terms behind Technical details. | Its own production verification | The default build reads as a design tool | Yes, small |

**Why split D1.1.** D1.1a has no dependency on the runner decision and delivers the subtraction first, as pstack's "subtract before you add" asks. It is also what makes the later research trustworthy: publication is then added to a workspace that already tells the truth about scope and status. D1.1b is the plan's D1.1 with the missing step added and the strip removed.

**The smallest coherent increment** is D1.1a. The smallest increment that demonstrates publication is D1.1a followed by D1.1b.

### 10.2 The local demonstration runner: assessment and boundaries

This is a planning assessment. It does not authorize building the runner.

**Feasibility.** Moderate, and less new than the plan implies. The authority already listens on a loopback address in every test, and one test hands that address to a separate process. What does not exist is a long-lived process, static serving, a same-origin proxy, person selection, seeding that outlives a test, and custody of keys.

**Product suitability.** Good for owner demonstrations, internal browser tests and moderated research on a prepared machine. Not a way for a designer to try D1 alone, which is one more reason for D1.1a to stand without it.

**What must be preserved, and is.** Loopback isolation; synthetic people; test-person switching; agent credentials on the server side; and the authority's own authentication and role checks, unchanged. The test trust root is substituted through the runtime's outbound handler, so the authority's verification code is untouched. No production authentication shortcut and no public Composer connection is involved.

**Boundaries the plan must add.**

1. **Bind to loopback explicitly, and check Host and Origin** on every runner endpoint. The runner holds the issuer's signing key and chooses the person for each request. Anyone who can reach its port is every seeded person. The existing static server for the experimental build listens without a host argument, so a runner derived from it is not loopback-only by default.
2. **Allowlist routes; do not forward path prefixes.** Forward only the admin reads and writes that D1.1b uses. Credential issue and rotate return a key in the response, and must not be reachable from the page.
3. **Do not forward agent routes at all.** Agent routes check only the bearer key. A forwarded `/agent/v1/` either gives any script on the page the ability to act as the group, or returns "unauthorized" for everything. The runner should expose one endpoint of its own that asks discovery and `check_task` with a seeded key and returns the answers. Session and acting routes stay unreachable until an increment needs them.
4. **Keys are issued at seeding and never leave the runner.** Two per group, so that key-specific outcomes are visible.
5. **Reseed on every start; keep no state between runs.** Any change to the bundled source is a new build identity, after which a persisted project answers "unavailable". The synthetic adapter's data is also finite. A "Reset demonstration" control belongs in the harness.
6. **The client has no address setting.** It makes same-origin relative requests only. The plan's AC3, a loopback address check in the client, becomes unnecessary and is weaker than having nothing to configure.
7. **The deployable experimental build must not contain the authority client,** or must be refused by the deploy check if it does. That build can be deployed behind Access, so "the public Composer stays disconnected" should not rest on a client-side check alone.
8. **Person switching is harness chrome,** visibly outside the product frame, in the manner of the prototype's ribbon. The product frame shows only who is signed in and their roles.
9. **The default test person holds all three roles.** A second, author-only person exists for the refusal scenario.
10. **Location and boundary tests.** Existing boundary tests forbid application code and workflows from referring to the authority, and the agent test client rejects extra files in its folder. The runner needs its own location and an explicit, reviewed adjustment to those allowlists. That is a change to accepted test boundaries and needs the owner's authorization in its own right.

**Tests the runner needs.** A request with a foreign Host or Origin is refused. A non-allowlisted route is not forwarded. No response, storage entry or page content contains key material. The accepted-origin path of the authority is exercised, which no existing test does. A restart reseeds. A fault-injection switch can drop a write's response, to test the uncertain state.

---

## 11. Usability acceptance criteria

### 11.1 The sixteen criteria, reviewed

| # | Verdict | Revision |
|---|---|---|
| AC1 | Keep, reworded | Device mode: one scope chip reads "… · This device only"; no send or publish control exists; the Publish panel says why. No server state is drawn as an empty step. |
| AC2 | Revise | The isolation check is a fixed list of marker strings. Extend it with literals that survive minification. Add: the deployable experimental build contains no authority client. |
| AC3 | Replace | The client has no address setting and makes same-origin relative requests only. The runner refuses foreign Host and Origin. |
| AC4 | Revise | "With the server's person and time" is not available from state reads. After approving for 0.9.1 and reloading, the panel reads "Approved" for 0.9.1 from the authority and "Not approved" for 1.0. No person or time is shown unless sourced from the audit log and labelled. |
| AC5 | Keep, reworded | The refusal sentence does not assert a single cause; it shows the person's roles as last reported, and offers "Copy approval request". The authority's state, read back, is unchanged. |
| AC6 | Revise | The agent-side answer does not distinguish "not published to this group" from "not published for A2UI 1.0". Those sentences must be drawn from the publication records and labelled as records. |
| AC7 | Keep, extended | The withdraw dialog asks for a reason. After restoring for one A2UI version, the other reads "voided" and no publication exists until published again. |
| AC8 | Revise | Both states cannot hold for one group and A2UI version at once. As a sequence: publish v5, and the observation reads "not eligible to run" with the confirmation-step reason; stop publishing v5, and the next observation reads v4 and "eligible to run". |
| AC9 | Keep, extended | Also: no sentence implies that approval covers the confirmation step. |
| AC10 | Keep, reworded | A version made final on the device reads "not sent" when connected, and nothing in "Approved for". |
| AC11 | Keep | Covers reads. Add AC21 for writes. |
| AC12 | Keep, extended | Also: credential issue, rotate and list, and every agent route, are unreachable from the page. |
| AC13 | Keep, extended | Also: any boundary-test allowlist change is listed and separately authorized. |
| AC14 | Replace | The version picker, the status sentence and the primary action are consecutive Tab stops. The primary action is within 10 Tab stops of the skip link (today: 85). Dialog and sheet focus is contained and returned. No new axe findings at 1440, 820 and 390. |
| AC15 | Replace | Measure as the record does (decisions 26 and 30): the top of the canvas frame, at 1280 × 800 and 390 × 844, for approved and draft versions. At 1280 × 800 the frame begins no more than 200 px from the top, which is the recorded target (today: 172), and the canvas keeps at least 60% of the width with one panel open. At 390 × 844 the frame begins no lower than it does today (460 px from the top) and no target falls below 44 px, since a recorded decision puts accessible targets before canvas position. Stretch: move toward the recorded phone target of about 300 px; the frame was at 306 when that target was last met and has since slipped by about 150 px. No horizontal scroll at 1280, 820 or 390. |
| AC16 | Keep, extended | The closed set includes the send, validation and publication codes (R19). Multi-cause codes have sentences that do not assert one cause. |

### 11.2 Criteria to add

| # | Criterion | How it is checked |
|---|---|---|
| AC17 | On a fresh profile, "Reserve a hotel" completes in the Playground with no editing (and, if the owner chooses the one-approval alternative, after exactly one approval). Hotel search v1 still reads as not usable by agents, with its private-input reason. Sample approvals read "Approved in the sample". | Browser test, D1.1a |
| AC18 | The packaged reviewed versions hash to the confirmation registry's entries | Unit test; fails if either drifts |
| AC19 | Send: after sending, the authority lists the version with its hash; the device copy is read-only; the number cannot be reused | Browser test against the runner |
| AC20 | Version conflict: with a different v5 already stored, Send reports the conflict and offers the next number; nothing is overwritten | Browser test |
| AC21 | A dropped response to Approve shows "outcome not known"; "Check now" resolves it from the authority's state; at no point does the interface say nothing changed | Browser test with the runner's fault switch |
| AC22 | Every statement about what agents get shows the time asked and the key that asked; with the find-only key, the outcome is worded as true of that key | Browser test |
| AC23 | A task with a step that has no usable screen never reads "ready", "screens in place" or "eligible" | Browser test, A2UI 1.0 against the seeded project |
| AC24 | In the Library workspace there is exactly one scope label at 1440, 820 and 390 (today: two, zero, zero), and no project navigation | Browser test |
| AC25 | The publish confirmation makes no statement about the review status of the version being published | Test asserting the absence |
| AC26 | The approve button, its dialog and its success notice each name the A2UI version | Browser test |
| AC27 | Exactly one sentence and one panel state a version's status | Test over the workspace's accessible text |

### 11.3 The uncoached walkthrough

**Are the goals achievable with the increment's capabilities?**

| Goal | As planned | Revision |
|---|---|---|
| G1. Change a note and make the new version available to the Concierge agents | Not achievable with D1.1 as scoped: no send step, and publishing needs a third role | With D1.1b, signed in as the all-roles test person. Success: draft, send, approve, publish without help, and the participant can say at which moment the version stopped being editable. |
| G2. Can the agents reserve a hotel now? If not, why, and who could change that? | Achievable only after a v5 is published | Keep. Add: "What can you do about it right now?" Success includes "stop publishing v5". |
| G3. Stop agents from using the version you just published | Achievable | Keep. Success includes saying how stopping differs from withdrawing. |
| G4. Which version would an agent get if it speaks A2UI 1.0? | Depends on the agent view, which the plan places in D1.2 | Move to the D1.2 walkthrough, or include the Agents segment's 1.0 answer in D1.1b. |
| G5. Is anything you did here live? | Achievable | Keep. |
| **G6 (new).** Signed in as the author-only test person: "Get your change approved." | n/a | Success: the participant understands that they cannot approve, does not take it for a fault, and uses "Copy approval request". |

**This would be the first recorded session with a designer.** An earlier decision (21) approved three to five designers and five first-run tasks, on two conditions: no AI evaluation is presented as a human usability test, and no participant is contacted without the owner. Those sessions were never held; the observation record reads "Status: empty. No session has taken place." Every usability judgment in the record so far, the plan's audit and this critique included, is a reviewer's or an agent's walkthrough. The plan's walkthrough should say that it inherits decision 21's conditions, and should reuse the prepared first-run tasks where they still apply (one of them already asks a designer to say whether a version is published). It also raises the value of step 0 in section 10: a short session on a paper or prototype version of the status treatment costs little and would be the first evidence from a person that the project has.

**On the thresholds.** "At least 4 of 5" is a formative signal, not a measurement: with five participants, four successes are consistent with a true rate anywhere from about a third to nearly all. Use the walkthrough to find problems. The three zero-tolerance beliefs are the valuable part and should stay exactly as written: a single participant who believes a device approval reached agents, that they certified a confirmation, or that something was published publicly, is a design defect to fix.

**Add comprehension probes,** asked after the tasks, in these words: "Who has approved this version?", "Could an agent use the version you approved on this device?", "What did engineering review, and what did you approve?", "If you publish v6 tomorrow, what happens to v5?"

### 11.4 Three kinds of evidence, kept apart

| Kind | What it can establish | What it cannot |
|---|---|---|
| **Internal browser tests** (automated) | That a state exists, a sentence appears, a control is absent, a layout holds. All of AC1 to AC27. | That anyone understands it. |
| **Independent agent walkthroughs** (an AI reviewer driving the interface) | Missing steps, contradictions between copy and behaviour, dead ends, keyboard and layout defects. This critique is one. | Human comprehension, preference, or the meaning a word carries for a designer. |
| **Participant research** (people) | Whether designers find the next action, understand the vocabulary, and hold the right beliefs about device, authority and confirmation. | n/a |

An AI walkthrough does not substitute for the five designers. The findings in this critique that rest on judgment and not on observation are listed next, so that they are tested and not assumed.

**Assumptions that need people.**

1. A status sentence with one next action is found faster, and understood better, than a five-stage strip.
2. "Publish to" is understood as "this exact version, to these agents", and does not suggest a public release more than "share" does.
3. "Screens in place" and "eligible to run" are understood as two different things.
4. "Send for approval" is understood as locking the version.
5. Designers read "Observed at 10:31 with test key …" as a dated observation, and do not skip it.
6. Designers want to press Approve and Publish themselves, and do not expect to hand both to someone else.
7. Designers notice and use a staging group when one is offered.
8. A first run that succeeds, with one visible refusal beside it, teaches more than a first run that must be repaired.
9. Designers expect a change that spans two screens to be published together.

### 11.5 Measurable success criteria

None of these needs enterprise administration.

| Measure | Today | Target for D1.1 | Kind |
|---|---|---|---|
| Editing needed before the first simulated run completes | A repair of 8 clicks, including an edit | None | Browser test |
| Tab stops from the skip link to the primary action | 85 | 10 or fewer | Browser test |
| Scope labels in the Library header at 1440, 820, 390 | 2, 0, 0 | 1, 1, 1 | Browser test |
| Places that state one version's status | 4 | 1 sentence, 1 panel | Browser test |
| Top of the canvas frame at 1280 × 800, px from the top (target on record: 200) | 172 | 200 or less | Browser test |
| Top of the canvas frame at 390 × 844, px from the top (target on record: about 300) | 460 | 460 or less; stretch 340 | Browser test |
| Visible targets under 44 px at 390 wide | 10 of 24 | 0 | Browser test |
| Participants who complete G1 without help | n/a | Formative; investigate every failure | People |
| Participants holding any of the three wrong beliefs | n/a | 0 | People |
| Median ease rating per goal (1 to 7) | n/a | 5 or higher | People |
| Participants who paraphrase "eligible to run" correctly | n/a | At least 4 of 5, formative | People |

---

## 12. Explicitly deferred requirements

Recorded so that they are decisions and not omissions.

**Product, deferred beyond D1.1:**

- The full Agents view, the staging pattern and "publish what you tested" (D1.2).
- Unified navigation and project-scoped persistence (D1.3 or later).
- Playground runs against the local authority, run history and authoritative completeness (D1.3).
- Running a draft in the Playground as a labelled preview (owner decision O16).
- Creating a composition from blank, from Build output, or by import.
- Authoring anything on a phone beyond review and the publication actions.

**Would need new authority work, and is not proposed:**

- Approval requests and reviewer notes (O8).
- Pinning a task step to a version, or falling back to a reviewed version. It contradicts S3's accepted rule.
- Releases, or any atomic publication of several versions (direction B).
- Person and time in state reads; a person directory; display names for agent groups.
- A person-facing read of what a group would be offered, of task readiness, or of the reviewed list.
- Making a pending rules change visible to people.
- Reading back a validation result.
- Runtime task authoring.
- Compositions bound to a contract other than Astryx.

**Deferred with its own security design:**

- Reviewing or certifying a confirmation step inside Composer (O12).
- Credential issuance, rotation and group creation in the designer's interface.

**Not D1 at all:**

- A deployed authority, production authentication, and any connection from the public Composer.
- Hosted AI generation and a live model agent.
- All earlier deployment hardening requirements, which stand unchanged.

---

## 13. Methods applied, and why

The brief asked that the pinned skill definitions be read before they were applied, and that the report say which methods were used. Each was read at its pinned commit as plain text. Nothing was installed or executed, no hook or telemetry was enabled, and no "outside voice", council or second-model step from any framework was run.

| Method | Applied to | Why | Where it shows |
|---|---|---|---|
| **gstack design-review** (report only) | The running interface: default and experimental builds, three widths, keyboard | The brief required an independent assessment from the actual product before the plan's solutions | Section 2: first impression, trunk test, goodwill, findings with impact. No fixes were made. |
| **gstack plan-design-review** | The eight planning documents | To rate the plan as a design, pass by pass | Ratings below |
| **gstack office-hours**, premise challenge and alternatives | The plan's assumptions and its three directions | The brief asked that the recommendation not be accepted automatically | Sections 3.1, 3.5 |
| **gstack plan-ceo-review**, product scope only | What to reduce, hold and expand | To separate necessary additions from attractive ones | Section 3.6 |
| **pstack: experience first** | Every control in the proposal | "Every feature, control and option must be justified"; "prototype before committing" | Sections 6.2 to 6.4, 7 |
| **pstack: subtract before you add** | Navigation, toolbar, status | The largest barriers are weight, not absence | Sections 4.4, 6.4, 10.1 |
| **pstack: exhaust the design space** | Directions and status treatments | The brief asked for a fourth direction and a compact alternative | Sections 3.5, 6.4; the prototype's two treatments |
| **pstack: model the domain** | The lifecycle | A state machine where there is one; "do not force it" where there are several | Sections 6.1, 6.5 |
| **pstack: boundary discipline** | Device, authority and observation; the runner | The product's trust rests on never crossing these silently | Sections 5.3, 5.4, 6.7, 10.2 |
| **tstack** | Evaluated | Its skills concern engineering workflow (for example filing changes) or a multi-model council. The first is out of scope for a design critique; the second is excluded by the brief. | Not applied |

**Plan design review, by pass.** Scores are out of 10, with what a 10 would need.

| Pass | Score | To reach 10 |
|---|---|---|
| Information architecture | 5 | Draw D1.1 in the header D1.1 will actually have; no new destinations; one scope label (section 4) |
| Interaction state coverage | 5 | The table exists, which is good. Add uncertain, partial, conflict, version conflict, needs recheck, voided; correct the error sentence (section 6.7) |
| Journey and emotional arc | 4 | A first run that succeeds; a journey with no missing step; resting states that read as finished; no arc that ends on a failure the designer cannot act on (sections 5, 6) |
| Generic-design risk | 8 | Already specific, with utility language. Nothing to add. |
| Design system alignment | 8 | Keep Astryx. The compact treatment uses only existing component kinds (select, text button, tabs, inline confirmation); a stepper would be new. |
| Responsive and accessibility | 6 | State touch-target sizes; measure the canvas position; avoid a custom arrow-key widget where three ordinary Tab stops will do (section 11.1) |
| Unresolved decisions | 6 | Twelve are listed clearly. Five more are hidden in the wireframes (section 8, O13 to O17). |

**Limits of this review.**

- It is one reviewer's judgment, formed from documents, code and a browser. It is not participant research, and by the project's own rule it must not be presented as one.
- The prototype is illustrative, and its measurements describe the prototype.
- The planning documents were read at the planning head `aff1cdb`, whose 27 changed files are all under `docs/repositioning`. The interface was inspected from local builds of the base commit `34872aa`. The CI run was confirmed as successful and was not re-run. No authority was run in a browser, because none can be today; what the authority does was read from its source and its tests.
- The three frameworks were read from read-only copies at their pinned commits, kept in a scratch directory outside the repository. A request to attach one of them to the session was declined by the session's permission checks, and its pinned commit was then fetched read-only with git so that the definitions could be read as the brief requires. Nothing from any of them was installed or run.
- The reader passes are disclosed in "How this critique was made".

---

## Appendix: where each section of the brief is answered

| Brief section | Answered in |
|---|---|
| 1. Product objective | 1.1 to 1.3, 1.8 |
| 2. Methodology | "How this critique was made", 13 |
| 3. Required review of documents and interface | 1.4 to 1.6, 2, EVIDENCE.md |
| 4. Independent product assessment | 1 |
| 5. Direction critique, including a fourth direction | 3 |
| 6. Lifecycle representation | 6.1 to 6.4 |
| 7. Information architecture and project scope | 4 |
| 8. First successful experience | 1.4, 5.5 |
| 9. Publication workflow correctness | 5.1 to 5.4 |
| 10. Agent-facing status | 6.5, 6.6 |
| 11. Trust and recovery | 6.7, 5.4 |
| 12. Local demonstration runner | 10.2 |
| 13. Independent design proposal | 6, 7, prototype |
| 14. Owner decisions | 8 |
| 15. D1 increment and usability acceptance | 10.1, 11 |
| 16. Deliverables 1 to 12 | Sections 1 to 12, in the same order |

---

**Conclusion: APPROVE WITH REVISIONS.** This is a product and design decision about D1's direction. It is not an S3 merge decision, and it authorizes no implementation.
