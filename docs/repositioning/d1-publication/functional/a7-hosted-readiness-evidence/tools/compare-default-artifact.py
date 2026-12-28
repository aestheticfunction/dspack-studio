#!/usr/bin/env python3
"""Is one default artifact the other, apart from what every build names afresh?

    python3 compare-default-artifact.py <main's apps/composer/out> <this branch's apps/composer/out>

A build names its folder, its pages and its changed chunks afresh, numbers its modules, and its minifier picks short variable names by
how often each letter occurs, hashes included. So files are paired by name with those parts taken out, and in scripts module
numbers and names of one or two letters are read as placeholders. Everything else, every string and every other name
included, must be the same, character for character.
"""
import re
import sys
from pathlib import Path

TEXT = {".js", ".html", ".txt", ".css", ".json", ".svg"}


def read(root):
    root = Path(root)
    build = next(p.parent.name for p in root.glob("_next/static/*/_buildManifest.js"))
    chunks = {}
    files = {}
    for path in sorted(p for p in root.rglob("*") if p.is_file()):
        name = str(path.relative_to(root)).replace(build, "BUILD")
        body = path.read_bytes()
        if path.suffix in TEXT:
            text = body.decode("utf8").replace(build, "BUILD")
            text = re.sub(r"(?<=[-./\"])[0-9a-f]{16}(?=[.\"])", "HASH", text)
            text = re.sub(r'(?<=\$1)(\\*",\\*")[\w-]{21}(?=\\*")', r"\1PAGE", text)
            text = re.sub(r"(?<![\w.#])\d{2,5}(?![\w.%])", "N", text)
            if path.suffix == ".js":
                text = re.sub(r"(?<![\w$\"'\\-])[A-Za-z_$][\w$]?(?![\w$\"'-])", "v", text)
            body = text.encode("utf8")
        name = re.sub(r"[0-9a-f]{16}(?=\.)", "HASH", name)
        name = re.sub(r"chunks/\d+\.HASH", "chunks/N.HASH", name)
        files.setdefault(name, []).append(body)
    return files


a, b = read(sys.argv[1]), read(sys.argv[2])
bad = 0
for name in sorted(set(a) | set(b)):
    if sorted(a.get(name, [])) != sorted(b.get(name, [])):
        bad += 1
        x, y = (b"".join(f.get(name, [])).decode("utf8", "replace") for f in (a, b))
        at = next((i for i, (p, q) in enumerate(zip(x, y)) if p != q), min(len(x), len(y)))
        print(f"differs: {name}\n  first:  {x[max(0, at - 60):at + 60]!r}\n  second: {y[max(0, at - 60):at + 60]!r}")
print(f"{sum(map(len, a.values()))} files in the first, {sum(map(len, b.values()))} in the second, {bad} names that differ")
sys.exit(1 if bad else 0)
