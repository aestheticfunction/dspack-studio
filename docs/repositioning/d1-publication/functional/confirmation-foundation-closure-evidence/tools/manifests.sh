#!/usr/bin/env bash
# Verify every SHA256SUMS manifest under docs/ in a clean extract of a commit. A manifest's paths are relative to its own
# directory or, for the reviews that list "evidence/...", to its parent; each is checked from the directory where its
# first path exists. Usage: manifests.sh <commit> <scratch-dir>
set -euo pipefail
commit="$1"; scratch="$2"
repo="$(git rev-parse --show-toplevel)"
rm -rf "$scratch/extract" && mkdir -p "$scratch/extract"
git -C "$repo" archive "$commit" docs | tar -x -C "$scratch/extract"
cd "$scratch/extract"
total=0; full=0
while read -r m; do
  d="$(dirname "$m")"; first="$(awk 'NF{print $2; exit}' "$m")"
  [ -e "$d/$first" ] || d="$(dirname "$d")"
  n="$(grep -c . "$m")"
  rel="$(realpath --relative-to="$d" "$m")"
  ok="$( (cd "$d" && sha256sum -c "$rel" 2>/dev/null) | grep -c ': OK$' || true)"
  total=$((total + 1)); [ "$ok" = "$n" ] && full=$((full + 1))
  echo "$ok/$n $m"
done < <(find docs -name SHA256SUMS | sort)
echo "manifests $total, verifying in full $full"
