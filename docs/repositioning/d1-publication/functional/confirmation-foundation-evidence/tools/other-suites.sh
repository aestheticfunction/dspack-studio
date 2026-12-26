#!/usr/bin/env bash
# other-suites.sh: the repository's local-only, agent-experimental, agent and smoke suites, unchanged, with this container's browser
S=/tmp/claude-0/s/651311929823/scratchpad; cd /home/user/dspack-studio
for s in local agent-experimental agent smoke; do
  SCRATCH=$S CFG=playwright.composer-$s.config.ts TAG=os nice -n 10 npx playwright test -c $S/tools/wrapper.config.ts 2>&1 | sed -u -E 's/\x1b\[[0-9;]*m//g' > $S/regression/suite-$s.log
  echo "$s: $(grep -E '^ +[0-9]+ (passed|failed|flaky|skipped|did not run)' $S/regression/suite-$s.log | tr -s ' ' | paste -sd';')"; grep "✘" $S/regression/suite-$s.log | cut -c1-200
done
