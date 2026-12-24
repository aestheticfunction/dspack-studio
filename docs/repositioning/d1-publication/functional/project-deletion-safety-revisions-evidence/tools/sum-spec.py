"""One paragraph for each run of the spec: passed and failed, which tests, and what each failed on. Usage: python3 -I sum-spec.py <file.txt>..."""
import os, re, sys
for f in sys.argv[1:]:
    t = re.sub(r"\x1b\[[0-9;]*m", "", open(f, errors="replace").read())
    n = {k: int(m.group(1)) if (m := re.search(rf"^\s+(\d+) {k}\b", t, re.M)) else 0 for k in ("passed", "failed", "flaky", "skipped", "did not run")}
    print(f"{os.path.basename(f)[:-4]}: {n['failed']} failed, {n['passed']} passed" + "".join(f", {n[k]} {k}" for k in ("flaky", "skipped", "did not run") if n[k]))
    by = {}
    for b in re.split(r"\n  \d+\) ", t)[1:]:
        title = re.sub(r"[ ─]+$", "", b.split("\n")[0].split(" › ")[-1])
        err = (re.findall(r"^\s+Error: (.+)$", b, re.M) or re.findall(r"^\s+(Test timeout.+)$", b, re.M) or ["?"])[0].strip()
        by.setdefault(title.split(" ")[0], []).append((title, err))
    for k in sorted(by, key=lambda x: int(x[1:])):
        for title, err in by[k]: print(f"    {title[:110]}\n        {err[:230]}")
