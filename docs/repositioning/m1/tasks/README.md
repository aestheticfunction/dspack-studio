# Task planning and completeness (experimental, local and synthetic)

This increment proves that Composer's Playground is not built around one hotel journey. A task is now a bounded declaration. A planner proposes; the session decides. Whether a run accomplished its task is judged from the run's own trace, separately from whether its screens were approved.

Everything here is experimental, local to the browser and synthetic:

- no model is called;
- no tool runs anywhere;
- nothing is created, booked or sent;
- nothing is published.

The default application is unchanged.

Owner decisions 104 to 112 are recorded in [DECISIONS.md](../../DECISIONS.md). The Playground this builds on is described in [../playground/README.md](../playground/README.md).

## Architecture

| Part | File | What it is | What it may not do |
|---|---|---|---|
| Task contract | `task-contract.ts` | What a task must accomplish: its steps and what each needs, its tools, conditions, consequential action, recovery and completion requirements. Pure data, validated by `validateContract`. `contractOf` gives the machine-readable form (`composer.task-contract/1`) | Hold behaviour, design rules or authorization |
| Scripted behaviour | `task-hotel.ts`, `task-estimate.ts` | Each reference task's fixtures and deterministic responses: what the simulated tool returns for an action under the chosen test conditions | Choose a version, show a screen, accept an action, or decide completion |
| Planner | `planner.ts` | The `Planner` interface: requirements, select, entry, respond, outcome, retry, resume. `scriptedPlanner` is its one implementation. It reads only the agent catalog (eligible versions, names and declarations, never values) and the run's non-private memory | Be an authority. Every proposal is checked by the session before anything happens |
| Session | `session.ts` | Runs one task on one governed host: discovery, the one eligibility gate, authorization before every action and every screen, commitments. It checks each planner proposal independently (`validateSelection`, `validatePlan`) | Contain any domain word. There is no `hotel`, `reserve`, `estimate` or `convert` in it |
| Completeness | `completeness.ts` | `evaluateCompletion`: a read-only judgement of the run's trace against the contract's completion requirements (`composer.task-completeness/1`) | Execute, approve, authorize, or read what the agent said |
| Playground | `playground.tsx` | The task chooser, per-task test conditions, and the Inspect **Task** tab | Present a governance dashboard |

The planner is not an authority. The session refuses, and applies nothing of, a proposal that:

- names an undeclared step or tool;
- commits for anything but the accepted consequential action, or omits the commitment for it;
- cancels through an action not declared for cancelling;
- puts a private input's name into data or tool payloads;
- selects a version the agent catalog does not hold exactly as described, a different composition than a fixed step names, or a version other than the pinned one.

A refusal is recorded as a `task` record (`proposal-refused`), said in the conversation, and stops the run. The screen shown becomes a record ("Screen as it was when the run stopped").

**Task requirements stay separate from the other two kinds of rule:**

- **Design rules** (the composition contract, such as "a destructive action needs an alert dialog") decide whether a screen may be shown. The governor checks them.
- **Authorization** (approval, eligibility, withdrawal) decides whether an agent may use an exact version now. The authority and the host check it.
- **Task requirements** (this increment) decide what a run must do to accomplish the task. The evaluator checks them, from evidence.

A screen can pass every design rule and still leave the task incomplete. The demonstrations below show this.

## Task contract fields

| Field | Meaning |
|---|---|
| `id`, `version`, `title`, `purpose` | A stable lower-case id and a version; what a person would call it; one sentence |
| `phrases` | How a request must begin to start it, on word boundaries (decision 96). Two tasks may not share a phrase |
| `start`, `steps` | The entry step, and each step's requirement (below) |
| `preconditions` | Business conditions checked by the scripted tools, with an id and plain text, recorded as `task` records when unmet |
| `tools` | Each synthetic tool's name, purpose, what it reads and what it returns |
| `conditions` | The test conditions a designer can vary (tool answers, commitment outcome), each with options |
| `consequential` | The one action that commits, the tool that carries it out, and the noun people use for it ("reservation", "conversion") |
| `recovery` | The actions that cancel before commitment, and what happens after a failure (a new confirmation screen) |
| `completion` | The business entity evidence is about, and the requirements (below) |
| `wording` | The greeting, the "simulated" label and the synthetic data summary shown under Test conditions |

**A step's requirement:**

- `select`: `fixed` names the composition (`composition`). `capability` declares what the step needs and may `suggest` a composition for the designer to open.
- `data`: the data names the step must accept.
- `inputs`: the inputs it must collect.
- `actions`: the actions it must offer. An action may require carried inputs, sent data or consequentiality.

