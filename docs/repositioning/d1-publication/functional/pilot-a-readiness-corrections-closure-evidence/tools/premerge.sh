#!/usr/bin/env bash
# The Pilot A readiness corrections' closure (adapted from CSA-3's closure tools/premerge.sh): pre-merge checks (read-only: git, GET requests to the GitHub REST API).
set -u
cd /home/user/dspack-studio
R=repos/aestheticfunction/dspack-studio; PR=206
H=50241c054f9b3752d9bcbfc434ee2ade2aa553f3
REV=12c5ca9e86edb22a66b19d895e5abb695c376451
BASE=e6f30935deb5c6f1ae29f87bdfb0a55168fcc1dd
TESTED=3cf6cfd83c70765bba91bce23322494dc40b567b
CLOSE=$(git rev-parse c5d08d8e)       # the readiness assessment, the records this increment started on
LASTAPP=$(git rev-parse 8ccb4eb5)
BR=claude/dazzling-babbage-43gylp; RVB=claude/brave-galileo-lb8ucg
P=docs/repositioning/d1-publication; RD=$P/pilot-a-readiness-corrections-review
date -u +"checked (UTC): %Y-%m-%dT%H:%M:%SZ"
git fetch -q origin main $BR $RVB
echo "== PR =="
gh api $R/pulls/$PR --jq '"#\(.number) state \(.state) draft \(.draft) merged \(.merged) head \(.head.sha) (\(.head.ref)) base \(.base.ref) \(.base.sha) mergeable \(.mergeable) mergeable_state \(.mergeable_state) commits \(.commits); test merge \(.merge_commit_sha)"'
echo "reviews: $(gh api "$R/pulls/$PR/reviews?per_page=100" --jq length); review comments: $(gh api "$R/pulls/$PR/comments?per_page=100" --jq length); issue comment authors: $(gh api "$R/issues/$PR/comments?per_page=100" --jq '[.[].user.login] | unique | join(", ")')"
echo "== main and branches, by the API =="
for b in main $BR $RVB; do echo "$b: $(gh api $R/branches/$b --jq .commit.sha)"; done
for a in $BASE $CLOSE $LASTAPP; do git merge-base --is-ancestor $a $H && echo "${a:0:8} is an ancestor of the accepted head" || echo "${a:0:8} NOT an ancestor"; done
echo "merge base: $(git merge-base $BASE $H); commits not on main: $(git rev-list --count $BASE..$H)"
echo "accepted head's tree: $(git rev-parse $H^{tree}); a merge into main would give: $(git merge-tree --write-tree $BASE $H)"
echo "tested merge $(gh api $R/git/commits/$TESTED --jq '"\(.sha) tree \(.tree.sha) parents \([.parents[].sha] | join(" "))"')"
echo "== the independent review =="
echo "$REV parents: $(git log -1 --format=%P $REV); subject: $(git log -1 --format='%s; author date %aI' $REV)"
D=$(mktemp -d); git archive $REV $RD | tar -x -C $D
echo "verdict line: $(grep -m1 -E '^\*\*Disposition: ACCEPT\.\*\*$' $D/$RD/REVIEW.md); names head $(grep -om1 $H $D/$RD/REVIEW.md), base $(grep -om1 $BASE $D/$RD/REVIEW.md), tested merge $(grep -om1 3cf6cfd8 $D/$RD/REVIEW.md), tree $(grep -om1 1eb2e78e $D/$RD/REVIEW.md)"
echo "paths its branch changes from main outside its directory: $(git diff --name-only $BASE $REV | grep -vc "^$RD/")"
echo "tracked files: $(git ls-tree -r --name-only $REV $RD | wc -l); tree $(git rev-parse $REV:$RD)"
( cd $D/$RD && echo "checksums $(sha256sum -c SHA256SUMS 2>/dev/null | grep -c ': OK$')/$(grep -c . SHA256SUMS) OK from a clean extract; files not listed: [$(find . -type f ! -name SHA256SUMS | sed 's|^\./||' | sort | comm -23 - <(sed -E 's/^[0-9a-f]+ [ *]//;s|^\./||' SHA256SUMS | sort) | tr '\n' ' ')]" ); rm -rf $D
echo "present at the accepted head: $(git ls-tree -r --name-only $H $RD | wc -l) entries"
echo "== what changed =="
echo "after the last application change ${LASTAPP:0:8}, paths outside docs/: $(git diff --name-only $LASTAPP $H -- . ':!docs' | tr '\n' ' ')"
echo "main..accepted head, paths outside docs/:"; git diff --stat $BASE $H -- . ':!docs' | sed 's/^/  /'
n=0; d=0; for dir in $(git ls-tree -d --name-only $CLOSE $P/ | grep -E -- '-(re)?review$'); do n=$((n+1)); [ "$(git rev-parse $CLOSE:$dir)" = "$(git rev-parse $H:$dir)" ] || { d=$((d+1)); echo "  CHANGED $dir"; }; done
echo "review directories: $n, changed: $d"
echo "== CI on the pull request =="
gh api "$R/actions/runs?branch=$BR&per_page=100" --jq '.workflow_runs[] | "\(.id) \(.name) \(.head_sha[0:8]) attempt \(.run_attempt) \(.status) \(.conclusion) \(.event) \(.created_at)"'
gh api "$R/commits/$H/check-runs?per_page=100" --jq '.check_runs[] | "  \(.name): \(.status) \(.conclusion)"'
for a in 1 2; do gh api $R/actions/runs/52216685161/attempts/$a --jq '"  attempt \(.run_attempt): \(.head_sha) \(.status) \(.conclusion)"'; gh api $R/actions/runs/52216685161/attempts/$a/jobs --jq '.jobs[] | "    \(.id) \(.name) \(.conclusion)"'; done
