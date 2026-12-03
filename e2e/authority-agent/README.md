# The independent agent (S3)

A client of the Composer authority that uses only its public contracts: the read-only MCP endpoint
(`POST /agent/v1/mcp`, MCP 2026-07-28, stateless HTTP) and the HTTP agent routes (`/agent/v1/...`). It is given a URL
and one synthetic, scoped credential per project, in a file. It knows the two task ids it can perform
(`reserve-hotel`, `convert-estimate`). Everything else comes from discovery and from the authority's answers:
exact references, steps, tools and the session to open.

| File | What it is |
| --- | --- |
| `agent.mjs` | The agent: discovery over MCP and HTTP, sessions, surfaces (JSON and AG-UI), tools, relaying actions, reconciliation and completeness. It writes a sanitized transcript and `result.json` |
| `renderer/page.js`, `renderer/index.html` | The renderer: the upstream A2UI `MessageProcessor` and `Catalog` (`@a2ui/web_core`), `A2uiSurface` (`@a2ui/react`), the catalog the authority serves, and minimal adapters written here as plain semantic HTML |
| `build.mjs` | Bundles the renderer with esbuild from the packages this repository already pins (no install of its own) |
| `check-imports.mjs` | The boundary: what each file imports, and what the bundle was built from (esbuild's record). Exits 1 on any Composer import |

## The boundary

The agent imports nothing of Composer: no composer-core, no browser discovery, no task fixtures or planner, no
authority internals, registries or action helpers, and no Composer renderer, adapter, catalog builder or style.

- **Allowed:** Node built-ins, Playwright (to drive a browser), esbuild (to bundle), React and the upstream
  `@a2ui/web_core` and `@a2ui/react`.
- **How it is checked:** `check-imports.mjs`, run on every authority test run
  (`apps/authority/test/s3-interop.test.ts`), with negative controls.
- **No privileged access:** the browser holds no credential and never talks to the authority, and the consequential
  tools are never called by this client.

## A journey

For each A2UI version, task and delivery (JSON, or one AG-UI run per request):

1. Open the session exactly as `check_task` says.
2. Request each step's surface for its exact reference, and render it.
3. Fill each declared input into the field bound to it, by its visible label.
4. Press the control that sends the declared action, by its visible label.
5. Relay the one action message the upstream renderer emitted, unaltered.
6. Call the task's agent tools.

The agent finds each field and control through the A2UI messages it received: the field bound to `/input/<name>`, and
the control whose event is the action. It then acts in the rendered page by visible label.

At the confirmation:

- **The rendering is checked against independent expectations.** The agent derives them from the authority's own
  answers (the held stay, or the estimate and the project it entered):
  - each material label is paired, visibly, with exactly its value;
  - the dialog names what it confirms;
  - the dialog has two buttons: the confirm label and the cancel label;
  - pressing the confirm label emits exactly the consequential action for the confirmed entity.
- **Negative controls:** four deliberately wrong renderings must each be caught. Values are moved to the wrong labels,
  a value is changed, a detail is hidden, or the buttons' labels are swapped. A tampered copy of the confirmation (another
  entity) must be refused by the authority.
- **Then the real confirmation:**
  1. Relay it, unaltered.
  2. Reconcile the commitment until it is settled. Every confirmed parameter the adapter reports must be the confirmed one.
  3. Read completeness over MCP and HTTP, and require the two to agree.

No consent is claimed. The checks are of this renderer's output against the authority's answers. S2b's evidence about
Composer's own renderer is not carried over, and the confirmation-contract registry is unchanged.

## Running it

The operator is `apps/authority/test/s3-interop.test.ts`. It does three things:

- starts the authority in the local Worker runtime;
- sets up two synthetic projects through the authority's own lifecycle: upload, validate, approve and publish, by a
  person with those roles;
- issues one credential per project and runs this agent as a separate process.

```bash
cd apps/authority && S3_INTEROP=1 npx vitest run test/s3-interop.test.ts
```

Set `S3_INTEROP_OUT=<dir>` to keep the transcripts and result. Set `AGENT_CHROMIUM=<path>` to use a browser other than
the one Playwright installed (here: `/opt/pw-browsers/chromium`).
