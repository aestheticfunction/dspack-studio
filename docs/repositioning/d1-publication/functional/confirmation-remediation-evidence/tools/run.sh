#!/usr/bin/env bash
# run.sh <artifact> <port> <tag> <installed|ci-like> <rv-091|rv-10> <spec> [ENV=...]: one of the reviewer's probes, unedited, on an artifact copied aside
S=/tmp/claude-0/s/651311929823/scratchpad; cd /home/user/dspack-studio
art=$1 port=$2 tag=$3 font=$4 project=$5 match=$6; shift 6; for kv in "$@"; do export "$kv"; done
[ $font = ci-like ] && export FONTCONFIG_FILE=$S/fc/few.conf
export RV_FONT=$font RV_NOTES=$S/cfr/notes/$tag.jsonl RV_MATCH=zz-review/$match RV_RESULTS=$S/pw/rv-$tag RV_OUT=$art RV_PORT=$port RV_WORKERS=${RV_WORKERS:-1}; rm -f $RV_NOTES
npx playwright test --config zz-review.playwright.config.ts --project=$project 2>&1 | sed -u -E 's/\x1b\[[0-9;]*m//g' > $S/cfr/logs/$tag.txt
echo "== $tag: $(grep -E '^ +[0-9]+ (passed|failed|skipped|did not run)' $S/cfr/logs/$tag.txt | tr -s ' ' | paste -sd';')"; grep -E '✘' $S/cfr/logs/$tag.txt | sed -E 's/.*› //' | cut -c1-150; true
