#!/bin/bash
S=/tmp/claude-0/s/833622211653/scratchpad; R=$S/probes/rr-run.sh; export RV_WORKERS=2
RV_PORT=3417 RV_OUT=out-prev-experimental $R cand-q9-PREV-cilike-091 ci-like rv-091 composer-confirmations.spec.ts "RV_GREP=Q9 " RV_MOTION=on
$R cand-q9-cilike-091 ci-like rv-091 composer-confirmations.spec.ts "RV_GREP=Q9 " RV_MOTION=on
$R geo-installed-091 installed rv-091 zz-review/geometry.spec.ts RV_SIZES=280x620,280x653,300x580,320x568 RV_WIDER=0,1
$R sticky-installed-091 installed rv-091 zz-review/sticky.spec.ts
RV_PORT=3417 RV_OUT=out-prev-experimental $R sticky-PREV-installed-091 installed rv-091 zz-review/sticky.spec.ts
$R cand-q9-installed-091 installed rv-091 composer-confirmations.spec.ts "RV_GREP=Q9 "
$R cand-regress-cilike-091 ci-like rv-091 composer-inspector-safety.spec.ts,composer-confirmations.spec.ts "RV_GREP=(E3|M3) [0-9x]+ |Q8 |Q6 |Q7 |Q4 [^0-9]+ 390x844 (Space|Enter) 1 times|Q5 \(CSA-AC4\)" RV_MOTION=on
$R cand-sticky-cilike-091 ci-like rv-091 composer-interaction-readiness.spec.ts
$R f7-installed-091 installed rv-091 zz-review/f7.spec.ts RV_SIZES=280x653,360x640,390x844
$R focus-normal-091 installed rv-091 zz-review/focus.spec.ts RV_FRAMES=normal
$R cand-regress-installed-10 installed rv-10 composer-inspector-safety.spec.ts,composer-confirmations.spec.ts "RV_GREP=(E3|M3) [0-9x]+ |Q8 |Q6 " RV_MOTION=on
$R rightout-installed-091 installed rv-091 zz-review/diag-rightout.spec.ts RV_SIZES=280x620,280x653,300x580 RV_OUT_PX=10,15 RV_GAPS=70,250
