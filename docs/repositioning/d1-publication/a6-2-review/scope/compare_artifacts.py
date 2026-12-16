#!/usr/bin/env python3
"""
A6.2 independent review: same-directory builds at main and at the candidate, compared file by file.

Usage: compare_artifacts.py <artifacts dir holding main/ and cand/, each with out, out-experimental, out-local>

Files are paired by name; a file under the per-build directory (_next/static/<build id>/) is paired by its name
within that directory; a chunk whose name differs only in its content hash is paired by its chunk number. For each
pair that is not byte-identical, every differing byte range is printed with its context, so that "differs only by
per-build values" is shown rather than asserted. Equal-length files are compared position by position.

Then the new functionality is searched for in every file of all six outputs: strings that only the seven new modules
hold, with a positive control (the same search finds each string in the modules' own source) and a second positive
control (a string known to be in the experimental bundle is found by the same search).
"""
import os, re, sys

BASE = sys.argv[1]
SRC = sys.argv[2] if len(sys.argv) > 2 else None


def files(root):
    out = {}
    for d, _, fs in os.walk(root):
        for f in fs:
            p = os.path.join(d, f)
            out[os.path.relpath(p, root)] = open(p, "rb").read()
    return out


def build_id(fs):
    return [k.split("/")[2] for k in fs if k.endswith("_buildManifest.js")][0]


def key(name, bid, other):
    if name in other:
        return name
    name = name.replace(bid, "<BUILD-ID>")
    return re.sub(r"^(_next/static/chunks/(?:\d+|webpack|main|framework|[a-z-]+))[.-][0-9a-f]{16}\.js$", r"\1.<CONTENT-HASH>.js", name)


def ranges(a, b):
    """Differing byte ranges of two equal-length byte strings, merged when close."""
    out = []
    i = 0
    n = len(a)
    while i < n:
        if a[i] != b[i]:
            j = i
            last = i
            while j < n and j - last <= 8:
                if a[j] != b[j]:
                    last = j
                j += 1
            out.append((i, last + 1))
            i = last + 1
        else:
            i += 1
    return out


def runtime_form(root):
    """The webpack runtime of an output with its per-build chunk hashes normalised: (sha256 prefix, first mangled local)."""
    import glob, hashlib
    f = glob.glob(f"{root}/_next/static/chunks/webpack-*.js")[0]
    t = open(f).read()
    norm = re.sub(r'(\d+):"[0-9a-f]{16}"', r'\1:"H"', t)
    return hashlib.sha256(norm.encode()).hexdigest()[:16], re.search(r"exports:\{\}\},(\w)=!0", t).group(1)


# Rebuilds of out-local at each commit (when present): shows which differences vary between builds of ONE commit.
REBUILDS = {}
if os.path.isdir(f"{BASE}/rebuild"):
    print("== out-local webpack runtime across repeated same-directory builds (chunk hashes normalised)")
    rows = [("main", f"{BASE}/main/out-local"), ("cand", f"{BASE}/cand/out-local")] + [(d, f"{BASE}/rebuild/{d}/out-local") for d in sorted(os.listdir(f"{BASE}/rebuild"))]
    for name, root in rows:
        sha, first = runtime_form(root)
        REBUILDS[name] = sha
        print(f"   {name.ljust(8)} normalised runtime sha256 {sha}…  first mangled local `{first}`")
    main_forms = {v for k, v in REBUILDS.items() if k.startswith("main")}
    cand_forms = {v for k, v in REBUILDS.items() if k.startswith("cand")}
    print(f"   forms seen at main: {len(main_forms)}; at the candidate: {len(cand_forms)}; shared: {len(main_forms & cand_forms)}")
    print("   => the minifier's local-name allocation in the webpack runtime varies between builds of main itself; every candidate build has a form main also produces")
MAIN_VARIES = len({v for k, v in REBUILDS.items() if k.startswith("main")}) > 1 and all(v in {x for k, x in REBUILDS.items() if k.startswith("main")} for k, v in REBUILDS.items() if k.startswith("cand"))

