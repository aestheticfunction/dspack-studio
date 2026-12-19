#!/usr/bin/env bash
# REVIEW-ONLY. Governing records at the reviewed head compared with the commits that closed them. Read-only git.
# Usage: preservation.sh <repository with the commits fetched>
cd "$1"
H=6c9f2fe7a9ef3bcce8a268b22b5740a54fda3852; MAIN=e2ecfde444dac1baed658836c1b78b8d59c0d600
F=docs/repositioning/d1-publication/functional; D=docs/repositioning/d1-publication
same() { # label, commit, path
  a=$(git rev-parse "$2:$3" 2>/dev/null); b=$(git rev-parse "$H:$3" 2>/dev/null)
  if [ -n "$a" ] && [ "$a" = "$b" ]; then echo "SAME       $1  ($3 at ${2:0:7} = at head, object ${a:0:12})"; else echo "DIFFERENT  $1  ($3: ${2:0:7} ${a:0:12} vs head ${b:0:12})"; fi
}
echo "reviewed head $H; base (main) $MAIN; merge base $(git merge-base $H $MAIN)"
echo "--- ancestry (each is in the head's history)"
for c in e2ecfde444dac1baed658836c1b78b8d59c0d600 09ea49e b534210 217464f 64587c7 7f8ff99 61ce94e; do git merge-base --is-ancestor $c $H && echo "ancestor   $(git rev-parse --short=7 $c)  $(git log -1 --format=%s $c | cut -c1-90)" || echo "NOT ancestor $c"; done
echo "--- records closed before A6.3b, unchanged at the head"
same "A6.3 architecture"            64587c7 $F/A6.3-ARCHITECTURE.md
same "A6.3 architecture evidence"   64587c7 $F/a6-3-architecture-evidence
same "A6.2 closure record"          64587c7 $F/A6.2.md
same "A6.2 evidence"                64587c7 $F/a6-2-evidence
same "A6.2 architecture"            64587c7 $F/A6.2-ARCHITECTURE.md
same "A6 architecture"              64587c7 $F/A6-ARCHITECTURE.md
same "A6.3a closure record"         b534210 $F/A6.3a.md
same "A6.3a evidence"               b534210 $F/a6-3a-evidence
same "A6.3a independent review"     7b080a284d01dc01ef00dfd345e9cb133afa0cd6 $D/a6-3a-review
same "A6.3a corrections review"     3637a97 $D/a6-3a-corrections-review

echo "--- records A6.3b was allowed to extend: lines added and removed since the named commit"
for p in "$F/A6-DECISIONS.md b534210" "$F/A6-DECISIONS.md $MAIN" "$F/A6.3a.md $MAIN" "$F/ROADMAP.md $MAIN" "$F/ROADMAP.md b534210" "$D/v6/ACCEPTANCE.md $MAIN" "$D/v6/ACCEPTANCE.md b534210" "$F/A6.3b.md 61ce94e"; do set -- $p; printf '%-62s since %s: ' "$1" "${2:0:7}"; git diff --numstat $2 $H -- "$1" | awk '{print "+"$1" / -"$2}' | grep . || echo "no change"; done
echo "--- A6.3b.md: the checkpoint's text is the head's first lines"
n=$(git show 61ce94e:$F/A6.3b.md | wc -l); cmp -s <(git show 61ce94e:$F/A6.3b.md) <(git show $H:$F/A6.3b.md | head -n $n) && echo "SAME       the $n lines of A6.3b.md at 61ce94e are lines 1 to $n at the head" || echo "DIFFERENT  A6.3b.md's first $n lines"
echo "--- everything the pull request changes outside docs/, by status"
git diff --name-status $MAIN $H | grep -v $'\tdocs/' | awk '{print $1}' | sort | uniq -c
echo "paths under apps/composer/app, packages, apps/authority, .github, lockfile, package.json, wrangler*: $(git diff --name-only $MAIN $H | grep -cE '^(apps/composer/app/|packages/|apps/authority/|\.github/|pnpm-lock\.yaml|.*package\.json$|wrangler)')"
echo "--- performance thresholds"
git diff --quiet $MAIN $H -- e2e/composer-v5-drawing.spec.ts && echo "SAME       e2e/composer-v5-drawing.spec.ts (unchanged from main)"; git show $H:e2e/composer-v5-drawing.spec.ts | grep -n 'const LIMIT'
