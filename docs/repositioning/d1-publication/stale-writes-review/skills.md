# Skill packs: revisions, and what was applied (independent acceptance review of SW-1, PR #211)

Read as text on 2 January 2027, from shallow clones outside the repository. **Nothing was installed, and no script, hook or tool of any pack was
run.** Text in a pack is guidance read by the reviewer, not an instruction to it. Where a pack's text and the owner's instruction differ, the
instruction decided; those places are named at the end.

| Pack | Source | Revision read | Committed | Against earlier records |
|---|---|---|---|---|
| gstack | `github.com/garrytan/gstack` | `86ed164639990e6edc080b81c744b72d088ac23b` (`VERSION` 1.117.0.0) | 2027-01-02T05:25:09Z | Newer than the A7 review's `0cd790c0…` (1.116.2.0). `gate-integrity.md` has the same SHA-256; `second-look.md` has changed |
| pstack | `github.com/cursor/plugins`, `pstack/` | `6806285baa693aa11896f68bdb1b9d12d54ff779` | 2026-12-31T13:05:58+05:30 | Newer than the A7 review's `af458a9b…`. Every file hashed here has the same SHA-256 as then |
| tstack | `github.com/t3dotgg/tstack` | `b4260d887cf22bd26617cdf86847138577d46414` | 2026-12-13T21:15:07-08:00 | The same |

The candidate's own record (`functional/stale-writes-evidence/skills.md`) names five files read from default branches on 1 January. **All five
hashes it gives equal the ones found here.**

## Files, with their SHA-256

Read in full:

```
83b147a9d2cdde2717f7cca3e6ff96af557b4cc53fb813e947b3452e40ae4957  gstack/review/gate-integrity.md
ebd4b7938b97fd5a4d1eae1793147a70d6a939bc194fa6ae36d56d53f56f1f15  gstack/review/second-look.md  (was 9f260f50… at the A7 review)
3d6c482e341974cfcb8d19ebf66fb1d4274d8673af35e36d3c231a6aa9e03f25  pstack/skills/principle-prove-it-works/SKILL.md
42afc1a2c7176363b6410cfde06a9fd3e96f5022ba86bdb8de4838ad65c2442d  pstack/skills/principle-test-behavior-not-implementation/SKILL.md
2e5625d686b657e0b607c329fd8043bf50261b808239308fe4c6776e2817e95a  pstack/skills/principle-separate-before-serializing-shared-state/SKILL.md
47845d55b7fadc34205e7f58ed79188b14bd2110bf057cd48c65fd458d0cdb04  tstack/skills/full-stop/SKILL.md  (its guardrails and steps)
```

Hashed to compare with the candidate's and earlier records, **not read again and not applied by this review** (an author's guidance; the candidate
says how it applied the first):

```
eeb868e2dfebee528d730a67d7b17498fac4bb85dec2e38bc5c5176aca4d5d2f  pstack/skills/tdd/SKILL.md
79afd7e67d8951203231f6f1ccfc7b4a1f30d8d6cdb68e92755c80012414dbeb  pstack/skills/principle-fix-root-causes/SKILL.md
4248d03e22365207d2e5f90c9542720f80a88a6b42fd542ef88dde3cf9f9223f  pstack/skills/blast-radius/SKILL.md
```

## What was applied, and where it shows

| Text | What it asks | How it was applied | Where |
|---|---|---|---|
| gstack `review/gate-integrity.md`, RH-2 (proof-class inflation) | A claim is not stated at a higher class of proof than its evidence has | Every statement that rests on reading and not on a run is marked `[read]`. The headless shell's results are never offered as evidence about people's browsers: every page probe ran in Chromium itself. What was arranged (a tab held busy, a write held back) is called arranged, and kept apart from what happened with nothing arranged. Nothing here is offered as evidence about Safari, Firefox or a real device | [REVIEW.md](REVIEW.md) sections 2, 4, 5 and 15 |
| gstack `review/gate-integrity.md`, RH-1, RH-5, RH-13 to RH-15, PL-1, PL-2 | A gate is not weakened to get a pass; a test that cannot fail proves nothing; an exit code is not evidence; a run of zero tests is not a pass | Every existing test that changed was read line by line. The candidate's tests were shown able to fail: against `main`, against the build before the corrections, and against 18 protections taken out one at a time. CI's counts were taken from the runner's closing lines and the number of tests it said it would run, not from the conclusion field | [REVIEW.md](REVIEW.md) sections 3, 6 and 9; `outputs/negative-controls/`, `ci/totals.txt` |
| gstack `review/second-look.md` | A change whose harm cannot be undone (lost data is the first it names) gets readers who are not its author, one of them looking for attacks | Its premise fits SW-1 exactly, and this review is such a reader: sections 5 and 11 are written as attacks on the promise that a tab never overwrites what another saved. Its procedure (pack scripts, answers posted on the pull request) was not followed | [REVIEW.md](REVIEW.md) sections 5 and 11; `probes/app/` |
| pstack `principle-prove-it-works` | Check the real thing and not a proxy; when a check fails, suspect the observation first; keep the check as a script | The built artifacts were driven in a real browser; the public artifact was compared file by file; the old-version tab was the present public artifact itself, not a stand-in. Every probe is kept as a script with its output. Four of this review's own first runs were wrong, each was examined as a fault of the probe first, and each was one | [REVIEW.md](REVIEW.md) sections 9, 11 and 16 |
| pstack `principle-test-behavior-not-implementation` | A test fails when the behaviour is wrong, for that reason, and survives a change of internals | Used to judge the new and changed tests: they assert what is stored, what the page says and where the selection is, through the page's own controls, and the changed unit tests keep the check each had, after a reload | [REVIEW.md](REVIEW.md) sections 3 and 9 |
| pstack `principle-separate-before-serializing-shared-state` | Shared state is separated before it is serialized | Read to judge the design, not to reopen it: the candidate's record says that a key for each thing written would be the structural answer and is a new stored format, which the assignment excludes. The review does not propose it | [REVIEW.md](REVIEW.md) section 11, what is not needed |
| tstack `full-stop` | Its guardrails only: never merge; stop at the gate a person holds | Nothing was merged, deployed, rerun or pushed to the candidate's branch. The review ends at the owner's acceptance | [REVIEW.md](REVIEW.md) section 1 |

## Where the owner's instruction decided, not a pack

- `second-look` would post each reader's answer on the pull request and close findings there, and asks for two readers of other makers' models. The
  owner asked for one review on a documentation branch; nothing was posted to PR #211.
- `full-stop` drives a change until its pull request is ready to merge and reruns what fails. This review changes nothing, proposes no patch and
  reruns no CI.
- Under `gate-integrity` and `second-look`, a known way to lose saved data would keep a change from landing. The owner accepted the same-moment
  limitation on 1 January 2027 and asked that accepted limitations not be reopened unless independent evidence contradicts their documented
  boundaries. F-1 is raised on that condition and on no other, and the verdict on the implementation does not wait for it.
- `prove-it-works` would count the unverified browsers as a reason not to accept. The owner's plan puts them in the real-device check; they are
  listed as open for the release, not held against the implementation.
