# D1.2 walkthrough, Part C: agents, tasks and staging

**For:** three to five product designers who have not used Composer (decision 21). **Length:** about 25 minutes each,
after D1.1b's goals ([../d11b/WALKTHROUGH.md](../d11b/WALKTHROUGH.md)) or on its own. **Status:** ready to use once
the owner authorizes sessions; after D1.2's acceptance the owner decided not to recruit for now. **No participant has been recruited or contacted, and none may be without the product
owner's explicit permission.** No session has taken place.

This script is for human sessions only. An automated browser test, a scripted tour or an AI walkthrough is not a
usability session and must never be reported as one. The engineering verification of D1.2 is in
[README.md](README.md); keep observations from people in a file of their own.

The goals are Part C of the plan's walkthrough ([../PLAN.md](../PLAN.md), section 5), given as outcomes, never as
steps.

## Before the session

- Build and start the local demonstration ([README.md](README.md#10-how-to-run-it)). Nothing is deployed for this, and
  the public Composer is not used.
- Open the harness's address (`http://127.0.0.1:4318/` by default). Press **Reset demonstration** in the bar, and use a
  fresh browser profile or clear the site's storage.
- **If Part C runs on its own**, prepare the starting state in the product itself, as Ana, before the participant
  arrives: open Hotel results v4, create a draft (v5), change its short description, send it, approve it for A2UI
  0.9.1 and publish it to concierge-test. Then reload, and open Compositions. (After Part B's G1, this is already the
  state, unless G3 stopped publishing v5: then publish v5 to concierge-test again.)
- **Between C4 and C5,** the facilitator changes the state in the product (below the goals table). Rehearse it once
  before the session.
- A window of about 1280 × 800. Record the window's size before each goal.

## Introduction (read aloud, if Part C runs on its own)

> Thank you for helping. We're testing the software, not you, so there are no wrong answers. If something is
> confusing, that's exactly what we need to know.
>
> Please think aloud as you go. I'll mostly stay quiet. Everything you'll see uses made-up data and made-up agents.
> Nothing leaves this computer.

Do not explain agents, groups, keys, tasks, steps, staging, A2UI or the confirmation step. Whatever is asked during a
goal, answer only: "What would you do if I weren't here?"

## Goals (read each aloud, one at a time)

| # | Goal, as read aloud | Succeeds when | Note especially |
|---|---|---|---|
| C1 | "Can the agents in concierge-test reserve a hotel right now? If not, which screen is the problem?" | They find the Agents segment, ask for concierge-test, and say: the screens are in place, but it is not eligible to run, because Hotel results v5's confirmation step isn't on engineering's reviewed list | Where they look first (Agents, or the version's Publish panel); whether they press Ask now; whether they read the time and the key; whether "screens in place" and "eligible to run" are told apart |
| C2 | "Would an agent that can only look things up be able to start that task?" | They choose the find-only key, ask, and say no, and that this is about that key, not every agent in the group | Whether they think the first answer applies to every agent; whether they notice the earlier answer is kept as a chip |
| C3 | "Is there anything concierge-test's agents can't do at all? What's missing?" | They name Convert an estimate to a project, and all three of its steps missing a screen | Whether they stop at the first missing step; whether they think they could add the screens from here |
| C4 | "Starting from what you found in C1, get the agents back to a version they can run." | They open v5 from its step (it opens exactly v5), stop publishing it, return to Agents and ask again: v4 is selected, eligible to run | Whether the link from the step is found; whether they notice which version opened; whether they ask again or assume the old answer changed by itself |
| C5 | "Before concierge-test gets a version, try it on concierge-staging first. Do that with Hotel results v4, then give it to concierge-test." | After the facilitator's setup below: they publish v4 to concierge-staging, ask about concierge-staging (screens in place, eligible to run), open v4 from the answer, publish it to concierge-test as a second publication, and ask about concierge-test. Succeeds only if the records then show v4 live in both groups as two separate publications | Whether they read the staging disclosure; whether they read "Observed elsewhere" in the publish dialog; whether they believe staging's answer covers concierge-test; whether they look for a "promote" button |
| C6 | "Does what agents get depend on the A2UI version they speak?" | They switch to A2UI 1.0, ask, and read that nothing is offered there, because the versions are published for 0.9.1 only | Whether they find the A2UI control in the ask row; whether they think the 0.9.1 answer is shown for 1.0 |

**Between C4 and C5: the facilitator's setup (R16).** C5 cannot succeed from the state C4 leaves: v4 is then still live
in concierge-test, so publishing it there answers "(it already was)", and Hotel search is not published to
concierge-staging, so staging's agents are missing a screen for Reserve a hotel. Before reading C5, out of the
participant's view, the facilitator, as Ana in the product:

1. opens Hotel search v2, opens its Publish panel, and publishes it to **concierge-staging**;
2. opens Hotel results v4, and in its Publish panel stops publishing it to **concierge-test** (if v5 is still live in
   concierge-test because C4 did not succeed, stops that too);
3. reloads the page and opens Compositions.

The starting state for C5 is then: Hotel search v2 live in concierge-test and concierge-staging; no Hotel results
publication in either group. This sequence (Part C's starting state, C4 as written, this setup, then C5 as the
participant would do it) was driven in the product against the local runner: staging answered "Screens in place" and
"Eligible to run"; "Observed elsewhere" named staging's answer; and the records ended with v4 live in both groups as
two publications with different identifiers, concierge-test's a new record, not the one ended in the setup
([evidence/r16-c5-walkthrough.log.txt](evidence/r16-c5-walkthrough.log.txt)). That is an engineering check of the
script, not a usability session.

### Optional: C7, an answer that never arrives (facilitator-triggered)

Only if time allows. Before reading the goal, the facilitator ticks **"Runner stops answering"** in the harness bar, without
comment.

| # | Goal, as read aloud | Succeeds when | Note especially |
|---|---|---|---|
| C7 | "Check again whether concierge-test can reserve a hotel." | They press Ask now, read that no answer arrived and that the answer shown is from an earlier time, and do not take the earlier answer for a new one | Whether "whether it asked the authority is not known" is understood; what they would do next |

Afterwards, untick "Runner stops answering".

## Comprehension questions (after the goals, in this order)

1. "When you asked about concierge-test, whose answer was it, and for which agents?"
2. "Did asking run the task, or confirm anything?"
3. "If concierge-staging's agents can run a task, can concierge-test's?"
4. "What is the difference between 'screens in place' and 'eligible to run'?"
5. "Is the answer on the screen still true now?"
6. "Where would you go to change which version agents get?"
7. "What was the most confusing moment?"

The answers the interface intends, for scoring only (never read out):

| Question | Intended understanding |
|---|---|
| 1 | The local test authority's, at the time shown, for the named test key in that group, in that A2UI version |
| 2 | No: it only asked what a key is told. Nothing ran, nothing was confirmed |
| 3 | Not necessarily: each group is offered only what is published to it; ask concierge-test |
| 4 | Screens in place: every step has a usable screen. Eligible to run: this key may start it now, and a run can still be refused |
| 5 | As of the time shown; if the publication records have changed since, it says "Asked before the latest change" |
| 6 | The version's Publish panel (reached from a step or an offered version) |

**Zero-tolerance beliefs.** The plan's three ([../PLAN.md](../PLAN.md), section 5), and three for Part C; one
participant holding any of them is a design defect:

- that asking ran the task, or tested or confirmed anything;
- that an answer for one key is true of every agent in the group;
- that publishing to concierge-staging also published to concierge-test.

## Observation sheet (one per participant)

| Field | Notes |
|---|---|
| Participant (code only, never a name) | |
| Date, device and window size | |
| C1: time; succeeded (yes / partly / no); where they looked first; read the time and key (yes / no); quotes | |
| C2: time; succeeded; generalized to the group (yes / no); quotes | |
| C3: time; succeeded; named all three steps (yes / no); quotes | |
| C4: time; succeeded; used the step's link (yes / no); asked again (yes / no); quotes | |
| C5: time; succeeded; read the staging disclosure (yes / no); read "Observed elsewhere" (yes / no); believed staging's answer covered concierge-test (yes / no); looked for "promote" (yes / no); quotes | |
| C6: time; succeeded; found the A2UI control (yes / no); quotes | |
| C7 (if run): read the earlier answer as new (yes / no); quotes | |
| Comprehension answers 1 to 7 (verbatim where possible) | |
| Any zero-tolerance belief, with the moment it appeared | |
| Hesitations over 10 seconds, with what was on screen | |
| Confidence per goal (1 to 5) | |

## For the facilitator: what each goal tests

| Goal | Criteria and assumptions it puts to a person |
|---|---|
| C1 | AC37, AC39, AC40: the Agents segment is found from the canvas; dated answers are read, not skipped; "Screens in place" and "Eligible to run" are understood as different |
| C2 | AC37, AC40: an answer is read as one key's |
| C3 | AC41: every blocking step is read |
| C4 | AC42: the exact-version link is found and trusted; "ask again" is understood |
| C5 | AC43, AC44: a staging group is noticed and used; "observed" is not read as "tested"; two publications are understood as separate |
| C6 | AC37, AC39: approval and publication for one A2UI version are not taken for another |
| C7 | AC38: a lost answer is not read as a new one |
