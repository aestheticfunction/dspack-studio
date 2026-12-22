#!/bin/bash
# regress.sh <file> <cfg> <project or ""> <workers or ""> <port or ""> [playwright args]: one browser suite, or a shard of one,
# at the head's artifacts. With a port, the experimental artifact is served from its copy (tools/wrapper.config.ts, ART).
cd /home/user/dspack-studio; S=/tmp/claude-0/s/425343739498/scratchpad; R=$PWD/docs/repositioning/d1-publication/functional/inspector-safety-withdrawal-evidence/regression; mkdir -p $R
F=$1 C=$2 P=$3 W=$4 O=$5; shift 5; export SCRATCH=$S CFG=$C PROJECT=$P WORKERS=$W TAG=reg-$F; [ -n "$O" ] && export WPORT=$O ART=w-experimental
{ echo "# $C${P:+, project $P} $* at $(git rev-parse --short=7 HEAD), through tools/wrapper.config.ts"; timeout 3400 pnpm exec playwright test --config $S/tools/wrapper.config.ts --reporter=list "$@" 2>&1; echo "EXIT $?"; date -u; } > $R/$F.txt
echo "$F: $(grep -E '^\s+[0-9]+ (passed|failed|flaky|skipped|did not run)' $R/$F.txt | tr -s ' ' | tr '\n' ' ')"
