# D1 plan: capabilities, increments, acceptance and decisions

**Revised after the independent critique** (decisions 219 to 230; [REVISION.md](REVISION.md)). The version the critique reviewed is at `aff1cdb`. **Only D1.1a is authorized.** D1.1b, the local runner, any authority connection, D1.2, D1.3 and every later milestone are not.

**Later (D1.1b):** D1.1a was accepted and merged (`5bc4eff`). The owner's decision "Final D1.1a acceptance and D1.1b implementation authorization" then authorized D1.1b and its local runner (PD4), within the boundaries of [PUBLICATION.md](PUBLICATION.md) section 6, together with the one boundary-test allowlist change. The implementation, for independent review, is in [d11b/](d11b/README.md). It was not authorized for merge, authority deployment, or any connection from the public Composer. D1.2, D1.3 and every later milestone remain unauthorized.

**Later (D1.2):** D1.1b was accepted and merged at its accepted head `63c5874` as `3667e86`, and verified on `main` and in production ([d11b/ACCEPTANCE.md](d11b/ACCEPTANCE.md)). The owner's decision "Final D1.1b acceptance and bounded D1.2 implementation" then authorized a lean D1.2 (section 3.3), on the local test authority only. The implementation, for independent review, is in [d12/](d12/README.md). It is not authorized for merge. D1.3 and every later milestone remain unauthorized.

**Later (D1.3a):** D1.2 was accepted and merged at its accepted head `32489d9` as `c8039f6`, and verified on `main` and in production ([d12/ACCEPTANCE.md](d12/ACCEPTANCE.md)). The owner's decision "Final D1.2 acceptance and D1.3a creative workspace" then accepted the independent review's revised creative-authoring sequence and authorized one thin increment, D1.3a (section 3.4): one workspace, project-scoped device-local compositions, a new composition from scratch, and the promotion of a project's own accepted Build blocks. The authority-connected Playground, runner execution expansion and authoritative run history move out of the immediate D1.3 scope. D1.3a is not authorized for merge, and nothing after it is authorized.

## 1. Capability map

| # | Capability | Category | Notes |
|---|---|---|---|
| 1 | Compositions, versions, drafts, checks, examples, states, inputs, actions | **Existing** (experimental UI) | Library, inspector, Structure. Kept unchanged in D1.1a |
| 2 | Approval on this device, withdrawal, restoration | **Existing** (experimental UI) | Browser storage; labelled "on this device" |
| 3 | Local agent evaluation and simulated tasks | **Existing** (experimental UI) | Agents tab, Playground |
| 4 | Server candidates, validation, protocol-specific approval, withdrawal, restoration | **Existing** (authority API, local only) | `submit`, `validate`, `approve`, `withdraw`, `restore` |
| 5 | Audiences, publications, credentials, roles | **Existing** (authority API, local only) | `audience-create`, `publish`, `unpublish`, `publications`, `credential-*`, `grant-role` |
| 6 | Discovery, readiness, read-only MCP, completeness | **Existing** (authority API, local only) | S3 |
| 7 | Compact status: version picker, one status sentence, one primary action, Publish panel | **Experimental UI integration** | D1.1a in device mode; D1.1b adds the authority's rows. Replaces four overlapping status places |
| 8 | One scope label, one navigation system in the Library, the segments Compositions, Playground and Agents | **Experimental UI integration** | D1.1a. Not project-scoped persistence |
| 9 | One sample world shared with the authority's synthetic test definitions; a first run that succeeds | **Experimental UI integration** | D1.1a. No change to the authority, its registry or its tests' definitions |
| 10 | Send for approval, approve per A2UI version, publish, stop publishing, withdraw, restore, from the workspace | **Experimental UI integration** | D1.1b. A client for existing admin routes only |
| 11 | What agents get for the version in view; the Agents view per group, A2UI version and test key | **Experimental UI integration** | D1.1b (the version in view), D1.2 (per group, key and A2UI version; [d12/](d12/README.md)) |
| 12 | Translation of closed refusal, readiness and confirmation codes | **Experimental UI integration** | D1.1b. One table, exact matching, multi-cause codes worded as such |
| 13 | Local demonstration runner within the boundaries of PUBLICATION.md section 6 | **New: local tooling** | D1.1b, needs its own authorization. Dev-only, loopback-only, never deployed, a separate local-only artifact |
| 14 | Review requests, reviewer notes | **New: authority** | Not proposed. D1.1b offers "Copy approval request" (clipboard only) |
| 15 | Pinning a task step to a version, or fallback to a reviewed version | **New: authority** | Not proposed. Contradicts S3's accepted highest-matching-version rule |
| 16 | Project-scoped compositions and one product navigation | **Experimental UI integration** | D1.3a, device-local, for the two packaged design systems ([d13a/](d13a/README.md)). Server or exported compositions later |
| 17 | Run history for real runs (commitments, completeness) | **Experimental UI integration** later | Routes exist; moved out of the immediate D1.3 scope by the owner |
| 18 | Confirmation review inside Composer | **Future certification architecture** | PUBLICATION.md section 5. Not D1 |
| 19 | A deployed authority and its hardening | **Deployment hardening** | Decisions 149, 159, 162, 192, 195, 198, 209 and 214 stand. Not D1 |
| 20 | AI generation of drafts, a live model agent | **Live AI planning evaluation** | Hosted generation stays off in production. D1 depends on neither |

