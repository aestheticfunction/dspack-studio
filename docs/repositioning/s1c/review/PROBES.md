# The S1c reviewer's probes: provenance

These files are evidence from the independent security review of S1c ([REVIEW.md](REVIEW.md)), which reviewed the exact head `8deafbfa01d280bec2715fcecaac763a10fbe23d` ([aestheticfunction/dspack-studio#158](https://github.com/aestheticfunction/dspack-studio/pull/158)). They are not part of the authority's test suite. Each was written to be copied into `apps/authority/probes/` and run there with `pnpm vitest run`. None runs in CI.

| File | What it probes | Tests |
|---|---|---|
| `c-routes.probe.test.ts` | AUTH-11 bindings, roles and lifecycle; unauthenticated answers; issuance limits; authentication against revocation; the directory's indexes; privacy canaries and isolation on the S1c routes | 9 |
| `c-core.probe.test.ts` | The object's core over Node's SQLite with a controlled clock: credential format and comparison, exact expiry and rotation boundaries, the commit-time checks with real interleaving, N4's bounded delivery and exhaustion | 9 |
| `c-toolchain.probe.test.ts` | Build identity (determinism, coverage, the tsconfig gap), the drain floor and bounds in code and schema, the barrier, non-active builds, a transition and a rollback | 5 |
| `c-extra.probe.test.ts` | An inactive project or tenant; the runtime settings hashed; a first sign-in bound by a build the active epoch does not name | 2 |

## How the files were recovered

The reviewer's files lived only in the review session's scratch container. They were rebuilt from that session's own transcript, which is still accessible. Ten shell commands in the transcript touch the probes:

| # | Command | Effect on the probes |
|---|---|---|
| 1 | Writes `c-routes` whole (a heredoc) and runs it | Creates `c-routes` |
| 2 | String replacements: four credential labels made valid slugs, and an "answer groups" print | Edits `c-routes` |
| 3 | String replacements in `c-routes`, then writes `c-core` whole | Removes the trailing-space bearer variant from `c-routes`, with the reviewer's own comment and a control assertion; creates `c-core` |
| 4 | String replacements | Edits `c-core`: removes one test, corrects three argument positions |
| 5 | Writes `c-toolchain` whole | Creates `c-toolchain` |
| 6 | Runs `c-toolchain` | None |
| 7 | String replacements | Edits `c-toolchain`: the stopping checks during the barrier, and their assertions |
| 8 | Writes `c-extra` whole | Creates `c-extra` |
| 9 | Seven mutation controls: temporarily changes `src/project.ts` and `scripts/bundle.mjs`, runs probes, restores both from copies | None |
| 10 | Runs all four probes | None |

The rebuild takes each heredoc exactly and applies each replacement in the transcript's order. Each replacement is a Python edit guarded by the reviewer's own assertion that the replaced text occurs exactly once, so a replacement that did not apply would have stopped the rebuild. Every one applied. Nothing was added, removed or corrected beyond what the transcript records.

The rebuilt files' SHA-256:

| File | SHA-256 |
|---|---|
| `c-core.probe.test.ts` | `96ac92dcf203f60f249391a5d1c4bb5ab2592b8b123bd9c6861f5eb3fc587090` |
| `c-extra.probe.test.ts` | `457ce2a33b36aaea0b230d80ac300a3527ed576ddb5f0fae595af748305fea2c` |
| `c-routes.probe.test.ts` | `d89f4c0e2f1d99d1b3d9c0d42eae049809ca921067486145fa7fd548f1010d31` |
| `c-toolchain.probe.test.ts` | `32b99aedfca082ca3d7e54b0984abc6ed6544a690ce2b74ad5a45d0d190e51ab` |

## The reviewer's recorded results

[probe-results.txt](probe-results.txt) holds the outputs of the review session's probe runs, as the transcript recorded them, in order, with only ANSI colour codes removed. Two features of the intermediate runs are kept as recorded:

- **The first run of `c-routes` (205349)** shows 18 unauthenticated variations with 2 distinct answers. The reviewer then found that one variation, a trailing space after the bearer value, is removed by HTTP before the Worker sees it, so it was the exact credential. Command 3 removes that variation and adds a control asserting it. The final run shows 17 variations and 1 answer, which is what REVIEW.md reports.
- **Run 205937** is the seven mutation controls (M1 to M7). Each fails its intended assertion, as REVIEW.md reports.

The final run (210047) is 25 tests in 4 files, all passing.

## Verification of the recovery

Rerun on 2026-12-01 at `8deafbf`, the reviewed head, by copying each file into `apps/authority/probes/`, running `pnpm vitest run probes/`, and then removing the files. Output: [rerun-results.txt](rerun-results.txt).

- **25 of 25 pass** (9, 9, 5 and 2), as in the review's final run.
- **Every recorded result reproduces:**
  - the 12 publication refusals;
  - the role table;
  - one unauthenticated answer across 17 variations;
  - the issuance limits;
  - the N4 attempt schedule (0, 1, 5, 21, 85, 341, 1,365 and 4,965 s, then exhausted at 8);
  - the 233 digest inputs (14, 25, 3, 188, artifact and lock);
  - the transition table;
  - the canary statuses;
  - the log keys.
- **The tsconfig gap reproduces:** `{"tsconfig":{"bundleBytesChanged":true,"identityChanged":false}}`.
- **One timing figure differs.** The real wait before an activation with a claimed later time was 333 ms here and 203 ms in the review. Both show the same thing: the schema compares the times the operator records, so the activation succeeds long before the drain.
- The working tree was clean afterwards.

The reviewer's seven mutation controls were not rerun. They change source files, and their results are kept as recorded.
