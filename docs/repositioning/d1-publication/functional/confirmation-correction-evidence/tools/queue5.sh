#!/usr/bin/env bash
# queue5.sh: lane 2, once it is free: what CI never reached at 94e2ed7c, on the artifacts of the corrected commit (out-local, out-experimental)
S=/tmp/claude-0/s/651311929823/scratchpad; cd /home/user/dspack-studio
while pgrep -f "TAG=none-such" >/dev/null || [ -z "$(grep -aE '^ +[0-9]+ (passed|failed)' $S/logs/h-local-091-1.txt)" ]; do sleep 3; done
echo "start $(date -u +%T)"
$S/tools/local.sh l-project composer-inspector-safety.spec.ts "(W1|W2|W3|X1|X2|X3|E3) .*project"
for s in local agent-experimental; do
  SCRATCH=$S CFG=playwright.composer-$s.config.ts TAG=fix-$s WORKERS=1 npx playwright test -c $S/tools/wrapper.config.ts 2>&1 | sed -u -E 's/\x1b\[[0-9;]*m//g' > $S/fix/local/suite-$s.txt
  echo "$s: $(grep -aE '^ +[0-9]+ (passed|failed|flaky|skipped|did not run)' $S/fix/local/suite-$s.txt | tr -s ' ' | paste -sd';')"; grep -a "✘" $S/fix/local/suite-$s.txt | cut -c1-200
done
$S/tools/local.sh l-shared composer-confirmations.spec.ts "Q[1-5]" "Withdraw approval…|Restore approval…|Q5 state Remove"
echo "queue5 done $(date -u +%T)"
