#!/bin/bash
# A6.3 checkpoint: the A6.2 closure carry-forward and every preserved review. Read-only.
cd "$(git rev-parse --show-toplevel)"
C=${1:-HEAD}; M=fbe5a5ec873183c512ba8c423c8b03e8059b4cda
P=docs/repositioning/d1-publication
date -u
echo "candidate: $(git rev-parse $C)   main: $M"
echo "== A6.2 closure carry-forward =="
echo "85399eb = $(git rev-parse 85399eb); 4c836dd = $(git rev-parse 4c836dd); 3bcc486 = $(git rev-parse 3bcc486); 7f8ff99 = $(git rev-parse 7f8ff99)"
echo "parent of 4c836dd: $(git rev-parse 4c836dd^) (main is $M)"
for c in 4c836dd 3bcc486 7f8ff99; do echo "is $c an ancestor of candidate: $(git merge-base --is-ancestor $c $C && echo yes || echo no)"; done
echo "paths in 4c836dd outside $P/a6-2-corrections-review/: $(git diff --name-only 4c836dd^ 4c836dd | grep -vc "^$P/a6-2-corrections-review/")  inside: $(git diff --name-only 4c836dd^ 4c836dd | grep -c "^$P/a6-2-corrections-review/")"
echo "paths in 3bcc486 outside $P/functional/a6-2-evidence/main-ci-failure/: $(git diff --name-only 3bcc486^ 3bcc486 | grep -vc "^$P/functional/a6-2-evidence/main-ci-failure/")  inside: $(git diff --name-only 3bcc486^ 3bcc486 | grep -c "^$P/functional/a6-2-evidence/main-ci-failure/")"
echo "paths in 7f8ff99 outside docs/: $(git diff --name-only 7f8ff99^ 7f8ff99 | grep -vc '^docs/')  inside docs/: $(git diff --name-only 7f8ff99^ 7f8ff99 | grep -c '^docs/')"
echo "patch-id 85399eb (the final review's own commit): $(git show 85399eb | git patch-id --stable | cut -d' ' -f1)"
echo "patch-id 4c836dd (its preservation):              $(git show 4c836dd | git patch-id --stable | cut -d' ' -f1)"
echo "== The two A6.2 reviews =="
for c in adf2b09 85399eb $M 7f8ff99 $C; do echo "a6-2-review at $(echo $c | cut -c1-7): tree $(git rev-parse -q --verify $c:$P/a6-2-review || echo absent)  tracked files: $(git ls-tree -r --name-only $c -- $P/a6-2-review | wc -l)"; done
for c in 85399eb 4c836dd 7f8ff99 $C; do echo "a6-2-corrections-review at $(echo $c | cut -c1-7): tree $(git rev-parse -q --verify $c:$P/a6-2-corrections-review || echo absent)  tracked files: $(git ls-tree -r --name-only $c -- $P/a6-2-corrections-review | wc -l)"; done
echo "== Clean extract of the candidate: every review folder's checksums, and the architecture and A6.2 evidence folders' =="
X=$(mktemp -d); git archive $C $P | tar -x -C $X
nrev=0; nsum=0
check() { # $1 folder (relative), $2 label
  d=$1; n=$(find $X/$d -type f | wc -l)
  tm=$(git rev-parse -q --verify $M:$d 2>/dev/null || echo "absent-at-main"); tc=$(git rev-parse $C:$d)
  same=$([ "$tm" = "$tc" ] && echo "tree identical to main" || echo "tree differs from main ($tm)")
  sums=$(find $X/$d -type f \( -name 'SHA256SUMS*' -o -name '*.sha256' \) | sort)
  if [ -z "$sums" ]; then echo "$(basename $d): $n files; no checksum file; $same"; return; fi
  for f in $sums; do
    nsum=$((nsum+1))
    tot=$(grep -c . $f); ok=0; rc=1; from=""
    for base in $(dirname $f) $X/$d $X; do
      ok=$( (cd $base && sha256sum -c $f 2>/dev/null | grep -c ': OK$') ); rc=$( (cd $base && sha256sum -c --quiet $f >/dev/null 2>&1; echo $?) )
      if [ "$rc" = 0 ]; then from=${base#$X}; break; fi
    done
    if [ "$rc" != 0 ]; then # no base passes whole: report the checksum file's own folder, and name what fails there
      ok=$( (cd $(dirname $f) && sha256sum -c $f 2>/dev/null | grep -c ': OK$') ); from=$(dirname ${f#$X})
      bad=$( (cd $(dirname $f) && sha256sum -c $f 2>/dev/null | grep -v ': OK$' | tr '\n' ';') )
      echo "$(basename $d): $n files; ${f#$X/$d/} $ok/$tot (exit $rc; paths from $from/); NOT PASSING: $bad $same"; continue
    fi
    echo "$(basename $d): $n files; ${f#$X/$d/} $ok/$tot (exit $rc; paths from ${from:-?}/); $same"
  done
}
for d in $(git ls-tree -d --name-only $C $P/ | grep -E 'review$'); do nrev=$((nrev+1)); check $d; done
echo "review folders: $nrev; checksum files: $nsum"
echo "-- architecture and A6.2 evidence folders --"
for d in $P/functional/a6-architecture-evidence $P/functional/a6-2-architecture-evidence $P/functional/a6-2-evidence; do check $d; done
rm -rf $X
