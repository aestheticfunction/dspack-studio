#!/bin/bash
# A6a review: scope, the default artifact against main's, and the isolation checks. Read-only on the repository; the
# one scratch step (the scan's own negative control) adds a file to a built artifact and removes it again.
SP=${SP:?set SP to the scratch folder that holds the worktrees (cand, out-main-default)}
HERE=$(cd $(dirname $0) && pwd)
C=3195e62f5a4ccbb76986e812800407579756cca3; M=4e634939c8ece0b92caf88f51d32eb8d93fca369
CAND=$SP/cand; MAINOUT=$SP/out-main-default
digest() { (cd $1 && find . -type f | sort | xargs sha256sum | sha256sum | cut -c1-16); }
cd $CAND
date -u
echo "== 1. Scope: paths changed main..candidate =="
echo "total $(git diff --name-only $M $C | wc -l); under docs/ $(git diff --name-only $M $C -- docs | wc -l); outside docs/ $(git diff --name-only $M $C -- . ':!docs' | wc -l)"
git diff --numstat $M $C -- . ':!docs' | sed 's/^/  /'
for cls in packages pnpm-lock.yaml pnpm-workspace.yaml package.json 'apps/*/package.json' 'packages/*/package.json' .github apps/authority apps/agent apps/web apps/composer/scripts apps/composer/lib apps/composer/worker apps/composer/next.config.mjs apps/composer-runner 'wrangler*.jsonc' tsconfig.base.json acceptance 'apps/composer/experimental/workspace' 'apps/composer/experimental/blocks' 'apps/composer/experimental/blocks-runtime*' ; do
  echo "  changed under $cls: $(git diff --name-only $M $C -- "$cls" 2>/dev/null | wc -l)"
done
echo "  files named *baseline*.json or *.lock.json changed: $(git diff --name-only $M $C -- . ':!docs' | grep -Ec 'baseline.*\.json|\.lock\.json')"
echo "  prepared-gates lock: $(git ls-files | grep -E 'prepared-gates.*lock' | head -3 | tr '\n' ' ') changed: $(git diff --name-only $M $C | grep -c 'prepared-gates')"
echo "  protocol baselines: $(git ls-files | grep -E 'baseline(\.p[0-9a-z]+)?\.json$' | tr '\n' ' ')"
for f in $(git ls-files | grep -E 'baseline(\.p[0-9a-z]+)?\.json$|prepared-gates.*lock'); do echo "    $f main=$(git show $M:$f | sha256sum | cut -c1-8) cand=$(git show $C:$f | sha256sum | cut -c1-8)"; done
echo "  commit messages with [skip ci]/[ci skip]/--no-verify: $(git log --format=%B $M..$C | grep -Eci 'skip ci|ci skip|no-verify')"
echo "  test files changed outside docs: $(git diff --name-only $M $C -- . ':!docs' | grep -E 'test\.ts|spec\.ts|e2e/' | tr '\n' ' ')"
echo "  removed lines in test, spec and config files (gate integrity; every one listed):"
git diff $M $C -- apps/composer/app/project-portability.test.ts e2e playwright.composer-experimental.config.ts playwright.composer-smoke.config.ts | grep -E '^-[^-]' | cut -c1-160 | sed 's/^/    /'
echo "  .skip/.only/.fixme/retries/timeout additions in A6a's test files:"
git diff $M $C -- apps/composer/app/project-portability.test.ts e2e playwright.composer-experimental.config.ts playwright.composer-smoke.config.ts | grep -E '^\+' | grep -En '\.skip|\.only|\.fixme|retries|setTimeout|timeout' | cut -c1-200 | sed 's/^/    /'

