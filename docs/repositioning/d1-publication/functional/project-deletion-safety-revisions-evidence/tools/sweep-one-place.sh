#!/usr/bin/env bash
# sweep-one-place.sh <label> <port> <out dir>: this increment's one-place probe, 4 processes abreast
cd /home/user/dspack-studio/docs/repositioning/d1-publication/functional/project-deletion-safety-revisions-evidence/probes; export PLAYWRIGHT_BROWSERS_PATH=/tmp/claude-0/s/388941644046/scratchpad/pw; L=$1 B=http://127.0.0.1:$2 O=$3; mkdir -p $O
r () { PDS_LABEL=$L PDS_BASE=$B timeout 1500 node one-place.mjs "${@:2}" > $O/$L-$1.txt 2>&1; }
{ r 1 280x653,320x568,360x640,375x548 60 --seed=1; r 5 1024x768,844x390 60 --scale=2 --seed=5; } &
{ r 2 390x844,412x915,540x720,600x960 60 --seed=2; r 6 768x1024,390x844 60 --scale=2.5 --seed=6; } &
{ r 3 640x360,844x390,1024x480,1024x768 60 --seed=3; r 7 1024x768,844x390 60 --scale=3 --seed=7; } &
{ r 4 768x1024,1280x720,1440x900,1920x1080,2560x1440 50 --seed=4; r 8 1024x768,390x844 50 --text=2 --seed=8; r 9 1024x768,1280x720 50 --zoom=0.5 --seed=9; r 10 412x915,1024x768 50 --no-anchor --seed=10; r 11 1024x768,844x390 40 --scale=2 --no-anchor --seed=11; } &
wait; cat $O/$L-*.txt | grep TOTAL
