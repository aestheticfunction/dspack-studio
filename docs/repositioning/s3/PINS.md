# S3: upstream pins, reverified

Checked again on 2026-12-03, before the S3 contracts were fixed. Every pin S3 depends on stands: nothing upstream changed
in a way that touches S3, so no pin moved, no historical A2UI output changed, and no transport adjustment was needed.
P0's pin record (`docs/repositioning/protocol-check/p0/pin.json`) is unchanged.

| Upstream | Pinned | Upstream on 2026-12-03 | Finding | Action |
| --- | --- | --- | --- | --- |
| A2UI specification and basic catalogs | `a2ui-project/a2ui` at `36725eee042da90c526f469f94246f96e16fdc35` (2026-11-26), 28 files by sha256 | `cb2ca8bcd2555b63ffc0a8c15f91811af0a27784` (2026-12-03), 52 commits later | All 28 pinned files are byte-identical. The one commit since the pin that touches `specification/` (`6fb62823`, #4425) changes protocol prose and site examples only. Its subject is `a2uiClientCapabilities` keyed by version. S3 sends no client capabilities. v1.0 is still `current` in `specification/versions.json` | None |
| A2UI 0.9.1 and 1.0 message and action schemas | The same 28 files (`server_to_client`, `client_to_server`, `agent_to_renderer`, `renderer_to_agent`, `common_types`, the catalog definition, both test runners) | As above | Unchanged | None |
| A2UI renderer (the independent agent's) | `@a2ui/web_core` 0.16.1 and `@a2ui/react` 0.16.1. The versions at the pinned commit; P0's web-core check uses the same | 0.17.0 published 2026-12-01 | 0.17.0 isolates Lit from the React entry points (#4488/#4502). Nothing in it bears on rendering a served catalog. Adopting it would change a renderer pin, which change control forbids here | Not adopted; recorded |
| MCP specification | `modelcontextprotocol/modelcontextprotocol` at `1f91d4918d3ac1bcba1ecfa06832c2ef1429994c` (2026-11-29), `schema/2026-07-28/schema.json` sha256 `2e3a8972df2154523045cd33e388f8856b3505cbcd7d38d048f3cd3cf6c5d937` | `e1effa02221f6406a7ae04940df16801c9e16351` (2026-12-03), 12 commits later | The schema at upstream head is byte-identical to the pin. No commit since the pin touches `schema/2026-07-28`, the transports page or the tools page | None |
| MCP 2026-07-28 status | The revision S3 implements | Released: tag `2026-07-28` (`5f5440bb`, 2026-07-28). It is `LATEST_PROTOCOL_VERSION` in both `schema/2026-07-28` and `schema/draft` | The released schema (sha256 `ef70b61f…`) differs from the pin only in descriptions. Ignoring `description` and `$comment`, both hash to `b3ca26ba48a3fdfc`. The later commits are documentation corrections, plus one schema fix (`38353251`, #3185) that is likewise structurally neutral | The pin, not the tag, is the reference: it carries the corrected text |
| MCP HTTP transport | Streamable HTTP, stateless, at 2026-07-28 | Unchanged | See below | None |
| AG-UI events and client | `@ag-ui/core`, `@ag-ui/client` and `@ag-ui/encoder` 1.0.5 | 1.0.5 is latest (2026-11-17) | Current. The unreleased fixes on `main` since then concern the client's snapshot reconciliation, which S3 does not use | None |
| AG-UI A2UI toolkit | `@ag-ui/a2ui-toolkit` 0.0.4 | 0.0.5 (2026-10-06) | The two constants S3 relies on are unchanged in 0.0.5: `A2UI_OPERATIONS_KEY = "a2ui_operations"` and `GENERATE_A2UI_TOOL_NAME = "generate_a2ui"`. 0.0.5's changes concern render-call recovery and custom wrappers inside the toolkit's own client | Not adopted; recorded |

## The MCP transport, as implemented

The endpoint follows the 2026-07-28 revision's stateless Streamable HTTP:

- **Messages:** one JSON-RPC request per `POST`, answered as `application/json`. `GET` and `DELETE` get 405. There is no
  `initialize`; capabilities come from `server/discover`.
- **Headers:** every request carries `MCP-Protocol-Version` and `Mcp-Method`, and every `tools/call` also carries
  `Mcp-Name`. Each must match the body, or the answer is `-32020`. An unsupported version gets HTTP 400 and `-32022`,
  with `data.supported` listing the supported versions. `data.requested` is always empty: see the second recorded
  deviation below.
- **Request metadata:** `_meta` must carry the protocol version and the client capabilities, or the answer is `-32602`.
- **Tool errors:** an invalid tool argument is a tool error (`isError: true`, with a closed refusal), not a protocol
  error, as the revision's errata say. Only an unknown tool name is a protocol error.
- **Caching:** `DiscoverResult` and `ListToolsResult` are cacheable results at this revision. Both say `ttlMs: 0` and
  `cacheScope: "private"`. `CallToolResult` has no cache fields. Every HTTP answer is `no-store`.

**Recorded deviation: no MCP OAuth.** The revision says HTTP servers *should* support its OAuth authorization. This
endpoint does not. It authenticates with the authority's own project credential (`Authorization: Bearer`), the one every
agent route uses. A refusal is HTTP 401 with `WWW-Authenticate: Bearer` and a JSON-RPC error code of the server's own,
outside the reserved range. MCP OAuth would need an authorization server, which is a deployment decision and out of
S3's scope.

**Recorded deviation: the requested version is deliberately empty.** In the revision's
`UnsupportedProtocolVersionError`, `data` requires both `requested` and `supported`, and `requested` is described as
"the protocol version that was requested by the client". This endpoint always sends `"requested": ""`, whatever the
client sent, because it never repeats a value a client sent (S3's disclosure rule), and an unsupported version is such a
value. The field is present, so the error still validates against the schema; it only does not say what was asked,
which the client already knows. Control M9 (`mutations.py`) fails if the value is echoed. *(Listed here in the S3
remediation: the independent review found it described in the README but missing from this page's deviations.)*

**Recorded schema limitation.** A `tools/call` response's `result` is `InputRequiredResult` or `CallToolResult`, and
`InputRequiredResult` requires only `resultType`. So a tool result without `content` still validates as a
`CallToolResultResponse`. The S3 validator therefore also checks each result against the definition its `resultType`
selects, and keeps the response-only check as a recorded `n/a` row: `interop/validate/s3_mcp.py`.

## How it was checked

- **A2UI:** a fresh clone at upstream head, with each of P0's 28 files hashed against `pin.json`, plus `git log` over
  `specification/` and `catalogs/basic` since the pin.
- **MCP:** a fresh clone at upstream head. The schema was hashed directly. The released tag was compared structurally,
  with descriptions removed. `git log` covered `schema/2026-07-28` and the 2026-07-28 transports and tools pages.
- **AG-UI:** `npm view` gave the latest releases. The toolkit's constants were read from the upstream source at head and
  from the pinned `dist`.

Nothing was installed, and no repository pin changed. These clones were used only for this check; the validators use
P0's pinned work directory.
