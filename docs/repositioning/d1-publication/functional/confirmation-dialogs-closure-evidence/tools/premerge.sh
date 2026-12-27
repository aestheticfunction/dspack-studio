#!/usr/bin/env bash
# CSA-2's closure (adapted from CSA-1's closure tools/premerge.sh): pre-merge checks (read-only: git, GET requests to the GitHub REST API).
set -u
cd /home/user/dspack-studio
R=repos/aestheticfunction/dspack-studio; PR=204
H=35803639bb6933a828e954b85a2aa9cf223698c9
REV=a21c5813681e780397e45c343ff9358dde6f0ff3
BASE=d1a0f92ddb869b528ee083353fb734120652adff
TESTED=bca3b19957de389f9380b9359513d6bab82951c2
FAILED=7416517733952d2fc3a3703cae2c2225c250e06b
CLOSE=$(git rev-parse 6722ec15)       # CSA-1's closure, the records CSA-2 started on
LASTAPP=$(git rev-parse 1bd33c97)
BR=claude/focused-cori-vf099u; RVB=claude/beautiful-clarke-jn42c9
P=docs/repositioning/d1-publication; RD=$P/confirmation-dialogs-review
date -u +"checked (UTC): %Y-%m-%dT%H:%M:%SZ"
git fetch -q origin main $BR $RVB
echo "== PR =="
gh api $R/pulls/$PR --jq '"#\(.number) state \(.state) draft \(.draft) merged \(.merged) head \(.head.sha) (\(.head.ref)) base \(.base.ref) \(.base.sha) mergeable \(.mergeable) mergeable_state \(.mergeable_state) commits \(.commits); test merge \(.merge_commit_sha)"'
echo "reviews: $(gh api "$R/pulls/$PR/reviews?per_page=100" --jq length); review comments: $(gh api "$R/pulls/$PR/comments?per_page=100" --jq length); issue comment authors: $(gh api "$R/issues/$PR/comments?per_page=100" --jq '[.[].user.login] | unique | join(", ")')"
echo "== main and branches, by the API =="
for b in main $BR $RVB; do echo "$b: $(gh api $R/branches/$b --jq .commit.sha)"; done
for a in $BASE $CLOSE $LASTAPP $FAILED; do git merge-base --is-ancestor $a $H && echo "${a:0:8} is an ancestor of the accepted head" || echo "${a:0:8} NOT an ancestor"; done
echo "merge base: $(git merge-base $BASE $H); commits not on main: $(git rev-list --count $BASE..$H)"
echo "accepted head's tree: $(git rev-parse $H^{tree}); a merge into main would give: $(git merge-tree --write-tree $BASE $H)"
echo "tested merge $(gh api $R/git/commits/$TESTED --jq '"\(.sha) tree \(.tree.sha) parents \([.parents[].sha] | join(" "))"')"
echo "== the independent review =="
echo "$REV parents: $(git log -1 --format=%P $REV); subject: $(git log -1 --format='%s; author date %aI' $REV)"
D=$(mktemp -d); git archive $REV $RD | tar -x -C $D
echo "verdict line: $(grep -m1 -E '^\*\*Verdict: ACCEPT\*\*' $D/$RD/REVIEW.md | cut -c1-24); names head $(grep -om1 $H $D/$RD/REVIEW.md), base $(grep -om1 $BASE $D/$RD/REVIEW.md), tested merge $(grep -om1 bca3b199 $D/$RD/REVIEW.md), tree $(grep -om1 1519e43d $D/$RD/REVIEW.md)"
echo "paths its branch changes from main outside its directory: $(git diff --name-only $BASE $REV | grep -vc "^$RD/")"
echo "tracked files: $(git ls-tree -r --name-only $REV $RD | wc -l); tree $(git rev-parse $REV:$RD)"
( cd $D/$RD && echo "checksums $(sha256sum -c SHA256SUMS 2>/dev/null | grep -c ': OK$')/$(grep -c . SHA256SUMS) OK from a clean extract; files not listed: [$(find . -type f ! -name SHA256SUMS | sed 's|^\./||' | sort | comm -23 - <(sed -E 's/^[0-9a-f]+ [ *]//;s|^\./||' SHA256SUMS | sort) | tr '\n' ' ')]" ); rm -rf $D
echo "present at the accepted head: $(git ls-tree -r --name-only $H $RD | wc -l) entries"
echo "== what changed =="
echo "between the failed head ${FAILED:0:8} and the accepted head: $(git diff --name-only $FAILED $H | tr '\n' ' ')"
for d in apps packages .github docs; do echo "  $d: $(git rev-parse $FAILED:$d) and $(git rev-parse $H:$d)"; done
echo "after the last application change ${LASTAPP:0:8}, paths outside docs/: $(git diff --name-only $LASTAPP $H -- . ':!docs' | tr '\n' ' ')"
echo "main..accepted head, paths outside docs/:"; git diff --stat $BASE $H -- . ':!docs' | sed 's/^/  /'
n=0; d=0; for dir in $(git ls-tree -d --name-only $CLOSE $P/ | grep -E -- '-(re)?review$'); do n=$((n+1)); [ "$(git rev-parse $CLOSE:$dir)" = "$(git rev-parse $H:$dir)" ] || { d=$((d+1)); echo "  CHANGED $dir"; }; done
echo "review directories: $n, changed: $d"
echo "== CI on the pull request =="
gh api "$R/actions/runs?branch=$BR&per_page=100" --jq '.workflow_runs[] | "\(.id) \(.name) \(.head_sha[0:8]) attempt \(.run_attempt) \(.status) \(.conclusion) \(.event) \(.created_at)"'
gh api "$R/commits/$H/check-runs?per_page=100" --jq '.check_runs[] | "  \(.name): \(.status) \(.conclusion)"'
