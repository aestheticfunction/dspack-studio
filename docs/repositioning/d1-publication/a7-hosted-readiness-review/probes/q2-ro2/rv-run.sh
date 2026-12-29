#!/bin/bash
# usage: rv-run.sh <output name> <VAR=value ...> -- <playwright arguments>
# Runs the review's configuration in the scratch checkout and keeps the command, the environment given and the runner's whole output.
S=/tmp/claude-0/s/895082739755/scratchpad; W=$S/wt-q2ro2; O=$S/review/outputs/q2-ro2
name=$1; shift; envs=(); while [ "$1" != "--" ]; do envs+=("$1"); shift; done; shift
cd $W
{ echo "# $(date -u +%FT%TZ)  candidate fd2e5dc7, scratch checkout; 4 processors shared with other review work"
  echo "# env: ${envs[*]}"
  echo "# command: pnpm exec playwright test --config rv.config.ts --trace off $*"
  env PLAYWRIGHT_BROWSERS_PATH=$S/pw-browsers CI=1 FORCE_COLOR=0 "${envs[@]}" pnpm exec playwright test --config rv.config.ts --trace off "$@" 2>&1
  echo "# exit $?"; } > $O/$name.txt
tail -n 12 $O/$name.txt | cut -c1-400
