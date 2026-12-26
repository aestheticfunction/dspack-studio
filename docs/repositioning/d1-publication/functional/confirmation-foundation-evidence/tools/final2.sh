#!/usr/bin/env bash
# final2.sh: the last part of final.sh, started before the slowest shard of the suite at A2UI 1.0 had ended: the controls, the sweeps, narrow windows, the second review's probe
S=/tmp/claude-0/s/651311929823/scratchpad; cd /home/user/dspack-studio; A=fin2-experimental; say() { date -u +"$1 %H:%M:%S"; }
say controls; set -- $(python3 -I $S/tools/controls.py list); X=(); Y=(); i=0; for n in "$@"; do ((i++ % 2)) && Y+=($n) || X+=($n); done
$S/tools/controls-run.sh 4000 "${X[@]}" & $S/tools/controls-run.sh 4060 "${Y[@]}" & wait
say sweeps; $S/tools/sweeps.sh $A
say narrow; EXTRA=zz-csa-narrow.spec.ts CSA_NARROW=$S/sweeps/narrow.jsonl $S/tools/spec.sh $A 4300 nar 4 none | tee $S/sweeps/narrow.txt
say review; $S/tools/review-probe.sh $A here 4200
say end
