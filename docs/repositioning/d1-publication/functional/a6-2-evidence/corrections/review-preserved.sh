#!/bin/bash
# SF-1/SF-2 corrections: the independent A6.2 review, preserved unedited. Read-only.
cd "$(git rev-parse --show-toplevel)"
C=${1:-HEAD}; R=adf2b09; P=docs/repositioning/d1-publication/a6-2-review
date -u
echo "candidate: $(git rev-parse $C)"
echo "review commit adf2b09: $(git rev-parse $R)  origin/claude/beautiful-mayer-ape0bx: $(git rev-parse origin/claude/beautiful-mayer-ape0bx 2>/dev/null)  parent: $(git rev-parse $R^)"
echo "review tree at review: $(git rev-parse $R:$P)  at candidate: $(git rev-parse $C:$P)  equal: $([ "$(git rev-parse $R:$P)" = "$(git rev-parse $C:$P)" ] && echo yes || echo NO)"
echo "tracked files at candidate: $(git ls-tree -r --name-only $C -- $P | wc -l)"
X=$(mktemp -d); git archive $C $P | tar -x -C $X
echo "checksums: $( (cd $X/$P && sha256sum -c SHA256SUMS 2>/dev/null | grep -c ': OK$') ) OK of $(grep -c . $X/$P/SHA256SUMS) listed"; rm -rf $X
echo "paths the review commit adds outside $P: $(git diff --name-only $R^ $R | grep -vc "^$P/")"
