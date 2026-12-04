# S3: discovery, a read-only MCP endpoint and an independent agent, local and synthetic

S3 lets an agent find out, with its own scoped credential, what it may use and whether a task can run, through the
authority's HTTP routes or a read-only MCP endpoint. An agent that shares no code with Composer then used those
contracts to perform both declared tasks end to end. It ran in both A2UI versions, with JSON and AG-UI delivery,
rendering with the upstream A2UI renderer.

Everything here is local and synthetic:
- the authority runs in the local Worker runtime (workerd, through Miniflare);
- the credentials are issued locally to synthetic projects, and the tools are S2b's synthetic adapters;
- nothing is deployed or provisioned, no Cloudflare setting changed, and no model is called.

S3 stopped at a draft for an independent review (decision 200). It has since been accepted and merged. The merge
redeployed only the public Composer, which was verified; the authority remains undeployed (section 19).

**Since the review.** The independent review of head `f7ef2c3` accepted S3 with one readiness condition: a task check
could answer `executable: true`, with a session body, when the authority already knew that session would be refused.
The review is preserved in [review/](review/). The correction, its tests and its evidence are in
[remediation/README.md](remediation/README.md); sections 5, 9 and 18 below are amended, and [PINS.md](PINS.md) is
corrected (decisions 210 to 212). A final diff-only review of the correction accepted it; it is preserved in
[final-review/](final-review/), and section 19 records the merge, a failed first production build, the product owner's
retry and the production verification (decisions 213 to 215).

## 1. Starting point

S2b was merged at its accepted head and verified in production before S3 began. The record is
[../s2b/README.md](../s2b/README.md), section 15.

| | |
| --- | --- |
| PR | [aestheticfunction/dspack-studio#160](https://github.com/aestheticfunction/dspack-studio/pull/160) |
| Accepted head | `59af64f607bac086a018e69d302b9cacdf220811` |
| Merge commit | `f3c1f2a048d078fe5b630d792e25fae8fa463619` |
| CI on `main` | Run 47185990930: `test`, `protocol-p0` and `production-hosted-ai-off` passed |
| Public Composer | Version `a1c0101c`, with `HOSTED_AI` `"off"` |
| The authority | Not deployed |

The final acceptance review and its evidence are preserved in `5a1d752`, the first commit of this branch. That commit
also records the mandatory change control for rendering (decision 198). S2b is not reopened.

S3 starts from `main` at `f3c1f2a`, which had not moved when this branch was pushed.

## 2. What was built, and where the boundaries are

Four parts are kept separate. Only the first is shared.

| Part | Where | What it does | What it never does |
| --- | --- | --- | --- |
| Descriptor construction and matching | `packages/composer-core/src/discovery/` (new export `@dspack-studio/composer-core/discovery`), with the structured `unmetIssues` in `tasks/contract.ts` | Describes one exact version from its definition and pins (`describeComposition`, `declarationsOf`), and says whether a step can run on a catalog (`stepReadiness`, over `selectFor`, the one selection rule) | Store, fetch, authorize, approve or decide eligibility. It does no planning and no inference from meaning |
| Local browser authorization | `apps/composer/experimental/workspace/discovery.ts`, `eligibility.ts` (unchanged in behaviour) | This device's Playground discovery and its approvals. It now builds descriptions with the shared function | Act as a server's authority. Nothing of it (approvals, registries, IndexedDB, traces) reaches the server |
| Server discovery | `apps/authority/src/agent/discovery.ts` | Works out what a credential may discover, in the request, inside the project's Durable Object | Plan, write a definition, enrol one in the confirmation registry, or substitute a version |
| The MCP transport | `apps/authority/src/agent/mcp.ts` | Checks the HTTP request and the JSON-RPC message, then delegates each tool to the server discovery or completeness operation the HTTP route uses | Hold any authorization of its own, accept an action, dispatch, settle, issue a credential or publish |

**What the shared rules changed.** The browser's description was moved into composer-core without changing its output.
The server's own copy of `declared` became composer-core's `declarationsOf`. The step check now returns structured
issues (`unmetIssues`), and the prose `unmet` is derived from them. The browser's suites pass unchanged: composer-core
937 tests and Composer 859.

**What is not shared.** Server discovery reads no browser state, and the browser reads nothing of the server's.

## 3. The HTTP contract

All four routes need a credential with the `discover` scope. Each is evaluated at its request in the credential's own
project. No route takes a query string. Bodies carry `schema: "composer.authority/1"`, are limited to 16 KB, and name
only declared fields. Every answer carries `interface: "composer.agent-interface/1"`, `authority: "server"` and
`evaluated: "request"`, and is served `cache-control: no-store`.

| Route | Body | Answer |
| --- | --- | --- |
| `GET /agent/v1/compositions` | none | Every exact version this credential may use now, each with its `protocolVersion`, `reference` (composition, version, `definitionSha256`), title, purpose, compatibility pins, declarations (data, inputs, actions) and states. No examples |
| `POST /agent/v1/references/check` | `protocolVersion`, `reference` | `eligible: true` with the description, or a refusal (below). Never another version in its place |
| `GET /agent/v1/tasks` | none | Each declared task's contract (declarations only), the tools an agent may call for it, and its consequential action and tool, marked `runBy: "authority"` |
| `POST /agent/v1/tasks/{task}/check` | `protocolVersion`, `version` | The task's readiness (section 5). When the task is executable, it includes `session`: the exact body that opens a session for it |

**What is offered.** An exact version is offered only if, at the request, all of these hold:

- it is in the credential's project (the project's object answers);
- it is published to the credential's audience in the requested A2UI version, by a publication not revoked;
- that publication's approval is the one that stands for the definition under the current pins and toolchain epoch.
  This is S1c's `publicationState`: not withdrawn, not reapproved, not superseded, and not of an earlier epoch;
