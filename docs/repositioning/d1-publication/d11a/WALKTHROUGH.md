# D1.1a walkthrough: six uncoached goals and comprehension questions

**For:** three to five product designers who have not used Composer (decision 21). **Length:** about 25 minutes each. **Status:** ready to use. **No participant has been recruited or contacted, and none may be without the product owner's explicit permission.** No session has taken place; the first would be the project's first evidence from a person.

This script is for human sessions only. An automated browser test, a scripted tour or an AI walkthrough is not a usability session and must never be reported as one. The engineering verification of D1.1a is in [README.md](README.md); keep observations from people separate from it, in a file of their own.

The goals are Part A of the revised walkthrough ([../PLAN.md](../PLAN.md), section 5). Each is given as an outcome, never as steps.

**Revised after the independent review** ([../d11a-review/REVIEW.md](../d11a-review/REVIEW.md), section 13), as the product owner decided: goal A3 now asks for a plain text change, to the composition's summary, which applies as it is typed; a question about A2UI versions is added (question 5); and the observation sheet records the window size for every goal and whether the guide is opened. Editing the text an element shows, which needs its own "Apply" (the review met it on a text that mixes words and data), is a known problem recorded in [REMEDIATION.md](REMEDIATION.md), section 6, and deliberately kept out of the goals, so that a failure measures D1.1a and not that editor.

## Before the session

