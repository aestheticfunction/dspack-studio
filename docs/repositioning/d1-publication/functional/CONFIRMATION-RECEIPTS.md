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