- it declares no private input (O7, decision 177);
- the safety gates do not refuse it.

A persisted publication is never enough by itself.

**Refusals of a reference.** These are closed codes, with the server's own field names; nothing a client sent is repeated.

| Status | Code | When |
| --- | --- | --- |
| 422 | `ineligible` | One answer for every other case: unknown, unpublished, another audience's, withdrawn, unapproved, superseded, or published in the other A2UI version only |
| 409 | `altered` | A version this credential may discover, under another hash |
| 422 | `private-input-unsupported` | A version that would be offered, except that it declares a private input |

**Other refusals.** As on every agent route, and in the same bytes:

- 400 `invalid-request` for a malformed body, a query string or an unknown field (unknown fields are counted, never named);
- 404 `unknown` for an unknown task or task version;
- 401 `unauthenticated` for a missing, malformed, unknown, expired or revoked credential;
- 403 `forbidden` for a credential without the `discover` scope.

## 4. The MCP contract

`POST /agent/v1/mcp` implements MCP 2026-07-28, the stateless Streamable HTTP transport (see [PINS.md](PINS.md)).
There is one JSON-RPC request per `POST`, answered as `application/json`. The endpoint has three methods:

- **`server/discover`:** the supported revision, `capabilities.tools.listChanged: false`, and instructions saying that
  nothing may be cached and that sessions and actions are separate HTTP routes;
- **`tools/list`:** the five tools below;
- **`tools/call`.**

Both cacheable results carry `ttlMs: 0` and `cacheScope: "private"`, and every answer is `no-store`. The endpoint needs
the `discover` scope for every method.

| Tool | Delegates to | Arguments |
| --- | --- | --- |
| `list_compositions` | `GET compositions`, narrowed to one A2UI version | `protocolVersion` |
| `get_composition` | `POST references/check` | `protocolVersion`, `reference` |
| `list_tasks` | `GET tasks` | none |
| `check_task` | `POST tasks/{task}/check` | `protocolVersion`, `task`, `version` |
| `get_task_completeness` | `GET sessions/{id}/completeness` | `session`. It also needs the `session` scope, and the session must be the credential's own |

**What the tools declare.** Each tool has an input schema with `additionalProperties: false`, an output schema, and the
annotations `readOnlyHint: true`, `destructiveHint: false`, `idempotentHint: true` and `openWorldHint: false`. A tool's
`structuredContent` is the HTTP route's result, and its `content` is the same JSON as text.

**Refusals inside a tool result.** A refusal the route would give, and an argument that fails the tool's own schema,
are tool results with `isError: true` and `refused: {code, fields?, unknownFields?}`. Unknown arguments are counted,
never named.

**Refusals at the transport.** Each is a JSON-RPC error with no value echoed:

| HTTP | JSON-RPC code | When |
| --- | --- | --- |
| 405 | (no body) | `GET` or `DELETE` |
| 403 | -31003 | An `Origin` that is present and not allowed |
| 401 | -31001 | A missing, malformed, unknown, expired or revoked credential. Sent with `WWW-Authenticate: Bearer` |
| 403 | -31003 | A credential without the `discover` scope |
| 413 / 415 / 400 | -32600 / -32600 / -32700 | A body that is too large, not JSON, or not parseable |
| 400 | -32600 | A batch, a response object, a notification, or an id that is not a number or a short opaque token |
| 400 | -32020 | `Mcp-Method`, `MCP-Protocol-Version` or `Mcp-Name` (Base64 sentinel decoded) missing, or not matching the body |
| 400 | -32602 | No `_meta`, no client capabilities, an unknown tool, or extra or malformed params |
| 400 | -32022 | An unsupported revision. The answer lists the supported revisions and does not repeat the one requested |
| 404 | -32601 | Any other method, `initialize` included |
| 400 | -32600 | A query string |

The codes -31001, -31003 and -31005 (unavailable) are the server's own, outside the reserved range. The endpoint does
not implement MCP's optional OAuth; it uses the authority's own credential. That is a recorded deviation from the
revision's *should*, in [PINS.md](PINS.md).

