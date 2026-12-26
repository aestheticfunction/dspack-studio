#!/usr/bin/env bash
# spec.sh <artifact> <port> <tag> <shards> <spec,...> [playwright args]: specs of the experimental suite against one artifact copied aside, on loopback, in shards at the same time
S=/tmp/claude-0/s/651311929823/scratchpad; cd ${ROOT:-/home/user/dspack-studio}
art=$1; port=$2; tag=$3; n=$4; specs=$5; shift 5
export SCRATCH=$S CFG=${CFG:-playwright.composer-experimental.config.ts} PROJECT=${PROJECT-composer-experimental} ART=$art ONLY=$specs WORKERS=1
for i in $(seq 1 $n); do
  ( TAG=$tag-$i WPORT=$((port+i)) npx playwright test -c $S/tools/wrapper.config.ts --shard=$i/$n "$@" 2>&1 | sed -u -E 's/\x1b\[[0-9;]*m//g' > $S/logs/$tag-$i.txt ) &
done; wait
echo "== $tag: $(for i in $(seq 1 $n); do grep -E '^ +[0-9]+ (passed|failed|flaky|skipped|did not run)' $S/logs/$tag-$i.txt; done | tr -s ' ' | sed 's/ (.*//' | awk '{a[$2]+=$1} END {for (k in a) printf "%s %d  ", k, a[k]}')"
grep -hE "✘" $S/logs/$tag-?.txt | sed -E 's/\[composer-[^]]*\] › (e2e\/)?//' | cut -c1-210
grep -hE "^Error" $S/logs/$tag-?.txt | head -3; true
