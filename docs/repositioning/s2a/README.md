# S2a: the shared execution and task rules in composer-core

Authorized by the product owner on 2026-12-01 (decision 165), once S1c was integrated and verified in production. It implements S0's S2a ([s0/README.md](../s0/README.md), section 9): a behaviour-preserving extraction, from the verified `main` at `b547831`. Decisions 166 to 170 ([DECISIONS.md](../DECISIONS.md)).

**Accepted** by the independent review at `d3003fb` and by the product owner (decisions 171 to 175), and merged as `57bd911`. Acceptance, integration and production verification: section 10.

**No server change.** Nothing is deployed, provisioned or connected. No session, surface, commitment record, outbox, tool dispatch or agent route exists anywhere: those are S2b's, and still undecided (section 9).

**Stops at:** the host's acceptance rules as pure functions, and the task rules in composer-core, with the local behaviour identical.

## 1. Result

| | |
|---|---|
| Acceptance rules | `judgeAction`, `judgeSettle` and `inputIssue` in `packages/composer-core/src/compositions/acceptance.ts`. The governed host calls them with its own state and builds its existing reason strings from their structured detail |
| Task rules | `packages/composer-core/src/tasks/`, exported as `@dspack-studio/composer-core/tasks`: contracts, planning validation, run records, completeness, and both reference tasks with their synthetic tools. The workspace's files re-export them |
| Behaviour | Identical. A table of 70 host cases and 24 task journeys was recorded from the code before any S2a change. It reproduces exactly |
| Equivalence | The host and the pure functions agree on all 70 cases, with the state supplied as data |
| Failing-first | 52 mutations, each moving one check, weakening one rule, or letting the pure functions read client data or runtime state. The record: [failing-first.txt](failing-first.txt) |
| Existing tests | Every existing test passes unedited. No existing test file changed |
| Default build | Unchanged. 30 files clean of 76 markers, and its chunks equal production's apart from the build-path module id |

## 2. Module boundaries

| New file | From | What |
|---|---|---|
| `compositions/acceptance.ts` | the checks inside `host.ts`'s `actNow` and `settle`, and `inputValueIssue`'s rule | `judgeAction`, `judgeSettle`, `inputIssue` (eight issue codes), `idempotencyKey`, `OUTCOME_NEXT` |
| `tasks/contract.ts` | `task-contract.ts`, whole | Contracts, `validateContract`, `contractOf`, `matchGoal`, `stepFor`, `unmet`, `selectFor` |
| `tasks/planning.ts` | the declarative and validation half of `planner.ts` | What a planner reads and proposes (`TaskEvent`, `ToolRecord`, `Plan`, `EntryPlan`); a scripted task's declared behaviour (`ScriptedBehaviour`, `ScriptedTask`); `defaultConditions`, `validateSelection`, `validatePlan` |
| `tasks/records.ts` | the record types of `session.ts` | `SessionRecord`, `TransitionEvaluation`, `Verdict`, `TRACE_SCHEMA` |
| `tasks/completeness.ts` | `completeness.ts`, whole | `evaluateCompletion` |
| `tasks/hotel.ts`, `tasks/estimate.ts` | `task-hotel.ts`, `task-estimate.ts`, whole | The two reference tasks, with their fixtures, synthetic tools and scripted behaviour |
| `tasks/catalog.ts` | type declarations from `discovery.ts` and `eligibility.ts` | `CompositionReference`, `DiscoveredComposition`, `AgentCatalog`, `DISCOVERY_SCHEMA`, `EligibilityReason`: what the contract and the records read |

**What stays in the experimental workspace:**
- the `Planner` interface and the scripted planner (`planner.ts`), the one implementation, which reads the moved task behaviour;
- the Playground session (`session.ts`);
- discovery and eligibility themselves, which read the browser's authority;
- the commitment journal, storage and the interface.

**The workspace's moved files are narrow re-exports:**
- `task-contract.ts`, `task-hotel.ts`, `task-estimate.ts` and `completeness.ts` are one `export { … } from "@dspack-studio/composer-core/tasks"` each, naming exactly what each file exported before.
- `planner.ts`, `session.ts`, `discovery.ts` and `eligibility.ts` re-export the moved names beside their own.

