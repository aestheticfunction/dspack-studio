#!/usr/bin/env bash
# Recovery UX review: does the default-artifact guard (check-default-artifact.mjs, 137 markers at the head) catch the two
# new markers? The guard is copied, with an artifact as its `out`, into a scratch tree; nothing in the worktree changes.
# Usage: marker-guard.sh <worktree at the head> <head default artifact> <head experimental artifact> <scratch dir>
set -u
WT=$1; DEF=$2; EXP=$3; T=$4/guard
run () { # label, artifact dir, optional phrase to plant
  rm -rf "$T"; mkdir -p "$T/apps/composer/scripts" "$T/apps/composer/experimental"
  cp -r "$WT/apps/composer/experimental/blocks" "$T/apps/composer/experimental/blocks"   # the guard reads the block ids from the sidecars
  cp "$WT/apps/composer/scripts/check-default-artifact.mjs" "$T/apps/composer/scripts/"
  cp -r "$2" "$T/apps/composer/out"
  if [ -n "${3:-}" ]; then f=$(ls "$T"/apps/composer/out/_next/static/chunks/*.js | head -1); printf '\n/* %s */\n' "$3" >> "$f"; echo "   planted in ${f##*/}: $3"; fi
  (cd "$T/apps/composer" && node scripts/check-default-artifact.mjs 2>&1 | grep -E "^check-default-artifact|use Finish restoring again|use Remove what was copied again|^Error|ENOENT" | cut -c1-230 | head -8; echo "   exit ${PIPESTATUS[0]}")
}
echo "== guard script: sha256 $(sha256sum "$WT/apps/composer/scripts/check-default-artifact.mjs" | cut -c1-64); blob at the head $(cd "$WT" && git rev-parse 95494f3:apps/composer/scripts/check-default-artifact.mjs), in the worktree $(cd "$WT" && git hash-object apps/composer/scripts/check-default-artifact.mjs)"
echo "== 1. the head's default artifact, as built (expect clean)"; run clean "$DEF"
echo "== 2. the same, with the first new marker planted (expect a failure naming it)"; run p1 "$DEF" "use Finish restoring again"
echo "== 3. the same, with the second new marker planted (expect a failure naming it)"; run p2 "$DEF" "use Remove what was copied again"
echo "== 4. the head's experimental artifact given to the guard as if it were the default (expect a failure naming both)"; run exp "$EXP"
rm -rf "$T"
