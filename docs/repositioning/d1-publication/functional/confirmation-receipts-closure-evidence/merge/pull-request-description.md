Removing an example from a draft, or a step from an outline, acted on one press and could not be taken back; a second press at the same place removed the next one. This pull request gives those two removals a receipt in place, with **Put back**, under the recovery contract of `CONFIRMATION-SAFETY.md`, section 7 (CS-2). It extends the shared confirmation of #203 and #204. The authorization is `A6-DECISIONS.md`, section 46; the full record is `docs/repositioning/d1-publication/functional/CONFIRMATION-RECEIPTS.md`.

**Draft. CSA-3 is not accepted.** It waits for this one CI run, then for independent acceptance. **The production (default) build does not change**: everything here is in the experimental and local-only builds.

## What changes for a person

| | Now |
|---|---|
| **Remove** on an example in a draft | The example goes, and a receipt stands in its row: "Removed “…”.", with **Put back**. The receipt's words hold the place that was pressed; Put back is 36 px or more from it |
| **Remove** on a step of an outline | The same |
| Pressing again at the same place | Removes nothing more, and puts nothing back |
| **Put back** | At once, and once. The item returns whole, after its nearest earlier neighbour that is still there, else before its nearest later one, else last. Words hold Put back's place afterwards |
| Several removed | One receipt each, put back in any order; edits, additions and a new order in between stand |
| Something changed in between | Its id in use, or its state gone: **refused, saying why**, and nothing is changed. A data field or a chosen screen gone: it returns as it was, and the receipt says so first |
| How long | In memory only. Gone with a reload, another version, composition or project, an approval, a discard, or the outline's creation |
| "The checks need to run again." after a data field changes (CF-N1) | No longer said once the checks have run. Words only |

Putting back is an ordinary edit: it restores no check, approval or publication. The last example still cannot be removed. Nothing new is stored, and no stored format changes. No other removal has a receipt.

## Failing first, and now

At `main`'s experimental artifact, **every test of the new spec fails** (65 of 65): there is no receipt, and a second, third or sixth press removed two to five items. CF-N1's test fails there too. The unit tests are of new modules and were written with them; the spec was written after a first draft of the implementation, and run against `main` before it. That is narrower than the plan's "tests first", and the record's section 10 says so.

Here the spec passes, 65 tests at each A2UI version.

**One fault was found late, by a sweep and not by the suite.** After the spec had passed at five sizes and both versions, a sweep at 360 × 640 found that in the outline the receipt left the pressed place, and later taps reached the next step's field (nothing was removed or changed by them). The browser's scroll anchoring was the cause; it is corrected in `6c474312`, 360 × 640 is now one of the suite's sizes, and a negative control takes the correction out. Everything below was run again on the corrected build unless it says otherwise.

## Checked locally

| | |
|---|---|
| The receipts' spec, A2UI 0.9.1 and 1.0 | 65 of 65 at each |
| The same with motion reduced, and with CI-like fonts | 65 of 65 each |
| Repeated presses, suite and sweeps | Remove: 1,012 sequences, 3,724 presses; Put back: 748 sequences, 2,752 presses. Each Remove took one item; each Put back returned it once |
| Section 7, row by row | Every row driven in the page but three: "the outline replaced" and "the state renamed" by unit test only, and "the id is in use all the same" by unit test and in the page against a negative control only (holding the id keeps the page from reaching it) |
| Negative controls | Eight, each the source with one protection taken out and built. **Six make their tests fail**, the late correction among them. **Two do not**: no test in the page tells a removal by id in the step of the press from one applied a moment later (so that protection stands by construction only), and the second guard for "another project opened" is shown by unit test only |
| CSA-1's and CSA-2's specs; the specs around the two lists | 273 of 273; 431 of 431. **Both on the build before the last correction**; after it, the two existing specs that press these Remove controls or use the outline: 53 of 53 |
| Unit suite, type check | 2,502 of 2,502; passes |
| Builds | Default, experimental and local-only built from the commit; every guard passes. **The default artifact differs from `main`'s in build identifiers only** (27 of 30 files byte-identical). The artifact the tests ran against equals the commit's but for build identifiers |
| Stored formats | A draft is byte for byte what it was after removals and returns; no new storage key; a created journey's steps hold what they held |
| Workflows, thresholds, dependencies, existing tests | Unchanged. `playwright.composer-experimental.config.ts` gains the spec's name in its two lists |

Not run locally: the other experimental specs, the surrounding specs at A2UI 1.0, and the hosted, agent, local-runner and real-agent suites. The complete suites and the performance thresholds are this CI run's.

Record: `docs/repositioning/d1-publication/functional/CONFIRMATION-RECEIPTS.md` (plan in sections 1 to 8, results in 9 to 19); evidence in `confirmation-receipts-evidence/`, with a checksum manifest. From a clean extract of this head, 89 of the 90 manifests under `docs/` verify in full; the one that does not is the one CSA-2's closure recorded (`a6-2-evidence/main-ci-failure`, 27 of 28). The closure's records and the review evidence are merged in unchanged.

Production was read by GET before this pull request: deployment `e26020f2` serves `a09b9a5d` at 100%, as before. The branch's pushes made ordinary preview uploads, which are not deployed.

## Known limits

- **No page test shows an example's receipt in the local-only artifact**: the spec's setup does not reach a draft there, with or without its runner. Its build, guard and module comparison stand for it; the outline's tests pass on it.
- Chromium on Linux, with emulated touch, sizes and pinch. Real devices, other browsers and screen readers are A8's.
- Section 6's matrix of counts, gaps and holds is sampled, not crossed in full; the record's section 17 says which combinations were made.
- A person who scrolls or pans between two presses can bring another control to the place pressed (accepted before, CC-RL-1 and SD-RL-2).
- Two findings at `main`, not corrected here: an example's State field does not keep a choice (RR-N1); axe's target-size rule reports controls of the outline at 320 px at some scroll positions (RR-N2).
- SD-N3 and SD-N4 stay unconfirmed A8 observations. CSA-4 stays deferred until after Pilot A.

Nothing is merged, deployed or activated by this pull request.

---
_Generated by [Claude Code](https://claude.ai/code)_
