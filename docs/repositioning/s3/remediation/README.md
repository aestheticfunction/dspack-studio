# S3 remediation: task readiness reports current execution eligibility

The independent review of S3 at `f7ef2c3` accepted it with one condition ([../review/REVIEW.md](../review/REVIEW.md)).
The product owner accepted the review and asked for the condition to be resolved before integration, together with a
closely related scope observation (decision 210). This is that correction. It is local and synthetic like the rest of
S3: nothing is deployed, provisioned or merged.

## 1. What was wrong

A task check (`POST /agent/v1/tasks/{task}/check`, and MCP's `check_task`, which is the same operation) could answer
`executable: true` with a `session` body when the authority already knew that opening the session would be refused.

| Case | Answered | The session route then |
| --- | --- | --- |
| A toolchain transition is pending (the review's condition) | `executable: true` and a `session` body | Refuses `authority-unavailable` until the transition ends |
| The credential has only `discover` (the review's non-blocking observation) | `executable: true` and a `session` body | Refuses `forbidden` |
| The credential has `session` but not `act` | `executable: true` and a `session` body | Opens it, and then refuses every action `forbidden` |

None of this was a security defect: the execution routes failed closed. But readiness said a task could be carried out
when the server knew it could not, which is what S3's readiness is for.

## 2. The correction

The change is in the one authoritative discovery operation, so HTTP and MCP answer identically. Two files changed:

- **`apps/authority/src/execution.ts`:** `scopesFor(task)`, the scopes carrying a declared task out needs, by the
  execution routes' own checks. `session` is needed to open the task's session, issue its surfaces, call its tools and
  read its records. `act` is needed to relay its actions, the consequential one among them. For both declared tasks this
  is `session` and `act`. The `discover` scope implies neither.
- **`apps/authority/src/agent/discovery.ts`:** `checkTask` reads, in its commit, the credential's own scopes from its
  stored row and the transition state from the request's principal. `readiness()` then decides `executable` from them.

**Structural readiness is unchanged.** `ready` still means every step resolves to exactly one exact version, with the
existing codes `none`, `ambiguous` and `private-input-unsupported`. The steps, their references and candidates, and the
consequential step's contract are all still reported.

**Execution eligibility is new.** A ready task is `executable` only when all three hold:

1. a reviewed confirmation contract in S2b's registry (unchanged, still the authority);
2. every scope in `scopesFor(task)`;
3. no pending toolchain transition.

Otherwise the answer is `ready: true`, `executable: false` and `session: null`, with the code of the first condition
that fails. The order is fixed:

| Order | Code | When | Retrying helps? |
| --- | --- | --- | --- |
| 1 | `no-confirmation-contract` | The consequential version has no reviewed contract | No: the registry must change |
| 2 | `forbidden` | The credential lacks `session` or `act` | No: another credential is needed |
| 3 | `authority-unavailable` | A toolchain transition is pending | Yes, after the transition |

When a task is not ready, its step code is given, and it comes before all three.

**The transition state and its ordering.** The check reads `toolchain.transition` from the principal the Worker built
from the directory for this request. That is the same state the session route's barrier reads, and it is read in the
same place: inside the commit. The task check therefore claims exactly what the session route would decide for the same
observation, and no more. It is advice for this request, not a reservation: a transition can begin or end between the
check and the session. The barrier itself is unchanged and stays authoritative. It still stops session opening, surface
issue and consequential acceptance during a transition, and reads go on.

**The scopes.** They are read from the credential's row in the same commit that authenticates it, so a revoked
credential is `unauthenticated`, as before, and never a readiness answer. A discover-only credential still reads every
composition, reference and task declaration, and every step's resolution. It only never receives a session body.

**Unchanged.** The execution routes' own checks all stay authoritative: session, surface, tool, action, publication,
approval, scope, capacity and the barrier. So do the confirmation-contract registry, the HTTP and MCP contracts' shapes,
caching (`no-store`, `ttlMs: 0`), the independent agent and renderer, exact-reference discovery, and the historical
protocol baselines.

## 3. Tests

The tests were written first. Against the unchanged source, 9 failed and 69 passed ([failing-first.txt](failing-first.txt)).

| Required case | Test | Runtime |
| --- | --- | --- |
| An otherwise executable task during a pending transition | `s3-core`: "while a transition is pending, … ready but not executable, and session opening stays barred" (the updated test); `s3-mcp`: "during a real pending transition …" | Node core; Worker runtime, real `beginTransition` |
| A discover-only credential | `s3-core`: "a discover-only credential: ready, not executable, `forbidden` …"; `s3-mcp`: "each standing, outside a transition …" | Both |
| A credential that can open sessions but lacks `act` | `s3-core`: "a credential that can open a session but not relay actions …" (the action route refuses it `forbidden`); `s3-mcp`: "each standing …" | Both |
| A fully scoped credential, no transition | `s3-core`: "a fully scoped credential with no pending transition …" (its `session` opens); `s3-mcp`: "each standing …" | Both |
| An abandoned transition restores eligibility where existing authority still stands | `s3-core`: "an abandoned transition restores eligibility …, and only there" (a version withdrawn during the transition stays gone); `s3-mcp`: "during a real pending transition …" (abandoned, the session opens) | Both |
| A new toolchain epoch revives no earlier publication | `s3-core`: "activating a new toolchain epoch revives nothing published under the earlier one" | Node core |
| HTTP and MCP equivalent | `s3-mcp`: every new case asserts that `check_task`'s structured result deep-equals the route's parsed result, for each standing, during a real transition and after it; the existing equivalence test now covers a discover-only and a fully scoped credential | Worker runtime |
| Credential revocation and publication standing | `s3-core`: "current credential revocation and publication standing …"; and the existing `s3-discovery` and `s3-mcp` revocation tests, now with fully scoped credentials | Both |
| Precedence | `s3-core`: "a missing scope is named before a pending transition"; `s3-mcp`: "a missing confirmation contract is named before a missing scope or a pending transition" (under a real transition) | Both |
| A damaged publication record | `s3-core`: two tests, below | Node core |

**The damaged publication record.** The review found that replacing the publication-standing check with "a row exists"
passed every S3 test (its K2). The routes end publications eagerly, so in every state they can reach the two checks
agree. Two Node-core tests now damage hotel-results' publication directly in storage, after dropping the guard that
forbids it. Each record is left in place, unrevoked, for the credential's audience and the requested A2UI version:

- the reviewer's own damage (`n2-void`): stamped with another toolchain epoch;
- citing an approval that is not the one standing for its definition.

In both cases the version is not listed, its reference check is `ineligible`, and the task is not ready. Control R5
replaces the standing check with a row-existence check, and exactly these two tests fail. This is a regression test
only, not storage hardening.

**Existing tests changed, and why.** Only tests whose expectations encoded the corrected behaviour changed:

- `s3-core`, the pending-transition test: it asserted `executable: true` during a transition. It now asserts the
  correction, and that the barrier still refuses the session.
- Seven tests asserted `executable: true` (or opened the returned session) with a credential lacking `session` or
  `act`. They now use a fully scoped credential; what they test is otherwise unchanged:
  - `s3-core`: "a superseded toolchain";
  - `s3-discovery`: "each task is executable …", the withdrawal test, the publication-revocation test, and "a valid
    discovery, then a revocation before the session";
  - `s3-mcp`: the route-equivalence test, which now checks both standings, and the withdrawal test.

No unrelated test changed.

## 4. Mutation controls

Five focused controls ([mutations.py](mutations.py), [mutations.txt](mutations.txt)) were run on the final test files.
All five were killed:

| | Protection removed | Killed by |
| --- | --- | --- |
| R1 | The transition check | 4 tests: the transition cases, in both runtimes |
| R2 | The scope check (discover alone implies execution) | 6 tests: discover-only and session-without-`act`, in both runtimes, and precedence |
| R3 | `act` in the required scopes (session alone implies consequential execution) | 2 tests: session-without-`act`, in both runtimes |
| R4 | `session: null` when not executable | 10 tests |
| R5 | Publication standing, replaced by a row-existence check | The two damaged-publication tests, exactly |

The historical catalogue was not rerun. Only S3's M4, whose source pattern moved with this change, was updated in
[../mutations.py](../mutations.py) and run alone. It is still killed.

The review's other two survivors are accepted as redundant guards (decision 211): the early scope check, and the
protocol match inside the reference check.

## 5. Verification

| Check | Result |
| --- | --- |
| `apps/authority` typecheck | Clean |
| The authority suite | 417 passed, 3 gated skipped (S3's 405, plus 12 new) |
| The S3 suites (`s3-core`, `s3-mcp`, `s3-discovery`) | 79 passed |
| The independent agent (`S3_INTEROP=1`) | 4 passed: 2 A2UI versions, 8 journeys, 190 of 190 checks |
| The validators on the committed transcripts | Unchanged: MCP 146 pass and 1 `n/a`, A2UI 166, AG-UI 128, all controls caught |
| The validators on this run's fresh transcripts | The same counts, all controls caught |
| `pnpm -r typecheck` | Clean |
| Exact-head PR CI | In the PR description |

**No evidence was regenerated.** The independent agent uses a fully scoped credential outside any transition, so every
answer it received keeps its earlier shape. The committed transcripts, `validation.json` and `interop/run/result.json`
therefore stand as recorded. A fresh run's transcripts pass the same validators with the same counts. As instructed, the
startup benchmark was not repeated. The change adds one array filter and two field reads to a commit that already ran,
and no request-time code generation.

## 6. Also corrected

[../PINS.md](../PINS.md) now lists the empty `requested` value in unsupported-revision errors as a recorded deviation,
next to the OAuth deviation. It explains that the schema requires the field, that the endpoint never repeats a value a
client sent, and which control guards it.

## 7. Deferred, not changed here

These are deployment-hardening requirements (decision 211). [../README.md](../README.md) section 18 lists them with the
earlier ones:

- **MCP authentication and validation order.** The MCP endpoint validates before it authenticates. A well-formed but
  unknown or revoked credential gets static answers instead of 401: a tool error for invalid arguments, 400 for an
  unknown tool, 404 for `initialize`. Nothing project-specific is disclosed. Align this with the HTTP routes, which
  authenticate first, while keeping the transport errors the revision requires.
- **Cross-audience timing on reference checks.** Preparation reads publications to any audience before the commit
  narrows to the caller's, so timing could differ for another audience's version. This comes from reading the code and
  is not measured; it needs investigation.
- **The session route's definition-existence disclosure,** carried forward from S2b.
- **Rate limits and usage counters.**
- **The external MCP authorization decision:** OAuth, or the authority's own credential.

The oversized-candidate `EPIPE` race in `lifecycle.test.ts` remains separate test-harness maintenance, after S3 is
integrated. It is not fixed in this PR.

## 8. Status

This is ready for the diff-only check, which is confined to these corrections. PR #161 stays a draft. There is no
merge, authority deployment, provisioning, paid inference, real tool, new infrastructure or designer-facing change.
