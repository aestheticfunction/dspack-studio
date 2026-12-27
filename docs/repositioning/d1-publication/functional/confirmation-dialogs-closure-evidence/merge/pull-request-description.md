Pressing twice on **Approve**, **Remove**, **Discard draft** or **Publish** could do it. The dialog that asks opened in the middle of the window, and at some sizes its acting button came up under the finger. This pull request gives those dialogs the confirmation that CSA-1 gave the questions inside panels (#203). The authorization is `A6-DECISIONS.md`, section 43; the full record is `docs/repositioning/d1-publication/functional/CONFIRMATION-DIALOGS.md`.

**Draft. CSA-2 is not accepted.** CI passed at `35803639`; it now waits for the independent review. **The production (default) build does not change**: everything here is in the experimental and local-only builds.

## What changes for a person

| | Now |
|---|---|
| Approve, from the Checks tab, the bar or the phone's sheet | The acting button is 36 px or more from the place pressed, from the moment it appears. Where a pinched page has no room for that, it is outside what is seen, and words by the safe choice say where |
| Remove what was copied; Remove from list; Remove a project; Discard draft | The same |
| Connected, local-only: Approve for A2UI, Stop publishing, Publish to an agent group | The same. **Send, Restore and Withdraw are drawn by the same component, so they changed too.** Withdraw still needs its reason |
| A long dialog in a short window | Both buttons stay in view; the words scroll |
| After the act | The words of what was done hold the button's place, so taps that go on meet no control |
| Escape after a press on a question's own words (CF-N4) | It cancels the question alone. Before, on a phone, it closed the panel around it |

What each act does, when it is refused, and what it stores did not change. After each of the seven device acts, at both A2UI versions, the browser's storage is the same as at `main`. The connected acts send the same requests. Connected authority, publication and execution are untouched, and this gives Pilot A no connected execution.

## Failing first, and now

| | `main` | Here |
|---|---|---|
| CF-N4 | 28 of 28 fail | 28 of 28 pass |
| The dialogs, A2UI 0.9.1 | 69 of 114 fail | 114 of 114 pass |
| The dialogs, A2UI 1.0 | Not run | 114 of 114 pass, with CI's fonts |
| The connected dialogs | 10 of 28 fail | 28 of 28 pass |

At `main`, repeated taps approved, removed, discarded, and asked the local authority to publish and to stop a publication. Here, 4,650 sequences of repeated presses did none of these.

## Checked locally

- **The default artifact against `main`'s:** 27 of 30 files identical, the other three differ in build identifiers only. All three builds and their guards pass.
- **Existing tests:** the suites that open one of these dialogs pass but for two tests that failed once each on an overloaded machine; alone, both pass every time, here and at `main` (the record's section 14). CSA-1's own spec passes at both versions, and the local-only specs pass, 69 of 69, with CI's fonts too. No existing test's assertions, and no limit or threshold, were changed.
- **14 negative controls**, each taking one part of the correction away: all caught. Two were not at first, and the new spec was corrected for it.

## CI, and one failure that is not explained

| Run | Head | Result |
|---|---|---|
| [52037814039](https://github.com/aestheticfunction/dspack-studio/actions/runs/52037814039), attempt 1 | `74165177` | **Failed.** Experimental build: 2 failed, 2,131 passed, 5 skipped. The local-only and local-agent steps did not run |
| [52056601705](https://github.com/aestheticfunction/dspack-studio/actions/runs/52056601705), attempt 1 | `35803639` | **Passed.** Experimental build: 2,133 passed, 5 skipped. Local-only: 97 passed. Local agent: 10 passed |

- **What failed:** one of CSA-1's tests, at both A2UI versions: `Q2 Discard the outline 390x844 pinched to 3`, in `e2e/composer-confirmations.spec.ts`. It pressed none of its six places (`Expected: >= 6`, `Received: 0`). Nothing acted wrongly, but nothing was checked there either. The log did not say why each place was passed over.
- **What was done:** one commit, `35803639`, changes that test and its helper only. The test now says in the log why it does not press a place. No assertion, limit, wait, retry or skip changed, and no application code, build or workflow. The application is the same in both runs.
- **What is known:** in the second run it pressed all six places in every case, so the log holds no reason. It has not failed locally either, here or at `main`. **The cause is not known, and the second run does not show that it is gone.** It is kept for the reliability checkpoint, with CF-N3. If it comes back, lines that begin `Q2 not pressed:` in the CI log say what was found.

## Known limits

- Chromium on Linux with an emulated pinch. Real devices, other browsers and screen readers are A8's.
- Scrolling on purpose between two presses can bring the acting button under the finger (accepted before, CC-RL-1).
- Pressing on and on at **the safe choice** cancels, and later taps reach the page. On a phone they can reach **Finish restoring**, which then finishes the restore, as at `main`; or, new here, open the form to add a data field. Nothing is removed or approved by it.
- The connected dialogs were not measured pinched, with other letter widths or on a slowed processor.
- Two layout faults of Projects were found and left as they are at `main` (SD-N1, SD-N2).

The branch was made at `main` and also carries CSA-1's closure records (`6722ec15`, under `docs/` only), which were not on `main` yet.


---
_Generated by [Claude Code](https://claude.ai/code)_
