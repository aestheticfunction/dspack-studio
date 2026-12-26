S=/tmp/claude-0/s/651311929823/scratchpad; export EXTRA=zz-q9-project.spec.ts FONTCONFIG_FILE=$S/fc/few.conf
for x in "final-local p9-local-before" "cfr-local p9-local" "cfr-experimental p9-experimental"; do set -- $x; export CSA_OBS=$S/cfr/obs-$2.jsonl; rm -f $CSA_OBS; $S/tools/spec.sh $1 9941 $2 1 none; done
