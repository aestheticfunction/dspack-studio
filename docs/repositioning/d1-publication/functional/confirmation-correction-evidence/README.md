# The correction of CSA-1 after CI failed: evidence

Evidence for [../CONFIRMATION-FOUNDATION.md](../CONFIRMATION-FOUNDATION.md), sections 20 to 27. The evidence of sections 1 to 19 is in [../confirmation-foundation-evidence/](../confirmation-foundation-evidence/), unchanged.

"Failed" is CI's head `94e2ed7c`, whose application is `71b0edff`'s. "Corrected" is `d00030c5`. "main" is `73948438`. "CI's fonts" (`ci-fonts`) are CI's font settings reproduced here (`tools/ci-like-fonts.conf`: only DejaVu and Liberation are installed); "own fonts" are this machine's. The build is the **experimental artifact** unless a file says otherwise. All data is disposable, on loopback; nothing here is run by any suite.

| Directory | What |
|---|---|
| `failed-ci/` | CI run 51852296198, attempt 1, as it was: the run, its jobs and log; my account of it, and the reproduction made before the correction was authorized. Its own checksums are in it |
| `before/` | The four tests at the failed head with CI's fonts, at both A2UI versions; the new test `Q8` at the failed head and at main |
| `cause/` | Every placement considered for the canvas's control, at every scroll position, under both font settings, from an instrumented scratch build |
| `found/` | What the drafts of the correction got wrong, before the commit |
| `after/` | The corrected build. `stopped/` holds the parts of runs I stopped for time, and what they had done |
| `scrolled/` | Pressed, the panel scrolled, pressed again: main, failed and corrected; `summary.txt` |
| `probe/` | The second review's probe, unedited, at the affected sizes: `D` mouse, `DT` tap, `K` keys, `A` aimed at |
| `controls/` | Each negative control's one change, and the tests that failed for it |
| `f7/` | The second review's window probe, unedited, at normal speed |
| `local-only/` | What CI never reached at the failed head, and approvals in a project on the local-only build |
| `unit/` | `pnpm test`, in summary, and the one test that ran out of time, alone |
| `isolation/` | The three builds and their guards; each artifact against main's |
| `pictures/` | The canvas's question with CI's fonts at main, failed and corrected, each labelled with its build and commit |
| `production/` | A read-only reading (GET only) before the push |
| `baseline/` | Every checksum manifest, verified from a clean extract |
| `tools/` | The probes and scripts. Their paths are this session's |
