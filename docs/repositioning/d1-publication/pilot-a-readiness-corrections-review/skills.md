# Skill packs: revisions, and what was applied (independent review of the Pilot A readiness corrections)

Read as text on 28 December 2026, from shallow clones outside the repository. **Nothing was installed, and no script, hook or tool of any pack was run.** Where a pack's text and the owner's instruction differ, the instruction decided; those places are named below.

| Pack | Source | Revision read by this review | Committed | Against the candidate's record |
|---|---|---|---|---|
| gstack | `github.com/garrytan/gstack` | `0c2737435fd0c7635693b5de16dad79ef3ea3b15` (`VERSION` 1.116.0.0) | 2026-12-28T10:17:14Z | Newer than the candidate's `09b19ebe`. The one file read has the same SHA-256 in both |
| pstack | `github.com/cursor/plugins`, `pstack/` | `3f7f415a493a0d5d42c8a178469f0146e8e7f6a1` | 2026-12-24T08:11:33Z | The same |
| tstack | `github.com/t3dotgg/tstack` | `b4260d887cf22bd26617cdf86847138577d46414` | 2026-12-14T05:15:07Z | The same |

## Files, with their SHA-256

Read:

```
83b147a9d2cdde2717f7cca3e6ff96af557b4cc53fb813e947b3452e40ae4957  gstack/review/gate-integrity.md  (RH-1, RH-5, RH-10, RH-12 to RH-16, PL-1, PL-2 read in full; the rest by its headings)
3d6c482e341974cfcb8d19ebf66fb1d4274d8673af35e36d3c231a6aa9e03f25  pstack/skills/principle-prove-it-works/SKILL.md
42afc1a2c7176363b6410cfde06a9fd3e96f5022ba86bdb8de4838ad65c2442d  pstack/skills/principle-test-behavior-not-implementation/SKILL.md
47845d55b7fadc34205e7f58ed79188b14bd2110bf057cd48c65fd458d0cdb04  tstack/skills/full-stop/SKILL.md
```

Hashed to compare with the candidate's record, **not read and not applied**:

```
79afd7e67d8951203231f6f1ccfc7b4a1f30d8d6cdb68e92755c80012414dbeb  pstack/skills/principle-fix-root-causes/SKILL.md
4248d03e22365207d2e5f90c9542720f80a88a6b42fd542ef88dde3cf9f9223f  pstack/skills/blast-radius/SKILL.md
```

All six hashes equal the candidate's record (`pilot-a-readiness-corrections-evidence/skills.md`).

## What was applied, and where it shows

| Text | What it asks | How it was applied | Where |
|---|---|---|---|
| gstack `review/gate-integrity.md` (RH-1, RH-10, RH-13 to RH-16, PL-1, PL-2) | A gate is not weakened to get a pass: no test removed, skipped or focused, no value relaxed, no pragma added, no CI step made optional, no expectation rewritten to fit; an exit code is not evidence; a run of zero tests is not a pass | The candidate's diff outside `docs/` was read for each (17 files, +677 −24): one comment removed under `e2e/`, nothing skipped or focused, no retry or exclusion, no pragma, no `continue-on-error` and no commit that skips CI, timeouts only in the new tests' own waits. The one changed unit expectation was read against RH-10: it asserted the statement PA-3 corrects, and its replacement asserts more. Every result here is cited by the runner's own counts, and CI's totals were compared with `main`'s (2,304 against 2,268, the difference accounted for). RO-2's passing rerun is not counted as evidence about RO-2 | [REVIEW.md](REVIEW.md) sections 3, 4 and 7; [outputs/diff-scope.txt](outputs/diff-scope.txt); [ci/runs.txt](ci/runs.txt) |
| pstack `principle-prove-it-works` | Check the real thing and not a proxy; when a check fails, suspect how it was observed first; keep the check as a script | Both commits were built here and every claim about the page is from a built artifact served as files. The pointer evidence is from presses made by the X server, with the browser's own change event as the witness. CI's artifact was downloaded and its digest compared, not taken from the log. Four failures were first examined as faults of the probe, and were | [REVIEW.md](REVIEW.md) sections 2, 4 and 9; [probes/](probes/) |
| pstack `principle-test-behavior-not-implementation` | A test should fail when the behaviour is wrong, and for that reason; and survive a change of internals | Used to judge R8 and the new specs: each reads what a person can read back (the field, the stored draft, the checks' words). The two negative controls were rebuilt and rerun here to see each test fail at its own assertion, and the new specs were run against `main` to see them fail first | [REVIEW.md](REVIEW.md) sections 2 and 5; [outputs/](outputs/) |
| tstack `full-stop` | Its guardrails only: never merge; stop at the gate a person holds | Nothing was merged, deployed, rerun or pushed to the candidate's branch. The review ends at the owner's acceptance checkpoint | [REVIEW.md](REVIEW.md) section 10 |

## Where the owner's instruction decided, not a pack

- `full-stop` drives a change until its pull request is ready to merge, and reruns what fails. This review changes nothing, proposes no patch, and does not rerun CI.
- `gate-integrity` and `prove-it-works` would have a reviewer chase an intermittent failure until it is explained. RO-2 is the owner's to schedule: it is recorded, not investigated, and goes to A8.
- The stale-write limitations would be findings under any of the three. The owner accepted them for the supervised Pilot A; they are verified as documented and not reopened.
