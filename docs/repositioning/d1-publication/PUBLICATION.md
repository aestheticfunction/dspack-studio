# D1 publication and confirmation experience

**Revised after the independent critique** ([REVISION.md](REVISION.md)); the version it reviewed is at `aff1cdb`. Proposals only. Nothing here changes the authority, its rules or the confirmation-contract registry. Only the device-mode parts (D1.1a) are authorized; everything that talks to an authority is D1.1b or later and is not.

## 1. Rules the interface keeps

1. **The authority's answer is the only source of an authority state.** Stored, approved on the authority, published, offered, selected, screens in place and eligible to run are drawn from its responses, never derived in the browser. Where the authority supplies no fact (who, when, a group's display name, whether a version will be reviewed), the interface shows none.
2. **Device state is labelled as device state.** "Approved on this device" and "Approved in the sample" stay exactly that. Neither turns into an authority approval, a publication or an offer to agents. There is no simulated server publication.
3. **Not connected means not connected.** Without an authority there is no send or publish control; the Publish panel says why. Authority states are never drawn as empty steps waiting to be filled.
4. **No certification from Composer.** The interface can say what the confirmation step needs and who reviews it. It offers no way to review it, and no sentence implies that approval covers it.
5. **No silent substitution, and no false finality.** If an agent would be offered a different version than the one on screen, the interface says which. A lost answer to a write is "outcome not known", never "nothing changed".
6. **The public Composer stays disconnected.** The deployable experimental build contains no authority client (PD17). The connection, when authorized, exists only through the local runner (section 6).

## 2. Distinctions to communicate

| Pair | What the designer must understand | Where it shows |
|---|---|---|
| Draft vs final | A draft changes; a final version never does | Version picker; status sentence |
| Checks here vs the authority's checks | Two runs under two pinned rule sets. "Passes here" is not "passes there" | Checks tab: one row for this device, one per A2UI version for the authority |
| Final on this device vs sent | Device finalization happens when the designer approves on the device, or when they send. Only sending stores the version on the authority, under a number that can never hold other content | Status sentence ("Final on this device, not sent" when connected) |
| Sent vs approved | Sending locks; it does not approve | "On the authority · not approved" |
| Device approval vs authority approval | Two rule implementations. In a connected workspace a device approval is not shown as an approval at all | Publish panel, "Approved for" |
| Approval vs publication | Approval says the version is fit for an A2UI version; publication names the agent group that may be offered it | "Approved for" and "Published to" rows |
| Publication record vs offer | A record is stored. What a group is offered is observed at a moment; a live record is not always an offer (a private input, a newer version) | "Published to" (record) and "What agents get" (observed) |
| Offered vs selected | The authority's task answer selects the newest matching published version for a step. Discovery still lists every exact published version; an agent that names an older exact version may still use it | "What agents get"; the publish dialog's rule |
| Screens in place vs eligible to run | Screens in place: every step has exactly one usable screen. Eligible to run: also a reviewed confirmation step, permission for this key to start and act, and no rules change under way. Neither guarantees that a run succeeds | The Agents view's two marks, never merged |
| The group vs this key | Offers and review status hold for every key in a group; permission to start and act holds for the key that asked | Every observation names its test key |
| Governance vs confirmation-step review | Passing the design rules does not establish that the confirmation shows exactly what will happen; that is reviewed by engineering, per exact version | Publish panel, "Confirmation step" |

## 3. Situations

### On this device (D1.1a)

| Situation | Wording | What the designer can do |
|---|---|---|
| A sample version | "Approved in the sample" (never "a person approved") | Create a draft from it; use it in the Playground |
| A device approval | "Approved on this device for A2UI 0.9.1" | Withdraw or restore it on this device |
| Publishing | "Publishing needs a connected authority. Nothing here is offered to any agent outside this page." | Nothing; no control is offered |
| A version that asks for a private value (Hotel search v1) | "Asks for a private value (member number). Agents are never offered a screen that does." | Use Hotel search v2, which does not ask for it |
| A screen that commits something | [Rule] "This screen commits a reservation. Engineering reviews the confirmation step of every exact version, outside Composer, before agents connected to an authority may run a task with it. Composer can't see that review here." | Nothing to do on the device |
| A device version with the same number as a sample version | "Your Hotel search v2 on this device has the same number as the sample's. Yours is kept; the sample's v2 is not loaded." | Keep working; nothing is overwritten |

### Publishing (D1.1b)

- Offered only on a version approved on the authority, for the A2UI versions it is approved for.
- The dialog names the group and the A2UI version, states the rule, what is not known and what was last observed, in three labelled voices (W3). It makes no statement about the review status of the version being published.
- A second agent group may be used as staging: publish there, look at what its agents are offered, then publish to the real group (a pattern, not a feature).

### Choosing an agent group (D1.1b)

- Groups are listed by slug, because the authority stores no display name.
- No keys are shown or issued. Creating a group is a publisher's action, outside the designer's flow; the empty state says so.

