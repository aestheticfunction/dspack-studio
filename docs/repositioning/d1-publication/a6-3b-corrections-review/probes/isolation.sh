#!/usr/bin/env bash
# REVIEW-ONLY (second round). Default artifact of main (e2ecfde) and of the reviewed head (14d14c3), each built in the SAME scratch
# worktree path, compared file by file; then the reviewer's own word scan of the head's three artifacts.
# Usage: isolation.sh <scratch-worktree> <head-worktree-with-artifacts> <out-dir>
set -uo pipefail
W="$1"; H="$2"; O="$3"
cd "$W"
for rev in e2ecfde444dac1baed658836c1b78b8d59c0d600 14d14c3293a0840213657921256ab9eaf4e8df95; do
  git checkout -q --detach "$rev"
  short="${rev:0:7}"
  pnpm build:contracts > "$O/isolation-build-$short-contracts.txt" 2>&1
  pnpm --filter composer build > "$O/isolation-build-$short-default.txt" 2>&1; echo "exit $?" >> "$O/isolation-build-$short-default.txt"
  rm -rf "$O/../default-$short"; cp -r apps/composer/out "$O/../default-$short"
done
cd "$O/.."
{
  echo "default artifact, main e2ecfde vs head 14d14c3, both built at the same path"
  for d in default-e2ecfde default-14d14c3; do echo "$d: $(find $d -type f | wc -l) files, $(du -sb $d | cut -f1) bytes"; done
  echo "--- file lists (names with per-build ids shown as they are)"
  diff <(cd default-e2ecfde && find . -type f | sort) <(cd default-14d14c3 && find . -type f | sort) && echo "same file names"
  same=0; differ=0
  while read -r f; do
    if [ -f "default-14d14c3/$f" ] && cmp -s "default-e2ecfde/$f" "default-14d14c3/$f"; then same=$((same+1)); else differ=$((differ+1)); echo "DIFFERS: $f"; fi
  done < <(cd default-e2ecfde && find . -type f | sort)
  echo "byte-identical: $same; differing or absent: $differ"
} > "$O/isolation-default-main-vs-head.txt" 2>&1
cat "$O/isolation-default-main-vs-head.txt"
