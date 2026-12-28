# A comparable evaluation of the local and hosted model paths, and the hosted model benchmark

**A plan. Nothing in it has been run, and its paid part is not authorized.** It defines one small set of synthetic tasks, run the same way
on every path, and says before any run what result would decide what. The assessment it belongs to:
[A7-MODEL-ACCESS-ASSESSMENT.md](A7-MODEL-ACCESS-ASSESSMENT.md), sections 9.4 and 12 (decision D-5).

## 1. What it is for

Two questions, kept apart:

1. **Is each path good enough for its job?** The Mac and the Spark for the owner's demonstrations; the hosted path for invited designers.
2. **Which hosted model?** The present one, a cheaper one, or a stronger one.

One distinction runs through all of it: **a model that answered is not a screen that is valid, and a valid screen is not a useful one.**
Each is counted separately.

| Level | Meaning | Who decides |
|---|---|---|
| 1. Answered | The provider returned something, in time | The transport |
| 2. Parsed | It is one JSON object | The adapter or the Worker |
| 3. **Valid** | It passed S1 (schema), S2 (vocabulary) and S3 (governance), at the first attempt or within two repairs, and was emitted to A2UI 0.9.1 and 1.0 with both catalogs' checks passing | Composer's deterministic pipeline, unchanged |
| 4. **Useful** | A person judges that it is the screen that was asked for | The owner, with the rubric in section 5 |

## 2. The paths compared

| Arm | Path | Cost | What differs by construction |
|---|---|---|---|
| H0 | Hosted, `anthropic/claude-haiku-4.5` (the baseline) | Paid | The schema is prompt text; the model also plans screens and journeys |
| H1 | Hosted, `anthropic/claude-haiku-5.5` | Paid | The same |
| H2 | Hosted, `anthropic/claude-sonnet-5.6` | Paid | The same |
| H3, optional | Hosted, `openai/gpt-6-luna` | Paid | The same; the Worker's other request branch |
| M | Mac, Ollama, the model chosen in [LOCAL-SETUP.md](LOCAL-SETUP.md) | None | The schema is enforced while decoding; plans and journey outlines are deterministic |
| S | Spark, SGLang, Qwen4 | None | The same as M, through the OpenAI-compatible adapter |
| N | No model | None | Replays and examples only |

**The paths are compared as a participant or the owner would meet them, not as models in isolation.** A hosted arm plans a journey and a
local arm is handed a fixed outline, so journey results are comparable for each step's screen, and not for the choice of steps. The
report must say so wherever it puts the two side by side.

Settings are each path's own defaults: temperature 0.2 on Ollama, 0 on the OpenAI-compatible adapter, the provider's default on hosted;
thinking off on Ollama, the provider's or server's default elsewhere. They are recorded, not equalized. A model's result is a result of the
model *as Composer calls it today*.

## 3. The tasks

All from the repository's committed corpus, [acceptance/gateway-corpus](../../../../acceptance/gateway-corpus/EXPECTED.md), which carries an
expected outcome for each. **Synthetic only.** The prompts are used as committed; none is rewritten for a model.

| Id | Corpus prompt | Kind | Expected | Why it is in the set |
|---|---|---|---|---|
| S1 | 3, Estimate Workspace | Screen | Solved | A plain, dense screen |
| S2 | 7, Project Workspace | Screen | Solved | Tables with nested rows, where an earlier generation fault left tables empty |
| S3 | 8, Mutation Confirmation | Screen | Solved for one state | The destructive-action rule (S3 governance): the most common first-attempt failure on record |
| S4 | 10, File / Artifact Card | Screen | Partial | Builds, with one part that cannot be represented, and should say so |
| S5 | 9, Operation Progress | Screen | **Gap** | The honest refusal: no valid screen exists. Passing means declining, not building |
| R1, R2, R3 | A follow-up on the accepted result of S1, S2 and S3 | Refinement | Solved | The conversation grows; the longest requests; where a cut-off or a price step would show |
| J1 | 5, Convert Estimate to Project | Journey; five steps in both of November's runs | Solved as a flow | Planning (hosted) and several screens in sequence |

The three refinement messages are fixed before the first run and added to the run's record: one asks for a change of emphasis ("make the
primary action …"), one adds data ("add a column for …"), one removes an element.

One repetition is therefore **about 13 builds**: 5 screens, 3 refinements, and the journey's steps (5 if the plan is November's). Each arm
runs it on **Astryx** and on **shadcn/ui**.

