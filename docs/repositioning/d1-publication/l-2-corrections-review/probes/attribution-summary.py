#!/usr/bin/env python3
"""L-2 targeted review: what the instrumented copy of the restored L13 (zz-review-attribution.spec.ts) saw.
Usage: attribution-summary.py <obs json>... For one unheld revision: each digest and authority read with the label the
spec's own rule gave it and the named frames of its stack; then the log of the held revision up to the helper's last check."""
import collections, json, re, sys
for path in sys.argv[1:]:
    d = json.load(open(path)); print(f"## {path.split('/')[-1]}")
    c = collections.Counter(d["unheld"]); print(f"one unheld revision: {len(d['unheld'])} events: {dict(sorted(c.items()))}")
    code = {"digest authorization": "a", "digest discovery": "v", "digest other": "o", "read authorization": "A", "read discovery": "V", "read other": "O"}
    print("order (a/v/o digest of authorization/discovery/other; capitals are authority reads): " + "".join(code[e] for e in d["unheld"]))
    sigs = collections.Counter()
    for s in d["unheldStacks"]:
        label, *frames = s.split("\n")
        names = []
        for f in frames[1:]:
            m = re.match(r"\s*at (async )?(.*?) \(", f)
            n = ("async " if m and m.group(1) else "") + (m.group(2) if m else "<anonymous>")
            if not n.endswith(("digest", "IDBObjectStore.get")) : names.append(n)
        sigs[(label, " < ".join(names))] += 1
    print("distinct stacks (label the spec's rule gives; count; named frames, innermost first):")
    for (label, sig), n in sorted(sigs.items()): print(f"   {label:21} x{n:<2} {sig[:400]}")
    h = collections.Counter(d["heldLog"])
    print(f"the held revision, up to the helper's last check: {dict(sorted(h.items()))}; discovery digests waiting: {d['heldCount']}; authorization reads expected: {d['authorizationReads']}")
    print("order: " + "".join(code[e] for e in d["heldLog"]) + "\n")