## 5. Readiness

`check_task` keeps general availability and consequential eligibility apart.

**Ready.** A task is `ready` when each of its steps resolves to exactly one exact version. Resolution uses composer-core's
`stepReadiness`, over what this credential may discover now. When a step does not resolve, the answer gives a code:

| Code | Meaning |
| --- | --- |
| `none` | Nothing offered meets the step |
| `ambiguous` | More than one composition meets a capability step, and the task does not say which. Nothing is chosen |
| `private-input-unsupported` | Only a version that declares a private input would meet the step |

**Executable.** A task is `executable` only when it is ready and all three of these hold at the request *(corrected in
the S3 remediation; see [remediation/README.md](remediation/README.md))*:

1. Its consequential step's version has a reviewed confirmation contract in S2b's registry (`confirmation-contracts.ts`).
   The registry is the authority and is unchanged: nothing is enrolled, and no contract is inferred.
2. The credential holds every scope carrying the task out needs, by the execution routes' own rules
   (`scopesFor` in `execution.ts`): `session` to open the session, issue its surfaces, call its tools and read its
   records, and `act` to relay its actions, the consequential one among them. The `discover` scope implies neither.
3. No toolchain transition is pending: the barrier the session route checks, from the same state, in the same commit.

A ready task that is not executable stays `ready: true`, with `executable: false`, `session: null` and the code of the
first condition that fails, in this fixed order:

| Order | Code | Meaning | `consequential.confirmation` |
| --- | --- | --- | --- |
| 1 | `no-confirmation-contract` | The consequential version has no reviewed contract | `missing` |
| 2 | `forbidden` | The credential lacks `session` or `act` | `reviewed` |
| 3 | `authority-unavailable` | A toolchain transition is pending; retry after it | `reviewed` |

The order runs from what no retry or credential changes (the registry), to the credential's own standing, to the
authority's passing state. A task that is not ready keeps its step code (`none`, `ambiguous`,
`private-input-unsupported`), which comes before all three. A discover-only credential still reads every declaration,
composition and step resolution; it only never receives a session to open.

**What the answer holds.** Each step's candidates are listed with their structured unmet issues. These name only the
task's own declared requirements.

**Opening the session.** When the task is executable, the answer's `session` is exactly what `POST /agent/v1/sessions`
accepts. The session route checks everything again (S2b): publication, approval, scope, capacity and the transition
barrier stay authoritative there. Readiness is advice at the moment of the request, never a reservation or a guarantee
that execution will succeed; it claims no stronger consistency across requests than the authority itself provides.

**What this rests on.** Matching is deterministic and uses declarations only: no planner and no inference. The agent
obtains every exact reference from these answers; nothing in it hardcodes an id or a hash.

## 6. Re-checking, revocation and caching

Every discovery operation is prepare, commit, respond (S0 6.1).

- **Prepare.** Reads the published versions and describes each from its stored definition and the server's current
  pins. It authorizes nothing.
- **Commit.** Authenticates the credential, checks the scope, and checks every prepared version again against the state
  as it is then: unchanged, published to this audience, live.

So a withdrawal, a revoked publication, a revoked credential or a toolchain transition affects the next request. It
also affects a request whose preparation it overtook (section 9). Nothing is cached: there is no persistent discovery
cache, every answer is `no-store`, and the cacheable MCP results say `ttlMs: 0`.

## 7. The independent agent and the journeys

The agent is in [`e2e/authority-agent/`](../../../e2e/authority-agent/README.md), and it imports nothing from Composer:

- **The client:** Node and Playwright.
- **The renderer:** the upstream `@a2ui/web_core` `MessageProcessor` and `Catalog`, and `@a2ui/react`'s `A2uiSurface`, at
  0.16.1. It renders with the catalog the authority serves (`GET /agent/v1/catalogs/{version}`), through minimal
  adapters written for it as plain semantic HTML.
- **No other client:** no commercial client, no MCP or AG-UI SDK, no model, no new dependency. Everything it uses is
  already pinned in this repository.

**The boundary check.** `check-imports.mjs` checks the agent's sources and esbuild's record of what the renderer bundle
was built from. It runs on every authority test run, and five negative controls show that it catches a Composer import.
The bundle's only own input is `renderer/page.js`. Its packages are React, the two A2UI packages and their own
dependencies (Lit, Preact signals, Zod).

**The operator.** `apps/authority/test/s3-interop.test.ts` does the following:
1. It starts the authority.
2. It sets up two synthetic projects through the authority's own lifecycle: a person with those roles uploads,
   validates, approves and publishes the candidates.
3. It issues one credential per project (scopes `discover`, `session`, `act`) into a 0600 file.
4. It runs the agent as a separate process, whose environment holds only `PATH`, `HOME` and an optional browser path.

**Each run** covers one A2UI version, with each task in JSON and in AG-UI delivery:

