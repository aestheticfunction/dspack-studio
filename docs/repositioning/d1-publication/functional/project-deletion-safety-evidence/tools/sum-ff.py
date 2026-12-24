"""Which assertion each failing test failed on, from Playwright's list output. Usage: python3 -I sum-ff.py <run.txt>"""
import re, sys
t = re.sub(r"\x1b\[[0-9;]*m", "", open(sys.argv[1]).read())
blocks = re.split(r"\n  \d+\) ", t)[1:]
print(f"{len(blocks)} failed; {re.search(r'(\d+) passed', t).group(1) if re.search(r'(\d+) passed', t) else 0} passed")
for b in blocks:
    title = b.split("\n")[0].split(" › ")[-1].strip(" ─")
    errs = [e.strip() for e in re.findall(r"^\s+(?:Error: )(.+)$", b, re.M)]
    got = re.search(r"(Received:?\s.*|Expected:\s.*)", b)
    exp = re.findall(r"^\s+(?:Expected|Received)[^:\n]*:\s*(.+)$", b, re.M)
    diff = [d.strip() for d in re.findall(r"^\s+[-+]\s+(.+)$", b, re.M) if not d.startswith(("Expected", "Received"))][:3]
    print(f"- {title}\n    {errs[0] if errs else '?'}\n    {' | '.join(exp[:2]) or ' ; '.join(diff)}")
print("passed:"); [print("- " + m.split(" › ")[-1]) for m in re.findall(r"✓ .*", t)]