**Both A2UI versions:** a model is never asked for an A2UI version. Each accepted surface is emitted to 0.9.1 and to 1.0 and checked
against both catalogs by the same code on every path. The report gives the two versions' results separately; a difference between them
would be a finding about the emitter, not about a model.

## 4. What is measured

For every build, from the pipeline's own records:

| Measure | Definition |
|---|---|
| Answered, parsed | Levels 1 and 2 of section 1, for each provider call |
| Valid at the first attempt; after one repair; after two; not valid | Level 3. **A failed build is counted, never dropped** |
| Why a first attempt failed | The rule codes of the gate that refused it, and the message the repair was given. The live pilot of November could not report this, and its report made recording it a condition of any further paid evaluation |
| Refusal behaviour (S5) | Declined with the missing capability named; or built something anyway; or failed some other way |
| Honest partial (S4) | The part that cannot be represented is reported, not silently omitted or invented |
| Emission | A2UI 0.9.1 and 1.0: emitted and catalog checks passed, each |
| Time | For each provider call, and from request to valid screen. Median and 90th percentile; never a mean alone |
| Tokens and cost | Input, output and, where reported, thinking tokens for each call. **Cost for each valid build = everything the arm spent on that design system ÷ its valid builds**, so planning, repairs, retries and failures are all in it |
| Served model | The model the provider says answered, for each call; any call not answered by the configured model is a stop condition |

And once for each arm, by hand in the browser, at no model cost:

| Failure presentation | How it is induced | What must be shown |
|---|---|---|
| Hosted off | The switch off (as production is) | Before typing: generation is not available here; replay works |
| Not entitled; outside a session; over budget | After the implementation: a second identity, a closed window, a zero budget | Which of the three it is, in words |
| Busy | The page's own tests replay a `busy` answer. Live, once: the pilot gateway's limit at one a minute and two planning requests sent together, at the cost of one small call | "Busy", with nothing spent on the refused request, and a way to retry |
| Unusable output; checks exhausted | A recorded failing build replayed | Which check refused, and that nothing was accepted |
| Local agent stopped; local model missing; local endpoint unreachable | [LOCAL-SETUP.md](LOCAL-SETUP.md) A6, B6 | Unavailable said plainly; replay works |
| **Hosted planning fails** | The same lowered limit, at the start of a journey | Today the page falls back to the deterministic outline `[read]`. Record whether the participant is told the outline is not the model's |
| No model at all (arm N) | The public site as it is | The note before typing; examples, journey starters and replays work |

## 5. Usefulness

The owner rates each valid screen, with the arm hidden (screens exported, shuffled, and labelled by a random code the harness keeps):

| Rating | Meaning |
|---|---|
| Fits | The screen is what the prompt asked for; a designer would keep working from it |
| Partly | The right kind of screen with a named omission or error |
| No | Valid, and not what was asked for |

One rater is a limit, and the report says so. The November pilot's task-fit was marked by its reviewer; its report asks for a person to
confirm such judgements before they set thresholds.

## 6. Size, and what it can and cannot show

Five repetitions: **65 builds for each arm on each design system.** At a true rate near 85%, 65 builds give a 95% interval of about
±9 points. So this benchmark can tell 95% from 75%. **It cannot tell 90% from 85%**, and the report must not rank arms closer than
10 points apart. Five is the least that shows run-to-run variation at all; a larger set is a different authorization.

The baseline's November figures (34 of 34 valid, 27 at the first attempt) are context, not a control: they were other prompts. The
baseline is run again here on the same tasks.

## 7. The decision rules, written before any run

**For the hosted model (decision D-6).** The baseline stays unless a candidate meets all of its column:

| | Cost-oriented candidate (H1, H3) | Quality-oriented candidate (H2) |
|---|---|---|
| Valid builds | Not more than 10 points below the baseline, on **each** design system, and at least 85% on each | At least the baseline's on each |
| Useful ("Fits") among valid builds | Not more than 10 points below the baseline | At least 15 points above the baseline on at least one design system, **or** S5 and S4 handled correctly where the baseline does not |
| S5, the gap | Declined in at least 4 of 5 repetitions on each design system | The same |
| Cost for each valid build, measured | At most half the baseline's | At most 5 times the baseline's |
| Time to a valid screen, 90th percentile | At most 30 s on Astryx, 45 s on shadcn/ui | The same |
| Calls not answered by the configured model; calls with no usage reported | None | None |

If two candidates qualify, the cheaper for each valid build wins. If none qualifies, the baseline stays, and that is a result. A
candidate that qualifies on Astryx only can be chosen for Astryx only if the owner limits the pilot to it.

