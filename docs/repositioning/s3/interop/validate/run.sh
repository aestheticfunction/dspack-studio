#!/usr/bin/env bash
# S3: the independent agent's transcripts (../run/transcripts) through the official validators at the pinned commits,
# in P0's work directory (docs/repositioning/protocol-check/p0/setup.sh WORK): MCP's schema.json, A2UI's specification
# runners and a2ui-core, and AG-UI's own core, client and toolkit packages as this repository pins them.
#
#   bash docs/repositioning/s3/interop/validate/run.sh WORK            # check; exits 1 on a failure or a bad control
#   bash docs/repositioning/s3/interop/validate/run.sh WORK --record   # also record ../validation.json
#
# S3_TRANSCRIPTS=<dir> checks another run's transcripts (for example a fresh S3_INTEROP_OUT run). Read-only otherwise.
set -euo pipefail
W="$(cd "${1:?usage: run.sh WORK [--record]}" && pwd)"
HERE="$(cd "$(dirname "$0")" && pwd)"
T="${S3_TRANSCRIPTS:-$HERE/../run/transcripts}"
"$W/venv/bin/python" -I "$HERE/s3_mcp.py" "$W" "$T"
"$W/venv/bin/python" -I "$HERE/s3_a2ui.py" "$W" "$T"
node "$HERE/s3_agui.mjs" "$W" "$T"
if [ "${2:-}" = "--record" ]; then
  python3 -I "$HERE/summarize.py" "$W" "$T" "$HERE/../validation.json"
else
  python3 -I "$HERE/summarize.py" "$W" "$T"
fi
