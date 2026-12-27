#!/bin/bash
# collect.sh: copies what the CSA-3 runs wrote into the evidence directory, as text without colour codes and with this session's scratch path shortened.
S=/tmp/claude-0/s/010421114010/scratchpad; R=/home/user/dspack-studio; E=$R/docs/repositioning/d1-publication/functional/confirmation-receipts-evidence
clean() { sed -E 's/\x1b\[[0-9;]*[A-Za-z]//g' "$1" | grep -vE '^\s*$' | sed -E "s#(\.\./)*tmp/claude-0/s/[0-9]+/scratchpad#<scratch>#g; s#/tmp/claude-0/s/[0-9]+/scratchpad#<scratch>#g" | grep -vE 'redirector\.gvt1\.com|\[agent-proxy\]'; }
put() { [ -f "$1" ] && clean "$1" > "$E/$2"; }
raw() { [ -f "$1" ] && sed -E "s#/tmp/claude-0/s/[0-9]+/scratchpad#<scratch>#g" "$1" > "$E/$2"; }
mkdir -p $E/{baseline,production,failing-first,passing,sweeps,controls,found,regression,isolation,skills,tools}
# baseline
{ echo "# main's three artifacts, built here from efa45d91 before any change (build log's end, then each artifact's files and one hash over them)"; tail -4 $S/baseline/build.log; cat $S/baseline-artifacts.txt; } > $E/baseline/artifacts-main.txt
# failing first
put $S/run-main.log failing-first/first-spec-at-main.txt; raw $S/obs/main.jsonl failing-first/first-spec-at-main.jsonl
put $S/after/main-final.log failing-first/final-spec-at-main.txt; raw $S/after/main-final.jsonl failing-first/final-spec-at-main.jsonl
# found
put $S/run-first.log found/first-run-of-the-spec-against-the-first-draft.txt
cp $S/state-select-main.txt $E/found/rr-n1-state-field-main.txt; cp $S/state-select-candidate.txt $E/found/rr-n1-state-field-here.txt
cp $S/outline-axe-main.txt $E/found/rr-n2-outline-axe-main.txt
put $S/before-fix/after/other-sizes.log found/sweep-other-sizes-before-the-last-correction.txt; raw $S/before-fix/after/other-sizes.jsonl found/sweep-other-sizes-before-the-last-correction.jsonl
mkdir -p $E/passing/before-the-last-correction
for t in final-091 final-10 reduced-motion ci-like-fonts; do put $S/before-fix/after/$t.log passing/before-the-last-correction/$t.txt; done
for f in $S/before-fix/after/turn-*.log; do put $f passing/before-the-last-correction/sweep-$(basename $f .log).txt; done
put $S/before-fix/after/main-final.log failing-first/spec-of-61-at-main.txt
# passing
for t in final-091 final-10 reduced-motion ci-like-fonts; do put $S/after/$t.log passing/$t.txt; raw $S/after/$t.jsonl passing/$t.jsonl; done
for f in $S/after/turn-*.log $S/after/other-sizes.log; do t=$(basename $f .log); put $f sweeps/$t.txt; raw $S/after/$t.jsonl sweeps/$t.jsonl; done
python3 $S/tally.py $S/after/final-091.jsonl $S/after/final-10.jsonl $S/after/reduced-motion.jsonl $S/after/ci-like-fonts.jsonl > $E/passing/tally.txt
python3 $S/tally.py $S/after/turn-*.jsonl $S/after/other-sizes.jsonl > $E/sweeps/tally.txt
python3 $S/tally.py --combinations $S/after/final-*.jsonl $S/after/reduced-motion.jsonl $S/after/ci-like-fonts.jsonl $S/after/turn-*.jsonl $S/after/other-sizes.jsonl > $E/sweeps/combinations.txt
# controls
for f in $S/nc/out/*.txt; do clean $f > $E/controls/$(basename $f); done
mkdir -p $E/controls/before-the-last-correction; for f in $S/before-fix/controls/*.txt; do clean $f > $E/controls/before-the-last-correction/$(basename $f); done
put $S/post/id-in-use.log controls/d-the-page-with-the-id-in-use.txt
put $S/after/controls.log controls/summary.txt
python3 $S/controls-table.py $S/nc/out > $E/controls/table.md
python3 $S/numbers.py $(ls $S/after/*.jsonl | grep -v main-final) > $E/sweeps/numbers.txt
put $S/post/local-only.log passing/local-only-artifact.txt
# regression
put $S/regress/foundation.log regression/csa-1-and-csa-2-specs-before-the-last-correction.txt; put $S/regress/around.log regression/surrounding-specs-before-the-last-correction.txt; put $S/after/regression-after.log regression/authoring-and-journeys-after-the-last-correction.txt
put $S/regress/typecheck.log regression/typecheck.txt
[ -f $S/unit-final.log ] && put $S/unit-final.log regression/unit-composer.txt; put $S/regress/unit-composer.log regression/unit-composer-first-run.txt
# tools
cp $R/rr.config.ts $E/tools/wrapper.config.ts; cp $S/regress.sh $S/after.sh $S/collect.sh $S/tally.py $S/numbers.py $S/controls-table.py $S/tools/what-changed.py $E/tools/; cp $S/nc/controls.py $E/tools/controls.py; cp $S/fc/ci.conf $E/tools/ci-like-fonts.conf
for f in $R/e2e/zz-rr-*.spec.ts; do [ -f "$f" ] && mv "$f" $E/tools/; done
[ -f $S/post.sh ] && cp $S/post.sh $E/tools/
ls $E/*/ | head -80
