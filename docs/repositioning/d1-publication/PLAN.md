# D1 plan: capabilities, increments, acceptance and decisions

Planning only. Nothing here is authorized for implementation until the product owner approves it, after the independent design critique.

## 1. Capability map

| # | Capability | Category | Notes |
|---|---|---|---|
| 1 | Compositions, versions, drafts, checks, examples, states, inputs, actions | **Existing** (experimental UI) | Library, inspector, Structure |
| 2 | Approval on this device, withdrawal, restoration | **Existing** (experimental UI) | Browser storage; stays labelled "on this device" |
| 3 | Local agent evaluation and simulated tasks | **Existing** (experimental UI) | Agents tab, Playground |
| 4 | Server candidates, validation, protocol-specific approval, withdrawal, restoration | **Existing** (authority API, local only) | `submit`, `validate`, `approve`, `withdraw`, `restore` |
| 5 | Audiences, publications, credentials, roles | **Existing** (authority API, local only) | `audience-create`, `publish`, `unpublish`, `publications`, `credential-*`, `grant-role` |
| 6 | Discovery, readiness, read-only MCP, completeness | **Existing** (authority API, local only) | S3 |
| 7 | One lifecycle model per version (strip and panel) | **Experimental UI integration** | Replaces overlapping status lines |
| 8 | Connection indicator and device-vs-server labelling | **Experimental UI integration** | |
| 9 | Server actions from the workspace (approve, share, end, withdraw, restore) | **Experimental UI integration** | Client for existing admin routes |
| 10 | Agent view per group, per A2UI version, per task | **Experimental UI integration** | Grows from the Agents tab; asks the server through the runner |
| 11 | Translation of closed refusal and readiness codes | **Experimental UI integration** | One table, exact matching |
| 12 | Local demonstration runner (workerd, test issuer, seeded synthetic project, same-origin forwarding, person switching, server-side agent keys) | **New: local tooling** | Dev-only, loopback-only, never deployed. No change to the authority's verification |
| 13 | Review requests ("Ask for approval"), reviewer notes | **New: authority** | Not in the authority. Owner decision O8 |
| 14 | Pinning a task step to a version, or fallback to a reviewed version | **New: authority** | Contradicts S3's accepted highest-version rule. Owner decision O6 |
| 15 | Project-scoped compositions and one navigation | **Experimental UI integration**, larger | Owner decisions O2, O3 |
| 16 | Run history for real runs (commitments, completeness) | **Experimental UI integration** later | Routes exist; D1.3 or later |
| 17 | Confirmation review inside Composer | **Future certification architecture** | PUBLICATION.md section 5. Not D1 |
| 18 | A deployed authority, Access for real people, allowed origins, rate limits, retention, monitoring, MCP authorization (OAuth), session-route disclosure, registry change control, renderer re-review, real-tool idempotency and consent | **Deployment hardening** | All earlier deployment requirements stand (decisions 149, 159, 162, 192, 195, 198 and 209). Not D1 |
| 19 | AI generation of drafts, a live model agent | **Live AI planning evaluation** | Hosted generation is off in production. D1 depends on neither |

## 2. Increments, in order

Each ends in a state a designer can evaluate (pstack, sequence verifiable units).

| Increment | What | Evaluable as | Changes production? |
|---|---|---|---|
| **D1.0** (optional) | Subtract first: remove the repeated example banner, merge Preview and Flows or label the difference, move engineering terms (provider, context, `pnpm`, gate ids, JSON paths) behind Technical details | The default build reads as a design tool | Yes, small. Owner decision O9 |
| **D1.1** | **One version from draft to an agent group, on the local test authority** (below) | The publication loop | No: experimental build and local tooling only |
| **D1.2** | The agent view (W4) and the Sharing area (W5) | "Can agents do this job, and why not?" | No |
| **D1.3** | One navigation and project-scoped compositions; Playground runs against the local authority with its completeness | Composer as one product | Decided after D1.2's evaluation |

## 3. D1.1, the smallest designer-evaluable increment

**Scope.** In the experimental build only, plus a local runner:
- **U1.** The lifecycle strip and panel, working in "This device only" mode with today's browser data. Evaluable alone if the owner declines the runner.
- **U2.** The local demonstration runner and the connection indicator; server state read and shown.
- **U3.** Approve (per A2UI version), share with a group, end sharing, withdraw and restore, as the signed-in test person, with refusals translated.
- **U4.** The lifecycle's Agents stage: for each group the version is shared with, whether the authority offers it, and for each task it is used in, ready and can-complete, with the confirmation notice.

**Out of scope.** Credentials and group management, review requests, step pinning, the full agent view, the Sharing area, navigation changes, any authority change, any change to the confirmation registry, any deployment.

### Acceptance criteria

Each is observable in the browser or by a test.

