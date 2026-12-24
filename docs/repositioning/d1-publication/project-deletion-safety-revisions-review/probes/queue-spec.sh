#!/usr/bin/env bash
# Second review: the candidate's spec (as at 536efd1, 103 tests) against artifacts the review built and serves on loopback,
# one run at a time, two workers. The review's Playwright configuration is copied to the checkout's root for the runs and
# removed after them; no tracked file changes.
#   4901 the revised head (536efd1); 4902 the head first reviewed (172449a); 4903 the correction as first made (00bf1b1)
# Usage: queue-spec.sh <scratch dir>
set -u
S=$1; cd "$(dirname "$0")"; O=$S/r2/out; R=/home/user/dspack-studio
while pgrep -f "variants(-old)?.sh" > /dev/null; do sleep 5; done
cp zz-review.playwright.config.ts $R/zz-review.playwright.config.ts
./spec-run.sh $O/candidate-spec spec-at-536efd1-1 4901 2 composer-project-deletion --project composer-product
./spec-run.sh $O/candidate-spec spec-at-172449a 4902 2 composer-project-deletion --project composer-product
./spec-run.sh $O/candidate-spec d19-at-00bf1b1 4903 2 composer-project-deletion --project composer-product -g "D19"
./spec-run.sh $O/candidate-spec spec-at-00bf1b1 4903 2 composer-project-deletion --project composer-product
./spec-run.sh $O/candidate-spec spec-at-536efd1-2 4901 2 composer-project-deletion --project composer-product
port=4920
for n in n01-page-not-put-back n02-focus-scrolls-when-given-back n03-put-back-by-a-sum n04-put-back-though-the-person-scrolled n05-put-back-however-it-is-left n06-not-put-back-by-a-bare-press n07-not-brought-into-view-after-a-scroll n08-by-the-window-not-what-is-seen n09-the-card-lifts m1-focus-scrolls-on-asking m2-the-window-not-what-is-seen c16-not-brought-into-view c17-moved-further-than-it-takes old-c16-not-brought-into-view old-c17-moved-further-than-it-takes; do
  [ -d $S/art/v2-$n ] || { echo "$n: no artifact" >> $O/controls-spec/progress.txt; continue; }
  port=$((port+1)); node rv-serve.mjs $S/art/v2-$n $port > /dev/null 2>&1 & sp=$!
  sleep 1
  ./spec-run.sh $O/controls-spec $n $port 2 composer-project-deletion --project composer-product
  kill $sp
done
./spec-run.sh $O/regression default-artifact-suites-at-536efd1 4901 2 ""
rm -f $R/zz-review.playwright.config.ts
echo "$(date -u +%H:%M:%SZ) spec queue ended; the checkout: $(cd $R && git status --porcelain | wc -l) changed or untracked files" >> $O/candidate-spec/progress.txt
