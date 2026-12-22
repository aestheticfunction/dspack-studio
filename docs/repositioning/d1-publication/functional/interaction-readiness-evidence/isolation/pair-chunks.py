"""Interaction readiness (in the manner of changed-chunks.py and explain-chunks.py, beside them): every file that differs
between the base's and the head's experimental (or local-only) artifact, paired and accounted for.

The new module (sticky-clearance.ts, imported by library.tsx) joins the workspace's chunk, whose deterministic id then
changes (given as <base-id>=<head-id>), and every file that names that chunk or a changed chunk's content hash changes
with it. So each file is paired by its name with content hashes, the build id and the renumbered chunk ids as
placeholders, and its text is compared with the same placeholders, plus Next's render key and the catalog reports'
generatedAt. Each renumbering is counted per file, so a reader can see what it stands for. What still differs is split
into webpack modules (by module id), each differing module's tokens aligned once their common ends are trimmed, and
each differing region classed as a renaming (only identifiers of one or two characters differ, the same number of
tokens, as the minifier names locals) or as content. Content regions and modules only on one side are printed in full.
A module of more than 50,000 characters (the workspace's and Projects' modules, where new code renames hundreds of
locals and a token alignment does not finish in time) is compared by statement instead, with every identifier of one or
two characters that does not follow a dot (a spread's included) as a placeholder: renamings then do not differ, and each differing run of
statements is printed in that form. Exits 1 if a file is only on one side after pairing.

    python3 -I pair-chunks.py <base-dir> <head-dir> [<base-id>=<head-id> ...]

Each <base-id>=<head-id> is a chunk id or a module id that the change renumbered.
"""
import difflib, os, re, sys

base, head = sys.argv[1], sys.argv[2]
renumbered = [tuple(a.split("=")) for a in sys.argv[3:]]
HEX16 = re.compile(rb"[0-9a-f]{16}")
RENDER_KEY = re.compile(rb'(\[\\?"\$\\?",\\?"\$1\\?",\\?")[A-Za-z0-9_-]{21}(\\?")')
GENERATED_AT = re.compile(rb'"generatedAt":"\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z"')
TOK = re.compile(r"[A-Za-z_$][\w$]*|\d+|<h>|<id>|<key>|<t>|\\.|\s+|.", re.S)
MOD = re.compile(r"(?<=[{,])(\d{2,6}):(?=\(|function)")
short = re.compile(r"[A-Za-z_$][\w$]?")
BIG = 50_000
STMT = re.compile(r"[^;{}]*[;{}]|[^;{}]+$", re.S)
SHAPE = re.compile(r"(?<![\w$.])[A-Za-z_$][\w$]?(?![\w$])")


def files(root):
    return sorted(os.path.relpath(os.path.join(d, n), root) for d, _, ns in os.walk(root) for n in ns)


def build_id(root):
    s = os.path.join(root, "_next", "static")
    [i] = [d for d in os.listdir(s) if os.path.isfile(os.path.join(s, d, "_buildManifest.js"))]
    return i


def name(path, bid, side):
    p = re.sub(r"[.-][0-9a-f]{16}\.js$", ".<h>.js", path.replace(bid, "<id>"))
    m = re.fullmatch(r"_next/static/chunks/(\d+)\.<h>\.js", p)
    if m and side == "base":
        for b, h in renumbered:
            if m.group(1) == b:
                p = f"_next/static/chunks/{h}.<h>.js"
    return p


def norm(data, bid, side):
    d = data.replace(bid.encode(), b"<id>")
    d = RENDER_KEY.sub(rb"\1<key>\2", d)
    d = GENERATED_AT.sub(b'"generatedAt":"<t>"', d)
    d = HEX16.sub(b"<h>", d)
    n = 0
    if side == "base":
        for b, h in renumbered:
            d, k = re.subn(rb"(?<![\w$.])" + b.encode() + rb"(?![\w$])", h.encode(), d)
            n += k
    else:
        for b, h in renumbered:
            n += len(re.findall(rb"(?<![\w$.])" + h.encode() + rb"(?![\w$])", d))
    return d.decode("utf-8", "replace"), n


def modules(s):
    cuts = [(m.group(1), m.start()) for m in MOD.finditer(s)]
    out = {"(head)": s[: cuts[0][1]] if cuts else s}
    for i, (mid, at) in enumerate(cuts):
        out[mid] = s[at : cuts[i + 1][1] if i + 1 < len(cuts) else len(s)]
    return out


