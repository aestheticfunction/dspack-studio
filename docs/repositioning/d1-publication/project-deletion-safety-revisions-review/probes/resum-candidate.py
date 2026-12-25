#!/usr/bin/env python3
"""Review: the candidate's own totals summed again from its raw files, read-only. Usage: resum-candidate.py <evidence dir>"""
import re, sys, os
E = sys.argv[1]
def lines(p): return open(os.path.join(E, p)).read().splitlines()
for where in ("passing", "baseline"):
    L = [l for l in lines(f"{where}/repeated-presses.txt") if "pressed twice for real" in l]
    tot = rem = 0
    for l in L:
        for a, b in re.findall(r"(\d+)/(\d+)", l.split("|")[1]): rem += int(a); tot += int(b)
    over = sum(int(re.search(r"over the pressed place at\s+(\d+)", l).group(1)) for l in L)
    least = min(float(re.search(r"sideways\s+(-?[\d.]+)", l).group(1)) for l in L)
    print(f"{where}/repeated-presses.txt: {len(L)} sizes; double presses {tot}, removed {rem}; places where the acting button was over the pressed place {over}; least sideways distance {least}")
L = [l for l in lines("passing/pressed-again.txt") if "sequences" in l and "asked" in l]
seq = sum(int(re.search(r"(\d+) sequences", l).group(1)) for l in L); asked = sum(int(re.search(r"(\d+) asked", l).group(1)) for l in L)
presses = sum(int(re.search(r"(\d+) presses", l).group(1)) for l in L); removed = sum(int(re.search(r"projects removed (\d+)", l).group(1)) for l in L)
noscroll = sum(int(re.search(r"\((\d+) of them with no scroll", l).group(1)) for l in L)
sizes = set(l.split()[0] for l in L); half = [l for l in L if "zoom 0.5" in l]
print(f"passing/pressed-again.txt: {len(L)} lines, {len(sizes)} sizes; sequences {seq}, asked {asked}, presses {presses}, projects removed {removed}; other records changed with no scroll between the presses {noscroll}; at zoom 0.5: {sum(int(re.search(r'(\d+) sequences', l).group(1)) for l in half)} sequences, {sum(int(re.search(r'(\d+) asked', l).group(1)) for l in half)} asked")
for where in ("passing", "baseline"):
    L = [l for l in lines(f"{where}/pinched.txt") if "double taps asked" in l]
    a = sum(int(re.search(r"(\d+) of (\d+) double taps", l).group(1)) for l in L); n = sum(int(re.search(r"(\d+) of (\d+) double taps", l).group(2)) for l in L)
    rem = sum(int(re.search(r"projects removed (\d+)", l).group(1)) for l in L); side = max(float(re.search(r"sideways by up to ([\d.]+)", l).group(1)) for l in L)
    aside = min(float(re.search(r"at least ([\d.]+) px", l).group(1)) for l in L)
    print(f"{where}/pinched.txt: {len(L)} lines, sizes {sorted(set(l.split()[0] for l in L))}; double taps {n}, asked {a}, projects removed {rem}; least distance aside {aside}; most sideways movement {side}")