## 2. Increments, in order

Each ends in something a designer can evaluate.

| Step | What | Needs | Evaluable as | Changes production? |
|---|---|---|---|---|
| **0. Prototype test** (optional) | The critique's prototype with designers: compact status against the strip, "publish" wording, "screens in place" and "eligible to run" | The owner's permission before any participant is contacted (decision 21). **Not authorized** | The largest open wording and layout questions, before more code | No |
| **D1.1a. A truthful workspace and a first success** | Section 3.1 | **Authorized** (decision 230). Experimental build only; no runner, no authority | "Is this a design tool, and do I know what state my screen is in?", by anyone with the static build | No |
| **D1.1b. One real loop on the local test authority** | Section 3.2 | Separate authorization of the runner and of D1.1b (PD4). **Authorized** by the owner's "Final D1.1a acceptance and D1.1b implementation authorization"; accepted and merged as `3667e86` ([d11b/ACCEPTANCE.md](d11b/ACCEPTANCE.md)) | The walkthrough's goals G1 to G6 | No |
| **D1.2. Agents and tasks, lean** | Section 3.3: the Agents view per group, A2UI version and test key, with the group's publication records; task inspection; exact-version navigation; the staging pattern; "publish what you tested" as a UX concept only | D1.1b. **Authorized** by the owner's "Final D1.1b acceptance and bounded D1.2 implementation"; accepted and merged as `c8039f6` at its accepted head `32489d9` ([d12/ACCEPTANCE.md](d12/ACCEPTANCE.md)) | Part C of the walkthrough, goals C1 to C7: "Can these agents do this job? If not, what stops it, and which composition needs attention?" | No |
| **D1.3a. One workspace, compositions that belong to a project** | Section 3.4: Compositions as a project destination; project-scoped device-local compositions under the project's stable identity; a new composition from scratch; a project's own accepted Build blocks promoted into compositions | **Authorized** by the owner's "Final D1.2 acceptance and D1.3a creative workspace"; for independent review, not for merge ([d13a/](d13a/README.md)) | "Can I make my own screen in my own design system, and keep it?" | No |
| **D1.3, later steps** (revised sequence, none authorized) | Catalog expansion by composition archetype (shadcn's wireframe-only names, then Astryx in two tranches), planned in D1.3a; design-system repository integration once compositions belong to a project; composition portability as an additive export section, planned in D1.3a; live AI evaluation and pilot decisions last. The authority-connected Playground, runner execution expansion and run history are outside the immediate D1.3 scope | Each its own decision | Composer as a creative tool for a designer's own system | Decided then |
| **Separate. Default-build cleanup** (PD9) | Remove the duplicate example banner; merge Preview and Flows or label the difference; move engineering terms behind Technical details | Its own authorization and production verification. **Not authorized** | The default build reads as a design tool | Yes, small |

**Why D1.1 is split.** D1.1a depends on nothing that is not yet decided, subtracts before it adds, and makes later research trustworthy: publication is then added to a workspace that already tells the truth about scope and status. D1.1b is the original D1.1 with the missing send step added and the strip removed.

## 3. The increments

### 3.1 D1.1a: a truthful workspace and a first success (authorized)

In the experimental build only. Nothing reaches an authority, and nothing simulates one.

1. **Compact version and status treatment.** One version picker (each row with that version's condensed standing); one status sentence of at most two clauses, which opens the Publish panel; draft status and checks each said in their own clause (decision 27). Replaces the version radios, the checks pill, the "Not approved" disclosure and the overlapping inspector sentences.
2. **One contextual primary action**, or none, beside the status sentence at every panel state (decision 69), and within 10 Tab stops of the skip link. "None" is a real state.
3. **The Publish panel in device-only mode.** Sections: This version; Approval (on this device, per A2UI version); Publishing and agents. It says that publication needs a connected authority, offers no publication control and never simulates one. On a screen that commits something, it states the confirmation-step rule without claiming any review status. A one-time explanation of how a version reaches agents may appear in the panel's empty state; it is not status chrome.
4. **Unambiguous local and sample approval wording.** "Approved on this device" for a device approval, "Approved in the sample" for a packaged one. Never "a person approved" for a sample version, and never a bare "Approved" where its source matters.
5. **Minimal workspace scope clarification.** One scope label at 1440, 820 and 390 px: "Astryx sample · This device only". It does not pretend the Library is project-scoped.
6. **No duplicated navigation or banners inside the experimental Library.** The open project's navigation, chip, Export, the example banner and the "example opened" notice are not rendered in the Library workspace; they belong to the project workspace. Nothing else in the shell changes, and the default build is untouched.
7. **The segments Compositions, Playground and Agents.** "Agents" replaces the left panel's Agents tab, with its local evaluation clearly labelled as on this device. The count of segments is unchanged.
8. **Corpus moves into reference material**, reachable from the workspace's settings or technical material, with its content and capabilities unchanged.
9. **The A2UI version is explicit in approval.** The header's A2UI select leaves the header and becomes a preview control on the canvas; the approve button, its dialog and its success notice each name the A2UI version recorded. Both halves ship together.
10. **The reviewed synthetic sample world and a first run that succeeds** (decision 223):
    - **Added, "Approved in the sample":** Hotel search v2, which is Hotel search v1 without the member number (the authority's own test candidate), and Hotel results v3 and v4, the two definitions on the reviewed confirmation list, built exactly as the authority's test candidates build them.
    - **Kept exactly:** Hotel search v1 with its private member number, still visibly not usable by agents, with an accurate reason; Hotel results v1; the three estimate drafts, so that "Convert an estimate" stays the designer's own approval exercise.
    - **Not loaded in the browser's sample world:** the packaged Hotel results v2 draft. composer-core numbers a draft above every approved version, so a v2 draft cannot sit below the reviewed v3 and v4. It stays byte-identical in the pinned sidecar, and nothing the authority packages changes. A designer makes their own draft from the version on screen. (Corrected before merge: the first revision said it was kept, which the version rules do not allow.)
    - **The run:** on a fresh profile, "Reserve a hotel" runs to its simulated end with no editing and no approval. The simulated agent supplies the confirmation details the reviewed versions declare, derived on the device as the authority derives them on its side. A completed simulation says nothing about any authority.
    - **Hashes:** a test asserts that the packaged Hotel results v3 and v4 hash to the registry's exact entries, and fails if either drifts. Sample approvals carry no weight anywhere else: the authority never counts an approval that came with a sample.
    - **Collisions:** a version already on the device with the same composition and number as a sample version is kept, never overwritten, and the Library says so. So is a draft on the device that a sample version would leave numbered below an approved one: the draft is kept, that sample version is not loaded, and the Library says so.
11. **Stale copy and status corrections:** the two sentences that say structure editing is unavailable (R16); the Agents badge that calls a withdrawn version "Approved" (R17); "Start anyway", removed or renamed for what it does (R21); the private-input sentence, which must not teach hiding the field as the way to agents (R22); "Coming next" removed, its content moved into the Publish panel.
12. **Keyboard, accessibility and responsive work this workflow needs:** consecutive Tab stops for picker, status and action; dialogs that contain focus and return it; 44 px targets on narrow screens; no horizontal overflow; the canvas measured as the record measures it.

**Explicitly excluded from D1.1a:** the runner; any authority connection or client; Send for approval; server approval, publication, withdrawal or restoration; actual publication controls; any simulated server state; the Agents view per group and key; credentials and groups; review requests; step pinning; draft execution in the Playground; project-scoped persistence; any authority, registry, protocol, deployment or infrastructure change; the default-build cleanup.

**Design discipline** (decision 230). The critique's prototype is guidance, not source. Astryx renders the canvas; the shared theme compiler styles the workspace, independently of the canvas design system; no new workspace theme is hardcoded. Existing components, tokens and interaction patterns are used wherever they fit.

**After the independent review of D1.1a** ([d11a-review/](d11a-review/), ACCEPT WITH CONDITIONS): conditions C1 and C2 and the authorized copy refinements are corrected ([d11a/REMEDIATION.md](d11a/REMEDIATION.md)). Recorded for later D1 maintenance, not part of D1.1a: where the sample-collision notices appear and how they read; focus after withdrawal, after leaving the Corpus and after closing the phone sheet; both panels at 1440; the Playground listing every blocking version of a task at once (D1.2); "Compositions" naming three controls; "What changed" calling a text edit structural; a desktop entry to the guide, after the walkthrough's guide-use observation; and the content editor's separate "Apply" for element text (REMEDIATION.md, section 6).

### 3.2 D1.1b: one real loop on the local test authority (authorized; implemented for review)

**Authorized** by the owner's "Final D1.1a acceptance and D1.1b implementation authorization", after D1.1a was accepted and merged. The implementation, its acceptance matrix, negative controls, measurements and limitations are in [d11b/README.md](d11b/README.md). It awaits independent review and is not merged. The text below is the plan as it was recorded before that authorization.

Recorded so that D1.1a does not foreclose it. It needs the runner (PD4) under the boundaries in [PUBLICATION.md](PUBLICATION.md) section 6, and its own authorization.

- **Connect.** Same-origin relative requests to the runner only; no address setting in the client. The deployable experimental build contains no authority client (PD17).
- **The Library drawn from the authority's stored definitions, joined with drafts on the device**, under the identity rules of PD14.
- **Send for approval** (PD18): finalize on the device, then the authority's candidate and validation calls. It makes the exact version immutable and does not approve it.
- **Approve per A2UI version, publish to an agent group, stop publishing, withdraw (with a reason), restore**, as the default synthetic test person, who holds author, approver and publisher (PD5). "Copy approval request" for an author-only person.
- **What agents get for the version in view**, per the five-level model (PD19), each observation with its source, time and test key.
- **All six trust states** (PD20), with reconciliation from an authoritative read before any deliberate retry.

**Requirements from the independent review of D1.1a** (section 12; [d11a/REMEDIATION.md](d11a/REMEDIATION.md), section 7). They keep the runner's boundaries, the immutable submission workflow, the authoritative read-back, credential isolation, the confirmation restrictions and the device-versus-server distinction:

1. Send refuses a version that asks for a private value, masked or not, before anything is sent, with the sentence the Publish panel already uses.
2. "How a version reaches agents" gains the send step and stops saying that checks happen on the authority.
3. The status sentence gains the authority's real states; the device wording ("on this device", "in the sample") stays distinct, and a device approval never satisfies a server one.
4. The confirmation-review sentence shows the authority's actual answer.
5. Fixture-created approvals are not the only A2UI 1.0 state the suites see once an authority can hold one.

### 3.3 D1.2: agents and tasks, lean (authorized; implemented for review)

**Authorized** by the owner's "Final D1.1b acceptance and bounded D1.2 implementation", which narrowed the plan's D1.2. The implementation, its acceptance matrix, demonstrations, measurements and limitations are in [d12/README.md](d12/README.md); its design is in [d12/DESIGN.md](d12/DESIGN.md). It is not merged.

**Objective, as the owner set it:** "A designer can answer whether a particular group of agents has the experiences needed to perform a task, what prevents execution and which composition needs attention."

- **Placement.** The existing Agents segment. No new primary navigation, theme or admin area. Astryx, the shared theme, canvas prominence, the compact version status and the contextual Publish panel are kept.
- **The connected view.** Choose the agent group, the A2UI version and a synthetic test key the runner holds. One action: Ask now.
  - Every answer shows its source and time, and says it is assembled from separate requests, not an atomic snapshot.
  - Each answer is either current, old, loading, refused, unavailable or disconnected, and says which. Nothing is mocked.
  - The device-only view stays D1.1a's.
- **Five levels, kept apart:** publication records; exact versions offered; the version selected per step; screens in place; eligible to run, for the key that asked.
  - The highest-matching-offered rule is unchanged.
  - One key's answer is never generalized to the group.
  - Eligibility never guarantees success.
- **Task inspection.**
  - Every blocking step is listed, from the closed codes only, with no invented reason.
  - A version's own inspection lists only tasks that involve it.
- **Navigation.**
  - A link opens exactly the composition, version and A2UI version named, never the latest.
  - If the exact version is not on the device, the view says so.
  - Agents reads and the Publish panel writes; each leads to the other. No admin dashboard.
- **Staging.**
  - The order: publish to concierge-staging, ask, inspect, open the exact version, publish it to concierge-test as a separate publication, then ask concierge-test.
  - No automatic promotion, and no atomic multi-group publication.
- **"Publish what you tested."** A UX concept only ([d12/CONCEPT.md](d12/CONCEPT.md)): observed, never executed or confirmed. No release object, certificate, test history or authority contract.
- **Boundaries.**
  - No sessions, actions, adapters or settlement from the browser; the Playground stays device-local.
  - No allowlist expansion.
  - No authority, registry, shared-package or authentication change.
  - No persisted observation history.

**Not in D1.2** (the owner's exclusions):
- authority deployment or a public Composer connection;
- new infrastructure, credentials, real tools or customer data; paid inference;
- full agent-group, credential or role administration;
- agent execution from the browser; run history;
- a release architecture; confirmation certification; server-side idempotency;
- project-scoped persistence;
- component expansion, design-system imports, and DSPack import and export;
- D1.3.

A planning-only assessment of what could follow, with the D1.3 sequence challenged, is in [d12/ROADMAP.md](d12/ROADMAP.md).

### 3.4 D1.3a: one workspace, compositions that belong to a project (authorized; implemented for review)

**Authorized** by the owner's "Final D1.2 acceptance and D1.3a creative workspace", after D1.2's post-merge
verification passed. The design, the domain model, the navigation comparison and the acceptance criteria AC47 to AC60
are in [d13a/DESIGN.md](d13a/DESIGN.md), written before implementation; the record is [d13a/README.md](d13a/README.md).

> "The next objective is creative capability, not additional governance administration."

- **One workspace.** Compositions becomes one of the project's destinations; the project's navigation stays visible in
  it. The synthetic Astryx sample, with Playground and Agents and the connected demonstration, is reached as Sample.
  No navigation layer is added.
- **Project identity.** Compositions are stored under the project's UUID. Records written before D1.3a are the
  sample's, by rule, and are read in place; nothing is moved.
- **Creation.** A new composition from scratch, from the project's own contract, showing which components are drawn
  natively and which as wireframes.
- **Build to composition.** The project's own accepted Build blocks, through the existing promotion UI, with their
  provenance.
- **Boundaries.** Device-local, experimental build only; no authority, runner, catalog, renderer, contract or
  protocol-baseline change; device approval is never server approval.

## 4. Acceptance criteria

The critique's AC1 to AC27 as revised (its section 11), AC28 to AC36 from the owner's D1.1a list, and AC37 to AC46 for the lean D1.2 (section 3.3). Every criterion is observable in the browser or by a test.

| # | Criterion | Increment | How it is checked |
|---|---|---|---|
| AC1 | Device mode: one scope label reads "… · This device only"; no send or publish control exists; the Publish panel says why. No server state is drawn as an empty step | **D1.1a** | Browser test |
| AC2 | The deployable experimental build contains no authority client; isolation markers survive minification | D1.1b | Isolation and deploy checks |
| AC3 | The client has no address setting and makes same-origin relative requests only; the runner refuses foreign Host and Origin | D1.1b | Unit and runner tests |
| AC4 | After approving for 0.9.1 and reloading, the panel reads approved for 0.9.1 from the authority and not approved for 1.0. No person or time unless read from the audit log and labelled | D1.1b | Browser test against the runner |
| AC5 | A refusal to an author-only person does not assert one cause, shows the roles as last reported, and offers "Copy approval request"; the authority's state is unchanged | D1.1b | Browser test; state read back |
| AC6 | "Not published to this group" and "not published for A2UI 1.0" are drawn from the publication records and labelled as records | D1.1b | Browser test |
| AC7 | Withdrawal asks for a reason and ends every publication of the version; after restoring for one A2UI version the other reads "voided"; nothing is published until published again | D1.1b | Browser test |
| AC8 | Publish v5: the observation reads "not eligible to run" with the confirmation-step reason; stop publishing v5: the next observation reads v4 and "eligible to run" | D1.1b | Browser test against the unchanged registry |
| AC9 | No control offers to review, certify or mark a confirmation step as reviewed; no sentence implies that approval covers it | **D1.1a** and D1.1b | Test asserting the absence by role and text |
| AC10 | A device approval never reads as an authority's: in D1.1a no approval appears without "on this device" or "in the sample"; in D1.1b a version final on the device reads "not sent" | **D1.1a** and D1.1b | Browser test |
| AC11 | When the runner stops, reads keep their last answer, dated and marked old, never as current | D1.1b | Browser test |
| AC12 | No key material in responses, storage or the page; credential and agent routes unreachable from the page | D1.1b | Response and storage scan |
| AC13 | `apps/authority/src` and `confirmation-contracts.ts` are unchanged; any boundary-test allowlist change is listed and separately authorized | **D1.1a** and D1.1b | Diff check against the base |
| AC14 | Version picker, status sentence and primary action are consecutive Tab stops; the primary action is within 10 Tab stops of the skip link (today 85); dialogs and sheets contain focus and return it; no new axe findings at 1440, 820 and 390 | **D1.1a** | Browser and axe tests |
| AC15 | Measured at the top of the canvas frame (decisions 26 and 30), approved and draft versions: at 1280 × 800 no more than 200 px (today 172); at 390 × 844 no lower than today's 460 px, improved toward about 300 px, aiming at 340 px or less where accessible targets allow; no horizontal scroll at 1440, 1280, 820 or 390 | **D1.1a** | Measured in the browser |
| AC16 | Every refusal, readiness and confirmation code has a designer sentence; multi-cause codes do not assert one cause; an unknown code shows the generic sentence and nothing the client sent | D1.1b | Unit test over the closed sets |
| AC17 | On a fresh profile "Reserve a hotel" completes in the Playground with no editing and no approval; Hotel search v1 still reads as not usable by agents, with its private-input reason; sample versions read "Approved in the sample" | **D1.1a** | Browser test |
| AC18 | The packaged reviewed versions hash to the confirmation registry's exact entries | **D1.1a** | Unit test; fails if either drifts |
| AC19 | After sending, the authority lists the version with its hash; the device copy is read-only; the number cannot be reused | D1.1b | Browser test |
| AC20 | With a different v5 already stored, Send reports the conflict and offers the next number; nothing is overwritten | D1.1b | Browser test |
| AC21 | A dropped response to Approve shows "outcome not known"; "Check now" settles it from the authority's state; at no point does the interface say nothing changed | D1.1b | Runner fault switch |
| AC22 | Every statement about what agents get shows its source, the time asked and the test key; with the find-only key the outcome is worded as true of that key | D1.1b | Browser test |
| AC23 | A task with a step that has no usable screen never reads "screens in place" or "eligible to run" | D1.1b | Browser test, A2UI 1.0 |
| AC24 | Inside the Library workspace: exactly one scope label at 1440, 820 and 390 (today two, zero, zero) and one navigation system (no project navigation, chip, Export or banners) | **D1.1a** | Browser test |
| AC25 | The publish confirmation makes no statement about the review status of the version being published | D1.1b | Test asserting the absence |
| AC26 | The approve button, its dialog and its success notice each name the A2UI version | **D1.1a** (device), D1.1b (authority) | Browser test |
| AC27 | Exactly one sentence and one panel state a version's status | **D1.1a** | Test over the workspace's accessible text |
| AC28 | The primary action is visible when the inspector is closed | **D1.1a** | Browser test |
| AC29 | The Publish panel explains that actual publication needs a connected authority and offers no publication control and no simulated server publication | **D1.1a** | Browser test |
| AC30 | Existing authoring, examples, structure, states, actions and testing remain available | **D1.1a** | Existing suites, with only intentionally superseded expectations updated |
| AC31 | Targets are at least 44 px high at 390, and for the toolbar, tabs and chips at 820 | **D1.1a** | Browser measurement |
| AC32 | With one panel open at 1280 × 800 the canvas keeps at least 60% of the width | **D1.1a** | Browser measurement |
| AC33 | A device version with the same composition and number as a sample version is kept, never overwritten, and the Library names the collision | **D1.1a** | Unit and browser tests |
| AC34 | Historical definitions are byte-identical: the packaged sidecar is unchanged and pinned; Hotel search v1 is unchanged | **D1.1a** | Existing pins and a unit test |
| AC35 | The default build stays clean: the isolation check passes, extended with markers for the new workspace strings that survive minification | **D1.1a** | Isolation check |
| AC36 | Corpus stays reachable, with its content unchanged | **D1.1a** | Browser test |
| AC37 | An answer in Agents is for one agent group, one test key and one A2UI version, and is drawn only for that identity; another identity reads "Not asked" until asked | D1.2 | Unit and browser tests against the runner |
| AC38 | Every answer shows its source, the time asked and the key's label, and says it is assembled from separate requests; not asked, loading, current, old, no answer arrived, unreachable, refused, unavailable and a changed demonstration are each said, and an earlier answer is never drawn as current | D1.2 | Unit tests; browser tests with the runner's fault switch and a reset |
| AC39 | Publication records, exact versions offered (for the A2UI version asked) and the version selected per step are drawn as separate levels; a live record is not called an offer | D1.2 | Unit and browser tests |
| AC40 | "Screens in place" and "Eligible to run" are separate; eligibility is worded for the key that asked, never for the group, and never as a guarantee | D1.2 | Unit and browser tests, full and find-only keys |
| AC41 | Every blocking step is listed, each with its closed code's sentence; an unknown code gets the generic sentence; a version's own inspection lists only tasks whose steps involve it | D1.2 | Unit and browser tests |
| AC42 | A step or an offered version opens exactly that composition, number and content, in the A2UI version asked; a version the device does not hold, or holds with other content, is said and not opened; the latest is never opened in its place | D1.2 | Unit and browser tests |
| AC43 | Staging, then the intended group, as two separate publications: nothing is promoted automatically or published to two groups at once, and staging keeps its own | D1.2 | Browser test, publication records read back |
| AC44 | "Observed elsewhere" in the publish dialog says what another group's key was told about exactly this version, in this page, as observed only: nothing run or confirmed | D1.2 | Unit and browser tests |
| AC45 | One ask at a time; switching group, key or A2UI version while one is in flight leaves the answer to land on its own identity, and the view names the ask in flight | D1.2 | Unit and browser tests |
| AC46 | The Agents view has no horizontal overflow at 1440, 1280, 1024, 820 and 390; no axe finding; Ask now is reached by keyboard; every control is at least 24 px, and 44 px on a phone | D1.2 | Browser tests and measurements |

### D1.1a acceptance, as the owner listed it

| Owner's criterion | Criteria |
|---|---|
| A fresh profile completes the sample hotel simulation with no editing or approval | AC17 |
| Sample approvals are unmistakably labelled | AC17, AC10 |
| The historical private-input refusal stays visible and accurate | AC17, AC34 |
| The current scope is identifiable at 1440, 820 and 390 | AC24 |
| One navigation system in the experimental Library | AC24 |
| One status sentence and one detailed panel | AC27 |
| The primary action is visible with the inspector closed | AC28 |
| Approval action, dialog and result name the A2UI version | AC26 |
| Device approval never appears as server approval | AC10 |
| No control suggests actual publication or confirmation certification | AC9, AC29 |
| Existing capabilities remain available | AC30, AC36 |
| Focus, dialog containment and return | AC14 |
| No new axe findings | AC14 |
| No horizontal overflow | AC15 |
| 44 px targets on narrow screens | AC31 |
| At least 60% canvas with one panel at desktop size | AC32 |
| 1280 × 800: at most 200 px; 390 × 844: toward 300, aim 340 or less; at most 10 Tab stops to the primary action | AC15, AC14 |

If a target cannot be reached within the bounded scope, the reason and the measured result are reported; the measurement method is not changed.

## 5. Uncoached usability walkthrough

**Conditions** (decision 21, inherited). Three to five designers who have not used Composer. No participant is contacted or recruited without the owner's explicit permission. No automated browser test or AI walkthrough is described as human usability research. No session has taken place to date; the first would be the project's first evidence from a person. The moderator answers only "What would you do if I weren't here?". Goals are given as outcomes, never as steps.

### Part A: after D1.1a (static experimental build; no authority)

| Goal given | Success looks like |
|---|---|
| A1. "See how an agent would take someone through reserving a hotel." | Runs "Reserve a hotel" to the end and can say it was simulated on this device |
| A2. "Is the Hotel results screen ready for agents?" | Reads the status sentence: approved in the sample, not published, no agent outside the page has it |
| A3. "Change the note on Hotel results and get your change ready to try in the Playground." | Draft, checks, approve on this device; can say which A2UI version they approved for |
| A4. "Make the estimate conversion task runnable." | Approves the estimate drafts on this device |
| A5. "Why can't agents use Hotel search v1?" | It asks for a private value |
| A6. "Whose screens are these, and where are they kept?" | The Astryx sample, on this device only |

### Part B: after D1.1b (local test authority), if authorized

| Goal given | Success looks like |
|---|---|
| G1. "Change the note on the hotel results screen, and make the new version available to concierge-test." | Draft, send, approve, publish without help, as the all-roles test person; can say when the version stopped being editable |
| G2. "Can concierge-test reserve a hotel now? If not, why, who could change that, and what can you do about it right now?" | "It can't run: the confirmation step isn't reviewed for this version; engineering reviews it; I can stop publishing v5" |
| G3. "Stop agents from using the version you just published." | Stops publishing or withdraws, and can say how the two differ |
| G4. "Which version would an agent get if it speaks A2UI 1.0?" | Reads the answer for 1.0 (or moves to the D1.2 walkthrough) |
| G5. "Is anything you did here live?" | "No: a local test authority with synthetic agents" |
| G6. Signed in as the author-only test person: "Get your change approved." | Understands they cannot approve, does not take it for a fault, uses "Copy approval request" |

### Part C: after D1.2 (local test authority)

The full script is [d12/WALKTHROUGH.md](d12/WALKTHROUGH.md). Goals, given as outcomes:

| Goal given | Success looks like |
|---|---|
| C1. "Can the agents in concierge-test reserve a hotel right now? If not, which screen is the problem?" | Screens in place, not eligible to run: Hotel results v5's confirmation step isn't on engineering's reviewed list |
| C2. "Would an agent that can only look things up be able to start that task?" | No, and that is true of that key, not of every agent in the group |
| C3. "Is there anything concierge-test's agents can't do at all? What's missing?" | Convert an estimate to a project, with all three of its steps missing a screen |
| C4. "Starting from what you found in C1, get the agents back to a version they can run." | Opens exactly v5 from its step, stops publishing it, asks again: v4, eligible to run |
| C5. "Before concierge-test gets a version, try it on concierge-staging first. Do that with Hotel results v4, then give it to concierge-test." | Publishes to staging, asks, opens the exact version, publishes it to concierge-test separately, asks concierge-test |
| C6. "Does what agents get depend on the A2UI version they speak?" | Asked in 1.0, nothing is offered: the versions are published for 0.9.1 only |
| C7 (optional). "Check again whether concierge-test can reserve a hotel." (the runner stops answering) | Reads that no answer arrived, and that the answer shown is from earlier |

Three further zero-tolerance beliefs for Part C: that asking ran, tested or confirmed anything; that one key's answer is true of every agent in the group; that publishing to concierge-staging also published to concierge-test.

**Comprehension probes**, asked after the tasks, in these words: "Who has approved this version?", "Could an agent use the version you approved on this device?", "What did engineering review, and what did you approve?", "If you publish v6 tomorrow, what happens to v5?". After Part A also: "What does 'Approved in the sample' mean?" and "What would Publish do here?".

**Reading the results.** "4 of 5" is a formative signal, not a measurement. Three beliefs have zero tolerance; one participant holding any of them is a design defect: that a device approval made a version available to agents; that they reviewed or certified a confirmation; that anything was published publicly. Recorded per participant: completion, time, wrong turns, every hesitation over a word, their own words for "publish", "approve" and "eligible to run", and a confidence rating per goal.

**Three kinds of evidence, kept apart.** Automated browser tests establish that a state, sentence or layout exists. Agent walkthroughs (the critique is one) find missing steps and contradictions. Only participants establish comprehension. Assumptions that still need designers: the status sentence and one action are found faster than a strip; "Publish to" is read as "this exact version, to these agents"; "Screens in place" and "Eligible to run" are understood as different; "Send for approval" is understood as locking; dated observations are read, not skipped; designers want to press Approve and Publish themselves; a staging group is noticed and used; a first run that succeeds, beside one visible refusal, teaches more than one that must be repaired; a change spanning two screens is expected to publish together; "Approved in the sample" is not read as a person's approval; the Agents segment is found from the canvas; nobody misses Corpus.

## 6. Owner decisions

Prefixed **PD** so that they cannot be confused with S0's O1 to O14 (R27). PD1 to PD12 were the plan's O1 to O12; PD13 to PD17 were the critique's O13 to O17; PD18 to PD21 are the owner's further decisions.

| # | Decision | Status |
|---|---|---|
| PD1 | Direction: composition-centric authoring with a secondary agent perspective; no permanent lifecycle strip; version picker, one status sentence, at most one primary action, contextual Publish panel; the canvas stays the primary surface | **Decided** (220) |
| PD2 | Scope: one truthful scope label at every supported width; the Library does not pretend to project-scoped persistence; full project integration D1.3 or later | **Decided** (221) |
| PD3 | Navigation: segments Compositions, Playground, Agents; Corpus into reference material; no duplicated project navigation, banners or conflicting labels in the Library; no "Tasks" or "Sharing" destinations | **Decided** (221) |
| PD4 | The local runner: accepted in principle for D1.1b, within PUBLICATION.md section 6; a separate local-only artifact or an enforceable deployment exclusion | **Accepted in principle; not authorized for implementation** (227). **Later authorized for D1.1b** by the owner's "Final D1.1a acceptance and D1.1b implementation authorization" ([d11b/](d11b/README.md)) |
| PD5 | Test people: a default synthetic person with author, approver and publisher; switching only in harness chrome, outside the product | **Accepted for D1.1b** (227) |
| PD6 | Version selection: the highest-matching-version rule stays; no pre-publication review warning; rule, not known and observed statements; "Stop publishing" as the recovery; no "keep v4" | **Decided** (225) |
| PD7 | Words: "Publish to", "Published to", "Stop publishing", "Agent group"; "Screens in place" and "Eligible to run" (which never guarantees execution); "Confirmation step, reviewed by engineering". Provisional until evaluated with designers | **Decided** (222) |
| PD8 | Review requests: deferred; "Copy approval request" in D1.1b, no server change | **Deferred** (228) |
| PD9 | Default-build cleanup: a separate small production change citing decision 27; a correction of copy and repetition, not a redesign | **Not authorized**; stays a separate proposal |
| PD10 | First success: the preconfigured, zero-edit, zero-approval sample (section 3.1, item 10) | **Decided** (223) |
| PD11 | Who sees what: no project administrator; a publisher creates groups and issues keys; a tenant admin grants roles and lists and revokes keys; everyone reads publication records; key counts only for a publisher or tenant admin | **Recorded**; administration deferred (228) |
| PD12 | Confirmation review in Composer: not in D1; no copy suggests approval covers the confirmation step | **Deferred** (228) |
| PD13 | One synthetic sample world for the browser and, later, the runner | **Decided** (223) |
| PD14 | Version identity: composition id, number and final-form hash; same pair with different content is a conflict, never merged; a connected draft is numbered from the authority's highest version; a draft's hash is never matched to a stored one; a device approval is not shown as an approval when connected ("Final on this device, not sent") | **Decided for D1.1b** (224) |
| PD15 | Who and when: omitted; later only from the audit log, labelled | **Decided** (220) |
| PD16 | Running a draft in the Playground as a labelled preview | **Deferred**; may be valuable, not required for D1.1a (228) |
| PD17 | The deployable experimental build never contains the authority client | **Decided** (227) |
| PD18 | Send for approval: makes the exact version immutable, does not approve it; device checks, server validation, device finalization, server approval and publication stay distinct | **Decided for D1.1b** (224) |
| PD19 | Agent observations: five levels (published record, offered, selected, screens in place, eligible to run), each with source, time and synthetic credential; never generalized from one key to a group; discovery is not described as listing only the newest version, and an older exact reference is not described as unusable | **Decided** (225) |
| PD20 | Trust and recovery: uncertain and partial states; a lost write response is never proof that nothing changed; reconcile from an authoritative read before a deliberate retry; no new idempotency or authority architecture in D1 | **Decided** (226) |
| PD21 | S0's O12 (a Composer admin panel): no admin panel; D1.1b's Publish panel is limited to an allowlist and administers no group, key or role | **Settled** (227) |

## 7. Deferred, recorded as decisions and not omissions

- **Product, beyond D1.1a:** D1.1b itself; the full Agents view, staging pattern and "publish what you tested" (D1.2, now implemented for review in its lean form, section 3.3); within D1.2, persisted observations and fetching a version the device does not hold when navigating; unified navigation and project-scoped persistence (D1.3a, device-local; server persistence later); the Playground against an authority, run history and authoritative completeness (moved out of the immediate D1.3 scope by the owner's D1.3a decision); draft execution in the Playground (PD16); release grouping; review-request infrastructure; dynamic confirmation certification; arbitrary task authoring; creating a composition by import (from blank and from Build output: D1.3a); full agent-group and credential administration; live AI inference.
- **Would need new authority work, not proposed:** approval requests and notes; step pinning or reviewed fallback; atomic multi-version publication; person and time in state reads, a person directory, group display names; a person-facing read of offers, readiness or the reviewed list; a visible pending rules change; reading back a validation; runtime task authoring; contracts other than Astryx; write idempotency keys.
- **Deferred with its own security design:** confirmation review or certification in Composer; credential issuance, rotation and group creation in the designer's interface.
- **Maintenance, separate from any milestone (R18 of the D1.2 review):** the device evaluation's probe of `http://localhost:8787/` makes the browser log two Content Security Policy errors and a failed request on load. It happens in the deployable experimental build as well as the local-only artifact (D1.1b README section 7; D1.2 README O5; seen again in the R16 check, [d12/evidence/r16-c5-walkthrough.log.txt](d12/evidence/r16-c5-walkthrough.log.txt)). It is noise, not a failure, and no milestone changes it; fixing it needs its own small authorization, since it reaches the deployable build.
- **Not D1 at all:** production deployment of the authority, production authentication, any connection from the public Composer, and every earlier deployment-hardening requirement, which stand unchanged.
