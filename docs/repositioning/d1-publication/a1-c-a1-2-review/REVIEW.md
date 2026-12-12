# A1, C-A1-2: final targeted independent acceptance

| | |
|---|---|
| Repository | `aestheticfunction/dspack-studio` |
| Pull request | #186 (draft, open, mergeable) |
| Exact head | `7daa49f13fa144d0d30c0926401324055c601793` |
| Base | `e3160cfba05e0be3b3447b697389dc8dcfeed7ca` (`main`) |
| Exact-head CI | run 48892419001: success, first attempt |
| Previous targeted review | `25a7917`, of `0256a79`: ACCEPT WITH CONDITIONS, one condition, C-A1-2 |
| Scope | Only what changed since `0256a79`: four commits, nine files outside `docs/` |

## Verdict: ACCEPT

C-A1-2 is closed. I found no defect. A designer who can see the screen is now told, in view, that the save
succeeded and that the source record was not kept, in all three builds, at Keep and after "Check what was saved".

Six refinements follow in section 4. None is a condition.

## 1. The eleven points

"Lost" below means the stored entry has no source record. I produced it two ways: with the real agent of `e3160cf`,
which drops the record itself, and by removing the record from the request on its way to the real agent of `7daa49f`.
Both gave the same results everywhere.

| # | Point | Result | Evidence |
|---|---|---|---|
| 1 | Default build: the warning is fully visible beside the save confirmation | **Yes.** It is on the turn's own "Saved as" line, which takes focus. Whole sentence, wholly inside the window, nothing drawn over it, no control under it, at 1440×900 (772–790 px), 1280×720, 390×844 (680–734 px) and 320×568. The line says nothing of failure | `p14-default-asis-agent-e3160cf.txt`, `p14-default-drop-agent-7daa49f-sizes.txt`; screens 01–03 |
| 2 | Experimental and local-only: complete, persistent, dismissible, distinct from the toast | **Yes**, identically in both builds. The toast says only "Kept “…”…". The warning is a separate bordered notice under the application bar with the whole sentence and its own Dismiss. Eight seconds later the toast is gone and the warning is unchanged. Dismiss works by pointer and by keyboard (visible focus ring, 68×32 px) | `p15-exp-*.txt`, `p15-local-*.txt`; screens 06–09, 12 |
| 3 | It does not obscure controls, steal focus or vanish when another confirmation arrives | **Yes.** No control lies under its box at any size. Focus after Keep goes where it goes without the warning (the screen's title). It stays through a later successful save and its toast, through Compositions, Design system, Settings and Projects, and beside a failure notice. A second draft's Keep control stays pressable | `p15-exp-drop-agent-7daa49f-persist-check.txt`, `p18-exp-warning-with-keep-bar-and-failure.txt`; screen 14 |
| 4 | A later lost save warns again | **Yes.** Default: each lost save has the sentence on its own line. Experimental: after Dismiss, the next lost save raises it again; a further one without dismissing leaves exactly one warning | `p14-default-drop-agent-7daa49f-second-check.txt`, persist steps 5–7 |
| 5 | A compatible agent gives no warning | **Yes**, in all three builds at every size, and after "Check what was saved". The record is on disk | `p14-default-asis-agent-7daa49f.txt`, `p15-exp-asis-agent-7daa49f.txt`, `p15-local-asis-agent-7daa49f.txt`; screens 05, 11 |
| 6 | "Check what was saved" reports the save and the loss | **Yes.** Default: the notice reads "Checked: accepting 'ex.chat-1' was saved. Screen saved, but …", and the turn's line gains the sentence, takes focus and is in view (772–790 px). Experimental and local-only: the toast "Checked: … was saved." and the standing warning, which outlasts it | `p14-default-drop-agent-7daa49f-check.txt`, `p15-*` check parts; screens 04, 10 |
| 7 | Reconciliation, conflicts, identity and duplicates unchanged | **Yes.** I re-ran my fourteen settlement cases of the previous review against the new default build. The output differs from `0256a79` in exactly the intended lines: the turn's line gains the sentence, and the "Checked" notice gains it. Refusals, "Not saved", the retry that writes one entry, and the unrelated-entry case are word for word the same. Same result for the five cases with the real `e3160cf` agent. `apps/agent` is untouched | `p11-connected-agent-7daa49f.txt`, `p11-connected-agent-e3160cf.txt` |
| 8 | The new tests exercise visibility and persistence | **Yes**, with the limits in section 2 | `new-tests-at-7daa49f.txt`, `new-tests-at-0256a79-failing-first.txt` |
| 9 | The new CI step keeps artifact and runner isolation | **Yes.** It builds nothing; it serves the two existing artifacts as static files beside the repository agent, after the isolation check has run. No configuration that deploys names `out-local`. Runner markers are in the local-only artifact only | `ci-step-isolation.txt`, `artifact-compare.txt` |
| 10 | The multiline regression test covers N-1 | **Yes.** Its two assertions hold with the shared walk and fail with the code each adapter held at `14af99f` ("… (refined) (refined)"), which is exactly the difference I reported | `p17-n1.txt`, `n1-unit-test-at-head.txt` |
| 11 | The preserved review is intact | **Yes.** The PR's copy is my 42 files unchanged plus one provenance note; all 41 hashes verify. The three earlier preserved reviews are unchanged since `0256a79` | `preserved-review.txt` |

The owner accepted about 105 px of extra phone chrome. I measured 105 px at 390×844, 50 px at desktop widths, 68 px
at 640×512 and 124 px at 320×568.

## 2. Tests: what is simulated and what is real

**Failing first, reproduced.** I ran the head's fifteen new browser tests against my own builds, with the real
current agent.

| Build under test | Result |
|---|---|
| `7daa49f` default, experimental, local-only | 15 passed |
| `0256a79` default, experimental, local-only | 12 failed, 3 passed |

The three that pass at `0256a79` are the compatible-agent controls, as the record says.

**What the assertions are worth.**

- **Visibility** is asserted with the whole element inside the window (`toBeInViewport`, ratio 1), plus a check that
  its box covers no control. That is a real geometric check. It does not detect something drawn over the element; my
  probes checked that separately.
- **Persistence** is asserted by waiting 7.5 seconds, past the toast's life, and requiring the warning still shown.
- **At `0256a79` the tests fail because the elements do not exist**, not on the in-window assertion itself. My own
  measurements, not the failing-first run, are the evidence that the positions are right.

**Simulated in CI.** Every new test removes the record from the request on its way to the real current agent. No
pre-A1 agent runs in CI. The test file says so.

**Real older agent, outside CI.**

| Source | Cases with the real agent of `e3160cf` |
|---|---|
| The PR's own probe (`a1-evidence/c-a1-2/`) | Default and experimental at 1440×900 and 390×844 |
| This review | Default at four sizes and the delayed check; experimental at four sizes, persistence and the delayed check; local-only at four sizes and the delayed check; five settlement cases |

The PR's figures and mine agree to the pixel (772–790, 680–734, 69–119, 108–213). The simulation is faithful: with
the real older agent and with the simulated one, every output of mine is the same.

**Integrity.** Nine test titles added, none removed, no line removed from an existing test file, no skip or retry
added.

## 3. Boundaries

| Check | Result |
|---|---|
| CI on the exact head | Success. composer-core 1,019 (was 1,018); agent-mode suite 90 (was 85); the new step 10 passed; experimental 810 and every other count unchanged |
| Files changed outside `docs/` | Nine: the workflow, four Composer source files, two test files, one unit test, one test configuration |
| Agent, contracts, compositions, authority, runner, lockfile, package manifests | Unchanged |
| `COMPOSITIONS_RUNTIME_VERSION` | `r1a-3` at both heads |
| Default artifact | +551 bytes in one chunk since `0256a79` (+4,530 since `main`). It carries the sentence and the turn-line marker, not the standing notice. Clean of all 98 experimental markers |
| Experimental and local-only artifacts | +1,093 bytes each, in two chunks |
| Runner markers | All four in the local-only artifact; none in the other two. The PR's own check passes on my builds |

## 4. Refinements, none a condition

1. **The toast overlaps the warning's lower edge on wide windows.** From about 900 px wide, while the toast is up,
   it lies over the bottom 17 px of the warning's box and, from 960 px, over 8 px of Dismiss. The sentence stays
   fully legible, and Dismiss can still be pressed because the toast does not take the pointer. Screen 13.
2. **Focus after Dismiss falls to the page body**, by keyboard and by pointer. From where focus lands after Keep,
   Dismiss is 11 to 21 Tab presses away.
3. **The standing warning does not name the screen.** After several saves a designer cannot tell which one lost its
   record. It is also gone after a reload, and nothing on the kept screen then says its record is absent. The
   default build does not have this gap, because the sentence is on the turn's own line.
4. **Very small windows.** At 320×568 the warning is four lines, and 285 of 568 px sit above the artboard while it
   shows. With a failure notice as well, 399 of 844 px at 390×844.
5. **Short windows that scroll.** At 640×512 and 320×568 the Keep bar follows the artboard in the page, as accepted
   in V6. The warning pushes it down by its own height, and it is above the window once the designer has scrolled
   to the Keep bar, like every notice there.
6. **Screen readers.** The standing warning is a polite status region that arrives together with its words. Whether
   it is announced is not something I could test. Add one step to the VoiceOver script. The default build is not
   affected, because focus moves to the line that carries the sentence.

N-2 to N-5 and the accepted marker ambiguity are unchanged and were not reopened.

## 5. Limits and slips

- Chromium on Linux only; touch emulated; no screen reader.
- Every draft was a scripted replay. No model was called.
- I did not rerun the full suites; exact-head CI covers them.
- My five-point check for something drawn over the warning cannot see the toast, which ignores the pointer. I found
  the overlap in a screenshot and then measured it by rectangles (`p16-*`).
- In `p15-exp-asis-agent-e3160cf.txt`, step 2 is labelled "a second save whose record was kept". With the real older
  agent that save lost its record too; the "on disk" line shows it. The labelled case is in the run with the
  current agent.
- In the two `p11` outputs, a turn's line ends in a stray "S". It is the first letter of the added sentence, cut by
  my probe's length limit.
- The first run of the delayed-check case did not print positions. I added them and ran it again; both outputs are
  kept.
- In `p18`, the Keep bar at 390×844 reads "inside the window: false" with its lower edge at the window's edge. The
  Keep control itself was at 790–834 px and a pointer at its centre met it.

## 6. Evidence

All under this folder. `evidence/SHA256SUMS` lists every file but itself.

| File | What it shows |
|---|---|
| `out/ci-48892419001-extract.txt` | Counts from the exact-head CI log |
| `out/p14-default-*.txt` | Default build: where the warning is at four sizes; a second save; the delayed check; current and real older agent |
| `out/p15-exp-*.txt`, `out/p15-local-*.txt` | Experimental and local-only builds: toast, standing warning, persistence, Dismiss, the delayed check; current and real older agent |
| `out/p16-exp-toast-over-warning*.txt` | The toast against the warning and Dismiss, nine window widths |
| `out/p18-exp-warning-with-keep-bar-and-failure.txt` | The warning beside a second draft's Keep bar and beside a failure notice |
| `out/p11-connected-agent-7daa49f.txt`, `out/p11-connected-agent-e3160cf.txt` | Settlement cases at the new head; compare with the same files of the previous review |
| `out/new-tests-at-7daa49f.txt`, `out/new-tests-at-0256a79-failing-first.txt` | The head's fifteen new tests against both heads' builds |
| `out/p17-n1.txt`, `out/n1-unit-test-at-head.txt` | The N-1 test against the shared walk and the old adapters |
| `out/boundaries-static.txt`, `out/ci-step-isolation.txt`, `out/artifact-compare.txt` | Changed paths, test integrity, the new CI step, artifacts and markers |
| `out/preserved-review.txt` | The PR's copy of the previous review, and its hashes |
| `scripts/*.txt` | Every probe, the shared helper, the static server and the build script |
| `screens/01`–`14` | Default, experimental and local-only builds with the real older agent and the current one |

Builds were made from the exact head in this container (`scripts/build.sh.txt`); the `0256a79` builds are those of
the previous review. Nothing in the repository was changed, and the temporary test configuration was removed.
