# Independent designer-first browser review: D1.1a

**Decision: ACCEPT WITH CONDITIONS.** Two small corrections before integration (section 12); neither needs a redesign.

| | |
|---|---|
| Reviewed | PR #163, head `e56377cc3a73941ec97f1bc17d2113da18f9fe1a`, base `8e86b83dabccb0880d22ec045b2cdca644f9149c` |
| CI | Run 47388810854 on that head: `test` and `protocol-p0` succeeded, `production-hosted-ai-off` skipped |
| Compared against | The same experimental build at the base (the "before"), the accepted critique and its compact prototype ([../critique/](../critique/)), and the revised plan ([../PLAN.md](../PLAN.md)) |
| Scope | D1.1a only: device-only workspace. No authority connection, no publication, no S1–S3 review, no security audit |
| Not human research | Everything here is one reviewer driving a browser. It is not a usability session and says nothing about what designers will do. Section 13 lists what only people can settle |

How this was done: the experimental Composer was built at the exact head and at the base, served locally, and driven with fresh browser profiles. The first visit was made before opening the implementation record's walkthrough. All work was done directly in one session: no subagents, helper passes, councils, other models or paid inference, and no installations, hooks or telemetry. The pinned definitions applied were gstack `e4a69b0` (design-review, report only; plan-design-review) and pstack `4d5593e` (experience-first, subtract-before-you-add, model-the-domain, prove-it-works). No tracked application file was changed.

Throughout, **Observed** marks what the browser did or what was measured, and **Judgment** marks a design opinion.

---

## 1. Executive product assessment

D1.1a is a material improvement. It reads as a design tool with a governed status line, where the base read as a governance workbench with a canvas in it.

What changed for a designer, in order of importance:

1. **The first run succeeds.** A fresh profile completes "Reserve a hotel" at A2UI 0.9.1 with no editing and no approval, ending on "Reserved (simulated) · … Nothing was booked or paid." Before, the first task a designer tried could not run.
2. **One line says where a version stands.** A picker, one status sentence and at most one next action replace version radios, a disclosure and overlapping inspector sentences. Keyboard distance to the next action fell from 28 Tab stops to 10.
3. **The Library stopped borrowing the project's chrome.** With a project open, the Library's canvas starts at 176 px; before it started at 376 px (779 px on a phone) under the project's navigation and two banners.
4. **Approval words are qualified.** "Approved in the sample", "Approved on this device for A2UI 0.9.1", "Not published" appear consistently; I found no control or sentence that claims external publication or certifies a confirmation step.
5. **Existing work survives.** Device versions, drafts and withdrawals made in the base build load unchanged, and each sample version held back by a collision is named.

Two defects need correcting before integration. Both are small and both are regressions against the base:

- **"Create draft" disappears in two states**, so a designer cannot start editing: every sample version when previewing A2UI 1.0 on a fresh profile, and any withdrawn version.
- **The canvas bound at 1280 × 800 is exceeded** (214 px against the 200 px bound; 172 px before) for Estimate review, and for any checked draft under full font hinting.

Neither was caught by the suites, for reasons given in section 9.

### Before and after

Same sample, same viewport, fresh profiles; "before" is the base build. All figures measured for this review.

| | Before | After |
|---|---|---|
| First task tried in the Playground | "Reserve a hotel" cannot run until a private field is fixed and approved | Runs to the end with no editing and no approval |
| Where a version's standing is said | Version radios, a disclosure, the checks pill and several inspector sentences | One sentence beside the picker, detailed in one panel |
| Next step | In the inspector; 28 Tab stops from the skip link to the first action | One action beside the sentence; 10 Tab stops |
| Library with a project open, canvas top | 376 px at 1440; 779 px at 390, under project navigation and two banners | 176 px at 1440; 362 px at 390; no project chrome |
| Phone first visit, canvas top | 460 px | 362 px |
| Phone, returning | 412 px (443 px at A2UI 1.0) | 340 px (350 px at A2UI 1.0) |
| Desktop, canvas top | 172 px | 176 px (214 px in the cases of condition C2) |
| Approval words | "Approved", "Needs approval for 0.9.1" | "Approved in the sample", "Approved on this device for A2UI 0.9.1" |
| Approving a draft | "Approve v2 on this device?", with no A2UI version named | A dialog that names the A2UI version, and a result that repeats it |
| Create draft | Offered on every approved version without a draft | Missing in two states (condition C1) |

