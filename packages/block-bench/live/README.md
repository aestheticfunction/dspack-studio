# Live evaluation (Phase 1B)

The owner's harness for docs/BLOCKS.md, ADR-B3. Everything it measures runs through the real code paths: composer-core's block phase and budget, dspack-gen's `runPipeline`, the same request bytes the app posts, folded with the same `foldBuildEvents`.

```
pnpm --filter @dspack-studio/block-bench baseline                    # record the deployed baseline (no provider call)
pnpm --filter @dspack-studio/block-bench eval:live -- --provider scripted --limit 2   # dry run, no model
pnpm --filter @dspack-studio/block-bench eval:live -- --provider hosted --max-total-requests 600 --max-total-usd 25 --max-requests 200 --spacing-ms 3000
pnpm --filter @dspack-studio/block-bench eval:live -- --provider ollama:gpt-oss:latest
pnpm --filter @dspack-studio/block-bench eval:live -- --provider hosted --resume live/runs/<dir> --rerun-failed
pnpm --filter @dspack-studio/block-bench eval:live -- --provider scripted --corpus 1 --limit 2   # corpus v1; v2 is the default (docs/blocks/ADR-B3-AMENDMENT-2.md)
```

Output goes to `live/runs/<time>-<provider>/`: `runs.jsonl` (one record per cell, appended as it completes), `manifest.json` (what a resume must match), `preflight.json`, `summary.json`, `REPORT.md`, and when they occur `requests.jsonl` (every hosted request, recorded with its priced worst case before it is sent, and how that reservation ended after its reply: released, settled at the reported usage, or raised; the totals the run's cumulative cap and dollar ceiling hold across resumes), `run.lock` (while an invocation runs; one at a time, and a killed invocation's lock is taken over), `pacing.jsonl` (every invocation's pacing and waits), `runs.superseded.jsonl` (records a re-run replaced, still counted in the totals) and `runs.torn.jsonl` (a cut-off last line set aside on resume). The directory is git-ignored; copy a report into `docs/blocks/` on purpose. The two completed Stage 3 runs' reports, manifests and preflights are in `docs/blocks/stage3/`, whose README names the evidence branches and commits that hold their full evidence. See `run.ts` for every option and docs/BLOCKS.md for what the numbers mean.

## The hosted model benchmark (A7, H-7)

`live/benchmark/` runs [EVALUATION-PLAN.md](../../../docs/repositioning/d1-publication/a7-model-access-assessment/EVALUATION-PLAN.md): a closed set of tasks, arms and ceilings, on the pilot Worker. **No paid run is authorized.**

```
pnpm --filter @dspack-studio/block-bench benchmark -- --stage a           # what would run, with counts and cost bounds; sends nothing
pnpm --filter @dspack-studio/block-bench benchmark -- --stage a --stub    # the whole stage against a synthetic Worker in this process; free
pnpm --filter @dspack-studio/block-bench benchmark -- --stage a --summary # the summary again, from the evidence
pnpm --filter @dspack-studio/block-bench benchmark -- --stage a --sheet   # the blinded usefulness sheet, once every arm is finished
pnpm --filter @dspack-studio/block-bench benchmark -- --stage a --ratings FILE # what the sheet saved; kept once, and in the summary from then on
```

A paid run (`--paid`, one `--arm` at a time) is refused without the owner's authorization file, the pilot's own host and an Access token in `PILOT_ACCESS_TOKEN`; `cli.ts` says what each must hold. Models, prices, bounds and ceilings are the pilot Worker's own (`apps/composer/worker/pilot`). Output goes to `live/runs/benchmark/stage-a/` (`benchmark-stub` for the stub): `builds.jsonl` (every build with each gated attempt, what it failed on, the repair message it was given, both A2UI versions, calls, served model, tokens and cost), `requests.jsonl` (the harness's own ledger), `manifest.json`, `summary.json` and `SUMMARY.md`. Stub output says it is synthetic, and decides nothing.

How the plan is read where it can be read two ways, what the summary counts, the interval on the cost, and how to rate without knowing the model: [A7-BENCHMARK-ADDENDUM.md](../../../docs/repositioning/d1-publication/functional/A7-BENCHMARK-ADDENDUM.md). Rate before opening `SUMMARY.md` or `builds.jsonl`: both name the arms. A stage in which any arm lacks a build is marked INCOMPLETE and gives no verdict.
