"""Reprices the token volumes measured on the gateway at each candidate model's list price.
Inputs are the measured figures in evidence/outputs/gateway-usage-by-day.csv and the list prices in
evidence/records/sources.md. Everything marked ASSUMED is an assumption this script makes visible;
the benchmark in EVALUATION-PLAN.md exists to replace those assumptions with measurements.
Usage: python3 cost-model.py
"""
# Measured, Claude Haiku 4.5 through ds-ai-gateway (tokens as that model counts them).
ASTRYX_BUILD = dict(inp=519103 / 34, out=39165 / 34)   # 2026-11-25: 80 calls, 34 builds that passed the gates
CALLS_PER_BUILD = 41 / 34                               # 41 generation or repair calls for those 34 builds
SHADCN_CALL = dict(inp=66850, out=1270)                 # 2026-10-15/16: mean of 458 calls above 30,000 input tokens
PLAN_CALL = dict(inp=1000, out=150)                     # a planning call, either design system
# ASSUMED: shadcn/ui needs the same number of calls for each passing build as Astryx did.
SHADCN_BUILD = dict(inp=CALLS_PER_BUILD * SHADCN_CALL["inp"] + PLAN_CALL["inp"],
                    out=CALLS_PER_BUILD * SHADCN_CALL["out"] + PLAN_CALL["out"])
SHADCN_LARGEST_CALL = 87647                             # largest request logged (2026-08-10)

# name: (input $/MTok, output $/MTok, tokens relative to Haiku 4.5, thinking tokens as a multiple of visible output: low, high)
MODELS = {
    "anthropic/claude-haiku-4.5 (baseline)": (1.00, 5.00, 1.00, (0, 0)),     # measured: no thinking is requested today
    "anthropic/claude-haiku-5.5":            (0.10, 0.50, 1.30, (1, 3)),     # 1.30: the provider's "approximately 30 percent more tokens"; thinking ASSUMED
    "anthropic/claude-sonnet-5.6":           (2.00, 10.00, 1.30, (1, 3)),    # thinking cannot be turned off; volume ASSUMED
    "openai/gpt-6-luna":                     (0.10, 0.50, 0.85, (0, 3)),     # 0.85 ASSUMED from the bench's o200k_base estimate; reasoning ASSUMED
    "openai/gpt-6.2-sol":                    (2.00, 10.00, 0.85, (0, 3)),
}
HAIKU55_LONG = (0.50, 2.50)                              # Haiku 5.5 above 100,000 prompt tokens

def cost(tokens, model, think):
    pin, pout, k, _ = MODELS[model]
    visible = tokens["out"] * k
    return (tokens["inp"] * k * pin + (visible + think * visible) * pout) / 1e6

print("Cost for each build that passes the gates (USD), if the repair rate equals the baseline's (ASSUMED)")
print(f"{'model':42} {'Astryx':>17} {'shadcn/ui':>17}")
rows = {}
for m, (_, _, k, (lo, hi)) in MODELS.items():
    a = (cost(ASTRYX_BUILD, m, lo), cost(ASTRYX_BUILD, m, hi))
    s = (cost(SHADCN_BUILD, m, lo), cost(SHADCN_BUILD, m, hi))
    rows[m] = (a, s)
    fmt = lambda p: f"{p[0]:.4f}" if abs(p[0] - p[1]) < 5e-5 else f"{p[0]:.4f}-{p[1]:.4f}"
    print(f"{m:42} {fmt(a):>17} {fmt(s):>17}")
k55 = MODELS["anthropic/claude-haiku-5.5"][2]
print(f"\nHaiku 5.5 price step: a typical shadcn/ui call is about {SHADCN_CALL['inp'] * k55:,.0f} prompt tokens on its tokenizer; "
      f"the largest logged call would be about {SHADCN_LARGEST_CALL * k55:,.0f}, above the 100,000 step.")
long = [(SHADCN_BUILD["inp"] * k55 * HAIKU55_LONG[0] + SHADCN_BUILD["out"] * k55 * (1 + t) * HAIKU55_LONG[1]) / 1e6 for t in (1, 3)]
print(f"Haiku 5.5 on shadcn/ui if every call were above the step: {long[0]:.4f}-{long[1]:.4f}")

# A moderated session, ASSUMED: 20 single builds and 3 journeys of 5 builds each = 35 builds that pass.
SESSION_BUILDS = 35
print(f"\nOne moderated session (ASSUMED {SESSION_BUILDS} passing builds), and a cohort of 5 designers with 2 sessions each (10 sessions)")
print(f"{'model':42} {'session Astryx':>15} {'session shadcn':>15} {'10 sessions, half each':>23}")
for m, (a, s) in rows.items():
    sa, ss = a[1] * SESSION_BUILDS, s[1] * SESSION_BUILDS
    print(f"{m:42} {sa:>15.2f} {ss:>15.2f} {5 * sa + 5 * ss:>23.2f}")

# Worst case for one call and for one minute on the baseline: the Worker's own limits.
BODY_LIMIT_BYTES, BYTES_PER_TOKEN, MAX_OUT = 512 * 1024, 3.5, 8192   # 3.5 bytes a token: measured on shadcn/ui requests (about 230 KB, about 66,000 tokens)
worst_call = (BODY_LIMIT_BYTES / BYTES_PER_TOKEN * 1.00 + MAX_OUT * 5.00) / 1e6
print(f"\nWorst case on the baseline: one call {worst_call:.3f}; one request (2 calls) {2 * worst_call:.3f}; "
      f"one minute at the gateway's 5 calls {5 * worst_call:.2f}; minutes to reach 10.00 at that rate {10 / (5 * worst_call):.0f}")

# The benchmark in EVALUATION-PLAN.md, one repetition for one design system: 5 single builds, 3 refinements and
# 1 journey of 5 steps = 13 builds. ASSUMED: a refinement costs what a build costs.
BUILDS_PER_REPETITION = 5 + 3 + 5
def stage(per_build, reps): return BUILDS_PER_REPETITION * reps * per_build
print(f"\nBenchmark (upper figures; {BUILDS_PER_REPETITION} builds a repetition)")
A = {m: stage(rows[m][0][1], 5) for m in list(MODELS)[:3]}
B = {m: stage(rows[m][1][1], 5) for m in list(MODELS)[:2]}
C = stage(rows["anthropic/claude-sonnet-5.6"][1][1], 3)
luna = stage(rows["openai/gpt-6-luna"][0][1], 5) + stage(rows["openai/gpt-6-luna"][1][1], 5)
for m, v in A.items(): print(f"  Stage A, Astryx, 5 repetitions     {m:40} {v:6.2f}")
print(f"  Stage A total {sum(A.values()):.2f}")
for m, v in B.items(): print(f"  Stage B, shadcn/ui, 5 repetitions  {m:40} {v:6.2f}")
print(f"  Stage B total {sum(B.values()):.2f}")
print(f"  Stage C (optional), Sonnet 5.6 on shadcn/ui, 3 repetitions {C:6.2f}")
print(f"  Optional arm, openai/gpt-6-luna on both systems, 5 repetitions {luna:6.2f}")
print(f"  A + B {sum(A.values()) + sum(B.values()):.2f}; A + B + C + optional arm {sum(A.values()) + sum(B.values()) + C + luna:.2f}")
