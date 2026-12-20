#!/usr/bin/env bash
# L-2 revision: the default, experimental and local-only artifacts at the revised head, compared with the reviewed code
# head's (isolation/build-both.sh's head-* outputs, built from 3edf4ea's code, which e588bf1 shares), with the
# repository's artifact checks. The revision changes tests only, so each artifact should equal the reviewed head's but
# for per-build values. The head's experimental artifact is moved aside first and put back unchanged at the end.
set -u
cd /home/user/dspack-studio
A=${A:-/tmp/claude-0/s/688853027030/scratchpad/art}
I=docs/repositioning/d1-publication/functional/l-2-evidence/isolation
digest () { find "$1" -type f | LC_ALL=C sort | xargs sha256sum | sha256sum | cut -c1-16; }
echo "revised head $(git rev-parse HEAD); working tree changes outside docs/: $(git status --short | grep -v ' docs/' | wc -l)"
HEAD_ART=$(digest apps/composer/out-experimental)
rm -rf "$A/revised-out-experimental.kept"; mv apps/composer/out-experimental "$A/revised-out-experimental.kept"
rm -rf apps/composer/out apps/composer/out-local apps/composer/.next "$A"/revised-*-new
echo "== default"; (pnpm --filter composer build 2>&1 | grep -E "check-default-artifact|rror"); cp -r apps/composer/out "$A/revised-default-new"
echo "== experimental"; (pnpm --filter composer build:experimental 2>&1 | grep -E "rror|Compiled"); cp -r apps/composer/out-experimental "$A/revised-experimental-new"
echo "== local-only"; (pnpm --filter composer build:local 2>&1 | grep -E "rror|Compiled"); cp -r apps/composer/out-local "$A/revised-local-new"
echo "== check-experimental-deploy --local-artifact"; node apps/composer/scripts/check-experimental-deploy.mjs --local-artifact 2>&1 | tail -3
echo "== check-experimental-deploy"; node apps/composer/scripts/check-experimental-deploy.mjs 2>&1 | tail -3
for k in default experimental local; do
  echo "== compare $k: reviewed head (3edf4ea's code) vs revised head"
  python3 -I $I/compare-artifacts.py "$k" "$A/head-$k" "$A/revised-$k-new" | tail -6
  python3 -I $I/explain-chunks.py "$A/head-$k" "$A/revised-$k-new" | tail -6
done
rm -rf apps/composer/out-experimental; mv "$A/revised-out-experimental.kept" apps/composer/out-experimental
echo "head's experimental artifact put back: $(digest apps/composer/out-experimental) (was $HEAD_ART)"
