# L-2 evidence

The evidence for [../L-2.md](../L-2.md): in-flight reference authorization and resolution. Every file is listed in
[SHA256SUMS](SHA256SUMS) (`sha256sum -c SHA256SUMS` from this directory). Paths inside the outputs are this container's
(the repository at `/home/user/dspack-studio`, a scratch directory under `/tmp`); nothing in them is needed to read the
results. Every value in every test is synthetic. The Cloudflare account id is never printed.

| Directory | What it holds |
|---|---|
| [identity/](identity/) | At the start (L-2.md section 1): the baseline identities and preservation; every checksum manifest from a clean extract of `59ccf00` (47; 46 in full, the 47th the inherited `a6-2-evidence/main-ci-failure`). The scope at the code head `3edf4ea` and at the final code-and-test head `18e73b9`: what changed outside `docs/`, the exported declarations, the files unchanged by design |
| [production/](production/) | At the start, read-only: the Composer Worker's deployment and the authority's absence (no D1, no route, `/api/authority` 404) |
| [tools/](tools/) | `manifests.sh` (every manifest from a clean `git archive` extract), `cf.sh` and `authority.sh` (production, read-only), `unit-summary.py` and `browser-summary.py` (summaries of the vitest and Playwright JSON reports), `mutations.py` (L-2.md section 12) |
| [failing-first/](failing-first/) | The L-2 unit file against `59ccf00`'s code as first committed, after A1b's correction and after A4's tightening (48 failed, 24 passed each time, every failure on its intended assertion); the L-2 browser spec against the experimental artifact built from `59ccf00`'s code (8 failed, 4 passed; B2's 40 positions) |
| [passing/](passing/) | The L-2 unit file at the head (72 of 72) and the L-2 browser spec against the head's experimental artifact (12 of 12; B2's 64 positions) |
| [mutations/](mutations/) | The eleven mutations of the correction: the first run (M10 not caught) and the final run after A4's tightening (all caught) |
| [isolation/](isolation/) | `build-both.sh` (the default, experimental and local-only artifacts at `59ccf00` and at the head) and its output; `compare-artifacts.py` (A6.2's, copied) for each; `explain-chunks.py`, `webpack-runtime.py` and `discovery-chunk.py`, which account for every difference left in the experimental and local-only artifacts |
| [regression/](regression/) | The repository's `pnpm test` and `pnpm -r typecheck` at `3edf4ea`; the experimental suite at both A2UI versions, its first complete run at `3edf4ea` (4 failures, A5's L13 and L14), its second at `18e73b9` (1 failure, L-2.md section 13.2: the failure's page snapshot and worker 5's saved fixture state in `second-run-failure/`, and that test alone 40 times), and its third at `18e73b9` (1,089 passed, none failed); local-only, smoke and product, agent mode and the real agent at `18e73b9`; the Composer units at `59ccf00`; the Playwright wrappers used (with the `package.json` the generic one needs beside it) |
| [a5-lifecycle/](a5-lifecycle/) | A5's L13 and L14 (L-2.md section 13.1): the diagnostic spec and its configuration (not part of any suite) and its output at the head and at the base; the adapted L13 and L14 at the head and at the base; the adapted spec, whole, at the head |
| [negative-controls/](negative-controls/) | The two N1 controls (L-2.md section 13.1): `run-lifecycle-nc.sh` against the adapted browser tests in rebuilt artifacts, `run-lifecycle-nc-unit.py` against the lifecycle's unit tests; each restores `simulation-lifecycle.ts`, checked by SHA-256 |

Exact-head CI is in the pull request's description (L-2.md section 17).
