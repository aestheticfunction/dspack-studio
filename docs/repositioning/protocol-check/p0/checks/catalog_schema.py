"""Check 1: the official A2UI 1.0 catalog definition schema (specification/v1_0/json/catalog_definition.json).

Validates the catalogs dspack-emit derives for "1.0" against it. There is no catalog definition schema for 0.9.1 in
the specification, so the 0.9.1 catalogs are n/a here; they are covered by the processors in checks 3 to 5.

Patterns are evaluated with the `regex` module (unicode_regex.py), because the specification's extension keys are
UAX #31 identifiers written with Unicode properties that Python's `re` cannot parse. Every verdict, controls
included, is cross-checked against an independent JavaScript validator (ajv, catalog_schema_ajv.mjs).

    python -I catalog_schema.py WORK
"""
import copy, json, os, sys
from jsonschema import Draft202012Validator
from referencing import Registry, Resource

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import Results, catalogs  # noqa: E402
from unicode_regex import use_unicode_regex  # noqa: E402
import subprocess  # noqa: E402

use_unicode_regex()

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
broken = copy.deepcopy(basic)
broken.pop("catalogId", None)


def with_extension(key):
    doc = copy.deepcopy(basic)
    doc["metadata"] = {"extensions": {key: {}}}
    return doc


# Extension keys (common_types.json Extensions): a UAX #31 identifier, Unicode included, is valid; a hyphenated or
# digit-led key is not. These prove the Unicode pattern is evaluated and enforced, not skipped.
controls = [
    ("upstream basic v1 catalog", True, basic),
    ("upstream basic v1 catalog without catalogId", False, broken),
    ("basic v1 catalog with a Unicode identifier extension key (dspack_t\u00f6kens)", True, with_extension("dspack_t\u00f6kens")),
    ("basic v1 catalog with a hyphenated extension key (dspack-tokens)", False, with_extension("dspack-tokens")),
    ("basic v1 catalog with a digit-led extension key (9tokens)", False, with_extension("9tokens")),
]
for name, expected_ok, doc in controls:
    errs = errors(doc)
    r.control(name, expected_ok, not errs, describe(errs) if errs else "")

subjects = []
for (ref, v), cat in sorted(catalogs(work).items()):
    subject = f"catalog {ref} {v}"
    if v != "1.0":
        r.add(subject, "n/a", "n/a", "the specification publishes no catalog definition schema for 0.9.1")
        continue
    errs = errors(cat)
    subjects.append((subject, cat, not errs))
    r.add(subject, "valid final 1.0 catalog", "pass" if not errs else "fail", describe(errs) if errs else "valid")

# Cross-check: the same documents, the same schema, an independent JavaScript validator (ajv, draft 2020-12, with
# Unicode regular expressions). It must agree on every control and every subject, or this check does not count.
docs = [{"name": n, "doc": d} for n, _, d in controls] + [{"name": s, "doc": c} for s, c, _ in subjects]
verdict_file = os.path.join(work, "catalog-schema-ajv-input.json")
with open(verdict_file, "w") as f:
    json.dump(docs, f)
out = subprocess.run(["node", os.path.join(os.path.dirname(os.path.abspath(__file__)), "catalog_schema_ajv.mjs"), work, verdict_file], capture_output=True, text=True)
if out.returncode != 0:
    r.control("ajv cross-check ran", True, False, out.stderr[-400:])
else:
    ajv = json.loads(out.stdout)
    python = {n: (not errors(d)) for n, _, d in controls} | {s: ok for s, _, ok in subjects}
    disagree = [n for n in python if ajv.get(n) != python[n]]
    r.control(f"ajv agrees on all {len(python)} documents", True, not disagree, "disagree: " + ", ".join(disagree) if disagree else "")

r.write(work)
