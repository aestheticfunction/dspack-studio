# Independent acceptance review of A7 hosted readiness (PR #207)

The review of candidate `fd2e5dc798987322b10d8248927ae68ad9889940` against `main` at `92c73fa24ad71c8b0edda37e137b8698c1d3bcd3`, made on 29 December 2026 and kept on its own documentation branch, apart from the candidate. **Disposition: ACCEPT**, of the implementation. The review, its findings and what it did not do are in [REVIEW.md](REVIEW.md).

**It is an acceptance of the implementation only.** It is not operational readiness, activation of Pilot A, a paid call, a model choice or public promotion. Nothing here was run on Cloudflare: every result about shutdown, rollback and version times is from the Workers runtime run locally with a synthetic provider. The rehearsal on Cloudflare itself (`functional/PILOT-A-OPERATIONS.md`, section 9) is still to be done, and is mandatory before any paid call.

Nothing here changes the candidate. This branch starts from `main` and adds this folder only; the candidate's own records (`functional/A7-HOSTED-READINESS.md`, `functional/PILOT-A-OPERATIONS.md`, `functional/A7-CORRECTIONS.md` and the rest) are named by path and are on the candidate, not on this branch. The probes were run from untracked copies inside scratch checkouts of the candidate and are kept here as they were run. Paths in them are this session's.

| | |
|---|---|
| [REVIEW.md](REVIEW.md) | The disposition, the identities, the owner's decisions in order, each review priority, the findings by kind with what each blocks, what was not completed |
| [skills.md](skills.md) | gstack, pstack and tstack: the revisions read, the files' hashes, and what was applied |
| [ci/](ci/) | The four CI attempts of the pull request and `main`'s run: `runs.txt` (jobs, steps, counts, the three failures, logs and artifacts against the owner's archive), GitHub's answers under `api/`, and each job's log as GitHub served it under `logs/` |
| [probes/pilot/](probes/pilot/), [outputs/pilot/](outputs/pilot/) | The pilot Worker in the Workers runtime behind this review's own wrapper, keys and synthetic provider: authorization, shutdown and rollback, spending, the deploy guard, the probes' own negative controls, the local runtime's version-metadata binding, and the candidate's H-5 page spec |
| [probes/benchmark/](probes/benchmark/), [outputs/benchmark/](outputs/benchmark/) | The benchmark harness on its synthetic stub with the network refused: scope, gates, behaviour under faults, the blinded sheet, an independent recomputation. `00-INDEX.txt` |
| [probes/restore/](probes/restore/), [outputs/restore/](outputs/restore/) | Concurrent restores and Finish restoring; the lock; the negative control |
| [probes/q2-ro2/](probes/q2-ro2/), [outputs/q2-ro2/](outputs/q2-ro2/) | The Q2 and RO-2 test corrections under controlled timing, with faulty builds as controls. `README.txt` |
| [probes/integrity/](probes/integrity/), [outputs/integrity/](outputs/integrity/) | Identities, manifests, clean-checkout builds and guards, the default artifact compared, isolation, the diff's scope, the decisions reconciled, Cloudflare and production read by GET. `README.txt`. The account id appears nowhere |
| `SHA256SUMS` | Every file here but itself |

## To run a probe of the pilot Worker again

In a checkout of the candidate with its dependencies installed, copy `probes/pilot/*.mjs` into a new folder inside `apps/composer/` (so that the Worker's own imports resolve) and run one with Node 22: `node auth.mjs`, `node shutdown.mjs`, `node spend.mjs`, `node config-tamper.mjs`, `node runtime-metadata.mjs`. Each prints one line for each check and a total. To see a probe fail, give `REVIEW_MUTATE` as in `outputs/pilot/probe-controls.txt`: it removes one rule from the bundle before it runs, and changes no file.

Chromium on Linux for every page run. Every value is synthetic. No model was called, no Cloudflare resource was created or changed, and nothing was paid.
