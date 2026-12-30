#!/bin/bash
# repeat.sh <label> <repeats> <busy loops>: the unchanged "R8, N4" test, both builds at the same time, one worker each.
S=/tmp/claude-0/s/476556512240/scratchpad; R=$S/rep; cd /home/user/dspack-studio; export PLAYWRIGHT_BROWSERS_PATH=$S/pw CI=1
L=$1; N=$2; B=$3; mkdir -p $R/out/$L; pids=(); srv=(); w=()
for i in 0 1; do d=(after before); PORT=$((4101+i)) COMPOSER_OUT_DIR=${d[$i]} node $R/e2e/serve-composer.mjs > /dev/null 2>&1 & srv+=($!); done; sleep 1
for i in 1 2; do echo "port 410$i index $(curl -s localhost:410$i/ | sha256sum | cut -c1-16)" >> $R/out/log.txt; done
for ((i=0;i<B;i++)); do node -e 'for(;;){}' & pids+=($!); done
echo "$(date -u +%T) $L start, $N repeats each, $B busy loops, load $(cut -d' ' -f1 /proc/loadavg)" >> $R/out/log.txt
for p in after before; do
  ( REP_OUT=$R/out/$L/results-$p PLAYWRIGHT_JSON_OUTPUT_NAME=$R/out/$L/$p.json pnpm exec playwright test --config $R/rep.config.ts --project $p --trace off --reporter json -g "R8, N4" --repeat-each $N > $R/out/$L/$p.out 2>&1; echo "$(date -u +%T) $L $p exit $?" >> $R/out/log.txt ) & w+=($!)
done
wait ${w[@]}; ((B)) && kill ${pids[@]} 2>/dev/null; kill ${srv[@]}; echo "$(date -u +%T) $L end, load $(cut -d' ' -f1 /proc/loadavg)" >> $R/out/log.txt
