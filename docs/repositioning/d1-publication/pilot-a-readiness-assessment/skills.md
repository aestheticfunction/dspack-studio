# Skill packs: revisions, and what was actually applied (Pilot A readiness assessment)

Read as text on 27 and 28 December 2026, from shallow clones outside the repository. **Nothing was installed, and no script, hook or tool of any
pack was run.** Where a pack's text and the owner's instruction differ, the instruction decided; those places are named below.

| Pack | Source | Revision read | Against the last record (the independent review of CSA-3) |
|---|---|---|---|
| gstack | `github.com/garrytan/gstack` | `09b19ebef0fdc27fa24251459a1b30035416491e` (`VERSION` 1.116.0.0) | Newer than that review's `0e908045`. The one file read has the same SHA-256 in both |
| pstack | `github.com/cursor/plugins`, `pstack/` | `3f7f415a493a0d5d42c8a178469f0146e8e7f6a1` | The same |
| tstack | `github.com/t3dotgg/tstack` | `b4260d887cf22bd26617cdf86847138577d46414` | The same |

## Files, with their SHA-256

Read in full:

```
83b147a9d2cdde2717f7cca3e6ff96af557b4cc53fb813e947b3452e40ae4957  gstack/review/gate-integrity.md
3d6c482e341974cfcb8d19ebf66fb1d4274d8673af35e36d3c231a6aa9e03f25  pstack/skills/principle-prove-it-works/SKILL.md
42afc1a2c7176363b6410cfde06a9fd3e96f5022ba86bdb8de4838ad65c2442d  pstack/skills/principle-test-behavior-not-implementation/SKILL.md
79afd7e67d8951203231f6f1ccfc7b4a1f30d8d6cdb68e92755c80012414dbeb  pstack/skills/principle-fix-root-causes/SKILL.md
2e5625d686b657e0b607c329fd8043bf50261b808239308fe4c6776e2817e95a  pstack/skills/principle-separate-before-serializing-shared-state/SKILL.md
47845d55b7fadc34205e7f58ed79188b14bd2110bf057cd48c65fd458d0cdb04  tstack/skills/full-stop/SKILL.md
```

## What was applied, and where it shows

| Text | What it asks | How it was applied | Where |
|---|---|---|---|
| gstack `review/gate-integrity.md` (RH-1, RH-2, RH-5, RH-15, PL-1, PL-2) | A gate is not weakened to get a pass; a proxy is not presented as the proof a claim needs; a test that cannot fail proves nothing; an exit code is not evidence | No test was removed, skipped, retried or given more time, and no threshold was touched. Every claim is marked `[run]`, `[read]` or `[records]`, and nothing read is reported as run. The probes are recorders: their passing is not cited, their rows are. Each proposal that would touch what a test expects (SW-1's four controls, RO-2's observer, RO-3's order) is named as such and left to the owner | Sections 2, 6, 8 and 9 of the assessment |
| pstack `principle-prove-it-works` | Check the real thing, not a proxy; when a check fails, suspect how it was observed first; keep the check as a script | The experimental artifact was built here and every page claim is from it, served as files. Both proposed patches were built and run, not reasoned about. Each time a probe misread the page, the probe was corrected and the first output kept. The probes and summarizers are kept | [evidence/probes/](evidence/probes/), [evidence/outputs/superseded/](evidence/outputs/superseded/) |
| pstack `principle-test-behavior-not-implementation` | A test should fail when the behaviour breaks, and read what a user can read back | Used to say why the committed tests pass with RR-N1 present (one chooses a state and never reads it back), and to write C-1's and C-2's criteria as what is shown and stored, driven through the page | Sections 5.1 and 9 |
| pstack `principle-fix-root-causes` | Fix where the system first went wrong; fix the pattern, not the instance; reproduce first | RR-N1 was reproduced before any reading was trusted, and traced to the two handlers that read a value after the edit was queued. Every other handler was searched for the same fault (one sibling, not defective). The correction is at the cause, not a guard | Section 5.1 |
| pstack `principle-separate-before-serializing-shared-state` | Shared writers should be separated first; serialize structurally only where one shared target is a real invariant | Read for the stale-write question. One record holding every draft, written whole by each tab, is shared mutation. The structural answers (a record for each draft; compare-and-swap) are larger than a pre-Pilot correction. SW-1 is a compare-then-refuse at the one function every writer already calls: the smallest truthful step, and said to be that | Section 5.2 |
| tstack `full-stop` | Its guardrails only: never merge; stop at the gate a person holds | Nothing was merged, deployed or sent to CI. The assessment ends at the owner's decision | Sections 11 and 12 |

## Where the owner's instruction decided, not a pack

- `full-stop` describes driving a change to a pull request that is ready to merge. The instruction is assessment and proposed patches only, with
  no implementation pull request and no CI. The patches stayed in a scratch worktree.
- `principle-fix-root-causes` says to fix. The instruction is to propose. C-1 is proposed with its patch shown working, and not applied.
- `gate-integrity` would have missing protections added to the suite. The two CSA-3 page tests and the hardening items are recommendations with
  estimates, not conditions.
- `principle-separate-before-serializing-shared-state` would favour restructuring the stored records. The instruction is the smallest
  defensible scope, with no schema change; none is proposed.
