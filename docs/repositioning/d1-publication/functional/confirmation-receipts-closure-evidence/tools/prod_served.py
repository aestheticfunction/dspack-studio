"""Compare what production serves with a local default build: every file of the local build fetched by its own
name (the build-id directory under production's build id), and every file the production page references.
Read-only GETs. Usage: python3 -I prod_served.py <local-out-dir> <base-url>"""
import os, re, sys, hashlib, urllib.request, ssl
out, base = sys.argv[1], sys.argv[2].rstrip('/')
ctx = ssl.create_default_context(cafile=os.environ.get('SSL_CERT_FILE') or '/root/.ccr/ca-bundle.crt')
def get(path):
    try:
        r = urllib.request.urlopen(urllib.request.Request(base + path, headers={'User-Agent': 'closure-check'}), context=ctx, timeout=30)
        return r.status, r.read()
    except urllib.error.HTTPError as e:
        return e.code, e.read()
st, page = get('/')
print(f"Production / : {st} {len(page)} bytes")
text = page.decode('utf-8', 'replace')
local_id = next(d for d in os.listdir(os.path.join(out, '_next', 'static')) if d not in ('chunks', 'css', 'media'))
m = re.search(r'"buildId":"([^"]+)"|\\"b\\":\\"([^"\\]+)\\"|"b":"([^"]+)"', text)
prod_id = next(g for g in m.groups() if g) if m else None
print(f"Build ids: local {local_id}, production {prod_id}")
def norm(b, bid):
    s = b.decode('utf-8', 'replace')
    s = s.replace(bid, 'BUILD_ID') if bid else s
    s = re.sub(r'<script[^>]*cloudflareinsights[^>]*>\s*</script>', '', s)
    s = re.sub(r'<script[^>]*static\.cloudflareinsights\.com[^<]*</script>', '', s)
    s = re.sub(r'\\?"[a-zA-Z0-9_-]{21}\\?"', '"KEY"', s)  # per-build render keys (nanoid-like, 21 chars)
    return s
print("Files production's page references:")
refs = sorted(set(re.findall(r'(/_next/static/[^"\'\s\\)]+)', text)))
for r in refs:
    lp = os.path.join(out, r.lstrip('/'))
    s, b = get(r)
    if os.path.exists(lp):
        same = open(lp, 'rb').read() == b
        print(f"{'identical' if same else 'DIFFERENT'} {r} {len(b)}")
    else:
        print(f"prod-only {r} {len(b)} (HTTP {s})")
print("Every file of the local build, fetched by its own name:")
counts = {}
for root, _, files in os.walk(out):
    for f in sorted(files):
        lp = os.path.join(root, f); rel = '/' + os.path.relpath(lp, out)
        url = rel.replace(local_id, prod_id) if prod_id else rel
        if rel in ('/index.html',): url = '/'
        elif rel.endswith('.html'): url = rel[:-5]
        s, b = get(url)
        lb = open(lp, 'rb').read()
        if s != 200: res = f'HTTP {s}'
        elif b == lb: res = 'identical'
        elif norm(b, prod_id) == norm(lb, local_id): res = 'equal after masking build id, render keys and the edge beacon'
        else: res = 'DIFFERENT'
        counts[res.split(' ')[0] if res.startswith('HTTP') else res] = counts.get(res.split(' ')[0] if res.startswith('HTTP') else res, 0) + 1
        print(f"{res} {rel} -> {url} {len(lb)}/{len(b)}")
print("Summary:", counts)
