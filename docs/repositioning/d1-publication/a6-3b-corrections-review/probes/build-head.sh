#!/usr/bin/env bash
# Build the default, experimental and local-only artifacts in a worktree. Usage: build-head.sh <worktree> <label>
set -euo pipefail
W="$1"; L="$2"; O="${OUT_DIR:-$(dirname "$0")/../out}"
cd "$W"
pnpm build:contracts > "$O/build-$L-contracts.txt" 2>&1
pnpm --filter composer build > "$O/build-$L-default.txt" 2>&1; echo "default exit $?" >> "$O/build-$L-default.txt"
pnpm --filter composer build:experimental > "$O/build-$L-experimental.txt" 2>&1; echo "experimental exit $?" >> "$O/build-$L-experimental.txt"
pnpm --filter composer build:local > "$O/build-$L-local.txt" 2>&1; echo "local exit $?" >> "$O/build-$L-local.txt"
echo done
