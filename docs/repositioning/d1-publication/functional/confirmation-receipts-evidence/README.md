# Recoverable Removals: evidence (CSA-3)

Evidence for [../CONFIRMATION-RECEIPTS.md](../CONFIRMATION-RECEIPTS.md). Every project here is disposable, made in a fresh browser profile, on a built artifact served as files on loopback. Nothing under `tools/` is run by any suite.

"main" is `efa45d91`. "here" is `6c474312`, the last commit that changes the application. "Before the last correction" is `263fb55d`, the application without that commit: what was run on it is kept, and named so. Unless a file says otherwise, the build is the **experimental artifact at A2UI 0.9.1**. Chromium, on Linux. The browser tests ran against the experimental artifact built from the working tree just before `6c474312` was made; [isolation/tested-artifact-is-this-commit.txt](isolation/tested-artifact-is-this-commit.txt) compares it with the one built from the commit.

| Directory | What |
|---|---|
| `baseline/` | The commits and trees the work starts on; every checksum manifest under `docs/` verified from a clean extract, of `main` and of the closure merged onto it; `main`'s three artifacts as built here |
| `production/` | Read-only production readings (GET only): at the start, and before the pull request |
| `failing-first/` | The receipts' spec against `main`'s experimental artifact: as it was first written (`first-spec-*`, 59 tests), before 360 × 640 joined its sizes (`spec-of-61-*`), and as it ended (`final-spec-*`, 65 tests). `*.jsonl` is what each case observed |
| `found/` | The first run of the spec against the first draft of this work, with the faults and the test mistakes it holds; **the sweep at further sizes that failed at 360 × 640**, before the last correction; RR-N1 and RR-N2, each read at `main` |
| `passing/` | The spec here: at both A2UI versions, with motion reduced, and with CI-like fonts. `tally.txt` sums what the cases observed. `before-the-last-correction/`: the same runs, and the sweeps that passed, on the application without `6c474312` |
| `sweeps/` | The repeated presses again with other counts, gaps and holds than the suite's, at further sizes, and with motion reduced and CI-like fonts together. `combinations.txt`: which of section 6's combinations were made in all; `numbers.txt`: the totals the record quotes |
| `controls/` | Each negative control: the one change, and the tests run against the artifact built with it; `table.md` and `summary.txt` sum them. `before-the-last-correction/`: the three that had run when the sweep's failure stopped them, control a as it was first aimed among them. `d-the-page-with-the-id-in-use.txt`: the page against control d. `f-…-every-R1-of-an-example.txt`: control f again, against more tests, none of which fails |
| `regression/` | CSA-1's and CSA-2's own specs and the specs of what surrounds the two lists, before the last correction; two of those again after it; the unit suite and the type check |
| `isolation/` | The three builds from the commit and their guards; each artifact against `main`'s (`*-first-run.txt`: the comparison before it was told how to know one new module); the tested artifact against the commit's; what the branch changes outside `docs/`; **the spec tried on the local-only artifact, without and with its runner, where the examples' tests cannot begin** |
| `skills/` | The practices read, their revisions, and what was applied |
| `tools/` | The wrapper, the scripts that ran, summed and collected, and the probes. The paths are this session's. A probe is copied to `e2e/` to run |

`SHA256SUMS` lists every file here but itself.
