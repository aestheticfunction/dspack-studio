#!/bin/bash
# What CI runs for the composer, here: the committed candidate's own artifacts (built in one folder with main's), the repository's configurations with this container's browser.
S=/tmp/claude-0/s/433716286638/scratchpad; cd /home/user/dspack-studio; O=$S/out/regress; mkdir -p $O; P=$O/progress.txt; echo "$(date -u +%H:%M:%S) the browser suites begin, the experimental one with 3 workers (it was stopped after about 50 tests at 2)" >> $P
C="pnpm exec playwright test --config $S/tools/rr.config.mts"
step() { local n=$1; shift; "$@" > $O/$n.log 2>&1; local c=$?; echo "$(date -u +%H:%M:%S) $n exit $c" >> $P; }
N=composer-example-fields.spec.ts,composer-text-field-words.spec.ts
step experimental-all env TAG=all WPORT=3402 WORKERS=3 $C
step local env CFG=playwright.composer-local.config.ts TAG=local $C
step agent-experimental env CFG=playwright.composer-agent-experimental.config.ts TAG=agx $C
step agent env CFG=playwright.composer-agent.config.ts TAG=ag $C
step smoke env CFG=playwright.composer-smoke.config.ts TAG=smoke $C
echo done >> $P
