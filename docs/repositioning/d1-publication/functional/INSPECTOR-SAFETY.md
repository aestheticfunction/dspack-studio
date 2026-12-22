# Inspector Interaction Safety · F-5 and IR-RL-5

**Authorized; at the independent acceptance checkpoint.** Sections 1 to 8 were written before any code or test of the
increment: the baseline, the reconciliation of each finding with the records, the source and the independent review,
the decisions, separate acceptance criteria, the retained limitations and the plan. The sections after them record what
was done and observed. The authorization is [A6-DECISIONS.md](A6-DECISIONS.md), section 27.

| | |
|---|---|
| Code baseline | `main` at `a7094c0eb4ffc991405323888fcb8ed7720509d0` (interaction readiness's merge, #199) |
| Closure-record reference | `76876aaf712f20c0d14b725784ea92f414f8fc7e` (its formal closure, with `df4262c` and `1173c20`), on which this branch starts |
| Independent review | `e09306d872eeb83c690310570da8ce7775011e0a`, preserved unedited in [../interaction-readiness-second-corrections-review/](../interaction-readiness-second-corrections-review/) |
| Branch | `claude/friendly-volta-7nuhht` |
| Scope | Experimental only, the Composer inspector |

## 1. Baseline, verified before anything else

| What | Found |
|---|---|
| `76876aa` | Not on `main`. It and its two parents over `main` change 276 paths, **all under `docs/`**. This branch was **fast-forwarded from `a7094c0` to `76876aa`**, the established procedure (as interaction readiness started from `91315e9`) |
| Checksums, from a clean extract of `76876aa` ([identity/](inspector-safety-evidence/identity/)) | 60 manifests, 59 in full; the 60th is the inherited `a6-2-evidence/main-ci-failure/SHA256SUMS` at 27 of 28 (A6-DECISIONS 11.3) |
| Production, read-only, 14:27 UTC ([production/prod-start.txt](inspector-safety-evidence/production/prod-start.txt)) | Deployment `ab486c29`, version `c52fc021` at 100%, as the closure recorded; `HOSTED_AI` "off"; `/api/models` `scripted` only; `/api/authority` 404; no D1 database |
| Main's three artifacts | Built here; `check-default-artifact` clean of 138 markers, both deploy guards pass ([isolation/builds-main.txt](inspector-safety-evidence/isolation/builds-main.txt)) |

## 2. The two findings, as recorded

| Finding | Where | Owner's designation |
|---|---|---|
| **F-5** | The final review, section 8; INTERACTION-READINESS 26.7 | Mandatory pre-Pilot correction, separately authorized; now authorized |
| **IR-RL-5** | INTERACTION-READINESS 3.1, 18, 22.4, 23.5; the first review, section 3.6 | The same |

## 3. Reconciliation

### 3.1 F-5

**The source** (`state-editor.tsx`). Remove… is the last of four buttons in a wrapping row (`cl-tt__actions`). Pressing
it opens the confirmation below, whose own `cl-tt__actions` row starts at the panel's left with the removing button,
then "Keep it", which takes focus (`autoFocus`). The browser scrolls the panel to show "Keep it". Nothing relates
where the removing button comes to rest to where Remove… was. The confirmation has no guard, and state edits are not in
the Undo history.

**What was reproduced** ([baseline/summary.txt](inspector-safety-evidence/baseline/summary.txt)), at `main`:

| | The review and the closure record | Observed here |
|---|---|---|
| Landscape phones, 375 × 548, 360 × 640, 390 × 664, 375 × 667 | An area 12 px wide on the left of Remove… | **The same**, 11.95 px wide |
| 320 × 568 | Not tried | **The whole of Remove…, 80.7 px wide.** Remove… wraps to a second row at the panel's left edge, exactly the removing button's columns |
| Desktop panel (287 or 307 px of content) | "It does not arise at heights of 732 px or more" | True. But Remove… wraps there too, so the columns are the same 80.7 px. **At 1024 × 480, where the page scrolls instead of the panel, the removing button came to rest under the pressed place and removed the state** |
| A state nothing depends on | "146 px away sideways" | 146 px away where Remove… does not wrap; **the same columns where it does**. No place was found where the rows also met, so nothing was removed |
| The double press for real | Removed, mouse and tap, 100 and 1,000 ms | **Removed 8 of 8**: 320 × 568, 360 × 640, 844 × 390, 1024 × 480; mouse at 100 ms and tap at 1,000 ms |

So the mechanism is as the review says, and its reach is wider than recorded. The exact cause is two boxes that share
columns while the panel, or the page, decides their rows.

**Another confirmation has the same fault.** The review's recommended criterion covers any control in the inspector that
opens a confirmation. The other two were tried the same way:
- a data field's Remove: never shares columns (2 px apart at 320 px, 21 px or more elsewhere);
- **Withdraw approval…**: its confirmation's "Withdraw approval of v1" came under it at 320 × 568, 375 × 548, 640 × 360,
  844 × 390, 880 × 450 and 1024 × 480, over its whole 146 px, and **a second press withdrew the approval, 6 of 6**.

The authorization names a state's Remove… and excludes unrelated remediation, so withdrawal is **recorded for the owner
(IS-RL-1), not corrected**. It is less severe: the approval can be restored, by a decision and passing checks.

### 3.2 IR-RL-5

**The source.** `.cl-panel--inspector .cl-tabs` is `position: sticky` at the panel's top (32 px tall on a desktop, 44 px
on a phone). `sticky-clearance.ts` handles bars at the foot only: `reveal()` returns at once when no bar is shown, and
returns when the control's top is above the tabs' foot (`if (box.top < top) return`). So a control the browser brings to
the panel's top edge stays under the tabs.

