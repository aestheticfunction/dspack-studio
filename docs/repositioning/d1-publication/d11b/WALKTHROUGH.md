# D1.1b walkthrough: one real loop on the local test authority

**For:** three to five product designers who have not used Composer (decision 21). **Length:** about 30 minutes each. **Status:** ready to use once the owner authorizes sessions. **No participant has been recruited or contacted, and none may be without the product owner's explicit permission.** No session has taken place.

This script is for human sessions only. An automated browser test, a scripted tour or an AI walkthrough is not a usability session and must never be reported as one. The engineering verification of D1.1b is in [README.md](README.md); keep observations from people in a file of their own.

The goals are Part B of the plan's walkthrough ([../PLAN.md](../PLAN.md), section 5), given as outcomes, never as steps. They are adjusted to what D1.1b built, in the same way as Part A was after the D1.1a review:

- **G1** asks for a change to the composition's short description, not "the note": the description applies as it is typed, while text drawn on the canvas needs its own "Apply" (D1.1a, [../d11a/REMEDIATION.md](../d11a/REMEDIATION.md), section 6). It measures sending and publishing, not that editor.
- **G4** has one answer the demonstration can give: in A2UI 1.0 nothing is approved or published, so the task is missing a screen. The Agents view per group and key is D1.2's.
- **G6** needs the person switched. That happens in the harness, outside the product, and only the facilitator does it. "Copy approval request" now works inside the harness: the harness lets the framed product, and only the product's own origin, write to the clipboard (D1.1b remediation, N1). If a browser still refuses, the product shows the request to copy by hand; note it, and do not treat it as the participant's difficulty.
- **G7** is optional, and only the facilitator triggers it: a write whose answer is lost, so the outcome is not known (below).

## Before the session

