# M1 Interactive Playground (decisions 91 to 95, refined by 96 to 103)

**Status:** implemented and refined after the independent review, 2026-11-29. **Not merged or deployed.** Experimental build only. Local and synthetic: no model, no endpoint, no external tool, and nothing is booked, paid or published.

The Playground is where a designer experiences an agent-driven journey on the approved compositions, the way a person would meet it, and inspects what happened when they want to. This increment carries out the independent product-design review of PR #144: its findings register, its three bounded concepts and its T1 to T13 handoff, as the owner decided (J1 to J8). Human usability validation is still outstanding.

Task planning and completeness, the second reference task (Convert an estimate to a project) and the Inspect Task tab are described in [../tasks/README.md](../tasks/README.md).

## What a designer meets

- **A truthful start.** The start card runs a read-only preflight, the same discovery and selection a run uses, recording nothing.
  - When the task can run, the card names the exact versions it will use.
  - On a fresh device it cannot run, and the card says so before Start: "Cannot run yet. Hotel search has no version agents can use. v1: Member number is private, but its field shows what is typed." Its primary action is **Open Hotel search v1 in the Library**, which opens that composition with its inspector on the reason.
  - Hotel search v1 is never changed or approved here.
- **Declared tasks.** Requests are matched as decision J1 sets out:
  - a request starts a task only if it begins with a declared phrase ("Reserve a hotel", "Book a hotel"), on word boundaries;
  - anything after the phrase is said to be unread;
  - negated, unrelated or ambiguous requests start nothing, and **Start**, **Start again** and **Test in Playground** name the task directly.
- **Experience and Inspect** are two arrangements of the same run (J3); switching never restarts it.
  - **Experience** is the default: the conversation and the screen.
  - **Inspect** adds the inspector, with its Trace, Screen and Version tabs, and the **Test conditions** control.
- **Conversation for people, Trace for evidence** (concept 1).
  - The conversation holds requests, the agent's words, a divider when the composition changes, and what you did ("You pressed Search hotels: Destination Lisbon, … Loyalty number (optional): private, not recorded.").
  - Every record is a Trace row.
  - Selecting an earlier row never changes the canvas, and **Back to latest** is always offered.
- **One agent line** above the composition, shown only when the conversation panel is closed and only if it was said for the screen shown now (T4).
- **Ended screens are records** (concept 3). Completed, waiting, withdrawn and preview screens are shown as they were:
  - dimmed and inert, under a header: "Screen as it was when you confirmed · Not interactive";
  - a completed run shows an outcome summary built from the task's declaration: "Reserved (simulated) · Hotel Miradouro · 2027-03-10 to 2027-03-13 · $564 · Nothing was booked or paid";
  - beside the summary: **Start a new run** and **Open Hotel results v2 in the Library**.
- **Test conditions** (concept 2), in one place:
  - the destination fixtures;
  - the tool answers;
  - the reservation outcome, with **Tool reports: succeeded / failed** when an outcome is open;
  - three negative tests (**Send the confirming action again**, **Press an action on a replaced screen**, **Report a conflicting outcome**);
  - **Preview one state**;
  - set apart, **Real change on this device: Withdraw approval on this device**. This is real, not simulated, and the control says so before you confirm (J4).
- **The loop back to the Library** (T10):
  - **Open … in the Library** on the Screen tab, on Trace entries, on blocks, on refusals, and on each ineligible row of the Agents view;
  - a notice when a newer approved version exists ("Hotel results v2 was approved after this run started. This run stays on v1.") with **Start a new run**; the run never changes version;
  - non-private values typed into the current screen survive a visit to the Library.
- **On a phone** (J5):
  - the Library and Playground switch keeps 44 px targets on a row of its own;
  - both sheets have **Close**, which returns focus to their toggle;
  - Trace rows are 44 px;
  - Test conditions open in place.

## How it works

