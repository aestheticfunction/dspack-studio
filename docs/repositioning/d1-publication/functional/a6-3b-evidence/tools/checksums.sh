#!/usr/bin/env bash
# Verify every SHA256SUMS under docs/ from a clean git-archive extract of the given commit.
set -u
REV=${1:?commit}
WORK=$(mktemp -d)
git -C /home/user/dspack-studio archive "$REV" docs | tar -x -C "$WORK"
echo "checked (UTC): $(date -u +%Y-%m-%dT%H:%M:%SZ)"
echo "source: a clean extract of $(git -C /home/user/dspack-studio rev-parse "$REV") (git archive), every SHA256SUMS under docs/"
echo "each manifest is checked from its own folder, else from its parent folder (some are rooted there)"
echo
total=0; full=0
while IFS= read -r m; do
  d=$(dirname "$m"); n=$(grep -c . "$m"); total=$((total+1))
  ok=$(cd "$WORK/$d" && sha256sum -c "$(basename "$m")" 2>/dev/null | grep -c ': OK$')
  if [ "$ok" = "$n" ]; then echo "$d: $ok/$n OK"; full=$((full+1)); continue; fi
  okp=$(cd "$WORK/$(dirname "$d")" && sha256sum -c "$WORK/$m" 2>/dev/null | grep -c ': OK$')
  if [ "$okp" = "$n" ]; then echo "$d: $okp/$n OK (rooted at the parent folder)"; full=$((full+1)); continue; fi
  echo "$d: $ok/$n OK from its own folder, $okp/$n from its parent  <-- not every entry verifies"
  (cd "$WORK/$d" && sha256sum -c "$(basename "$m")" 2>&1 | grep -v ': OK$' | sed 's/^/     /')
done < <(cd "$WORK" && find docs -name SHA256SUMS | sort)
echo
echo "manifests: $total; verifying in full: $full"
rm -rf "$WORK"
