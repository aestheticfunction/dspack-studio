# V6: a manual VoiceOver check

**This is a script, not a result.** No screen reader has been used on V6. The automated suite runs axe and reads the
text of live regions, and neither is screen-reader testing: axe checks markup rules, and reading a live region's text
does not show whether, when or how VoiceOver speaks it. The owner decided the close provides this script (decision 3,
[V6-CLOSE.md](V6-CLOSE.md) section 3). **Running it with VoiceOver is a Pilot A readiness requirement.**

About 40 minutes. It follows one designer's path: the first visit, a draft, a refusal, keeping, a journey, moving a
step and walking through; then one pass over the other destinations' headings and landmarks (section 8). Sections 5.7,
6.5 and 8 are the final V6 review's additions (its section 8). Steps 4.3 to 4.5, the standing provenance warning, were
added at A1's acceptance and need the local-only build with an older agent (section 4).

## Setup

1. The setup of [V6-SAFARI.md](V6-SAFARI.md) (the experimental build and `e2e/manual/serve-synthetic-model.mjs`), in
   Safari, at a desktop window size. Record the macOS, Safari and VoiceOver versions.
2. Turn VoiceOver on with Command-F5. VO means Control-Option. VO-Right and VO-Left move through the page; VO-U opens
   the rotor (Left and Right switch between headings, landmarks and form controls); VO-Space presses.
3. Use Tab where a step says Tab, and VoiceOver's own keys elsewhere, as a designer using VoiceOver would.

Record what VoiceOver actually says, not whether the step "worked".

## 1. The first visit

| # | Do | Expect to hear |
|---|---|---|
| 1.1 | VO-U, Headings | The project's name as the one level-1 heading, then "What do you want to make?", "Or start from shadcn/ui’s examples" and "Journeys to start from"; nothing duplicated |
| 1.2 | VO-U, Landmarks | The banner, the "Primary" navigation, the main content and "Screens and journeys"; no unnamed region |
| 1.3 | VO-Right through the examples | Each card read once, as its button ("Open the example Invite teammates dialog") and what it is; never the text inside its picture |
| 1.4 | Tab to **Describe a screen…** and press it | "New screen", a dialog; then "Describe the screen", a text area, with focus in it |
| 1.5 | Press Escape | The dialog closes; focus is back on the control that opened it, and VoiceOver says so |

## 2. A draft, and Try again

Server: `DRAFTS=good,good DRAFT_MS=6000`. Describe a screen: `a form to submit an expense report for approval`, then
**Draft it**.

| # | Do | Expect to hear |
|---|---|---|
| 2.1 | Wait | While it is made, that a draft is being made (once, not repeated); when it arrives, "Draft: Expense report for approval", with focus on it |
| 2.2 | VO-Right to the bar | "This draft", a group: the sentence about keeping, then **Try again**, **Discard**, **Keep screen** |
| 2.3 | Press **Try again**; at once move into the Inspector's **Keep it as** and type | Your typing is not interrupted; when the try settles, "Another draft of “Expense report for approval” is ready: try 2…", spoken without moving you |
| 2.4 | Press **Try again** again and let it settle the same way | The same sentence, for try 3, spoken again (an identical outcome is announced each time) |

## 3. A refusal

Server: `DRAFTS=refused`. Make a new draft as in section 2.

| # | Do | Expect to hear |
|---|---|---|
| 3.1 | When it settles | That the draft did not pass; focus on the draft |
| 3.2 | The Inspector's **Why it can’t be kept** | "It breaks one of shadcn/ui’s rules: Button carries text." as one sentence; then what to do ("Try again for another draft, or ask for the screen differently in New…") |
| 3.3 | **Why this rule exists** | A collapsed disclosure; expanded, the rule's own rationale |
| 3.4 | The rule's id and gate | Not read unless **Technical details** is opened |

## 4. Keeping, and notices

Server back to `DRAFTS=good`. Make a draft and press **Keep screen**.

| # | Do | Expect to hear |
|---|---|---|
| 4.1 | After **Keep screen** | "Kept “…”" spoken politely, without focus moving into the notice |
| 4.2 | Tab | Focus continues from where it was; the notice is reachable only if you go to it |

**The standing provenance warning** (added at A1's acceptance; observation O-6 in
[../functional/A1.md](../functional/A1.md), section 16). It needs a save whose source record is lost: the **local-only
build** connected to a local agent from **before A1** (`main` at `e3160cf`), as in A1.md section 15 and
`functional/a1-evidence/c-a1-2/p7-warning.cjs.txt`. Make a screen from an example with **Make it my screen**, then
**Keep screen**.

| # | Do | Expect to hear |
|---|---|---|
| 4.3 | After **Keep screen** | The ordinary save, then, once and politely, without focus moving: "Screen saved, but the connected agent did not retain its source information. Update the local agent to preserve provenance on future saves." Record whether it is spoken at all, whether in full, and whether the save's own announcement cuts it off |
| 4.4 | Keep a second such screen | The warning spoken again for the second save |
| 4.5 | Find the warning (VO-Right, or Tab to its **Dismiss**), then press Dismiss | Dismiss named as the warning's own. Record where focus goes after it; the review found it falls to the page body (O-2) |

