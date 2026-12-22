#!/usr/bin/env python3
"""Interaction-readiness review (the Recovery UX review's script; the pattern also takes the interaction-readiness unit file and the V5 budget lines): what CI's job logs say. Usage: ci-extract.py <test job log> <protocol job log>
Prints the commit checked out, every unit and Playwright total, the artifact checks, any retry or flaky line, the
recovery UX unit file by name, and for each Playwright step: its "Running N tests" line, its total line, any
failed, flaky, interrupted or did-not-run line between them, and whether a failure mark (×, ±, T or F) stands in any
line made only of dot-reporter marks. The marks are not counted to a total: the reporter's dots share lines with what
the tests print, so a count of whole lines of marks falls short of the total line (see LIMITATIONS.md)."""
import collections, re, sys
ansi = re.compile(r"\x1b\[[0-9;]*m")
lines = [ansi.sub("", l) for l in open(sys.argv[1], encoding="utf-8").read().splitlines()]
body = lambda l: l[29:]
pat = re.compile(r"HEAD is now at|Merge [0-9a-f]{40} into|Test Files|      Tests |^\s+\d+ (passed|skipped|failed|flaky|did not run|interrupted)|check-default-artifact:|check-experimental-deploy|out-local carries|recovery-ux|interaction-readiness|v5-budget|Retry #|retries|flaky|##\[error\]|##\[group\]Run pnpm|##\[group\]Run node|##\[group\]Run S3")
for i, l in enumerate(lines):
    b = body(l)
    if pat.search(b): print(f"{i+1}: {b[:200]}")
print()
runs = [i for i, l in enumerate(lines) if "##[group]Run pnpm exec playwright test" in l]
for start in runs:
    end = next((i for i in range(start + 1, len(lines)) if re.search(r"^\s+\d+ passed", body(lines[i]))), None)
    if end is None: print(f"line {start+1}: no total found"); continue
    seg = [body(l) for l in lines[start:end]]
    running = next((b.strip() for b in seg if re.match(r"^Running \d+ tests? using", b)), "no Running line")
    bad = [b.strip() for b in seg + [body(l) for l in lines[end:end + 6]] if re.match(r"^\s+\d+ (failed|flaky|interrupted|did not run)", b)]
    marks = collections.Counter()
    for b in seg:
        if b and re.fullmatch(r"[·°×±TF]+", b): marks.update(b)
    tail = "; ".join(body(l).strip() for l in lines[end - 1:end + 1] if re.match(r"^\s+\d+ (passed|skipped)", body(l)))
    print(f"{body(lines[start])[11:]}\n   log lines {start+1} to {end+1}; {running}; total: {tail}; failed/flaky/interrupted/did-not-run lines: {bad or 'none'}; failure marks in lines of marks only: {sum(marks[m] for m in '×±TF')}")
p = [ansi.sub("", l) for l in open(sys.argv[2], encoding="utf-8").read().splitlines()]
print("\nprotocol-p0:")
for l in p:
    if re.search(r"controls ok|baseline|HEAD is now at| pass| fail", l): print("   " + body(l)[:170])
