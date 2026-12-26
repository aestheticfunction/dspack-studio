# Skill packs: versions, and how they were applied

The three packs were cloned and **read as text**. Nothing from them was installed or executed, and none of their steps that fix code, open or comment on a pull request, or merge was followed: the owner's instruction for this review governs.

| Pack | Revision | Version |
|---|---|---|
| gstack | `bbac75df8ca20f8bb4500d7c1814aeb13d4609a9` (26 December 2026) | 1.115.0.0 |
| pstack (in cursor/plugins) | `3f7f415a493a0d5d42c8a178469f0146e8e7f6a1` (24 December 2026) | 0.15.51 |
| tstack | `b4260d887cf22bd26617cdf86847138577d46414` (13 December 2026) | no version file |

## What was read, and what it changed

| File (SHA-256) | Applied to |
|---|---|
| gstack `review/gate-integrity.md` (`83b147a9…4957`) | The Q4 assertion and the test thresholds. Was a gate relaxed, a test skipped, a timeout lengthened? Result: the assertion asks more than before, the 35.4 px and 43.5 px allowances date from the first test commit, and no `skip`, `fixme` or `only` was added |
| gstack `review/specialists/cross-cutting.md` (`b922ef4b…3bb9`) | Its questions "can it skip a confirmation?" and "clicks the button twice in 100 ms" shaped probe R: six presses at one place, at short gaps, on every route |
| pstack `blast-radius` (`4248d03e…223f`) | Name the one fact a change is safe because of, then test that fact. For the placement correction the fact is "an open question does not move unless the person scrolls". Running it disproved it: CFR-1 |
| pstack `principle-prove-it-works` (`3d6c482e…3f25`) | Every claim in the review rests on a run or a read that is preserved; what was only read is said to be read |
| pstack `principle-test-behavior-not-implementation` (`42afc1a2…442d`) | The probes judge by what is stored and by which control a press reached, not by internal state |
| pstack `principle-fix-root-causes` (`79afd7e6…dbeb`) | Whether the Q4 change addresses a cause or hides a symptom: the asynchronous focus is demonstrated, the cause in CI is not |
| pstack `principle-explain-the-number` (`e6a3f009…676e`) | 35.5 against 36: where the number comes from, and that the difference is not rounded away |
| pstack `principle-boundary-discipline` (`c02c26cc…0b48`) | Whether domain authority moved into the confirmation module: it did not |
| tstack `takeover` (`9f00a7c6…5465`), first 30 lines | A handoff is context, not proof: identities, CI and manifests were verified again, not taken from the record |
| tstack `full-stop` (`47845d55…cb04`), first 30 lines | Stop at the verdict; never merge |
| tstack `catch-up` (`da480666…e4c7`), first 30 lines | Reading order for the record before judging it |

## Looked at but not read, so not claimed

gstack `review/second-look.md` and `review/sections/edge-case-audit.md`; tstack `leaving-pr-comments`.
