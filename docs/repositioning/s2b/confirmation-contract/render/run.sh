#!/usr/bin/env bash
# The renderer evidence for the reviewed confirmations (../README.md, "Renderer evidence"). From the repository root:
#   bash docs/repositioning/s2b/confirmation-contract/render/run.sh
# 1. The authority's legitimate journeys (apps/authority/test/s2b-contract.test.ts), both A2UI versions, writing each
#    emitted confirmation and the server's snapshot to ./emitted.
# 2. One page per confirmation, and four doctored negative controls, built with Composer's own canvas (build.mjs).
# 3. Chromium, through the preinstalled Playwright, checks each page (check.cjs): results.json, aria/, shots/.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
root="$(cd "$here/../../../../.." && pwd)"
rm -rf "$here/emitted" "$here/pages" "$here/aria" "$here/shots" "$here/results.json"
(cd "$root/apps/authority" && CONFIRMATION_RENDER_OUT="$here/emitted" npx vitest run test/s2b-contract.test.ts -t "legitimate journeys")
node "$here/build.mjs"
node "$here/check.cjs"
