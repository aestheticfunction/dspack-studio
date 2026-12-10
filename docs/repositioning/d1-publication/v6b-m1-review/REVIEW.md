# V6b: targeted acceptance review of M1 and the retry's focus

**Verdict: ACCEPT** for PR #180 at `58842760483d40f7e8c28ba465af221c99a1c8b0`.

M1 is closed. There is no remaining M1 blocker. Section 7 lists six ordinary refinements; none is a merge
condition.

| | |
|---|---|
| Target | PR #180, head `5884276`, base `82a0f39` |
| CI | Run 48401376086 on the exact head: success |
| Previous independent review | `a688afc`, of `4631863` ([../v6b-review/REVIEW.md](../v6b-review/REVIEW.md)) |
| Reviewed here | `89f5353` (tests), `de009a3` (correction), `5884276` (record), V6b.md section 13, ACCEPTANCE.md section 7 |
| Scope | M1 and the retry's focus only. B1 to B6 and the V6 close items are not reopened |
| Method | Read the diff; built the three artifacts at the head; drove the experimental artifact with my own model stub, which records every request and holds a reply until released; ran the V6b spec locally at the head and its M1 tests against the build before M1 |
| Limits | Chromium on Linux only. No WebKit, no screen reader, no real device. Every model answer came from my stub; no paid call was made |

## 1. What M1 required

From ACCEPTANCE.md section 7, as the owner accepted it:

1. Try again repeats the operation that made the selected draft. A change is repeated against the draft it was made
   from, with that draft's context.
2. Try again never removes a draft that passed. When both pass, both stay.
3. Useful work is kept when a retry fails or is refused. An earlier draft is replaced only when it was refused or
   not drafted.
4. The words "better" and "either" go where they mislead.
5. The list tells an alternate draft from a changed one, without a version history.
6. A finished operation never takes focus from an editable control, or from a more recent navigation or focus
   change. The arrival is announced instead.

## 2. What is sent to the model

Evidence: `evidence/out/q01-what-is-sent.txt`. Each reply from my stub carried a different mark in its first
label ("Merchant ·M1", "·M2", …), so the screen sent back as context names the draft it came from.

| Exercise | What was sent | Result |
|---|---|---|
| Retry an initial request | A planning call with the original request, then a generation with the first draft's purpose pinned | **Repeats the request.** Both drafts stay; the new row says "Try 2" |
| Retry a successful change | No planning call. The source draft's request, the source draft's screen (M1), then the change. Not the changed draft (M3), not the other try (M2) | **Repeats the change against its source** |
| Retry a change that was not drafted | No planning call. The source's request and screen (M2), then the change | **Repeats it**, and takes the place of the row that was not drafted |
| Retry a change after its source was discarded | The discarded source's request and screen (M1), then the change | **Still repeats against its source** |
| Retry an older draft after a newer, unrelated draft passed | A planning call with the older draft's own request, not the newer one | **Repeats the older request** |
| Change an older passing draft | That draft's request and screen (M2), not the newest draft's | **Changes the draft selected** |
| Change a changed draft, then retry that | The changed draft's words and screen (M4), then the new change; the retry sends the same | **Repeats** |
| Retry a change after its source was kept as a screen (`q04`, case 12) | No planning call; the source's screen is sent | **Repeats** |

One observation on the first row, in section 7 (R5). It predates M1.

## 3. What a retry does to the drafts

Evidence: `evidence/out/q02-outcomes.txt`. The first draft was renamed "My expense form" and bound to a journey
as "A new last step" before each retry.

| First draft | Retry | What happened | Name and journey |
|---|---|---|---|
| Passed | Passed | Both stay. The new one is shown, with focus, as "Try 2". Either can be kept; keeping both made two steps | Carried to the new draft; the first keeps its own |
| Passed | Refused | The first stays, unchanged. The refused one is not added. A note beside the bar: "Trying again made a draft that did not pass the checks, so it was not added. This draft is unchanged." | Unchanged |
| Passed | Provider failure | The first stays. Note: "Trying again made nothing: the model could not make a screen this time. This draft is unchanged." A later retry that passes clears the note and is "Try 3" | Unchanged |
| Refused | Passed | The passing draft takes the refused one's place | Name is the proposed one; a refused draft has no name field |
| Not drafted | Failure | The request stays. Note: "… Your request is kept." | Request kept |
| Not drafted | Failure, then passed | The passing draft takes the request's place, as "Try 3" | Name is the proposed one |
| Refused | Refused | The newer refused draft takes the older one's place | No passing draft is involved |
| Passed, discarded while the retry was being made | Passed | The new draft is listed under Drafts and announced. It is not shown | Carried |

No passing draft was removed in any case. The notes carry `role="alert"`. The words "better" and "either" are in
neither the notes nor the experimental shell's source (`evidence/out/q05-words.txt`).

