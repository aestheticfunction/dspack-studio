#!/usr/bin/env bash
# Protocol P0: run the five independent A2UI checks against what Composer emits now, plus the transport check of the
# local agent interface, and compare with the baseline.
#
#   bash docs/repositioning/protocol-check/p0/setup.sh WORK     # once: pinned upstream and validators
#   bash docs/repositioning/protocol-check/p0/run.sh WORK       # each run
#   bash docs/repositioning/protocol-check/p0/run.sh WORK --write-baseline
#
# Run from the repository root after `pnpm install`. Read-only: it changes no emitter, renderer, definition or golden.
set -euo pipefail
W="$(cd "${1:?usage: run.sh WORK [--write-baseline]}" && pwd)"
HERE="$(cd "$(dirname "$0")" && pwd)"
REPO="$(cd "$HERE/../../../.." && pwd)"
PY="$W/venv/bin/python"

# The subjects: the catalogs dspack-emit derives now (with the exact build composer-core pins). The governed-instance
# cases are committed (cases/instances.json) and kept current by protocol-cases.test.ts.
node "$REPO/docs/repositioning/protocol-check/emit-all.mjs" "$REPO" "$W" >/dev/null

"$PY" -I "$HERE/checks/catalog_schema.py" "$W"
"$PY" -I "$HERE/checks/spec_runner.py" "$W"
"$PY" -I "$HERE/checks/core_strict.py" "$W"
node "$HERE/checks/webcore.mjs" "$W"
"$PY" -I "$HERE/checks/dart_lint.py" "$W"
# Transport (a separate category): the local agent interface's messages against the pinned MCP schema.
"$PY" -I "$HERE/checks/mcp_transport.py" "$W"

# Baselines: baseline.json (P0, dspack-emit 0.7.0), baseline.p1a.json (P1a, 0.8.0: the 1.0 catalog) and
# baseline.p1b.json (P1b, 0.9.0: governed 1.0 messages) are kept unchanged as historical evidence; baseline.p2b.json is
# the current one (P2b: renderer-generated 1.0 action messages, cases/actions.v1_0.json). A run is compared with the
# current baseline, and its distance from each historical one is counted. --write-baseline records the current
# baseline only.
if [ "${2:-}" = "--write-baseline" ]; then
  python3 "$HERE/summarize.py" "$W" "$HERE/baseline.p2b.json" --write
else
  python3 "$HERE/summarize.py" "$W" "$HERE/baseline.p2b.json" --history "$HERE/baseline.json" --history "$HERE/baseline.p1a.json" --history "$HERE/baseline.p1b.json"
fi
