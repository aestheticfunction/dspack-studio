#!/usr/bin/env bash
# suite.sh <config> <workers> <tag> [playwright args]: one repository suite, whole, through wrapper.config.ts, against the artifacts in apps/composer
cd /home/user/dspack-studio; export SCRATCH=/tmp/claude-0/s/764485269694/scratchpad CFG=$1 WORKERS=$2 TAG=$3; shift 3
echo "# $CFG $* at $(git rev-parse --short HEAD), through wrapper.config.ts"; npx playwright test -c $SCRATCH/tools/wrapper.config.ts "$@" 2>&1 | sed -E 's/\x1b\[[0-9;]*m//g'; r=${PIPESTATUS[0]}; echo "EXIT $r"; date -u; exit $r
