# Consolidated Confirmation Safety Assessment

**Status: complete, stopped for product-owner review. Nothing is implemented.**

| | |
|---|---|
| Baseline | `main` at `2cbb1718e8a2eaead6282da9544ed6231d932cda`; closure records through `1f90bbaf` (that range changes files under `docs/` only) |
| Method | Source inspection of all three builds; the earlier reviews' probes re-run at a few sizes; new probes where the records said "not measured". All on local builds in a scratch copy, with disposable data |
| Not touched | Application code, tests, workflows, thresholds, production |
| Time | About 25 minutes of the three hours. The scope was finished; no part was cut for time |
| Browser | Chromium with emulated touch and emulated pinch. No Safari, screen reader or real device: A8 is unchanged and still mandatory |

## 1. Conclusions

1. **Use three shared patterns, not one universal dialog and not control-by-control layout fixes.** They are a question in place, a question in a dialog, and a receipt in place. All three sit on one small shared module (section 6).
2. **Take all of IS-RL-11, 12, 13, 16 and N-9 before Pilot A.** The records already make IS-RL-16 and IS-RL-11 mandatory. IS-RL-12, IS-RL-13 and N-9 have consequences as bad or worse, and the same components fix them.
3. **Pinched pages are a real fault, not only an unmeasured case (PDS-RL-7).** On a pinched page, two taps at one place removed a project, a draft and a kept screen, including at sizes the records list as clear. The confirmations already corrected (state, Withdraw, Restore, Playground) did not act at the places tried.
4. **Four further problems were not on the list you gave me** (section 4). Two of them need only an ordinary double press at 1440 × 900:
   - pressing Remove twice on an example removes two examples, with no Undo;
   - pressing "Remove step" twice also moves the next step.
5. **The most consequential item left in production is not a repeated press.** Preview's journey **delete** acts on one tap, with no question and no Undo.
6. IS-RL-14 (local-only) belongs before Pilot B. G-4 can stay as it is.

The work is four bounded groups. Groups 1 to 3 are recommended before Pilot A. Group 4 changes production and needs its own authorization.

## 2. Inventory of confirmation patterns

### Default build (production)

| Control | What happens | Way back |
|---|---|---|
| Project **Remove** | Question in place. "Remove it" is 36 px or more to the side; "Keep it" covers the pressed place. The page is put back on cancel. **This is the reference pattern** | None |
| Preview: journey **delete** | **Acts at once, one tap** | None |
| Remove a step in the journey editor or in the plan; remove an element in the surface editor | Acts at once, inside an unsaved editor | Leave without saving |
| Repository: remove and restore entries | Acts at once, recorded in a ledger | The opposite act |

Preview's journey delete is also reachable in the experimental and local-only builds, through Build's older pages.

### Experimental build, and local-only too

| Control | Kind | Button order | Escape | Way back |
|---|---|---|---|---|
| State **Remove…** | In place | Acting, safe | Closes it. On a phone it closes the inspector too | None |
| **Withdraw** / **Restore approval…** | In place; also opened from the version menu and the canvas | Acting, safe | **Does not close it** | The opposite act |
| Playground withdrawal | In place, 36 px apart | Safe, acting | **Does not close it** | Restore |
| Data field **Remove** | In place | Safe, acting | **Does not close it** | None |
| Build: **Remove step…**, kept screen **Remove…** | In place, replaces the control | Acting, safe | **Does not close it** | None |
| Structure element **Remove** | In place | Acting, safe | Closes it | **Undo** |
| Leave with drafts not kept | Under the bar | Safe, acting | Closes it | None |
| **Approve on this device…** | Centred dialog | Acting, safe | Closes it | Withdraw |
| **Discard draft…** | Centred dialog, separate code | Acting, safe | Closes it | None |
| **Remove project**; **Remove what was copied**; Remove from list | Centred dialog, separate code | Safe, acting | Closes it | A project: only an exported file |
| Example **Remove**; outline step **Remove** | **Acts at once** | – | – | None ("nothing to undo") |
| Draft **Discard**; **Discard the outline** | Acts at once | – | – | None; it can be asked for again |

### Local-only build

Six connected dialogs (send, approve, publish, stop, withdraw, restore) share a further separate dialog, acting button first. Withdraw is safe because its button is disabled until a reason is chosen.

**In total: four dialog implementations and eight in-place layouts, with two button orders and two Escape behaviours.**

