#!/bin/bash
# A6.2 checkpoint: the A6.1 closure carry-forward and every preserved review. Read-only.
cd "$(git rev-parse --show-toplevel)"
C=${1:-HEAD}; M=b0815a4af501150509f36ed8f4028bd027f08ea9
P=docs/repositioning/d1-publication
date -u
echo "candidate: $(git rev-parse $C)   main: $M"
echo "== A6.1 closure carry-forward =="
echo "e8ee0fe = $(git rev-parse e8ee0fe); fce251a = $(git rev-parse fce251a); f2472f5 = $(git rev-parse f2472f5)"
echo "parent of fce251a: $(git rev-parse fce251a^) (main is $M)"
echo "is fce251a an ancestor of candidate: $(git merge-base --is-ancestor fce251a $C && echo yes || echo no); f2472f5: $(git merge-base --is-ancestor f2472f5 $C && echo yes || echo no)"
echo "paths in fce251a outside $P/a6-1-corrections-review/: $(git diff --name-only fce251a^ fce251a | grep -vc "^$P/a6-1-corrections-review/")  inside: $(git diff --name-only fce251a^ fce251a | grep -c "^$P/a6-1-corrections-review/")"
echo "paths in f2472f5 outside docs/: $(git diff --name-only f2472f5^ f2472f5 | grep -vc '^docs/')  inside docs/: $(git diff --name-only f2472f5^ f2472f5 | grep -c '^docs/')"
echo "paths main..f2472f5: total $(git diff --name-only $M f2472f5 | wc -l), outside docs/ $(git diff --name-only $M f2472f5 | grep -vc '^docs/')"
echo "patch-id e8ee0fe: $(git show e8ee0fe | git patch-id --stable | cut -d' ' -f1)"
echo "patch-id fce251a: $(git show fce251a | git patch-id --stable | cut -d' ' -f1)"
echo "== The final A6.1 review (a6-1-corrections-review) =="
for c in e8ee0fe fce251a f2472f5 $C; do echo "tree of $P/a6-1-corrections-review at $c: $(git rev-parse $c:$P/a6-1-corrections-review)  tracked files: $(git ls-tree -r --name-only $c -- $P/a6-1-corrections-review | wc -l)"; done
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