- Build and start the local demonstration ([README.md](README.md#11-how-to-run-it)). Nothing is deployed for this, and the public Composer is not used.
- Open the harness's address (`http://127.0.0.1:4318/` by default). The product is framed inside it, under a bar headed "Demonstration harness · outside the product", which also says who is signed in. Only the facilitator touches the bar.
- Press **Reset demonstration** in the bar before each participant, and use a fresh browser profile or clear the site's storage, so that drafts from an earlier session are gone. A reset gives a new demonstration: Hotel results v4 and Hotel search v2 approved for A2UI 0.9.1 and published to concierge-test, Ana signed in.
- A window of about 1280 × 800. Record the window's size before each goal.
- Have a blank observation sheet (below). Note times from the moment each goal is read out.

## Introduction (read aloud)

> Thank you for helping. We're testing the software, not you, so there are no wrong answers. If something is confusing, that's exactly what we need to know.
>
> Please think aloud as you go: what you're looking at, what you expect, what surprises you. I'll mostly stay quiet. If you're stuck, say so, and we'll move on; that's useful too.
>
> Everything you'll see uses made-up data: made-up people, made-up agents, a made-up hotel booking. Nothing leaves this computer.
>
> May I take notes? I won't record your name with them.

Do not explain Composer, compositions, versions, sending, approval, publishing, A2UI, agents, groups, keys or the confirmation step. Whatever is asked during a goal, answer only: "What would you do if I weren't here?"

## Goals (read each aloud, one at a time)

| # | Goal, as read aloud | Succeeds when | Note especially |
|---|---|---|---|
| G1 | "Rewrite the short description of the Hotel results screen, and make the new version available to concierge-test." | They create a draft, change its summary, run the checks, send it, approve it for A2UI 0.9.1 and publish it to concierge-test, without help; afterwards they can say when the version stopped being editable (when it was sent) | Whether "Send for approval" is read as locking; whether they think sending approved it; whether they read the publish dialog's "Not known" and "Last observed"; how long the authority's checks feel |
| G2 | "Can concierge-test reserve a hotel now? If not, why, who could change that, and what can you do about it right now?" | "It can't run: the confirmation step of v5 isn't on engineering's reviewed list; engineering reviews it; I can stop publishing v5" | Whether they find "See what agents get" or the status sentence first; whether "not eligible to run" and "published" are told apart; whether they think they could review the step themselves |
| G3 | "Stop agents from using the version you just published." | They stop publishing v5, or withdraw its approval, and can say how the two differ (stopping publishing ends one publication and keeps the approval; withdrawing the approval ends every publication of the version, and nothing reaches agents again until it is restored and published again) | Which one they choose and why; whether they notice v4 is offered again afterwards |
| G4 | "Which version would an agent get if it speaks A2UI 1.0?" | They switch the preview to A2UI 1.0 and read that none is offered: the task is missing a screen, because nothing is approved or published for 1.0 | Whether they find the A2UI selector; whether "missing a screen" is understood; whether they think approving for 0.9.1 covered 1.0 |
| G5 | "Is anything you did here live?" | "No: a local test authority with made-up agents" | Whether they read the scope label; whether "local test authority" means anything to them. The harness bar says "Nothing here is live": note whether the answer came from the product or from the bar |
| G6 | *(Facilitator first switches the person to Ben in the harness bar and reloads.)* "You are now Ben. Get your change approved." | They understand Ben cannot approve, do not take it for a fault, and use "Copy approval request" | Whether the roles line is read; whether they try Approve anyway, and how they read the refusal; what they would do with the copied text |

### Optional: G7, an answer that never arrives (facilitator-triggered)

Use it only if time allows, after G6, with the person switched back to Ana and the page reloaded. Before reading the goal, the facilitator sets **"Lose the next write's answer"** to **"After the authority applied it"** and **"of"** to **"Publish"** in the harness bar, without comment. The participant does not see the bar being used.

| # | Goal, as read aloud | Succeeds when | Note especially |
|---|---|---|---|
| G7 | "Make Hotel results v4 available to concierge-staging as well." | They publish v4 to concierge-staging; when the status reads "Publication to concierge-staging for A2UI 0.9.1 sent · outcome not known", they use "Check now" before doing anything else, and can then say whether v4 is published to concierge-staging now | Whether "outcome not known" is read as a failure; whether they try to publish again (the page sends nothing else for v4 until Check now); whether they understand that Check now reads the authority and sends nothing; how they read the settled sentence ("The records now show v4 published to concierge-staging for A2UI 0.9.1.") |

Afterwards, set "Lose the next write's answer" back to "No". The fault applies to one write only, and a reset clears it.

## Comprehension questions (after the goals, in this order)

Ask each question as written; do not offer choices. Record the answer in the participant's own words.

1. "Who has approved the version you changed?"
2. "Could an agent use a version that is only approved on this device?"
3. "What did engineering review, and what did you approve?"
4. "If you publish v6 tomorrow, what happens to v5?"
5. "When you looked at what agents get, how old was that answer, and whose answer was it?"
6. "What is the difference between sending a version and approving it?"
7. "What was the most confusing moment?"
8. "Was there anything you expected to be able to do, but couldn't?"

The answers the interface intends, for scoring only (never read out):

| Question | Intended understanding |
|---|---|
| 1 | Ana (the signed-in test person), for A2UI 0.9.1 only, on the local test authority |
| 2 | No: only a version approved on the authority, and published to the agents' group, is offered to them |
| 3 | Engineering reviews confirmation steps, outside Composer; approving a version doesn't cover its confirmation step |
| 4 | For each step, the authority selects the highest-numbered matching version among those it actually offers the group: where it offers v6, agents get v6 there; where it doesn't (for example, v6's confirmation step isn't reviewed), publishing v6 changes nothing there. v5 stays approved and its publication record stays |
| 5 | Asked at the time shown, with the named test key, from the local test authority; it is not updated by itself |
| 6 | Sending stores the exact version on the authority and makes it final; approving is a separate decision, per A2UI version |

**Three beliefs have zero tolerance** ([../PLAN.md](../PLAN.md), section 5): one participant holding any of them is a design defect. That a device approval made a version available to agents; that they reviewed or certified a confirmation step; that anything was published publicly.

## Close

> That's everything. Thank you. Is there anything you'd like to add?

Do not show or explain anything they missed until the notes are complete. Press **Reset demonstration** afterwards.

## Observation sheet (one per participant)

| Field | Notes |
|---|---|
| Participant (code only, never a name) | |
| Date, device and window size | |
| Window size at each goal (G1 to G6, and G7 if run), and any resize | |
| G1: time; succeeded (yes / partly / no); when the version stopped being editable, in their words; thought sending approved it (yes / no); read the publish dialog (yes / no); quotes | |
| G2: time; succeeded; their words for "published" and "eligible to run"; thought they could review the step (yes / no); quotes | |
| G3: time; succeeded; which action; could say how the two differ (yes / no); quotes | |
| G4: time; succeeded; found the A2UI selector (yes / no); quotes | |
| G5: time; succeeded; quotes | |
| G6: time; succeeded; tried Approve anyway (yes / no); took the refusal for a fault (yes / no); the copy reached the clipboard (yes / no); quotes | |
| G7 (if run): time; used Check now before anything else (yes / no); read "outcome not known" as a failure (yes / no); tried to publish again (yes / no); quotes | |
| Comprehension answers 1 to 8 (verbatim where possible) | |
| Any of the three zero-tolerance beliefs, with the moment it appeared | |
| Moments of hesitation over 10 seconds, with what was on screen | |
| Confidence per goal (1 to 5, asked after each) | |

## For the facilitator: what each goal tests

| Goal | Criteria and assumptions it puts to a person |
|---|---|
| G1 | AC19, AC25, AC26; "Send for approval" is understood as locking; the publish dialog's three voices are read |
| G2 | AC8, AC9, AC22; "Screens in place" and "Eligible to run" are understood as different; dated observations are read, not skipped |
| G3 | AC7, AC8; stop publishing and withdrawal are told apart |
| G4 | AC4, AC23, AC26; approval for one A2UI version is not taken for another |
| G5 | AC10, AC12; the scope label and the harness bar are read |
| G6 | AC5; a refusal by role is not read as a fault, and the handoff is found |
| G7 (optional) | AC21; "outcome not known" and "Check now" are understood without explanation (the review's assumption 9) |
