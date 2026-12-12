# V6: a manual Safari check

**This is a script, not a result.** Nothing in V6 has been checked in WebKit: this environment has Chromium only, and
the owner accepted Chromium-only verification for the close (decision 2, [V6-CLOSE.md](V6-CLOSE.md) section 3).
**Running this script in real Safari is a Pilot A readiness requirement.** Until it has been run and recorded, no V6
behaviour is described as working in Safari.

It covers what is most likely to differ in WebKit: R2 (Safari does not focus a button it clicks, which is why R2 decides
"still waiting" by what the designer did rather than by focus), A1's deferred focus, B1's compact toolbar, V6e's moves,
C1's stage tab stop, B4's notice and C-1's correction of it, inert thumbnails and focus return from dialogs. About 30
minutes at a Mac, then section 9 on an iPhone. Section 10 is different in kind: observations over days, not checks made
in one sitting.

## Setup

1. On a Mac, record the Safari and macOS versions.
2. In the repository:

   ```bash
   pnpm install
   ```

   ```bash
   pnpm --filter composer build:experimental
   ```

   ```bash
   DRAFT_MS=6000 node e2e/manual/serve-synthetic-model.mjs
   ```

   It serves the experimental build at `http://127.0.0.1:3316` with a synthetic model: no model is called, nothing
   leaves the machine, and each draft takes `DRAFT_MS` to arrive, long enough to act while it is being made. `DRAFTS`
   chooses what the drafts are (`good`, `other`, `refused`; the default `good,other` alternates two forms).
3. Safari ▸ Settings ▸ Advanced: turn on **Press Tab to highlight each item on a webpage** (without it, Tab skips
   buttons and links), and **Show features for web developers** (for Responsive Design Mode and the Web Inspector).
4. Each section starts in a new project: **Projects ▸ New project**, a name, **shadcn/ui**, **Create**. Build opens on
   its first visit.
5. "390 px" means Develop ▸ Enter Responsive Design Mode at 390 × 844. It is not a phone: touch and iOS Safari need a
   real device (section 9).

Record each step as pass, fail (with what happened) or not run.

## 1. R2: a draft that settles never moves the designer's work

Make a draft first: **Describe a screen…**, type `a form to submit an expense report for approval`, **Draft it**, and
wait for the bar (**Try again · Discard · Keep screen**).

| # | Do | Expect |
|---|---|---|
| 1.1 | Click **Try again** with the mouse, then do nothing until it settles | The new draft (try 2) is shown, and focus is on it. This is the case WebKit reaches differently: the click leaves focus on the page, not on the button |
| 1.2 | Click **Try again**; before it settles, click the Inspector's **Keep it as** field and type a few letters | The stage keeps the draft you are naming; your letters and caret stay; the bar says "Try N is ready…" with **Show** |
| 1.3 | Click **Try again**; before it settles, press **New…** and type in its box | The dialog stays open with your words; nothing behind it changes |
| 1.4 | At 390 px: click **Try again**; before it settles, open the Inspector sheet | The sheet keeps the draft it opened on; nothing jumps |
| 1.5 | Click **Try again**; before it settles, scroll the stage | The scroll position stays |
| 1.6 | Click **Try again**; before it settles, drag to select a few words of the draft | The stage keeps the draft, and your selection stays |

## 2. A1: a deferred focus move never overrides a newer one

Make a journey: on the first visit, choose one under **Journeys to start from**, then keep its outline.

| # | Do | Expect |
|---|---|---|
| 2.1 | Choose **Storyboard**, then at once click a card in the strip | Focus stays on the card you clicked |
| 2.2 | Press **Edit**, then at once press Tab | Focus moves on from where you were; it is not pulled back to the stage's heading |
| 2.3 | Choose **Overview**, then at once click the Inspector's **Title** field | The caret stays in Title |

## 3. B1: the compact toolbar, at 390 px and at 360 × 740

| # | Do | Expect |
|---|---|---|
| 3.1 | Open the journey | One toolbar row: the name block, the view button, **Edit · Walk**, the Inspector button |
| 3.2 | Press the name block | The list opens; closing it returns focus to the name block |
| 3.3 | Open the view menu; use the arrow keys; press Escape | Overview, Storyboard and Screen are reached by arrows; Escape closes it and returns focus to its button |
| 3.4 | Web Inspector ▸ Elements ▸ the **Walk** button ▸ Accessibility | Its name is "Walk through" |
| 3.5 | Measure each toolbar control | At least 44 × 44 px |
| 3.6 | Responsive Design Mode at 320 px | The toolbar wraps to a second row; no control shrinks below 44 px |
| 3.7 | Press **Walk**, go back to **Edit**, press **Walk** again | The introduction shows the first time only (it shows again after a reload, a known limitation); "Nothing is sent" stays on the label |

