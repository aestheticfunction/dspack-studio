#!/bin/bash
# f7-window.sh <label> <runner> <base port>: the second review's unedited window probe, its routes and speeds side by side
S=/tmp/claude-0/s/651311929823/scratchpad; L=$1; R=$2; PORT=$3; O=$S/f7/window; mkdir -p $O
i=0
for t in ${RATES:-1}; do for r in menu-withdraw-sample menu-restore-sample menu-restore-project; do i=$((i+1))
  ( ACCEPT_THROTTLE=$t ACCEPT_ROUTES=$r ACCEPT_OBS=$O/$L-x$t-$r-observations.jsonl W=1 $R zz-accept-window.spec.ts $((PORT+i)) window-$L-$t-$r > $O/$L-x$t-$r.log 2>&1; echo "exit $?" >> $O/$L-x$t-$r.log ) &
done; wait; done
