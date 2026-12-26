S=/tmp/claude-0/s/651311929823/scratchpad; R=$S/cfr/run.sh; Q=$S/cfr/q9.sh; C=cfr-experimental
while pgrep -f "zz-moved" > /dev/null || pgrep -f "W-after-320" >/dev/null; do sleep 2; done
$R $C 9871 after-A-ci-091 ci-like rv-091 zz-around.spec.ts
$R $C 9871 after-A-in-091 installed rv-091 zz-around.spec.ts
$R $C 9871 after-A-ci-10 ci-like rv-10 zz-around.spec.ts RV_WIDER=1
$R $C 9871 after-A-ci-motion ci-like rv-091 zz-around.spec.ts RV_WIDER=1 RV_MOTION=on
$R $C 9871 W-after-10 ci-like rv-10 zz-moved.spec.ts RV_SIZES=280x620 "RV_ROUTES=Canvas: Restore approval…|Menu: Restore approval…|Menu: Withdraw approval…|Withdraw approval…|Restore approval…|State Remove…|Structure Remove" RV_WIDER=0
