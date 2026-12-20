# Interaction readiness evidence (I4, RU-RL-1, RU-RL-1a)

Evidence for [../INTERACTION-READINESS.md](../INTERACTION-READINESS.md). Every value in it is synthetic. Nothing here is
run by any suite: the specs under `baseline/probes/` and `tools/` were copied into `e2e/` only for the runs recorded,
and removed after.

| Directory | What |
|---|---|
| `identity/` | Baseline identities; every checksum manifest verified from a clean extract |
| `production/` | Read-only production readings (GET requests only) |
| `baseline/` | Composer units at the baseline; the exploration probes of the three findings at the baseline's artifact, and what they found |
| `tools/` | The local Playwright wrapper (this container's Chromium; trace off; output outside the repository), the manifest verifier and the read-only Cloudflare reading |
