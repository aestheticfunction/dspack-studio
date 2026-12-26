# CSA-1 independent acceptance review: the record

The independent acceptance review of CSA-1, the confirmation foundation (pull request 203, candidate `5ea3f9b159adc96f8cb0d70dcaa5f3eb7cced45d`, baseline `73948438710dce589c1d00f275f2b4b67181beb1`).

**Verdict: TARGETED REVISIONS REQUIRED**, for one finding, CFR-1. Read [REVIEW.md](REVIEW.md).

This record is kept apart from the candidate: it is on the review's own branch, cut from `main`, and holds no file of the pull request. The candidate was checked out in a scratch directory, never written to, and the probes were added there as untracked files only.

| | |
|---|---|
| [REVIEW.md](REVIEW.md) | The verdict, the criteria, the probes, the findings, the limitations adjudicated, isolation, and the recommended decision |
| [LIMITATIONS.md](LIMITATIONS.md) | What was not verified, and the limits of the probes |
| [skills/revisions.md](skills/revisions.md) | gstack, pstack and tstack: revisions, and what each was applied to |
| [probes/](probes/) | The probes as run: specs, the shared library, the two Playwright configurations, the runners, the font setting, and the scripts that tabulate |
| [outputs/probes/](outputs/probes/) | Every run: its log (`.log.txt`) and its observations as JSON lines (`.jsonl`) |
| [outputs/ci/](outputs/ci/) | The jobs and logs of the three CI runs, as GitHub served them during the review |
| [outputs/builds/](outputs/builds/) | Manifest verification for the candidate and for `main`; the default artifact's file hashes for both; the guards' output |
| [outputs/production/](outputs/production/) | Production read by GET: deployments and versions, and the public files against the recorded list |
| [SHA256SUMS](SHA256SUMS) | Every file here but itself |

## Reading the probe outputs

File names are `<probe>-<fonts>-<A2UI version>`. `cilike` is the font setting that reproduces CI's text width; `installed` is this machine's. `MAIN` marks a run against the artifact built from `main`. `091` and `10` are A2UI 0.9.1 and 1.0. `local-*` ran against the local-only artifact through the repository's local runner. `cand-*` are the candidate's own tests, a targeted few, run unedited.

| Probe | Spec | Outputs |
|---|---|---|
| R, repeated activation, keys, the deliberate act | `repeat.spec.ts` | `repeat-*`, `local-repeat-091`, `smoke-*` |
| G, the canvas question's geometry | `geometry.spec.ts` (first version: `geometry.v1.spec.ts.txt`) | `geo-*` (first version), `geo2-*` |
| D, M, T, the diagnosis of CFR-1 | `diag-rightout.spec.ts`, `diag-moves.spec.ts`, `diag-trace.spec.ts` | `rightout-*`, `diag-cilike-091`, `moves-*`, `trace-cilike` |
| F, focus after an act by key | `focus.spec.ts` | `focus-*` |
| V, F-7 from the version menu | `f7.spec.ts` | `f7-*` |
| A probe fault, diagnosed | `diag-field.spec.ts` | `diag-field` |

A log that ends `exit 1` is not by itself a fault of the run: probes R and G record an unintended act as a failed expectation, and that is CFR-1.

To run a probe again: build the three artifacts from the candidate, copy `probes/*.spec.ts` and `lib.ts` to `e2e/zz-review/` and the two configurations to the repository's root, and use `run.sh` or `run-local.sh`. The paths inside them are this review's scratch directory and need changing.