![Before: Library, first visit, 390](screens/before-library-first-visit-390.jpg)
![After: Library, first visit, 390](screens/14-library-first-visit-390.jpg)

**Judgment.** The after state is better on every row but the last two desktop ones, and those are the two conditions.

---

## 2. Exact reviewed head

| Check | Result |
|---|---|
| Head built and served | `e56377cc3a73941ec97f1bc17d2113da18f9fe1a` (`pnpm --filter composer build:experimental`) |
| "Before" build | Base app code at `8e86b83` (no app, package or e2e difference from the build used for the accepted critique) |
| CI on the head | Run 47388810854, event `pull_request`, `head_sha` equal to the head, conclusion `success` |
| Experimental browser suites (CI log) | 378 run: **377 passed, 1 skipped** |
| Default artifact (CI log, and rebuilt locally) | `check-default-artifact: 30 files clean of 85 markers` |
| Composer unit tests (CI log) | 873 passed, 56 files |
| Experimental unit tests (run locally, `vitest run experimental`) | 462 passed, 32 files |
| Typecheck, historical protocol checks | CI steps succeeded |
| `apps/authority`, `packages/`, packaged sidecar | No difference between base and head; sidecar SHA-256 `7805235b…5381` identical at base, head and `packages/contracts` |
| Reviewed Hotel results definitions | Browser's Technical details show v3 `f58f9c98aa9d` and v4 `1fb2f07fc2a4`, the registered hashes' prefixes in `apps/authority/src/confirmation-contracts.ts`; `sample-world.test.ts` asserts the full hashes and passes |

---

## 3. Uncoached first visit (before reading the walkthrough)

**Observed, 1440 × 900, fresh profile.**

- The landing page is still the Projects home. An experimental banner offers "Open the Library" and "try a journey in the Playground". The Library is one click away.
- The Library shows one header row: Projects, Library, the segments Compositions / Playground / Agents, the label "Astryx sample · This device only", Settings.
- The version bar reads: **Hotel results · v4 · "Approved in the sample" · Create draft · Test in Playground · ⋯ · A2UI 0.9.1 · fit width · two panel buttons.** The canvas frame starts at 176 px and the rendered screen dominates.
- The Compositions panel lists five compositions with standing badges ("v4 · Approved in the sample", "v1 · Asks for a private value", "v1 · Draft").
- One failed request on load, to `http://localhost:8787/` (the local-agent probe). The base build makes the same request.

![Library, first visit, 1440](screens/01-library-first-visit-1440.jpg)

**Judgment.**

- *What it communicates:* a library of screen designs with a live preview and a status. The purpose ("screens an agent can fill with data") is carried by the composition summaries and the Playground segment, not by the Library itself. A designer who never opens the Playground would understand "versioned screens", not "screens for agents". This is acceptable for the Library; the Projects banner and the Playground carry the rest.
- *Next action:* "Create draft" beside the status is discoverable and correctly quiet. "Test in Playground" beside it is the better first action for a newcomer, and it is there.
- *Design tool or workbench:* design tool. The remaining governance vocabulary is confined to the status sentence and the Publish panel.
- *Against the compact prototype:* the implementation matches the prototype's structure (picker, one sentence, one action, Publish panel) and is more honest than the prototype about A2UI versions. It is wordier in the Publish panel than the prototype was.
- *Repetition:* "Compositions" names the segment, the panel tab and the panel button at once. Minor.

---

## 4. Workspace and information architecture

| Item | Observed | Disposition |
|---|---|---|
| Segments | Compositions, Playground, Agents; one is current; present in every Library view | Met |
| One truthful scope | "Astryx sample · This device only", once, in the header. It is a label, not a project switcher, and nothing suggests compositions are stored per project | Met. It clarifies scope; it does not add project-scoped persistence, and it does not claim to |
| No duplicated project navigation or banners | With the shadcn/ui example open, the Library header has no project navigation, project chip, example banner or notice. "Projects" returns to the open project | Met. Canvas at 176 px (before 376 px; 779 px at 390) |
| Corpus as reference | "Reference corpus" link in the Compositions panel; "Back to compositions" returns | Reachable, but 2,756 px down a panel 841 px high on a first visit (below the block list and the guide). See minor refinements |
| Version picker | One `select`; rows grouped by standing, newest first | Met |
| One status sentence | At most two clauses; opens the Publish panel | Met |
| At most one primary action | Exactly one `data-primary` control in every state measured (72 states × 2 hinting modes) | Met |
| Publish panel | "This version", "Approval" (per A2UI version), "Simulated agents on this device", "Publishing and agents", "How a version reaches agents" | Met |
| Authoring and canvas controls | Example chips, Select, fit width, undo/redo, Structure, inspector tabs all present | Met, with the exception in condition C1 |
| Subtracted, not added | Removed: version radios, "Not approved" disclosure, header A2UI control, "Coming next", three destination buttons, project chrome in the Library, the checks pill from the bar. Added: scope label, Publish tab | Net subtraction |

