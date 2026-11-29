"""Check 6 (transport, separate from A2UI conformance): the local agent interface's messages against the MCP schema.

Reads ../agent-interface/transcript.json, the exchange the independent test agent had with the interface
(agent-interface.test.ts keeps it current), and validates with the MCP specification's own schema.json at the pinned
commit:
- each request against its method's request definition (server/discover, tools/list, tools/call), else JSONRPCRequest;
- each response against its method's result response, or JSONRPCErrorResponse (and UnsupportedProtocolVersionError);
- each tool result's structuredContent against the outputSchema the tool itself declared in tools/list.

This checks message shape only. No MCP SDK, client or server is involved, and nothing is sent over a network.

    python -I mcp_transport.py WORK
"""
import json, os, sys
from jsonschema import Draft202012Validator

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import Results  # noqa: E402

work = sys.argv[1]
here = os.path.dirname(os.path.abspath(__file__))
schema = json.load(open(os.path.join(work, "mcp", "schema", "2026-07-28", "schema.json")))
transcript = json.load(open(os.path.join(here, "..", "agent-interface", "transcript.json")))
r = Results("mcp-transport", work)


def validator(name):
    return Draft202012Validator({"$schema": schema.get("$schema"), "$defs": schema["$defs"], "$ref": f"#/$defs/{name}"})


def problems(name, data):
    errs = sorted(validator(name).iter_errors(data), key=lambda e: list(e.path))
    return [f"{'/'.join(map(str, e.path)) or '(root)'}: {e.message[:160]}" for e in errs[:4]]


REQUEST = {"server/discover": "DiscoverRequest", "tools/list": "ListToolsRequest", "tools/call": "CallToolRequest"}
RESULT = {"server/discover": "DiscoverResultResponse", "tools/list": "ListToolsResultResponse", "tools/call": "CallToolResultResponse"}

# Controls: a minimal valid tools/list response passes; one whose tool lacks its inputSchema does not.
good = {"jsonrpc": "2.0", "id": 1, "result": {"resultType": "complete", "ttlMs": 0, "cacheScope": "private", "tools": [{"name": "t", "inputSchema": {"type": "object"}}]}}
r.control("a minimal tools/list response", True, not problems("ListToolsResultResponse", good))
bad = json.loads(json.dumps(good))
del bad["result"]["tools"][0]["inputSchema"]
r.control("the same response with a tool missing its inputSchema", False, not problems("ListToolsResultResponse", bad), "; ".join(problems("ListToolsResultResponse", bad)))

declared = {}
for n, ex in enumerate(transcript):
    req, res = ex["request"], ex["response"]
    method = req.get("method")
    name = REQUEST.get(method, "JSONRPCRequest")
    p = problems(name, req)
    if ex.get("negative"):
        # A deliberate negative case: the request must be invalid, and the server must have refused it.
        r.add(f"exchange {n + 1} {method} request (negative: {ex['negative']})", f"invalid {name}, refused", "pass" if p and "error" in res else "fail", "; ".join(p) or "the request was valid")
    else:
        r.add(f"exchange {n + 1} {method} request", f"valid {name}", "fail" if p else "pass", "; ".join(p))
    if "error" in res:
        name = "UnsupportedProtocolVersionError" if res["error"].get("code") == -32022 else "JSONRPCErrorResponse"
    else:
        name = RESULT.get(method, "JSONRPCResultResponse")
    p = problems(name, res)
    r.add(f"exchange {n + 1} {method} response", f"valid {name}", "fail" if p else "pass", "; ".join(p))
    if method == "tools/list" and "result" in res:
        declared = {t["name"]: t.get("outputSchema") for t in res["result"]["tools"]}
    if method == "tools/call" and "result" in res and declared.get(req["params"]["name"]):
        out = res["result"].get("structuredContent")
        errs = [e.message[:160] for e in Draft202012Validator(declared[req["params"]["name"]]).iter_errors(out)]
        r.add(f"exchange {n + 1} {req['params']['name']} structuredContent", "matches the tool's own outputSchema", "fail" if errs else "pass", "; ".join(errs[:3]))

r.write(work)
