# CSA-1: CI failure at the exact head, preserved

Run 51852296198, attempt 1, head `94e2ed7c799130585854d809f0dc7b21504870af`, pull request #203. **Not rerun. Nothing was pushed after it.**

| | |
|---|---|
| Failed | Job `test`, step 20, the experimental suite: 8 failed, 1,823 passed, 5 skipped |
| Passed before it | Unit tests, type checks, the exports, S3 interop, the default suites (109, 294 and 91). Job `protocol-p0` |
| **Never ran** | Steps 21 to 24: the local-only build, its isolation guard, its suite, and the agent with the experimental and local-only builds |
| The new spec, `composer-confirmations.spec.ts` | None of its tests is among the failures, at either A2UI version |

## The four tests, the same at both A2UI versions (`e2e/composer-inspector-safety.spec.ts`)

| Test | Expected | Found |
|---|---|---|
| IS-RL-6 E3, Sample, at 280x620, 280x653 and 300x580 | The canvas's Restore approval… and the acting button share no column | They share one, by 88 to 98 px, at some scroll positions |
| IS-RL-6 M3 at 360x640 | Withdraw's buttons stand the same however the question is opened | Opened from its own control, the acting button is 5 px narrower than by keyboard |

## Cause: this pull request, not chance

The same font is drawn slightly wider under CI's font settings. "Withdraw approval…" is 151 px there and 146 px on the machine that made this work. With other font settings here (`reproduction/few.conf`) the four fail with CI's numbers, and `main` passes all four (`cih-*`, `cim-*`); with the settings as installed they pass (`cil-*`).

- **E3:** the canvas's control is 142 px wide, not 134. The acting button beside it has 86 px, not 93, its words take more lines, and the question is 39 px taller. At some scroll positions another placement is then chosen, above or below (this last step is inferred, not traced).
- **M3:** the acting button is narrowed to stay 36 px clear of the wider control. From the keyboard nothing was pressed, so it is not narrowed.

`a1701f91` had corrected the same E3 tests by measurements on one machine only. That was too narrow a check.

## What it means for a person

Under these settings, at 280x620, 280x653, 300x580 and 360x640, 350 second taps on four of the routes acted 0 times; 301 further sequences at 280x653 and 300x580 had 0 faults. On the canvas the acting button is about 36 px below or above (35.9 measured at one size), so a tap does not reach it.
**What is lost** on screens of 300 px or less: before, no scrolling between two presses could bring the acting button under the finger there, because the two shared no column. Not measured: presses with a scroll between them.
