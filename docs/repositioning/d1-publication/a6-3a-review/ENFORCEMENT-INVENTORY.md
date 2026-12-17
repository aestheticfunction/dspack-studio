# A6.3a review: enforcement inventory

Every place in the candidate (`c12c789`) that reads the promotion state or decides from it, traced from the source
(not from the implementation record's list), with what this review ran against it. Line numbers are the candidate's.
Paths are under `apps/composer/experimental/workspace/` unless a package is named.

Evidence: **[run]** executed by this review; **[read]** source inspection only.

## The gate

| Function | Where | What it does |
|---|---|---|
| `promotionState(loaded, store = loaded.source)` | runtime.ts:219 | `store === null`: known, with what the session holds. Otherwise reads the promotions record now: `ok` or `missing` is known, with the held entries plus any entry the record has that the session lacks; `malformed`, `incompatible` or `unavailable` is unknown |
| `promotionBlockers(loaded, definition, store = loaded.source)` | runtime.ts:250 | Unknown: nothing for a version whose origin is `packaged`, otherwise one sentence ("…block information can't be read, …"). Known: the block's unresolved items, or "the block … is not available" |
| `originOf(loaded, key)` | runtime.ts:154 | An own project: always `device`. The Sample: the loader's map (packaged set first, then every stored version and draft as `device`, runtime.ts:336 to 338); a key the map lacks reads as `packaged` |
| `unreadablePromotions(loaded)` | runtime.ts:235 | The sentence, naming "this project" or "the Sample" |
| `evaluateEligibility` | packages/composer-core/src/authority/eligibility.ts:87 (unchanged) | Each blocker becomes a reason of kind `promotion`; any reason makes the version ineligible |

## Consumers that decide

| # | Consumer | Where | Reads the record at | Consequential step | Late re-read | This review |
|---|---|---|---|---|---|---|
| 1 | `approveVersion` (draft approval, finalization) | authoring.ts:266 | :278 | versions write, drafts write, approvals append, authority update | **yes**, :298, before the first write | probes A, C (D1 to D3), mutants M3, M14 **[run]** |
| 2 | `approveNow` | library.tsx:1249 | through 1 | through 1 | through 1 | probe U5 **[run]** |
| 3 | `finalizeHere` | library.tsx:1429 | through 1 | through 1 | through 1 | probes K2, K5 **[run]** |
| 4 | `approveProtocolNow` (approval for an A2UI version) | library.tsx:1369 | :1376, inside the `agentEligibility` call | `authority.update`, :1384 | **no** (F-3) | probes U5, V1 **[run]** |
| 5 | The Library's eligibility effect | library.tsx:775 to 800 | :790, per selected version, at each run of the effect | what the page says and offers | re-run on record, library and retry changes | probes U1, U2 **[run]** |
| 6 | `eligibilityOf` (discovery) | discovery.ts:55 | :57, per version, per call | the three below | none | probe C **[run]** |
| 7 | `discover` | discovery.ts:73 | through 6, once per version | the list an agent sees | none within a call | probe C, D4 **[run]** |
| 8 | `authorizeReference` | discovery.ts:99 | through 6 | returns the definition to use | none within a call | probe C, D5 **[run]** |
| 9 | `resolve` | discovery.ts:117 | through 8, before rendering | `host.show`, returns the rendering | **none after rendering** (L-2) | probe C, D6 **[run]** |
| 10 | `simulatedAgent` | discovery.ts:143 | through 7, then through 9 | the rendering | 9's own authorization | probe C, D7 **[run]** |
| 11 | The designer's simulation session | session.ts:262, :281, :285, :360, :402, :529 | through 8 | shows a screen | **yes**: before and after `host.show` (:281, :285) | **[read]**; the implementer's suite and CI exercise it |
| 12 | Simulation lifecycle | simulation-lifecycle.ts:183 | through 7 and 8 | whether a simulation continues | on each refresh | **[read]**; CI |
| 13 | The local agent interface | agent-interface.ts:124 to 140 | through 7 and 8 | what the local agent is given | per request | **[read]**; CI (real local agent, 10 tests) |
| 14 | The Agents view and the discovery panel | project-agents.ts, discovery-panel.tsx:110, :121 | through 7 and 9 | what the designer is shown; a trial rendering | per action | probe U1 (Agents) **[run]**; panel **[read]** |
| 15 | `sendNow`, a draft | library.tsx:1449 | through 3, then 1 | `connection.send`, :1491 | 1's late gate, then nothing before the send | probes K1, K2, K5, K6 **[run]** |
| 16 | **`sendNow`, an already finalized version** | library.tsx:1449 | **nowhere** | `connection.send`, :1491 | **none** (F-2) | probes K3, K4, K7 **[run]** |

## Writers of the promotions record

Only two, both in authoring.ts; `promoteAcceptedSurface` (build-blocks.ts:63) goes through the second.

| Writer | Where | Guard | This review |
|---|---|---|---|
| `discardDraftVersion` | :128; record handling :151 to :160 | removes the draft first; touches the record only when the draft is gone and that write succeeded; reads the record and leaves an unreadable one as it is; writes the **stored** list less its own entry | probes B2, B4, B6, B7, **B8 (F-1)**; mutants M6, M7, M11 **[run]** |
| `promoteBlockDraft` | :203; record handling :228 to :236 | reads the record and refuses over an unreadable one before anything is written; writes the **stored** list plus its own entry, then the drafts; a failed provenance write is a refusal when a store was passed | probes B1, B3, B5, B7, **B8 (F-1)**, F5 (**F-5**); mutants M4, M5, M10 **[run]** |

No other code writes the record: project duplication does not copy workspace records, the portable-file code
(`experimental/portability/`, unchanged) only reads, and the connected client never touches it. **[read]**

## Presentation that follows the state, and decides nothing

| Where | What |
|---|---|
| library.tsx:773 to 774 | `promotionRead`, read at each render |
| library.tsx:1917 to 1918 | which promotion details the inspector shows: the stored ones when readable, the session's when not |
| library.tsx:2326 | `retryPromotions`: announces the result and causes eligibility to be evaluated again |
| library.tsx:2848 (readiness), :3594 to 3604 (the notice and Try again) | the explanation; a paragraph with no role |
| library.tsx:2667 to 2675, :2678 to 2685 | the two empty states; only "Nothing selected" shows a discard notice (F-4) |
| project-agents.ts:81 (unchanged) | the hint after a `promotion` reason; written for unresolved block items, also shown for the unknown state (F-6) |

Controls the page withholds (for example Send and Approve for a block-made draft with unresolved items) are
presentation. In each such case the handler behind the control was reached by another route and its refusal observed;
no disabled or absent control was counted as enforcement.

## What is not gated, on purpose or by inheritance

| | | |
|---|---|---|
| A genuinely packaged Sample version while the Sample's record is unreadable | owner-accepted exemption | verified, probe E1, E2, K7 **[run]** |
| A version `adoptStored` took from a connected authority (connected/index.ts:45) | no origin entry, so `packaged`: exempt from the unknown state; a known unresolved entry still gates it | probe E7 **[run]**; limitation L-5 |
| Approve and Publish on a connected authority | the authority's own policy; the client's gate belongs at Send | probe K3 **[run]** |
| Edits, examples, checks, duplication, simulation of a draft by its designer | not authorization decisions | **[read]** |
