#!/usr/bin/env bash
# REVIEW-ONLY. Builds the experimental artifact from 6c9f2fe with ONE product mutation each, in a scratch worktree,
# and copies it beside the unmodified artifact as out-<name>. Nothing here touches PR #196 or any tracked branch.
# Usage: mutation-builds.sh <mutation-worktree> <artifact-worktree>
set -uo pipefail
W="$1"; H="$2"; O="$(cd "$(dirname "$0")/../out" && pwd)"
F="$W/apps/composer/experimental/portability/restore.ts"
build() { # name
  (cd "$W" && pnpm --filter composer build:experimental > "$O/mutation-build-$1.txt" 2>&1; echo "exit $?" >> "$O/mutation-build-$1.txt")
  (cd "$W" && git diff --stat -- apps/composer/experimental > "$O/mutation-diff-$1.txt"; git diff -- apps/composer/experimental >> "$O/mutation-diff-$1.txt")
  rm -rf "$H/apps/composer/out-$1"; cp -r "$W/apps/composer/out-experimental" "$H/apps/composer/out-$1"
  (cd "$W" && git checkout -- apps/composer/experimental)
  tail -1 "$O/mutation-build-$1.txt"
}
# m1: the sweep removes content that reached "staged" (it must only ever offer it back)
python3 - "$F" <<'PY'
import sys; p=sys.argv[1]; s=open(p).read()
a='if (j.stage === "staging" || j.stage === "rollback-incomplete") {\n        if (!locks) return null;'
assert s.count(a)==1; s=s.replace(a,'if (j.stage === "staging" || j.stage === "staged" || j.stage === "rollback-incomplete") {\n        if (!locks) return null;'); open(p,'w').write(s)
PY
build m1
# m2: the sweep never offers a "did not finish" row
python3 - "$F" <<'PY'
import sys; p=sys.argv[1]; s=open(p).read()
a='return { kind: "did-not-finish", id, name: j.name, actions: !!locks };'
assert s.count(a)==1; s=s.replace(a,'return null;'); open(p,'w').write(s)
PY
build m2
# m3: the sweep looks without taking the restore's lock (a live restore in another tab is no longer protected)
python3 - "$F" <<'PY'
import sys; p=sys.argv[1]; s=open(p).read()
a='''    if (locks) {
      const held = await locks.ifAvailable(restoreLock(id), look);
      if (held.granted && held.value) rows.push(held.value);
    } else {'''
assert s.count(a)==1; s=s.replace(a,'''    if (false as boolean) {
      const held = await locks!.ifAvailable(restoreLock(id), look);
      if (held.granted && held.value) rows.push(held.value);
    } else {'''); open(p,'w').write(s)
PY
build m3
# m4: the sweep leaves what never reached "staged" in place
python3 - "$F" <<'PY'
import sys; p=sys.argv[1]; s=open(p).read()
a='if (j.stage === "staging" || j.stage === "rollback-incomplete") {\n        if (!locks) return null;'
assert s.count(a)==1; s=s.replace(a,'if (j.stage === "staging" || j.stage === "rollback-incomplete") {\n        if (locks) return null;'); open(p,'w').write(s)
PY
build m4
# m5: the sweep removes the journal of a restore that is NOT listed and reached "staged" (content orphaned silently)
python3 - "$F" <<'PY'
import sys; p=sys.argv[1]; s=open(p).read()
a='return { kind: "did-not-finish", id, name: j.name, actions: !!locks };'
assert s.count(a)==1; s=s.replace(a,'dropKey(base, journalKey(id));\n      return { kind: "did-not-finish", id, name: j.name, actions: !!locks };'); open(p,'w').write(s)
PY
build m5