| Piece | File | What it does |
|---|---|---|
| Task declarations | `apps/composer/experimental/workspace/simulator.ts` | `HOTEL_TASK` declares its phrases, steps (the composition each needs and what it must declare), entry data, its synthetic tools' answers as a plan, its outcome wording, retry and resume. Matching is by declared phrase. Synthetic dates derive from the day (`defaultQuery`), so they are never in the past |
| Session | `apps/composer/experimental/workspace/session.ts` | Generic. One governed host per run; applies a task's plan through discovery, the eligibility gate and the host; records; `preflight` (read-only); negative tests that the host refuses by construction; private values cleared after accepted use |
| View | `apps/composer/experimental/workspace/playground.tsx` | The workspace above |
| Library wiring | `library.tsx`, `discovery-panel.tsx`, `app/composer.tsx` | Destination switch, exact Library routes, the experimental Projects entry |

Unchanged:
- composer-core's host and its acceptance rules;
- `authorizeReference` and `agentEligibility`;
- the commitment journal and its limits;
- `host.redact`;
- every packaged definition, hash, golden and approval record.

The trace export is still `composer.playground-trace/1`. Its record fields are additive: `remainder`, `summary`, `diagnostic`, `step` and `cleared`.

**Private values (J6).**
- A validation refusal before acceptance keeps what was typed, so it can be corrected.
- Once an action that carried a private value is accepted, that value never stays on the screen it was typed on:
  - if the next screen is refused, the same step is shown again through the host, whose carry rule keeps the other values and drops the private one;
  - a screen that stops being usable (withdrawn, waiting, completed) is remounted from its governed creation batch.
- A task is never given a private value.

**Negative tests (J2).**
- Each goes through the same authorization and host path as a press.
- Each is sent only when the host must refuse it: the last accepted consequential action (literal payload only) is sent only while its screen still holds its commitment or has been replaced.
- They are recorded in the Trace, not the conversation.
- They are never a way to send an accepted action again.

**The local acceptance boundary** (decision 94) is unchanged. Preflight is advice. A run still discovers, selects and authorizes at each step when it gets there.

## Disposition of the review's findings

| Finding | Disposition | Where |
|---|---|---|
| F1 Unsupported requests start the journey | Fixed: declared phrases on word boundaries. The old matcher started 15 of the review's 20 requests; the new one starts exactly the 3 intended (`failing-first.txt`) | T1 |
| F2, U8 Stale or missing agent line | Fixed: every accepted action is answered. The line shows only for the screen now shown. A mismatch strip appears in Inspect | T4 |
| F3 Start again drops the launched version | Fixed: Start again repeats the exact launch ("Start again on Hotel results v1") | T3 |
| F4 Newest entries behind the ask box | Fixed: the log is the scroller, and the ask form is a sibling below it. The log's shortfall at completion went from 168 px to 0 | T7 |
| F5 One field, three names | Fixed: field messages use the rendered label, and YYYY-MM-DD keeps its case | T12 |
| F6 Present-tense statements no longer true | Fixed: Version and Trace say "When this step was reached"; a newer-version notice; Library notices clear on composition and destination changes | T10 |
| F7 Past default dates | Fixed: derived from the day (`defaultQuery`), with a unit test on fixed dates | T13 |
| U1 Fresh-device dead end | Fixed: preflight on the start card, the block on the canvas, a direct route to the exact composition | T2 |
| U2 Ended screens look live | Fixed: inert records under a state header; negative tests are explicit controls | T5 |
| U3 Conversation is an execution log | Fixed: conversation rows 18 → 10 on the happy path, with no execution events; all records in Trace | T7 |
| U4 Composition not dominant | Fixed: see the measurements below | T8 |
| U5 Test controls in five places | Fixed: one Test conditions control | T8 |
| U6 No route to the composition | Fixed: links on every step, block, refusal and ineligible row | T10 |
| U7 Engineering terms to participants | Fixed: a unit test checks that no agent message names a key, surface, generation, tool function or camel-case identifier | T12 |
| U9 Hard to find | Fixed: an experimental Projects entry (J7) | T13 |
| A1 Real withdrawal among simulated controls | Fixed: "Real change on this device", set apart and named as real; behaviour unchanged | T9 |
| A2 Phone controls under 44 px | Fixed: the switch is 44 px on its own row; Trace rows are 44 px | T11 |
| A3 Private value kept after use | Fixed: cleared after accepted use and on withdrawal (J6) | T6 |
| A4 Sheets without Close | Fixed: Close on both sheets, with focus returned to the toggle | T11 |
| A5 Reading text under 14 px | Fixed: messages, trace rows and notes are 14 px; labels stay at 12 px | T7 |
| V1 to V4 | V1, V2 and V3 resolved by T7 and T8. V4 (a light canvas edge in Neutral light) is not changed: the frame border is chrome, and isolation is verified | |
| Autocomplete hint on masked fields | Deferred: the field comes from the shared Astryx `TextFieldRender`, which the default application also uses. A hint there would change default-application behaviour | T13 |

