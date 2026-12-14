#!/bin/bash
cd /home/user/dspack-studio
git fetch -q origin claude/zealous-newton-5ctvpm main claude/zealous-cori-db01w0
R=aestheticfunction/dspack-studio
date -u
gh api repos/$R/pulls/191 --jq '"PR #191: state=\(.state) draft=\(.draft) merged=\(.merged) head=\(.head.sha) head_ref=\(.head.ref) base=\(.base.sha) base_ref=\(.base.ref) mergeable_state=\(.mergeable_state)"'
for b in claude/zealous-newton-5ctvpm main claude/zealous-cori-db01w0; do echo "remote $b: $(git ls-remote origin refs/heads/$b | cut -f1)"; done
for c in 4c1f2d9 f89ab9e 2fcc96d 1339869 af7e781 7461c16; do echo "$c resolves to $(git rev-parse $c)"; done
echo "Commits f89ab9e..4c1f2d9:"; git log --format='  %H %s' f89ab9e..4c1f2d9
echo "f89ab9e ancestor of 4c1f2d9: $(git merge-base --is-ancestor f89ab9e 4c1f2d9 && echo yes || echo no)"
echo "merge-base(main, 4c1f2d9): $(git merge-base $(git ls-remote origin refs/heads/main | cut -f1) 4c1f2d9)"
gh api repos/$R/actions/runs/49403288757 --jq '"CI run 49403288757: head_sha=\(.head_sha) branch=\(.head_branch) event=\(.event) \(.status)/\(.conclusion) attempt=\(.run_attempt)"'
gh api repos/$R/actions/runs/49403288757/jobs --jq '.jobs[] | "  job \(.id) \(.name): \(.conclusion)"'
echo "Runs for the head:"; gh api "repos/$R/actions/runs?head_sha=4c1f2d9541c63a98a0b780dd565058ab17ab14d8" --jq '.workflow_runs[] | "  run \(.id) \(.name) \(.event) attempt=\(.run_attempt) \(.status)/\(.conclusion)"'
echo "Toolchain declared at 4c1f2d9:"; git grep -nE '"@aestheticfunction/dspack-(emit|gen)"' 4c1f2d9 -- 'apps/*/package.json' 'packages/*/package.json' | sed 's/^4c1f2d9:/  /'
echo "Resolved in the lockfile:"; git show 4c1f2d9:pnpm-lock.yaml | grep -E "^  '?@aestheticfunction/dspack-(emit|gen)@" | sort -u | sed 's/^/  /'
echo "lockfile diff caae8de..4c1f2d9: $(git diff caae8de 4c1f2d9 -- pnpm-lock.yaml | wc -l) lines; packages/: $(git diff caae8de 4c1f2d9 -- packages | wc -l) lines"