## 3. Known findings, reconciled

Consequence classes are defined in section 5. "Re-run" means reproduced in this session.

| Finding | What happens | Class and recovery | Builds | Pilot A | Disposition |
|---|---|---|---|---|---|
| **IS-RL-16** | Two taps just outside the edge confirm: state Remove… with dependants, Withdraw, Restore. Upright phones, 280 to 375 px. **Re-run** at 320 × 568: all three acted | State: **class 1**, no Undo, dependent declarations rewritten. Others: class 2 | Exp., local | Direct | **Mandatory** (already recorded) |
| **IS-RL-11** | Approve in the Checks tab: a second press approves. **Re-run** at 320 × 568 and 390 × 844. Clear at 1440 × 900 | Class 2, Withdraw | Exp., local | Direct | **Mandatory** (already recorded) |
| **IS-RL-12** | Remove project, Remove what was copied, Discard draft. **Re-run**: project removed at 320 × 568 and 390 × 844. Remove what was copied was not re-run. **Wider when pinched**: CS-1 | **Class 1**. A project comes back only from an exported file | Exp., local | Direct | **Recommend mandatory** |
| **IS-RL-13** | Remove step…, kept screen Remove…. **Re-run**: both acted at 320 × 568. At 390 × 844 the button that removes the step met the pressed place, but no attempt acted | **Class 1**, no Undo | Exp., local | Direct | **Recommend mandatory** |
| **N-9** | Data field Remove, 4.4 px apart. **Re-run** at 320 × 568: two taps removed the field; the mouse did not | **Class 1**, no Undo | Exp., local | Direct | **Recommend mandatory** |
| **IS-RL-14** | Connected Approve, Stop and Publish. **Re-run** at 390 × 844: all three acted | Class 2, the opposite act | Local only | None: Pilot B | **Defer, before Pilot B**; convert with Group 2 |
| **PDS-RL-7** | Earlier corrections never measured on a pinched page. **Measured**: none acted at 5 places and 2 sizes each, but opening moved the view by up to 640 px of the screen. The confirmations not yet corrected did act | See CS-1 | Exp., local | Direct | **Carried by CS-1** and rule S4 |
| **PDS-RL-11** | Suites ran with reduced motion only | Coverage | All | Indirect | **Measured**: with motion on, no acting button moved after it appeared (12 confirmations, 2 sizes). Keep as a test requirement |
| **PDS-RL-5** | A further press after "Remove it" reaches the next card's Export or Open | Class 3 | Default | None | Defer: Group 4 |
| **PDS-RL-10**, **G-1**, **G-2** | With Rename open, a press just above Remove can reach Duplicate or Export | Class 3: a copy or a download | Default | None | Defer: Group 4 |
| **Sideways exception to PDS-AC15** | A page drawn sideways only is treated as not moved, so a cancel moves it 47 px vertically | Class 4 | Default | None | Defer: one condition, only if Group 4 opens the file |
| **G-4** | A deliberate scroll of 2 px or more is respected, so a later tap can reach another button | Class 5, the cost of PDS-D10 | Default | None | **Retain** |

F-7 (the acting button passes under the pressed place for 10 to 25 ms) and N-13 (placement logic no test holds) are resolved by the design in section 6. IS-RL-15, RO-1 to RO-4 and the other PDS and IS limitations are outside this assessment and unchanged.

## 4. New findings

### CS-1. A pinched page can put the acting button under the finger (class 1)

| Probe | Result |
|---|---|
| Two real taps at one place, 10 controls and sizes at 3 pinch scales | **12 of 30 acted**: project removed at 390 × 844, 844 × 390 and 768 × 1024; draft discarded at 390 × 844 and 768 × 1024; kept screen removed at 390 × 844 |
| The same in a natural order (pinch, open the menu, tap its item twice), acting click recorded and stopped | **23 of 129**: 5 of 54 for the project, 18 of 75 for the draft. Identical counts under full phone emulation |
| Every confirmation at 5 places and 2 sizes, pinched to 2 | 8 of 120 second taps landed on the acting button: project, draft and kept screen (4), and structure Remove (4), which has Undo |

There are two causes. Focus is given without `preventScroll`, so the browser moves what is seen, by up to 590 px of the screen sideways. And a centred dialog takes no account of the press or of the part of the page in view. State Remove…, Withdraw, Restore, the Playground's, Approve, Remove step… and the data field did not act at the places tried; that is a sample, not a proof.

