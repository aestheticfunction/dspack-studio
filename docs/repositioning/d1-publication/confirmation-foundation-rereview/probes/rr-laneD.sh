#!/bin/bash
S=/tmp/claude-0/s/833622211653/scratchpad; R=$S/probes/rr-run.sh; export RV_WORKERS=2
$R f7-installed-091 installed rv-091 zz-review/f7.spec.ts RV_SIZES=280x653,360x640,390x844
$R focus-normal-091 installed rv-091 zz-review/focus.spec.ts RV_FRAMES=normal
$R cand-regress-installed-10 installed rv-10 composer-inspector-safety.spec.ts,composer-confirmations.spec.ts "RV_GREP=(E3|M3) [0-9x]+ |Q8 |Q6 " RV_MOTION=on
$R rightout-installed-091 installed rv-091 zz-review/diag-rightout.spec.ts RV_SIZES=280x620,280x653,300x580 RV_OUT_PX=10,15 RV_GAPS=70,250
