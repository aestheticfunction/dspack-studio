# Skill packs: revisions, and what was actually applied (A7, model access)

Read as text on 28 December 2026, from shallow clones outside the repository. **Nothing was installed, and no script, hook or tool of any
pack was run.** Where a pack's text and the owner's instruction differ, the instruction decided; those places are named below.

| Pack | Source | Revision read | Against the last record (the Pilot A readiness assessment) |
|---|---|---|---|
| gstack | `github.com/garrytan/gstack` | `5bb2f7b124f8f5b2c76d53743b282a66da5d37ac` (`VERSION` 1.116.0.0) | Newer than that record's `09b19ebe`. The file read then has the same SHA-256 now |
| pstack | `github.com/cursor/plugins`, `pstack/` | `515153c48278e228906827ef27ff4b20584603b8` | Newer than that record's `3f7f415a`. The file read then has the same SHA-256 now |
| tstack | `github.com/t3dotgg/tstack` | `b4260d887cf22bd26617cdf86847138577d46414` | The same |

## Files, with their SHA-256

Read in full:

```
83b147a9d2cdde2717f7cca3e6ff96af557b4cc53fb813e947b3452e40ae4957  gstack/review/gate-integrity.md
291a69b3de7fad1b8b970bad8ac4d91910189ae171187af58bb88293b21df636  gstack/benchmark-models/SKILL.md
3d6c482e341974cfcb8d19ebf66fb1d4274d8673af35e36d3c231a6aa9e03f25  pstack/skills/principle-prove-it-works/SKILL.md
4248d03e22365207d2e5f90c9542720f80a88a6b42fd542ef88dde3cf9f9223f  pstack/skills/blast-radius/SKILL.md
e6a3f00991f4949cf18a0b5c77dd3126ca4402b8553f88c9c7905e577512676e  pstack/skills/principle-explain-the-number/SKILL.md
5efd79495e3eebf3b53814861330fe812458212958f8f009492e866c329161f6  pstack/skills/benchmark-checklist/SKILL.md
8c93bb9d1a7f38e2ef37655d93f0e790fa59903105af3d500cc8a663ebe45f3f  pstack/skills/principle-subtract-before-you-add/SKILL.md
c02c26cca3906bfd57829535f8fa7ee9e00df037b4dbb24e5f85ec9e12710b48  pstack/skills/principle-boundary-discipline/SKILL.md
2de83d99f93f60ec6313455b0bc9aa9f0bfb93dd59f414f403691322db00d4db  pstack/skills/principle-exhaust-the-design-space/SKILL.md
831e916c540f4b6b720b7472aeea6e6ef93996655e36cc2517221f6f2081b480  pstack/skills/principle-attack-the-premise/SKILL.md
47845d55b7fadc34205e7f58ed79188b14bd2110bf057cd48c65fd458d0cdb04  tstack/skills/full-stop/SKILL.md
```

## What was applied, and where it shows

