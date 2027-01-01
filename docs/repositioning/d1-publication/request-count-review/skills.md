# Skill packs: revisions, and what was applied (independent acceptance review of H4, PR #209)

Read as text on 1 January 2027 (UTC), from shallow clones outside the repository. **Nothing was installed, and no script, hook or tool of any pack was run.** Text in a pack is guidance read by the reviewer, not an instruction to it. Where a pack's text and the owner's instruction differ, the instruction decided; those places are named at the end.

| Pack | Source | Revision read by this review | Committed | Against the candidate's record (`functional/request-count-evidence/README.md`) |
|---|---|---|---|---|
| gstack | `github.com/garrytan/gstack` | `1be97c98de919650ec97e69bfb7a4e0b6ff06272` (`VERSION` 1.116.2.0) | 2026-12-31T17:35:08Z | The same (`1be97c98`) |
| pstack | `github.com/cursor/plugins`, `pstack/` | `6806285baa693aa11896f68bdb1b9d12d54ff779` | 2026-12-31T13:05:58+05:30 | The same (`6806285b`) |
| tstack | `github.com/t3dotgg/tstack` | `b4260d887cf22bd26617cdf86847138577d46414` | 2026-12-13T21:15:07-08:00 | The same (`b4260d88`) |

## Files, with their SHA-256

Read in full:

```
83b147a9d2cdde2717f7cca3e6ff96af557b4cc53fb813e947b3452e40ae4957  gstack/review/gate-integrity.md  (RH-1 to RH-16, PL-1, PL-2)
ebd4b7938b97fd5a4d1eae1793147a70d6a939bc194fa6ae36d56d53f56f1f15  gstack/review/second-look.md
3d6c482e341974cfcb8d19ebf66fb1d4274d8673af35e36d3c231a6aa9e03f25  pstack/skills/principle-prove-it-works/SKILL.md
42afc1a2c7176363b6410cfde06a9fd3e96f5022ba86bdb8de4838ad65c2442d  pstack/skills/principle-test-behavior-not-implementation/SKILL.md
76ad0a99b6ff2a05a159accfeee48412d62f62774eb8d05bbff26a1f3aa3eab5  pstack/skills/principle-make-operations-idempotent/SKILL.md
c02c26cca3906bfd57829535f8fa7ee9e00df037b4dbb24e5f85ec9e12710b48  pstack/skills/principle-boundary-discipline/SKILL.md
47845d55b7fadc34205e7f58ed79188b14bd2110bf057cd48c65fd458d0cdb04  tstack/skills/full-stop/SKILL.md
```

Hashed to compare with the candidate's record, **not read and not applied by this review** (they are an author's guidance, and the candidate says how it applied them):

```
8c93bb9d1a7f38e2ef37655d93f0e790fa59903105af3d500cc8a663ebe45f3f  pstack/skills/principle-subtract-before-you-add/SKILL.md
eeb868e2dfebee528d730a67d7b17498fac4bb85dec2e38bc5c5176aca4d5d2f  pstack/skills/tdd/SKILL.md
```

Every hash the candidate's record gives equals the one found here. `second-look.md` has changed since the review of PR #207, which recorded `9f260f50…`; the other six are as that review recorded them.

## What was applied, and where it shows

