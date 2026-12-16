#!/bin/bash
# A6 architecture: the A6a closure carry-forward and every preserved review. Read-only.
cd "$(git rev-parse --show-toplevel)"
C=${1:-HEAD}; M=1f44d45da86ffbfd03ed718382764ec550b4c27b
P=docs/repositioning/d1-publication
date -u
echo "candidate: $(git rev-parse $C)   main: $M"
echo "== A6a closure carry-forward =="
echo "e73be0a = $(git rev-parse e73be0a); e5f75dc = $(git rev-parse e5f75dc); 6c67cad = $(git rev-parse 6c67cad)"
echo "parent of e5f75dc: $(git rev-parse e5f75dc^) (main is $M)"
echo "is e5f75dc an ancestor of candidate: $(git merge-base --is-ancestor e5f75dc $C && echo yes || echo no); 6c67cad: $(git merge-base --is-ancestor 6c67cad $C && echo yes || echo no)"
echo "paths in e5f75dc outside $P/a6a-corrections-review/: $(git diff --name-only e5f75dc^ e5f75dc | grep -vc "^$P/a6a-corrections-review/")  inside: $(git diff --name-only e5f75dc^ e5f75dc | grep -c "^$P/a6a-corrections-review/")"
echo "paths in 6c67cad outside docs/: $(git diff --name-only 6c67cad^ 6c67cad | grep -vc '^docs/')  inside docs/: $(git diff --name-only 6c67cad^ 6c67cad | grep -c '^docs/')"
echo "paths main..6c67cad: total $(git diff --name-only $M 6c67cad | wc -l), outside docs/ $(git diff --name-only $M 6c67cad | grep -vc '^docs/')"
echo "patch-id e73be0a: $(git show e73be0a | git patch-id --stable | cut -d' ' -f1)"
echo "patch-id e5f75dc: $(git show e5f75dc | git patch-id --stable | cut -d' ' -f1)"
echo "== The final A6a review (a6a-corrections-review) =="
for c in e73be0a e5f75dc 6c67cad $C; do echo "tree of $P/a6a-corrections-review at $c: $(git rev-parse $c:$P/a6a-corrections-review)  tracked files: $(git ls-tree -r --name-only $c -- $P/a6a-corrections-review | wc -l)"; done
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
    for base in $(dirname $f) $X/$d $X; do
      ok=$( (cd $base && sha256sum -c $f 2>/dev/null | grep -c ': OK$') ); rc=$( (cd $base && sha256sum -c --quiet $f >/dev/null 2>&1; echo $?) )
      if [ "$rc" = 0 ]; then from=${base#$X}; break; fi
    done
    echo "$(basename $d): $n files; ${f#$X/$d/} $ok/$tot (exit $rc; paths from ${from:-?}/); $same"
  done
done
echo "review folders: $nrev; checksum files: $nsum"
rm -rf $X
