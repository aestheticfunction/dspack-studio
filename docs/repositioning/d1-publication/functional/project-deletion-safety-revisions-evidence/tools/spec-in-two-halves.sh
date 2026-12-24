#!/usr/bin/env bash
# full.sh <artifact> <tag> <port base>: the whole deletion spec, in two halves abreast, two workers each
S=/tmp/claude-0/s/388941644046/scratchpad; A=$1 T=$2 P=$3
export PDS_OBS=$S/tr/ev/$T-observations.jsonl; rm -f $PDS_OBS
LIMIT=1500 $S/tr/run.sh $A $P $T-a ${W:-2} --shard=1/2 & LIMIT=1500 $S/tr/run.sh $A $((P+1)) $T-b ${W:-2} --shard=2/2 & wait
