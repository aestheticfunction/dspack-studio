#!/usr/bin/env python3
"""Recovery UX review: what each failing page showed, from Playwright's error-context.md (the page's accessibility
snapshot at the failure). Usage: page-at-failure.py <results directory>
For each failed test: the status line(s), every alert, and the recovery buttons with their disabled state.
Only the page snapshot is read (the part between "# Page snapshot" and "# Test source"). An alert with no text is
Next.js's route announcer, which every page carries; it is counted apart."""
import pathlib, re, sys
root = pathlib.Path(sys.argv[1])
for d in sorted(p for p in root.iterdir() if (p / "error-context.md").exists()):
    t = (d / "error-context.md").read_text(encoding="utf-8")
    name = re.search(r"^- Name: (.*)$", t, re.M); loc = re.search(r"^- Location: (.*)$", t, re.M)
    snap = t.split("# Page snapshot", 1)[-1].split("# Test source", 1)[0]
    status = re.findall(r"- status(?: \[[^\]]*\])*:? ?(.*)", snap)
    alerts = re.findall(r"- alert(?: \[[^\]]*\])*:? ?(.*)", snap)
    buttons = re.findall(r'- button "((?:Finish restoring|Remove what was copied)[^"]*)"((?: \[[^\]]*\])*)', snap)
    print(f"{d.name[-70:]}\n   {(name.group(1) if name else '')[-150:]}\n   status: {status or 'none in the snapshot'}; alerts with text: {[a for a in alerts if a.strip()] or 'none'} (empty route announcers: {sum(1 for a in alerts if not a.strip())}); recovery buttons: {[(b, s.strip()) for b, s in buttons] or 'none'}")
