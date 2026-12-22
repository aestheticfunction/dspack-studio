#!/bin/bash
# chain-w.sh: once the controls are built, the controls' runs, the whole new-and-old spec repeated for the W tests, then every suite.
cd /home/user/dspack-studio; S=/tmp/claude-0/s/425343739498/scratchpad; E=$PWD/docs/repositioning/d1-publication/functional/inspector-safety-withdrawal-evidence; R=$E/tools/regress-w.sh; X=playwright.composer-experimental.config.ts
until grep -q alldone $S/w/cb.txt; do sleep 3; done
rm -rf apps/composer/out apps/composer/out-experimental apps/composer/out-local; for k in "" -experimental -local; do cp -r $S/art/w${k:--default} apps/composer/out$k; done
P=3800; for N in $(python3 $E/tools/controls-w.py list); do BASE=$P W=1 $S/tools/both.sh nc-$N-experimental $N $E/controls composer-inspector-safety.spec.ts -g "W1 (320x568|640x360|1440x900)|W2 (320x568 project|1024x480)|W3 |W4 " & P=$((P+4)); while [ $(jobs -rp | wc -l) -ge 2 ]; do wait -n; done; done; wait; echo controls-done
$R exp-0.9.1-1 $X composer-experimental 2 3830 --shard=1/2 & $R exp-0.9.1-2 $X composer-experimental 2 3831 --shard=2/2 & wait; echo exp-0.9.1-done
$R exp-1.0-1 $X composer-experimental-a2ui-1.0 2 3832 --shard=1/2 & $R exp-1.0-2 $X composer-experimental-a2ui-1.0 2 3833 --shard=2/2 & wait; echo exp-1.0-done
$R smoke playwright.composer-smoke.config.ts "" "" "" ; $R agent playwright.composer-agent.config.ts "" "" ""; $R local playwright.composer-local.config.ts "" "" ""; $R agent-experimental playwright.composer-agent-experimental.config.ts "" "" ""; echo suites-done
{ echo "# pnpm test and pnpm -r typecheck at $(git rev-parse --short HEAD)"; pnpm test 2>&1; echo "EXIT test $?"; pnpm -r typecheck 2>&1; echo "EXIT typecheck $?"; date -u; } > $E/regression/pnpm-test-and-typecheck.txt; echo unit-done
BASE=3840 $S/tools/both.sh w-experimental repeat-3 $E/repeated composer-inspector-safety.spec.ts --repeat-each=3; echo CHAIN-DONE
