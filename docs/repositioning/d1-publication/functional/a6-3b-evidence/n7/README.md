# N7: the final-head CI failure, its investigation and the test correction

A6.3b.md section 19.4 is the record. Everything here is local except `../ci/a51cdd4-failure/`, which is GitHub's. Every
value in every test is synthetic. Product code and lock semantics are unchanged; only N7 in
`e2e/composer-a6-3b-tabs.spec.ts` was corrected.

| Directory | What it holds |
|---|---|
| [../ci/a51cdd4-failure/](../ci/a51cdd4-failure/) | Run 50339373413 at `a51cdd4`, conclusion failure: run and job metadata, check runs (account id written `<account>`), both job logs as GitHub served them, the failure excerpt, a summary, its own `SHA256SUMS` (written before the investigation began and copied unchanged), and production after the preview upload, read-only |
| [investigation/](investigation/) | The bounded local investigation (Option A), copied unchanged with its own `README.md` and `SHA256SUMS`. Its README's `../ci-a51-original/` is `../ci/a51cdd4-failure/` here |
| [correction/](correction/) | The corrected N7 verified: the original and corrected N7 under the same probes, three negative controls, representative load, observation of every look at the restore's lock, and the A6.3b browser specs |

**Probable cause, not confirmed.** The failing page's state was not kept by CI (the report upload found no files), and
the failure was not reproduced in 92 natural local repetitions (50 of the unmodified test, 42 of an instrumented copy). The
mechanism below exists, was observed, and reproduces CI's symptom exactly when its timing is forced; it is not proven
to be what happened in run 50339373413, nor which of its two sources acted there.

**Mechanism.** The shell renders Projects whenever no project is active, including the moment at start-up before the
open project is restored (`apps/composer/app/composer.tsx:452`, unchanged by A6.3b). A6.3b's Projects page looks for
restores that did not finish when it mounts. So a tab reloaded with a project open takes each unfinished restore's lock
briefly, unseen. In N7's second part three looks at one restore's lock fall within one to two seconds: the reloaded
tab's start-up look, this tab's start-up look, and this tab's look after the Projects click, the only one that sets the
rows. A look that finds the lock held leaves that restore alone (A6.3-ARCHITECTURE.md section 5: "Its lock is held |
Live. Left alone"), so the row is not shown on that showing. Nothing is removed, listed or changed, and the next
showing offers it.