Every existing import is unchanged, and there is one task engine: each re-exported name is composer-core's own object (`tasks-moved.test.ts`).

**Verbatim.** Apart from import paths and two file headers, the moved code is unchanged:
- `contract.ts`, `completeness.ts`, `hotel.ts` and `estimate.ts` differ from their originals at `b547831` by their import lines only (one or two each).
- The moved half of `planner.ts`, the record types and the catalog types are byte-identical to their originals.

**Nothing in `tasks/` reaches out.** It imports only its own modules and the host's `ActionEvent` and `Outcome` types. It reads no browser API, storage, network, clock or randomness (`tasks.test.ts`). It is in a subpath the default build does not import.

## 3. The pure functions

`judgeAction(surface, state, event)` runs the host's checks in the host's order:
1. stale;
2. duplicate or locked;
3. withdrawn (now), then shown before a withdrawal;
4. needs-recheck: the approval's standing, then the surface's own pins;
5. needs-confirmation, then unauthorized;
6. payload-mismatch: unexpected keys, then a payload value;
7. invalid-input;
8. for a consequential action, an earlier open commitment of the same action.

It returns one of two results:
- **Accepted:** the bound action, the trimmed carried values, the inputs read, and (for a consequential action) the key its commitment would take. It creates no commitment.
- **Refused:** a code with structured detail.

`judgeSettle(commitment, outcome)` checks, in order: unknown key, invalid outcome, then a move a final outcome does not allow. The same outcome again changes nothing.

**What they read:**
- `surface`: the issued surface's id, composition, pins and bound actions;
- `state`:
  - the governed definition;
  - the open commitment;
  - whether the approval is withdrawn;
  - whether the surface was shown before the latest withdrawal;
  - the pins of the approval the caller holds;
  - the pins the composition is governed under now;
  - the commitments the caller knows of;
- `event`: the action event.

**What they never do:** own authorization state, write, invoke a tool, execute anything, create a commitment, or read storage, the clock or any process-wide state. `acceptance.ts` has one runtime import, `samePins` from `./instantiate`; a test fails if that changes.

**Structured detail.** A refusal names only declared input and payload names, declared limits, issued surface ids, keys and statuses. It never carries a value or a field name the client sent:

| Code | Detail |
|---|---|
| `stale` | the current surface's id, or none |
| `duplicate` | accepted here: the surface, key and status; or an earlier open commitment: the action, key and status |
| `locked` | the surface, the accepted action, key and status |
| `withdrawn` | withdrawn: the composition and version; or shown before the withdrawal; with the surface |
| `needs-recheck` | the approval's standing, or the surface's own pins; with the composition |
| `needs-confirmation` | the declared confirmation states |
| `unauthorized` | nothing |
| `payload-mismatch` | unexpected keys: the declared keys allowed; or a payload value: the declared key and the issued value |
| `invalid-input` | per input: its declared name, an issue code (`not-text`, `too-long`, `required`, `too-short`, `not-a-date`, `not-a-real-date`, `not-a-whole-number`, `out-of-range`) and the declared limit it broke |

**The host keeps its responsibilities.** `host.ts` supplies its own state and keeps:
- that state;
- the values typed, carried to the next screen;
- the commitment journal and the commitment itself;
- the log.

It builds its existing reason strings from the detail and the event it holds (`actionReason`, `settleReason`, `inputIssueText`). Only there does a value or a name the client sent appear, exactly as before.

The journal's two refusals stay in the host: a duplicate another tab keeps, and a commitment that cannot be recorded. They are persistence outcomes, after the rules. A server's equivalent is S2b's commit.

## 4. N8: what a judgment is, and what it is not

N8 (decision 144) required that isolate-wide runtime approval objects never become server authority. S2a keeps them out of the reusable rules entirely, and makes the distinction explicit in code and tests.

- **A favourable judgment is not authorization.**
  - "Accepted" means only that the rules found nothing to refuse in the state the caller supplied.
  - Told that a withdrawn composition is not withdrawn, `judgeAction` accepts. The host, which holds the truth, still refuses (a test shows both).
