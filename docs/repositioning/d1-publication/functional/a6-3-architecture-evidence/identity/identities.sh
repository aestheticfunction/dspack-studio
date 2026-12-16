#!/bin/bash
# A6.3 architecture checkpoint: the baseline identities. Read-only; run from anywhere inside the repository.
# The CI lines need network access (GitHub REST through gh); without it they say so.
cd "$(git rev-parse --show-toplevel)"
M=fbe5a5ec873183c512ba8c423c8b03e8059b4cda; A=8f482f5768d280eb46682e8b16e1941ff4535650; CL=7f8ff998e90a7707bd29bfac56568e6e9e4a3af2
ARCH1=2e8f1058e28577860e630dd525586b5612c45b41; ARCH2=0268b9bbab4dbee56af0b3a75e72db1c615335e4
F=docs/repositioning/d1-publication/functional
date -u
echo "HEAD: $(git rev-parse HEAD)  branch: $(git rev-parse --abbrev-ref HEAD)"
echo "origin/main: $(git rev-parse origin/main 2>/dev/null)  expected: $M"
echo "main's parents: $(git rev-parse $M^1) $(git rev-parse $M^2)  (the second is the accepted A6.2 head, expected $A)"
echo "tree of main: $(git rev-parse $M^{tree})  tree of the accepted head: $(git rev-parse $A^{tree})  diff accepted..main: $(git diff --name-only $A $M | wc -l) paths"
echo "closure chain: 4c836dd=$(git rev-parse 4c836dd) (parent $(git rev-parse 4c836dd^))  3bcc486=$(git rev-parse 3bcc486) (parent $(git rev-parse 3bcc486^))  7f8ff99=$(git rev-parse 7f8ff99) (parent $(git rev-parse 7f8ff99^))"
echo "origin/claude/brave-shannon-6qog9s: $(git rev-parse origin/claude/brave-shannon-6qog9s 2>/dev/null)"
echo "original review adf2b09: $(git rev-parse adf2b09 2>/dev/null) (parent $(git rev-parse adf2b09^ 2>/dev/null)); final review 85399eb: $(git rev-parse 85399eb 2>/dev/null) (parent $(git rev-parse 85399eb^ 2>/dev/null)); origin/claude/beautiful-mayer-ape0bx: $(git rev-parse origin/claude/beautiful-mayer-ape0bx 2>/dev/null)"
for a in $ARCH1 $ARCH2; do echo "architecture checkpoint $a: ancestor of main: $(git merge-base --is-ancestor $a $M && echo yes || echo no)  ancestor of HEAD: $(git merge-base --is-ancestor $a HEAD && echo yes || echo no)"; done
echo "is main an ancestor of HEAD: $(git merge-base --is-ancestor $M HEAD && echo yes || echo no); is the closure 7f8ff99: $(git merge-base --is-ancestor $CL HEAD && echo yes || echo no)"
echo "paths changed main..7f8ff99: total $(git diff --name-only $M $CL | wc -l), outside docs/ $(git diff --name-only $M $CL | grep -vc '^docs/')"
echo "paths changed main..HEAD outside docs/: $(git diff --name-only $M HEAD | grep -vc '^docs/')  (total $(git diff --name-only $M HEAD | wc -l))"
echo "paths changed 7f8ff99..HEAD outside the A6.3 record and its evidence: $(git diff --name-only $CL HEAD | grep -v "^$F/A6.3-ARCHITECTURE.md$" | grep -vc "^$F/a6-3-architecture-evidence/")  (total $(git diff --name-only $CL HEAD | wc -l))"
echo "== earlier architecture records and their evidence (each must be identical at its checkpoint, main, the closure and HEAD) =="
for c in $ARCH1 $ARCH2 $M $CL HEAD; do echo "$(echo $c | cut -c1-7): A6-ARCHITECTURE.md $(git rev-parse $c:$F/A6-ARCHITECTURE.md | cut -c1-12)  a6-architecture-evidence $(git rev-parse $c:$F/a6-architecture-evidence | cut -c1-12)  A6.2-ARCHITECTURE.md $(git rev-parse -q --verify $c:$F/A6.2-ARCHITECTURE.md | cut -c1-12)  a6-2-architecture-evidence $(git rev-parse -q --verify $c:$F/a6-2-architecture-evidence | cut -c1-12)"; done
echo "== main CI failure evidence (a6-2-evidence/main-ci-failure) and the closure's CI record =="
for c in 3bcc486 $CL HEAD; do echo "$(echo $c | cut -c1-7): main-ci-failure tree $(git rev-parse $c:$F/a6-2-evidence/main-ci-failure)  files $(git ls-tree -r --name-only $c -- $F/a6-2-evidence/main-ci-failure | wc -l)"; done
for c in $CL HEAD; do echo "$(echo $c | cut -c1-7): closure tree $(git rev-parse $c:$F/a6-2-evidence/closure)  files $(git ls-tree -r --name-only $c -- $F/a6-2-evidence/closure | wc -l)"; done
echo "== toolchain and runtime (unchanged files; compared with main) =="
for f in pnpm-lock.yaml apps/authority/prepared-gates.lock.json packages/worker-runtime/prepared-gates.lock.json packages/composer-core/src/compositions/governance.ts packages/composer-core/src/compositions/schema.ts packages/composer-core/src/compositions/instantiate.ts apps/composer/experimental/workspace/storage.ts apps/composer/experimental/workspace/runtime.ts apps/composer/app/project-portability.ts apps/composer/app/project-registry.ts apps/composer/app/projects.ts .github/workflows/ci.yml; do
  echo "$f: $(git rev-parse HEAD:$f 2>/dev/null | cut -c1-12) $([ "$(git rev-parse HEAD:$f 2>/dev/null)" = "$(git rev-parse $M:$f 2>/dev/null)" ] && echo same-as-main || echo DIFFERS)"
done
echo "paths under apps/ packages/ .github/ differing from main: $(git diff --name-only $M HEAD -- apps packages .github | wc -l)"
grep -n 'COMPOSITIONS_RUNTIME_VERSION = ' packages/composer-core/src/compositions/governance.ts
grep -n "^  '@aestheticfunction/dspack-\(emit\|gen\)@" pnpm-lock.yaml
echo "== main CI run 49863271135: both attempts =="
for n in 1 2; do
  gh api repos/aestheticfunction/dspack-studio/actions/runs/49863271135/attempts/$n --jq '"attempt \(.run_attempt): head_sha \(.head_sha) event \(.event) branch \(.head_branch) status \(.status) conclusion \(.conclusion) started \(.run_started_at) updated \(.updated_at)"' 2>/dev/null || echo "attempt $n: not reachable from here"
  gh api "repos/aestheticfunction/dspack-studio/actions/runs/49863271135/attempts/$n/jobs" --jq '.jobs[] | "  job \(.name): \(.conclusion) (run_attempt \(.run_attempt), started \(.started_at))"' 2>/dev/null
done
echo "== pull request 194 =="
gh api repos/aestheticfunction/dspack-studio/pulls/194 --jq '"state \(.state) merged \(.merged) merge_commit \(.merge_commit_sha) head \(.head.sha) base \(.base.ref) merged_at \(.merged_at)"' 2>/dev/null || echo "not reachable from here"
