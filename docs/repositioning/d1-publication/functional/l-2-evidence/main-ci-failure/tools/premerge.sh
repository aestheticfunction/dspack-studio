#!/usr/bin/env bash
# L-2 closure (adapted from A6.3b's closure tools/premerge.sh): pre-merge checks (read-only: git, GET requests to the GitHub REST API).
set -u
cd /home/user/dspack-studio
R=repos/aestheticfunction/dspack-studio
H=d702f800fd24c0fb5f10a6f4bd5680b2a0931e27
REV=90d25b0d309d3f97abae289fb4386138da214bb2
REV1=04505a9876739615a2e985f9ea1217f848da4460
BASE=c899d6f01413b13849b7f3bf026018955d73060c
CLOSE=59ccf00b     # A6.3b closure commit (the closure-record reference)
LASTCODE=5b41ca66  # last commit touching anything outside docs/
RD=docs/repositioning/d1-publication/l-2-corrections-review
date -u +"checked (UTC): %Y-%m-%dT%H:%M:%SZ"
git fetch origin --quiet
echo "== PR =="
gh api $R/pulls/197 --jq '"#\(.number) state \(.state) draft \(.draft) head \(.head.sha) (\(.head.ref)) base \(.base.ref) \(.base.sha) mergeable \(.mergeable) mergeable_state \(.mergeable_state) commits \(.commits)"'
echo "reviews: $(gh api "$R/pulls/197/reviews?per_page=100" --jq length); review comments: $(gh api "$R/pulls/197/comments?per_page=100" --jq length); issue comments: $(gh api "$R/issues/197/comments?per_page=100" --jq length)"
echo "issue comment authors: $(gh api "$R/issues/197/comments?per_page=100" --jq '[.[].user.login] | unique | join(", ")')"
echo "review threads: $(gh api $R/pulls/197/ccr/review_threads 2>&1 | head -c 300)"
echo "== main and branches =="
echo "origin/main: $(git rev-parse origin/main)"
echo "origin/claude/dazzling-sagan-jlnn5t: $(git rev-parse origin/claude/dazzling-sagan-jlnn5t)"
echo "origin/claude/keen-albattani-yjsl5i (final review): $(git rev-parse origin/claude/keen-albattani-yjsl5i)"
for a in $BASE $CLOSE e588bf1c87129b53222bb2e15ef09884f9b5043f 30c054be 2f8db43b $LASTCODE; do
  git merge-base --is-ancestor $a $H && echo "${a:0:7} is an ancestor of the accepted head" || echo "${a:0:7} NOT an ancestor"
done
echo "merge base of main and the accepted head: $(git merge-base origin/main $H)"
echo "commits on the accepted head not on main: $(git rev-list --count origin/main..$H)"
echo "== the final review =="
echo "$REV parents: $(git rev-parse $REV^@ | tr '\n' ' ')"
echo "$REV1 (first review) parents: $(git rev-parse $REV1^@ | tr '\n' ' ')"
git log -1 --format='subject: %s' $REV
echo "verdict line: $(git show $REV:$RD/REVIEW.md | grep -m1 -A2 '^## 1. Verdict' | tail -1)"
echo "exact head named in REVIEW.md: $(git show $REV:$RD/REVIEW.md | grep -m1 -o 'd702f800[0-9a-f]\{32\}')"
echo "base named in REVIEW.md: $(git show $REV:$RD/REVIEW.md | grep -m1 -o 'base `main` at `[0-9a-f]*`')"
echo "paths it changes from $REV1 outside l-2-corrections-review/: $(git diff --name-only $REV1 $REV | grep -vc "^$RD/")"
echo "tracked files: $(git ls-tree -r --name-only $REV $RD | wc -l); tree $(git rev-parse $REV:$RD)"
D=$(mktemp -d); git archive $REV $RD | tar -x -C $D
( cd $D/$RD && echo "checksums: $(sha256sum -c SHA256SUMS 2>/dev/null | grep -c ': OK$')/$(grep -c . SHA256SUMS) OK from a clean extract; failures: $(sha256sum -c SHA256SUMS 2>/dev/null | grep -vc ': OK$')"
  echo "files not listed in SHA256SUMS: $(find . -type f ! -name SHA256SUMS | sed 's|^\./||' | sort | comm -23 - <(awk '{print $2}' SHA256SUMS | sed 's|^\*||;s|^\./||' | sort) | tr '\n' ' ')" ); rm -rf $D
echo "present at the accepted head: $(git ls-tree -r --name-only $H $RD | wc -l) entries"
echo "== the first review (04505a9) =="
echo "at the accepted head: $(git rev-parse $H:docs/repositioning/d1-publication/l-2-review); at 04505a9: $(git rev-parse $REV1:docs/repositioning/d1-publication/l-2-review); files $(git ls-tree -r --name-only $H docs/repositioning/d1-publication/l-2-review | wc -l)"
echo "== code after the last code/test commit =="
echo "$LASTCODE..accepted head, paths outside docs/: $(git diff --name-only $LASTCODE $H | grep -vc '^docs/')"
echo "e588bf1..accepted head, paths outside docs/:"; git diff --name-only e588bf1c87129b53222bb2e15ef09884f9b5043f $H | grep -v '^docs/' | sed 's/^/  /'
echo "== preserved records (A6.3b closure $CLOSE = accepted head) =="
F=docs/repositioning/d1-publication/functional
for p in $F/A6.3-ARCHITECTURE.md $F/a6-3-architecture-evidence $F/a6-2-evidence $F/A6.2.md $F/A6.3a.md $F/a6-3a-evidence $F/A6.3b.md $F/a6-3b-evidence docs/repositioning/d1-publication/v6/ACCEPTANCE.md; do
  a=$(git rev-parse $CLOSE:$p); b=$(git rev-parse $H:$p); [ "$a" = "$b" ] && echo "  same $b $p" || echo "  DIFFERENT $p"
done
echo "  paths under docs/ changed since $CLOSE outside l-2-evidence/ and l-2-review/:"; git diff --name-only $CLOSE $H -- docs | grep -v 'l-2-evidence/' | grep -v 'l-2-review/' | sed 's/^/    /'
n=0; d=0
for dir in $(git ls-tree -d --name-only $CLOSE docs/repositioning/d1-publication/ | grep -- '-review$'); do
  n=$((n+1)); [ "$(git rev-parse $CLOSE:$dir)" = "$(git rev-parse $H:$dir)" ] || { d=$((d+1)); echo "  CHANGED $dir"; }
done
echo "  review directories at $CLOSE: $n, changed at the accepted head: $d"
echo "  review directories at the accepted head: $(git ls-tree -d --name-only $H docs/repositioning/d1-publication/ | grep -c -- '-review$') (adds l-2-review)"
echo "== CI on the branch =="
gh api "$R/actions/runs?branch=claude/dazzling-sagan-jlnn5t&per_page=100" --jq '.workflow_runs[] | select(.name=="ci") | "\(.id) \(.head_sha[0:7]) attempt \(.run_attempt) \(.status) \(.conclusion) \(.event) \(.created_at)"' | sort -k7
echo "check-runs on the accepted head:"
gh api "$R/commits/$H/check-runs?per_page=100" --jq '.check_runs[] | "  \(.name): \(.status) \(.conclusion)"'