**Relocated controls (observed).**

- *Test in Playground* is in the bar on wide and medium layouts. At 820 and 390 it is inside the Publish panel only (status → panel → button: two taps, where the base had it in the phone bar).
- *The ⋯ version menu* (Withdraw / Restore) is in the bar on wide layouts and in the inspector's head on narrow ones.
- *Create draft* exists only as the bar's primary action. When another action takes that slot, it is not offered anywhere (condition C1).
- *Undo and redo* sit in the canvas tools for drafts and in the inspector head when the inspector is open.

**Judgment.** The relocation is sound except for Create draft. Moving Test in Playground off the phone bar is a fair trade for a readable status row, and the Playground segment is always one tap away.

**Layout shift worth knowing (observed).** At 1440, pressing the status sentence with the Compositions panel open leaves both panels open: the canvas drops from 176 to 252 px and narrows to 820 px (56.9%). The base measured 210 px in that state. No bound is set at 1440, and at 1280 the Library closes the other panel instead. Minor.

---

## 5. First successful experience and sample approvals

### A2UI 0.9.1, fresh profile

**Observed.**

- Playground: "Reserve a hotel — Ready: Hotel search v2 · Hotel results v4", with the one accent button.
- Typed Lisbon, 2027-03-12, 2027-03-15, 2 guests → results (v4) → "Review your reservation".
- The confirmation shows Reservation 1, Hotel, Area, Destination, Check-in, Check-out, "3 nights, 2 guests", USD 142 per night, Total USD 426. These are the synthetic material details, derived on the device.
- Final state: "Reserved (simulated) · Casa do Rio · 2027-03-12 to 2027-03-15 · $426 · Nothing was booked or paid." The chrome shows "v4 · exact version" and "Simulated · nothing is booked".
- No edit and no approval was needed. Sample approvals are labelled "Approved in the sample" in the bar, the list, the picker, the Publish panel and Technical details.
- Hotel search v1 remains: "Approved in the sample · asks for a private value", no Test button, and the Publish panel says "Not usable by agents: it asks for a private value."
- Estimate conversion keeps its hands-on path: the Playground names the blocking draft, the Library offers "Approve for A2UI 0.9.1…", and after three approvals the task starts.

![Reserve a hotel, confirmation step](screens/04-reserve-hotel-confirmation-1440.jpg)
![Reserve a hotel, completed](screens/05-reserve-hotel-completed-1440.jpg)

**Judgment.**

- Nothing suggests a real reservation or payment. The one sentence to watch is inside the reviewed definition itself: the confirmation dialog ends "Payment is taken when you reserve." It is immediately framed by "Simulated · nothing is booked" and the closing sentence, and it cannot change without changing a registered hash. Put it to people (section 13).
- The estimate path reveals one blocker at a time, so three approvals take three round trips (12 clicks). Listing all three blockers at once would shorten it. Minor.

### A2UI 1.0, fresh profile (no fixture approvals)

**Observed.**

- Playground: both tasks "Cannot run yet". For each sample version: "A person has not approved it for A2UI 1.0. Passing checks at 1.0 does not approve it."
- Library: "Approved in the sample for A2UI 0.9.1 · not for A2UI 1.0", primary action "Approve for A2UI 1.0…", list badges "Not approved for A2UI 1.0". Agents view: "Eligible (0) · Not eligible (8)".
- The Publish panel adds: "Each A2UI version is approved separately. v4 is approved in the sample for A2UI 0.9.1; that approval does not carry over."
- **There is no "Create draft" control anywhere** in this state, at 1440, 820 or 390 (condition C1).

![A2UI 1.0, first visit](screens/07-a2ui-1.0-library-first-visit-1440.jpg)

**Judgment.** The protocol restriction is honest and understandable: the sentence names both versions and the action names the one being approved. The first visit at 1.0 is a dead Playground until four versions are approved one by one, which is the correct consequence of the rule and is explained where it happens. The browser suites at 1.0 never see this state, because their fixture approves the four sample versions for 1.0 first (documented in `e2e/a2ui-version.ts`); the one test that would is skipped at 1.0 by design. That is why C1 was not caught.

