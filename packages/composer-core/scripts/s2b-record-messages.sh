#!/bin/bash
# Record the S2b message golden with the host as it was on main at 57bd911, before parseActionMessage existed.
# Usage: packages/composer-core/scripts/s2b-record-messages.sh   (from a checkout of this branch)
# host.ts and index.ts are replaced by their 57bd911 versions for the run, so the host-side half of messages.test.ts
# records the pre-change host. The working files are restored on exit, whatever happens.
set -e
cd "$(dirname "$0")/../src/compositions"
P=$(mktemp -d)
cp host.ts index.ts $P/
restore() { cp $P/host.ts $P/index.ts .; }
trap restore EXIT
git show 57bd911:packages/composer-core/src/compositions/host.ts > host.ts
git show 57bd911:packages/composer-core/src/compositions/index.ts > index.ts
git diff --quiet 57bd911 -- host.ts index.ts && echo "recording with host.ts and index.ts exactly as at 57bd911"
grep -q parseActionMessage host.ts && { echo "host.ts still delegates"; exit 1; }
(cd ../.. && S2B_RECORD=1 timeout 300 npx vitest run src/compositions/messages.test.ts -t "recorded before" 2>&1 | grep -E "×|Tests |→")
echo "recorded messages.golden.json with the pre-change host"
