#!/usr/bin/env bash
# Inspector Interaction Safety's closure (adapted from interaction readiness's closure tools/premerge.sh): pre-merge checks (read-only: git, GET requests to the GitHub REST API).
set -u
cd /home/user/dspack-studio
R=repos/aestheticfunction/dspack-studio
H=2ad50c5b02abbf808ce644b6177c887cfb2e3c7e
REV=8c66e5b3809a1a0312473851d40c0908f010a980
REV1=5b393a076eebb25078845c48dc055d79bf16b488
BASE=a7094c0eb4ffc991405323888fcb8ed7720509d0
CLOSE=76876aaf712f20c0d14b725784ea92f414f8fc7e   # interaction readiness's closure (the closure-record reference)
LASTCODE=$(git rev-parse 41b3a5f3)               # last commit touching anything outside docs/
BR=claude/friendly-volta-7nuhht
RVB=claude/zen-dirac-pow8n9
P=docs/repositioning/d1-publication
RD=$P/inspector-safety-revisions-review
RD1=$P/inspector-safety-review
F=$P/functional
date -u +"checked (UTC): %Y-%m-%dT%H:%M:%SZ"
git fetch -q origin main $BR $RVB; git fetch -q origin "+refs/heads/$RVB:refs/remotes/origin/$RVB"
echo "== PR =="
gh api $R/pulls/200 --jq '"#\(.number) state \(.state) draft \(.draft) merged \(.merged) head \(.head.sha) (\(.head.ref)) base \(.base.ref) \(.base.sha) mergeable \(.mergeable) mergeable_state \(.mergeable_state) commits \(.commits)"'
echo "reviews: $(gh api "$R/pulls/200/reviews?per_page=100" --jq length); review comments: $(gh api "$R/pulls/200/comments?per_page=100" --jq length); issue comments: $(gh api "$R/issues/200/comments?per_page=100" --jq length)"
echo "issue comment authors: $(gh api "$R/issues/200/comments?per_page=100" --jq '[.[].user.login] | unique | join(", ")')"
echo "== main and branches =="
echo "main, by the API: $(gh api $R/branches/main --jq .commit.sha)"
echo "$BR, by the API: $(gh api $R/branches/$BR --jq .commit.sha)"
echo "$RVB (the reviews), by the API: $(gh api $R/branches/$RVB --jq .commit.sha)"
for a in $BASE $CLOSE 5d15c3f 6a3ac10 8124f74 $LASTCODE; do
  git merge-base --is-ancestor $a $H && echo "${a:0:7} is an ancestor of the accepted head" || echo "${a:0:7} NOT an ancestor"
done
echo "merge base of main and the accepted head: $(git merge-base $BASE $H)"
echo "commits on the accepted head not on main: $(git rev-list --count $BASE..$H)"
echo "accepted head's tree: $(git rev-parse $H^{tree}); a merge into main would give: $(git merge-tree --write-tree $BASE $H)"
echo "== the final independent review =="
echo "$REV parents: $(git log -1 --format=%P $REV)"
echo "subject: $(git log -1 --format='%s; author date %aI' $REV)"
D=$(mktemp -d); git archive $REV $RD $RD1 | tar -x -C $D
echo "verdict line: $(grep -m1 -E '^\*\*ACCEPT\.\*\*' $D/$RD/REVIEW.md)"
echo "exact head named in REVIEW.md: $(grep -om1 $H $D/$RD/REVIEW.md)"
echo "base named in REVIEW.md: $(grep -om1 $BASE $D/$RD/REVIEW.md)"
echo "paths it changes from its parent outside its directory: $(git diff --name-only $REV1 $REV | grep -vc "^$RD/")"
echo "tracked files: $(git ls-tree -r --name-only $REV $RD | wc -l); tree $(git rev-parse $REV:$RD)"
for d in $RD $RD1; do ( cd $D/$d && echo "$(basename $d): checksums $(sha256sum -c SHA256SUMS 2>/dev/null | grep -c ': OK$')/$(grep -c . SHA256SUMS) OK from a clean extract; failures: $(sha256sum -c SHA256SUMS 2>/dev/null | grep -vc ': OK$'); files not listed: $(find . -type f ! -name SHA256SUMS | sed 's|^\./||' | sort | comm -23 - <(sed -E 's/^[0-9a-f]+ [ *]//;s|^\./||' SHA256SUMS | sort) | tr '\n' ' ')" ); done; rm -rf $D
echo "present at the accepted head: $(git ls-tree -r --name-only $H $RD | wc -l) entries"
echo "== the first review, preserved at the accepted head =="
echo "$RD1: tree at 5b393a0 $(git rev-parse $REV1:$RD1), at the accepted head $(git rev-parse $H:$RD1), at the final review $(git rev-parse $REV:$RD1)"
echo "== code after the last code/test commit =="
echo "${LASTCODE:0:7}..accepted head, paths outside docs/: $(git diff --name-only $LASTCODE $H | grep -vc '^docs/')"
echo "$BASE..accepted head, paths outside docs/:"; git diff --stat $BASE $H -- . ':!docs' | sed 's/^/  /'
echo "== preserved records (interaction readiness's closure ${CLOSE:0:7} against the accepted head) =="
for p in $(git ls-tree --name-only $CLOSE $F/ | grep -vE '/(A6-DECISIONS|ROADMAP)\.md$') $P/v6/ACCEPTANCE.md; do
  a=$(git rev-parse $CLOSE:$p); b=$(git rev-parse $H:$p); [ "$a" = "$b" ] && echo "  same $b $p" || echo "  DIFFERENT $p"
done
for p in $F/A6-DECISIONS.md $F/ROADMAP.md; do
  ns=$(git diff --numstat $CLOSE $H -- $p); del=$(echo "$ns" | awk '{print $2}')
  [ "$del" = "0" ] && echo "  $p: changed by addition only ($(echo "$ns" | awk '{print "+"$1" -"$2}'))" || echo "  $p: NOT by addition only: $ns"
done
echo "  paths under docs/ changed since ${CLOSE:0:7} outside the increment's evidence and the review:"; git diff --name-only $CLOSE $H -- docs | grep -vE "/inspector-safety(-[a-z]+)?-evidence/|^$RD1/" | sed 's/^/    /'
n=0; d=0
for dir in $(git ls-tree -d --name-only $CLOSE $P/ | grep -- '-review$'); do
  n=$((n+1)); [ "$(git rev-parse $CLOSE:$dir)" = "$(git rev-parse $H:$dir)" ] || { d=$((d+1)); echo "  CHANGED $dir"; }
done
echo "  review directories at ${CLOSE:0:7}: $n, changed at the accepted head: $d"
echo "== CI on the pull request =="
gh api "$R/actions/runs?branch=$BR&per_page=100" --jq '.workflow_runs[] | "\(.id) \(.name) \(.head_sha[0:7]) attempt \(.run_attempt) \(.status) \(.conclusion) \(.event) \(.created_at)"'
echo "check-runs on the accepted head:"
gh api "$R/commits/$H/check-runs?per_page=100" --jq '.check_runs[] | "  \(.name): \(.status) \(.conclusion)"'