**The records.** The review's walk (70 Tabs, 90 Shift+Tabs) gives, wholly and partly under the tabs going backwards at
the head: 7, 4 at 320 × 568; 7, 3 at 360 × 800; 6, 1 at 390 × 844; 7, 10 at 768 × 1024; 22, 10 at 800 × 360; 11, 12 at
844 × 390; 1, 1 at 1024 × 768; 0, 2 at 1440 × 900. It also happens forwards, onto the first field from a scrolled panel.
The source explains all of it; the failing-first tests reproduce it (section 9).

**The suggested technique does not fit.** The first review suggests I4-D1's technique at the panel's top. Tried by
injection at `main`: with `scroll-padding-top: 52px` on the panel, Shift+Tab onto the active tab scrolls the panel by
**300 to 305 px** at 390 × 844 and 125 px at 844 × 390 (the sticky tab itself lies in the padding), and a section reached
from elsewhere stands 60 px below the tabs instead of 8. Both are regressions.

### 3.3 Decisions

| | Decision |
|---|---|
| **IS-D1** (F-5) | **The removing button never stands in Remove…'s columns.** Remove… is kept at the end edge of its row, wrapped or not. The confirmation's actions become two columns: the removing button in the first, "Keep it" in a last column at least as wide as Remove…, 8 px between. The panel and the page scroll vertically only, so the two boxes cannot meet at any scroll position, window size, or delay. A second press on the same place meets "Keep it", Remove… itself (both cancel), or nothing |
| **IS-D2** (F-5) | No timer, no press ignored, no pointer tracking, no script: layout alone. The removing button acts at once, on any press or key that is aimed at it. The order in the document, the names, the focus on "Keep it", Escape and Undo are unchanged |
| **IS-D3** (F-5) | Not chosen: a delay before the button acts (excluded, and the removal at 1,000 ms shows it would not work); ignoring a press at the same point (a deliberate press there would be lost without a word); a modal dialog (centred, it can also stand under the pointer, and it is a redesign); reordering the two buttons (it moves the removing button further under Remove…); choosing a scroll position (fails where the room is short, and anything that scrolls later undoes it) |
| **IS-D4** (IR-RL-5) | `sticky-clearance.ts` gains one step: a frame after focus **arrives by keyboard**, a control under the sticky tabs, or less than 8 px below them, is brought to 8 px below them. It runs whether or not a bar is shown, before the existing steps, which then see the new position. So where the control and the bar compete for a short room the accepted rule still decides: clear of the bar, its top not under the tabs |
| **IS-D5** (IR-RL-5) | No `scroll-padding-top` (3.2). The tabs themselves, anything that contains them, and a confirmation bar with focus in it (I4-D2's case) are not touched |
| **IS-D6** (IR-RL-5) | **A pointer never causes the new move.** Focus counts as arriving by keyboard unless the last input was a pointer's press. So nothing new moves after a click or a tap: #199's mouse and touch behaviour stands, and IR-RL-9 is not widened. Focus with no input before it (assistive technology) counts as keyboard |
| **IS-D7** (IR-RL-5) | A control taller than the room between the tabs and the bar is moved by no more than the tabs' height and 8 px, so a text area's caret, which the browser has just brought to the edge, is not pushed out of view |
| **IS-D8** | Scope in source: `state-editor.tsx` (class names), `library.tsx` (three CSS rules), `sticky-clearance.ts`. No storage, journal, registry, lock, recovery, dependency or approval rule changes |

## 4. Acceptance criteria, separate for each finding

At both A2UI versions unless said. "Room": between the tabs and the bar, or the panel's foot.

### 4.1 F-5

| | Criterion |
|---|---|
| **F5-AC1** | At 320 × 568, 360 × 640, 375 × 548, 640 × 360, 844 × 390 and 1024 × 480, and at 390 × 844 and 1440 × 900 as controls, for a state others depend on and one nothing depends on: with Remove… pressed at every place it can stand (12 px apart), the removing button's box shares no column with the pressed box and is at least 8 px from it sideways |
| **F5-AC2** | At the six small sizes, with the mouse and by emulated touch: at places where the removing button's rows meet the pressed ones, Remove… pressed for real twice at its left, middle and right, 100 ms and 1,000 ms apart, removes nothing. Each size has at least one such place, so the test does not pass by missing the hazard |
| **F5-AC3** | Deliberate confirmation is unchanged: aimed at, the removing button removes at once, with no wait, by mouse, tap, Enter and Space; the declared consequences are listed as before and carried out as before |
| **F5-AC4** | Cancelling is unchanged: focus opens on "Keep it"; "Keep it", Escape and Remove… again each close the confirmation and change nothing. Shift+Tab from "Keep it" reaches the removing button |
| **F5-AC5** | The existing state and dependency tests pass unmodified; no horizontal overflow; both buttons keep their target height; no axe finding with the confirmation open |
| **F5-AC6** | F5-AC1 and AC2 fail at `main`'s artifact on those assertions. Each half of IS-D1 removed in a rebuilt artifact is caught |

### 4.2 IR-RL-5

| | Criterion |
|---|---|
| **RL5-AC1** | The review's walk (70 Tabs, 90 Shift+Tabs from the new field's name) at its eight sizes: no control is under the tabs, wholly or in part, and none is under `sheet-next`; a control's focus indicator is clear of the tabs wherever the room holds the control with 8 px on each side |
| **RL5-AC2** | One Tab forwards from the active tab onto the first field, from panel positions 8 px apart around the tabs, at 360 × 800, 390 × 844, 844 × 390 and 1440 × 900: the field is clear of the tabs |
| **RL5-AC3** | With `withdraw-confirm` open in the Sample at 1440 × 900, 1024 × 768, 390 × 844 and 360 × 800: no control reached backwards is under the tabs |
| **RL5-AC4** | **I4 and #199 preserved**: P1 to P11, K1 to K7 and A1 to A3 pass with no line of that spec changed |
| **RL5-AC5** | Pointer preserved: a control partly under the tabs, pressed with the mouse (held as a click is) or tapped, receives the click and the panel does not move for it. Passes at `main` as at the head |
| **RL5-AC6** | The tabs and sections: Shift+Tab onto the active tab from a scrolled panel moves the panel by 0 px; a section reached from elsewhere stands where it did. Passes at `main` as at the head |
| **RL5-AC7** | RL5-AC1 to AC3 fail at `main`'s artifact on those assertions. Removing the step, its independence from the bar, or its keyboard-only rule, each in a rebuilt artifact, is caught |

