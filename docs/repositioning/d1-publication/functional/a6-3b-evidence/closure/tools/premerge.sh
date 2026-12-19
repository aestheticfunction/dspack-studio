#!/usr/bin/env bash
# A6.3b closure: pre-merge checks (read-only: git, GET requests to the GitHub REST API).
set -u
cd /home/user/dspack-studio
R=repos/aestheticfunction/dspack-studio
H=14d14c3293a0840213657921256ab9eaf4e8df95
REV=5a9004038cc8e216b4c0b821eba200ad67ff3a75
REV1=756311c0bd20b5d152843671688c9416de5ba794
BASE=e2ecfde444dac1baed658836c1b78b8d59c0d600
CLOSE=b534210d     # A6.3a closure commit (the closure-record reference)
LASTCODE=58888a5   # last commit touching anything outside docs/
RD=docs/repositioning/d1-publication/a6-3b-corrections-review
date -u +"checked (UTC): %Y-%m-%dT%H:%M:%SZ"
git fetch origin --quiet
echo "== PR =="
gh api $R/pulls/196 --jq '"#\(.number) state \(.state) draft \(.draft) head \(.head.sha) (\(.head.ref)) base \(.base.ref) \(.base.sha) mergeable \(.mergeable) mergeable_state \(.mergeable_state) commits \(.commits)"'
echo "reviews: $(gh api "$R/pulls/196/reviews?per_page=100" --jq length); review comments: $(gh api "$R/pulls/196/comments?per_page=100" --jq length); issue comments: $(gh api "$R/issues/196/comments?per_page=100" --jq length)"
echo "issue comment authors: $(gh api "$R/issues/196/comments?per_page=100" --jq '[.[].user.login] | unique | join(", ")')"
echo "review threads: $(gh api $R/pulls/196/ccr/review_threads 2>&1 | head -c 300)"
echo "== main and branches =="
echo "origin/main: $(git rev-parse origin/main)"
echo "origin/claude/eloquent-einstein-lctngn: $(git rev-parse origin/claude/eloquent-einstein-lctngn)"
echo "origin/claude/nice-darwin-jrawqr (final review): $(git rev-parse origin/claude/nice-darwin-jrawqr)"
for a in $BASE $CLOSE 6c9f2fe7a9ef3bcce8a268b22b5740a54fda3852 6c1428f 178430a $LASTCODE; do
  git merge-base --is-ancestor $a $H && echo "${a:0:7} is an ancestor of the accepted head" || echo "${a:0:7} NOT an ancestor"
done
echo "merge base of main and the accepted head: $(git merge-base origin/main $H)"
echo "commits on the accepted head not on main: $(git rev-list --count origin/main..$H)"
echo "== the final review =="
echo "$REV parents: $(git rev-parse $REV^@ | tr '\n' ' ')"
echo "$REV1 (first review) parents: $(git rev-parse $REV1^@ | tr '\n' ' ')"
git log -1 --format='subject: %s' $REV
echo "verdict line: $(git show $REV:$RD/REVIEW.md | grep -m1 -A2 '^## Verdict' | tail -1)"
echo "exact commit named in REVIEW.md: $(git show $REV:$RD/REVIEW.md | grep -m1 '^| Exact commit' | grep -o '[0-9a-f]\{40\}')"
echo "base named in REVIEW.md: $(git show $REV:$RD/REVIEW.md | grep -m1 '^| Base' | grep -o '[0-9a-f]\{40\}')"
echo "paths it changes from $REV1 outside a6-3b-corrections-review/: $(git diff --name-only $REV1 $REV | grep -vc "^$RD/")"
echo "tracked files: $(git ls-tree -r --name-only $REV $RD | wc -l); tree $(git rev-parse $REV:$RD)"
D=$(mktemp -d); git archive $REV $RD | tar -x -C $D
( cd $D/$RD && echo "checksums: $(sha256sum -c SHA256SUMS 2>/dev/null | grep -c ': OK$')/$(grep -c . SHA256SUMS) OK from a clean extract; failures: $(sha256sum -c SHA256SUMS 2>/dev/null | grep -vc ': OK$')"
  echo "files not listed in SHA256SUMS: $(find . -type f ! -name SHA256SUMS | sed 's|^\./||' | sort | comm -23 - <(awk '{print $2}' SHA256SUMS | sed 's|^\*||;s|^\./||' | sort) | tr '\n' ' ')" ); rm -rf $D
echo "present at the accepted head: $(git ls-tree -r --name-only $H $RD | wc -l) entries"
echo "== the first review (756311c) =="
echo "at the accepted head: $(git rev-parse $H:docs/repositioning/d1-publication/a6-3b-review); at 756311c: $(git rev-parse $REV1:docs/repositioning/d1-publication/a6-3b-review); files $(git ls-tree -r --name-only $H docs/repositioning/d1-publication/a6-3b-review | wc -l)"
echo "== code after the last code/test commit =="
echo "$LASTCODE..accepted head, paths outside docs/: $(git diff --name-only $LASTCODE $H | grep -vc '^docs/')"
echo "6c9f2fe..accepted head, paths outside docs/:"; git diff --name-only 6c9f2fe7a9ef3bcce8a268b22b5740a54fda3852 $H | grep -v '^docs/' | sed 's/^/  /'
echo "== preserved records (A6.3a closure $CLOSE = accepted head) =="
F=docs/repositioning/d1-publication/functional
for p in $F/A6.3-ARCHITECTURE.md $F/a6-3-architecture-evidence $F/a6-2-evidence $F/A6.2.md $F/A6.3a.md $F/a6-3a-evidence docs/repositioning/d1-publication/v6/ACCEPTANCE.md; do
  a=$(git rev-parse $CLOSE:$p); b=$(git rev-parse $H:$p); [ "$a" = "$b" ] && echo "  same $b $p" || echo "  DIFFERENT $p"
done
echo "  paths under docs/ changed since $CLOSE outside a6-3b-evidence/ and a6-3b-review/:"; git diff --name-only $CLOSE $H -- docs | grep -v 'a6-3b-evidence/' | grep -v 'a6-3b-review/' | sed 's/^/    /'
n=0; d=0
for dir in $(git ls-tree -d --name-only $CLOSE docs/repositioning/d1-publication/ | grep -- '-review$'); do
  n=$((n+1)); [ "$(git rev-parse $CLOSE:$dir)" = "$(git rev-parse $H:$dir)" ] || { d=$((d+1)); echo "  CHANGED $dir"; }
done
echo "  review directories at $CLOSE: $n, changed at the accepted head: $d"
echo "  review directories at the accepted head: $(git ls-tree -d --name-only $H docs/repositioning/d1-publication/ | grep -c -- '-review$') (adds a6-3b-review)"
echo "== CI on the branch =="
gh api "$R/actions/runs?branch=claude/eloquent-einstein-lctngn&per_page=100" --jq '.workflow_runs[] | select(.name=="ci") | "\(.id) \(.head_sha[0:7]) attempt \(.run_attempt) \(.status) \(.conclusion) \(.event) \(.created_at)"' | sort -k7
echo "check-runs on the accepted head:"
gh api "$R/commits/$H/check-runs?per_page=100" --jq '.check_runs[] | "  \(.name): \(.status) \(.conclusion)"'
