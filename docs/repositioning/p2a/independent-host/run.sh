#!/usr/bin/env bash
# Independent host (P2a): upstream @a2ui/web_core and @a2ui/react, as pinned in packages/a2ui-ingest, render the seven
# committed P0 cases with Composer's Astryx adapter registry, outside Composer's application shell. A real browser
# types each action's carried values, presses the rendered button, and compares the dispatched payload with the
# payload Composer records for the same case. Read-only; nothing in the repository is written.
#
#   bash docs/repositioning/p2a/independent-host/run.sh WORK
#
# Run from the repository root after `pnpm install`; needs Playwright's Chromium.
set -euo pipefail
W="$(mkdir -p "${1:?usage: run.sh WORK}" && cd "$1" && pwd)/independent-host"
HERE="$(cd "$(dirname "$0")" && pwd)"
REPO="$(cd "$HERE/../../../.." && pwd)"
mkdir -p "$W"
node "$REPO/docs/repositioning/protocol-check/emit-all.mjs" "$REPO" "$W" >/dev/null
node -e 'const fs=require("fs");const d=JSON.parse(fs.readFileSync(process.argv[1]));fs.writeFileSync(process.argv[2],JSON.stringify(d.catalogs["0.9.1"]))' "$W/emitted-astryx.json" "$W/catalog.json"
cp "$REPO/docs/repositioning/protocol-check/p0/cases/instances.json" "$HERE/entry.tsx" "$HERE/index.html" "$HERE/drive.cjs" "$W/"
ESBUILD="$(ls "$REPO"/node_modules/.pnpm/esbuild@*/node_modules/esbuild/bin/esbuild | head -1)"
# pnpm keeps each package's dependencies beside it: resolve as Composer does, then from the renderer packages.
NODE_PATH="$REPO/apps/composer/node_modules:$REPO/packages/a2ui-ingest/node_modules:$REPO/packages/astryx-renderers/node_modules:$REPO/node_modules" \
  "$ESBUILD" "$W/entry.tsx" --bundle --format=esm --jsx=automatic --loader:.json=json --outfile="$W/bundle.js" --log-level=warning
node "$W/drive.cjs" > "$W/result.json"
node -e '
const r = JSON.parse(require("fs").readFileSync(process.argv[1]));
const acts = r.cases.flatMap((c) => c.actions);
for (const c of r.cases) console.log(`${c.id}: ${c.rendered ? "rendered" : "NOT RENDERED"}, ${c.hosts} upstream hosts, actions ${c.actions.filter((a) => a.ok).length}/${c.actions.length}`);
for (const a of acts.filter((a) => !a.ok)) console.log(`  ${a.component}: ${a.diffs.join("; ")}`);
// A2UI carries a private value in clear: only the record Composer keeps redacts it (decision 119).
console.log(`synthetic private value in the dispatched payload: ${acts.filter((a) => a.privateOnWire).map((a) => a.component).join(", ") || "none"}`);
console.log(`actions ok ${acts.filter((a) => a.ok).length} / ${acts.length}; page errors ${r.errors.length}`);
process.exit(acts.every((a) => a.ok) && r.cases.every((c) => c.rendered) && r.errors.length === 0 ? 0 : 1);
' "$W/result.json"