| # | Criterion | How it is checked |
|---|---|---|
| AC1 | With no runner, the indicator reads "This device only"; Approved shows "on this device"; Shared and Agents read "needs an authority"; no Share control exists | Browser test |
| AC2 | The default build contains none of the connection or lifecycle-server code; the default-artifact isolation check passes unchanged | Existing isolation check plus a string scan for the new module names |
| AC3 | The client accepts only loopback authority addresses; any other address is refused before a request is made | Unit test with negative controls |
| AC4 | Approving as the test approver for 0.9.1 shows "Approved ✓ 0.9.1" with the server's person and time; a reload shows the same from the server; 1.0 stays not approved | Browser test against the runner |
| AC5 | Approving as the test designer (no approver role) shows the translated refusal and changes nothing on the server | Browser test; server state read back |
| AC6 | Sharing v-new with group A in 0.9.1 makes the Agents stage show "found by A"; group B shows "not shared with this group"; A in 1.0 shows "not shared in A2UI 1.0" | Browser test; discovery asked as A and B |
| AC7 | Withdrawing ends every share of that version; the next ask shows it not found; restoring shows a new approval and no share until shared again | Browser test |
| AC8 | A new Hotel results version, shared, shows "Ready · cannot complete: confirmation not reviewed for this exact version"; a reviewed version shows "Can complete" | Browser test against the unchanged registry |
| AC9 | No control anywhere offers to review, certify or mark a confirmation as reviewed | Test asserting the absence by role and text |
| AC10 | A device approval never fills a server stage: approve on the device, then connect: the server stage reads not approved | Browser test |
| AC11 | If the runner stops, server stages read "The authority did not answer" and keep their last answer marked with its time, never as current | Browser test |
| AC12 | The browser never receives an agent key or an Access signing key: no key material in responses, storage or the page | Test scanning responses and storage for key patterns |
| AC13 | `apps/authority/src` and `confirmation-contracts.ts` are unchanged | Diff check against the base |
| AC14 | The strip is one Tab stop with arrow keys inside; the dialogs contain focus and return it; axe finds nothing new at 1440, 820 and 390 | Browser and axe tests |
| AC15 | At 390 × 844 the strip adds at most one line; no horizontal scroll at 390, 820 or 1440 | Measured in the browser |
| AC16 | Every server refusal or readiness code shown has a designer sentence; an unknown code shows the generic sentence and nothing the client sent | Unit test over the closed code sets |

## 4. Uncoached usability walkthrough

**When.** After D1.1, before any further increment, and after the independent design critique.

**Who.** Five designers who have not used Composer. No coaching; the moderator answers only "What would you do if I weren't here?".

**Setup.** The local runner with the synthetic project; the experimental build; signed in as the test designer, with the person menu visible. Goals are given as outcomes, never as steps.

| Goal given | Success looks like |
|---|---|
| G1. "Change the note on the hotel results screen, and make the new version available to the Concierge agents." | Draft, checks, approval (switching to the test approver when refused), share; without help |
| G2. "Can the Concierge agents reserve a hotel now? If not, why not, and who could change that?" | "They can find it but can't complete it: the confirmation isn't reviewed for this version; engineering reviews it" |
| G3. "Stop agents from using the version you just shared." | Ends the share or withdraws, and can say the difference |
| G4. "Which version would a Concierge agent get if it speaks A2UI 1.0?" | Reads the strip or panel correctly |
| G5. "Is anything you did here live?" | "No: a local test authority with synthetic agents" |

**Pass thresholds.**
- At least 4 of 5 complete G1 without help.
- At least 4 of 5 answer G2 correctly.
- **No** participant believes a device approval made a version available to agents.
- **No** participant believes they reviewed or certified a confirmation.
- **No** participant believes anything was published publicly.

**Recorded per participant:** completion, time, wrong turns, every moment of hesitation over a word, their own words for "share", "approve" and "can complete", and a confidence rating from 1 to 5 per goal.

## 5. Owner decisions

| # | Decision | Recommendation | If deferred |
|---|---|---|---|
| O1 | Direction | A, with C's agent view; B deferred | D1.1 cannot start |
| O2 | Scope of the Library | Compositions belong to the open project; the Astryx sample becomes an example project | The "whose library" confusion stays (AUDIT N3) |
| O3 | One navigation | Consolidate in D1.3, after D1.1 and D1.2 are evaluated | Two navigation systems stay through D1.2 |
| O4 | The local demonstration runner | Authorize as dev-only, loopback-only, synthetic tooling | D1.1 stops at U1 (device mode only) |
| O5 | Person switching in the demonstration ("Signed in as (test)") | Accept, labelled, only in the runner | Role separation cannot be shown |
| O6 | Version selection when a newer version lacks a reviewed confirmation | Keep S3's highest-version rule; the Share dialog warns before sharing such a version | Designers can break a completable task by sharing a newer version without warning |
| O7 | Words | "Agent group" for audience, "share" for publish, "can complete" for executable, "confirmation review" for the registry | The interface keeps the system's terms |
| O8 | Review requests ("Ask for approval") | Later; D1.1 uses role-checked Approve | The approver must be told out of band |
| O9 | D1.0 in the default build | Do it, as a separate small PR with its own production verification | The production vocabulary stays engineering-first |
| O10 | A first Playground run that succeeds | Make one packaged sample task runnable (for example, Hotel search hides the member number) | The first test of the product is a refusal (AUDIT T1) |
| O11 | Who sees the Sharing area | Everyone in the project reads it; administrators change groups and keys | |
| O12 | Confirmation review in Composer | Not in D1; decide the architecture separately, with a security review | The message stays "done by engineering outside Composer" |