## 4. V6e: moving a step

In a journey with at least five steps.

| # | Do | Expect |
|---|---|---|
| 4.1 | Overview: select a card, then press **Move step N…** in Overview's bar | A bar says "Arrow keys, Home and End choose its place; Enter puts it there; Escape leaves it." |
| 4.2 | Arrow keys, Home, End; then Enter | The card's proposed place moves; Enter puts it there; focus stays on the moved card |
| 4.3 | Start a move again; press Escape | The journey is unchanged |
| 4.4 | Drag a card with the mouse and drop it | The drop place is shown while dragging; nothing inside a picture reacts; no other document is selected |
| 4.5 | Inspector ▸ **Position**: type a number in **Move to step**, press **Move**; then **Move earlier**, **Move later** | One move each; a number out of range says why and changes nothing |
| 4.6 | Reload | The same step (not the same position) is selected |

## 5. C1: the stage is reachable by keyboard

| # | Do | Expect |
|---|---|---|
| 5.1 | Keep the expense report draft; at 1024 × 600, open it from the list; Tab until the stage is highlighted | The stage itself is a tab stop, named after what it shows |
| 5.2 | Arrow Down, Space, End | The stage scrolls to its end |
| 5.3 | Open a screen that fits the window | The stage is not a tab stop |

## 6. B4: notices never cover the bar or what has focus

| # | Do | Expect |
|---|---|---|
| 6.1 | At 390 px, open a project and make a draft at once | "Opened “…”" sits inside the Keep bar, above its buttons, never over them; it goes after about six seconds |
| 6.2 | Hover the notice, or Tab to its button | It stays while hovered or focused; Escape dismisses it and returns focus |
| 6.3 | At 1440 × 600, with a tall draft | No notice covers the Keep bar, the draft or a focused field |
| 6.4 | C-1. Serve with `DRAFTS=other` (a short draft). In a window about 1440 × 900, so the Keep bar sits just after the draft rather than at the window's foot: make a draft, wait for the notice to go, then click **Keep screen** with the mouse and leave the mouse where it is | "Kept “…”" leaves in about six seconds. Before the correction it stayed for good |
| 6.5 | C-1. Serve with `DRAFTS=refused`. Open a new project and, at once, describe a screen and click **Draft it**; leave the mouse where it is | The draft is refused; "Opened “…”" moves into its bar under the mouse and leaves about six seconds after the project opened |
| 6.6 | C-1, the control. Make a draft; while its notice is in the bar, move the mouse onto the notice and keep it there for ten seconds; then move it away | The notice stays while the mouse is on it, and leaves a few seconds after the mouse moves off |
| 6.7 | C-1, the focus half (the targeted review's case I, optional). Open a new project, describe a screen and click **Draft it**; while the first draft is being made, press Tab until focus is on the "Opened “…”" notice's button, and leave it there until the draft arrives | The notice moves into the draft's bar and leaves about six seconds later. Note where focus is afterwards: in Chromium it falls to the page body (observation N-10, [V6-CLOSURE.md](V6-CLOSURE.md)); record what Safari does |

## 7. Thumbnails are pictures, never controls

| # | Do | Expect |
|---|---|---|
| 7.1 | Tab through the first visit's examples | Each card is one stop; focus never goes inside a picture |
| 7.2 | Click inside the **Invite teammates dialog** picture | Nothing in it reacts; focus does not move into it |
| 7.3 | Web Inspector on a picture | It is `inert` and hidden from assistive technology |

## 8. Dialogs give focus back

| # | Do | Expect |
|---|---|---|
| 8.1 | **New…**, then Escape; again, then **Cancel** | Focus returns to **New…** |
| 8.2 | The project chip, then Escape | Focus returns to the chip |
| 8.3 | At 390 px, the Inspector sheet, then **Close** | Focus returns to the Inspector button |

## 9. iOS Safari and touch, on an iPhone

Responsive Design Mode does not emulate touch or the on-screen keyboard, so this section needs a real iPhone. The
synthetic server listens on `127.0.0.1` only, by design, and the experimental build is not public, so a phone cannot
reach either as they stand. How the phone reaches a build is decided when this check is scheduled; this script does not
open the server to the network. (The iOS Simulator on the same Mac reaches `127.0.0.1` and is useful for a first look,
but it is not a device and does not count as this check.) Record the iOS version and:

| # | Do | Expect |
|---|---|---|
| 9.1 | Repeat 3.1–3.3 | As at 390 px |
| 9.2 | Repeat 4.5 | **Move to step** is the touch way to move a step; it moves it in one step |
| 9.3 | Repeat 6.1, and 6.4 with a tap on **Keep screen** | The notice sits in the bar and goes after about six seconds |
| 9.4 | Make a draft and do not keep it; then reload the page, and separately switch to another app and back | Record exactly what happens. iOS does not reliably ask before leaving a page, so the unkept draft may be lost without a question; that is a finding to record, not a pass |
| 9.5 | With a draft on the stage, tap the Inspector's **Keep it as** field so the on-screen keyboard opens | The field stays visible above the keyboard; the Keep bar does not cover it or the field's text |
| 9.6 | At the phone's width, open the Inspector sheet and tap each of its fields in turn | Each field stays visible above the keyboard; the sheet can be scrolled to its last field and its **Close** button |
| 9.7 | Turn the phone on its side (about 844 × 390) with a draft on the stage | The Keep bar's buttons can be tapped without hitting their neighbours. They are 40 px tall at this size, not the 44 px used at phone width (the final review's note on K); record whether that is a problem in the hand |

