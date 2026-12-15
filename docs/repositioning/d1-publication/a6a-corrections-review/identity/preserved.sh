#!/bin/bash
# A6a, S1 targeted review: the original independent review as preserved on the candidate, and every earlier review.
# Read-only.
cd /home/user/dspack-studio
C=88f686e9fb2671806a1230b793448ee8de67fa46; PREV=3195e62f5a4ccbb76986e812800407579756cca3; E=e85a5273a0324c667041961d7a1a1da8cccb8747
P=docs/repositioning/d1-publication
date -u
echo "== The original review (a6a-review), preserved as fdfaaa9 =="
echo "fdfaaa9 = $(git rev-parse fdfaaa9); parent $(git rev-parse fdfaaa9^) (the previous candidate is $PREV)"
echo "paths in fdfaaa9: $(git diff --name-only fdfaaa9^ fdfaaa9 | wc -l); outside $P/a6a-review/: $(git diff --name-only fdfaaa9^ fdfaaa9 | grep -vc "^$P/a6a-review/")"
echo "patch-id e85a527: $(git show $E | git patch-id --stable | cut -d' ' -f1)"
echo "patch-id fdfaaa9: $(git show fdfaaa9 | git patch-id --stable | cut -d' ' -f1)"
for c in $E fdfaaa9 $C; do echo "tree of $P/a6a-review at $(git rev-parse --short $c): $(git rev-parse $c:$P/a6a-review)  files tracked: $(git ls-tree -r --name-only $c -- $P/a6a-review | wc -l)"; done
echo "REVIEW.md sha256 at e85a527: $(git show $E:$P/a6a-review/REVIEW.md | sha256sum | cut -c1-16)  at candidate: $(git show $C:$P/a6a-review/REVIEW.md | sha256sum | cut -c1-16)"
for c in fdfaaa9 $C; do
  X=$(mktemp -d); git archive $c $P/a6a-review | tar -x -C $X
  ( cd $X/$P/a6a-review && echo "clean extract of $(git -C /home/user/dspack-studio rev-parse --short $c): $(find . -type f | wc -l) files; checksum entries $(grep -c . SHA256SUMS); OK $(sha256sum -c SHA256SUMS 2>/dev/null | grep -c ': OK$'); sha256sum -c exit $(sha256sum -c --quiet SHA256SUMS >/dev/null 2>&1; echo $?); files not listed: $(find . -type f ! -name SHA256SUMS | sed 's|^\./||' | LC_ALL=C sort | diff - <(awk '{print $2}' SHA256SUMS | LC_ALL=C sort) | wc -l)" )
  rm -rf $X
done
echo "== Clean extract of the candidate, every review folder: tree against 3195e62, and its checksums =="
X=$(mktemp -d); git archive $C $P | tar -x -C $X
nrev=0; nsum=0; nsame=0
for d in $(git ls-tree -d --name-only $C $P/ | grep -E 'review$'); do
  nrev=$((nrev+1))
  n=$(find $X/$d -type f | wc -l)
  tp=$(git rev-parse -q --verify $PREV:$d 2>/dev/null || echo "absent"); tc=$(git rev-parse $C:$d)
  if [ "$tp" = "$tc" ]; then same="tree identical to 3195e62"; nsame=$((nsame+1)); elif [ "$tp" = absent ]; then same="not at 3195e62 (new)"; else same="TREE DIFFERS from 3195e62"; fi
  sums=$(find $X/$d -type f \( -name 'SHA256SUMS*' -o -name '*.sha256' \) | sort)
  if [ -z "$sums" ]; then echo "$(basename $d): $n files; no checksum file; $same"; continue; fi
  for f in $sums; do
    nsum=$((nsum+1))
    tot=$(grep -c . $f); ok=0; rc=1; from=""
    for base in $(dirname $f) $X/$d $X; do
      ok=$( (cd $base && sha256sum -c $f 2>/dev/null | grep -c ': OK$') ); rc=$( (cd $base && sha256sum -c --quiet $f >/dev/null 2>&1; echo $?) )
      if [ "$rc" = 0 ]; then from=${base#$X}; break; fi
    done
    echo "$(basename $d): $n files; ${f#$X/$d/} $ok/$tot (exit $rc; paths from ${from:-?}/); $same"
  done
done
echo "review folders: $nrev; tree-identical to 3195e62: $nsame; checksum files: $nsum"
rm -rf $X
