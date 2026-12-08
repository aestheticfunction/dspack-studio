#!/bin/bash
# Each mutation built into the default artifact and run against the dialog spec. Files restored byte for byte after each.
HERE=$(cd "$(dirname "$0")" && pwd)
S=${EVIDENCE_DIR:-$(mktemp -d)}
cd "$(git -C "$HERE" rev-parse --show-toplevel)"
OUT=$S/mutations-browser.txt
: > $OUT
for m in "$@"; do
  python3 "$HERE/mutate.py" $m >> $OUT
  rm -rf apps/composer/out
  if ! pnpm --filter composer build > $S/build-$m.log 2>&1; then echo "BUILD FAILED for $m" >> $OUT; tail -20 $S/build-$m.log >> $OUT; fi
  rm -rf apps/composer/out-mut && mv apps/composer/out apps/composer/out-mut
  COMPOSER_OUT_DIR=out-mut pnpm exec playwright test composer-dialog-rendering --config playwright.composer-smoke.config.ts --project=composer-product --trace off --reporter=list 2>&1 | sed 's/\x1b\[[0-9;]*m//g' | grep -E "^ +(✘|✓|ok|x)|passed|failed|  [0-9]+\) " >> $OUT
  git checkout -q -- packages/shadcn-renderers/src/components
  git diff --quiet packages || echo "RESTORE FAILED after $m" >> $OUT
  echo >> $OUT
done
rm -rf apps/composer/out-mut
echo DONE >> $OUT
