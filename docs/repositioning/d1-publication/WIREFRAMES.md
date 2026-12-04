# D1 wireframes and flows

Low fidelity, for structure and words only. They are not visual designs: Astryx and the shared themes stay as they are. Labels in quotes are proposed wording. Annotations are numbered `(1)`.

The examples use the synthetic sample: Hotel results, Hotel search, the task "Reserve a hotel", a synthetic agent group "Concierge agents (test)" and synthetic people (Rae, Sam). Version numbers follow the local authority's test definitions, where the reviewed confirmations are Hotel results v3 and v4 and Conversion review v2 and v3; v5 stands for a designer's new, unreviewed version. The browser sample's own numbering (v1, v2) is different and is not meant to match.

## W1. The workspace with the lifecycle strip (recommended direction A)

```
┌──────────────────────────────────────────────────────────────────────────────────────────────┐
│ COMPOSER   Astryx sample ▾ (1)   Compositions · Tasks · Sharing · Design system      Settings│
│                                                       ● Local test authority (synthetic) (2) │
├────────────────┬────────────────────────────────────────────────────────┬────────────────────┤
│ Compositions   │ Hotel results    v2 Draft ▾ (3)                [Test]  │ v2 · Lifecycle (5) │
│ [Find…]        │ ┌────────────────────────────────────────────────────┐ │                    │
│                │ │ Draft ✓ ─ Checks ✓ ─ Approved ○ ─ Shared ○ ─ Agents ○ │ │ ✓ Draft            │
│ Hotel results  │ │ "Ready to approve"                              (4) │ │   Changed from v1: │
│  v1 Approved   │ └────────────────────────────────────────────────────┘ │   2 texts          │
│  v2 Draft  ◀   │ Example data: [Three hotels] [Two] [One · refused] …   │ ✓ Checks pass      │
│ Hotel search   │ ┌────────────────────────────────────────────────────┐ │   5 of 5 examples  │
│  v1 Approved   │ │                                                    │ │ ○ Approved         │
│ Conversion …   │ │            Hotels in Lisbon                        │ │   [Ask for         │
│  v1 Draft      │ │            (the canvas: the real rendered screen)  │ │    approval…] (6)  │
│                │ │                                                    │ │ ○ Shared           │
│ [+ New         │ │                                                    │ │   after approval   │
│  composition]  │ │                                                    │ │ ○ Agents           │
│                │ └────────────────────────────────────────────────────┘ │   Used in: Reserve │
│                │                                                        │   a hotel, step 2  │
└────────────────┴────────────────────────────────────────────────────────┴────────────────────┘
```

1. **The project switcher holds the scope.** The Library's compositions belong to the open project; the Astryx sample becomes an example project. (Owner decision O2.)
2. **The connection indicator.** One of: "This device only", "Local test authority (synthetic)", or, never in D1, a real authority. Server stages (Approved on the server, Shared, Agents) are drawn only from a connected authority's answers. With "This device only", they read "Not connected: approval here is on this device only; sharing needs an authority."
3. **The version picker** replaces the radio pair; it lists every version with its stage.
4. **The lifecycle strip** is one line under the title. Each stage is ✓ (done), ○ (not yet), ✕ (blocked, with a reason) or ↺ (ended: withdrawn, unshared). The phrase under it is the one next step.
5. **The lifecycle panel** is the inspector's first tab for a version. Each stage says what happened, who did it and when, and the action for the next step.
6. **Ask for approval** would send the version to an approver. The authority has no review request today (CAPABILITIES in PLAN.md, owner decision O8), so in D1.1 this is **Approve…**: it succeeds for a person holding the approver role and is refused, with the reason, for anyone else. With one person holding every role the dialog says so (W3).

## W2. An approved version, shared, with a step that cannot complete

