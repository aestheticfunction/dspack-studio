"""Shared inputs and result records for the P0 checks.

Every check reads the same subjects: the catalogs dspack-emit derives (emit-all.mjs output in the work directory)
and the governed-instance cases committed in ../cases/instances.json. Every result names its subject and what was
expected, and records what happened: pass, fail, error (the validator could not run on it), or n/a with the reason.
Controls run first on upstream's own fixtures: a check whose positive control fails, or whose negative control
passes, is reported as not trustworthy and none of its subject results count.
"""
import copy, json, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
CASES = json.load(open(os.path.join(HERE, "..", "cases", "instances.json")))["cases"]
# P1b: the same governed cases emitted in A2UI 1.0 by Composer's pipeline (messages only; renderer-generated 1.0 actions
# are P2b, so the 0.9 action messages above are never counted as 1.0 actions).
_V1_0 = os.path.join(HERE, "..", "cases", "instances.v1_0.json")
CASES_V1_0 = json.load(open(_V1_0))["cases"] if os.path.exists(_V1_0) else []
# P2b: the renderer-generated 1.0 action messages of the same cases, pressed in the 1.0 renderer
# (cases/actions.v1_0.json, written by e2e/composer-p2b.spec.ts). Only these count as 1.0 actions.
_ACTIONS_V1_0 = os.path.join(HERE, "..", "cases", "actions.v1_0.json")
RENDERER_ACTIONS_V1_0 = json.load(open(_ACTIONS_V1_0))["cases"] if os.path.exists(_ACTIONS_V1_0) else []


def catalogs(work):
    """The derived catalogs, by (reference, version): Astryx (the compositions' design system) and shadcn/ui v3."""
    out = {}
    for ref in ("astryx", "shadcn-v3"):
        d = json.load(open(os.path.join(work, f"emitted-{ref}.json")))
        for v, c in d["catalogs"].items():
            out[(ref, v)] = c
    return out


class Results:
    def __init__(self, check, work=""):
        self.check = check
        # Validators print absolute paths; a result names files relative to the work directory, never a machine path.
        self.prefix = os.path.abspath(work).rstrip("/") + "/" if work else None
        self.rows = []
        self.controls = []

    def clean(self, text):
        return text.replace(self.prefix, "") if self.prefix else text

    def control(self, name, expected_ok, ok, detail=""):
        self.controls.append({"name": name, "expected": "valid" if expected_ok else "invalid", "trustworthy": ok == expected_ok, "detail": self.clean(detail)[:400]})

    def add(self, subject, expected, outcome, detail=""):
        assert outcome in ("pass", "fail", "error", "n/a")
        self.rows.append({"subject": subject, "expected": expected, "outcome": outcome, "detail": self.clean(detail)[:600]})

    def write(self, work):
        trustworthy = all(c["trustworthy"] for c in self.controls) and bool(self.controls)
        doc = {"check": self.check, "trustworthy": trustworthy, "controls": self.controls, "results": self.rows}
        with open(os.path.join(work, f"result-{self.check}.json"), "w") as f:
            json.dump(doc, f, indent=1)
        counts = {}
        for r in self.rows:
            counts[r["outcome"]] = counts.get(r["outcome"], 0) + 1
        print(f"{self.check}: controls {'ok' if trustworthy else 'NOT TRUSTWORTHY'}; " + ", ".join(f"{k} {v}" for k, v in sorted(counts.items())))


def short(e):
    return f"{type(e).__name__}: {' '.join(str(e).split())[:400]}"


def first_line(s):
    return " ".join(s.split())[:400]
