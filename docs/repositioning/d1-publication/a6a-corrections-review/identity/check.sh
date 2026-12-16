#!/bin/bash
# A6a, S1: targeted independent acceptance. Identities. Read-only. Run before the review and again before the verdict.
cd /home/user/dspack-studio
git fetch -q origin claude/gallant-archimedes-shjhtg main claude/peaceful-gates-jjh9v8
R=aestheticfunction/dspack-studio
C=88f686e9fb2671806a1230b793448ee8de67fa46
P=3195e62f5a4ccbb76986e812800407579756cca3
M=4e634939c8ece0b92caf88f51d32eb8d93fca369
date -u
gh api repos/$R/pulls/192 --jq '"PR #192: state=\(.state) draft=\(.draft) merged=\(.merged) head=\(.head.sha) head_ref=\(.head.ref) base=\(.base.sha) base_ref=\(.base.ref) commits=\(.commits) changed_files=\(.changed_files)"'
for b in claude/gallant-archimedes-shjhtg main; do echo "remote $b: $(git ls-remote origin refs/heads/$b | cut -f1)"; done
echo "review branch claude/peaceful-gates-jjh9v8 holds e85a527: $(git merge-base --is-ancestor e85a527 origin/claude/peaceful-gates-jjh9v8 && echo yes || echo no); e85a527 parent: $(git rev-parse e85a527^)"
for c in 88f686e 3195e62 e85a527 fdfaaa9 c1285e9 0caeb3b 6749298 8ac7ddd; do echo "$c resolves to $(git rev-parse $c)"; done
echo "Commits previous..revised candidate:"; git log --format='  %H %s' $P..$C
echo "merge-base(main, candidate): $(git merge-base $M $C)"
echo "3195e62 ancestor of 88f686e: $(git merge-base --is-ancestor $P $C && echo yes || echo no)"
echo "Paths changed outside docs/, per commit since 3195e62:"; for c in $(git rev-list --reverse $P..$C); do echo "  $(git rev-parse --short $c): $(git diff --name-only $c^ $c -- . ':!docs' | tr '\n' ' ')"; done
echo "paths changed 0caeb3b..88f686e outside docs/: $(git diff --name-only 0caeb3b $C -- . ':!docs' | wc -l)"
gh api repos/$R/actions/runs/49539439323 --jq '"CI run 49539439323: head_sha=\(.head_sha) branch=\(.head_branch) event=\(.event) \(.status)/\(.conclusion) attempt=\(.run_attempt)"'
gh api repos/$R/actions/runs/49539439323/jobs --jq '.jobs[] | "  job \(.id) \(.name): \(.status)/\(.conclusion)"'
echo "Runs for the head:"; gh api "repos/$R/actions/runs?head_sha=$C" --jq '.workflow_runs[] | "  run \(.id) \(.name) \(.event) attempt=\(.run_attempt) \(.status)/\(.conclusion)"'
echo "Check runs for the head:"; gh api "repos/$R/commits/$C/check-runs?per_page=100" --jq '.check_runs[] | "  \(.app.slug) \(.name): \(.status)/\(.conclusion)"'
echo "Toolchain declared at candidate:"; git grep -nE '"@aestheticfunction/dspack-(emit|gen)"' $C -- 'apps/*/package.json' 'packages/*/package.json' | sed "s/^$C:/  /"
echo "Resolved in the lockfile:"; git show $C:pnpm-lock.yaml | grep -E "^  '?@aestheticfunction/dspack-(emit|gen)@" | sort -u | sed 's/^/  /'
echo "Composition runtime:"; git grep -n 'COMPOSITIONS_RUNTIME_VERSION =' $C -- packages apps | sed "s/^$C:/  /"
echo "lockfile diff main..candidate: $(git diff $M $C -- pnpm-lock.yaml | wc -l) lines; packages/: $(git diff $M $C -- packages | wc -l) lines"
echo "lockfile diff 3195e62..candidate: $(git diff $P $C -- pnpm-lock.yaml | wc -l) lines; packages/: $(git diff $P $C -- packages | wc -l) lines"
