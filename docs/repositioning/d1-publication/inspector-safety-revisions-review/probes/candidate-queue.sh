#!/usr/bin/env bash
# Inspector Safety revisions review: the candidate's spec, unedited, in the order run. 1: the new edge tests (E1 to E5)
# against the reviewed head's artifact, both versions (failing first). 2: the whole spec at the revised head, both
# versions. 3: against each control, at A2UI 0.9.1, the edge tests and the tests of the reviewed head for the same
# confirmations (the Playground's for t1 and t3: E1, E2, P; else E3 to E5, M, C1; for the keyboard control M3). Usage: candidate-queue.sh <worktree> <review dir> <scratch dir> <step>...
set -u
WT=$1; D=$2; SCR=$3; shift 3
run () { "$D/probes/candidate-runs.sh" "$WT" "$D" "$SCR" "$@"; }
for step in "$@"; do case $step in
  1) run failing-first-edge-tests-at-8124f74 out-8124 both REVIEW_WORKERS=3 -- -g "E[0-9] [0-9]";;
  2) run revised-head-whole-spec out-experimental both REVIEW_WORKERS=3;;
  3) for c in t1 t2 t3 t4 t5 t5b t6 t7 t8 t9 t10 t11 t12 t13 t14 t15 t16 narrow24 nofit kbd; do
       [ -d "$WT/apps/composer/out-t-$c" ] || cp -r "$SCR/../artifacts/t-$c" "$WT/apps/composer/out-t-$c"
       case $c in t1|t3) g="E1 [0-9]|E2 [0-9]|P[0-9] [0-9]";; kbd) g="M3 [0-9]|E3 320x568";; *) g="E3 [0-9]|E4 [0-9]|E5 [0-9]|M[0-9] [0-9]|C1 ";; esac
       run control-$c out-t-$c composer-experimental REVIEW_WORKERS=3 -- -g "$g"
     done;;
esac; done
echo "$(date -u +%H:%M:%S) UTC: steps $* done" >> "$D/outputs/candidate-spec/progress.txt"