## 10. Longer-term storage observations (not checks in one sitting)

Projects live only in the browser's own storage, and Safari can clear a site's stored data. These are observations made
over days. They are recorded separately and are never reported as results of the sections above.

| # | Observe | Record |
|---|---|---|
| 10.1 | Make a project with a kept screen and a journey; do not open the site again for more than a week; then open it | Whether the project and its work are still there, and the Safari and macOS or iOS versions |
| 10.2 | In a Private Browsing window, make a project; close the window; open the site in a new Private window | Whether anything warned that the work would not be kept, and what was lost. Expected: the work is gone, as Private Browsing intends |

## 11. Not covered here

- **Screen readers**: [V6-VOICEOVER.md](V6-VOICEOVER.md).

## 12. F2: the six button treatments

Added with F2 ([F2-IMPLEMENTATION.md](../f2/F2-IMPLEMENTATION.md) section 16). **Not run:** F2's colours, rings and
target sizes were measured in Chromium only. Use the setup above, in a **shadcn/ui** project, in the light appearance
and again in the dark one (the bar's appearance control).

| # | Do | Expect |
|---|---|---|
| 12.1 | **Design system ▸ Button** | Six treatments, named Default, Destructive, Outline, Secondary, Ghost and Link, each visibly different from the other five. No note about variants drawn alike |
| 12.2 | In Build, open the example **Delete account confirmation**; then **Delete project confirmation** | Each opener is a filled red button with light text that reads clearly. Open each: the confirming button is the same red; the cancelling button is outlined |
| 12.3 | Open **Invite teammates dialog** | Its opener, **Invite people**, is the filled primary button, not an outlined one |
| 12.4 | With section 3's Tab setting on, Tab to each button in 12.2 and 12.3, and to the confirming button inside an open dialog | Each shows one ring, two pixels wide with a two-pixel gap, in the text colour of the page. There is no second, browser-drawn outline beside it. On the red buttons the ring is clearly visible against the page and against the dialog |
| 12.5 | Click a button with the mouse | No ring appears (Safari does not focus a clicked button; nothing here depends on it) |
| 12.6 | Move the pointer over the red opener, in light and in dark | It darkens; its text stays clearly readable |
| 12.7 | In the dark appearance, look at an outlined button on the page, on a card and in a dialog | It shows the surface it sits on, with a visible border; it is never a lighter filled block |
| 12.8 | On an iPhone (section 9's device), tap each button in 12.2 and 12.3 and inside their dialogs | The whole button answers the tap; none is hard to hit. (No packaged example has a Link-treatment button; where a drafted screen has one, the whole button answers, not only its text) |

## Record

| Section | Safari / macOS | Result | Notes |
|---|---|---|---|
| 1. R2 | | | |
| 2. A1 | | | |
| 3. B1 | | | |
| 4. V6e | | | |
| 5. C1 | | | |
| 6. B4 | | | |
| 7. Thumbnails | | | |
| 8. Focus return | | | |
| 9. iOS and touch | iOS: | | |
| 10. Storage, over days | | | Observations, not checks |
| 12. F2 buttons | | | Light and dark |