My case g did not run as written: it tried to keep a draft while its retry was being made, and Keep is disabled
until the retry settles. The error is left in the output.

## 4. Focus when a retry settles

Evidence: `evidence/out/q03-focus.txt` (18 cases) and `evidence/out/q04-followups.txt` (cases 01 to 11). In each
the reply was held, the designer did something else, and then the reply was released.

### 4.1 The cases asked for

| The designer was | After the retry settled | Verdict |
|---|---|---|
| Typing the name in the Inspector ("Expense cla", then "im") | Focus stayed. The field read "Expense claim". Same draft, same scroll | **Not interrupted** |
| Typing in Ask for a change | Focus and text stayed | **Not interrupted** |
| Typing in a field of the draft ("Acme", then " Ltd") | Focus stayed. The field read "Acme Ltd" | **Not interrupted** |
| On New… | Focus stayed on New… | **Not interrupted** |
| In the New… dialog, typing a request | Text and focus stayed. Escape returned focus to New… | **Not interrupted** |
| On another draft | That draft stayed selected and on the stage | **Not interrupted** |
| On an example | The example stayed selected | **Not interrupted** |
| Walking a journey | Still walking, same step, focus on its heading | **Not interrupted** |
| In Compositions | Stayed in Compositions. Back in Build, the first draft was still selected | **Not interrupted** (but see R1) |
| At 390 × 844, typing the name in the Inspector sheet | Focus and text stayed; the sheet stayed open | **Not interrupted** |
| Waiting, focus still on Try again | The new draft was shown, with focus | As designed |

The selected document, its title, the stage's scroll position and the typed text were unchanged in every "not
interrupted" row. When I selected another draft, focus moved from its row to its article; that is the selection's
own focus move, and it had finished before the retry settled (`q04` case 01).

### 4.2 The announcement

When the new draft is not shown, a sentence is put in a status region: "Another draft of “Expense report for
approval” is ready: try 2. It is listed under Drafts, not kept." The region has `role="status"` and
`aria-live="polite"`, and it is in the page before any message, so a change to it is announced. Focus does not
move. A failed retry on a draft that is not shown is announced the same way, and the note waits beside that
draft's bar.

I could not listen to it: no screen reader was available. Section 7 (R3) has three small gaps.

### 4.3 "Focus is nowhere"

The rule in the code: the new draft is shown only if the retried draft is still the one selected, and focus is on
Try again or on the page body.

**Can it override a more recent navigation? Not one that changes the selection or the page.** With another draft
selected and focus then dropped to the body, the new draft was announced and not shown (`q04` case 05). Leaving
for Compositions unmounts the workspace.

**It can change the selection beneath something the designer opened**, when focus is on the body:

- With the New… dialog open and focus forced to the body, the stage behind the dialog switched to the new draft
  (`q04` case 04, `screens/q04-04-…`). Focus was not moved out of the dialog, and nothing typed was lost.
- At 390 × 844 with the Inspector sheet open and focus forced to the body, the sheet switched to the new draft
  (`q04` case 06).

I had to force both. In Chromium a click on plain text in the dialog, the Inspector or the stage puts focus on
that panel, which counts as "the designer moved", and the dialog and the sheets take focus when they open.

**Not verified: WebKit.** Safari does not focus a button, checkbox or radio when it is clicked. There, a click on
such a control inside the draft would leave focus on the body, and the new draft would take the stage while the
designer is using the old one. I expect this from the rule; I could not run it. The old draft stays in the list
and no typed text is involved, because text fields do take focus.

This is a refinement for the V6 close's deferred-focus correction, not an M1 blocker (R2).

## 5. How drafts are presented

Evidence: `q04` case 12, `screens/q01-rows-…`, `screens/q04-12-…`. The implementation's two new screens match my
own captures.

- **Labels.** A row's second line reads "Try 2", "Changed: add a field for the cost centre", or "Try 2 · Changed:
  …". A change that was not drafted is named after its source, with "Not drafted · Changed: …".
- **The Inspector** of a changed draft is headed "You asked to change it", quotes the change, and adds "A change
  to “Expense report for approval”." The draft's accessible name ends ", try 2".
- **Independent.** With two passing alternates I renamed one and bound it to a journey; the other kept its own
  name and "No journey". I changed the older one: the request carried the older draft's screen and not the newer
  one's. I discarded one: the others stayed. I kept one: the changed draft stayed a draft, and Try again on it
  still repeated the change.
- **No claim of "better".** A draft's status says "Passed every check" and nothing more. Neither alternate is
  marked preferred, and the new one is "listed under Drafts, not kept". The newer one is selected when the
  designer is waiting, as the owner's rule says.

The lightweight distinction holds while the designer stays in Build. I do not recommend a version history. R1 and
R4 are the two places where the labels fall short.

## 6. Test integrity and isolation