def shaped(s):
    # A spread ("...a") is not a property: its identifier is a placeholder too.
    return SHAPE.sub("_", s.replace("...", "\x00")).replace("\x00", "...")


def statements(a, b):
    sb, sh = STMT.findall(shaped(a)), STMT.findall(shaped(b))
    ops = [o for o in difflib.SequenceMatcher(None, sb, sh, autojunk=False).get_opcodes() if o[0] != "equal"]
    return len(sb), len(sh), [(op, "".join(sb[i1:i2]), "".join(sh[j1:j2])) for op, i1, i2, j1, j2 in ops]


def regions(a, b):
    tb, th = TOK.findall(a), TOK.findall(b)
    p = 0
    while p < min(len(tb), len(th)) and tb[p] == th[p]:
        p += 1
    q = 0
    while q < min(len(tb), len(th)) - p and tb[-1 - q] == th[-1 - q]:
        q += 1
    xb, xh = tb[p : len(tb) - q], th[p : len(th) - q]
    ops = [o for o in difflib.SequenceMatcher(None, xb, xh, autojunk=False).get_opcodes() if o[0] != "equal"]
    ren = [o for o in ops if o[0] == "replace" and o[2] - o[1] == o[4] - o[3] and all(short.fullmatch(x) and short.fullmatch(y) for x, y in zip(xb[o[1] : o[2]], xh[o[3] : o[4]]))]
    content = [(op, "".join(xb[i1:i2]), "".join(xh[j1:j2])) for op, i1, i2, j1, j2 in ops if (op, i1, i2, j1, j2) not in ren]
    return len(ops), len(ren), content


bid, hid = build_id(base), build_id(head)
B = {name(p, bid, "base"): p for p in files(base)}
H = {name(p, hid, "head"): p for p in files(head)}
read = lambda d, p: open(os.path.join(d, p), "rb").read()
print(f"base {base}: {len(B)} files; head {head}: {len(H)} files; chunk ids renumbered (base=head): {renumbered or 'none'}")
alone = sorted(set(B) ^ set(H))
for k in alone:
    print(f"only in {'base' if k in B else 'head'} after pairing: {k}")
same = differs = 0
for k in sorted(set(B) & set(H)):
    x, y = read(base, B[k]), read(head, H[k])
    if x == y:
        same += 1
        continue
    differs += 1
    nb, cb = norm(x, bid, "base")
    nh, ch = norm(y, hid, "head")
    tag = f"{k} ({B[k]} -> {H[k]}; renumbered ids base {cb}, head {ch})"
    if nb == nh:
        print(f"{tag}: equal once the build id, render key, generatedAt, content hashes and renumbered chunk ids are placeholders")
        continue
    mb, mh = (modules(nb), modules(nh)) if k.endswith(".js") else ({"(file)": nb}, {"(file)": nh})
    only_b, only_h = sorted(set(mb) - set(mh)), sorted(set(mh) - set(mb))
    differ = [m for m in mb if m in mh and mb[m] != mh[m]]
    print(f"{tag}: differs; modules base {len(mb)}, head {len(mh)}; only in base {only_b}; only in head {only_h}; differing {differ}")
    for side, ms, mm in (("base", only_b, mb), ("head", only_h, mh)):
        for m in ms:
            text = mm[m] if len(mm[m]) <= BIG else mm[m][:400] + f" ... ({len(mm[m]) - 400} more characters: pair it by its id)"
            print(f"-- module {m}, only in {side} ({len(mm[m])} chars):\n   {text!r}")
    for m in differ:
        if max(len(mb[m]), len(mh[m])) > BIG:
            nb_, nh_, content = statements(mb[m], mh[m])
            print(f"-- module {m}: {len(mb[m])} -> {len(mh[m])} chars; by statement ({nb_} -> {nh_}), short identifiers as placeholders: {len(content)} differing runs")
            for op, a, b in content:
                print(f"   {op}: base {a!r}")
                print(f"        head {b!r}")
            continue
        n, r, content = regions(mb[m], mh[m])
        print(f"-- module {m}: {len(mb[m])} -> {len(mh[m])} chars; {n} differing regions: {r} renamings, {len(content)} content")
        for op, a, b in content:
            print(f"   {op}: base {a!r}")
            print(f"        head {b!r}")
print(f"byte-identical {same}; differing {differs}; alone after pairing {len(alone)}")
sys.exit(1 if alone else 0)
