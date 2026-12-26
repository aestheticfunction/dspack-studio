#!/usr/bin/env bash
# controls-run.sh <port> <names...>: for each control, the tests controls.py names for it, against that control's artifact. The corrected artifact passes them all (passing/)
S=/tmp/claude-0/s/402669601576/scratchpad; P=$1; shift
for n in "$@"; do
  while [ ! -f $S/serve/apps/composer/nc-$n/index.html ]; do sleep 3; done; sleep 1
  EXTRA= bash $S/tools/spec.sh nc-$n $P nc-$n 1 composer-confirm-dialogs.spec.ts -g "$(python3 $S/tools/controls.py grep $n)" > $S/nc/$n.txt 2>&1; P=$((P+3)); echo "$n $(head -1 $S/nc/$n.txt)"
done