## Measurements

The composition's top edge, in px from the viewport top, in a running state. The before column is commit `adc40bf`, measured the same way.

| Viewport | Panels | Before | After | Target |
|---|---|---|---|---|
| 1440 × 900 | Conversation | 352 | 164 | |
| 1440 × 900 | Both (Inspect) | 382 | 194 | ≤ 215 |
| 1280 × 800 | Conversation | 352 | 164 | |
| 1280 × 800 | None, agent line shown | 334 | 205 | ≤ 240 |
| 1024 × 768 | One | 382 | 194 | |
| 390 × 844 | None, agent line shown | 431 | 354 | ≤ 360 |
| 1440 × 900, completed | Conversation | 386 | 328, under the outcome summary | |

Happy-path conversation and keyboard:

| Measure | Before | After |
|---|---|---|
| Conversation rows | 18 | 10 |
| Execution events among them | 13 | 0 |
| Log shortfall at completion | 168 px | 0 px |
| Tab stops before the composition, at start | 17 | 16 |
| Tab stops before the composition, later | 28 | 16, constant across the run |

The Library's own phone layout is taller by the J5 header row and the visible Test in Playground: its composition starts at 362 px, and 410 px on a first run.

## Screenshots

| | |
|---|---|
| ![](fresh-device-start.png) | |
| Fresh-device start, before and after | |
| ![](concept-1-conversation-and-trace.png) | |
| Concept 1: Conversation and Trace, before and after | |
| ![](concept-2-experience-inspect-conditions.png) | |
| Concept 2: Inspect and Test conditions, before and after | |
| ![](concept-3-completed-record.png) | |
| Concept 3: a completed run as a record, before and after | |

| | |
|---|---|
| ![](01-fresh-blocked.png) | ![](02-library-fix.png) |
| 1. Cannot run yet, why, and the route | 2. The exact composition, its reason in the inspector |
| ![](03-fixed-running.png) | ![](04-phrase-matching.png) |
| 3. Fixed: the run starts on v2 | 4. Unsupported requests refused; unread details said |
| ![](05-search-experience.png) | ![](06-validation.png) |
| 5. Experience | 6. Validation named by labels, once |
| ![](07-confirm-inspect.png) | ![](08-mismatch.png) |
| 7. Inspect: Trace beside the run | 8. A mismatch with its intent, said and shown |
| ![](09-completed.png) | ![](10-negative-tests.png) |
| 9. Completed, as a record | 10. Test conditions and the negative tests |
| ![](11-refused-cleared.png) | ![](12-withdrawn-record.png) |
| 11. Refused next screen: private value cleared, the rest kept | 12. Withdrawn: real, named as real; the record holds nothing typed |
| ![](13-newer-version.png) | ![](14-waiting.png) |
| 13. A newer version exists; the run stays on v1 | 14. Waiting for the outcome |
| ![](15-withdrawn-other-tab.png) | ![](16-preview.png) |
| 15. Withdrawn from another tab while pending; still reconciled | 16. A preview of one state, not part of the run |
| ![](17-phone-canvas.png) | ![](18-phone-inspector.png) |
| 17. Phone: the canvas first, 44 px switch | 18. Phone: the inspector sheet with Close |
| ![](19-phone-conversation.png) | ![](20-1024.png) |
| 19. Phone: the conversation sheet with Close | 20. 1024 px |
| ![](21-neutral-light.png) | ![](22-custom.png) |
| 21. Neutral light | 22. Custom (light, amber) |

## Evaluating it yourself

