# Local read-only agent interface: an interoperability proof

**Status:** a local compatibility proof, not agent consumption.

- There is no endpoint, hosted service, credential or transaction capability.
- Approvals are browser-local. The interface says so in every answer: they are never server authorization (decision 90).

Code: `apps/composer/experimental/workspace/agent-interface.ts`. Proof: `agent-interface.test.ts`. Transcript: [transcript.json](transcript.json).

## What an independent agent can obtain

The interface is shaped as Model Context Protocol tools over JSON-RPC 2.0. It follows the stateless revision 2026-07-28:

- `server/discover`, with no `initialize` handshake;
- the protocol version in each request's `_meta`;
- `resultType` on every result;
- `ttlMs: 0` and `cacheScope: "private"`, because eligibility is evaluated per request and must not be cached past a withdrawal.

It is a function from one JSON message (as text) to one JSON message. It reuses Composer's existing interfaces and adds no authority:

| Tool (read-only, closed-world) | Reuses | Returns |
|---|---|---|
| `list_compositions` | `discover`, then `agentCatalog` | The eligible exact versions `{composition, version, definitionSha256}`, with declared data, inputs (name, kind, private; never values), actions (carried inputs, consequential) and states |
| `get_composition` | `authorizeReference` | One exact version, or a refusal: `unknown`, `altered` or `ineligible`. Never another version |
| `list_tasks` | `contractOf` | Task contracts (`composer.task-contract/1`): declarations only |
| `check_task` | `selectFor` over the agent catalog | Per step: fixed, or by declared capability, with its candidates. Ambiguity and no-match are refusals |
| `get_task_completeness` | `PlaygroundSession.completeness()` | `composer.task-completeness/1` for a run this process holds |

Two of these are deliberately narrow:

- **Completeness is never evaluated from a submitted trace.** The input schema has no place for one, and passing one is a protocol error (`-32602`). Evidence comes only from the governed session's own records, as the server proposal requires for authoritative completeness.
- **Nothing here renders, acts or commits.** There is no `resolve`, `act` or `settle` tool. Rendering stays on the A2UI path below.

## What the test proves

The independent agent is code that knows only JSON-RPC text and the tool names it discovers; it imports nothing of Composer's. The test shows that it:

- discovers the server and its tools (all `readOnlyHint`), and is refused when it omits the protocol version (`-32022` with the supported versions);
- sees only `hotel-results` v1 on a fresh device; drafts and the unsafe Hotel search v1 are not offered;
- sees the enterprise compositions only after a person approves them in the Library;
- gets its own exact reference back. An altered hash, or an unknown version, is refused with nothing offered in its place;
- arrives at the same capability match for "configure the project" as `check_task`, using only the JSON descriptors, and is told that matching was by declarations, not meaning;
- reads a completed run's completeness (completed, for E-1042), cannot submit a claim, and is refused for an unknown run;
- after a withdrawal on this device, no longer sees the composition, has its exact reference refused as ineligible, and finds the capability step can no longer run.

Its transcript (18 exchanges) is validated against the MCP schema at the pinned commit by the P0 harness (check 6): 48 pass, including the deliberate negative case.

## Roles: A2UI, AG-UI and MCP

| | Carries | Direction | Does not provide |
|---|---|---|---|
| **A2UI** | Surfaces: components, data model updates, and user actions back | Agent to renderer, and renderer to agent | Composition discovery, versioning, approval or authorization. A2UI catalogs describe component types, not governed compositions |
| **AG-UI** | The event stream of an agent run (run, step, tool-call and custom events). Composer delivers A2UI surfaces inside it as a `generate_a2ui` tool result | Agent to client application | Discovery or authorization; it is the session transport for a run |
| **MCP** (proposed here) | Discovery and read-only capability queries: catalog, exact references, contracts, completeness | Agent to Composer | Rendering. It returns declarations, not surfaces |

The resulting picture:

- An agent would use MCP-shaped tools to learn what it may use (exact versions and contracts).
- Composer, the server, resolves an exact reference through the governed pipeline into A2UI.
- AG-UI streams that run to the client application.

Authorization sits in Composer at every one of those requests, not in any of the three protocols.

## Not shown

- **No MCP client or SDK, and no network.** This is message shape plus behaviour, not interoperability with a particular client.
- **No identity or credentials, and nothing per-agent.** Every answer is evaluated against the local authority, which is not authoritative.
- **No rendering, actions or commitments through this interface.**
