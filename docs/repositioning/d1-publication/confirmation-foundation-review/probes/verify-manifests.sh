#!/bin/bash
# For every SHA256SUMS under a clean extract: run sha256sum -c from the manifest's own directory; if no listed path
# exists there, from its parent (older review manifests list paths relative to the review's directory).
root=$1
cd "$root"
find . -name SHA256SUMS -type f | sort | while read -r m; do
  d=$(dirname "$m"); n=$(grep -c . "$m"); base=$d
  first=$(head -1 "$m" | sed -E 's/^[0-9a-f]{64} [ *]//')
  if [ ! -e "$d/$first" ] && [ -e "$d/../$first" ]; then base="$d/.."; fi
  out=$(cd "$base" && sha256sum -c "$OLDPWD/$m" 2>&1)
  ok=$(printf '%s\n' "$out" | grep -c ': OK$')
  bad=$(printf '%s\n' "$out" | grep -c ': FAILED$')
  miss=$(printf '%s\n' "$out" | grep -c 'FAILED open or read')
  st=FULL; [ "$ok" -ne "$n" ] && st=PARTIAL
  printf '%s\t%s\tbase=%s lines=%s ok=%s failed=%s missing=%s\n' "$st" "$d" "$( [ "$base" = "$d" ] && echo own || echo parent)" "$n" "$ok" "$bad" "$miss"
  [ "$st" = PARTIAL ] && printf '%s\n' "$out" | grep -v ': OK$' | sed 's/^/    /'
done