**A completion requirement** has an `id`, plain `text`, and one of three kinds. Each may be `informational`, which means shown but not required.

| Kind | Evidence that satisfies it |
|---|---|
| `tool` | A non-synthetic tool record of that tool, answered successfully, whose output matches `where`. When `entity` is given, it must name the run's entity |
| `action` | An accepted, non-diagnostic action of that name, on the exact composition the run used for that step, carrying the named inputs. When `entity` is given, it must name the run's entity |
| `commitment` | The commitment opened by one of this run's accepted consequential actions, settled as succeeded. The tool's answer for it, or for a commitment reconciled by its key the action that opened it, must name the same entity |

These declarations are written by developers in TypeScript. There is no designer interface for authoring tasks, and none is implied.

## Fixed and capability-based selection

- **Fixed:** the task names the composition. Only that composition's eligible versions are considered, and the newest eligible version is chosen.
- **Capability:** every eligible composition in the agent catalog is compared with the step's declared needs. The comparison uses declared data names, input names and kinds, action names, carried inputs and consequentiality. A composition is chosen only if exactly one composition meets the step. If two different compositions both meet it, nothing is chosen and the step cannot run. Every candidate is recorded with what it lacks (Trace, step detail, "Candidates").

This is declaration matching, not semantic selection. The record says so: "matched by its declared data, inputs and actions, not by meaning". When nothing meets a step, the run stops there, and nothing is substituted. When a run is pinned to a version, only that exact version is used.

## The two reference tasks

### Reserve a hotel (`reserve-hotel` v1)

This is the existing journey, behaviour unchanged, now a declaration:

- **Steps:** search (fixed, Hotel search), then results (fixed, Hotel results), then reserve, which is consequential.
- **Completion:**
  - searched (informational);
  - a hotel chosen (`hold_choice`, entity `hotelId`);
  - the reservation confirmed on the results step;
  - the reservation settled as succeeded for that hotel.

### Convert an estimate to a project (`convert-estimate` v1)

This is a new task, from an operational domain.

| Step | Selection | Composition | What happens |
|---|---|---|---|
| Choose and review an estimate | fixed | Estimate review v1 | The list of estimates. Reviewing one shows its client, total, approval status, validity and preparer. An estimate awaiting approval, or already converted, shows a `blocked` state with only "Back to estimates", and the precondition is recorded |
| Configure the project | capability (suggests Project setup) | Project setup v1 | Project name (3 to 80 characters), owner (2 to 60) and start date. The host enforces the declared rules. The `check_project` tool refuses an existing project name or a past start date, sending the step back in its `invalid` state with the errors |
| Review and confirm | fixed | Conversion review v1 | The estimate and the project to be created. "Convert to project" is consequential, inside an alert dialog. "Change project details" returns to setup. "Cancel the conversion" cancels before anything is committed |

- **Synthetic records:**
  - E-1042 and E-1043 are approved;
  - E-1051 is awaiting approval;
  - E-1060 has already been converted;
  - the existing project names are "Café terrace extension" and "Riverside office move".
- **Synthetic outcome:** project P-2201. Nothing is created anywhere.
- **Completion (entity `estimateId`):**
  1. **reviewed:** `get_estimate` answered with status Approved, for this estimate.
  2. **configured:** "Review the conversion" accepted on the composition used for configuration, carrying all three values.
  3. **validated:** `check_project` accepted the project.
  4. **confirmed:** "Convert to project" accepted, for this estimate.
  5. **created:** the conversion this run confirmed settled as succeeded, and the tool's answer names this estimate.

The three compositions were authored as ordinary drafts in the packaged Library (`apps/composer/experimental/compositions/astryx.compositions.json`). They passed the existing validation and checks: each has scenarios, and `estimate-review` also has a scenario the rules must refuse. They use the Record manager pattern only as far as its block allows. Its notes say it cannot express per-row actions, so the estimate list uses selectable cards. No rule was weakened. No historical definition, hash or golden changed: the change to the composition file is insertions only.

### Fresh-device preparation

On a fresh device the three enterprise compositions are drafts. The task cannot run, and the chooser says why. A person prepares it through the existing lifecycle, never silently:

1. Open the Playground. The "Convert an estimate to a project" card says "Cannot run yet. Estimate review has no version agents can use." It lists each later step and offers "Open Estimate review v1 in the Library".
2. In the Library, open each of Estimate review, Project setup and Conversion review. The checks run on opening; the bar says "Checks pass … It can be approved; it is not approved yet."
3. Choose **Approve version…**, then confirm.
4. Return to the Playground. The card reads "Ready: Estimate review v1 · Project setup v1 (by capability) · Conversion review v1".

