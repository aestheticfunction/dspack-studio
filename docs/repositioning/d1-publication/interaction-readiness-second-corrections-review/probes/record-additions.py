#!/usr/bin/env python3
"""Interaction-readiness second corrections review (the previous review's script): every line REMOVED from a record between two commits, and whether it is
kept whole and in order in an added line that differs from it only by one inserted run of words (a correction "by
addition"). Prints each insertion's beginning. Read-only (git diff). Usage: record-additions.py <repository> <from> <to>"""
import subprocess, sys
repo, P, H = sys.argv[1:4]
git = lambda *a: subprocess.run(["git", "-C", repo, *a], capture_output=True, text=True, check=True).stdout
for f in git("diff", "--name-only", "--diff-filter=M", P, H, "--", "docs").split():
    d = git("diff", "-U0", P, H, "--", f).split("\n")
    removed = [l[1:] for l in d if l.startswith("-") and not l.startswith("---")]
    added = [l[1:] for l in d if l.startswith("+") and not l.startswith("+++")]
    kept = 0
    for r in removed:
        found = None
        for a in added:
            if len(a) <= len(r): continue
            i = 0
            while i < len(r) and r[i] == a[i]: i += 1
            j = 0
            while j < len(r) - i and r[len(r) - 1 - j] == a[len(a) - 1 - j]: j += 1
            if i + j >= len(r):  # the removed line is a prefix plus a suffix of the added one: one insertion, nothing else
                found = a[i:len(a) - (len(r) - i)]; break
        if found is None: print(f"   NOT KEPT in {f}: {r[:150]}")
        else:
            kept += 1
            t = found.strip().rstrip("|").strip()
            print(f"   kept: {r[:48]!r}...  one insertion of {len(found)} characters, in italics {t.lstrip('. ').startswith('*') and t.endswith('*')}: {t[:120]!r}...")
    print(f"  {f}: lines added {len(added)}, removed {len(removed)}, of which kept whole with one insertion: {kept}")
