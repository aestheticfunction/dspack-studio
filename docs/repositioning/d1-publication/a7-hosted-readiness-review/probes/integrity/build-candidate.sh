#!/bin/bash
# Clean-checkout builds and guards of the candidate (fd2e5dc7). Usage: build-candidate.sh <worktree> <output folder>
W=$1; O=$2; cd "$W" || exit 2
run() { name=$1; shift; { echo "\$ $*"; echo "# in a clean worktree of $(git rev-parse HEAD), $(date -u +%FT%TZ)"; "$@" 2>&1; echo "exit code: $?"; } > "$O/05-$name.txt"; tail -1 "$O/05-$name.txt"; }
run build-contracts pnpm build:contracts
run build-default pnpm --filter composer build
run build-experimental pnpm --filter composer build:experimental
run build-local pnpm --filter composer build:local
run guard-local-artifact node apps/composer/scripts/check-experimental-deploy.mjs --local-artifact
run guard-default-artifact node apps/composer/scripts/check-default-artifact.mjs
git status --porcelain > "$O/05-git-status-after-builds.txt"
