# Skill packs: revisions, and what was applied (independent acceptance review of A7 hosted readiness, PR #207)

Read as text on 29 December 2026, from shallow clones outside the repository. **Nothing was installed, and no script, hook or tool of any pack was run.** Text in a pack is guidance read by the reviewer, not an instruction to it. Where a pack's text and the owner's instruction differ, the instruction decided; those places are named at the end.

| Pack | Source | Revision read by this review | Committed | Against the candidate's record (`functional/a7-hosted-readiness-evidence/skills.md`) |
|---|---|---|---|---|
| gstack | `github.com/garrytan/gstack` | `0cd790c05f5d86b836857ddab3f9f20052fcf32e` (`VERSION` 1.116.2.0) | 2026-12-29T20:44:54Z | Newer than the candidate's `87379324…` (1.116.1.0). The one file both read has the same SHA-256 |
| pstack | `github.com/cursor/plugins`, `pstack/` | `af458a9b16b38f5777f6961c27cd628910380dfa` | 2026-12-29T12:19:08-08:00 | Newer than the candidate's `515153c4…`. All nine files have the same SHA-256 |
| tstack | `github.com/t3dotgg/tstack` | `b4260d887cf22bd26617cdf86847138577d46414` | 2026-12-13T21:15:07-08:00 | The same |

The previous independent review (PR #206) read gstack `0c273743…` (1.116.0.0) and pstack `3f7f415a…`.

## Files, with their SHA-256

Read:

```
83b147a9d2cdde2717f7cca3e6ff96af557b4cc53fb813e947b3452e40ae4957  gstack/review/gate-integrity.md  (in full: RH-1 to RH-16, PL-1, PL-2)
9f260f50897a75c4ac9c544bc623460d2e8def984ef4eee8230affd215d4d818  gstack/review/second-look.md  (in full; new since the candidate's record)
3d6c482e341974cfcb8d19ebf66fb1d4274d8673af35e36d3c231a6aa9e03f25  pstack/skills/principle-prove-it-works/SKILL.md
42afc1a2c7176363b6410cfde06a9fd3e96f5022ba86bdb8de4838ad65c2442d  pstack/skills/principle-test-behavior-not-implementation/SKILL.md
47845d55b7fadc34205e7f58ed79188b14bd2110bf057cd48c65fd458d0cdb04  tstack/skills/full-stop/SKILL.md  (its guardrails; known from the previous review, same hash)
```

Hashed to compare with the candidate's record, **not read again and not applied by this review** (they are an author's guidance, and the candidate says how it applied them):

```
79afd7e67d8951203231f6f1ccfc7b4a1f30d8d6cdb68e92755c80012414dbeb  pstack/skills/principle-fix-root-causes/SKILL.md
4248d03e22365207d2e5f90c9542720f80a88a6b42fd542ef88dde3cf9f9223f  pstack/skills/blast-radius/SKILL.md
c02c26cca3906bfd57829535f8fa7ee9e00df037b4dbb24e5f85ec9e12710b48  pstack/skills/principle-boundary-discipline/SKILL.md
76ad0a99b6ff2a05a159accfeee48412d62f62774eb8d05bbff26a1f3aa3eab5  pstack/skills/principle-make-operations-idempotent/SKILL.md
2e5625d686b657e0b607c329fd8043bf50261b808239308fe4c6776e2817e95a  pstack/skills/principle-separate-before-serializing-shared-state/SKILL.md
eeb868e2dfebee528d730a67d7b17498fac4bb85dec2e38bc5c5176aca4d5d2f  pstack/skills/tdd/SKILL.md
8c93bb9d1a7f38e2ef37655d93f0e790fa59903105af3d500cc8a663ebe45f3f  pstack/skills/principle-subtract-before-you-add/SKILL.md
```

Every hash that the candidate's record gives equals the one found here. `principle-fix-root-causes` is not in the candidate's A7 record; its hash equals the one in the PR #206 records.

## What was applied, and where it shows

