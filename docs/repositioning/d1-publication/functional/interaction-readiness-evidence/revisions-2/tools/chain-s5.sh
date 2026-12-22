#!/bin/bash
# Second targeted revisions, step S5: the head's three artifacts built (build-one.sh head, the builds' output kept);
# pnpm test and pnpm -r typecheck; every browser suite (regress-rev2.sh).
cd /home/user/dspack-studio
S=/tmp/claude-0/s/888723837667/scratchpad
E=docs/repositioning/d1-publication/functional/interaction-readiness-evidence/revisions-2
mkdir -p $E/isolation $E/regression
$S/rev2/build-one.sh head > $E/isolation/builds-head.txt 2>&1
tail -2 $E/isolation/builds-head.txt
{ echo "# pnpm test and pnpm -r typecheck at $(git rev-parse --short=8 HEAD)"; pnpm test 2>&1; echo "EXIT pnpm test $?"; pnpm -r typecheck 2>&1; echo "EXIT typecheck $?"; date -u; } > $E/regression/pnpm-test-and-typecheck.txt
grep -E "^EXIT" $E/regression/pnpm-test-and-typecheck.txt
$S/rev2/regress-rev2.sh exp1 exp2 local smoke agent agentx
echo "chain-s5 done $(date -u +%H:%M:%S)"
