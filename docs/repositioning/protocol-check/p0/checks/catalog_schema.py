"""Check 1: the official A2UI 1.0 catalog definition schema (specification/v1_0/json/catalog_definition.json).

Validates the catalogs dspack-emit derives for "1.0" against it. There is no catalog definition schema for 0.9.1 in
the specification, so the 0.9.1 catalogs are n/a here; they are covered by the processors in checks 3 to 5.

    python -I catalog_schema.py WORK
"""
import copy, json, os, sys
from jsonschema import Draft202012Validator
from referencing import Registry, Resource

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import Results, catalogs  # noqa: E402

work = sys.argv[1]
spec = os.path.join(work, "a2ui", "specification", "v1_0", "json")
defn = json.load(open(os.path.join(spec, "catalog_definition.json")))
common_types = json.load(open(os.path.join(spec, "common_types.json")))
registry = Registry().with_resources([(r["$id"], Resource.from_contents(r)) for r in (defn, common_types)])
validator = Draft202012Validator(defn, registry=registry)
r = Results("catalog-schema", work)


def errors(doc):
    return sorted(validator.iter_errors(doc), key=lambda e: list(e.path))


def describe(errs):
    seen, out = set(), []
    for e in errs:
        key = ("/".join(map(str, e.path)) or "(root)", e.message[:160])
        if key in seen:
            continue
        seen.add(key)
        out.append(f"{key[0]}: {key[1]}")
    return f"{len(errs)} error(s): " + " | ".join(out[:6])


# Controls: upstream's own basic catalog is valid; the same catalog without its required catalogId is not.
basic = json.load(open(os.path.join(work, "a2ui", "catalogs", "basic", "v1", "catalog.json")))
r.control("upstream basic v1 catalog", True, not errors(basic))
broken = copy.deepcopy(basic)
broken.pop("catalogId", None)
r.control("upstream basic v1 catalog without catalogId", False, not errors(broken), describe(errors(broken)))

for (ref, v), cat in sorted(catalogs(work).items()):
    subject = f"catalog {ref} {v}"
    if v != "1.0":
        r.add(subject, "n/a", "n/a", "the specification publishes no catalog definition schema for 0.9.1")
        continue
    errs = errors(cat)
    r.add(subject, "valid final 1.0 catalog", "pass" if not errs else "fail", describe(errs) if errs else "valid")

r.write(work)