---

## 6. Approval and publication comprehension

Each state the brief asks to distinguish, and where the interface says it (all observed):

| State | Status sentence | Elsewhere |
|---|---|---|
| Approved in the sample | "Approved in the sample" | Picker group, list badge, Publish: "v4 came with the sample, approved in the sample" |
| Approved on this device | "Approved on this device for A2UI 0.9.1" | Result notice: "Approved on this device for A2UI 0.9.1: v5 can't change now, and v4 stays available. Nothing is published." |
| Approved for a particular A2UI version | "… for A2UI 0.9.1 · not for A2UI 1.0" | Publish "Approval" lists each A2UI version separately; the dialog: "A2UI 1.0 is approved separately" |
| Not published | (not in the sentence) | Publish: "Not published. Publishing needs a connected authority, and this workspace isn't connected to one. Nothing here is published, and no agent outside this page can find or use a version." |
| Available for local agent evaluation | (not in the sentence) | Publish: "Simulated agents on this device: Eligible for agents on this device."; Agents view: "Eligible for local agent evaluation (n)" |
| Server approval and publication | Absent | No send, publish, connect or review control exists. "How a version reaches agents" describes the three steps as happening on a connected authority |

The approval dialog is a native modal, labelled "Approve v5 on this device for A2UI 0.9.1?". Its body: the version becomes final; other versions stay; "Recorded on this device only, for A2UI 0.9.1"; "It lets the Playground use v5. Nothing is published, and no agent outside this page gets anything."; and for a committing screen, "This approval does not cover a review of its confirmation step."

![Approval dialog](screens/10-approve-dialog-1280.jpg)
![Publish panel](screens/02-publish-panel-1440.jpg)

**No control or sentence implies external publication or certification of a confirmation.** I looked through the bar, picker, Publish panel, dialog, result notices, withdraw and restore confirmations, the Agents view (including "Resolve as a local agent" and Technical details) and the Playground.

**Wording I would change (judgment; all minor).**

| Where | Now | Problem | Suggested |
|---|---|---|---|
| Publish, agents headline | "Eligible for agents on this device. Not published: no agent can find it yet." | The second sentence appears to contradict the first, and "yet" promises a future | "Simulated agents on this device can use it. Not published: no agent outside this page can find it." |
| Publish, "needs a connected authority" | "Publishing needs a connected authority, and this workspace isn't connected to one." | Accurate, but "authority" is never glossed for a designer, and the sentence is the designer's only clue to what comes next | "Publishing needs a connected authority: a server your organization runs that approves and publishes versions. This workspace isn't connected to one." |
| "How a version reaches agents" | "On a connected authority, all three happen there." | An authority holds no drafts, so step 1 does not happen there, and sending is missing | Leave for D1.1b, where the send step is real |
| Agents view rows | "Exact approved version available · not published" | A bare "approved" with no "in the sample" or "on this device". The view's heading qualifies it, the rows do not (AC10 reads "every approval on screen") | "Approved in the sample · not published" / "Approved on this device · not published" |
| Publish at A2UI 1.0, private version | "v1 is approved in the sample for A2UI 0.9.1 · asks for a private value; that approval does not carry over." | The status sentence is spliced into prose | Use the first clause only |

---

## 7. Existing users and sample migration

Method: user state was created in the **base build** as a user would have (through its interface), then the server was swapped to the review build under the same origin and the same live browser context, so localStorage and IndexedDB both carried over.

| Scenario (made in the base build) | Observed in the review build |
|---|---|
| Fresh profile | Hotel search v1, v2; Hotel results v1, v3, v4; the packaged Hotel results v2 draft is not loaded |
| Device **Hotel search v2**, approved (a number the sample also uses) | Kept as "v2 · Approved on this device for A2UI 0.9.1". The sample's v2 is not loaded. Notice: "Your Hotel search v2 on this device has the same number as the sample's. Yours is kept; the sample's v2 is not loaded." Playground: "Ready: Hotel search v2 · Hotel results v4", using the user's v2 |
| Edited **Hotel results draft v2** | Kept as "v2 · Draft on this device · checks pass". The sample's v3 and v4 are not loaded; one notice each. Playground: "Ready: Hotel search v2 · Hotel results v1" |
| Device **Hotel results v2**, approved | Kept; the sample's v3 and v4 load above it. Picker: sample v4, v3 / device v2 / sample v1 |
| **Withdrawn** Hotel results v1 | Still "Approval withdrawn on this device", primary "Restore approval…" |
| Stored definitions | `versions` and `drafts` records byte-identical before and after loading. No renumbering, no replacement |