### CS-2. Some removals never ask, and the next item takes the pressed place (class 1)

Example **Remove** and outline step **Remove**, pressed twice: **two items removed in 8 of 8 runs**, by mouse and by tap, at 390 × 844 and **1440 × 900**. After an example is removed, Undo says "nothing to undo". An ordinary double-click is enough.

### CS-3. Pressing the acting button twice can change something else (class 3; no Undo for the setting)

After "Remove step", the same press again changed the journey in 4 of 6 runs. At 390 × 844 it ticked a "Restore defaults" setting on the next step; at 1440 × 900 it moved the next step later. This is PDS-RL-5's fault in another place, but here it alters data.

### CS-4. Keyboard and assistive technology: safe, but people lose their place

- **No repeated key acted**: Enter twice, Space twice and Enter held, in 24 cases.
- Cancelling state Remove…, Withdraw or Restore by keyboard **drops focus to the page body**, at both sizes tried.
- Escape does not close the questions marked in section 2. For those in the inspector, on a phone it closes the whole inspector and leaves the question open behind it.
- The D1.1a review noted a related case: focus falls to the page body after a withdrawal is confirmed.

### CS-5. Preview's journey delete (production)

One tap deletes the journey for good. "edit" is 8 px away. A repeated tap deletes nothing more (2 sizes).

### Checked, no fault found

- Two questions can be open at once, but repeated taps on either safe button never reached the other's acting button (state and data field, 2 sizes).
- A title or sentence still being edited did not move Remove step… between press and release (4 cases).
- Pressing the safe button repeatedly never acted (24 cases).

## 5. Proposed confirmation-safety standard

### What the classes mean

| Class | Meaning | Rule |
|---|---|---|
| **1** | Unintended, and the product cannot bring it back | **Must be prevented** |
| **2** | Unintended change of an approval or publication, even if it can be reversed | **Must be prevented** |
| **3** | Unintended side effect with nothing lost: a copy, a download, something opened, an order changed | Fix when the file is open; may be accepted by record |
| **4** | Movement or appearance only | Fix if trivial |
| **5** | Retained consequence of a decision | Keep, recorded |

Losing keyboard focus is an accessibility defect. It is not class 4.

### The rules

