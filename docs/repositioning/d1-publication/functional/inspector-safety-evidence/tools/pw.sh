#!/bin/bash
# pw.sh <artifact> <port> <project> <workers> <specs, comma-separated> [playwright args]: this increment's runner. PROBES as wrapper.config.ts.
export SCRATCH=/tmp/claude-0/s/425343739498/scratchpad
export ART=$1 WPORT=$2 PROJECT=$3 WORKERS=$4 ONLY=none EXTRA=$5; shift 5
export TAG=${TAG:-$ART-$WPORT-$PROJECT}
cd /home/user/dspack-studio && exec timeout 3400 pnpm exec playwright test --config $SCRATCH/tools/wrapper.config.ts --reporter=list "$@"
