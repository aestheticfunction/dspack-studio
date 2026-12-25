#!/usr/bin/env bash
# spec.sh <artifact> <port> <tag> [playwright args]: the journey-deletion spec against one built artifact, on loopback
cd /home/user/dspack-studio; export SCRATCH=/tmp/claude-0/s/764485269694/scratchpad CFG=playwright.composer-smoke.config.ts PROJECT=composer-product ONLY=${ONLY-composer-journey-deletion.spec.ts}
export ART=$1 WPORT=$2 TAG=$3 WORKERS=${WORKERS:-4}; shift 3
npx playwright test -c $SCRATCH/tools/wrapper.config.ts "$@" 2>&1
