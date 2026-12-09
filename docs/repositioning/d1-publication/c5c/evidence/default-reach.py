# Which files of composer-core does the default build reach? A read-only trace, for C5c-1 (P3 of the V5 checkpoint
# review). The default build's code (apps/composer/app) imports composer-core only through these entry points; this
# follows every relative import and export from each, and lists any file under compositions/ it reaches.
# Run from the repository root:  python3 -I docs/repositioning/d1-publication/c5c/evidence/default-reach.py
import os, re, subprocess

root = os.getcwd()
src = os.path.join(root, "packages/composer-core/src")

# The entry points the default build imports, read from its own import statements (tests excluded).
out = subprocess.run(["grep", "-rhoE", r'from "@dspack-studio/composer-core[^"]*"', "apps/composer/app"],
                     capture_output=True, text=True, cwd=root).stdout
specs = sorted(set(re.findall(r'"(@dspack-studio/composer-core[^"]*)"', out)))
print("default build imports:", ", ".join(specs))

import json
exports = json.load(open(os.path.join(root, "packages/composer-core/package.json")))["exports"]

def entry(spec):
    sub = "." + spec[len("@dspack-studio/composer-core"):]
    return os.path.normpath(os.path.join(root, "packages/composer-core", exports[sub]))

def resolve(base, spec):
    p = os.path.normpath(os.path.join(os.path.dirname(base), spec))
    for c in (p + ".ts", p + ".tsx", os.path.join(p, "index.ts")):
        if os.path.exists(c):
            return c
    return None

pattern = re.compile(r'(?:import|export)[^"\']*?from\s*["\'](\.[^"\']+)["\']|import\(\s*["\'](\.[^"\']+)["\']\s*\)')
for spec in specs:
    seen, stack = set(), [entry(spec)]
    while stack:
        f = stack.pop()
        if f in seen:
            continue
        seen.add(f)
        for m in pattern.finditer(open(f).read()):
            r = resolve(f, m.group(1) or m.group(2))
            if r:
                stack.append(r)
    reached = sorted(os.path.relpath(f, src) for f in seen)
    comps = [f for f in reached if f.startswith("compositions/")]
    print(f"{spec}: {len(reached)} files reached; under compositions/: {comps if comps else 'none'}")