![Returning profile with a draft that collides](screens/19-returning-draft-v2-notice-1440.jpg)

**Disposition: met.** User work is preserved, exclusions are explained, nothing is silently replaced or renumbered, and the zero-edit journey does not override existing work (the returning designer with a draft v2 keeps the older confirmation until they act).

**Judgment (minor).** The notices sit in the Compositions panel below the list, about 1,070 px down a 900 px window, so a returning designer may not see why v3 and v4 are missing. They also do not say how to load the sample's versions (approve or discard the draft), and two near-identical notices appear for v3 and v4. One sentence, placed in the affected composition's entry or its Publish panel, would do more.

---

## 8. Private inputs and simulation boundaries

**Observed.**

- Hotel search v1 (unmasked private member number): "Approved in the sample · asks for a private value"; not eligible; "It asks for a private value (member number). Agents can't be offered screens that do."
- The non-private Hotel search v2 is what the first run uses, so the first journey does not teach a workflow that an authority would later refuse.
- A draft made from v1 is blocked with "Member number is private, but its field shows what is typed. Mask it before this version can be approved." and a "Mask the field" button. After masking it can be approved on this device.
- A masked, device-approved version reads in the Publish panel: "It asks for a private value. Simulated agents on this device may use it here; an authority never offers agents a screen that asks for one."
- Neither eligibility rule changed (`eligibility.ts` changed wording only; `apps/authority` is untouched).

**Judgment.** The boundary is stated truthfully, once, in the right panel. Masking is not presented as a route to publication. But that one sentence is the only place a designer learns it:

- The status sentence, the list badge, the approval dialog and the Agents row for a masked version are identical to any other device-approved version.
- Its Publish headline still says "no agent can find it yet".
- The blocker's own text ("Mask it before this version can be approved") names masking as the way forward without saying how far forward.

For device-only D1.1a this is a minor wording refinement: add to the blocker "Masking lets it be approved and simulated on this device; an authority still won't offer it to agents", and drop "yet" for such versions. For D1.1b it becomes a requirement (section 12).

![Private-input refusal](screens/13-private-input-refusal-1440.jpg)

---

## 9. Responsive, keyboard and regression measurements

Measured independently, 72 states per hinting mode: four viewports × fresh and returning profiles × approved and draft × both A2UI versions × panel states. Reference: top of the canvas frame. Tab stops counted from the focused skip link. Raw rows are in [evidence/](evidence/).

### Canvas frame top (px)

| Viewport and state | Before | After, default hinting | After, full hinting | Bound |
|---|---|---|---|---|
| 1440 × 900, one panel | 172 | 176 | 176 | none |
| 1440 × 900, both panels | 210 | 252 | 252 | none |
| 1280 × 800, Hotel results, approved, any panel state | 172 | 176 | 176 (189 at A2UI 1.0 with the inspector open) | ≤ 200 |
| 1280 × 800, Hotel results, **checked draft**, Compositions open | 172 | 176 | **214** | ≤ 200 |
| 1280 × 800, **Estimate review**, Compositions open | 172 | **214** | **214** | ≤ 200 |
| 820 × 1180, first visit / returning | 308 / 308 | 310 / 290 | 310 / 290 | none |
| 390 × 844, returning | 412 | 340 | 340 | aim ≤ 340 |
| 390 × 844, first visit | 460 | 362 | 362 | accepted deviation |
| 390 × 844, returning, longest status (A2UI 1.0) | 443 | 350 | 350 | accepted deviation |
| 390 × 844, **first visit and** longest status (A2UI 1.0) | 460 | **373** | **373** | not in the record |

### Other measurements

