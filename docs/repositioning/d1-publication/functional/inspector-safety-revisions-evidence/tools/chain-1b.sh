#!/bin/bash
# chain-t.sh: once the artifacts are built: the edge tests before the correction; the controls; the independent review's own probes, unedited, from
# a copy outside the repository; every route and picture measured again; the inspector's own controls from outside their edge; then every suite, the whole
# spec three more times, and last, with nothing else running, the review's moment after the press, at the reviewed head's artifact and at this one.
cd /home/user/dspack-studio; S=/tmp/claude-0/s/425343739498/scratchpad; O=$S/tr/out; T=$PWD/docs/repositioning/d1-publication/functional/inspector-safety-revisions-evidence/tools
X=composer-experimental; Y=composer-experimental-a2ui-1.0; SPEC=composer-inspector-safety.spec.ts; mkdir -p $O/{failing-first,controls,review,routes,observation,pictures,regression,repeated}
pair() { L=$1 A=$2 P=$3 OUT=$4 SP=$5; shift 5; for V in "$X 0.9.1 0" "$Y 1.0 1"; do read -r PR VV N <<<"$V"; ( IS_OBS=$OUT/$L-$VV.jsonl ACCEPT_OBS=$OUT/$L-$VV-observations.jsonl $S/tools/pw.sh $A $((P+N)) $PR ${W:-2} $SP "$@" > $OUT/$L-$VV.txt 2>&1; echo "$L $VV: $(grep -E '^\s+[0-9]+ (passed|failed|flaky|skipped|did not run)' $OUT/$L-$VV.txt | tr -s ' ' | tr '\n' ';')" ) & done; wait; }
# The controls the edge tests did not catch, with every test of the menu's and the canvas's confirmations; and what the added space is for: the moment after the press.
G=" (E[345]|M[0-9]|C[0-9]) [0-9]+x"; pair t5b-ends-never-changed-at-all nc-t5b-ends-never-changed-at-all-experimental 4020 $O/controls $SPEC -g "$G"
for N in "$@"; do pair $N-all-menu-tests nc-$N-experimental 4022 $O/controls $SPEC -g "$G"; done
echo STAGE1B-DONE
