#!/usr/bin/env bash
# Build the three composer artifacts from a worktree and keep them under <art dir>/<label>-{default,experimental,local}
# Usage: build3.sh <worktree> <art dir> <label> <log dir>
set -u
WT=$1; A=$2; L=$3; O=$4; mkdir -p "$A" "$O"
cd "$WT"
pnpm install --frozen-lockfile --offline > "$O/$L-install.txt" 2>&1
pnpm build:contracts > "$O/$L-contracts.txt" 2>&1
echo "$L source: $(git rev-parse HEAD), tracked changes $(git status --porcelain --untracked-files=no | wc -l)" | tee "$O/$L-builds.txt"
for v in default experimental local; do
  case $v in default) s=build; d=out;; experimental) s=build:experimental; d=out-experimental;; local) s=build:local; d=out-local;; esac
  rm -rf apps/composer/$d apps/composer/.next
  pnpm --filter composer $s > "$O/$L-$v.build.txt" 2>&1; rc=$?
  if [ -f apps/composer/$d/index.html ]; then rm -rf "$A/$L-$v"; mv apps/composer/$d "$A/$L-$v"; fi
  echo "$(date -u +%H:%M:%SZ) $L $v: exit $rc; compiled $(grep -c 'Compiled successfully' "$O/$L-$v.build.txt"); artifact $([ -d "$A/$L-$v" ] && echo kept || echo MISSING); files $(find "$A/$L-$v" -type f 2>/dev/null | wc -l)" | tee -a "$O/$L-builds.txt"
done
echo "worktree after: tracked changes $(git status --porcelain --untracked-files=no | wc -l)" | tee -a "$O/$L-builds.txt"
