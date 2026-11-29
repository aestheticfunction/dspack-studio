# AG-UI compatibility for P2b: recommendation

**Status:** investigation and recommendation only (owner decision, 2026-11-29). Nothing here is implemented.

The owner prefers a narrow, version-aware adapter over waiting for upstream to support A2UI 1.0 in the AG-UI toolkit.

## What Composer uses today

| Package | Pinned | Latest | License |
|---|---|---|---|
| `@ag-ui/core` | 0.0.57 | 1.0.5 (2026-11-17) | MIT |
| `@ag-ui/a2ui-toolkit` | 0.0.4 | 0.0.5 (2026-10-06) | MIT |

All `@ag-ui/*` imports are confined to `packages/agui-bridge`. From the toolkit, the bridge uses exactly three things: `GENERATE_A2UI_TOOL_NAME`, `A2UI_OPERATIONS_KEY` (re-exported) and `wrapAsOperationsEnvelope`. The replay player reads `a2ui_operations` itself, without the toolkit.

## Which toolkit helpers are tied to 0.9

Read from 0.0.5, the latest; 0.0.4 is the same in each respect.

| Helper | Version | Why |
|---|---|---|
| `A2UI_OPERATIONS_KEY` (`"a2ui_operations"`) | Neutral | A key name |
| `GENERATE_A2UI_TOOL_NAME` (`"generate_a2ui"`), `DEFAULT_SURFACE_ID` | Neutral | Names |
| `wrapAsOperationsEnvelope(ops)` | Neutral | `JSON.stringify({ a2ui_operations: ops })`; it never reads the operations |
| `wrapErrorEnvelope` | Neutral | `JSON.stringify({ error })` |
| `createSurface`, `updateComponents`, `updateDataModel` | **0.9** | Each stamps `version: "v0.9"` |
| `BASIC_CATALOG_ID` | **0.9** | `.../v0_9/basic_catalog.json` |
| `validateA2UIComponents` | **0.9** | "Validate a flat A2UI v0.9 component array" |
| `DEFAULT_GENERATION_GUIDELINES`, `buildSubagentPrompt`, `RENDER_A2UI_TOOL_DEF`, `GENERATE_A2UI_TOOL_DESCRIPTION` | **0.9** | The prompts and tool descriptions teach v0.9 JSON |
| `assembleOps`, `buildA2UIEnvelope`, `runA2UIGenerationWithRecovery` | **0.9** | They build operations through the 0.9 helpers and validator |

Composer uses only the neutral group. The 0.9-tied helpers support subagents that generate A2UI from a prompt. Composer does not do that: its surfaces come from the governed pipeline.

## Answers

1. **Can the 0.9-tied helpers be bypassed without changing the AG-UI protocol?** Yes, and Composer already bypasses them.
   - The envelope is a tool result whose content is `{ "a2ui_operations": [...] }`.
   - AG-UI does not interpret that content, and the key is version-neutral.
   - A 1.0 operation inside the same envelope is still a valid AG-UI tool result.
2. **What has to be versioned is Composer's own boundary**, on both sides:
   - **Producer (agui-bridge):** every operation in one envelope must declare the same supported A2UI version. Today that set is `v0.9` and `v0.9.1`; `1.0` is added in P2b. An operation that declares no version, an unsupported one, or a version different from the rest of the batch is refused with an error envelope. It is never sent.
   - **Consumer (replay player, `A2uiCanvas`):** the version is read from the operations, never inferred. Operations of a version the renderer was not built for are refused with a stated reason. Unknown versions are never passed through on a guess. `@a2ui/web_core` 0.16 processes 0.8, 0.9, 0.9.1 and 1.0 with its own version adapters; Composer's boundary only decides which versions it accepts.
3. **Upgrading `@ag-ui/core` on its own.** Every event type the bridge emits keeps its name in 1.0.5:
   - `RUN_STARTED`, `RUN_FINISHED`, `RUN_ERROR`;
   - `STEP_STARTED`, `STEP_FINISHED`;
   - `TOOL_CALL_START`, `TOOL_CALL_ARGS`, `TOOL_CALL_END`, `TOOL_CALL_RESULT`;
   - `CUSTOM`.

   The breaking changes are: validators move to `@ag-ui/core/schemas`; `zod` becomes a peer (the repository's 3.25.76 satisfies `^3.25.18 || ^4`); 0.x names become deprecated aliases; and `PROTOCOL_VERSION` becomes `"1.0"`.

   This upgrade is separate from A2UI 1.0 and is low-risk. Do it as the first, separate commit of P2b, with the replay fixtures and the agent-mode suites as its acceptance test.
4. **Contributing upstream.** Two small, uncontroversial contributions to `ag-ui-protocol/ag-ui`:
   1. A `version` parameter on `createSurface`, `updateComponents` and `updateDataModel`. It would default to `"v0.9"`, so existing callers are unchanged.
   2. A note that `wrapAsOperationsEnvelope` is version-neutral.

   1.0 generation guidelines and a 1.0 validator are larger, and belong to upstream maintainers. Composer does not need them. A contribution is optional and does not block P2b.
5. **Licensing and maintenance.** Both packages are MIT. The adapter is a few dozen lines in `agui-bridge`:
   - a version check;
   - the existing envelope call;
   - an error envelope when the check fails.

   It copies no toolkit code and forks nothing. The only maintenance cost is the set of supported versions, which is a constant reviewed at each protocol stage.

## Recommendation for P2b

**Scope:**
- Upgrade `@ag-ui/core` to 1.0.x first, as a separate commit.
- Add a version-aware envelope adapter in `agui-bridge`: one supported-versions constant, plus a check that every batch is consistent, failing closed.
- Make the replay player and `A2uiCanvas` read the declared version and refuse unsupported ones.
- Add tests that a 1.0 batch, a mixed batch and an undeclared version are each handled as stated.

**Not in scope:**
- no fork of the toolkit;
- no new transport;
- no use of the toolkit's 0.9 generation helpers;
- no claim that the AG-UI toolkit supports A2UI 1.0. It does not, at 0.0.5.

**Acceptance:**
- the existing 0.9.1 replay corpus replays byte-for-byte;
- the P0 baseline is unchanged;
- the fidelity harness (`e2e/composer-renderer-fidelity.spec.ts`) shows no difference;
- for 1.0 batches, only once P1b produces them: the P0 1.0 rows pass.
