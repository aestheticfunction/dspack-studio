# AG-UI 1.0.5 upgrade (P2b, first commit)

**Status:** the first P2b change, made on its own commit so it can be reviewed apart from A2UI 1.0 ([AGUI-P2B-RECOMMENDATION.md](../p2a/AGUI-P2B-RECOMMENDATION.md), question 3).

## What changed

| Package | Before | After | Why |
|---|---|---|---|
| `@ag-ui/core` | 0.0.57 | 1.0.5 | The owner-authorized upgrade |
| `@ag-ui/client` | 0.0.57 | 1.0.5 | 1.0.5 pins `@ag-ui/core` 1.0.5 exactly. Left at 0.0.57, it would bring a second core, and `AbstractAgent` would type its events against the old one |
| `@ag-ui/encoder` | 0.0.57 | 1.0.5 | The same exact pin |
| `@ag-ui/a2ui-toolkit` | 0.0.4 | 0.0.4 | It has no dependencies. Composer uses only its version-neutral names and `wrapAsOperationsEnvelope` |
| `zod`, declared in `agui-bridge` | (transitive 3.25.76) | 3.25.76 | `zod` becomes a peer in 1.0. Declaring it keeps the version AG-UI ran on before; otherwise pnpm picks the workspace's newest (4.4.3) |

- **Upstream reviewed on 2026-11-29.** 1.0.5 (2026-11-17) is still the latest of each package. Each is MIT-licensed and published with SLSA v1 provenance.
- **Code: no change.** Every event type the bridge emits keeps its name in 1.0.5, and none is a deprecated alias:
  - `RUN_STARTED`, `RUN_FINISHED`, `RUN_ERROR`;
  - `STEP_STARTED`, `STEP_FINISHED`;
  - `TOOL_CALL_START`, `TOOL_CALL_ARGS`, `TOOL_CALL_END`, `TOOL_CALL_RESULT`;
  - `CUSTOM`.

  The bridge imports `EventType`, `BaseEvent`, `RunAgentInput`, `AbstractAgent`, `HttpAgent` and `EventEncoder`.

## Evidence

**The replay corpus:** 16 fixtures and 260 recorded events, each encoded under 0.0.57 and under 1.0.5.

| Output | Result |
|---|---|
| SSE JSON (`createSseEncoder`, the agent's transport) | byte-identical, all 16 |
| SSE with the protobuf content type negotiated | byte-identical, all 16 |
| A2UI messages replayed from each fixture (`a2uiMessagesAt`) | byte-identical, all 16 |
| Protobuf re-encoding (`encodeEventBinary`, used only by the wire view) | differs in 14. Only `TOOL_CALL_RESULT` changes |

**Why the protobuf re-encoding differs.**
- **0.0.57:** it encoded `TOOL_CALL_RESULT` as 4 bytes, dropping the result's content. That event carries the A2UI operations.
- **1.0.5:** it encodes the whole event (1,034 bytes for the first fixture's delivery).
- **Effect:** the wire view now shows the complete frame. Nothing replayed or transported changes.

**Suites:**
- every workspace unit suite, among them agui-bridge (6), replay (21), agent (59) and composer (773);
- every workspace typecheck;
- the exhibit's Playwright suite (replay, live-deterministic, the wire view and its protobuf panel): 106 passed and 4 skipped, the same skips as before;
- the composer agent-mode suite (`playwright.composer-agent.config.ts`, the real local agent over AG-UI): 82 passed.
