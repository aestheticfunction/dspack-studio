"""The interval of A7-BENCHMARK-ADDENDUM.md section 4, worked again: the addendum's hand example, Student's t, and how often
the interval holds the true cost on a made-up arm OF THIS REVIEW'S OWN (not the author's: the figures are not expected to
equal the addendum's table, only to agree in kind). Seeded, so it prints the same every time.
Usage: python3 -I interval-check.py"""
import math, random
T = {2: 2.447, 3: 2.179, 4: 2.101, 5: 2.064}
CH = {"S1": 0, "R1": 0, "S2": 1, "R2": 1, "S3": 2, "R3": 2, "S4": 3, "S5": 4, "J1": 5}
def interval(rows, n, chains=6):
    valid = sum(1 for r in rows if r[3])
    R = sum(r[2] for r in rows) / valid
    e = [[0.0] * n for _ in range(chains)]
    for task, rep, usd, ok in rows: e[CH[task]][rep - 1] += usd - (R if ok else 0)
    tot = sum(n * sum((x - sum(ch) / n) ** 2 for x in ch) / (n - 1) for ch in e)
    q = math.sqrt(tot) / valid / R
    return R, R * math.exp(-T[n] * q), R * math.exp(T[n] * q), q
# 1. the addendum's example: S1 costs 2 and 4, S4 costs 3 and 3, all valid: R = 3, q = 1/6
R, lo, hi, q = interval([("S1", 1, 2, True), ("S1", 2, 4, True), ("S4", 1, 3, True), ("S4", 2, 3, True)], 2)
print(f"hand example: R = {R}, q = {q:.6f} (1/6 = {1/6:.6f}); interval {lo:.4f} to {hi:.4f} = 3 x exp(-/+ 2.447/6) = {3*math.exp(-2.447/6):.4f} to {3*math.exp(2.447/6):.4f}")
# 2. Student's t at 97.5%, by its own integral (no library): the table's four values
def tcdf(t, v, steps=200000):
    c = math.gamma((v + 1) / 2) / (math.sqrt(v * math.pi) * math.gamma(v / 2)); h = t / steps
    return 0.5 + c * h * (sum((1 + ((i + 0.5) * h) ** 2 / v) ** (-(v + 1) / 2) for i in range(steps)))
for n, t in T.items(): print(f"t for {6*(n-1)} degrees of freedom: table {t}, P(T < t) = {tcdf(t, 6*(n-1)):.5f} (0.975 asked)")
# 3. coverage on this review's own made-up arm
def repetition(rng, p, sigma, silent, times):
    rows = []
    def build(task, base, depends=True):
        if not depends: return False
        ok = rng.random() < p
        cost = base * rng.lognormvariate(0, sigma) * (1 if ok else 3)
        if silent and rng.random() < 1 / 65: ok, cost = False, times
        rows.append((task, cost, ok)); return ok
    for s, r in (("S1", "R1"), ("S2", "R2"), ("S3", "R3")):
        build(r, 1.2, build(s, 1.0))
    build("S4", 1.0); rows.append(("S5", 0.2 * rng.lognormvariate(0, sigma), False)); rows.append(("J1", 0.3 * rng.lognormvariate(0, sigma), False))
    for _ in range(5): build("J1", 0.9)
    return rows
def truth(p, sigma, silent, times, reps=300000):
    rng = random.Random(1); c = v = 0.0
    for _ in range(reps):
        for _, cost, ok in repetition(rng, p, sigma, silent, times): c += cost; v += ok
    return c / v
print("\nthis review's made-up arm: 12 judged builds and S5 a repetition, 5 repetitions, 4,000 stages a row; the unit cost of a valid build is about 1")
for label, p, sigma, silent, times in (("95% valid, costs spread 0.3", 0.95, 0.3, False, 0), ("85% valid, costs spread 0.3", 0.85, 0.3, False, 0), ("95% valid, costs spread 0.6", 0.95, 0.6, False, 0), ("one build in 65 unanswered at 4 times", 0.95, 0.3, True, 4), ("at 12 times", 0.95, 0.3, True, 12), ("at 22 times", 0.95, 0.3, True, 22)):
    true = truth(p, sigma, silent, times); rng = random.Random(7); held = 0; widths = []
    for _ in range(4000):
        rows = [(t, rep, c, ok) for rep in range(1, 6) for t, c, ok in repetition(rng, p, sigma, silent, times)]
        R, lo, hi, q = interval(rows, 5); held += lo <= true <= hi; widths.append((hi - lo) / 2 / R)
    print(f"  {label}: true cost {true:.4f}; the 95% interval held it in {100*held/4000:.1f}% of stages; half-width about +/-{100*sum(widths)/len(widths):.0f}%")
