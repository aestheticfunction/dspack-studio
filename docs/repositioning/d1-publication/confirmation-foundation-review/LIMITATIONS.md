# What this review did not verify

The review was bounded to three hours and used a little under half of them. What follows was not done, or was done in part. None of it is claimed in [REVIEW.md](REVIEW.md).

## The environment

| | |
|---|---|
| Browser | Chrome for Testing 159.0.8154.112 (Playwright's build 1243), the one installed here. The repository pins Playwright 1.61.1, which asks for build 1228; CI uses that one. The probes ran with the installed browser, named by path. A result that depends on the browser's build may differ in CI |
| Fonts | Two settings. "CI's fonts": only DejaVu Sans offered, which gives CI's 142 px for the canvas's control. It reproduces that width, not CI's machine. "This machine's fonts": Inter, 134.17 px |
| Wider text | Made with 1 px of letter spacing on every element, about an eighth wider. It stands in for a larger text setting or another font; it is not one |
| Input | Chromium's emulated touch and mouse, sent through its own input pipeline. No real device, no other browser, no screen reader, no real browser zoom. That is A8's |
| Machine | 4 cores, Node 22.24.0, pnpm 10.25.0. Runs were kept to four workers; timing on another machine differs |

## Not done

| | |
|---|---|
| The whole suite | Not repeated here, as instructed. CI's run 51899670043 is the evidence for it |
| `94e2ed7c` and `6cae3e87` | Not rebuilt. The first CI failure was verified from CI's own output and the correction's diff; the "before" numbers are the candidate's |
| CI's Q4 failure | Not reproduced unforced. Its cause remains inferred |
| The real `Q4` test against an application with its deferred focus removed | Not built. The negative control uses the assertion copied word for word, in a probe that disables the deferred focus in the page |
| CSA-AC2 and CSA-AC12, pinched pages | No independent probe. The candidate's `Q2` was run for two controls only. Its sweeps to 1.5 and 3 times were not rerun |
| CSA-AC4 | Only `Q5 (CSA-AC4)`. The exception the candidate records at 640×320 was not examined |
| CSA-AC8 | No independent probe |
| CSA-AC13 | By reading the diff, not by comparing storage after each act at `main` and here. Probe R reads the stored items before and after each act on the candidate only |
| The sticky bar test `I4` | Not rerun: the filter written for it matched nothing. CI ran it |
| Local-only at A2UI 1.0 | **Not verified.** The fixture that prepares approvals for 1.0 does not work against the local runner in the configuration written for this review; three tests failed in their setup, before the application was exercised ([outputs/probes/local-shared-10.SETUP-FAILED.log.txt](outputs/probes/local-shared-10.SETUP-FAILED.log.txt)). The repository's own local configuration runs 0.9.1 only |
| CFR-1 on the local-only build, and for an approval in a project | Not probed. `E3` for a project passes there |
| CFR-1 by mouse | Seen twice (280 px, CI's fonts, wider text, 1 px inside the left edge). Its mechanism was not traced separately |
| `main`'s behaviour under a deliberate scroll | This review's probe found no case on `main`; the candidate's found 27 of 280. Different points and distances. Not reconciled |
| Gaps below 60 ms, a slowed processor, held presses | Only gaps of 0 to 400 ms at normal speed. The candidate's sweeps were read, not rerun |
| Motion | The review's own probes ran with reduced motion, but for one run of probe D with motion on, which shows CFR-1 the same. The candidate's tests that were rerun used motion as most people have it |
| CF-N1, CF-N2 | Not re-examined in the browser |
| Sizes above 390 px wide | Only 844×390 in probe R. Desktop sizes rest on CI |

## Limits of the probes themselves

| | |
|---|---|
| Probe R, outside points | 229 of the outside points were not pressed, because another control stood within 18 px of the point and a press there would be that control's own. For Structure Remove no outside point was pressed at any size. The rule is cautious and leaves some real cases out |
| Probe R, void sequences | In the first runs, 10 inside sequences for a data field's Remove at 390×844 never reached the opener: it stood under the panel's tabs. The probe was corrected and the case rerun; the first runs are kept as they were |
| Probe R, after CFR-1 | Where the canvas route acted, the test stopped, so its keys and deliberate act were not exercised at 280×620 with CI's fonts |
| Probe G | Amended once during the review, so that an act in its second step no longer ends the run. The first version is kept ([probes/geometry.v1.spec.ts.txt](probes/geometry.v1.spec.ts.txt)), and both sets of outputs. On `main` its last step fails on a focus that `main` gives differently; its earlier steps complete |
| Counts | "4 of 72" and the like count the cases a probe tried, chosen to look for the fault. They are not a rate at which people would meet it |
