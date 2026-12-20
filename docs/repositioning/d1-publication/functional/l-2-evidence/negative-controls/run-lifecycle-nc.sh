#!/usr/bin/env bash
# L-2: do the adapted A5 N1 browser tests (L13, L14) still catch the loss of the lifecycle's N1 guard? Each control
# removes one `this.evaluations++` from simulation-lifecycle.ts's show(), rebuilds the experimental artifact, runs L13
# and L14 at both A2UI versions, and restores the file, checked by SHA-256. The head's artifact is put back at the end.
set -u
cd /home/user/dspack-studio
S=/tmp/claude-0/s/688853027030/scratchpad
F=apps/composer/experimental/workspace/simulation-lifecycle.ts
SUM=$(sha256sum "$F" | cut -d' ' -f1)
cp "$F" "$S/simulation-lifecycle.orig.ts"
control () { # name, python replacement (old, new)
  local name=$1 old=$2 new=$3
  echo "== $name"
  python3 - "$F" "$old" "$new" <<'PY'
import sys
p, old, new = sys.argv[1], sys.argv[2], sys.argv[3]
s = open(p, encoding="utf-8").read()
assert s.count(old) == 1, ("not unique", old)
open(p, "w", encoding="utf-8").write(s.replace(old, new))
PY
  git diff --stat -- "$F" | tail -1
  (cd apps/composer && pnpm build:experimental 2>&1 | grep -E "rror|Compiled") 
  CFG=playwright.composer-experimental.config.ts npx playwright test --config "$S/pw/wrap.config.ts" composer-a5-lifecycle.spec.ts -g "L13|L14" 2>&1 | grep -E "^\s+[0-9]+ (passed|failed)|^\s+\[composer" 
  cp "$S/simulation-lifecycle.orig.ts" "$F"
  [ "$(sha256sum "$F" | cut -d' ' -f1)" = "$SUM" ] && echo "restored: $SUM" || { echo "NOT RESTORED"; exit 1; }
}
FAIL_OLD='      // before it) is set aside, as an evaluation'"'"'s own failure sets pending showings aside; a fresh one still decides.
      this.evaluations++;'
FAIL_NEW='      // before it) is set aside, as an evaluation'"'"'s own failure sets pending showings aside; a fresh one still decides.'
REF_OLD='      // N1: an evaluation already pending is set aside, so its older answer cannot make it usable again.
      this.evaluations++;'
REF_NEW='      // N1: an evaluation already pending is set aside, so its older answer cannot make it usable again.'
control "NC-N1a: a showing's failure no longer sets a pending evaluation aside (expect L14 to fail)" "$FAIL_OLD" "$FAIL_NEW"
control "NC-N1b: a showing's refusal no longer sets a pending evaluation aside (L13's branch)" "$REF_OLD" "$REF_NEW"
echo "== rebuilding the head's experimental artifact"
(cd apps/composer && pnpm build:experimental 2>&1 | grep -E "rror|Compiled")
git status --short -- apps
