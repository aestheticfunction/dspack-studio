#!/usr/bin/env bash
# Protocol P0: prepare the pinned upstream A2UI checkout and the independent validators in a work directory outside
# the repository. Nothing here is installed into the Composer workspace or its lockfile.
#
#   bash docs/repositioning/protocol-check/p0/setup.sh /path/to/workdir
#
# Needs git, python3 (3.11+), node and npm, curl, unzip and sha256sum. Downloads: the pinned upstream commit, PyPI
# packages, three npm packages and the Dart SDK (checksum verified).
set -euo pipefail
W="${1:?usage: setup.sh WORKDIR}"
HERE="/tmp/claude-0/-home-user/28770dab-54ea-5a39-8a72-13428763122b/scratchpad/c3/docs/repositioning/protocol-check/p0"
PIN="$HERE/pin.json"
COMMIT="$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1]))["upstream"]["commit"])' "$PIN")"
mkdir -p "$W"
cd "$W"

# 1. Upstream at the pinned commit, and every pinned file's hash.
if [ ! -d a2ui/.git ]; then git clone -q https://github.com/a2ui-project/a2ui a2ui; fi
git -C a2ui fetch -q origin "$COMMIT" 2>/dev/null || true
git -C a2ui -c advice.detachedHead=false checkout -q "$COMMIT"
python3 - "$PIN" a2ui <<'EOF'
import hashlib, json, sys
pin = json.load(open(sys.argv[1])); root = sys.argv[2]; bad = []
for f, h in pin["files"].items():
    got = hashlib.sha256(open(f"{root}/{f}", "rb").read()).hexdigest()
    if got != h: bad.append(f)
if bad: sys.exit("pinned file hashes differ: " + ", ".join(bad))
print(f"upstream {pin['upstream']['commit'][:12]}: {len(pin['files'])} pinned files verified")
EOF

# 1b. The MCP specification at its pinned commit (schema only), for the transport check of the agent interface.
MCP_COMMIT="$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1]))["transport"]["mcp"]["commit"])' "$PIN")"
if [ ! -d mcp/.git ]; then git clone -q --filter=blob:none --no-checkout https://github.com/modelcontextprotocol/modelcontextprotocol mcp; fi
git -C mcp fetch -q origin "$MCP_COMMIT" 2>/dev/null || true
git -C mcp -c advice.detachedHead=false checkout -q "$MCP_COMMIT" -- schema/2026-07-28/schema.json
python3 - "$PIN" mcp <<'PYEOF'
import hashlib, json, sys
m = json.load(open(sys.argv[1]))["transport"]["mcp"]
got = hashlib.sha256(open(f"{sys.argv[2]}/{m['schema']}", "rb").read()).hexdigest()
if got != m["schemaSha256"]: sys.exit(f"MCP schema hash differs: {got}")
print(f"mcp {m['commit'][:12]}: schema verified")
PYEOF

# 2. Python a2ui-core (strict), built from the pinned checkout, with the schema engine.
if [ ! -x venv/bin/python ]; then python3 -m venv venv; fi
venv/bin/pip -q install --upgrade pip >/dev/null
# regex: Unicode-property patterns (UAX #31 extension keys) for jsonschema; checks/unicode_regex.py.
venv/bin/pip -q install ./a2ui/python/a2ui_core "jsonschema==4.26.0" "referencing==0.37.0" "pyyaml==6.0.4" "regex==2026.9.29"

# 3. Node validators: web_core at the pinned version, and the spec runner's ajv.
mkdir -p npm
( cd npm && [ -f package.json ] || npm init -y >/dev/null; npm i -s --no-audit --no-fund @a2ui/web_core@0.16.1 ajv-cli@5.0.0 ajv-formats@3.0.1 )

echo "validators (without Dart) ready in $W"
