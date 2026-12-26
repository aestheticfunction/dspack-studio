S=/tmp/claude-0/s/651311929823/scratchpad; R=$S/cfr/run.sh; C=cfr-d-experimental
$R $C 9801 after-D-ci-091 ci-like rv-091 diag-rightout.spec.ts RV_SIZES=280x620,280x653 RV_OUT_PX=4,8,10,12,15 RV_GAPS=70,250 RV_WORKERS=1
$R $C 9801 after-D-ci-091-motion ci-like rv-091 diag-rightout.spec.ts RV_SIZES=280x620,280x653 RV_OUT_PX=10,15 RV_GAPS=70,250 RV_MOTION=on
$R $C 9801 after-D-ci-10 ci-like rv-10 diag-rightout.spec.ts RV_SIZES=280x620,280x653 RV_OUT_PX=10,15 RV_GAPS=70,250
$R $C 9801 after-D-ci-091-mouse ci-like rv-091 diag-rightout.spec.ts RV_SIZES=280x620 RV_OUT_PX=-1 RV_GAPS=70,140 RV_HOW=mouse
$R $C 9801 after-M-ci ci-like rv-091 diag-moves.spec.ts
$R $C 9801 after-T-ci ci-like rv-091 diag-trace.spec.ts
$R $C 9801 after-V-ci-091 ci-like rv-091 f7.spec.ts
$R $C 9801 after-V-in-091 installed rv-091 f7.spec.ts
