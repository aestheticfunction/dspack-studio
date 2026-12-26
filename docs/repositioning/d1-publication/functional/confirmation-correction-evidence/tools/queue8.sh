#!/usr/bin/env bash
# queue8.sh <part> <port>: one part of the second review's probe, both font settings, at the affected sizes
S=/tmp/claude-0/s/651311929823/scratchpad; p=$1
export EXTRA=zz-accept-is.spec.ts ACCEPT_ROUTES=withdraw-sample,restore-sample,menu-withdraw-sample,menu-restore-sample,canvas-restore-sample ACCEPT_SIZES=280x620,280x653,300x580,360x640 ACCEPT_PART=$1
( export FONTCONFIG_FILE=$S/fc/few.conf; ACCEPT_OBS=$S/fix/probe/ci-$p.jsonl $S/tools/spec.sh final-experimental $2 rp-ci-$p 1 none )
ACCEPT_OBS=$S/fix/probe/local-$p.jsonl $S/tools/spec.sh final-experimental $(($2+5)) rp-local-$p 1 none
echo "part $p done $(date -u +%T)"
