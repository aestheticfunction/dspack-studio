# sum-ff.py <dir> <label>...: for each run, its counts and, by test, the assertion(s) that failed.
import re, sys, os
d = sys.argv[1]
for lab in sys.argv[2:]:
    p = os.path.join(d, lab + ".txt"); t = open(p, encoding="utf-8").read()
    t = re.sub(r"\x1b\[[0-9;]*m", "", t)
    counts = "; ".join(x.strip() for x in re.findall(r"^\s+\d+ (?:passed|failed|flaky|skipped|did not run).*$", t, re.M))
    print(f"\n{lab}: {counts}")
    blocks = re.split(r"^  \d+\) ", t, flags=re.M)[1:]
    for b in blocks:
        head = b.split("\n", 1)[0]
        title = re.sub(r"\s*─+\s*$", "", head.split(" › ")[-1])
        errs = []
        for m in re.finditer(r"^\s+(?:\w*Error:|Test timeout)\s*(.*)$", b, re.M):
            e = re.sub(r"\s*expect\(.*", "", m.group(1)).strip()
            if e and e not in errs: errs.append(e)
        print(f"  failed  {title[:110]} | {'; '.join(errs)[:260]}")
