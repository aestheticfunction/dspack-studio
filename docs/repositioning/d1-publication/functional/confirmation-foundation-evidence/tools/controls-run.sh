#!/usr/bin/env bash
# controls-run.sh <port> <names...>: the shared spec, two shards, against each control's artifact, one after the other
S=/tmp/claude-0/s/651311929823/scratchpad; P=$1; shift
G="${NCG:-Q1 (State|Restore|Structure|Discard the outline|Remove step).*(844x390|320x568)|Q2 (State|Withdraw|Discard the outline)|Q3 (State|Remove step|Discard a draft)|Q4 (State|A data|Discard the outline).*(390x844 tap|Enter)|Q4 Remove this.*320x568 tap|Q5|Q6 (360|320)|Q7}"
for n in "$@"; do
  while [ ! -f $S/serve/apps/composer/nc-$n/index.html ]; do sleep 3; done; sleep 2
  $S/tools/spec.sh nc-$n $P nc-$n 2 composer-confirmations.spec.ts -g "$G" > $S/nc/$n.txt 2>&1; P=$((P+3)); head -1 $S/nc/$n.txt
done