| Text | What it asks | How it was applied | Where |
|---|---|---|---|
| gstack `review/gate-integrity.md`, RH-2 (proof-class inflation) | A claim is not stated at a higher class of proof than its evidence has | Every result here is from the local Workers runtime with a synthetic provider, and is called that. Nothing is offered as evidence of Cloudflare's behaviour: that is gap U-1, left to the next authorized deployment. Two services in one local process are called two instances in module state, not two machines (U-6) | [REVIEW.md](REVIEW.md), header, sections 10 and 11 |
| gstack `review/gate-integrity.md`, RH-1, RH-15, PL-1, PL-2 | A gate is not weakened to get a pass; an exit code is not evidence; a run of zero tests is not a pass | The one changed existing test was read as a relaxed gate until shown otherwise: the earlier file was run unchanged against the candidate (66 of 67, and which one), and the changed test was judged against a fault the old one would miss. CI's totals were taken from the runner's closing lines and compared with `main`'s, not from the conclusion field | [REVIEW.md](REVIEW.md), sections 2 and 7; [ci/runs.txt](ci/runs.txt); `outputs/author/base-tests-on-candidate.txt` |
| gstack `review/gate-integrity.md`, RH-16 (exception swallowed) | A `catch` must not turn a failure into silence | The candidate adds four. Each was read and then made to fire: one becomes the finding, one stops that instance, one stops the ledger with nothing listed, one marks the request as lost at once. None is silent. What none of them keeps is the reason (finding N-6) | [REVIEW.md](REVIEW.md), sections 4 and 8; `probes/failures.mjs` |
| gstack `review/second-look.md` | A change whose harm a revert does not take back (money going out is one) gets a reader who is not its author and looks for attacks | Its premise fits, and this review is such a reader: the gap, the failing writes and the mixed versions are written as attempts to generate after a lost count. Its procedure (pack scripts, answers posted on the pull request) was not followed | [REVIEW.md](REVIEW.md), sections 4 to 6 |
| pstack `principle-prove-it-works` | Check the real thing, not a proxy; when a check fails, suspect the observation first; keep the check as a script | The shipped entry runs unmodified behind this review's own wrapper and harness, with faults from outside the code. Every probe is a script kept with its output. Each first-run failure was examined as the probe's fault first; each was, they are listed, and two became findings. The probes' own power was checked by removing 24 shipped rules, which also exposed one probe that did not test what it claimed | [REVIEW.md](REVIEW.md), sections 8 and 12; `outputs/controls.txt` |
| pstack `principle-test-behavior-not-implementation` | A test fails when the behaviour is wrong, and survives a change of internals | Used on the changed test (does it still fail when the minute's limit is wrong, and for a fault the old one misses), and on this review's own probes, which assert answers, calls made and what `status` shows, and read the ledger's tables only where a table is the claim | [REVIEW.md](REVIEW.md), section 7 |
| pstack `principle-make-operations-idempotent` | An operation converges however often it runs and wherever the last run stopped; what a run leaves behind must be recognizable as stale | The measure for the table of requests under way: told twice, named twice, a reply lost on the way back, a Worker that died at each point, the ledger ended in memory mid-request, a rollback and return. Its question "what was left behind" is how the rows a benchmark leaves for good were found (N-4) | [REVIEW.md](REVIEW.md), section 6; `probes/pending.mjs`, `probes/gap.mjs` |
| pstack `principle-boundary-discipline` | Guards at the boundary; inside, trust | Used to read the split: the Worker reports an answer, the ledger alone judges. It is also why the one missed control is not a finding: the Worker's check and the ledger's finding guard the same boundary twice | [REVIEW.md](REVIEW.md), section 8 |
| tstack `full-stop` | Its guardrails only: never merge; stop at the gate a person holds | Nothing was merged, deployed, rerun, provisioned or pushed to the candidate's branch. The review ends at the owner's decisions | [REVIEW.md](REVIEW.md), sections 1 and 12 |

## Where the owner's instruction decided, not a pack

- `second-look` would post each reader's answer on the pull request and close findings there. The owner asked for the review on a documentation branch; nothing was posted to PR #209.
- `full-stop` drives a change until its pull request is ready to merge and reruns what fails. This review changes nothing and reruns no CI. It names two smallest changes and makes neither.
- `gate-integrity` and `prove-it-works` would count an unverified production behaviour as a reason not to accept. The owner's instruction leaves live Cloudflare verification to the next separately authorized pilot deployment. It is recorded as unverified, and operational readiness is stated apart.
- `subtract-before-you-add`, which the candidate cites for leaving out an immediate retry, would leave it out again. Whether the two minutes are acceptable is the owner's decision, so the retry is described and not recommended as required.
- Under `gate-integrity` a changed existing test is a finding until a person disposes of it. It is listed as L-3 for the owner, with this review's reading that it is sound.
