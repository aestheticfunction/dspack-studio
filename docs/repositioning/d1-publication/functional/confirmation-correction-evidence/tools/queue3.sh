#!/usr/bin/env bash
# queue3.sh: what the correction can reach (asked from the version menu, the canvas, by key), where the full run does not go
S=/tmp/claude-0/s/651311929823/scratchpad; V=composer-experimental-a2ui-1.0; A=final-experimental; BOTH=composer-inspector-safety.spec.ts,composer-confirmations.spec.ts
G='(E[0-9]|M[0-9]|T[0-9]|C1) |Q[1-4] (Withdraw|Restore)|Q5|Q6|Q8|Listing'
( $S/tools/spec.sh $A 7440 h-local-091 1 $BOTH -g "$G" ) &
( FONTCONFIG_FILE=$S/fc/few.conf PROJECT=$V $S/tools/spec.sh $A 7450 h-ci-10 1 $BOTH -g "$G"; PROJECT=$V $S/tools/spec.sh $A 7460 h-local-10 1 $BOTH -g "(E3|M3) [0-9x]+ |Q8 |Q6|C1 " ) &
wait; echo "queue3 done $(date -u +%T)"