### Protocol compatibility

- Approval and publication are per A2UI version. The Publish panel has one row per A2UI version, each with its own action.
- Withdrawal covers every A2UI version; restoration is per A2UI version, and the other reads "voided" until approved again.
- The A2UI choice is a preview control on the canvas; the approve action names its own A2UI version (D1.1a).

### Unavailable, withdrawn, ended, uncertain (D1.1b)

| What happened | Designer wording | What they can do |
|---|---|---|
| Approval withdrawn | "Approval withdrawn · no agent gets it. Its publications ended and do not come back by themselves." | Restore approval (a new approval, per A2UI version), then publish again |
| Publication ended by a person | "[Record] concierge-test · A2UI 0.9.1 · ended by a person" | Publish again |
| A rules change ended publications | After it lands: "Rules changed · approval needs checking again"; records read "ended by a rules change" | Check and approve again, publish again |
| The authority refuses for now (`authority-unavailable`) | "The authority is not accepting this right now." Never a cause the client cannot establish | Try again later |
| A read went unanswered | "Can't reach the authority · showing what it said at 10:31" | Try again |
| A write went unanswered | "Approval sent · outcome not known" | "Check now", which reads the authority's state; only then send again where that is safe |
| Part of a multi-call action happened | "v5 is stored on the authority, but its checks did not run." | "Run the authority's checks" |
| A key gives no answer | "This key's answer: not authorized." Never "this group's keys" | Ask again with another test key |

**Reconciling a lost write**, with existing reads only:

