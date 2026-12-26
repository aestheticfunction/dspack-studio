#!/usr/bin/env bash
# queue.sh: the regression at the corrected commit; four lanes side by side, each one job after another
S=/tmp/claude-0/s/651311929823/scratchpad; V=composer-experimental-a2ui-1.0; A=final-experimental; CI=$S/fc/few.conf; BOTH=composer-inspector-safety.spec.ts,composer-confirmations.spec.ts
lane() { "$@"; }
( FONTCONFIG_FILE=$CI $S/tools/spec.sh $A 7400 g-ci-091 2 $BOTH ) &
( $S/tools/spec.sh $A 7420 g-local-091 2 $BOTH ) &
wait; echo "queue done $(date -u +%T)"