echo; echo "== 2. The default artifact: main's against the candidate's (both built here, clean) =="
echo "main out: $(find $MAINOUT -type f | wc -l) files, digest $(digest $MAINOUT); candidate out: $(find apps/composer/out -type f | wc -l) files, digest $(digest apps/composer/out)"
norm() { sed -E 's/[.-][0-9a-f]{16}\.(js|css)/.<hash>.\1/; s#_next/static/[A-Za-z0-9_-]{21}/#_next/static/<buildId>/#'; }
(cd $MAINOUT && find . -type f | sort) > $SP/files-main.txt; (cd apps/composer/out && find . -type f | sort) > $SP/files-cand.txt
echo "file names equal after normalizing content hashes and the build id: $(diff <(norm < $SP/files-main.txt | sort) <(norm < $SP/files-cand.txt | sort) > /dev/null && echo yes || echo NO)"
echo "files byte-identical under the same name: $(comm -12 $SP/files-main.txt $SP/files-cand.txt | while read f; do cmp -s $MAINOUT/$f apps/composer/out/$f && echo same; done | wc -l) of $(comm -12 $SP/files-main.txt $SP/files-cand.txt | wc -l) same-named"
echo "same-named files that differ:"; comm -12 $SP/files-main.txt $SP/files-cand.txt | while read f; do cmp -s $MAINOUT/$f apps/composer/out/$f || echo "  $f ($(stat -c %s $MAINOUT/$f) -> $(stat -c %s apps/composer/out/$f) bytes)"; done
echo "names only in main's:"; comm -23 $SP/files-main.txt $SP/files-cand.txt | while read f; do echo "  $f ($(stat -c %s $MAINOUT/$f) bytes)"; done
echo "names only in the candidate's:"; comm -13 $SP/files-main.txt $SP/files-cand.txt | while read f; do echo "  $f ($(stat -c %s apps/composer/out/$f) bytes)"; done
node $HERE/artifact-strings.mjs $MAINOUT $CAND/apps/composer/out

echo; echo "== 3. The marker scan =="
echo "scan script changed main..candidate: $(git diff --name-only $M $C -- apps/composer/scripts | wc -l) files; sha256 main=$(git show $M:apps/composer/scripts/check-default-artifact.mjs | sha256sum | cut -c1-16) cand=$(sha256sum apps/composer/scripts/check-default-artifact.mjs | cut -c1-16)"
node apps/composer/scripts/check-default-artifact.mjs; echo "  exit $?"
echo "negative control: one marker written into a scratch file in the artifact, scanned, removed:"
for m in 'blocksSidecar' 'composer.experimental.workspace.' '/runner/v1/' 'composition-library' 'withdraw-confirm'; do
  printf '%s' "x=\"$m\"" > apps/composer/out/zz-review-negative-control.js
  r=$(node apps/composer/scripts/check-default-artifact.mjs 2>&1 | tail -2 | tr '\n' ' ' | cut -c1-150); e=$(node apps/composer/scripts/check-default-artifact.mjs >/dev/null 2>&1; echo $?)
  rm -f apps/composer/out/zz-review-negative-control.js
  echo "  marker $m -> exit $e: $r"
done
echo "after removing the scratch file: $(find apps/composer/out -type f | wc -l) files, digest $(digest apps/composer/out)"
node apps/composer/scripts/check-default-artifact.mjs; echo "  exit $?"

echo; echo "== 4. What each artifact carries (files containing the string) =="
count() { grep -rlF -- "$2" $1 2>/dev/null | wc -l; }
printf '%-64s %8s %8s %8s %8s\n' "string" "main" "default" "exper." "local"
for s in 'This file has compositions; this build does not keep them.' 'This version of Composer imported the project without them' 'The file you imported still has them' 'Export again to move it on' 'notice-import-warning' 'notice-import-warning-dismiss' 'imported “' 'Dismiss: ' 'importWarning' 'dismissImportWarning' 'sourceWarning' 'compositions-unavailable' 'composition-gallery' 'new-composition-open' 'sim-show' 'agents-view' 'composer.experimental.workspace.' '/runner/v1/' 'X-Composer-Runner' 'X-Runner-Instance' 'Local test authority (synthetic)' 'scrollIntoView' 'nearest'; do
  printf '%-64s %8s %8s %8s %8s\n' "$s" "$(count $MAINOUT "$s")" "$(count apps/composer/out "$s")" "$(count apps/composer/out-experimental "$s")" "$(count apps/composer/out-local "$s")"
done

echo; echo "== 5. Experimental and local-only checks =="
node apps/composer/scripts/check-experimental-deploy.mjs 2>&1 | tail -6; echo "  exit ${PIPESTATUS[0]}"
node apps/composer/scripts/check-experimental-deploy.mjs --local-artifact 2>&1 | tail -6; echo "  exit ${PIPESTATUS[0]}"
echo "artifact digests: out $(digest apps/composer/out) out-experimental $(digest apps/composer/out-experimental) out-local $(digest apps/composer/out-local)"