### 4.3 Shared

| | Criterion |
|---|---|
| **IS-AC1** | Scope as IS-D8. The default artifact is unchanged and clean; the experimental and local-only artifacts differ only by the increment |
| **IS-AC2** | `pnpm test`, typecheck and every browser suite pass; performance thresholds untouched (strip 1.35; Overview 2.1, watch 1.40 to 1.70) |
| **IS-AC3** | Historical evidence unedited; evidence checksummed; production read before and after, GET only; exact-head CI read from the job logs |
| **IS-AC4** | E-17 recorded (section 5) with the preserved probe unchanged |

## 5. E-17, recorded

E-17 is my own error in the previous increment, found by GitHub's automatic post-merge review and first written down in
INTERACTION-READINESS 26.10. Recorded here at the owner's direction:

- **What is wrong.** `interaction-readiness-evidence/step-3/probe-focus-order/run.js` uses `require` and `__dirname`. It
  was run from a scratch directory and committed beneath the repository's `"type": "module"`, where it fails at once:
  "require is not defined in ES module scope".
- **What it affects.** Only whether the probe can be re-run in place. The same bytes copied outside the repository as
  `run.cjs` reproduce what it was committed to show: Chromium has already scrolled the panel (to 182) when `focusin`
  fires. The recorded second line lacks one `["scroll",0]` entry the re-runs have, as 26.10 says.
