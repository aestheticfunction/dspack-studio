"""Check 2: the upstream specification test runners (specification/v1_0/test and specification/v0_9_1/test).

The runners are imported unmodified from the pinned checkout. Their ajv launcher ("yarn workspace ... exec ajv", which
needs the whole upstream monorepo installed) is replaced by the same ajv-cli 5.0.0 binary with the runner's own flags.

1. Self-test: each runner's own suite, as upstream runs it, so the harness is shown to work before it judges anything.
2. Composer: each case's messages and action messages through the runner's own validate_ajv, with the runner's
   schema map and catalog alias pointing at the catalog Composer's messages name.

    python -I spec_runner.py WORK
"""
import contextlib, importlib.util, io, json, os, re, subprocess, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import CASES_V1_0, CASES, RENDERER_ACTIONS_V1_0, Results, catalogs, first_line  # noqa: E402

work = sys.argv[1]
AJV = os.path.join(work, "npm", "node_modules", "ajv-cli", "dist", "index.js")
FORMATS = os.path.join(work, "npm", "node_modules", "ajv-formats")
real_run = subprocess.run


def run_with_pinned_ajv(cmd, *args, **kwargs):
    # The runners' commands: "yarn workspace <name> exec ajv validate ..." (v1_0) and "yarn run ajv validate ..."
    # (v0_9_1); only the launcher changes, never the arguments.
    if cmd and cmd[0] == "yarn" and "ajv" in cmd:
        rest = cmd[cmd.index("ajv") + 1:]
        rest = [FORMATS if x == "ajv-formats" else x for x in rest]
        cmd = ["node", AJV, *rest]
    return real_run(cmd, *args, **kwargs)


