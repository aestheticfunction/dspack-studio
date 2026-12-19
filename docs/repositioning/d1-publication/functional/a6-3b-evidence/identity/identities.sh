#!/usr/bin/env bash
# A6.3b: the baseline identities and the preservation of the governing records, checked at this branch's head.
set -u
cd /home/user/dspack-studio
git fetch -q origin main claude/loving-albattani-nqim54 claude/zen-brahmagupta-vy01ax claude/charming-fermi-mf1g80 claude/zen-cerf-guson4 2>/dev/null
H=$(git rev-parse HEAD)
echo "checked (UTC): $(date -u +%Y-%m-%dT%H:%M:%SZ)"
echo "this branch head: $H ($(git branch --show-current))"
echo "origin/main: $(git rev-parse origin/main)"
echo "main parents: $(git rev-list --parents -n1 origin/main | cut -d' ' -f2-)"
echo "main tree: $(git rev-parse origin/main^{tree})  accepted head 217464f tree: $(git rev-parse 217464f^{tree})"
echo "closure branch claude/loving-albattani-nqim54: $(git rev-parse origin/claude/loving-albattani-nqim54)"
for c in e2ecfde 09ea49e b534210 217464f 64587c7 7f8ff99; do git merge-base --is-ancestor $c HEAD && echo "  $c ancestor of HEAD" || echo "  $c NOT an ancestor of HEAD"; done
echo "final A6.3a review 3637a97: branch head $(git rev-parse origin/claude/zen-brahmagupta-vy01ax)"
echo "  a6-3a-corrections-review tree at 3637a97: $(git rev-parse 3637a97:docs/repositioning/d1-publication/a6-3a-corrections-review)  at HEAD: $(git rev-parse HEAD:docs/repositioning/d1-publication/a6-3a-corrections-review)"
echo "first A6.3a review 7b080a2: branch head $(git rev-parse origin/claude/charming-fermi-mf1g80)"
echo "  a6-3a-review tree at 7b080a2: $(git rev-parse 7b080a2:docs/repositioning/d1-publication/a6-3a-review)  at HEAD: $(git rev-parse HEAD:docs/repositioning/d1-publication/a6-3a-review)"
echo "A6.3 architecture checkpoint 64587c7 (claude/zen-cerf-guson4 head: $(git rev-parse origin/claude/zen-cerf-guson4))"
F=docs/repositioning/d1-publication/functional
for p in A6.3-ARCHITECTURE.md a6-3-architecture-evidence A6.2.md a6-2-evidence A6.2-ARCHITECTURE.md A6-ARCHITECTURE.md; do echo "  $p at 64587c7: $(git rev-parse 64587c7:$F/$p) at HEAD: $(git rev-parse HEAD:$F/$p)"; done
for p in A6.3a.md a6-3a-evidence; do echo "$p at b534210: $(git rev-parse b534210:$F/$p) at HEAD: $(git rev-parse HEAD:$F/$p)"; done
echo "A6-DECISIONS.md: $(git diff --numstat b534210 HEAD -- $F/A6-DECISIONS.md | awk '{print $1" added, "$2" removed"}') since b534210; sections: $(grep -c '^## [0-9]' $F/A6-DECISIONS.md) (last: $(grep '^## [0-9]' $F/A6-DECISIONS.md | tail -1))"
# 61ce94e's A6.3b.md is sections 1 to 7 and nothing else: compare it whole with the same number of lines here.
N=$(git show 61ce94e:$F/A6.3b.md | wc -l)
echo "A6.3b.md sections 1 to 7, as written before any code (61ce94e, $N lines), equal to lines 1 to $N here: $(diff <(git show 61ce94e:$F/A6.3b.md) <(sed -n "1,${N}p" $F/A6.3b.md) >/dev/null && echo yes || echo NO); line $((N+2)) here: $(sed -n "$((N+2))p" $F/A6.3b.md)"
echo "paths changed outside docs/ from origin/main: $(git diff --name-only origin/main HEAD -- . ':!docs' | wc -l)"
git diff --name-status origin/main HEAD -- . ':!docs' | sed 's/^/  /'
echo "paths under app/ changed: $(git diff --name-only origin/main HEAD -- apps/composer/app | wc -l)"
echo "packages/, apps/authority, .github/, pnpm-lock.yaml, apps/composer/package.json changed: $(git diff --name-only origin/main HEAD -- packages apps/authority .github pnpm-lock.yaml apps/composer/package.json | wc -l)"
echo "toolchain: emitter $(node -p "(p=>p.dependencies?.['@aestheticfunction/dspack-emit']??p.devDependencies?.['@aestheticfunction/dspack-emit'])(require('./apps/composer/package.json'))") generator $(node -p "require('./apps/composer/package.json').dependencies['@aestheticfunction/dspack-gen']")"
echo "runtime: $(node -p "require('./apps/authority/prepared-gates.lock.json').runtime ?? JSON.stringify(require('./apps/authority/prepared-gates.lock.json')).match(/r1a-[0-9]+/)[0]")"
