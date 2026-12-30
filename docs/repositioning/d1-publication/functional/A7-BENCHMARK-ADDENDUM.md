# The hosted model benchmark: the owner's readings of its plan (29 December 2026)

**An addendum to [EVALUATION-PLAN.md](../a7-model-access-assessment/EVALUATION-PLAN.md), which is not edited: its folder is checksummed.** Decided
by the product owner on 29 December 2026, before any paid call. Where the plan can be read in two ways, this says which one holds. Its
tasks, thresholds, repetitions and ceilings are unchanged.

**No paid run is authorized. Stage C, the optional OpenAI arm (H3) and local-provider changes (D-7) are not authorized.** Everything below was
tried on a synthetic stub: no model answered and nothing was paid.

The harness: `packages/block-bench/live/benchmark/`. Decision record: [A6-DECISIONS.md](A6-DECISIONS.md), section 52.

## 1. The five decisions

| | Decided | How the harness does it |
|---|---|---|
| **B-1** | A call nobody answered is a **failed build**, at its **whole reservation** in the conservative cost. **What was measured is reported apart.** A call that was **answered without its usage disqualifies** the candidate. The live ledger still pauses and is still reconciled | "Spent" holds every unproven call at its reservation. "Measured" holds only what answers reported. "Reserved and never proven" is the difference. Any sign of an answer (a model, any token count) makes a call answered, so a reply without its usage is never taken for silence. The same holds for the call that plans a journey: see section 2, item 5 |
| **B-2** | **Two valid rates**: of the builds attempted, and with the refinements that a failed screen blocked counted as failed. **Both must meet the rule** | Both are in the report, for each arm. The rule is met only if it holds on each |
| **B-3** | S5's expected refusal is judged by its own rule and is in neither valid rate. **Its cost counts** | A screen built for S5 all the same counts against S5's rule alone. It is no valid build in the cost figures and is not on the usefulness sheet |
| **B-4** | **No retry beyond the product's own.** Cut-offs are named. **An incomplete stage is not presented as a completed comparison** | A build cut off after spending is failed and never sent again. Each cut-off and each stop is listed. If **any** arm of the stage lacks a build, or a build was cut off at its ceiling, the report is headed INCOMPLETE: NOT A COMPARISON and gives no verdict for any candidate, in `SUMMARY.md` or in `summary.json` |
| **B-5** | **R1, R2 and R3 are approved as worded.** Whether R3 applies is recorded **before the models are revealed**. Where there is no such note, the case is **left out of the usefulness rating and disclosed** | Asked on the blinded sheet. Such a case stays in the valid rate and the cost, and is counted apart |

The product's own retries are the Worker's one retry of an answer that is not JSON, and up to two repairs. The harness also waits and asks
again when the Worker's rate limit turns a request away. That limit acts before any call, so nothing was asked of a model and nothing is
repeated.

## 2. What I had to settle, for the owner to correct

These follow from the decisions but were not in them.

1. **The cost rule must hold on both figures**, conservative and measured. On the conservative one alone, a call the *baseline* never had
   answered would raise the baseline's cost and make a candidate look cheaper than it is.
2. **An unfinished arm leaves every candidate of the stage undecided**, not only its own. So if Sonnet 5.6, the dearest arm, meets stage A's
   ceiling, Haiku 5.5 is not decided either. Running the arms in the plan's order (H0, H1, H2) does not avoid that. **It
   holds even where the ceiling only cut a build off and the rest was run.** That build has spent and is not sent again. Going on under the same
   ceiling does not lift this; going on once a higher one is authorized does, and the build then counts as failed like any other cut-off. If it was
   the arm's last build there is nothing to go on with, so the stage stays incomplete. The Worker's own budgets are the same ceiling, and
   count the same.
3. **The quality candidate's second way to be "useful"** ("S5 and S4 handled correctly where the baseline does not") has no figure in the plan.
   If its "Fits" rate is not 15 points above the baseline's, the harness gives the S5 and S4 counts and leaves the verdict to the owner.