1. Authenticate with the credential.
2. Discover over MCP (`server/discover`, `tools/list`, every tool). Each answer must equal the HTTP route's.
3. Check the task's readiness. It must be executable with a reviewed contract, and every step's reference must check
   as eligible.
4. Open the session that `check_task` names.
5. Fetch the catalog, then each step's surface for its exact reference, as JSON or as one AG-UI run.
6. Render. Fill each declared input into the field bound to it, by its visible label. Press the control that sends the
   declared action.
7. Relay the one message the renderer emitted, unaltered.
8. Call the task's agent tools, and receive the consequential commitment, which is pending, from the authority.
9. Reconcile the commitment until it is settled.
10. Read completeness over MCP and over HTTP; the two must agree.

The consequential tool is never called by the agent; the authority runs it. The fixtures come only from the
authorized setup lifecycle.

**Result** (committed: [interop/run/result.json](interop/run/result.json)):

| A2UI version | Journeys | Agent checks | Commitments | Completeness | Page errors |
| --- | --- | --- | --- | --- | --- |
| 0.9.1 | hotel and estimate, each in JSON and AG-UI | 95 of 95 | 4 succeeded | 4 completed | none |
| 1.0 | hotel and estimate, each in JSON and AG-UI | 95 of 95 | 4 succeeded | 4 completed | none |

**The operator's own checks.** These are separate from the agent's:
- each adapter's recorded effect is exactly what the agent saw confirmed. That means the booking's hotel, dates,
  guests, nights, total and currency, and the conversion's estimate, project name, owner and start date;
- the transcripts hold no credential, credential hash or secret, and no audience, publication or approval id.

## 8. The confirmation in the independent renderer

At each confirmation, the agent checks its own rendering against expectations it derives from the authority's answers:
the held stay, or the estimate and the project it entered.

| Check | What must hold |
| --- | --- |
| Labels and values | Each material label (for example Hotel, Check-in, Total; Estimate, Client, Project owner) appears once, visibly, paired with exactly its value |
| The dialog | It is visible, and its title and description name what is confirmed: the hotel, nights, destination, dates and total, or the estimate |
| The buttons | Exactly two are visible, the confirm label and the cancel label |
| Unsupported components | None was drawn |
| The action | Pressing the confirm label emits exactly one message: the consequential action, with the confirmed entity in its context |
| The effect | After settlement, the adapter's effect equals the confirmed snapshot (the operator checks this too) |

**Negative controls.** Each is in its own container, and none is ever relayed:

- the values moved to the wrong labels;
- a value changed;
- a detail hidden, by `display: none`, which a stylesheet cannot undo;
- the buttons' labels swapped, so the confirm label dismisses.

The agent catches all four in every journey. A tampered copy of the real confirmation, naming another entity, is sent
to the authority, which refuses it (`payload-mismatch`).

**What this is not.** It is a check of this renderer's output against the authority's answers, in a local browser. It
claims no consent: it does not show that a person saw, read, understood or meant anything. S2b's evidence about
Composer's own renderer is not carried over to this renderer, nor this evidence to Composer's. The registry is not
expanded. Under decision 198, a change to the renderer that draws a registered confirmation still requires a re-review
of its rendering before any deployment.

## 9. Scope, isolation and revocation

The new tests are in `apps/authority/test/`:

| File | Tests | What they cover |
| --- | --- | --- |
| `s3-discovery.test.ts` | 20 | Exactly the live publications to the credential's audience. Another audience's publication answers exactly as an unknown reference does. Reference checks (`altered`, `ineligible`, never a substitute). Both task contracts, with the consequential tool the authority's. Each task executable in each A2UI version, with its `session` opening as given. Refusals without echo. Standing: no, malformed, unknown, expired or revoked credentials in the same bytes; no `discover` scope; another tenant's project. Readiness codes: `no-confirmation-contract`, `ambiguous`, `private-input-unsupported`, `none`, one A2UI version only, never unapproved. Withdrawal and publication revocation at the next request. A revocation between discovery and the session. Canaries in every client-controlled position appear in no answer, log line or stored byte. No answer carries a secret or its hash |
| `s3-mcp.test.ts` | 39 | `server/discover` and `tools/list` (five read-only tools; none acts, dispatches, settles, issues or publishes). Each tool equals its route in each A2UI version. Tool refusals and argument errors as tool results. Completeness needs `discover`, `session` and ownership. 401 with `WWW-Authenticate` in the same bytes for every credential failure; 403 without `discover`. Each of the transport's 27 refusal cases (section 4) and the query string. A withdrawal at the next call. Canaries |
| `s3-core.test.ts` | 8 | After a toolchain epoch change, nothing published under the old epoch is offered and no task is ready. While a transition is pending, discovery reads on and session opening stays barred. A withdrawal, a publication revocation or a credential revocation made during preparation applies to that very answer, for both the list and the task check. The audit records each discovery operation, refused or not, without any value |
| `s3-interop.test.ts` | 4 (3 gated) | The boundary check (every run), and the agent's journeys with the operator's checks (`S3_INTEROP=1`; CI runs them after installing the browser) |

