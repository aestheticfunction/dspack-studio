# Production Journey Deletion Safety: evidence (PJS-1)

Evidence for [../JOURNEY-DELETION-SAFETY.md](../JOURNEY-DELETION-SAFETY.md). Every project here is disposable, made in a fresh browser profile, on a built artifact served on loopback; the probes refuse any other address. Nothing here is run by any suite.

"main" is `2cbb171`; "8289b1a" the correction as first made, which scrolled the page to its question; "4fb5f06" the last commit that changes the application; "a455bd3" the last that changes a test.

| Directory | What |
|---|---|
| `baseline/` | The defect at main, on its three artifacts: one press, by mouse, tap, Enter and Space |
| `failing-first/` | The tests at main: `default`, `exp` and `local` as first committed (`cee8a9d2`); `final-default`, as they ended |
| `passing/` | At `4fb5f06`: the spec on the three artifacts (`spec-*`); `sweep/`, every gap with every hold, contact and count; `scrolled.txt`, the page scrolled by hand between presses; `foot.txt`, the page at its foot; `bytes.txt`, what the same deletion stores at main and here. `at-8289b1a/`: the sweep that found the first correction's fault |
| `controls/` | Each negative control's one change (`*.diff`, against `4fb5f06`) and the tests that failed for it (`*.txt`); `summary.txt`. `d7-comes-back` was caught by none. `d6-page-not-held-made-wrongly/`: the first form of that control |
| `regression/` | `pnpm test`, `pnpm -r typecheck` and the browser suites; the experimental suite in part: the specs that open Preview, and a whole run stopped by hand |
| `isolation/` | The builds and guards, and the three artifacts against main's, by `what-changed.py`: a copy of `../project-deletion-safety-evidence/isolation/what-changed.py` that looks for Preview's module instead of the Projects page's |
| `pictures/` | Before, asked and after, at three sizes, and pinched |
| `production/` | Read-only production readings (GET only), before the work and before the push |
| `identity/` | Every checksum manifest verified from a clean extract |
| `probes/`, `tools/` | The probes, and the scripts that built, ran and summed. The paths are this session's |

To run a probe: `node tools/serve.mjs <artifact directory> <port>`, then `PJS_BASE=http://127.0.0.1:<port> node probes/<name>.mjs`, with `PJS_BUILD=experimental` for the experimental and local-only artifacts; each says at its top what it takes.
