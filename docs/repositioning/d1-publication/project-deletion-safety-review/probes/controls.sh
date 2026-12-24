#!/usr/bin/env bash
# The review's control artifacts: the head's source with one change each, built in a second worktree of the head (so that the
# reviewed checkout is never changed), each default artifact kept under <art dir>/nc-<name>. The candidate's own controls
# are applied from its .diff files, unedited; the review's own (m1 to m4) are one-line changes made here.
# Usage: controls.sh <worktree> <art dir> <out dir> <name>...
set -u
WT=$1; A=$2; O=$3; shift 3; mkdir -p "$O"
F=apps/composer/app/views/projects-view.tsx
E=/home/user/dspack-studio/docs/repositioning/d1-publication/functional/project-deletion-safety-evidence/controls
cd "$WT"
for n in "$@"; do
  git checkout -q -- $F
  case $n in
    m1-focus-may-scroll) python3 -I - <<'PY'
p='apps/composer/app/views/projects-view.tsx'; s=open(p).read()
a='keep.current?.focus({ preventScroll: true });'; assert s.count(a)==1
open(p,'w').write(s.replace(a,'keep.current?.focus();'))
PY
    ;;
    m2-what-is-seen-ignored) python3 -I - <<'PY'
p='apps/composer/app/views/projects-view.tsx'; s=open(p).read()
a='const seen = window.visualViewport ?? { offsetTop: 0, height: window.innerHeight };'; assert s.count(a)==1
open(p,'w').write(s.replace(a,'const seen = { offsetTop: 0, height: window.innerHeight };'))
PY
    ;;
    m3-keys-do-not-leave) python3 -I - <<'PY'
p='apps/composer/app/views/projects-view.tsx'; s=open(p).read()
a='    document.addEventListener("keyup", elsewhere, true);\n'; assert s.count(a)==1
open(p,'w').write(s.replace(a,''))
PY
    ;;
    m4-focus-given-back-without-scrolling) python3 -I - <<'PY'
p='apps/composer/app/views/projects-view.tsx'; s=open(p).read()
a='if (kept.current) removePressed.current?.focus();'; assert s.count(a)==1
open(p,'w').write(s.replace(a,'if (kept.current) removePressed.current?.focus({ preventScroll: true });'))
PY
    ;;
    c*) git apply "$E/$n.diff" || { echo "$n: the candidate's diff does not apply"; continue; } ;;
  esac
  git diff -- $F > "$O/$n.diff"
  rm -rf apps/composer/out apps/composer/.next
  (cd apps/composer && npx next build) > "$O/$n.build.txt" 2>&1
  ok=$(grep -c "Compiled successfully" "$O/$n.build.txt")
  git checkout -q -- $F
  if [ -f apps/composer/out/index.html ]; then rm -rf "$A/nc-$n"; mv apps/composer/out "$A/nc-$n"; fi
  echo "$(date -u +%H:%M:%SZ) $n: compiled $ok; lines changed $(grep -c '^[-+][^-+]' "$O/$n.diff"); artifact $([ -d "$A/nc-$n" ] && echo kept || echo MISSING)" | tee -a "$O/build.txt"
done
echo "worktree restored: $(git status --porcelain --untracked-files=no | wc -l) tracked changes" | tee -a "$O/build.txt"
