#!/bin/bash
# A6a, S1 targeted review: scope of the revision. Read-only.
cd /home/user/dspack-studio
C=88f686e9fb2671806a1230b793448ee8de67fa46; P=3195e62f5a4ccbb76986e812800407579756cca3; M=4e634939c8ece0b92caf88f51d32eb8d93fca369
date -u
echo "== Paths changed 3195e62..88f686e =="
echo "total $(git diff --name-only $P $C | wc -l); under docs/ $(git diff --name-only $P $C -- docs | wc -l); outside docs/ $(git diff --name-only $P $C -- . ':!docs' | wc -l)"
git diff --numstat $P $C -- . ':!docs' | sed 's/^/  /'
echo "under docs/, by folder:"; git diff --name-only $P $C -- docs | sed -E 's|^docs/repositioning/d1-publication/||; s|^(functional/a6a-evidence/s1)/.*|\1/|; s|^(a6a-review)/.*|\1/|' | sort | uniq -c | sed 's/^/  /'
echo "== Nothing foundational (files changed, since 3195e62 / since main) =="
for cls in packages pnpm-lock.yaml pnpm-workspace.yaml package.json 'apps/*/package.json' 'packages/*/package.json' .github apps/authority apps/agent apps/web apps/composer/scripts apps/composer/lib apps/composer/worker apps/composer/next.config.mjs apps/composer-runner 'wrangler*.jsonc' 'apps/*/wrangler*' tsconfig.base.json acceptance apps/composer/experimental apps/composer/app/project-portability.ts apps/composer/app/project-portability.test.ts apps/composer/app/projects.ts 'playwright*.ts' e2e/a6a.ts; do
  echo "  $cls: $(git diff --name-only $P $C -- "$cls" 2>/dev/null | wc -l) / $(git diff --name-only $M $C -- "$cls" 2>/dev/null | wc -l)"
done
echo "== e2e/ since 3195e62 and since main =="
git diff --numstat $P $C -- e2e | sed 's/^/  since 3195e62: /'
git diff --numstat $M $C -- e2e | sed 's/^/  since main:    /'
echo "== Locks and baselines: digests at main, 3195e62, 88f686e =="
for f in $(git ls-tree -r --name-only $C | grep -E 'prepared-gates.*lock|gates\.lock|protocol-check/p0/baseline.*\.json$|s3/interop/validate/.*baseline.*\.json$'); do
  echo "  $f: $(git show $M:$f 2>/dev/null | sha256sum | cut -c1-8) $(git show $P:$f | sha256sum | cut -c1-8) $(git show $C:$f | sha256sum | cut -c1-8)"
done
echo "== Test and config lines removed since 3195e62 (a removed line in a test is where an assertion could be weakened) =="
echo "  removed lines in e2e/ and playwright configs: $(git diff $P $C -- e2e 'playwright*.ts' | grep -cE '^-[^-]')"
echo "  removed lines in apps/**/*.test.*: $(git diff $P $C -- 'apps/**/*.test.ts' 'apps/**/*.test.tsx' | grep -cE '^-[^-]')"
echo "  added .skip/.only/.fixme/test.fail in e2e: $(git diff $P $C -- e2e | grep -E '^\+' | grep -cE '\.(skip|only|fixme|fail)\(')"
echo "  added timeouts in e2e:"; git diff $P $C -- e2e | grep -E '^\+.*(setTimeout|timeout:)' | sed 's/^/    /' | cut -c1-160
echo "  commit messages with a CI skip: $(git log --format=%B $P..$C | grep -ciE '\[(skip ci|ci skip|no ci)\]|skip-checks')"
echo "== Production lines removed since 3195e62 =="
git diff $P $C -- apps packages | grep -E '^-[^-]' | cut -c1-200 | sed 's/^/  /'
echo "== The experimental branch of importProject and the experimental source =="
echo "  apps/composer/experimental changed: $(git diff --name-only $P $C -- apps/composer/experimental | wc -l) files"
echo "  importWarning lines in state.tsx changed: $(git diff $P $C -- apps/composer/app/state.tsx | grep -E '^[-+][^-+]' | grep -c 'importWarning[^s]\|setImportWarning\|importWarnings')  (0 expected: the dependency list line names importWarning and is listed below)"
git diff $P $C -- apps/composer/app/state.tsx | grep -E '^[-+][^-+]' | grep 'importWarning' | cut -c1-140 | sed 's/^/    /'
echo "== Persistence: does anything store or read the new counter? =="
git grep -n "importDisclosure" $C -- apps packages e2e | sed "s/^$C://" | cut -c1-170 | sed 's/^/  /'