- **The registry of issued approvals is not an input.**
  - The host's process-wide `WeakSet`, `WeakMap` and counter of approvals that `recheck` issued stay in `host.ts`. They are used only by the host's own `approve`, `restore` and commitment metadata, as before.
  - `judgeAction` is given pins, plain data, never an approval object.
  - A test fails if `acceptance.ts` names the registry, imports the host, or reads storage, the clock, randomness or the network.
- **Client evidence is never read.** Extra fields on an event (an approval, pins, `approved: true`, a generation) change no judgment. In the context they are unexpected keys and are refused.
- **What a server must supply (S2b, not built here).** Its own verified, transactionally current records:
  - the publication and its derived standing;
  - the approval's identity and generation;
  - the toolchain epoch;
  - the credential's identity, standing and scope;
  - the session and the issued surface's authority;
  - the commitments and duplicate-operation state.

  None of these records exists in S2a. No browser-local approval store or runtime approval cache is imported into the reusable rules.

## 5. Evidence

**The tables, recorded before the extraction.** Commit `0562fa4` holds both tables and their goldens, recorded from the code as it was before any S2a change:

- **`acceptance.test.ts`: 70 cases.** Each drives a real host into one state and sends one action, message or outcome. The cases cover:
  - successful, malformed, stale, withdrawn, unauthorized, duplicate, pending, unknown, failed and cancelled cases;
  - every invalid-input issue;
  - every pair of checks whose order matters.

  For each case it records the code, the exact reason, the fields, the key, the values, the commitment, the host's log entries, and what the next screen carries. Four ordering cases were added after the extraction. The whole golden was then re-recorded with `host.ts` and `index.ts` exactly as at `0562fa4` (`packages/composer-core/scripts/s2a-record-legacy.sh`). Normalising session ids, the earlier 66 cases are unchanged.
- **`task-journeys.test.ts`: 24 journeys.** They run both reference tasks end to end through the real Playground session under each test condition. Each records every trace record (A2UI batches pinned by SHA-256), the completeness evaluation, the display, the outcome and each answer. The private value typed appears in no journey's golden.

**After the extraction and the move:**

| Check | Result |
|---|---|
| The 70 host cases | Identical to the recording |
| Host versus pure functions, same 70 cases, state as data | Agree on all 70. The four journal cases agree that the rules accept and the host's journal then refuses |
| `inputIssue` against a verbatim copy of the pre-extraction rule | Identical over 296 combinations of declared input and value |
| `judgeSettle` against a verbatim copy of the pre-extraction rule | Identical for every status and 10 reported values |
| Client canaries in every position of an event | Never in a refusal's detail; inputs read are declared names only |
| The 24 journeys | Identical: traces, completeness, outcomes, displays, answers |
| Re-exports | Each is composer-core's own object |
| Failing-first | 52 mutations, all caught ([failing-first.txt](failing-first.txt)); the first run caught 48, and its four survivors were test gaps, closed (below) |

**Failing-first: what the first run found.** The first full run caught 48 of the 52 mutations. Each of the four survivors was a gap in the new tests, not in the code, and each is closed:
- **Mutations 30 and 31** leaked the client's payload value or field names into a refusal's detail. The canary test judged the results screen's events against the search screen shown after it, so each was refused as stale before reaching its check. Each canary event is now judged against the surface it was pressed on, and must reach the refusal it is written for.
- **Mutation 41** removed the rule that a tool's answer about another record is not evidence. No existing test or journey reviews one record and then completes another.
- **Mutation 42** removed the check that a consequential action's key is this run's. Every accepted action in a real run carries its own session's key, so no journey can reach the difference.

Rules 41 and 42 are now pinned on traces made from the recorded successful conversion, with one record changed each. The record was then taken again.

**Existing suites, unedited:**

| Suite | Result |
|---|---|
| composer-core | 47 files, 850 tests (including the new ones) |
| Composer | 53 files, 852 tests, of which the experimental workspace is 29 files and 441 tests (including the new ones) |
| The authority | 18 files, 181 tests. It bundles composer-core, so its build identity changes with S2a, as decision 154 intends |
| Typecheck | composer-core, Composer and the authority |
| Default build | 30 files clean of 76 markers. Its chunks equal production's apart from the build-path module id |