| Lost write | Settle by | Safe to send again? |
|---|---|---|
| Send | The authority's state lists the version with its hash | Yes: the same content answers "unchanged" |
| Approve, withdraw | The authority's state for that A2UI version | Yes: answers "unchanged" while it still stands |
| Publish, stop publishing | The publications read | Yes: answers "unchanged" |
| The authority's checks | Cannot be read back | Run them again |
| Restore | The authority's state | No: a repeat answers "not withdrawn" |
| Create a group | The publications read | No: a repeat answers "conflict" (outside the designer's flow) |
| Issue a key | Not recoverable: the secret is returned once | Revoke and issue another (outside the designer's flow) |

### Codes and their sentences (D1.1b)

Matched exactly. An unknown code shows "The authority refused, with a reason Composer doesn't recognize" and the raw code under Technical details; nothing the client sent is echoed. A code with several possible causes is worded so as not to assert one.

| Code | Where | Designer wording |
|---|---|---|
| `version-conflict` | Send | "A different v5 is already stored in this project. Send yours as v6." |
| `not-final` | Send | "Only a final version can be sent." |
| `invalid-definition`, `unsupported-contract` | Send | "The authority can't accept this definition." |
| `not-validated`, `stale-validation` | Approve | "The authority's checks for this A2UI version haven't run in this session, or are out of date. Run them again." |
| `conflict` | Approve, publish | "Something else in the project changed. Composer read it again; try once more." |
| `withdrawn` | Publish | "Its approval is withdrawn." |
| `needs-recheck` | Approve, publish | "Rules changed since approval. Check and approve again." |
| `ineligible` | Publish, agent reference check | "Not available to this group now." (The agent side gives this one answer for every reason.) |
| `altered`, `unsafe` | Any | "The authority refused this version." |
| `forbidden` | Any person route | "The authority refused this. Your roles here, as last reported: author. That report can lag." (At least eight causes; never translated to one) |
| `authority-unavailable` | Any | "The authority is not accepting this right now." (An outage, a missing configuration, a build mismatch or a rules change) |
| `none` | Task step | "Missing a screen: no version of Hotel search is offered to this group in A2UI 1.0." |
| `ambiguous` | Task step | "Two compositions could fill the Project setup step for this group; a task needs exactly one." |
| `private-input-unsupported` | Task step | "Hotel search v1 asks for a private value. Agents can't be offered screens that do." (Never "hide the field": a hidden private field gets the same answer) |
| `no-confirmation-contract` | Task, eligible to run | "The confirmation step of Hotel results v5 is not on engineering's reviewed list." |
| `forbidden` | Task, eligible to run | "This key may not start or act on this task." (True of this key, not the group) |
| confirmation `reviewed` / `missing` | Task | "Confirmation step reviewed by engineering for v4" / "not reviewed for v5" |
| confirmation `unresolved` | Task | "Missing a screen: no version is selected for the step that commits." (R29; it is not a review status) |

### The confirmation step on a screen that commits something

A version is **consequential** when one of its actions commits something (`reserve`, `convert`).

- In the workspace: a quiet marker, "Commits a reservation", and a **Confirmation step** section in the Publish panel.
- **When a review is needed:** whenever the exact definition changes. Every new version, even a wording change elsewhere on the screen, needs its own review. The panel says so from the draft onward, so it is not a surprise.
- **When to ask:** once the version is sent, its content is fixed and can be named exactly; that is the moment for "Copy request for engineering". Waiting for the answer before publishing is the safe order; publishing first remains possible, and the dialog says what will happen.
- **What a review checks** (plain text): each material detail is shown beside its own label with exactly the value that will be used; the dialog names what is confirmed; the confirm button sends exactly that action.
- **Who does it today:** engineering, by adding the exact definition to a source-controlled list. Composer reports the result when an agent's answer carries it; it never does the review and cannot know it in advance.

## 4. The status model

Not one line: five small state machines joined by keys (critique §6.1).

| Dimension | Varies by | States |
|---|---|---|
| Content | Version | Draft on a device; final on a device; stored on the authority |
| Checks | Version, place, A2UI version, rules | Pass or fail here; pass or fail on the authority; not run in this session |
| Approval | Version × A2UI version | None; approved; withdrawn; needs checking again; voided |
| Publication | Version × A2UI version × group | None; live; ended by a person, by withdrawal, by a rules change |
| Offer and task | Composition or task × A2UI version × group, at a moment; partly per key | Offered, or another version, or none; screens in place or not; eligible to run or not, and why |

**What the designer sees:** the version picker, **one status sentence** and **at most one primary action** in the toolbar, and the **Publish panel** organized by the designer's questions: This version; Approved for; Published to; Confirmation step (only on a screen that commits something); What agents get. Status sentences and actions by state are in the critique (§6.3); D1.1a implements the device rows, D1.1b the rest. A five-stage line appears only as a one-time explanation of how a version reaches agents, never as status.

## 5. Future certification workflow (not for D1)

Separated into what a person experiences and what makes it safe. **Neither is proposed for implementation.** Today's registry stays as it is; nothing here implies a designer can certify a consequential interface.

**Experience (what a future workflow could look like):**
1. A designer marks a sent version "Ready for confirmation-step review".
2. A reviewer who holds a separate, named review role sees the rendered confirmation for each example, beside the authority's material values, and the checks listed in section 3.
3. The reviewer accepts or declines, with a note. Acceptance applies to that exact definition only.
4. The designer sees the result in the Publish panel's Confirmation step section.

**Architecture (what would have to be true first, decided separately):**
- A reviewed record that the authority trusts as it trusts the source-controlled list today: tamper-evident, tied to the exact definition hash, and outside any author's or publisher's power.
- Separation of duty: the reviewer is never the author, approver or publisher of the same version.
- Renderer re-review when the renderer changes (decision 198's change control).
- Its own security review before any of it.

Until then, the honest message is: "The confirmation step is reviewed by engineering, outside Composer."

## 6. The local demonstration runner (D1.1b; accepted in principle, not authorized)

**Goal.** Let the owner and test designers send, approve and publish a version and see what a synthetic agent group is offered, with every authority answer real, and nothing deployed.

**What exists.** The authority already listens on a loopback HTTP address in every test, and one test hands that address to a separate process. What does not exist is a long-lived process, static serving, a same-origin proxy, person selection, seeding that outlives a test, and custody of keys.

**Boundaries** (critique §10.2, accepted in principle by decision 227):

1. **Bind to loopback explicitly, and check Host and Origin** on every runner endpoint. The runner holds the issuer's signing key and chooses the person for each request; anyone who can reach its port is every seeded person.
2. **Allowlist routes; never forward path prefixes.** Only the admin reads and writes D1.1b uses. Credential issue and rotate return a key and are never reachable from the page.
3. **No agent route is forwarded.** The runner exposes one endpoint of its own that asks discovery and `check_task` with a seeded key and returns the answers. Session and acting routes stay unreachable.
4. **Keys are issued at seeding and never leave the runner.** Two per group, one that may find, start and act, one that may only find, so that key-specific outcomes are visible.
5. **Reseed on every start; keep no state between runs.** A "Reset demonstration" control lives in the harness.
6. **The client has no address setting.** It makes same-origin relative requests only.
7. **The deployable experimental build contains no authority client**, or is refused by the deploy check if it does. A separate local-only artifact, or an enforceable deployment exclusion.
8. **Person switching is harness chrome**, visibly outside the product frame. The product shows only who is signed in and their roles as last reported.
9. **The default test person holds author, approver and publisher**, as the pilot does (decision 127). A second, author-only person exists for the refusal scenario.
10. **Its own location, and an explicit, reviewed adjustment** to the boundary tests' allowlists, separately authorized.

**Never:** a production credential, endpoint or account; a deployed authority; a production authentication shortcut; a connection from the public Composer; a key or signing key in the browser; an authority state inferred from the device.

**Tests it needs:** a foreign Host or Origin is refused; a non-allowlisted route is not forwarded; no response, storage entry or page contains key material; the authority's accepted-origin path is exercised; a restart reseeds; a fault switch can drop a write's response, to test the uncertain state.
