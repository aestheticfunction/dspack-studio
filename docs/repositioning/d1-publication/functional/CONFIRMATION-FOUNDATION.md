# Shared Confirmation Foundation and Inline Safety · CSA-1

**Sections 1 to 9 are the plan, written before any code or test of the increment.** The authorization is [A6-DECISIONS.md](A6-DECISIONS.md), section 38. The standard is [CONFIRMATION-SAFETY.md](CONFIRMATION-SAFETY.md) ("the standard" below), sections 4 to 6, 8 to 10 and 14.

| | |
|---|---|
| Code baseline | `main` at `73948438710dce589c1d00f275f2b4b67181beb1` (#202) |
| Records it starts on | PJS-1's closure, `claude/friendly-ptolemy-grxcvv` at `6388561778a25e4371f7531e2a986eebe28f790e` |
| Branch | `claude/beautiful-cray-yd4ikn` |
| Builds | The experimental and local-only ones. **The default (production) artifact is not to change** |
| Timebox | Six hours of implementation and local verification, begun 15:59 UTC, 25 December 2026; CI waiting excluded |

## 1. Baseline, verified first

| What | Found |
|---|---|
| `main`, the closure's head and branch | As the authorization names them. The closure adds two commits to `main`, **under `docs/` only**; this branch was fast-forwarded to it, the established procedure |
| Checksums, from a clean extract of `63885617` ([baseline/manifests-63885617.txt](confirmation-foundation-evidence/baseline/manifests-63885617.txt)) | 77 manifests, 76 in full; the other is the inherited `a6-2-evidence/main-ci-failure`, 27 of 28 |
| Production, GET only ([production/](confirmation-foundation-evidence/production/)) | Deployment `c4537a62`, version `7b69fae6` at 100%; the 29 files served are byte-identical to the closure's list; hosted generation off; no authority |
| `main`'s three artifacts, built here | All guards pass |

## 2. The inventory, reconciled to the source

All of it is under `apps/composer/experimental/`, so none of it is in the default artifact.

| Finding | The exact control | Where | Today |
|---|---|---|---|
| **IS-RL-16** (first) | State **Remove…** (`state-remove`, then `state-remove-confirm`) | `workspace/state-editor.tsx` | Asks. The acting button is 8 px beside the pressed one's columns, and a tap is moved up to 16 px |
| **IS-RL-16** | **Withdraw approval…** and **Restore approval…** in the inspector (`withdraw`, `restore`) | `workspace/library.tsx`, `ApprovalLifecycle` | The same |
| **F-7**, **N-13** | The same two questions opened from the version menu (`version-withdraw`, `version-restore`) and from the canvas (`refusal-restore`) | `library.tsx`, `workspace/version-menu.tsx`, `workspace/confirm-place.ts` | Section 3. The choice among placements has no unit test |
| **IS-RL-13**; CS-3, CS-1 | **Remove step…** (`bw-step-remove`) | `shell/journeys/inspector.tsx`, `StepPosition` | The acting button can be under the finger. Pressed twice, it reached the next step's setting or order |
| **IS-RL-13**; CS-1 | A kept screen's **Remove this screen…** (`bw-remove-screen`) | the same file, `ScreenInspector` | As above |
| **N-9**; CS-1 | A data field's **Remove** (`data-field-…-remove`) | `workspace/data-fields-panel.tsx` | As above |
| **Structure Remove**; CS-1 | The structure toolbar's **Remove**, and the Delete key (`tt-remove`) | `workspace/template-tools.tsx` | As above on a pinched page. Undo exists |
| **CS-4** | Escape and the focus on every control above; Escape in the Playground's withdrawal (`pg-withdraw`) | the files above; `workspace/playground.tsx` | On a phone Escape also closes the sheet; after some acts the focus is nowhere; the Playground has no Escape |
| Discard the outline | `flow-plan-discard` | `shell/journeys/outline.tsx`; the act is in `workspace.tsx` | Acts on one press |
| Discard an unkept draft | `bw-draft-discard` | `shell/journeys/draft.tsx`; the act is in `workspace.tsx` | Acts on one press, and the next draft's Discard comes to the same place |

**Read and left out**, as not in the inventory: an example's and an outline step's Remove (CSA-3); Remove project, Remove what was copied, Discard draft in Compositions, Approve and Finalize (CSA-2); the Playground's placement.

## 3. F-7: its cause

**Established by measurement** ([f7/](confirmation-foundation-evidence/f7/)).

| | |
|---|---|
| What was seen before | A restoring or withdrawing button drawn for about a frame where the menu's item had just been pressed. The cause was not known, and two readings with a slowed processor disagreed |
| **The cause** | Opening from elsewhere takes three uncoordinated steps. (1) The question is drawn and placed. (2) **Two zero-delay timers then move the focus, first to the panel and then to the safe button, and the second makes the browser scroll the panel.** (3) The placement is corrected only on the next animation frame. **Between 2 and 3 the acting button stands under the pressed place** |
| Measured on `main`, ten openings | Under it in **5 of 10** at normal speed and in the same 5 of 10 with the processor slowed four times. In all five the first such reading is that timer's focus |
| **Counter-check** | The same build, with those two focus calls prevented from scrolling and nothing else changed: **0 of 10 and 0 of 10** |
| Why readings disagreed | The gap lasts until the next frame, so its length follows the processor's speed |

**The correction is within scope**: open, place, scroll and focus in one step, before anything is painted (CF-D7).

## 4. Decisions

| | Decision |
|---|---|
| **CF-D1** One module | `experimental/confirm/`: the placement (measured on the page, chosen by a pure function), the question's presentation, and a small hook that says which question is open. **Nothing about approval, storage or data is in it.** Each control passes it words and its existing handler |
| **CF-D2** The place pressed | It holds the safe choice, the pressed control itself as a toggle that cancels, or the question's words. Where the question replaces its control, **the safe choice takes the control's own box on the screen** |
| **CF-D3** The acting button | **36 px or more to the side** of the pressed box, so that no scrolling brings them together. Where no side has room for it, 36 px or more above or below, or outside what is seen |
| **CF-D4** The words | Under the buttons, or above them where they fit there and not below. The page or panel is scrolled only to keep the pressed place still, or by the least that shows the question; never sideways |
| **CF-D5** The focus | To the safe choice, without scrolling. Escape cancels the question and nothing around it. Cancelling gives the focus back to the control and the page back to where it was, unless the person moved it |
| **CF-D6** After the acting button | **The question goes in the same step, so it is answered once. Its place then holds words only: what was done, or why not.** They take the focus unless the existing handler gives it a named place. They stay until another question opens or that part of the page goes. **They bring nothing back, so they are not CSA-3's receipt** |
| **CF-D7** Opened from elsewhere | The panel, the question, its placement, the scroll and the focus are one step. The placement no longer runs over frames, and `confirm-place.ts` goes |
| **CF-D8** One question at a time | Opening a second cancels the first, in the same step |
| **CF-D9** What acts | The act names its step, field, state, screen or draft by id, taken when the question was asked, not by position |
| **CF-D10** The draft's bar and the outline's foot | While asked, the question takes the bar's place and its other buttons are not shown. **In the draft's bar the acting button stands above the bar**, because the next draft's bar comes to the same place |
| **CF-D11** The Playground | Escape, and the focus with it. The placement stays |
| **CF-D12** No timer, no ignored press, no delay, no pointer tracked | As the standard's S10 |

**For CSA-2 and CSA-3**: the placement works on boxes and does not know what a question is about; the hook does not know how a question is drawn. A dialog and a receipt can be added beside the question in place. Neither is started.

**Considered, not chosen:** placing by measurement over several frames (F-7's cause); a floating note over the pressed place after an act (it would cover controls the person needs next); holding the whole question's height after an act (a third of a phone's screen left blank).

## 5. Acceptance criteria

The standard's, section 9, on the experimental artifact at both A2UI versions and on the local-only one where the control exists.

| | Made exact here |
|---|---|
| **CSA-AC1** | From 6 px inside to 15 px outside each edge of the control: 2, 3 and 6 presses, 0 to 3,000 ms apart, held 0, 40 or 80 ms, by mouse, tap and a 16 px contact: nothing removed, reordered, set, granted or withdrawn |
| **CSA-AC2** | The same at 1.5, 2 and 3 times, at the left, middle and right, near the top and foot, and with what is seen moved before the first press |
| **CSA-AC3** | CF-D3 from the moment the acting button is in the document, with motion on and reduced |
| **CSA-AC4** | Opening never moves what is seen sideways; cancelling returns it; a deliberate scroll is kept |
| **CSA-AC5** | Enter twice, Space twice and Enter held never act. Escape cancels only the question: the sheet, Focus stop and Walk stay. The focus returns to the control |
| **CSA-AC6** | The acting button pressed up to six times acts once and changes no other data, order or setting. Across drafts: one press sequence discards one draft at most |
| **CSA-AC8** | The above with another editor or another question open, and from one question to the next, the phone sheet's primary button included |
| **CSA-AC9** (control) | Aimed at, the acting button acts at once by mouse, tap, Enter and Space, through the same handler |
| **CSA-AC10** | Role, name, description; the button names the act; 44 px high on narrow screens; axe clean; no overflow from 280 px |
| **CSA-AC11** | The default artifact is unchanged in content, by module |
| **CSA-AC12** | Where the acting button is outside what is seen: enabled, exposed, its place said in words in the part that is seen, one Tab stop from the safe choice |
| **CSA-AC13** | Eligibility, authority, stored records and execution unchanged: what an act stores is what `main` stores |
| **F-7** | The second review's probe, unedited, before and after, then with the processor slowed four and six times. Closed only if no press acts and the acting button is never drawn under the pressed place |

CSA-AC7 is CSA-3's. The 36 px is a minimum for placement and is not used as proof that a press is safe: CSA-AC1 is measured by pressing.

## 6. Affected files

| File | Change |
|---|---|
| `experimental/confirm/` (new) | CF-D1, with its unit tests |
| `workspace/confirm-place.ts` and its test | Replaced; its test's cases are kept in the new module's |
| `workspace/state-editor.tsx`, `library.tsx`, `version-menu.tsx`, `data-fields-panel.tsx`, `template-tools.tsx`, `playground.tsx`, `sticky-clearance.ts` | The controls; the last so that it does not scroll for the focus the question gives |
| `shell/journeys/inspector.tsx`, `outline.tsx`, `draft.tsx`, `workspace.tsx`, `workspace-css.ts` | The controls and both discards |
| `e2e/` | One new shared spec, in both experimental projects. **Changed lines in existing specs: only the presses of the two discards**, which now need a second one. Each is listed with the results |

**If a control needs a change to the default artifact, to storage, to authority or to a runtime contract, the work stops for a decision.** `preview-view.tsx` is not touched.

## 7. Limitations known at the start

| | |
|---|---|
| **CF-RL-1** | Chromium with emulated sizes, touch, pinch and keys. Nothing is claimed for a real device, another browser or a screen reader. **A8** |
| **CF-RL-2** | A person who scrolls, pinches, turns or resizes between two presses can bring another part of the page under the finger. Retained by the standard, section 5 |
| **CF-RL-3** | With Enter held, a question opens and closes until the key is let go. Nothing acts |
| **CF-RL-4** | On a pinched page Tab does not always bring the acting button wholly into view (O-1, retained, A8) |

## 8. Practices applied

Read as text, nothing installed or run ([skills/revisions.md](confirmation-foundation-evidence/skills/revisions.md)): gstack's plan review (states of an interaction, what already exists) and gate integrity (every changed test line is listed and justified); pstack's blast radius (the one fact each change is safe because of, shown by running it), root causes before fixes, failing tests first; tstack's stop at the gate. The owner's instructions take precedence where they differ.

## 9. Sequence

| Step | What |
|---|---|
| 1 | This plan |
| 2 | The shared spec, committed at application code identical to `main` and seen to fail there |
| 3 | The module and state Remove…; then the other controls |
| 4 | Passing runs, sweeps, F-7 before and after, negative controls, regression, artifact comparison, pictures |
| 5 | Evidence, checksums from a clean extract, a draft pull request, exact-head CI, production by GET |
| Stop | Independent acceptance; or, when the timebox ends, a checkpoint that says what remains |
