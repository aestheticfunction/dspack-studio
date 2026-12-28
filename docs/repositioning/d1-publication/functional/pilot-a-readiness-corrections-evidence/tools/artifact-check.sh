#!/bin/bash
# A controlled failure outside GitHub CI: the experimental job step's own command and configuration, narrowed to two tests, in a scratch worktree whose artifact is
# negative control i (one protection taken out), so the failure is a real one. Then what the upload step finds, by upload-artifact's own search, for the old path and the new.
S=/tmp/claude-0/s/433716286638/scratchpad; cd $S/nc || exit 1
read_path() { python3 -c "import yaml,sys; s=yaml.safe_load(sys.stdin)['jobs']['test']['steps'][-1]; assert s['uses']=='actions/upload-artifact@v4' and s['if']=='failure()'; print(s['with']['path'])"; }
OLD=$(git show HEAD:.github/workflows/ci.yml | read_path); NEW=$(read_path < .github/workflows/ci.yml)
rm -rf test-results playwright-report; mkdir -p test-results/left-by-an-earlier-run; echo stale > test-results/left-by-an-earlier-run/error-context.md
run() { echo; echo "\$ CI=1 pnpm exec playwright test --config playwright.composer-experimental.config.ts --project=composer-experimental composer-receipts -g \"$1\""; CI=1 pnpm exec playwright test --config playwright.composer-experimental.config.ts --project=composer-experimental composer-receipts -g "$1" > $S/out/artifact-run.log 2>&1; local c=$?; grep -E "^Running|passed|failed$|error-context.md" $S/out/artifact-run.log; echo "exit $c"; echo "files under test-results/: $(find test-results -type f 2>/dev/null | LC_ALL=C sort | tr '\n' ' ')"; echo "playwright-report/ exists: $([ -d playwright-report ] && echo yes || echo no)"; }
echo "# The scratch copy of the configuration differs from the repository's only by naming this container's browser: $(git diff --stat -- playwright.composer-experimental.config.ts | tail -1)"
echo "# 1. A step that passes (a file left by an earlier run is put there first)"; run "R8 .*2 times, 0 ms"
echo; echo "# 2. The step that fails; the job would stop here"; run "R8 .*how long"
echo; echo "# 3. What the upload step finds: actions/upload-artifact@v4's own search ($(git -C $S/packs/upload-artifact rev-parse HEAD)), in the job's directory"
echo "before this change:"; node $S/ua/collect.cjs $PWD "$OLD" | grep -v "^::debug"; echo "with this change:"; node $S/ua/collect.cjs $PWD "$NEW" | grep -v "^::debug"
rm -rf $S/out/artifact-content; mkdir -p $S/out/artifact-content; cp -r test-results/. $S/out/artifact-content/
echo; echo "# 4. What the artifact would hold: the beginning of the file"; f=$(find test-results -name error-context.md | head -1); head -60 "$f"
echo "..."; echo "headings: $(grep -E '^#+ ' "$f" | tr '\n' ';')"