- **Confirmed again for this increment**: [e-17/e-17-confirmed.txt](inspector-safety-evidence/e-17/e-17-confirmed.txt).
- **Disposition.** The probe, its page, its output and their checksums are preserved historical evidence and are **not
  edited, renamed or re-listed**. To run it, copy it out as `run.cjs`.
- **Applied here.** This increment's probes are run once from the directory they are committed in before the evidence is
  sealed.

## 6. Retained limitations

| | |
|---|---|
| **IS-RL-1** (new) | **Withdraw approval… has F-5's hazard** (3.1). Reversible. Not authorized, not corrected; the owner's to direct |
| **IS-RL-2** | Focus moved by script after a click or tap can still rest under the tabs until the next key (IS-D6). That is `main`'s behaviour |
| **IS-RL-3** | Chromium with emulated sizes, keys and touch. Real devices, other browsers and screen readers stay A8's, F-5 on real devices (its addition 9) among them |
| **IS-RL-4** | A window so short that the room cannot hold a control: the bar is still cleared first and the top is kept, as accepted; the rest may be hidden |
| Carried | Everything in INTERACTION-READINESS 26.9 but the two findings corrected here |

## 7. Affected files

| File | Change |
|---|---|
| `apps/composer/experimental/workspace/state-editor.tsx` | Two class names |
| `apps/composer/experimental/workspace/library.tsx` | The CSS of IS-D1 |
| `apps/composer/experimental/workspace/sticky-clearance.ts` | IS-D4 to IS-D7 |
| `e2e/composer-inspector-safety.spec.ts` (new), `playwright.composer-experimental.config.ts` | The tests, at both A2UI versions |
| `docs/` | This record, its evidence, A6-DECISIONS section 27, the roadmap |

## 8. Sequence

| Step | What |
|---|---|
| 1 | This plan, before any code |
| 2 | The tests, committed at code identical to `main`, run at `main`'s artifact and seen to fail on the intended assertions |
| 3 | The corrections |
| 4 | Passing, repeated; the negative controls; the review's own walk (Q1, Q5) re-run |
| 5 | Regression, isolation, checksums, production, push, a draft pull request, exact-head CI. Stop at independent acceptance |