The full authority suite passed: 40 files, 405 tests, plus the 3 gated interop tests skipped. The interop tests pass
when enabled.

*The S3 remediation* added nine tests to `s3-core.test.ts` (now 17) and three to `s3-mcp.test.ts` (now 42). It
updated the pending-transition test's expectations, and changed the credentials of seven existing tests whose
`executable: true` relied on a credential without `session` or `act` ([remediation/README.md](remediation/README.md),
section 3).

## 10. Failing-first

Each S3 protection was removed, one at a time, by [mutations.py](mutations.py). Each time, the focused tests failed.
All 13 are killed ([mutations.txt](mutations.txt)):

| | Protection removed | Killed by |
| --- | --- | --- |
| M1 | The commit's re-check of what preparation read | The audience test and the four overtaking tests |
| M2 | The audience in the commit | The other-audience test |
| M3 | Leaving private-input versions out of the list | The private-input readiness test |
| M4 | Requiring a reviewed contract for `executable` | The no-contract test |
| M5 | The `discover` scope | The scope test |
| M6 | MCP completeness's `discover` scope | The completeness tool test |
| M7 | The `Origin` check | The transport's Origin case |
| M8 | Header and body agreement for the method | Two header cases |
| M9 | Not echoing an unsupported revision | The unsupported-revision case |
| M10 | Ambiguity | The ambiguous-step test |
| M11 | The private-input classification | The private-input readiness test |
| M12 | The `Mcp-Name` check | Three name-header cases |
| M13 | Refusing a free-text JSON-RPC id | The free-text id case, and the canary test |

**Tests that came before the code.** The independent renderer's four negative controls and the tampered copy were
written before the renderer passed them. Two of the controls were at first not caught, because the faults were
injected wrongly: a stylesheet overrode `hidden`, and swapping both the labels and their handlers is no fault at all.
Both injections were corrected, and every control is now caught.

## 11. Transcripts and validators

**The transcripts.** The agent writes one sanitized transcript per run and journey to
[interop/run/transcripts/](interop/run/transcripts/): ten files, about 800 KB. Each entry records the request (method,
path, headers, body) and the answer (status, the headers that matter, the body; for AG-UI, the parsed events and the
raw bytes as received). The credential is replaced by `[credential]`, and the agent fails if its secret appears
anywhere.

**The validators.** [interop/validate/](interop/validate/) runs the transcripts through the official validators at the
pinned commits, in P0's work directory, with negative controls first. Its result is recorded in
[interop/validation.json](interop/validation.json), together with the sha256 of each transcript it checked. CI runs it
in the `protocol-p0` job, which never gates a merge.

| Check | Validators | Controls (each must be caught) | Results |
| --- | --- | --- | --- |
| MCP | The MCP `schema.json` at the pin (Draft 2020-12): each request, each response, each result against the definition its `resultType` selects, each `structuredContent` against the tool's own output schema, and caching | 5: a minimal valid response passes; a tool result without content, a request without its tool name and a structuredContent with another interface each fail; the content as received passes | 146 pass, 1 `n/a` (the documented schema limitation) |
| A2UI | The upstream specification runners for 0.9.1 and 1.0, unmodified, with the pinned ajv-cli and the served catalog as their catalog alias; python a2ui-core, strict, with the served catalog | 10: each runner's own suite; an unknown component property (runner, and strict 0.9.1); an action without its surface (runner, and a2ui-core's models, in each version); a 1.0 action in a 0.9 envelope | 166 pass: every surface message, both JSON and inside AG-UI, and every relayed action, the tampered copies included (they are valid A2UI and refused by the authority, not by the schema) |
| AG-UI | `@ag-ui/client`'s own HTTP event-stream parser on the raw bytes, `@ag-ui/core`'s `EventSchemas`, `verifyEvents`, and `@ag-ui/a2ui-toolkit`'s operations envelope | 5: the first run as received passes; an event without its type, a tool call without its id, a run without `RUN_STARTED` and a tool call ended before it started each fail | 128 pass |

## 12. What each guarantee rests on

| Guarantee | Kind | Evidence |
| --- | --- | --- |
| The MCP messages are what MCP 2026-07-28 defines | Schema conformance | `s3_mcp.py` on every transcript |
| The A2UI messages and actions are valid 0.9.1 and 1.0 | Schema conformance | `s3_a2ui.py` |
| The AG-UI runs are valid events in a valid sequence | Schema conformance | `s3_agui.mjs` |
| An agent with no Composer code can discover, open, render, act and complete both tasks | Observed interop | The agent's 190 checks, and the eight transcripts |
| The upstream renderer draws the served catalog, the labels the agent fills and presses exist, and it emits the action the agent relays | Actual renderer behaviour (one renderer, one local browser) | The agent's rendering checks, and no page errors |
| The confirmation shows its material details under their labels, and the confirm label sends the confirmed action | Actual renderer behaviour, with four negative controls | Section 8. Not consent |
| Only what is published to the credential's audience, live and safe is offered; readiness never claims an execution the registry does not allow; revocation applies at the next request | Local authority behaviour | Section 9 and the mutations |
| The adapter's effect equals what was confirmed | Local authority behaviour, observed through the synthetic adapter | The operator's interop check |

