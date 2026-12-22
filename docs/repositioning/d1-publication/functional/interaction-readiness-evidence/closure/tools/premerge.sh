#!/usr/bin/env bash
# Interaction-readiness closure (adapted from Recovery UX's closure tools/premerge.sh): pre-merge checks (read-only: git, GET requests to the GitHub REST API).
set -u
cd /home/user/dspack-studio
R=repos/aestheticfunction/dspack-studio
H=eebbb07c33efd8340815a93e02909aa4c717c7cd
REV=e09306d872eeb83c690310570da8ce7775011e0a
BASE=697aa664cd1762df12b2ef3d895adcc45e20c90e
CLOSE=91315e99de55ebb7f9e41d52851c60dcfe800858   # Recovery UX's closure (the closure-record reference)
LASTCODE=efd4a2ff60b11591cd9920df45654f5bdf8a3928 # last commit touching anything outside docs/
BR=claude/brave-ramanujan-9dup9k
RVB=claude/gallant-ramanujan-ysz280
RD=docs/repositioning/d1-publication/interaction-readiness-second-corrections-review
RD1=docs/repositioning/d1-publication/interaction-readiness-review
RD2=docs/repositioning/d1-publication/interaction-readiness-corrections-review
date -u +"checked (UTC): %Y-%m-%dT%H:%M:%SZ"
git fetch origin --quiet
echo "== PR =="
gh api $R/pulls/199 --jq '"#\(.number) state \(.state) draft \(.draft) merged \(.merged) head \(.head.sha) (\(.head.ref)) base \(.base.ref) \(.base.sha) mergeable \(.mergeable) mergeable_state \(.mergeable_state) commits \(.commits)"'
echo "reviews: $(gh api "$R/pulls/199/reviews?per_page=100" --jq length); review comments: $(gh api "$R/pulls/199/comments?per_page=100" --jq length); issue comments: $(gh api "$R/issues/199/comments?per_page=100" --jq length)"
echo "issue comment authors: $(gh api "$R/issues/199/comments?per_page=100" --jq '[.[].user.login] | unique | join(", ")')"
echo "== main and branches =="
echo "origin/main: $(git rev-parse origin/main)"
echo "origin/$BR: $(git rev-parse origin/$BR)"
echo "origin/$RVB (the reviews): $(git rev-parse origin/$RVB)"
for a in $BASE $CLOSE 143e516 a520dda 81f3af79 $LASTCODE; do
  git merge-base --is-ancestor $a $H && echo "${a:0:7} is an ancestor of the accepted head" || echo "${a:0:7} NOT an ancestor"
done
echo "merge base of main and the accepted head: $(git merge-base origin/main $H)"
echo "commits on the accepted head not on main: $(git rev-list --count origin/main..$H)"
echo "== the final independent review =="
echo "$REV parents: $(git rev-parse $REV^@ | tr '\n' ' ')"
git log -1 --format='subject: %s; author date %aI' $REV
echo "verdict line: $(git show $REV:$RD/REVIEW.md | grep -m1 -A2 '^## 1. Verdict' | tail -1)"
echo "exact head named in REVIEW.md: $(git show $REV:$RD/REVIEW.md | grep -m1 -o 'eebbb07c[0-9a-f]\{32\}')"
echo "base named in REVIEW.md: $(git show $REV:$RD/REVIEW.md | grep -m1 -o '697aa664[0-9a-f]\{32\}')"
echo "paths it changes from its parent outside its directory: $(git diff --name-only $REV^ $REV | grep -vc "^$RD/")"
echo "tracked files: $(git ls-tree -r --name-only $REV $RD | wc -l); tree $(git rev-parse $REV:$RD)"
D=$(mktemp -d); git archive $REV $RD | tar -x -C $D
( cd $D/$RD && echo "checksums: $(sha256sum -c SHA256SUMS 2>/dev/null | grep -c ': OK$')/$(grep -c . SHA256SUMS) OK from a clean extract; failures: $(sha256sum -c SHA256SUMS 2>/dev/null | grep -vc ': OK$')"
  echo "files not listed in SHA256SUMS: $(find . -type f ! -name SHA256SUMS | sed 's|^\./||' | sort | comm -23 - <(awk '{print $2}' SHA256SUMS | sed 's|^\*||;s|^\./||' | sort) | tr '\n' ' ')" ); rm -rf $D
echo "present at the accepted head: $(git ls-tree -r --name-only $H $RD | wc -l) entries"
echo "== the two earlier reviews, preserved at the accepted head =="
echo "original ($RD1): tree at fad47fb $(git rev-parse fad47fb:$RD1), at the accepted head $(git rev-parse $H:$RD1), at the final review $(git rev-parse $REV:$RD1)"
echo "targeted ($RD2): tree at 6b04c37 $(git rev-parse 6b04c37:$RD2), at the accepted head $(git rev-parse $H:$RD2), at the final review $(git rev-parse $REV:$RD2)"
echo "== code after the last code/test commit =="
echo "${LASTCODE:0:7}..accepted head, paths outside docs/: $(git diff --name-only $LASTCODE $H | grep -vc '^docs/')"
echo "$BASE..accepted head, paths outside docs/:"; git diff --stat $BASE $H -- . ':!docs' | sed 's/^/  /'
echo "== preserved records (Recovery UX closure ${CLOSE:0:7} against the accepted head) =="
F=docs/repositioning/d1-publication/functional
for p in $F/RECOVERY-UX.md $F/recovery-ux-evidence $F/L-2.md $F/l-2-evidence $F/A6.3b.md $F/a6-3b-evidence $F/A6.3a.md $F/a6-3a-evidence $F/A6.2.md $F/a6-2-evidence $F/A6.3-ARCHITECTURE.md $F/a6-3-architecture-evidence docs/repositioning/d1-publication/v6/ACCEPTANCE.md; do
  a=$(git rev-parse $CLOSE:$p); b=$(git rev-parse $H:$p); [ "$a" = "$b" ] && echo "  same $b $p" || echo "  DIFFERENT $p"
done
for p in $F/A6-DECISIONS.md $F/ROADMAP.md; do
  ns=$(git diff --numstat $CLOSE $H -- $p); del=$(echo "$ns" | awk '{print $2}')
  [ "$del" = "0" ] && echo "  $p: changed by addition only ($(echo "$ns" | awk '{print "+"$1" -"$2}'))" || echo "  $p: NOT by addition only: $ns"
done
echo "  paths under docs/ changed since ${CLOSE:0:7} outside interaction-readiness-evidence/ and the two reviews:"; git diff --name-only $CLOSE $H -- docs | grep -v 'interaction-readiness-evidence/' | grep -v "^$RD1/" | grep -v "^$RD2/" | sed 's/^/    /'
n=0; d=0
for dir in $(git ls-tree -d --name-only $CLOSE docs/repositioning/d1-publication/ | grep -- '-review$'); do
  n=$((n+1)); [ "$(git rev-parse $CLOSE:$dir)" = "$(git rev-parse $H:$dir)" ] || { d=$((d+1)); echo "  CHANGED $dir"; }
done
echo "  review directories at ${CLOSE:0:7}: $n, changed at the accepted head: $d"
echo "== CI on the pull request =="
gh api "$R/actions/runs?branch=$BR&per_page=100" --jq '.workflow_runs[] | "\(.id) \(.name) \(.head_sha[0:7]) attempt \(.run_attempt) \(.status) \(.conclusion) \(.event) \(.created_at)"'
echo "check-runs on the accepted head:"
gh api "$R/commits/$H/check-runs?per_page=100" --jq '.check_runs[] | "  \(.name): \(.status) \(.conclusion)"'
