#!/usr/bin/env bash
# A6.3a closure: pre-merge checks (read-only: git, GET requests to the GitHub REST API).
set -u
cd /home/user/dspack-studio
R=repos/aestheticfunction/dspack-studio
H=217464fbe490de75ed7ab6cfd1558a935cb74cf7
REV=3637a973d220a2ff79a124b110dadf13c613b97c
date -u +"checked (UTC): %Y-%m-%dT%H:%M:%SZ"
git fetch origin --quiet
echo "== PR =="
gh api $R/pulls/195 --jq '"#\(.number) state \(.state) draft \(.draft) head \(.head.sha) (\(.head.ref)) base \(.base.ref) \(.base.sha) mergeable \(.mergeable) mergeable_state \(.mergeable_state) commits \(.commits)"'
echo "reviews: $(gh api "$R/pulls/195/reviews?per_page=100" --jq length); review comments: $(gh api "$R/pulls/195/comments?per_page=100" --jq length); issue comments: $(gh api "$R/issues/195/comments?per_page=100" --jq length)"
echo "review threads: $(gh api $R/pulls/195/ccr/review_threads 2>&1 | head -c 300)"
echo "== main and branches =="
echo "origin/main: $(git rev-parse origin/main)"
echo "origin/claude/loving-albattani-nqim54: $(git rev-parse origin/claude/loving-albattani-nqim54)"
echo "origin/claude/zen-brahmagupta-vy01ax: $(git rev-parse origin/claude/zen-brahmagupta-vy01ax)"
echo "origin/claude/charming-fermi-mf1g80: $(git rev-parse origin/claude/charming-fermi-mf1g80)"
echo "origin/claude/zen-cerf-guson4: $(git rev-parse origin/claude/zen-cerf-guson4)"
for a in fbe5a5ec873183c512ba8c423c8b03e8059b4cda 64587c753c14517580e3478bdc2bdd8a2da043a1 c12c789a02474a1e30b0803867c7ad157539a92b a3acba2a198e7d024b8b24191a48e07264245e15 5575b610838c2424a55b692bc88ecdd2a6a4226c; do
  git merge-base --is-ancestor $a $H && echo "${a:0:7} is an ancestor of the accepted head" || echo "${a:0:7} NOT an ancestor"
done
echo "merge base of main and the accepted head: $(git merge-base origin/main $H)"
echo "== the final review =="
echo "$REV parents: $(git rev-parse $REV^@ | tr '\n' ' ')"
git log -1 --format='subject: %s' $REV
echo "verdict line: $(git show $REV:docs/repositioning/d1-publication/a6-3a-corrections-review/REVIEW.md | grep -m1 -A2 '^## Verdict' | tail -1)"
echo "reviewed commit named in REVIEW.md: $(git show $REV:docs/repositioning/d1-publication/a6-3a-corrections-review/REVIEW.md | grep -m1 -o 'Reviewed commit\*\* | \*\*`[0-9a-f]*' | grep -o '[0-9a-f]\{40\}')"
echo "paths it changes from fbe5a5e outside a6-3a-corrections-review/: $(git diff --name-only fbe5a5ec $REV | grep -vc '^docs/repositioning/d1-publication/a6-3a-corrections-review/')"
echo "tracked files: $(git ls-tree -r --name-only $REV docs/repositioning/d1-publication/a6-3a-corrections-review | wc -l); tree $(git rev-parse $REV:docs/repositioning/d1-publication/a6-3a-corrections-review)"
D=$(mktemp -d); git archive $REV docs/repositioning/d1-publication/a6-3a-corrections-review | tar -x -C $D
( cd $D/docs/repositioning/d1-publication/a6-3a-corrections-review && echo "checksums: $(sha256sum -c SHA256SUMS 2>/dev/null | grep -c ': OK$')/$(grep -c . SHA256SUMS) OK from a clean extract" ); rm -rf $D
echo "present at the accepted head: $(git ls-tree -r --name-only $H docs/repositioning/d1-publication/a6-3a-corrections-review | wc -l) entries"
echo "== the original review (7b080a2) =="
echo "at the accepted head: $(git rev-parse $H:docs/repositioning/d1-publication/a6-3a-review); at 7b080a2: $(git rev-parse 7b080a284d01dc01ef00dfd345e9cb133afa0cd6:docs/repositioning/d1-publication/a6-3a-review); files $(git ls-tree -r --name-only $H docs/repositioning/d1-publication/a6-3a-review | wc -l)"
echo "== code after the last code/test commit =="
echo "5575b61..accepted head, paths outside docs/: $(git diff --name-only 5575b610838c2424a55b692bc88ecdd2a6a4226c $H | grep -vc '^docs/')"
echo "== preserved records (64587c7 = accepted head) =="
for p in docs/repositioning/d1-publication/functional/A6.3-ARCHITECTURE.md docs/repositioning/d1-publication/functional/a6-3-architecture-evidence docs/repositioning/d1-publication/functional/a6-2-evidence docs/repositioning/d1-publication/functional/A6.2.md; do
  a=$(git rev-parse 64587c753c14517580e3478bdc2bdd8a2da043a1:$p); b=$(git rev-parse $H:$p); [ "$a" = "$b" ] && echo "  same $b $p" || echo "  DIFFERENT $p"
done
echo "  architecture evidence: $(git ls-tree -r --name-only $H docs/repositioning/d1-publication/functional/a6-3-architecture-evidence | wc -l) tracked files"
n=0; d=0
for dir in $(git ls-tree -d --name-only 64587c753c14517580e3478bdc2bdd8a2da043a1 docs/repositioning/d1-publication/ | grep -- '-review$'); do
  n=$((n+1)); [ "$(git rev-parse 64587c753c14517580e3478bdc2bdd8a2da043a1:$dir)" = "$(git rev-parse $H:$dir)" ] || { d=$((d+1)); echo "  CHANGED $dir"; }
done
echo "  review directories at 64587c7: $n, changed at the accepted head: $d"
echo "  review directories at the accepted head: $(git ls-tree -d --name-only $H docs/repositioning/d1-publication/ | grep -c -- '-review$')"
echo "== CI on the branch =="
gh api "$R/actions/runs?branch=claude/loving-albattani-nqim54&per_page=100" --jq '.workflow_runs[] | select(.name=="ci") | "\(.id) \(.head_sha[0:7]) attempt \(.run_attempt) \(.status) \(.conclusion) \(.event) \(.created_at)"' | sort -k6 | tail -14
echo "check-runs on the accepted head:"
gh api "$R/commits/$H/check-runs?per_page=100" --jq '.check_runs[] | "  \(.name): \(.status) \(.conclusion)"'
