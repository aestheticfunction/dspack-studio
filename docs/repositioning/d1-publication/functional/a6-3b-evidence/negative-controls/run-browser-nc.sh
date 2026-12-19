#!/usr/bin/env bash
# A6.3b browser negative controls. Each reverts one protection in the source, rebuilds the experimental artifact, runs
# the browser test that must see it, and restores the file byte for byte (SHA-256 checked) before the next.
set -u
cd /home/user/dspack-studio
OUTD=/tmp/claude-0/s/011906504873/scratchpad/ncb
F=apps/composer/experimental/shell/save-copy-dialog.tsx
SUM=$(sha256sum $F | cut -d' ' -f1)
build () { rm -rf apps/composer/out-experimental apps/composer/.next; pnpm --filter composer build:experimental > "$OUTD/$1-build.txt" 2>&1; local rc=$?; echo "build exit $rc" >> "$OUTD/$1-build.txt"; tail -1 "$OUTD/$1-build.txt"; return $rc; }
run () { # name spec grep
  (MATCH=$2 TESTDIR=/home/user/dspack-studio/e2e WORKERS=1 PORT=3317 npx playwright test --config /tmp/claude-0/s/011906504873/scratchpad/pw/pw.config.ts --reporter=line -g "$3" > "$OUTD/$1.txt" 2>&1; echo "exit $?" >> "$OUTD/$1.txt")
  grep -E "^\s+[0-9]+ (passed|failed)|^exit" "$OUTD/$1.txt"
}
restore () { git checkout -q -- $F; [ "$(sha256sum $F | cut -d' ' -f1)" = "$SUM" ] && echo "restored $F ($SUM)" || { echo "RESTORE MISMATCH"; exit 2; }; }

echo "== NCB-1: no comparison at the press (A6.3-D8)"
python3 - "$F" <<'PY'
import sys; p=sys.argv[1]; s=open(p).read(); a="if (inputsOf(projectId, d.base) !== inputs) {"
assert s.count(a)==1; open(p,"w").write(s.replace(a,"if (inputsOf(projectId, d.base) !== inputs && projectId === \"\") { // NEGATIVE CONTROL: a project id is never empty, so never differs"))
PY
git diff --stat; git diff $F > "$OUTD/ncb-1.diff"
build ncb-1 && run ncb-1-d8 composer-a6-3b-tabs.spec.ts "D8:"
restore

echo "== NCB-2: the qualifications not said before the button (N21)"
python3 - "$F" <<'PY'
import sys; p=sys.argv[1]; s=open(p).read(); a="{p.qualifications.length + p.notes.length > 0 && (\n            <section className=\"sc__box sc__box--note\""
assert s.count(a)==1, s.count(a); open(p,"w").write(s.replace(a,"{p.qualifications.length + p.notes.length < 0 && ( // NEGATIVE CONTROL: never shown\n            <section className=\"sc__box sc__box--note\""))
PY
git diff --stat; git diff $F > "$OUTD/ncb-2.diff"
build ncb-2 && run ncb-2-note composer-a6-3b-a11y.spec.ts "Save a copy by keyboard from a card"
restore

echo "== rebuild with the source as committed"
build restored
git status --short
