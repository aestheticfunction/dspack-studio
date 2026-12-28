# Independent acceptance review of CSA-3, Recoverable Removals (PR #205)

The review of candidate `d4f62f6386a759093b003a84886cc2fd8b77cc40` against `main` at `efa45d91c8317f1caf9c13e8b0f6db7d4d33ed7e`, made on
27 December 2026 and kept on its own branch, apart from the candidate. **Verdict: ACCEPT.** The review, its findings and what it did not do are
in [REVIEW.md](REVIEW.md).

Nothing here changes the candidate. The probes were run from an untracked copy inside a scratch checkout of the candidate and are kept here as
they were run.

| | |
|---|---|
| [REVIEW.md](REVIEW.md) | The verdict, the criteria, the evidence, the dispositions of the disclosed gaps, the findings, integrity and isolation |
| [skills.md](skills.md) | gstack, pstack and tstack: the revisions read, the files' hashes, and what was actually applied |
| [ci/](ci/) | The two job logs of CI run 52132138020, attempt 1, as GitHub served them |
| [probes/](probes/) | The Playwright probes (`rv-lib.ts`, `rv-receipts.spec.ts`, `rv-contract.spec.ts`, `rv.config.ts`), the summarizer, the scripts that ran them and made the builds (as `.txt`), and the one-line change of my own negative control (`control-i-guard-out.diff`). `rv-explore.spec.ts.txt` is a first look, not a probe of record |
| [outputs/](outputs/) | Every row the probes wrote (`.jsonl`), their logs, and [summary.txt](outputs/summary.txt), one line for each probe. Also the CI counts, the manifests' verification, the default artifacts' comparison, the classified baseline failures, the unit run, and the read-only looks at production and GitHub |
| [outputs/superseded/](outputs/superseded/) | First runs made with a probe that was then corrected. Kept so that the corrections can be checked; not evidence for any result |
| [outputs/shots/](outputs/shots/) | RA-1's corner as drawn, for each list and version |
| `SHA256SUMS` | Every file here but itself |

## The probes, in one line each

| | |
|---|---|
| P1 | Remove and Put back pressed 2, 3 and 6 times at one place, at twelve sizes, by tap and mouse |
| P2 | Enter and Space, once, twice and held, on Remove and on Put back |
| P3 | Random sequences of removals, returns, additions, copies, edits and moves, judged step by step by section 7's rules (five seeds, 36 steps) |
| P4 | P1 on a page pinched to 1.5, 2 and 3 |
| P5 | Role, name, description, focus, axe and overflow, from 280 px |
| P6 | P1 with the processor four times slower |
| G1 | The edit applied late: repeated presses, two different Removes in one step, the last two examples in one step. Also run against `main` |
| G2 | A receipt in a project's draft, the workspace left, another project or the Sample opened, and back. Also run with `within` taken out, and against the local-only artifact |
| G3 | A state renamed and removed through the states' editor |
| G4 | The same draft changed in a second tab (recorded) |
| G5 | Every lapse: reload, another version, discard, approval; the outline's reload, discard and creation; nothing stored |
| G6 | RR-N1: the State field and the rule field, by mouse and by keyboard, at the candidate and at `main` |
| G7 | The outline at 360 × 640 and eleven sizes beside it, with a control that forces scroll anchoring back on |
| G8, G9 | RA-1's corner: where a receipt is drawn and where its item returns; then pressed again and again there |

## To run a probe again

From a checkout of the candidate with its experimental artifact built (`pnpm --filter composer run build:experimental`), copy `probes/rv*.ts`
into `e2e/` and run, for example:

```
RV_SPECS=rv-contract.spec.ts RV_OUTPUT=/tmp/rows.jsonl pnpm exec playwright test --config e2e/rv.config.ts --project rv-0.9.1 -g "G1"
```

`RV_ROOT` names another checkout to serve (`main`, for the baseline, with `RV_BASELINE=1`), `RV_OUT` another artifact (`out-local`), `RV_PORT`
the port, `RV_SEEDS` the seeds of P3, and `RV_CHROME` the browser. `python3 probes/summarize.py outputs` prints `outputs/summary.txt`.
