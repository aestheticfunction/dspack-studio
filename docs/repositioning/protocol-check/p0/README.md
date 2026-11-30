# Protocol P0: A2UI conformance baseline

**Status:** P0 as defined in [R0-REVIEW.md](../../R0-REVIEW.md) §5, authorized after #145.

This work is read-only. It changes no emitter, renderer, composition definition, corpus or golden. The 0.9.1 output is byte-identical to before.

The baseline is reproducible from an empty directory, and it runs as a non-blocking CI job (`protocol-p0`). Verified final A2UI 1.0 remains a public-release requirement, and **nothing here claims it**.

**Three baselines.** None is ever rewritten by a later one:

| Baseline | Recorded with | Covers |
|---|---|---|
| [baseline.json](baseline.json) | dspack-emit 0.7.0 | the original P0 record (the results below) |
| [baseline.p1a.json](baseline.p1a.json) | dspack-emit 0.8.0 | the conformant 1.0 catalog ([P1a results](#p1a-results-dspack-emit-080)) |
| [baseline.p1b.json](baseline.p1b.json) | dspack-emit 0.9.0 | governed 1.0 messages ([P1b results](#p1b-results-dspack-emit-090)) |
| [baseline.p2b.json](baseline.p2b.json) | dspack-emit 0.9.0, @a2ui/react and web_core 0.16.1 at 1.0 | renderer-generated 1.0 action messages ([P2b results](#p2b-results-renderer-generated-10-actions)); the current baseline |

`run.sh` compares a run with the current baseline, and counts how many rows have changed since each historical one.

## Pinned references

| What | Pin |
|---|---|
| A2UI upstream | `a2ui-project/a2ui` at `36725eee042da90c526f469f94246f96e16fdc35` (2026-11-26) |
| Specification status at that commit | `specification/versions.json`: v1.0 is "current" |
| Spec change since the M0 pin `1dbe86a` | `specification/v1_0` is byte-identical |
| Pinned files | 28 files: v1_0 and v0_9_1 schemas, both test runners, both basic catalogs, `versions.json`. SHA-256 of each is in [pin.json](pin.json) and verified by `setup.sh` |
| Official catalog schema | `specification/v1_0/json/catalog_definition.json`, through Python `jsonschema` 4.26.0 (Draft 2020-12) |
| Spec test runners | `specification/v1_0/test/run_tests.py` and `v0_9_1/test/run_tests.py`, imported unmodified. Their ajv launcher is replaced by the same `ajv-cli` 5.0.0 (ajv 8.20.0, ajv-formats 3.0.1) with the runner's own flags |
| Python core | `a2ui-core` 0.7.2.dev24, built from the pinned commit, with `STRICT_VALIDATION` |
| Dart lint | `a2ui_cli` 0.5.0 and Dart `a2ui_core` 0.9.0 from the pinned commit, on Dart SDK 3.14.1 (SHA-256 verified). Command: `a2ui lint --fatal-warnings` |
| Web core | `@a2ui/web_core` 0.16.1, the version of `typescript/core/web_core` at the pinned commit |
| MCP (transport only) | `modelcontextprotocol/modelcontextprotocol` at `1f91d4918d3a`, `schema/2026-07-28/schema.json`. 2026-07-28 is that commit's `LATEST_PROTOCOL_VERSION` |

## What Composer emits and renders today

| Layer | Version | Where |
|---|---|---|
| Surface messages | A2UI **0.9.1** (`"version": "v0.9"`), naming the Astryx 0.9.1 catalog. `createSurface` carries `theme` | composer-core `instantiate`, through `@aestheticfunction/dspack-emit` 0.7.0 |
| Catalogs | 0.9.1, plus a pre-release "1.0" derivation | dspack-emit 0.7.0 |
| Renderer | `@a2ui/web_core` 0.10.3 (its `/v0_9` entry) with `@a2ui/react` 0.10.1. Upstream is now 0.16.1, which accepts 0.8, 0.9, 0.9.1 and 1.0 | `packages/a2ui-ingest` |
| Actions, renderer to host | 0.9 `action` payloads | `A2uiCanvas` |
| Transport to clients | AG-UI events. Surfaces travel as a `generate_a2ui` tool result in `@ag-ui/a2ui-toolkit`'s operations envelope | `packages/agui-bridge`, on `@ag-ui/core` 0.0.57 (latest 1.0.5) and `a2ui-toolkit` 0.0.4 (latest 0.0.5) |

## Subjects

- **Seven governed-instance cases** ([cases/instances.json](cases/instances.json)). They are produced by the real pipeline and kept current by `apps/composer/experimental/workspace/protocol-cases.test.ts`, which fails if the fixtures drift.

  | Case | Shows |
  |---|---|
  | `hotel-search-private` | A private input (`memberNumber`) and its redaction |
  | `hotel-results-repeated`, `estimate-review-repeated` | Repeated items: 3 hotels and 4 estimates, each item's action carrying its own record id |
  | `hotel-results-confirm`, `conversion-review-confirm` | The consequential action behind its confirmation (an alert dialog) |
  | `estimate-review-blocked` | A conditional state |
  | `project-setup-inputs` | Carried inputs |

  Every case has a unique, fixed surface id (exact surface identity). The fixtures hold no private value.
- **The four derived catalogs:** Astryx and shadcn/ui v3, each at 0.9.1 and "1.0".

## Results, by category

Passing one category says nothing about the others. In the tables, *error* means the validator could not judge the subject at all. *Diagnostic* rows apply one stated change to see the next layer of differences; they are **never counted as conformance**.

Every check ran controls first: upstream's own fixtures had to pass, and a one-defect mutation had to fail. All six checks' controls hold. Both upstream runners pass their own suites: v1_0 200/0 and v0_9_1 102/0.

### 1. Schema conformance: 0.9.1, what Composer emits now

| Validator | Result |
|---|---|
| Spec runner (v0_9_1), messages | **16/16 pass** |
| Spec runner (v0_9_1), action payloads | **17/17 pass** |
| Python a2ui-core, strict processing of each creation batch | **7/7 pass** |
| Python a2ui-core, 0.9 action-message models | **17/17 pass** |
| Python a2ui-core, catalogs load | 4/4 load. Note: no catalog declares `protocolVersion`, so each is read as the version the loader is told |
| Dart lint, all four catalogs | 4/4 pass. With no `protocolVersion` they are linted as 0.9, so the 1.0 rules never run (see the diagnostic below) |

### 2. Schema conformance: 1.0, the pinned specification

| Validator | Result |
|---|---|
| Official catalog schema, both "1.0" catalogs | **fail**: `$defs.anyFunction` is required |
| Spec runner (v1_0), messages and actions with Composer's "1.0" catalog | **33 error**: the 1.0 message schema cannot compile against a catalog without `anyFunction` |
| Python a2ui-core, actions as 1.0 | **17 fail** (`version` is `v0.9`), as expected until the renderer is upgraded (P2) |
| Diagnostic: spec runner with `anyFunction = false` | Every message and action fails only on `version` |
| Diagnostic: also `version: "1.0"` | `createSurface` fails on `theme` (removed in 1.0). Every `updateComponents`, `updateDataModel` and action payload passes |
| Diagnostic: Dart lint with `protocolVersion: "1.0"` declared | Astryx: 12 `redundant_component_common` warnings (components wrapped in `allOf` with `ComponentCommon`). shadcn/ui: 27 of the same, plus 3 `invalid_identifier` errors (`aria-hidden`, `aria-label`) |

### 3. Renderer processing fidelity (headless), web_core 0.16.1

This shows processing fidelity in an upstream TypeScript core. It is **not** visual rendering in an upstream renderer, which was not tested.

| Check | Result |
|---|---|
| Catalogs load | 4/4 |
| Each creation batch, `STRICT_VALIDATION` | **7/7, no processor errors** |
| Surface identity: one surface per case, with the case's id | 7/7 |
| Action payloads: each rendered button's own action resolved as a renderer does (typed values written to the data model, then `DataContext.resolveAction` and `dispatchAction`), compared field by field with the payload Composer's host expects | **17/17 match**: name, surface, source component and every context value, including each repeated item's own id |
| Private input | Travels on the wire **as typed**, and is redacted only in Composer's record. Redaction is the host's job at record time; the protocol carries the value |

### 4. Transport (MCP shape) for the local agent interface

All 48 results pass: every request and response is valid under MCP 2026-07-28's own schema, and every tool result matches its declared `outputSchema`. One request is sent deliberately without a protocol version; it is invalid and is refused with `-32022`. Details: [agent-interface/README.md](agent-interface/README.md).

### 5. Authorization evidence

None of this is protocol evidence. A2UI has no notion of composition discovery or authorization. The local authorization behaviour (exact references, withdrawal at the next request, no substitution) is evidenced by `agent-interface.test.ts` and the earlier discovery tests. It is local and browser-scoped: not server authorization.

## Where the validators disagree

| Defect | Official schema | Dart lint | a2ui-core | web_core |
|---|---|---|---|---|
| Missing `$defs.anyFunction` | Rejects | Silent | Loads | Loads |
| Missing `protocolVersion` | Silent | Treats as 0.9; 1.0 rules skipped | Uses what it is told | Uses what it is told |
| `allOf` wrapping of `ComponentCommon` | Silent | Warns, only when 1.0 is declared | Silent | Silent |
| `aria-*` property names | Silent | Errors, only when 1.0 is declared | Silent | Silent |

No single validator would have found all of these. A loader accepting a catalog is not conformance.

## 1.0 discrepancies to close

**Catalog** (dspack-emit):
- write `protocolVersion: "1.0"`;
- add `$defs.anyFunction` (a `oneOf` of the catalog's functions; the schema needs at least one, so state what an empty function set should be);
- stop wrapping components in `allOf` with `ComponentCommon`;
- drop `$defs.surfaceProperties`;
- give `functions` the 1.0 shape (`@call`, `returnType`, `allowedCallers`);
- rename shadcn/ui's `aria-*` properties to valid identifiers;
- vendor the final `common_types`.

**Messages** (dspack-emit `emitSurface` and composer-core):
- `"version": "1.0"`;
- no `createSurface.theme`;
- bindings as `{"@path": …}` and calls as `{"@call": …}`, since a plain `{"path"}` is a literal in 1.0;
- a version parameter on `emitSurface`.

**Lifecycle:**
- 1.0 makes `surfaceId` globally unique for the renderer's lifetime. Composer already issues unique ids per session and composition, and this baseline checks uniqueness.
- 1.0 adds renderer and agent function calls (`callRendererFunction`, `agentFunctionResponse`), which Composer does not use.

**Action payloads** (renderer, P2):
- `version: "1.0"` on outbound actions;
- 1.0 adds an optional `userMessage`.

The payload body is already compatible: it passes the 1.0 schema once the version is set.

**AG-UI:**
- `@ag-ui/a2ui-toolkit` 0.0.4, and the current 0.0.5, are written for v0.9 only: tool descriptions, validators and basic-catalog ids. Composer's bridge only stringifies the envelope, so the transport itself is version-neutral, but nothing upstream in that toolkit supports 1.0 yet.
- `@ag-ui/core` has reached 1.0.5 (Composer is on 0.0.57). Upgrading is separate from A2UI 1.0, and is a P2 dependency to schedule.

## Recommended sequence for P1 and P2

The order differs from R0-REVIEW's numbering, because of evidence it did not have: web_core 0.16.1 already processes today's 0.9.1 output correctly (category 3).

1. **P2a: renderer upgrade, reading 0.9.1 unchanged** (dspack-studio).
   - Move `a2ui-ingest` to `@a2ui/web_core` and `@a2ui/react` 0.16.x, still fed 0.9.1. This baseline's category 3 is its acceptance test.
   - Also verify visual parity, which P0 did not test. This is the lowest-risk step and unblocks everything after it.
2. **P1a: emitter 1.0 catalogs** (dspack-emit). The catalog fixes above, checked by all four catalog validators with 1.0 declared. Release, then re-pin.
3. **P1b: emitter 1.0 messages** (dspack-emit, then dspack-gen, then composer-core): `emitSurface({ version })`, with 0.9.1 output staying byte-identical (dspack-gen's digests).
4. **P2b: dual-version rendering and actions.** The renderer reads both versions and sends 1.0 actions for 1.0 surfaces. This is where the AG-UI toolkit decision is needed.
5. **Release gate.** Re-run this baseline at a freshly pinned upstream commit. Every 1.0 row must pass with no diagnostic changes applied, and the 0.9.1 rows must still pass.

Before step 3, also tidy the lockfile, which currently resolves `dspack-gen` at both 0.5.0 and 0.6.0.

## Limitations

- **Not tested:** visual rendering in an upstream renderer, and the YAML conformance suites. Those test renderers, not producers.
- **Runner launch.** The spec runner's ajv launcher is substituted: same tool, version and flags, launched directly. Its self-tests show it behaves as upstream's.
- **The Dart CLI** is resolved outside the Flutter workspace. Only its dependency resolution changes, never its source.
- **The diagnostic rows** change exactly one thing each, and are separated from conformance in the baseline.
- **Typed values.** Web_core's action check writes the typed values itself. It shows resolution, not a person's input handling.
- **Upstream has no specification tags.** "Final 1.0" means at a pinned commit, re-verified at release.

## P1a results (dspack-emit 0.8.0)

These are recorded in [baseline.p1a.json](baseline.p1a.json). The subjects and the upstream pin are the same as P0's, and the original baseline is not modified. They concern **catalog conformance**. Composer still emits 0.9 messages, so 1.0 message conformance is P1b, and renderer-generated 1.0 actions, rendering and AG-UI are P2b.

| Check | P0 | P1a |
|---|---|---|
| Official catalog schema, both 1.0 catalogs | fail: `$defs.anyFunction` is required | **pass** |
| Dart lint with `protocolVersion: "1.0"` declared | 12 warnings (Astryx); 27 warnings and 3 errors (shadcn/ui) | **pass, no diagnostics**. The catalogs now declare 1.0, so the plain run lints them as 1.0 too |
| web_core and a2ui-core catalog loading | load, at the version they were told | load, at their declared version |
| Spec runner, 1.0 messages and actions | 33 error: the 1.0 schema could not compile against the catalog | 33 fail: the catalog compiles, and the messages fail on their 0.9 form (`version`, `createSurface.theme`, `{path}` bindings). P1b and P2b close these |
| Every 0.9.1 row, and MCP transport | pass | pass, unchanged |

**Rows that moved the other way.** Two diagnostic spec-runner rows went from pass to fail: `updateComponents` of the two surfaces with bound inputs, with `version: "1.0"` set. P0's "1.0" catalog inlined 0.9 copies of `DynamicString`, so a 0.9 `{path}` binding was accepted; the P1a catalog references 1.0 `common_types`, where a binding is `{"@path"}`. The new row is correct and the old one was not.

**Harness changes for P1a.** None of them edits an upstream schema or weakens a check.

- **Unicode patterns.** 1.0 extension keys are UAX #31 identifiers written with `\p{XID_Start}`, which Python's `re` cannot parse, so the catalog-schema check could not evaluate any catalog with `metadata.extensions`. It now evaluates patterns with the pinned `regex` module ([checks/unicode_regex.py](checks/unicode_regex.py); `regex==2026.9.29` in setup.sh).
- **New controls in that check:**
  - an upstream catalog with a Unicode identifier key (`dspack_tökens`) is valid;
  - the same catalog with `dspack-tokens` or `9tokens` is not.
- **Cross-check.** Every catalog-schema verdict, controls included, is cross-checked against ajv ([checks/catalog_schema_ajv.mjs](checks/catalog_schema_ajv.mjs)). If they disagree, the check is not trustworthy.
- **a2ui-core limitation**, recorded as a row (`limitation: …`), not a control. a2ui-core's strict processing accepts a 1.0 instance with an unknown property, even with upstream's basic v1 catalog, because 1.0 component schemas are open and the message envelope closes them. A processor pass on 1.0 instances is therefore never taken as envelope validation; the spec runner's validation against `agent_to_renderer.json` is.

## P1b results (dspack-emit 0.9.0)

These are recorded in [baseline.p1b.json](baseline.p1b.json).

- **New input:** the seven governed cases, emitted in A2UI 1.0 by Composer's real pipeline (`createGovernor({ messageVersion: "1.0" })`), in [cases/instances.v1_0.json](cases/instances.v1_0.json). The file holds messages only.
- **Results:** every 1.0 message and batch passes, and every check's controls hold.
- **Against P1a:** 30 new rows, every one passing, and no other change.

| Check | 1.0 governed rows | 1.0 controls |
|---|---|---|
| Spec runner, `agent_to_renderer.json` with the 1.0 Astryx catalog | 16/16 messages | the runner's own suites |
| Python a2ui-core, strict | 7/7 batches | basic v1 minimal surface processed; type mismatch refused |
| web_core 0.16.1, strict, protocol 1.0 | 7/7 batches | basic v1 minimal surface processed; unknown property and 0.9 envelope refused |

**What does not count as 1.0:**
- **Renderer actions:** the 0.9 action messages are not counted as 1.0 actions. Their "as 1.0" rows stay failing by design until the renderer sends 1.0 actions (P2b).
- **Known validator leniency:** a2ui-core accepts unknown 1.0 properties, and web_core accepts a 0.9 `{path}` in 1.0. These are recorded, not counted; the specification's schema enforces both.

The 0.9.1 rows, the catalogs and the transport rows are unchanged.

## P2b results (renderer-generated 1.0 actions)

These are recorded in [baseline.p2b.json](baseline.p2b.json). P0, P1a and P1b stay unchanged as history.

**New input:** [cases/actions.v1_0.json](cases/actions.v1_0.json). These are the renderer-to-agent messages the 1.0 renderer itself wrote (`@a2ui/react` 0.16.1, `@a2ui/web_core`'s outbound envelope) when every action button of the seven governed cases was pressed in a real browser. They are captured by `e2e/composer-p2b.spec.ts` (`P2B_WRITE=1`):
- 17 messages;
- repeated items carry each item's own payload;
- typed values come from the fields as typed;
- the private loyalty number appears only redacted;
- timestamps are fixed. Surface ids are per session.

| Check | Renderer-generated 1.0 actions | Controls |
|---|---|---|
| Spec runner, pinned `renderer_to_agent.json` | 17/17 valid | the first message as sent is valid; the same message in a 0.9 envelope is refused |
| web_core 0.16.1, `RendererToAgentMessageSchema` | 17/17 valid | the same two |

- **Against P1b:** 34 new rows, every one passing (17 per check), and no other change.
- **Still not counted as 1.0:** the hand-built 0.9 action messages of `cases/instances.json` stay invalid as 1.0, as before. Only messages the 1.0 renderer wrote count as 1.0 actions.
- **Still recorded as validator leniency, not counted:** a2ui-core accepts unknown 1.0 properties, and web_core accepts a 0.9 `{path}` in 1.0.

Rendering, browser and accessibility evidence for P2b is in [../../p2b/README.md](../../p2b/README.md). It is a different category from schema conformance.

## Reproduce

```bash
pnpm install --frozen-lockfile
```

```bash
bash docs/repositioning/protocol-check/p0/setup.sh /tmp/p0
```

```bash
bash docs/repositioning/protocol-check/p0/run.sh /tmp/p0
```

`run.sh` prints the summary and the number of rows changed since each historical baseline. It then compares the run with the current baseline, [baseline.p2b.json](baseline.p2b.json): "baseline unchanged", or each changed row. Append `--write-baseline` to record a new current baseline; the historical baselines are never rewritten.

To regenerate the case fixtures, from `apps/composer`:

```bash
P0_WRITE=1 npx vitest run experimental/workspace/protocol-cases.test.ts experimental/workspace/agent-interface.test.ts
```
