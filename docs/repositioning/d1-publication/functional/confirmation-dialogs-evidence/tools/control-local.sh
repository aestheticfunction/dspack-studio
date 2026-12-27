#!/usr/bin/env bash
# control-local.sh <name>: as controls-build.sh and controls-run.sh, for a control of the connected dialogs: the local-only build, served by the scratch checkout's own runner
S=/tmp/claude-0/s/402669601576/scratchpad; R=/home/user/dspack-studio; W=$S/nctree; X=apps/composer/experimental; n=$1
rm -rf "$W/$X"; cp -r $R/$X $W/$X; python3 -I $S/tools/controls.py $n $W || exit 1
(cd $S && diff -ru $R/$X $W/$X | sed "s#$R/#a/#g; s#$W/#b/#g") > $S/nc/$n.diff
rm -rf $W/apps/composer/out-local; (cd $W && pnpm --filter composer build:local > $S/nc/$n.build.log 2>&1); echo "built $?"
SERVED_BY=$W bash $S/tools/local.sh nc-$n composer-local-confirm-dialogs.spec.ts "$(python3 $S/tools/controls.py grep $n)" > $S/nc/$n.raw
{ echo "== nc-$n: $(grep -E '^ +[0-9]+ (passed|failed)' $S/logs/nc-$n.txt | tr -s ' ' | sed 's/ (.*//' | awk '{print $2, $1}' | sort -r | paste -sd' ')"; grep "✘" $S/logs/nc-$n.txt | sed -E 's/\[composer-[^]]*\] › (e2e\/)?//' | cut -c1-210; } > $S/nc/$n.txt; head -1 $S/nc/$n.txt