```
┌ Hotel results  v5 Approved ▾ ───────────────────────────────────────────────────────────────┐
│ Draft ✓ ─ Checks ✓ ─ Approved ✓ 0.9.1 · 1.0 ─ Shared ✓ 1 group ─ Agents ✕ (1)               │
│ "Agents can find it, but cannot complete Reserve a hotel"                                   │
└─────────────────────────────────────────────────────────────────────────────────────────────┘
 Lifecycle panel
 ✓ Approved for A2UI 0.9.1 by Rae (approver), 4 Dec 10:12
 ✓ Approved for A2UI 1.0 by Rae (approver), 4 Dec 10:13
 ✓ Shared with Concierge agents (test) · 0.9.1 · since 4 Dec 10:20        [End sharing…]
 ✕ Agents (2)
   Concierge agents (test) can find v5.
   Reserve a hotel: ready, but cannot complete.
   ┌──────────────────────────────────────────────────────────────────────────────────┐
   │ Confirmation not reviewed for this exact version (3)                             │
   │ This screen asks a person to confirm a reservation. Before an agent may complete │
   │ it, the confirmation's exact version must be reviewed and added to the reviewed  │
   │ list. That review is done by engineering, outside Composer. v3 and v4 are        │
   │ reviewed. [What a review checks]  [Keep v4 for this task instead…] (4)           │
   └──────────────────────────────────────────────────────────────────────────────────┘
```

1. The A2UI versions it is approved for are named in the strip, not hidden in a header control.
2. **Agents** shows the authority's answer for each group it is shared with, translated (PUBLICATION.md, section 4).
3. **No certify button.** The designer learns what blocks completion and who can lift it. Wording avoids "you can certify".
4. Only shown if the owner decides how a task chooses between versions (O6). Today the authority selects the highest matching version without fallback, so sharing v5 makes the task not completable even though v4 is reviewed and shared. The panel must say that plainly, and the Share dialog must say it before v5 is shared.

## W3. Approve, and share

```
 Approve v2 of Hotel results                         Share v2 with an agent group
 ───────────────────────────────                     ─────────────────────────────────
 What you approve                                    Agent group   [Concierge agents (test) ▾]
   This exact version. It can never change.          A2UI version  (•) 0.9.1   ( ) 1.0 (1)
   Further changes need a new draft.
 For agents that speak                               What happens
   [✓] A2UI 0.9.1   [ ] A2UI 1.0 (1)                   Agents in this group can find v2 when they ask.
 What stays                                            v1 stays shared until you end it. (2)
   v1 stays approved and shared as it is.              Sharing ends by itself if the approval is
 Where this is recorded                                withdrawn, and does not come back.
   Local test authority (synthetic) (2)              This screen confirms a reservation:
 You hold the approver role in this project.           agents can find it but cannot complete
                                                       Reserve a hotel until its confirmation
 [Approve v2]   [Cancel]                               is reviewed. (3)
                                                     [Share v2]   [Cancel]
```

1. Approval and sharing are per A2UI version, so both dialogs ask. Only versions the version was approved for are offered when sharing.
2. Every sentence is a consequence the server enforces. The dialog states where the record goes; with "This device only" the Share dialog is not offered at all.
3. Shown only when the version carries a consequential action and its exact definition has no reviewed confirmation. It does not block sharing; it sets the expectation.

## W4. The agent view

```
┌ Tasks · as Concierge agents (test) see them   A2UI [0.9.1 ▾]   Asked 10:31 [Ask again] (1) ──┐
│                                                                                              │
│ Reserve a hotel                                   Ready · cannot complete                    │
│   1 Hotel search   v1   ✕ Not shared with this group               [Open v1]   (2)           │
│   2 Hotel results  v5   ✓ Found · ✕ its confirmation is not        [Open v5] [Why?]         │
│                         reviewed for v5                                                      │
│                                                                                              │
│ Convert an estimate to a project                  Can complete                               │
│   1 Estimate review ✓   2 Project setup ✓   3 Conversion review v3 ✓ confirmation reviewed  │
│                                                                                              │
│ Compositions this group can find (4)                                     [Machine view ▸] (3)│
└──────────────────────────────────────────────────────────────────────────────────────────────┘
```

