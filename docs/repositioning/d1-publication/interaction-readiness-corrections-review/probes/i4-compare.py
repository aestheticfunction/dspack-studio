#!/usr/bin/env python3
"""Interaction-readiness review: I4 at the artifact built from main and at the head's, side by side, from the probe's
observations (Q1, Q2, Q5). Counts are focus stops; "bar" a stop under a sticky bar, "tabs" one under the panel's sticky
tabs; w wholly, p partly.
Usage: i4-compare.py <base observations.jsonl> <head observations.jsonl> <base pairs.jsonl> <head pairs.jsonl>"""
import json, sys
from collections import Counter
load = lambda f: [json.loads(l) for l in open(f) if l.strip()]
base, head, bpairs, hpairs = (load(f) for f in sys.argv[1:5])
order = ["320x568", "360x800", "390x844", "768x1024", "800x360", "844x390", "1024x768", "1440x900"]
def kinds(by):
    c = Counter()
    for v, n in by.items():
        if v == "clear": c["clear"] += n; continue
        for part in v.split("+"):
            k, _, how = part.partition(":")
            if k in ("bar", "tabs"): c[f"{k} {how[0]}"] += n
        if not any(p.startswith(("bar", "tabs")) for p in v.split("+")): c["other"] += n
    return c
fmt = lambda c, k: f"{c[k + ' w']:2}w {c[k + ' p']:2}p"
for v in ("0.9.1", "1.0"):
    print(f"A2UI {v}\n")
    print("Q1: sheet-next shown (narrow layouts); 70 stops by Tab, 90 by Shift+Tab; and the A4 review's own stop")
    print(f"  {'size':9} | A4 stop, base -> head              | by Tab, under the bar: base -> head | by Shift+Tab, under the tabs: base -> head | every stop under bar or tabs, of 160: base -> head")
    for size in order:
        row = {}
        for name, rows in (("base", base), ("head", head)):
            q = next(r for r in rows if r["p"] == "Q1" and r["v"] == v and r["size"] == size)
            a = next(r for r in rows if r["p"] == "Q1-a4" and r["v"] == v and r["size"] == size)
            f, b = kinds(q["forward"]["by"]), kinds(q["backward"]["by"])
            row[name] = (a["reached"]["verdict"] if a["reached"] else "focus lost", f, b, q["forward"]["stops"] + q["backward"]["stops"] - f["clear"] - b["clear"])
        (ab, fb, bb, tb), (ah, fh, bh, th) = row["base"], row["head"]
        print(f"  {size:9} | {ab:>15} -> {ah:<15} | {fmt(fb, 'bar')} -> {fmt(fh, 'bar')}          | {fmt(bb, 'tabs')} -> {fmt(bh, 'tabs')}                 | {tb:3} -> {th:3}")
    print("\nQ2: a confirmation open in the Sample; 80 stops each way, and four stops by Tab from every wheel position")
    print(f"  {'bar':8} {'size':9} | both ways, under the bar: base -> head | both ways, under the tabs: base -> head | from the wheel positions, under the bar / under the tabs: base -> head | confirmation over the tabs with focus in it (px, - is none): base -> head")
    for which in ("withdraw", "restore"):
        for size in order:
            row = {}
            for name, rows in (("base", base), ("head", head)):
                q = next((r for r in rows if r["p"] == "Q2" and r["v"] == v and r["size"] == size and r["which"] == which), None)
                if not q: break
                c = kinds(q["forward"]["by"]) + kinds(q["backward"]["by"])
                w = Counter("bar" if "bar" in x["verdict"] else "tabs" if "tabs" in x["verdict"] else "other" for x in q["wheel"]["notClear"])
                gaps = [x["barTop"] - x["tabsBottom"] for x in q["inBar"] if x["tabsBottom"] is not None]
                over = max(0, -min(gaps)) if gaps else 0
                row[name] = (c, w, over)
            if len(row) < 2: continue
            (cb, wb, ob), (ch, wh, oh) = row["base"], row["head"]
            print(f"  {which:8} {size:9} | {fmt(cb, 'bar')} -> {fmt(ch, 'bar')}             | {fmt(cb, 'tabs')} -> {fmt(ch, 'tabs')}              | {wb['bar']:2} / {wb['tabs']:2} -> {wh['bar']:2} / {wh['tabs']:2}                                                | {ob or '-'} -> {oh or '-'}")
    print()
print("Q5 (A2UI 0.9.1): one Tab from every control shown clear at every wheel position: where the next control lands")
print(f"  {'size':9} | pairs base, head | landed under the bar: base -> head | of those, multi-line fields (TEXTAREA): base -> head | landed under the tabs: base -> head")
for size in order:
    b = next((r for r in bpairs if r["p"] == "Q5" and r["size"] == size), None)
    h = next((r for r in hpairs if r["p"] == "Q5" and r["size"] == size), None)
    def cnt(r):
        if not r: return None
        bar = sum(n for k, n in r["by"].items() if " bar:" in k)
        ta = sum(n for k, n in r["by"].items() if " bar:" in k and " TEXTAREA " in k)
        tabs = sum(n for k, n in r["by"].items() if " tabs:" in k and " bar:" not in k)
        return r["pairs"], bar, ta, tabs
    cb, ch = cnt(b), cnt(h)
    if not ch: continue
    s = lambda x, i: "not run" if x is None else str(x[i])
    print(f"  {size:9} | {s(cb, 0):>7}, {s(ch, 0):<7} | {s(cb, 1):>7} -> {s(ch, 1):<24} | {s(cb, 2):>7} -> {s(ch, 2):<41} | {s(cb, 3):>7} -> {s(ch, 3)}")
print("\n  At the head, every landing under the bar:")
for h in sorted((r for r in hpairs if r["p"] == "Q5"), key=lambda r: order.index(r["size"])):
    for e in h["examples"]:
        if "bar" in e["verdict"]: print(f"    {h['size']}: panel at {e['at']}: Tab from {e['from']} to {e['to']} ({e['kind']}): {round(e['shown'] * 100)}% of it shown, {e['box'][0]}..{e['box'][1]} against the bar from {e['barTop']}; its guidance {'none' if e['hint'] is None else str(round(e['hint'] * 100)) + '% shown'}")
