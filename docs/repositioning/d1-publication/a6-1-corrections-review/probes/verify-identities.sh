#!/usr/bin/env bash
# A6.1 corrections review: identities and preserved records. Read-only. Usage: verify-identities-2.sh <repo dir with all refs fetched>
set -u
cd "$1"
M=1f44d45da86ffbfd03ed718382764ec550b4c27b; O=0fe84d925a773d9e2fe363e555e568c68ad361d2; C=33c870b1a150ee4cc84468deffb7409e1c49fa65; R=4055ad9bde8227445a517f566b49355b6b32ea4d
D=docs/repositioning/d1-publication
echo "date (UTC): $(date -u +%Y-%m-%dT%H:%MZ)"
echo "== remote heads now"
git ls-remote origin refs/heads/main refs/heads/claude/hopeful-planck-aq8byu refs/heads/claude/beautiful-hamilton-si4cqr refs/heads/claude/zen-cerf-guson4 refs/pull/193/head refs/pull/193/merge
echo "== PR #193"
gh api repos/aestheticfunction/dspack-studio/pulls/193 --jq '"state \(.state); draft \(.draft); merged \(.merged); head \(.head.sha); base \(.base.ref) \(.base.sha); commits \(.commits); changed files \(.changed_files); updated \(.updated_at)"'
echo "== full SHAs"
for s in 33c870b 0fe84d9 4055ad9 c13737a b882283 5cb1ddb 2be2ebce f01fb86a 2e8f105; do echo "$s -> $(git rev-parse $s^{commit})  $(git log -1 --format=%s $s | cut -c1-80)"; done
echo "merge-base(main, revised candidate): $(git merge-base $M $C)"
git merge-base --is-ancestor $O $C && echo "the previously reviewed candidate is an ancestor of the revised candidate"
echo "== history, previously reviewed candidate .. revised candidate"; git log --format='%h %s' --reverse $O..$C | cut -c1-110
echo "== files outside docs/ changed by each commit"; for c in $(git rev-list --reverse $O..$C); do echo "  $(git log -1 --format=%h $c): $(git show --name-only --format= $c | grep -v '^docs/' | tr '\n' ' ')"; done
echo "== files outside docs/ changed, previously reviewed candidate .. revised candidate"; git diff --name-only $O $C -- . ':!docs'
echo "== files outside docs/ changed after 5cb1ddb: $(git diff --name-only 5cb1ddb $C -- . ':!docs' | wc -l)"
echo "== the original independent review (a6-1-review)"
echo "tree at 4055ad9:           $(git rev-parse $R:$D/a6-1-review)"
echo "tree at c13737a:           $(git rev-parse c13737a:$D/a6-1-review)"
echo "tree at revised candidate: $(git rev-parse $C:$D/a6-1-review)"
echo "tracked files at revised candidate: $(git ls-tree -r --name-only $C -- $D/a6-1-review | wc -l)"
echo "4055ad9 changes outside a6-1-review, against main: $(git diff --name-only $M $R | grep -vc "^$D/a6-1-review/")"
T=$(mktemp -d); git archive $C $D | tar -x -C $T
( cd $T/$D/a6-1-review && echo "checksums from a clean extract: $(find . -type f | wc -l) files; $(sha256sum -c SHA256SUMS 2>/dev/null | grep -c ': OK$') OK, $(sha256sum -c SHA256SUMS 2>/dev/null | grep -vc ': OK$') not OK" )
echo "== every *-review folder: tree at the earlier commit vs tree at the revised candidate"
n=0; d=0; for f in $(git ls-tree -d --name-only $O $D/ | grep -- '-review$'); do n=$((n+1)); [ "$(git rev-parse $O:$f)" = "$(git rev-parse $C:$f)" ] || { d=$((d+1)); echo "  DIFFERS: $f"; }; done; echo "folders at the previously reviewed candidate: $n; differing at the revised candidate: $d"
n=0; d=0; for f in $(git ls-tree -d --name-only $M $D/ | grep -- '-review$'); do n=$((n+1)); [ "$(git rev-parse $M:$f)" = "$(git rev-parse $C:$f)" ] || { d=$((d+1)); echo "  DIFFERS: $f"; }; done; echo "folders at main: $n; differing at the revised candidate: $d"
echo "== architecture record and evidence (revised candidate vs 2e8f105)"
A=$D/functional
echo "A6-ARCHITECTURE.md changed since 2e8f105: $(git diff --name-only 2e8f105 $C -- $A/A6-ARCHITECTURE.md | wc -l) (0 = unedited)"
echo "a6-architecture-evidence changed since 2e8f105: $(git diff --name-only 2e8f105 $C -- $A/a6-architecture-evidence | wc -l)"
( cd $T/$A/a6-architecture-evidence && echo "architecture evidence: $(find . -type f | wc -l) files; $(sha256sum -c SHA256SUMS 2>/dev/null | grep -c ': OK$') OK, $(sha256sum -c SHA256SUMS 2>/dev/null | grep -vc ': OK$') not OK" )
( cd $T/$A/a6-1-evidence && echo "A6.1 evidence (with corrections): $(find . -type f | wc -l) files; $(sha256sum -c SHA256SUMS 2>/dev/null | grep -c ': OK$') OK, $(sha256sum -c SHA256SUMS 2>/dev/null | grep -vc ': OK$') not OK" )
ok=0; all=0; for f in $(cd $T && find docs -name SHA256SUMS); do all=$((all+1)); ( cd $T/$(dirname $f) && sha256sum -c SHA256SUMS >/dev/null 2>&1 ) && ok=$((ok+1)); done; echo "SHA256SUMS files under docs: $all; verifying: $ok"
echo "== documents modified (not added), previously reviewed candidate .. revised candidate"; git diff --name-status $O $C -- docs | grep -v '^A' | cut -c1-140
echo "== protected paths, main .. revised candidate (files changed)"
for p in packages apps/authority apps/agent apps/web apps/composer-runner .github pnpm-lock.yaml package.json apps/composer/package.json apps/composer/next.config.mjs apps/composer/scripts apps/composer/app/projects.ts apps/composer/experimental/workspace/storage.ts apps/composer/experimental/workspace/context.ts apps/composer/experimental/workspace/authority.ts apps/composer/experimental/workspace/withdrawal.ts apps/composer/experimental/workspace/project-records.ts apps/composer/experimental/workspace/device-data.ts apps/composer/experimental/workspace/authoring.ts apps/composer/experimental/workspace/library.tsx e2e/composer-v6d.spec.ts e2e/a2ui-version.ts e2e/workspace.ts e2e/composer-playground.spec.ts e2e/composer-v1-bar.spec.ts e2e/composer-v2-stage.spec.ts e2e/composer-v4.spec.ts e2e/composer-v5-drawing.spec.ts docs/repositioning/protocol-check; do printf '  %-70s main..revised %s   reviewed..revised %s\n' "$p" "$(git diff --name-only $M $C -- $p | wc -l)" "$(git diff --name-only $O $C -- $p | wc -l)"; done
echo "runtime identity: $(grep -n 'COMPOSITIONS_RUNTIME_VERSION = ' <(git show $C:packages/composer-core/src/compositions/governance.ts))"
rm -rf $T
