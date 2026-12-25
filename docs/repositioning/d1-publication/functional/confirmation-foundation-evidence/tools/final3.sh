#!/usr/bin/env bash
# final3.sh: at the last application commit, 71b0edff: the shared spec at both A2UI versions, what opens a question, a panel or an editor in the existing suite, the sweeps, narrow windows, the second review's probe
S=/tmp/claude-0/s/651311929823/scratchpad; cd /home/user/dspack-studio; A=fin3-experimental; say() { date -u +"$1 %H:%M:%S"; }
mkdir -p $S/passing3 $S/regression3; rm -f $S/passing3/* 
say shared091; CSA_OBS=$S/passing3/observations-a2ui-0.9.1.jsonl $S/tools/spec.sh $A 3900 q091 4 composer-confirmations.spec.ts > $S/passing3/run.txt
say shared10; CSA_OBS=$S/passing3/observations-a2ui-1.0.jsonl PROJECT=composer-experimental-a2ui-1.0 $S/tools/spec.sh $A 3910 q10 4 composer-confirmations.spec.ts >> $S/passing3/run.txt
say sweeps; $S/tools/sweeps.sh $A
say again091; $S/tools/spec.sh $A 3920 r091c 4 "$AGAIN" > $S/regression3/experimental-a2ui-0.9.1-again.txt
say narrow; EXTRA=zz-csa-narrow.spec.ts CSA_NARROW=$S/sweeps/narrow.jsonl $S/tools/spec.sh $A 4300 nar 4 none | tee $S/sweeps/narrow.txt
say end
