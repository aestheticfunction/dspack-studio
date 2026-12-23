# routes.sh <artifact> <out dir> <base port>: zz-x-routes at both versions, four runs side by side
S=/tmp/claude-0/s/425343739498/scratchpad; A=$1; O=$2; P=$3; mkdir -p $O
for V in "composer-experimental 0.9.1" "composer-experimental-a2ui-1.0 1.0"; do read -r PR VV <<<"$V"; rm -f "$O/routes-$VV.jsonl"
 (IS_OBS=$O/routes-$VV.jsonl PROBES=$S/x/probes $S/tools/pw.sh $A $P $PR 2 zz-x-routes.spec.ts > $O/routes-$VV.txt 2>&1) & P=$((P+1)); done; wait; echo ROUTES-DONE
