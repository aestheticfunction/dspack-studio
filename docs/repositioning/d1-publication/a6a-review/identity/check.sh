#!/bin/bash
# A6a independent acceptance review: identities. Read-only. Run before the review and again before the verdict.
cd /home/user/dspack-studio
git fetch -q origin claude/gallant-archimedes-shjhtg main
R=aestheticfunction/dspack-studio
C=3195e62f5a4ccbb76986e812800407579756cca3
M=4e634939c8ece0b92caf88f51d32eb8d93fca369
date -u
gh api repos/$R/pulls/192 --jq '"PR #192: state=\(.state) draft=\(.draft) merged=\(.merged) head=\(.head.sha) head_ref=\(.head.ref) base=\(.base.sha) base_ref=\(.base.ref) commits=\(.commits) changed_files=\(.changed_files)"'
for b in claude/gallant-archimedes-shjhtg main claude/peaceful-gates-jjh9v8; do echo "remote $b: $(git ls-remote origin refs/heads/$b | cut -f1)"; done
for c in 3195e62 4cda6ba 140e6b7 d84bac9 286e442 cabc9df b4edc43; do echo "$c resolves to $(git rev-parse $c)"; done
echo "Commits main..candidate:"; git log --format='  %H %s' $M..$C
echo "merge-base(main, candidate): $(git merge-base $M $C)"
echo "286e442 ancestor of 3195e62: $(git merge-base --is-ancestor 286e442 $C && echo yes || echo no)"
echo "paths changed 286e442..3195e62:"; git diff --name-only 286e442 $C | sed 's/^/  /'
echo "paths changed 4cda6ba..3195e62 outside docs/: $(git diff --name-only 4cda6ba $C -- . ':!docs' | wc -l)"
gh api repos/$R/actions/runs/49459583717 --jq '"CI run 49459583717: head_sha=\(.head_sha) branch=\(.head_branch) event=\(.event) \(.status)/\(.conclusion) attempt=\(.run_attempt)"'
gh api repos/$R/actions/runs/49459583717/jobs --jq '.jobs[] | "  job \(.id) \(.name): \(.status)/\(.conclusion)"'
echo "Runs for the head:"; gh api "repos/$R/actions/runs?head_sha=$C" --jq '.workflow_runs[] | "  run \(.id) \(.name) \(.event) attempt=\(.run_attempt) \(.status)/\(.conclusion)"'
echo "Check runs for the head:"; gh api "repos/$R/commits/$C/check-runs?per_page=100" --jq '.check_runs[] | "  \(.app.slug) \(.name): \(.status)/\(.conclusion)"'
echo "Toolchain declared at candidate:"; git grep -nE '"@aestheticfunction/dspack-(emit|gen)"' $C -- 'apps/*/package.json' 'packages/*/package.json' | sed "s/^$C:/  /"
echo "Resolved in the lockfile:"; git show $C:pnpm-lock.yaml | grep -E "^  '?@aestheticfunction/dspack-(emit|gen)@" | sort -u | sed 's/^/  /'
echo "Composition runtime:"; git grep -n 'COMPOSITIONS_RUNTIME_VERSION =' $C -- packages apps | sed "s/^$C:/  /"
echo "same at main:"; git grep -n 'COMPOSITIONS_RUNTIME_VERSION =' $M -- packages apps | sed "s/^$M:/  /"
echo "lockfile diff main..candidate: $(git diff $M $C -- pnpm-lock.yaml | wc -l) lines; packages/: $(git diff $M $C -- packages | wc -l) lines"
for f in pnpm-lock.yaml; do echo "sha256 $f main=$(git show $M:$f | sha256sum | cut -c1-16) cand=$(git show $C:$f | sha256sum | cut -c1-16)"; done
