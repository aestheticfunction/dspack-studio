# Inspector Interaction Safety, final extension: Restore approval…, the Playground's withdrawal, the version menu (IS-RL-7, IS-RL-8, IS-RL-6)

Evidence for [../INSPECTOR-SAFETY.md](../INSPECTOR-SAFETY.md), sections 29 onward. Every value in it is synthetic. Nothing here is
run by any suite. "Before" is the experimental artifact of `6a3ac10` (whose application code is `a336c93`'s); "the head" is the artifact of
`55e6d8c`, the last commit that changes application code. `9d269c5` and `ef61734` change a test and the tests' own helper after it. The evidence of the increment and of the
first extension, in `../inspector-safety-evidence/` and `../inspector-safety-withdrawal-evidence/`, is not edited.

| Directory | What |
|---|---|
| `baseline/` | Before any test: where every control that opens one of these confirmations can stand, and where the acting button then is, at 13 sizes (`routes-*`); `summary.txt`; the probe |
| `failing-first/` | The tests as committed in `3b45afc`, before the correction, both versions; `summary.txt` has the assertion each failed on |
| `passing/` | `first-form/`: the correction against `3b45afc`'s tests, with P1's one failure at 320 × 568 (section 34); `routes/`: the baseline's routes measured again; `strengthened/`: M1 as changed in `9d269c5`; `overflow.jsonl`; `pictures/`; `race/`: the four failures in CI and what reproduces them; `storage-state/`: the two failures in the repeats and their likely cause (section 37.1) |
| `controls/` | Each negative control's one change (`*.diff`) and its runs in both versions. `m3-…-again-*` are the runs with M1 as strengthened; without "again", the runs it was not caught in |
| `inventory/` | The remaining confirmations, measured: `inventory-*` and `project-*` (experimental build), `default` (default build), `local` (connected, local-only); `summary.txt`; the probes |
| `repeated/` | The whole spec as committed (145 tests), three times in each version; M3 twenty times |
| `review-walk/` | The independent review's own Q2, unedited, run from a copy outside the repository, in both versions; `summary.txt` sets it beside the previous head's |
| `regression/` | Every suite, complete |
| `isolation/` | The three artifacts of the head against those before, and the default against `main`'s; the builds and the deployment guards |
| `identity/` | Every checksum manifest verified from a clean extract |
| `production/` | Read-only production readings (GET only), before and after |
| `tools/` | The scripts used. They name this session's scratch directory, and earlier `tools/` for what is unchanged |

In `inventory/`, `project-0.9.1` measures a project's Remove… again at every scroll position: `inventory-0.9.1` pressed it only where the page opens,
where at 320 × 568 it cannot be pressed (that run's one failure), and `inventory-1.0` likewise.
