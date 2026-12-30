#!/usr/bin/env bash
# A7 hosted readiness, closure: pre-merge checks (read-only: git, GET requests to the GitHub REST API). Adapted from the readiness corrections' closure.
set -u; cd /home/user/dspack-studio
R=repos/aestheticfunction/dspack-studio; PR=207
H=fd2e5dc798987322b10d8248927ae68ad9889940; BASE=92c73fa24ad71c8b0edda37e137b8698c1d3bcd3; TESTED=4080684ecbafd7ffb54b3f55bd88e4d3aaf19419; REV=72f8ab26bd82a0d91e9190c06f5610c2bdbe4deb
BR=claude/charming-euler-ccsvyi; RVB=claude/eloquent-hypatia-5eipu9; P=docs/repositioning/d1-publication; RD=$P/a7-hosted-readiness-review
date -u +"checked (UTC): %Y-%m-%dT%H:%M:%SZ"; git fetch -q origin main $BR $RVB
echo "== PR =="
gh api $R/pulls/$PR --jq '"#\(.number) state \(.state) draft \(.draft) merged \(.merged) head \(.head.sha) (\(.head.ref)) base \(.base.ref) \(.base.sha) mergeable \(.mergeable) mergeable_state \(.mergeable_state) commits \(.commits); test merge \(.merge_commit_sha)"'
echo "reviews: $(gh api "$R/pulls/$PR/reviews?per_page=100" --jq length); review comments: $(gh api "$R/pulls/$PR/comments?per_page=100" --jq length); issue comment authors: $(gh api "$R/issues/$PR/comments?per_page=100" --jq '[.[].user.login] | unique | join(", ")')"
echo "== main and branches, by the API =="
for b in main $BR $RVB; do echo "$b: $(gh api $R/branches/$b --jq .commit.sha)"; done
echo "merge base: $(git merge-base $BASE $H); commits not on main: $(git rev-list --count $BASE..$H)"
echo "accepted head's tree: $(git rev-parse $H^{tree}); a merge into main would give: $(git merge-tree --write-tree $BASE $H)"
echo "tested merge $(gh api $R/git/commits/$TESTED --jq '"\(.sha) tree \(.tree.sha) parents \([.parents[].sha] | join(" "))"')"
echo "== the independent review =="
echo "$REV parents: $(git log -1 --format=%P $REV); subject: $(git log -1 --format='%s; author date %aI' $REV)"
D=$(mktemp -d); git archive $REV $RD | tar -x -C $D
echo "verdict line: $(grep -m1 -E '^\*\*Disposition: ACCEPT\*\*' $D/$RD/REVIEW.md); names head $(grep -om1 $H $D/$RD/REVIEW.md), base $(grep -om1 $BASE $D/$RD/REVIEW.md), tested merge $(grep -om1 $TESTED $D/$RD/REVIEW.md), run $(grep -om1 52601665076 $D/$RD/REVIEW.md | head -1)"
echo "paths its branch changes from main outside its directory: $(git diff --name-only $BASE $REV | grep -vc "^$RD/")"
echo "tracked files: $(git ls-tree -r --name-only $REV $RD | wc -l); tree $(git rev-parse $REV:$RD)"
( cd $D/$RD && echo "checksums $(sha256sum -c SHA256SUMS 2>/dev/null | grep -c ': OK$')/$(grep -c . SHA256SUMS) OK from a clean extract; files not listed: [$(find . -type f ! -name SHA256SUMS | sed 's|^\./||' | sort | comm -23 - <(sed -E 's/^[0-9a-f]+ [ *]//;s|^\./||' SHA256SUMS | sort) | tr '\n' ' ')]" )
echo "present at the accepted head: $(git ls-tree -r --name-only $H $RD | wc -l) entries"
echo "== CI on the pull request =="
for x in "52419476652 1" "52505885283 1" "52505885283 2" "52601665076 1"; do set -- $x; gh api $R/actions/runs/$1/attempts/$2 --jq '"\(.id) attempt \(.run_attempt) \(.head_sha[0:8]) \(.event) \(.status) \(.conclusion) \(.run_started_at) to \(.updated_at)"'; gh api $R/actions/runs/$1/attempts/$2/jobs --jq '.jobs[] | "    \(.id) \(.name) \(.conclusion)"'; done
gh api "$R/commits/$H/check-runs?per_page=100" --jq '.check_runs[] | "  \(.name): \(.status) \(.conclusion)"'
echo "the review's job logs against the archive kept by this session: $(for p in "162151451797 run-52419476652-attempt-1/test-job.log" "162439276401 run-52505885283-attempt-1/job-test.log" "162551287309 run-52505885283-attempt-2/job-test.log" "162768861974 run-52601665076-attempt-1/log-test.txt"; do set -- $p; f=$(find $D/$RD/ci/logs -name "*$1*"); cmp -s $f /tmp/claude-0/s/476556512240/scratchpad/pr207-preserved/$2 && echo -n "$1 same; " || echo -n "$1 DIFFERENT; "; done)"
rm -rf "$D"
echo "== GitHub deployment side =="
gh api "$R/actions/workflows?per_page=100" --jq '.workflows[] | "  \(.name) \(.path) \(.state)"'
gh api "$R/environments" --jq '"environments: \([.environments[]?.name])"' 2>&1 | head -1
