# Project Deletion Safety, targeted revisions: evidence (PDS-TR-1 and PDS-TR-2)

Evidence for [../PROJECT-DELETION-SAFETY.md](../PROJECT-DELETION-SAFETY.md), sections 17 to 29. The evidence of sections 1 to 16 is in [../project-deletion-safety-evidence/](../project-deletion-safety-evidence/), untouched, and the independent review is in
[../../project-deletion-safety-review/](../../project-deletion-safety-review/), unedited. Every project here is disposable, made in a fresh browser profile, on a built artifact served on loopback. Nothing here is run by any suite.

"172449a" is the reviewed head; "00bf1b1" the correction as first made, which puts the page back; "8029ce9" the last commit that changes the application, after which project cards do not lift. "Corrected" in a file's name is the build its directory names.

| Directory | What |
|---|---|
| `failing-first/` | The new tests at `172449a`: the 37 written before the correction (`new-tests-*`), the 40 of D15 to D18 as they ended (`final-tests-*`), and D19, there and at `00bf1b1`. `one-place/`: this increment's sweep at `172449a` |
| `passing/` | At `8029ce9`: the whole spec, twice (`spec-*`; the third run is in `regression/smoke.txt`), its observations, and `one-place/`, the sweep. `at-00bf1b1/`: the spec three times, and the sweep's first run, which found the lift |
| `gap/` | Taps between Remove and the buttons around it, at the three builds |
| `another-card/` | Remove pressed while another card's question, or a Rename field (`rename-field-*`, places more than 1 px off only), is open (PDS-RL-10), at `172449a` and `8029ce9` |
| `asking/` | Where the question opens, `172449a` against `00bf1b1` (PDS-D12) |
| `review-probes/` | The review's own probes, unedited, at `8029ce9` and in full at `00bf1b1`. `pinch-again/`: one size three times more |
| `controls/` | Each negative control's one change (`*.diff`, against `00bf1b1`) and its run; n09's is `00bf1b1` itself against `8029ce9`; `*-d17-final.txt`, D17 as it ended; `summary.txt`; the original 22 compared with the runs recorded before |
| `regression/` | `pnpm test`, `pnpm -r typecheck` and every browser suite. The two `*-on-a-busy-machine.txt`, `*-at-4b1aaab.txt` and `*-at-00bf1b1.txt` are kept beside the runs that count |
| `isolation/` | The builds, and the three artifacts against `main`'s; the default one against `172449a`'s too. By `../project-deletion-safety-evidence/isolation/what-changed.py` |
| `production/` | Read-only production readings (GET only), before and after, and the SHA-256 of every file served |
| `ci/` | The first attempt's failure at `172449a` (RO-2), the request of the rerun, the 40 runs of that test alone, and production read after CI. The job logs of both attempts are in the review, `outputs/ci/` |
| `identity/` | Every checksum manifest verified from a clean extract |
| `probes/`, `tools/` | The probes, which refuse any address that is not loopback, and the scripts that ran and summed them. The paths are this session's |

To run a probe: `node ../project-deletion-safety-evidence/probes/serve.mjs <artifact directory> <port>`, then `PDS_BASE=http://127.0.0.1:<port> node probes/<name>.mjs`; each says at its top what it takes.