**Failing first.** The implementation's evidence shows eight failures and one passing guard against `4631863`. I
reproduced it: the head's tests against my own build of `4631863` gave the same eight failures, for the same
reasons, and the same guard passing (`evidence/out/local-failing-first.txt`). At the head, all 34 tests in the
file pass locally (`evidence/out/local-v6b-spec.txt`).

**The eight new tests** assert what M1 is about. They count planning calls, look for the source's request and
screen in what was sent, check that three rows stay distinct, check row labels, check focus and typed text after a
held reply, and check the status region. The two focus tests each failed first on `toBeFocused`.

**Test 29.** Three lines were removed across the whole change, all in test 29: its title, and two assertions that
the first draft was gone after a successful retry. They now assert that the first draft is still listed and that
there are two rows. That is the accepted change in behaviour, asserted in the opposite direction; nothing else in
the test was loosened. No `skip`, `only`, `fixme` or retry setting was added.

**CI at the exact head** (`evidence/out/ci-48401376086-extract.txt`): experimental 640 passed and 3 skipped, eight
more than the 632 at `4631863`; web 109; smoke 81; agent mode 82; local 56; composer unit tests 1,222.

**Default artifact** (`evidence/out/isolation-default-artifact.txt`). Against my build of `4631863`, the default
build at the head has the same application chunk, byte for byte. The runtime chunk differs by 17 bytes, the names
of three local variables. The pages differ only by that chunk's hash and build ids. This matches the stated
claim. Against `main`, the application chunk is 269 bytes larger, as before M1. None of M1's new strings or test
ids is in the default build.

**Marker checks** at the head (`evidence/out/isolation-marker-checks.txt`): the default artifact is clean of 98
markers; the local artifact carries all four runner markers and the experimental artifact none. The local-only
boundary is unchanged.

**Performance gates.** Limits and mounted counts are unchanged. The ratios in CI were 1.12 and 1.62 against limits
of 1.35 and 2.1.

## 7. Refinements

None of these blocks the merge. In none of them is a draft, a name or typed text lost.

| | Refinement | Where it fits |
|---|---|---|
| R1 | **Try labels and the settling rule live in the Build page's own state.** After a visit to Compositions and back, "Try 2" is gone, two rows read the same, and numbering starts again (`q03` case 08, `q04` case 10, `screens/q04-10-…`). A retry that settles while the designer is away is not settled by the rule: a refused result is listed as "Did not pass", a refused original is not replaced, and nothing is announced (`q04` cases 08, 09). Keep the try number on the draft's own record and settle from there | Within V6, with B5 (names) |
| R2 | **Decide "waiting" by what the designer did, not where focus is.** Show the new draft only if there was no pointer or key action since Try again, and never while a dialog or sheet is open (section 4.3). Verify in WebKit | V6 close, deferred focus |
| R3 | **The announcement.** The same sentence twice is announced once: a second identical failure does not change the region (`q04` case 11). The region is never cleared. It is for screen readers only: at phone width the list is closed, so a sighted designer who was typing sees no sign that the retry finished. It quotes the name as typed at that instant ("Expense cla") | V6 close, deferred focus |
| R4 | **Say which try is on the stage.** Only the list row and the accessible name say "Try 2"; the caption and the Inspector do not, and "A change to “name”" cannot tell same-named drafts apart. At phone width nothing visible says it (`screens/q04-07-…`). A try number in the caption and the source line is enough | Within V6, with B5 |
| R5 | **A retried first request plans again.** It keeps the first draft's purpose and takes the new plan's restatement. If the plan answers differently the second time, the two disagree, and one planning call is spent for nothing. Reuse the first plan's restatement. The same code was in `4631863`; M1 did not add it | Within V6 |
| R6 | **A refused draft retried while focus is elsewhere on it.** The passing draft joins and the refused one stays (`q03` case 15); with another draft selected it replaces it (case 16). Both are safe; they differ | V6 close, deferred focus |

In R5 my stub changed its plan answer between calls on purpose, to detect an unfaithful retry. A real model would
usually answer the same way twice.

## 8. Evidence and provenance

- `evidence/out/`: probe outputs, the local spec runs, the isolation comparisons and the CI extract.
- `evidence/scripts/`: the probe scripts and my static server, as `.txt`.
- `screens/`: eleven captures from my own runs, named by probe and case.
- `evidence/SHA256SUMS`: hashes of every file above.

Builds: experimental, local and default at `5884276`; the comparison builds of `4631863` and `main` (`82a0f39`)
are the ones made for the previous review. Probes ran at 1440 × 900 and 390 × 844, dark appearance, shadcn/ui.

Errors of mine, left in the outputs: case g of `q02` (above); in `q03` cases 09 and 10 my clicks landed on a
focusable panel and a field, not on "nowhere", so `q04` cases 02 to 06 repeat them with focus dropped by script.

No implementation code was changed. Nothing was merged or deployed.