Build and serve the experimental build:

```bash
pnpm --filter composer build:experimental
```

```bash
COMPOSER_OUT_DIR=out-experimental PORT=3315 node e2e/serve-composer.mjs
```

Open http://localhost:3315. From Projects, follow **try a journey in the Playground**, or open Library and then Playground. Then work through these steps.

1. **Fresh device.** The start card says the task cannot run, and why. Use **Open Hotel search v1 in the Library**, then Create draft, fix the private field, run the checks and approve. Back in the Playground the card reads Ready.
2. **Start.**
   - Type "Reserve a restaurant": it is refused.
   - Type "Reserve a hotel in Lisbon": it starts, and says it did not read "in Lisbon".
3. **Run the journey.**
   - Type details: try 12 guests, or "10 March".
   - Search Sintra (one hotel: the review rule refuses it, and the loyalty number is cleared) or Faro (none).
   - Search Lisbon, choose a hotel, go back, choose again, reserve.
4. **Switch to Inspect.** Read the Trace, Screen and Version tabs. Open **Test conditions**:
   - change the tool answers or the outcome;
   - try the three negative tests;
   - preview a state;
   - try **Withdraw approval on this device**. It is real.
5. **Library round trip.** From a running step use **Open … in the Library**, approve a revised version, and come back. The run stays on its version and offers **Start a new run**.

## Evidence

- **Unit: `session.test.ts` (49 tests).**
  - Matching: the review's table (6 that start, 20 that are refused), the unread remainder, ambiguity.
  - The agent catalog holds only eligible versions; no eligible version, no substitute; synthetic dates derived from the day.
  - Preflight: fresh device, a pinned launch, after the fix, and records nothing.
  - The journey, with labels in validation, current guidance after Back and New search, carried values, a stale earlier screen, and repeated-item payloads.
  - Governed refusal and empty results.
  - Transitions: matches, does not match, refused, each said.
  - Private values: cleared after accepted use with the rest kept, kept on a validation refusal, and remounted on withdrawal.
  - Outcomes: completed record with the declared outcome; negative tests refused by the host (duplicate, stale, conflict) and absent from the agent's messages; failed then retried with a new key; unknown then reconciled; pending across a reload.
  - Withdrawal: after resolution, while shown, while a tool runs, stale after a restoration elsewhere, while pending; unavailable authority.
  - Wording: across every path, no agent message names a key, surface, generation, tool function or camel-case identifier.
  - Redaction across records, the trace and storage, including the negative tests.
- **Unit: composer-core `host.test.ts`.** Three tests for `include`, unchanged in this increment.
- **Browser: `e2e/composer-playground.spec.ts` (15 tests).**
  - Fresh-device preflight and Library recovery.
  - Phrase matching.
  - The journey, with Experience and Inspect continuity, mismatch, completion as an inert record, a log shortfall of at most 2 px, negative tests, and trace completeness (rows equal to records).
  - No private value in the page, trace, localStorage, sessionStorage or IndexedDB.
  - Private values cleared after use and on withdrawal.
  - Exact-version restart and an explicit new run on a newer version.
  - Typed values across a Library visit.
  - Simulated outcomes and reload; withdrawal from another tab while pending; state previews.
  - The Projects entry.
  - Canvas targets with axe, keyboard and no overflow at 1440, 1280, 1024 and 390 px, including phone sheets, Close and focus return.
  - Six appearances, including a targeted Custom (light, amber): the rendered composition is unchanged, with axe clean.

## Limitations, and what needs people

- **Local and synthetic.** One scripted task. Fixture tools. The commitment journal is not transaction-safe. Two tabs are not atomic. A run is not kept across a reload; only an open reservation is.
- **Not interpreted.** Matching is literal by design: nothing is understood beyond a declared phrase.
- **Needs human usability validation.** These questions remain open:
  - whether designers read "eligible", "exact version" and "on this device" without a glossary;
  - whether Experience and Inspect are the right names, and the right default;
  - whether designers look for fault injection under "Test conditions";
  - touch accuracy and reach on real phones;
  - password-manager prompts on the masked field;
  - whether participants read the agent's line once a screen is in front of them.
