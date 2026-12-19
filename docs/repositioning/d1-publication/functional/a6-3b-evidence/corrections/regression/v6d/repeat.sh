#!/usr/bin/env bash
# The V6d test that failed once in the full experimental suite at 58888a5, repeated alone: 20 times against 58888a5's
# experimental artifact, then 20 times against 6c9f2fe's (swapped into out-experimental), then 58888a5's put back and
# checked file by file. Two workers, as in the suite; A2UI 0.9.1 (the test's project).
set -u
cd /home/user/dspack-studio
V=/tmp/claude-0/s/011906504873/scratchpad/corr/regression/v6d
A=/tmp/claude-0/s/011906504873/scratchpad/art
same () { diff <(cd apps/composer/out-experimental && find . -type f | sort | xargs sha256sum) <(cd "$1" && find . -type f | sort | xargs sha256sum) >/dev/null && echo "out-experimental = $(basename $1)" || { echo "out-experimental != $(basename $1)"; exit 2; }; }
run () { # label
  same "$A/$2-experimental"
  PROJECT=composer-experimental WORKERS=2 npx playwright test --config /tmp/claude-0/s/011906504873/scratchpad/pw/exp.config.ts composer-v6d.spec.ts -g "Ask again keeps keyboard focus" --repeat-each 20 --reporter=line > "$V/$1.txt" 2>&1; echo "exit $?" >> "$V/$1.txt"
  echo "$1:"; grep -E "^\s+[0-9]+ (passed|failed|flaky)|^exit" "$V/$1.txt"
}
run repeat-20-at-58888a5 corr-head
rm -rf apps/composer/out-experimental && cp -r "$A/corr-6c9-experimental" apps/composer/out-experimental
run repeat-20-at-6c9f2fe corr-6c9
rm -rf apps/composer/out-experimental && cp -r "$A/corr-head-experimental" apps/composer/out-experimental
same "$A/corr-head-experimental"
