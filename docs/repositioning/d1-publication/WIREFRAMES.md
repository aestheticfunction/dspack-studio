# D1 wireframes and flows

**Revised after the independent critique** ([REVISION.md](REVISION.md)). The lifecycle strip, the Sharing area and every fact the authority does not supply are gone. The version the critique reviewed is at `aff1cdb`; the critique's [prototype](critique/prototype/index.html) draws both treatments side by side.

Low fidelity, for structure and words only. They are not visual designs: Astryx renders the canvas and the shared theme compiler styles the workspace, as they do today. Labels in quotes are proposed wording, provisional until tested with designers (PD7). Annotations are numbered `(1)`.

**Numbers.** The sample world (PD10, PD13) uses the authority's own synthetic test definitions: Hotel search v1 (private member number, kept) and v2 (no member number); Hotel results v1, and v3 and v4, whose confirmation steps are on the reviewed list (the packaged v2 draft is not loaded in the sample world: a draft is numbered above every approved version, PLAN.md §3.1). v5 stands for a designer's new version. The agent group is named by its slug, `concierge-test`, because the authority stores no display name. People are synthetic, and no person or time is shown for any approval or publication: the authority's state reads carry neither.

## W1. The workspace on this device only (D1.1a)

```
┌───────────────────────────────────────────────────────────────────────────────────────────────────────┐
│ COMPOSER  Projects  Library   [ Compositions | Playground | Agents ] (1)  ● Astryx sample · This device only (2) │
├────────────────┬──────────────────────────────────────────────────────────────┬──────────────────────┤
│ Compositions   │ Hotel results  [v5 ▾] (3)  ● Draft on this device · checks pass (4)  [Approve for A2UI 0.9.1…] (5) [Test] [▤] │
│ Structure      ├──────────────────────────────────────────────────────────────┤ Details Checks Publish│
│ [Find…]        │ Example data (Three hotels)(Two)(One · should be refused)…   │                      │
│                │                       Preview A2UI [0.9.1 ▾] (6)  ↶ ↷ ⌖ ⤢ (7)│ This version         │
│ Hotel results  │ ┌──────────────────────────────────────────────────────────┐ │  v5 is a draft on    │
│  v4 Approved   │ │                                                          │ │  this device.        │
│   in the sample│ │      Hotels in Lisbon                                    │ │ Approval (8)         │
│  v5 Draft      │ │      (the canvas: the real rendered screen, Astryx)      │ │  Approved here is on │
│ Hotel search   │ │                                                          │ │  this device only,   │
│  v2 Approved   │ │                                                          │ │  for the Playground. │
│   in the sample│ │                                                          │ │ Publishing and agents│
│  v1 Asks for a │ │                                                          │ │  Needs a connected   │
│   private value│ └──────────────────────────────────────────────────────────┘ │  authority. (9)      │
└────────────────┴──────────────────────────────────────────────────────────────┴──────────────────────┘
```

1. **Three segments**, one frame (decision 91, amended). "Agents" replaces the left panel's Agents tab; on this device it shows the local evaluation, labelled as such. Corpus moves into reference material. The open project's navigation, chip, Export and banners are not drawn in the Library.
2. **One scope label at every width**: which set of compositions this is, and where its truth is kept. Never a second label, never none.
3. **The version picker** replaces the radio pair. Each row carries that version's condensed standing ("v4 · Approved in the sample", "v1 · Asks for a private value").
4. **One status sentence**, at most two clauses, with draft status and checks each in its own clause (decision 27). It is a button that opens the Publish panel.
5. **One primary action, or none**, beside the status at every panel state (decision 69). On a draft whose checks pass, it names the A2UI version it will record (R11). On a failing draft it is "Show what fails"; on a sample version it is "Create draft" or nothing.
6. **The A2UI choice leaves the header** and becomes a preview control here. It no longer silently decides what an approval records, because the approve action names its own A2UI version.
7. **Canvas tools** (undo, redo, select, fit width) move to the example-data row (R12). The panel toggle stays in the toolbar; create draft, run checks and discard live in the picker's menu and the primary action.
8. **Approval on this device** is labelled so, per A2UI version.
9. **The Publish panel in device mode** says what cannot happen here, and why, instead of drawing approval, publication and agents as empty steps waiting to be filled. It replaces "Coming next". No publication control exists.

## W2. An approved version, published, whose task cannot run (D1.1b)

```
┌ Hotel results  [v5 ▾]  ● Published · agents are told they can't run Reserve a hotel   [Stop publishing v5] (1) ┐
└───────────────────────────────────────────────────────────────────────────────────────────────────────────┘
 Publish panel
 This version      [Record] Stored on the authority. It cannot change; the number v5 cannot be used again.
 Approved for      A2UI 0.9.1   Approved                        Withdraw…
                   A2UI 1.0     Not approved                    Approve…
 Published to      [Record] concierge-test · A2UI 0.9.1 · live  Stop…
 Confirmation step [Observed 10:31] The confirmation step of v5 is not on engineering's reviewed list. (2)
                   [Copy request for engineering]
 What agents get   [Observed 10:31, test key concierge-full] (3)
                   concierge-test is offered v5 (the newest published version; v4 is also published).
                   Reserve a hotel: screens in place, not eligible to run.
                   Offered version and review status hold for the whole group; permission to start
                   and act is this key's only.
```

