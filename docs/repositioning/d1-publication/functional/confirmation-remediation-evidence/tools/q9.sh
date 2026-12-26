# q9.sh <artifact> <port> <tag> <ci-like|installed> <091|10> [grep] [shards]
S=/tmp/claude-0/s/651311929823/scratchpad
[ $4 = ci-like ] && export FONTCONFIG_FILE=$S/fc/few.conf
[ $5 = 10 ] && export PROJECT=composer-experimental-a2ui-1.0
export CSA_OBS=$S/cfr/obs-$3.jsonl; rm -f $CSA_OBS
$S/tools/spec.sh $1 $2 $3 ${7:-1} composer-confirmations.spec.ts -g "${6:-Q9}"
