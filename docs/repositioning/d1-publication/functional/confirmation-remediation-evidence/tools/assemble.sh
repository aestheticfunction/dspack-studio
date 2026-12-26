#!/usr/bin/env bash
# assemble.sh: the evidence directory from this session's scratch
S=/tmp/claude-0/s/651311929823/scratchpad; R=/home/user/dspack-studio; E=$R/docs/repositioning/d1-publication/functional/confirmation-remediation-evidence; N=$S/cfr/notes; L=$S/logs; G=$S/cfr/logs
mkdir -p $E/{reproduction,after,scrolled-on-purpose,controls,regression,tools}
n() { cp $N/$1.jsonl $E/$2/$1.jsonl; cp $G/$1.txt $E/$2/$1.txt; }
for t in before-D-091 before-D-10 before-D-motion before-M before-T before-A-ci-280x620 before-A-ci-300x580 before-A-ci-320x568 before-A-in-280 W-smoke; do n $t reproduction; done
n N-f-ci reproduction; n N-f-in reproduction
for t in after-D-ci-091 after-D-ci-091-motion after-D-ci-10 after-D-ci-091-mouse after-D-ci-091-sizes after-A-ci-091 after-A-in-091 after-A-ci-10 after-A-ci-motion after-M-ci after-T-ci after-V-ci-091 after-V-in-091 after-G-ci-280x620 after-G-ci-300x580 after-G-ci-320x568 after-G-in-280x620 W-after-280x620 W-after-320x568 W-after-10 K-after-ci N-d-ci N-d-in key-c key-f tabs-after; do [ -f $N/$t.jsonl ] && n $t after || echo "not there: $t"; done
for f in $N/B-*.jsonl; do n $(basename $f .jsonl) scrolled-on-purpose; done
q() { cp $S/cfr/obs-$1.jsonl $E/$2/$1.jsonl; cp $L/$1-1.txt $E/$2/$1.txt; }
for t in q9-f-ci q9-f-in q9-f-ci-10 p9-local-before; do q $t reproduction; done
for t in q9-d-ci q9-d-in q9-d-ci-10 q9-in-10 q9-reduce-ci p9-local p9-experimental; do q $t after; done
for t in q9-panel-rule-only q9-clearance-only; do q $t controls; done; cp $S/cfr/control-no-panel-rule.diff $E/controls/
cp $L/q9-local-ci-1.txt $E/regression/q9-on-the-local-only-build.CANNOT-START.txt
for t in em-ci-composer-experimental em-ci-composer-experimental-a2ui-1.0 em-in i4-ci q468-ci-10; do cp $L/$t-1.txt $E/regression/$t.txt; done; for i in 1 2; do cp $L/i4-ci-10-$i.txt $E/regression/i4-ci-10-$i.txt; cp $L/q-ci-$i.txt $E/regression/q1-to-q8-ci-$i.txt; done; cp $S/cfr/obs-q-ci.jsonl $E/regression/q1-to-q8-ci.jsonl
for t in l-project l-shared l-agents; do cp $L/$t.txt $E/regression/local-only-$t.txt; done; cp $S/cfr/unit.txt $E/regression/unit.txt
cp $S/cfr/{run,q9,p9,lane1,queueA,queueB,assemble}.sh $S/cfr/{tab,wtab,ntab,btab,gtab,q9tab}.py $S/cfr/pic/sheet.mjs $S/tools/{spec,local,art,build-three}.sh $S/tools/wrapper.config.ts $E/tools/
for p in tabs around geo delib moved clear key pic; do cp $R/e2e/zz-review/zz-$p.spec.ts $E/tools/; done; cp $R/e2e/zz-q9-project.spec.ts $R/zz-review.playwright.config.ts $E/tools/
{ for a in reproduction after controls; do echo "# $a"; python3 -I $S/cfr/q9tab.py $(cd $E/$a; ls | grep -E '^[qp]9.*jsonl' | sed 's/.jsonl//'); done; } > $E/q9-by-case.txt
{ python3 -I $S/cfr/btab.py $(cd $N; ls B-*.jsonl | sed 's/.jsonl//') | sed 's/moved by itself/moved by less than the scroll:/'; } > $E/scrolled-on-purpose/summary.txt
{ python3 -I $S/cfr/ntab.py N-f-ci N-d-ci; python3 -I $S/cfr/ntab.py N-f-in N-d-in; } > $E/clearance-of-the-canvas.txt
{ python3 -I $S/cfr/wtab.py $(cd $N; ls W-after-*.jsonl W-smoke.jsonl | sed 's/.jsonl//'); python3 -I $S/cfr/gtab.py $(cd $N; ls after-G-*.jsonl | sed 's/.jsonl//'); python3 -I $S/cfr/tab.py after-A; } > $E/after/summary.txt
cp $S/cfr/pic/tabs/tabs-320x568-0.78.png $E/pictures/over-the-tabs-320x568-wider-text-experimental-626d6a57.png
