# Targeted acceptance review: pull request #173, conditions L1 to L4

| | |
|---|---|
| Reviewed | #173 at `c610fff9813a4a6442472a1b8c9981f80aa2c948`, CI run 48051822375 |
| Against | the conditions L1 to L4 of the checkpoint review at `8b1623c` ([v5-review/REVIEW.md](../v5-review/REVIEW.md), section 2.4), where #173 was reviewed at `5b74274` |
| Scope | Focused: the comparison helper, its controls, the two specs that use it, and the workspace spec's wait. The stylesheet review and the full browser suites were not repeated |
| Verdict | **Accept.** L1 to L4 are closed. No blocker remains for #173. Three small refinements are recommended, none a condition |

Nothing was changed, merged or deployed. Every run below used untracked temporary files, since removed.

## 1. What changed since the reviewed head

`git diff 5b74274 c610fff` outside `docs/` and `e2e/` is empty: no production code, stylesheet, configuration, package, lockfile or workflow changed. In `e2e/` three files changed: `support/layer-order.ts`, `composer-layer-order.spec.ts` and `composer-layer-order-workspace.spec.ts`. The copy of the checkpoint review on #173's branch is identical to `8b1623c` apart from an added `PROVENANCE.md`.

CI run 48051822375 ran on the exact head and succeeded (`test`, `protocol-p0`; `production-hosted-ai-off` skipped as designed). Its Playwright runs report 63 passed on the smoke configuration, which holds the 13 layer-order tests, and 525 passed with 3 skipped on the experimental one. No test is reported as flaky, so none passed on a retry.

Because production is unchanged, the runs here reuse the artifacts built at `5b74274` for the checkpoint review. They ran on Chromium 158.0.8127.36, the browser installed in the review environment, not the build Playwright 1.61.1 pins. CI ran the pinned one.

## 2. Closure of L1 to L4

| | Condition | Status | Basis |
|---|---|---|---|
| L1 | The inserted sheet forces a restyle | **Closed** | The sheet is `@layer <order>;` and `* {}`. On the control page, which has no `@property` rule (0 counted), a bare `@layer` sheet leaves the padding at 7px and the same sheet with `* {}` gives 3px ([evidence/probes.txt](evidence/probes.txt), P6). The L1 control fails without the rule (mutation M1) |
| L2 | A canary proves emulation and restoration on every call | **Closed** | Three reads, each checked against what the page's own layer order predicts. Both sabotage controls throw with the right message. Every real-page comparison asserts the reads `utilities`, `reset`, `utilities` |
| L3 | Unsettled values are reported and restricted | **Closed** | A value counts only when the emulated read differs and the two shipped reads agree. What moved is returned with its three reads and what it excluded. The helper throws unless the element is named and only size or position moved. Every real-page comparison asserts `unsettled` is empty, and no real-page spec names a moving element |
| L4 | Positive and negative controls | **Closed** | A height that grows every frame is reported while the padding the cascade decides on the same element is still counted. Emulating the shipped order counts nothing, on the control page and on the real shadcn/ui Preview page. The controls run on a page with the canary |

## 3. The six points asked about

**Forced style recomputation.** Sound. Without `* {}` the canary itself reads "did not take effect", so the canary is a faithful witness that existing elements were restyled, not only that a sheet was inserted.

**Canary verification.** Sound. The pair is the first two layers the emulated order swaps, so the expectation follows from the page rather than from a constant. When the emulated order swaps nothing, all three reads must be the shipped winner. That case cannot show that the sheet took effect, which is inherent, and it is used only as the negative control.

**Unsettled properties.** Sound. One limit, which the helper reports rather than hides: a property that both moves on its own and is changed by the cascade is excluded, and listed in `excluded`. A named element may move in width and margins as well as height (P3 in the probes). Neither matters today because no real page is allowed any unsettled value.

**Positive and negative controls.** Sound. 13 of 13 passed here ([evidence/default-spec.txt](evidence/default-spec.txt)).

**The seven mutations.** Reproduced independently, on an untracked copy of the helper and spec rather than on the tracked file ([evidence/mutations.txt](evidence/mutations.txt), [evidence/mutate-copy.py](evidence/mutate-copy.py)). Each is caught by the controls the record names: M1 by six, M2 and M3 by one each, M4 by two, M5 and M6 by the moving-element control, M7 by the page-change control.

**Elements added or removed.** Sound, with one gap in its own control. The three reads cover one fixed list and the helper throws, naming what changed. Two probes of mine confirm it for removal alone (6 removed) and for one added and one removed per frame. A mutation of mine that disables only the "removed" half passes all eight of the pull request's controls, because the only page-change control adds elements. The code is right; its removal half is unguarded against regression.

## 4. The workspace spec's wait

**Correct.** Measured in 9 loads, at no throttle and at 4 and 8 times CPU throttle ([evidence/wait-probe.txt](evidence/wait-probe.txt)):

- When the application bar reports settled the picture can be absent (101 elements, no canvas). That is the race the page-change check found.
- `data-state="shown"` with three canvases is not enough on its own. In 3 of the 9 loads the three canvases existed and were empty at that moment (119 to 125 elements).
- The third condition, text in every canvas, is what makes the wait right. Each canvas's content mounts in a single step (114, 52 and 62 elements), so a canvas with text is a canvas fully drawn.
- After the wait the page held 353 elements every time, and no element was added or removed anywhere in the document for the next 3 to 6 seconds.

The workspace spec passed 3 of 3 runs quiet and 16 of 16 tests (4 repeats) with every CPU core busy ([evidence/workspace-quiet.txt](evidence/workspace-quiet.txt), [evidence/workspace-load.txt](evidence/workspace-load.txt)).

The wait depends on each of the three screens having text. A screen without any would time out, which is a loud failure and not a wrong result.

## 5. Recommended refinements (not conditions)

1. **A removal control.** One test that removes an element per frame and expects "page changed … removed". It closes the gap in section 3.
2. **Retries.** The smoke configuration retries once in CI, so a control that failed intermittently would pass on its second attempt. This run had none. The eight controls could be pinned to no retries.
3. **Build's first visit.** That test waits for the first starting-point picture only. It passed every run here and in the record, and the page-change check would fail it loudly if a later picture mounted during the comparison. Waiting for all of them would remove the possibility.

## 6. Carried forward, unchanged

F1 (the measured overflow on the shadcn/ui delete-project and order-detail examples at 390 px) and F2 remain as classified in the checkpoint review: separate from #173. The merge order (#173, then #174, then #175) stands.

**A correction to my own earlier evidence.** In the checkpoint review, `screens/layer-order/main-390-delete-project.jpg` and `173-390-delete-project.jpg` are byte-identical: both show the top of the page, so the pair does not picture the overflow it is cited for. The measurements (5 to 46 px and the others) were taken from the page, not the pictures, and stand.

## 7. Limits of this review

Chromium only, as before. In [evidence/probes.txt](evidence/probes.txt) two probes of mine, P4 and P5, are marked failed: their own check for leftovers matched `#lo-still`, the sheet `settle` leaves in place on purpose. Their recorded output shows what they were for: nothing of the comparison's own is left behind after a call or after a throw, a second call gives the same result, and the page's order is its own again. The helper still compares elements and not their `::before` and `::after` boxes, which the record states. The mutation and probe runs were made on copies, so they test the helper as committed at `c610fff` but not through the repository's own configuration files.
