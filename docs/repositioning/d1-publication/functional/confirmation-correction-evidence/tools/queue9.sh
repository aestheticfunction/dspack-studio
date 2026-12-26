#!/usr/bin/env bash
# queue9.sh: the sticky bar (I4), and the approvals on a page pinched to 1.5 and 3 times
S=/tmp/claude-0/s/651311929823/scratchpad; A=final-experimental
FONTCONFIG_FILE=$S/fc/few.conf $S/tools/spec.sh $A 8000 j-i4-ci 1 composer-interaction-readiness.spec.ts -g "I4"
$S/tools/spec.sh $A 8010 j-i4-local 1 composer-interaction-readiness.spec.ts -g "I4"
for p in 1.5 3; do FONTCONFIG_FILE=$S/fc/few.conf CSA_PINCH=$p $S/tools/spec.sh $A 8020 j-pinch-$p 1 composer-confirmations.spec.ts -g "Q2 (Withdraw|Restore)"; done
echo "queue9 done $(date -u +%T)"
