# Recoverable Removals · CSA-3

**Sections 1 to 8 are the plan, written before any code or test of the increment.** The authorization is [A6-DECISIONS.md](A6-DECISIONS.md), section 46. The standard is [CONFIRMATION-SAFETY.md](CONFIRMATION-SAFETY.md) ("the standard" below): section 7, the recovery contract, **whose rows are implemented as written**; and sections 4 to 6 and 8 to 10. It extends [CONFIRMATION-FOUNDATION.md](CONFIRMATION-FOUNDATION.md) (CSA-1) and [CONFIRMATION-DIALOGS.md](CONFIRMATION-DIALOGS.md) (CSA-2), which stay as accepted.

| | |
|---|---|
| Code baseline | `main` at `efa45d91c8317f1caf9c13e8b0f6db7d4d33ed7e` (#204) |
| Records it starts on | CSA-2's closure, `claude/focused-cori-vf099u` at `d59c6c42` |
| Branch | `claude/peaceful-heisenberg-31bnnv` |
| Builds | The experimental and local-only ones. **The default (production) artifact is not to change** |
| Timebox | Four hours of active implementation and local verification, begun 12:50 UTC, 27 December 2026; CI excluded |

## 1. Baseline, verified first

| What | Found |
|---|---|
| `main`, #204, its CI | As the authorization names them: `efa45d91`, tree `1519e43d`, **the accepted head `35803639`'s tree**; run 52089938765, attempt 1, passed (read from the closure record, section 18.3) |
| The closure's branch | `d59c6c42`: three commits on the accepted head, **under `docs/` only** (116 files). It does not hold `main`'s merge commit, so it was **merged** onto this branch (`d0e8459c`) instead of fast-forwarded; the tree after the merge is `d59c6c42`'s, byte for byte. Nothing of the closure or of the review was changed |
| Checksums, from a clean extract | [baseline/](confirmation-receipts-evidence/baseline/) |
| Production, GET only | [production/](confirmation-receipts-evidence/production/) |
| `main`'s three artifacts, built here | [baseline/](confirmation-receipts-evidence/baseline/) |

## 2. What is converted

Both are under `apps/composer/experimental/`, so neither is in the default artifact.

| Finding | The control | Where | Today |
|---|---|---|---|
| **CS-2** | An example's **Remove** in a draft (`remove-<id>`) | `workspace/editors.tsx`, `ExamplesEditor` | Acts on one press, and by **position**: the index is read from what was drawn and applied to the newest draft, so a second press before the list is drawn again removes the next example. Nothing brings an example back; the element Undo leaves examples alone |
| **CS-2** | An outline step's **Remove** (`flow-plan-remove-<n>`) | `shell/journeys/outline.tsx` | The same, by position. What was typed into the step is lost |

**Nothing else gets a receipt**: not a project, a composition, a kept screen, a structure element, a data field, a discarded draft or a discarded outline (the standard, section 14; JD-6).

## 3. Decisions

| | Decision |
|---|---|
| **RR-D1** One receipt | Beside the question and the dialog, in `experimental/confirm/`: `receipts.ts` (what is kept, the position rule, the ids held; lists of keys only, **no page and nothing of an example or a step**), `receipt-place.ts` (where **Put back** stands; boxes only) and `receipt.tsx` (the words, the button, the focus). CSA-1's and CSA-2's files are not changed, but for what the receipt's style sheet adds |
| **RR-D2** What is kept | **The whole item, copied in the same edit that removes it, from the newest list**, with its key and the keys that stood before and after it, nearest first, other receipts among them. Nothing of it is read from what was drawn |
| **RR-D3** Identity | An example's id. An outline step has none: its key is made in memory and held **beside** the outline, never on the step, so it cannot reach the created journey or a file |
| **RR-D4** Where, and how long | In memory, for this page. **Examples:** one set, for one draft of one project; it is emptied as soon as another version or composition is shown, the one shown is no longer a draft (approved, discarded), or another project is opened. **Outline:** kept with the outline object itself; an outline that was not made from it by the outline's own edits (a new one, a replaced one, another project's) has none. A reload has none. Nothing is stored |
| **RR-D5** An act names its item | Remove names the id or key, looked up in the newest list. A second press that arrives before the list is drawn again finds the item gone and does nothing more (the standard, section 6, 2) |
| **RR-D6** The receipt's place | **Where the item stood, from the step of the press**: "Removed “…”." Its words take the focus. It reaches from the item's top to 36 px below the control that was pressed, so the pressed place and a tap's reach around it hold words. **Put back** is in the page once the removal is applied, as the next Tab stop |
| **RR-D7** Put back's place | **36 px or more from the control that was pressed** (CSA-1's `GAP`): to the side that has the room, else below. The same whether a pointer or a key removed |
| **RR-D8** Putting back | At once, and once: the press takes the button away in the same step. The item returns whole, by the rule of section 7, through the same edit path as any change. **Its place then holds the words of what was done, over whatever comes to it** (CSA-1's `AnsweredOver`), so a press repeated there meets neither the item's Remove nor another control. The focus goes to the item: an example's own button, a step's title; given without scrolling after a press, brought into view after a key (CSA-2's `focusAfter`) |
| **RR-D9** Refused, whole | Before the edit, on the newest draft: the id in use; the example's state gone. Then the handler decides as for any edit, and its reason is put in plain words. **The receipt stays, nothing is changed, nothing is adapted** |
| **RR-D10** Said, not refused | A value whose data field is gone, and a step whose chosen screen is gone: the receipt says so while it stands, and the item returns unchanged |
| **RR-D11** Ids held | An id held by a receipt counts as taken for **Add example** and **Duplicate** |
| **RR-D12** What it is not | Not a history, not redo, not part of the element Undo. Putting back is an ordinary edit: it restores no check, approval or publication |
| **RR-D13** Not used | A timer, an ignored press, a delay, following the pointer, a general Undo |

**The last example** still cannot be removed; a receipt does not count as one.

## 4. Acceptance criteria

The standard's, section 9, for CSA-3: **CSA-AC6, AC7, AC9, AC10, AC11 and AC13**, with S1, S3, S4, S6, S8 to S12 where they apply to a receipt.

| | Made exact here |
|---|---|
| **CSA-AC7** | Remove pressed 2, 3 and 6 times at one place, at the gaps and holds of section 6, by mouse, tap and a 16 px contact: **one item is lost, none is put back**. Then every row of section 7's tables: position (earlier neighbour, later neighbour, the end), several receipts in any order, an edit, a removal, a reorder and an addition in between, the id held, the id in use, the state gone, the data field gone, the screen gone, the stale draft; and every lapse |
| **CSA-AC6** | Put back pressed up to six times puts one item back once, and changes nothing after that |
| **CSA-AC9** | Aimed at, Remove and Put back act at once by mouse, tap, Enter and Space, through the edit path that was there |
| **CSA-AC10** | The receipt is announced; its words take the focus; Put back is the next Tab stop and names its item; 44 px high on narrow screens; axe clean; nothing overflows from 280 px |
| **CSA-AC11** | The default artifact is unchanged in content |
| **CSA-AC13** | What a draft stores after remove and put back is what it stored before the removal, byte for byte; the created journey holds no key |

## 5. Affected files

| File | Change |
|---|---|
| `experimental/confirm/receipts.ts`, `receipt-place.ts`, `receipt.tsx`, with unit tests; `confirm-css.ts` | RR-D1 |
| `workspace/editors.tsx` | The examples' list: Remove by id, the receipts, Put back, ids held |
| `workspace/library.tsx` | Which draft the examples' receipts belong to (RR-D4); CF-N1, if section 7 below allows |
| `shell/journeys/outline.tsx` | The steps' list: keys, Remove by key, the receipts, Put back |
| `e2e/` | One new spec, in both experimental projects |

**If either control needs a change to the default artifact, to a stored format, to `app/state.tsx` or to a runtime contract, the work stops for a decision.**

## 6. Limitations known at the start

- Chromium on Linux, sizes, touch and pinch emulated. Real devices, other browsers and screen readers are A8's.
- A person who scrolls or pans between two presses can bring another control to the place pressed (CC-RL-1, SD-RL-2, accepted).
- All earlier limitations and the reliability checkpoint's obligations stand. **SD-N3 and SD-N4 stay unconfirmed A8 observations.**

## 7. CF-N1

"The checks need to run again." stays after a data field is changed and the checks have passed (CONFIRMATION-FOUNDATION.md, section 18). It may be corrected here **only if the correction is to the words shown and changes nothing of when a check is current**. Its source is read first; otherwise it stays a documented limitation.

## 8. Sequence

The plan; the unit tests and the browser spec, failing against `main`'s artifacts; the receipt and the examples; the outline; the full local verification, negative controls and regressions; the evidence; one draft pull request and one CI run. **It stops at independent acceptance.** If CI fails, the result is kept and the work stops.

Practices: gstack, pstack and tstack, read as text at fixed revisions; what was taken from each is recorded with the evidence.

---

**Sections 9 to 19 are the results.** Sections 1 to 8 stand as written; where the work departed from them, section 10 says so.

## 9. What was made

The application changed in two commits, `263fb55d` and `6c474312` (section 10); the others hold tests, evidence and records. All of it is under `apps/composer/experimental/`.

| Finding | Control | Now |
|---|---|---|
| **CS-2** | An example's **Remove** in a draft | The example goes and **a receipt stands in its row**: "Removed “Two hotels”.", with **Put back**. Remove names the example by its id in the newest draft, so a press that arrives before the list is drawn again finds it gone and does nothing more (by construction: no test in the page could make a press arrive that soon, section 14, control f) |
| **CS-2** | An outline step's **Remove** | The same: "Removed “Billing”." (a step without a title is "Step 2"). The step is named by a key that is made in memory and held beside the outline, never on the step |
| **CF-N1** | "The checks need to run again.", after a data field is added or removed | It is no longer said once the checks have started (section 15). Words only |

**The shared part**, `experimental/confirm/`: `receipts.ts` (what a receipt keeps, the position rule, the ids held, one list's receipts for one owner; lists of keys only; 20 unit tests), `receipt-place.ts` (where **Put back** stands; boxes only; 7 unit tests) and `receipt.tsx` (the words, the button, the focus). It is given words, a place and a handler. **Nothing in it knows an example, a step, a draft, storage, a check or an approval.** CSA-1's and CSA-2's files are unchanged, but for the receipt's rules added to `confirm-css.ts`.

**What a person meets**

- The receipt stands where the item stood **from the step of the press**, and stays at that place while the list around it changes in that step and the next, until the person scrolls or goes on.
- Its words have the focus, once. **Put back** is the next Tab stop, is named for its item ("Put back Two hotels") and is described by the receipt's words.
- The place that was pressed, and 36 px under it, hold the receipt's words. **Put back is 36 px or more from the control that was pressed**: beside the words, on the side that has the room; where neither side has it, below them.
- A press on the receipt anywhere but Put back does nothing, and leaves the focus on its words.
- Pressed, Put back is gone in the same step, and "“Two hotels” is back." stands over its place, over whatever comes there. The focus goes to the item: an example's own button, an outline step's row.
- Refused, the receipt stays and says why, as an alert, and nothing is changed. It can be tried again.
- While a receipt stands, what has changed since is said in it before the press: a value whose data field is gone, a step whose chosen screen is gone.

**What is kept, and where.** An example's receipts are in one set in memory, for one draft of one composition of one project or of the Sample (`workspace/example-receipts.ts`); the workspace says which draft is shown, and anything else shown empties the set. An outline's are held beside the outline object, and only the outline's own edits carry them on. Nothing is written anywhere: no storage key, no field of a draft, a journey or a file.

## 10. Where the work departed from the plan

| | What, and why |
|---|---|
| Section 8, the sequence | The plan put the browser spec before the implementation. **The unit tests were written with the modules they test, and the browser spec after a first draft of the implementation.** The spec was then run against `main`'s artifact before the candidate's (section 11), and it found three faults in the draft (below). The claim made for "failing first" is therefore the narrower one: every test of the spec fails at `main` |
| RR-D8, the focus after a step is put back | The plan said the step's title. **It goes to the step's row.** A title is a text field: a Space pressed twice on Put back typed a space into the title it had just returned (found by R3) |
| RR-D6, the pressed place | Not in the plan: **a press on the receipt outside Put back leaves the focus on its words.** Without it, the browser gave the focus to the panel behind the list, and Tab no longer led to Put back (found by R1) |
| RR-D7, the measure | The plan said 36 px from the control pressed. The first draft measured with the receipt's top padding on every side and with rounded widths, and came to 35.9 px in places. It now takes the border and the padding of each side as drawn, and Put back's size rounded up |
| Section 5, the files | Three more: `workspace/example-receipts.ts` (new: the examples' set, whose draft it is, the two refusals and the note for a data field, apart from the editor so that they are tested without a page); `shell/project-chip.tsx` (five lines: another project was opened); `workspace/data-fields-panel.tsx` (CF-N1, which the plan expected in `library.tsx`) |
| RR-D4, "another project" | The Sample is not a project, and a draft there has receipts too. Opening a project empties them, as does anything else the workspace shows |
| RR-D9, the id in use | Reached only by a negative control: RR-D11 holds the id, so in the page nothing can take it (section 13) |

### Faults of this work, found and corrected before the pull request

| Found by | What | Corrected |
|---|---|---|
| Looking, before the spec | **The receipt left the pressed place**, in the examples' list at one width, bringing the next example's Remove under the press. Its cause was put down then to the rows above taking less room once an edit had taken away what the checks said. **That was not shown: no test reproduces it** (the rows keep their height), and the cause may have been the scroll anchoring of the last row of this table | It is held at the place with `put.ts`'s `bring`, as the words after a question are. The hold itself is tested in the outline: negative control a |
| R1, every size | A repeated press on the receipt moved the focus to the panel behind it | RR-D6 above |
| R3, the outline | Space typed into the restored step's title | RR-D8 above |
| R1 | Put back 35.9 px from the pressed control | RR-D7 above |
| **A sweep, at 360 × 640, after the suite had passed at five sizes and both versions** | **In the outline, the receipt left the pressed place, and five later taps reached the next step's field.** As the receipt took its height, the browser's scroll anchoring scrolled the list to keep what was under the receipt still; the receipt read that as the person scrolling and stopped holding its place. Nothing was removed or changed by those taps; a tap there could have changed a step's kind | While a receipt is held, anchoring is off for the panel that scrolls it, as CSA-1 turns it off for the page (`holdAnchor`, in `receipt.tsx`). **360 × 640 is now one of the suite's sizes**, and negative control j takes the correction out |

The first run of the spec against the first draft is kept: 32 of 59 failed, some for these faults and some for the mistakes below. So is the sweep that failed ([found/](confirmation-receipts-evidence/found/)). **Everything in sections 12 to 14 was run again on the build with the last correction**; section 17 says what was not.

### Mistakes in the new tests, corrected

- The outline's items were compared with the text of a picture that is drawn when there is time. They are compared by the screen's name and kind.
- A refusal was looked for by the end of its test id, which also matched the Examples editor's own "expect-refused" field.
- An approved version was asked for its Examples tab; it has none.
- **axe was asked for no finding in the outline at 320 px.** What its target-size rule finds there depends on how far the page is scrolled, with no receipt in it and at `main` too (RR-N2, section 18). The test asks that the list with a receipt has no finding the list without one lacks.
- Two arrays were compared by identity.
- Put back was pressed where a bar of the page lay over it after Tab had brought it into view. It is scrolled clear of the bar first, as a person would.
- A tab and a project were looked for by the wrong names.
- After Put back was pressed again and again, the focus was expected on the item only. The words said over Put back's place are CSA-1's, and a press on them takes the focus, as accepted there; either is accepted.
- **Two titles claimed more than the tests did**, found while writing this record: "the screen chosen for it is gone" never removed a screen, and "another project opened" looked at the outline only. Both now do what they say (R6 and R5, section 13).

## 11. Failing first

At `main`'s own experimental artifact, built here from `efa45d91` and served as files.

| Run | Result |
|---|---|
| The spec as first written, 59 tests | **59 failed.** 33 for "a receipt for …": there is none. 18 of the repeated-press kind: a second, third or sixth press removed two to five items (one sequence left a list of five with one). The key and late-press tests the same way |
| The spec as it ended, 65 tests | **65 failed.** 37 for "a receipt for …": there is none. 12 of the repeated-press kind: more than the one item went, or another control was reached. The rest are the keys, the late presses, rows of the contract and CF-N1's words |
| CF-N1's test | Fails: "the checks have run: it no longer says they need to", expected 0, found 1 |
| The unit tests | New modules: at `main` there is nothing for them to run against. They were written with the modules |

[failing-first/](confirmation-receipts-evidence/failing-first/).

## 12. The criteria

Chromium on Linux, the built experimental artifact, both A2UI versions. 65 tests of the new spec pass at each version; the counts below are what those tests and the sweeps did ([passing/](confirmation-receipts-evidence/passing/)).

| | Result | |
|---|---|---|
| **CSA-AC7** | **Met** | **Remove pressed 2, 3 and 6 times at one place** on the first, a middle and the last item of each list: 1,012 sequences, 3,724 presses over the suite's four runs and the seven sweeps, at gaps of 0 to 350 ms and holds of 0, 40 and 80 ms, by mouse, by tap and with a 16 px contact; the same with a second tap 1 and 3 seconds late. **Each took one item and put none back; the receipt covered the control pressed; no control was under the press; the page did not move sideways.** Every row of section 7's tables: section 13 |
| **CSA-AC6** | **Met** | **Put back pressed 2, 3 and 6 times**: 748 sequences, 2,752 presses. The item returned once; the later presses reached the words over its place or nothing, and removed, put back or changed nothing |
| **CSA-AC9** | **Met** | Aimed at, Remove and Put back act at once by mouse, tap, Enter and Space, through `applyEdit` and the outline's own `setPlan`, as before. Enter held on either acts once |
| **CSA-AC10** | **Met** in Chromium | The receipt's words are a status and take the focus; Put back is the next Tab stop, has its item in its name and the receipt's words as its description; a refusal is an alert. Put back is 44 px high or more to 900 px wide. axe: no finding in the examples' list; in the outline, none that the list without a receipt lacks (RR-N2). Nothing is wider than the page at 280, 320, 390, 768, 844 and 1440 px |
| **CSA-AC11** | **Met** | Section 16 |
| **CSA-AC13** | **Met** | Two examples removed and put back: **the draft is byte for byte what it was**; every key of the browser's storage is the same and holds the same but for the draft's checks and the journal, which any edit changes; nothing is put in session storage. The journey made from an outline holds what a journey held before and no key. No handler's eligibility, authority or record is changed: Remove and Put back are edits through the path that was there |

**The standard's rules, for a receipt**

| | |
|---|---|
| **S1** | CSA-AC7 and CSA-AC6 above |
| **S2** | Put back is the acting button of a receipt. Least distance from the control pressed, over every removal measured: **39 px** |
| **S3, S6** | The pressed place holds the receipt's words. After Put back, its place holds words, over the item that returned |
| **S4** | Removing moves the page by nothing sideways, and vertically only as `bring` holds the receipt at the place. Giving the focus does not scroll |
| **S8** | The focus goes to the receipt's words, then by Tab to Put back; after Put back, to the item. By key, the item is brought into view; by pointer, nothing is scrolled |
| **S9** | CSA-AC10 above |
| **S10** | No timer, no ignored press, no delay, no pointer followed. The first press acts |
| **S11** | The whole spec passes with motion reduced as well |
| **S12** | The two removals do not ask, under section 7 and nothing else. The last example cannot be removed |
| S5, S7 | Not applicable: a receipt is not a question |

**The owner's particular points**

| | |
|---|---|
| Pointer, touch and keyboard | Mouse at 1440 × 900 and wider; tap, with a contact 16 px across, at 320 × 568, 360 × 640, 390 × 844, 844 × 390 and 768 × 1024; Enter and Space twice and Enter held at 390 × 844 and 1440 × 900 |
| Both A2UI versions | The whole spec at each |
| Narrow and landscape | 280 to 1920 px wide; 844 × 390 and 640 × 320 lying down |
| Pinched | To 2, at 390 × 844, tapped wherever the control is in what is seen |
| Letter widths | Letters 0.6 and 1.2 px further apart; and the whole spec with CI-like fonts (DejaVu and Liberation only) |
| Motion | The whole spec as most people have it, and again reduced |
| A slower machine | The processor slowed four times, at 390 × 844 |
| Section 6's matrix | **Sampled, not crossed in full** (section 17) |

## 13. The recovery contract, row by row

"Page" is the browser spec against the built artifact; "unit" is the modules' own tests. Every row was driven in the page but the two marked.

| Section 7 | Result | Shown by |
|---|---|---|
| **What is kept**: an example's id, title, data, state, expected result and refusing rule | Whole, unchanged | Page R7: the draft's bytes are the same after two removals and returns. Page R4: every example of the sample is removed and returns equal, the one that should be refused by a rule among them; so do one with a title and one with a state. Unit: the kept copy is not the list's |
| **What is kept**: a step's title, sentence, purpose and screen, chosen, suggested or waiting | Whole, unchanged | Page R4 and R6: title, purpose, kind and the screen as suggested; R6: a chosen screen |
| **Where**: in memory, nothing new stored | Holds | Page R7: no new key, nothing in session storage; unit: the holder writes nothing |
| **Identity**: an example under its own id | Holds | Page R4 |
| **Identity**: a step's key in memory only | Holds | Page R5, R7: the created journey's steps hold `id`, `title`, `description`, `surfaceId` and nothing else |
| **How long**: the draft approved | Lapses | Page R5 |
| … discarded | Lapses; a new draft with the same number has none | Page R5 |
| … left for another version | Lapses | Page R5 |
| … left for another composition | Lapses | Page R5 |
| … the outline created | Lapses | Page R5, R7 |
| … the outline discarded, and the same one begun again | Lapses | Page R5, R7 |
| … the outline replaced | Lapses: an outline not made from this one by its own edits has none | **Unit and by construction only**: the page has no way to replace an open outline but to discard it and begin another, which is the row above |
| … another project opened | Lapses, the draft's and the outline's | Page R5, one test each. For the draft, the page passes by the row "left for another composition" as well: control i |
| … the page reloaded | Lapses | Page R5 |
| … **not** by looking away: another tab of the inspector; Compositions and back; a screen of the project and back | Stays | Page R5, R6 |
| **How many**: one for each, each on its own, in any order | Holds | Page R4: three neighbours and both ends removed, put back in six orders, for each list |
| **What it is not**: restores no check, approval or publication | Holds | Page R5: checks passed, an example removed and put back, **the checks are "not run", and Approve is not offered** |
| **Position**: after the nearest earlier item still there | Holds | Unit, 20 tests; page R4 |
| … else before the nearest later one | Holds | Unit; page R4 (the first item, its neighbours gone) |
| … else at the end | Holds | Unit; page R4 |
| **Since the removal: nothing** | The list is exactly as before | Page R1, every sequence |
| … another item **edited** | The edit is untouched | Page R4, both lists |
| … another item **removed** | Passed over; two neighbours return in their first order whichever is first | Page R4, both lists |
| … the list **reordered** | The new order stands; the item follows its nearest earlier neighbour | Page R4, the outline (examples cannot be reordered) |
| … an item **added** | It stays; **a new example is not given a held id** | Page R4: **Add example** and **Duplicate**, each with a receipt holding the id it would take |
| … **the id is in use all the same** | Refused, saying so; nothing overwritten or renamed; the receipt stays; with the other example gone it returns | **Unit; and in the page only against negative control d**, where the id is not held ([controls/](confirmation-receipts-evidence/controls/)) |
| … the example's **state removed** | Refused, naming the state; nothing changes; the receipt stays; with a state of that name again, it returns whole | Page R4 |
| … the state **renamed** | The same | **Unit only** |
| … a **data field** removed | Returns unchanged, with its value; the receipt says which value has no field | Page R4 |
| … the chosen **screen** gone | The receipt says so; the step returns and waits for a screen, as any step whose screen is gone; no other screen is put in its place | Page R6 |
| … the draft changed **in another tab** | The existing check refuses, in its own words; nothing is written; the receipt stays | Page R4 |
| **Whole or not at all** | Holds | Every refusal above leaves the draft's bytes as they were |
| **The receipt itself**: where the item stood; nothing pressable at the pressed place; announced; the focus; Put back the next Tab stop; after, the focus on the item, whose Remove is not under the press | Holds | Page R1, R2, R3, R6 |
| **The last example** cannot be removed; a receipt does not count as one | Holds | Page R4; unit |

## 14. Negative controls

Each is the candidate's source with one protection taken out, built as the experimental artifact, and the tests that claim the protection run against it ([controls/](confirmation-receipts-evidence/controls/); the change and the output of each are in its file).



**Six of the eight make their tests fail. Two do not, and what they were meant to show is not shown by a test in the page:**

- **f. No test tells a removal by its id, with the receipt made in the step of the press, from `main`'s way of removing with a receipt added once the edit is applied.** The control was run again against every repeated-press test of an example, the processor slowed four times among them: 11 of 11 pass. On this machine the edit is applied before the next press arrives, at every gap tried. That a press arriving sooner finds the example gone and does nothing is so **by construction only**.
- **i. `within`, which tells the examples' receipts that another project is opened, is not needed for the page to pass:** what the workspace shows changes when a project is opened, and that already empties the set. It is a second guard, shown by its unit test only.

**Control a was aimed twice.** Against the examples' list at three sizes, before the last correction, it failed none: there the list does not move under the receipt. It is now run in the outline at 360 × 640 and 390 × 844, where it fails. It takes out the hold and, with it, the turning-off of scroll anchoring; j takes out the latter alone.

Two more were written and not built: g and h put back the two faults the first run of the spec found (a press on the receipt left to the browser; the focus to a step's title), and that first run is kept as their evidence ([found/](confirmation-receipts-evidence/found/)).

## 15. CF-N1

**Corrected.** Its cause was read first: the data fields' editor says "The checks need to run again." after a field is added or removed, and nothing took the words away when the checks ran. The states' editor already clears its own words when a run starts, through a counter the workspace gives both (`CheckRun`). The data fields' editor now does the same: eleven lines in `data-fields-panel.tsx`.

**When the checks run, what they decide and when a check is current are not touched**: the change reads the counter and clears words. Its test fails at `main` and passes here; CSA-1's own tests of the data fields' questions pass unchanged.

## 16. The builds

Built from `442987ca`, whose application is `6c474312`'s, in the folder `main`'s were built in, with no uncommitted application file; every guard passes ([isolation/](confirmation-receipts-evidence/isolation/)). Compared with `main`'s:

| Artifact | What differs |
|---|---|
| **Default (production)** | **Nothing but build identifiers.** 27 of 30 files are byte-identical; the other three are `404.html`, `index.html` and `index.txt`. Its guard: 30 files, none of 138 markers of experimental code. No file of it holds a word of the receipts |
| Experimental | 46 of 58 files are byte-identical. What differs: the modules that hold the two lists (the Examples editor and the data fields' editor; the outline), the shell's module with the project chip, the confirmation's rules, and three new modules (`confirm/receipt.tsx`, `confirm/receipts.ts`, `workspace/example-receipts.ts`). Elsewhere only the minifier's names and webpack's numbers |
| Local-only | The same modules. Its guard: the local-only markers are in this artifact and not in the experimental one |
| The artifact the browser tests ran against | It was built from the working tree just before `6c474312` was committed. Against the commit's: 52 of 58 files byte-identical, the other six differ in build identifiers only |

**The comparison's first run said one difference was unexplained**, for the experimental and the local-only artifact: a new module it could not name. Read, it is `confirm/receipts.ts`, which holds no words to know it by; the tool was told how to know it, and run again. Both outputs are kept.

No workflow, deployment configuration, dependency, lockfile or performance threshold was changed ([what-changed.txt](confirmation-receipts-evidence/isolation/what-changed.txt)).

**Production, read by GET at 15:41Z, before the pull request:** deployment `e26020f2` serves `a09b9a5d` at 100%, as at the start. This branch's two pushes made the ordinary preview uploads `928d865c` and `7db3a7e2`; neither is deployed ([production/](confirmation-receipts-evidence/production/)).

## 17. Existing tests, and what was not measured

**Existing tests.** No existing test, limit, threshold, workflow or dependency was changed. `playwright.composer-experimental.config.ts` gained the new spec's name in its two lists, nothing else.

| Run locally, against the experimental artifact at A2UI 0.9.1 | Result |
|---|---|
| CSA-1's and CSA-2's own specs, unchanged: `composer-confirmations.spec.ts`, `composer-confirm-dialogs.spec.ts` | **273 of 273**, on the build before the last correction |
| The specs of what surrounds the two lists, unchanged: authoring, states, data fields, promotion, V6b, journeys, V6 close, inspector safety, interaction readiness, A6.3a R1, recovery | **431 of 431**, on the build before the last correction |
| After the last correction (one file, `receipt.tsx`, which only the two lists use): the existing specs that press one of the two Remove controls or use the outline, `composer-authoring.spec.ts` and `composer-v5-journeys.spec.ts` | **53 of 53** |
| The composer's unit suite | **2,502 of 2,502**, in 125 files. A first run had 2 failures, in two tests that list the app's folder: copies of `main`'s builds stood there for the failing-first runs. Run again without them |
| The type check, every package | Passes, after the last correction |

**Not run locally:** those specs at A2UI 1.0; the other experimental specs; the hosted, agent, local-runner and real-agent suites; CSA-2's connected dialogs, which this work does not touch. [regression/](confirmation-receipts-evidence/regression/).

**The complete browser suites, at both versions, with the performance tests and their thresholds, are CI's.**

**Not measured, or not in full**

- **Section 6's matrix is sampled.** Each sequence takes one count (2, 3 or 6), one gap and one hold, turned from one sequence to the next; of the 90 combinations of count, gap (ten, to 350 ms) and hold, the suite and the sweeps together made **90 for Remove and 89 for Put back by tap, and 67 for each by mouse**. Not every combination was made at every size, on every item or at both versions. The gaps of 1 and 3 seconds were made with two presses only, by tap, at one size.
- Keys: Enter and Space twice and Enter held, at two sizes. Not at each gap: a key repeats at the machine's own rate.
- Pinched to 2 only, at one size. Not pinched: Put back's repeated presses, and the keys.
- The processor slowed four times at one size, for Remove only.
- CI-like fonts are this container's DejaVu and Liberation, not CI's machine.
- The local-only artifact: **no test in the page shows an example's receipt there.** Its build, its guard and the comparison above stand for it: the modules are the same as the experimental artifact's. The spec was tried on it twice. Served as files without its runner, the outline's 31 tests pass and the 34 of an example cannot begin: the Sample there waits for its local authority. With its runner, the Sample is a connected workspace whose drafts are made another way, and the spec's setup does not reach one; that run was stopped by hand ([isolation/](confirmation-receipts-evidence/isolation/)). CI's local-runner suite does not hold this spec.
- Real phones and tablets, other browsers and screen readers: A8, as for CSA-1 and CSA-2.

**Limitations of what was made**

- **RR-L1** A person who scrolls or pans between two presses can bring another control to the place pressed (CC-RL-1, SD-RL-2, accepted). The receipt is held at its place only until the person scrolls.
- **RR-L2** Where the list cannot be scrolled far enough to keep the receipt at the pressed place (near its start or its end), space is made above or below the receipt, as for CSA-1's words after a question, and shows as an empty band. It closes when the person scrolls or goes on.
- **RR-L3** A receipt keeps the form it took when it was made (Put back beside or below). A window made much narrower afterwards can leave Put back nearer than 36 px to where the control was; nothing is under that place by then but the receipt's words.
- **RR-L4** Text in a receipt cannot be selected by dragging: a press there keeps the focus on its words.
- **RR-L5** After Put back, a press on the words over its place takes the focus from the item, as after any of CSA-1's answers.
- **RR-L6** The outline shown through the older Build page is not this component; a step removed there has no receipt.
- **RR-L8** While a receipt is held, the browser does not keep the list still for it: something that arrives late above the receipt, such as a picture of an earlier step that is drawn when there is time, moves the receipt and what is under the press. The same holds for CSA-1's questions on the page (CF-D13).
- **RR-L7** An example's receipt is gone as soon as anything else is shown in the workspace, a version looked at for a moment included. That is section 7's "left for another version".

## 18. New findings, for the owner

Neither was made by this work, and neither was corrected: both are outside what was authorized.

| | What | Where it stands |
|---|---|---|
| **RR-N1** | **An example's State field does not keep a choice.** In the Examples editor, choosing a state shows the choice for a moment and stores nothing: the edit is queued, and reads the field after the page has put the old value back. **At `main` too** ([found/](confirmation-receipts-evidence/found/)). "Should be refused, by the rule" was not tried and may be the same | Class 3A at most: nothing is lost, a choice is not taken. The test of "its state is gone" gives the example its state through the stored draft for that reason |
| **RR-N2** | **axe's target-size rule reports controls of the outline at 320 px at some scroll positions**: 12 kinds of finding over 78 positions at `main`, none at 390 px ([found/](confirmation-receipts-evidence/found/)). A control partly under the page's bar is measured by what shows | Not confirmed as a fault of the page: it may be the rule's reading of a control that is partly covered. A8's |

**SD-N3 and SD-N4 stay unconfirmed A8 observations.** Nothing here confirms or dismisses either.

## 19. State

| | |
|---|---|
| Scope | CSA-3 only: the two receipts, and CF-N1's words. No receipt for a project, a composition, a kept screen, a structure element, a data field, a discarded draft or a discarded outline |
| Not done, by instruction | No stored-format migration, authority mechanism, general Undo, runtime contract change, publication or execution capability. Nothing merged, deployed or activated. The reliability checkpoint is not begun. **CSA-4 stays deferred until after Pilot A** |
| Carried, unchanged | Every limitation accepted for CSA-1 and CSA-2 and every obligation of the reliability checkpoint, as CONFIRMATION-DIALOGS.md, section 18.5, has them; SD-RL-3 as Class 3B within its conditions; SD-N3, SD-N4 |
| Time | Began 12:50 UTC; the local work ended about 15:50 UTC: **about three hours of the four**, CI apart |
| Skill packs | gstack `61a22f75`, pstack `3f7f415a`, tstack `b4260d88`, read as text; what was applied is in [skills/revisions.md](confirmation-receipts-evidence/skills/revisions.md) |
| Next | One draft pull request and one CI run. **If CI fails, the result is kept and the work stops for a decision; it is not run again. If it passes, the work stops at independent acceptance** |

## 20. Accepted, integrated and closed

Sections 1 to 19 stand as written; where this section corrects them, it says so. Evidence: [confirmation-receipts-closure-evidence/](confirmation-receipts-closure-evidence/).

### 20.1 Acceptance

The owner accepted CSA-3 at `d4f62f6386a759093b003a84886cc2fd8b77cc40` on the independent review ([../recoverable-removals-review/REVIEW.md](../recoverable-removals-review/REVIEW.md), `bd09dd84`, **ACCEPT**), and authorized the merge of pull request 205, its verification and this closure. The review is preserved unedited at `d0a454e6`: its tree is the review branch's, 72 of 72 checksums.

| Finding | Now |
|---|---|
| **RA-1**: a receipt is not always drawn where its item returns | **Accepted within its documented conditions**: after removals mixed with additions, copies or moves. Presentation only; what is stored always followed section 7 |
| **RA-2**: a project's receipt survives the Sample opened and left at once | **Accepted within its documented conditions**: left before its workspace has loaded, under about 300 ms. It can only return into its own draft |
| **RA-3**: section 14 has lost its table | **Corrected here**: section 20.5 |
| **RA-4**: "changed in another tab" holds only where the existing check exists | **The reliability checkpoint**, with O-4: sections 20.4 and 20.6 |
| **RA-5**: a third preview upload | `9216af7c`, 15:45:50Z, made by the pull request's own build after section 16 was written. Not deployed |
| **RA-6**: a doubled Space on Put back scrolls the panel | A8, with the keyboard findings there |

### 20.2 CI

| | The pull request's | Main's |
|---|---|---|
| Run | **52132138020**, attempt 1, the only run at this head | **52168374643**, `push`, attempt 1 |
| Tested | Merge `4894dbd6`, tree `e1b4a940` | `e6f30935`, the same tree |
| Result | **Passed**, every job that runs on a pull request | **Passed, every job**, to 23:17:20Z. Nothing was rerun |
| Composer units; all units | 2,502; 4,681 | 2,502; 4,681 |
| Web; smoke; agent | 109, 4 skipped; 294; 91 | The same |
| Experimental, both A2UI versions | 2,263, 5 skipped | 2,263, 5 skipped |
| Local-only; local agent | 97; 10 | 97; 10 |
| Performance (limits 1.35 and 2.1; nothing recalibrated) | Strip 1.0417, Overview 1.6713 | Strip 1.0377, Overview 1.6661 |
| `production-hosted-ai-off` | Skipped: it runs on a push to `main` only | Passed |

The logs do not name the skipped tests, as CSA-2's closure records; their number is the same in both runs.

### 20.3 The merge, the artifacts and production

Before merging, the candidate, `main`, the tested tree and the required CI were as accepted, and no review comment stood.

| | |
|---|---|
| **Merge commit** | **`e6f30935deb5c6f1ae29f87bdfb0a55168fcc1dd`**, 2026-12-27T20:40:13Z, the call pinned to the accepted head |
| Parents | `efa45d91c8317f1caf9c13e8b0f6db7d4d33ed7e` and `d4f62f6386a759093b003a84886cc2fd8b77cc40` |
| **Tree** | `e1b4a940cc846e0c5ed9679e6e5cb4c2598096e7`, **the accepted head's** and the tested merge's |
| Default artifact, built at the merge | Against `main`'s before it: the build's own identifiers only. **It carries nothing of CSA-3** |
| Experimental and local-only | Against the accepted head's: the build's own identifiers only. Every guard passes |
| **Deployment** | The existing integration deployed the merge: deployment **`24bcf385`**, version **`1a5a2e0c`**, 100% since 20:42:21Z. Its settings are `a09b9a5d`'s. Nothing was deployed by hand |
| **Served** | 29 files: the 24 scripts, style sheets and fonts are byte-identical to before; the pages differ in the build id and render key. Clean of the 138 markers; no word of the receipts. The same 29, byte for byte, after main CI (23:18Z) |
| Hosted AI; authority | **Off**; **absent**, `/api/authority` 404 |

**Production's behavior does not change with CSA-3, and no connected execution is activated or authorized.**

### 20.4 The recovery contract, and what shows each row

Every row of section 7 is implemented. **The independent review did not repeat every one**, and did not run the candidate's own spec.

| Row | Shown by the review, in the page | Resting on the candidate's own tests |
|---|---|---|
| The whole item kept; in memory only; identity; how long; how many; no check, approval or publication restored | Yes | Also page tests |
| Position; nothing since; edited, removed, reordered or added since | Yes, at each of 720 random steps | Also page and unit tests |
| Its state renamed or removed | Yes, through the states' own editor | Also a page test |
| **A data field removed; a chosen screen gone** | **No** | **Page tests, passed in CI at both versions** |
| **Changed in another tab** | **Not the refusal.** Where no check exists, that this tab's copy is written (RA-4) | **A page test of the refusal, passed in CI** |
| **Its id in use** | **No**: it found no way to it through the page | **Unit tests**, which the review ran, and reading |
| Whole or not at all | Yes, in every probe it made | Also page tests |

**Qualification to the row "changed in another tab":** the refusal holds where the draft holds the block information that the existing check compares. Elsewhere, as for every edit before CSA-3, this tab's copy is written; an example added in a second tab under an id a receipt held here was replaced.

**Two protections that section 14 says no page test shows, the review showed in the page:** that Remove goes by the example's identity at the press (with the edit delayed by 1.5 s, one example went here and up to four at `main`), and that `within` makes a receipt lapse when another project is opened from the Projects page. The candidate's suite still has no test of either: section 20.6.

The review also showed an example's receipt in the local-only artifact, in a project's draft; repeated presses on an example were not done there.

### 20.5 Section 14's table

It was lost when the record was filled in. From [controls/table.md](confirmation-receipts-evidence/controls/table.md):

| | Taken out | Result |
|---|---|---|
| a | The receipt is not held where its item was pressed | 2 of 2 fail |
| b | Put back is not kept 36 px from the control pressed | 4 of 4 fail |
| c | Nothing is said over Put back's place once pressed | 6 of 6 fail |
| d | An id that a receipt holds does not count as taken | 1 of 1 fail |
| e | Receipts do not lapse | 3 of 3 fail |
| **f** | Remove acts as `main`'s does, by where the example was drawn | **None fails: 3 of 3 pass** |
| **i** | The examples' receipts are not told that another project is opened | **None fails: 1 of 1 pass** |
| j | The browser's scroll anchoring stays on | 1 of 1 fail |

### 20.6 What is carried

| | |
|---|---|
| **To the reliability checkpoint** | **RA-4**, with O-4 (concurrent saves) and the existing stale-write concerns. **Two page tests to add**: removal by identity at the press, with the edit delayed (the review's G1a and G1b), and the project guard `within`, by way of the Projects page (G2); both are in its [probes/rv-contract.spec.ts](../recoverable-removals-review/probes/rv-contract.spec.ts). All assigned before: the unexplained Q2 failure, CF-N3, that a failed CI run keeps no Playwright report, the six items, RO-1 to RO-4 |
| **Before Pilot A: a bounded readiness assessment** | **RR-N1**, inherited, and wider than section 18 has it: **neither an example's State field nor its "by the rule" field keeps a choice**. The assessment is of how State and the rule fields behave in authoring. It is not begun, and no correction is authorized |
| **To A8** | **RR-N2**; **SD-N3 and SD-N4, both still unconfirmed**; RA-6; RV-3 to RV-5, CF-N5, CFR-4, CFR-5, CF-RL-1, and everything assigned before: real devices, browsers, screen readers, browser zoom |
| To connected-execution readiness | The connected dialogs' unverified cases (CONFIRMATION-DIALOGS.md, section 18.5) |
| Limitations that stay | RA-1, RA-2; RR-L1 to RR-L8, RR-L2 as corrected in section 20.7; SD-RL-3 as Class 3B; all accepted for CSA-1 and CSA-2 |
| The inherited exception | `a6-2-evidence/main-ci-failure`, 27 of 28. Every other manifest verifies in full |

The review's evidence, like this record's, is emulated Chromium on Linux.

### 20.7 Found after the merge, not corrected

GitHub's automatic Copilot reviewer posted two comments at 20:52Z, after the acceptance, which did not consider them ([post-merge/](confirmation-receipts-closure-evidence/post-merge/)). No reply was posted.

| | |
|---|---|
| **RR-N3**, for the owner to place | **Confirmed, and it corrects RR-L2.** The space made above or below a receipt near the list's start or end **does not close when the person scrolls or goes on**. It stayed in every one of the 16 cases, of 48 tried, in which it was made: 72 px above, or 137 to 314 px below ([receipt-space.txt](confirmation-receipts-closure-evidence/post-merge/receipt-space.txt)). It is the receipt's own space, so it goes with the receipt. Presentation only: nothing stored or pressed is affected. Whether CSA-1's words after a question do the same was not measured. **Suggested priority: low, with RA-1** |
| On an evidence tool | That `what-changed.py` can take a changed number in the application for one of webpack's. **It affects no result of this closure**: asked again with nothing masked but the build's own identifiers, the four comparisons show no difference ([tools-checked.txt](confirmation-receipts-closure-evidence/isolation/tools-checked.txt)). Section 16's comparison of the experimental and local-only artifacts with `main`'s, whose content does differ, was not repeated that way; what changed there is the source's own difference, which the review read. The tool stays as it is |

### 20.8 Closed

**CSA-3 is merged and formally closed.** With it, CSA-0, PJS-1, CSA-1, CSA-2 and CSA-3 are closed, and **the mandatory pre-Pilot confirmation-safety implementation scope is complete** (CONFIRMATION-SAFETY.md, section 17). CSA-4 stays deferred until after Pilot A. The reliability and catalog readiness checkpoint, A7 and A8 have not begun, and each needs its own authorization. The records are documentation-only commits on the implementation branch after the merge, with no new pull request: `d0a454e6` the review, then the closure.
