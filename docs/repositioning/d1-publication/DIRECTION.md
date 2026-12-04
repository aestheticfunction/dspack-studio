# D1 direction: alternatives and recommendation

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

Scored 1 (poor) to 5 (good) for the D1 primary user, a designer.

| Criterion | A | B | C |
|---|---|---|---|
| Comprehension: can a designer explain what happened | 5 | 3 | 4 |
| Discoverability of publishing | 4 | 3 | 4 |
| Continuity: stay in the work while publishing | 5 | 2 | 3 |
| Progressive disclosure | 5 | 3 | 3 |
| Draft and published versions side by side | 5 | 3 | 3 |
| Roles: author, approver, publisher | 4 | 5 | 3 |
| Understanding what an agent discovers | 3 (4 with the agent view) | 3 | 5 |
| Why something cannot execute | 3 (5 with the agent view) | 3 | 5 |
| Future custom design systems | 5 | 4 | 4 |
| Implementation complexity (5 = least) | 4 | 1 | 3 |
| Fit with the authority as built | 5 | 1 | 4 |
| **Total** | **48 (51)** | **31** | **41** |

## Recommendation

**A, with C's agent view as a second lens. B deferred.**

- **Why A.** Publication is a moment in a version's life; the authority already models it that way, and the designer is already looking at the version. A keeps the canvas central and adds one strip and one panel, not a new product area.
- **What it takes from C.** An **agent view**, grown from today's Agents tab: pick an agent group and an A2UI version, see what it finds and each task's readiness, every "no" explained in designer words and linked to the version that causes it. This is the only place tasks are primary.
- **Why not B now.** It needs a server concept that does not exist and would make D1 an infrastructure milestone. If teams later need coordinated releases, B can be layered on A: a release would be a named set of A's per-version shares.

## Rejected scope

Tested against gstack's scope-expansion posture (plan-ceo-review) and rejected for D1:

- **Certification inside Composer.** Designers cannot certify consequential confirmations under the current implementation; proposing a button for it would mislead (see [PUBLICATION.md](PUBLICATION.md), section 5).
- **Credential issuance in the designer's workspace.** Keys are administration and secrets; they stay out of the composition workspace.
- **A release system.** See B.
- **Connecting the public Composer to an authority.** Not authorized; nothing in D1 requires it.

## Visual direction

**Keep Astryx and the shared themes.** No problem found in the audit is visual in origin; every one is structure or vocabulary.

| Aspect | Assessment | Proposal |
|---|---|---|
| Hierarchy | The Library's canvas leads; the default build leads with a warning | Lead every screen with the work; put limits in the place they apply |
| Canvas prominence | Good at 1440 and 820; low on a phone (heading at y = 488) | Collapse the header to one row on phones; keep the strip one line |
| Contextual actions | Approve and Withdraw live in two places (toolbar menu, inspector) | One home per action: the lifecycle panel; the strip opens it |
| Panels | Left panel has three tabs, inspector two or three | Keep; rename "Agents" to the agent view's entry point |
| Toolbar | Version radios, status chip, Approve, Test, overflow | Version picker + lifecycle strip + Test; nothing else |
| Status | Several sentences say overlapping things | One lifecycle model, one strip, one panel |
| Typography and density | Plex Sans, Plex Mono, Oswald; density suits a professional tool | Keep. Use Plex Mono only for real identifiers inside "Technical details" |
| Empty states | Good in the Library (guide); poor in the Playground (nothing can run) | Ship a sample state where at least one task completes in the local demonstration |
| Error and recovery | Reasons are specific; the fix is often only "Open v1" | Every "no" names the step to take ("Make the member number field hide what is typed in a new draft, then approve it") where the system knows it |
| Responsiveness | No overflow anywhere | Phone: strip collapses to the current stage plus a chevron; panel is a sheet |
| Keyboard | Focus visible; long Tab path | A landmark per panel; the strip is one Tab stop with arrow keys inside |
