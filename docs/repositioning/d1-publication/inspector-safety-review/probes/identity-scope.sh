#!/usr/bin/env bash
# Inspector Safety acceptance review: what the pull request changes, commit by commit, and what it leaves as it was.
# Usage: identity-scope.sh <repository> <base> <head>
set -u
cd "$1"; BASE=$2; HEAD=$3
echo "base $(git rev-parse $BASE); head $(git rev-parse $HEAD); merge base $(git merge-base $BASE $HEAD)"
echo "== files by status, base...head"; git diff --name-status $BASE...$HEAD | cut -c1 | sort | uniq -c
echo "== every file that is not an addition"; git diff --name-status $BASE...$HEAD | grep -v '^A'
echo "== files outside docs/"; git diff --name-status $BASE...$HEAD | grep -v 'docs/'
echo "== per commit: paths by area (source = apps/ or packages/ outside tests; test = e2e/ or *.test.*; config; docs)"
for c in $(git rev-list --reverse $BASE..$HEAD); do
  n=$(git diff-tree --no-commit-id --name-only -r $c | wc -l)
  src=$(git diff-tree --no-commit-id --name-only -r $c | grep -E '^(apps|packages)/' | grep -vE '\.test\.' | tr '\n' ' ')
  tst=$(git diff-tree --no-commit-id --name-only -r $c | grep -E '^e2e/|\.test\.|playwright' | tr '\n' ' ')
  nonadd=$(git diff-tree --no-commit-id --name-status -r $c | grep -v '^A' | grep 'docs/' | grep -vE 'functional/(INSPECTOR-SAFETY|A6-DECISIONS|ROADMAP|INTERACTION-READINESS)\.md' | awk '{print $1":"$2}' | tr '\n' ' ')
  echo "$(git log -1 --format='%h %ad %s' --date=format:'%d %H:%M' $c | cut -c1-110) | $n paths | source: ${src:-none} | tests: ${tst:-none} | docs not added, other than the four records: ${nonadd:-none}"
done
echo "== sealed evidence: commits that touch each directory"
for d in inspector-safety-evidence inspector-safety-withdrawal-evidence inspector-safety-final-evidence interaction-readiness-evidence; do
  echo "-- functional/$d:"; git log --format='   %h %s' $BASE..$HEAD -- docs/repositioning/d1-publication/functional/$d | cut -c1-120
  echo "   modified or deleted after first added: $(git log --format= --name-status $BASE..$HEAD -- docs/repositioning/d1-publication/functional/$d | grep -E '^[MD]' | sort | uniq -c | tr '\n' ';')"
done
echo "== the preserved independent review (interaction-readiness-second-corrections-review) against its publication e09306d"
if git cat-file -e e09306d872eeb83c690310570da8ce7775011e0a 2>/dev/null; then
  P=docs/repositioning/d1-publication/interaction-readiness-second-corrections-review
  echo "tree at e09306d: $(git rev-parse e09306d872eeb83c690310570da8ce7775011e0a:$P); tree at head: $(git rev-parse $HEAD:$P)"
else echo "e09306d is not in this clone"; fi
echo "== performance thresholds: lines that name them, base against head"
for f in $(git grep -lE '1\.35|2\.1\b|1\.40|1\.70' $HEAD -- e2e | sed "s/^$HEAD://"); do
  if git diff --quiet $BASE $HEAD -- $f; then echo "unchanged: $f"; else echo "CHANGED: $f"; fi
done
