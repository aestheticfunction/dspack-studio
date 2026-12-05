# Provenance of this review

This folder is the independent designer-first browser review of D1.1a, preserved unedited. Every file here except
this one is byte-identical to the review commit.

| | |
|---|---|
| Review | [REVIEW.md](REVIEW.md), with its [screens/](screens/) and [evidence/](evidence/) |
| Reviewed head | `e56377cc3a73941ec97f1bc17d2113da18f9fe1a` (PR #163), base `8e86b83dabccb0880d22ec045b2cdca644f9149c` |
| CI on the reviewed head | Run [47388810854](https://github.com/aestheticfunction/dspack-studio/actions/runs/47388810854): `test` and `protocol-p0` succeeded |
| Review branch | `claude/af-composer-d1-critique-kt764z` |
| Review commit | `d5fff83e112b67056aa722ce804db694ff300173` (parent `8e86b83`; it adds only this folder) |
| Brought onto the D1.1a branch | `git checkout d5fff83 -- docs/repositioning/d1-publication/d11a-review`, then this file |
| Verdict | ACCEPT WITH CONDITIONS, accepted by the product owner |

The review was written in its own session by a different reviewer from the one who implemented D1.1a. It was not
edited here: its findings, figures and judgments stand as written. They describe the reviewed head, not the
corrected one.

## What the owner decided

- **Conditions.** C1 (Create draft reachable whenever a composition has no draft) and C2 (the canvas within 200 px
  at 1280 × 800 for every sample composition, in default and full font hinting) are corrected, with failing-first
  tests. No threshold was relaxed.
- **Copy refinements.** Minor refinements 1, 2, 3, 4 and 7 were authorized, with a desktop guide entry (6) only if
  it adds no toolbar row, keeps the keyboard targets and costs no canvas prominence.
- **Accepted deviations.** Eleven Tab stops on a narrow first visit, 362 px on a phone's first visit, 350 px with
  the longest status sentence, and 373 px with both. Each is a bounded, observed deviation, not a revised target.
- **Deferred.** Refinements 5, 8, 9, 10, 11 and 12, and the mixed text-and-data editing with its separate Apply,
  are recorded for later work. The five D1.1b requirements (section 12) are carried forward; D1.1b is not
  authorized.
- **Human evaluation.** The walkthrough is revised as section 13 recommends. No participant is recruited or
  contacted.

Where each item went is in the remediation record:
[../d11a/REMEDIATION.md](../d11a/REMEDIATION.md).