Approvals are kept on this device only (decision 2), like every other approval in the workspace.

## Completeness

**Statuses:**

- not started;
- in progress;
- completed;
- incomplete: the run stopped, or a success did not meet the requirements;
- pending;
- outcome unknown;
- failed;
- cancelled.

**How a run is judged:**

- Every required requirement with evidence means completed.
- Otherwise, a cancellation after the last commitment action means cancelled.
- Otherwise, the latest commitment's outcome decides pending, unknown or failed.
- Otherwise, a run that ended is incomplete, and one that has not ended is in progress.

**False completion is refused by construction:**

- **The run is correlated by entity.** The entity is what this run's latest accepted consequential action was confirmed for. A success about another estimate is rejected ("it succeeded for E-1043, not E-1042"), and the task is incomplete even though the tool reported success and every screen passed its checks.
- **Recovered commitments do not count.** A commitment accepted in an earlier run and reconciled in this one is not this run's evidence, and the evaluator says so in a note.
- **Negative tests do not count.** Diagnostic actions, such as sending the confirming action again, are rejected as "a negative test, not part of the journey". Refused, stale and duplicate actions are rejected with the host's code.
- **Synthetic prerequisites do not count.** A run started midway (Test in Playground on a later step) records the earlier steps' tool answers as synthetic prerequisites. They are shown in the Trace and never counted as evidence.
- **Only the run's own record counts.** What the agent said, a confirmation screen being shown, or how many steps were visited is never evidence.
- **Authorization does not change completion.** A completed outcome stays completed after a later withdrawal, with a note. A withdrawal never completes anything.

The evaluator is read-only. A unit test shows that evaluating changes neither the trace nor the records.

**In the Playground (Inspect, Task tab):**

- the objective;
- the overall status in plain words, with the entity;
- each requirement, marked met or outstanding, with its evidence as links to Trace steps (opening one never changes the canvas) and a "Did not count" disclosure saying why;
- notes;
- the contract and the evaluation as machine-readable JSON, under a closed disclosure.

When a tool reports success but the task is incomplete, the outcome block in Inspect says so, with "See why".

## Trace export

The trace schema is now `composer.playground-trace/2`. It is version 1 plus:

- `taskVersion` and `planner` at the top;
- a new `task` record kind (`precondition`, `cancelled`, `proposal-refused`);
- optional `mode` and `candidates` on `discovered` records;
- optional `output` and `synthetic` on `tool` records;
- `idempotencyKey` in a commitment tool's input.

Every version 1 field keeps its meaning, so a version 1 reader that ignores unknown fields reads version 2. Private values are redacted exactly as before.

## Samples (machine-readable)

In [samples/](samples/), generated from the real session and governed host:

| File | What |
|---|---|
| `contract-convert-estimate.json`, `contract-reserve-hotel.json` | The two task contracts (`composer.task-contract/1`) |
| `trace-convert-estimate-completed.json` | A completed conversion's redacted trace (`composer.playground-trace/2`), including a refused duplicate sent as a negative test |
| `completeness-convert-estimate-completed.json` | Its evaluation: completed, every requirement with evidence |
| `completeness-convert-estimate-wrong-entity.json` | A success for E-1043 after confirming E-1042: incomplete |
| `completeness-convert-estimate-recovered.json` | A pending conversion from an earlier run, reconciled in a new one: not this run's evidence |

## Screenshots

All are in this folder. They are written by `PLAYGROUND_SHOTS=1` with `e2e/composer-tasks.spec.ts`.

| File | What |
|---|---|
| `01-chooser-fresh.png` | Both tasks, each with its preflight, on a fresh device |
| `02-chooser-ready.png` | Ready after the Library preparation; the capability step is marked |
| `03-estimates.png`, `04-setup.png`, `05-confirm.png` | The enterprise journey |
| `06-completed-task.png` | Inspect, Task tab: completed with evidence |
| `07-capability-candidates.png` | The capability step's candidates in the Trace |
| `08-not-approved.png` | An estimate awaiting approval: the precondition |
| `09-invalid-configuration.png` | An existing name and a past date, refused by the tool |
| `10-incomplete-wrong-entity.png` | A success for another estimate: incomplete, and why |
| `11-cancelled.png`, `12-pending.png` | Cancel before commitment; a pending conversion |
| `13-no-eligible-composition.png` | No eligible composition meets the capability step; the run stops |
| `14-withdrawn.png` | Withdrawal mid-session |
| `15-phone-task.png`, `16-phone-outcome.png` | 390 px: the Task tab in the inspector sheet; the outcome |
| `17-neutral-light.png` | The Task tab under the Neutral light appearance |

