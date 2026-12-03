# S2b remediation: the review's blocking findings and its observations

**Status:** verified remediation. The targeted independent follow-up review at `c8a0186` accepted it, except confirmation presentation, which is corrected in [../confirmation-contract/README.md](../confirmation-contract/README.md). Section 4's presentation claim is corrected below. A draft: not merged, nothing deployed.

The independent review of S2b ([../review/REVIEW.md](../review/REVIEW.md)) reviewed head `0d32422b241bb09531cbb8ff6eae0d8cdbe2049d` against base `57bd911a58d6a26b4c44495fe5957d2b3db6d574` ([aestheticfunction/dspack-studio#160](https://github.com/aestheticfunction/dspack-studio/pull/160)). The product owner accepted its verdict, **CHANGES REQUIRED**, and decided this remediation.

**What it covers:**
- the three blocking findings (B1 to B3);
- capacity at every bound;
- a disposition for each of the reviewer's ten mutation controls;
- three related corrections: the refused-scope audit, tool authority, and the SSE refusal detail.

**What it keeps:** the architecture, operation uniqueness, session and surface authority, the adapter design, AG-UI and the startup gate.

**Local and synthetic only.** Nothing is deployed, provisioned or connected to a Cloudflare account. No real credential, real tool, customer data, external agent, MCP endpoint or paid inference is used, and S3 is not started.

The design's amendments are in [../DESIGN.md](../DESIGN.md), section 10. The decisions are 188 to 192 in [../../DECISIONS.md](../../DECISIONS.md).

## 1. Commits

| Commit | What |
|---|---|
| `e74163c` | The review preserved: verbatim, with its ten probes, the message differential, the reviewer's mutation driver, their outputs, and a rerun at the reviewed head that reproduces every finding (documentation only) |
| `43e4c78` | B1: a settlement is authorized before anything reaches the adapter |
| `f562c1c` | B2: each confirmation is bound to the server's own snapshot; mutation controls B2-1 to B2-8 |
| `6a9dc0b` | B3: the alarm keeps working when part of it fails; controls B3-1 to B3-15 |
| `45291aa` | Capacity at every bound, and the reviewer's M3, M7 and M10; controls C-1 to C-10, E-1, E-2 |
| `9d2f232` | The related corrections: the refused-scope audit, tool authority, the SSE refusal detail; controls K-1 to K-6 |
| `a7eb33c` | B1's controls B1-1 to B1-8. One survived until a test was added for the guard it removes; the record of a completed intent was also aligned with its contract |
| the last commit | This record, the design's section 10, decisions 188 to 192, the probe rerun at the remediated head, the full mutation pass, and the startup measurement repeated. The tests' candidate builders move unchanged to `test/candidates.ts` so that the startup tool can publish the same definitions |

## 2. The preserved review

[../review/](../review/) holds the review verbatim, the reviewer's probes as written and their outputs as recorded. Their provenance and hashes are in [../review/PROBES.md](../review/PROBES.md). Nothing there was edited.

Before any change, every runtime probe was run again, unchanged, at the reviewed head, and each reproduced its finding. Section 9 runs them again at the remediated head. Where a probe can no longer reach its subject because a remediation now refuses its setup, an adapted copy was run, and its diff is recorded.

## 3. B1: a settlement's ordering and recovery

**The finding.** A person's settlement called the adapter's fence before its own authorization committed. The five refused requests in p1 each left a durable `fenced` row, and the commitment then failed with no actor recorded.

**The order now** ([../DESIGN.md](../DESIGN.md), section 10.1):

1. **The request is read first.** Only `succeeded` or `failed`, restating `pending` or `unknown`. Anything else is refused before any commit or adapter call.
2. **Authorize.** One commit is the ordering point. It re-checks the person's standing as an `approver`, finds the commitment, and requires:
   - the status the person saw;
   - a commitment that is still open;
   - no other open settlement for it.

   It then records a durable settlement intent with its actor.
3. **Evidence.** Only an authorized intent that is still open reaches the adapter: a fence for `failed`, a read-only status for `succeeded`.
4. **Finalize.** One commit applies what the evidence supports. Otherwise it records `no-evidence`, or `superseded` when the commitment has already finished. The response separates the accepted intent from its outcome.

**Recovery.**
- The alarm completes an intent whose request ended between the steps, before dispatch.
- Fencing and status reads are idempotent.
- An intent that never obtains evidence is closed after 8 attempts as `no-evidence`/`exhausted`, attributed to the person, and the commitment is unchanged.
- **Deferred audit reconciliation (the follow-up review's non-blocking observation; B1 is not reopened).** An intent closed as `no-evidence`/`exhausted` keeps that outcome even when later adapter evidence establishes an attributed fence. For example, its fence reached the adapter, but every answer was lost; a later dispatch then meets the fence and fails the commitment, correctly attributed to the person. Reconciling the closed intent's record and audit trail with that later evidence is a deferred requirement.
- A dispatch answered `fenced` is attributed to the person whose intent fenced it.
- A role revoked after the intent was authorized does not undo the intent.

**Evidence.**
- `test/s2b-settlement.test.ts`, 24 tests (Node core) covering:
  - the review's five refused cases;
  - a non-approver;
  - revocation before and after the intent;
  - concurrent settlements;
  - both orders of a race with dispatch;
  - crashes after the intent and after the fence;
  - an unreachable adapter;
  - a superseded intent;
  - a second completion of a closed intent;
  - the record's storage rules.
- Controls B1-1 to B1-8: all killed (section 7).
- At the remediated head, p1's five defect assertions fail because no fence is left. Its control and negative control pass. In p3 A1, the revocation during the fence now meets an intent that was already authorized, which completes as the person's.

## 4. B2: the snapshot and the adapter contract

**The finding.** A confirmation screen bound whatever data the agent supplied.
- **Hotel:** "Budget Inn", one night, Reykjavik and $1 were accepted for an intent held at Casa do Rio for 426. A hotel the person did not choose was booked.
- **Estimate:** another title, client and total were accepted, with an unchecked project.

**The contract now** ([../DESIGN.md](../DESIGN.md), section 10.2; `src/confirmation.ts`):

| Where | What is required |
|---|---|
| Issuance | The task derives a closed snapshot from server records: the entity, every material parameter, the records it rests on, and the data the screen must state. The agent's data must equal that data exactly. ~~The emitted messages must show each material detail as visible text; an action's context does not count.~~ **Corrected by the follow-up review:** that check finds each value somewhere in the emitted strings, which establishes no presentation. It is now a consistency check only, and a reviewed confirmation contract is required ([../confirmation-contract/README.md](../confirmation-contract/README.md)). The canonical form `composer.confirmation/1` (`/2`, binding the contract, since the correction), with the surface's identity, and its SHA-256 are stored on the surface |
| Acceptance | The snapshot is derived again in the acceptance's own commit and must equal the stored form. The digest computed in preparation must match. The commitment carries the digest and the parameters |
| Adapter | It applies exactly the confirmed parameters. A success counts only if its answer names each confirmed parameter with its confirmed value |
| Completeness | The opt-in `admissible` of `evaluateCompletion` (`packages/composer-core/src/tasks/completeness.ts`, the only change outside the authority) counts a success only when what was executed is what was confirmed. When it is omitted, as in Composer, nothing changes |

**What each task binds.**
- **Hotel:** the hotel, its name, area and destination, the dates, nights, guests, price, total, currency and the intent's ordinal. The person's own choice on the results screen, between the search and the hold, must name the held hotel.
- **Estimate:** the estimate's id, title, client and total, after the continuation and review actions. The checked project's name, owner and start date must be the reviewed ones, and the adapter applies them.

**Definitions.** The approved v1 definitions cannot confirm, because they do not show every material field. New immutable candidates, hotel-results v3 and conversion-review v2 (`test/candidates.ts`), are uploaded in the tests and in the startup measurement. No approval is transferred. Since the follow-up's correction, they confirm only under their reviewed contracts. Their rendering is observed in [../confirmation-contract/render/](../confirmation-contract/render/).

**Evidence.**
- `test/s2b-confirmation.test.ts`, 22 tests over both A2UI lines and the review's misleading confirmations.
- Controls B2-1 to B2-8: all killed.
- At the remediated head, the p2 copy adapted to publish v1 as the review did (diff in section 9) fails in all seven cases, because each misleading confirmation is refused before a commitment exists:

| Case | Refused |
|---|---|
| H1, E1 | `ineligible`/`prerequisites` |
| H2 (a hold in place of the choice) | `ineligible`/`selection` |
| H3, H4, H5, E2 (the controls) | The confirmation surface is never issued |

## 5. B3: the alarm, and the recovery guarantee

**The finding.** One exception anywhere in an alarm run ended it: the rows after it were not attempted, and no next alarm was set. A row that always throws blocked the queue on every run. An invalid execution setting re-armed for "now" on every run: 47 CPU ticks in 3 s in the review's p5, 59 in this remediation's test.

**What holds now** ([../DESIGN.md](../DESIGN.md), section 10.3):

| Requirement | As built |
|---|---|
| Per-row isolation | Each row's failure is its own; the rows after it run |
| Transient failure or corruption | Storage damage (a value that does not parse, a missing row) locks the row as `dead`/`corrupt` and the commitment as `unknown`, with history and audit. Anything else is transient and counts against the 8 attempts |
| An uncertain effect is never marked failed | A row whose call may have happened stays `invoking` and asks the adapter by key first. At the bound it is locked as `dead`/`error`, and the commitment stays `unknown` and locked, with diagnostics |
| Per-queue isolation | The turn, the directory index, settlements and dispatch each fail alone, in either order |
| The next alarm on every exit | Set in a `finally` from what is still due. If that throws, a plain alarm at the floor is set; if that also throws, the platform retries the handler |
| Bounded recovery backoff | After a failed run the next alarm is at least 1 s away, doubling per consecutive failed run, at most 60 s. A run is never rescheduled immediately after a failure |
| Fair progress | Five rows per run, longest due first, then oldest accepted |
| The 5-row batch, bounded attempts and exhaustion | Unchanged: 5 rows, 8 attempts, an explicit `dead` state. Settlement intents are bounded too |
| Invalid configuration fails closed | Nothing is claimed or sent, the log says so, and only a re-check 60 s later is armed |
| Same-turn, durable scheduling | Each commit that changes the execution queue (acceptance, claim, recorded outcome, row failure, settlement intent and claim) arms the alarm in its own synchronous turn |
| Overlapping leases | A stale attempt's late answer never overwrites a newer attempt's result |

**The recovery guarantee, and what it rests on.**

| | Holds | Rests on |
|---|---|---|
| **Locally evidenced** | In workerd, a commitment accepted just before a SIGKILL, or whose first attempt reached no adapter, takes effect once after a restart, with no request to the project. An invalid setting leaves the runtime idle. A failed run never leaves the object without a next alarm. | `test/s2b-alarm-runtime.test.ts` (p5 R2, p8, p5 R4, observed through the adapter's own binding) and `test/s2b-alarm.test.ts` (12, Node core) |
| **Production, by the platform's contract** | A commit and an alarm set in the same synchronous turn are written together, and a failing alarm handler is retried | Cloudflare's documented output gating and write coalescing for Durable Objects, and its alarm retries. Not tested here: no deployment is authorized |
| **Not guaranteed** | Progress while storage keeps failing; a bound on the time to recover beyond the 60 s floor; an effect's exactly-once behaviour at a real system | Exactly-once effect holds only because the synthetic adapters honour their keys (decision 185) |

**Not reproduced in workerd (B1).** The window between a settlement's authorization and its finalization, under a hard kill, is evidenced on the Node core only. The follow-up reviewer's seven hard kills in workerd all landed after finalization.

**Evidence.**
- **Failing first:** 8 of the 12 core tests fail on the reviewed source (`b3-before`). The runtime's R4 measured 59 CPU ticks in 3 s before and fewer than 10 after; p5 R4 now reads 0.
- **Controls B3-1 to B3-15:** all killed, including the reviewer's M2, M6 and M9.
- **p3 at the remediated head:**

| Case | At the review | Now |
|---|---|---|
| D1 | The run rejected | The run resolves; the second row is done, and the first stays `invoking` for a by-key check |
| D2 | Three runs rejected, no alarm | The corrupt row is `dead`/`corrupt`, the next row is done, and the alarm is set |
| D3 | Armed for "now" five times | Armed 60 001 ms ahead |

## 6. Capacity

The review measured each limit holding. Removing the session limit (M5) or the commitment limit (M4) nevertheless survived the PR's whole S2b suite. `test/s2b-capacity.test.ts` (8 tests, Node core) now drives each limit:

| Limit | Last allowed | First refused | Place freed by | At once |
|---|---|---|---|---|
| 20 open sessions per credential | 20th | 21st `capacity`/`session`, nothing written. Another credential is unaffected | Ending one; its expiry, checked one second before and after | 3 for 1 place: 1 opens |
| 100 open commitments per project | 100th | 101st `capacity`/`operation`, with no commitment, outbox or operation row | A person's settlement; a successful dispatch. An `unknown` outcome keeps its place | 2 for 1 place: 1 accepted |
| 200 action, 200 tool records, 200 surfaces per session | 200th | 201st, nothing written | n/a | n/a |

- An accepted commitment's outcome is still recorded, and readable, when both record kinds are full (C-10).
- The hotel payload identity (M3) is checked directly on the task's derivation (C-9). End to end, the payload is bound from the confirmation's data, which B2 already requires to be the server's own.

## 7. Mutation controls

Each control removes or weakens one remediation check, runs the named tests, and restores the source. The runner is [mutations.py](mutations.py). One clean pass at `a7eb33c` is recorded in [mutations.txt](mutations.txt).

| Area | Controls | Killed | Survived |
|---|---|---|---|
| B1 settlement | B1-1 to B1-8 | 8 | 0 |
| B2 confirmation | B2-1 to B2-8 | 8 | 0 |
| B3 alarm | B3-1 to B3-15 | 15 | 0 |
| Capacity | C-1 to C-10 | 10 | 0 |
| Epoch | E-1, E-2 | 1 | 1, equivalent (M10) |
| Corrections | K-1 to K-6 | 6 | 0 |
| **All** | **49** | **48** | **1, equivalent** |

**The reviewer's ten controls.** Eight survived the PR's suite at the reviewed head. Each now has a disposition. The eight survivors were gaps in the tests, not eight defects: only M2 and M9 touched a real defect (B3).

| # | Reviewer's control | At `0d32422` | Now |
|---|---|---|---|
| M1 | Settlement ignores `expectedStatus` | Killed | Killed, and again as B1-2 |
| M2 | No alarm in the acceptance's own turn | Survived | Killed: B3-1 (and B3-2, the same after a yield) |
| M3 | The hotel confirmation need not name the held intent's hotel | Survived | Killed: C-9, on the derivation. End to end it is equivalent under B2, since the payload is bound from the server's confirmation data |
| M4 | No limit on open commitments | Survived | Killed: C-4 |
| M5 | No limit on open sessions per credential | Survived | Killed: C-1 |
| M6 | A stale attempt's answer is recorded | Survived | Killed: B3-11 |
| M7 | A session of an older toolchain epoch stays live | Survived | Killed: E-1 |
| M8 | An expired session stays live | Killed | Killed |
| M9 | The alarm does not re-arm after its run | Survived | Killed: B3-4 |
| M10 | A surface of an older toolchain epoch is accepted | Survived | **Equivalent** (E-2, which survives all S2b tests): a surface always carries its session's epoch, since it is issued only in a live session, and every action passes the session's epoch check first in the same commit. The surface's check stays as a second line |

## 8. The related corrections

| Correction | Before | Now | Evidence |
|---|---|---|---|
| A refused scope is audited | The audit row was written and rolled back by the refusal's throw: 0 rows (p3 B) | The refusal is returned from its commit and thrown after it: one `forbidden` row naming the credential (p3 B now records 1). A principal without standing still writes nothing | `test/s2b-corrections.test.ts`; K-1 |
| Nothing misleading recorded as success | A tool that answered a failure was audited `ok` | The tool's own code (`no-search`, `not-in-results`), `ok` only for a success | K-2 |
| Tool authority | Tools continued after a revocation, and `hold_choice` recorded a new booking intent (p7 A2) | Each publication the session was opened under must be live at the tool's commit: `not-published`, with no record or intent written (p7 A2 now records `not-published`). Reading a commitment or completeness, ending the session and a person's settlement continue. During a pending transition, tools continue and create no effect, the acceptance that could is refused (`authority-unavailable`) until the transition ends, and a newer epoch then expires the session | K-3 |
| SSE refusal detail | An SSE refusal dropped the detail, so a client that lost its first answer could not learn its key | The rejected event carries the JSON answer's detail, read again against the closed vocabulary (`allowedDetail`). A retried confirmation learns its own key and status, and the key is the event's `actionId`. Another credential's session confirming the same booking learns no key. A lost answer, retried twice, makes one commitment and one booking | `test/s2b-corrections-runtime.test.ts` (workerd); K-4 to K-6 |

**Failing first:** 6 of the 8 behavioural core tests, and the runtime test, fail on `45291aa`. The other two are the negative control and the documented transition behaviour, which are unchanged by design.

## 9. The reviewer's probes at the remediated head

The ten probes were run unchanged against the sources of `a7eb33c`. Each probe asserts the review's finding as recorded, so a failure where the finding was a defect is the evidence of its remedy. Outputs: [probes-after/](probes-after/).

| Probe | Unchanged | Reading |
|---|---|---|
| `p1-settle` | 5 failed, 2 passed | B1 remedied: the five refused requests leave no fence. Both controls pass |
| `p2-confirm` | 7 failed at setup | It publishes the suite's current hotel refs, which B2 moved to v3. **Adapted:** publishing v1 as the review did (a 6-line diff), all 7 fail because each misleading confirmation is refused (section 4) |
| `p3-core` | 3 failed, 8 passed | A1, D1, D2: B1 and B3 remedied. The refused-scope audit now records 1 row; D3 arms 60 s ahead |
| `p4-capacity` | 7 passed | Unchanged: every bound holds |
| `p5-recovery` | 4 passed | Unchanged recovery after a hard kill (2.4 s) and a graceful restart (2.6 s) with nothing sent to the project. R4 now reads 0 CPU ticks (the review: 47) |
| `p6-gap` | 1 failed at setup | B2 refuses its agent-built confirmation. **Adapted** (the server's confirmation, and the person's choice before the hold; a 4-line diff): passes, with the effect during the silence, as at the review |
| `p7-matrix` | 5 failed at setup | It used hotel-results v1 and agent-built confirmations. **Adapted** (v3 and a confirm-capable v4 in place of v1 and v2, the server's confirmation, the person's choice; a 32-line diff): all 5 pass. Uniqueness across lines, credentials, versions, rotation and restart is unchanged, as are the authority matrix, AG-UI (15 events per line, 0 invalid) and the canary. One observation changed by design: a tool after the revocation is `not-published` |
| `p8-retry` | 1 passed | Unchanged: the retry with nothing sent to the project |
| `p9-epoch` | 2 passed | Unchanged, including K2: tools continue during a pending transition |
| `p10-attempt` | 1 passed | Unchanged; the settlement now answers as an intent with its outcome |

The adapted copies are not committed beside the originals: their diffs against the reviewer's files are in [probes-after/adapted/](probes-after/adapted/).

## 10. Checks

| Check | Result |
|---|---|
| Authority | 33 files, 323 tests, at this record's head. S2b's own tests: 15 files, 142 |
| composer-core | 48 files, 937 tests |
| Composer | 54 files, 859 tests |
| agui-bridge | 3 files, 10 tests |
| Typecheck | `pnpm -r typecheck`: every package |
| Mutation controls | 48 of 49 killed; 1 equivalent |
| Startup | 374.7 ms median workerd CPU for the whole bundle (p90 425.6, max 473.9; S2b's was 381.6), within the 700 ms target. 0 code generation while serving, 23 at startup as before. Bundle 2.17 MB, 358 KB gzip. 15 runs: [startup-results.json](startup-results.json). Repeated because B2 refused the measured lifecycle's confirmation: the tool now publishes the tests' hotel-results v3 and issues the confirmation from the snapshot the hold returned. Nothing else in the methodology changed |
| Unchanged | Historical browser behaviour; the A2UI baselines; the default artifact's isolation; publication and credential boundaries; uniqueness; terminal immutability; private-input protection. No fixture, golden, baseline, corpus, browser pin or protocol output changes |

## 11. Before any authority deployment

Nothing here is a deployment. Every earlier requirement still applies: decisions 149 and 159, the six deferred S1c observations (decision 162), and S2b's own list ([../README.md](../README.md), section 11).

The remediation adds:
- **The platform guarantees in a deployment.** Confirm that the same-turn alarm and commit, and alarm retries, behave as documented, before relying on the recovery guarantee in production.
- **Alerting.** Alert on `execution.config` `invalid`, on `dead` rows (`corrupt` or `error`) and on settlement intents closed as `exhausted`. Each needs a person.
- **A real system's confirmation contract.** For each real tool: its material parameters, its success answer naming them, and its idempotency. The synthetic contract here is a model, not a guarantee.
- **Rate limits for agent routes,** which S2b still does not implement.

The follow-up's correction adds ([../confirmation-contract/README.md](../confirmation-contract/README.md), section 11):
- **Registry change control.** Registry entries change only by a reviewed source change and deployment, never at run time.
- **A reviewed contract per real tool.** Each real tool needs its own reviewed confirmation contract before it can execute.