1. The status sentence leads with the outcome for agents, and the one action is the remedy that exists: stopping v5 returns the authority's answer to v4. "Keep v4 for this task instead" is gone: it needs step pinning, which the authority does not have (PD6).
2. **No certify control.** The panel says who reviews the confirmation step and offers only to copy a request.
3. Every observation names its source, the time it was asked and the test key (PD19). No approver name, time or display name is shown: the authority's state reads do not carry them (PD15).

## W3. Send, approve and publish (device approve in D1.1a; the rest D1.1b)

```
 Approve v5 on this device for A2UI 0.9.1? (D1.1a)   Send v5 for approval? (D1.1b)
 ─────────────────────────────────────────            ──────────────────────────────────
 v5 becomes final. It can't change; a further          v5 is locked. It can't change, and the number
   change needs a new draft. v4 is unchanged.            v5 can't be used again in this project, even if
 Recorded on this device only, for A2UI 0.9.1.           the authority's checks fail.
   A2UI 1.0 is approved separately.                    The authority runs its own checks for A2UI 0.9.1.
 It lets the Playground use v5. No agent outside       Nothing is approved or published by sending.
   this page gets anything.                            If a different v5 is already stored, you'll be
 [Approve for A2UI 0.9.1 on this device] [Cancel]        asked to send yours as v6.
                                                       [Send v5]  [Cancel]

 Approve v5 for A2UI 0.9.1? (D1.1b)                  Publish v5 to an agent group (D1.1b)
 ─────────────────────────────────                    ──────────────────────────────────
 You approve this exact version, for agents that      Agent group  [concierge-test ▾]
   speak A2UI 0.9.1. A2UI 1.0 is approved separately. A2UI version [0.9.1 (approved) ▾]
 Approving does not publish.                          [Rule] The authority offers a group the newest
 This screen commits a reservation. Your approval       published version. v4 is published to
   does not include the confirmation-step review,       concierge-test, so v5 replaces it in the answer
   which engineering does outside Composer.             for Reserve a hotel. v4 stays published.
 [Approve for A2UI 0.9.1]  [Cancel]                   [Not known] Whether v5's confirmation step is on
                                                        engineering's reviewed list. Composer can't check
                                                        that before publishing.
                                                      [Observed 10:19, with v4, test key concierge-full]
                                                        Reserve a hotel was eligible to run.
                                                      [Publish to concierge-test]  [Cancel]
```

The device dialog names its A2UI version in its title, its body and its button, and its success notice says "Approved on this device for A2UI 0.9.1" (R11). The publish dialog keeps rule, not known and observed apart (PD6), and makes no statement about the review status of the version being published (AC25).

## W4. Agents and tasks (D1.1b for the version in view; D1.2 in full)

```
┌ Agents and tasks   Agent group [concierge-test ▾]  A2UI [1.0 ▾]  Asked with [concierge-full ▾]  [Ask again] ┐
│ [Observed] Asked at 10:31 with test key concierge-full. An answer holds for that moment; it is not a reservation. │
│                                                                                                     │
│ Reserve a hotel                                       Missing a screen · Not eligible to run (1)    │
│   1 Hotel search    No usable screen. [Record] Hotel search v2 is published to this group for       │
│                     A2UI 0.9.1 only. (2)                                                             │
│   2 Hotel results   v4 (only version published for 1.0)                                              │
│                                                                                                     │
│ Convert an estimate to a project                      Missing a screen · Not eligible to run         │
│                                                                                                     │
│ Publication records for concierge-test [Record] (3)                                     [Raw answer ▸] │
└─────────────────────────────────────────────────────────────────────────────────────────────────────┘
```

1. A step with no usable screen makes the task **not** structurally ready; the plan's "Ready · cannot complete" for this case could not occur. The two words are "Screens in place" and "Eligible to run", never merged, and "eligible" never promises that a run will succeed (PD7).
2. The agent's answer says only that there is no usable screen; any finer reason ("for 0.9.1 only") comes from the publication records and is labelled as a record.
3. The group's publication records sit at the foot of this view, replacing the Sharing area. A live record is not always an offer (a version that asks for a private value is never offered).

**As built in D1.2** ([d12/DESIGN.md](d12/DESIGN.md), section 3): the view is the existing Agents segment, and the ask row is Agent group, Test key, the workspace's own A2UI control and **Ask now** (the one primary action, replacing "Ask again"). Under it:
- the key's fact;
- earlier answers in this page, as chips;
- the answer's source, its time, and "Put together from separate requests, one after another: not one snapshot".

The answer itself comes in three parts:
- **Tasks:** one card per task. Each step shows its exact selected version as a link, or its own blocking sentence; every blocking step is listed, not only the first.
- **Offered:** per composition, the exact versions offered.
- **Publication records.**

The raw answer is not shown. The device's own evaluation stays, under a closed disclosure. At 820 and 390 px the ask row stacks.

