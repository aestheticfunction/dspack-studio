#!/usr/bin/env bash
# Interaction-readiness review: does the default-artifact guard (check-default-artifact.mjs, 138 markers at the head)
# catch the new marker? The guard is copied, with an artifact as its `out`, into a scratch tree; nothing in the
# worktree changes. (The Recovery UX review's script, for this increment's one marker.)
# Usage: marker-guard.sh <worktree at the head> <head default artifact> <head experimental artifact> <scratch dir> <head sha> <base default artifact>
set -u
WT=$1; DEF=$2; EXP=$3; T=$4/guard; H=$5; BASEDEF=$6
run () { # label, artifact dir, optional phrase to plant
  rm -rf "$T"; mkdir -p "$T/apps/composer/scripts" "$T/apps/composer/experimental"
  cp -r "$WT/apps/composer/experimental/blocks" "$T/apps/composer/experimental/blocks"   # the guard reads the block ids from the sidecars
  cp "$WT/apps/composer/scripts/check-default-artifact.mjs" "$T/apps/composer/scripts/"
  cp -r "$2" "$T/apps/composer/out"
  if [ -n "${3:-}" ]; then f=$(ls "$T"/apps/composer/out/_next/static/chunks/*.js | head -1); printf '\n/* %s */\n' "$3" >> "$f"; echo "   planted in ${f##*/}: $3"; fi
  (cd "$T/apps/composer" && node scripts/check-default-artifact.mjs 2>&1 | grep -E "^check-default-artifact|check for unfinished restores|^Error|ENOENT" | cut -c1-230 | head -8; echo "   exit ${PIPESTATUS[0]}")
}
echo "== guard script: sha256 $(sha256sum "$WT/apps/composer/scripts/check-default-artifact.mjs" | cut -c1-64); blob at the head $(cd "$WT" && git rev-parse $H:apps/composer/scripts/check-default-artifact.mjs), in the worktree $(cd "$WT" && git hash-object apps/composer/scripts/check-default-artifact.mjs)"
echo "== 1. the head's default artifact, as built (expect clean)"; run clean "$DEF"
echo "== 2. the same, with the new marker planted (expect a failure naming it)"; run p1 "$DEF" "check for unfinished restores"
echo "== 3. the head's experimental artifact given to the guard as if it were the default (expect a failure naming the new marker among others)"; run exp "$EXP"
echo "== 4. the base's default artifact under the head's guard (expect clean: the default artifact is the same program)"; run base "$BASEDEF"
rm -rf "$T"
