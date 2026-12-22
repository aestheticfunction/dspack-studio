# Inspector Interaction Safety evidence (F-5, IR-RL-5)

Evidence for [../INSPECTOR-SAFETY.md](../INSPECTOR-SAFETY.md). Every value in it is synthetic. Nothing here is run by any
suite. "Main" is the artifact built from `main`'s code (`76876aa`, whose code is `a7094c0`'s); "the head" is the artifact
of `677673b`, the last commit that changes application code.

| Directory | What |
|---|---|
| `identity/` | Every checksum manifest verified from a clean extract, before and after |
| `production/` | Read-only production readings (GET requests only), before and after |
| `baseline/` | The exploration at main before any test was written: where the confirmations come to rest, real double presses, Withdraw approval…, and `scroll-padding-top` tried by injection; its probes; `summary.txt` |
| `e-17/` | E-17 confirmed again, the preserved probe not touched |
| `failing-first/` | The spec at main, both versions: output, observations, and `failures-*.txt`, what each failed test failed on. `trials/`: the two runs before it. `t6/`: T6 at main (its first positions in `earlier-positions/`) and the caret observations |
| `passing/` | At the head, both versions: `head-*` (the new spec, 53 tests), `ir-*` (`composer-interaction-readiness.spec.ts`, unmodified), `t6-final-*`; `pictures/`; `structure-remove.jsonl`; `caret-*` and `caret-fine/` (text areas taller than the room, at main, the head and two controls). `first-version/`: the same at `75d14c1`, whose IS-D7 was then replaced |
| `repeated/` | The whole new spec as committed, three more times in each version |
| `review-walk/` | The independent review's own `zz-review-ir.spec.ts`, copied unedited into `e2e/` for the runs and removed after: Q1 in both versions, Q2, Q4 and Q5 at 0.9.1, at main and at the head |
| `controls/` | Each negative control's one change (`*.diff`), its runs in both versions, and the two summaries; `t6-final/`: r5 and r6 against T6 at its final positions |
| `regression/` | `pnpm test` and `pnpm -r typecheck`; every browser suite at the head |
| `isolation/` | The builds, and the three artifacts at main and the head compared with the tools in `../interaction-readiness-evidence/isolation/`, unchanged |
| `probes/` | The probes written after the correction: pictures and Structure's Remove (`zz-is-look`), and the caret (`zz-is-tall`, `zz-is-fine`) |
| `tools/` | The local Playwright wrapper and runners (this container's Chromium, trace off, output outside the repository; the paths are this session's), the build and control scripts, and the scripts that made the summaries |