## W5. Publication records (D1.2)

The plan's project-level Sharing area is withdrawn (critique §4.5). A group's records are read where the group is looked at, in W4:

```
 Composition      Version · A2UI      Publication record
 Hotel search     v2 · 0.9.1          live
 Hotel results    v4 · 0.9.1, 1.0     live
 Hotel results    v5 · 0.9.1          ended by a person
```

Records show why a publication ended (ended by a person, approval withdrawn, a rules change) and never who or when. Key counts appear only for a publisher or tenant admin, because the authority refuses that read to anyone else (PD11). Groups and keys are not administered here.

**As built in D1.2:** records are a list under the answer, each labelled RECORD with its composition, version, A2UI version and state ("live", or why it ended), followed by "A record says what was published to the group. What its agents are offered also depends on the A2UI version asked and on each version's approval now." Key counts are not shown: the runner's session read reports each group's two synthetic keys by label and scope, and no administrator view was built.

## W6. Phone, 390 px (D1.1a)

```
┌──────────────────────────────┐
│ ≡  COMPOSER                  │
│ [Compositions|Playground|Agents]│
│ ● Astryx sample · This device only │ (1)
├──────────────────────────────┤
│ Hotel results  [v5 ▾]        │
│ ● Draft · checks pass   [▤]  │ (2)
│ [Approve for A2UI 0.9.1…]    │
├──────────────────────────────┤
│   Hotels in Lisbon           │
│   (canvas)                   │
└──────────────────────────────┘
```

1. The scope label keeps its own short row (decision 100 allows the taller header). Every target is at least 44 px high.
2. Panels become bottom sheets with focus contained and returned. The canvas frame is measured from the top of the page (decisions 26 and 30).

## Flows

### F1. From draft to an agent group (D1.1b)

```
Draft v5 ─▶ checks pass here ─▶ Send for approval ─▶ On the authority · its checks pass · not approved
                                    │                      │
                     version-conflict: send as v6           ▼
                                                    Approve for A2UI 0.9.1 ─▶ Publish to concierge-test
                                                                                  │
                                                       What agents get (observed, dated, with the key)
```

### F2. Withdraw and restore (D1.1b)

```
Approved v5, published ─▶ Withdraw approval… (asks for one of five reasons; covers every A2UI version;
                                              ends every publication of v5)
                       ─▶ Approval withdrawn · no agent gets it ─▶ Restore approval… (per A2UI version;
                          a new approval; the other A2UI version reads "voided") ─▶ Publish again
```

### F3. This device only (D1.1a)

```
Sample world ─▶ Playground: Reserve a hotel runs to its simulated end, no editing, no approval
Draft v5 ─▶ checks pass ─▶ Approve for A2UI 0.9.1 on this device ─▶ "Approved on this device for A2UI 0.9.1"
                                                                  ─▶ Publish panel: "needs a connected authority"
```

### F4. A write whose answer was lost (D1.1b)

```
Approve sent ─▶ no answer ─▶ "Approval sent · outcome not known" [Check now]
             ─▶ read the authority's state for that A2UI version ─▶ approved, or not; only then offer to send again
```

## Interaction states

| Feature | Loading | Empty | Error or refused | Success | Partial | Uncertain | Conflict | Ended |
|---|---|---|---|---|---|---|---|---|
| Status sentence (D1.1a) | "Checking…" | A new draft: "Draft on this device" | "Draft on this device · 2 examples fail" with "Show what fails" | "Approved on this device for A2UI 0.9.1" | Approved for 0.9.1, not 1.0: said in the panel | n/a | n/a | "Approval withdrawn on this device" with "Restore…" |
| Device approve (D1.1a) | Button busy; dialog stays | n/a | The rule that blocks it, with the fix | Notice names the A2UI version | n/a | n/a | n/a | n/a |
| Sample world (D1.1a) | "Loading the sample…" | n/a | A device version collides with a sample version: kept, named | First run completes | n/a | n/a | Named collision | n/a |
| Send (D1.1b) | Busy | n/a | Closed code's sentence, not asserting one cause | "On the authority · not approved" | "Stored, but its checks did not run" with "Run the authority's checks" | "Sent · outcome not known" with "Check now" | `version-conflict`: "Send as v6" | n/a |
| Approve (D1.1b) | Busy | n/a | `forbidden`: roles as last reported, "Copy approval request" | "Approved for A2UI 0.9.1" | n/a | "Approval sent · outcome not known" | `conflict`: re-read, ask again | "Needs checking again" after a rules change; "voided" after a restore of another A2UI version |
| Publish (D1.1b) | Busy | "No agent groups in this project yet. A publisher creates them." | Closed code's sentence | Record: live | Live for one group, not another | "Publish sent · outcome not known" | `conflict`: re-read | Ended by a person, by withdrawal, by a rules change |
| What agents get (D1.1b) | "Asking with concierge-full…" | "Nothing to ask yet: agents are only offered a published version" | "Can't reach the authority · showing what it said at 10:31" | Observed, dated, with the key | Screens in place, not eligible to run, with the step | n/a | n/a | n/a |