| Measure | Result |
|---|---|
| Canvas width share at 1280 | 78.1% with Compositions, 73.4% with the Inspector, 100% with neither (matches the record) |
| Horizontal overflow | None in any of 144 measured states |
| Primary action visible in the viewport | Always; exactly one |
| Tab stops to picker / status / action | 8 / 9 / 10 at every width; 9 / 10 / 11 on first visits at 820 and 390 (the guide link). Before: 28 to the first action by my count (the record counts 29 and 85 to its own target) |
| Targets under 44 px at 390 | None by height. The brand mark is 27 px wide × 44 px high |
| Targets under 44 px at 820 | Four global-header items (brand, three links), as the record says |
| Approval dialog | Native modal; opens on Cancel; Tab cycles the two buttons and the browser chrome, never the page; Escape returns focus to the action that opened it; after approving, focus lands on the new primary action |
| Phone inspector sheet | `role="dialog"`, `aria-modal`, background inert, Tab contained, Escape closes |
| Longest status at 390 | "Approved in the sample for A2UI 0.9.1 · not for A2UI 1.0": three lines inside its pill, action beside it, readable. The 64-character private-input sentence takes two lines and moves nothing |

![Phone, first visit](screens/14-library-first-visit-390.jpg)
![Phone, longest status sentence at A2UI 1.0](screens/16-a2ui-1.0-longest-status-390.jpg)

**The phone correction holds.** With default and full hinting the status sentence wraps inside its pill and the action never leaves its row.

**The 1280 bound does not hold everywhere (condition C2).** The checks pill moved from the version bar into the example row. When the example chips, the pill and the undo / redo / Select tools exceed the row, the tools and pill wrap to a second row and the canvas moves down 38 px. Estimate review's four long chips do this at default text metrics; Hotel results' checked draft does it once hinted text is a few pixels wider. The record's "176, approved and draft" was measured on Hotel results only, with an unchecked draft.

![Estimate review at 1280: canvas at 214 px](screens/12-estimate-review-1280-canvas-at-214.jpg)

**Focus returns that could be tighter (observed, minor).** After confirming a withdrawal, and after "Back to compositions" from the Corpus, focus falls to the document body. Closing the phone sheet that the status sentence opened returns focus to the panel button, not to the status sentence.

### Regression review

| Question | Finding |
|---|---|
| Were the reported results real on this head? | Yes: section 2 |
| Did superseded expectations hide regressions? | No sign of it. Every changed spec keeps its test count; 160 `expect` lines were removed and 311 added; the only new `skip` is AC17's at A2UI 1.0, with its reason. Phone thresholds were tightened (365 + row → 340; 415 + row → 365), not loosened. The replaced expectations I sampled (`composer-library`'s layout and toolbar tests, `composer-playground`, `composer-withdrawal`, and the helpers in `workspace.ts` and `a2ui-version.ts`) follow the product change: radios → picker, destinations → segments, the packaged v2 draft → a draft made as a designer makes one. The Playground's private-value journey is kept, starting from a masked draft of Hotel search v1 |
| Does the text-width test detect the earlier defect? | **Yes at A2UI 0.9.1.** I re-ran its logic against the build: it passes as built and fails (`action off the status row`, `bar height`, `frame 390`) when the correction is neutralised, in both hinting modes |
| What does that test not cover? | The A2UI 1.0 project runs it against fixture-approved versions, so the longest sentence is never exercised; and nothing equivalent exists at 1280, where C2 lives |
| Unrelated coverage weakened? | No. `apps/authority`, `packages/` and their tests are untouched |

---

## 10. Guide placement

**Observed.** On wide and medium layouts the guide is inside the Compositions panel, after the composition list and the block list: it begins 1,783 px down a panel that is 841 px high (741 px at 1280). On narrow layouts a header strip, "New here? Try the guide", opens the sheet at the guide; it costs one Tab stop and about 22 px, which are the two accepted deviations. Its four steps work, and the third now explains the private-input refusal.

**Judgment.** Keep the guide out of the canvas's way: that part of the decision is right, and the first run no longer depends on it. But its current desktop position does little for new designers, because nothing visible says it exists; they would have to scroll the list panel twice. The narrow layouts, which pay for the entry, are the only ones that have one.

**Recommendation.**

1. Keep the narrow strip and its documented deviations as they are. Do not shrink text or targets to recover 22 px.
2. On wide and medium layouts, give the guide the same one-line entry (beside the scope label, or at the top of the Compositions panel) instead of relying on scroll, or move the guide above "Start from a block". Either costs no canvas height.
3. Decide whether to keep it at all after the human sessions: record whether any participant opens it. If none does, the Playground's first run has replaced it and it can go.

This is a refinement, not a condition.

---

## 11. Acceptance-criteria disposition

Only criteria the brief asks to verify are listed. "Record" is the implementation record's own claim.

