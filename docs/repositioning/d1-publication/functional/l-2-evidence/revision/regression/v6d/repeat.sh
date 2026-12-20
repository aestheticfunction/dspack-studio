#!/usr/bin/env bash
# L-2 revision: the V6d test that failed once in the complete experimental suite at the revision, repeated alone, as
# A6.3b's round did for the same test (a6-3b-evidence/corrections/regression/v6d/): 20 times against the experimental
# artifact built at the revision, then 20 times against the reviewed head's (isolation/build-both.sh's head-experimental,
# built from 3edf4ea's code), then the artifact served before the complete run put back. Each artifact is checked file
# by file before its run. Two workers, as in the suite; A2UI 0.9.1 (the test's project). Characterization only: the
# suite's result stands as recorded.
set -u
cd /home/user/dspack-studio
D=docs/repositioning/d1-publication/functional/l-2-evidence/revision/regression/v6d
A=/tmp/claude-0/s/688853027030/scratchpad/art
same () { diff <(cd apps/composer/out-experimental && find . -type f | LC_ALL=C sort | xargs sha256sum) <(cd "$1" && find . -type f | LC_ALL=C sort | xargs sha256sum) >/dev/null && echo "out-experimental = $(basename "$1")" || { echo "out-experimental != $(basename "$1")"; exit 2; }; }
run () { # output name, artifact directory
  same "$2"
  CFG=playwright.composer-experimental.config.ts npx playwright test --config /tmp/claude-0/s/688853027030/scratchpad/pw/wrap.config.ts composer-v6d.spec.ts --project composer-experimental -g "Ask again keeps keyboard focus" --repeat-each 20 --workers 2 --reporter=line > "$D/$1.txt" 2>&1; echo "exit $?" >> "$D/$1.txt"
  echo "$1:"; sed 's/\x1b\[[0-9;]*[A-Za-z]//g' "$D/$1.txt" | grep -E "^\s+[0-9]+ (passed|failed|flaky)|^exit"
}
run repeat-20-at-revision "$A/revised-experimental-new"
rm -rf apps/composer/out-experimental && cp -r "$A/head-experimental" apps/composer/out-experimental
run repeat-20-at-reviewed-head "$A/head-experimental"
rm -rf apps/composer/out-experimental && cp -r "$A/kept-out-experimental" apps/composer/out-experimental
same "$A/kept-out-experimental"
