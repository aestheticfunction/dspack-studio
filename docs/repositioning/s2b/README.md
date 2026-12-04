# S2b: durable execution, local and synthetic

**Status:** accepted. The final independent diff-only review of the confirmation contract accepted the exact head `59af64f` (section 15). Merged as `f3c1f2a`, a merge commit pinned to that head, and verified in production; the authority is not deployed. Earlier: reviewed independently at `0d32422` (CHANGES REQUIRED), then remediated (sections 12 and 13); a targeted follow-up review at `c8a0186` accepted the remediation but one narrow B2 presentation issue, then corrected by a reviewed confirmation contract (section 14).

S2b gives the project's authority S0's execution: governed sessions and issued surfaces, the task's non-consequential tools, action acceptance, durable commitments with a business-operation lock, an execution outbox with its dispatch to synthetic adapters, reconciliation and recovery, a person's settlement, and task completeness from the server's own records. It follows S0, the decision register, the S2a record and its independent review, as amended by decisions 176 to 186.

- **Base:** `main` at `57bd911` (the S2a merge, verified in production).
- **Design, recorded before implementation:** [DESIGN.md](DESIGN.md), with what changed during implementation in its section 9.
- **Decisions:** 171 to 175 (S2a acceptance and the S2b authorization), 176 to 186 (O6, O7, O8 and the rest of S2b), 187 (S2b as implemented), 188 to 192 (the review and its remediation), 193 to 195 (the follow-up review and the confirmation contract) and 196 to 200 (final acceptance, integration and the S3 authorization), in [DECISIONS.md](../DECISIONS.md).

**Local only.** Nothing is deployed, provisioned or connected to a Cloudflare account. No real credential, real tool, customer data, external agent or model is used. No S3 discovery, MCP endpoint, OpenUI, designer-facing publication interface or AI planner.

## 1. S2a integration and production verification

