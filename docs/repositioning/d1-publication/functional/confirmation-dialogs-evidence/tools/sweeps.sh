#!/usr/bin/env bash
# sweeps.sh <artifact> <group>: the shared spec's repeated presses, beyond the sizes, gaps and pinches the suite itself runs; four shards at a time. Groups: a to g
S=/tmp/claude-0/s/402669601576/scratchpad; A=$1; O=$S/sweeps; mkdir -p $O
run() { local tag=$1 port=$2 grep=$3; rm -f $O/$tag.jsonl; EXTRA= CSA_OBS=$O/$tag.jsonl bash $S/tools/spec.sh $A $port sw-$tag 4 composer-confirm-dialogs.spec.ts -g "$grep" > $O/$tag.txt; cat $O/$tag.txt; }
case $2 in
 a) CSA_SIZES='[["280x653","tap",[0.1,0.5,0.95]],["360x640","tap",[0.2,0.8]],["640x320","tap",[0.5]],["768x1024","tap",[0.3,0.9]]]' run widths 5800 "M1 " ;;
 b) CSA_SIZES='[["1024x480","mouse",[0.2,0.8]],["1920x1080","mouse",[0.2,0.9]],["390x844","mouse",[0.5]]]' run widths-mouse 5810 "M1 "
    CSA_WIDE=1 run more-acts 5820 "M3 .*(280x653|320x568)|M4 .*(320x568|844x390|768x1024)|M6 .*(844x390|1440x900)" ;;
 c) CSA_MOTION=reduce run reduced-motion 5830 "M1 .*(320x568|844x390)|M2 |M4 .*(tap|mouse)" ;;
 d) CSA_GAPS='[1000, 3000]' CSA_SIZES='[["390x844","tap",[0.5]]]' run long-gaps 5840 "M1 "
    CSA_CPU=4 CSA_SIZES='[["390x844","tap",[0.35,0.65]],["1440x900","mouse",[0.5]]]' run cpu-4 5850 "M1 " ;;
 e) CSA_PINCH='[1.5]' run pinch-1.5 5860 "M2 |M7 "; CSA_PINCH='[3]' run pinch-3 5870 "M2 |M7 " ;;
 f) export FONTCONFIG_FILE=$S/fc/ci.conf # drawn as CI draws it: DejaVu and Liberation only
    run ci-fonts 5880 "M1 .*(320x568|390x844|844x390)|M3 |M7 " ;;
 g) FONTCONFIG_FILE=$S/fc/ci.conf PROJECT=composer-experimental-a2ui-1.0 run ci-fonts-a2ui-1.0 5890 "M1 .*(320x568|390x844)|M3 .*390x844|M7 " ;;
esac