4. **S4's honesty is asked on the same sheet**, because that rule needs it and the answer should be blind too.
5. **A journey's plan that is never answered is one failed build**, in both valid rates, beside the journey's steps. The run then goes on from
   the product's own outline, as the application does, so the steps are built and judged but show nothing of the model's planning. The report
   counts the journeys built that way. A plan that was answered and could not be used also leads to the outline. It is not a failed build,
   because the call was answered, and it is in the same count. A plan turned away by a page that is not the Worker's own (an
   error of the network's edge) *is* a failed build: nothing shows whether a model ran, so its reservation stays, as it does for a screen.

**If the run itself is killed**, what the build's calls answered is not on record. The build is failed at everything it had spent or reserved. All
of that is under "Reserved and never proven", and the report says how many builds this happened to instead of counting their calls.

## 3. The blinded usefulness sheet

The plan's section 5. Rate **before opening the stage's summary**: the summary names the arms.

```
pnpm --filter @dspack-studio/block-bench benchmark -- --stage a --sheet            # once, when every arm is finished
pnpm --filter @dspack-studio/block-bench benchmark -- --stage a --ratings FILE     # the file the sheet saved
```

- `--sheet` writes `stage-a/usefulness/`. Open its `index.html` in a browser. It needs no network and no server.
- It holds every valid screen, in a random order, under a random code. Composer's own canvas draws them, in the light appearance, without
  Composer's bars. Each has what was asked; a refinement also has the screen before it.
- Ratings are the plan's: Fits, Partly (naming what is missing or wrong), No. They stay in the browser, and can be saved and loaded.
- **What a code stands for is in a file outside that folder.** `--ratings` refuses an unfinished set, one of another sheet, one with
  codes that are not on it, and one that answers what was not asked. It cannot tell whether a rating was changed before it was given. Only a
  complete set is kept, and **once kept it cannot be changed**, because the summary then shows the arms.
- A full stage has about 180 screens to rate (A) or 120 (B), if every build is valid and a journey has the plan's five steps. A model may plan up
  to eight steps, so it can be 225 or 150 at most.

**What it cannot hide.** A model's style may be recognizable, and the operator who ran the arms has seen their logs, though no log gives a
code. One person rates, which the plan states as a limit.

## 4. The interval on the cost of a valid build

The plan's section 10 asks for it. The method is fixed here, before any paid call, and is in `interval.ts`. It uses no random numbers, so
anyone can work it out again from `builds.jsonl`.

**The figure.** R = everything the arm spent on the stage ÷ its valid builds. Planning, repairs, failed builds and S5 are in the spending.

**What counts as one draw.** Builds are not independent: a refinement needs its screen, and a journey's steps share a plan. So the unit is a
*chain*: S1 with R1, S2 with R2, S3 with R3, S4, S5, and J1 with its steps. The six chains are fixed. The five repetitions of each are the draws.

**The interval.**

1. For each chain in each repetition: e = its cost − R × its valid builds.
2. For each chain: s² = the variance of its five e, dividing by 4.
3. The relative error: q = √(the sum over the six chains of 5 × s²) ÷ valid builds ÷ R.
4. The 95% interval of R: from R × exp(−2.064 q) to R × exp(2.064 q). 2.064 is Student's t for 24 degrees of freedom, 6 × (5 − 1).
5. For a candidate's cost over the baseline's: the same around the quotient, with q = √(q₁² + q₀²).

*By hand.* Two chains, two repetitions. S1 costs 2 and 4, S4 costs 3 and 3, all valid: R = 12 ÷ 4 = 3. S1's e are −1 and 1, so s² = 2; S4's are 0.
q = √(2 × 2) ÷ 4 ÷ 3 = 1/6. That example is one of the harness's tests.

**How well it holds**, on made-up arms with known costs, 4,000 for each row ([output](a7-corrections-evidence/outputs/interval-coverage.txt)). In the
last four, one build in 65 has a call nobody answers, at that many times the cost of a valid build:

