#!/usr/bin/env bash
# A6.3b corrections, browser negative controls. Each removes one protection from the committed source, rebuilds the
# experimental artifact, runs the browser tests that must see it (both design systems, A2UI 0.9.1), and restores the
# file from git, checked by SHA-256 against HEAD, before the next. Finally the artifact is rebuilt from HEAD.
set -u
cd /home/user/dspack-studio
OUTD=/tmp/claude-0/s/011906504873/scratchpad/corr/ncb
build () { rm -rf apps/composer/out-experimental apps/composer/.next; pnpm --filter composer build:experimental > "$OUTD/$1-build.txt" 2>&1; local rc=$?; echo "build exit $rc" >> "$OUTD/$1-build.txt"; echo "build $1: exit $rc"; return $rc; }
run () { # name grep
  (PROJECT=composer-experimental WORKERS=2 npx playwright test --config /tmp/claude-0/s/011906504873/scratchpad/pw/exp.config.ts composer-a6-3b-corrections --reporter=line -g "$2" > "$OUTD/$1.txt" 2>&1; echo "exit $?" >> "$OUTD/$1.txt")
  echo "$1:"; grep -E "^\s+[0-9]+ (passed|failed|flaky)|^exit" "$OUTD/$1.txt"; grep -E "^\s+[0-9]+\) \[" "$OUTD/$1.txt" | sed 's/.*spec.ts:/    /' | cut -c1-170
}
restore () { git checkout -q -- "$1"; local want; want=$(git show "HEAD:$1" | sha256sum | cut -d' ' -f1); [ "$(sha256sum "$1" | cut -d' ' -f1)" = "$want" ] && echo "restored $1 ($want = HEAD)" || { echo "RESTORE MISMATCH $1"; exit 2; }; }
mutate () { # file old new
  python3 - "$1" "$2" "$3" <<'PY'
import sys; p, a, b = sys.argv[1:4]; s = open(p).read(); assert s.count(a) == 1, (p, s.count(a)); open(p, "w").write(s.replace(a, b))
PY
}
SC=apps/composer/experimental/portability/save-copy.ts
DLG=apps/composer/experimental/shell/save-copy-dialog.tsx
PH=apps/composer/experimental/shell/projects-home.tsx
git diff --quiet HEAD || { echo "tree not clean"; exit 2; }
echo "HEAD $(git rev-parse HEAD)"

echo "== NCB-F1: Save a copy reads readRecord again (C2 must fail)"
mutate $SC 'promotions: expectedMissing ? EXPECTED_MISSING : readRecord("promotions", store),' 'promotions: readRecord("promotions", store), /* NEGATIVE CONTROL: RD-5 not reached */'
git diff $SC > $OUTD/ncb-f1.diff
build ncb-f1 && run ncb-f1-c2 "C2 \(F-1\)"
restore $SC

echo "== NCB-F2: notes dropped from the prepared copy, S05 (C8 notes must fail)"
mutate $SC '    notes: result.notes,
' '    notes: [], // NEGATIVE CONTROL (S05)
'
git diff $SC > $OUTD/ncb-f2.diff
build ncb-f2 && run ncb-f2-c8 "every note"
restore $SC

echo "== NCB-F2b: the dialog omits the notes (C8 notes must fail)"
mutate $DLG '{p.notes.map((n, i) => (' '{p.notes.slice(0, 0).map((n, i) => ( // NEGATIVE CONTROL: notes not shown'
git diff $DLG > $OUTD/ncb-f2b.diff
build ncb-f2b && run ncb-f2b-c8 "every note"
restore $DLG

echo "== NCB-F3a: no catch, the source of 6c9f2fe (C9 to C11 must fail)"
git show 6c9f2fe:$PH > $PH
git diff $PH > $OUTD/ncb-f3a.diff
build ncb-f3a && run ncb-f3a-c9-c11 "C9 to C11"
restore $PH

echo "== NCB-F3b: a catch that removes what the restore wrote (C10 must fail)"
mutate $PH '      let outcome: Awaited<ReturnType<typeof restoreCopy>>;' '      const present = new Set(Object.keys(window.localStorage)); // NEGATIVE CONTROL
      let outcome: Awaited<ReturnType<typeof restoreCopy>>;'
mutate $PH '        setStatus(null);
        setFailure(RESTORE.unexpected);' '        for (const k of Object.keys(window.localStorage)) if (!present.has(k)) window.localStorage.removeItem(k); // NEGATIVE CONTROL: the exception taken as leave to clean up
        setStatus(null);
        setFailure(RESTORE.unexpected);'
git diff $PH > $OUTD/ncb-f3b.diff
build ncb-f3b && run ncb-f3b-c10 "C10"
restore $PH

echo "== rebuild from HEAD"
build restored
git status --short