def load_runner(version):
    path = os.path.join(work, "a2ui", "specification", version, "test", "run_tests.py")
    spec = importlib.util.spec_from_file_location(f"runner_{version}", path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    mod.subprocess.run = run_with_pinned_ajv
    return mod


r = Results("spec-runner", work)
runners = {"v1_0": load_runner("v1_0"), "v0_9_1": load_runner("v0_9_1")}

# 1. Self-test: upstream's own suites.
for version, mod in runners.items():
    out = io.StringIO()
    code = 0
    with contextlib.redirect_stdout(out):
        try:
            mod.main()
        except SystemExit as e:
            code = e.code or 0
    text = out.getvalue()
    passed = re.search(r"Total Passed: (\d+)", text)
    failed = re.search(r"Total Failed: (\d+)", text)
    summary = f"passed {passed.group(1) if passed else '?'}, failed {failed.group(1) if failed else '?'}"
    r.control(f"upstream {version} runner on its own suite", True, code == 0 and failed is not None and failed.group(1) == "0", summary)

cats = catalogs(work)


def validate(mod, schema_name, data):
    with open(mod.TEMP_FILE, "w") as f:
        json.dump(data, f)
    try:
        ok, output = mod.validate_ajv(mod.SCHEMAS[schema_name], mod.TEMP_FILE, mod.SCHEMAS)
    finally:
        if os.path.exists(mod.TEMP_FILE):
            os.remove(mod.TEMP_FILE)
    return ok, output


def errors_of(output):
    """ajv-cli prints its errors as JavaScript object literals. Keep each error's path, keyword, parameters and
    message; drop the oneOf bookkeeping (each other message type's "required" and "must match exactly one"), so what
    remains is what this message breaks."""
    errs = re.findall(r"instancePath: '([^']*)',\s*schemaPath: '([^']*)',\s*keyword: '([^']*)',\s*params: (\{.*?\}),\s*message: (?:'|\")(.*?)(?:'|\")\s*\}", output, re.S)
    if not errs:
        return first_line(output)
    keep = []
    for path, schema_path, keyword, params, message in errs:
        if keyword == "oneOf" or (keyword == "required" and path == "" and re.search(r"missingProperty: '(createSurface|updateComponents|updateDataModel|deleteSurface|callRendererFunction|agentFunctionResponse|callFunction|functionResponse|action|error|callAgentFunction|functionResult)'", params)):
            continue
        s2 = f"{path or '/'} {keyword}: {message} {' '.join(params.split())}"
        if s2 not in keep:
            keep.append(s2)
    return f"{len(errs)} raw error(s); distinct: " + " | ".join(keep[:6]) if keep else f"{len(errs)} raw error(s), all oneOf bookkeeping"


def judge(ok, output):
    """pass; fail (the data broke the schema); or error (the schema itself could not be compiled with this catalog,
    so nothing about the data was learned)."""
    if ok:
        return "pass", ""
    if "is invalid" in output and "schema" in output.split("is invalid")[0][-400:]:
        return "error", "the schema could not compile: " + first_line(output.split("error:", 1)[-1])
    return "fail", errors_of(output)


# 2a. v0.9.1: the version Composer emits. The catalog alias serves Composer's own 0.9.1 Astryx catalog.
mod = runners["v0_9_1"]
astryx = cats[("astryx", "0.9.1")]
for schema_name, alias_path in mod.CATALOG_ALIASES.items():
    with open(mod.SCHEMAS[schema_name]) as f:
        schema_id = json.load(f)["$id"]
    with open(alias_path, "w") as f:
        json.dump({**astryx, "$id": schema_id.rsplit("/", 1)[0] + "/catalog.json"}, f)
try:
    for c in CASES:
        for i, m in enumerate(c["messages"]):
            kind = next(k for k in m if k != "version")
            ok, output = validate(mod, "server_to_client.json", m)
            r.add(f"{c['id']} message {i} {kind} as 0.9.1", "valid", *judge(ok, output))
        for a in c["actions"]:
            ok, output = validate(mod, "client_to_server.json", a["message"])
            r.add(f"{c['id']} action {a['name']} as 0.9.1", "valid", *judge(ok, output))
finally:
    mod.cleanup_catalog_alias()

# 2b. v1.0: Composer emits no 1.0 messages. The same messages, unchanged, against the 1.0 schemas with Composer's
# derived "1.0" catalog: this records how far today's output is from 1.0, not a transformation of it.
mod = runners["v1_0"]
alias_source = os.path.join(work, "composer-astryx-1.0-catalog.json")


def aliasable(catalog):
    # The runner serves "catalog.json" only for a catalog whose $id is an a2ui.org specification address (it rewrites
    # that address); Composer's catalog has its own $id, so its copy is given one first. Nothing else changes.
    return {**catalog, "$id": "https://a2ui.org/specification/v1_0/catalogs/composer-astryx/catalog.json"}


with open(alias_source, "w") as f:
    json.dump(aliasable(cats[("astryx", "1.0")]), f)
mod.setup_catalog_alias(alias_source)
try:
    for c in CASES:
        for i, m in enumerate(c["messages"]):
            kind = next(k for k in m if k != "version")
            ok, output = validate(mod, "agent_to_renderer.json", m)
            r.add(f"{c['id']} message {i} {kind} as 1.0", "invalid until P1 (Composer emits 0.9 messages)", *judge(ok, output))
        for a in c["actions"]:
            ok, output = validate(mod, "renderer_to_agent.json", a["message"])
            r.add(f"{c['id']} action {a['name']} as 1.0", "invalid until P2 (the renderer sends 0.9 actions)", *judge(ok, output))
    # P1b: the governed cases as Composer emits them in 1.0 (cases/instances.v1_0.json), with the same catalog.
    for c in CASES_V1_0:
        for i, m in enumerate(c["messages"]):
            kind = next(k for k in m if k != "version")
            ok, output = validate(mod, "agent_to_renderer.json", m)
            r.add(f"1.0 case {c['id']} message {i} {kind}", "valid", *judge(ok, output))
    # P2b: the renderer-generated 1.0 action messages (cases/actions.v1_0.json). The control: the first of them, put in
    # a 0.9 envelope, must be refused, so a 0.9 action is never counted as a 1.0 one.
    if RENDERER_ACTIONS_V1_0:
        first = RENDERER_ACTIONS_V1_0[0]["actions"][0]["message"]
        ok, output = validate(mod, "renderer_to_agent.json", first)
        r.control("a renderer-generated 1.0 action message, as sent", True, ok, first_line(output))
        ok, output = validate(mod, "renderer_to_agent.json", {**first, "version": "v0.9"})
        r.control("the same action message in a 0.9 envelope", False, ok, first_line(output))
    for c in RENDERER_ACTIONS_V1_0:
        for k, a in enumerate(c["actions"]):
            ok, output = validate(mod, "renderer_to_agent.json", a["message"])
            r.add(f"1.0 renderer action {c['composition']}/{c['scenario']} {a['name']} #{k}", "valid", *judge(ok, output))
finally:
    mod.cleanup_catalog_alias()

# 2c. Diagnostic only, never conformance: the same 1.0 validation with the catalog given $defs.anyFunction = false (no functions),
# the one gap that stops the 1.0 schemas compiling, so the next layer of differences P1 must close is visible.
diag = json.loads(json.dumps(cats[("astryx", "1.0")]))
diag.setdefault("$defs", {})["anyFunction"] = False  # "no functions": the schema nothing matches
with open(alias_source, "w") as f:
    json.dump(aliasable(diag), f)
mod.setup_catalog_alias(alias_source)
try:
    for c in CASES:
        for i, m in enumerate(c["messages"]):
            kind = next(k for k in m if k != "version")
            ok, output = validate(mod, "agent_to_renderer.json", m)
            r.add(f"diagnostic {c['id']} message {i} {kind} as 1.0", "diagnostic only", *judge(ok, output))
        for a in c["actions"][:1]:
            ok, output = validate(mod, "renderer_to_agent.json", a["message"])
            r.add(f"diagnostic {c['id']} action {a['name']} as 1.0", "diagnostic only", *judge(ok, output))
    # Second layer: also "version": "1.0", so what lies behind the version check (which stops ajv) is visible.
    for c in CASES:
        for i, m in enumerate(c["messages"]):
            kind = next(k for k in m if k != "version")
            ok, output = validate(mod, "agent_to_renderer.json", {**m, "version": "1.0"})
            r.add(f"diagnostic+version {c['id']} message {i} {kind} as 1.0", "diagnostic only", *judge(ok, output))
        for a in c["actions"][:1]:
            ok, output = validate(mod, "renderer_to_agent.json", {**a["message"], "version": "1.0"})
            r.add(f"diagnostic+version {c['id']} action {a['name']} as 1.0", "diagnostic only", *judge(ok, output))
finally:
    mod.cleanup_catalog_alias()

r.write(work)
