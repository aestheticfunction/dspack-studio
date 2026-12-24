#!/usr/bin/env bash
# One default artifact for each negative control, in apps/composer/nc-<name>. The source is restored from git after each. Usage: controls-build.sh <evidence dir> <out dir> [names]
set -u
cd /home/user/dspack-studio; E=$1; O=$2; shift 2; F=apps/composer/app/views/projects-view.tsx
git diff --quiet -- apps || { echo "apps/ has uncommitted changes"; exit 1; }
mkdir -p $O
for n in ${@:-$(python3 -I $E/tools/controls.py list)}; do
  python3 -I $E/tools/controls.py $n || { git checkout -q -- $F; continue; }
  git diff -- $F > $O/$n.diff
  rm -rf apps/composer/nc-$n apps/composer/out
  (cd apps/composer && npx next build) > $O/build.log 2>&1; r=$(grep -cE "Compiled successfully" $O/build.log); e=$(grep -E "rror" $O/build.log | head -2)
  git checkout -q -- $F
  [ -f apps/composer/out/index.html ] && mv apps/composer/out apps/composer/nc-$n
  echo "$n compiled $r $e"
done
echo "source restored: $(git status --porcelain -- apps ':!apps/composer/nc-*' | wc -l) changes"
