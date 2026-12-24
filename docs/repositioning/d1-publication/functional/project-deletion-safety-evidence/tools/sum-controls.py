"""One line for each negative control: how many failed, in which tests, and the first assertion of each kind. Usage: python3 -I sum-controls.py <dir of <name>.txt>"""
import glob, os, re, sys
for f in sorted(glob.glob(os.path.join(sys.argv[1], "c[0-9][0-9]-*.txt"))):
    t = re.sub(r"\x1b\[[0-9;]*m", "", open(f).read())
    p = re.search(r"(\d+) passed", t)
    blocks = re.split(r"\n  \d+\) ", t)[1:]
    by = {}
    for b in blocks:
        title = b.split("\n")[0].split(" › ")[-1]
        k = title.split(" ")[0]
        err = (re.findall(r"^\s+Error: (.+)$", b, re.M) or ["?"])[0].strip()
        err = re.sub(r"disposable-\w at \d+", "<card, scroll>", err)
        by.setdefault(k, {}).setdefault(re.sub(r"\d+ ms apart, at [\d., ]+ of", "... of", err)[:130], []).append(title)
    n = sum(len(v) for d in by.values() for v in d.values())
    print(f"{os.path.basename(f)[:-4]}: {n} failed, {p.group(1) if p else 0} passed")
    for k in sorted(by, key=lambda x: int(x[1:])):
        for err, ts in list(by[k].items())[:3]:
            print(f"    {k} x{len(ts)}: {err}")
