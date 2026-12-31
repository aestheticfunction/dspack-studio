#!/bin/bash
# The default artifact depends on the folder it is built in (Next.js orders some modules by absolute path), so main and the
# candidate are compared from builds made in ONE folder: the worktree where main was built is switched to the candidate
# and the default build repeated. Usage: build-candidate-at-mains-folder.sh <worktree where main was built> <log>
cd "$1" || exit 2; { git status --porcelain | head; git clean -fdxq -e node_modules . ; git checkout -q --detach fd2e5dc798987322b10d8248927ae68ad9889940 && git rev-parse HEAD && pnpm install --frozen-lockfile --prefer-offline 2>&1 | tail -2 && pnpm build:contracts 2>&1 | tail -1 && pnpm --filter composer build 2>&1 | tail -3; echo "exit code: $?"; } > "$2" 2>&1