## 5. A journey and moving a step

Make a journey from **Journeys to start from** on the first visit and keep its outline; open it in **Overview**.

| # | Do | Expect to hear |
|---|---|---|
| 5.1 | Move through the cards | Each card's step number, title and screen, with its position read once (not twice) |
| 5.2 | Select a card; press **Move step N…** | "Moving step N, “…”. Use the arrow keys, Home and End to choose its new place; Enter puts it there; Escape leaves it where it was." |
| 5.3 | Arrow Right twice | "Step N, moving: now step M of T, after “…”." each time |
| 5.4 | Enter | "Moved to step M of T." Focus stays on the moved card |
| 5.5 | Start again; Escape | "Step N left where it was." |
| 5.6 | Inspector ▸ **Position**: **Move to step** with a number out of range | Why it cannot move there; nothing moves |
| 5.7 | Choose **Storyboard**; Tab to the strip of cards; then Left and Right arrows, Home and End | The strip as a list of steps (a listbox), named; on each arrow, the step it now points at, with its title and its position, spoken once. The strip keeps focus itself and points at a card (`aria-activedescendant`), a pattern VoiceOver in Safari has handled poorly in the past: record exactly what is said, or whether nothing is |

## 6. Walk through

| # | Do | Expect to hear |
|---|---|---|
| 6.1 | Press **Walk through** | The step and its screen; the label says nothing is sent |
| 6.2 | Press a control that opens a dialog on the screen | "“…” doesn’t move this journey on." first |
| 6.3 | Press **Next** | The next step, once |
| 6.4 | Escape | Back to Edit; focus on a sensible control, said |
| 6.5 | Back in Walk through, VO-U, Headings; then VO-Right onto the step's heading | Record exactly how the heading is spoken. The final review found its text reads "Step 1 of 6, · Step A" to assistive technology (N-8, left for real users); note whether the stray comma and dot are spoken |

## 7. Panels and the stage at a narrow window

Narrow the window below 900 px (or use Responsive Design Mode at 390 × 844).

| # | Do | Expect to hear |
|---|---|---|
| 7.1 | Open the Inspector | A dialog named for what it inspects; VO-Right stays inside it |
| 7.2 | **Close** | Focus back on the Inspector button |
| 7.3 | A kept screen taller than the window, with nothing on it to Tab to | The stage itself is a stop, named after the screen; VO can read it to its end |

## 8. The other destinations: headings and landmarks

Sections 1 to 7 cover Build and journeys. One pass over each of the other destinations, reached from the bar. Playground
and Agents are reached in the Sample (**Projects ▸ Sample**): an own project has no Playground or Agents destination (the
final review's N-9).

| # | Do | Expect to hear |
|---|---|---|
| 8.1 | **Compositions**: VO-U, Headings; then Landmarks | One level-1 heading for the page; the gallery's sections as headings below it; the banner, the "Primary" navigation and the main content, with no unnamed region. Each composition card read once, never the text inside its picture |
| 8.2 | **Design system**: the same | One level-1 heading; the component categories as headings; the search field named; each component card read once, never inside its specimen |
| 8.3 | **Playground** (Sample): the same | Record the heading levels as heard. The final review found the Playground goes from level 1 to level 3 (a best-practice result `main` shares) |
| 8.4 | **Agents** (Sample): the same | One level-1 heading; the "Could use now" and "Not yet" groups each announced with their count; each card read once, with its reasons in "Not yet" |

## 9. F2: buttons and confirmations

Added with F2 ([F2-IMPLEMENTATION.md](../f2/F2-IMPLEMENTATION.md) section 16). **Not run.** F2 changes how buttons look,
and must change nothing about what they are called or what they do. In a **shadcn/ui** project.

| # | Do | Expect to hear |
|---|---|---|
| 9.1 | In Build, open **Delete account confirmation**; VO to its opener | "Delete account, button". Its emphasis is not spoken: red is a visual treatment, and the name carries the meaning |
| 9.2 | VO-Space on it | The dialog is announced with its title and its description; **Cancel** and the confirming button are each "button", named by their labels, read once |
| 9.3 | VO-Space on the confirming button | Record what is announced. Nothing is sent or run from Build |
| 9.4 | A screen with a **Link**-styled button | It is announced as a button, never as a link: its treatment does not change what it is |
| 9.5 | **Design system ▸ Button**, VO-Right through the six treatments | Each treatment's name read once; nothing inside a specimen is reachable or read |

## Record

| Section | macOS / Safari / VoiceOver | What was heard where it differed | Result |
|---|---|---|---|
| 1. First visit | | | |
| 2. Draft and Try again | | | |
| 3. Refusal | | | |
| 4. Keeping | | | |
| 5. Journey and moves | | | |
| 6. Walk through | | | |
| 7. Panels and stage | | | |
| 8. Other destinations | | | |
| 9. F2 buttons | | | |
