# Q2 "Discard the outline", pinched to 3: bounded, read-only investigation

29 December 2026, from 16:58 UTC. Candidate `eeebc8e1` (tree `0c512445`), baseline `main` `92c73fa2` (tree `1eb2e78e`). No repository file was changed; nothing was
committed, pushed or run in CI. RO-2 was not looked at.

## 1. Answer

**A race in the test's set-up, inherited from `main`. Not a regression from #207, and not a product defect that ordinary use can meet.**

Opening an outline gives its heading the focus two animation frames later. The test fills a title, takes the focus from everything (`blur()`) and scrolls the panel to
"Discard" by script, all without a key, press or wheel. When the browser draws late, the pending focus move comes after that. It finds the focus "lost", is made, and
the browser scrolls the panel to its top to show the heading. The test then moves only the pinched view, never the panel, so it can't reach the button at any place.

| Confidence | In | Why |
|---|---|---|
| Very high | The mechanism | 232 traced set-ups: the panel was put back in all 30 where the focus move came after the blur, and in none of the other 202 |
| High | That it is what failed in CI attempt 2 | CI's own lines show the heading with the focus and the panel at 0. The set-up had just blurred everything, so the heading can only have been focused after it. No CI event trace exists |
| Likely, not proven | The first failure, run 52037814039 (CSA-2) | The same test, pinch and `Received: 0`, at both versions; the diagnosis did not exist yet. Its passing rerun showed nothing because the race did not happen |

## 2. Identities and evidence

- The attached artifact, 18161319856: 7,432 bytes, SHA-256 `2be89bb3d7aa70594133b475af933a4975d9b986e9556a23ed5a1bab4da1ae66`, as GitHub gives it. Its page snapshot shows
  "The journey's outline" as the active element, "Typed by hand" in step 1 and no question open. It agrees with the six log lines.
- The preserved evidence of both CI runs was checked against its checksums before anything was added.
- The test, its helpers, the outline's page and the focus helper (`focus-later.ts`) are identical on both builds.

## 3. Where it is

- `workspace.tsx`, `showOutline`: `focusSoon(() => outlineHeading.current)`, two frames, without `preventScroll`.
- `focus-later.ts`: the move is dropped after a key, a press or a wheel, or if the focus is on something else. It is made if the focus is lost. That is its documented rule.
- `e2e/confirmations.ts`: `ready` fills the title as soon as the outline is visible; `brought()` blurs and scrolls in one step.

The pinch is not a cause. It is why this case can't recover: at 3 times, what is seen is only the lower part of the screen.

## 4. Reproduction, unchanged test and unchanged builds

Both A2UI versions, half each. The two builds ran at the same time under the same conditions.

| Condition | Candidate | `main` |
|---|---|---|
| Normal | 20 of 20 passed | 20 of 20 passed |
| 8 busy threads on 4 processors | 12 of 12 passed | 12 of 12 passed |
| 16 busy threads | 12 of 12 passed | 12 of 12 passed |
| **Only the browser's drawing process slowed** | **10 of 16 failed** | **11 of 16 failed** |

**No failure came up under normal or even load, and that is said plainly.** Such load slows the test as much as the browser, so the margin grows: the focus move came 18 to
84 ms before the blur at rest, and 48 to 484 ms before it under load. The failures needed drawing alone to be slow. That was arranged by processor scheduling only (the
drawing process kept on one busy processor, at the lowest priority); nothing was put in the page, the application or the test. It is a deliberately unfavourable
condition, not a natural occurrence. CI's shared machines could plausibly produce it by chance; that is not measured.

All 21 failures give CI's diagnosis: the same reasons and places, the panel at 0, "Discard" at 1,500 px, the heading focused. One figure differs, by 2 px sideways: the button's text is
drawn wider on CI's machine.

**Induced separately,** by holding the application's frames for 1.2 seconds in the page: the set-up fails every time, on both builds and versions. The trace shows the panel at
784, then `focus()` on the heading from the application, then the panel at 0.

## 5. Can a designer meet it?

With the frames held for 1.2 seconds, so that anything done falls inside the window:

| What the person does | Is it undone? |
|---|---|
| Scrolls by finger, or by wheel; drags the scrollbar | No |
| Presses Tab; types in a title, leaves it and scrolls | No |
| Touches with two fingers to pinch | No |
| Focus moved to a field by assistive technology, with no key event | No: it stays there |
| **Panel scrolled, or a field entered and left, with no key, press or wheel event at all** | **Yes:** back to the top, with the heading focused |

The last row was made by script. Some assistive technology may scroll without such events; none was tried. It would have to happen within the window after opening an
outline: about 30 ms here, 0.08 to 0.14 s at 4 times slower, 0.12 to 0.19 s at 6 times, 0.5 to 1.3 s at 20 times. Nothing authored is lost or changed and nothing is
discarded: the person is at the top and scrolls again.

**Product impact: negligible. Pilot A: no effect on its workflow and no new condition.** Its effect is on CI: it can fail any run by chance.

## 6. The smallest correction, tried in scratch

**Test set-up only: two waits, no change to the application** (`ev/correction.diff`). Before going on, the set-up waits for the focus move that the application is documented to make.

1. The outline: the heading has the focus, before the title is filled.
2. **A second control has the same race: "A data field's Remove".** Adding a field gives the focus back to "Add a data field…" a moment later. Its unchanged test failed too.

| Drawing slowed | Before | After |
|---|---|---|
| "Discard the outline", pinched to 3, both builds | 21 of 32 failed | 0 of 32 failed |
| "A data field's Remove", pinched to 2, candidate | 7 of 18 failed | 0 of 18 failed |

No assertion, limit, required press or place is changed, and no timeout, retry or skip is added. The waits use the suite's ordinary limit, and they add a check: the focus must arrive.

| Negative control, with the correction in place | Result |
|---|---|
| Something covers the button | Still fails: 2 of 2, "COVERED" at all six places |
| A build that never focuses the heading | Fails: 4 of 4, at the new wait. So keyboard focus is now protected |
| A build that focuses the heading again 1.5 s later (a real product fault) | Fails: 4 of 4. The correction does not hide it |

"Discard the outline" in every test of the file: 32 of 32 on each build. The whole file, with both waits, at normal load on the candidate: 318 passed.

**A change to the application was considered and is not proposed.** The focus helper could also give way to a scroll, or to focus that moved and was then lost. It serves many
places, and the application itself moves focus as dialogs close, so it could drop moves that keyboard users need. The benefit is the last row of section 5.

"Remove this screen…" also gets a late focus move, on the inspector. It did not move the panel, and its test passed 6 of 6 with drawing slowed. No wait is proposed.
Only the controls of this one file were surveyed.

## 7. What a correction would need

- The two waits, in `e2e/confirmations.ts` only, as one commit, with the record in CONFIRMATION-DIALOGS.md section 18.2 and the A8 list.
- The confirmations file at both versions; the two tests repeated with drawing slowed; the three controls again.
- One push and one full CI run. RO-2 can still fail that run: it stays unresolved.

## 8. Recommended disposition

Q2: **cause established, test set-up race, inherited; close it when the correction is merged.** The first failure (CSA-2) stays "very likely the same, not proven".

## 9. Files

`ev/` holds every run's log, the traces (`obs-*.jsonl`) and the correction. The probes are `q2-*.spec.ts` and `trace.ts`; the slowed drawing is `starve.py`; even load is `burn.mjs`.
