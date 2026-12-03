# The final S2b reviewer's probes: provenance

These files are evidence from the final independent diff-only review of the S2b confirmation contract ([REVIEW.md](REVIEW.md)). That review checked the exact head `59af64f607bac086a018e69d302b9cacdf220811` ([aestheticfunction/dspack-studio#160](https://github.com/aestheticfunction/dspack-studio/pull/160)) and accepted it.

They are not part of any test suite and no CI runs them. Each `*.probe.test.ts` except `zz-render4` was written to run from `apps/authority/review4/` of that head, using the PR's own test helpers and the follow-up reviewer's `apps/authority/probes/variants.ts`. `zz-render4` ran from `apps/composer/app/`. Running them again needs the tree at `59af64f`, where those helpers are.

| File | What it probes | Runtime |
|---|---|---|
| `r1-variants.probe.test.ts` | The six variants, governed, approved and published as before, then sent to a confirmation, in 0.9.1 and 1.0. The additional negatives: an unreviewed v6 with identical content, a reworded v3 in another project, a changed action declaration, an extra `selection`, an undeclared key, a session without a task, a client-supplied hash. The reviewed journeys, and the emitted surfaces written to the scratch directory | Worker runtime |
| `r2-registry.probe.test.ts` | The registry as data: each pinned hash against the server's own hash, eleven near misses, the frozen list. Acceptance against a withdrawn contract, a changed one, another entry, and a doctored stored copy with a consistent digest | Node core |
| `r3-lines.probe.test.ts` | Which enforcement line stops a variant, and what the rebuild from the server's values changes (seven input shapes). Run on the reviewed source and under the mutants | Worker runtime |
| `b4-mutations.py` | Nine focused mutants (ZA to ZI) of the contract's matching, binding, data checks and rebuild, each restored after its run | Python driver |
| `zz-render4.probe.test.ts` | The reviewer's own emitted confirmations rendered through Composer's Astryx registry with `renderToStaticMarkup` | composer (Node) |
| `text4.cjs` | Reads the rendered HTML's visible text in Chromium through Playwright | Node |

## How the files were recovered

The reviewer's files lived only in that session's scratch directory, which this session cannot reach. They were rebuilt from the review session's transcript, which is still accessible:

- **Session:** `session_013DBMAe1e45qadxQ3KRpA62`.
- **Review turn:** began at 2026-12-03 19:11:08 UTC with the request and ended at 19:21:58 with the report.

How each file was rebuilt:

- **Heredoc files.** Each is the exact body of the quoted heredoc (`cat > file <<'EOF'`) that created it. None was written twice. Creation times (UTC):

  | Time | File |
  |---|---|
  | 19:13:49 | `r1-variants` |
  | 19:14:30 | `r2-registry` |
  | 19:18:15 | `r3-lines` |
  | 19:18:42 | `b4-mutations.py` |

- **One later edit.** At **19:15:05**, a string replacement on `r1-variants`, under the reviewer's own assertion that each old text is present. It was applied as originally written:
  1. the refusal expectation for a misleading variant reads `(misleading ?? honest)` instead of `honest`;
  2. `"extraUnknownKey"` is removed from the list of negatives expected to be refused `contract`. The engine refuses that case earlier, as `data`, which is what the report records.
- **Derived files.** Two files were made at 19:17:24 by `sed` from the follow-up reviewer's files, which this repository keeps in [../follow-up/probes/](../follow-up/probes/). Rebuilding them here applied the same `sed` expressions to those committed files:
  - `zz-render4` is `zz-render.probe.test.ts` with one line changed: the emitted file is read as an object and its `messages` taken (`(JSON.parse(…) as any).messages`). The reviewer deleted it after the run.
  - `text4.cjs` is `render-text.cjs` (named `text.cjs` there) with its screenshot line removed.
- **Not probe edits.** The other commands that changed `src/` files did so temporarily, as mutation controls, and restored them (`b4-mutations.py`, and `r3-lines` run under its mutants). The renderer reproduction ran the committed renderer evidence in the scratch worktree and restored it. They are evidence of the controls, not edits to the probes.

Nothing else was added, removed or corrected.

| File | SHA-256 |
|---|---|
| `b4-mutations.py` | `31390e9a732275fb0b8d1cb71280c7a797eb3f6e4fd19d495f401e7165641bb9` |
| `r1-variants.probe.test.ts` | `bea0167c7f67fba1a6c664a584fdb864c63531dbbd2c686a3e60c479b7ccfa89` |
| `r2-registry.probe.test.ts` | `144fb8ce8684125278005e4b738523bdb7ff47967c2c56f8dd14ab6b7a777367` |
| `r3-lines.probe.test.ts` | `1741d92062e203bef2bd795ef5c7536bcf785d7dde4b5beea584fa564209275f` |
| `text4.cjs` | `7bcdf7759495fe57f0f621bec9ca0cb816569571d015e56ae8a974d5996f29b2` |
| `zz-render4.probe.test.ts` | `c85db35c145787c8dda234f4fac5e9933c0fe75622895ccb2564670e834d81df` |

[evidence.txt](evidence.txt) holds the outputs of the review's evidence commands, in order, as the transcript recorded them, with only ANSI colour codes removed. Six commands that only read files already in this repository at `59af64f` are left out; its header names them.

## The renderer screenshots

At 19:17:13 the reviewer reproduced the committed renderer evidence ([../confirmation-contract/render/](../confirmation-contract/render/)) in the scratch worktree. `results.json` regenerated byte-identically (`cmp` succeeded). The reviewer kept copies of the screenshots and viewed two at 19:17:15. Those two images are in the transcript and are byte-identical to the committed ones, so they are not copied again:

| Screenshot the reviewer viewed | SHA-256 | Committed file |
|---|---|---|
| `render4/shots/hotel-results-3-1.0.png` | `49c06cda1667d9c45bcfe985aacf464ece57f3678d09fb17932e218239f0cc48` | [../confirmation-contract/render/shots/hotel-results-3-1.0.png](../confirmation-contract/render/shots/hotel-results-3-1.0.png) |
| `render4/shots/conversion-review-2-0.9.1.png` | `9105065f77ced937249926a83e5f153d5b0d5c1f306115b793fcc494e4b6aae3` | [../confirmation-contract/render/shots/conversion-review-2-0.9.1.png](../confirmation-contract/render/shots/conversion-review-2-0.9.1.png) |

## What could not be recovered

These existed only in the review session's scratch directory. The transcript does not contain them in full:

- **Full logs.** `r1.log`, `r1v.log`, `b4-mutations.log` and `render-run.log`. Only their filtered outputs are in `evidence.txt` (19:14:55, 19:15:11, 19:21:10 and 19:17:07).
- **The reviewer's own emitted surfaces and rendered HTML** in `render4/`. The visible text Chromium returned for them is in `evidence.txt` at 19:17:24.
- **The other screenshots** the reproduction regenerated. They were not viewed, and the regenerated `results.json` was identical to the committed one.

None of this is reconstructed or substituted.