| | Rule |
|---|---|
| **S1 One act, one intention** | Pressing, tapping or keying again at the same place, any number of times and at any interval, never performs the act |
| **S2 Clearance** | From its first painted frame, the acting button is **36 px or more** (in the page's own pixels) from the pressed control, **or outside what is seen**. Sideways clearance is preferred, because a vertical scroll cannot close it |
| **S3 What takes the pressed place** | The safe choice, plain words, or nothing. Never another control that changes, sends, opens or removes something |
| **S4 Stillness** | Opening never moves the view sideways, and moves it vertically only by the least that shows the question. Focus is always given with `preventScroll`. "Seen" means the visual viewport |
| **S5 Cancelling** | Puts the page back where it was pressed, unless the person has moved it (in either direction), and returns focus to the control |
| **S6 After acting** | The pressed place holds a receipt or nothing that changes data |
| **S7 One question at a time** | Opening a second question cancels the first. The pressed place is measured when the press begins, so a field that saves on leaving cannot shift it |
| **S8 Keyboard** | Focus starts on the safe choice. Escape cancels the question and nothing around it. After acting, focus goes to a named place |
| **S9 Assistive technology** | The question has a role, a name and its consequence as a description. The button names the act. Targets are at least 44 px high on narrow screens |
| **S10 No tricks** | No timers, ignored presses or pointer tracking (already accepted) |
| **S11 Motion** | Nothing in or around an open question moves, with motion on or reduced |
| **S12 Not asking** | A removal may skip the question only if it can be undone where it happened |

S2 can always be met. If no clear place is in view, the acting button waits outside it, and reaching it takes a deliberate scroll.

## 6. Recommended architecture

**One shared module, three patterns**, in a new `apps/composer/experimental/confirm/`:

| Part | Used for | Notes |
|---|---|---|
| **Shared module** | All three | Pressed box taken at `pointerdown`; what is seen, from the visual viewport; one placement function, unit-tested; vertical-only bring-into-view; put-back; leave rule judged by where the press lands (Safari) |
| **Question in place** | State, Withdraw, Restore, data field, step, kept screen | The accepted Projects layout: safe choice over the pressed control and 36 px beyond, acting choice in the other column |
| **Question in a dialog** | Approve, Discard, Remove project, Remove copied, and the connected six | One component and one button order. It places its buttons clear of the press before the first paint |
| **Receipt in place** | Examples, outline steps, and after acting | "Removed. Put back" where the item was, with nothing pressable at the pressed place |

**Why this also simplifies the code.** Today's placement helper re-places the row over six frames, because focus scrolls the panel after it opens. With focus that does not scroll, one placement before the first paint is enough. That removes F-7's cause and leaves one function to test, which answers N-13.

| Alternative | Why not |
|---|---|
| Adjust each layout separately | Cheapest for IS-RL-16 alone (three CSS rules). But it leaves twelve layouts to prove one by one, and cannot fix pinched dialogs |
| One universal dialog | Moves accepted in-place questions away from what they describe, and centred dialogs are the weaker pattern |
| Require a reason or typed name | It works (connected Withdraw), but adds a step to every approval. Keep in reserve for project removal |
| Delays or ignored presses | Already excluded by decision |

The production page stays on its own code. It can adopt the module later, so Groups 1 to 3 leave the default artifact byte-for-byte unchanged.

## 7. Mandatory before Pilot A, and deferred

| Before Pilot A | Deferred |
|---|---|
| IS-RL-16, state Remove… first *(already mandatory)* | IS-RL-14: before Pilot B (conversion offered in Group 2) |
| IS-RL-11 *(already mandatory)* | CS-5, PDS-RL-5, G-1, G-2, sideways exception: Group 4, production |
| IS-RL-12, IS-RL-13, N-9 *(recommended)* | Structure Remove and the Playground's withdrawal: move to the shared pattern when next opened (Undo; already 36 px clear) |
| CS-1, as an acceptance criterion on all of the above | "Leave without it": read, not probed. Add to Group 1's tests, change only if it fails |
| CS-2 *(recommended)* | Draft Discard and Discard the outline: unkept work that can be asked for again |
| CS-3 and CS-4 on the controls being changed *(recommended)* | G-4: retained |

## 8. Implementation manifest

Effort is my own working time to a reviewable stop. The basis is Project Deletion Safety, one control: 3 h 10 min from its plan to that stop, then 4 h 30 min for one round of review revisions. Main CI took 1 h 45 min. **Allow about the same again per group for independent review and revisions.**

| | Group 1: questions in place | Group 2: dialogs | Group 3: removals that never ask | Group 4: production |
|---|---|---|---|---|
| **Closes** | IS-RL-16, IS-RL-13, N-9, F-7, N-13; CS-1, CS-3, CS-4 for these | IS-RL-11, IS-RL-12; CS-1 for these; IS-RL-14 as the last commit | CS-2 | CS-5, then PDS-RL-5, G-1, G-2, sideways exception |
| **Files** | New `confirm/`; `state-editor`, `library` (approval section), `data-fields-panel`, `journeys/inspector`, their CSS; `confirm-place` replaced | `confirm/` dialog; `library` (Approve, Discard), `projects-home`, `connected/panel` | `confirm/` receipt; `editors`, `journeys/outline` | `preview-view`, `projects-view` |
| **Builds changed** | Exp., local | Exp., local | Exp., local | **All, production included** |
| **Depends on** | – | Group 1's module | Group 1's module | Own authorization; none of the others |
| **Effort** | 3.5 to 5 h | 3 to 4.5 h | 1.5 to 2.5 h | 2 to 3.5 h |
| **Main risk** | `sticky-clearance.ts` also scrolls the panel when focus arrives; the two must agree | Tall dialogs in 320 to 390 px of height | Position and numbering after "Put back" | Production; PDS-AC1 to AC15 must hold again |

**Order:** Group 1 (state Remove… as its first commit), then 2, then 3, one pull request each. Group 4 can run at any time. **Not in scope:** what an approval means, any stored format, the authority, thresholds, workflows, activation, A7, A8.

### Acceptance criteria

| | Criterion | Groups |
|---|---|---|
| **CSA-1** | Two, three and six presses at one place, by mouse and tap, from 6 px inside to 15 px outside each edge, 60 to 3,000 ms apart: no act, stored data unchanged | 1, 2, 4 |
| **CSA-2** | The same with the page pinched to 1.5, 2 and 3, with the control at the left, middle and right and near the top and bottom of what is seen | 1, 2, 4 |
| **CSA-3** | From the first painted frame, the acting button is 36 px clear or out of view, with motion on and reduced | 1, 2 |
| **CSA-4** | Opening never moves the view sideways. Cancelling restores the place unless the person moved it, sideways included | 1, 2, 4 |
| **CSA-5** | Enter twice, Space twice and Enter held never act. Escape cancels only the question. Focus returns to the control, never to the page body | 1, 2 |
| **CSA-6** | A repeated press on the acting button changes nothing further | 1, 2, 3; 4 for PDS-RL-5 |
| **CSA-7** | Example and outline Remove, pressed twice, remove one item. "Put back" restores its content and position | 3 |
| **CSA-8** | With another editor or question open at the first press, CSA-1 still holds | 1, 2, 4 |
| **CSA-9** | Control: aimed at, the acting button acts at once by mouse, tap, Enter and Space. What is recorded is unchanged | All |
| **CSA-10** | Role, name and description as in S9; axe clean; nothing overflows from 280 px | All |
| **CSA-11** | Groups 1 to 3: the default artifact is byte-for-byte unchanged | 1, 2, 3 |
| **CSA-12** | Journey delete asks in place and meets CSA-1 to CSA-6 | 4 |

## 9. Verification plan

1. **Failing first.** Each new test is run against `2cbb171` and must fail there for the stated reason. This session's probes already show those failures.
2. **Unit tests** for the placement function, including "nowhere clear, so out of view".
3. **Browser tests in CI**, one shared spec driven by a table of controls: 320 × 568, 390 × 844, 844 × 390, 768 × 1024 and 1440 × 900, one pinched size, one run with motion on, both A2UI versions.
4. **Wide sweep as evidence, not in CI**: 280 to 1920 px, three pinch scales, all edges.
5. **Removal checks**: take away each protection (clearance, `preventScroll`, put-back, first-frame placement, Escape scope) and show that a test fails.
6. **Regression**: the existing inspector-safety and project-deletion suites unchanged and passing; artifact comparison for CSA-11; thresholds untouched.
7. **Independent review** per group, then your acceptance.
8. **A8 additions**: a real two-finger pinch on iOS and Android, Safari's own tap adjustment, and VoiceOver and TalkBack on each of the three patterns.

## 10. Decisions for the product owner

| | Decision | Recommendation |
|---|---|---|
| **OD-1** | Do IS-RL-12, IS-RL-13 and N-9 join the mandatory set, with CS-1 to CS-4? | **Yes.** They cause the least recoverable losses, and Groups 1 and 2 build what they need anyway |
| **OD-2** | Is the standard in section 5 adopted, with 36 px, or out of view, as the one clearance rule? | **Yes** |
| **OD-3** | Examples and outline steps: a receipt with "Put back", or a question? | **Receipt.** They are small, frequent acts, and it adds the Undo they lack |
| **OD-4** | Production journey delete: authorize Group 4 now, later, or retain? | **Authorize separately, with journey delete first.** Take PDS-RL-5, G-1, G-2 and the sideways exception while those files are open |
| **OD-5** | IS-RL-14: convert with Group 2 or before Pilot B? | **With Group 2**, as its last commit. Otherwise a second dialog implementation remains |
| **OD-6** | Is Pilot A limited to desktop sizes? | **Do not narrow the scope on that basis.** At 1440 × 900, unpinched, no question acted on a repeated press, here or in the records. CS-2 and CS-3 did occur there |

## 11. Limits of this assessment

- **A sample, not a sweep.** Most new probes used two sizes; CS-1 used three to five. "No fault found" means not at the places tried.
- **Pinch was set by the browser's emulation**, not by two fingers. The independent review of Project Deletion Safety used two-finger touch events.
- **Not run here:** Remove what was copied; "Leave without it"; the connected dialogs at other sizes or pinched; anything at A2UI 1.0. For those the existing records or the source stand.
- The Chromium used is the environment's own, newer than the project's pinned version.
- G-1, G-2, G-4, PDS-RL-5 and the sideways exception are taken from the closure records and the source. Their code is unchanged since they were measured.
- No fix was prototyped, so effort and the claim that S2 can always be met rest on reasoning, not on a build.
