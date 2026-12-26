"""Mirror production's served default artifact (read-only GETs). Usage: python3 -I mirror.py <local-out> <dest> <base-url>
Fetches the three pages, every file of the local build by its own name (production build id substituted), and every
/_next/static path the served pages, chunks and manifests reference, until no new path appears. Writes only HTTP 200 bodies."""
import os, re, sys, ssl, urllib.request
out, dest, base = sys.argv[1], sys.argv[2], sys.argv[3].rstrip('/')
ctx = ssl.create_default_context(cafile='/root/.ccr/ca-bundle.crt')
def get(path):
    req = urllib.request.Request(base + path, headers={'User-Agent': 'Mozilla/5.0 closure-check', 'Accept': 'text/html,*/*'})
    try:
        r = urllib.request.urlopen(req, context=ctx, timeout=30); return r.status, r.read()
    except urllib.error.HTTPError as e: return e.code, b''
def save(rel, body):
    p = os.path.join(dest, rel); os.makedirs(os.path.dirname(p), exist_ok=True); open(p, 'wb').write(body)
lid = next(d for d in os.listdir(os.path.join(out, '_next', 'static')) if d not in ('chunks', 'css', 'media'))
log = []
pages = {'/': 'index.html', '/404': '404.html', '/index.txt': 'index.txt'}
for u, rel in pages.items():
    s, b = get(u); log.append(f'{s} {u}'); save(rel, b)
pid = re.search(r'\\?"b\\?":\\?"([^"\\]+)', open(os.path.join(dest, 'index.html')).read()).group(1)
todo = set()
for root, _, fs in os.walk(out):
    for f in fs:
        rel = os.path.relpath(os.path.join(root, f), out)
        if rel.endswith('.html') or rel == 'index.txt': continue
        todo.add('/' + rel.replace(lid, pid))
done = set(); missing = []
while todo:
    u = todo.pop(); done.add(u)
    s, b = get(u)
    if s != 200: missing.append(f'{s} {u}'); continue
    save(u.lstrip('/'), b)
    for ref in re.findall(rb'(?:/_next/)?static/(?:chunks|css|media)/[A-Za-z0-9_./-]+\.(?:js|css|woff2)', b):
        r = ref.decode(); r = r if r.startswith('/_next/') else '/_next/' + r
        if r not in done: todo.add(r)
for rel in pages.values():
    for ref in re.findall(r'(?:/_next/)?static/(?:chunks|css|media)/[A-Za-z0-9_./-]+\.(?:js|css|woff2)', open(os.path.join(dest, rel), errors='replace').read()):
        r = ref if ref.startswith('/_next/') else '/_next/' + ref
        if r not in done:
            done.add(r); s, b = get(r)
            if s == 200: save(r.lstrip('/'), b)
            else: missing.append(f'{s} {r}')
print('\n'.join(log)); print('production build id', pid, '; local', lid)
print('not served (local names production does not have):'); print('\n'.join(sorted(missing)))
n = sum(len(fs) for _, _, fs in os.walk(dest)); print('files mirrored:', n)
