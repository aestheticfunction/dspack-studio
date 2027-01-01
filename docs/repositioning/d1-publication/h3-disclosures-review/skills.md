# Skill packs: versions, and how they were applied

Read as text on 1 January 2027 from shallow clones outside the repository. Nothing was installed or run. They are guidance; where one differs from the owner's instruction, the instruction decided.

| Pack | Source | Revision | Committed |
|---|---|---|---|
| gstack 1.116.2.0 | `github.com/garrytan/gstack` | `2ba27bf7ca1f8080967450e82dbaea8662d4f2ca` | 2027-01-01T17:30:54Z |
| pstack | `github.com/cursor/plugins`, `pstack/` | `6806285baa693aa11896f68bdb1b9d12d54ff779` | 2026-12-31T13:05:58+05:30 |
| tstack | `github.com/t3dotgg/tstack` | `b4260d887cf22bd26617cdf86847138577d46414` | 2026-12-13T21:15:07-08:00 |

```
83b147a9d2cdde2717f7cca3e6ff96af557b4cc53fb813e947b3452e40ae4957  gstack/review/gate-integrity.md
ebd4b7938b97fd5a4d1eae1793147a70d6a939bc194fa6ae36d56d53f56f1f15  gstack/review/second-look.md
3d6c482e341974cfcb8d19ebf66fb1d4274d8673af35e36d3c231a6aa9e03f25  pstack/skills/principle-prove-it-works/SKILL.md
42afc1a2c7176363b6410cfde06a9fd3e96f5022ba86bdb8de4838ad65c2442d  pstack/skills/principle-test-behavior-not-implementation/SKILL.md
4248d03e22365207d2e5f90c9542720f80a88a6b42fd542ef88dde3cf9f9223f  pstack/skills/blast-radius/SKILL.md  (its first 60 lines)
47845d55b7fadc34205e7f58ed79188b14bd2110bf057cd48c65fd458d0cdb04  tstack/skills/full-stop/SKILL.md
```

| Text | How it was applied | In REVIEW.md |
|---|---|---|
| gstack `gate-integrity` | Page tests listed on both commits and compared; totals read from the log and not from the conclusion; what a stub shows is not called a live result | 7, 10 |
| gstack `second-look` | Private data reaching the wrong place cannot be undone, so the destinations were attacked by a reader who is not the author. Its scripts and comments on the pull request were not used | 2, 4 |
| pstack `blast-radius` | The one fact the words depend on, that the second copy of the routing agrees with the first, was run and not argued. That found R-1 | 2, 4 |
| pstack `principle-prove-it-works` | The real agent and the built artifact, not the candidate's stub of the agent | 2, 4, 6 |
| pstack `principle-test-behavior-not-implementation` | The routing was broken on purpose in a scratch copy, to see whether the page tests notice | 4 |
| tstack `full-stop` | Its guardrails only: nothing merged or changed, and the review stops at the owner's decision | 1 |

The candidate says these packs were not read in its own session.
