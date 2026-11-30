# S1a: engine portability and the authority's shared rules

**Status:** implemented locally on `claude/s1a-engine-portability`, a draft pull request, not merged or deployed. Authorized by decisions 134 and 135 ([DECISIONS.md](../DECISIONS.md)) on the S0 plan ([s0/README.md](../s0/README.md)). Nothing was provisioned, no Cloudflare resource or permission changed, no deployment workflow was added, and hosted AI stays off.

## The result

| Gate | Result |
|---|---|
| Node and Worker identical: 12 packaged checks, 38 scenarios, both A2UI versions | **Met.** Every check, scenario, reason and pin, and the hash of every emitted batch, byte-identical |
| No validator code generated from a request | **Met.** None generated while serving, counted inside the Worker; the runtime refuses it there anyway |
| Negative controls | **Met.** Each control fails as it must (below) |
| Realistic bundled entry point | **Met.** One bundle that builds both governors and loads the packaged library at startup, and evaluates eligibility as a server would |
| Startup under the 700 ms engineering target with reasonable margin | **Not met** on the conservative measure. Whole-process startup CPU: median 745 ms, p90 871 ms, max 923 ms over 15 cold starts. The main isolate thread alone: median 461 ms, max 610 ms |

**So S1a stops here, as the authorization requires, and S1b is not begun.** The functional result holds, and S1a's changes stand on their own. The startup margin is the open question, and it is the owner's to decide ([what is recommended](#recommendation)).

## What changed

| Package | Change | Behaviour |
|---|---|---|
| `packages/composer-core` | `createGovernor({ compile: "eager" })`. `"lazy"` stays the default. Eager compiles every gate-A3 validator, for every gated A2UI version, while the governor is created. A validator that cannot compile still fails where it is first used, with the same error | None for any existing caller: the option is new and the default is the old behaviour |
| `packages/composer-core` | New subpath `@dspack-studio/composer-core/authority`: `record.ts`, `safety.ts`, `eligibility.ts` | Pure. No storage, browser API, environment or network |
| `apps/composer` (experimental workspace only) | `authority.ts`, `eligibility.ts` and `interaction.ts` now apply composer-core's rules and keep only the browser's own parts | Identical: the workspace's 410 tests pass with no test edited |
| `apps/composer` | Three new default-artifact markers: the safety issue codes | The default build stays clean of them |
| `packages/worker-runtime` (new, test-only) | The permanent Worker-runtime compatibility test, and the startup measurement | Nothing imports it; nothing is deployed from it |

**The authority rules that moved, and what did not.**
- **Moved, unchanged in behaviour:**
  - the authorization record's types, validation, queries and change builders;
  - protocol-specific approval;
  - withdrawal, restoration (compare-and-set), undo and reinstatement;
  - approval standing by generation;
  - the sensitive-data rules (`isMasked` and the three safety issues, now as codes);
  - agent eligibility's conditions, in their order, as code findings.
- **The packaged approval is now explicit.** In composer-core, `protocolApproval`, `approvedProtocols`, `approveProtocolChange` and `evaluateEligibility` take a required `PackagedApproval`, and `null` counts nothing that is not in the record. composer-core names no packaged protocol at all. The workspace keeps `PACKAGED_APPROVAL_PROTOCOL` and passes it, through `browserPackagedApproval(origin)`, for a packaged definition only, as before. A server passes `null` (decision 126).
- **Stayed in the workspace:**
  - the browser's IndexedDB authority, its BroadcastChannel and its version-1 migration;
  - the designer's wording and one-click fixes;
  - everything about tasks, the host's acceptance and execution, discovery and the agent interface, which S2a and S3 extract when they are reached.

## The Worker runtime: functional result

The test bundles each entry with esbuild and runs it in workerd through miniflare, with the repository's compatibility date (2026-08-08) and no compatibility flag (the authority entry is also run with `nodejs_compat`). The baseline is Node running the engine exactly as the browser and every existing test do, validators compiled lazily.

| Bundle | Where the governors are built | Result in workerd | Identical to Node |
|---|---|---|---|
| `probe` request | Inside the request | Refused: `Code generation from strings disallowed` | 0 of 12 |
| `probe` startup | At module scope, lazy | Every check refused at the gates | 0 of 12 |
| `probe` startup-par | The same, both before the first await | The same | 0 of 12 |
| `probe` startup-eager | At module scope, `compile: "eager"` | Every check passes; no code generated while serving | **12 of 12** |
| `probe` startup-par-eager | The same, both before the first await | The same | **12 of 12** |
| `authority-startup` | Both governors and the packaged library at startup | Every check passes; eligibility as in Node; no code generated while serving | **12 of 12** |

"Identical" means byte-identical JSON for each check: its verdict, every scenario as `recheck` reports it (outcome, match, stage, rules and the reason text), all eight pins, and the SHA-256 of each scenario's emitted messages under a fixed surface id.

**Controls.**
- **The runtime's own rule.** In the same runtime, `new Function` and `eval` work at startup and are refused in a request. If that stopped holding, nothing else here would prove anything about code generation.
- **Counting code generation.** Inside each Worker, every attempt to generate code is counted from the end of startup. The eager Workers count 0; the lazy ones count their refused attempts. In Node, the same counter sees the lazy governor compile on first use and the eager one compile nothing after creation (`compile.test.ts`), with its own control.
- **The comparison can fail.** A Worker built with the workspace's What-if rule edit gives 12 checks whose pins all differ from the baseline and at least one changed verdict. It equals Node under the same edit.
- **The original runtime.** The same bundles in the probe's own runtime (miniflare 4.20260730.0, workerd 1.20260730.1) give the same table: 0, 0, 0, 12, 12 and 12 of 12.
- **Self-contained bundles.** No bundle leaves an import for the runtime to resolve.

**Eligibility as a server sees it.** The authority entry evaluates eligibility for the two approved packaged versions at both A2UI versions with no packaged approval and an empty record. Each is ineligible, with the protocol finding (and, for Hotel search v1, its unmasked private field), exactly as in Node. A packaged sample has no standing on a server until a person approves it there (AUTH-10).

## Startup

### How it was measured, and what could not be used

- **Not the Worker's own clock.** In workerd, `Date.now()` and `performance.now()` do not advance while a module starts. A busy loop of about 0.7 s at module scope measures 0 ms either way. **The probe's 370 to 510 ms were therefore not startup time:** they counted only the time that passed across awaits on I/O. This corrects the S0 probe record.
- **Not Wrangler's local startup profiler.** `wrangler check startup` evaluates the Worker's module inside a request, by a dynamic import from a wrapper's `fetch`, so that a profiler can be attached first. Code generation is refused there: `new Function` at the top of a dynamically imported module throws `EvalError`. It cannot profile a Worker that compiles at startup.
- **So startup is measured outside the runtime, by `packages/worker-runtime/scripts/startup.mjs`:**
  1. **workerd CPU.** The CPU time the workerd process has used once it reports ready, from `/proc` schedstat, summed over all its threads and also for its busiest thread, where the isolate runs. Each run is a fresh process, alternating with an empty control Worker; the control's time is subtracted.
  2. **workerd wall-clock**, the same way.
  3. **Node.** The CPU and wall-clock time of evaluating the same bundle, and a V8 CPU profile of it, for where the time goes. That is another V8 version on the same host: an attribution, not a measurement of workerd.
- Cloudflare limits startup as **CPU time to parse and run the global scope: 1 second**, reported as `startup_time_ms` on upload. Only an upload would measure that, and none is authorized.

### Results

Representative authority startup, 15 cold starts, on a 4-core Intel Xeon at 2.1 GHz, otherwise idle. The record is [startup-results.json](startup-results.json).

| Measure (authority minus control) | Median | p90 | Max |
|---|---|---|---|
| workerd process CPU, all threads | 745 ms | 871 ms | 923 ms |
| workerd main thread CPU | 461 ms | 593 ms | 610 ms |
| workerd wall-clock | 477 ms | 605 ms | 635 ms |
| Node: evaluation CPU, all threads (no control) | 985 ms | 1074 ms | 1074 ms |
| Node: V8 profile, active time on the main thread (no control) | 805 ms | 878 ms | 878 ms |

The probe's own runtime, nine cold starts: process CPU median 728 ms (max 765), main thread median 477 ms (max 504).

**Where the time goes** (Node's V8 profile, inclusive medians):
- building the two governors: 639 ms;
- within that, Ajv compiling schemas: 586 ms;
- dspack-emit's catalog gates (`validateCatalog`, A1 and A2): 381 ms;
- the contract-to-catalog transform: 230 ms;
- loading the packaged compositions: 21 ms.

Each governor prepares and compiles **both** A2UI versions' catalogs and validators, whichever version it emits. Two governors therefore do the same work twice.

**A single governor**, which is what one shared preparation would cost, measured in the same way in the same session over nine cold starts:

| Startup | Process CPU, median | Process CPU, max | Main thread, median | Main thread, max |
|---|---|---|---|---|
| One governor (0.9.1, eager) and the library | 454 ms | 531 ms | 306 ms | 393 ms |
| Both governors and the library (the representative entry) | 719 ms | 789 ms | 473 ms | 547 ms |

### What this means

- **On the conservative measure the target is not met.** Whole-process CPU, which counts the runtime's background compilation and garbage-collection threads, is over 700 ms at the median, and its worst run is within 8% of the 1 s limit. The main thread alone is well under the target, but whether Cloudflare's startup CPU counts background threads is not documented.
- **A local machine is not Cloudflare's.** These numbers are no proof of either outcome in production, and S1b would add a little more startup work (token verification, the Durable Object class, the router).
- **The authorization's rule applies.** Startup approaches the platform limit without the margin the 700 ms target asks for, so work stops before S1b, with the recommendation below.

## Recommendation

**1. Build-time validator compilation, as the authorization names it.** Compile every validator at build time with Ajv's standalone code generation, and load the generated modules at startup, so that nothing is generated at runtime at all.

| Code generated today | Where | What build-time compilation needs |
|---|---|---|
| The gate-A3 instance validators | composer-core | In this repository: a build step that generates them from the bundled contract and profile, with their hash in the toolchain pin |
| The catalog gates A1 and A2 (`validateCatalog`) and the profile schema (`loadProfile`) | dspack-emit | A release of dspack-emit that accepts precompiled validators or ships standalone ones (S0's risk table already names it) |
| The surface schema used by lint | dspack-gen, at module scope | Either nothing (it is small and compiles at startup) or a dspack-gen release |

- **Effect:** startup becomes the contract transform and module loading, and the authority no longer depends on `allow_eval_during_startup`.
- **Cost:** sibling releases, which need their own authorization; the toolchain pin must name the generated validators.

**2. A smaller step within this repository, to consider first.** Share one gate preparation between the two governors: the catalogs, the A1 and A2 results and the A3 validators. They are identical for both, because each governor prepares both A2UI versions.
- **Effect:** startup should fall to about one governor's cost. Measured as a proxy: 454 ms process CPU at the median, 531 ms at worst, against 719 and 789 ms. That is well inside the 700 ms target.
- **Change:** a `createGovernor` option to reuse a prepared gate set. No change in behaviour, which the Worker test proves as it proves this increment.
- **What it does not change:** code generation at startup stays, and so does the dependence on that runtime allowance.

**3. Either way:** before any pilot, an upload's `startup_time_ms` is the only real measurement. That needs an account action, which is not authorized.

The owner's decision is needed: option 1, option 2 (with 1 later if needed), or acceptance of the current margin on the main-thread measure. S1b waits for it.

## Verification

Run on the S1a head locally, and in CI on the pull request.

| Check | Result |
|---|---|
| Unit suites, every workspace package (`pnpm test`), no existing test edited | All pass. composer-core 672 (658 + 14 new), composer 821, worker-runtime 11 (new), a2ui-versions 2, a2ui-ingest 24, agui-bridge 10, replay 25, shadcn-renderers 32, contracts 2, wireframe-renderers 11, block-bench 292, scenarios 5, web 6, agent 59 |
| Typecheck, every package | Clean |
| Default build | Built; the artifact is clean of all 76 markers (73 before plus the 3 S1a markers) in its 30 files |
| Experimental build | Built; the 3 S1a markers are present in it, as the check requires |
| The approval, withdrawal and commitment regressions | In the unchanged unit suites above (composer-core's host, versions, withdrawal and P2b review suites; the workspace's authority, eligibility, discovery, session, tasks, commitments and P2b review suites), all passing |
| Historical outputs | The Worker test compares every packaged check's verdicts, reasons, pins and emitted-batch hashes with Node's; composer-core's fixture and golden suites (instantiate, P2b, 1.0, replay corpora) pass unchanged; `COMPOSITIONS_RUNTIME_VERSION` is unchanged |
| Experimental browser suites, A2UI 0.9.1 and 1.0 | 344 of 344, locally and in CI (both projects) |
| Composer smoke and product (default build) | 50 of 50, locally and in CI |
| Exhibit | 106 passed, 4 skipped, locally and in CI, as before S1a. The first CI run failed once in `generated.spec.ts`, the generated booking journey, as at P2b's `259527a`. The exhibit imports nothing S1a changed. The test passed three times out of three locally, the suite passed locally, and the job re-run passed |
| Composer agent mode | 82 of 82, in CI |
| Protocol P0 conformance | Controls hold in all six validators; the P2b baseline is unchanged (CI) |

## Failing first

Recorded in [failing-first.txt](failing-first.txt).

- **The new tests against the code before S1a.** With composer-core's governor as it is on main:
  - two of the six compile tests fail (no code generated after an eager creation; an unknown mode refused);
  - four of the eleven Worker tests fail (both eager probe modes and the authority entry, with and without `nodejs_compat`);
  - every control and every preserved-behaviour test passes.
- **Nine mutations of the moved rules**, each made alone. Every one makes a test fail, in composer-core's new suite or in the workspace's unchanged suites. For example:
  - counting a packaged approval that was not passed;
  - dropping the protocol finding, or the private-field rule;
  - approving a withdrawn definition;
  - never reporting a stale approval;
  - counting the packaged approval for a device definition;
  - changing one eligibility sentence.
- **A control that first passed vacuously, now fixed.** The comparison control loaded the packaged compositions against the What-if contract, which gives none. It now loads them as the workspace does, and requires 12 non-empty checks with changed pins and at least one changed verdict.

## Dependencies (decision 128)

- **Added, in `packages/worker-runtime` only, pinned exactly:**
  - `miniflare` 5.20261113.0-beta, with workerd 1.20261113.1, the runtime Wrangler 4.162.0 pins (released 2026-11-13);
  - the `esbuild` (0.28.1), `zod` (3.25.76) and `@aestheticfunction/dspack-gen` (0.5.0) versions the lockfile already held.
- **No other package changes version.** The lockfile only gains this package's tree. Two existing packages lose an `optional` flag, because miniflare's image library now needs them directly.
- **Not used:** Wrangler. Its local startup profiler cannot profile this Worker (above), and S1a needs no deploy tooling.
- No telemetry, no account, and nothing sent to Cloudflare. The miniflare test needs no network.

## Boundaries kept

- **Unchanged:**
  - every historical definition hash, pin, verdict, fixture and protocol output;
  - `COMPOSITIONS_RUNTIME_VERSION`;
  - the public default build and its behaviour.
- **Not begun:** S1b, S1c, S2 and S3.
- **No change to:** infrastructure, Cloudflare, a sibling package, a workflow, hosted AI or any model.
