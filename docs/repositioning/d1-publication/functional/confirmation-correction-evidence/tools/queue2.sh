#!/usr/bin/env bash
# queue2.sh: the second review's probe, unedited (D mouse, DT tap, K keys, A aimed at), at the affected sizes, both font settings
S=/tmp/claude-0/s/651311929823/scratchpad; A=${1:-final-experimental}; mkdir -p $S/fix/probe; rm -f $S/fix/probe/*.jsonl
export EXTRA=zz-accept-is.spec.ts ACCEPT_ROUTES=withdraw-sample,restore-sample,menu-withdraw-sample,menu-restore-sample,canvas-restore-sample ACCEPT_SIZES=280x620,280x653,300x580,360x640
( for p in D DT K A; do ACCEPT_PART=$p ACCEPT_OBS=$S/fix/probe/local-$p.jsonl $S/tools/spec.sh $A 7500 rp-local-$p 2 none; done ) &
( export FONTCONFIG_FILE=$S/fc/few.conf; for p in D DT K A; do ACCEPT_PART=$p ACCEPT_OBS=$S/fix/probe/ci-$p.jsonl $S/tools/spec.sh $A 7510 rp-ci-$p 2 none; done ) &
wait; echo "queue2 done $(date -u +%T)"
