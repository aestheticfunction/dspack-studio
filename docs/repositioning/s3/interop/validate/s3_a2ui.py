"""S3 transcripts, A2UI: every surface message the authority sent the independent agent (as JSON, and inside each AG-UI
run's generate_a2ui result) and every action message the agent relayed, against the official A2UI validators at the
pinned commit (P0's work directory), with the catalog the authority itself served in that run.

1. The upstream specification test runners (specification/v0_9_1/test and v1_0/test), unmodified, through their own
   validate_ajv with the pinned ajv-cli: server_to_client / client_to_server (0.9.1) and agent_to_renderer /
   renderer_to_agent (1.0), with the runner's catalog alias pointing at the served catalog. The runners' own suites
   are run first as controls.
2. Python a2ui-core, built from the pinned commit, with STRICT_VALIDATION: each surface's batch processed against the
   served catalog loaded with upstream's Catalog.from_json; each action parsed by its own message models. For 1.0,
   P0's documented limitation holds (1.0 component schemas are open, so an unknown property passes strict processing):
   the envelope check is the runner's (1).

Negative controls on the agent's own messages: an unknown component property, and an action without its surface, are
refused in each version.

    python -I s3_a2ui.py WORK TRANSCRIPTS
"""
import contextlib, copy, glob, importlib.util, io, json, os, re, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "..", "..", "protocol-check", "p0", "checks"))
from common import Results, first_line, short  # noqa: E402
from pydantic import TypeAdapter  # noqa: E402
from a2ui.core.catalog import Catalog  # noqa: E402
from a2ui.core.processing import MessageProcessor, MessageProcessorOptions  # noqa: E402
from a2ui.core.validation import STRICT_VALIDATION  # noqa: E402
from a2ui.core.schema.v0_9.client_to_server import ClientToServerMessage  # noqa: E402
from a2ui.core.schema.v1_0.renderer_to_agent import RendererToAgentMessage  # noqa: E402

work, transcripts = sys.argv[1], sys.argv[2]
r = Results("s3-a2ui", work)
AJV = os.path.join(work, "npm", "node_modules", "ajv-cli", "dist", "index.js")
FORMATS = os.path.join(work, "npm", "node_modules", "ajv-formats")
real_run = subprocess.run


def run_with_pinned_ajv(cmd, *args, **kwargs):
    # As P0's spec_runner: only the runners' launcher changes ("yarn ... ajv" to the pinned ajv-cli), never the arguments.
    if cmd and cmd[0] == "yarn" and "ajv" in cmd:
        rest = cmd[cmd.index("ajv") + 1:]
        cmd = ["node", AJV, *[FORMATS if x == "ajv-formats" else x for x in rest]]
    return real_run(cmd, *args, **kwargs)


