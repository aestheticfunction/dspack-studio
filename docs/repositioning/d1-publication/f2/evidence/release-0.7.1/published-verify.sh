#!/usr/bin/env bash
# Verify the published @aestheticfunction/dspack-gen@0.7.1 from the registry, in a clean directory.
# Usage: published-verify.sh <out-dir> <dspack-gen checkout with fixtures/f2 and scripts/pack-test.sh> <scripts dir>
set -euo pipefail
OUT="$1"; GEN="$2"; SCR="$3"; V=0.7.1
rm -rf "$OUT"; mkdir -p "$OUT/dl" "$OUT/x" "$OUT/inst"
( cd "$OUT/dl" && npm pack "@aestheticfunction/dspack-gen@$V" --silent >/dev/null )
TGZ="$(ls "$OUT"/dl/*.tgz)"; sha256sum "$TGZ" | awk '{print $1}' > "$OUT/published-tarball.sha256"
tar -xzf "$TGZ" -C "$OUT/x"
( cd "$OUT/x" && find package -type f | LC_ALL=C sort | xargs sha256sum ) > "$OUT/published-file-hashes.txt"
cd "$OUT/inst"; npm init -y >/dev/null 2>&1
npm install --no-fund --no-audit "@aestheticfunction/dspack-gen@$V" >/dev/null
npm ls --all --long=false > "$OUT/installed-tree.txt" 2>&1 || true
find node_modules -path '*/@aestheticfunction/dspack-emit/package.json' > "$OUT/emitter-copies.txt"
test "$(wc -l < "$OUT/emitter-copies.txt")" -eq 1 || { echo "more than one dspack-emit"; exit 1; }
# The established smokes, from the pack test, against the registry install (heredocs extracted verbatim).
awk '/^cat > smoke.mjs <<.EOF.$/{f=1;next} /^EOF$/{if(f){f=0}} f' "$GEN/scripts/pack-test.sh" > smoke.mjs
awk '/^cat > f2.mjs <<.EOF.$/{f=1;next} /^EOF$/{if(f){f=0}} f' "$GEN/scripts/pack-test.sh" > f2.mjs
node smoke.mjs
grep -q "PipelineEvent" node_modules/@aestheticfunction/dspack-gen/dist/index.d.ts && echo "types smoke: OK (PipelineEvent in packed root types)"
test -f node_modules/@aestheticfunction/dspack-gen/src/theme/index.d.ts && test ! -e node_modules/@aestheticfunction/dspack-gen/src/theme/fixtures && echo "theme smoke: OK (types packed, fixtures not)"
node f2.mjs "$GEN/fixtures/f2"
cp "$SCR/published-f2.mjs" . && node published-f2.mjs "$GEN/fixtures/f2"
