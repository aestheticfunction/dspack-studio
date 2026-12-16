#!/bin/bash
# A6.2 implementation: the baseline identities. Read-only; run from anywhere inside the repository.
# The CI line needs network access (GitHub REST through gh); without it, it says so.
cd "$(git rev-parse --show-toplevel)"
C=${1:-HEAD}
M=b0815a4af501150509f36ed8f4028bd027f08ea9; A=33c870b1a150ee4cc84468deffb7409e1c49fa65
ARCH=2e8f1058e28577860e630dd525586b5612c45b41; ARCH2=0268b9bbab4dbee56af0b3a75e72db1c615335e4
F=docs/repositioning/d1-publication/functional
date -u
echo "candidate: $(git rev-parse $C)  branch: $(git rev-parse --abbrev-ref HEAD)"
echo "origin/main: $(git rev-parse origin/main 2>/dev/null)  expected: $M"
echo "main's parents: $(git rev-parse $M^1) $(git rev-parse $M^2)  (the second is the accepted A6.1 head, expected $A)"
echo "tree of main: $(git rev-parse $M^{tree})  tree of the accepted head: $(git rev-parse $A^{tree})"
echo "closure commits: fce251a=$(git rev-parse fce251a) (parent $(git rev-parse fce251a^))  f2472f5=$(git rev-parse f2472f5) (parent $(git rev-parse f2472f5^))"
echo "final A6.1 review e8ee0fe: $(git rev-parse e8ee0fe 2>/dev/null) (origin/claude/beautiful-hamilton-si4cqr: $(git rev-parse origin/claude/beautiful-hamilton-si4cqr 2>/dev/null))"
echo "original architecture checkpoint 2e8f105: $(git rev-parse 2e8f105)  ancestor of main: $(git merge-base --is-ancestor $ARCH $M && echo yes || echo no)"
echo "A6.2 architecture checkpoint 0268b9b: $(git rev-parse 0268b9b)  origin/claude/zen-cerf-guson4: $(git rev-parse origin/claude/zen-cerf-guson4 2>/dev/null)  ancestor of candidate: $(git merge-base --is-ancestor $ARCH2 $C && echo yes || echo no)"
echo "is main an ancestor of the A6.2 architecture checkpoint: $(git merge-base --is-ancestor $M $ARCH2 && echo yes || echo no)"
echo "paths differing main..0268b9b outside docs/: $(git diff --name-only $M $ARCH2 | grep -vc '^docs/')  (total $(git diff --name-only $M $ARCH2 | wc -l))"
echo "paths differing 0268b9b..candidate: $(git diff --name-only $ARCH2 $C | wc -l)"
echo "== the A6.2 architecture record and evidence (unchanged from 0268b9b) =="
echo "A6.2-ARCHITECTURE.md blob at 0268b9b $(git rev-parse $ARCH2:$F/A6.2-ARCHITECTURE.md)  at candidate $(git rev-parse $C:$F/A6.2-ARCHITECTURE.md)"
echo "a6-2-architecture-evidence tree at 0268b9b $(git rev-parse $ARCH2:$F/a6-2-architecture-evidence)  at candidate $(git rev-parse $C:$F/a6-2-architecture-evidence)  tracked files $(git ls-tree -r --name-only $C -- $F/a6-2-architecture-evidence | wc -l)"
X=$(mktemp -d); git archive $C $F/a6-2-architecture-evidence | tar -x -C $X
echo "a6-2-architecture-evidence checksums: $( (cd $X/$F/a6-2-architecture-evidence && sha256sum -c SHA256SUMS 2>/dev/null | grep -c ': OK$') ) of $(grep -c . $X/$F/a6-2-architecture-evidence/SHA256SUMS)"; rm -rf $X
echo "== the original architecture record and its evidence (identical at 2e8f105, main, 0268b9b and the candidate) =="
for c in $ARCH $M $ARCH2 $C; do echo "$c: A6-ARCHITECTURE.md blob $(git rev-parse $c:$F/A6-ARCHITECTURE.md)  a6-architecture-evidence tree $(git rev-parse $c:$F/a6-architecture-evidence)"; done
echo "== protected files compared with main =="
for f in pnpm-lock.yaml apps/authority/prepared-gates.lock.json packages/worker-runtime/prepared-gates.lock.json packages/composer-core/src/compositions/governance.ts packages/composer-core/src/compositions/schema.ts packages/composer-core/src/compositions/instantiate.ts apps/composer/experimental/workspace/storage.ts apps/composer/app/project-portability.ts apps/composer/app/projects.ts apps/composer/app/project-registry.ts apps/composer/app/state.tsx apps/composer/package.json package.json .github/workflows/ci.yml; do
  echo "$f: $(git rev-parse $C:$f | cut -c1-12) $([ "$(git rev-parse $C:$f)" = "$(git rev-parse $M:$f)" ] && echo same-as-main || echo DIFFERS)"
done
echo "outside docs/ and apps/composer/experimental/portability/, paths changed main..candidate: $(git diff --name-only $M $C | grep -v '^docs/' | grep -vc '^apps/composer/experimental/portability/')"
git diff --name-only $M $C | grep -v '^docs/' | grep -v '^apps/composer/experimental/portability/' | sed 's/^/  /'
grep -n 'COMPOSITIONS_RUNTIME_VERSION = ' packages/composer-core/src/compositions/governance.ts
grep -n "^  '@aestheticfunction/dspack-\(emit\|gen\)@" pnpm-lock.yaml
grep -rn '"@aestheticfunction/dspack-emit"\|"@aestheticfunction/dspack-gen"' --include=package.json apps packages 2>/dev/null | grep -v node_modules
echo "== main CI run 49697165826 =="
gh api repos/aestheticfunction/dspack-studio/actions/runs/49697165826 --jq '"head_sha \(.head_sha) event \(.event) branch \(.head_branch) attempt \(.run_attempt) status \(.status) conclusion \(.conclusion)"' 2>/dev/null || echo "not reachable from here"
gh api repos/aestheticfunction/dspack-studio/actions/runs/49697165826/jobs --jq '.jobs[] | "job \(.name): \(.conclusion)"' 2>/dev/null
