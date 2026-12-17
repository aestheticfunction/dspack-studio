# A6.3a review: negative controls

Two things: the inspection of the implementer's twelve controls, and this review's own bounded mutation campaign.

## 1. The implementer's twelve negative controls (inspected, and eight reproduced)

Read: `functional/a6-3a-evidence/negative-controls/negative-controls.py`, `summary.json`, `summary.txt` and
`NC1.json` to `NC12.json` at the candidate. **[read]**

- Each control makes one textual change that reverts one protection in `runtime.ts` or `authoring.ts`, runs the
  98-test unit file, and restores the file, checking its checksum.
- Every listed failure is an `AssertionError` on a test that names the protection; none is a compile or harness
  error: NC1 53, NC2 53, NC3 33, NC4 1, NC5 1, NC6 4, NC7 1, NC8 2, NC9 5, NC10 1, NC11 1, NC12 1.
- Eight of them coincide with mutants of this review's campaign, which reproduced their counts independently
  **[run]**: NC1 (M1: 53), NC5 (M3: 1), NC6 (M4: 4), NC7 (M10: 1), NC8 (M5: 2), NC9 (M7: 5), NC10 (M11: 1),
  NC11 (M6: 1). NC3's risk was reproduced with a different change (M2: 34; M16: 33).
- What they do not control: the other direction of NC7 and NC10 (an entry this tab holds that the record has lost;
  finding F-1), the connected Send, the A2UI-version approval's late window, the own-project line of `originOf`
  (M8 below), the empty-project notice and the missing-adapter promotion.

## 2. The independent mutation campaign

[`probes/mutation-campaign.py`](../probes/mutation-campaign.py); results in
[`mutation-campaign.json`](mutation-campaign.json) and
[`mutation-campaign.results.txt`](mutation-campaign.results.txt); the exact tests for three borderline mutants in
[`mutation-detail.json`](mutation-detail.json) ([`probes/mutation-detail.py`](../probes/mutation-detail.py)). **[run]**

Method: one textual change to the candidate's source in this review's scratch worktree (never a branch); the text to
change must occur exactly once; the implementer's unit file (98 tests) and this review's unit probes A, B, C and E/F
(194 tests) are run; each failure is classified by its first line as an assertion, another error, or a file that did
not run; the file is restored from git and the worktree's tracked files are verified unchanged.

**Baseline (unmutated candidate):** implementer 98 of 98 pass; review probes 184 of 194 pass. The review's 10 failures
are its reproductions of L-3 (B7, the unavailable case: 4), F-1 (B8 S1 and S2: 4) and L-4 (B8 S3: 2). The "review"
column below is the raw number of failing review tests, so **10 means nothing new**.

**All 16 mutants applied; all 16 restored byte for byte; every failure in both suites is an assertion failure (0
compile or harness errors).**

| # | Risk targeted | The change | Implementer's suite: failed of 98 | Review probes: failed of 194 (baseline 10) |
|---|---|---|---|---|
| M1 | Fail-open unknown state | the gate returns nothing when the state is unknown | **53** (N17, N19, …) | 102 |
| M13 | Fail-open unknown state | storage that refuses the read counts as known | **11** | 23 |
| M2 | Stale loaded information | the gate answers from what the library loaded, never reading again | **34** | 80 |
| M16 | Stale loaded information | the loaded library does not remember its store | **33** | 76 |
| M12 | Stale loaded information | entries the record gained since load are not counted | **1** | 34 |
| M14 | Stale loaded information | the first approval gate reads this tab's copy only | **1** | 14 |
| M3 | Missing late approval check | the late gate before the versions write removed | **1** | 14 |
| M4 | Unsafe promotion write | promote replaces a record it could not read | **4** | 26 |
| M5 | Unsafe promotion write | a draft is made although its provenance could not be saved | **2** | 12 |
| M10 | Unsafe promotion write; loss of provenance | promote writes this tab's copy, not the stored record | **1** | 10: B6 newly fails (2); **B8 S1 newly passes (2)** |
| M6 | Unsafe discard sequencing | provenance removed although the draft could not be removed | **1** | 12 |
| M7 | Unsafe discard sequencing | discard replaces a record it could not read | **5** | 30 |
| M11 | Unsafe discard; loss of provenance | discard writes this tab's copy, not the stored record | **1** | 8: nothing newly fails; **B8 S2 newly passes (2)** |
| M8 | Incorrect packaged-origin exemption | the own-project line of `originOf` removed | **0: not detected** | 11: E5 newly fails |
| M9 | Incorrect packaged-origin exemption | the packaged Sample is blocked too | **1** | 12 |
| M15 | Enforcement lost in discovery | discovery passes no promotion blockers | **30** | 74 |

### Reading

- **The implementer's suite detects 15 of 16, each on an assertion that names the behaviour.** For the seven risks the
  brief names it has a working detector for each, with one gap:
- **M8 is not detected by the implementer's suite.** `originOf`'s first line makes every version of an own project
  this device's, whatever the origin map says. In real flows the loader marks every stored version and draft
  `device`, so the line is defence in depth and the mutant changes behaviour only for a library whose origin map
  lacks an entry; this review's E5 forges exactly that. A one-line unit test would close the gap. Not material.
- **M10 and M11 are the evidence for F-1's correction.** Reverting the candidate's writers to "write this tab's copy"
  makes this review's F-1 reproductions pass (B8 S1 under M10, B8 S2 under M11) while the "kept what another tab
  added" tests fail. Neither rule alone holds both directions: the stored list alone loses what this tab holds
  (the candidate), this tab's copy alone loses what another tab added (the checkpoint). The correction is the union
  of the two, which is what the gate already computes.
- **This review's probes do not newly detect M11**: B6 discards after a promotion in the same tab, and that promotion
  had just refreshed the session's list. The implementer's NC10 test detects it. Recorded as a weakness of probe B6,
  not of the candidate.
- No mutant exists for F-2, F-3, F-4 or F-5 because the protections are absent; the reproductions are probes K, V1,
  U4 and F5/V4.

This campaign is bounded and claims no mutation score.
