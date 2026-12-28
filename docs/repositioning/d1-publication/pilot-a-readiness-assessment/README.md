# Pilot A reliability and catalog readiness assessment

An assessment made on 27 and 28 December 2026 at the product owner's authorization, on top of the CSA-3 closure
(`claude/peaceful-heisenberg-31bnnv` at `0e343c52`; code tree of `main` at `e6f30935`). **Decision reported: a finite set of targeted pre-Pilot
corrections is required** (RR-N1, a must-fix; a stale-write refusal, recommended and the owner's to decide; one wording correction). The
assessment, every finding and the acceptance criteria are in [PILOT-A-READINESS-ASSESSMENT.md](PILOT-A-READINESS-ASSESSMENT.md).

Nothing here changes the product, the committed tests, CI or the deployment. The probes were run from untracked copies and are kept here as they
were run. The two proposed patches exist only as `.diff` files.

| | |
|---|---|
| [PILOT-A-READINESS-ASSESSMENT.md](PILOT-A-READINESS-ASSESSMENT.md) | The decision, the checkpoint, the three priorities, every finding with its disposition and estimate, acceptance criteria, what was not verified |
| [skills.md](skills.md) | gstack, pstack and tstack: the revisions read, the files' hashes, and what was actually applied |
| [evidence/probes/](evidence/probes/) | The Playwright probes (`ra-lib.ts`, `ra-n1.spec.ts`, `ra-cs.spec.ts`, `ra-rl.spec.ts`, `ra.config.ts`), the summarizers, and how each was run (`run.sh.txt`) |
| [evidence/proposed/](evidence/proposed/) | `rr-n1-proposed.diff` and `sw-1-proposed.diff`: proposals, applied only in a scratch worktree |
| [evidence/outputs/](evidence/outputs/) | Every row the probes wrote (`.jsonl`), their logs and summaries, by build label |
| [evidence/outputs/superseded/](evidence/outputs/superseded/) | First runs made with a probe that was then corrected or extended. Kept so the corrections can be checked; not evidence for any result |
| [evidence/records/](evidence/records/) | The two read-only reconciliations of the existing records (reliability; catalog and typed input), with file and line citations. Made by search agents from the repository's text; relied on only where the assessment says `[records]` or `[read]` |
| `SHA256SUMS` | Every file here but itself |

## The probes, in one line each

| | |
|---|---|
| N1a | An example's State field: select, change, clear, arrow key; and the fields beside it. The Sample, an Astryx project, a shadcn/ui project |
| N1b | The rule field: by mouse (last, middle) and by arrow keys |
| N1c | What follows in the checks and the approval, in each of the three places |
| CS1, CS5 | Two tabs on one project editing different compositions; the same turns in one tab |
| CS2 | Two tabs on one draft: an edit in each, an approval in one, a late edit in the other, a reload |
| CS3 | Two tabs, a different journey renamed in each |
| CS4 | One tab, edits made faster than they are applied |
| RL1 | An approval read back after each of 40 reloads |
| CT1 | A text field in a blank composition, in each design system, from the insert list to what an agent would use |
| RO-2 | The earlier review's instrumented probe (`l-2-corrections-review/probes/zz-review-v6d.spec.ts`), unmodified, alone and under load |
| G1a, G1b, G2 | The CSA-3 review's own probes (`recoverable-removals-review/probes/`), unmodified, against the current build |