def load_runner(version):
    path = os.path.join(work, "a2ui", "specification", version, "test", "run_tests.py")
    spec = importlib.util.spec_from_file_location(f"runner_{version}", path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    mod.subprocess.run = run_with_pinned_ajv
    return mod


def validate(mod, schema_name, data):
    with open(mod.TEMP_FILE, "w") as f:
        json.dump(data, f)
    try:
        return mod.validate_ajv(mod.SCHEMAS[schema_name], mod.TEMP_FILE, mod.SCHEMAS)
    finally:
        if os.path.exists(mod.TEMP_FILE):
            os.remove(mod.TEMP_FILE)


def judge(ok, output):
    if ok:
        return "pass", ""
    if "is invalid" in output and "schema" in output.split("is invalid")[0][-400:]:
        return "error", "the schema could not compile: " + first_line(output.split("error:", 1)[-1])
    errs = re.findall(r"instancePath: '([^']*)',\s*schemaPath: '[^']*',\s*keyword: '([^']*)'", output)
    return "fail", "; ".join(f"{p or '/'} {k}" for p, k in errs if k != "oneOf")[:400] or first_line(output)


def attempt(fn):
    try:
        fn()
        return True, ""
    except Exception as e:
        return False, short(e)


# ---- The subjects, from the transcripts ----------------------------------------------------------------------------

catalogs, surfaces, actions = {}, {}, {}
for path in sorted(glob.glob(os.path.join(transcripts, "*.json"))):
    doc = json.load(open(path))
    v, name = doc["protocolVersion"], os.path.basename(path)
    for e in doc["entries"]:
        p, body = e["request"]["path"], e["response"]["body"]
        if p == f"/agent/v1/catalogs/{v}":
            catalogs[v] = body["result"]["catalog"]
        elif p.endswith("/surfaces") and e["response"]["status"] == 200:
            if "events" in body:
                result = next(x for x in body["events"] if x["type"] == "TOOL_CALL_RESULT")
                msgs, how = json.loads(result["content"])["a2ui_operations"], "AG-UI"
            else:
                msgs, how = body["result"]["messages"], "JSON"
            surfaces.setdefault(v, []).append((f"{name} #{e['n']} ({how})", msgs))
        elif p.endswith("/actions"):
            actions.setdefault(v, []).append((f"{name} #{e['n']}" + (" (tampered control)" if "tampered" in e["step"] else ""), e["request"]["body"]))

# ---- 1. The upstream specification runners -------------------------------------------------------------------------

runners = {"v1_0": load_runner("v1_0"), "v0_9_1": load_runner("v0_9_1")}
for version, mod in runners.items():
    out = io.StringIO()
    code = 0
    with contextlib.redirect_stdout(out):
        try:
            mod.main()
        except SystemExit as e:
            code = e.code or 0
    failed = re.search(r"Total Failed: (\d+)", out.getvalue())
    r.control(f"upstream {version} runner on its own suite", True, code == 0 and failed is not None and failed.group(1) == "0", first_line(out.getvalue()[-200:]))

unknown_prop = lambda msgs: next(  # noqa: E731
    {**m, "updateComponents": {**m["updateComponents"], "components": [{**m["updateComponents"]["components"][0], "notAProperty": True}, *m["updateComponents"]["components"][1:]]}}
    for m in msgs if "updateComponents" in m
)
no_surface = lambda a: {**a, "action": {k: x for k, x in a["action"].items() if k != "surfaceId"}}  # noqa: E731

# 0.9.1: the runner's catalog aliases serve the catalog the authority served.
mod = runners["v0_9_1"]
if "0.9.1" in catalogs:
    for schema_name, alias_path in mod.CATALOG_ALIASES.items():
        schema_id = json.load(open(mod.SCHEMAS[schema_name]))["$id"]
        with open(alias_path, "w") as f:
            json.dump({**catalogs["0.9.1"], "$id": schema_id.rsplit("/", 1)[0] + "/catalog.json"}, f)
    try:
        first = surfaces["0.9.1"][0][1]
        ok, output = validate(mod, "server_to_client.json", unknown_prop(first))
        r.control("0.9.1: an agent-received updateComponents with an unknown component property (runner)", False, ok, first_line(output))
        ok, output = validate(mod, "client_to_server.json", no_surface(actions["0.9.1"][0][1]))
        r.control("0.9.1: a relayed action without its surfaceId (runner)", False, ok, first_line(output))
        for where, msgs in surfaces["0.9.1"]:
            for i, m in enumerate(msgs):
                kind = next(k for k in m if k != "version")
                r.add(f"0.9.1 {where} message {i} {kind}", "valid server_to_client", *judge(*validate(mod, "server_to_client.json", m)))
        for where, a in actions["0.9.1"]:
            r.add(f"0.9.1 {where} action {a['action']['name']}", "valid client_to_server", *judge(*validate(mod, "client_to_server.json", a)))
    finally:
        mod.cleanup_catalog_alias()

# 1.0: the served catalog, given an a2ui.org specification $id so the runner serves it (as P0 does); nothing else changes.
mod = runners["v1_0"]
if "1.0" in catalogs:
    alias_source = os.path.join(work, "s3-served-1.0-catalog.json")
    with open(alias_source, "w") as f:
        json.dump({**catalogs["1.0"], "$id": "https://a2ui.org/specification/v1_0/catalogs/composer-astryx/catalog.json"}, f)
    mod.setup_catalog_alias(alias_source)
    try:
        first = surfaces["1.0"][0][1]
        ok, output = validate(mod, "agent_to_renderer.json", unknown_prop(first))
        r.control("1.0: an agent-received updateComponents with an unknown component property (runner)", False, ok, first_line(output))
        ok, output = validate(mod, "renderer_to_agent.json", no_surface(actions["1.0"][0][1]))
        r.control("1.0: a relayed action without its surfaceId (runner)", False, ok, first_line(output))
        ok, output = validate(mod, "renderer_to_agent.json", {**actions["1.0"][0][1], "version": "v0.9"})
        r.control("1.0: a relayed action in a 0.9 envelope (runner)", False, ok, first_line(output))
        for where, msgs in surfaces["1.0"]:
            for i, m in enumerate(msgs):
                kind = next(k for k in m if k != "version")
                r.add(f"1.0 {where} message {i} {kind}", "valid agent_to_renderer", *judge(*validate(mod, "agent_to_renderer.json", m)))
        for where, a in actions["1.0"]:
            r.add(f"1.0 {where} action {a['action']['name']}", "valid renderer_to_agent", *judge(*validate(mod, "renderer_to_agent.json", a)))
    finally:
        mod.cleanup_catalog_alias()

# ---- 2. Python a2ui-core, strict -----------------------------------------------------------------------------------


def process(catalog, messages):
    MessageProcessor([catalog], options=MessageProcessorOptions(validation_config=STRICT_VALIDATION)).process_messages(copy.deepcopy(messages))


models = {"0.9.1": TypeAdapter(ClientToServerMessage), "1.0": TypeAdapter(RendererToAgentMessage)}
for v in ("0.9.1", "1.0"):
    if v not in catalogs:
        continue
    ok, detail = attempt(lambda: Catalog.from_json(catalogs[v], protocol_version="1.0" if v == "1.0" else "0.9"))
    r.add(f"{v} served catalog loads (a2ui-core)", "loads", "pass" if ok else "fail", detail)
    if not ok:
        continue
    cat = Catalog.from_json(catalogs[v], protocol_version="1.0" if v == "1.0" else "0.9")
    if v == "0.9.1":
        ok, detail = attempt(lambda: process(cat, [surfaces[v][0][1][0], unknown_prop(surfaces[v][0][1])]))
        r.control("0.9.1: the same unknown component property, strict processing", False, ok, detail)
    ok, detail = attempt(lambda: models[v].validate_python(no_surface(actions[v][0][1])))
    r.control(f"{v}: a relayed action without its surfaceId (a2ui-core models)", False, ok, detail)
    for where, msgs in surfaces[v]:
        ok, detail = attempt(lambda: process(cat, msgs))
        r.add(f"{v} {where} batch, strict", "processed" + (" (1.0: component schemas open, see P0)" if v == "1.0" else ""), "pass" if ok else "fail", detail)
    for where, a in actions[v]:
        ok, detail = attempt(lambda: models[v].validate_python(a))
        r.add(f"{v} {where} action {a['action']['name']} (a2ui-core models)", "valid", "pass" if ok else "fail", detail)

r.write(work)
