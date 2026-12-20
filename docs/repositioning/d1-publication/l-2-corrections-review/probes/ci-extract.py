#!/usr/bin/env python3
"""L-2 targeted review: what CI's test-job log says. Usage: ci-extract.py <test job log> <protocol job log>
Prints the commit checked out, every unit and Playwright total, the artifact checks, and the experimental step's
dot-reporter marks counted (· passed, ° skipped, × failed, ± flaky, T timed out, F failed)."""
import collections, re, sys
ansi = re.compile(r"\x1b\[[0-9;]*m")
lines = [ansi.sub("", l) for l in open(sys.argv[1], encoding="utf-8").read().splitlines()]
for i, l in enumerate(lines):
    if re.search(r"HEAD is now at|Test Files|      Tests |^.{29}  \d+ (passed|skipped|failed|flaky|did not run)|check-default-artifact:|check-experimental-deploy:|l2-in-flight|Retry #|retries", l):
        print(f"{i+1}: {l[29:][:190]}")
start = next(i for i, l in enumerate(lines) if "playwright.composer-experimental.config" in l and "Run" in l)
end = next(i for i, l in enumerate(lines) if i > start and re.search(r"^.{29}  \d+ passed", l))
c = collections.Counter()
for l in lines[start:end]:
    body = l[29:]
    if body and body[0] in "·°×±TF" and re.fullmatch(r"[·°×±TF]+", body): c.update(body)
print(f"\nexperimental Playwright step: log lines {start+1} to {end+1}; marks {dict(c)}")
p = [ansi.sub("", l) for l in open(sys.argv[2], encoding="utf-8").read().splitlines()]
print("\nprotocol-p0:")
for l in p:
    if re.search(r"controls ok|baseline", l): print("   " + l[29:][:170])
