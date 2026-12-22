#!/bin/bash
# Second targeted revisions, after E-15: NC-P4 run again with P11 as corrected (nc-rev2.sh, into controls/after-e15/);
# P11 five times at the head (both versions); P11 at a520dda's artifact (both versions); then the matrix at 91315e9
# (main's code) and at 143e516, both versions; the head's artifact put back.
cd /home/user/dspack-studio
S=/tmp/claude-0/s/888723837667/scratchpad
A=$S/art-rev2
E=docs/repositioning/d1-publication/functional/interaction-readiness-evidence/revisions-2
H=$(git rev-parse --short=8 HEAD)
$S/rev2/nc-rev2.sh $E/controls/after-e15 nc-p4-no-blur-or-key
mkdir -p $E/after-e15
for P in composer-experimental composer-experimental-a2ui-1.0; do
  echo "# P11 five times (--repeat-each=5) at $H, against the head's experimental artifact (rebuilt by nc-rev2.sh), project $P" > $E/after-e15/p11-x5-at-head-$P.txt
  ONLY=none EXTRA=composer-interaction-readiness.spec.ts PROJECT=$P TAG=p11x5 WORKERS=3 IR_OBS=$E/after-e15/p11-x5-at-head-$P.jsonl timeout 1200 pnpm exec playwright test --config $S/tools/wrapper.config.ts --reporter=list --repeat-each=5 -g "P11 " >> $E/after-e15/p11-x5-at-head-$P.txt 2>&1
  echo "EXIT $?" >> $E/after-e15/p11-x5-at-head-$P.txt
  echo "p11 x5 head $P: $(grep -E '^\s+[0-9]+ (passed|failed|flaky)' $E/after-e15/p11-x5-at-head-$P.txt | tr -s ' ' | tr '\n' ' ')"
done
rm -rf $S/rev2/head-exp-after-e15 && cp -r apps/composer/out-experimental $S/rev2/head-exp-after-e15
put() { rm -rf apps/composer/out-experimental && cp -r "$1" apps/composer/out-experimental; }
put $A/a520-experimental
for P in composer-experimental composer-experimental-a2ui-1.0; do
  echo "# P11 at $H, against a520dda's experimental artifact, project $P" > $E/after-e15/p11-at-a520dda-$P.txt
  ONLY=none EXTRA=composer-interaction-readiness.spec.ts PROJECT=$P TAG=p11a WORKERS=1 IR_OBS=$E/after-e15/p11-at-a520dda-$P.jsonl timeout 600 pnpm exec playwright test --config $S/tools/wrapper.config.ts --reporter=list -g "P11 " >> $E/after-e15/p11-at-a520dda-$P.txt 2>&1
  echo "EXIT $?" >> $E/after-e15/p11-at-a520dda-$P.txt
  echo "p11 a520 $P: $(grep -E '^\s+[0-9]+ (passed|failed|flaky)' $E/after-e15/p11-at-a520dda-$P.txt | tr -s ' ' | tr '\n' ' ')"
done
cp $S/rev2/zz-ir-matrix.spec.ts e2e/
for b in base:91315e9:$S/art-rev/base-experimental r143:143e516:$S/art-rev/r143-experimental; do
  label=${b#*:}; label=${label%%:*}; dir=${b##*:}
  put $dir
  for P in composer-experimental composer-experimental-a2ui-1.0; do
    echo "# The interaction matrix (tools/zz-ir-matrix.spec.ts) against $label's experimental artifact (revisions/tools/build-three.sh), project $P" > $E/matrix/at-$label-$P.txt
    IR_BUILD=$label ONLY=none EXTRA=zz-ir-matrix.spec.ts PROJECT=$P TAG=mx WORKERS=6 IR_OBS=$E/matrix/at-$label-$P.jsonl timeout 3000 pnpm exec playwright test --config $S/tools/wrapper.config.ts --reporter=list >> $E/matrix/at-$label-$P.txt 2>&1
    echo "EXIT $?" >> $E/matrix/at-$label-$P.txt
    echo "matrix $label $P: $(grep -E '^\s+[0-9]+ (passed|failed|flaky)' $E/matrix/at-$label-$P.txt | tr -s ' ' | tr '\n' ' ')"
  done
done
rm e2e/zz-ir-matrix.spec.ts
put $S/rev2/head-exp-after-e15
echo "chain-e15 done $(date -u +%H:%M:%S)"
