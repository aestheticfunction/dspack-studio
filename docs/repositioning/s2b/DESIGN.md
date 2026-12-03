# S2b execution design

Recorded before implementation, as decision 175 requires. It applies S0 (sections 4.3, 5 and 6), the S2a record and its independent review, and decisions 176 to 186. It is an implementation design, not a new architecture: everything not stated here is as S0 says.

Everything here is local and synthetic. Nothing is deployed.

## 1. Data model

These are new tables in the project's object (migration 4), all in the project's own SQLite. "Insert-only" means triggers refuse update and delete; "once" means one guarded update.

| Table | Holds | Mutability |
|---|---|---|
| `sessions` | `session_id`, `credential_id`, `audience_id`, `message_version`, `task_id`, `task_version`, `toolchain_epoch`, `created_seq`, `expires_at_ms`, `ended_seq`, `end_code` | Ended once |
| `session_references` | Per session: `ordinal`, the exact reference (composition, version, hash), the `publication_id` it was opened under, and the task `step` it serves | Insert-only |
| `surfaces` | `surface_id` (server-generated), `session_id`, `ordinal`, the exact reference, `message_version`, `envelope`, `catalog_id`, `approval_id`, `approval_generation`, `publication_id`, `toolchain_epoch`, `issued_generation`, `pins_json`, `state_id`, `step`, `actions_json`, `inputs_json`, `emitted_sha256`, `issued_seq`, `expires_at_ms`, `replaced_seq` | Replaced once |
| `action_records` | Per submitted action: `session_id`, `surface_id`, the declared action name only if the surface declares it, the issued component only if issued, `accepted`, `code`, the reason discriminator, declared field codes, the commitment key, the operation id, the carried inputs that were present (declared names), `seq` | Insert-only. At most 200 per session; beyond that, the session refuses further actions with `capacity` |
| `tool_records` | Per server tool call and per adapter result: `session_id`, `tool`, `ok`, `code`, the allowlisted output (fixture-derived values only), `entity_key`, the commitment key for an adapter result, `seq` | Insert-only. At most 200 per session, as for actions |
| ~~`task_memory`~~ | Not built: task memory is rebuilt from the session's own tool records (section 9) | |
| `booking_intents` | `intent_id`, `ordinal`, the normalised booking details (fixture hotel id, dates, guests), `created_session`, `created_seq` | Insert-only |
| `operations` | `operation_id`, `kind`, `entity_json`, `created_seq`. The namespace is the object's own project | Insert-only |
| `commitments` | `key`, `operation_id`, `attempt`, `session_id`, `surface_id`, `credential_id`, the exact reference, `approval_id`, `approval_generation`, `publication_id`, `message_version`, `action`, `component_id`, `payload_json` (the literal payload from the server's own surface), `adapter`, `status`, `accepted_seq`, `accepted_generation` | Status moves only along the lifecycle; terminal never changes |
| `commitment_history` | `key`, `status`, `source` (`acceptance`, `adapter`, `reconciliation`, `exhausted`, `person`), `evidence`, `seq` | Insert-only |
| `execution_outbox` | `key`, `adapter`, `state` (`queued`, `invoking`, `scheduled`, `done`, `dead`), `attempts`, `next_attempt_ms`, `lease_until_ms`, `last_code`, `accepted_seq` | Moves forward only; a `done` or `dead` row never changes |
| `agent_audit` | Per agent operation: `at`, `credential_id`, `op`, `session_id`, the subject id (a surface or commitment key), `outcome_code`, `generation`, `toolchain_epoch` | Insert-only. The existing audit table admits only people and the directory, so agent operations have their own |

**Operation uniqueness, enforced by the database.** A partial unique index on `commitments(operation_id) WHERE status IN ('pending', 'unknown', 'succeeded')` allows at most one locking commitment per operation. The acceptance transaction also checks it first, to answer with a code rather than a constraint error. A `failed` commitment is always a proven no-effect failure (section 4), so it never holds the lock.

**What is never stored:**
- an action's context values;
- a carried input's value;
- a client's field names;
- a client's version string;
- a tool's free-text input;
- a tool summary;
- a reason string.

`actions_json` holds the surface's bound actions as `instantiate` produced them. Their literal payloads come from the data the agent supplied for that surface. They are kept because they are the issued surface's contract, but they are never logged, never put in a refusal, and never used as an authorization fact without being checked against server records.

**The adapters' own records.** The synthetic adapters keep their records apart from these tables, in their own Durable Object (section 5).

## 2. Transaction ordering

Every operation is prepare (async, writes nothing that authorizes), commit (one `transactionSync`, nothing awaited), respond. This is S0 6.1. Every commit first re-checks the following, in this order, and the first failure answers:
1. the agent principal is fresh and of this build at this object's epoch;
2. the credential authenticates (this project, not revoked, not expired, the secret's hash matches);
3. the operation's scope is held;
4. the session belongs to that credential, is not ended and has not expired.

**Opening a session** (`session` scope):
- Prepare: compute each reference's current pins.
- Commit:
  - no transition barrier;
  - capacity (at most 20 open sessions per credential);
  - each reference: the stored hash matches, it is safe, and it declares no private input (O7);
  - a live publication of it, in this A2UI version, for the credential's audience, as derived standing, never the stored row alone;
  - for a task: the task is known at that version, and each of its steps maps to exactly one reference that meets it by declarations;
  - insert the session and its references, with expiry the earlier of 24 hours and the credential's expiry.

**Issuing a surface** (`session` scope):
- Prepare: run `instantiate` under the session's A2UI governor, with a server-generated surface id, and refuse an instance with any private or password input (O7, on the expanded instance).
- Commit:
  - no barrier;
  - the reference is one of the session's;
  - its publication is still live, its approval still the one that stands, and the epoch is unchanged;
  - no commitment of the current surface is pending or unknown (`outcome-pending`);
  - replace the previous surface and insert this one, with expiry the earlier of 15 minutes and the session's.

**Calling a tool** (`session` scope; non-consequential tools the session's task declares):
- Prepare: read adapter business state where the tool needs it.
- Commit: check the task's own prerequisites (records of this session), then insert the tool record and, for the hotel, the task memory or booking intent.

**Accepting an action** (`act` scope):
- Prepare: parse the renderer's message over data (section 6), load the surface, and compute the governed pins.
- Commit: the checks below, in order. Each refusal writes a code-only action record and answers with the closed refusal.
  1. **The surface.** It belongs to the session and is current (not replaced) and not expired.
  2. **The barrier.** No transition is pending, for a consequential action.
  3. **Live authority.** The surface's publication is still live (`not-published`), and its epoch is the object's.
  4. **The shared rules.** `judgeAction` runs over state rebuilt from the server's records (section 7).
  5. **Consequential only:**
     - the session's task maps the action to an adapter (`no-adapter`);
     - the operation is derived from server records (section 3), or refused (`ineligible`);
     - capacity: at most 100 open commitments per project;
     - the operation lock (`duplicate`).
  6. **On acceptance,** in the same transaction:
     - the operation row (if new);
     - the commitment (`pending`) and its first history row;
     - the outbox row (`queued`, due now);
     - the action record and the audit row.

  After the commit, still in the same synchronous turn, the alarm is set. The outbox row is the durable schedule. Every wake of the object (construction, request, alarm) re-arms the alarm from the earliest due row of both queues.

**Dispatching** (the alarm, no principal). One alarm serves both queues. Each run handles at most 5 due execution rows and at most 20 due index rows. Which queue goes first alternates between runs, so neither starves the other. For each execution row:
1. **Claim.** Mark it `invoking`, count the attempt, set a lease (30 s; shorter in tests).
2. **Ask first, from the second attempt.** Ask the adapter by key. A known outcome is recorded. "Never seen" allows the call. Anything else is `unknown`.
3. **Invoke.** Call the adapter with the key and the operation's entity, with a timeout. No transaction is open.
4. **Record.** One transaction records the adapter's tool record and moves the commitment along the lifecycle:
   - succeeded: `succeeded`, terminal, and the lock is kept;
   - failed with proven no effect: `failed`, terminal, and the lock is released;
   - anything else: `unknown`, scheduled again with backoff.
5. **Bounds.** After 8 attempts the row is `dead` and the commitment stays `unknown`, still locked.

Dispatch does not depend on the originating credential, publication or approval still standing (O6). The commitment is already a fact.

**Settling by hand** (a person with `approver`):
- Prepare: ask the adapter to *fence* the key. The adapter records that the key will never take effect, unless it already has; it answers with the key's final state.
- Commit: allowed only along the lifecycle.
  - **`failed`** needs the fence's answer "no effect". A person's word alone never releases the lock.
  - **`succeeded`** needs the adapter's answer "succeeded".
- The settlement restates the status the person saw (compare-and-set).

**Stopping during a transition.** These remain available while a transition is pending:
- ending a session;
- reading commitments and completeness;
- dispatch, reconciliation and settlement of accepted commitments;
- non-consequential actions and tool calls, which create no authority.

These are refused:
- opening sessions;
- issuing surfaces;
- accepting consequential actions.

A build the active epoch does not name refuses every agent operation, as for people (decision 163).

## 3. Business-operation identity

Three identities, distinct:

| Identity | What it is | Spans |
|---|---|---|
| Retry | The surface's action slot: `(surface_id, action, component_id)`. A repeated submission of the same message maps to the same commitment (`duplicate`, with its key) | One surface |
| Commitment (attempt) | The commitment key, derived from the retry identity (`idempotencyKey(surfaceId, action, componentId)`), and the adapter's idempotency key for that attempt | One attempt |
| Operation | `operation_id = SHA-256(canonical({ scheme: "composer.operation/1", namespace: { tenantId, projectId }, kind, entity }))` | Every attempt at the same business operation |

**The operation is declared by the server's task registry, not by the agent.** Each consequential action of a server task names its adapter, its operation `kind` and how its entity is derived from server records:

| Task | Action | Kind | Entity, derived from |
|---|---|---|---|
| `convert-estimate` v1 | `convert` | `estimate.convert` | `estimateId`: the estimate this session's own `get_estimate` record returned as Approved, after which a `check_project` record found the project valid. The action's literal payload must name the same estimate, or the acceptance is refused |
| `reserve-hotel` v1 (non-private variant) | `reserve` | `hotel.reserve` | `intentId`: the booking intent this session's latest `hold_choice` record holds. The payload's `hotelId` must be that intent's hotel |

**The identity never depends on:**
- the A2UI version;
- the composition or its version;
- the session or the surface;
- the credential;
- the task version;
- any key a client sent.

So changing the project's name, the composition, the protocol or the credential never permits a second conversion of the same estimate. A different estimate is a different operation.

**The namespace** is the project (tenant and project ids). Limitation: if two projects could one day address the same external business entity, each would hold its own lock. Uniqueness across projects would need a namespace above them, which the synthetic pilot does not have. The synthetic estimate adapter is also per project.

**Booking intents.** The boundary between a retry and a new reservation:
- `hold_choice` for a hotel with the same normalised details (hotel, dates, guests) **returns the existing intent** for those details in the project. That holds whatever session, surface, credential or protocol asks, while that intent's operation is not finally failed, or has no commitment yet. So asking again, in a new session or with a new credential, never creates a second operation for the same booking.
- **A genuinely new reservation** for the same details needs an explicit request (`newReservation: true`). That creates a new intent with the next ordinal. The confirmation screen then carries that ordinal, and the person confirms it explicitly.
- An agent can make that request. It cannot turn a retry into a new reservation without it, and the request is visible in the record.
- This is a synthetic boundary. A real system would establish intent with its own booking reference.

**The lock**, checked in the acceptance transaction and enforced by the partial unique index:

| The operation's commitments | A new acceptance |
|---|---|
| none | Allowed: attempt 1 |
| one `pending` or `unknown` | Refused: `duplicate` (the lock is held) |
| one `succeeded` | Refused: `duplicate` (durable protection) |
| only `failed` (each a proven no-effect failure) | Allowed: a fresh, explicitly confirmed attempt on a new surface, with a new key and the same operation |

An ambiguous timeout is never evidence of failure: it is `unknown`. Terminal outcomes never change.

**What is guaranteed.**
- Acceptance is exactly once per attempt, and the operation is unique in the project.
- Exactly-once *effect* holds only because the adapter treats the key as an idempotency key, and enforces its own business uniqueness as a second line.

## 4. Adapter contract and recovery

The adapters are a separate Durable Object class (`SyntheticAdapter`), one instance per project and adapter, with their own SQLite.

| Call | Answer |
|---|---|
| `invoke(key, operation)` | `succeeded` with an allowlisted result, `failed-no-effect` with a closed code, `in-progress`, or an error (unknown) |
| `status(key)` | `never-seen`, `in-progress`, `succeeded` with its result, `failed-no-effect`, `fenced` |
| `fence(key)` | The key's final state. A key never seen becomes `fenced`, and a later `invoke` of it is refused before any effect |

**The adapter's own records:**
- `effects(key, operation_id, state, result_json)`: insert-only per key;
- its business state:
  - estimates, seeded from a frozen copy of the fixtures, each converted at most once;
  - bookings, one per intent.

The same key never produces a second effect. A second conversion of an already converted estimate, under another key, is refused before effect (`already-converted`). Results carry distinct synthetic identities (`P-` and `R-` numbers from the adapter's own counter), never a constant.

**Faults, for tests only.** The control is reachable only when `SYNTHETIC_ADAPTER_CONTROL` is `test`, and through no route. A key can be made to:
- fail before effect;
- take effect and then lose the response;
- take effect late;
- hang past the timeout;
- answer `in-progress`;
- return an entity other than the one asked.

The authority treats a result whose entity is not the commitment's as `unknown`, never as success.

**Recovery, by crash point:**

| Crash point | State left | Next |
|---|---|---|
| Before the acceptance commits | Nothing | The agent retries: same retry identity, same key |
| After the commit, before dispatch | `pending`, `queued` | The alarm (re-armed on every wake) dispatches it |
| During the call | `invoking`, leased | After the lease: ask by key, then call only if never seen |
| After the effect, before recording | The same | Asking by key finds the effect: nothing runs twice |
| While recording | Rolled back to `invoking` | The same |

## 5. Messages, refusals and privacy

**Message validation over data.** A new pure function in composer-core, `parseActionMessage(message, issued)`, takes the issued surface's server-recorded metadata: its id, its envelope version and its catalog id. It validates the declared A2UI version, the envelope's shape, the action's fields, the catalog and the surface's line. It returns the event or a code with structured detail (field names from the closed action vocabulary, counts, never values). The host's `actionOfMessage` delegates to it and keeps its exact reason strings. The S2a goldens and the review's differential pin that. The authority never imports a reason-formatting function.

**What an agent's refusal carries:** the code from the closed set, and an allowlisted detail:
- the reason discriminator;
- declared input names with issue codes and declared limits;
- a commitment key of the agent's own session.

**Never carried, stored or logged:**
- client values or field names;
- issued `expected` literals;
- accepted `values`;
- reason strings;
- tool summaries;
- private values.

The judgment result is never persisted or logged whole: the action record keeps the fields listed in section 1.

**Private inputs (O7).** Refused before an executable surface exists:
- at session opening, if a reference declares a sensitive input or has a safety issue;
- at surface issuance, if the expanded instance binds any sensitive input or emits a password field.

A private value therefore never reaches the object. The hotel journey uses a distinct, non-private candidate (`hotel-search` v2). It is uploaded and then validated, approved and published on the server like any other definition. The packaged v1 is untouched.

## 6. Shared rules at the boundary

Before `judgeAction`, the server reconstructs its state from its own records and validates it:
- every one of the eight pins present, of its type and format, the A2UI version supported;
- explicit booleans for `withdrawn` and `shownBeforeWithdrawal`;
- bound actions and inputs of the stored shapes;
- the definition parsed from text whose hash is recomputed.

A missing, corrupt or incompatible record refuses with `authority-unavailable` and logs only an error class. The state is deep-copied and frozen before the call. The approval pins given are those of the approval that stands now, and only if it is the surface's own approval (else `null`, which the rules answer as `needs-recheck`). A favourable judgment is one input to the commit, never authorization by itself.

## 7. Completeness from server records

The server builds the shared evaluator's record shapes from its own rows:
- `discovered` records from the session's step references;
- `action` records from action records, with context rebuilt from the surface's issued payload and `"[present]"` for carried inputs that were present;
- `tool` records from tool records and adapter results;
- `commitment` records from commitment history.

Correlation is exact. A narrowly scoped extension of `evaluateCompletion` takes an optional `owns(key)` predicate in place of its key-substring test; the server passes "this key is a commitment of this session". Without the option, local behaviour is unchanged, which the S2a journey golden checks. No request has a field for a trace, an outcome or a commitment result.

## 8. AG-UI

The first step loads `agui-bridge` in the local Worker runtime. If it loads and behaves, the surface and action routes answer `Accept: text/event-stream` with one short AG-UI run, carrying names and codes only. If it does not, the JSON path ships and AG-UI is reported as blocked.

## 9. Amended during implementation

What changed while S2b was built, against sections 1 to 8 as recorded above. Each change is covered by the S2b tests (README.md).

1. **No task-memory table.** The hotel task's memory (its latest successful search) is rebuilt from the session's own tool records, which keep the normalised query: the fixture's own destination key, the checked dates, a whole number of guests and the hotels' fixture ids.
2. **The booking-intent boundary, made exact (section 3).**
   - The latest intent for the same normalised details is reused by every session, credential and A2UI version, **whatever its operation's state**. A failed reservation is therefore retried as the same operation, attempt 2.
   - `newReservation: true` creates the next intent only once the latest intent's operation has **succeeded**. While it is pending, unknown, or failed without a later success, the request is refused (`intent-open`): an agent cannot open a parallel intent to step around the lock.
   - The confirmation screen is bound to the intent by order, not by a field: the surface must be issued after the intent was held, or the reservation is refused (`ineligible`, `prerequisites`). The approved compositions are unchanged.
3. **Early refusals in prepare.** A pending transition refuses opening a session or issuing a surface before anything is prepared. A session whose publication has ended is refused before the engine runs. The commit checks both again.
4. **The surface's own approval row** is read and validated as a complete pin record whenever the judgment's state is rebuilt, whether or not that approval still stands; a corrupt one refuses with `authority-unavailable`.
5. **The rules' `commitments` input** is the session's own commitments, as the host's was. The operation lock is checked separately, across the whole project.
6. **A person's settlement** moves a commitment to `succeeded` or `failed` only. Restating `unknown` changes nothing and is refused (`conflict`, `status`).
7. **One more test fault:** `unavailable` (nothing recorded, nothing answered).
8. **AG-UI (section 8):** the compatibility check passed in the local Worker runtime. The authority imports a narrow `@dspack-studio/agui-bridge/server` entry (delivery events, the studio event names, the SSE encoder), never the client. Once the object has answered, the stream is HTTP 200, and a refusal is an event in it (`RUN_ERROR` for a surface, `studio.action.rejected` for an action). A refusal before the object (authentication, the request's shape) stays JSON.


## 10. Amended by the review's remediation

The independent review of S2b ([review/REVIEW.md](review/REVIEW.md), at `0d32422`) required three changes and recorded three observations. What follows amends sections 2, 4, 5 and 8, and section 9's item 6. Evidence and controls: [remediation/README.md](remediation/README.md). Item 8 is the correction required by the independent follow-up review of that remediation, at `c8a0186`.

1. **A person's settlement is authorized before anything reaches the adapter (B1; amends section 4).**
   - **The request is read first.** Only `succeeded` or `failed`, restating `pending` or `unknown`. Any other request is refused before any commit or adapter call.
   - **Authorize.** One commit is the ordering point. It re-checks the person's standing (`approver`), finds the commitment, requires the status they saw and that it is still open, and requires that no other settlement is open for it. It then records a durable **settlement intent** with its actor. A refusal here leaves the adapter and the commitment exactly as they were.
   - **Evidence.** Only an authorized, still open intent reaches the adapter: a fence for `failed`, a read-only status for `succeeded`.
   - **Finalize.** One commit applies the outcome the evidence supports. Otherwise it records that there was none (`no-evidence`), or that the commitment had already finished (`superseded`).
   - **The response** distinguishes the accepted intent from its outcome.
   - **Recovery.** The alarm completes an intent whose request ended between the steps, before dispatch; fencing and reading are idempotent. After 8 attempts without evidence, an intent is closed as `no-evidence`/`exhausted`, attributed to the person, and the commitment is unchanged. A dispatch answered `fenced` is attributed to the person whose intent fenced it.
   - **Storage.** The settlement record is forward-only, keeps its actor, and allows one open intent per commitment.
2. **A confirmation binds the server's own business details (B2; amends sections 3 and 5).**
   - **Which surfaces.** A surface carrying the task's consequential action is a confirmation surface.
   - **At issuance**, the task derives a closed snapshot from server records: the entity, every material parameter, the records it rests on, and the data the screen must state. Then:
     - the agent's data must equal the snapshot's data exactly;
     - ~~the emitted messages must show each material detail as visible text (a value bound only in an action's context does not count);~~ corrected by item 8: a material value appearing in some emitted string establishes no presentation. The check remains only as a consistency check;
     - the canonical form (`composer.confirmation/1`, with the surface's identity; `/2` with the reviewed contract since item 8) and its SHA-256 are stored on the surface.
   - **At acceptance**, the snapshot is derived again in the acceptance's own commit and must equal the stored one, and the digest is checked. The commitment carries the digest and the parameters.
   - **The adapter contract.** The adapter applies exactly the confirmed parameters. A success counts only if its answer names each one with its confirmed value. Completeness (the opt-in `admissible` of `evaluateCompletion`) counts a success only when what was executed is what was confirmed.
   - **Hotel.** Binds the hotel, name, area, destination, dates, nights, guests, price, total, currency and intent ordinal. The person's choice must be the held hotel.
   - **Estimate.** Binds the estimate id, title, client and total, and requires the continuation and review actions. The checked project's name, owner and start date must be the reviewed ones, and the adapter applies them.
   - **Definitions.** The approved v1 definitions cannot confirm, because they do not show every material field. New immutable candidates (hotel-results v3, conversion-review v2) were written to show them. Since item 8 they confirm only under their reviewed contracts. No approval is transferred.
3. **The alarm keeps working when part of it fails (B3; amends section 2's dispatch).**
   - **Row isolation.** Each row's failure is its own.
     - Storage damage (a value that does not parse, a missing row) locks the row as `dead`/`corrupt` and its commitment as `unknown`, with history and audit. Such a row is never marked failed and never sent.
     - Anything else is transient and counts against the 8 attempts. A row whose call may have happened stays `invoking`, so its next attempt asks the adapter by key first. At the bound it is locked as `dead`/`error`, and its commitment stays `unknown` and locked.
   - **Queue isolation.** Each queue's failure is its own (the turn, the directory index, settlements, dispatch), in either order.
   - **The next alarm is set on every exit**, in a `finally`, from what is still due.
     - After a failed run, it is at least a recovery floor away: 1 s, doubling per consecutive failed run, at most 60 s.
     - If re-arming from the queues throws, a plain alarm at the floor is set. If that throws too, the platform retries the handler.
   - **Fairness.** Due rows are taken longest-due first, then oldest accepted, five per run, so failing rows never hold the batch against rows that have waited longer.
   - **Durable scheduling.** Every commit that changes the execution queue (acceptance, claim, recorded outcome, row failure, settlement intent and claim) arms the alarm in its own synchronous turn, so the alarm is written with the commit.
   - **Invalid configuration fails closed.** Nothing is claimed or sent, the log says so, and only a re-check 60 s later is armed, never "now".
   - **Requests.** A request whose change is committed is no longer turned into a 503 by a failure while draining the directory queue, and it still re-arms.
4. **A refused scope is audited (amends section 5).** The refusal is returned from its commit and thrown after it, so its audit row is kept. A principal without standing still writes nothing. A tool's audit row records the tool's own outcome code, never `ok` for a failure.
5. **A task tool needs its session's publications standing now (amends section 2's table).**
   - **The rule.** Each publication the session was opened under must be live at the tool's commit, as for a surface. Every task tool writes a record a later step depends on (a search, a hold and its booking intent).
   - **Not affected.** Reading a commitment or completeness, ending the session, and a person's settlement.
   - **During a pending transition**, tools continue (they create no effect), and the consequential acceptance that could is refused until the transition ends. A newer epoch then expires the session (`expired`, `toolchain`).
6. **An AG-UI refusal keeps its detail (amends section 8).** A refused action's event carries the JSON answer's detail, read again member by member against the closed vocabulary (`allowedDetail`).
   - A retried confirmation whose first answer was lost learns its own commitment key and status, and the key is its `actionId`, as it was for the accepted and pending events it missed.
   - Another session's key is never present: the project adds one only for the caller's own session, and a key must have the commitment form.
7. **Section 9's item 6 stands, refined by B1:** a person requests `succeeded` or `failed` only, and the outcome is applied only with the adapter's evidence.
8. **A consequential surface needs a reviewed confirmation contract (the follow-up review's B2 correction; amends item 2 and sections 3 and 5).** The follow-up review at `c8a0186` ([follow-up/REVIEW.md](follow-up/REVIEW.md)) showed definitions that passed governance and the token check while presenting a dialog driven by other data, swapped labels, a contradictory statement, values only in a button label or a placeholder, or no client row. Record: [confirmation-contract/README.md](confirmation-contract/README.md).
   - **The registry** (`src/confirmation-contracts.ts`). Trusted source, frozen, reviewed by a person. Each contract binds the task and its version; the composition, its version and the exact SHA-256 of its stored definition; the confirmation state; the consequential action's declaration exactly as reviewed; and the server-owned data it confirms (`material`), with the declared data the reviewed template never reads (`context`). Four entries: hotel-results v3 and conversion-review v2, and the further versions the cross-version tests need (v4 and v3), each reviewed and entered explicitly.
   - **Never automatic.** A definition is never enrolled because an agent submitted it, because governance validated, approved or published it, or because its id or version matches. A contract is an additional requirement: validation, approval, publication and current authorization are still checked where they were.
   - **At issuance**, a surface carrying any consequential action needs the contract for exactly its task, definition hash, state and action declaration, or it is refused (`ineligible`, `reference`/`unknown`, `contract`). The agent may send no parameters and no data outside the contract's. The material data must equal the server's snapshot. The surface is then built again from the server's values in the contract's state, and the canonical form, `composer.confirmation/2`, binds the contract by value.
   - **At acceptance**, the contract is found again in the registry for the stored surface's definition hash, state and declaration, never taken from the stored copy. Without it nothing is committed. The snapshot, its digest, the operation identity and the adapter checks are unchanged.
   - **What is established.** Server-derived business parameters (item 2), and reviewed definitions and bindings (this item). The observed rendering of the supported candidates is evidence for those definitions in Composer's canvas. Real-human consent is not established.
   - **Scope.** Authoring, validation, approval, publication and non-consequential rendering never consult the registry. This is a temporary restriction of synthetic execution. A designer-facing confirmation-certification workflow for arbitrary custom compositions is future work.

