# S1a: engine portability and the authority's shared rules

**Status:** accepted (decisions 139 and 145) and merged into `main` on 2026-12-01 as `f8355cd`, at its reviewed head `884a9d3` ([aestheticfunction/dspack-studio#155](https://github.com/aestheticfunction/dspack-studio/pull/155)). It reached production only through the public Composer's normal build, whose served code was verified after the merge ([s1b/README.md](../s1b/README.md), section 17). Authorized by decisions 134 and 135 ([DECISIONS.md](../DECISIONS.md)) on the S0 plan ([s0/README.md](../s0/README.md)). Nothing was provisioned, no Cloudflare resource or permission changed, no deployment workflow was added, and hosted AI stays off.

**Since the first measurement.**
- **The shared preparation.** The owner accepted the functional implementation (at `7e5a7db`) and chose option 2: one gate preparation shared by both governors. It was implemented and measured ([below](#startup-optimization-one-shared-gate-preparation)), and its implementation was accepted at `b0d9941`. Its slowest runs still passed the 700 ms target.
- **B1.** The owner then authorized B1 alone: the gate preparation built at build time, within this repository, with no sibling package release. It is implemented, verified and measured [below](#b1-the-gate-preparation-built-at-build-time).
- **It meets every gate.** Whole-process startup CPU: median 184 ms, p90 215 ms, max 245 ms over 30 cold starts. So S1b proceeds, as a separate draft pull request stacked on this one.

## The result

| Gate | Result |
|---|---|
| Node and Worker identical: 12 packaged checks, 38 scenarios, both A2UI versions | **Met**, for all three startups. Every check, scenario, reason and pin, and the hash of every emitted batch, byte-identical. B1 is compared under the server's own pins, and differs from the historical baseline in the toolchain pin only, by design ([below](#the-servers-toolchain-pin)) |
| No validator code generated from a request | **Met.** None generated while serving, counted inside the Worker; the runtime refuses it there anyway |
| Negative controls | **Met.** Each control fails as it must (below), including altered artifacts, which stop the Worker from starting |
| Realistic bundled entry point | **Met.** One bundle that verifies and loads the built gate preparation, builds both governors on it, loads the packaged library, and evaluates eligibility as a server would |
| Startup under the 700 ms engineering target, with headroom across the whole distribution | **Met by B1.** Whole-process startup CPU minus the control, 30 cold starts: median 184, p90 215, max 245 ms. Main thread: max 195 ms. The shared preparation and the original two governors, in the same session: max 513 and 757 ms |

**S1b proceeds** under the authorization's conditions. Local measurements cannot establish production startup on Cloudflare; only an upload's `startup_time_ms` can, and none is authorized.

## What changed

| Package | Change | Behaviour |
|---|---|---|
| `packages/composer-core` | `createGovernor({ compile: "eager" })`. `"lazy"` stays the default. Eager compiles every gate-A3 validator, for every gated A2UI version, while the governor is created. A validator that cannot compile still fails where it is first used, with the same error | None for any existing caller: the option is new and the default is the old behaviour |
| `packages/composer-core` | New subpath `@dspack-studio/composer-core/authority`: `record.ts`, `safety.ts`, `eligibility.ts` | Pure. No storage, browser API, environment or network |
| `apps/composer` (experimental workspace only) | `authority.ts`, `eligibility.ts` and `interaction.ts` now apply composer-core's rules and keep only the browser's own parts | Identical: the workspace's 410 tests pass with no test edited |
| `apps/composer` | Three new default-artifact markers: the safety issue codes | The default build stays clean of them |
| `packages/worker-runtime` (new, test-only) | The permanent Worker-runtime compatibility test, and the startup measurement | Nothing imports it; nothing is deployed from it |
| `packages/composer-core` (the optimization) | `prepareGates(...)` makes one gate preparation (catalogs, catalog-gate results, A3 validators, companion schemas) that governors share through `createGovernor({ gates })` | None for any existing caller: without `gates`, a governor prepares its own, exactly as before |
| `packages/composer-core` (B1) | The gate internals move to a private module (`compositions/gates.ts`), unchanged. New subpaths: `@dspack-studio/composer-core/prepared/build` (`buildPreparedGates`, build time only) and `@dspack-studio/composer-core/prepared` (`loadPreparedGates`) | None for any existing caller. No application imports either subpath; a test checks it |
| `packages/worker-runtime` (B1) | `scripts/prepare-gates.mjs` builds the artifact and refuses unless it matches the committed lock, `prepared-gates.lock.json`. The representative entry loads the artifact | Test-only package |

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

## The first recommendation

Made after the first measurement, and kept as it was. The owner chose option 2, which is implemented and measured in [the next section](#startup-optimization-one-shared-gate-preparation).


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

## Startup optimization: one shared gate preparation

### What it is

- **Before.** Each governor prepared both A2UI versions' gates itself, whichever version it emits. The authority's two governors (0.9.1 and 1.0) therefore transformed both catalogs, ran both catalog gates and compiled every validator twice.
- **Now: `prepareGates({ contract, profileJson, toolchain, versions?, compile? })`** prepares them once, for every gated A2UI version:
  - the catalogs the contract and profile give;
  - the catalog gates' results (A1, A2);
  - the gate-A3 instance validators, with the 1.0 companion schema registered beside them.
- **Sharing is explicit.** A governor uses the preparation through `createGovernor({ ..., gates })`, and each governor keeps its own `messageVersion`, emitter and profile. There is no process-wide cache: a preparation exists only where a caller made one, for as long as they hold it.
- **The representative authority startup now does this:** one `prepareGates` call, then two governors that share it (`packages/worker-runtime/src/authority-startup.ts`). The original two-governor startup is kept beside it, for comparison (`authority-startup-independent.ts`).

**What it guarantees, and where each guarantee is tested** (`packages/composer-core/src/compositions/shared-gates.test.ts`):

| Requirement | How |
|---|---|
| Validation infrastructure only, never authorization state | The preparation holds catalogs, gate results and validators. The object a caller receives carries only its compatibility metadata: the contract, profile, toolchain and catalog hashes, the versions and the compile mode. The test pins that exact set of keys |
| Used only where it was made for | `createGovernor` refuses a preparation whose contract hash, profile hash, toolchain hash (lint, emitter and runtime version), A2UI versions or compile mode differ from its own. It also refuses anything `prepareGates` did not make, even an object with identical fields: the catalogs and validators sit in a module-private `WeakMap` keyed by the object it issued. Each refusal is tested |
| No wrong validators for another contract | A preparation is keyed to its inputs. A governor of another contract uses only its own preparation, and gives exactly what an independently prepared governor gives |
| No mutation of what is shared | The shared catalogs, companion schemas and catalog-gate results are deeply frozen. Changing them throws, and so does changing the metadata |
| No leakage through validator error state or reports | A validator's error list is read synchronously where it is used and copied into text. Catalog-gate failures are copied into each report. Interleaved gating through two governors reports exactly what independent governors report, earlier reports never change, and changing a report changes nothing for the next |
| No cross-version contamination | Validators, catalogs and gate results are kept per A2UI version, as before. Both versions' results are identical to independent preparation |
| Independent governors | Each governor keeps its own `messageVersion`, profile, emitter, lint and pins. `recheck` issues each governor's approvals with its own pins |
| Lazy and eager keep their meaning | A lazy shared preparation compiles each validator once, on first use, for every governor that shares it. An eager one compiles everything while it is prepared, and nothing afterwards |
| Existing callers unchanged | Without `gates`, a governor prepares its own gates from its own profile, unfrozen, exactly as before. The browser workspace does not use `prepareGates` |

**Unchanged:**
- every definition hash, pin, verdict, reason, refusal meaning and emitted message;
- every historical fixture;
- `COMPOSITIONS_RUNTIME_VERSION` (no semantic change was found).

### Compilation

Counted inside the Worker, from its first module (`packages/worker-runtime`, a build with `__COUNT_STARTUP__`):

| Startup | Code generations at startup | While serving |
|---|---|---|
| Original: two governors, each preparing its own gates | 454 | 0 |
| Optimized: one shared preparation | 238 | 0 |

**Where the 238 come from**, counted in Node by stage:
- dspack-gen's lint, at module scope: 11;
- dspack-emit's `loadProfile`: 11;
- dspack-emit's `transformFromJson`: 29 at 0.9.1 and 44 at 1.0;
- dspack-emit's `validateCatalog` (gates A1, A2): 20 at 0.9.1 and 35 at 1.0;
- composer-core's gate-A3 validators: 88.

The difference between the two startups, 216, is exactly one preparation. The Worker test asserts it.

### Measurements

Same method as the first measurement, in two sessions on the same host, otherwise idle. The shared and original startups alternate with the control, each in a fresh process. All figures are startup minus control, in milliseconds.

| | Shared, session 1 (20 runs) | Shared, session 2 (30 runs) | Original, session 1 | Original, session 2 |
|---|---|---|---|---|
| **Whole-process CPU** median / p90 / max | 508 / 644 / 739 | 471 / 628 / 708 | 785 / 985 / 1048 | 763 / 901 / 1001 |
| **Main-thread CPU** median / p90 / max | 354 / 505 / 576 | 320 / 467 / 553 | 510 / 706 / 765 | 492 / 634 / 737 |
| **Wall-clock** median / p90 / max | 372 / 519 / 590 | 349 / 483 / 566 | 531 / 767 / 786 | 508 / 665 / 753 |
| Node: V8 profile, active main-thread time, median | 532 | | 830 | |

- **Session 2, every run of the shared startup's whole-process CPU, sorted:** 384, 395, 432, 432, 433, 434, 434, 436, 447, 449, 452, 453, 468, 468, 470, 471, 472, 478, 484, 510, 518, 518, 518, 530, 551, 557, 575, 628, 629, 708.
- **Bundle:** 888,563 bytes (167,240 gzipped), against 887,267 (167,078) for the original.
- **Records:** [startup-results-shared.json](startup-results-shared.json) (session 2, with every sample) and [startup-results-shared-session1.json](startup-results-shared-session1.json). The first measurement stays in [startup-results.json](startup-results.json), unchanged.
- **Where the time now goes** (Node's V8 profile, inclusive medians):
  - the catalog transform: 126 ms;
  - the catalog gates: 183 ms;
  - Ajv compiling schemas: 326 ms, overlapping both of the above and the A3 validators;
  - building the two governors: 2 ms.

### What this means

- **About a third faster, at every point of the distribution.** The shared preparation's startup is 62 to 71% of the original's, at the median, the p90 and the maximum, in both sessions.
- **The target is met at the median and the p90, but not across the distribution.** Whole-process CPU has about 30% headroom at the median and 10% at the p90. The slowest run exceeds 700 ms in both sessions: one of the 30 runs in session 2, and at least one in session 1, which recorded no per-run samples.
  - The main thread alone stays under 600 ms in every run. The owner's rule is not to rely on that measure alone.
- **By the authorization's rule, the gate is not satisfied with reasonable headroom.** Work stops before S1b, with the proposal below. No further optimization was attempted.
- **Local measurements cannot establish production startup on Cloudflare,** in either direction. Only an upload's `startup_time_ms` can, and that is not authorized.

## Build-time compilation: a narrowly scoped proposal

**Proposal B1: build the shared gate preparation at build time, within this repository. No package release is needed.**

- **A build step,** in the authority's package, makes a prepared-gates artifact from the server-bundled contract and profile, under the pinned dspack-emit and Ajv:
  - the catalogs, as JSON;
  - the catalog gates' results (A1, A2), as data;
  - the gate-A3 validators, as an ES module generated with Ajv's standalone code generation (`ajv/dist/standalone`, part of the Ajv 8 composer-core already pins), with its format validators included.
- **At startup,** composer-core takes the artifact in place of `prepareGates`, through a new function next to it. Before any governor uses it, it checks:
  - that the artifact names the governor's contract, profile and toolchain hashes;
  - that each catalog's bytes match the artifact's catalog hashes.

  It then wraps the generated validators exactly as `prepareGates` wraps compiled ones. The same compatibility checks, refusals, freezing and tests apply.
- **What it removes from startup:** the catalog transform, the catalog gates and the A3 compilation, which are 216 of the 238 code generations. The profile shows at least 309 ms at the median for the transform and the catalog gates alone, before the A3 compilation.
- **What it leaves:** module evaluation, about 22 code generations in dspack-gen's lint and dspack-emit's profile loading, loading the packaged library, and hashing. It must be measured, by the same method, before any claim.
- **What it changes:**
  - A1 and A2 are computed when the authority is built, not each time it starts. The artifact's catalog hashes, checked at startup, bind what was built to what runs.
  - The artifact's hash should enter the server's toolchain pin. That suspends every approval when the artifact changes (decision 125), as any toolchain change does.
  - Startup no longer compiles validators. It still generates the 22 remaining functions, so it still relies on the runtime allowing code generation at startup.
- **How it is proved:**
  - the same Worker equivalence test: 12 checks, 38 scenarios, both A2UI versions, every pin, reason and emitted-batch hash identical to Node;
  - zero code generated while serving;
  - new controls: a tampered artifact or a wrong catalog hash is refused;
  - an artifact built from another contract fails the compatibility check.
- **Package-release implications: none for B1.** It uses dspack-emit and Ajv as they are pinned, and changes only composer-core and the authority's build.

**Proposal B2: only if code generation at startup must reach zero.** This one needs sibling releases, and a separate authorization.
- **dspack-emit:** a release that ships its profile validator precompiled, or accepts one, so that `loadProfile` generates no code at runtime.
- **dspack-gen:** a release that ships lint's surface-schema validator precompiled, instead of compiling it when its module loads.
- **Consequences:**
  - each release is a toolchain change, which suspends all approvals until people approve again (decision 125);
  - each needs the usual sibling release sequence: merge, publish, verify, re-pin.

**The owner's decision is needed:** B1 alone, B1 and then B2, or another course. S1b waits for it.

## B1: the gate preparation built at build time

### What it is

**Build time (`buildPreparedGates`, run by `pnpm --filter @dspack-studio/worker-runtime prepare-gates`).** From the server-bundled contract and profile, under the pinned dspack-emit and Ajv, it makes the artifact:
- **the catalogs:** each A2UI version's catalog, by the same step every governor runs (`gates.ts` `catalogAndGates`);
- **the catalog gates' results (A1, A2):** as `validateCatalog` reports them;
- **the companion schemas:** the 1.0 `common_types` the validators are compiled against;
- **the gate-A3 validators:** generated as standalone code (`ajv/dist/standalone`), from the same schema (`gates.ts` `a3Schema`) under the same Ajv options (`A3_AJV_OPTIONS`). They are packed into one script that returns each version's validators by export name. A component whose validator cannot compile is recorded with its message, and refuses where it is first used, as at runtime.

**Format validators.** The bundled contract's schemas use no format, so the generated code needs no format implementation. The build refuses generated code that would need any module at runtime, and names it. Support for a module is therefore added deliberately, never by accident.

**The artifact carries no hash of itself.** The build also makes the lock, `composer.prepared-gates.lock/1`, which is the trusted reference. It records:
- the SHA-256 of the whole artifact, and of each part (catalogs and companions per version, gate results, validators);
- the inputs: the contract and profile hashes, the toolchain (lint, emitter, runtime version) and the A2UI versions;
- the compiler: Ajv 8.20.0, ajv-formats 3.0.1, the options, and the generator.

**Where they live.**
- The lock is committed (`packages/worker-runtime/prepared-gates.lock.json`) and reviewed.
- The artifact is build output (`generated/prepared-gates.json`, 339 KB) and is not committed.
- `prepare-gates` rebuilds the artifact and fails unless it is exactly what the lock names. Only `prepare-gates --update-lock` rewrites the lock, and doing so is a deliberate change of the server's toolchain pin.

**Startup (`loadPreparedGates`).** It verifies, then loads, and never falls back:
1. **The lock and the artifact are read strictly.** Anything missing, of another schema, or with unexpected or malformed parts is refused.
2. **Every hash is recomputed from the artifact's own bytes** and compared with the lock: the whole artifact, then each part. Nothing the artifact says about itself is believed.
3. **The caller's own inputs must be the artifact's:**
   - the contract and profile hashes;
   - the lint and emitter versions, and the runtime version;
   - the A2UI versions;
   - a server toolchain that names the artifact (`preparedGates: <artifactSha256>`) and nothing else.
4. **Only then is the validator code evaluated,** once, into the validators. That is the one code generation the load adds.
5. **The result is a preparation exactly like `prepareGates`'s:**
   - its catalogs and gate results are frozen;
   - it is registered in the same private map;
   - it is used through `createGovernor({ gates })`;
   - it is subject to the same compatibility checks, including the compile mode (`eager`).

Any refusal throws `prepared gates refused: …`. The authority's entry does not catch it, so the Worker does not start; it never compiles in place of the artifact.

### The server's toolchain pin

- **The server's governors run under `{ lint, emit, preparedGates: <artifactSha256> }`.** The artifact is part of the toolchain hash, and so of every pin a server approval binds. A new artifact changes every server pin, and every approval made under the old one needs a person again (decision 125).
- **Equivalence is proved under matching pins.** The built path is compared with the runtime path under the same server toolchain: every check, scenario, reason, pin and emitted-message hash is identical, at both A2UI versions, in Node and in the Worker.
- **Against the historical baseline (a browser's toolchain), only `toolchainSha256` differs, in every check, by design.** The tests strip that one field and compare the rest byte for byte.
- **Unchanged:**
  - browser pins;
  - definition, contract, profile, interaction and composition hashes;
  - historical fixtures;
  - `COMPOSITIONS_RUNTIME_VERSION`.

### What is proved, and where

| Requirement | Test |
|---|---|
| Reproducible from identical inputs | Built twice: byte-identical artifact and lock (composer-core). In the Worker suite, rebuilt from the same inputs, it is byte-identical to the bundled artifact and to the committed lock |
| Identical results under matching pins | 12 checks, 38 scenarios, both versions, against the runtime path under the server's toolchain (composer-core and the Worker) |
| Malformed instances, compile errors | Five kinds of malformed instance give identical reports, built and at runtime, at both versions. A validator that cannot compile refuses identically, with the same message |
| No authorization state; no hash of itself | The artifact's parts are pinned to catalogs, companions, gates, validators, versions and schema. Its text does not contain its own hash |
| One evaluation at load, none afterwards | Counted: exactly one code generation while loading; none while either governor checks |
| Nothing shared changes or leaks | Catalogs are frozen. Interleaved gating through two governors leaves earlier reports unchanged |
| Refusals | Missing or malformed artifact or lock. Altered validator code (made to accept anything, or one byte added), validator mapping, gate results (a failure added, a component admitted, a compile error declared), catalogs or companions. A lock altered in one part. Another contract, profile, toolchain or set of versions. A toolchain that does not name the artifact, names another, or adds a key. A governor under another toolchain or compile mode. Each refusal is checked to happen before any code is evaluated |
| No fallback | In the Worker, altered validator code, an added gate failure or a changed catalog stop the Worker from starting, with the refusal in its log, and no checks are served |
| Boundaries | No application imports the build-time preparation |

### Measurements

Same method as before: 30 cold starts per startup, alternating with the control, in one session, on the same idle host. Raw samples and control-subtracted samples are in [startup-results-b1.json](startup-results-b1.json). All figures are startup minus control, in milliseconds.

| | B1 (built at build time) | Shared preparation | Original two governors |
|---|---|---|---|
| **Whole-process CPU** median / p90 / max | **184 / 215 / 245** | 469 / 499 / 513 | 700 / 735 / 757 |
| **Main-thread CPU** median / p90 / max | 141 / 171 / 195 | 326 / 358 / 371 | 455 / 488 / 509 |
| **Wall-clock** median / p90 / max | 151 / 185 / 208 | 341 / 383 / 386 | 475 / 509 / 536 |
| Node: V8 profile, active main-thread time, median | 226 | 523 | 784 |
| Code generations at startup / while serving | **23** / 0 | 238 / 0 | 454 / 0 |
| Bundle, bytes (gzipped) | 1,222,747 (201,364) | 889,038 (167,356) | 887,721 (167,185) |

- **B1's 30 whole-process samples, sorted:** 143, 144, 164, 166, 167, 174, 174, 176, 177, 178, 178, 179, 180, 181, 183, 184, 185, 186, 187, 188, 191, 191, 195, 200, 201, 203, 211, 215, 218, 245.
- **The control in the same session** (raw, median / max): 87 / 127 ms of process CPU.
- **Where the 23 come from:**
  - dspack-gen's lint, at module scope: 11;
  - dspack-emit's profile loading: 11;
  - the one evaluation of the verified validator code: 1.

  The proposal expected about 22. The 23rd is the verify-then-evaluate step, which lets altered validator code be refused at startup.
- **Bundle size.** The bundle grows by the artifact (about 334 KB), and startup still falls by about three quarters.

**Conclusion.**
- The worst of 30 cold starts is 245 ms of whole-process CPU, about a third of the 700 ms target and a quarter of the 1 s limit.
- Every measure has wide headroom across the whole distribution.
- The earlier measurements are kept unchanged.
- These are local numbers on this host. They cannot establish production startup on Cloudflare.

## Verification

Run on the S1a head locally, and in CI on the pull request.

**With B1:**
- **Unit:** composer-core 698 (683 + 15 new: B1's suite and its boundary test), composer 821 (unchanged, no test edited), worker-runtime 19 (13 + 6 new).
- **Typecheck:** clean in every package.
- **CI:** the browser suites, exhibit, agent mode, default-artifact isolation and protocol P0 run on the pull request. Its record is there.

**With the shared preparation** (the optimization):
- **Unit:** composer-core 683 (672 + 11 new), composer 821 (unchanged, no test edited), worker-runtime 13 (11 + 2 new: the original two-governor startup, and the startup compilation counts).
- **Typecheck:** clean in every package.
- **CI:** the browser suites, exhibit, agent mode, default-artifact isolation and protocol P0 run on the pull request. The default and experimental builds do not use `prepareGates`; the record of that run is on the pull request.

**At the first measurement:**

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

**B1.** Against the head before it (`b0d9941`), B1's suite cannot run: `@dspack-studio/composer-core/prepared` does not exist. Each mutation below was made alone, and each is caught:

| Mutation | Tests failing |
|---|---|
| The whole-artifact hash is not checked | 1 of 14 |
| No hash is checked | 2 of 14 |
| The contract is not checked | 1 of 14 |
| The profile is not checked | 1 of 14 |
| The toolchain is not checked | 1 of 14 |
| The toolchain need not name the artifact | 1 of 14 |
| The versions are not checked | 1 of 14 |
| The code is evaluated before it is verified | 4 of 14 |
| Loaded catalogs are not frozen | 1 of 14 |
| A tampered artifact is reported as something other than a refusal | 2 of 14 |
| The build is not deterministic | 1 of 14 |
| The authority falls back to compiling at startup when the artifact is refused (Worker) | 3 of 4 integrity tests |

**The shared preparation.**
- Against the S1a head before it (`7e5a7db`), the new suite cannot run: `prepareGates` does not exist.
- Nine mutations of the shared preparation, each made alone, are each caught by its tests:

| Mutation | Tests failing |
|---|---|
| A governor given shared gates prepares its own anyway | 4 of 11 |
| The contract check is dropped | 1 of 11 |
| The profile check is dropped | 1 of 11 |
| The toolchain check is dropped | 1 of 11 |
| The versions check is dropped | 1 of 11 |
| The compile-mode check is dropped | 1 of 11 |
| Shared catalogs are not frozen | 2 of 11 |
| An unrecognised preparation is quietly replaced instead of refused | 1 of 11 |
| Eager compilation is skipped (with the compile suite) | 2 of 17 |

**At the first measurement:**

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
- **B1 adds no dependency.** Ajv's standalone generator is part of the Ajv 8 that composer-core already pins, and the generator script uses the esbuild this package already has.

## Boundaries kept

- **Unchanged:**
  - every historical definition hash, pin, verdict, fixture and protocol output;
  - `COMPOSITIONS_RUNTIME_VERSION`;
  - the public default build and its behaviour.
- **Not begun:** S1b, S1c, S2 and S3.
- **No change to:** infrastructure, Cloudflare, a sibling package, a workflow, hosted AI or any model.
