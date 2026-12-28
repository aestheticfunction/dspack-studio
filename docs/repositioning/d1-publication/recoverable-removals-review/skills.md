# Skill packs: revisions, and what was actually applied (independent review of CSA-3)

Read as text on 27 December 2026, from shallow clones outside the repository. **Nothing was installed, and no script, hook or tool of any pack was
run.** Where a pack's text and the owner's instruction differ, the instruction decided; those places are named below.

| Pack | Source | Revision read by this review | Committed | Against the candidate's record |
|---|---|---|---|---|
| gstack | `github.com/garrytan/gstack` | `0e90804552d315be43138e35eb011e1998c98b02` | 2026-12-27T17:37:59Z | Newer than the candidate's `61a22f75`. The one file read has the same SHA-256 in both |
| pstack | `github.com/cursor/plugins`, `pstack/` | `3f7f415a493a0d5d42c8a178469f0146e8e7f6a1` | 2026-12-24T08:11:33Z | The same |
| tstack | `github.com/t3dotgg/tstack` | `b4260d887cf22bd26617cdf86847138577d46414` | 2026-12-14T05:15:07Z | The same |

## Files, with their SHA-256

Read in full:

```
83b147a9d2cdde2717f7cca3e6ff96af557b4cc53fb813e947b3452e40ae4957  gstack/review/gate-integrity.md  (170 lines)
3d6c482e341974cfcb8d19ebf66fb1d4274d8673af35e36d3c231a6aa9e03f25  pstack/skills/principle-prove-it-works/SKILL.md  (11 lines)
42afc1a2c7176363b6410cfde06a9fd3e96f5022ba86bdb8de4838ad65c2442d  pstack/skills/principle-test-behavior-not-implementation/SKILL.md  (16 lines)
47845d55b7fadc34205e7f58ed79188b14bd2110bf057cd48c65fd458d0cdb04  tstack/skills/full-stop/SKILL.md  (58 lines)
```

Hashed to compare with the candidate's record, **not read and not applied**:

```
4248d03e22365207d2e5f90c9542720f80a88a6b42fd542ef88dde3cf9f9223f  pstack/skills/blast-radius/SKILL.md
79afd7e67d8951203231f6f1ccfc7b4a1f30d8d6cdb68e92755c80012414dbeb  pstack/skills/principle-fix-root-causes/SKILL.md
9f00a7c67bf82603af2e80f56e9ce63f1516a1b4339365b79cf786d9d9055465  tstack/skills/takeover/SKILL.md
```

## What was applied, and where it shows

| Text | What it asks | How it was applied | Where |
|---|---|---|---|
| gstack `review/gate-integrity.md` (RH-1, RH-5, RH-10, RH-13 to RH-16, PL-2) | A gate is not weakened to get a pass: no test removed, skipped or focused, no threshold relaxed, no error swallowed, no pragma added to hide a failure; counts are compared with the base's | The candidate's diff outside `docs/` was read for each (15 files, +2031/−24). No existing test is removed or changed; the only configuration edit is the new spec's name in two `testMatch` lists; no `skip`, `only` or `fixme` in the new spec; no workflow, lockfile, package or threshold touched. Two `eslint-disable-next-line react-hooks/exhaustive-deps` are added (the receipt's mount effect, and CF-N1's effect that depends on the check counter alone): read, each is the deliberate dependency list of an effect, and neither hides a failing check. CI's counts were compared with `main`'s run: 2,268 experimental tests against 2,138, the difference being the new spec's 65 tests in each of two projects; 5 skipped in both | [REVIEW.md](REVIEW.md) sections 1, 2 and 8; [outputs/ci-counts.txt](outputs/ci-counts.txt) |
| pstack `principle-prove-it-works` | Check the real thing and not a proxy; when a check fails, suspect how it was observed first; keep the check as a script | Both builds were made here and every claim about the page is from the built artifact served as files. Each probe failure was first examined as a possible fault of the probe: four were (a reader that took in a picture's fields, a criterion on pointer-downs, a wrong assumption about the checks after a reload, a comparison in my own hand-written key order), and one rule of the random sequences was too strict. All are named in the review, and the first outputs are kept under `outputs/superseded/` | [REVIEW.md](REVIEW.md) section 9; [probes/](probes/) |
| pstack `principle-test-behavior-not-implementation` | A test should fail when the behaviour is wrong, and for that reason | Used to judge the candidate's two controls that fail no test, and its baseline failures: each of the 65 failures at `main` was sorted by the line it failed at. My own probes for the two unshown protections were run against `main` and against a build with the guard taken out, to see them fail there | [REVIEW.md](REVIEW.md) section 5; [outputs/failing-first-classified.txt](outputs/failing-first-classified.txt) |
| tstack `full-stop` | Its guardrails only: never merge; stop at the gate a person holds | Nothing was merged, deployed or re-run. The review ends at the owner's acceptance checkpoint | [REVIEW.md](REVIEW.md) section 10 |

## Where the owner's instruction decided, not a pack

- `full-stop` describes driving a change to a mergeable state. This review changes nothing in the candidate and proposes no patch: findings are
  reported for the owner to place.
- `gate-integrity` would have a reviewer ask for a test where a protection has none. The owner's instruction is not to demand coverage that does
  not improve acceptance confidence; the two unshown protections are therefore shown by this review's own probes, and adding them to the suite is
  a recommendation, not a condition.
