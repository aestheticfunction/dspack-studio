<!-- Preserved verbatim from the independent review session ("S1a/S1b security review", which also reviewed S1c, S2a and S2b), 2026-12-02: its final S2b report, as delivered at 11:37:55 UTC. It reviewed the exact S2b head 0d32422b241bb09531cbb8ff6eae0d8cdbe2049d. Its probe files are kept in probes/, rebuilt from that session's own transcript (PROBES.md). The paths in its section 11 are the review session's scratch worktree, which no longer exists. Nothing below this comment is changed. -->

# Independent security and execution review — S2b

**Reviewed head:** `0d32422b241bb09531cbb8ff6eae0d8cdbe2049d` ([aestheticfunction/dspack-studio#160](https://github.com/aestheticfunction/dspack-studio/pull/160)), base `57bd911a58d6a26b4c44495fe5957d2b3db6d574`. The PR is a draft, unmerged, 52 files. CI run 46796759129 passed on this exact head (`test`, `protocol-p0`, Workers Builds for the Composer).

## 1. Executive verdict

**CHANGES REQUIRED.** Most of S2b holds under independent testing: operation uniqueness, session and surface authority, adapter idempotency, the transactional outbox, autonomous dispatch after a hard kill, and all capacity limits at their boundaries. Three defects were reproduced, one in each area you marked high priority. Each has a small correction, and a targeted re-review of those three should be enough.

## 2. Reproduced blocking findings

**B1. A refused settlement still fences, and so cancels, a legitimate commitment.**
`settle()` in `project.ts` calls the adapter's `fence` before the commit that re-authorizes the person and checks the request. For a key the adapter has never seen, the fence is a durable write. The queued dispatch then receives `fenced` and the commitment becomes `failed`.

- Worker runtime: five refused requests by an approver each cancelled an accepted, queued commitment. The cases were a stale `expectedStatus`, `succeeded` with no evidence, an invalid outcome string, `unknown`, and `pending`.
- Node core: an approver whose role was revoked while the fence was in flight was refused `forbidden`, and the commitment still failed.
- The history reads `failed:adapter` with no actor, so nothing records who caused it.
- Controls: a non-approver is refused before the adapter is touched, and with no settlement request the commitment succeeds.
- Smallest correction: validate the outcome (`succeeded` or `failed` only) at the boundary. Then one commit that re-authorizes, checks `expectedStatus`, and records the requested settlement with its actor. Only after that, call `fence` for a requested `failed` and the read-only `status` for a requested `succeeded`, followed by the existing final commit.

**B2. The confirmation screen does not bind the business details it shows.**
The operation is correctly derived from server records, but everything displayed on the confirmation surface is agent-supplied `data`. The only check is the bound id plus issue order.

- Hotel: an intent held for Casa do Rio, three nights, total 426, was confirmed on a server-issued screen showing "Budget Inn", one night, Reykjavik, $1. It was accepted and reserved as held.
- Hotel: the person chose `h-102` on the results screen; the agent held `h-101` and showed `h-102`'s name and price. `h-101` was reserved and server completeness reported `completed`.
- Estimate: the screen showed another title, client, total and an unchecked project name and start date. It was accepted with no prior person action. The project details shown are not part of the operation at all (the adapter receives only `estimateId`).
- The existing checks do hold for what they cover: another hotel id, a screen issued before the hold, a newer hold, another estimate, and a replayed confirmation are all refused.
- The one field check (`payload.hotelId` against the intent) has no test in the PR: removing it survives the whole S2b suite.
- Smallest correction: when a surface carries the task's consequential action, verify the displayed fields against the server's own records and refuse otherwise. For the hotel that is selection id, name, total, nights and destination; for the estimate, id, title, client and total. Store a digest of the confirmed details on the surface and the commitment. Either bind the estimate's project details the same way or stop presenting them as part of what is confirmed.

**B3. The alarm handler does not meet S0 6.4 ("catches everything … always sets the next alarm itself").**
`alarm()` has no catch, and `rearm()` runs only after a clean pass.

- Node core, injected storage error on the first row: the alarm rejects, the second due row is not attempted, and no next alarm is set.
- Node core, a row that always throws (simulated storage corruption): every later row is blocked on every run.
- Worker runtime, an invalid execution setting with one row queued: the alarm re-arms for "now" and does nothing. The runtime used 45 CPU ticks in 3 s against 0 when idle, which is unbounded rescheduling.
- Smallest correction: catch per row and per queue, re-arm in a `finally`, mark a row that cannot be processed as dead with a code so later rows proceed, and do not re-arm for "now" when nothing can progress.

## 3. Session and surface authority

No defect found.

- Another credential of the same audience, another project's credential, a person's token, and malformed or unknown session ids all get `unknown` or `unauthenticated`, and write nothing.
- Wrong A2UI line, another surface id, another component, a reference outside the session, and a wrong definition hash are refused.
- After a publication is revoked: no action of any kind on the surface (the non-consequential `back` included), no new surface, no new session.
- After a newer toolchain epoch: session and surface accept nothing (`expired/toolchain`); reads and ending continue; an already accepted commitment still dispatches and succeeds.
- During a pending transition: sessions, surfaces and consequential acceptance are refused; non-consequential actions, tools and reads continue.
- Both race orders: I re-ran two of the PR's acceptance-commit mutations (withdrawal and publication revocation not seen in the commit) against its gap tests, and both were killed. The check is inside the commit.
- Observation: tool calls continue after the session's publications are revoked, and `hold_choice` still records a new booking intent. This is harmless here but must be gated for real tools.

## 4. Confirmation integrity

See B2. The current checks bind which operation is committed; they do not bind what the screen shows. They are not sufficient.

## 5. Business-operation uniqueness

No defect found; decision 132 holds.

- One booking reached at once through 0.9.1 and 1.0, two credentials, and two composition versions produced one commitment. The loser received `duplicate/operation` with no key.
- The same answer followed credential rotation, a runtime restart, a third credential, and success.
- An explicit new reservation after success is a new intent and a new operation. Before success it is refused.
- After a failure with the fence's proof: the old confirmation stays refused, and a fresh one is attempt 2 with a new key and the same operation id. While the outcome is `unknown`, another session is refused.
- Storage refuses a second open commitment, a replace, a delete, a changed operation, any change to a final outcome, and reopening a finished outbox row.
- Identity is the normalised details (hotel, dates, guests), not the hotel id alone; " LISBON " and "Lisbon" give the same intent.

## 6. Adapter recovery and manual settlement

Settlement: see B1. Otherwise sound.

- Two settlements at once: one applies, one conflicts, one history row by a person.
- Settlement racing dispatch: exactly one terminal outcome, matching the adapter's record.
- A stale attempt's late answer does not overwrite the newer attempt's record, and there is one effect. I tested the case where attempt 2 had already finished; the overlapping case was not exercised.

## 7. Transactional outbox and scheduling

- **Worker runtime:** the runtime was killed with SIGKILL right after the acceptance answer and restarted, and the project object was sent nothing. The effect appeared at the adapter 2.4 s later, observed only through the adapter's own binding.
- **Worker runtime, retry:** the first attempt failed without effect, and the retry ran on its own at about 4 s with no request to the project.
- **The commit-to-scheduling interval:** in the reviewed source the alarm is set in the same synchronous turn as the commit, so no such interval exists locally. A mutant that schedules 2 s later, killed in between, left the commitment `pending/queued` through 8 s of silence. It moved only when a read woke the object. So the constructor re-arm is not autonomous recovery; safety rests on same-turn scheduling.
- **Gaps in the PR's own evidence:** removing the same-turn re-arm, or the re-arm after an alarm run, survives its whole S2b suite. Its runtime tests poll the project, and each poll re-arms.
- At most five rows per run, oldest first, was confirmed in Node core. Alternation with the index queue was not measured under load.
- Not demonstrated: production atomicity of the commit and the alarm (it relies on Cloudflare's write coalescing), and a crash between recording an outcome and re-arming.

## 8. Capacity limits (Node core)

| Limit | Last permitted | First refused | Capacity freed | At once |
|---|---|---|---|---|
| 20 open sessions per credential | 20th | 21st `capacity/session` | by ending one; by expiry | 3 for 1 place: 1 accepted |
| 100 open commitments per project | 100th | 101st `capacity/operation`, nothing written | by a settlement; by dispatch | 2 for 1 place: 1 accepted |
| 200 action records per session | 200th | 201st | n/a | n/a |
| 200 tool records, 200 surfaces per session | 200th | 201st | n/a | n/a |

Another credential is unaffected by the session limit. An `unknown` outcome still holds its place. An accepted commitment's outcome is recorded even when the session's action records are full. Removing either the session or the commitment limit survives the PR's suite.

## 9. Privacy and completeness

- **Messages:** 22,728 generated messages gave byte-identical answers from the pre-S2b host and the S2b host (same SHA-256). The base tree was confirmed identical to the reviewed base. The authority imports `parseActionMessage`, not the host's wording.
- **Canaries:** a literal bound into an action payload is persisted in the surface's expected actions, by design. A displayed-only value is not persisted or logged. A tampered payload's refusal discloses nothing. The PR's own canary test was reviewed and passed locally, and I did not duplicate it.
- **Non-blocking defect:** a refused scope is not audited. The audit row is written and then rolled back by the throw (0 rows), contrary to the code's comment.
- **Completeness:** a missing person step is detected (the estimate run in B2 reads `in-progress`). The evaluator's "chosen" requirement is the hold tool record, not the person's choice, which is why the second hotel case in B2 reads `completed`.

## 10. AG-UI

No defect found, for both A2UI lines.

- All 30 events validated against `@ag-ui/core`'s schemas.
- Refusals arrive in-stream with HTTP 200. Authentication failure is JSON 401.
- A retried SSE confirmation makes one commitment.
- The server entry exports no client code.
- Observation: an SSE refusal drops the detail, so a client that lost the first answer cannot learn its commitment key from the retry.

## 11. Evidence

**Reproduced by me:**
- Everything in sections 2 to 10.
- The PR's authority suite: 25 files, 242 tests.
- Messages tests (87) and the completeness option tests (4).
- The default artifact check: 30 files clean of 76 markers.
- Ten mutations of my own, with the source restored after each: two killed, eight survived.

**Reported only:** the startup figures (methodology read, no material flaw seen) and 37 of the PR's 39 mutations.

**Probes** are untracked files in a scratch worktree. Your checkout and all tracked files are unchanged. They are in `/tmp/claude-0/-home-user/28770dab-54ea-5a39-8a72-13428763122b/scratchpad/b2/apps/authority/probes/`:
- `p1-settle.probe.test.ts`
- `p2-confirm.probe.test.ts`
- `p3-core.probe.test.ts`
- `p4-capacity.probe.test.ts`
- `p5-recovery.probe.test.ts`
- `p6-gap.probe.test.ts`
- `p7-matrix.probe.test.ts`
- `p8-retry.probe.test.ts`
- `p9-epoch.probe.test.ts`
- `p10-attempt.probe.test.ts`

Two more files sit outside that directory:
- `/tmp/claude-0/-home-user/28770dab-54ea-5a39-8a72-13428763122b/scratchpad/msgdiff.probe.test.ts`
- `/tmp/claude-0/-home-user/28770dab-54ea-5a39-8a72-13428763122b/scratchpad/b2-mutations.log`

## 12. Remaining limitations and deployment requirements

**Accepted synthetic limitations, not defects:**
- A renderer message is not proof of a person's consent (decision 183).
- The project is the namespace.
- An `unknown` outcome stays locked until an approver settles with adapter evidence, and a key in progress at the adapter cannot be fenced.
- There is no abandonment or cancellation route.

**Before any deployment**, in addition to the earlier list:
- the three corrections above;
- tests that fail without same-turn scheduling, the post-run re-arm, the hotel payload check and the capacity limits;
- rate limiting for credentials and agent routes, and fairness within the 100 open commitments;
- retention for sessions, records, booking intents and finished commitments, with the duplicate-protection consequence of pruning stated;
- tool access gated on publication standing;
- adapter test control provably unset;
- real-tool idempotency and server-derived confirmation of every effect parameter.

The authority remains undeployed: no workflow references it, and the database id is still the zero placeholder.

## 13. Readiness for S3

Not ready. Discovery and MCP would give more clients the ability to drive confirmations, so B2 in particular must be closed first, along with B1 and B3, and then re-reviewed.

**CHANGES REQUIRED**