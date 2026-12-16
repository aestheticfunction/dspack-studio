#!/usr/bin/env bash
# A6.1 review: identities and preserved records. Read-only. Usage: verify-identities.sh <repo dir with all refs fetched>
set -u
cd "$1"
M=1f44d45da86ffbfd03ed718382764ec550b4c27b; C=0fe84d925a773d9e2fe363e555e568c68ad361d2
echo "date (UTC): $(date -u +%Y-%m-%dT%H:%MZ)"
echo "== remote heads now"
git ls-remote origin refs/heads/main refs/heads/claude/hopeful-planck-aq8byu refs/heads/claude/zen-cerf-guson4 refs/heads/claude/peaceful-gates-jjh9v8 refs/pull/193/head refs/pull/193/merge
echo "== PR #193"
gh api repos/aestheticfunction/dspack-studio/pulls/193 --jq '"state \(.state); draft \(.draft); merged \(.merged); head \(.head.sha); base \(.base.ref) \(.base.sha); commits \(.commits); changed files \(.changed_files); updated \(.updated_at)"'
echo "== full SHAs"
for s in 0fe84d9 2e8f105 e5f75dc 6c67cad e73be0a b6ea801 2685f1b e3f035b 99d5396 f3e8b02 d6cb1bc; do echo "$s -> $(git rev-parse $s^{commit})  $(git log -1 --format=%s $s | cut -c1-80)"; done
echo "merge-base(main, candidate): $(git merge-base $M $C)"
echo "== candidate history (main..candidate)"; git log --format='%h %s' --reverse $M..$C | cut -c1-110
echo "== files outside docs/ changed by each commit"; for c in $(git rev-list --reverse $M..$C); do echo "  $(git log -1 --format=%h $c): $(git show --name-only --format= $c | grep -vc '^docs/')"; done
echo "== architecture record and evidence (candidate vs 2e8f105)"
A=docs/repositioning/d1-publication/functional
echo "A6-ARCHITECTURE.md changed since 2e8f105: $(git diff --name-only 2e8f105 $C -- $A/A6-ARCHITECTURE.md | wc -l) (0 = unedited)"
echo "a6-architecture-evidence changed since 2e8f105: $(git diff --name-only 2e8f105 $C -- $A/a6-architecture-evidence | wc -l)"
echo "a6-architecture-evidence tracked files at candidate: $(git ls-tree -r --name-only $C -- $A/a6-architecture-evidence | wc -l)"
echo "== A6a final review folder (candidate vs e73be0a)"
V=docs/repositioning/d1-publication/a6a-corrections-review
echo "tree at e73be0a: $(git rev-parse e73be0a:$V)"; echo "tree at candidate: $(git rev-parse $C:$V)"; echo "tracked files: $(git ls-tree -r --name-only $C -- $V | wc -l)"
echo "== every *-review folder present at main: tree at main vs tree at candidate"
n=0; bad=0; for d in $(git ls-tree -d --name-only $M docs/repositioning/d1-publication/ | grep -- '-review$'); do n=$((n+1)); [ "$(git rev-parse $M:$d)" = "$(git rev-parse $C:$d)" ] || { bad=$((bad+1)); echo "  DIFFERS: $d"; }; done; echo "folders: $n; differing: $bad"
echo "== checksums, from a clean extract of the candidate"
T=$(mktemp -d); git archive $C docs | tar -x -C $T
( cd $T/$A/a6-architecture-evidence && echo "architecture evidence: $(find . -type f | wc -l) files; $(sha256sum -c SHA256SUMS 2>/dev/null | grep -c ': OK$') OK, $(sha256sum -c SHA256SUMS 2>/dev/null | grep -vc ': OK$') not OK" )
( cd $T/$V && echo "A6a final review: $(find . -type f | wc -l) files; $(sha256sum -c SHA256SUMS 2>/dev/null | grep -c ': OK$') OK, $(sha256sum -c SHA256SUMS 2>/dev/null | grep -vc ': OK$') not OK" )
( cd $T/$A/a6-1-evidence && echo "A6.1 evidence: $(find . -type f | wc -l) files; $(sha256sum -c SHA256SUMS 2>/dev/null | grep -c ': OK$') OK, $(sha256sum -c SHA256SUMS 2>/dev/null | grep -vc ': OK$') not OK" )
tot=0; ok=0; for f in $(cd $T && find docs -name SHA256SUMS); do tot=$((tot+1)); d=$(dirname $f); if (cd $T/$d && sha256sum -c SHA256SUMS >/dev/null 2>&1) || (cd $T/$(dirname $d) && sha256sum -c $(basename $d)/SHA256SUMS >/dev/null 2>&1); then ok=$((ok+1)); else echo "  FAILS: $f"; fi; done; echo "SHA256SUMS files under docs: $tot; verifying: $ok"
rm -rf $T
echo "== carry-forward is documentation only"
echo "main..2e8f105 paths outside docs/: $(git diff --name-only $M 2e8f105 | grep -vc '^docs/')"
echo "docs modified (not added) main..candidate:"; git diff --diff-filter=M --name-only $M $C -- docs | sed 's/^/  /'
