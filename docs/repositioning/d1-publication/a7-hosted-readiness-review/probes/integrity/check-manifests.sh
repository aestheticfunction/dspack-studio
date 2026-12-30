#!/bin/bash
# Every SHA256SUMS under docs/ of a commit, checked in a clean extract (git archive). A manifest's paths are relative to
# its own folder or, where its first path is not there, to the parent (the older reviews list "evidence/...").
# Usage: check-manifests.sh <repo> <commit> <scratch dir>
repo=$1; c=$2; d=$3; rm -rf "$d"; mkdir -p "$d"; git -C "$repo" archive "$c" docs | tar -x -C "$d"; cd "$d" || exit 2
echo "# every SHA256SUMS under docs/ at $(git -C "$repo" rev-parse "$c"), in a clean extract made by git archive"
echo "# manifest | lines | OK | not OK | base (own folder or parent)"
tot=0; bad=0; n=0; full=0
for m in $(find docs -name SHA256SUMS | sort); do n=$((n+1)); dir=$(dirname "$m"); base=own
  first=$(awk 'NF{print $2; exit}' "$m"); first=${first#\*}
  [ -e "$dir/$first" ] || { dir=$(dirname "$dir"); base=parent; }
  rel=$(realpath --relative-to="$dir" "$m"); lines=$(grep -c . "$m")
  out=$(cd "$dir" && sha256sum -c "$rel" 2>&1); ok=$(printf '%s\n' "$out" | grep -c ': OK$'); notok=$((lines-ok))
  tot=$((tot+lines)); bad=$((bad+notok)); [ "$notok" = 0 ] && full=$((full+1))
  echo "$m | $lines | $ok | $notok | $base"
  printf '%s\n' "$out" | grep -v ': OK$' | grep -v WARNING | sed 's/^/      /'
done
echo "manifests: $n; verifying in full: $full; lines: $tot; not OK: $bad"
