"""L-2 revision (the independent review's F-2, R-3): the review's 29 one-change mutants of discovery.ts, taken word for word
from its preserved script (l-2-review/probes/mutation-unit.py, the definitions between `CONFIRM_IF =` and `def run`,
executed, not retyped), each run against the L-2 unit file as it stands; the tests that fail are listed. discovery.ts is
restored after every run and checked byte for byte at the end.
Usage (repository root): [TEST=<unit file in experimental/workspace>] python3 mutations-review.py <scratch dir> [mutant id prefix ...]
(TEST defaults to l2-in-flight.test.ts.)"""
import hashlib, json, os, pathlib, re, subprocess, sys
from collections import Counter

ROOT = pathlib.Path.cwd()
SRC = ROOT / "apps/composer/experimental/workspace/discovery.ts"
REVIEW = ROOT / "docs/repositioning/d1-publication/l-2-review/probes/mutation-unit.py"
OUT = pathlib.Path(sys.argv[1])
ONLY = sys.argv[2:]
TEST = os.environ.get("TEST", "l2-in-flight.test.ts")
head = SRC.read_bytes()
assert hashlib.sha1(b"blob %d\0" % len(head) + head).hexdigest() == "a7fb3e6b29a7c751144a694836070605787a99e8", "not the head's discovery.ts"
text = head.decode("utf-8")
src = REVIEW.read_text(encoding="utf-8")
chunk = src[src.index("CONFIRM_IF ="):src.index("def run(")]
ns: dict = {}
exec(chunk, ns)
MUTANTS = ns["MUTANTS"]
assert len(MUTANTS) == 29, len(MUTANTS)

total = None
try:
    for name, edits in MUTANTS:
        if ONLY and not any(name.startswith(p) for p in ONLY):
            continue
        t = text
        for old, new in edits:
            assert t.count(old) == 1, (name, old)
            t = t.replace(old, new)
        SRC.write_text(t, encoding="utf-8")
        report = OUT / f"mutant-{name.split()[0]}.json"
        p = subprocess.run(["npx", "vitest", "run", f"experimental/workspace/{TEST}", "--reporter=json", f"--outputFile={report}"], cwd=ROOT / "apps/composer", capture_output=True, text=True, timeout=1800)
        failed = []
        try:
            d = json.loads(report.read_text())
            total = d["numTotalTests"]
            for f in d["testResults"]:
                for a in f["assertionResults"]:
                    if a["status"] != "passed":
                        failed.append(a["fullName"])
        except Exception as e:
            failed.append(f"(no report: exit {p.returncode}: {e})")
        ids = Counter(re.sub(r"^L-2 · \S+ at A2UI \S+ ", "", n).split(" ")[0] for n in failed)
        print(f"{name}\n    caught: {'yes' if failed else 'NO'} ({len(failed)} of {total} fail) {dict(sorted(ids.items()))}", flush=True)
finally:
    SRC.write_bytes(head)
assert SRC.read_bytes() == head
print(f"test file: {TEST}; discovery.ts restored byte-for-byte")
