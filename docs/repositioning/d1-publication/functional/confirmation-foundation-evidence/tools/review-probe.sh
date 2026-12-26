#!/usr/bin/env bash
# review-probe.sh <artifact> <label> <port>: the second review's own probe, unedited, on the confirmations of CSA-1 it names: repeated by mouse (D) and tap (DT), by key (K), aimed at (A)
S=/tmp/claude-0/s/651311929823/scratchpad; mkdir -p $S/review; rm -f $S/review/$2-*.jsonl
export EXTRA=zz-accept-is.spec.ts ACCEPT_ROUTES=state-remove-dependents,state-remove-alone,withdraw-sample,withdraw-project,restore-sample,restore-project,playground-withdraw,menu-withdraw-sample,menu-withdraw-project,menu-restore-sample,menu-restore-project,canvas-restore-sample ACCEPT_SIZES=320x568,390x844,844x390,1440x900
for part in D DT K A; do ACCEPT_PART=$part ACCEPT_OBS=$S/review/$2-$part.jsonl $S/tools/spec.sh $1 $3 rv-$2-$part 4 none | tee $S/review/$2-$part.txt; done
