#!/usr/bin/env bash
# queue4.sh: lane 1. CI-like fonts, A2UI 0.9.1: the approval tests of the first half and the shared tests that can be reached; then the second review's probe
S=/tmp/claude-0/s/651311929823/scratchpad; A=final-experimental; BOTH=composer-inspector-safety.spec.ts,composer-confirmations.spec.ts
FONTCONFIG_FILE=$S/fc/few.conf $S/tools/spec.sh $A 7470 i-ci-091 1 $BOTH -g "(S1|S2|S3|T1) |Q[1-4] (Withdraw|Restore)|Q5|Q6|Q8"
echo "queue4 done $(date -u +%T)"
