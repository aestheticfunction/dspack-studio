#!/bin/bash
# chain-t.sh: once the artifacts are built: the edge tests before the correction; the controls; the independent review's own probes, unedited, from
# a copy outside the repository; every route and picture measured again; the inspector's own controls from outside their edge; then every suite, the whole
# spec three more times, and last, with nothing else running, the review's moment after the press, at the reviewed head's artifact and at this one.
cd /home/user/dspack-studio; S=/tmp/claude-0/s/425343739498/scratchpad; O=$S/tr/out; T=$PWD/docs/repositioning/d1-publication/functional/inspector-safety-revisions-evidence/tools
X=composer-experimental; Y=composer-experimental-a2ui-1.0; SPEC=composer-inspector-safety.spec.ts; mkdir -p $O/{failing-first,controls,review,routes,observation,pictures,regression,repeated}
pair() { L=$1 A=$2 P=$3 OUT=$4 SP=$5; shift 5; for V in "$X 0.9.1 0" "$Y 1.0 1"; do read -r PR VV N <<<"$V"; ( IS_OBS=$OUT/$L-$VV.jsonl ACCEPT_OBS=$OUT/$L-$VV-observations.jsonl $S/tools/pw.sh $A $((P+N)) $PR ${W:-2} $SP "$@" > $OUT/$L-$VV.txt 2>&1; echo "$L $VV: $(grep -E '^\s+[0-9]+ (passed|failed|flaky|skipped|did not run)' $OUT/$L-$VV.txt | tr -s ' ' | tr '\n' ';')" ) & done; wait; }
until grep -q PROBES-DONE $S/tr/chain.txt; do sleep 3; done
C=playwright.composer-experimental.config.ts; R=$T/regress-t.sh
bash $R exp-0.9.1-1 $C $X 2 4030 --shard=1/2 & bash $R exp-0.9.1-2 $C $X 2 4031 --shard=2/2 & wait
bash $R exp-1.0-1 $C $Y 2 4032 --shard=1/2 & bash $R exp-1.0-2 $C $Y 2 4033 --shard=2/2 & wait
bash $R smoke playwright.composer-smoke.config.ts "" "" ""; bash $R agent playwright.composer-agent.config.ts "" "" ""; bash $R local playwright.composer-local.config.ts "" "" ""; bash $R agent-experimental playwright.composer-agent-experimental.config.ts "" "" ""
{ echo "# pnpm test and pnpm -r typecheck at $(git rev-parse --short HEAD)"; pnpm test 2>&1; echo "EXIT test $?"; pnpm -r typecheck 2>&1; echo "EXIT typecheck $?"; date -u; } > $O/regression/pnpm-test-and-typecheck.txt; grep EXIT $O/regression/pnpm-test-and-typecheck.txt; echo SUITES-DONE
