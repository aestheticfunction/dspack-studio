#!/usr/bin/env bash
# L-2 revision (the independent review's F-1, R-1): do A5's L13, restored, and L14, unchanged, catch the loss of the
# lifecycle's N1 guards? Each control rebuilds the experimental artifact with one change, runs L13 and L14 at both A2UI
# versions, and restores every changed file, checked by SHA-256:
#   head + NC-N1b  the refusal-branch guard removed (`this.evaluations++` after a showing's own refusal): L13's branch
#   head + NC-N1a  the failure-branch guard removed: L14's branch
#   base + NC-N1b  the same, with 59ccf00's discovery.ts (the only source file that differs between base and head)
# The head's experimental artifact is moved aside first and put back unchanged at the end.
set -u
cd /home/user/dspack-studio
S=${S:-/tmp/claude-0/s/688853027030/scratchpad/r1-controls}
OUTDIR=$1
mkdir -p "$S" "$OUTDIR"
W=apps/composer/experimental/workspace
LIFE=$W/simulation-lifecycle.ts
DISC=$W/discovery.ts
SUM_LIFE=$(sha256sum "$LIFE" | cut -d' ' -f1)
SUM_DISC=$(sha256sum "$DISC" | cut -d' ' -f1)
cp "$LIFE" "$S/simulation-lifecycle.orig.ts"; cp "$DISC" "$S/discovery.orig.ts"
digest () { find "$1" -type f | LC_ALL=C sort | xargs sha256sum | sha256sum | cut -c1-16; }
HEAD_ART=$(digest apps/composer/out-experimental)
rm -rf "$S/out-experimental.head"; mv apps/composer/out-experimental "$S/out-experimental.head"
echo "head's experimental artifact $HEAD_ART moved aside"
replace () { python3 - "$1" "$2" "$3" <<'PY'
import sys
p, old, new = sys.argv[1], sys.argv[2], sys.argv[3]
s = open(p, encoding="utf-8").read()
assert s.count(old) == 1, ("not unique", old)
open(p, "w", encoding="utf-8").write(s.replace(old, new))
PY
}
restore () {
  cp "$S/simulation-lifecycle.orig.ts" "$LIFE"; cp "$S/discovery.orig.ts" "$DISC"
  [ "$(sha256sum "$LIFE" | cut -d' ' -f1)" = "$SUM_LIFE" ] && [ "$(sha256sum "$DISC" | cut -d' ' -f1)" = "$SUM_DISC" ] && echo "restored: simulation-lifecycle.ts $SUM_LIFE, discovery.ts $SUM_DISC" || { echo "NOT RESTORED"; exit 1; }
}
FAIL_OLD='      // before it) is set aside, as an evaluation'"'"'s own failure sets pending showings aside; a fresh one still decides.
      this.evaluations++;'
FAIL_NEW='      // before it) is set aside, as an evaluation'"'"'s own failure sets pending showings aside; a fresh one still decides.'
REF_OLD='      // N1: an evaluation already pending is set aside, so its older answer cannot make it usable again.
      this.evaluations++;'
REF_NEW='      // N1: an evaluation already pending is set aside, so its older answer cannot make it usable again.'
control () { # slug, title, base discovery? (yes/no), old, new
  local slug=$1 title=$2 base=$3 old=$4 new=$5
  echo "== $slug: $title"
  [ "$base" = yes ] && git show 59ccf00:$DISC > "$DISC"
  replace "$LIFE" "$old" "$new"
  git diff --stat -- "$W" | tail -1
  rm -rf apps/composer/out-experimental
  (cd apps/composer && pnpm build:experimental 2>&1 | grep -E "rror|Compiled")
  CFG=playwright.composer-experimental.config.ts npx playwright test --config /tmp/claude-0/s/688853027030/scratchpad/pw/wrap.config.ts composer-a5-lifecycle.spec.ts -g "L13|L14" > "$OUTDIR/$slug.log" 2>&1
  cp /tmp/claude-0/s/688853027030/scratchpad/pw/playwright-composer-experimental-config-ts.json "$OUTDIR/$slug.json"
  python3 docs/repositioning/d1-publication/functional/l-2-evidence/tools/browser-summary.py "$OUTDIR/$slug.json"
  restore
}
control head-nc-n1b "head, the refusal-branch guard removed (expect L13 to fail)" no "$REF_OLD" "$REF_NEW"
control head-nc-n1a "head, the failure-branch guard removed (expect L14 to fail)" no "$FAIL_OLD" "$FAIL_NEW"
control base-nc-n1b "base 59ccf00's discovery.ts, the refusal-branch guard removed (expect L13 to fail)" yes "$REF_OLD" "$REF_NEW"
rm -rf apps/composer/out-experimental; mv "$S/out-experimental.head" apps/composer/out-experimental
echo "head's experimental artifact put back: $(digest apps/composer/out-experimental) (was $HEAD_ART)"
git status --short -- apps
