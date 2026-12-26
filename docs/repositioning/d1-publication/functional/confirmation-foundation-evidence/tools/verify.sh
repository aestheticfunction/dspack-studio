#!/usr/bin/env bash
# verify.sh <commit> <output>: every checksum manifest of the repository, from a clean extract of that commit; and that no earlier record changed
S=/tmp/claude-0/s/651311929823/scratchpad; cd /home/user/dspack-studio; X=$S/extract; rm -rf $X; mkdir -p $X; git archive $1 | tar -x -C $X
python3 -I docs/repositioning/d1-publication/interaction-readiness-second-corrections-review/probes/verify-manifests.py $X > $2; tail -2 $2 | cut -c1-200; grep -v " OK" $2 | cut -c1-200 | head
echo "existing files under docs/ changed or removed since 63885617, other than by adding:"; git diff --name-status 63885617 $1 -- docs | grep -v "^A" ; rm -rf $X
