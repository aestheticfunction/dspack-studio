#!/bin/bash
# A6 architecture reconciliation: the baseline identities. Read-only; run from anywhere inside the repository.
# The CI and production lines need network access (GitHub REST through gh, the Cloudflare API); without it they say so.
cd "$(git rev-parse --show-toplevel)"
M=1f44d45da86ffbfd03ed718382764ec550b4c27b; A=88f686e9fb2671806a1230b793448ee8de67fa46
date -u
echo "HEAD: $(git rev-parse HEAD)  branch: $(git rev-parse --abbrev-ref HEAD)"
echo "origin/main: $(git rev-parse origin/main 2>/dev/null)  expected: $M"
echo "main's parents: $(git rev-parse $M^1) $(git rev-parse $M^2)  (the second is the accepted A6a head, expected $A)"
echo "tree of main: $(git rev-parse $M^{tree})  tree of the accepted head: $(git rev-parse $A^{tree})"
echo "closure commits: e5f75dc=$(git rev-parse e5f75dc) (parent $(git rev-parse e5f75dc^))  6c67cad=$(git rev-parse 6c67cad) (parent $(git rev-parse 6c67cad^))"
echo "origin/claude/gallant-archimedes-shjhtg: $(git rev-parse origin/claude/gallant-archimedes-shjhtg 2>/dev/null)"
echo "final review e73be0a: $(git rev-parse e73be0a 2>/dev/null) (parent $(git rev-parse e73be0a^ 2>/dev/null))"
echo "is main an ancestor of HEAD: $(git merge-base --is-ancestor $M HEAD && echo yes || echo no)"
echo "paths changed main..HEAD outside docs/: $(git diff --name-only $M HEAD | grep -vc '^docs/')  (total $(git diff --name-only $M HEAD | wc -l))"
echo "paths changed 6c67cad..HEAD outside the architecture record and its evidence: $(git diff --name-only 6c67cad HEAD | grep -v '^docs/repositioning/d1-publication/functional/A6-ARCHITECTURE.md$' | grep -vc '^docs/repositioning/d1-publication/functional/a6-architecture-evidence/')  (total $(git diff --name-only 6c67cad HEAD | wc -l))"
echo "== toolchain and runtime (unchanged files; compared with main) =="
for f in pnpm-lock.yaml apps/authority/prepared-gates.lock.json packages/worker-runtime/prepared-gates.lock.json packages/composer-core/src/compositions/governance.ts packages/composer-core/src/compositions/schema.ts apps/composer/experimental/workspace/storage.ts apps/composer/app/project-portability.ts; do
  echo "$f: $(git rev-parse HEAD:$f | cut -c1-12) $([ "$(git rev-parse HEAD:$f)" = "$(git rev-parse $M:$f)" ] && echo same-as-main || echo DIFFERS)"
done
grep -n 'COMPOSITIONS_RUNTIME_VERSION = ' packages/composer-core/src/compositions/governance.ts
grep -rn '"@aestheticfunction/dspack-emit"\|"@aestheticfunction/dspack-gen"' --include=package.json apps packages 2>/dev/null | grep -v node_modules
grep -n "^  '@aestheticfunction/dspack-\(emit\|gen\)@" pnpm-lock.yaml
echo "== main CI run 49564063998 =="
gh api repos/aestheticfunction/dspack-studio/actions/runs/49564063998 --jq '"head_sha \(.head_sha) event \(.event) branch \(.head_branch) attempt \(.run_attempt) status \(.status) conclusion \(.conclusion)"' 2>/dev/null || echo "not reachable from here"
gh api repos/aestheticfunction/dspack-studio/actions/runs/49564063998/jobs --jq '.jobs[] | "job \(.name): \(.conclusion)"' 2>/dev/null
