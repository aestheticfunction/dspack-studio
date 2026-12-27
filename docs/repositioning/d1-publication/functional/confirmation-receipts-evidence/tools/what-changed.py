"""What differs between two default artifacts, file by file and, in a chunk that differs, module by module.

    python3 -I what-changed.py <main-output-dir> <candidate-output-dir>

Per-build values are taken out first: the build id, Next's render key, the content hashes in chunk names, and the time scripts/demo-assets.mjs writes into the catalog reports
("generatedAt"; the default build has none). A file is paired with its counterpart by its name without the hash. In the webpack runtime one more thing is allowed for and
reported: one-letter local names given out differently, one for one (the minifier names locals by how often characters occur, which the hashes change). For a chunk whose content differs, webpack's modules are compared one by one, and for a module that differs its text up to the first and from the last difference
is counted. Exits 1 if anything differs but the modules that hold the controls of CSA-1. A copy of ../../journey-deletion-safety-evidence/isolation/what-changed.py that
looks for those instead of Preview, says how much of a module changed and not each place, pairs chunks and modules that webpack numbered anew by what they hold, and names
the new modules of experimental/confirm/. For CSA-2: the dialogs' markers added. For CSA-3 (a copy of confirmation-dialogs-evidence/tools/what-changed.py):
the receipts' markers and new modules added, and nothing else changed.
"""
import difflib, hashlib, os, re, sys
def files(d):
    ids = [n for n in os.listdir(os.path.join(d, "_next/static")) if n not in ("chunks", "css", "media")]
    assert len(ids) == 1
    out = {}
    for r, _, fs in os.walk(d):
        for f in fs:
            p = os.path.join(r, f); rel = os.path.relpath(p, d).replace(ids[0], "<build>")
            raw = open(p, "rb").read()
            key = re.sub(r"([-.])[0-9a-f]{16}(\.js)$", r"\1<h>\2", rel)
            assert key not in out, key
            out[key] = (rel, raw, ids[0].encode())
    return out
def norm(raw, bid):
    t = raw.replace(bid, b"<build>")
    t = re.sub(rb'(\$1\\?",\\?")[A-Za-z0-9_-]{21}(\\?")', rb"\1<key>\2", t)
    t = re.sub(rb'"generatedAt":"[0-9TZ:.-]+"', b'"generatedAt":"<time>"', t)
    # Webpack's own numbers for chunks and modules (three digits or more, where it names one) and the names it gives a package's module.
    t = re.sub(rb'(?<=[(\[,:{])\d{3,5}(?=[)\],:}])', b"<n>", t) if NUMBERS else t
    return re.sub(rb'(?<![0-9a-f])[0-9a-f]{16}(?![0-9a-f])', b"<h>", t)
KEEP = set("if in of do for let var new try get set".split())
SHORT = re.compile(r"(?:(?<![\w$.])|(?<=\.\.\.))[A-Za-z_$][\w$]{0,2}(?![\w$])")
def statements(t):  # every word of 3 characters or fewer is made one, a local's name or not
    return re.split(r"(?<=[;{}])", SHORT.sub(lambda m: m.group() if m.group() in KEEP else "_", t))
NUMBERS = False
OLD = ("cl-withdraw__confirm", "tt-remove", "state-remove", "withdraw-confirm")
CONFIRM = {"confirm/confirm-css.ts": ".cf.cf {", "confirm/question.tsx": "data-asks", "confirm/put.ts": "visualViewport", "confirm/place.ts": "tier", "confirm/dialog.tsx": "cfd__words", "confirm/pressed.ts": ".detail>0?", "workspace/project-records.ts, imported by Projects itself now": "compositionCount"}
MARKS = ("state-remove-confirm", "withdraw-confirm-button", "bw-step-remove-confirm", "data-field-", "tt-remove-panel", "flow-plan-discard", "bw-draft-discard", "pg-withdraw-confirm-button", "version-withdraw", "bw-toggle-inspector", "scrollPaddingTop", ".cf__keep", "cf__where", "restore-remove-dialog", "restore-unlist-", "project-remove-dialog", "menuitem", "connected-dialog", "version-discard")
MARKS = MARKS + ("cf-rc", "flow-plan-gone", "flow-plan-step-", "examples-list", "cl-examples__gone", "Put back", "data-field-", "The checks need to run again")
# "within(" was added after the first run of this comparison, which could not name one new module (kept as *-first-run.txt): read, it is
# confirm/receipts.ts, the position rule and the holder, which holds no words to know it by.
CONFIRM.update({"confirm/receipt.tsx (and what webpack joined to it)": "cf-rc__words", "confirm/receipts.ts": "within(", "workspace/example-receipts.ts": "another example now uses its id"})
A, B = files(sys.argv[1]), files(sys.argv[2])
# A chunk webpack numbered anew: paired by the markers it holds, or by its size, and said.
num = re.compile(r"chunks/(\d+)\.<h>\.js$")
gone, come = [k for k in sorted(set(A) - set(B)) if num.search(k)], [k for k in sorted(set(B) - set(A)) if num.search(k)]
anew = []
for k in gone:
    holds = lambda t: [m for m in MARKS if m.encode() in t]
    best = min(come, key=lambda c: (holds(B[c][1]) != holds(A[k][1]), abs(len(B[c][1]) - len(A[k][1]))), default=None)
    if best is None: continue
    come.remove(best); anew.append((num.search(k)[1], num.search(best)[1])); B[k] = B.pop(best)
    print(f"  chunk {anew[-1][0]} is chunk {anew[-1][1]} in the second")