| Text | What it asks | How it was applied | Where |
|---|---|---|---|
| gstack `review/gate-integrity.md` | A gate is not weakened to get a pass; a proxy is not presented as the proof a claim needs; an exit code is not evidence | No test, check or threshold was touched. Every claim carries a label, and a configured limit is not reported as an enforced one: the 10 USD rule is "configured, never seen to act", and the per-client limiter is counted as no limit. An arrangement that would make the production check assert something weaker (P) has that counted against it. The one guard the recommendation would re-point (the experimental deploy's "both configurations are the composer Worker") is named as a reversal for the owner to decide, not a detail of implementation | Assessment, sections 5.2, 6.1, 6.4, 14 |
| gstack `benchmark-models/SKILL.md` | The same prompt to each model; latency, tokens, cost and quality side by side; a dry run before anything is spent | The plan's shape: one committed corpus for every arm, quality judged apart from "it answered", checks that cost nothing before any paid call. The skill's own tool was not run | [EVALUATION-PLAN.md](EVALUATION-PLAN.md), sections 2 to 4, 9 |
| pstack `principle-prove-it-works` | Check the real thing, not a proxy; when a check surprises, suspect how it was observed; keep the check as a script | The account was read, not the documents about it, which is how the credit balance, the disabled account limit and the bypass policy were found. The schemas were measured through the real pipeline and compiled in the engine's real version. Two claims gathered by research were measured and found wrong: that the schema is recursive and about 230 KB, and that the daily limit is a removed feature. Where the real thing could not be reached (the Mac, the Spark, any model) the assessment says so and leaves a repeatable check | Assessment, sections 3.3, 5.2, 13; [LOCAL-SETUP.md](LOCAL-SETUP.md); [evidence/probes/](evidence/probes/) |
| pstack `principle-explain-the-number` | A number is reported with what produced it and what would change it | Cost is given for each build that passes, with planning, repairs and failures in it, because token price alone would mislead. Every figure that is not a measurement is marked, and the three things that could move it most are named. The cost model is a script whose assumptions are constants with comments | Assessment, sections 5.5, 9.2; [evidence/probes/cost-model.py](evidence/probes/cost-model.py) |
| pstack `benchmark-checklist` | The decision rule before the run; failures counted, never dropped; enough repetitions to see variation; spread, not only a mean | Decision rules for each candidate are written before any run. Five repetitions, with what 65 builds can and cannot distinguish stated. Median and 90th percentile. No best-of. A stage that reaches its ceiling is reported incomplete | [EVALUATION-PLAN.md](EVALUATION-PLAN.md), sections 6, 7 |
| pstack `blast-radius` | Before changing a shared thing, find everything that depends on it | The gateway is shared with another product, so a policy, a budget or a rate change there reaches it. The Worker's code is shared by both hosts. A Durable Object on the existing Worker would end rollbacks to every earlier version. A reusable bypass policy can be attached to a new application by one click. The main-branch check depends on anonymous access to the API | Assessment, sections 5.3, 5.4, 6.1, 6.3; [RUNBOOK.md](RUNBOOK.md), sections 1, 11 |
| pstack `principle-subtract-before-you-add` | Remove before adding; add the least that works | No new sign-in system (Access exists), no provider key (the binding is the credential), no new adapter for SGLang (the existing kind fits), no per-person list in the Worker (Access is the list). The floor is named (H-1 to H-3), and what is lost without the ledger is stated so that leaving it out is a choice | Assessment, sections 4.1, 6.3, 11.2 |
| pstack `principle-boundary-discipline` | Validate at the boundary; do not trust what crossed it | Identity, window and budget are checked at `/api/propose`, the one place every paid request passes, and the Worker verifies Access's token itself, so a mistake at the edge does not open generation | Assessment, sections 1.2, 6.3, 6.4 |
| pstack `principle-exhaust-the-design-space` | Lay out the alternatives before choosing | Three hosting arrangements and a fourth rejected; four spending mechanisms (the gateway's rule, its policies, the credit balance, a ledger); five hosted models and those left out, with reasons | Assessment, sections 5.2, 5.4, 6, 9.1 |
| pstack `principle-attack-the-premise` | Test the assumption the plan rests on | "The 10 USD daily limit protects us": never seen to act. "SGLang can stand in for Ollama": not for the schema. "A public page can use a participant's local model": not in Safari. "A provider could enforce the schema for us": not at this size. "A cheaper token is a cheaper screen": only if it passes as often | Assessment, sections 3.3, 4.1, 4.3, 5.2, 9.2 |
| tstack `full-stop` | Its guardrails only: never merge; stop at the gate a person holds | Nothing was merged, deployed, configured or sent to a model. The assessment ends at the owner's decisions | Assessment, sections 12, 15 |

## Where the owner's instruction decided, not a pack

- `benchmark-models`, `benchmark-checklist` and `principle-prove-it-works` each say to run the thing. The instruction is that no paid
  inference is authorized and that nothing is installed or reconfigured; and no local machine was attached. The benchmark is a plan, and
  the local checks are instructions.
- `principle-subtract-before-you-add` favours no new infrastructure, which is arrangement S. The owner's direction that Composer stay
  publicly accessible, and that hosted AI stay off in public production, decides for a separate deployment. That choice is left to the
  owner, as the instruction requires.
- `full-stop` describes driving a change to a pull request that is ready to merge. The instruction is a documentation-only branch and a
  stop at the checkpoint. There is no pull request.
