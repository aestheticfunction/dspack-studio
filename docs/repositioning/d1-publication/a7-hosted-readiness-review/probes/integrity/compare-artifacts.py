"""Two static exports compared file by file. Usage: python3 -I compare-artifacts.py <out A> <out B> [label A] [label B]
Reports names only in one, files that differ under the same name, and whether the differences remain once each build's
own id (the folder under _next/static that is not chunks, css or media) is replaced by a placeholder."""
import hashlib, os, sys
a, b = sys.argv[1], sys.argv[2]; la = sys.argv[3] if len(sys.argv) > 3 else 'A'; lb = sys.argv[4] if len(sys.argv) > 4 else 'B'
def bid(out): return next(d for d in os.listdir(os.path.join(out, '_next', 'static')) if d not in ('chunks', 'css', 'media'))
def files(out, i):
    r = {}
    for root, _, fs in os.walk(out):
        for f in fs:
            p = os.path.join(root, f); rel = os.path.relpath(p, out).replace(i, '<BUILD_ID>'); r[rel] = open(p, 'rb').read()
    return r
ia, ib = bid(a), bid(b); fa, fb = files(a, ia), files(b, ib)
print(f'{la}: {len(fa)} files, build id {ia}, {sum(map(len, fa.values()))} bytes'); print(f'{lb}: {len(fb)} files, build id {ib}, {sum(map(len, fb.values()))} bytes')
print('names only in', la + ':', sorted(set(fa) - set(fb))); print('names only in', lb + ':', sorted(set(fb) - set(fa)))
ident = raw = 0
for k in sorted(set(fa) & set(fb)):
    if fa[k] == fb[k]: ident += 1; continue
    raw += 1
    na, nb = fa[k].replace(ia.encode(), b'<BUILD_ID>'), fb[k].replace(ib.encode(), b'<BUILD_ID>')
    print(f'  differs: {k} ({len(fa[k])} / {len(fb[k])} bytes); identical once the build id is replaced: {na == nb}')
    if na != nb:
        i = next((j for j in range(min(len(na), len(nb))) if na[j] != nb[j]), min(len(na), len(nb)))
        print('     first difference at byte', i, '|', la, repr(na[max(0,i-80):i+120]), '|', lb, repr(nb[max(0,i-80):i+120]))
print(f'same name and byte-identical: {ident}; same name and different: {raw}')