ANEW = dict(anew)
bad = 0
print(f"{len(A)} files; {len(B)} files; only in one: {sorted(set(A) ^ set(B))}"); bad += len(set(A) ^ set(B))
same = renamed = 0; rest = []
for k in sorted(set(A) & set(B)):
    (na, ra, ia), (nb, rb, ib) = A[k], B[k]
    if ra == rb:
        same += 1
        if na != nb: renamed += 1; print(f"  same bytes, another hash in its name: {na} -> {nb}")
    elif norm(ra, ia) == norm(rb, ib): print(f"  differs only in the per-build values: {k}")
    else: rest.append(k)
print(f"byte-identical: {same} ({renamed} of them under another hash)")
MODULE = re.compile(r'(?:(?<=[{,])|^)(\d{2,6}):(?=(?:function\(|\(|[a-z]=>))')
for k in rest:
    a, b = norm(A[k][1], A[k][2]).decode(), norm(B[k][1], B[k][2]).decode()
    if "webpack-" in k and ANEW:
        a, b = (re.sub(r"\b\d{3}\b", "<n>", t) for t in (a, b))
    if "webpack-" in k:
        one = re.compile(r"(?<![\w$.])([a-z])(?![\w$])")
        pairs = {(x, y) for x, y in zip(one.findall(a), one.findall(b)) if x != y}
        ok = one.sub("_", a) == one.sub("_", b) and len({x for x, _ in pairs}) == len({y for _, y in pairs}) == len(pairs)
        print(f"  {k}: the same program with one-letter local names given out differently ({', '.join(f'{x} is {y}' for x, y in sorted(pairs))}): {ok}"); bad += not ok; continue
    parts = lambda t: (lambda c: {c[i]: c[i + 1] for i in range(1, len(c), 2)} | {"head": c[0]})(MODULE.split(t))
    pa, pb = parts(a), parts(b)
    renum = lambda t: re.sub(r'(?<=[(\[,:{])\d{2,6}(?=[)\],:}])', "<n>", t)
    # Modules numbered anew: the same but for the numbers.
    for m in sorted(set(pa) - set(pb)):
        twin = next((n for n in pb if n not in pa and renum(pb[n]) == renum(pa[m])), None)
        if twin: print(f"    module {m} is module {twin} in the second, otherwise the same"); pa.pop(m); pb.pop(twin)
    left = [m for m in pa if m not in pb]
    for m in left:
        held = lambda t: {x for x in MARKS + OLD if x in t}
        twin = max((n for n in pb if n not in pa), key=lambda n: len(held(pb[n]) & held(pa[m])), default=None)
        if twin and held(pb[twin]) & held(pa[m]): print(f"    module {m} is module {twin} in the second"); pb[m] = pb.pop(twin)
    for m in [n for n in pb if n not in pa]:
        what = [w for w, t in CONFIRM.items() if t in pb[m]]
        if what: print(f"    module {m} is new: {', '.join(what)}"); pb.pop(m)
    diff = [m for m in pa if m in pb and renum(pa[m]) != renum(pb[m])]
    print(f"  {k}: {len(a)} -> {len(b)} characters; {len(pa) - 1} and {len(pb) - 1} modules, only in one: {sorted(set(pa) ^ set(pb))}; differing: {len(diff)}"); bad += len(set(pa) ^ set(pb))
    for m in diff:
        x, y = pa[m], pb[m]
        s = next((i for i, (p, q) in enumerate(zip(x, y)) if p != q), min(len(x), len(y)))
        e = next((i for i, (p, q) in enumerate(zip(x[::-1], y[::-1])) if p != q), 0)
        mark = [t for t in MARKS if t in y or t in x]
        print(f"    module {m}: {len(x)} -> {len(y)}; differs from {s} to {len(x) - e} of the first and {len(y) - e} of the second; holds {mark}")
        print(f"      head's sha256 {hashlib.sha256(y.encode()).hexdigest()[:16]}")
        # The minifier gives every local a new short name when code is added, so the text differs all through. With those names (any word of 3 characters
        # or fewer) made one, what is left is what the source changed.
        P, Q = statements(x), statements(y)
        ops = [o for o in difflib.SequenceMatcher(None, P, Q, autojunk=False).get_opcodes() if o[0] != "equal"]
        bad += bool(ops) and not mark
        out, into = sum(o[2] - o[1] for o in ops), sum(o[4] - o[3] for o in ops)
        print(f"      with the minifier's local names made one: {len(P)} -> {len(Q)} statements; {out} taken out, {into} put in, in {len(ops)} places")
print("unexplained:", bad); sys.exit(1 if bad else 0)