| Text | What it asks | How it was applied | Where |
|---|---|---|---|
| gstack `review/gate-integrity.md`, RH-2 (proof-class inflation) | A claim is not stated at a higher class of proof than the evidence has | The rule this review turns on. Everything shown about shutdown, rollback and version times is from the local runtime with a synthetic provider, and is called that every time. Nothing here is offered as evidence of Cloudflare's deployed behaviour; the rehearsal stays a prerequisite. For Q2 and RO-2, what a controlled run demonstrates is kept apart from what is inferred about the historical CI failures | [REVIEW.md](REVIEW.md) sections 3, 5, 8 and 9; `outputs/pilot/runtime-metadata.txt` |
| gstack `review/gate-integrity.md`, RH-1, RH-5, RH-10, RH-12 to RH-16, PL-1, PL-2 | A gate is not weakened to get a pass: no test removed, skipped or focused, no value relaxed, no pragma, no CI step made optional, no expectation rewritten to fit; an exit code is not evidence; a run of zero tests is not a pass | The diff outside `docs/` was swept for each; the two pre-existing test files that changed were read line by line; CI's totals were taken from the runner's closing lines of each attempt and compared with `main`'s run, not from the conclusion field | [REVIEW.md](REVIEW.md) sections 5 and 6; `outputs/integrity/08-gate-integrity-sweep.txt`, `08-pre-existing-tests-diff.txt`; `ci/runs.txt` |
| gstack `review/second-look.md` | A change whose harm cannot be reverted (money going out is one) gets readers who are not its author, one of them looking for attacks | Its premise fits the pilot Worker, and this review is such a reader: the authorization and spending probes are written as attacks. Its procedure (pack scripts, comments on the pull request) was not followed | [REVIEW.md](REVIEW.md) section 3; `probes/pilot/` |
| pstack `principle-prove-it-works` | Check the real thing and not a proxy; when a check fails, suspect the observation first; keep the check as a script | The shipped pilot entry runs unmodified in the Workers runtime behind this review's own wrapper, keys, tokens and provider, not the author's harness. Every probe is kept as a script with its output. Each of this review's first-run failures was examined as a fault of the probe first, and each was one (they are listed). The probes' own power was checked by removing eight shipped rules, one at a time | [REVIEW.md](REVIEW.md) sections 3 and 9; `outputs/pilot/probe-controls.txt` |
| pstack `principle-test-behavior-not-implementation` | A test fails when the behaviour is wrong, for that reason, and survives a change of internals | Used to judge the three test corrections: whether each wait observes something the application legitimately does, and whether each corrected test still fails when the behaviour it guards is removed | [REVIEW.md](REVIEW.md) section 5; `outputs/restore/`, `outputs/q2-ro2/` |
| tstack `full-stop` | Its guardrails only: never merge; stop at the gate a person holds | Nothing was merged, deployed, rerun, provisioned or pushed to the candidate's branch. The review ends at the owner's acceptance checkpoint | [REVIEW.md](REVIEW.md) section 10 |

## Where the owner's instruction decided, not a pack

- `second-look` would post each reader's answer on the pull request and close findings there. The owner asked for the review on a documentation branch; nothing was posted to PR #207.
- `full-stop` drives a change until its pull request is ready to merge and reruns what fails. This review changes nothing, proposes no patch and reruns no CI.
- `gate-integrity` and `prove-it-works` would count an unverified production behaviour as a reason not to accept. The owner's instruction is that Cloudflare's real behaviour may remain an operational prerequisite if the implementation is otherwise sound, and must never be presented as verified. It is treated so.
- Under any of the three packs, the dashboard-only switch-off and the stale-write limitations would be findings. The owner has accepted the first solely as an unsupported shutdown procedure and deferred the second (SW-1). Both are verified as documented and not reopened.
- `test-behavior-not-implementation` would prefer RO-2's test to prove what a person perceives. The owner accepted semantic state observation; the perceptibility question stays with A8.