1. The view is the authority's answer at a moment, asked with a synthetic credential for that group; it is not a reservation. "Ask again" re-asks.
2. Each "no" names its cause in designer terms and links to the version that causes it. A step is never shown as found because a local approval exists.
3. **Machine view** shows the raw discovery and `check_task` answers for agent builders; it is behind a disclosure.
4. Only the group's exact versions; another group's are never listed.

## W5. Sharing (project level)

```
┌ Sharing ───────────────────────────────────────────────────────────────────────────────────┐
│ Agent groups                                                                               │
│   Concierge agents (test)   2 keys (synthetic)   Shares: 4 versions   [Open]               │
│   Back-office agents (test) 1 key  (synthetic)   Shares: 3 versions   [Open]               │
│                                                                                            │
│ Concierge agents (test)                                                                    │
│   Hotel results v5 · 0.9.1        shared 4 Dec 10:20 by Sam (publisher)  [End sharing…]    │
│   Hotel search  v1 · 0.9.1        ended: approval withdrawn 4 Dec 11:02   (1)               │
│                                                                                            │
│ Groups and keys are managed by a project administrator. (2)                                │
└────────────────────────────────────────────────────────────────────────────────────────────┘
```

1. Ended shares stay visible, with why they ended (withdrawn, ended by a person, ended by a system change). They are never revived.
2. Creating groups and issuing keys is out of D1's designer flow; in the local demonstration they are seeded.

## W6. Phone (390 px)

```
┌──────────────────────────────┐
│ ≡  Hotel results   v2 ▾      │
│ Checks ✓ · Not approved ›(1) │
├──────────────────────────────┤
│                              │
│   Hotels in Lisbon           │
│   (canvas, first screen)     │
│                              │
├──────────────────────────────┤
│ [Examples] [Lifecycle] [Test]│ (2)
└──────────────────────────────┘
```

1. The strip collapses to the furthest stage reached plus the next one; tapping opens the lifecycle sheet.
2. Panels become bottom sheets with focus contained, as the M1 review required for drawers.

## Flows

### F1. From draft to an agent that can find it (local test authority)

```
Draft v2 ─▶ Run checks ─▶ Checks pass ─▶ Ask for approval ─▶ Approver approves (0.9.1)
   │                                                         │
   │ checks fail: stays a draft, reasons per example         ▼
   ▼                                                    Share with a group ─▶ Agent view:
 fix ─▶ run again                                                             "found", per task
                                                                              ready / can complete
```

### F2. Withdraw

```
Approved v2, shared ─▶ Withdraw approval… (states: "Ends every share of v2. Agents stop finding it
                                           on their next request. Shares never come back by themselves.")
                    ─▶ Lifecycle: Approved ↺ withdrawn · Shared ↺ ended · Agents ✕
                    ─▶ Restore approval… = a new approval ─▶ Share again (a new share)
```

### F3. Not connected

```
This device only ─▶ Approve on this device (labelled) ─▶ Lifecycle: Approved ✓ "on this device"
                                                         Shared ○ "needs an authority"
                                                         Agents ○ "local evaluation only" ─▶ Agents tab (local)
```

## Interaction states

| Feature | Loading | Empty | Error | Success | Partial |
|---|---|---|---|---|---|
| Lifecycle strip | Stages show "Asking the authority…" | A new draft: only Draft ✓ | "The authority did not answer; nothing has changed" with Retry; server stages shown as unknown, never as done | Each stage ✓ with its record | Approved for 0.9.1 but not 1.0: both shown |
| Approve | Button busy, dialog stays | n/a | Refusal translated (no role, version changed, system change under way) | "Approved for A2UI 0.9.1 by you" | n/a |
| Share | Busy | No groups: "No agent groups in this project yet. A project administrator creates them." | Refusal translated | "Shared with … since …" | Shared with one group, not another |
| Agent view | "Asking as Concierge agents (test)…" | "This group finds nothing yet" with what to share | "Authority unavailable"; last answer kept and dated, marked old | Per task: ready / can complete | Ready but cannot complete, with the step |
| Connection | "Connecting to the local test authority…" | "This device only" | "Could not reach the local test authority" with how to start it | "Local test authority (synthetic)" | n/a |
