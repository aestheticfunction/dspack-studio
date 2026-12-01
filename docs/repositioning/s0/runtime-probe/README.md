# S0 runtime probe: does the governed pipeline run in a Cloudflare Worker?

**Status:** a throwaway local measurement, 2026-11-30, made for the [S0 plan](../README.md). Nothing was deployed, provisioned or sent to Cloudflare. No product code changed: the probe ran on a copy of `f223ac8` in a scratch directory, with the local Worker runtime (`workerd`, through `miniflare`), and no account.

## The question

The accepted recommendation says the composer-core pipeline "runs server-side unchanged". The repository says the opposite in four places (`wrangler.jsonc`, `next.config.mjs`, `worker/propose.mjs`, `lib/crypto-shim.mjs`): Workers forbid `new Function`, which Ajv uses to compile validators, so "the pipeline cannot and does not run here".

Both are partly right. Since compatibility date 2025-06-01, Workers allow `eval()` and `new Function` **during startup only** ([compatibility flags](https://developers.cloudflare.com/workers/configuration/compatibility-flags/), `allow_eval_during_startup`). The probe measures what that leaves.

## What ran

`entry.ts` is a Worker that builds a governor for A2UI 0.9.1 and 1.0 from the packaged Astryx contract and profile, then runs `recheck` on all six packaged compositions at both versions (12 checks, 38 scenarios). It imports composer-core's source as it is, with `lintSurface` from dspack-gen 0.5.0 and dspack-emit 0.9.0, the versions the lockfile pins. `run.mjs` runs one bundle in `workerd`. The same bundle run in Node 22 is the baseline.

| Mode | Where the governors are built | Change to composer-core | Result in `workerd` | Identical to Node |
|---|---|---|---|---|
| `request` | Inside the request | None | Fails: `EvalError: Code generation from strings disallowed for this context` | 0 of 12 |
| `startup` | At module scope | None | Governors build, but every check is refused at `gates`: the per-component validators compile on first use, which is inside a request | 0 of 12 |
| `startup-par` | At module scope, both before the first `await` | None | Same refusal | 0 of 12 |
| `startup-eager` | At module scope | One line: compile every catalog component's validator when the governor is created ([`governance.eager.patch`](governance.eager.patch)) | All 12 checks pass | **12 of 12** |
| `startup-par-eager` | At module scope, both before the first `await` | The same line | All 12 checks pass | **12 of 12** |

"Identical" compares, for every check: whether it passed, each scenario's outcome, match and refusing stage, and all eight pins (contract, profile, toolchain, interaction and composition hashes, composition, version and A2UI version). [`results.json`](results.json) holds the comparison and the pins.

## What it establishes

1. **Unchanged, the pipeline does not run in a Worker.** Not at request time, and not when only the governor is built at startup.
2. **With one behaviour-preserving change it runs, and gives the same verdicts and the same hashes as Node.** The change moves when validators are compiled, not what they are.
3. **Nothing a request carries can be compiled into code.** Code generation is refused once startup ends. A definition a client submits is validated by validators compiled from the server's own bundled contract, or not at all.
4. **`crypto.subtle.timingSafeEqual`, `crypto.subtle.digest`, `crypto.randomUUID` and top-level `await` are available** in the runtime.

## What it does not establish

- **Startup cost in production.** Building both governors took 370 to 510 ms of wall-clock time here, on four shared cores. Cloudflare's limit is 1 second of startup time. One bundled contract fits with little room; a second contract may not. Local `workerd` does not enforce the limit, so this must be measured again before any deployment.
  - **Correction (S1a).** Those times were measured with `Date.now()` inside the Worker, and the Worker's clock does not advance while a module starts, only across awaits on I/O. They are not startup time. S1a measured startup from outside the runtime: [s1a/README.md](../../s1a/README.md#startup).
- **Anything about Durable Objects, D1, Access or the host.** The probe exercises the governed pipeline only (`createGovernor`, `loadCompositions`, `recheck`, `instantiate`).
- **The AG-UI packages.** `agui-bridge` was not loaded in `workerd`.
- **The newest runtime.** The registry served `workerd` 1.20260730.1, which accepts compatibility dates up to 2026-07-30. The repository's Workers use 2026-08-08.

## Reproducing it

From a copy of the repository at `f223ac8`:

```bash
pnpm install --frozen-lockfile --ignore-scripts --filter "@dspack-studio/composer-core..."
```

```bash
git apply docs/repositioning/s0/runtime-probe/governance.eager.patch
```

Copy `entry.ts` to `packages/composer-core/probe/entry.ts`. In an empty directory, install `miniflare` and `esbuild`, copy `run.mjs` there, and bundle one mode (the probe ran `request`, `startup`, `startup-par`, `startup-eager` and `startup-par-eager`):

```bash
npx esbuild <copy>/packages/composer-core/probe/entry.ts --bundle --format=esm --platform=neutral --main-fields=module,main --conditions=import,worker,browser "--external:node:*" --define:MODE='"startup-eager"' --outfile=dist/startup-eager.mjs
```

```bash
node run.mjs startup-eager
```

`miniflare` is used directly, not through Wrangler, so nothing is reported to Cloudflare.
