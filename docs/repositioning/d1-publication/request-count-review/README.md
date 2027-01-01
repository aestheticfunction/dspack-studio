# Independent acceptance review of H4, the request count and the pause (PR #209)

The review of candidate `03b52857d68af23664ee65a0c9466c6ed6322aa0` against `main` at `725d84a606bd08a657dd2c7d0f3ab19ab6ade3f4` and CI run 53066755212, attempt 1, made on 1 January 2027 (UTC) and kept on its own documentation branch, apart from the candidate.

**Implementation: ACCEPT.** No blocking defect. **Two decisions in it are the owner's and are not taken here:** the two minutes in which a lost count can go unseen, and that a benchmark session's lost count pauses nothing. **Operational readiness is not established.** The review, its findings and what it did not do: [REVIEW.md](REVIEW.md).

Nothing here ran on Cloudflare. Every result is from the Workers runtime run locally with a synthetic provider. No model was called, nothing was deployed, provisioned or paid for, CI was not rerun, and nothing was posted on the pull request.

Nothing here changes the candidate. This branch starts from `main` and adds this folder only. The candidate's own records (`functional/REQUEST-COUNT.md`, its evidence, `functional/PILOT-A-OPERATIONS.md`) are named by path and are on the candidate, not on this branch. The probes ran from untracked copies inside scratch checkouts of the candidate and of `725d84a6`, and are kept here as they ran. Paths in them are this session's.

| | |
|---|---|
| [REVIEW.md](REVIEW.md) | The dispositions, the identities, each review priority, the two minutes in full, the findings by kind, operational readiness, and this review's own first-run failures |
| [skills.md](skills.md) | gstack, pstack and tstack: the revisions read, the files' hashes, and what was applied |
| [ci/](ci/) | `runs.txt`: the run, its one attempt, its jobs and steps, what it checked out, and its totals beside `main`'s. GitHub's answers, less everything but the fields used, under `api/`; each job's log as GitHub served it under `logs/` |
| [probes/](probes/) | This review's harness and probes: two instances of the shipped Worker and one ledger (`wrap.mjs`, `harness.mjs`); the rule (`rule.mjs`); the lost count between instances (`gap.mjs`); failing count writes and shutdown (`failures.mjs`); benchmark sessions (`benchmark.mjs`); the version before the count and mixed versions (`rollback.mjs`); the table of requests under way (`pending.mjs`); spending compared with `725d84a6` (`spend.mjs`); the diff's reach (`isolation.mjs`, `unchanged.mjs`); the probes' own negative controls (`controls.mjs`) |
| [outputs/](outputs/) | Each probe's output from one final run, and `controls.txt` |
| [outputs/author/](outputs/author/) | The candidate's own tools run here: its tests, its 145 controls, its scripted session, rollback and spending scripts; its tests against the earlier code, and the earlier tests against its code |
| [outputs/integrity/](outputs/integrity/) | Identities, the candidate's evidence manifest verified, and the diff's reach |
| `SHA256SUMS` | Every file here but itself |

## To run a probe again

In a checkout of the candidate with its dependencies installed (`pnpm install --frozen-lockfile`), copy `probes/*.mjs` into a new folder `apps/composer/review-probes/`, so that the Worker's own imports resolve. For `rollback.mjs`, `spend.mjs`, `unchanged.mjs` and `isolation.mjs`, do the same with `wrap.mjs` in a checkout of `725d84a6`. Set `REVIEW_SCRATCH` to the folder that holds the two checkouts as `cand` and `base`. Then, with Node 22: `node rule.mjs`, `node gap.mjs`, and so on. Each prints one line for each check and a total. `node controls.mjs` removes one shipped rule at a time from the bundle, changes no file, and expects the named probe to fail.

The faults come from outside the shipped code: an instance's call to the ledger that does not arrive (`wrap.mjs`), and SQLite triggers put into the ledger's own database through the local runtime's inspection of a Durable Object's storage. That inspection adds one table of its own to the database, `__miniflare_do_name`, which no deployment has. Every value is synthetic.
