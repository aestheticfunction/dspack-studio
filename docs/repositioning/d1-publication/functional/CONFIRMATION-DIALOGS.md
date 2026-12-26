# Shared Confirmation Dialogs · CSA-2

**Sections 1 to 7 are the plan, written before any code or test of the increment.** The authorization is [A6-DECISIONS.md](A6-DECISIONS.md), section 43. The standard is [CONFIRMATION-SAFETY.md](CONFIRMATION-SAFETY.md) ("the standard" below), sections 4 to 6 and 8 to 10. It extends [CONFIRMATION-FOUNDATION.md](CONFIRMATION-FOUNDATION.md) (CSA-1), which stays as accepted.

| | |
|---|---|
| Code baseline | `main` at `d1a0f92ddb869b528ee083353fb734120652adff` (#203) |
| Records it starts on | CSA-1's closure, `claude/beautiful-cray-yd4ikn` at `6722ec15` |
| Branch | `claude/focused-cori-vf099u` |
| Builds | The experimental and local-only ones. **The default (production) artifact is not to change** |
| Timebox | 4.5 hours of active work, begun 21:40 UTC, 26 December 2026; CI excluded |

## 1. Baseline, verified first

| What | Found |
|---|---|
| `main`, #203, its CI | As the authorization names them: `d1a0f92d`, merged 18:49:36 UTC; run 51992465771, attempt 1, passed |
| The closure's branch | `6722ec15`, two commits on `main`, **under `docs/` only**. This branch was made at `main` and fast-forwarded to it, the established procedure |
| Checksums, from a clean extract of `6722ec15` ([baseline/](confirmation-dialogs-evidence/baseline/)) | 86 manifests, 85 in full; the other is the inherited `a6-2-evidence/main-ci-failure`, 27 of 28 |
| Production, GET only ([production/](confirmation-dialogs-evidence/production/)) | Deployment `1d5a2ee2`, version `867f251b` at 100%; the 29 files served are byte-identical to the closure's list; hosted generation off; no authority |
| `main`'s three artifacts, built here | All three build |

## 2. What is converted

All of it is under `apps/composer/experimental/`, so none of it is in the default artifact.

| Order | Finding | The control | Where |
|---|---|---|---|
| **A** | **CF-N4** | Escape after a press on a question's own words, on all nine of CSA-1's questions and the Playground's | `confirm/question.tsx` |
| **B** | **IS-RL-11** | The approval dialog. It is opened from: the Checks tab (`approve-protocol`, the Sample's and a project's); the bar's primary action (`draft-approve`, `primary-approve-protocol`); the same in the phone's sheet (`sheet-primary`); and, connected, the version menu (`version-approve`) | `workspace/library.tsx` |
| **C** | **IS-RL-12** | **Remove what was copied** and **Remove from list** (one dialog); **Remove…**, a project; **Discard draft vN…** | `shell/projects-home.tsx`, `shell/restore-rows.tsx`; `workspace/library.tsx` |
| **D** | **IS-RL-14**, last | The connected dialog: **Approve for A2UI…**, **Stop publishing…**, **Publish to an agent group…** | `workspace/connected/panel.tsx` |

**The connected dialog is one component with six kinds.** Send for approval, Restore and Withdraw are drawn by it too, so its drawing changes for all six. The words, the handlers, the authority's calls and Withdraw's required reason do not change. This is not an extension of what is authorized: to convert three kinds and leave three would take a second component.

**Left out:** dialogs that are forms and confirm nothing that is lost (New project, Save a copy, New composition, What arrived); the default build's own; CSA-3's and CSA-4's controls.

## 3. CF-N4: its cause

The question listens for Escape, and lets it pass when the focus is in "another field or dialog". After a press on the question's words, the browser gives the focus to the nearest thing around them that can hold it: **the panel**, which contains the question. The test took that for another field, so Escape went on to the panel, and on a phone closed it. **The panel around the question is not another field.** The Playground's helper has the same test.

## 4. Decisions

| | Decision |
|---|---|
| **SD-D1** One dialog | `confirm/dialog.tsx`, beside CSA-1's question: a native modal dialog that asks one thing. The placement is chosen by a pure function, `confirm/dialog-place.ts`, measured and applied before anything is painted. **CSA-1's `place.ts` and `put.ts` are not changed** |
| **SD-D2** Who keeps what | The dialog knows words, two buttons, where the pointer pressed, and the focus. Eligibility, authority, storage, publication and execution stay in the handlers it is given. **No handler's decisions change** |
| **SD-D3** The place pressed | **The acting button is at least 36 px clear of the pressed box** (CSA-1's `GAP`), to its side or above or below it, from the moment it is in the document. The pressed place then holds the dialog's words, or the page behind it, which a modal dialog makes inert. The safe choice is kept off it too where it can be: a repeated press would cancel, and the next would reach the page |
| **SD-D4** A tall dialog in a short window | The words scroll inside the dialog; the two buttons do not. Both are then seen at 320 to 390 px of height |
| **SD-D5** A pinched page | The dialog is placed in what is seen, as narrow as that if it can be. If the acting button cannot be both seen and clear, it is outside what is seen, and words by the safe choice say where (the standard, section 5) |
| **SD-D6** Answered once | The press that acts disables both buttons in the same step, or closes the dialog. The acting button's place then holds the words of what was done, over whatever comes to it (CSA-1's `AnsweredOver`) |
| **SD-D7** While it runs | An act that takes time keeps the dialog, its buttons disabled, as today. Escape does nothing then, and reaches nothing behind it |
| **SD-D8** Escape | It cancels the dialog alone, wherever the focus is. Nothing behind it hears it |
| **SD-D9** The focus | On the safe choice, given without scrolling; the acting button is one Tab after it. Cancelled, it returns to what asked; after the act it goes where each handler already sends it |
| **SD-D10** Not used | A timer, an ignored press, a delay, following the pointer, or a condition on what is visible |

## 5. Acceptance criteria

The standard's own, for CSA-2: **CSA-AC1 to AC6 and AC8 to AC13** (its section 9). AC7 is CSA-3's.

## 6. Limitations known at the start

- Chromium on Linux, at emulated sizes and an emulated pinch. Real devices, other browsers and screen readers are A8's.
- A person who scrolls or pans between two presses can bring the acting button to the place pressed. Accepted before (CC-RL-1).
- A press repeated on the **safe choice** cancels and then reaches the page. CSA-1's CF-RL-6 is the same; it is measured here and reported.
- CF-N3 goes to the reliability checkpoint, CF-N5 to A8 and CF-N6 is deferred, by the owner's decision.

## 7. Sequence

A, B, C, then D; for each, the tests first, failing against `main`'s artifacts, then the change. D stops for the owner's decision if it needs more than its drawing changed. Then the full local verification, the evidence, one draft pull request and one CI run. **It stops at independent acceptance.**
