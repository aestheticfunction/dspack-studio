# Skill packs: revisions, and what was applied (Pilot A readiness corrections)

Read as text on 28 December 2026, from shallow clones outside the repository. **Nothing was installed, and no script, hook or tool of any pack was run.** Where a pack's text and the owner's instruction differ, the instruction decided; those places are named below.

| Pack | Source | Revision read | Against the readiness assessment's record |
|---|---|---|---|
| gstack | `github.com/garrytan/gstack` | `09b19ebef0fdc27fa24251459a1b30035416491e` (`VERSION` 1.116.0.0) | The same |
| pstack | `github.com/cursor/plugins`, `pstack/` | `3f7f415a493a0d5d42c8a178469f0146e8e7f6a1` | The same |
| tstack | `github.com/t3dotgg/tstack` | `b4260d887cf22bd26617cdf86847138577d46414` | The same |

## Files, with their SHA-256

```
83b147a9d2cdde2717f7cca3e6ff96af557b4cc53fb813e947b3452e40ae4957  gstack/review/gate-integrity.md
3d6c482e341974cfcb8d19ebf66fb1d4274d8673af35e36d3c231a6aa9e03f25  pstack/skills/principle-prove-it-works/SKILL.md
42afc1a2c7176363b6410cfde06a9fd3e96f5022ba86bdb8de4838ad65c2442d  pstack/skills/principle-test-behavior-not-implementation/SKILL.md
79afd7e67d8951203231f6f1ccfc7b4a1f30d8d6cdb68e92755c80012414dbeb  pstack/skills/principle-fix-root-causes/SKILL.md
4248d03e22365207d2e5f90c9542720f80a88a6b42fd542ef88dde3cf9f9223f  pstack/skills/blast-radius/SKILL.md
47845d55b7fadc34205e7f58ed79188b14bd2110bf057cd48c65fd458d0cdb04  tstack/skills/full-stop/SKILL.md
```

## What was applied, and where it shows

| Text | What it asks | How it was applied |
|---|---|---|
| gstack `gate-integrity` (RH-15, PL-1, PL-2) | A gate is not relaxed to get a pass; an exit code is not evidence; a run of zero tests is not a pass | No test is removed, skipped, retried or given more time. The one expectation changed is named, with why. Results are cited by the counts the runner printed. **It caught a fault here**: the first regression script recorded "exit 0" for runs that had failed, because a `date` call replaced the code; it was corrected and the runs repeated |
| pstack `prove-it-works` | Check the real thing; when a check fails, suspect how it was observed first | Every page claim is from a build served as files. The upload path was checked with a real failing test and the action's own file search. A first pair of negative controls was built from the wrong source (a copy tool was missing); the printed diffs showed it, and both were rebuilt. Two test steps that failed on the correction were the tests' own fault (a list left open), shown on a page with no Composer code |
| pstack `test-behavior-not-implementation` | A test reads what a user can read back | The new tests read the field and the stored draft after each choice, never the handler |
| pstack `fix-root-causes` | Fix where it first goes wrong; look for the same fault elsewhere | RR-N1 is corrected where the value is read. Every other handler was searched: none has it. PA-3's words have one source, so they cannot disagree again |
| pstack `blast-radius` | Follow a change to everything that depends on it | It is why PA-3 is seven places and not the three named, and why the single-tab condition was tried with the browser's Back button |
| tstack `full-stop` | Its guardrails: smallest change, direct proof, never merge, stop at the gate a person holds | One draft pull request, one CI run, then independent acceptance |

## Where the owner's instruction decided, not a pack

- `full-stop` opens a pull request that is not a draft and drives CI to green. The instruction is a **draft**, one run, and a stop if it fails.
- `fix-root-causes` would correct SW-1. The owner deferred it.
- `blast-radius` would follow the dead upload path into the two deploy workflows. They are recorded, not changed.
