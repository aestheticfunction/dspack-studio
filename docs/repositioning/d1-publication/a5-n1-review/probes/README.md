# Probes used in the N1 review

## Written for this review

`n1-probe.test.ts` is a unit probe with tests R1–R6. It drives the real `SimulationLifecycle` with real operations;
only the delivery of their results is held. Its preamble (fixture, `gateOps`, `opened`, `view`, `settle`, `drawn`) is
lines 8–172 of `../../a5-corrections-review/probes/cr-lifecycle-probe.test.ts`, copied with `afterAll` imported and a
resolve counter added.

To run it, copy it to `apps/composer/experimental/workspace/`, then from `apps/composer` run:

    npx vitest run experimental/workspace/n1-probe.test.ts

Remove it again before counting the Composer units.

## Reused unchanged

These come from the preserved reviews.

From `../../a5-corrections-review/probes/`:

- `cr-gate.ts` and `cr-async.spec.ts`: CRB, CRB2, CR1, CR2, CR3, CR4 and CRD.
- `cr-checks.spec.ts`: CK-O1.
- `playwright.cr.config.ts`: port 3397; projects `cr-0.9.1` and `cr-1.0`.
- `playwright.cr-cand.config.ts`: used for the candidate's own L1–L14 and J1–J7.

From `../../a5-review/probes/`: `a5r-common.ts`, `a5r-functional.spec.ts` and `a5r-focus.spec.ts`.

The configs go at the worktree root and the specs in `e2e/`. Each worktree was built with:

    pnpm install --frozen-lockfile
    pnpm --filter @dspack-studio/contracts build:catalogs
    pnpm --filter composer build:experimental

The revised worktree was also built with `build` and `build:local`.

Example runs:

    CR_SPEC=cr-async.spec.ts  CR_OUT=<dir> CR_OUT_DIR=out-experimental npx playwright test -c playwright.cr.config.ts -g "CRB"
    CR_SPEC=cr-checks.spec.ts CR_OUT=<dir> CR_OUT_DIR=out-experimental npx playwright test -c playwright.cr.config.ts -g "CK-O1"
    CR_OUT_DIR=out-experimental npx playwright test -c playwright.cr-cand.config.ts e2e/composer-a5-lifecycle.spec.ts e2e/composer-a5-agents.spec.ts

For the browser failing-first run, the candidate's `e2e/composer-a5-lifecycle.spec.ts` and `e2e/a5-gate.ts` from
`4c1f2d9` were copied into the `f89ab9e` worktree. That run used `CR_PORT=3399` and `-g "L13|L14"`.

CRB and CRB2 are observing probes: they record states and do not assert the N1 defect. The verdict comes from their
records (`afterShowRefused`/`afterShowFailed`, `afterOlderEvaluation`, `afterDelivered`, `since.adds`, `since.frames`,
`since.said`).

Not used: `cr-shots.spec.ts` SH1. Its assertion that `sim-unavailable` is gone after the release encodes the old N1
behaviour.
