#!/bin/bash
S=/tmp/claude-0/s/833622211653/scratchpad; R=$S/probes/rr-run.sh; export RV_WORKERS=2
$R rightout-cilike-091 ci-like rv-091 zz-review/diag-rightout.spec.ts RV_SIZES=280x620,280x653,300x580 RV_OUT_PX=10,15 RV_GAPS=70,250
$R geo-cilike-091 ci-like rv-091 zz-review/geometry.spec.ts RV_SIZES=280x620,280x653,300x580,320x568 RV_WIDER=0,1
$R rightout-cilike-10 ci-like rv-10 zz-review/diag-rightout.spec.ts RV_SIZES=280x620,280x653 RV_OUT_PX=10,15 RV_GAPS=70,250
$R rightout-cilike-091-motion-r16 ci-like rv-091 zz-review/diag-rightout.spec.ts RV_SIZES=280x620,280x653 RV_OUT_PX=10,15 RV_GAPS=70,250 RV_MOTION=on RV_RADIUS=16
$R repeat-cilike-091 ci-like rv-091 zz-review/repeat.spec.ts "RV_ROUTES=Canvas: Restore approval…|Restore approval…|Menu: Restore approval…|Withdraw approval…" RV_SIZES=280x620,320x568
$R repeat-cilike-10 ci-like rv-10 zz-review/repeat.spec.ts "RV_ROUTES=Canvas: Restore approval…" RV_SIZES=280x620,320x568
$R geo-cilike-10 ci-like rv-10 zz-review/geometry.spec.ts RV_SIZES=280x620,300x580 RV_WIDER=0,1
$R cand-q9-cilike-10 ci-like rv-10 composer-confirmations.spec.ts "RV_GREP=Q9 " RV_MOTION=on
