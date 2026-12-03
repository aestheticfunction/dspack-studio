<!-- Preserved verbatim from the independent review session ("S1a/S1b security review", which also reviewed S1c and S2a), 2026-12-01: its final S2a report, as delivered. It reviewed the exact S2a head d3003fbe52fbec494b95dead1aae817904723999. Its two probe files are kept in probes/, rebuilt from that session's own transcript (PROBES.md). The probe paths in its last line are the review session's scratch container. The acceptance, and which evidence was independently reproduced and which only reported, are in ../README.md, section 10, and decisions 171 to 175 (../../DECISIONS.md). -->

# Independent review: S2a shared execution and task rules

## Reviewed head

- **S2a:** `d3003fbe52fbec494b95dead1aae817904723999` ([aestheticfunction/dspack-studio#159](https://github.com/aestheticfunction/dspack-studio/pull/159)), on `b547831`, which is current `main`. Draft, unmerged.
- The diff touches only `packages/composer-core/`, `apps/composer/experimental/` and `docs/`. Nothing in `apps/authority/` changed, so there is no new route.
- Nothing was modified, merged or deployed. My probes are untracked files in scratch worktrees.

## Executive verdict

S2a is a behaviour-preserving extraction. The pure functions own no authority, and the task modules moved verbatim. No material defect was demonstrated. One sentence in the record is inaccurate, and several interface constraints matter for S2b; neither blocks.

## Behavioural equivalence

- **Reading the diff.** The check order, the state each check reads, every reason string, the kept typed values, the log entries and commitment creation match the pre-extraction host line for line. `approvalCurrent` is the same comparison as before.
- **Golden provenance.**
  - Commit `0562fa4` adds only tests and goldens, with `host.ts` untouched.
  - I ran the host-side half of the head test against the true base tree, where `acceptance.ts` does not exist. All 70 cases match the head golden, including the four added later.
  - Changing one character of the golden fails it.
- **Differential run.** The same 250 seeded random sequences ran in the base tree and the head tree. They produced 7,217 answers, 7,285 log entries and 101 commitments, covering all fourteen refusal codes. The outputs are identical once wall-clock pipeline timings are removed.
- **Host responsibilities.** The host still owns its state, typed values, journal, commitment and log. The two journal refusals stay with it.
- The three preserved behaviours (length before trimming, `undefined` in a payload reason, one-bound range wording) are unchanged, as intended.

## N8 and purity

- **Explicit state only.** I supplied the surface and state as plain JSON read back from a string, the way a server would. Seventeen branches gave the expected judgment.
- **No hidden inputs.** With every input deep-frozen, and `Date.now`, `Math.random`, `performance.now`, `crypto` randomness and `fetch` replaced by functions that throw, all seventeen still ran, gave the same answer twice, and left the inputs unchanged.
- **No registry.** Pins that no approval object ever existed for are judged like any others. After the host withdrew, the same now-untrue records still judged favourably, while the host refused. A judgment is not authorization.
- **Client claims.** Approval, pins, epoch, credential and publication fields on an event change nothing. In the context they are refused as unexpected keys.
- **Shared reference.** The accepted `action` is the caller's own object, not a copy. Host instances are frozen; a server's parsed rows would not be.
- **Shape is not validated.** These all judged favourably:
  - three empty pin records;
  - one pin absent on all sides;
  - missing `withdrawn` flags.

  This is existing `samePins` behaviour, not a regression. A server must validate its own records before calling.

## Privacy

- **Refusal detail.** With a canary in every event position across eight refusal paths, no detail contained it. The detail fields seen were codes, declared names and limits, issued ids, keys and statuses.
- **Two things are not safe to keep:**
  - **`expected`** in a payload-value refusal is the issued literal. It carried a marker I placed in the surface's data, which in S2b an agent supplies.
  - **`values`** on an acceptance holds the typed values in the clear, the private one included and unmarked.
- **Safe for server diagnostics:** the code and its reason discriminator, declared input and payload names, declared limits, surface ids, keys and statuses.
- **Not for the server:** `actionReason` and `settleReason` quote what the client sent. They are the browser's wording and should never be imported by the authority.
- **Record correction.** The record says no private value is in either golden. The journeys golden has none. The host golden holds the synthetic one once, in the returned values of `accept-search`.

## Task and completeness

- **Verbatim.** The four whole-file moves differ from their originals by import lines only. Every code line of the three split modules (132 lines) exists verbatim in its source file.
- **Journeys.** The head journeys test, crafted traces included, passes against the base tree's task modules: 29 of 29.
- **One engine.** Wrapping one rule in the workspace instead of re-exporting it fails the identity test.
- **No reach-out.** A clock and storage read added to a task module fails its test.
- **Constraints for S2b** (existing behaviour, moved unchanged):
  - **Mutable memory.** `respond()` writes into the caller's `memory` object, so run state needs durable reconstruction.
  - **Scripted outcomes.** The consequential tool's outcome comes from test conditions, and every conversion returns project `P-2201`. The synthetic tools keep no record of keys.
  - **Echo.** A hotel tool summary quotes the typed destination.
  - **Run correlation.** A commitment belongs to a run if its key contains the session id as a substring.
  - **Fixtures.** The exported fixture arrays are not frozen.

## Independently reproduced evidence

| Evidence | Result | Source |
|---|---|---|
| 70 host cases against the base tree | Match | Mine |
| 24 journeys against the base tree | Match | Mine |
| Differential, 250 sequences | Identical apart from timings | Mine |
| composer-core suite | 850 of 850 | Mine |
| Experimental workspace suite | 441 of 441 | Mine |
| Deploy build | 30 files clean of 76 markers | Mine |
| The four initial survivors | Each passes the test as first written and fails the corrected test | Mine |
| Four further mutations | Three caught; one equivalent | Mine |
| CI run 46764210977 on the exact head | Success: `test`, `protocol-p0`, Workers Build | CI |
| The other 48 recorded mutations | Caught | Reported, not rerun |
| Authority suite, typecheck, chunk comparison with production | Pass | Reported or CI, not rerun |

- **The equivalent mutation.** Moving the earlier-open-commitment check ahead of input validation passed all 149 tests. A consequential action carries no inputs, by the loader's rule, so the order cannot be observed.
- **Full Composer suite.** In my worktree 838 tests passed, and two `app/` files could not load because a generated demo file was missing; I ran vitest without the generation step. They are outside S2a.
- **Unchanged.** No existing test, fixture, baseline or end-to-end file was modified. No default-build code imports the new modules.

## Material merge blockers

None.

## Deferred requirements

- The authority deployment-hardening list stands unchanged.
- Correct the record's sentence about private values in the goldens.

## S2b readiness and constraints

The extracted interfaces are sufficient as the rule layer. `judgeAction` and `judgeSettle` are synchronous and can run inside the object's commit, with pins computed in the preparation.

- **O6 fits.** `judgeSettle` reads only the commitment's status, so settlement after a withdrawal works, while `judgeAction` refuses new actions. Refusing a revoked credential's access to records is the server's own check.
- **O7 fits.** The Hotel search composition declares a private input, so the hotel task needs a separate non-private candidate with its own validation, approval and publication.
- **O8 is not covered, by design.**
  - The only duplicate rule is "an earlier pending or unknown commitment of the same action on the same composition id".
  - It does not see the same operation through another composition.
  - It does not block repeating a succeeded one.
  - It allows a new attempt after any failure.

The smallest additions S2b needs, none of which belongs in S2a:

1. **A business-operation identity** declared by the task and derived from server records, with a durable uniqueness guard in the commit. For estimates that is the estimate id within its business namespace. For hotels it is a server-owned booking intent, not the hotel id. This is distinct from the surface-level key and the commitment's identity.
2. **A failure classification** that separates "failed before any effect" from other failures, so that only the first permits an explicitly confirmed new attempt.
3. **A message check over data.** `actionOfMessage` needs the emitted messages for the version and catalog, which S0 says the server will not keep, and its reasons quote the client. It also lives in `host.ts` beside the approval registry.
4. **Record validation at the boundary:** complete pins, explicit booleans, and no mutation of the returned action.
5. **A refusal mapping** that keeps codes and declared names and drops `expected`, `values` and every browser reason string.
6. **Stateful synthetic adapters** with their own key record, and durable run memory in place of scripted outcomes.
7. **Completeness from session-scoped rows,** not key substrings.

Exactly-once acceptance is what these rules and a commit can give. Exactly-once effect still depends on adapter idempotency.

**Conclusion: ACCEPT.**

My probes are at `/tmp/claude-0/-home-user/28770dab-54ea-5a39-8a72-13428763122b/scratchpad/diff.probe.test.ts` and `/tmp/claude-0/-home-user/28770dab-54ea-5a39-8a72-13428763122b/scratchpad/a2/packages/composer-core/src/compositions/zz-pure.probe.test.ts`.