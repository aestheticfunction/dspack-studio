#!/usr/bin/env bash
# Inspector Safety revisions review: the default artifact of main, and of the reviewed head 8124f74, built again in this
# session, in the same worktree directory and by the same commands as the revised head's. Two builds of one source made a
# day apart in this container differ in three small files that hold module ids (see outputs/isolation); a comparison is
# only fair between builds of one session. Then the revised head's default once more, to see whether two builds of one
# source in one session agree. Usage: rebuild-baselines.sh <build worktree> <artifact dir>
set -u
WT=$1; A=$2
cd "$WT"
one () { local label=$1 sha=$2
  git checkout -q --detach "$sha" || exit 1
  rm -rf apps/composer/.next apps/composer/out
  pnpm --filter composer build 2>&1 | grep -E "check-default-artifact|rror|Compiled"
  rm -rf "$A/$label"; cp -r apps/composer/out "$A/$label"
  echo "-- $label at $(git rev-parse HEAD): $(find "$A/$label" -type f | wc -l) files; $(date -u +%H:%M:%S) UTC"
}
one main-default-again a7094c0eb4ffc991405323888fcb8ed7720509d0
one head-default-again 8124f74414e6f1785f62c032a2ad893577c98c55
one rev-default-again 2ad50c5b02abbf808ce644b6177c887cfb2e3c7e
echo "at $(git rev-parse HEAD); tracked files changed: $(git status --short | grep -v '^??' | wc -l)"
