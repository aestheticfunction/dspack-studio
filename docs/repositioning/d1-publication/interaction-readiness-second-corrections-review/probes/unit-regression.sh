#!/usr/bin/env bash
# Interaction-readiness second corrections review: CI's unit and type steps at the head, in a worktree of its own
# (pnpm --filter @dspack-studio/contracts build:catalogs; pnpm test; pnpm -r typecheck).
# Usage: unit-regression.sh <worktree at the head with dependencies installed> <output dir>
set -u
cd "$1"; OUT=$2; mkdir -p "$OUT"
echo "at $(git rev-parse HEAD); $(date -u +%H:%M:%S) UTC" > "$OUT/units-and-types-at-head.txt"
{
  echo "== pnpm --filter @dspack-studio/contracts build:catalogs"; pnpm --filter @dspack-studio/contracts build:catalogs 2>&1 | tail -2
  echo "== pnpm test"; pnpm test 2>&1 | sed 's/\x1b\[[0-9;]*m//g' | grep -E "Test Files|      Tests |FAIL|failed|ERR_|✗|×|interaction-readiness" | cut -c1-240
  echo "exit of pnpm test: ${PIPESTATUS[0]}"
  echo "== pnpm -r typecheck"; pnpm -r typecheck 2>&1 | sed 's/\x1b\[[0-9;]*m//g' | grep -E "error|Done|typecheck" | cut -c1-200 | tail -40
  echo "exit of typecheck: ${PIPESTATUS[0]}"
  echo "worktree: $(git status --porcelain | wc -l) changed or untracked files; $(date -u +%H:%M:%S) UTC"
} >> "$OUT/units-and-types-at-head.txt" 2>&1