| Criterion | Record | This review |
|---|---|---|
| AC1, AC29: device mode; publication truthfully unavailable, no publish control | Met | **Met** |
| AC24: one scope label and one navigation system inside the Library | Met | **Met** |
| AC9: nothing reviews or certifies a confirmation step | Met | **Met** |
| AC10: every approval says where it was given | Met | **Met with one gap**: Agents view rows say "Exact approved version available" (minor) |
| AC13: `apps/authority/src` and the confirmation registry unchanged | Met | **Met** (no difference from the base) |
| AC36: Corpus stays reachable | Met | **Met**; it is far down the panel (minor) |
| AC14: picker, status, action within 10 Tab stops; dialog focus | Met, deviation D1 | **Met**, 11 on narrow first visits as documented |
| AC15: canvas position | Met at 1280; 362 on a phone's first visit | **Not met at 1280** for Estimate review (214) and for a checked draft under full hinting (214). Phone figures confirmed; 373 at first visit with the longest sentence is not in the record |
| AC17: first run succeeds with no editing or approval; private refusal kept | Met | **Met** at 0.9.1. At 1.0 nothing runs until approved, as designed |
| AC18: reviewed definitions match the registered hashes | Met | **Met** |
| AC26, AC28: one contextual action; A2UI version named in action, dialog and result | Met | **Met** |
| AC27: one sentence and one panel state the standing | Met | **Met** |
| AC30: existing authoring preserved | Met | **Not met in two states**: no way to create a draft from a version not approved for the previewed A2UI version, or from a withdrawn version |
| AC31: 44 px targets on narrow screens | Met | **Met** |
| AC32: canvas share at 1280 | Met | **Met** |
| AC33: device work never overwritten; collisions named | Met | **Met**; notices are easy to miss (minor) |
| AC34: packaged sidecar and Hotel search v1 unchanged | Met | **Met** |
| AC35: default build isolation | Met | **Met** |

---

## 12. Blockers, refinements and deferred requirements

### Conditions for integration (two)

**C1. Restore "Create draft" wherever no draft exists.**

- *Observed:* the bar offers Create draft only when no other primary action applies. When the primary is "Approve for A2UI 1.0…" (every sample version on a fresh profile previewing 1.0) or "Restore approval…" (a withdrawn version), no control creates a draft, at any width. The base build offered it in both states. The guide and the Structure panel still say "choose 'Create draft' on an approved version".
- *Why it matters:* a designer previewing 1.0 must approve a version they intend to change before they may change it, or discover that switching the preview back to 0.9.1 brings the button back.
- *Smallest correction:* add "Create draft" to the ⋯ version menu (bar on wide layouts, inspector head on narrow) whenever the composition has no draft, leaving the one primary action as it is.
- *Test:* one browser test at A2UI 1.0 that does not start from the fixture's approvals, and one on a withdrawn version.

**C2. Hold the canvas within the bound at 1280 × 800 for every sample composition, in both hinting modes.**

- *Observed:* 214 px for Estimate review with Compositions open (default metrics), and for a checked Hotel results draft under full hinting; 172 px before in both.
- *Smallest correction:* let the example chips scroll or shrink before the canvas tools and the pill wrap, as the phone layout already does; or keep the pill from forcing the wrap.
- *Test:* extend the toolbar matrix to every sample composition and to a checked draft, and apply the text-width test's widening at 1280.
- *Alternative:* if the owner prefers, record 214 px as a documented deviation with the reason. I do not recommend this; it is a regression with a cheap fix.

### Minor refinements (none blocks integration)

1. Publish headline: remove the apparent contradiction and "yet" (section 6).
2. Gloss "authority" once in the Publish panel (section 6).
3. Agents view rows: say where the approval was given (section 6).
4. Private-input wording: say in the masking blocker that masking does not make a version publishable (section 8).
5. Sample-collision notices: place them where they will be seen, merge v3 and v4, say how to load the sample's versions (section 7).
6. Desktop entry to the guide (section 10).
7. Spliced sentence in the Publish panel for a private version at A2UI 1.0 (section 6).
8. Focus after withdrawal, after leaving the Corpus, and after closing the phone sheet (section 9).
9. Both panels at 1440: 252 px and a 76 px jump when the status sentence opens the Publish panel beside an open Compositions panel (section 4).
10. Playground: list every blocking version for a task at once (section 5).
11. "Compositions" names three controls at once (section 3).
12. "What changed" calls a one-word text edit "Its structure differs from the approved version."

### Observed outside D1.1a's change, relevant to the walkthrough

