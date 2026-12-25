#!/usr/bin/env bash
# PJS-1's closure (adapted from Project Deletion Safety's closure tools/premerge.sh): pre-merge checks (read-only: git, GET requests to the GitHub REST API).
set -u
cd /home/user/dspack-studio
R=repos/aestheticfunction/dspack-studio; PR=202
H=82f94527aee3e33c93b717945f9f7325594f479e
REV=e639ab5cc186cbc14eb00e6ef2b83d82c4ac72af
BASE=2cbb1718e8a2eaead6282da9544ed6231d932cda
CLOSE=$(git rev-parse b7f4a6b)       # CSA-0's head, the records PJS-1 started on
LASTAPP=$(git rev-parse 4fb5f06); LASTCODE=$(git rev-parse a455bd30)
BR=claude/friendly-ptolemy-grxcvv; RVB=claude/funny-davinci-7y55ju
P=docs/repositioning/d1-publication; RD=$P/journey-deletion-safety-review; F=$P/functional
date -u +"checked (UTC): %Y-%m-%dT%H:%M:%SZ"
git fetch -q origin main $BR $RVB
echo "== PR =="
gh api $R/pulls/$PR --jq '"#\(.number) state \(.state) draft \(.draft) merged \(.merged) head \(.head.sha) (\(.head.ref)) base \(.base.ref) \(.base.sha) mergeable \(.mergeable) mergeable_state \(.mergeable_state) commits \(.commits)"'
echo "reviews: $(gh api "$R/pulls/$PR/reviews?per_page=100" --jq length); review comments: $(gh api "$R/pulls/$PR/comments?per_page=100" --jq length); issue comment authors: $(gh api "$R/issues/$PR/comments?per_page=100" --jq '[.[].user.login] | unique | join(", ")')"
echo "== main and branches, by the API =="
for b in main $BR $RVB; do echo "$b: $(gh api $R/branches/$b --jq .commit.sha)"; done
for a in $BASE $CLOSE $LASTAPP $LASTCODE; do git merge-base --is-ancestor $a $H && echo "${a:0:7} is an ancestor of the accepted head" || echo "${a:0:7} NOT an ancestor"; done
echo "merge base: $(git merge-base $BASE $H); commits not on main: $(git rev-list --count $BASE..$H)"
echo "accepted head's tree: $(git rev-parse $H^{tree}); a merge into main would give: $(git merge-tree --write-tree $BASE $H)"
echo "== the independent review =="
echo "$REV parents: $(git log -1 --format=%P $REV); subject: $(git log -1 --format='%s; author date %aI' $REV)"
D=$(mktemp -d); git archive $REV $RD | tar -x -C $D
echo "verdict line: $(grep -m1 -E '^\*\*ACCEPT\.\*\*' $D/$RD/REVIEW.md); names head $(grep -om1 $H $D/$RD/REVIEW.md) and base $(grep -om1 $BASE $D/$RD/REVIEW.md)"
echo "paths it changes from its parent outside its directory: $(git diff --name-only $REV^ $REV | grep -vc "^$RD/")"
echo "tracked files: $(git ls-tree -r --name-only $REV $RD | wc -l); tree $(git rev-parse $REV:$RD)"
( cd $D/$RD && echo "checksums $(sha256sum -c SHA256SUMS 2>/dev/null | grep -c ': OK$')/$(grep -c . SHA256SUMS) OK from a clean extract; files not listed: [$(find . -type f ! -name SHA256SUMS | sed 's|^\./||' | sort | comm -23 - <(sed -E 's/^[0-9a-f]+ [ *]//;s|^\./||' SHA256SUMS | sort) | tr '\n' ' ')]" ); rm -rf $D
echo "present at the accepted head: $(git ls-tree -r --name-only $H $RD | wc -l) entries"
echo "== unreviewed changes =="
echo "${LASTCODE:0:7}..accepted head, paths outside docs/: $(git diff --name-only $LASTCODE $H | grep -vc '^docs/')"
echo "$BASE..accepted head, paths outside docs/:"; git diff --stat $BASE $H -- . ':!docs' | sed 's/^/  /'
echo "== records (${CLOSE:0:7} against the accepted head), under docs/ outside PJS-1's evidence =="
git diff --numstat $CLOSE $H -- docs | grep -v "/journey-deletion-safety-evidence/" | sed 's/^/  /'
n=0; d=0; for dir in $(git ls-tree -d --name-only $CLOSE $P/ | grep -- '-review$'); do n=$((n+1)); [ "$(git rev-parse $CLOSE:$dir)" = "$(git rev-parse $H:$dir)" ] || { d=$((d+1)); echo "  CHANGED $dir"; }; done
echo "  review directories: $n, changed: $d"
echo "== CI on the pull request =="
gh api "$R/actions/runs?branch=$BR&per_page=100" --jq '.workflow_runs[] | "\(.id) \(.name) \(.head_sha[0:7]) attempt \(.run_attempt) \(.status) \(.conclusion) \(.event) \(.created_at)"'
gh api "$R/commits/$H/check-runs?per_page=100" --jq '.check_runs[] | "  \(.name): \(.status) \(.conclusion)"'
