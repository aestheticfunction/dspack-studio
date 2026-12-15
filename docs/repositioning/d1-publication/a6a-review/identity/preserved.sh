#!/bin/bash
# A6a review: A5's documentation-only closure carry-forward, and every preserved review. Read-only.
cd /home/user/dspack-studio
git fetch -q origin claude/zealous-cori-db01w0 claude/zealous-newton-5ctvpm
C=3195e62f5a4ccbb76986e812800407579756cca3; M=4e634939c8ece0b92caf88f51d32eb8d93fca369
P=docs/repositioning/d1-publication
date -u
echo "== A5 closure carry-forward =="
echo "accd4b3 = $(git rev-parse accd4b3); 58eb2ef = $(git rev-parse 58eb2ef); e5a93de = $(git rev-parse e5a93de)"
echo "parent of b4edc43: $(git rev-parse b4edc43^) (main is $M)"
echo "paths in b4edc43 outside $P/a5-n1-review/: $(git diff --name-only b4edc43^ b4edc43 | grep -vc "^$P/a5-n1-review/")  inside: $(git diff --name-only b4edc43^ b4edc43 | grep -c "^$P/a5-n1-review/")"
echo "paths in cabc9df outside docs/: $(git diff --name-only cabc9df^ cabc9df | grep -vc '^docs/')  inside docs/: $(git diff --name-only cabc9df^ cabc9df | grep -c '^docs/')"
echo "paths main..cabc9df: total $(git diff --name-only $M cabc9df | wc -l), outside docs/ $(git diff --name-only $M cabc9df | grep -vc '^docs/')"
echo "tree cabc9df: $(git rev-parse cabc9df^{tree})  tree 58eb2ef: $(git rev-parse 58eb2ef^{tree})  diff lines: $(git diff 58eb2ef cabc9df | wc -l)"
echo "patch-id accd4b3: $(git show accd4b3 | git patch-id --stable | cut -d' ' -f1)"
echo "patch-id b4edc43: $(git show b4edc43 | git patch-id --stable | cut -d' ' -f1)"
echo "patch-id 58eb2ef: $(git show 58eb2ef | git patch-id --stable | cut -d' ' -f1)"
echo "patch-id cabc9df: $(git show cabc9df | git patch-id --stable | cut -d' ' -f1)"
echo "== The final A5 review (a5-n1-review) =="
for c in e5a93de accd4b3 b4edc43 $C; do echo "tree of $P/a5-n1-review at $c: $(git rev-parse $c:$P/a5-n1-review)  files: $(git ls-tree -r --name-only $c -- $P/a5-n1-review | wc -l)"; done
echo "== Clean extract of the candidate, every review folder's checksums =="
X=$(mktemp -d); git archive $C $P | tar -x -C $X
nrev=0; nsum=0
for d in $(git ls-tree -d --name-only $C $P/ | grep -E 'review$'); do
  nrev=$((nrev+1))
  n=$(find $X/$d -type f | wc -l)
  tm=$(git rev-parse -q --verify $M:$d 2>/dev/null || echo "absent-at-main"); tc=$(git rev-parse $C:$d)
  same=$([ "$tm" = "$tc" ] && echo "tree identical to main" || echo "tree differs from main ($tm)")
  sums=$(find $X/$d -type f \( -name 'SHA256SUMS*' -o -name '*.sha256' \) | sort)
  if [ -z "$sums" ]; then echo "$(basename $d): $n files; no checksum file; $same"; continue; fi
  for f in $sums; do
    nsum=$((nsum+1))
    tot=$(grep -c . $f); ok=0; rc=1; from=""
    # A checksum file names its paths from its own folder, from the review's root, or from the repository's root.
    for base in $(dirname $f) $X/$d $X; do
      ok=$( (cd $base && sha256sum -c $f 2>/dev/null | grep -c ': OK$') ); rc=$( (cd $base && sha256sum -c --quiet $f >/dev/null 2>&1; echo $?) )
      if [ "$rc" = 0 ]; then from=${base#$X}; break; fi
    done
    echo "$(basename $d): $n files; ${f#$X/$d/} $ok/$tot (exit $rc; paths from ${from:-?}/); $same"
  done
done
echo "review folders: $nrev; checksum files: $nsum"
rm -rf $X