## How to evaluate

```bash
pnpm --filter composer build:experimental
```

```bash
COMPOSER_OUT_DIR=out-experimental PORT=3315 node e2e/serve-composer.mjs
```

Then open `http://localhost:3315`, go to **Library**, then **Playground**.

1. **Fresh device.** Read both task cards. Choose "Start anyway" on the enterprise task. The run stops at Estimate review and offers the Library.
2. **Prepare.** Approve the three enterprise drafts in the Library (above).
3. **Succeed.** Type "Convert an estimate to a project", or press Start. Review E-1042, set up the project, review, and convert. Switch to **Inspect**, then the **Task** tab. Follow an evidence link and notice that the canvas does not move.
4. **Preconditions.** Start again and review E-1051 (awaiting approval) or E-1060 (converted).
5. **Configuration.** Leave the name empty, then use "Riverside office move" with a past date.
6. **False completion.** Under Test conditions, set the conversion outcome to "Converts a different estimate". Convert, then read the Task tab.
7. **Recovery.** Cancel before converting. Set "Fails", "Unknown" or "Stays pending", and reconcile under Test conditions. Use "Send the confirming action again" to see a duplicate refused.
8. **No eligible composition.** Withdraw Project setup in the Library, or on a fresh device approve only the other two. The run stops at the capability step.
9. **Withdrawal.** Under Test conditions, "Withdraw approval on this device" while a screen is shown.
10. **The hotel task** behaves as before.

Automated:

```bash
cd apps/composer && npx vitest run experimental/workspace/tasks.test.ts experimental/workspace/session.test.ts
```

```bash
pnpm exec playwright test --config playwright.composer-experimental.config.ts e2e/composer-tasks.spec.ts e2e/composer-playground.spec.ts --trace off
```

## Domain assumptions: audit

The hotel journey's assumptions were lifted out of the session:

- **Removed from the session and the Playground:**
  - the tool answer and outcome lists;
  - the fixture list under Test conditions;
  - the word "reservation";
  - the cancel wording;
  - the request placeholder.

  Each now comes from the task declaration. A search of `session.ts`, `planner.ts`, `task-contract.ts` and `completeness.ts` finds no hotel, reservation, estimate or conversion word.
- **Still assumed, by design:**
  - one consequential action per task;
  - one business entity per run, correlated by one field name;
  - a linear task, with at most one step per composition;
  - conditions as single-choice groups;
  - an outcome group with the id `outcome`, whose label is prefixed by the noun in the summary.
- **Scripted behaviour is code:** each task's `respond` is TypeScript, keyed by step and action. The contract declares its shape and tools. The behaviour is tested, not declared.

## Limitations

- **The planner is scripted.** It is deterministic and interprets no free language. A request starts a task only by its declared phrases. Nothing here is planning in the sense a model would do it.
- **Capability matching is shallow.** It compares names, kinds, carried inputs and consequentiality only. It does not compare data shapes beyond names, states, or meaning. Two compositions with the same declared surface are indistinguishable, so both are refused as ambiguous.
- **Completion requirements are a fixed set of three kinds.** Business conditions beyond tool answers, such as reading an external system after the commitment, are not expressible.
- **Approvals are per device.** Approvals and commitments live in this browser, and so do task preparation and recovery after a reload. Server-side authorization is proposed (decision 90), not implemented.
- **Task authoring is for developers.** Tasks are authored in code; no designer task authoring is implied.

## Verification

Unit tests (`tasks.test.ts`, 21) cover:

- contracts and their validation;
- capability selection, ambiguity and the case where nothing meets a step;
- a rogue planner refused for an undeclared step, and for a version outside the catalog;
- the enterprise journey through the real governed host: success, preconditions, invalid configuration, unexpected and unacceptable data, cancel, failed, pending and unknown, withdrawal, and a duplicate;
- completeness false positives: wrong entity, a recovered commitment, synthetic prerequisites, and a read-only evaluator;
- the hotel task's completion.

The hotel session tests (49) are unchanged in substance.

Browser tests (`e2e/composer-tasks.spec.ts`, 9) cover every demonstration above, plus 390 px with keyboard, axe in each state, and the six appearances. The canvas computed styles are identical under all six. The existing Playground suite (15) still passes.
