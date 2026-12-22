#!/bin/bash
# Second targeted revisions, step S4 after the matrix: N-5 at the candidate and at a520dda (artifacts swapped in from
# $A), the whole spec five times at the candidate, then the negative controls (nc-rev2.sh). Both A2UI projects each.
cd /home/user/dspack-studio
S=/tmp/claude-0/s/888723837667/scratchpad
A=$S/art-rev2
E=docs/repositioning/d1-publication/functional/interaction-readiness-evidence/revisions-2
mkdir -p $E/n5 $E/repeat
cp $S/rev2/zz-ir-n5.spec.ts e2e/
put() { rm -rf apps/composer/out-experimental && cp -r "$A/$1-experimental" apps/composer/out-experimental; }
for build in cand a520; do
  put $build
  for P in composer-experimental composer-experimental-a2ui-1.0; do
    echo "# N-5 observed (tools/zz-ir-n5.spec.ts) against the $build experimental artifact, project $P" > $E/n5/at-$build-$P.txt
    IR_BUILD=$build ONLY=none EXTRA=zz-ir-n5.spec.ts PROJECT=$P TAG=n5 WORKERS=6 IR_OBS=$E/n5/at-$build-$P.jsonl timeout 3000 pnpm exec playwright test --config $S/tools/wrapper.config.ts --reporter=list >> $E/n5/at-$build-$P.txt 2>&1
    echo "EXIT $?" >> $E/n5/at-$build-$P.txt
    echo "n5 $build $P: $(grep -E '^\s+[0-9]+ (passed|failed|flaky)' $E/n5/at-$build-$P.txt | tr -s ' ' | tr '\n' ' ')"
  done
done
rm e2e/zz-ir-n5.spec.ts
put cand
for P in composer-experimental composer-experimental-a2ui-1.0; do
  echo "# The whole spec five times (--repeat-each=5) at $(git rev-parse --short=8 HEAD), against the candidate's experimental artifact (built from this source), project $P" > $E/repeat/x5-$P.txt
  ONLY=none EXTRA=composer-interaction-readiness.spec.ts PROJECT=$P TAG=x5 WORKERS=3 timeout 5400 pnpm exec playwright test --config $S/tools/wrapper.config.ts --reporter=list --repeat-each=5 >> $E/repeat/x5-$P.txt 2>&1
  echo "EXIT $?" >> $E/repeat/x5-$P.txt
  echo "x5 $P: $(grep -E '^\s+[0-9]+ (passed|failed|flaky|skipped)' $E/repeat/x5-$P.txt | tr -s ' ' | tr '\n' ' ')"
done
$S/rev2/nc-rev2.sh $E/controls nc-p1-no-press nc-p2-only-overlap-waits nc-p3-nothing-at-release nc-p4-no-blur-or-key nc-p5-one-frame nc-f4-old-step-3
echo "chain done $(date -u +%H:%M:%S)"