**Unchanged:**
- A2UI 0.9.1 and 1.0 behaviour. The P2b, P2b review and 1.0 host tests pass unedited, and `protocol-p0` runs in CI.
- Historical fixtures, hashes and browser pins. No fixture, baseline, corpus or end-to-end file is in the diff.
- Private-input protections. The sensitive-value tests pass and the canaries hold.
  - **Corrected after the independent review** (section 10). This line said that no private value is in either golden, which is inaccurate.
  - The task-journey golden contains none.
  - The host golden (`acceptance.golden.json`) contains the synthetic private input once, in the values returned with the accepted `accept-search` action. Returning the typed values, the private one included, to the caller of an accepted action is the host's existing behaviour (decision D5).
  - The value is synthetic test data in a local fixture. The returned values are not safe to log or keep (section 10).
- Default-artifact isolation. The check is unchanged and clean.

## 6. Observations, unchanged

The table records behaviour that is preserved exactly. None prevents a behaviour-preserving extraction, so none is changed here:
- **Length before trimming.** A value's length is checked before it is trimmed. `" 3 "` is too long for a two-character field, though `"3"` fits (case `input-whitespace-counts-for-length`).
- **A missing payload value** is reported as `undefined` (`context 'hotelId' is undefined`, case `payload-missing`).
- **A range with one bound** would read "between undefined and 8". No packaged composition declares a single bound.

Whether to change any of these is a product decision for later.

## 7. Boundaries kept

- No S2b: no durable session, surface, commitment, outbox, tool dispatch, recovery, agent execution route, AG-UI server integration or server completeness.
- No authority deployment or provisioning.
- No Cloudflare permission, account, credential or infrastructure change.
- No real tools, customer data, paid inference or model calls.
- No S3, MCP endpoint, external agent, OpenUI or publication interface.
- No sibling-package release and no unrelated maintenance.
- The S1c review's deferred findings (decision 162) are not implemented here.
- Decision 132 is unchanged.

**Method.**
- **Boundary discipline:** one place for each rule, the host as its only local caller, and structured detail with a closed vocabulary.
- **Blast radius:** shared code changed, proven by every existing suite passing unedited and by the goldens.
- **Prove it works:** every claim is a test, and every rule has a recorded failing mutation.

## 8. How to reproduce

```bash
pnpm --filter @dspack-studio/composer-core test
```

```bash
pnpm --filter composer exec vitest run experimental
```

```bash
node packages/composer-core/scripts/s2a-mutations.mjs
```

```bash
bash packages/composer-core/scripts/s2a-record-legacy.sh
```

The last re-records the host golden with the pre-extraction host, then restores the working files.

## 9. Remaining S2b decisions

Each is a separate decision, not taken here:
- durable sessions and issued surfaces;
- authoritative scope enforcement for each agent operation;
- publication, approval and epoch checks inside execution transactions;
- durable commitments and the outbox;
- tool dispatch and recovery;
- agent execution routes;
- AG-UI server integration;
- authoritative server completeness, from server records, with no evidence a request can supply.

Before S2b:
- **O6:** whether commitments accepted before a withdrawal are still dispatched.
- **O7:** private inputs refused in server sessions.
- **O8 and decision 132:** a duplicate guard that identifies the underlying business operation, independently of protocol, session, surface and credential.

The execution data model waits for those decisions.

## 10. Acceptance and integration (2026-12-02)

The independent review accepted S2a at its exact head `d3003fb` with no merge blocker ([review/REVIEW.md](review/REVIEW.md)). The product owner then accepted S2a (decisions 171 to 175). That decision authorized the merge and the normal automatic deployment of the public Composer, and **not** deployment of the authority.

**The review's evidence.**
- The review is preserved verbatim, with the head it reviewed.
- Its two probes are rebuilt from its transcript ([review/probes/](review/probes/)).
- Its own evidence outputs are in [review/probe-results.txt](review/probe-results.txt).
- Both probes were rerun for this record. The differential gives the same normalised digest the review recorded, in a base tree at `b547831` and at the merge; the purity probe passes 5 of 5 ([review/rerun-results.txt](review/rerun-results.txt)).
- [review/PROBES.md](review/PROBES.md) separates what the reviewer reproduced from what was only reported. The 48 earlier recorded mutations and the authority suite were reported, not independently rerun.

**Integration.** No squash, no rebase, no change to the reviewed tree.

