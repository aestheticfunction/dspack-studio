#!/bin/bash
# chain-x.sh [regression]: once the artifacts are built: the inventory, the routes measured again, the controls' runs; then every
# suite, and the whole spec three more times. Everything is written to the scratch directory and copied here once complete.
cd /home/user/dspack-studio; S=/tmp/claude-0/s/425343739498/scratchpad; O=$S/x/out; T=/home/user/dspack-studio/docs/repositioning/d1-publication/functional/inspector-safety-final-evidence/tools; R=$T/regress-x.sh; X=playwright.composer-experimental.config.ts; mkdir -p $O/inventory $O/routes
until grep -q alldone $S/x/builds.txt; do sleep 3; done
rm -rf apps/composer/out apps/composer/out-experimental apps/composer/out-local; for k in "" -experimental -local; do cp -r $S/art/x${k:--default} apps/composer/out$k; done
if [ "$1" != regression ]; then
  rm -f $O/inventory/*; PR=$S/x/probes
  ( IS_OBS=$O/inventory/local.jsonl pnpm exec playwright test --config $S/x/local/pw.config.ts --reporter=list > $O/inventory/local.txt 2>&1 ) &
  PROBES=$PR IS_OBS=$O/inventory/inventory-0.9.1.jsonl $S/tools/pw.sh x-experimental 3840 composer-experimental 3 zz-x-inventory.spec.ts > $O/inventory/inventory-0.9.1.txt 2>&1 & wait
  ( INV_KIND=default PROBES=$PR IS_OBS=$O/inventory/default.jsonl $S/tools/pw.sh x-default 3841 composer-experimental 2 zz-x-inventory.spec.ts > $O/inventory/default.txt 2>&1 ) &
  IS_SIZES=390x844,844x390 PROBES=$PR IS_OBS=$O/inventory/inventory-1.0.jsonl $S/tools/pw.sh x-experimental 3842 composer-experimental-a2ui-1.0 2 zz-x-inventory.spec.ts > $O/inventory/inventory-1.0.txt 2>&1 & wait; echo inventory-done
  bash $S/x/routes.sh x-experimental $O/routes 3844; echo routes-done
  P=3800; for N in $(python3 $T/controls-x.py list); do case $N in x*) G=" X[12] [0-9]+x";; p*) G=" P[12] [0-9]+x";; *) G=" (M[12]|C1) [0-9]+x";; esac
    BASE=$P W=2 $S/tools/both.sh nc-$N-experimental $N $O/controls composer-inspector-safety.spec.ts -g "$G"; P=$((P+2)); done; echo controls-done; fi
$R exp-0.9.1-1 $X composer-experimental 2 3830 --shard=1/2 & $R exp-0.9.1-2 $X composer-experimental 2 3831 --shard=2/2 & wait; echo exp-0.9.1-done
$R exp-1.0-1 $X composer-experimental-a2ui-1.0 2 3832 --shard=1/2 & $R exp-1.0-2 $X composer-experimental-a2ui-1.0 2 3833 --shard=2/2 & wait; echo exp-1.0-done
$R smoke playwright.composer-smoke.config.ts "" "" "" ; $R agent playwright.composer-agent.config.ts "" "" ""; $R local playwright.composer-local.config.ts "" "" ""; $R agent-experimental playwright.composer-agent-experimental.config.ts "" "" ""; echo suites-done
{ echo "# pnpm test and pnpm -r typecheck at $(git rev-parse --short HEAD)"; pnpm test 2>&1; echo "EXIT test $?"; pnpm -r typecheck 2>&1; echo "EXIT typecheck $?"; date -u; } > $O/regression/pnpm-test-and-typecheck.txt; echo unit-done
BASE=3840 $S/tools/both.sh x-experimental repeat-3 $O/repeated composer-inspector-safety.spec.ts --repeat-each=3; echo CHAIN-DONE
