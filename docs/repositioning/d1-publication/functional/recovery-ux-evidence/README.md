# Recovery UX evidence

The evidence for [../RECOVERY-UX.md](../RECOVERY-UX.md): the final A6.3b review's R-1, an unexpected exception during
Finish restoring or Remove what was copied, presented by the F-3 pattern. Every file is listed in
[SHA256SUMS](SHA256SUMS) (`sha256sum -c SHA256SUMS` from this directory). Paths inside the outputs are this container's
(the repository at `/home/user/dspack-studio`, a scratch directory under `/tmp`); nothing in them is needed to read the
results. Every value in every test is synthetic. The Cloudflare account id is never printed.

| Directory | What it holds |
|---|---|
| [identity/](identity/) | At the start (RECOVERY-UX.md section 1): the baseline identities and the closure records' preservation; every checksum manifest from a clean extract of `4e6d683` (52; 51 in full, the 52nd the inherited `a6-2-evidence/main-ci-failure`). The scope at the code head `1663f13`: what changed outside `docs/`, the blobs of the two changed product files, the files unchanged by design. Every manifest again from a clean extract of `85616ec` (53; 52 in full, the 53rd the inherited one) |
| [production/](production/) | Read-only, at the start and at the end: the Composer Worker's deployments, recent versions and the deployed version's bindings (`HOSTED_AI` off) |
| [tools/](tools/) | `manifests.sh` (every manifest from a clean `git archive` extract), `cf.sh` (production, read-only), `wrapper.config.ts` and its `package.json` (the local Playwright wrapper, section 15 E-1), `nc-browser.py` (the browser negative controls: one change to `projects-home.tsx`, the experimental artifact rebuilt, the spec run, the file restored and checked by SHA-256), `mutate-unit.py` (the two unit mutants of `restore.ts`, restored the same way) |
| [failing-first/](failing-first/) | Against `4e6d683`'s code: the unit file as committed (5 failed, 10 passed) and as corrected (E-3; the same 5); the browser spec against the experimental artifact built from `4e6d683` (16 failed, 8 passed) with each failing page's status line and alerts; F4 (4 of 4 failed); the artifact's identity; the diff of the two test corrections |
| [passing/](passing/) | At the head: the unit file (15 of 15); the spec (24 of 24), five times (120 of 120); F4 three times (12 of 12); the first run at the correction, before its commit, from the session's transcript (E-4, E-6) |
| [negative-controls/](negative-controls/) | NC-1 to NC-6 (and NC-6 with F4), each with its diff and every result; `summary.txt`; the unit mutants MU-1 and MU-2 |
| [isolation/](isolation/) | `build-both.sh` (the default, experimental and local-only artifacts at `4e6d683` and at the head) and its output; `compare-artifacts.py` (A6.2's, copied) for each; `explain-chunks.py`, `webpack-runtime.py` and `changed-chunks.py`, which account for every difference left in the experimental and local-only artifacts |
| [closure/](closure/) | The increment's formal closure (RECOVERY-UX.md section 20): the pre-merge checks, the merge `697aa66`, the review's preservation, both CI runs, production after the merge and after main CI, isolation at the merge, the automatic post-merge review; with its own README and `SHA256SUMS` |
| [regression/](regression/) | The Composer units at `4e6d683`; `pnpm test` and `pnpm -r typecheck` at the head; the complete experimental suite at both A2UI versions; local-only, smoke and product, agent mode and the real agent |

Exact-head CI is in the pull request's description (RECOVERY-UX.md section 17).
