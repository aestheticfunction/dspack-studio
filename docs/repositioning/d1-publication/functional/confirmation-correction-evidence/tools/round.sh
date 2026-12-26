#!/usr/bin/env bash
# round.sh <artifact> <tag> <port>: the four tests of CI and the width test, both font settings, both A2UI versions
S=/tmp/claude-0/s/651311929823/scratchpad; rm -f $S/fix/$2-*.jsonl
$S/fix/four.sh $1 $2 $3 composer-inspector-safety.spec.ts,composer-confirmations.spec.ts -g "(E3|M3) [0-9x]+ |Q8 "
