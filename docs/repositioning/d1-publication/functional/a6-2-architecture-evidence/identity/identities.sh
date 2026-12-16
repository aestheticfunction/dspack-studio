#!/bin/bash
# A6.2 file-contract checkpoint: the baseline identities. Read-only; run from anywhere inside the repository.
# The CI and production lines need network access (GitHub REST through gh, the Cloudflare API); without it they say so.
cd "$(git rev-parse --show-toplevel)"
M=b0815a4af501150509f36ed8f4028bd027f08ea9; A=33c870b1a150ee4cc84468deffb7409e1c49fa65; ARCH=2e8f1058e28577860e630dd525586b5612c45b41
F=docs/repositioning/d1-publication/functional
date -u
echo "HEAD: $(git rev-parse HEAD)  branch: $(git rev-parse --abbrev-ref HEAD)"
echo "origin/main: $(git rev-parse origin/main 2>/dev/null)  expected: $M"
echo "main's parents: $(git rev-parse $M^1) $(git rev-parse $M^2)  (the second is the accepted A6.1 head, expected $A)"
echo "tree of main: $(git rev-parse $M^{tree})  tree of the accepted head: $(git rev-parse $A^{tree})"
echo "closure commits: fce251a=$(git rev-parse fce251a) (parent $(git rev-parse fce251a^))  f2472f5=$(git rev-parse f2472f5) (parent $(git rev-parse f2472f5^))"
echo "origin/claude/hopeful-planck-aq8byu: $(git rev-parse origin/claude/hopeful-planck-aq8byu 2>/dev/null)"
echo "final review e8ee0fe: $(git rev-parse e8ee0fe 2>/dev/null) (parent $(git rev-parse e8ee0fe^ 2>/dev/null)); origin/claude/beautiful-hamilton-si4cqr: $(git rev-parse origin/claude/beautiful-hamilton-si4cqr 2>/dev/null)"
echo "architecture checkpoint 2e8f105: $(git rev-parse 2e8f105)  ancestor of main: $(git merge-base --is-ancestor $ARCH $M && echo yes || echo no)  ancestor of HEAD: $(git merge-base --is-ancestor $ARCH HEAD && echo yes || echo no)"
echo "is main an ancestor of HEAD: $(git merge-base --is-ancestor $M HEAD && echo yes || echo no); is f2472f5: $(git merge-base --is-ancestor f2472f5 HEAD && echo yes || echo no)"
echo "paths changed main..HEAD outside docs/: $(git diff --name-only $M HEAD | grep -vc '^docs/')  (total $(git diff --name-only $M HEAD | wc -l))"
echo "paths changed f2472f5..HEAD outside the A6.2 record and its evidence: $(git diff --name-only f2472f5 HEAD | grep -v "^$F/A6.2-ARCHITECTURE.md$" | grep -vc "^$F/a6-2-architecture-evidence/")  (total $(git diff --name-only f2472f5 HEAD | wc -l))"
echo "== the original architecture record and its evidence (must be identical at 2e8f105, main, f2472f5 and HEAD) =="
for c in $ARCH $M f2472f5 HEAD; do echo "$c: A6-ARCHITECTURE.md blob $(git rev-parse $c:$F/A6-ARCHITECTURE.md)  a6-architecture-evidence tree $(git rev-parse $c:$F/a6-architecture-evidence)"; done
echo "== toolchain and runtime (unchanged files; compared with main) =="
for f in pnpm-lock.yaml apps/authority/prepared-gates.lock.json packages/worker-runtime/prepared-gates.lock.json packages/composer-core/src/compositions/governance.ts packages/composer-core/src/compositions/schema.ts packages/composer-core/src/compositions/instantiate.ts apps/composer/experimental/workspace/storage.ts apps/composer/app/project-portability.ts apps/composer/app/projects.ts; do
  echo "$f: $(git rev-parse HEAD:$f | cut -c1-12) $([ "$(git rev-parse HEAD:$f)" = "$(git rev-parse $M:$f)" ] && echo same-as-main || echo DIFFERS)"
done
grep -n 'COMPOSITIONS_RUNTIME_VERSION = ' packages/composer-core/src/compositions/governance.ts
grep -rn '"@aestheticfunction/dspack-emit"\|"@aestheticfunction/dspack-gen"' --include=package.json apps packages 2>/dev/null | grep -v node_modules
grep -n "^  '@aestheticfunction/dspack-\(emit\|gen\)@" pnpm-lock.yaml
echo "== main CI run 49697165826 =="
gh api repos/aestheticfunction/dspack-studio/actions/runs/49697165826 --jq '"head_sha \(.head_sha) event \(.event) branch \(.head_branch) attempt \(.run_attempt) status \(.status) conclusion \(.conclusion)"' 2>/dev/null || echo "not reachable from here"
gh api repos/aestheticfunction/dspack-studio/actions/runs/49697165826/jobs --jq '.jobs[] | "job \(.name): \(.conclusion)"' 2>/dev/null
