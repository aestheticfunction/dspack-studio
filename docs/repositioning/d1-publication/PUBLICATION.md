# D1 publication and confirmation experience

Proposals only. Nothing here changes the authority, its rules or the confirmation-contract registry.

## 1. Rules the interface keeps

1. **The server's answer is the only source of a server state.** Approved (on the server), shared, found by agents, ready and can-complete are drawn from the authority's responses, never derived in the browser.
2. **Device state is labelled as device state.** "Approved on this device" stays exactly that. It never turns into "approved", "shared" or "agents can use it" without a connected authority saying so. There is no simulated server publication.
3. **Not connected means not connected.** Without an authority, server stages read "needs an authority"; the Share action is not offered.
4. **No certification from Composer.** The interface can show that a confirmation is reviewed, and what that means; it offers no way to make it so.
5. **No silent substitution.** If an agent would get a different version than the one on screen, the interface says which, and why.
6. **The public Composer stays disconnected.** The connection exists only in the experimental build, only to loopback addresses (section 6).

## 2. Distinctions to communicate

| Pair | What the designer must understand | Where it shows |
|---|---|---|
| Draft vs immutable | A draft changes; an approved version never does. Changing it means a new draft | Version picker, strip, Approve dialog |
| Validation vs approval | Checks are evidence. Approval is a person's decision, recorded with who and when | Strip stages 2 and 3 are separate; checks never fill stage 3 |
| Approval vs publication | Approval says the version is fit; sharing says which agents may find it | Stages 3 and 4; Share is a separate action and dialog |
| Publication vs current discoverability | A share is a record; what an agent finds is answered at the moment it asks, under current authority. A share can exist while agents find nothing (system change under way, key revoked) | Stage 5 and the agent view, both dated "Asked 10:31" |
| Structural readiness vs execution eligibility | Ready: each step has exactly one usable screen. Can complete: also a reviewed confirmation, a key allowed to act, no system change | The agent view's two words, never merged |
| Governance vs consequential confirmation review | Passing the design rules does not mean the confirmation shows exactly what will happen; that is reviewed separately, per exact version | The confirmation notice on the version and in the agent view |

## 3. Situations

### Publishing

- Offered only on a version approved on the server, for the A2UI versions it is approved for.
- The dialog names the group, the A2UI version and every consequence (W3). It states what stays shared (older versions) and what ends the share.
- After sharing, the strip's stage 4 shows the group and time; stage 5 asks the authority and shows the answer.

### Choosing an agent group

- A list of the project's groups by name, with how many versions each can find. Synthetic groups are marked "(test)".
- No keys are shown or issued here. Creating a group is an administrator's action; the empty state says so.

### Protocol compatibility

- Approval and sharing are per A2UI version. The strip lists the versions ("Approved ✓ 0.9.1 · 1.0").
- If a group's agents ask in 1.0 and the version is shared only in 0.9.1, the agent view in 1.0 shows "Not shared in A2UI 1.0", not "not found".
- The header's A2UI selector becomes "Preview in A2UI [0.9.1 ▾]", a preview control, so it no longer reads as a global switch for approvals.

### Unavailable, withdrawn and ended

| What happened | Designer wording | What they can do |
|---|---|---|
| Approval withdrawn | "Approval withdrawn by Rae, 11:02. Every share of v2 ended. Shares do not come back by themselves." | Restore approval (a new approval), then share again |
| Share ended by a person | "Sharing with Concierge agents ended by Sam, 11:05." | Share again |
| A system change ended shares (toolchain change) | "Composer's rules were updated at 11:30. Shares made before then ended, and approvals need checking again under the new rules." | Run checks, approve again where asked, share again |
| A system change is under way | "Composer's rules are being updated. Agents can't start tasks until it finishes." | Wait; nothing to do |
| The authority is unavailable | "The authority did not answer. Nothing has changed." | Retry |
| The group's key was revoked | Agent view: "This group's keys can't be used right now." | Ask an administrator |

### Ready but not executable

The agent view says "Ready · cannot complete" (or "Not ready") and names the step and the reason. The authority answers with one closed code; for a ready task that cannot complete, the first failing of `no-confirmation-contract`, `forbidden`, `authority-unavailable`, in that order (decision 211):

| Authority's code | Designer wording |
|---|---|
| `no-confirmation-contract` | "The confirmation on Hotel results v5 has not been reviewed for this exact version." |
| `authority-unavailable` (transition pending) | "Composer's rules are being updated; tasks can't start until it finishes." |
| `none` | "No version of Hotel search is shared with this group in A2UI 0.9.1." |
| `ambiguous` | "Two compositions could fill the Project setup step for this group; a task needs exactly one." |
| `private-input-unsupported` | "Hotel search v1 asks for a private value (member number) that agents can't handle yet." |
| `forbidden` (for a ready task: the key lacks the session or act scope, decision 211) | "This group's keys may look, but not start or act on this task." |

Codes are matched exactly; an unknown code is shown as "The authority refused, with a reason Composer doesn't recognize" and the raw code under Technical details. Nothing a client sent is echoed.

### Reviewing a consequential interaction