S2a ([aestheticfunction/dspack-studio#159](https://github.com/aestheticfunction/dspack-studio/pull/159)) was merged at its exact accepted head `d3003fb` as `57bd911`, a merge commit pinned to that head. Main CI (run 46786373930) passed `test`, `protocol-p0` and `production-hosted-ai-off`, and Workers Builds deployed the public Composer as version `d0b02528`, active and latest, with `HOSTED_AI` `"off"` on both. Hosted generation is unavailable, A2UI 0.9.1 is the default, experimental features are isolated, and the default artifact check is clean. Smoke: 32 of 33, the one failure being only the accepted analytics-beacon and favicon exceptions, with the expected optional local-agent probe. The authority is not deployed. Details: [s2a/README.md](../s2a/README.md), section 10.

**The acceptance record** is its own commit in this PR (`281f7a9`): the independent review verbatim at its reviewed head, its two probes rebuilt from the review transcript with their provenance, the reviewer's outputs, a rerun that reproduces them (the same differential digest; 5 of 5), and a table that keeps reproduced evidence apart from reported evidence ([s2a/review/](../s2a/review/)). The S2a record's privacy statement is corrected in place: the host golden holds the synthetic private input once, in an accepted action's returned values; the task-journey golden holds none. The three intentionally unchanged local behaviours remain (decision 174).

## 2. Commits

| Commit | What |
|---|---|
| `281f7a9` | The S2a acceptance record and its integration (documentation only) |
| `f05b0f3` | The S2b execution design and decisions 176 to 186, recorded before implementation |
| `5d2d514` | composer-core: `parseActionMessage` (message validation over data) and `evaluateCompletion`'s `owns` option |
| `e964dc8` | The authority's durable execution |
| `aa8fb88` | Interleavings and business-operation identity |
| `be47b59` | Adapters, recovery, settlement and lifecycle |
| `5e400e4` | Privacy canaries and completeness evidence |
| `cee5bf0` | Storage immutability and corrupt records |
| `ef58665` | The startup measurement, and an early-confirmation test |
| `045dea7` | The failing-first runner |
| `29d11d3` | Two tests the first failing-first run found weak, tightened; one alarm serving both outboxes |
| `e848cd4` | This record (draft), the design's amendments, decision 187 |
| `e5f4177` | The failing-first record |
| the last commit | This record completed |

## 3. The execution and transaction model

Every operation is prepare (may await; writes nothing that authorizes), commit (one `transactionSync`, nothing awaited), respond (S0 6.1). Every agent commit re-checks, in order: the principal (fresh, this build, this epoch), the credential (this project's, live, its secret), the operation's scope, and the session (the credential's own, not ended, not expired, of the current epoch). Then what the operation depends on, as of now ([DESIGN.md](DESIGN.md), section 2).

| Operation | Scope | What its commit checks and writes |
|---|---|---|
| Open a session | `session` | No transition; at most 20 open per credential; each exact reference unchanged, with no private input (O7) and a publication for the credential's audience whose derived standing is live; the task's steps each met by exactly one reference. Writes the session (24 h, bounded by the credential) and its references, each bound to its publication |
| Issue a surface | `session` | No transition; the session's own reference; its bound publication still live; no pending or unknown outcome on the current surface (`outcome-pending`). Prepare runs `instantiate` with a server surface id and refuses a private or password field on the expanded instance (O7). Writes the surface (15 min, bounded by the session), replacing the current one |
| Call a tool | `session` | The task's declared, non-consequential tools only. Writes a tool record of fixture-derived values and codes; never the tool's free text |
| Accept an action | `act` | The renderer's message, read by `parseActionMessage` against the current surface's recorded facts; the surface current and unexpired; the barrier for a consequential action; `judgeAction` over state rebuilt from the object's rows; the surface's publication still live and its epoch current; for a consequential action, the task's adapter, the operation from server records, capacity (100 open per project) and the operation lock. Writes a code-only action record; and on acceptance, in the same transaction, the operation, the commitment, its first history row, the outbox row and the audit row |
| Read a commitment, completeness | `session` | The credential's own session, ended or not |
| End a session | `session` | The credential's own session. Allowed during a transition |
| List and settle commitments | person, `approver` | Settlement restates the status seen, and needs the adapter's evidence: its fence's "no effect" for `failed`, its success for the commitment's own entity for `succeeded` |

**Dispatch** is the alarm's, with no principal: at most 5 due rows per run, oldest accepted first; a lease (30 s) on each claim; from the second attempt the adapter is asked by key before it is called; at most 8 attempts with bounded backoff, then the row is dead and the commitment stays `unknown`, still locked. One alarm serves the execution and the directory-index outboxes, alternating which goes first. Every wake of the object re-arms it from both.

**Stopping during a transition.** Refused: opening sessions, issuing surfaces, consequential acceptance. Available: ending sessions, reads, non-consequential actions and tool calls, dispatch, reconciliation and settlement. A build the active epoch does not name refuses everything, as before (decision 163).

**O6 (decision 176).** A commitment accepted before a withdrawal, a publication's revocation, a credential's revocation or a new epoch is a durable fact: it is dispatched, reconciled and settled, in acceptance order, with no dependence on the originating credential, which can no longer read it. Terminal outcomes never change. Not generalized to real tools.

## 4. Business-operation identity (O8, decision 178)

| Identity | What | Spans |
|---|---|---|
| Retry | The surface's action slot: a repeated message is `duplicate` with its key | One surface |
| Attempt | The commitment's key (composer-core `idempotencyKey`), also the adapter's idempotency key | One attempt |
| Operation | SHA-256 of `{scheme: "composer.operation/1", namespace: {tenantId, projectId}, kind, entity}` | Every attempt at one business operation |

The server's task registry declares each operation and derives its entity from this session's records; the agent never names it.
- **Estimate conversion** (`estimate.convert`): the estimate this session's own lookup last found Approved, followed by a passing project check, both before the confirmation screen was issued; the action's literal payload must name it.
- **Hotel reservation** (`hotel.reserve`): a server-owned booking intent for the normalised details (fixture hotel, dates, guests). The same details give the same intent to every session, credential and A2UI version. A new reservation for the same details needs `newReservation: true`, and is allowed only after the last one for them succeeded. The confirmation screen must be issued after the intent was held.

**The lock** is checked in the acceptance transaction and held by a partial unique index: pending, unknown and succeeded hold it; only failed (always a proven no-effect failure) releases it, for a fresh, explicitly confirmed attempt with a new key and the same operation. An ambiguous timeout is `unknown`, never failure.

**The namespace is the project.** Two projects that could address the same external entity would each hold their own lock; uniqueness across projects is not provided.

## 5. Evidence

All in the local Worker runtime (workerd through miniflare) unless marked *core*, which runs the object's own code over Node's SQLite to place one decision exactly between another's preparation and commit.

| File | Tests | What it shows |
|---|---|---|
| `s2b-journeys` | 4 | Both reference journeys, estimate and non-private hotel, in A2UI 0.9.1 and 1.0: accepted once, dispatched, succeeded, complete from server records, one effect at the adapter |
| `s2b-transactions` *core* | 13 | An acceptance held in its gap while a withdrawal, a publication's revocation, the credential's revocation or a new epoch commits: refused, nothing committed. Each other order: accepted, then dispatched and succeeded (O6). A competing acceptance of the same booking from another credential; the same message twice. The barrier, and what continues during it. One alarm serving both outboxes, alternating, at most five commitments per run |
| `s2b-identity` | 6 | One operation per estimate and per booking intent across A2UI versions, sessions, surfaces, composition versions (conversion-review v2, hotel-results v2) and credentials; durable protection after success, before the business precondition; a new reservation only by an explicit new intent; an early confirmation screen; attempt 2 after a proven no-effect failure |
| `s2b-adapters` | 11 | One effect per key, in turn and at once; the adapter's own business uniqueness; a crash before dispatch and a crash after the effect (real restarts); a lost answer, an answer past the timeout, a late success and an answer about another entity, each reconciled by key; exhaustion; settlement with and without evidence |
| `s2b-lifecycle` | 14 | Replaced, expired and ended surfaces and sessions; no revival by restoration, republication or another credential; scopes and ownership; no route or field for outcomes or traces; O7 at the session and on the expanded instance; another audience; versions and catalogs; a real pending transition; AG-UI runs |
| `s2b-evidence` | 4 | Privacy canaries in every client-controlled position, with positive controls; completeness evidence rules; completion stays historical |
| `s2b-storage` *core* | 9 | What the schema refuses; corrupt records refuse with `authority-unavailable` and log only an error class |
| composer-core `messages` | 87 | The message table recorded with the host as it was at `57bd911` reproduces; `parseActionMessage` agrees on every case; no issue carries a client value or name |
| workspace `completeness-owns` | 4 | Without `owns`, every recorded journey evaluates as before; with it, correlation is exact |

**The adapters.** A separate Durable Object class with its own SQLite: `effects` (one row per key, final once settled), estimates (seeded from a frozen copy of the fixtures, converted at most once) and bookings (one per intent). `invoke`, `status`, `fence`. Result identities (`P-` and `R-` numbers) come from the adapter's own counter, one per effect, never a constant. Faults are reachable only when `SYNTHETIC_ADAPTER_CONTROL` is `test`, through the binding; no route reaches the adapters.

| Fault | Seen as | Then |
|---|---|---|
| Fails before any effect | `failed`, lock released | A fresh attempt is accepted |
| Effect, then the answer is lost | `unknown` | Reconciled by key: `succeeded`, one effect |
| Effect, then an answer later than the timeout | `unknown` | Reconciled by key |
| Effect late, after the timeout | `unknown` (in progress) | `succeeded` when it finishes |
| Answer about another entity | `unknown`, a non-evidence tool record | Reconciled by key with its own record |
| Stays in progress | `unknown` after 8 attempts, row dead | Still locked; only a person with evidence settles it |
| Unreachable, nothing recorded | `unknown` | A person's settlement: the fence proves no effect |
| Crash before dispatch | `pending`, outbox queued | Dispatched once after restart |
| Crash after the effect, before recording | `invoking`, leased | After the lease: asked by key, recorded, never repeated |

**Completeness.** The server builds the shared evaluator's records from its own rows: references with steps, issued surfaces, action records (context rebuilt from the surface's own payload, `[present]` for carried inputs present), tool records and adapter results, and commitment history. Correlation is exact (`owns`: a commitment of this session). Refusals, a duplicate, a stale surface's action, another session's commitment and an answer about another entity never count; a conversion of an estimate other than the one last reviewed is refused; completion stays after a later withdrawal.

**Privacy.** Never stored, logged or returned: a client's values or field names, an issued literal, accepted values, reason strings, a tool's free text or summary, a private value. Refusals carry a closed code and an allowlisted detail: a reason discriminator, declared input names with issue codes and limits, a field of the closed action vocabulary, a count, or a commitment key and status of the caller's own session only. The issued surface's bound actions, including literal payloads from the agent's own surface data, are kept as the surface's contract and are never logged or put in a refusal.

**AG-UI.** The compatibility check passed: `agui-bridge`'s delivery path loads and runs in workerd. The surface and action routes answer `Accept: text/event-stream` with one short run: the A2UI batch as a `generate_a2ui` tool result, or the action's outcome as `studio.action.*` events with names and codes. The authority imports a narrow `@dspack-studio/agui-bridge/server` entry, never the client. JSON stays the default.

## 6. Failing-first

**All 39 mutations were caught** ([failing-first.txt](failing-first.txt), generated by `apps/authority/scripts/s2b-mutations.mjs`). Each removes or weakens one S2b safeguard, and the named test file must fail:

| Area | Mutations |
|---|---|
| Live authority at the commit: a withdrawal, a publication's revocation, a revoked credential, a surface shown before a withdrawal | 4 |
| The barrier: consequential acceptance, opening a session | 2 |
| Scope, ownership, an ended session, an expired surface, replacement while an outcome is unknown | 5 |
| Operation identity: the lock check, storage's lock, the identity depending on the session, the estimate the payload names, a second intent while open, a new intent on every hold, an early confirmation screen | 7 |
| The two outboxes: an alarm that skips execution, an unbounded batch | 2 |
| Dispatch and recovery: no ask-first, another entity as success, a timeout as failure, unbounded attempts, a lease never taken up again | 5 |
| Settlement without evidence | 1 |
| The adapters: the same key applied again, no business uniqueness, a fence that records nothing, a constant result number | 4 |
| O7: a private input at the session, on the expanded instance | 2 |
| Privacy: a disclosed issued literal, a tool's free text kept, typed values kept | 3 |
| Completeness: correlation by key spelling, every commitment one's own | 2 |
| The shared message rules: another catalog accepted, the host's wording changed | 2 |

**The first run found two weak tests**, and was stopped after its 17th mutation to fix them. Mutation 13 (storage without the operation lock) survived because the test's forged row named a surface that does not exist, so a foreign key refused it before the lock was reached. Mutation 15 (a conversion not naming the estimate last reviewed) survived because the test's later lookup also invalidated the project check, an earlier rule. Both tests now isolate their rule; the storage test gained a positive control. All source was restored from `git` before the fixes. The record above is a complete second run.

## 7. Startup

The established methodology (`apps/authority/scripts/startup.mjs`), repeated for S2b: cold starts in fresh workerd processes against a control, with both Durable Object classes bound in every configuration, and a served lifecycle extended through an agent's whole journey. 15 runs on this container ([startup-results.json](startup-results.json)):

| | Median | p90 | Max |
|---|---|---|---|
| workerd CPU, the whole bundle | 381.6 ms | 405.4 ms | 475.3 ms |
| The same, minus the control | 225.1 ms | 252.4 ms | 301.0 ms |
| Busiest thread | 311.7 ms | 339.6 ms | 404.4 ms |
| Wall clock | 377.3 ms | 393.2 ms | 464.2 ms |

Within the 700 ms target. Code generation: 23 at startup, as before S2b, and **0 while serving** across the full lifecycle, the agent's included. The bundle grew from 1.32 MB (224 KB gzip) to 2.14 MB (350 KB gzip): the execution code, the task fixtures, and AG-UI's encoder and event schemas. Results are named `s1b` in the JSON, as the methodology has always named the authority's entry. A local measurement is not proof about a deployment.

## 8. Changes to existing tests and tools

- Four S1c pinning assertions are updated to the S2b lists: two Durable Object classes and their migrations (`boundaries`), the closed log events (`boundaries`, which adds `execution.dispatch`), and the agent operations (`s1c-units`).
- The test harness binds every Durable Object class the proposed configuration names. The core harness gains an in-memory adapter namespace, agent principals and a transition switch.
- S2a's mutation runner finds `owns(a.key)` where it found the key-substring test (the same mutation).
- No fixture, baseline, corpus, browser pin or protocol output changes. The packaged sidecar is unchanged; hotel-search v2 is a candidate uploaded through the server's own path in the tests.

## 9. Checks

Run locally on the tree the review received (`0d32422`); the remediated figures are in section 13:

| | |
|---|---|
| Authority | 25 files, 242 tests (S2b: 7 files, 63 tests) |
| composer-core | 48 files, 937 tests |
| Composer | 54 files, 856 tests (the experimental workspace's included) |
| agui-bridge | 3 files, 10 tests |
| Typecheck | every package (`pnpm -r typecheck`) |
| Failing-first | 39 of 39 mutations caught |
| Startup | 381.6 ms median workerd CPU; 0 code generation while serving |
| Unchanged | no existing fixture, golden, baseline, corpus, browser pin, protocol output or packaged definition; one new golden, the message table recorded with the host at `57bd911` |

PR CI (the build, the browser suites, the default and experimental artifact checks, and `protocol-p0`) is reported on the pull request, against its exact head.

## 10. Remaining limitations

- **Synthetic only.** The adapters stand in for external systems with idempotency keys. Exactly-once *effect* holds only because they honour the key; a real system's guarantees must be established for each tool. Real tools, dispatch after withdrawal for real tools, emergency holds and cancellation need a separate authorization (decision 176).
- **The confirmation is not consent.** The renderer evidence observes the two reviewed confirmations in Composer's canvas; it is not proof that a real person saw, read, understood or meant to confirm anything (decision 183). A material value appearing in some emitted string proves no presentation at all: not that it is visible, nor under its own label, nor that the dialog states the transaction (section 14).
- **Only reviewed confirmations execute.** A consequential action executes only under a reviewed confirmation contract for its exact immutable definition (section 14). Custom compositions, and new versions of the supported ones, cannot carry one to execution until a person has reviewed them; a designer-facing certification workflow is future work.
- **The namespace is the project** (decision 178).
- **The booking-intent boundary is synthetic.** A real system would establish intent with its own booking reference.
- **Records are never deleted.** Sessions, surfaces, records and commitments accumulate; per-session caps bound a session, not a project's history. Retention is a later decision.
- ~~**Bounds not exercised at their limits.**~~ Corrected by the remediation: every bound is now driven to its limit in a test (section 13).
- **Alarm alternation** between the two queues is implemented but not measured under load.
- **Private inputs** stay unsupported on the server; vault handles and direct private renderer paths remain deferred (decision 177).

## 11. Before any authority deployment

Nothing here changes the deployment requirements. Still mandatory: decisions 149 and 159, and the six deferred S1c review observations (decision 162). S2b adds:
- the adapters' fault control must be off (`SYNTHETIC_ADAPTER_CONTROL` unset, as the proposed configuration leaves it), and the synthetic adapters replaced by real ones only under a separate authorization;
- the execution timings at their defaults, as the proposed configuration leaves them;
- abuse limits for agent routes (S0's `rate-limited`), which S2b does not implement;
- an independent review of S2b.

## 12. The independent review

The review of the head `0d32422b241bb09531cbb8ff6eae0d8cdbe2049d` (base `57bd911a58d6a26b4c44495fe5957d2b3db6d574`) found **CHANGES REQUIRED**. The product owner accepted it. It is preserved verbatim in [review/REVIEW.md](review/REVIEW.md), with its probes and outputs in [review/](review/) and their provenance in [review/PROBES.md](review/PROBES.md).

| Finding | What |
|---|---|
| **B1** (blocking) | A person's settlement fenced the adapter before its own authorization committed: five refused requests each left a durable fence, and the commitment then failed with no actor |
| **B2** (blocking) | A confirmation screen bound the agent's data, not the server's: another hotel, price, city and length of stay, or another estimate's title, client and total, were accepted for what was held |
| **B3** (blocking) | One exception ended an alarm run with no next alarm; a poisoned row blocked the queue; an invalid setting re-armed for "now" on every run |
| Observations | A refused scope was not audited (its row rolled back); tools continued after a revocation and recorded booking intents; an SSE refusal dropped the detail a client needs to recover its key; eight of the reviewer's ten mutation controls survived, including the removal of two capacity limits |

The review found no defect in the architecture, operation uniqueness, session and surface authority, the adapter design, AG-UI or the startup gate. Those are kept.

## 13. Remediation

Recorded in full in [remediation/README.md](remediation/README.md); the design's amendments are in [DESIGN.md](DESIGN.md), section 10.

| | What now holds | Evidence |
|---|---|---|
| B1 | A settlement is authorized in one commit (standing, the status the person saw, one open intent) and recorded as a durable intent before anything reaches the adapter. The outcome is applied only with evidence. The alarm completes an interrupted intent | `s2b-settlement` (24); B1-1 to B1-8 killed; p1's five defect assertions now fail |
| B2 | A confirmation binds a closed snapshot derived from server records. The agent's data must equal it; it is stored with its digest, derived again at acceptance, carried by the commitment, executed exactly, and checked again in the adapter's answer and in completeness. ~~It must be visible text~~: corrected by the follow-up, which showed that a token check establishes no presentation; a reviewed confirmation contract is required instead (section 14) | `s2b-confirmation` (22); B2-1 to B2-8 killed; all seven p2 cases now refused |
| B3 | Per-row and per-queue isolation; the next alarm on every exit with a bounded recovery floor (1 s to 60 s); corruption locked with diagnostics and never failed; uncertain effects kept locked; fail-closed configuration; same-turn durable scheduling; fair batches | `s2b-alarm` (12), `s2b-alarm-runtime` (3, workerd); B3-1 to B3-15 killed |
| Capacity | Every bound driven to its last allowed and first refused value, freed and contended | `s2b-capacity` (8); C-1 to C-10 killed |
| Corrections | A refused scope is audited; a tool's own outcome is recorded; tools need live publications; an SSE refusal keeps its allowlisted detail, so a lost answer retried recovers the agent's own key, never another's | `s2b-corrections` (10), `s2b-corrections-runtime` (1); K-1 to K-6 killed |

**The reviewer's controls M1 to M10.** M1 and M8 were already killed. M2, M3, M4, M5, M6, M7 and M9 are now killed. M10 is equivalent: a surface always carries its session's epoch, and the session's check runs first in the same commit. Details: [remediation/README.md](remediation/README.md), section 7.

**Startup.** Repeated with the measured lifecycle brought in line with B2: 374.7 ms median workerd CPU, 0 code generation while serving ([remediation/startup-results.json](remediation/startup-results.json)). Section 7 keeps S2b's own measurement.

**Recovery guarantee.** What is locally evidenced is kept apart from what rests on the platform's documented behaviour in production, and from what is not guaranteed: [remediation/README.md](remediation/README.md), section 5.

## 14. The follow-up review and the confirmation contract

The independent follow-up review of the remediated head `c8a0186` ([follow-up/REVIEW.md](follow-up/REVIEW.md)) is preserved with its probes, evidence and provenance in [follow-up/](follow-up/) ([follow-up/PROBES.md](follow-up/PROBES.md)).

**What it accepted and closed:** B1, B2's server-derived business parameters and adapter-effect integrity, B3, capacity, operation uniqueness, scope auditing, tool authority, SSE reconciliation, and M10's equivalence. None is reopened here.

**What it left open:** confirmation presentation. Six variant definitions, each governed, approved and published, passed the token check and were executed while showing a person something else.

**The correction**, recorded in full in [confirmation-contract/README.md](confirmation-contract/README.md):

| | What holds | Evidence |
|---|---|---|
| The contract | A consequential surface is issued and accepted only under a reviewed confirmation contract, entered in source, for its exact task, immutable definition hash, confirmation state and consequential action declaration, with the server-owned data it confirms. Nothing is enrolled automatically; a contract is required in addition to validation, approval, publication and current authorization | `s2b-contract-registry` (6) |
| Issuance | No contract: refused. No parameters; no data outside the contract's; the material data must equal the server's snapshot; the surface is built again from the server's values; the contract is bound by value in the stored canonical form (`composer.confirmation/2`) | `s2b-contract` (5, both A2UI versions) |
| Acceptance | The contract is found again in the registry for the stored surface; without it nothing is committed. The snapshot, digest, operation identity and adapter checks are unchanged | `s2b-contract-core` (3) |
| The six variants | Each executed at `c8a0186`; each now refused at issuance, in 0.9.1 and 1.0 | [confirmation-contract/failing-first.txt](confirmation-contract/failing-first.txt), [after.txt](confirmation-contract/after.txt) |
| Rendering | The reviewed confirmations, rendered by Composer's canvas in Chromium: each value under its own label, the dialog exact, the action sending the server's identifier; four doctored controls fail | [confirmation-contract/render/](confirmation-contract/render/) |
| Controls | C-1 to C-7 killed; C-8 equivalent | [confirmation-contract/mutations.txt](confirmation-contract/mutations.txt) |

**Carried forward:**
- **Deferred audit reconciliation.** An intent closed as `no-evidence`/`exhausted` keeps that outcome even when later adapter evidence establishes an attributed fence (B1, not reopened).
- **Not reproduced in workerd.** The settlement hard-kill window, between authorization and finalization, is evidenced on the Node core only.
- **Deployment requirements.** Every requirement in section 11 and the remediation's still applies. In addition, registry entries change only by a reviewed source change, and each real tool needs its own reviewed confirmation contract.

## 15. Final acceptance, integration and production verification

**The final review.** The independent diff-only review of the confirmation contract accepted the exact head `59af64f607bac086a018e69d302b9cacdf220811` (base `57bd911`, CI run 47160919983). It is preserved verbatim in [final-review/REVIEW.md](final-review/REVIEW.md), with its probes rebuilt from the review transcript ([final-review/probes/](final-review/probes/)), their provenance ([final-review/PROBES.md](final-review/PROBES.md)) and the reviewer's own outputs ([final-review/evidence.txt](final-review/evidence.txt)). The product owner accepted it.

What the reviewer established, each by their own run:

| | Finding |
|---|---|
| The six variants | All refused `contract` in 0.9.1 and in 1.0: the agent-controlled dialog (with the agent's own `selection`), swapped price per night and total, contradictory statements, tokens in an unrelated property, values only in a placeholder, and the estimate without a client row (E-1042). Each was approved and published first. Nothing executed: no commitment, booking or conversion |
| The boundary | The same steps on the reviewed versions were accepted and executed. With the registry match loosened to task and composition, the swapped-price variant was booked again in both versions |
| The four reviewed definitions | hotel-results v3 and v4, conversion-review v2 and v3. Each pinned hash equals the server's own hash; v4 and v3 differ from v3 and v2 only in their version number; all four are distinct |
| The registry | Frozen; consulted at issuance and acceptance from the one write site each; eleven near misses do not match; nothing in agent input, governance, approval or publication reaches it. A withdrawn, changed or doctored contract at acceptance writes no commitment or outbox row |
| Renderer reproduction | The committed renderer run reproduced: four confirmations pass, the four negative controls fail for the right reasons, and `results.json` regenerated byte-identically. The reviewer viewed two screenshots, byte-identical to the committed ones, and rendered their own journeys on all four pinned versions in both A2UI versions |
| C-8 | **Genuinely equivalent.** With the rebuild from the server's values removed, all 337 tests pass, and seven input shapes give the same emitted bytes. The rebuild stays as defence in depth |
| Other controls | The reviewer's other mutants of the contract's matching, binding and data checks were killed. Two surviving guards are unreachable for the current entries: the parameters check and the re-match after the rebuild |
| Settlement, recovery and execution | The follow-up's findings stand as accepted: B1, B2's server-derived parameters and adapter-effect integrity, B3, capacity, operation uniqueness, scope auditing, tool authority, SSE reconciliation and M10 |

**What this evidence is not.** It observes these four definitions rendered by Composer's canvas with the inline dialog, in a local Worker runtime and a local browser. It is not evidence of real-human consent, of another renderer, or of the platform's production behaviour. The local-versus-production limits recorded in the remediation ([remediation/README.md](remediation/README.md), section 5) stand.

**A mandatory change-control requirement** (decision 198). A contract pins the definition, not the toolchain, the catalog profile or the renderer. Any change to the toolchain (the engine, emitters or prepared gates), to the catalog profile, or to the renderer that draws a registered confirmation requires a re-review of the registered confirmations' rendering before deployment. The renderer evidence ([confirmation-contract/render/](confirmation-contract/render/)) is the minimum to repeat. This adds to registry change control (entries change only by a reviewed source change) and to the reviewed contract each real tool needs. It does not create a general certification system.

**Integration.** PR [aestheticfunction/dspack-studio#160](https://github.com/aestheticfunction/dspack-studio/pull/160) was checked at its accepted head, base and checks, marked ready and merged with a merge commit pinned to the head.

| | |
|---|---|
| Merge commit | `f3c1f2a048d078fe5b630d792e25fae8fa463619`, parents `57bd911` and `59af64f`, at 2026-12-03 19:31:38 UTC |
| Tree | `8cf3012c87dc3eb782c0e32e0dacb1a952613a17`, identical to the accepted head's |

| Commit | `test` | `protocol-p0` | `production-hosted-ai-off` | Cloudflare Workers Builds |
|---|---|---|---|---|
| `59af64f` on the PR (run 47160919983) | passed | passed | skipped (runs on `main` only) | preview uploaded, not deployed |
| `f3c1f2a` on `main` (run 47185990930) | passed | passed | passed | deployed, version `a1c0101c` |

**The public Composer, after the merge.**

| Check | Result |
|---|---|
| Active deployment | `3836a791`: version `a1c0101c`, 100% |
| Latest uploaded version | `a1c0101c`, the active one |
| `HOSTED_AI` | `"off"` on the active and the latest version |
| Hosted generation | `/api/models` offers only `scripted`; `POST /api/propose` is refused with 503 |
| What is served | Compared with a local default build of `f3c1f2a`: 13 of the 15 assets production's page references are byte-identical. `main-app` and the page chunk have the same length and the same modules, differing only in module ids and their order, which Next.js derives from the absolute build path. S2b changed nothing in the public Composer |
| Default artifact check | 30 files clean of 76 markers; none of the markers is in what production serves |
| Production smoke and the P2b default-build check | 32 of 33 |
| Protocol baselines | `protocol-p0` passed on `main` |
| Failed browser requests | The analytics beacon (blocked by the verification container's proxy), `/favicon.ico` (404), and Composer's own probe of the optional local agent at `localhost:8787` (refused) |

- **The one smoke failure** is the clean-load test. It fails only on the accepted exceptions: the beacon on its first attempt, the beacon and the favicon 404 on its retry.
- **The passing checks include** the default build's A2UI 0.9.1 default, with no version choice, and the experimental-isolation checks.

**The authority is not deployed.** Checked read-only through the Cloudflare API after the merge:
- The account's Workers are `af-site`, `dspack-studio`, `dspack-studio-composer` and `regular-superhero`. None is the authority, and no D1 database exists.
- The only Durable Object namespace is af-site's.
- No zone has a Worker route; no custom domain points to the authority.
- The Composer Worker's bindings are unchanged: `AI`, `ASSETS`, `BETA_OPERATOR_LOG`, `HOSTED_AI` and `PROPOSE_RATE_LIMIT`.
- No workflow names the authority.

**Carried forward, unchanged.** Every earlier deferred requirement and accepted limitation stands: decisions 149, 159, 162, 192 and 195, sections 10 and 11 above, the remediation's sections 5 and 11, the deferred audit-reconciliation requirement and the hard-kill window not reproduced in workerd (section 14). S2b is not reopened, and no general confirmation-certification system is built.
