#!/usr/bin/env bash
# A6.3b corrections: the identities and the preservation of the records, checked at this branch's head.
set -u
cd /home/user/dspack-studio
git fetch -q origin main claude/nice-darwin-jrawqr 2>/dev/null
H=$(git rev-parse HEAD)
F=docs/repositioning/d1-publication/functional
R=docs/repositioning/d1-publication/a6-3b-review
echo "checked (UTC): $(date -u +%Y-%m-%dT%H:%M:%SZ)"
echo "this branch head: $H ($(git branch --show-current))"
echo "origin/main: $(git rev-parse origin/main)  (e2ecfde444dac1baed658836c1b78b8d59c0d600 expected)"
for c in e2ecfde 6c9f2fe 6c1428f aa999a7 178430a 58888a5; do git merge-base --is-ancestor $c HEAD && echo "  $c ancestor of HEAD" || echo "  $c NOT an ancestor of HEAD"; done
echo "review branch claude/nice-darwin-jrawqr: $(git rev-parse origin/claude/nice-darwin-jrawqr) (756311c0bd20b5d152843671688c9416de5ba794 expected)"
echo "  review tree at 756311c: $(git rev-parse 756311c:$R)  at HEAD: $(git rev-parse HEAD:$R)"
echo "  commits touching it since 6c9f2fe: $(git log --format=%h 6c9f2fe..HEAD -- $R | tr '\n' ' ')"
for p in A6.3-ARCHITECTURE.md a6-3-architecture-evidence A6.2.md a6-2-evidence A6.2-ARCHITECTURE.md A6-ARCHITECTURE.md A6.3a.md a6-3a-evidence; do echo "  $p at 6c9f2fe: $(git rev-parse 6c9f2fe:$F/$p) at HEAD: $(git rev-parse HEAD:$F/$p)"; done
for f in A6.3b.md A6-DECISIONS.md; do
  for rev in 6c9f2fe aa999a7; do
    N=$(git show $rev:$F/$f | wc -l)
    echo "$f as at $rev ($N lines) equal to lines 1 to $N here: $(diff <(git show $rev:$F/$f) <(sed -n "1,${N}p" $F/$f) >/dev/null && echo yes || echo NO)"
  done
  echo "  sections here: $(grep -c '^## [0-9]' $F/$f) (last: $(grep '^## [0-9]' $F/$f | tail -1))"
done
echo "a6-3b-evidence entries of 6c9f2fe's manifest unchanged here: $(diff <(git show 6c9f2fe:$F/a6-3b-evidence/SHA256SUMS | grep -v '  README.md$') <(grep -v '^[0-9a-f]*  corrections/' $F/a6-3b-evidence/SHA256SUMS | grep -v '  README.md$') >/dev/null && echo yes || echo NO)"
echo "paths changed outside docs/ since 6c9f2fe: $(git diff --name-only 6c9f2fe HEAD -- . ':!docs' | wc -l)"
git diff --numstat 6c9f2fe HEAD -- . ':!docs' | sed 's/^/  /'
echo "app/, packages/, apps/authority, .github/, pnpm-lock.yaml, any package.json, wrangler or deployment configuration changed since 6c9f2fe: $(git diff --name-only 6c9f2fe HEAD -- apps/composer/app packages apps/authority .github pnpm-lock.yaml '**/package.json' '**/wrangler*' '**/next.config.*' | wc -l)"
echo "A6.2's modules and runtime.ts, authoring.ts, restore.ts, locks.ts changed since 6c9f2fe: $(git diff --name-only 6c9f2fe HEAD -- apps/composer/experimental/portability/{save,contract,plan,validate,hash,history,env,restore,locks}.ts apps/composer/experimental/workspace/{runtime,authoring}.ts | wc -l)"