None of these is a claim about a deployment, another renderer, a commercial client or a real person.

## 13. Upstream pins

Every pin was checked against its upstream again before the contracts were fixed, and every pin stands. Nothing moved.
The details are in [PINS.md](PINS.md):

- **A2UI.** The 28 pinned files are unchanged at upstream head. The renderer stays at 0.16.1, and 0.17.0 was not adopted.
- **MCP.** The 2026-07-28 schema at upstream head is byte-identical to the pin. The revision is released; its tag
  differs from the pin only in descriptions.
- **AG-UI.** Version 1.0.5 is current. Toolkit 0.0.5 was not adopted; the constants S3 uses are unchanged.

No historical A2UI output, browser pin, approved definition or sibling version changed.

## 14. Startup

The established methodology (`apps/authority/scripts/startup.mjs`) was used again. Its served lifecycle now also covers
every discovery route and every MCP method and tool, and it opens the session that the task check names. 15 runs on
this container ([startup-results.json](startup-results.json)):

| | Median | p90 | Max |
| --- | --- | --- | --- |
| workerd CPU, the whole bundle | 365.6 ms | 449.4 ms | 473.5 ms |
| The same, minus the control | 211.0 ms | 265.5 ms | 266.6 ms |
| Busiest thread | 295.7 ms | 378.9 ms | 404.8 ms |
| Wall clock | 346.1 ms | 427.2 ms | 457.0 ms |

All of these are within the 700 ms target.

- **Code generation:** 23 at startup, as before, and **0 while serving** across the full lifecycle, discovery and MCP
  included.
- **Bundle:** 2.21 MB (369 KB gzip), against 2.14 MB (350 KB) after S2b. The added size is the two new modules and the
  shared rules; there is no new dependency.
- **Variance:** the control varied more than in S2b (its p90 was 220 ms against 164 ms) on a busier host (load 2.2). The
  medians are in line with S2b's 381.6 ms.

A local measurement is not proof about a deployment.

## 15. Changes to existing tests, tools and CI

- **`credentials.test.ts`.** The list of paths that are not agent routes no longer includes `GET compositions`, which
  is now a route. It also checks that `GET /agent/v1/mcp` gets 405.
- **`s1c-units.test.ts`.** The closed list of agent operations includes the six S3 operations.
- **`startup.mjs`.** Its lifecycle is extended as section 14 says, and its default output is now this folder. S2b's
  results are unchanged.
- **CI, the `test` job.** It runs the interop tests after installing the browser.
- **CI, the `protocol-p0` job.** It runs the S3 validators after P0. Like the rest of that job, it never gates a merge.

## 16. Checks run on this head