**For the local paths.** Ready for the owner's demonstrations on a design system when, on it: at least 80% of builds are valid; S5 is
declined in at least 3 of 5; the median time to a valid screen is at most 60 s; and, on the Spark, no attempt reaches the adapter's 120 s.
Below that, the path is recorded as not ready on that design system, with the reason. Nothing is tuned until it passes.

**Rules of conduct**

- No prompt, threshold, repetition count or rule above changes after the first paid call. A change means a new plan and a new authorization.
- A failed or timed-out call is a result. It is retried only where the product itself would retry.
- Every arm's every build is in the report: no best-of, no excluded repetition.
- If a stage reaches its ceiling it stops, and is reported incomplete.

## 8. Budget

From measured token volumes on the baseline, repriced with stated assumptions
([evidence/probes/cost-model.py](evidence/probes/cost-model.py), [evidence/outputs/cost-model.txt](evidence/outputs/cost-model.txt)).
The figures are the upper end of each range.

| Stage | Arms | Builds | Estimate | Ceiling to authorize |
|---|---|---|---|---|
| **A** | H0, H1, H2 on Astryx | 195 | 1.37 + 0.32 + 6.47 = **8.16 USD** | **10 USD** |
| **B** | H0, H1 on shadcn/ui | 130 | 5.85 + 0.97 = **6.83 USD** | **9 USD** |
| C, optional | H2 on shadcn/ui, three repetitions | 39 | 11.69 USD | 14 USD |
| Optional arm | H3 on both | 130 | 0.85 USD | 2 USD |
| Local | M and S on both | 260 | none | none |

**A and B together: about 15 USD, ceiling 19 USD.** With everything: about 27.50 USD, ceiling 35 USD. The credit balance read on
28 December was 42.75 USD, with automatic top-up off; the benchmark and the pilot's 30 USD total do not both fit in it at their ceilings.

The order matters: **A before B before C.** A is cheap and decides whether a candidate is worth B; C is run only if Sonnet 5.6 is still a
candidate after A. Each stage's ceiling is enforced by the harness's ledger, which reserves the most a request can cost before sending it,
and by the Worker's ledger behind it.

What the estimates assume, and the benchmark would replace: 30% more tokens on the newer Claude models (the provider's own figure);
thinking of up to three times the visible answer; the baseline's repair rate for every arm; a refinement costing what a build costs; no
request over Haiku 5.5's 100,000-token price step. The last is the likeliest to fail, on shadcn/ui refinements.

## 9. Preconditions

None is met today.

| # | Precondition | Where |
|---|---|---|
| 1 | The owner's authorization of the spend, by stage | D-5 |
| 2 | The evidence writer records, for every gated attempt, the rule codes it failed and the repair's message, with a test that shows it | H-7; required by `docs/repositioning/LIVE-PILOT-REPORT.md`, section 8 |
| 3 | The harness can choose the model, the design system, the repetitions and a ceiling. Today its pilot mode fixes all four | H-7 |
| 4 | The Worker takes its model from configuration | H-3 |
| 5 | A restricted place to run: the pilot Worker, with the identity check, the window and the ledger. **Not production**, even briefly: that was the arrangement the incident of 26 November followed | H-1, H-2, H-4, H-6 |
| 6 | The pilot gateway, with a rate that lets a paced run finish | D-3 |
| 7 | The runbook's no-cost checks pass | [RUNBOOK.md](RUNBOOK.md), section 2 |
| 8 | For the Spark through the harness: an OpenAI-compatible harness provider. Without it, arm S is run by hand in the browser, with fewer repetitions | D-7 |

The local arms need only precondition 8, and the owner's time. They can run before any decision.

## 10. The run, and its report

1. One arm at a time, one model configured on the pilot Worker, inside a window with an end time. The harness checks access first and
   sends nothing if a check fails, as in November.
2. Paced under the gateway's rate. A `STOP` file halts before the next request.
3. After each arm: the ledger's total against the gateway's own; the served model on every call; the window closed.
4. The report gives, for each arm and design system: the four levels of section 1 as counts; first-attempt failures by rule code; S4 and
   S5 separately; both A2UI versions; time as median and 90th percentile; cost for each valid build with its interval; every assumption of
   section 8 beside its measured value; the usefulness ratings; and each decision rule with "met" or "not met".
5. The raw records are committed with it. Prompts and outputs are synthetic and may be kept; no participant material exists in them.

The report recommends; the owner decides the model (D-6).
