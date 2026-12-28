#!/usr/bin/env python3
"""L-2 targeted review: what the instrumented copy of V6d's test (zz-review-v6d.spec.ts) saw. Usage: v6d-timing-summary.py <obs.jsonl>
For each run: every change of Ask again's words (a MutationObserver's times), how long the busy words stood, the
frame interval around it, and what the test's own frame-by-frame sampler saw."""
import json, statistics, sys
runs = [json.loads(l) for l in open(sys.argv[1])]; LABEL = sys.argv[2] if len(sys.argv) > 2 else "alone"
for proj in sorted({r["project"] for r in runs}):
    rs = [r for r in runs if r["project"] == proj]; busy = []; delay = []; gaps = []; missed = 0; none = 0
    for r in rs:
        ch = r["changes"]; on = [i for i, (t, w) in enumerate(ch) if w.startswith("Checking")]
        if not on: none += 1; continue
        t0 = ch[on[0]][0]; t1 = next((t for t, w in ch[on[0] + 1:] if not w.startswith("Checking")), None)
        if t1 is None: continue
        busy.append(t1 - t0); delay.append(t0 - r["key"])
        fr = [f for f in r["frames"] if t0 - 100 <= f <= t1 + 100]; gaps += [b - a for a, b in zip(fr, fr[1:])]
        if not any(w.startswith("Checking") for w in r["seen"]["words"]): missed += 1
    q = lambda v, p: sorted(v)[min(len(v) - 1, int(p * len(v)))]
    print(f"## {proj}: {len(rs)} runs, {LABEL}")
    print(f"   runs in which the words never changed to 'Checking…' at all (by the observer): {none}")
    print(f"   runs in which the test's own sampler did not see 'Checking…': {missed}")
    print(f"   what the sampler saw: focus {sorted({tuple(r['seen']['focus']) for r in rs})}; words {sorted({tuple(sorted(r['seen']['words'])) for r in rs})}")
    if busy:
        print(f"   how long the busy words stood, ms: min {min(busy):.1f}, median {statistics.median(busy):.1f}, 90th percentile {q(busy, .9):.1f}, max {max(busy):.1f}")
        print(f"   from the key press to the busy words, ms: min {min(delay):.1f}, median {statistics.median(delay):.1f}, max {max(delay):.1f}")
        print(f"   interval between animation frames around it, ms: median {statistics.median(gaps):.1f}, max {max(gaps):.1f}")
        print(f"   runs whose busy words stood for less than one median frame interval: {sum(b < statistics.median(gaps) for b in busy)}")
        print("   each run's busy time, ms, sorted: " + " ".join(f"{b:.0f}" for b in sorted(busy)))