Editing a text that mixes words and data (the Hotel results note) needs its own "Apply" button. Typing and then pressing "Run checks" discards the edit without a word. This behaviour predates D1.1a (`content-editor.tsx` is unchanged), but walkthrough goal A3 asks participants to change exactly that note.

### Requirements for D1.1b (not for this increment)

1. The send step must refuse a version that asks for a private value, masked or not, before anything is sent, with the sentence the Publish panel already uses.
2. "How a version reaches agents" needs the send step, and must stop saying checks happen on the authority.
3. The status sentence gains real server states. Keep the device wording ("on this device", "in the sample") distinct from the authority's, and never let a device approval satisfy a server one.
4. The confirmation-review sentence ("engineering has reviewed, outside Composer") will need to show the authority's actual answer.
5. Fixture-created approvals should not be the only A2UI 1.0 state the suites see, once 1.0 is something an authority can hold.

---

## 13. Human research still needed

No participant was recruited or contacted, and nothing in this review is evidence about people.

The walkthrough ([WALKTHROUGH.md on the PR branch](https://github.com/aestheticfunction/dspack-studio/blob/e56377cc3a73941ec97f1bc17d2113da18f9fe1a/docs/repositioning/d1-publication/d11a/WALKTHROUGH.md)) is well formed: outcomes rather than steps, a neutral prompt, a verbatim observation sheet, and intended answers kept for scoring only. Suggestions before it is used:

| Point | Why |
|---|---|
| A3 ("Change the note on Hotel results") runs into the Apply button described above | A failure there would measure the content editor, not D1.1a. Either note it on the sheet as a known hazard or choose a plain-text change |
| Add a goal or a question at A2UI 1.0 | Nothing in Part A meets the protocol-specific sentence, the dead Playground at 1.0, or C1 |
| Record whether the guide is opened | Section 10's third recommendation depends on it |
| Record the width for A6 | The scope label is on its own row on a phone and inline on a desktop |

Assumptions only designers can settle:

1. That "Approved in the sample" is read as "came pre-approved", not as someone's decision about their work.
2. That "on this device" is understood as "in this browser, nowhere else", and that approving is not taken for publishing (questions 2 and 3).
3. That "connected authority" means anything to a designer without a gloss (question 5).
4. That the A2UI version in the action, the dialog and the result is noticed and remembered (question 4).
5. That "Payment is taken when you reserve" inside a simulated confirmation is not read as real.
6. That the status sentence is recognised as a button that opens the Publish panel.
7. That on a phone, Test in Playground is found inside the Publish panel.
8. That a returning designer notices and understands a sample-collision notice.
9. That "asks for a private value" explains itself, and that masking is not taken for a path to agents.

---

## 14. Readiness for D1.1a integration

**ACCEPT WITH CONDITIONS.**

D1.1a meets its purpose: a successful first experience, less permanent chrome, a clear version status, a contextual next action, truthful approval and publication boundaries, and existing work preserved. Integrate it once:

- **C1** "Create draft" is reachable whenever a composition has no draft, including at A2UI 1.0 and on a withdrawn version, with a test that does not start from fixture approvals; and
- **C2** the canvas stays within 200 px at 1280 × 800 for every sample composition in default and full hinting (or the owner records the deviation).

Both are local changes to `library.tsx` and its browser tests. No authority change, no sample-world change and no re-review of the accepted criteria is needed; a confirmation of C1 and C2 on the corrected head is enough. The minor refinements can follow in the same change or later. The first human sessions should happen before D1.1b's wording is fixed.

---

## Appendix: evidence in this folder

| File | What it is |
|---|---|
| `screens/*.jpg` | The actual implementation at the reviewed head, 2× (two `before-*` images are the base build) |
| `evidence/measure-after-default.json`, `measure-after-full.json`, `measure-before-default.json` | Every measured row behind section 9 |
| `evidence/m1.cjs` | The measurement matrix (viewports, profiles, states, A2UI versions, panels, hinting) |
| `evidence/m4.cjs`, `m5.cjs` | The 1280 × 800 canvas-position cases behind C2, before and after |
| `evidence/q1.cjs` | Where Create draft, Test and the version menu are at each width and A2UI version (C1) |
| `evidence/t1.cjs` | The text-width test's logic, as built and with the correction neutralised |
| `evidence/g1.cjs` | The migration scenarios: state made in the base build, opened in the review build |
| `evidence/lib.cjs`, `serve.mjs` | Shared helpers; the scripts expect the two builds served on local ports |