| Check | Result |
| --- | --- |
| `pnpm -r typecheck` | Clean in every package |
| The authority suite | 405 passed, plus the 3 gated interop tests skipped |
| The interop tests (`S3_INTEROP=1`) | 4 passed. The agent: 2 A2UI versions, 8 journeys, 190 of 190 checks |
| composer-core | 937 passed |
| Composer (`apps/composer`, the experimental workspace's discovery included) | 859 passed |
| The validators on the committed transcripts | All controls caught. 146 + 166 + 128 pass, and 1 documented `n/a` |
| Mutations | 13 of 13 killed |
| Startup | As section 14 |

## 17. Limitations

- **One version per step.** When several versions of a composition are live, the highest that meets a step is chosen.
  There is no fallback to an earlier version that has a confirmation contract. With S2b's registry, a new version of a
  supported composition makes the task `no-confirmation-contract` until it is reviewed.
- **Readiness is not a reservation.** The session route checks everything again. A task that was executable may be
  refused a moment later, by design.
- **One renderer.** The independent renderer is the upstream React renderer at 0.16.1 with minimal adapters, in one
  local Chromium. Other renderers, platforms and assistive technologies are not covered.
- **Schema limits.** MCP's `CallToolResultResponse` accepts a tool result without its content, because its `anyOf`
  includes `InputRequiredResult`. a2ui-core's 1.0 component schemas are open, as P0 recorded, so for 1.0 the runner is
  the envelope check.
- **MCP OAuth** is not implemented (a recorded deviation in [PINS.md](PINS.md)). `listChanged` is false; nothing is
  pushed, and an agent asks again.
- **Abuse limits.** The agent routes still have no rate limits (S0's `rate-limited`), discovery and MCP included.

**Carried forward, observed again, unchanged by S3.** S2b's session route refuses `unknown`, `altered`,
`private-input-unsupported` or `unsafe` before it checks publication. A credential with the `session` scope can
therefore learn whether a definition is stored in its own project, though not its contents. Discovery does not have
this property: it gives one answer for every case that is not offered. The session route's ordering is S2b's, and
changing it is for a later decision.

## 18. Before any authority deployment

S3 changes none of the deployment requirements. Still mandatory:

- decisions 149, 159, 162, 192, 195 and 198;
- S2b sections 10 and 11, and the S2b remediation's sections 5 and 11;
- the deferred audit-reconciliation requirement.

S3 adds:

- **Allowed origins.** `ALLOWED_ORIGINS` must name only the origins a deployment intends. An absent `Origin` is allowed,
  as for any non-browser agent.
- **Abuse limits** for discovery and MCP, with the other agent routes: rate limits and usage counters.
- **A decision on MCP authorization** (OAuth or the authority's credential) before any external agent is admitted.
- **Change control.** A change to the A2UI renderer, the catalog profile or the toolchain requires the rendering
  re-review of decision 198. The independent renderer's checks in section 8 are a model for that re-review, not a
  substitute for it.
- ~~An independent review of S3.~~ Done: accepted with conditions, the readiness condition resolved by the S3
  remediation ([remediation/README.md](remediation/README.md)), and the remediation accepted by a final diff-only
  review (section 19).

Deferred from the independent S3 review (nonblocking for S3; required before deployment, decision 211):

- **MCP authentication and validation order.** Align the order in which the MCP endpoint authenticates and validates a
  request with the HTTP routes', while keeping the transport errors the revision requires.
- **Reference-check timing across audiences.** Investigate whether a reference check for another audience's version
  can be told apart from an unknown one by its timing, though the answers are identical.
- **The session route's definition-existence disclosure** (section 17, carried forward from S2b).
- **Rate limits and usage counters** (above).
- **The external MCP authorization decision** (above).

## 19. Final acceptance, integration and production verification

**The final review.** The independent diff-only review of the readiness correction accepted the exact head
`cdaf31c429b1c4e1599cc4b695d1b71c5ae1ba2b` (base `f3c1f2a`, CI run 47222004895). It is preserved verbatim in
[final-review/REVIEW.md](final-review/REVIEW.md), with the request that started it
([final-review/REQUEST.md](final-review/REQUEST.md)), its probes rebuilt from the review transcript
([final-review/probes/](final-review/probes/)), their provenance ([final-review/PROVENANCE.md](final-review/PROVENANCE.md))
and the reviewer's own outputs ([final-review/evidence.txt](final-review/evidence.txt)). The product owner accepted it
(decision 213).

What the reviewer established, each by their own run:

| | Finding |
|---|---|
| The pending transition | A fully scoped credential's otherwise executable task answers `ready: true`, `executable: false`, `code: "authority-unavailable"`, `session: null`, on the Node core and in workerd with a real transition in the directory. Reads continue: the lists, the task declarations and MCP `server/discover`. Opening a session discovered before the transition is still refused (503 `authority-unavailable`) |
| Abandoning | Restores the same session body, which opens. A publication revoked during the transition stays gone afterwards (`none`) |
| A completed epoch change | Revives nothing: the list is empty, the task is `none`, the earlier references are `not-published`. **Node-core evidence only:** the workerd attempt did not run (`D1_TYPE_ERROR`; see below) |
| Credential scopes | `scopesFor` gives `session` and `act` for both tasks, matching the routes. `discover`, `discover` + `session` and `discover` + `act` are each `forbidden` with no session body; all three are executable. `discover` + `session` can open a session, but its first action is refused; `discover` + `act` cannot open one. Every credential still reads the list and the task declarations. Standing is read inside the commit: a credential revoked during preparation gets `unauthenticated` |
| Precedence | Across all sixteen combinations: structural code, then `no-confirmation-contract`, `forbidden`, `authority-unavailable` |
| HTTP and MCP | Equal in workerd for five credentials, both A2UI versions, in steady, pending and abandoned states. No non-executable answer carried a session body; the eligible answer's body opened a session for both tasks |
| Damaged publications | The two new tests are sound. Replacing the standing check with row existence fails exactly those two |
| Mutations | Eight of the reviewer's own controls (Y1 to Y8): seven killed. Y3 survived (below) |
| Regression | Authority 417 passed and 3 gated skipped, in CI and locally; composer-core 937; Composer 859; the independent agent's 8 journeys and 190 of 190 checks, in CI and in the reviewer's own run; validators MCP 146 and 1 not-applicable, A2UI 166, AG-UI 128, every control caught |

**What remains, accepted without reopening S3.**

- **Missing-session-scope mutation coverage (Y3).** Removing `session` from the scopes an action needs passes every
  committed test, because none uses a credential with `act` but not `session`. The source is correct: the reviewer's
  probe shows that credential answered `forbidden`, and the probe fails under the mutant. A committed test for it goes
  to a later test-maintenance increment (decision 214). It is not a merge blocker or a defect.
- **The completed epoch change in workerd.** The reviewer's attempt stopped at
  `D1_TYPE_ERROR: Type 'undefined' not supported for value 'undefined'` (directory state keys `["observed","history"]`).
  The evidence that a completed change revives nothing is the Node core's: the reviewer's probe and S3's own test in
  `s3-core.test.ts`. This limit is recorded, not closed.
- **The EPIPE oversized-request race** in the unchanged `lifecycle.test.ts` remains a separate maintenance task. It is
  not addressed here.

**Integration.** PR [aestheticfunction/dspack-studio#161](https://github.com/aestheticfunction/dspack-studio/pull/161)
was checked at its accepted head, base and checks, marked ready and merged with a merge commit pinned to the head.

| | |
|---|---|
| Merge commit | `34872aa5931701969c1bd2143bae0058510845e8`, parents `f3c1f2a` and `cdaf31c`, at 2026-12-04 00:57:38 UTC |
| Tree | `b769250084ad582ec9e035af2db7b3cfe6ca1641`, identical to the accepted head's |

| Commit | `test` | `protocol-p0` | `production-hosted-ai-off` | Cloudflare Workers Builds |
|---|---|---|---|---|
| `cdaf31c` on the PR (run 47222004895) | passed | passed | skipped (runs on `main` only) | branch build passed; not deployed |
| `34872aa` on `main` (run 47241003252) | passed | passed | passed | first build failed; the retry deployed version `9edbbca7` |

`main`'s push run started at 01:10:53, thirteen minutes after the merge, and passed on its first attempt: authority
417 and 3 skipped, composer-core 937, Composer 859, the independent agent's 190 of 190, the default artifact clean.

**The production deployment: a failure, then a retry.**

1. **The first build failed.** Workers Builds started build `d7be7348-298d-4afb-b2c4-9bebef54fa10` for the merge commit
   at 00:57:51 UTC. It failed at 00:59:54. Its check run gives no reason, and the build-log API refuses the
   verification session's Cloudflare token (error 12006, "Invalid token"), so **the cause was not established.**
2. **Production did not change.** The active deployment stayed `3836a791`, version `a1c0101c`: S2b's merge. Nothing
   was deployed from S3 at that point.
3. **Verification stopped there,** as the merge authorization requires for a material new integration failure, and the
   failure was reported to the product owner. This session changed nothing in Cloudflare.
4. **The product owner retried the build.** Build `37e37ecf-6a02-44fe-ba66-efc53de3e04b` started at 01:51:00 and
   succeeded at 01:52:41. Deployment `de95969c-fcc7-4ce5-89ba-1723d327cf9f` was created at 01:52:36 with version
   `9edbbca7-b638-4bdc-959a-ff08868b42ab` at 100%. The check run's completion five seconds later ties the deployment
   to the merge commit.

S3 changes nothing in the public Composer (below), so the interval on `a1c0101c` served the same application.

**The public Composer, after the retry.**

| Check | Result |
|---|---|
| Active deployment | `de95969c`: version `9edbbca7`, 100% |
| Latest uploaded version | `9edbbca7`, the active one |
| `HOSTED_AI` | `"off"` on the active and the latest version |
| Hosted generation | `/api/models` offers only `scripted`; `POST /api/propose` is refused with 503 |
| What is served | Compared with a local default build of `34872aa`: 13 of the 15 assets production's page references are byte-identical. `main-app` and the page chunk have the same length, differing only in module ids, which Next.js derives from the absolute build path. None of the 73 literal markers taken from the default artifact check is in what production serves |
| Default artifact check | 30 files clean of 76 markers, locally and in CI |
| Production smoke and the P2b default-build check | 32 of 33 |
| Protocol baselines | `protocol-p0` passed on `main` |
| Failed browser requests | The analytics beacon (blocked by the verification container's proxy), `/favicon.ico` (404), and Composer's own probe of the optional local agent at `localhost:8787` (refused) |

- **The one smoke failure** is the clean-load test, on the accepted exceptions only: the beacon and the favicon 404.
- **The passing checks include** the default build's A2UI 0.9.1 default, with no version choice, and the
  experimental-isolation checks.

**The authority is not deployed.** Checked read-only through the Cloudflare API after the retry:
- The account's Workers are `af-site`, `dspack-studio`, `dspack-studio-composer` and `regular-superhero`. None is the
  authority, and no D1 database exists.
- The only Durable Object namespace is af-site's.
- No zone has a Worker route. The custom domains are unchanged, and none points to the authority.
- The Composer Worker's bindings are unchanged: `AI`, `ASSETS`, `BETA_OPERATOR_LOG`, `HOSTED_AI` and
  `PROPOSE_RATE_LIMIT`.

**Carried forward, unchanged.** Every deployment requirement in section 18 stands, with every earlier S2b and S3
prerequisite and accepted limitation. Readiness remains advice at the request, not a reservation. S3 is not reopened.
