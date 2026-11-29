"""Check 3: Python a2ui-core, built from the pinned commit, with STRICT_VALIDATION (unknown properties, dangling
references, orphans and a missing root are errors).

- Catalogs: every derived catalog loaded as its declared version.
- Messages: each case's creation batch processed against the 0.9.1 Astryx catalog it names.
- Action payloads: each action message parsed by a2ui-core's own message models, 0.9 and 1.0.

    python -I core_strict.py WORK
"""
import copy, json, os, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import CASES, CASES_V1_0, Results, catalogs, short  # noqa: E402

from pydantic import TypeAdapter  # a2ui-core's own dependency
from a2ui.core.catalog import Catalog
from a2ui.core.processing import MessageProcessor, MessageProcessorOptions
from a2ui.core.validation import STRICT_VALIDATION
from a2ui.core.schema.v0_9.client_to_server import ClientToServerMessage
from a2ui.core.schema.v1_0.renderer_to_agent import RendererToAgentMessage

work = sys.argv[1]
r = Results("python-a2ui-core", work)
action_09 = TypeAdapter(ClientToServerMessage)
action_10 = TypeAdapter(RendererToAgentMessage)


def process(catalog, messages):
    mp = MessageProcessor([catalog], options=MessageProcessorOptions(validation_config=STRICT_VALIDATION))
    mp.process_messages(copy.deepcopy(messages))


def attempt(fn):
    try:
        fn()
        return True, ""
    except Exception as e:  # the processor raises its own validation errors
        return False, short(e)


# Controls: upstream's basic 0.9.1 catalog with a minimal valid surface; then the same surface with an unknown
# property on a component, which strict validation must refuse.
basic = json.load(open(os.path.join(work, "a2ui", "catalogs", "basic", "v0_9_1", "catalog.json")))
basic_cat = Catalog.from_json(basic, protocol_version="0.9")
good = [
    {"version": "v0.9", "createSurface": {"surfaceId": "control", "catalogId": basic["catalogId"]}},
    {"version": "v0.9", "updateComponents": {"surfaceId": "control", "components": [{"id": "root", "component": "Text", "text": "Hello"}]}},
]
bad = copy.deepcopy(good)
bad[1]["updateComponents"]["components"][0]["notAProperty"] = True
ok, detail = attempt(lambda: process(basic_cat, good))
r.control("upstream basic 0.9.1 catalog, minimal surface", True, ok, detail)
ok, detail = attempt(lambda: process(basic_cat, bad))
r.control("the same surface with an unknown component property", False, ok, detail)
ok, detail = attempt(lambda: action_09.validate_python({"version": "v0.9", "action": {"name": "x", "surfaceId": "s", "sourceComponentId": "c", "timestamp": "2026-11-29T00:00:00Z", "context": {}}}))
r.control("a minimal 0.9 action message", True, ok, detail)
ok, detail = attempt(lambda: action_09.validate_python({"version": "v0.9", "action": {"name": "x"}}))
r.control("a 0.9 action message without its surface", False, ok, detail)

loaded = {}
for (ref, v), doc in sorted(catalogs(work).items()):
    ok, detail = attempt(lambda: loaded.__setitem__((ref, v), Catalog.from_json(doc, protocol_version="1.0" if v == "1.0" else "0.9")))
    r.add(f"catalog {ref} {v} loads", "loads", "pass" if ok else "fail", detail or ("declares no protocolVersion: read as " + ("1.0 only because the loader was told so" if v == "1.0" else "0.9")) if not doc.get("protocolVersion") else detail)

# A documented limitation, recorded rather than worked around: a2ui-core checks a 1.0 component against the catalog
# component's own schema, and 1.0 component schemas are open (the message envelope closes them), so an unknown
# property passes its strict processing even with upstream's own basic v1 catalog. Its pass on 1.0 instances is
# therefore never taken as envelope validation; the spec runner (ajv, agent_to_renderer.json) is.
basic_v1 = json.load(open(os.path.join(work, "a2ui", "catalogs", "basic", "v1", "catalog.json")))
probe = [
    {"version": "1.0", "createSurface": {"surfaceId": "limitation", "catalogId": basic_v1["catalogId"]}},
    {"version": "1.0", "updateComponents": {"surfaceId": "limitation", "components": [{"id": "root", "component": "Text", "text": "Hello", "notAProperty": True}]}},
]
ok, detail = attempt(lambda: process(Catalog.from_json(basic_v1, protocol_version="1.0"), probe))
r.add("limitation: a 1.0 instance with an unknown property, upstream basic v1 catalog", "documented limitation: accepted here; refused by the envelope (spec runner)", "n/a",
      ("accepted by strict processing, as documented" if ok else f"now refused: {detail} (the limitation may be fixed upstream)"))

astryx = loaded.get(("astryx", "0.9.1"))
for c in CASES:
    if astryx is None:
        r.add(f"{c['id']} creation batch as 0.9.1", "processed", "error", "the 0.9.1 Astryx catalog did not load")
        continue
    ok, detail = attempt(lambda: process(astryx, c["messages"]))
    r.add(f"{c['id']} creation batch as 0.9.1", "processed", "pass" if ok else "fail", detail)
    for a in c["actions"]:
        ok, detail = attempt(lambda: action_09.validate_python(a["message"]))
        r.add(f"{c['id']} action {a['name']} as 0.9", "valid", "pass" if ok else "fail", detail)
        ok, detail = attempt(lambda: action_10.validate_python(a["message"]))
        r.add(f"{c['id']} action {a['name']} as 1.0", "invalid until P2 (the renderer sends 0.9 actions)", "pass" if ok else "fail", detail)
    r.add(f"{c['id']} creation batch as 1.0", "n/a", "n/a", "Composer emits no 1.0 surface messages (emitSurface has no version parameter); P1")

# P1b: the governed cases as Composer emits them in 1.0, processed strictly with the 1.0 Astryx catalog. Controls on
# upstream's basic v1 catalog: a minimal 1.0 surface is processed; a type mismatch is refused. (An unknown property is
# the documented limitation above, so it is not a control.)
if CASES_V1_0:
    bv1 = Catalog.from_json(basic_v1, protocol_version="1.0")
    good_v1 = [
        {"version": "1.0", "createSurface": {"surfaceId": "control-v1", "catalogId": basic_v1["catalogId"]}},
        {"version": "1.0", "updateComponents": {"surfaceId": "control-v1", "components": [{"id": "root", "component": "Text", "text": {"@path": "/name"}}]}},
    ]
    wrong_v1 = copy.deepcopy(good_v1)
    wrong_v1[1]["updateComponents"]["components"][0]["text"] = 5
    ok, detail = attempt(lambda: process(bv1, good_v1))
    r.control("upstream basic v1 catalog, minimal 1.0 surface", True, ok, detail)
    ok, detail = attempt(lambda: process(bv1, wrong_v1))
    r.control("the same 1.0 surface with a type mismatch", False, ok, detail)
    astryx_v1 = loaded.get(("astryx", "1.0"))
    for c in CASES_V1_0:
        if astryx_v1 is None:
            r.add(f"1.0 case {c['id']} creation batch", "processed", "error", "the 1.0 Astryx catalog did not load")
            continue
        ok, detail = attempt(lambda: process(astryx_v1, c["messages"]))
        r.add(f"1.0 case {c['id']} creation batch", "processed", "pass" if ok else "fail", detail)

r.write(work)