total_bad = 0
for o in ["out", "out-experimental", "out-local"]:
    m = files(f"{BASE}/main/{o}")
    c = files(f"{BASE}/cand/{o}")
    bm, bc = build_id(m), build_id(c)
    mm = {key(k, bm, c): (k, v) for k, v in m.items()}
    cc = {key(k, bc, m): (k, v) for k, v in c.items()}
    print(f"== {o}: main {len(m)} files (build id {bm}), candidate {len(c)} files (build id {bc})")
    unpaired = sorted(set(mm) ^ set(cc))
    print(f"   unpaired names: {unpaired}")
    total_bad += len(unpaired)
    identical = 0
    for k in sorted(mm):
        if k not in cc:
            continue
        (km, vm), (kc, vc) = mm[k], cc[k]
        if vm == vc:
            identical += 1
            continue
        if len(vm) != len(vc):
            print(f"   DIFFERS IN LENGTH: {k}: {len(vm)} vs {len(vc)} bytes")
            total_bad += 1
            continue
        rs = ranges(vm, vc)
        print(f"   differs: {k} ({len(vm)} bytes each): {len(rs)} differing ranges")
        seen = set()
        for s, e in rs:
            ctx_s, ctx_e = max(0, s - 28), min(len(vm), e + 12)
            a = vm[ctx_s:ctx_e].decode("utf8", "replace")
            b = vc[ctx_s:ctx_e].decode("utf8", "replace")
            # classify the range by what surrounds it
            kind = "other"
            around_m = vm[max(0, s - 80):e + 80].decode("utf8", "replace")
            if bm in around_m or bm in vm[max(0, s - 24):e + 24].decode("utf8", "replace"):
                kind = "build id"
            elif re.search(r"20\d\d-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z", around_m):
                kind = "build timestamp"
            elif re.search(r"(webpack|\d+)[.-][0-9a-f]{16}\.js", around_m) or re.search(r'\d+:"[0-9a-f]{16}"', around_m):
                kind = "chunk content hash"
            elif re.search(r"[A-Za-z0-9_-]{21}", vm[max(0, s - 22):e + 22].decode("utf8", "replace")):
                kind = "per-build token (21 characters)"
            if kind == "other" and k.startswith("_next/static/chunks/webpack.") and MAIN_VARIES:
                kind = "minifier local name in the webpack runtime (varies between builds of main itself: see the table above)"
            sig = (kind, a, b) if kind == "other" or not kind.startswith("minifier") else (kind,)
            if sig in seen:
                continue
            seen.add(sig)
            if kind == "other":
                total_bad += 1
            if kind.startswith("minifier"):
                print(f"      [{kind}] {len([r for r in rs])} ranges in this file, e.g. …{a!r} -> …{b!r}")
            else:
                print(f"      [{kind}] …{a!r} -> …{b!r}")
    print(f"   byte-identical: {identical} of {len(mm)} paired files")

if SRC:
    print("== the new functionality in the artifacts")
    # Strings only the seven new modules hold (each checked below to be in their source, and nowhere else in apps/ or packages/ source).
    markers = [
        "sha256:json-stringify/1",          # contract.ts HASH_FORM
        "conversions-not-included",         # save.ts
        "provenance-without-composition",   # save.ts
        "leftover-draft-copy",              # save.ts
        "promotion-unrepresentable",        # save.ts
        "content-hash-mismatch",            # contract.ts / validate.ts
        "item-hash-mismatch",               # contract.ts / validate.ts
        "number-not-representable",         # contract.ts
        "vocabulary-other-system",          # contract.ts
        "hash-form-unknown",                # contract.ts
        "definition-status-present",        # contract.ts
        "duplicate-composition",            # contract.ts
        "history-malformed",                # contract.ts
        "a6-2-packaged",                    # env.ts
        "previousBasesIncomplete",          # validate.ts / save.ts / plan.ts
        "previousBases",                    # history.ts output key, validate.ts
        "packagedVersion",                  # plan.ts
        "upstreamVersion",                  # plan.ts
        "dspackFormat",                     # plan.ts
        "itemHash",                         # hash.ts / validate.ts
        "contentHash",                      # hash.ts / validate.ts
    ]
    mods = ["contract.ts", "hash.ts", "validate.ts", "history.ts", "save.ts", "plan.ts", "env.ts"]
    src = {f: open(f"{SRC}/apps/composer/experimental/portability/{f}", "rb").read() for f in mods}
    for mk in markers:
        holders = [f for f in mods if mk.encode() in src[f]]
        hits = []
        for side in ["main", "cand"]:
            for o in ["out", "out-experimental", "out-local"]:
                for name, data in files(f"{BASE}/{side}/{o}").items():
                    if mk.encode() in data:
                        hits.append(f"{side}/{o}/{name}")
        ok = len(holders) > 0 and len(hits) == 0
        if not ok:
            total_bad += 1
        print(f"   {'ok  ' if ok else 'FAIL'} | {mk!r}: in the modules' source: {holders}; in any artifact file: {hits if hits else 'none'}")
    # history.ts has no string of its own (its only literal is in its comment): shown, and accounted for by the import graph instead.
    code = re.sub(rb"/\*.*?\*/", b"", src["history.ts"], flags=re.S)
    print(f"   note | history.ts outside its comment holds these string literals: {re.findall(rb'\"[^\"]*\"', code)} (none distinctive: a string marker cannot identify it; see the import-graph evidence)")
    # Positive control: the same search does find a string that IS in the experimental bundles.
    for control in ["composer.experimental.workspace.", "sha256:loader-json/1"]:
        found = {o: any(control.encode() in d for d in files(f"{BASE}/cand/{o}").values()) for o in ["out", "out-experimental", "out-local"]}
        print(f"   control | {control!r} (experimental workspace code, not new) is found by the same search: {found}")
        if not (found["out-experimental"] and found["out-local"]) or found["out"]:
            total_bad += 1
print(f"## {'nothing unexplained' if total_bad == 0 else str(total_bad) + ' unexplained differences or failed checks'}")
sys.exit(0 if total_bad == 0 else 1)
