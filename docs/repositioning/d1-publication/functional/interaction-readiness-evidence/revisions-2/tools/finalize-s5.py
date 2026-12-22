# Second targeted revisions, step S5: the record's header and status table, section 25 from section25-draft.md with
# its placeholders filled from fill.json, and roadmap 7.51's title, Built and Results rows. TR-5's marked additions are
# tr5-patch.py's, run before this. Each anchor must occur once.
import json, os, sys
root = "/home/user/dspack-studio/docs/repositioning/d1-publication/functional/"
here = os.path.dirname(os.path.abspath(__file__))
fill = json.load(open(sys.argv[1]))
def once(s, a, b):
    assert s.count(a) == 1, a[:80]
    return s.replace(a, b)
rec = open(root + "INTERACTION-READINESS.md").read()
rec = once(rec, """**Second targeted revisions directed** after the targeted independent review (TARGETED REVISIONS REQUIRED, F-2, with
F-3 and F-4): TR-3, TR-4 and TR-5, in section 24 and after, written before their code; the direction is A6-DECISIONS
section 25. The stop is at targeted independent acceptance.""",
"""**Second targeted revisions directed and built** after the targeted independent review (TARGETED REVISIONS REQUIRED,
F-2, with F-3 and F-4): TR-3, TR-4 and TR-5. Section 24 was written before their code; section 25 records what was
done and observed. The direction is A6-DECISIONS section 25. The stop is at targeted independent acceptance.""")
rec = once(rec, "the commits after it change `docs/` only |\n| Authorized |",
"the commits after it change `docs/` only |\n| Second revised code head | `efd4a2ff60b11591cd9920df45654f5bdf8a3928`, the second targeted revisions' last commit that changes code or tests (section 25); the commits after it change `docs/` only |\n| Authorized |")
sec = open(os.path.join(here, "section25-draft.md")).read()
for k, v in [(k, v) for k, v in fill.items() if not k.startswith("ROADMAP_")]:
    sec = once(sec, "{{" + k + "}}", v)
assert "{{" not in sec, sec[sec.index("{{"):sec.index("{{") + 40]
rec = rec.rstrip("\n") + "\n\n" + sec.rstrip("\n") + "\n"
open(root + "INTERACTION-READINESS.md", "w").write(rec)
rm = open(root + "ROADMAP.md").read()
rm = once(rm, "### 7.51 Second targeted revisions of the interaction-readiness increment: directed\n",
"### 7.51 Second targeted revisions of the interaction-readiness increment: directed, built, at targeted independent acceptance\n")
row = "| Not authorized | A merge, deployment or activation; unrelated accessibility remediation; IR-RL-5's correction; any subsequent increment |\n"
rm = once(rm, row, row + fill["ROADMAP_BUILT"] + "\n" + fill["ROADMAP_RESULTS"] + "\n")
open(root + "ROADMAP.md", "w").write(rm)
print("done")