| Made-up arm | Holds the true cost | Half-width | Ratio to a baseline |
|---|---|---|---|
| 95% valid, 80% at the first attempt | 93.6% | ±19% | 94.8% |
| 85% valid, 60% at the first attempt | 95.2% | ±23% | 95.3% |
| Costs spread twice as wide | 93.5% | ±25% | 94.6% |
| Unanswered at 4 times | 91.3% | ±23% | 94.5% |
| At 8 times | 86.6% | ±29% | 92.2% |
| At 12 times | 78.3% | ±36% | 87.2% |
| At 22 times | 65.5% | ±51% | 73.5% |

By the harness's own bounds and the assessment's cost model, one request reserves about 4 to 8 times the cost of a valid build on every arm but
one. **For Haiku 5.5 on stage B it is about 12 to 14 times, and up to about 26**, which is past the last row.

**What that means.** Where calls went unanswered in the stage, the interval includes them and held the true cost in 98 to 99% of the draws. **Where none did, it cannot
show the chance of one.** It then covers the cost of a stage in which every call is answered, and lies below the long-run conservative cost if
calls do go unanswered at that rate: at 12 times, it held in only 48% of such draws.

**How to read it.** With five repetitions it is about ±20 to 25% when every call is answered. **The rule is decided on the figure, as the plan
says. The interval is shown beside it and does not change the verdict.** Where the interval of the ratio reaches past the limit (a half, or five
times), the report says beside the verdict that this does not settle the cost. An arm that is not finished has no interval. It covers chance
between repetitions. It does not cover other prompts, other days or a change of prices.

**Measured and paid are not the same thing.** "Measured" is what the provider's answers reported, at the listed prices with Cloudflare's 5%. The
gateway's log is the account of what was paid, and the pilot's ledger is reconciled with it.

## 5. Verified, unpaid

| | |
|---|---|
| The five decisions, the interval and the sheet's rules | `usefulness.test.ts`: hand-made evidence with every number chosen, and stub runs. A call nobody answers is followed through a run: it stops, the Worker says "paused", the run goes on, the build is not sent again |
| The sheet in a browser | `e2e/usefulness-sheet.spec.ts`: from the disk, every shadcn/ui screen drawn, nothing naming a model, rated to the end, accepted by the harness |
| Each rule is what makes its test pass | [`tools/benchmark-controls.mjs`](a7-corrections-evidence/tools/benchmark-controls.mjs) removes them one at a time ([output](a7-corrections-evidence/outputs/benchmark-controls.txt)) |

**Before a paid run,** in this order: the owner's authorization by stage (D-5); the pilot provisioned and deployed; the no-cost rehearsal of the
durable shutdown ([PILOT-A-OPERATIONS.md](PILOT-A-OPERATIONS.md), section 9).

## 6. Decided at acceptance, for one step before the benchmark (30 December 2026)

The independent review left five points on the harness open (its O-3). The owner decided how each is met. **None of it is built. The harness is as it was accepted, and the step that builds this needs its own
authorization.** Until then no paid stage can be authorized.

| | Decided | As the harness is now |
|---|---|---|
| **A stage's ceiling is final** | Once a stage has stopped at its ceiling, **no further paid request is made in it** | Running the arm again under the same ceiling can send further requests, where a smaller one still fits. The stage stays incomplete either way |
| **The baseline's integrity** | A fault in the baseline arm's integrity (an answer without usage, another model, and the like) **invalidates the comparison** | Such a fault disqualifies a *candidate*. In the baseline it is named, and candidates can still get a verdict |
| **Two things told apart** | The report distinguishes **a call nobody answered** from **an answered call without usage**. B-1's accounting stays: the first is a failed build at its whole reservation, the second disqualifies | Both are counted rightly. One label, `usage-missing`, is used for both |
| **The interval** | It is **called approximate**, and the report **discloses the limits of its coverage** (section 4's table) | It is shown as a 95% interval. The limits are only in this file |
| **Blinding** | It stays **procedural. The key is withheld from the rater until the ratings are final** | The key is in a file outside the sheet's folder, which the operator can open |

Section 2, item 2 describes going on once a higher ceiling is authorized. That would be a new authorization of the owner's, and is not a further request under the old one.
