#!/usr/bin/env bash
# final.sh: at the final commit: the shared spec at both A2UI versions; the rest of the suite at 1.0; at 0.9.1 again what opens an approval question; then the controls, the sweeps, the second review's probe, narrow windows, what is stored
S=/tmp/claude-0/s/651311929823/scratchpad; cd /home/user/dspack-studio; A=fin2-experimental; say() { date -u +"$1 %H:%M:%S"; }
until grep -q "local guard" $S/iso/builds-here.txt && grep -q "== r091" $S/regression/experimental-a2ui-0.9.1.txt; do sleep 3; done
say shared; rm -f $S/passing/*
CSA_OBS=$S/passing/observations-a2ui-0.9.1.jsonl $S/tools/spec.sh $A 3900 p091 4 composer-confirmations.spec.ts > $S/passing/run.txt
CSA_OBS=$S/passing/observations-a2ui-1.0.jsonl PROJECT=composer-experimental-a2ui-1.0 $S/tools/spec.sh $A 3910 p10 4 composer-confirmations.spec.ts >> $S/passing/run.txt
say again091; $S/tools/spec.sh $A 3920 r091b 4 "$AGAIN" > $S/regression/experimental-a2ui-0.9.1-again.txt
say rest10; ALL=$(grep -o 'composer-[a-z0-9-]*\.spec\.ts' playwright.composer-experimental.config.ts | sort -u | grep -v composer-confirmations | paste -sd,)
PROJECT=composer-experimental-a2ui-1.0 $S/tools/spec.sh $A 3930 r10 4 "$ALL" > $S/regression/experimental-a2ui-1.0.txt
say controls; set -- $(python3 -I $S/tools/controls.py list); X=(); Y=(); i=0; for n in "$@"; do ((i++ % 2)) && Y+=($n) || X+=($n); done
$S/tools/controls-run.sh 4000 "${X[@]}" & $S/tools/controls-run.sh 4060 "${Y[@]}" & wait
say sweeps; $S/tools/sweeps.sh $A
say narrow; EXTRA=zz-csa-narrow.spec.ts CSA_NARROW=$S/sweeps/narrow.jsonl $S/tools/spec.sh $A 4300 nar 4 none | tee $S/sweeps/narrow.txt
say review; $S/tools/review-probe.sh $A here 4200
say end
