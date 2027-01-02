# What is left after compare.mjs: the three pages and webpack's loader. Usage: loader.py <before> <after>
import glob, re, sys
b, a = sys.argv[1:3]
bid, aid = (glob.glob(d + '/_next/static/*/_buildManifest.js')[0].split('/')[-2] for d in (b, a))
def plain(t, own):
    t = re.sub(r'webpack-[0-9a-f]{16}', 'webpack-<hash>', t.replace(own, '<build>'))
    # React's own key for the page's metadata: 21 characters made at each build.
    return re.sub(r'(\$1\\*",\\*")[A-Za-z0-9_-]{21}(\\*")', r'\1<key>\2', t)
for f in ('404.html', 'index.html', 'index.txt'):
    print(f, 'identical but for the build id, a generated key and the loader\'s file name:', plain(open(f'{b}/{f}').read(), bid) == plain(open(f'{a}/{f}').read(), aid))
x, y = (open(glob.glob(d + '/_next/static/chunks/webpack-*.js')[0]).read() for d in (b, a))
n = lambda t: re.sub(r'(?<![\w$.])[A-Za-z_$](?![\w$])', '_', t)
print('webpack loader:', len(x), 'and', len(y), 'bytes; identical but for its one-letter names:', n(x) == n(y))
