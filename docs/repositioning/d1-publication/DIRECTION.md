# D1 direction: alternatives and recommendation

**Revised after the independent critique** ([REVISION.md](REVISION.md)); the version it reviewed is at `aff1cdb`. Direction A stands, without the lifecycle strip (decision 220). The original summaries of A, B and C are kept below as the alternatives that were weighed.

Three directions, built to differ in what the designer's main object is (gstack office-hours, Phase 4: a minimal-viable, an ideal and a lateral option). Each is drawn in [WIREFRAMES.md](WIREFRAMES.md).

## A. The version carries its own lifecycle (composition-centric)

**Summary.** Keep the Library as the workspace. Replace the scattered status lines on a version ("Passes the design rules", "Not approved", "Eligible for agents on this device", "Published for agents: no") with one **lifecycle strip** and a **lifecycle panel**: Draft → Checks → Approved → Shared → Agents. Sharing with an agent group is an action on an approved version. Tasks appear as "Used in: Reserve a hotel, step 2", with that task's readiness.

- **Effort:** M. **Risk:** low.
- **Pros:** the designer never leaves the screen they are working on; every state is next to its cause; matches the authority's model one to one (approval and publication are per exact version, per A2UI version, per audience).
- **Cons:** cross-composition questions ("can the agent reserve a hotel at all?") need the agent view; a team releasing several screens together does it one version at a time.
- **Reuses:** the Library, its inspector, the version controls, the approval dialog, the Agents tab's reasons, the Playground.

## B. Releases across compositions (release-oriented)

**Summary.** Authoring stays in the Library, but publication moves to a **Releases** area. A release gathers versions of several compositions for a task ("Hotel booking, December"), is reviewed and approved as a unit, and is published to agent groups together, with release notes and a history.

- **Effort:** XL. **Risk:** high.
- **Pros:** mirrors how product teams ship; a natural home for review, notes and roll-back; good for coordinated changes across steps.
- **Cons:** the authority has no release: approval and publication are per version, and a withdrawal ends one version's publications only. A release would be either a new server concept (atomic multi-version publication, its own withdrawal semantics, its own review) or an interface grouping that cannot be atomic and would show half-published releases. It moves the designer away from the canvas to publish.
- **Reuses:** little. New server work, new screens.

## C. Tasks first, from the agent's side (lateral)

**Summary.** Organize around what agents do. The home is a **task board**: "Reserve a hotel" with its steps (Hotel search → Hotel results → Confirm), each showing the version an agent group would get, whether it is approved and shared, and whether the task can complete. Designers open a composition from its step.

- **Effort:** L. **Risk:** medium.
- **Pros:** answers the question owners and agent builders ask first ("can the agent do this job?"); makes the confirmation-review gap obvious at the step that commits; good for explaining why something cannot execute.
- **Cons:** tasks are declared in code; a designer cannot create or change one, so the main object would be something they cannot author. Compositions not used by a task have no home. It hides the craft surface behind a status board, which pushes Composer toward the admin dashboard the owner wants to avoid.
- **Reuses:** the Playground's task cards, `check_task`, the Agents tab.

## Assessment

Scored 1 (poor) to 5 (good) for the D1 primary user, a designer. The scores are a reviewer's judgments, not measurements, and several can only be confirmed with people. They are not summed: the totals the first version showed were removed (R9), because unweighted sums mixed convenience criteria with the designer's experience. The ranking rests on the reasoning below, not on arithmetic.

| Criterion | A | B | C |
|---|---|---|---|
| Comprehension: can a designer explain what happened | 5 | 3 | 4 |
| Discoverability of publishing | 4 | 3 | 4 |
| Continuity: stay in the work while publishing | 5 | 2 | 3 |
| Progressive disclosure | 5 | 3 | 3 |
| Draft and published versions side by side | 5 | 3 | 3 |
| Roles: author, approver, publisher | 3 | 5 | 3 |
| Understanding what an agent discovers | 3 (4 with the agent view) | 3 | 5 |
| Why something cannot execute | 3 (5 with the agent view) | 3 | 5 |
| Future custom design systems | 5 | 4 | 4 |
| Implementation complexity (5 = least) | 4 | 1 | 3 |
| Fit with the authority as built | 5 | 1 | 4 |

## Recommendation, as revised

**A, without the permanent lifecycle strip, with an agent perspective as a peer segment. B deferred** (decision 220).