A version is **consequential** when one of its actions commits something (the task declares the action as consequential: `reserve`, `convert`).

- In the workspace: a quiet marker on the confirmation state, "Commits a reservation", and in the lifecycle panel a **Confirmation** line: "Reviewed for this exact version" or "Not reviewed for this exact version (v3 and v4 are)".
- **When a review is needed:** whenever the exact definition changes. Any new version of a consequential composition, even a wording change elsewhere on the screen, has a new definition and needs its own review. The panel says so on the draft, before approval, so it is not a surprise.
- **What a review checks** (shown as plain text): each material detail is shown beside its own label with exactly the value that will be used; the dialog names what is confirmed; the confirm button sends exactly that action; nothing else the agent supplies appears in it.
- **Who does it today:** engineering, by adding the exact definition to a source-controlled list after reviewing the rendered confirmation. Composer shows the result; it does not do it.

## 4. The lifecycle model

One model per version, read left to right. Each stage has one of: done, not yet, blocked (with a reason), ended (with a reason).

| Stage | Done when | Source |
|---|---|---|
| Draft | The version exists | Library (browser) or the server's stored candidate |
| Checks | Every example behaves as declared under the current rules | Browser checks; server `validate` when connected |
| Approved | A person approved this exact version for an A2UI version | Device record (labelled) or the server's standing approval |
| Shared | A live publication to at least one group | Server only |
| Agents | The authority, asked as each group, offers this exact version; per task, ready and can-complete | Server only |

This replaces the overlapping lines found in the audit (P2).

## 5. Future certification workflow (not for D1)

Separated into what a person experiences and what makes it safe. **Neither is proposed for implementation.** Today's registry stays as it is; nothing here implies a designer can certify a consequential interface.

**Experience (what a future workflow could look like):**
1. A designer marks a draft "Ready for confirmation review".
2. A reviewer who holds a separate, named review role sees the rendered confirmation for each example, side by side with the server's material values, and the checks listed in section 3.
3. The reviewer accepts or declines, with a note. Acceptance applies to that exact definition only.
4. The designer sees "Confirmation reviewed by …" in the lifecycle panel.

**Architecture (what would have to be true first, decided separately):**
- A reviewed record that the authority trusts as it trusts the source-controlled list today: tamper-evident, tied to the exact definition hash, and outside any author's or publisher's power.
- Separation of duty: the reviewer is never the author, approver or publisher of the same version.
- Renderer re-review when the renderer changes (decision 198's change control).
- The independent design critique and a security review before any of it.

Until then, the honest message is: "Confirmation review is done by engineering outside Composer."

## 6. Demonstrating D1 against the local synthetic authority

**Goal.** Let the owner and test designers publish a version and watch a synthetic agent group find it, with every server answer real, and nothing deployed.

**What exists.** The authority runs locally only inside its tests (workerd through miniflare, with a local issuer whose keys are served from the issuer's own address). Writes require Composer's request header and an allowed origin. People are identified only by a verified Access token. There is no local runner a browser can use.

**What D1 would add (all local, all synthetic):**
1. **A local demonstration runner** (a dev script, never deployed): starts the authority in workerd with the test issuer, seeds one tenant and project, synthetic people (designer, approver, publisher), two synthetic agent groups with synthetic keys, the sample definitions, and the S2b synthetic adapter. Its only network address is loopback.
2. **One origin.** The runner serves the experimental Composer build and forwards `/admin/v1/` and `/agent/v1/` to the authority from the same loopback origin, so no cross-origin rule is loosened. `ALLOWED_ORIGINS` is set to that loopback origin.
3. **Person switching.** The runner, acting as the local stand-in for Access, attaches a token from the local issuer for the person chosen in a "Signed in as (test)" menu. The authority verifies it exactly as in tests; no setting skips or replaces verification.
4. **Agent view through a synthetic key.** The runner asks discovery and `check_task` with the chosen group's synthetic key, on the server side; the browser never holds a key.

**Guarantees preserved, and how the demonstration shows each:**

| Guarantee | How it stays true | Visible to the designer |
|---|---|---|
| Role authority | Every write is the authority's role check for the signed-in test person | Signing in as the designer and pressing Approve shows the authority's refusal, translated |
| Credential and audience isolation | Keys stay in the runner; the agent view asks per group | Group B never lists what is shared with group A |
| Immutable versions | Server-stored definitions, hashed by the server | An approved version has no edit controls; editing makes a new draft |
| Protocol-specific approval | Per A2UI version, as stored | Approved for 0.9.1 only: 1.0 agent view says so |
| Withdrawal and restoration | The authority's own operations | F2 end to end: shares end and do not revive |
| Confirmation integrity | The registry, unchanged | A new Hotel results version shows "not reviewed"; the agent view shows "cannot complete" |
| Exact-reference discovery | Discovery returns exact versions | The agent view shows the exact version number found |
| Authoritative completeness | Completeness read from the authority | A Playground run against the local authority shows the authority's completeness, not the Playground's own |

**Never:** a production credential, endpoint or account; a deployed authority; a connection from the public Composer; a key in the browser; a server state inferred from the device.
