#!/usr/bin/env bash
# Second review: a second worktree made ready to build variants of the default artifact, so that the reviewed checkout is
# never changed. Dependencies from the local store, then the contracts and the packages, as the repository's own build does.
# Usage: variant-setup.sh <worktree>
set -u
cd "$1"
pnpm install --frozen-lockfile --offline 2>&1 | tail -2
pnpm build:contracts 2>&1 | tail -1
pnpm build 2>&1 | grep -E "rror|Done" | tail -3
echo "ready $(date -u +%H:%M:%SZ): $(git rev-parse --short HEAD), tracked changes $(git status --porcelain --untracked-files=no | wc -l)"
