# Skill packs: revisions, and what was actually applied

Shallow clones made for this review on 27 December 2026 into a scratch folder outside the repository, and **read as text only**. Nothing of any pack was installed or run: no script, hook, binary or telemetry. No pack file is copied here.

| Pack | Source | Revision read | Note |
|---|---|---|---|
| gstack | `github.com/garrytan/gstack` | `e5d29ccd21d36e8a71e18755bb15015ebf4d8794` (27 December 2026) | Newer than the candidate's `5e799b65`; `review/gate-integrity.md` has the same SHA-256 as the candidate recorded |
| pstack | `github.com/cursor/plugins`, `pstack/` | `3f7f415a493a0d5d42c8a178469f0146e8e7f6a1` (24 December 2026) | As the candidate's |
| tstack | `github.com/t3dotgg/tstack` | `b4260d887cf22bd26617cdf86847138577d46414` (13 December 2026) | As the candidate's |

| File | SHA-256 | Read | Applied in this review |
|---|---|---|---|
| gstack `review/gate-integrity.md` | `83b147a9d2cdde2717f7cca3e6ff96af557b4cc53fb813e947b3452e40ae4957` | Lines 1 to 45 (the three levels; RH-1 a test removed or disabled; RH-2 proof-class inflation) | Section 4 of the review: every hunk of the diagnostic commit `35803639` was read for a relaxed assertion, limit, wait, retry or skip, and a negative control was run to show that a run that presses nothing still fails. Throughout: each statement names its kind of evidence (measured here, read from a log, read from the candidate's record, not verified) |
| pstack `principle-prove-it-works/SKILL.md` | `3d6c482e341974cfcb8d19ebf66fb1d4274d8673af35e36d3c231a6aa9e03f25` | All (11 lines) | The reviewer's own builds of the candidate and of `main`, driven in a real browser with raw input; the default artifact compared byte for byte; production read by GET. Checks are scripts kept in `probes/` with their output in `outputs/` |
| pstack `blast-radius/SKILL.md` | `4248d03e22365207d2e5f90c9542720f80a88a6b42fd542ef88dde3cf9f9223f` | Hash taken; **not re-read in this session** | Not claimed as applied beyond its hash matching earlier reviews' |
| pstack `principle-test-behavior-not-implementation/SKILL.md` | `42afc1a2c7176363b6410cfde06a9fd3e96f5022ba86bdb8de4838ad65c2442d` | Hash taken; **not re-read in this session** | Not claimed |
| tstack `skills/takeover/SKILL.md` | `9f00a7c67bf82603af2e80f56e9ce63f1516a1b4339365b79cf786d9d9055465` | Hash taken; **not re-read in this session** | Not claimed |
| tstack `skills/full-stop/SKILL.md` | `47845d55b7fadc34205e7f58ed79188b14bd2110bf057cd48c65fd458d0cdb04` | Lines 1 to 12 | Only its guardrail: carry the work to the point where the owner decides, and never merge |

Where the packs and the owner's instruction disagree (the packs' review skills go on to fix, comment or open pull requests), the owner's instruction governs: nothing of the candidate was changed, nothing was posted on the pull request, and no CI was run.