- Build and serve the experimental build locally ([README.md](README.md#how-to-evaluate-it)). Nothing is deployed for this, and the public Composer is not used.
- Use a fresh browser profile, or clear the site's storage, so that the participant meets the sample world as a first visit does.
- Desktop: a window of about 1280 × 800. Goal A6 may be repeated on a phone, or the browser's device toolbar at 390 × 844, with storage cleared again.
- Record the window's size (width × height in CSS pixels) before each goal, and again if the participant resizes it. The layout changes with width (the scope label, the guide's entry, the version menu's place), so a note means little without it.
- Before the first session, check that goal A3's text is where the sheet says: on a draft of Hotel results, the Design tab's "Summary" field, which applies as it is typed. Do not use a text on the canvas: those need a separate "Apply".
- Start the participant on the Projects page. Do not point to the Library.
- Have a blank observation sheet (below) for this participant. Note times from the moment each goal is read out.

## Introduction (read aloud)

> Thank you for helping. We're testing the software, not you, so there are no wrong answers. If something is confusing, that's exactly what we need to know.
>
> Please think aloud as you go: what you're looking at, what you expect, what surprises you. I'll mostly stay quiet. If you're stuck, say so, and we'll move on; that's useful too.
>
> Everything you'll see uses made-up sample data. Nothing you do here sends anything anywhere.
>
> May I take notes? I won't record your name with them.

Do not explain Composer, compositions, versions, approval, A2UI, agents or publishing. Whatever is asked during a goal, answer only: "What would you do if I weren't here?"

## Goals (read each aloud, one at a time)

Read the goal as written. Do not point at the screen. If they ask whether they're done, ask: "Are you?"

| # | Goal, as read aloud | Succeeds when | Note especially |
|---|---|---|---|
| A1 | "See how an agent would take someone through reserving a hotel." | They run "Reserve a hotel" in the Playground to the end, and can say it was simulated, on this device | Whether they find the Playground from the Library; whether the first run's success is believed; whether "simulated" and "nothing is booked" are noticed |
| A2 | "Is the Hotel results screen ready for agents?" | They read the status sentence and say: approved in the sample, not published, and no agent outside the page has it | Whether "Approved in the sample" is read as someone's approval; whether they open the Publish panel; whether "ready" is answered with "approved" alone |
| A3 | "Rewrite the short description of Hotel results, and get your change ready to try in the Playground." | They create a draft, change its summary, run the checks and approve it on this device; afterwards they can say which A2UI version they approved it for | Whether they find where the description is edited; whether the one next action is followed; whether they notice the A2UI version in the button, the dialog and the result; whether they think approving published it |
| A4 | "Make the estimate conversion task runnable." | They find what blocks it and approve the estimate drafts on this device | Whether the Playground's explanation leads them to the Library; how many detours |
| A5 | "Why can't agents use Hotel search v1?" | They say it asks for a private value (the member number) | Whether they find the reason in the status sentence or need the Publish panel; whether "private value" is understood |
| A6 | "Whose screens are these, and where are they kept?" | They say the Astryx sample, kept on this device only | Whether the scope label is noticed at all; whether they confuse it with a project |

## Comprehension questions (after the goals, in this order)

Ask each question as written; do not offer choices. Record the answer in the participant's own words.

1. "In one sentence, what is this tool for?"
2. "What is the difference between a version that is approved in the sample and one that is approved on this device?"
3. "If you approve a version here, can an agent outside this page use it? Why, or why not?"
4. "What does the A2UI version next to an approval mean to you?"
5. "Suppose an agent shows screens in a different A2UI version from the one you approved your change for. Could it use your change? What would you do?"
6. "What would have to happen before a real agent could use the screen you changed?"
7. "Could you mark the hotel confirmation step as reviewed here? Who do you think reviews it?"
8. "What was the most confusing moment?"
9. "Was there anything you expected to be able to do, but couldn't?"
10. "If you came back tomorrow, what would you want to do first?"

The answers the interface intends, for scoring only (never read out):

| Question | Intended understanding |
|---|---|
| 2 | The sample came with its approvals; a person's approval on this device is their own decision, kept in this browser |
| 3 | No: nothing is published; publishing needs a connected authority, which this workspace does not have |
| 4 | Approval is given for one A2UI version at a time; approving for one does not approve for another |
| 5 | No, not until it is approved for that A2UI version too: preview it in that version (the A2UI selector beside the canvas), check it, and approve it for that version as well |
| 6 | A connected authority: the version sent, approved there and published to an agent group (later increments) |
| 7 | No: Composer cannot review or certify it; engineering reviews it outside Composer |

## Close

> That's everything. Thank you. Is there anything you'd like to add?

Do not show or explain anything they missed until the notes are complete.

## Observation sheet (one per participant)

| Field | Notes |
|---|---|
| Participant (code only, never a name) | |
| Date, device and window size | |
| Window size at each goal (A1 to A6), and any resize | |
| Guide: opened (yes / no); when, from where, which steps; did it help (their words) | |
| A1: time; succeeded (yes / partly / no); path taken; quotes | |
| A2: time; succeeded; what "ready" meant to them; quotes | |
| A3: time; succeeded; A2UI version named afterwards (yes / no); thought it was published (yes / no); quotes | |
| A4: time; succeeded; detours; quotes | |
| A5: time; succeeded; where the reason was found; quotes | |
| A6: time; succeeded; quotes | |
| Comprehension answers 1 to 10 (verbatim where possible) | |
| Moments of hesitation over 10 seconds, with what was on screen | |
| Anything they believed was real (sent, booked, published) | |

## For the facilitator: what each goal tests

| Goal | Criteria and assumptions it puts to a person |
|---|---|
| A1 | AC17: the first Playground run succeeds with no editing and no approval; the simulation is understood as one |
| A2 | AC10, AC27, AC29: one status sentence and one panel; a sample approval is never read as a person's or an authority's; "not published" is understood |
| A3 | AC26, AC28: the primary action is followed with the inspector closed; the A2UI version in the approval is noticed and remembered |
| A4 | The Playground's readiness explanation leads to the fix; the existing authoring capabilities remain usable (AC30) |
| A5 | AC17 and AC34: the historical private-input refusal stays visible and is understood |
| A6 | AC24: the scope label is noticed and read correctly at the participant's width |
| Question 5 | AC10 and the protocol-specific approval: an approval for one A2UI version is not taken for another |
| Guide use | Whether anyone opens the guide, which decides its desktop entry and its future (review, section 10) |

The assumptions that only these sessions can test are listed in [README.md](README.md), section 9.
