#!/bin/bash
# Second targeted revisions: regression at the head, every browser suite through the local wrapper, against the artifacts that
# revisions-2/tools/build-one.sh left in place (revisions/tools/regress-rev.sh with its output directory and these words changed). One suite at a time; each log headed with what it ran.
cd /home/user/dspack-studio
S=/tmp/claude-0/s/888723837667/scratchpad
R=/home/user/dspack-studio/docs/repositioning/d1-publication/functional/interaction-readiness-evidence/revisions-2/regression; mkdir -p $R
H=$(git rev-parse --short=7 HEAD)
run () { # file cfg project workers
  local file=$1 cfg=$2 project=$3 workers=$4
  { echo "# $cfg${project:+, project $project}, at $H's code and tests, through tools/wrapper.config.ts (CFG=$cfg), against the head's artifacts from revisions-2/tools/build-one.sh"
    CFG=$cfg PROJECT=$project WORKERS=$workers TAG=reg-$file timeout 3600 pnpm exec playwright test --config $S/tools/wrapper.config.ts --reporter=list 2>&1
    echo "EXIT $?"; date -u; } > $R/$file.txt
  echo "$file: $(grep -E '^\s+[0-9]+ (passed|failed|flaky|skipped|did not run)' $R/$file.txt | tr -s ' ' | tr '\n' ' ')"
}
for s in "$@"; do
  case $s in
    exp1) run browser-experimental-full-part1 playwright.composer-experimental.config.ts composer-experimental 2 ;;
    exp2) run browser-experimental-full-part2 playwright.composer-experimental.config.ts composer-experimental-a2ui-1.0 2 ;;
    local) run browser-composer-local playwright.composer-local.config.ts "" "" ;;
    smoke) run browser-composer-smoke playwright.composer-smoke.config.ts "" "" ;;
    agent) run browser-composer-agent playwright.composer-agent.config.ts "" "" ;;
    agentx) run browser-composer-agent-experimental playwright.composer-agent-experimental.config.ts "" "" ;;
  esac
done
