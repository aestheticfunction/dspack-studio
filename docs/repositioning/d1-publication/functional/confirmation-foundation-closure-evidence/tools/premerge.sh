#!/usr/bin/env bash
# CSA-1's closure (adapted from PJS-1's closure tools/premerge.sh): pre-merge checks (read-only: git, GET requests to the GitHub REST API).
set -u
cd /home/user/dspack-studio
R=repos/aestheticfunction/dspack-studio; PR=203
H=a583fe58e6f2284148fd48f60a5685c3740e0cc3
REV=cbcd18446bbc7001539849658b3dbd321af8ee56
BASE=73948438710dce589c1d00f275f2b4b67181beb1
CLOSE=$(git rev-parse 63885617)       # PJS-1's closure, the records CSA-1 started on
LASTAPP=$(git rev-parse 626d6a57); LASTCODE=$LASTAPP
BR=claude/beautiful-cray-yd4ikn; RVB=claude/great-archimedes-vj080x
P=docs/repositioning/d1-publication; RD=$P/confirmation-foundation-rereview; F=$P/functional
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
echo "verdict line: $(grep -m1 -E '^\*\*Verdict: ACCEPT\.\*\*' $D/$RD/REREVIEW.md); names head $(grep -om1 $H $D/$RD/REREVIEW.md) and base $(grep -om1 73948438 $D/$RD/REREVIEW.md)"
echo "paths it changes from its parent outside its directory: $(git diff --name-only $REV^ $REV | grep -vc "^$RD/")"
echo "tracked files: $(git ls-tree -r --name-only $REV $RD | wc -l); tree $(git rev-parse $REV:$RD)"
( cd $D/$RD && echo "checksums $(sha256sum -c SHA256SUMS 2>/dev/null | grep -c ': OK$')/$(grep -c . SHA256SUMS) OK from a clean extract; files not listed: [$(find . -type f ! -name SHA256SUMS | sed 's|^\./||' | sort | comm -23 - <(sed -E 's/^[0-9a-f]+ [ *]//;s|^\./||' SHA256SUMS | sort) | tr '\n' ' ')]" ); rm -rf $D
echo "present at the accepted head: $(git ls-tree -r --name-only $H $RD | wc -l) entries"
echo "== unreviewed changes =="
echo "${LASTCODE:0:7}..accepted head, paths outside docs/: $(git diff --name-only $LASTCODE $H | grep -vc '^docs/')"
echo "$BASE..accepted head, paths outside docs/:"; git diff --stat $BASE $H -- . ':!docs' | sed 's/^/  /'
echo "== records (${CLOSE:0:7} against the accepted head), under docs/ outside CSA-1's evidence =="
git diff --numstat $CLOSE $H -- docs | grep -vE "/confirmation-(foundation|correction|synchronization|remediation)-evidence/" | sed 's/^/  /'
n=0; d=0; for dir in $(git ls-tree -d --name-only $CLOSE $P/ | grep -- '-review$'); do n=$((n+1)); [ "$(git rev-parse $CLOSE:$dir)" = "$(git rev-parse $H:$dir)" ] || { d=$((d+1)); echo "  CHANGED $dir"; }; done
echo "  review directories: $n, changed: $d"
echo "== CI on the pull request =="
gh api "$R/actions/runs?branch=$BR&per_page=100" --jq '.workflow_runs[] | "\(.id) \(.name) \(.head_sha[0:7]) attempt \(.run_attempt) \(.status) \(.conclusion) \(.event) \(.created_at)"'
gh api "$R/commits/$H/check-runs?per_page=100" --jq '.check_runs[] | "  \(.name): \(.status) \(.conclusion)"'
