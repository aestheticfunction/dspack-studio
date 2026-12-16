#!/usr/bin/env python3
"""
A6.2 independent review: a serializer for `sha256:json-stringify/1`, written by the reviewer from
A6.2-ARCHITECTURE.md section 5.3.2 alone. It shares no code with Composer's hash.ts, with the architecture's
prototype or with the architecture's verify.py (none of which was consulted to write it).

H(v) = lowercase hex SHA-256 of UTF-8(S(v)); v is the JSON value as ECMAScript's JSON.parse reads the text.

Usage:
  independent_serializer.py vectors <portable-hash-vectors.json>
  independent_serializer.py sections <section.json>...          (each a compositions section)
  independent_serializer.py files <project.json>...             (each a complete project file)
  independent_serializer.py hash                                (JSON lines on stdin: {"id","json"} -> {"id","s","sha256"|"refused"})
"""
import hashlib
import json
import math
import sys
from decimal import Decimal


class NotRepresentable(Exception):
    pass


class Obj:
    """A JSON object as ECMAScript holds it: array-index keys ascending, then the others in first-appearance order;
    a repeated member keeps its LAST value at its FIRST position."""

    def __init__(self, pairs):
        order, values = [], {}
        for k, v in pairs:
            if k not in values:
                order.append(k)
            values[k] = v
        def index(k):
            # the canonical decimal form of an integer 0..2**32-2
            if k == "0":
                return 0
            if k.isascii() and k.isdigit() and k[0] != "0":
                n = int(k)
                if n <= 4294967294:
                    return n
            return None
        idx = sorted((k for k in order if index(k) is not None), key=index)
        rest = [k for k in order if index(k) is None]
        self.keys = idx + rest
        self.values = values

    def get(self, k, default=None):
        return self.values.get(k, default)

    def has(self, k):
        return k in self.values

    def __getitem__(self, k):
        return self.values[k]


def number(text):
    x = float(text)  # the nearest IEEE 754 double, as JSON.parse reads it
    return x


def parse(text):
    return json.loads(text, object_pairs_hook=Obj, parse_int=number, parse_float=number)


def s_number(x):
    if math.isinf(x) or math.isnan(x):
        raise NotRepresentable("a non-finite number")
    if x == 0:
        return "0"  # negative zero too
    if x < 0:
        return "-" + s_number(-x)
    sign, digits, exp = Decimal(repr(x)).as_tuple()  # repr: the shortest digits that round-trip
    digits = list(digits)
    while len(digits) > 1 and digits[-1] == 0:
        digits.pop()
        exp += 1
    d = "".join(str(c) for c in digits)
    k = len(d)
    n = exp + k  # x = 0.d * 10**n
    if k <= n <= 21:
        return d + "0" * (n - k)
    if 0 < n <= 21:
        return d[:n] + "." + d[n:]
    if -6 < n <= 0:
        return "0." + "0" * (-n) + d
    e = n - 1
    mant = d if k == 1 else d[0] + "." + d[1:]
    return mant + "e" + ("+" if e >= 0 else "-") + str(abs(e))


SHORT = {0x08: "\\b", 0x0C: "\\f", 0x0A: "\\n", 0x0D: "\\r", 0x09: "\\t", 0x22: '\\"', 0x5C: "\\\\"}


def s_string(s):
    out = ['"']
    for ch in s:
        c = ord(ch)
        if c in SHORT:
            out.append(SHORT[c])
        elif c < 0x20:
            out.append("\\u%04x" % c)
        elif 0xD800 <= c <= 0xDFFF:  # in a Python str, a surrogate code point is always unpaired
            out.append("\\u%04x" % c)
        else:
            out.append(ch)
    out.append('"')
    return "".join(out)


def S(v):
    if v is None:
        return "null"
    if v is True:
        return "true"
    if v is False:
        return "false"
    if isinstance(v, float):
        return s_number(v)
    if isinstance(v, str):
        return s_string(v)
    if isinstance(v, list):
        return "[" + ",".join(S(e) for e in v) + "]"
    if isinstance(v, Obj):
        return "{" + ",".join(s_string(k) + ":" + S(v[k]) for k in v.keys) + "}"
    raise NotRepresentable(type(v).__name__)


