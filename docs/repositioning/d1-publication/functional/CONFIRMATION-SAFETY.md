# Confirmation Safety

**CSA-0: the assessment accepted, its decisions, the amended standard and the plan. Of it, PJS-1 alone is implemented, in production and closed; what the owner decided then is in section 14. CSA-1, CSA-2 and CSA-3 are implemented, merged and closed too (sections 15 to 17): the mandatory pre-Pilot implementation scope is complete. No other implementation is authorized.**

| | |
|---|---|
| Code baseline | `main` at `2cbb1718e8a2eaead6282da9544ed6231d932cda` (#201) |
| Closure records | through `1f90bbaff1d04f1a684368eb75cc1343259c5f29`, documentation only; this branch is fast-forwarded to it |
| The assessment | [../confirmation-safety-assessment/CONFIRMATION-SAFETY-ASSESSMENT.md](../confirmation-safety-assessment/CONFIRMATION-SAFETY-ASSESSMENT.md), with its raw evidence, **preserved unedited** |
| This record's evidence | [confirmation-safety-evidence/](confirmation-safety-evidence/) |
| Branch | `claude/happy-cori-3s891s` |

**Where this record and the assessment differ, this record governs.** Section 2 lists every difference.

## 1. The owner's decisions

| | Decision |
|---|---|
| Direction | **Accepted**: one shared module with three patterns (question in place, question in a dialog, receipt in place), subject to the amendments below |
| **OD-1** | IS-RL-12, IS-RL-13, N-9 and CS-1 to CS-4 join IS-RL-16 and IS-RL-11 in the **mandatory pre-Pilot scope** |
| **OD-2** | The standard is adopted **as amended** (sections 3 to 7) |
| **OD-3** | Examples and outline steps get a **receipt with Put back** |
| **OD-4** | Production corrections need their own authorization. Journey deletion is split off as **PJS-1**, first; the other production findings are not bundled into it |
| **OD-5** | IS-RL-14 is converted **at the end of CSA-2**, with authority and execution unchanged |
| **OD-6** | The scope is **not narrowed to desktop** |
| G-4 | Remains an **accepted limitation** |
| Everything else | Reliability, performance and A8 obligations are unchanged |

## 2. The assessment, corrected by addition

| Where in the assessment | What governs instead |
|---|---|
| Sections 3 and 7, IS-RL-14: "Defer, before Pilot B; convert with Group 2" | **It is in scope, at the end of CSA-2.** It stays outside Pilot A's connected-execution scope: converting its dialogs gives Pilot A no connected execution |
| Section 3, F-7 and N-13 "are resolved by the design"; section 8, Group 1 "Closes" them; section 6, focus without scrolling "removes F-7's cause" | **Both are open**, like every finding here, until implemented and independently verified. The claim about F-7 was also too strong: INSPECTOR-SAFETY.md, section 47, records that the row is already placed before its first paint and that the page still moves under it while the panel opens. CSA-1 has to establish the cause first |
| Rule S1 "at any interval", but criterion CSA-1 "60 to 3,000 ms" | S1 stays as the requirement. The criterion now starts at **no gap at all** (section 6) |
| Rule S2 "can always be met" | Reasoning, not a result. 36 px is a minimum for placement, not a guarantee (section 5) |
| Rule S2 "from its first painted frame" | **From the moment the question is in the document**, painted or not |
| Section 5, one Class 3 | Split into 3A and 3B (section 3) |
| Section 7, structure Remove deferred because it has Undo | **It moves into CSA-1.** CS-1 includes it (4 of its 8 hits at ×2), and removing an element is Class 3A |
| Section 7, the Playground's withdrawal deferred | Its layout stays. **Its Escape moves into CSA-1**, because CS-4 is now mandatory |
| Section 7, Discard the outline "can be asked for again" | Only an outline like it. What the designer typed into it is lost. It has no increment (section 12) |
| Section 4, "New findings" | INSPECTOR-SAFETY.md, section 36, already listed an example's Remove and the default build's journey delete as acting at once, and set them aside. **New** are the second item lost to a double press, and that Undo does not bring an example back |
| Section 3, PDS-RL-7: the view moved "by up to 640 px" | That is vertical. Sideways, the four corrected confirmations moved it 0 px; the uncorrected ones up to 590 px |
| **Left out of section 4** | On a pinched page at 390 × 844, further taps reached other controls. After state Remove… near the bottom, the next tap pressed **the sheet's primary button**, in 1 of 5 sequences; the probe did not record which step it offered. After a project's "Keep it", later taps opened the project (2 of 5) or pressed Import (1 of 5). No removal and no approval followed. Class 3B as measured |
| Criteria named CSA-1 to CSA-12 | Renamed **CSA-AC1** and on, because CSA-1 to CSA-4 are now increments |

Every figure in the assessment was recounted from its raw observations ([verification/recount.txt](confirmation-safety-evidence/verification/recount.txt)). Apart from the rows above, they agree.

## 3. Consequence classes, and every finding

| Class | Meaning | Rule |
|---|---|---|
| **1** | Unintended loss the product cannot bring back | **Prevent** |
| **2** | Unintended change of an approval or a publication, even if reversible | **Prevent** |
| **3A** | Unintended change to authored data, its order or its settings, even if it can be undone | **Prevent, for controls in scope** |
| **3B** | Unintended navigation, download, or a duplicate that can be removed | May be retained, **only with the owner's explicit acceptance** |
| **4** | Movement or appearance only | Fix if trivial |
| **5** | The accepted cost of a decision | Retain, recorded |

A lost focus is an accessibility defect, not Class 4.

**Every finding below is open** unless it says accepted.

| Finding | Class | Increment |
|---|---|---|
| **IS-RL-16** | State Remove…: 1. Withdraw, Restore: 2 | CSA-1, state Remove… first |
| **IS-RL-13** | 1 | CSA-1 |
| **N-9** | 1 | CSA-1 |
| **CS-3**, the press after "Remove step" | **3A**: it changed the next step's setting or the order of the steps. The setting has no Undo | CSA-1 |
| **CS-1**, pinched pages | Kept screen: 1. Structure Remove: **3A**. Project, draft: 1 | CSA-1 for the first two; CSA-2 for the dialogs |
| **CS-4**, focus and Escape | Accessibility | CSA-1, the Playground's Escape included |
| **F-7** | 2 | CSA-1 |
| **N-13**, untested placement logic; **PDS-RL-11**, motion | Coverage | CSA-1, CSA-2 |
| **PDS-RL-7**, never measured pinched | Measured in part; carried by CS-1 | CSA-1, CSA-2 |
| **IS-RL-11** | 2 | CSA-2 |
| **IS-RL-12** | 1 | CSA-2 |
| **IS-RL-14** | 2 | CSA-2, last |
| **CS-2** | 1 | CSA-3 |
| **CS-5**, journey delete in production | 1 | **PJS-1** |
| **PDS-RL-5**, **PDS-RL-10**, **G-1**, **G-2** | **3B**: Export, Open, Duplicate | CSA-4 |
| **Sideways exception to PDS-AC15** | 4 | CSA-4 |
| The press after a kept screen or a data field is removed (opens an example, or "Add a data field"); the taps after "Keep it" (section 2); **N-10** | **3B** | Corrected where CSA-1 or CSA-2 changes that place; what is left goes to the owner at acceptance |
| **G-4** | 5 | **Accepted limitation** |
| PDS-RL-6, PDS-RL-8, PDS-RL-9, N-14 | 4 | None: as recorded |
| N-15, a page shown smaller than 0.9 | Unverified | A8 |

## 4. The standard

| | Rule |
|---|---|
| **S1 One act, one intention** | **The governing requirement.** Repeating a press, tap or key at the place first pressed, any number of times and at any interval, never causes a consequential act (Class 1, 2 or 3A) |
| **S2 Clearance** | The acting button is at least **36 CSS px** from the pressed control, or outside what is seen (section 5), from the moment it is in the document. **Meeting S2 does not show that S1 is met** |
| **S3 The pressed place** | The safe choice, plain words, or nothing. Never another control that changes, sends or removes |
| **S4 Stillness** | Opening never moves the view sideways, and vertically only by the least that shows the question. Giving focus does not scroll. "Seen" means the visual viewport |
| **S5 Cancelling** | The page returns to where it was, unless the person moved it, in either direction. Focus returns to the control |
| **S6 After acting** | The pressed place holds a receipt, or nothing that changes authored data |
| **S7 One question at a time** | A second question cancels the first. The pressed place is measured when the press begins |
| **S8 Keyboard** | Focus starts on the safe choice. Escape cancels the question and nothing around it. After acting, focus goes to a named place |
| **S9 Assistive technology** | The question has a role, a name and its consequence as its description. The button names the act. Targets are at least 44 px high on narrow screens |
| **S10 No tricks** | No timer, ignored press, artificial delay or pointer tracking |
| **S11 Motion** | Nothing in or around an open question moves, with motion on or reduced |
| **S12 Not asking** | A removal may skip the question only under the recovery contract (section 7) |

## 5. Clearance, and an acting button outside what is seen

**36 CSS px is where placement starts, not what proves it safe.** It comes from Chromium moving a tap by up to 16 px, twice. Another browser may move it further, and a page shown smaller reduces it (N-15). Each increment shows S1 by pressing for real, across zoom, a moved visual viewport, touch adjustment and both motion settings. **Nothing is claimed for a real device or another browser before A8.**

**The order in which places are tried:** clear and in view; clear with the buttons exchanged or moved; only then outside what is seen. On a page pinched to 3, a 390 px phone shows 130 CSS px, so this last case will not be rare.

When the acting button is outside what is seen:

| For | It must be |
|---|---|
| **Everyone** | In the document, enabled and exposed: never hidden, inert or marked unavailable. The part of the question in view **says in words where it is**, for example "Remove is below". Those words are not a link: a shortcut there would be one more thing to press by repetition |
| **Pointer** | Reachable by one ordinary scroll or pan, in the direction the words give. Nothing traps the page. Pressed, it acts at once |
| **Keyboard** | One Tab stop from the safe choice. Moving to it by key brings it into view; only focus given by the page itself is kept from scrolling |
| **Assistive technology** | Next to the safe choice in reading order, named for the act. Activating it acts at once, whether or not it is in view: **its visibility is never a condition for acting**, which would be an ignored press |

After a deliberate scroll the acting button can come to the place first pressed. That is the known limit of INSPECTOR-SAFETY.md, section 47, and is retained like G-4: the person moved the page between the two presses.

## 6. Rapid interactions

### What was measured

| Between presses | On | Result |
|---|---|---|
| **Nothing**, by tap | The version menu's Withdraw and Restore, upright phones | **Acted**: 8 of 12 runs (INSPECTOR-SAFETY.md, section 47); 6 of 24 (its second review, 7.2). This is F-7 |
| **Nothing**, by mouse | The same | Acted **once in 463**; 0 of 24 when run alone |
| A mouse press released at once, within about 25 ms | The same | Landed in 61 of 216, and acted in 6 of 6 sent for real |
| The same, held 40 or 80 ms | The same | 0 of 432 |
| 60 ms or more | The same | 0 of 462 |
| The same, processor slowed | The same | Four times: 4 of 21 acted. Six times: none landed. **Not reconciled** |
| 0 to 3,000 ms | Production's project Remove, corrected | 0 of 459 removed (PROJECT-DELETION-SAFETY.md, section 11) |
| A key held, 33 ms repeats | 12 confirmations, 2 sizes | None acted |
| 60, 150 and 1,000 ms; 500 ms for IS-RL-16; 100 ms for IS-RL-14 | The assessment's re-runs, unpinched | As in the assessment |
| 160 to 450 ms | Every other probe of the assessment, **all the pinched ones included** | As in the assessment |

**Not measured below 60 ms:** any pinched page; the dialogs; step, kept screen, data field and structure; examples; outline steps; the journey delete. "Did not act" in the assessment does not speak for those intervals.

### What the design must do, without a timer

1. **A question is complete in the step that adds it**: placed, its panel open, its focus given. No press can then meet it half placed. If CSA-1 finds that this needs a wait, it stops for a decision.
2. **An act names its item, not its position.** Today an example's Remove takes a position from what was drawn and applies it to the newest draft, and an outline step's removes by position [source]. A second press before the list is redrawn would remove the next item, receipt or not.
3. **A question is answered once.** The first press on the acting button closes it in the same step, so a second finds no question. That is not an ignored press: nothing is left to press.

### What each increment tests

Gaps of **0, 10, 20, 30, 40**, 60, 90, 150, 250, 350, 1,000 and 3,000 ms; presses held 0, 40 and 80 ms; two, three and six presses; mouse, tap and a 16 px contact; the processor at normal speed and slowed four times. Each result is reported with its count. An interval that was not run is listed as not verified.

## 7. The recovery contract

For **an example in a draft** and **a step in an outline**, and nothing else.

| | |
|---|---|
| **What is kept** | The whole item as it was. An example: id, title, data, state, expected result and the rule that refuses it. An outline step: title, sentence, purpose, and its screen as chosen, suggested or left waiting |
| **Where** | In memory, for this page. **Nothing new is stored**, and no file or stored format changes |
| **Identity** | An example returns under its own id. An outline step has no id today; it gets a key in memory only, which never reaches the created journey or a file |
| **How long** | Until the draft is approved, discarded or left for another version or composition; the outline is created, discarded or replaced; another project is opened; or the page is reloaded. Then it lapses |
| **How many** | One receipt for each removed item, each put back on its own, in any order |
| **What it is not** | Not a history, not redo, and not part of the element Undo, which already leaves examples alone (`undo-history.ts`). It restores no check, approval or publication: putting back is an ordinary edit, so checks need to run again |

### Position

The item returns **directly after the nearest item that came before it and is still there**. If none is, directly before the nearest that came after it. If none is, at the end. No other item is moved. With no change since, that is exactly its old place.

### If something changed in between

| Since the removal | Putting back |
|---|---|
| Nothing | The list is exactly as before |
| Another item was **edited** | The edit is untouched |
| Another item was **removed** | The position rule passes over it. Two neighbours return in their first order, whichever is put back first |
| The list was **reordered** | The new order stands; the item follows its nearest earlier neighbour, wherever that now is |
| An item was **added** | It stays. An id held by a receipt counts as taken, so a new example cannot be given it |
| The id is in use all the same | **Refused, saying so.** Nothing is overwritten or renamed. The loader accepts two examples with one id today [checked], so the receipt has to look first |
| The example's **state** was removed or renamed | **Refused, naming the state**: the loader already refuses an unknown state [checked]. Nothing changes and the receipt stays |
| A **data field** it gives a value for was removed | It returns unchanged: the loader accepts it [checked]. The receipt says which value no longer has a field, and the checks judge it like any other example |
| The **screen** chosen for an outline step is gone | It returns with its choice, and the receipt says the screen is gone. It is then treated like any step in that position |
| The draft was changed **in another tab** | The existing check for a stale draft refuses, and says so |

**Whole or not at all:** putting back never returns part of an item, adapts it silently, or changes another item. Whether an edit is refused stays the existing handler's decision; the receipt puts its reason in plain words.

[checked]: run against the baseline's own loader ([verification/loader-check.txt](confirmation-safety-evidence/verification/loader-check.txt)).

### The receipt itself

It stands where the item stood: "Removed “…”", with **Put back**. Nothing pressable is at the pressed place, so repeating the press neither removes a second item nor puts the first back. It is announced, and focus goes to its words, with Put back the next Tab stop. After putting back, focus goes to the item, whose Remove is not under the place just pressed. The last example still cannot be removed; a receipt does not count as one.

## 8. Boundaries

**The shared module owns presentation and interaction only**: where a question stands, what is focused, how it closes, what the receipt shows. **The existing handlers keep** approval eligibility, authority, persistence, publication and execution. The module calls the handler that is called today, with the same arguments, and shows its answer.

**Not authorized:** a new authority mechanism, a stored-format migration, a runtime contract change, an execution capability, a general undo.

## 9. The implementation manifest, revised

| | **PJS-1** | **CSA-1** | **CSA-2** | **CSA-3** | **CSA-4** |
|---|---|---|---|---|---|
| What | Production journey deletion | Shared module, questions in place | Shared dialog | Recoverable removals | Remaining production findings |
| Addresses | CS-5 | IS-RL-16, IS-RL-13, N-9, F-7, N-13; CS-1, CS-3, CS-4 for these; structure Remove; the Playground's Escape | IS-RL-11, IS-RL-12, CS-1 for these; IS-RL-14 last | CS-2 | PDS-RL-5, PDS-RL-10, G-1, G-2, the sideways exception |
| Files | `preview-view.tsx` | New `experimental/confirm/`; `state-editor`, `library` (approval), `data-fields-panel`, `template-tools`, `journeys/inspector`, `playground` (Escape only), their CSS; `confirm-place` replaced | `confirm/`; `library` (Approve, Discard), `projects-home`; then `connected/panel` | `confirm/`; `editors`, `journeys/outline` | `projects-view.tsx` |
| Builds changed | **All three** | Experimental, local-only | Experimental, local-only | Experimental, local-only | **Default, production** |
| Depends on | Nothing | Nothing | CSA-1 | CSA-1 | Nothing |
| Effort | 2 to 3 h | 4.5 to 6 h | 3 to 4.5 h | 2.5 to 4 h | 1 to 2 h |
| Main risk | Production; no existing test names it | F-7's cause; `sticky-clearance.ts` also scrolls on focus | Tall dialogs in 320 to 390 px of height | Position and refusals after other changes | PDS-AC1 to PDS-AC15 must hold again |
| Authorization | **Separate** | Needed | Needed | Needed | **Separate** |

In the order the owner set: CSA-0, PJS-1, CSA-1, CSA-2, CSA-3, CSA-4, one pull request each. CSA-1 to CSA-3 come before Pilot A.

Effort is Claude's working time to a reviewable stop, by reasoning from Project Deletion Safety (3 h 10 min, then 4 h 30 min for its revisions). Allow about the same again for each independent review and its revisions, and 1 h 45 min for each CI run. CSA-1 and CSA-3 are larger than the assessment said, because of the amendments.

### Acceptance criteria

| | Criterion | Increments |
|---|---|---|
| **CSA-AC1** | Repeated presses as in section 6, from 6 px inside to 15 px outside each edge: no act, and stored data unchanged | PJS-1, 1, 2, 4 |
| **CSA-AC2** | The same on a page pinched to 1.5, 2 and 3, the control at the left, middle and right and near the top and bottom of what is seen, and with the view moved before the first press | PJS-1, 1, 2, 4 |
| **CSA-AC3** | The acting button is 36 CSS px clear, or outside what is seen, from the moment it is in the document; motion on and reduced | PJS-1, 1, 2 |
| **CSA-AC4** | Opening never moves the view sideways. Cancelling returns it unless the person moved it, sideways included | PJS-1, 1, 2, 4 |
| **CSA-AC5** | Enter twice, Space twice and Enter held never act. Escape cancels only the question. Focus returns to the control, never to the page body | PJS-1, 1, 2 |
| **CSA-AC6** | A repeated press on the acting button acts once and changes no authored data, order or setting after that | All |
| **CSA-AC7** | An example and an outline step, removed by a repeated press at any gap in section 6, lose one item. Every row of section 7's tables holds | 3 |
| **CSA-AC8** | With another editor or question open at the first press, CSA-AC1 holds | PJS-1, 1, 2, 4 |
| **CSA-AC9** | Control: aimed at, the acting button acts at once by mouse, tap, Enter and Space, through the same handler, and records what it did before | All |
| **CSA-AC10** | Role, name and description as in S9; axe clean; nothing overflows from 280 px | All |
| **CSA-AC11** | The default artifact is byte-for-byte unchanged | 1, 2, 3 |
| **CSA-AC12** | Wherever the acting button is outside what is seen, each row of section 5's table holds | PJS-1, 1, 2 |
| **CSA-AC13** | Section 8: no change to a handler's eligibility, authority, stored record or execution, shown by the records written before and after | All |

## 10. Verification

1. **Failing first**, against the baseline, for the stated reason.
2. **Unit tests** for placement, "nowhere clear" included, and for the recovery contract's position rule and refusals.
3. **One shared browser spec** over a table of controls: 320 × 568, 390 × 844, 844 × 390, 768 × 1024, 1440 × 900; one pinched size; motion on; both A2UI versions.
4. **A wide sweep as evidence, not in CI**: 280 to 1920 px, every gap and hold of section 6, three pinch scales, all edges.
5. **F-7 on its own**: the second review's unedited probe, before and after, then with the processor slowed four and six times. It is closed only if no press in those runs acts and the acting button is never drawn under the pressed place.
6. **Negative controls**: each protection taken away in turn makes a test fail.
7. **Regression**: the existing suites unchanged; artifact comparison; thresholds untouched.
8. **Independent review, then the owner's acceptance.** Only that closes a finding.
9. **A8 keeps everything it had**, and gains a two-finger pinch, each browser's own tap adjustment, a slow phone (F-7), and VoiceOver and TalkBack on all three patterns, the case of section 5 included.

What each increment reports is written in three lists: measured, not measured, and left to A8.

## 11. PJS-1: the proposed scope

**Production Journey Deletion Safety.** In production, Preview's "delete" removes a journey on one press. Proposed for authorization; not started.

**What is there now**

- One link, `preview-view.tsx:466`, 24 px high and 8 px from "edit". No question, no Undo.
- **Production serves it**: the served file that holds it is byte-identical to the baseline's build ([production/journey-delete.txt](confirmation-safety-evidence/production/journey-delete.txt)).
- **No test in the repository names it.**
- The journey's name, description and steps go. Its surfaces stay. If its editor is open, unsaved changes go too.
- In a browser project, only an exported file or a duplicate made earlier brings it back. In a repository project, the local agent rewrites the project's file.
- **All three builds have it.** In the experimental one it is reached through Build's older pages.

**In scope:** that one control, in that one file. Pressing "delete" asks in place, in the pattern production already uses for a project. The question names the journey, says how many steps go with it and that its surfaces stay, and, if its editor is open, that unsaved changes are lost.

**Out of scope:** removing a step in an unsaved editor; "edit"; a receipt or Put back for journeys; the shared module; how journeys are stored; every CSA-4 finding.

| | Criterion |
|---|---|
| **PJS-AC1** | One press, tap or key on "delete" asks, and deletes nothing |
| **PJS-AC2** | CSA-AC1 to CSA-AC5, CSA-AC8, CSA-AC10 and CSA-AC12 hold for it |
| **PJS-AC3** | Confirmed, it deletes that journey once and at once; every other journey and stored record is byte-identical. Pressing again changes nothing more |
| **PJS-AC4** | Cancelled, everything is as it was, an open editor and its unsaved changes included |
| **PJS-AC5** | If the save is refused (a repository project), the journey stays and the existing notice says why |
| **PJS-AC6** | In each of the three builds, only the file that holds Preview changes, apart from per-build values |

**Verification:** as section 10, on local builds with disposable data. **No destructive test in production**; after a merge, a read-only check of what is served.

**Stop:** a draft pull request, at independent acceptance. If it needs a second application file, or a change to how journeys are stored, it stops for a decision.

**Why a question and not a receipt:** deleting a whole journey is rare and large, and a receipt would be gone after a reload.

## 12. Remaining uncertainties

| | |
|---|---|
| **Real devices, Safari, screen readers** | Nothing here speaks for them. A8 |
| **Gaps under 60 ms** | Measured on two kinds of control only (section 6) |
| **F-7** | Its cause is not established, and two readings with a slowed processor disagree |
| **Pinched pages** | A sample, set by emulation. A pinch, a turn of the phone or the on-screen keyboard **between** two presses was not tried |
| **The sheet's primary button** (section 2) | On a draft whose checks pass, that button is "Approve…". Whether repeated taps can go from one question to the next is not known. CSA-1 tests it |
| **Outside what is seen** | Section 5 is a design. How people find the button is not known until it is built and tried |
| **No prototype** | The effort, and that one placement can serve every layout, are reasoning |
| **RO-2** | Unresolved, and may still fail a CI run |

**How this record reads the decisions, for the owner to confirm or change**

1. Structure Remove and the Playground's Escape join CSA-1, as OD-1 and Class 3A imply.
2. "A question is answered once" (section 6) is not an ignored press.
3. The recovery contract refuses rather than adapts when an example's state is gone, and lapses when the draft is left or the page is reloaded.
4. PJS-1 asks a question and changes all three builds.
5. **Discard the outline** and a draft screen's **Discard** act on one press and lose unkept work. They were set aside in the assessment and have no increment.

## 13. CSA-0: what was done

Documentation only. No application code, test, workflow, threshold, authority or production configuration changed. No new interaction probe was run: CSA-0 reads the source, the records and the assessment's own observations, and ran one check of the loader in a scratch copy, for section 7.

| | |
|---|---|
| Preserved | The assessment and its evidence as delivered, byte for byte ([verification/preserved.txt](confirmation-safety-evidence/verification/preserved.txt)), sealed by their own `SHA256SUMS` |
| Records changed | [A6-DECISIONS.md](A6-DECISIONS.md), section 35, and [ROADMAP.md](ROADMAP.md), 7.58: added, nothing edited |
| Production before the push | Version `caa33ea7` at 100%, its 29 files as at the last closure; hosted AI off; no authority ([production/before.txt](confirmation-safety-evidence/production/before.txt)) |
| The push | `07908db`, authorized with the preview Worker upload it causes. That upload is version `d86ef63c`, at 02:34:27 UTC on 25 December; **it was not deployed and gets no production traffic** |
| Production after the push | **Unchanged**: the same deployment and version at 100%, the 29 served files identical, hosted AI off, no authority ([production/after.txt](confirmation-safety-evidence/production/after.txt)) |
| Manifests, from a clean extract of `07908db` | 74, of which 73 in full, both new ones among them; the other is the inherited `a6-2-evidence/main-ci-failure`, 27 of 28 ([identity/manifests-at-the-checkpoint.txt](confirmation-safety-evidence/identity/manifests-at-the-checkpoint.txt)) |

**The next increment, PJS-1, needs its own authorization.**

## 14. After PJS-1: what the owner decided on 25 December 2026

PJS-1 is accepted, in production and closed ([JOURNEY-DELETION-SAFETY.md](JOURNEY-DELETION-SAFETY.md), section 17). **CS-5 is corrected.** The rest of this record's findings stay open. Sections 1 to 13 stand as written; this section governs where it differs. **Nothing in it is implemented.**

| Section 9's manifest | Now |
|---|---|
| **CSA-1** | **Gains two questions in place: "Discard the outline"** (`flow-plan-discard`, `experimental/shell/journeys/outline.tsx`) **and "Discard an unkept draft screen"** (`bw-draft-discard`, `experimental/shell/journeys/draft.tsx`). Both files join its list. Both are Class 1 and mandatory before Pilot A. Its estimate, 4.5 to 6 h, was made without them and has not been made again |
| **CSA-3** | Unchanged. **The recovery contract (section 7) stays limited to examples and outline steps**: neither discard gets a receipt. Put back refuses, with an explanation the person can act on, when a state it needs is gone, and receipts last for the session (A6-DECISIONS.md, JD-3) |
| **CSA-4** | **Deferred until after Pilot A** |

**For CSA-1's plan, from the source:** after an unkept draft is discarded the next one is selected, with the same Discard in the same place. CSA-AC6 therefore has to hold there across drafts: the acting button pressed again and again must not reach the next draft's question and its answer.

**One exception to section 5, retained by the owner for PJS-1 (O-1):** on a page pinched larger, moving to the acting button by Tab does not always bring it wholly into view when part of it already shows. Carried to A8. The standard is not changed.

## 15. After CSA-1: 26 December 2026

CSA-1 is accepted, merged and closed ([CONFIRMATION-FOUNDATION.md](CONFIRMATION-FOUNDATION.md), section 41). The nine inline controls of its inventory, both discards among them, ask through one shared question in the experimental and local-only builds. Sections 1 to 14 stand as written, and the standard is not changed. **CSA-2 and CSA-3 are not implemented**; CSA-4 stays deferred until after Pilot A.

## 16. After CSA-2: 27 December 2026

CSA-2 is accepted, merged and closed ([CONFIRMATION-DIALOGS.md](CONFIRMATION-DIALOGS.md), section 18). The approval, removal and discard dialogs, and the connected ones, ask through one shared dialog in the experimental and local-only builds. Of section 3's Class 3B, the taps after the safe choice are accepted by the owner within their documented conditions (SD-RL-3). Sections 1 to 15 stand as written, and the standard is not changed. **CSA-3 is not implemented**; CSA-4 stays deferred until after Pilot A.

## 17. After CSA-3: 27 December 2026. The pre-Pilot implementation scope is complete

CSA-3 is accepted, merged and closed ([CONFIRMATION-RECEIPTS.md](CONFIRMATION-RECEIPTS.md), section 20). Removing an example in a draft and removing a step in an outline each leave a receipt with Put back, under section 7, in the experimental and local-only builds. Sections 1 to 16 stand as written, and the standard is not changed. One row of section 7 is to be read with a qualification: "changed in another tab" is refused where the existing block-information check applies, and not elsewhere (RA-4, to the reliability checkpoint).

| | |
|---|---|
| **Closed** | **CSA-0, PJS-1, CSA-1, CSA-2, CSA-3: the mandatory pre-Pilot confirmation-safety implementation scope is complete** |
| **Frozen** | New observations are recorded and prioritized. **They do not automatically become new confirmation-safety implementation increments** |
| Deferred | **CSA-4, until after Pilot A** |
| Open, and placed | CONFIRMATION-RECEIPTS.md, section 20.6: the reliability checkpoint, the bounded assessment of RR-N1 before Pilot A, A8, connected-execution readiness |
| Next | A bounded reliability and catalog readiness assessment. **It has not begun and needs its own authorization**, as do A7, A8 and any later assignment |

**Complete means implemented, accepted and merged in the experimental and local-only builds** (PJS-1 in production). It does not mean verified on real devices, other browsers or screen readers: that is A8's.
