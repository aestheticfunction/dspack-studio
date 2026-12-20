#!/usr/bin/env bash
# Recovery UX review: what each commit of pull request 198 changes, what did not change, and what is preserved.
# Usage: identity-scope.sh <repository> ; read-only (git plumbing only).
set -u
cd "$1"
BASE=0f6dd7b542152a3f66abd2ddc5f03e9cacd93967; HEAD=95494f33f6deb5092ef6f37291c183e8db8c815f
F=docs/repositioning/d1-publication/functional
echo "== commits $BASE..$HEAD, oldest first: paths changed outside docs/, and counts"
for c in $(git rev-list --reverse $BASE..$HEAD); do
  n_all=$(git diff --name-only $c^ $c | wc -l); n_out=$(git diff --name-only $c^ $c -- . ':!docs' | wc -l)
  echo "$(git log -1 --format='%h %ad %s' --date=format:'%H:%M:%S' $c) | paths $n_all, outside docs $n_out"
  git diff --numstat $c^ $c -- . ':!docs' | sed 's/^/      /'
done
echo
echo "== base..head outside docs/"
git diff --numstat $BASE $HEAD -- . ':!docs'
echo
echo "== unchanged between base and head (blob ids equal)"
for p in apps/composer/experimental/portability/restore.ts apps/composer/experimental/portability/locks.ts apps/composer/experimental/shell/restore-rows.tsx apps/composer/experimental/shell/focus-later.ts apps/composer/experimental/portability/report.ts apps/composer/experimental/portability/save-copy.ts apps/composer/experimental/workspace/runtime.ts apps/composer/experimental/workspace/storage.ts apps/composer/app/project-registry.ts apps/composer/app/projects.ts pnpm-lock.yaml package.json apps/composer/package.json e2e/a6-3b.ts e2e/a2ui-version.ts e2e/composer-a6-3b-corrections.spec.ts e2e/composer-a6-3b-recovery.spec.ts e2e/composer-a6-3b-a11y.spec.ts wrangler.jsonc wrangler.composer-experimental.jsonc; do
  a=$(git rev-parse $BASE:$p 2>/dev/null); b=$(git rev-parse $HEAD:$p 2>/dev/null)
  [ "$a" = "$b" ] && echo "same   ${a:0:8} $p" || echo "DIFFER $p ($a / $b)"
done
for d in apps/composer/app packages .github apps/authority apps/agent apps/web apps/composer-runner apps/composer/experimental/workspace apps/composer/lib; do
  a=$(git rev-parse $BASE:$d 2>/dev/null); b=$(git rev-parse $HEAD:$d 2>/dev/null)
  [ "$a" = "$b" ] && echo "same tree ${a:0:8} $d/" || echo "DIFFER tree $d"
done
echo
echo "== tests and helpers: every path under e2e/ and every *.test.* / *.spec.* changed base..head"
git diff --name-status $BASE $HEAD -- e2e ':(glob)**/*.test.*' ':(glob)**/*.spec.*' 'playwright*.ts' ':!docs'
echo
echo "== the experimental configuration: the only change is the new spec's name, twice"
cmp -s <(git show $BASE:playwright.composer-experimental.config.ts) <(git show $HEAD:playwright.composer-experimental.config.ts | sed 's/, "composer-recovery-ux.spec.ts"//g') && echo "the head's file with the new spec's name taken out == the base's file, byte for byte" || echo "the head's file differs from the base's by more than the new spec's name"
echo
echo "== governing records"
for p in A6-DECISIONS.md ROADMAP.md A6.3b.md L-2.md A6.3-ARCHITECTURE.md A6.3a.md A6.2.md A6.1.md A5.md; do
  add=$(git diff --numstat $BASE $HEAD -- $F/$p | cut -f1); del=$(git diff --numstat $BASE $HEAD -- $F/$p | cut -f2)
  echo "$p: +${add:-0} -${del:-0}"
done
echo "A6-DECISIONS.md: first $(git show $BASE:$F/A6-DECISIONS.md | wc -l) lines of head equal base: $(cmp -s <(git show $BASE:$F/A6-DECISIONS.md) <(git show $HEAD:$F/A6-DECISIONS.md | head -n $(git show $BASE:$F/A6-DECISIONS.md | wc -l)) && echo yes || echo NO)"
echo "A6-DECISIONS.md at 4e6d683 vs head: first $(git show 4e6d683:$F/A6-DECISIONS.md | wc -l) lines equal: $(cmp -s <(git show 4e6d683:$F/A6-DECISIONS.md) <(git show $HEAD:$F/A6-DECISIONS.md | head -n $(git show 4e6d683:$F/A6-DECISIONS.md | wc -l)) && echo yes || echo NO)"
echo "-- ROADMAP.md, lines removed or changed base..head:"; git diff $BASE $HEAD -- $F/ROADMAP.md | grep -E '^-[^-]' | cut -c1-220
echo "-- ROADMAP.md, lines removed or changed 4e6d683..head:"; git diff 4e6d683 $HEAD -- $F/ROADMAP.md | grep -E '^-[^-]' | cut -c1-220
echo "-- L-2.md, lines removed or changed base..head:"; git diff $BASE $HEAD -- $F/L-2.md | grep -E '^-[^-]' | cut -c1-220
echo
echo "== docs paths modified or deleted (not added) base..head"
git diff --name-status $BASE $HEAD -- docs | grep -v '^A' 
echo
echo "== docs paths modified or deleted 4e6d683..head (this increment's own commits)"
git diff --name-status 4e6d683 $HEAD -- docs | grep -v '^A'
echo
echo "== preserved reviews: tree ids at head"
D=docs/repositioning/d1-publication
for r in a6-3b-review a6-3b-corrections-review l-2-review l-2-corrections-review; do b=$(git rev-parse -q --verify "$BASE:$D/$r" 2>/dev/null || true); echo "$r $(git rev-parse $HEAD:$D/$r) (base: ${b:-absent})"; done
echo "RECOVERY-UX.md at 626a9ea: $(git show 626a9ea:$F/RECOVERY-UX.md | wc -l) lines; sections 1 to 8 at head equal 626a9ea's: see below"
diff <(git show 626a9ea:$F/RECOVERY-UX.md | sed -n '/^## 1\. /,$p') <(git show $HEAD:$F/RECOVERY-UX.md | sed -n '/^## 1\. /,/^## 9\. /p' | sed '$d') > /dev/null && echo "  sections 1 to 8: identical" || { echo "  sections 1 to 8 DIFFER:"; diff <(git show 626a9ea:$F/RECOVERY-UX.md | sed -n '/^## 1\. /,$p') <(git show $HEAD:$F/RECOVERY-UX.md | sed -n '/^## 1\. /,/^## 9\. /p' | sed '$d') | cut -c1-200; }
echo "  header (before section 1), 626a9ea against head:"; diff <(git show 626a9ea:$F/RECOVERY-UX.md | sed '/^## 1\. /,$d') <(git show $HEAD:$F/RECOVERY-UX.md | sed '/^## 1\. /,$d') | cut -c1-260