def sha(s):
    return hashlib.sha256(s.encode("utf-8")).hexdigest()


def H(v):
    return sha(S(v))


def manifest(item):
    """A6.2-D1: the five keys in this order; values as the file holds them; an absent provenance entry as null."""
    versions = "[" + ",".join('{"version":' + S(v["definition"]["version"]) + ',"contentHash":' + S(v["contentHash"]) + "}" for v in item["versions"]) + "]"
    prov = lambda k: S(item[k]) if item.has(k) and item[k] is not None else "null"
    return '{"composition":' + S(item["composition"]) + ',"versions":' + versions + ',"finalized":' + S(item["finalized"]) + ',"promotedFrom":' + prov("promotedFrom") + ',"convertedFrom":' + prov("convertedFrom") + "}"


def check_section(section, label):
    bad = 0
    n_c = n_i = 0
    for item in section["items"]:
        for v in item["versions"]:
            n_c += 1
            got = H(v["definition"])
            if got != v["contentHash"]:
                bad += 1
                print(f"  MISMATCH contentHash {item['composition']}@{S(v['definition']['version'])}: {got} != {v['contentHash']}")
        n_i += 1
        got = sha(manifest(item))
        if got != item["itemHash"]:
            bad += 1
            print(f"  MISMATCH itemHash {item['composition']}: {got} != {item['itemHash']}")
    print(f"{label}: {len(section['items'])} items, {n_c} contentHash, {n_i} itemHash, {bad} mismatches")
    return bad, n_c + n_i


def main(argv):
    mode = argv[1]
    bad = total = 0
    if mode == "vectors":
        doc = json.load(open(argv[2], encoding="utf-8"))
        for v in doc["vectors"]:
            s = S(parse(v["json"]))
            ok = s == v["serialized"] and len(s.encode("utf-8")) == v["utf8Bytes"] and sha(s) == v["sha256"]
            total += 1
            bad += 0 if ok else 1
            print(("ok   " if ok else "FAIL ") + v["name"] + " " + sha(s))
        # The two composite vectors give the serialized string and the hash only. The definition's string is itself
        # JSON text: it is parsed and serialized again (it must be a fixed point). The item is rebuilt from that
        # definition as the addendum describes it (version 1, finalized, converted, not promoted); its conversion
        # entry is read from the committed manifest, and the manifest is then built here from the item.
        d = doc["definitionVector"]
        definition = parse(d["serialized"])
        s = S(definition)
        ok = s == d["serialized"] and sha(s) == d["contentHash"]
        total += 1; bad += 0 if ok else 1
        print(("ok   " if ok else "FAIL ") + "definition " + sha(s))
        i = doc["itemVector"]
        committed = parse(i["serialized"])
        item = Obj([("composition", "delete-account"), ("versions", [Obj([("definition", definition), ("contentHash", sha(s))])]), ("finalized", [1.0]), ("convertedFrom", committed["convertedFrom"])])
        m = manifest(item)
        ok = m == i["serialized"] and sha(m) == i["itemHash"]
        total += 1; bad += 0 if ok else 1
        print(("ok   " if ok else "FAIL ") + "item " + sha(m))
    elif mode == "sections":
        for p in argv[2:]:
            b, t = check_section(parse(open(p, encoding="utf-8").read()), p.split("/")[-1])
            bad += b; total += t
    elif mode == "files":
        for p in argv[2:]:
            b, t = check_section(parse(open(p, encoding="utf-8").read())["compositions"], p.split("/")[-1])
            bad += b; total += t
    elif mode == "hash":
        for line in sys.stdin:
            line = line.strip()
            if not line:
                continue
            case = json.loads(line)
            try:
                s = S(parse(case["json"]))
                print(json.dumps({"id": case["id"], "s": s, "sha256": sha(s)}))
            except NotRepresentable as e:
                print(json.dumps({"id": case["id"], "refused": str(e)}))
        return 0
    print(f"TOTAL {total} checked, {bad} failed")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
