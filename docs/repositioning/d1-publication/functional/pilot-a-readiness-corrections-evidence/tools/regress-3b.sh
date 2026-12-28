#!/bin/bash
# After the whole experimental suite at A2UI 0.9.1: the specs around the change at 1.0, then the local-only, real-agent, agent-mode and smoke suites.
S=/tmp/claude-0/s/433716286638/scratchpad; cd /home/user/dspack-studio; O=$S/out/regress; P=$O/progress.txt
C="pnpm exec playwright test --config $S/tools/rr.config.mts"
step() { local n=$1; shift; "$@" > $O/$n.log 2>&1; local c=$?; echo "$(date -u +%H:%M:%S) $n exit $c" >> $P; }
until grep -q "\[composer-experimental-a2ui-1.0\]" $O/experimental-all.log || grep -q "experimental-all exit" $P; do sleep 2; done
tree() { local c; for c in $(pgrep -P "$1"); do tree "$c"; done; echo "$1"; }   # that run and its own processes only: other suites run beside it
for x in $(tree "$(pgrep -f "tools/regress-2.sh" | head -1)" | tac); do kill "$x" 2>/dev/null; done; sleep 3
echo "$(date -u +%H:%M:%S) the experimental suite stopped where A2UI 1.0's half begins" >> $P
step around-10 env TAG=around-10 ONLY=composer-a3-corrections.spec.ts,composer-a4-data-fields.spec.ts,composer-a5-agents.spec.ts,composer-a5-lifecycle.spec.ts,composer-authoring.spec.ts,composer-inspector-safety.spec.ts,composer-interaction-readiness.spec.ts,composer-interaction.spec.ts,composer-promotion.spec.ts,composer-states.spec.ts,composer-template.spec.ts,composer-transitions.spec.ts,composer-v2-stage.spec.ts,composer-v5-layout.spec.ts,composer-v6c.spec.ts,composer-v6e.spec.ts WPORT=3402 WORKERS=3 PROJECT=composer-experimental-a2ui-1.0 $C
echo "$(date -u +%H:%M:%S) done: experimental" >> $P
