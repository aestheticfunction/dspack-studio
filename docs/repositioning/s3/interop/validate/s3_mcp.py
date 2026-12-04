"""S3 transcripts, MCP: every exchange the independent agent had with the authority's MCP endpoint, against the MCP
specification's own schema.json at the pinned commit (P0's work directory; the same schema as P0's check 6).

- each request against its method's request definition (server/discover, tools/list, tools/call);
- each response against its method's result response, and its result against the definition its resultType selects
  (DiscoverResult, ListToolsResult, CallToolResult). The response definitions alone are not enough here: a tools/call
  response's result is "InputRequiredResult or CallToolResult", and InputRequiredResult requires only a resultType, so
  a tool result without its content still passes the response definition (recorded below as a limitation);
- each tool result's structuredContent against the outputSchema that tool declared in the same run's tools/list;
- each answer not to be cached: HTTP no-store on every answer, and on the cacheable results (DiscoverResult,
  ListToolsResult) ttlMs 0 and cacheScope private. CallToolResult has no cache fields at this revision.

Controls first: a minimal valid response passes, and copies of the agent's own messages broken in one place each
(a tool result without content, a structuredContent with a wrong interface, a request without its tool name) fail.

    python -I s3_mcp.py WORK TRANSCRIPTS
"""
import copy, glob, json, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "..", "..", "protocol-check", "p0", "checks"))
from common import Results  # noqa: E402
from jsonschema import Draft202012Validator  # noqa: E402

work, transcripts = sys.argv[1], sys.argv[2]
schema = json.load(open(os.path.join(work, "mcp", "schema", "2026-07-28", "schema.json")))
r = Results("s3-mcp", work)


def problems(name, data):
    v = Draft202012Validator({"$schema": schema.get("$schema"), "$defs": schema["$defs"], "$ref": f"#/$defs/{name}"})
    return [f"{'/'.join(map(str, e.path)) or '(root)'}: {e.message[:160]}" for e in sorted(v.iter_errors(data), key=lambda e: list(e.path))[:4]]


def output_problems(declared, data):
    return [e.message[:160] for e in Draft202012Validator(declared).iter_errors(data)][:3]


REQUEST = {"server/discover": "DiscoverRequest", "tools/list": "ListToolsRequest", "tools/call": "CallToolRequest"}
RESULT = {"server/discover": "DiscoverResultResponse", "tools/list": "ListToolsResultResponse", "tools/call": "CallToolResultResponse"}
COMPLETE = {"server/discover": "DiscoverResult", "tools/list": "ListToolsResult", "tools/call": "CallToolResult"}
CACHEABLE = {"server/discover", "tools/list"}

entries = []
for path in sorted(glob.glob(os.path.join(transcripts, "*.json"))):
    doc = json.load(open(path))
    for e in doc["entries"]:
        if e["channel"] == "mcp":
            entries.append((os.path.basename(path), e))

# The tools as the agent's own tools/list answers declared them (each discovery transcript has one).
declared = {}
for _, e in entries:
    if e["request"]["body"]["method"] == "tools/list":
        declared = {t["name"]: t.get("outputSchema") for t in e["response"]["body"]["result"]["tools"]}
        break

good = {"jsonrpc": "2.0", "id": 1, "result": {"resultType": "complete", "ttlMs": 0, "cacheScope": "private", "tools": [{"name": "t", "inputSchema": {"type": "object"}}]}}
r.control("a minimal tools/list response", True, not problems("ListToolsResultResponse", good))
call = next((e for _, e in entries if e["request"]["body"]["method"] == "tools/call"), None)
if call:
    broken = copy.deepcopy(call["response"]["body"])
    del broken["result"]["content"]
    r.control("the agent's first tools/call result without its content, as a CallToolResult", False, not problems("CallToolResult", broken["result"]), "; ".join(problems("CallToolResult", broken["result"])))
    passes = not problems("CallToolResultResponse", broken)
    r.add("limitation: the same response, against CallToolResultResponse alone", "documented limitation: accepted (it matches InputRequiredResult)", "n/a",
          "accepted, as documented: hence each result is also checked against the definition its resultType selects" if passes else "now refused (the schema may have changed upstream)")
    req = copy.deepcopy(call["request"]["body"])
    del req["params"]["name"]
    r.control("the agent's first tools/call request without its tool name", False, not problems("CallToolRequest", req), "; ".join(problems("CallToolRequest", req)))
    name = call["request"]["body"]["params"]["name"]
    wrong = copy.deepcopy(call["response"]["body"]["result"]["structuredContent"])
    wrong["interface"] = "something-else"
    r.control(f"the agent's first {name} structuredContent with another interface, against its outputSchema", False, not output_problems(declared[name], wrong))
    r.control(f"the agent's first {name} structuredContent as received, against its outputSchema", True, not output_problems(declared[name], call["response"]["body"]["result"]["structuredContent"]))

for file, e in entries:
    req, res = e["request"]["body"], e["response"]["body"]
    method = req.get("method")
    where = f"{file} #{e['n']} {method}" + (f" {req['params']['name']}" if method == "tools/call" else "")
    p = problems(REQUEST.get(method, "JSONRPCRequest"), req)
    r.add(f"{where} request", f"valid {REQUEST.get(method, 'JSONRPCRequest')}", "fail" if p else "pass", "; ".join(p))
    name = "JSONRPCErrorResponse" if "error" in res else RESULT.get(method, "JSONRPCResultResponse")
    p = problems(name, res)
    r.add(f"{where} response", f"valid {name}", "fail" if p else "pass", "; ".join(p))
    result = res.get("result", {})
    if "result" in res:
        complete = COMPLETE.get(method)
        p = problems(complete, result) if complete and result.get("resultType") == "complete" else [f"resultType {result.get('resultType')!r}"]
        r.add(f"{where} result", f"resultType complete, valid {complete}", "fail" if p else "pass", "; ".join(p))
    fresh = e["response"]["headers"].get("cache-control") == "no-store" and (method not in CACHEABLE or (result.get("ttlMs") == 0 and result.get("cacheScope") == "private"))
    r.add(f"{where} caching", "HTTP no-store" + (", ttlMs 0, cacheScope private" if method in CACHEABLE else ""), "pass" if fresh else "fail")
    if method == "tools/call" and declared.get(req["params"]["name"]):
        errs = output_problems(declared[req["params"]["name"]], result.get("structuredContent"))
        r.add(f"{where} structuredContent", "matches the tool's own outputSchema", "fail" if errs else "pass", "; ".join(errs))

r.write(work)
