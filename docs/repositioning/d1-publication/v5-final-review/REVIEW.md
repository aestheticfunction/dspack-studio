# V5: targeted final acceptance review

| | |
|---|---|
| Pull request | #175, `claude/v5-build` |
| Head reviewed | `adca753de0c9f197a568829b78be27eb6926a6e6` |
| Base | `e2ef6c780fb163e3cb423c98b0ddb2956eb6f432` (`main` with #173, #174, #177 and #178) |
| CI | run 48170342875 on the exact head: success |
| Previous review | the independent review at `8b1623c` ([../v5-review/REVIEW.md](../v5-review/REVIEW.md)), conditions V1 to V4 |
| Date | 2026-12-09 |

## 1. Verdict

**ACCEPT** for `adca753`. V1, V2, V3 and V4 are closed. The integrated stylesheet, D4, F1 and dialog corrections
introduce no regression in the journey workspace. There is no remaining merge blocker.

What this review did not do, so nobody reads more into it: it is Chromium on Linux only, with no screen reader; it
did not repeat the whole experimental suite locally (CI ran it on the exact head); and it did not repeat the earlier
review's full sixteen-criterion pass.

## 2. Closure of V1 to V4

| | Status | Basis |
|---|---|---|
| V1 Navigation | **Closed** | Experimental Build shows no second navigation row: no `place-bar`, no Create / Surfaces / Preview / Flows links; the only navigation is Build, Compositions, Design system. Preview and the surface editor are reached from a closed "Technical details" under Build's list; each opens with a line saying it is an older page and a Back to Build link, with Build still marked current. Checked at 1440 and 390 px, no sideways scroll. The default build's navigation is the same on V5 and on `main`: Projects, Build, Preview, Surfaces, Flows, Catalog, Governance, Checks. |
| V2 Outlined journey | **Closed** | 80 of 80 checks: with and without a model, at five window sizes, from four starting states (starting points, a journey on stage, a kept screen with the stage scrolled, Walk through). New… → A journey, outlined always leaves the request box focused and wholly in view, and typing lands in it. |
| V3 Honest artboards | **Closed** | Native project, both A2UI versions: 14 examples are 7 native, 4 partly wireframe and 3 refused with a stated reason. No component id or event name is printed on any artboard. The Inspector offers 12 controls in all; all 12 are drawn, enabled, and move the walk on when pressed. Wireframe-only project: 11 screens labelled "Drawn as a wireframe", 0 controls offered, and the sentence says only Next moves on. A name ticked earlier is kept, said plainly, and offered with Remove; Remove clears the stored name and returns focus to the field's heading. The Tabs sketch shows its three titles and nothing else, and its markup is byte-identical at 0.9.1 and 1.0. |
| V4 Performance | **Closed** | See section 3. |

### Tabs fallback

It is honest and equivalent across protocols, and it is thin: the "Project workspace panels" artboard is a dashed box
with three titles and no panel content. That is the right behaviour until native Tabs exists, and native coverage is
separately scheduled. Not a merge condition.

## 3. V4 in detail

- **Method.** Twenty steps against twelve under a fixed 4× CPU slowdown, medians of 30 samples taken in alternation
  after 2 discarded rounds, with a 50 ms floor on the twelve-step Overview. This is the method the previous review
  recommended.
- **Hard gates kept.** Thumbnails mounted must equal the recorded numbers exactly (6 on the strip at both lengths; 12
  and 20 in Overview). Stage elements may grow by a quarter at most. Time is a second gate, not a replacement.
- **Limits are not a relaxation.** The old limit, 2.45 against a three-step journey, was not raised; it was retired
  with the method that made it unstable. The new limits are 1.35 (strip) and 2.1 (Overview). Linear growth for
  Overview would be 1.67, so 2.1 still fails anything worse than roughly linear-plus-a-quarter.
- **Calibration.** Twenty runs in two settings (one worker, and two workers sharing the machine): strip 0.87 to 1.23,
  Overview 1.24 to 1.53. All twenty passed, with identical counts.
- **Injected regressions.** All three were caught: every thumbnail mounting (by counts, 12 against 6; time alone would
  have missed it), a quadratic Overview (2.21 against 2.1), and a strip that grows with length (1.46 against 1.35).
- **CI readings.** Three CI runs on integrated heads gave strip 1.04, 1.02, 1.07 and Overview 1.30, 1.33, 1.42, with
  twelve-step Overview medians of 198, 154 and 155 ms and exact counts each time. My own run gave 0.97 and 1.34.
  All sit inside the calibration range.

Two things fall short of what I recommended and I do not hold either against the merge: the calibration was done in
the development container, not on the CI machine class, and there are three CI readings rather than ten. The CI
readings land in the middle of the calibrated range with wide margin, and the ask was not to spend CI runs on timing.
Carried to V6.0 as a watch item (section 7).

## 4. Integration: the corrected invitation dialog in Walk through

Identical at A2UI 0.9.1 and 1.0.

| Check | Result |
|---|---|
| Escape inside the dialog (from Role, Cancel, Send invitations, the email box) | Closes the dialog, focus returns to Invite people, still in Walk through on step 1. |
| Escape on the opener | With the dialog closed, or open and focus on the opener: leaves Walk through to Edit on the same step, focus on Edit. Predictable, and documented in V5.md 12.1. |
| Send invitations (click, Enter) | Step 2; focus on the step heading; "Step 2 of 3, Notification settings" announced. |
| Cancel (click, keyboard) | Does not advance; the note says "Preview only, not run. “Cancel” doesn't move this journey on." |
| Keyboard progression | Enter on the opener reopens with focus in the email box; Space on Restore defaults moves to step 3 with focus on the heading; Previous by keyboard does the same in reverse. |
| 390 px | Fits. |
| 320 px | Frame over by 1 px: becomes a labelled, focusable scroll region. Page sideways scroll 0. |
| 300 px | Frame over by 21 px: same; focused controls are shown whole; closing the dialog removes the region, reopening restores it. Page sideways scroll 0. |
| Inspector | Offers Send invitations only; says Cancel and Invite people open and close a dialog and so cannot move on. |

**Regression sweep.** Ten runs (five window sizes from 1440 to 320 px, both versions) through Overview, Storyboard,
Screen, the strip's End and Home, Walk through from first step to last, and Escape back to Edit: no sideways scroll,
no stage overflow, no empty artboard, no console or page error. The outlined buttons and dialog footer from #178 and
F1's frame render as accepted.

## 5. Test integrity

- **The four criterion-13 tests** and their helper are byte-identical to the versions at the previously reviewed head,
  and they pass.
- **Title inventory.** Against the reviewed head and `main`, one title is gone: the layer-order helper's old
  "does not count a value that changes on its own" test, superseded by `main`'s stricter L3/L4 tests. The rest are
  V1 renames whose assertions now check that the toolbar is absent and the older pages are reachable. No `.skip`,
  `.fixme` or `.only` was added.
- **`f24ccec`.** Both changes only add waits: one for focus to settle before pressing Home, one polling the frame's
  state. The second also asserts the expected state where it did not before. Nothing was weakened.
- **Layer-order allowance (`ce64a92`).** One selector, the closed examples list, in one test. The helper is `main`'s,
  unchanged. I tested what the allowance can hide with a temporary probe (six checks, all pass):
  - As shipped, naming the list changes nothing: same 879 elements, same 203 changes, nothing unsettled.
  - A cascade change on the named list itself is still counted.
  - With the list's height moving by itself, only the size properties are left out; a colour change on the same list
    and a change on a neighbouring element are both still counted.
  - Without the name, the same movement is refused.
  - With the name, movement of anything other than size or position is refused, and so is movement of any other
    element.

  One correction to my own probe: its first run failed on an expectation of mine (that padding would differ), not on
  the helper. Both runs are kept.
- **Default-artifact isolation** against `main` at `e2ef6c7`: 30 files each; 26 identical in content; the other four
  differ only in the build id, the runtime chunk's hash, one per-build token, and 13 bytes of minifier-chosen local
  names in the 3,587-byte runtime. The marker check is clean (30 files, 98 markers). V5's edits under `apps/composer/app`
  sit behind the experimental flag. The default suite passes on V5's default artifact (81).

## 6. Visual acceptance

I looked at the PR's new screens 21 to 24 and my own captures of the same states. They match. Older pages read as a
quiet footnote to Build, not a second navigation. The request box is plainly the focus after New…. Wireframe states
are labelled above the artboard and in the list. The walked dialog looks like the accepted #178 rendering inside
F1's frame, including at 320 px.

Nothing here reopens the design. The three focus modes behave as accepted.

## 7. Carried into V6.0

Already assigned there by the owner: the remaining legacy result presentation, persistent notices, the shared
thumbnail mechanism, no-model creation, long-journey reordering. F2 and native component coverage stay separately
scheduled. From this review, all ordinary refinements:

1. After Back to Build from an older page, focus falls to the document body. Return it to the link that opened the page.
2. Sketches still print a few raw property values ("caption", "3", "invitees"). They are not component ids, but they
   read as noise.
3. In Edit, a too-narrow artboard's scroll region is labelled "Screen canvas"; Walk through names the screen.
4. "Delete account" names both the opener and the confirming button; the Inspector cannot tell them apart in words.
5. The partly-wireframe Tabs thumbnail is nearly blank in the strip and Overview.
6. Budget: note each CI run's two ratios for the first ten merges and recalibrate only if they drift outside
   0.87 to 1.23 and 1.24 to 1.53.
7. On the last step of a walk, Next stays enabled and leads to the end screen; consider naming it for what it does.

## 8. Provenance

- Built from clean checkouts of `adca753` (default and experimental artifacts) and `e2ef6c7` (default artifact), with
  the repository's own build commands.
- Browser: the container's Chromium 158.0.8127.36 through Playwright, not the repository's pinned build. Probes ran
  against static servers of the built artifacts, agent-free, every `/api` request refused except the model list.
- Suites run here on the V5 artifacts: 113 focused experimental tests and 81 default tests, all passing.
  CI on the exact head: 109 (+4 skipped), 81, 82, 587 (+3 skipped) and 56 passing, no retries.
- No tracked file was changed in the reviewed tree. Probe scripts and the temporary spec were untracked and removed;
  copies are in `evidence/scripts/` as `.txt`.

| Evidence | File |
|---|---|
| CI totals and the budget line | `evidence/out/ci-48170342875-extract.txt`, `evidence/out/v5-runs.tsv` |
| V1 | `evidence/out/p01-v1-navigation.txt` |
| V2 | `evidence/out/p02-v2-new.txt` |
| V3 | `evidence/out/p03-v3-artboards.txt`, `p03e-sheet.txt`, `p06-ticked.txt` |
| Dialog integration | `evidence/out/p04-dialog-0.9.1.txt`, `p04-dialog-1.0.txt` |
| Regression sweep | `evidence/out/p05-sweep.txt` |
| Allowance probe | `evidence/out/allowance-probe.txt` (final), `allowance-probe-run1.txt` (first run), `evidence/scripts/allowance.spec.ts.txt` |
| Criterion-13 tests, title inventory | `evidence/out/c13-reviewed.txt`, `c13-head.txt`, `titles-gone.txt`, `titles-new.txt` |
| Default artifact | `evidence/out/default-artifact.txt`, `default-suite.txt` |
| Focused experimental suites | `evidence/out/exp-focused.txt` |
| Screens | `screens/` |
| Hashes | `evidence/SHA256SUMS` |

One probe note: the V1 script stopped at 1440 px after Back to Build because it toggled the disclosure closed and then
waited on a hidden link. The 390 px run completed both older pages, and the suite's own V1 tests pass.
