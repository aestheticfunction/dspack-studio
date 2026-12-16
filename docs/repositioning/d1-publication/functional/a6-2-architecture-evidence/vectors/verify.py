#!/usr/bin/env python3
"""A6.2 checkpoint, research only: an INDEPENDENT implementation of sha256:json-stringify/1, written from the
specification in A6.2-ARCHITECTURE.md (section 5.3) and not from Composer's code.

    python3 -I verify.py portable-hash-vectors.json [fixture.composerproject.json ...]

It reproduces every committed vector, and for each fixture file recomputes every contentHash and itemHash.
"""
import hashlib, json, sys

class Obj(list):
    """A JSON object as ECMAScript holds it: (key, value) pairs in ECMAScript's own-key order."""
    def get(self, key, default=None):
        for k, v in self:
            if k == key:
                return v
        return default

def is_index(k: str) -> bool:
    return k.isascii() and k.isdigit() and (k == "0" or k[0] != "0") and int(k) <= 4294967294

def pairs(items) -> Obj:
    d = {}
    for k, v in items:          # a repeated key: the last value, at the first occurrence's position
        d[k] = v
    index = sorted((k for k in d if is_index(k)), key=int)   # array-index keys first, ascending
    return Obj([(k, d[k]) for k in index] + [(k, d[k]) for k in d if not is_index(k)])

def parse(text: str):
    return json.loads(text, parse_int=float, parse_float=float, object_pairs_hook=pairs)

def number(x: float) -> str:
    """ECMAScript Number::toString for a finite double."""
    if x == 0:
        return "0"
    sign = "-" if x < 0 else ""
    mantissa, _, exp = repr(abs(x)).partition("e")   # the shortest digits that round-trip
    whole, _, frac = mantissa.partition(".")
    if whole.strip("0"):
        n = len(whole.lstrip("0"))
    else:
        n = -(len(frac) - len(frac.lstrip("0")))
    n += int(exp) if exp else 0
    digits = (whole + frac).strip("0")
    k = len(digits)
    if k <= n <= 21:
        return sign + digits + "0" * (n - k)
    if 0 < n <= 21:
        return sign + digits[:n] + "." + digits[n:]
    if -6 < n <= 0:
        return sign + "0." + "0" * (-n) + digits
    e = n - 1
    return sign + (digits if k == 1 else digits[0] + "." + digits[1:]) + "e" + ("+" if e >= 0 else "-") + str(abs(e))

SHORT = {0x08: "\\b", 0x0C: "\\f", 0x0A: "\\n", 0x0D: "\\r", 0x09: "\\t", 0x22: '\\"', 0x5C: "\\\\"}

def string(s: str) -> str:
    out = ['"']
    for ch in s:
        c = ord(ch)
        if c in SHORT:
            out.append(SHORT[c])
        elif c < 0x20 or 0xD800 <= c <= 0xDFFF:   # a control character, or a lone surrogate
            out.append("\\u%04x" % c)
        else:
            out.append(ch)
    return "".join(out) + '"'

def serialize(v) -> str:
    if v is None: return "null"
    if v is True: return "true"
    if v is False: return "false"
    if isinstance(v, float): return number(v)
    if isinstance(v, str): return string(v)
    if isinstance(v, Obj): return "{" + ",".join(string(k) + ":" + serialize(x) for k, x in v) + "}"
    if isinstance(v, list): return "[" + ",".join(serialize(x) for x in v) + "]"
    raise TypeError(type(v))

def portable_hash(value) -> str:
    return hashlib.sha256(serialize(value).encode("utf-8")).hexdigest()

def item_manifest(item: Obj) -> Obj:
    versions = [Obj([("version", v.get("definition").get("version")), ("contentHash", v.get("contentHash"))]) for v in item.get("versions")]
    return Obj([("composition", item.get("composition")), ("versions", versions), ("finalized", item.get("finalized")), ("promotedFrom", item.get("promotedFrom")), ("convertedFrom", item.get("convertedFrom"))])

doc = json.load(open(sys.argv[1], encoding="utf-8"))
bad = total = 0
for v in doc["vectors"]:
    value = parse(v["json"])
    ok = serialize(value) == v["serialized"] and portable_hash(value) == v["sha256"]
    total += 1; bad += not ok
    print(("ok  " if ok else "FAIL"), v["name"], portable_hash(value))
for name, key in (("definitionVector", "contentHash"), ("itemVector", "itemHash")):
    value = parse(doc[name]["serialized"])
    ok = serialize(value) == doc[name]["serialized"] and portable_hash(value) == doc[name][key]
    total += 1; bad += not ok
    print(("ok  " if ok else "FAIL"), name, portable_hash(value))
print(f"vectors: {total - bad} of {total} reproduced by the independent implementation")
for path in sys.argv[2:]:
    section = parse(open(path, encoding="utf-8").read()).get("compositions")
    n = m = 0
    for item in section.get("items"):
        for v in item.get("versions"):
            n += 1; m += portable_hash(v.get("definition")) == v.get("contentHash")
        n += 1; m += portable_hash(item_manifest(item)) == item.get("itemHash")
    bad += n - m
    print(f"{path.split('/')[-1]}: {m} of {n} content and item hashes reproduced ({len(section.get('items'))} items)")
sys.exit(1 if bad else 0)
