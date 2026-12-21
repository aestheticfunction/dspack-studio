# Interaction readiness evidence (I4, RU-RL-1, RU-RL-1a)

Evidence for [../INTERACTION-READINESS.md](../INTERACTION-READINESS.md). Every value in it is synthetic. Nothing here is
run by any suite: the specs under `baseline/probes/` and `tools/` were copied into `e2e/` only for the runs recorded,
and removed after.

| Directory | What |
|---|---|
| `identity/` | Baseline identities; every checksum manifest verified from a clean extract |
| `production/` | Read-only production readings (GET requests only) |
| `baseline/` | Composer units at the baseline; the exploration probes of the three findings at the baseline's artifact, and what they found |
| `failing-first/` | Step 2: the new unit tests and the new browser spec (`e2e/composer-interaction-readiness.spec.ts`, both A2UI versions) at the baseline's code and artifact, before any source change: each run's output, a per-test summary of the first failing assertion, and the spec's observations (`IR_OBS`) |
| `repeated/` | RL1a-AC2's evidence runs: test A2 with 400 Enter and 400 click presses per design system and A2UI version (1,600 of each), at the baseline's artifact and at the head's (`e7d8ec5`, whose RU-RL-1a code is the code head's), each run's output and its observations |
| `step-3/` | Step 3, while the corrections were built (record section 3.9): the first run at the head of the first build of I4 (not committed); the second build's passing runs and observations at `e7d8ec5`, superseded; the probe outside Composer that shows Chromium scrolls a newly focused element into view before it dispatches `focusin` (`probe-focus-order/`) |
| `passing/` | Step 4: the spec at the code head `150807a` in both A2UI versions, once and repeated five times (`--repeat-each=5`), against the head's artifact from `isolation/build-both.sh`; the Composer units at the code head; the spec's observations |
| `negative-controls/` | Step 4, in three runs (`run-1-at-e7d8ec5/`: every RU-RL-1 and RU-RL-1a control, the two unit controls, and I4's against the second build, superseded for I4; `run-2-i4-at-d13dad2/` and `run-3-i4-at-150807a/`: I4's against the final build): each control's one change (`*.diff`), its build's output, and the targeted tests' results in both A2UI versions; the baseline's source files rebuilt under the spec as it then stood (`baseline-sources-*`); each run's `summary.txt`; `controls.py` and `nc.sh`, the scripts that applied and ran them |
| `regression/` | Step 5: `pnpm test` and `pnpm -r typecheck`; every browser suite at the code head |
| `isolation/` | Step 5: the default, experimental and local-only artifacts at the base and the head compared; the tools copied from `recovery-ux-evidence/isolation/` (`build-both.sh` and `explain-chunks.py` adapted in their paths, base and marker only) and their outputs; two new tools for a change that renumbers a chunk, `pair-chunks.py` (every file paired and compared module by module) and `webpack-runtime-renumbered.py`, and their outputs |
| `tools/` | The local Playwright wrapper (this container's Chromium; trace off; output outside the repository), the manifest verifier and the read-only Cloudflare reading |
