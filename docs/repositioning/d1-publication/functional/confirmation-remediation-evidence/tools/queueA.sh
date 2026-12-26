S=/tmp/claude-0/s/651311929823/scratchpad; R=$S/cfr/run.sh; Q=$S/cfr/q9.sh; C=cfr-experimental
while pgrep -f cfr/lane1.sh > /dev/null; do sleep 2; done
CSA_MOTION=reduce $Q $C 9861 q9-reduce-ci ci-like 091
$Q $C 9861 q9-in-10 installed 10
$Q cfr-local 9861 q9-local-ci ci-like 091
$Q cfr-a-experimental 9861 q9-panel-rule-only ci-like 091
$R $C 9861 after-D-ci-091-sizes ci-like rv-091 diag-rightout.spec.ts RV_SIZES=300x580,320x568,360x640,390x844 RV_OUT_PX=4,10,15 RV_GAPS=70,250
$R cfr-local 9861 after-D-local ci-like rv-091 diag-rightout.spec.ts RV_SIZES=280x620,280x653 RV_OUT_PX=10,15 RV_GAPS=70,250
/tmp/claude-0/s/651311929823/scratchpad/cfr/q9.sh cfr-ctl-experimental 9861 q9-clearance-only ci-like 091
