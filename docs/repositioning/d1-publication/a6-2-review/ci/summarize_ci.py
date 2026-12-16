#!/usr/bin/env python3
"""
A6.2 independent review: totals read from the actual CI job logs (downloaded with `gh api .../actions/jobs/<id>/logs`).
Usage: summarize_ci.py <log file> ...   (timestamps and colour codes are stripped here)
Prints, per job log: every vitest total with the package it belongs to, the eight A6.2 files' counts, every
Playwright total, type-check errors, the isolation checks, the V5 performance ratios, and any error line.
"""
import re, sys, json
for path in sys.argv[1:]:
    raw = open(path, encoding="utf8", errors="replace").read()
    L = [re.sub(r"\x1b\[[0-9;]*m", "", re.sub(r"^﻿?[0-9T:.\-]+Z ", "", l)) for l in raw.split("\n")]
    print(f"========== {path.split('/')[-1]} ({len(L)} lines)")
    group = ""
    for i, l in enumerate(L):
        if l.startswith("##[group]Run "):
            group = l[13:]
            if re.search(r"playwright test|vitest|pnpm (-r )?test|typecheck|build|check|interop|conformance|validators", group):
                print(f"-- step: {group[:150]}")
        m = re.match(r"^(?:(\S+) test: )?\s*Test Files\s+(.*)$", l)
        if m:
            tests = re.sub(r"^(?:\S+ test: )?\s*", "", L[i + 1])
            pkg = m.group(1) or ""
            if not pkg:
                for k in range(i, max(0, i - 300), -1):
                    mm = re.match(r"^> (\S+?)@\S+ test", L[k])
                    if mm:
                        pkg = mm.group(1)
                        break
            print(f"   vitest | {pkg or '?'} | Test Files {m.group(2).strip()} | {tests.strip()}")
        if re.search(r"portability/a6-2-[a-z-]+\.test\.ts", l) and "✓" in l:
            print(f"   a6.2 file | {re.sub(r'^(?:\S+ test: )?\s*', '', l).strip()[:140]}")
        if re.match(r"^\s+\d+ (passed|skipped|failed|flaky|did not run|interrupted)\b", l):
            print(f"   playwright | {l.strip()}")
        if re.search(r"check-default-artifact:|check-experimental-deploy:|configs and artifact", l):
            print(f"   isolation | {l.strip()[:200]}")
        if "V5 budget" in l:
            mm = re.search(r"V5 budget: (\{.*\})", l)
            if mm:
                try:
                    b = json.loads(mm.group(1))
                    print(f"   performance | V5 budget ratios: {json.dumps(b.get('ratios', b.get('ratio', {k: v for k, v in b.items() if k != 'counts'})))[:400]}")
                except Exception:
                    print(f"   performance | {mm.group(1)[:400]}")
        if re.search(r"error TS\d+|##\[error\]|Process completed with exit code [1-9]|\bflaky\b|retry #", l):
            print(f"   !! {l.strip()[:200]}")
        if re.search(r"baseline|PASS|FAIL|passed|failed|controls?", l) and re.search(r"Conformance|validators|S3 transcripts", group) and len(l) < 220 and not l.startswith("##"):
            print(f"   p0 | {l.strip()[:200]}")
