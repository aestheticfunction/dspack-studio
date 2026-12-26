#!/usr/bin/env bash
# sweeps.sh <artifact>: the shared spec's repeated presses, beyond the sizes, gaps and pinches the suite itself runs; four shards at a time
S=/tmp/claude-0/s/651311929823/scratchpad; A=$1; O=$S/sweeps; mkdir -p $O; rm -f $O/*
run() { local tag=$1 port=$2 grep=$3; CSA_OBS=$O/$tag.jsonl $S/tools/spec.sh $A $port sw-$tag 4 composer-confirmations.spec.ts -g "$grep" | tee $O/$tag.txt; }
CSA_SIZES='[["280x653","tap",[0.1,0.5,0.95]],["360x640","tap",[0.2,0.8]],["390x844","tap",[0.1,0.5,0.95]],["768x1024","tap",[0.3,0.9]],["1024x480","mouse",[0.2,0.8]],["1920x1080","mouse",[0.2,0.9]]]' run widths 3800 "Q1 "
CSA_MOTION=reduce run reduced-motion 3810 "Q1 .*(320x568|1440x900)|Q2 "
CSA_GAPS='[500, 1000, 2000, 3000]' CSA_SIZES='[["390x844","tap",[0.6]]]' run long-gaps 3820 "Q1 "
CSA_PINCH=1.5 run pinch-1.5 3830 "Q2 "
CSA_PINCH=3 run pinch-3 3840 "Q2 "
