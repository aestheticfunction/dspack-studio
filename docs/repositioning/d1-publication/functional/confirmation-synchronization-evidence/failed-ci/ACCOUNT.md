# CI run 51883693694, attempt 1, at 6cae3e87: failed, preserved, not repeated

**One test failed, at A2UI 0.9.1. 1,836 passed and 5 were skipped.** Everything the correction was for passed: `IS-RL-6 E3`, `IS-RL-6 M3` and the new `Q8`, at both A2UI versions.

| | |
|---|---|
| Test | `e2e/composer-confirmations.spec.ts:289`, "Q4 Discard a draft 390x844 Space 1 times" |
| Where | Line 329, its last check: "the focus is not lost". The focus was on nothing |
| Whose | CSA-1's own test, not an earlier one. It passed in run 51852296198 |
| What passed before that line | The draft was discarded, once, and only that draft |

## Shown

- After a discard, the application gives the focus to the next draft **two frames later** (`focusLater`, `discardDraft`: both the same as at `main`).
- So for a moment the focus is on nothing. Measured in all 48 runs of the corrected build and all 24 of `main`: 8 to 22 ms here at normal speed, up to about 0.5 s with the processor slowed 20 times.
- **It then always arrived**, on the next draft: 48 of 48, and 24 of 24 at `main`.
- The test reads the focus once and does not wait for it. It can therefore fail when it reads in that moment.

## Not shown

- **That this is what happened in CI.** CI kept no picture or trace of it. The unmodified test passed here 20 of 20 at rest, and 72 of 72 with its sister tests on an overloaded machine.

## What CI did not reach

The job stops at the first failing step: the local-only build, its isolation check, its suite, and the agent tests on both builds. They passed here on `d00030c5`, whose application is this head's.

## Files

`run.json`, `jobs.json`, `check-runs.json`, `annotations.json`, `test-job.log`: as GitHub gave them. `reproduction/`: the probe, its measurements, and the runs under load.
