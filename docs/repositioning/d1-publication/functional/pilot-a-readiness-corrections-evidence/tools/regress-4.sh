#!/bin/bash
# Beside the experimental suite: the local-only, real-agent, agent-mode and smoke suites.
S=/tmp/claude-0/s/433716286638/scratchpad; cd /home/user/dspack-studio; O=$S/out/regress; P=$O/progress.txt
C="pnpm exec playwright test --config $S/tools/rr.config.mts"
step() { local n=$1; shift; "$@" > $O/$n.log 2>&1; local c=$?; echo "$(date -u +%H:%M:%S) $n exit $c" >> $P; }
step local env CFG=playwright.composer-local.config.ts TAG=local $C
step agent-experimental env CFG=playwright.composer-agent-experimental.config.ts TAG=agx $C
step agent env CFG=playwright.composer-agent.config.ts TAG=ag $C
step smoke env CFG=playwright.composer-smoke.config.ts TAG=smoke $C
echo "$(date -u +%H:%M:%S) done: the other suites" >> $P