| Step | Commit | Parents | Tree |
|---|---|---|---|
| S2a merged ([aestheticfunction/dspack-studio#159](https://github.com/aestheticfunction/dspack-studio/pull/159)), pinned to its accepted head | `57bd911` | `b547831` (`main`), `d3003fb` | `309ab65`, identical to `d3003fb` |

Before the merge, the PR's head, base, files and checks were confirmed unchanged from what was reviewed:
- head `d3003fb` and base `b547831`;
- only `packages/composer-core/`, `apps/composer/experimental/` and `docs/` in the diff;
- run 46764210977 passed `test` and `protocol-p0`, and the Workers Builds preview succeeded.

**CI.**

| Commit | `test` | `protocol-p0` | `production-hosted-ai-off` | Cloudflare Workers Builds |
|---|---|---|---|---|
| `d3003fb` on the PR (run 46764210977) | passed | passed | skipped (runs on `main` only) | preview uploaded, not deployed |
| `57bd911` on `main` (run 46786373930) | passed | passed | passed | deployed, version `d0b02528` |

**The public Composer, after the merge.**

| Check | Result |
|---|---|
| Active deployment | `a402565e`: version `d0b02528`, 100% |
| Latest uploaded version | `d0b02528`, the active one |
| `HOSTED_AI` | `"off"` on the active and the latest version |
| Hosted generation | `/api/models` offers only `scripted`; `POST /api/propose` is refused with 503 before any provider call |
| What is served | Compared with a local default build of `57bd911`, 7 of the 9 referenced assets are byte-identical. `main-app` and the page chunk differ only in the entry module id, which Next.js derives from the absolute build path. The served chunk names are unchanged from S1c: S2a changed nothing in the public Composer |
| Default artifact check | 30 files clean of 76 markers |
| Production smoke and the P2b default-build check | 32 of 33 |
| Protocol baselines | `protocol-p0` passed on `main` |
| Failed browser requests | The analytics beacon (blocked by the verification container's proxy), `/favicon.ico` (404), and Composer's own probe of the optional local agent at `localhost:8787` (refused) |

**Reading the smoke and browser results.**
- **The one smoke failure** is the clean-load test. It fails only on the analytics beacon and the favicon 404: the accepted exceptions, exactly as in the baseline. On its retry, with the favicon cached, only the beacon remained.
- **The passing checks include:**
  - the default build's A2UI 0.9.1 default, with no version choice;
  - the experimental-isolation checks.

**The authority is not deployed.** Checked read-only through the Cloudflare API after the merge:
- No Worker for the authority and no D1 database exist in the account.
- The only Durable Object namespace is af-site's.
- No route or custom domain points to the authority.
- The Composer Worker's bindings are unchanged: `AI`, `ASSETS`, `BETA_OPERATOR_LOG`, `HOSTED_AI` and `PROPOSE_RATE_LIMIT`.
- No workflow names the authority.

**The review's observations, and what follows from them.**
- **The record's golden sentence is corrected** (section 5). The host golden holds the synthetic private input once, in the values returned with an accepted action. The task-journey golden holds none.
- **Not every judgment result is safe to keep.**
  - Safe for server diagnostics: the refusal code and its reason discriminator, declared input and payload names, declared limits, issued surface ids, keys and statuses.
  - Not safe to log, persist or return to an agent:
    - an acceptance's `values` (the typed values, private ones included);
    - a payload-value refusal's `expected` (the issued literal, which in S2b can come from an agent's data);
    - the host's reason strings (`actionReason`, `settleReason`), which quote what the client sent and are the browser's wording.
  - This holds for every caller. The host's existing local behaviour is unchanged.
- **The three intentionally unchanged behaviours stay unchanged** (section 6): length before trimming, `undefined` in a payload reason, and one-bound range wording.
- **Carried into S2b** (decisions 174 and 175):
  - O8: a business-operation identity, a failure classification and a durable uniqueness guard;
  - a message check over data, without the browser host;
  - record validation at the boundary;
  - a refusal mapping that keeps only the safe fields;
  - stateful synthetic adapters and durable run memory in place of scripted outcomes;
  - completeness from session-scoped rows rather than key substrings;
  - unfrozen fixtures, the mutable `memory`, and the tool summary that quotes a typed destination.
