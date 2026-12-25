#!/usr/bin/env bash
# Second review: the rest of the candidate's spec runs, one at a time, two workers, after the run in hand has ended.
# (queue-spec.sh was stopped after it had started its first run: on this machine, shared with the probes, every control
# against the whole spec would have taken hours. Here each control is run against the tests that bear on it.)
#   4901 the revised head (536efd1); 4902 the head first reviewed (172449a); 4903 the correction as first made (00bf1b1)
# Usage: queue-spec2.sh <scratch dir>
set -u
S=$1; cd "$(dirname "$0")"; O=$S/r2/out; R=/home/user/dspack-studio
while pgrep -f "playwright test" > /dev/null; do sleep 5; done
cp zz-review.playwright.config.ts $R/zz-review.playwright.config.ts
./spec-run.sh $O/candidate-spec spec-at-172449a 4902 2 composer-project-deletion --project composer-product
./spec-run.sh $O/candidate-spec d19-at-00bf1b1 4903 2 composer-project-deletion --project composer-product -g "D19"
./spec-run.sh $O/candidate-spec spec-at-536efd1-2 4901 2 composer-project-deletion --project composer-product
port=4920
ctl() { # ctl <artifact name> <tests>
  [ -d $S/art/v2-$1 ] || { echo "$1: no artifact" >> $O/controls-spec/progress.txt; return; }
  port=$((port+1)); node rv-serve.mjs $S/art/v2-$1 $port > /dev/null 2>&1 & local sp=$!
  sleep 1
  ./spec-run.sh $O/controls-spec $1 $port 2 composer-project-deletion --project composer-product -g "$2"
  kill $sp
}
for n in n01-page-not-put-back n02-focus-scrolls-when-given-back n03-put-back-by-a-sum n04-put-back-though-the-person-scrolled n09-the-card-lifts m1-focus-scrolls-on-asking m2-the-window-not-what-is-seen; do ctl $n "D1[5-9]"; done
for n in c16-not-brought-into-view old-c16-not-brought-into-view c17-moved-further-than-it-takes old-c17-moved-further-than-it-takes; do ctl $n "D1 "; done
for n in n05-put-back-however-it-is-left n06-not-put-back-by-a-bare-press n07-not-brought-into-view-after-a-scroll n08-by-the-window-not-what-is-seen; do ctl $n "D1[5-9]"; done
./spec-run.sh $O/regression default-artifact-suites-at-536efd1 4901 2 ""
rm -f $R/zz-review.playwright.config.ts
echo "$(date -u +%H:%M:%SZ) spec queue ended; the checkout: $(cd $R && git status --porcelain | wc -l) changed or untracked files" >> $O/candidate-spec/progress.txt
