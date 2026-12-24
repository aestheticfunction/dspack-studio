# Project Deletion Safety evidence (IS-RL-10)

Evidence for [../PROJECT-DELETION-SAFETY.md](../PROJECT-DELETION-SAFETY.md). Every project in it is disposable, made in a fresh browser profile, on a built artifact served on loopback. Nothing here is run by
any suite. "Main" is the default artifact built from `b7c2a66`'s code; "the head" is the one built at `cb00979`, the last commit that changes application code.

| Directory | What |
|---|---|
| `identity/` | Every checksum manifest verified from a clean extract, before and after |
| `production/` | Read-only production readings (GET requests only), before and after, and the SHA-256 of every file production served in both |
| `baseline/` | At main: a repeated press at 17 sizes, by width, the keyboard and leaving, a press that leaves the confirmation, and the page pinched larger |
| `failing-first/` | The spec at main: as first committed (`ff.txt`), and as changed before the correction was committed. `summary*.txt`: what each failed test failed on. `controls-at-main-with-D11.txt`: the 13 controls. `with-D12-to-D14.txt`: the tests added last |
| `passing/` | At the head: the spec three times (`spec-*.txt`); the same probes as at main; `pressed-again.txt`; `removed-twice.txt` (PDS-RL-5); `pictures/` at both |
| `review-probe/` | The independent review's `zz-accept-inventory.spec.ts`, its IS-RL-10 case, unedited, at main and at the head |
| `controls/` | Each negative control's one change (`*.diff`), its run, and `summary.txt`. `earlier-forms/`: what showed the faults of the correction's second, fourth and fifth forms, and that the fifth passed its own 56 tests, all 20 controls and the review's probe |
| `regression/` | `pnpm test`, `pnpm -r typecheck` and every browser suite, at the head |
| `isolation/` | The builds, and the three artifacts at main and the head compared: by `what-changed.py`, written here, and by the A6.2 tool, unchanged |
| `probes/` | The probes. `lib.mjs` refuses any address that is not loopback |
| `tools/` | The build and control scripts and the scripts that made the summaries. The paths are this session's |

To run a probe: `node probes/serve.mjs <artifact directory> <port>`, then `PDS_BASE=http://127.0.0.1:<port> node probes/<name>.mjs`; each says at its top what it takes.