- **Why A.** A designer should stay in the composition workspace, and publication is something a version goes through there. A keeps the canvas central and adds no product area.
- **Why not the strip.** Approval and publication fan out by A2UI version and by agent group, they end, and they are superseded; what agents are offered is an observation that depends on other versions and on the key that asked. A five-stage line makes resting states look unfinished and puts other people's work in the designer's last stage (critique M1, §6.1). In its place: a version picker, one status sentence, at most one primary action, and a Publish panel organized by the designer's questions. A line survives only as a one-time explanation.
- **The agent perspective.** It is the **Agents** segment of the workspace, one click from the canvas, not stage five of a version. It is also an earlier recommendation coming due: the first workspace review asked that "Publish gets an 'Agent view'", and the approved workspace prototype drew one (R26).
- **"Matches the authority one to one"** was listed as a strength of A in the first version. It is good for truthfulness and bad as an organizing principle; the Publish panel organizes the same true facts by the designer's questions instead.
- **Why not B now.** The authority publishes one version at a time; a release would be a new server concept or a grouping that cannot be atomic. The earlier record's published object was a versioned package of several compositions (PROPOSAL.md); B is that idea returning, and stays on file with the critique's two fourth-direction candidates, "publish what you tested" and "an agent group as staging" (critique §3.5), so that B is not the only answer when a team asks for coordinated changes.
- **What earlier decisions it keeps.** The next action beside the draft's status (decision 69); withdrawal reached through version management, never the Structure toolbar (decision 66); draft status said apart from passing checks, and no redesign of the legacy production application (decision 27); the fresh state's packaged Hotel search v1 and the estimate drafts that a person approves on each device (decisions 49, 52, 53, 107), with the first-success change recorded knowingly (decision 223).

## Rejected scope

Tested against gstack's scope-expansion posture (plan-ceo-review) and rejected for D1:

- **Certification inside Composer.** Designers cannot certify consequential confirmations under the current implementation; proposing a button for it would mislead (see [PUBLICATION.md](PUBLICATION.md), section 5).
- **Credential issuance in the designer's workspace.** Keys are administration and secrets; they stay out of the composition workspace.
- **A release system.** See B.
- **Connecting the public Composer to an authority.** Not authorized; nothing in D1 requires it.
- **"Tasks" and "Sharing" as new destinations.** Tasks are two constants no designer can edit; they are the content of the Agents segment. A group's publication records belong at the foot of the Agents view, as records (critique §4.5).

## Visual direction

**Keep Astryx for the canvas and the shared theme compiler for the workspace, as two separate things** (decisions 23, 37 and 39; R28). Astryx renders the composition on the canvas; the workspace appearance comes from the shared themes and may never change canvas styling. No new workspace theme is hardcoded. No problem found in the audit or the critique is visual in origin; every one is structure or vocabulary.

| Aspect | Assessment | Proposal |
|---|---|---|
| Hierarchy | The Library's canvas leads; the default build leads with a warning | Lead every screen with the work; put limits where they apply |
| Canvas prominence | Good at 1440 and 820; low on a phone | Fewer header rows in the Library (one navigation system); measure the canvas frame as the record does (decisions 26, 30) |
| Contextual actions | Approve and Withdraw live in several places | One primary action beside the status sentence (decision 69); the full per-A2UI-version set in the Publish panel; withdrawal never in the Structure toolbar (decision 66) |
| Panels | Left panel has Compositions, Structure and Agents tabs | Compositions and Structure; Agents becomes a workspace segment |
| Toolbar | Version radios, checks pill, a "Not approved" disclosure, Approve, Test, overflow, up to six icons | Version picker, status sentence, at most one action, Test, panel toggle. Canvas tools (undo, redo, select, fit width) move to the example-data row (R12) |
| Status | Four places say overlapping things | One sentence and one panel |
| Typography and density | Plex Sans, Plex Mono, Oswald from the shared themes; density suits a professional tool | Keep. Plex Mono only for real identifiers inside Technical details |
| Empty states | Good in the Library; poor in the Playground (nothing can run) | A sample world where "Reserve a hotel" completes on first visit, with one visible refusal beside it |
| Error and recovery | Reasons are specific; some teach a fix that does not hold on an authority | Every "no" names the next step only where it holds everywhere: the private-input sentence never teaches hiding the field (R22) |
| Responsiveness | No overflow anywhere | One scope label at every width; panels as sheets on a phone; 44 px targets (decision 27, R18) |
| Keyboard | Focus visible; the primary action is 85 Tab stops in | Picker, status and action as consecutive ordinary Tab stops, within 10 of the skip link; no custom arrow-key widget |
