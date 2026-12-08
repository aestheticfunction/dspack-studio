#!/bin/bash
cd /tmp/claude-0/s/849537705084/scratchpad/r13/scripts
: > ../logs/grid.log
for spec in "three flow.three b" "nine flow.nine s6" "twelve flow.twelve s8" "twenty flow.twenty s12" "states flow.states r" "outline flow.outline o1"; do set -- $spec
  for wh in "1440 900" "1024 768" "820 1180" "390 844"; do set -- $spec $wh
    echo "== $1 $4x$5" >> ../logs/grid.log
    DSF=1 TAG=$1 FLOW=$2 SEL=$3 W=$4 Hh=$5 timeout 120 node t01.cjs >> ../logs/grid.log 2>&1
  done
done
for wh in "1440 900" "390 844"; do set -- $wh; echo "== ax12 $1x$2" >> ../logs/grid.log; DSF=1 PROJECT="Clinic sign-up" TAG=ax12 FLOW=flow.ax12 SEL=s8 W=$1 Hh=$2 timeout 120 node t01.cjs >> ../logs/grid.log 2>&1; done
echo GRIDDONE >> ../logs/grid.log
