# Project Deletion Safety (IS-RL-10), targeted revisions — second independent acceptance review

Pull request #201 of `aestheticfunction/dspack-studio`, draft, at the exact head
`536efd1e722ac379391daddfc7440d072928d0a7` (branch `claude/zealous-feynman-l46w63`, base `main` at
`b7c2a666817ffbbd9dca0f8e25c46aba9a3b1990`). Reviewed on 24 December 2026.

This follows my review of the same pull request at `172449a`, published at `c0aeca0` in
[../project-deletion-safety-review/](../project-deletion-safety-review/). Its verdict was TARGETED REVISIONS
REQUIRED, with two revisions: PDS-TR-1 (a press repeated three times or more at one place must leave the data
unchanged just below the application bar and near the top of a pinched page) and PDS-TR-2 (the record corrected by
addition). The owner accepted that verdict and authorized those two revisions only (`functional/A6-DECISIONS.md`,
section 33). The pull request now carries eight more commits, and this review is limited, as asked, to PDS-TR-1,
PDS-TR-2 and whether what was accepted before still holds.

Read for this review: the eight commits since `172449a`; the source and the spec they touch; sections 17 to 29 of
`functional/PROJECT-DELETION-SAFETY.md`; section 33 of `A6-DECISIONS.md`; section 7.56 of `ROADMAP.md`; the
evidence in `functional/project-deletion-safety-revisions-evidence/`; the pull request's description; the CI run at
the head. Those paths are the pull request's. This review is published on its own branch from `main`, where they do
not exist yet.

I was asked seven things, and section 1 answers each. Everything below that is stated as observed was run or read
by me. **[run]** marks what I executed; **[read]** what I read from the repository, from GitHub or from Cloudflare.
Outputs are under `outputs/`, the probes that produced them under `probes/`. What I did not establish, and my own
errors, are in [LIMITATIONS.md](LIMITATIONS.md).

Words used below. "The record" is `PROJECT-DELETION-SAFETY.md`. "The head" is `536efd1`. "`172449a`" is the head I
reviewed first. "`00bf1b1`" is the correction as first made in this round: a cancel puts the page back, and project
cards still lift under the pointer. "Remove" is the button on a project's card; "Remove it" and "Keep it" are the
two buttons of the question it opens; "asking" is the first press on Remove, which opens the question. "A cancel"
is the question closed by "Keep it", by Escape, by Enter on "Keep it", or by a press on the bare page.

## 1. Verdict

**ACCEPT.**

PDS-TR-1 and PDS-TR-2 are resolved at `536efd1`, and what I accepted at `172449a` is preserved. F-1 does not occur
in any of its places: 0 of 2,310 sequences under the application bar where 61 did, 0 of 1,230 on a pinched page
where 22 did. At the head, no project was removed by anything but a deliberate "Remove it" in any sequence of
this review.

**One finding goes with this verdict, and the owner should read it before acting on it (G-1, section 6.1).** The
record sets apart, as retained limitation PDS-RL-10, the case in which the first press on Remove also closes
something else, and says that in its 160 sequences none reached another control or changed anything. With a
**Rename field left open**, that is not so:

- A finger-wide tap 2 to 4 px above Remove asks; after a cancel, Remove stands 5 px lower than when it was tapped;
  the third tap at the same place is given to Duplicate or Export. 18 of 124 such sequences: copies were made in
  11 of them and a file downloaded in 7. This is F-1's form, in a state F-1 was not found in.
- Pressed *inside* Remove, it did not happen: 0 of 1,011 sequences that asked, and 0 of 149 in a second probe.
- If the project's name runs to three lines or more, closing the field moves Remove out from under the first press
  altogether. Nothing is asked, and the presses that follow at that place make copies: 26 of 324 sequences, five
  copies each. `172449a` does exactly the same (26 of 324). At `main` the movement is the same and the outcome
  worse: the same presses **removed the project in 190 of 324**.

I do not hold this to be a material unresolved defect of the correction, for four reasons. Nothing is removed. The
cause is a Rename field that moves the page as it closes, which is `main`'s and not the question's. This round
neither introduced it nor made it more frequent (7 sequences against 46 at `172449a`, in the run that has both).
And PDS-TR-1, as my first review wrote it, named the band below the bar and the top of a pinched page, and both
are resolved in every sequence in which the page was not scrolled between the presses.

**It is a judgement, and it is the owner's to overrule.** The owner's authorization asks that repeated taps at
Remove's place "do not duplicate or export a project after the question was cancelled", with "the original
acceptance criteria, not weakened", and PDS-AC2 counts a tap up to 15 px outside Remove. Read as covering a list
with a Rename field open, that criterion is not met, and on that reading the verdict would be TARGETED REVISIONS
REQUIRED, with one revision: that case corrected or expressly retained, and the record's PDS-RL-10, PDS-AC2 and
PDS-AC13 completed by addition. I read it as the plan, the candidate and my first review all tested it, on a list
with nothing else open. Whichever reading the owner takes, the record's account of PDS-RL-10 is narrower than what
I measured and should be completed by addition; section 13 carries that.

**And one consequence of a decision (G-4, section 4.6).** A deliberate scroll is not overridden, as asked. So when
the page is scrolled by 2 px or more between the first press and the cancel, it is left where it is; and in the
band below the bar, where asking has moved the page, a third tap at the first place can then be on the button
above, as at `172449a`. With the page moved 12 px in between: 9 of 108 sequences there, 0 of 108 lower in the
window, none by mouse, no project removed. I record it as what that decision costs, not as a defect, and A8 should
try it with a page still coasting from a flick.

### The seven points

| | Asked | Found | Section |
|---|---|---|---|
| 1 | F-1 resolved, by my original probes: below the application bar, edge taps, pinch zoom | **Yes.** Under the bar: 2,310 sequences of six presses at 17 sizes, 0 reached another control (61 at `172449a`), 0 stored differences (35). Pinched: 1,533 sequences, 0 removed, 0 sideways; of 1,230 of six taps, 0 reached another control (22). Repeated presses and edge taps: 14,592 sequences at 22 sizes, 0 removed, nothing changed after a press that had asked. The candidate's spec: 103 of 103 here, twice; its 24 failing-first tests fail at `172449a` here, the same 24 | 3 |
| 2 | The cancel restores the position without overriding a deliberate scroll or disturbing the focus | **Yes.** After "Keep it", Escape, Enter or a press on the bare page, Remove stood where it was pressed in 672 of 672 leaves (167 of 670 at `172449a`), and in 198 of 198 on a pinched page (81 of 192). After a deliberate scroll the page is left alone, except to bring Remove into view when the cancel gives it the focus and it would otherwise be out of sight: by the least that does so, and never when it was in view. The focus is on Remove after every such cancel. What leaving the page alone costs is G-4 | 4 |
| 3 | The card's lift removed resolves the further defect; reduced motion intact | **Yes.** A project's card no longer rises under the pointer; every other card still does; under reduced motion nothing moved before and nothing moves now. With the card lifted at the first tap, a later tap reached Duplicate or Export in 15 of 51 sequences at `172449a` and at `00bf1b1`, and in 0 of 43 at the head. The candidate's D19 fails 4 of 4 at both earlier builds here and passes at the head | 5 |
| 4 | The remaining movements, the 33.5 px and the control discrepancies: accurately classified? Any a material unresolved defect? | **Accurately classified in kind; PDS-RL-10 understated in extent** (G-1, above). The 33.5 px: accurately called unexplained; not random; not reproduced by me; no data reached. The two controls: accurately recorded; here each fails the same tests from either source. **None is, in my judgement, a material unresolved defect**; G-1 is the one the owner should weigh | 6 |
| 5 | PDS-AC2 satisfied; the record corrected by addition, accurately | **On a list with nothing else open, yes, in both clauses.** With a Rename field open, its first clause holds and its second does not (G-1). PDS-TR-2's three corrections are made, by addition, with nothing earlier edited, and every figure in them is right. The record is incomplete in one place: PDS-RL-10, and the rows that should refer to it | 7 |
| 6 | Protection against accidental deletion, deliberate deletion, cancelling, accessibility and storage preserved | **Yes.** Deliberate use: 200 checks of 200. Storage after a deliberate removal: byte for byte `172449a`'s and `main`'s. "Remove it" pressed again: exactly one project removed in 704 of 704. Windows with scrollbars: 0 of 2,860. axe: nothing with the question open that is not there with it closed | 8 |
| 7 | Exact-head CI, regression, artifact boundaries, evidence integrity, production | **Verified.** One CI run at the head, one attempt, passed; RO-2 did not occur, which explains nothing. The default artifact's suites here: 234 passed of 234. The eleven controls of this round: each caught here, by as many tests as the record has. Default artifact: one chunk differs from `main`'s, in the Projects view only; experimental and local-only unchanged. 70 manifests, 6,633 files, all verify; my first review is in the pull request byte for byte. Production serves `main`; nothing of this pull request is deployed | 9, 10 |

RO-2 is unresolved and I claim no cause. Every A8 obligation is preserved and none is discharged. No performance
threshold is recalibrated. PDS-RL-7 is retained for the consolidated confirmation assessment (section 12).

Nothing here was corrected by me. Pull request #201 and its branch are untouched; nothing was merged, deployed or
activated; no destructive test was run against production; no other increment was begun.

## 2. What was reviewed, and how

### 2.1 The change [read; `outputs/identity/scope.txt`]

Eight commits after `172449a`, all on the pull request's branch:

| Commit | |
|---|---|
| `db7a6ef4` | My first review, preserved in the pull request |
| `6fc3c414` | The plan for the two revisions, and the owner's authorization (A6-DECISIONS, section 33) |
| `06c30f1a` | Tests, failing first |
| `00bf1b11` | The correction: a cancel puts the page back |
| `4b1aaab5` | Tests holding three calls that no test held |
| `68e0e79c` | Test D19: presses in the gap just above Remove, with motion as most people have it |
| `8029ce96` | The second correction: a project's card does not lift under the pointer |
| `536efd1e` | The record and the evidence |

Outside `docs/`, two files: `apps/composer/app/views/projects-view.tsx` (56 lines in, 23 out) and
`e2e/composer-project-deletion.spec.ts` (347 lines in, none out). Under `docs/`, 485 files added and 3 records
extended; no line under `docs/` is deleted.

### 2.2 What I ran

I built the default, experimental and local-only artifacts from the head, and served the default one on loopback.
Beside it I served the artifact I had built from `172449a` for the first review, an artifact of the correction as
first made (`00bf1b1`'s source), the control builds of sections 6.3 and 9.2, and, for probe 12, the artifact I
had built from `main`. Every destructive step was taken
on disposable projects the probes seed into a fresh browser profile on those loopback servers. Nothing else was
pressed anywhere.

| | Probe | Purpose here | Section |
|---|---|---|---|
| 1 | `rv-repeat.mjs`, unedited | Remove pressed again at one place, middle and edges, 22 sizes | 3.3, 8 |
| 2, 6 | `rv-pinch.mjs`, `rv-pinch-trace.mjs`, unedited | The page pinched larger | 3.2 |
| 3 | `rv-deliberate.mjs`, unedited | Deliberate removal, cancelling, focus, keyboard, axe, storage | 8 |
| 4 | `rv-twice.mjs`, unedited | "Remove it" pressed again and again | 8 |
| 5 | `rv-reflow.mjs`, unedited | Windows whose scrollbars take room | 8 |
| 7 | `rv-under-bar.mjs`, unedited | Six presses with Remove just below the application bar: the probe that found F-1 | 3.1 |
| 8 | `rv2-again.mjs`, new | Presses at one place with the state read after every press; used for the gap above Remove, for another question or Rename field open, for a page at another size, and for a page moved under the hand | 4.6, 5.2, 6.1, 6.2 |
| 9 | `rv2-put-back.mjs`, new | One press, then sixteen ways of leaving the question: where the page, Remove and the focus end | 4 |
| 10 | `rv2-hover.mjs`, new | What a card does under the pointer, under both motion settings | 5.1 |
| 11 | `rv2-d1-trace.mjs`, new | The candidate's test D1, step by step, on two of its controls | 6.3 |
| 12 | `rv2-rename-open.mjs`, new | A Rename field left open on a project whose name takes one to five lines, and Remove pressed six times inside it; at the head, `172449a` and `main` | 6.1 |
| 13 | `rv2-card-heights.mjs`, new | What closing a Rename field does to a card's height | 6.1 |
| 14 | `rv2-lifted-first.mjs`, new | Six taps just above Remove with the card lifted at the first | 5.2 |

The candidate's spec I ran as it is at the head, against my own builds. CI, the pull request, the record and
production I read.

### 2.3 What I reused

Where the first review's evidence answers a question that this round's change cannot have altered, I rely on it and
say so: the failure of the form before `172449a` on a pinched page (section 3.2); the artifacts built from `main`
and from `172449a`, against which the head's are compared (section 10.2); `main`'s behaviour, for contrast; and
what a deliberate removal left in storage at `172449a` and at `main`, with which the head's is compared byte for
byte (section 8).

## 3. F-1 is resolved (point 1)

F-1 was: with Remove a little below the application bar, a first press asked and moved the page; a second press
reached "Keep it" and cancelled; the page stayed where asking had moved it; and a third press at the same place of
the screen reached Duplicate or Export on the same card. 61 of 2,310 sequences at `172449a`, and 22 of 1,260 on a
pinched page. No project was removed, but stored data changed.

I ran the probes that found it again, **unedited**, against an artifact I built from the head. They are the files
published with the first review, byte for byte (`probes/rv-*.mjs`; `outputs/identity/probes-unchanged.txt`).

### 3.1 Presses repeated just below the application bar [run; `outputs/under-bar/summary.txt`]

Probe 7 (`rv-under-bar.mjs`): six presses at one place, with Remove's top at 15 offsets from 3 to 45 px below the
bar's foot (below the window's top where the bar scrolls away), by a 16 px contact, a narrow tap and the mouse, at
17 sizes, on three cards.

| | `172449a` (first review) | **The head** |
|---|---|---|
| Sequences of six presses | 2,310 | 2,310 |
| A project removed | 0 | **0** |
| A press reached a control other than Remove and the question's own | 61, at 8 sizes | **0** |
| Stored records differed afterwards | 35 | **0** |

By kind of press, 770 each: a finger-wide contact 53 before and 0 now; a narrow tap 8 and 0; the mouse 0 and 0.

The cause is gone, not only its effect. In the same data, every press that cancelled by reaching "Keep it" was
followed by the page standing where it had begun: 2,061 of 2,061 at the head, with no measurable difference; at
`172449a`, 407 of 1,981, and up to 31 px away (`outputs/under-bar/after-cancel.txt`). In the other sequences at the
head asking moved the page and no later press cancelled, because the later presses met the question's own words;
the question stayed open and nothing changed.

### 3.2 Pinch zoom [run; `outputs/pinch/summary-revised.txt`, `outputs/after-keep/`]

Probe 2 (`rv-pinch.mjs`), with the first review's parameters: nine sizes, three spreads each, Remove placed in the
middle, at and cut by either edge of what is seen, near the top and near the bottom; taps, double-clicks and Enter
twice; and six taps at one place.

| | `172449a` (first review) | **The head** |
|---|---|---|
| Sequences placed, all of which asked | 1,573, at scales 1.2 to 3.5 | 1,533, at scales 1.2 to 3.6 |
| A project removed by two presses | 0 | **0** |
| A project removed by six presses | 0 | **0** |
| What is seen moved sideways on asking | 0 | **0** |
| "Remove it" within a finger's reach of the pressed place | 0; at least 98.8 px to the side | **0**; at least 87.6 px to the side |
| Of the sequences of six taps, a tap reached another control | 22 of 1,260, all with Remove near the top | **0 of 1,230** |
| Stored records differed afterwards | 18 | **0** |

The pinch is made by fingers the browser emulates, and does not land on the same scale each time, which is why the
counts of placed sequences differ (LIMITATIONS, "The pinch"). The failure that the form before `172449a` showed
(`e893916`: 42 of 454 removed) I reproduced in the first review and did not run again: that form is not in the pull
request's head, and D14, which holds it, passes (section 9.1).

**After "Keep it", on a pinched page** [`outputs/after-keep/summary-revised.txt`, `summary-back.txt`]. The first
review's trace (`rv-pinch-trace.mjs`, unedited) records where everything stands in what is seen after each tap of a
six-tap sequence, at four sizes and two spreads of the fingers, with Remove near the top of what is seen and at
mid-height.

| | At `172449a` | **At the head** |
|---|---|---|
| Sequences of six taps | 81 | 83 |
| With Remove near the top, a later tap reached another control | 9 of 45 | **0 of 47** |
| Stored records differed afterwards | 8 | **0** |
| Times Remove was shown again after a tap on "Keep it" | 192 | 198 |
| Of those, Remove within 1 px of where it stood before the first tap, down and across | 81; up to 38.0 px away | **198; 0.0 px in every one** |
| The focus then on Remove | 192 | **198** |

On asking, what is seen moved up or down by as much as 112 px of the screen at the head (106 px at `172449a`), and
never sideways. After "Keep it" it moved back by the same amount. That is the failure of the earlier form and the
ground of F-1 on a pinched page, both gone: the page is put back in the units of what is seen, not of the window.

### 3.3 Edge taps and ordinary repeats [run; `outputs/repeat/summary-revised.txt`]

Probe 1 (`rv-repeat.mjs`): at 22 sizes and five cards, with Remove in the middle of the window, right under the
bar, at the window's bottom edge and cut by it.

| | Sequences | Asked | A project removed | Stored records differ after a press that had asked |
|---|---|---|---|---|
| Mouse: two presses, a double-click, two slow presses, four presses | 4,400 | 4,400 | **0** | 0 |
| Taps in the middle; five taps | 1,980 | 1,958 | **0** | 0 |
| **Edge taps**: 2 px inside each edge; 3, 8, 12 and 15 px outside each edge; 9 px outside each corner; five taps 12 px outside the left edge; a narrow and a 16 px contact | 7,222 | 5,103 | **0** | 0 |
| Keys: Enter, Space and the numeric Enter twice; Enter twice 600 ms apart; Enter then Space; Enter and Space five times and held | 990 | 990 | **0** | 0 |
| **All** | **14,592** | 12,451 | **0** | **0** |

- **No sequence removed a project**, as at `172449a`.
- **No press after the first reached "Remove it" or any other control.** In the 11,461 sequences by mouse and by tap
  that asked, the second press reached "Keep it" in 8,470, the question's words or its row in 1,728 and no control in
  1,263. The third and later presses reached Remove (1,154), "Keep it" (647), the question's words (267) or no
  control (102), **and nothing else**.
- **"Remove it" was never near the pressed point**: at least 57.7 px to the side by mouse and 42.8 px by tap, the
  same two figures as at `172449a`, and within the browser's 16 px reach in no sequence. The correction did not
  touch the placement.
- **Where a tap did not ask, it had not pressed Remove.** 400 tap sequences changed what is stored, none of them
  after asking: the same count as at `172449a`. In each, a tap from above Remove's top edge was given to Duplicate,
  the button above it where the row wraps, and made a copy. That is a press of Duplicate (section 7.1).
- **Fewer taps from outside an edge are given to Remove at the head**: 7,061 of the 9,202 tap sequences asked, where
  7,295 did at `172449a`. The difference is in four kinds of tap, each of which my probe happens to aim at a limit:
  8 px outside the left or right edge, which is the facing edge of the neighbouring button, and 15 px above or
  below, which is 1 px inside the browser's reach for a 16 px contact. At such a place a tap is given to Remove, to
  the neighbour or to neither on the strength of a pixel, and a card that stood 2 px higher under the pointer at
  `172449a` no longer does. Of two taps there, the first often reaches no control and the second Remove, at both
  builds (460 sequences at the head, 490 at `172449a`): the same two states, one press later. I did not establish,
  kind by kind, why each count moved as it did. None of these sequences removed anything, and none changed anything
  beyond the 400 above.

Probe 1's places under the bar are 2 px below it. The band where F-1 was is section 3.1's.

### 3.4 The candidate's own tests of it [run; read]

The candidate added D15 (ten presses with Remove 0 to 48 px below the bar, by a finger-wide and a narrow tap at
eight sizes and by the mouse at two: 18 tests) and D16 (ten taps on a pinched page, wherever Remove is: 5 tests). In
my run of the spec at `172449a` 11 of D15's tests and 2 of D16's fail, and all pass at the head (section 9.1). The tests assert what PDS-TR-1 asked: that every
press reaches Remove, the question's own, or nothing, and that every stored record is byte for byte what it was.
PDS-TR-1 also asked for a control that takes the correction away: n01 does, and it is caught (section 9.2).

## 4. What a cancel does to the page and to the focus (point 2)

### 4.1 What changed [read]

At `172449a` asking moved the page to bring the question clear of the bar or of the window's bottom edge, and a
cancel left it there. That is F-1's cause: Remove came back somewhere else, and the next press at the same place of
the screen met whatever had come there.

At the head a cancel undoes the move. When Remove is pressed the card's place on the screen is recorded; when the
question has opened it is recorded again. On a cancel, if the card still stands where it stood once the question had
opened (to within 1 px), the page is scrolled so that the card stands where it stood when Remove was pressed. If it
does not, the person has moved the page and it is left where they put it; then, only if the cancel gives the focus
back to Remove ("Keep it", Escape, Enter), Remove is brought into view by the least movement that shows it. The
focus is given with `preventScroll`, so that the browser does not move the page for it. Leaving by Tab or by another
control is not a cancel and moves nothing.

The card's place "when Remove was pressed" is read when the press's click arrives, not when the pointer goes down.
On a list with nothing else open the two are the same place. Section 6.1 is about when they are not.

### 4.2 Remove stands again where it was pressed [run; `outputs/put-back/summary.txt`]

Probe 9 (`probes/rv2-put-back.mjs`, new for this review) presses Remove once, by mouse and by tap, with it standing
21 and 39 px below the bar's foot, in the middle of the window, and 2 px above the window's bottom edge; then leaves
the question in one of sixteen ways and reads where Remove stands, how far the leave moved the page, whether Remove
can be seen, and where the focus is. Eight sizes, two cards. I ran it at the head and, for contrast, at `172449a`.

| The question left by | Head: Remove within 1 px of where it was pressed | `172449a` |
|---|---|---|
| "Keep it" | 112 of 112 | 29 of 111 |
| Escape | 112 of 112 | 23 of 111 |
| Enter on "Keep it" | 112 of 112 | 50 of 112 |
| a press on the bare page | 112 of 112 | 0 of 112 |
| "Keep it", after a scroll there and back | 112 of 112 | 37 of 112 |
| "Keep it", after a scroll of 1 px | 112 of 112 | 28 of 112 |
| **all six** | **672 of 672, none off by any measurable amount** | 167 of 670, up to 59.6 px off |

Asking had moved the page in 372 of the head's 672, by up to 57 px. Nothing stored differed after any of the 1,784
leaves at the head; the page moved sideways in none; the question closed in all.

Probe 7's own data say the same from the other side (`outputs/under-bar/after-cancel.txt`): of the presses in its
2,310 sequences that reached "Keep it", the page then stood within 1 px of where it began after **2,061 of 2,061**
at the head, and after 407 of 1,981 at `172449a`.

### 4.3 A deliberate scroll is not overridden [run; `outputs/put-back/summary-no-anchoring.txt`]

A browser moves the page by itself when something above what is seen changes height (scroll anchoring), and a
question that closes changes its card's height at narrow sizes. So that what moved the page could be told apart, I
ran the probe again with scroll anchoring switched off in the page: 1,146 leaves at five sizes. What remains is the
product's doing, or the browser's when the focus goes to a control that is out of view.

| After the person scrolled, the question left by | Leaves | The page moved | Of those, Remove would otherwise have been out of view | Moved though Remove was in view | Left out of view |
|---|---|---|---|---|---|
| "Keep it", after 60 px down (wheel or finger) | 72 | 22 | 22 | 0 | 0 |
| "Keep it" or Escape, after 60 px up | 72 | 20 | 20 | 0 | 0 |
| Escape, after a window's height down | 72 | 42 | 42 | 0 | 0 |
| Escape, after a window's height up | 72 | 60 | 60 | 0 | 0 |
| Escape, after three presses of the Down key | 72 | 24 | 24 | 0 | 0 |
| "Keep it", after 2 px | 72 | 0 | – | 0 | 0 |
| a press on the bare page, after 60 px down | 72 | **0** | – | – | – |

In each of the 168 leaves in which the page moved, it moved no further than it took: Remove ended with its top at
the bar's foot, or its bottom 12 px above the window's bottom edge. After every one of the 432, the focus was on
Remove and Remove could be seen and pressed.

So the page is moved after a deliberate scroll in one case only: the cancel hands the focus to Remove and Remove is
not in view. That is focus management, and the alternative is a focus the person cannot see. `172449a` did the same
through the browser's own scrolling for a focused element, less exactly: in the first run, with anchoring on,
it left Remove with the focus but out of view after "Keep it" in 18 of 112 (`outputs/put-back/summary.txt`), and the
head in none. A cancel that gives the focus to nothing (a press on the bare page) moved the page in 0 of 72.

The 2 px row shows where the line is drawn. A scroll of 1 px is within the tolerance and the page is put back; a
scroll of 2 px counts as the person's and the page is left. Section 4.6 looks at what that costs.

### 4.4 Leaving without cancelling [run; `outputs/put-back/leaves-compared.txt`]

Leaving by Tab, or by pressing another card's Rename, is not a cancel, and the code moves nothing for it. The page
does move in some of those leaves, at both builds: the browser brings the newly focused control into view. I paired
each such leave at the head with the same leave at `172449a`.

| Left by | Pairs | The page moved by the same amount (within 1.5 px) | 2 px apart | Further apart |
|---|---|---|---|---|
| Tab | 112 | 108 | 4 | 0 |
| another card's Rename | 104 | 82 | 22 | 0 |
| Tab, after a scroll of 60 px | 112 | 100 | 0 | 12 |

The 2 px is the lift (section 5): the card under the pointer stood 2 px higher at `172449a`. The 12 are by touch at
three narrow sizes, and differ by 5 to 24 px, which is what the card loses in height when its question closes: the
browser's scroll anchoring acted at the head and not at `172449a`. With anchoring off the head moved the page in
none of those 12.

### 4.5 The focus [run]

After "Keep it", Escape and Enter the focus was on the card's Remove in every leave of both runs (1,784 with
anchoring, 1,146 without), and after a press on the bare page it was on the page, as before. While the question is
open the focus is on "Keep it", so that a repeated or held key cancels: probe 3's checks of this pass unchanged
(section 8). No leave moved the page sideways.

### 4.6 The tolerance: a scroll of 2 px [run; `outputs/put-back/summary.txt`, `outputs/nudge/`]

The correction tells a person's scroll from none by where the card stands when the cancel arrives, against where it
stood once it had asked: more than 1 px apart, and the page is taken to be where the person wants it. Probe 9 has a
row on each side of that line.

| Between asking and "Keep it" | Leaves | Remove then within 1 px of where it was pressed | Furthest from it |
|---|---|---|---|
| A scroll of 1 px | 112 | 112 | 0 px |
| A scroll of 2 px | 112 | 8 | 59 px |

Asking had moved the page in 62 of each 112. After the scroll of 2 px the product moved the page in none of the 72
leaves of the run without scroll anchoring (section 4.3); where it moved at all in the 112, the browser moved it as
the card lost its question.

So a movement of 2 px between the first press and the cancel leaves Remove where asking put it, which is where
`172449a` left it every time, and a third press at the first place is then a press somewhere else. That is F-1's
ground, kept on purpose for the case in which the person has moved the page (PDS-D10), and I think the decision is
right: the other choice moves a page out from under a hand that has just moved it.

**What follows from it, measured** (`outputs/nudge/summary.txt`). Probe 8 moved the page by 12 px, one way and
the other, between the first press and the rest, at three sizes, by mouse, a narrow tap and a 16 px contact, with
Remove at two places under the bar, at mid-height and at the window's foot: 216 sequences of six presses, every
one of which asked.

| | Sequences | A later press reached Duplicate or Export | Stored records differed | Remove after the cancel, from where it was pressed |
|---|---|---|---|---|
| Remove 21 or 39 px below the bar | 108 | **9**, all by touch | 7 | 1 to 29 px, the 51 times it was shown again |
| Remove at mid-height or at the window's foot | 108 | 0 | 0 | 5 to 50 px, the 96 times it was shown again |
| By mouse, anywhere | 72 | 0 | 0 | |

No project was removed. So where asking has to move the page, a scroll of 2 px or more before the cancel brings
F-1 back as it was at `172449a`: the page is not put back, Remove stands where asking left it, and a third tap at
the first place can be on the button above. Lower in the window Remove is displaced as far or further (at the
window's foot asking moves the page too), and no press reached another control: what stands at the pressed place
there is the card's own text or the next card's, not a button.

What it would take in use is a scroll made between two presses at one place: a wheel turned or a finger drawn in
the fraction of a second between them, or a page still coasting from an earlier flick when Remove is first tapped.
The second is real on a phone and cannot be shown by this browser's emulation; it is A8's (section 12). I record
it as G-4, a consequence of a decision, and not as a defect. The owner asked that a deliberate scroll not be
overridden, and it is not; this is what that costs, in the one band where asking moves the page.

## 5. The card's lift (point 3)

### 5.1 What it was, and what the head does [run; read; `outputs/hover/`]

Every card in the application rises 2 px while the pointer is over it (`.af-card:hover`, `translateY(-2px)`, in
`af-ui.css`), unless the person has asked for reduced motion. A project's card is such a card, and its buttons rise
with it. So with the pointer resting over the row of buttons, the buttons stand 2 px higher than when the pointer is
elsewhere, and a press in the 8 px between two rows of buttons can meet a different button from one press to the
next, with nothing else having moved. The candidate found this after `00bf1b1` while testing its own correction:
26 of 275 sequences aimed just above Remove reached Duplicate or Export, as many as at `172449a`.

The head gives a project's card an inline `transform: none` (PDS-D13). The stylesheet is not touched, so every other
card keeps its lift, and the reduced-motion rule is as it was.

Probe 10 (`rv2-hover.mjs`) puts the pointer over a project's card, and over another card on the same page, and reads
what the browser computes, at three sizes:

| | Motion as most people have it | Reduced motion asked for |
|---|---|---|
| A project's card at `172449a` | lifts 2 px | does not move |
| **A project's card at the head** | **does not move** | **does not move** |
| Another card on the page, at the head and at `172449a` | lifts 2 px | does not move |

At the head the project's card still answers the pointer in every other way, under both settings: its border and
its background change colour and its corner mark appears, exactly as at `172449a`. Only the movement is gone.

**Reduced motion is intact.** Under `prefers-reduced-motion: reduce` nothing moved at `172449a` and nothing moves at
the head, for a project's card and for the other card; the transitions are off under it at both. The inline style
changes nothing there, because the stylesheet already said `transform: none`.

### 5.2 Presses in the gap above Remove [run; `outputs/gap/`, `outputs/gap-left/`, `outputs/lifted-first/`]

Three sets of runs, all at the head and at one or both earlier builds.

**Probe 8, above the middle of Remove** (`outputs/gap/`): 561 sequences of six presses at each of six combinations
of build and motion setting, 1 to 7 px above Remove and just inside it, at four sizes.

| | Motion as most people have it | Reduced motion |
|---|---|---|
| **The head**: Remove shown again within 1 px of where it was pressed | **695 of 695**; the card lifted at no press | **696 of 696** |
| `00bf1b1`: the same | 186 of 769; 2 px away in the rest; the card lifted in all 413 sequences that asked | 699 of 699 |
| `172449a`: the same | 162 of 757; up to 13 px away (the lift, and F-1's movement) | 678 of 697; up to 12 px (F-1's movement alone) |

No press reached another control in any of the six, and nothing stored differed.

**Probe 8, above Remove's left end**, where Duplicate or Export stands 8 px above it (`outputs/gap-left/`): 252
sequences by contacts of 8 and 16 px, 1 to 7 px above Remove, at two sizes, with motion.

| | The head | `172449a` |
|---|---|---|
| The first tap asked | 100 | 99 |
| Of those, a later tap reached another control | **0** | 0 |
| Remove shown again within 1 px of where it was pressed | **285 of 285** | 54 of 306; 2 px away in the rest |
| The first tap was given to Duplicate, which it was nearer to | 128 | 129 |

A tap given to Duplicate from the first makes a copy because that is the button it pressed (section 7.1); the two
builds do not differ in it.

Neither set shows the lift doing harm, at any build, and the reason is in how they begin: with the card at rest.
The first tap is then made at rest and the later ones on a card that has risen 2 px under the pointer, which
brings Remove *towards* the tapped place. The harm needs the other order, and that is what the candidate's D19
sets up and what I had not.

**Probe 14, the card lifted at the first tap** (`rv2-lifted-first.mjs`; `outputs/lifted-first/`). The pointer first
rests over the card, as an earlier tap or a mouse leaves it; then six taps by a 16 px contact at a place measured
with the card at rest, 1 to 6 px above Remove's top edge, at its left end and 14 px in; two cards, four sizes; 96
sequences for each build and setting.

| | Motion as most people have it | Reduced motion |
|---|---|---|
| **The head** | The card lifted at the first tap in **0** of 96. Asked: 43. **A later tap reached another control: 0. Stored records differed: 0** | Lifted in 0. Asked: 43. Another control: 0 |
| `172449a` | Lifted in 96 of 96. Asked: 51. **A later tap reached Duplicate in 10 and Export in 5**, at all four sizes; stored records differed after 10 | Lifted in 0. Asked: 43. Another control: 0 |
| `00bf1b1` | The same as `172449a`, sequence for sequence: 96; 51; Duplicate 10, Export 5; 10 | not run |

Where the card lifts, a tap 3 to 6 px above Remove is given to Remove while the card is up, and to the button above
once it has come down. Where it does not lift, and under reduced motion at any build, the same taps reach Remove,
"Keep it" or nothing, six times of six.

**So the lift was the cause, and removing it is the cure**, by three independent lines: the card no longer moves
(section 5.1); the candidate's D19 fails 4 of 4 at `172449a` and at `00bf1b1` in my runs and passes at the head,
and its control n09, which puts the lift back, is caught by D19 (section 9.2); and probe 14 shows the harm where
the card lifts and none where it does not.

### 5.3 What else moves under a press [read]

I looked for another rule that could do what the lift did. A pressed button shrinks to 97% while it is held
(`.st-btn:active`, `scale(0.97)`; off under reduced motion): for Remove, 72 by 32 px, that is about 1 px at each
side and half a pixel top and bottom, about its own centre, on the one button being pressed and only while it is
down. It moves no other button and nothing between presses. The application's own three stylesheets hold two other
transforms, both on decorations (the underline of a link in the bar; the card's corner mark), neither on anything
that can be pressed. The two design-system stylesheets the application imports I did not read; the probes of
section 5.2, which measure where Remove stands after every press, would show a movement from them and show none.

## 6. What is left: the movements, the 33.5 px and the two controls (point 4)

The record sets four things apart as retained or unexplained. This section takes each, says whether the record
classifies it accurately, and says whether it is a material unresolved defect. Section 6.1 holds the one finding of
this review that the record does not.

### 6.1 Something else open when Remove is first pressed (PDS-RL-10) [run; `outputs/other/`, `outputs/other2/`, `outputs/rename-open/`]

**What the record says** (section 28): "Where the first press on Remove also closes something else, another card's
question or a Rename field left open, that moves the cards, as it did before this correction, by up to 19 px as
measured. A cancel brings Remove back to where it was after that, not to where it was pressed. In 160 sequences of
six presses with another question open, none reached another control or changed anything."

**The mechanism is as the record says** [read]. The correction notes where the card stands when Remove's `click`
arrives. A press that closes something else does so earlier, when the pointer goes down: the Rename field loses the
focus and saves, or the other question is left. The cards have moved by the time the click arrives, so the place
noted is the place after that movement, and a cancel restores it exactly.

**What I ran.** Three probes, all at the head, on disposable projects in the local artifact.

| Probe | With open at the first press | Pressed | Sequences of six |
|---|---|---|---|
| 8, first run | Another card's question, or a Rename field on another card | Remove's middle; the middle of the 8 px gap above it. At six sizes, four places (two under the bar), by mouse, a narrow tap and a 16 px contact | 1,536, and the same at `172449a` |
| 8, second run | The same, and a Rename field on the card itself | Remove's middle; 3 px inside its top and its bottom edge; 2 and 4 px above it. At six sizes, two places, the same three ways | 1,980 |
| 12 | A Rename field on the card itself or the card before, on projects whose names take one to five lines | Remove's middle; 3 px inside its top and its bottom edge. At three sizes, by mouse and a 16 px contact | 324, and the same at `172449a` and at `main` |

**No project was removed in any of them at the head**, 3,840 sequences.

**What the first press does to Remove.** With another card's question open, Remove ended up to 26.5 px higher than
it was pressed and never lower by more than 0.5 px. With a Rename field open it ended from 19 px higher to 54 px
lower, in steps, and probe 13 shows what the steps are (`outputs/rename-open/card-heights.txt`): a Rename field is
43 px high and a line of a name 24 px. So a card whose name is one line becomes 19 px shorter when its field
closes; a name of two lines makes it 5 px taller, of three lines 29 px, of four 53 px. The record's "up to 19 px as
measured" is the one-line case. Which way Remove itself goes, and whether it moves at all, depends on which card
changes and on whether the browser's scroll anchoring makes up for it.

**Three outcomes, by how far Remove moved.**

*(a) Remove moved, and the pressed place is still on it or below it.* The press asks; a cancel puts Remove back
where it was after the movement; the next press at the same place meets Remove again, or the card, or nothing.
Nothing else was reached. This is every sequence in which Remove was pressed **inside its own box and the question
opened: 1,011 of 1,011 in the second run, by all three ways, and 149 of 149 in probe 12. No other control was
reached and no copy made.** The same holds at Remove's middle in the first run: 753 of 753.

*(b) Remove ends 5 px lower, and the tap was above it.* A finger-wide tap 2 or 4 px above Remove's top edge is
given to Remove by the browser, as PDS-AC2 expects of a tap "1 to 15 px outside". It asks. After the cancel Remove
is 5 px lower than when it was tapped, so the same place is now 7 or 9 px above it, and 1 px from the button on
the row above or on it. The third tap is given to that button.

| Second run, taps in the gap above Remove whose first tap asked | Asked | A later tap reached Duplicate or Export |
|---|---|---|
| By a 16 px contact, a Rename field open | 124 | **18** |
| By a narrow tap, a Rename field open | 81 | 0 |
| By either, another card's question open | 220 | 2 |
| By mouse | 0: a click in the gap presses nothing | |

In 13 of those 20 sequences copies were made, 37 in all; in 7 a file was downloaded. In the 18, Remove stood 5 px
lower after the first cancel. Remove stood 3 to 7 px lower in 205 sequences in all, every one with a Rename field
open: the 169 pressed inside Remove reached nothing else, and of the 36 tapped above it by a 16 px contact, 18 did.
The two with a question open are one place (640 × 360, the exact middle of the gap, Remove 0.5 px lower), where
half a pixel decides which button is nearer. The first run has the same: 7 of 1,143 that asked, all tapped at the
middle of the gap, none at Remove's middle.

**This is F-1's form**: the question was asked and cancelled, and a later tap at the same place made a copy. It is
what the owner's wording of PDS-TR-1 says must not happen, in a state that wording did not have in view.

*(c) Remove moves out from under the press.* When the name is three lines or more, closing the field moves Remove
by more than its own height between the pointer going down and coming up. The click is then on the card, not on
Remove: **nothing is asked**, and the presses that follow at the same place meet whatever now stands there. Probe
12, pressed inside Remove, a Rename field open:

| | `main` | `172449a` | **The head** |
|---|---|---|---|
| Sequences | 324 | 324 | 324 |
| The first press did not ask (at `main`: did not arm) | 187 | 188 | 175 |
| **A project removed** | **190** | 0 | **0** |
| Copies made, in sequences (copies) | 0 | 26 (130) | **26 (130)** |
| A project opened | 10 | 0 | 0 |
| Where it did not ask, the later presses reached | Rename in 101, no other control in 86 | Duplicate in 26, no other control in 162 | Duplicate in 26, no other control in 149 |
| Where it asked, a later press reached another control | (the project was removed) | 0 of 136 | **0 of 149** |

The movement is `main`'s: the first press misses at all three builds, by the same amounts. What a missed press
then meets is this pull request's: Remove now stands on a row of its own below Duplicate and Export where the row
wraps, so a place that Remove has dropped away from is Duplicate's. At `main` it was Rename's, and where the first
press did land there, the second removed the project. The head and `172449a` do exactly the same here, 26 and 26:
this round changed nothing in it.

**The comparison with `172449a`**, first run, the same 1,536 sequences at each: after asking, a later press reached
another control in **7 of 1,143 at the head and 46 of 1,105 at `172449a`**; pressed at Remove's middle, in 0 and 36.
(That run has two places under the bar, where F-1 itself was.)

**Is the record's classification accurate?** In kind, yes: the movement predates the correction, the correction
does not undo it, and it is retained and said to be. In extent, no:

- "by up to 19 px as measured" is the smallest of the cases. I measured up to 26.5 px with a question open and up
  to 54 px with a Rename field; a longer name moves Remove further, 24 px for each line.
- "none reached another control or changed anything" is true of the 160 sequences the candidate ran, all with
  another card's question open. Of a Rename field the evidence holds one measurement of the movement at one size
  (19 px one way, 5 px the other) and no sequences. With a Rename field open, a tap above Remove reaches Duplicate
  or Export after a cancel (b), and a press on Remove can miss it altogether and the next make copies (c).
- Sections 19 and 22 of the record argue that a later press *cannot* reach another control, because a cancel leads
  back to Remove "where it was: to the pixel". PDS-AC15's row is qualified by PDS-RL-10; PDS-AC2's and PDS-AC13's
  are not. They should be.

**Is it a material unresolved defect of this correction?** I find that it is not, and section 1 says why this is
the one judgement in the verdict the owner may want to make for themselves. In short:

- Nothing is removed. At `main`, in the same state, the same presses removed the project in 190 of 324.
- (c), the larger effect, is not the question's and not this round's. Nothing is asked and nothing cancelled; it is
  a Rename field that moves the page when it closes, under whatever is pressed next. It is identical at `172449a`.
- (b) needs a Rename field left open, a tap that misses Remove upward by 2 to 4 px with a wide contact, and then
  two more at the same place. It is no more frequent at the head than at `172449a` (7 against 46 in the run that
  has both), and the correction did not introduce it.
- PDS-TR-1, as my first review wrote it, named two places: the band below the application bar and the top of a
  pinched page. Both are resolved (section 3), in every sequence without a scroll between the presses.

What it is: a retained limitation that is wider than the record says, with a consequence the record says it did
not see. It is carried in section 13, with these figures, for the consolidated confirmation correction, and the
record's PDS-RL-10 should be completed by addition when that is written.

### 6.2 The 33.5 px that was not explained [read, and run; `outputs/zoom/`]

**What the record says** (section 24): in the first run of the candidate's sweep at `00bf1b1`, in 3 of 1,313
sequences Remove did not come back to where it was pressed. One had made copies, which move every card. "The other
two are one place, met twice, 33.5 px away with the page at 50%, and nothing else was reached. Those two did not
come back in 12 runs of the same seed, and their cause is not established."

**What the evidence holds** [read; the candidate's `passing/at-00bf1b1/one-place/corrected-9.txt`]. Both are seed
9, by mouse, on the third of the sweep's projects, with a CSS zoom of 0.5 set on the page's root, pressed 9.7 px
from Remove's left edge and 1 px inside its top. One is at 1024 × 768 and one at 1280 × 720. Each records six
presses, Remove 33.5 px from where it was pressed after the first cancel, and no other control reached. The sweep
did not record what else was open when the first press was made. Its generator of places repeated itself after 220
numbers at one seed, as the record says, which is how one place came to be met twice; the generator was then
replaced, so that run cannot be made again from the evidence.

**What I could establish.**

- It is not chance in the timing: the same place, met at two window sizes, gave the same 33.5 px. Something about
  that place and what led to it produced it. The record's "did not come back in 12 runs of the same seed" was with
  the replaced generator, or it would have come back.
- **I did not reproduce it.** Probe 8 with the same CSS zoom of 0.5 on the root, at the same two window sizes, on
  all five of my projects, by mouse and by a 16 px contact, pressed in Remove's middle, just inside its top-left
  corner (the place of the two) and 2 px above it, with Remove at mid-height and at the window's foot: 120
  sequences of six presses at `00bf1b1` and 120 at the head (120 more at each could not be placed: at half size the
  page does not scroll far enough to bring Remove under the bar). **Remove was shown again 281 times at `00bf1b1`
  and 279 at the head, each time within 1 px of where it was pressed.** No other control was reached and nothing
  stored differed. With another card's question or a Rename field open at the same zoom: 48
  sequences at the head, all of which asked; Remove came back within 1 px 108 times of 144 and at most 2.5 px away
  the other 36; no other control was reached. Nothing near 33.5 px.
- With a CSS zoom on the root, the correction's two measures are in different units: the card's place is summed
  from `offsetTop`, which the zoom does not scale, and the scroll is in the zoomed page's own. A scroll is still
  measured exactly, and so a cancel still undoes the scroll that asking made. But a movement of the *card* in the
  layout, by something else closing, is read at twice its size at a zoom of 0.5, and the page is then moved by
  twice too much. A movement of 16.75 px in the layout would give 33.5. I did not find what moved the card by that
  much at that place, and I do not offer this as the cause.
- The product sets no CSS zoom anywhere; no browser's own zoom sets one on the page's root. A browser's zoom
  changes the size of a CSS pixel, which the correction's measures share. Emulated at 50% (`outputs/zoom/summary.txt`): 72 sequences at the head, 60 of which
  asked; Remove was shown again 168 times, each within 1 px of where it was pressed; no other control was reached
  and nothing stored differed.

**Classification.** The record's is accurate: an observation at a form of the correction that is not the head
(`00bf1b1`, with the lift), under a zoom the product does not use, by mouse, with no other control reached and
nothing stored changed, and with its cause not established. I add only that it was not random. I could not
reproduce it and did not establish its cause either. **It is not a material unresolved defect**: nothing in it
reaches a person's data, and the state it needs is one a person cannot put the product in from the browser's own
controls. It stays what the record calls it, unexplained, and is listed in section 13.

### 6.3 The two controls that fail at other places than recorded [run; `outputs/d1-trace/`, `outputs/controls-spec/`]

The record carries the original 22 controls over to the source as it now is and runs them against the original 59
tests. All 22 are caught. Twenty fail exactly the tests they failed at `172449a`. Two fail D1 at a different place:

| Control | What it changes | Recorded at `172449a` | On the head's source |
|---|---|---|---|
| c16 | The question is not brought into view | 6 tests fail | 7: also D1 at 320 × 568, at "disposable-b at 2040" |
| c17 | The page is moved further than it takes | 12 tests fail | 11: not D1 at 1920 × 1080, at "disposable-a at 360" |

The record says: the same three times out of three; why is not established; it is not how the question is asked.

I built each control twice, from the candidate's own diff: once on `172449a`'s source and once on the head's.
Probe 11 (`rv2-d1-trace.mjs`) then walks D1's steps at the size in question on each, with the candidate's three
projects, its places, its press and its reading of the result, and records where everything stands at every place.

| | c16 on `172449a`'s source | c16 on the head's source |
|---|---|---|
| D1 at 320 × 568: places at which the test's condition fails | 1 of 13: disposable-b at 2040 | 1 of 13: disposable-b at 2040 |
| There: Remove's top, from the window's top | 2.4 px | 2.4 px |
| The page on asking | moved 20 px, by the browser, as the card grew | the same 20 px |
| The question | from 57.6 px above the window's top to 40.9 px below it: not shown | the same |

| | c17 on `172449a`'s source | c17 on the head's source |
|---|---|---|
| D1 at 1920 × 1080: places at which the test's condition fails | 0 of 12 | 0 of 12 |
| At disposable-a at 360: the page on asking | moved 333 px | moved 333 px |
| The question, and what the pressed place meets | shown; no other control | the same |
| The page after closing | 333 px from where it was | where it was |

And the candidate's own test, D1 at its eleven sizes, against each of the four builds
(`outputs/controls-spec/progress.txt`):

| | On `172449a`'s source | On the head's source |
|---|---|---|
| c16: D1 fails at | 5 of 11 sizes: 320 × 568, 360 × 640, 390 × 844, 844 × 390, 1024 × 480 | the same 5 |
| c17: D1 fails at | 7 of 11 sizes: 280 × 653, 320 × 568, 360 × 640, 390 × 844, 600 × 960, 844 × 390, 1024 × 480; not at 1920 × 1080 | the same 7 |

The record has c16 failing D1 at four sizes then and five now, and c17 at eight then and seven now. Here, each
source gives what the record gives for "now".

**In my environment the two sources do not differ at either place.** c16 fails D1 at disposable-b at 2040 on both,
and c17 fails D1 at disposable-a at 360 on neither. So here the difference between "then" and "now" is not made by
the revision, and is more likely to lie in something that differed between the candidate's two runs than in the
source: a build with the same change, from either source, does the same thing at these places. Both are
marginal by construction. At the first, Remove is 2.4 px inside the window's top edge, and the browser's own scroll
anchoring moves the page as the card grows; at the second, the control has thrown the page 333 px and the question
is whatever lies there. What the head itself does at the first place is not in doubt: the page moves 38 px the
other way and the question is shown from 0.4 px (the third column of the first table would be "0 of 13").

What I do not establish is why the candidate's two recorded runs differ from each other in the candidate's
environment. The record's "not established" is accurate, and I leave it so. I can say what it is not: it is not a
difference in how the head asks (the record's own 102 of 102 places; my probes of section 8), and it is not a
control that has stopped being caught. **Not a defect of the head, and not material.**

### 6.4 The classification, together

| | The record's classification | Accurate? | A material unresolved defect? |
|---|---|---|---|
| **PDS-RL-10**: the first press also closes something else | Retained. The movement predates the correction, "up to 19 px as measured"; a cancel restores the place after it; none of 160 sequences reached another control or changed anything | **In kind, yes. In extent, no**: up to 26.5 px with a question open and 54 px with a Rename field; and with a Rename field open a later tap can reach Duplicate or Export and make copies (section 6.1) | **No, in my judgement**; it is the owner's to weigh (section 1). Not a regression; nothing removed; rarer than at `172449a`; `main` removes the project in the same state |
| **The 33.5 px** | Seen twice at `00bf1b1`, the page at 50%; nothing else reached; did not come back; cause not established | **Yes.** I add that it was not random, and that I could not reproduce it (section 6.2) | **No.** No data reached; a zoom the product does not set |
| **c16 and c17** fail D1 at other places than recorded | Both still caught; the same three times of three; why not established; not how the question is asked | **Yes.** Here each fails the same tests from either source (section 6.3) | **No.** Not a behaviour of the head |
| **PDS-RL-8**: Remove comes back where it was pressed, so if the window's edge cut it off then, it is cut off again, with the focus on it | Retained | **Yes**, and it follows from point 2: the page is put back, not improved. After a deliberate scroll, Remove is brought fully into view (section 4.3) | **No.** It is as the person had it |
| **PDS-RL-9**: "Keep it" pressed away from Remove's place also moves the page back | Retained | **Yes.** Asking had moved the page in 372 of 672 leaves, by up to 57 px, and every cancel moved it back (section 4.2) | **No.** It is the correction itself |
| **PDS-RL-11**: every browser suite asks for reduced motion | Retained, for the consolidated confirmation correction | **Yes, but for "D19 alone"** [read]. All eight Playwright configurations ask for reduced motion. Two other tests switch it back on for themselves (`e2e/alive.spec.ts` and one case of `e2e/composer-p2b-review.spec.ts`), neither of them on a confirmation. D19 is the only one that does so on this page | **No**, for this page: section 5. For the others it is not examined, and the record says so |
| **A scroll of 2 px counts as the person's** (PDS-D10's tolerance; not listed as a limitation) | A decision | Accurate as described | **No** (section 4.6) |

The record's sentence that the argument "does not depend on the size of the window, on where Remove stood, on how
far the page is pinched, or on time" (PDS-D9) is true of those four things, each of which I varied. It leaves out
the one thing the argument does depend on: that nothing but the question moves the card between the press and the
cancel. PDS-RL-10 is where something else does.

## 7. PDS-AC2, and the record corrected by addition (point 5)

### 7.1 PDS-AC2 at the head

The criterion, as the plan wrote it and as the owner's authorization keeps it ("the original acceptance criteria,
not weakened"):

> By mouse, by tap and by a 16 px contact; 0 to 3,000 ms apart; in the middle, 1, 3 and 6 px inside each edge, and
> 1 to 15 px outside it; and 3 to 10 presses in a row: **no project is removed and the data is unchanged**.

It has two clauses. At `172449a` the first held and the second did not, in the band below the application bar and
near the top of a pinched page. At the head:

| Clause | What I ran at the head | Result |
|---|---|---|
| **No project is removed** | 14,592 sequences by mouse, tap and key at 22 sizes, edge taps among them (section 3.3); 2,310 under the bar; 1,533 pinched; and every other sequence of this review | **0 removed** |
| **The data is unchanged**, where F-1 was | 2,310 sequences of six presses under the bar (section 3.1); 1,230 of six taps pinched (section 3.2) | **0 differ**, where 35 and 18 did |
| **The data is unchanged**, elsewhere | The same 14,592; the gap above Remove under both motion settings (section 5.2) | **0 differ after a press that had asked** |
| Ten presses, as the criterion's upper end | The candidate's D15 and D16, ten presses each, which I ran twice (section 9.1) | Pass |

How I read "the data is unchanged", as in my first review (its section 3.1) and as the record reads it: of presses
that reach Remove. A tap from 8 to 15 px above Remove's top edge is on Duplicate or Export, which stand 8 px above
it where the row wraps, and the browser gives it to them. It makes a copy, or downloads a file, because that is the
button it pressed; no question opens; nothing is removed. 400 of 14,592 sequences did so at the head and 400 at `172449a`. `main` has
the same with the neighbours Remove had there. I do not count these against PDS-AC2, did not before, and say so
again so that the reading is on the page.

**On a list with nothing else open, and with presses in a row as the criterion has them, PDS-AC2 is satisfied at
the head in both clauses**, in everything I ran: that is the state the criterion was written and tested for, by the
plan, by the candidate and by my first review, and it is where F-1 was. The limits of that sentence are the limits
of the sampling (LIMITATIONS, 4). A scroll between the presses is outside the criterion's words, and section 4.6
says what follows from one.

**With a Rename field open when Remove is first pressed, its second clause is not satisfied**, at the head or at
`172449a`: section 6.1. The first clause is, without exception: no project was removed in 3,840 sequences there.
The record's row for PDS-AC2 says "Yes, both clauses" and does not carry the exception that its row for PDS-AC15
carries ("but for PDS-RL-10"). It should carry it too, and PDS-AC13's row with it. That is an incompleteness of the
record, of the kind PDS-TR-2 was about, found by going further than PDS-TR-2 asked; section 1 says how I weigh it.

### 7.2 The record, corrected by addition [read; `outputs/identity/scope.txt`]

PDS-TR-2 asked for three things, by addition and with nothing earlier edited.

| Asked | In the record at the head | |
|---|---|---|
| Section 11's sentence on 2 to 10 presses and section 14's "Yes" for PDS-AC2, qualified, with what F-1 is and where | Section 23, first two rows: "**Not met at `172449a`**", the first clause met and the second not; the band, the pinched case; 61 of 2,310, Duplicate 35 and Export 26, at 8 of 17 sizes, 35 changing what is stored; pinched 22 of 1,260 and 18. And: the 1,760 sequences "wider than what they sampled" | **Done.** Every figure is my first review's, and I checked each against it |
| PDS-RL-5's extent | Section 23: Export at 14 of 22 sizes, 196 of 528 sequences; a download for every further press, nine in 162; Open at three sizes and once at a fourth, 39 sequences; no other project removed in 704. "Still a retained limitation" | **Done**, and the figures are mine |
| The calls no test holds (m1, m2): a test, or named | Each has a test: D18 (three tests). Built again by me from the candidate's diffs, m1 and m2 are each caught (section 9.2). m4 is n02, caught by D17 | **Done**, by tests |

**By addition.** The safety record gained 221 lines and lost none; its first 294 lines are byte for byte those at
`172449a`. The decisions record gained 24 lines (section 33) and the roadmap 10, and neither lost one. No line of
any file under `docs/` is deleted between `172449a` and the head. Section 17 says in words that sections 1 to 16
stand as written and that section 23 says where they are wrong.

**Accurate.** I read sections 17 to 29 against what I measured, then and now. What I checked and found right: the
account of F-1 and of its three causes (section 18), including the one I had seen without naming, the browser's
scroll anchoring; the failing-first counts (section 21), which I reproduced test for test (section 9.1); the
passing figures I could re-sum from the evidence or re-run (section 24); the classification of what is retained
(section 28), which section 6 below examines; and the account of CI at `172449a`, of both attempts and of RO-2,
which is as I reported it. The record also carries a row I had not asked for: that the test relaxed at `172449a`
"had met the movement F-1 comes from". That is my F-7, stated against the candidate's own interest.

Four places where the record says more, or less, than I can confirm:

- **Section 28, PDS-RL-10**, and with it the rows for PDS-AC2 and PDS-AC13 in section 27: the movement is larger
  than "up to 19 px", and "none reached another control or changed anything" is true of the 160 sequences it ran
  and not of a Rename field left open. Section 6.1. This is the one that matters.

- **Section 24's "each of the 2,913 times that Remove was shown again it stood where it was pressed"** is the
  candidate's sweep. Mine agrees wherever nothing but the question moved the page (section 4.2: 672 of 672; section
  3.1: 2,061 of 2,061; section 3.2: 198 of 198 pinched; section 5.2). It is not true where another question or a
  Rename field was open, and the record says that itself, as PDS-RL-10.
- **Section 25's counts of failures for each control** are the counts I got, for all eleven, against the 44 new
  tests on the head's source (section 9.2). I did not run them against the 59 earlier tests (LIMITATIONS, 7).
- **Section 19, PDS-D9: "The argument does not depend on the size of the window, on where Remove stood, on how far
  the page is pinched, or on time."** It depends on one thing the sentence does not name: that nothing else moves
  the card between the press and the cancel. PDS-D10 and PDS-RL-10 name the cases; the sentence alone reads wider
  than they allow, and section 22's "why the later presses cannot reach another control" rests on it. Section 6.1
  is where it does not hold.

## 8. What was accepted before still holds (point 6)

The first review verified nine things at `172449a`. This round changed one file of the application, in how a
cancel is handled and in one inline style. I ran the first review's probes again at the head, unedited, and compare
each with its own result at `172449a`.

| What | Probe | At `172449a` | **At the head** |
|---|---|---|---|
| A project is not removed by a repeated press, tap, edge tap or key | 1 | 0 of 14,592 sequences | **0 of 14,592** (section 3.3) |
| Nor on a pinched page | 2 | 0 of 1,573; nothing moved sideways | **0 of 1,533; nothing moved sideways** (section 3.2) |
| Nor under the application bar | 7 | 0 of 2,310 | **0 of 2,310** (section 3.1) |
| Nor in a window whose scrollbars take room | 5 | 0 of 2,860 double presses | **0 of 2,860** |
| Deliberate removal, cancelling, focus, keyboard, accessibility | 3 | 200 checks of 200 | **200 of 200** |
| What a deliberate removal leaves in storage | 3 | identical to `main`'s | **identical, byte for byte, to `172449a`'s and to `main`'s** (SHA-256 `20450db7…e422f`) |
| "Remove it" pressed again removes no second project | 4 | exactly one removed in 704 of 704 | **exactly one in 704 of 704** |
| "Remove it" never near the pressed place | 1 | at least 57.7 px (mouse), 42.8 px (tap) | **the same two figures** |

### 8.1 Deliberate use, cancelling, the focus, the keyboard [run; `outputs/deliberate/revised.txt`]

Probe 3's forty checks at each of five sizes (320 × 568, 390 × 844, 768 × 1024, 1440 × 900, 2560 × 1440) all pass.
They are the same checks as before; what they hold, in the terms of this round:

- **Asking** (A1 to A8): the question is a named group with a description that says what is lost and that it is
  final; exactly two buttons, in order; the card's own five buttons are out of the accessibility tree and cannot
  take the focus while it asks; both buttons in view, uncovered, at least 24 px each way; no sideways overflow.
- **The keyboard** (B1 to B6): Tab and Shift+Tab move between the two buttons; Tab from "Keep it" and Shift+Tab
  twice leave and cancel, with the focus where the person went; Enter and Space ask.
- **Cancelling** (C, twelve checks): "Keep it" by mouse, tap, Enter and Space, and Escape on either button, cancel,
  change nothing, **and give the focus back to Remove**; a press on the page's heading, a tap on the bare page, a
  press on another card's Rename and on another card's Remove cancel and change nothing; a press on the question's
  own words does not cancel; after all of them and a reload, all five projects and every record are as they were.
- **Removing on purpose** (D, eleven checks): by mouse, tap, Enter, Space and the keyboard alone; at once, that
  project and the records under its id and nothing else; still so after a reload; the open project's pointer
  cleared with it.
- **A browser that does not focus a pressed button** (E): "Keep it" still cancels and "Remove it" still removes.
- **axe**, WCAG 2.0 to 2.2 at A and AA, on the whole page with the question open: nothing that is not also found
  with it closed, and nothing found with it closed.

To these, section 4 adds what the first review could not ask: where the page and the focus are after each kind of
cancel. The focus is on Remove after "Keep it", Escape and Enter in every leave I ran, and Remove is in view.

### 8.2 Storage [run; `outputs/deliberate/`, and every probe's own comparison]

- **Not confirmed, nothing changes.** Every probe compares all of the origin's stored records before and after
  each sequence. Under the bar: 0 of 2,310 differ (35 at `172449a`). Pinched: 0 of 1,533 (18). The ways of leaving:
  0 of 1,784 with anchoring and 0 of 1,146 without. Repeated presses: 0 after a press that had asked. The gap above
  Remove: 0 at the head under both motion settings.
- **Confirmed, exactly that project goes.** The records left after a deliberate removal at the head are byte for
  byte those left at `172449a` and at `main`. The project's own records under its id are gone, the list is
  rewritten, the pointer to the open project is cleared when it was that one, and nothing else is touched.
- **Identity.** Neither `projects.ts` nor `state.tsx` is changed since `172449a`, nor since `main`; the one changed
  application file writes nothing to storage in the code this round added (it reads positions, scrolls and
  focuses).

Sections 4.6 and 6.1 are the two places in this review where stored data changed after a press that had asked.
They are not in this list because neither is a regression. The first needs the page scrolled between the presses;
at `172449a` it needed no scroll, and was F-1. The second needs something else to be open, and happened more often
at `172449a` (46 sequences against 7).

### 8.3 "Remove it" pressed again; PDS-RL-5 [run; `outputs/twice/summary-revised.txt`]

Probe 4: Remove, then "Remove it" pressed two to ten times at one place, at 22 sizes, by mouse, tap and key.
**Exactly the project aimed at was removed in 704 of 704 sequences, and never a second.** No stored record of
another project changed.

PDS-RL-5 stands, as retained: the press after "Remove it" can reach the next card's first button. At the head it
reached Export at 10 of the 22 sizes (168 of 528 sequences by mouse and tap, up to nine downloads in one) and Open
at four (44 sequences). At `172449a` it was 14 sizes (196) and four (39). The four sizes at which Export is no
longer reached are the narrowest (320 to 390 px wide), where it was reached in 4 or 5 sequences each. I did not
establish why; a card that no longer rises 2 px under the pointer when it takes the removed card's place is the one
difference I know of there. The record's figures for PDS-RL-5 are my first review's, of `172449a`, and say so. It
is not wider at the head, and it is not corrected: it stays for the consolidated confirmation correction.

### 8.4 Windows whose scrollbars take room [run; `outputs/reflow/`]

Probe 5: 2,860 double presses at 13 widths from 390 to 2560 px, by mouse and tap, with one to five projects, in a
window whose scrollbars take 15 px of its width. All 2,860 asked. **No project was removed and no stored record
differed.** A scrollbar came in on asking 258 times, at the same nine widths as at `172449a`; the number of columns
never changed; the buttons moved sideways those 258 times, by at most 15 px; and "Remove it" stood at least
123.7 px to the side of the pressed point (128.7 px where a scrollbar came in). Every one of those figures is the
figure of the first review.

## 9. The candidate's tests: failing first, and the controls (point 7)

### 9.1 The candidate's spec, run here [run; `outputs/candidate-spec/progress.txt`]

The spec has 103 tests at the head; 44 are new in this round (D15 to D19) and the 59 I ran before are unchanged
(lines were only added to the file). I ran it against artifacts I built and served myself, with this session's
Chromium (LIMITATIONS, "Browser").

| Run | Result | The record says |
|---|---|---|
| The whole spec at the head, twice | **103 passed (9.1 minutes); 103 passed (9.6 minutes)** | 103 passed, three times |
| The whole spec at `172449a` (failing first) | **24 failed, 79 passed** | 24 of the 44 new tests fail |
| D19 at `00bf1b1` (the lift, before it was removed) | **4 failed** | 4 fail |

**The failing-first evidence is sound.** The 24 tests that fail at `172449a` here are, title for title, the 24 the
candidate's two recorded runs have (`outputs/candidate-spec/failing-first-compared.txt`): D15 at 11 of its 18 cases,
D16 at 2 of 5, D17 at 7 of 14, and all 4 of D19. The 59 earlier tests and the 20 other new ones, which are controls
of what must stay as it was, pass there. Each of the 24 fails on the assertion that names what F-1 is: a press that
reached another control or changed something stored (D15, D16, D19), or Remove not standing where it was pressed
(D17).

### 9.2 The controls [run; `outputs/controls/`, `outputs/controls-spec/progress.txt`]

The record's controls for this round are each one change to the source, taken away again to see a test fail (n01 to
n09, and m1 and m2, which are the two of mine that no test held at `172449a`). I applied the candidate's diffs,
unedited, to the head's source in a second worktree, built each, and ran the new tests (D15 to D19) against it.
The record's own runs were on `00bf1b1`, for all but n09, with the tests as they then stood. What matters is
whether each is caught, and by a test of the part it removes; the counts are beside it.

| Control | What it takes away | Failed here | By | The record's count |
|---|---|---|---|---|
| n01 | The page is not put back | **15** of 44 | D15 ×11, D17 ×4 | 15 |
| n02 | The focus given back moves what is seen (my m4) | **3** of 44 | D17 ×3 | 3 |
| n03 | Put back by a sum, not by measuring | **12** of 44 | D15 ×8, D17 ×4 | 12 |
| n04 | Put back though the person has scrolled | **4** of 44 | D17 ×4 | 4 |
| n05 | Put back also when another control is pressed | **1** of 44 | D17 ×1 | 1 |
| n06 | Not put back after a press on the bare page | **1** of 44 | D17 ×1 | 1 |
| n07 | Remove not brought into view after a scroll | **1** of 44 | D17 ×1 | 1 |
| n08 | Its place measured by the window, not by what is seen | **2** of 44 | D17 ×2 | 2 |
| n09 | The card lifts again | **4** of 44 | D19 ×4 | 4 |
| m1 | The question takes the focus with a scroll (mine) | **1** of 44 | D18 ×1 | 1 |
| m2 | The question brought into the window, not into what is seen (mine) | **3** of 44 | D18 ×3 | 3 |

**All eleven are caught, each by a test of the part it takes away, and each by exactly as many tests as the record
has** (`outputs/controls-spec/summary.txt`). Three things limit that sentence:

- I ran each control against the 44 new tests, not against the 59 earlier ones. That the counts are equal says the
  record's runs failed no earlier test either; I did not see it for myself.
- The record ran all but n09 on `00bf1b1`, before the card's lift was taken away, and says so. Mine are all on the
  head's source, so here they are confirmed on the source that would be merged.
- n06, n07 and n08 are each held by one or two tests only. That is thin, and it is what the record says of them:
  n02, n07 and n08 passed everything until tests were added for them.

c16 and c17, the two of the original 22 that the record has failing at other places than before, are in section
6.3. The other twenty I did not rebuild; the candidate's comparison of them I read
(`controls/original-22-against-the-recorded-runs.txt` in the candidate's evidence): each fails the tests it failed
at `172449a`.

### 9.3 The default artifact's suites, run here [run; `outputs/regression/`]

Every spec the repository runs against the default artifact, against the artifact I built from the head, served on
loopback, two workers, no retries: **234 passed, 0 failed, in 10.7 minutes** (`outputs/regression/summary.txt`).
That is the number the exact-head CI run has for the same suites (section 10.1), and 44 more than at `172449a`
(190), all 44 in `composer-project-deletion.spec.ts` (59 then, 103 now). The other twelve spec files have the
counts they had: 131 tests, among them the production smoke's 32, run here against the local artifact only.

The experimental, local-only, agent, web and unit suites I did not run; I read them in the CI log (section 10.1).

## 10. CI, the artifacts, the evidence and production (point 7)

### 10.1 Exact-head CI [read; `outputs/ci/`]

One workflow run exists for `536efd1e722ac379391daddfc7440d072928d0a7`, and it has one attempt: run 51630693640,
event `pull_request`, pull request 201 against `main` at `b7c2a666`. It started at 17:04:24 UTC and concluded
**success** at 18:42:30 UTC on 24 December.

| Job | Result | |
|---|---|---|
| `test` (159588970991) | success | every step succeeded; "Upload Playwright report on failure" did not run, there being no failure |
| `protocol-p0` (159588971415) | success | |
| `production-hosted-ai-off` | skipped | as on every pull-request run |

From the `test` job's log, which I downloaded and keep (`outputs/ci/job-159588970991.log.txt`, SHA-256
`8fcc84b7b08615e2cd0f6fc5990f12678342b01743b4d850de8bfe10adb01391`, the value the pull request's description
gives):

| Step | Result |
|---|---|
| Unit tests | 4,598 passed across the packages; with the 4 of the S3 interop step, 4,602 |
| Type checks | passed |
| Web suite | 109 passed, 4 skipped |
| Default-artifact suites | **234 passed** |
| Agent-mode suite | 90 passed |
| Experimental suite | 1,587 passed, 5 skipped |
| Local-only isolation guard | passed |
| Local demonstration | 69 passed |
| Experimental and local-only against the agent | 10 passed |

No test failed, none was retried, none is reported flaky. The pull request's description states these figures and
they are accurate.

**RO-2.** The test that failed in attempt 1 at `172449a` (`e2e/composer-v6d.spec.ts:102`, RO-2's fifth recorded
occurrence) is among the 1,587 that passed here. One passing run says nothing about why it fails when it does.
**RO-2 stays unresolved, and I do not claim its cause.** The record says the same (section 28), and keeps the
candidate's 40 runs of that test alone, 20 at the head and 20 at `main`, all passing, as showing only that it is not
reproduced on demand.

**The thresholds.** The run's measured ratios were 0.981 for the strip (limit 1.35) and **1.680 for the Overview**
(limit 2.1; the watch range the record names is 1.40 to 1.70). The Overview's is inside the watch range and near its
top. Nothing in the pull request changes a threshold, a budget or the test that measures them: the eight commits
touch one application file and one spec, and neither contains them (`outputs/identity/scope.txt`). **I recalibrate
nothing and recommend no recalibration here**; the reading is recorded so that the consolidated assessment has it.

A second check on the head, "Workers Builds: dspack-studio-composer", concluded success at 17:07:42 UTC. It is the
repository's automatic preview build of the branch: it uploaded a Worker version under the branch's alias and
deployed nothing (section 10.4).

### 10.2 The artifacts [run; `outputs/artifacts/`, `outputs/isolation/`]

I built all three artifacts from the head (`outputs/isolation/build-at-536efd1.txt`): the default artifact's guard
reports 30 files clean of 138 markers, and both runs of the experimental-deploy guard pass.

Compared file by file with the artifacts I built from `main`, and with those I built from `172449a` for the first
review:

| Artifact | Against `main` | Against `172449a` |
|---|---|---|
| **Default** (30 files) | One chunk differs in what it does: `414`, the one that holds the Projects page, in 11 stretches (92 tokens out, 1,192 in), all between the same two landmarks as before, inside the Projects view. The rest: 23 identical; two identical but for the build's id in their path; and three pages and the runtime chunk, which differ only in per-build values or in the minifier's letters | The same one chunk, in 27 stretches (135 tokens out, 417 in), in the same region |
| **Experimental** (58 files) | The same program: 50 identical, the rest per-build values and the minifier's letters | The same |
| **Local-only** (58 files) | The same program, likewise | The same |

So the default artifact changes in the Projects view and nowhere else, and the experimental and local-only
artifacts do not change. The record says the same of the files (25 identical, three pages and the runtime in
per-build values, one chunk). It counts the chunk's differences in another unit (7 places; statements, where I count
tokens); I did not reconcile the two counts and do not need to: the file and the region agree.

Outside `docs/` the eight commits change `apps/composer/app/views/projects-view.tsx` (56 lines in, 23 out) and
`e2e/composer-project-deletion.spec.ts` (347 lines in, none out). The stylesheet is untouched.

### 10.3 The evidence's integrity [run; `outputs/identity/`]

- From a clean extract of the head, **70 checksum manifests, 69 verifying in full**, 6,633 files. The one that does
  not is inherited (`a6-2-evidence/main-ci-failure`, 27 of 28) and predates this pull request. The new evidence
  directory verifies 273 of 273; the first round's, 136 of 136.
- **My first review is in the pull request byte for byte.** Its directory has the same git tree at my commit
  `c0aeca0` and at the head (`87bac310…`), and its own manifest verifies there, 210 of 210.
- The three records were changed by addition only: 221 lines added to the safety record, 24 to the decisions, 10 to
  the roadmap, and no line of any file under `docs/` deleted. The safety record's first 294 lines are identical to
  those at `172449a`.
- The figures I re-summed from the candidate's own files agree with the record: 17 of the first 37 new tests failing
  at `172449a`, 20 of the final 40, D19's 4; the spec's 103; the gap probe's 0 of 280 at the head and 26 of 275 at
  each of the other two builds; 160 sequences with another question open.
- The new evidence carries no account identifier that I could find (a search for 32-digit hexadecimal values that
  are not checksums or version ids found none).

### 10.4 Production [read; `outputs/production/`]

GET requests only; nothing was pressed and nothing was written. Two readings, at 19:20:44 and 21:19:13 UTC, identical.

- The serving deployment is still `7af27b50`, created 23 December, with version `e8270b08` at 100%: the same as at
  my first review and at the candidate's readings.
- The served chunk that holds the Projects page is `414.d6a2a8d6f591cf58.js`, SHA-256 `8cdbd3b0…5bba`, identical to
  the one I built from `main`. It carries `main`'s "Really remove?" and not the head's question. **Production serves
  `main`; nothing from this pull request is deployed.** All 29 files of the candidate's "before" and "after"
  readings are served unchanged.
- Hosted generation is off on the serving version and on the latest upload; `/api/models` answers `scripted`;
  `/api/authority` answers 404; the account has no D1 database; the Worker's only custom domain is the production
  hostname.
- Two version uploads have appeared since the first review, neither deployed: `be2c6ad8`, at 17:07:38 UTC, under the
  pull request branch's alias, which is the preview build of the head; and `9769cb72`, at 12:23:20 UTC, under the
  alias of **this review's own branch**. That one is mine: pushing the first review made the repository's preview
  build upload a version. It serves no traffic and changes nothing a person reaches at the production hostname, but
  it is a write to the Worker's version list that my push caused, and publishing this review will cause another
  (LIMITATIONS, "What publishing does").

## 11. Findings of this review

Numbered G, to keep them apart from the first review's F-1 to F-7. None is a condition of the verdict; G-1 is the
one the owner should weigh.

| | Finding | Where |
|---|---|---|
| **G-1** | **With a Rename field open when Remove is first pressed, a later tap can still reach Duplicate or Export after a cancel.** A finger-wide tap 2 to 4 px above Remove asks; after the cancel Remove is 5 px lower; the third tap is given to the button above: 18 of 124 such sequences at the head, copies in 11 and a download in 7. Pressed inside Remove: 0 of 1,011. No project removed. Fewer than at `172449a`. The record's PDS-RL-10 names the movement and says none of its 160 sequences changed anything; none of them had a Rename field open | 6.1 |
| **G-2** | **A Rename field left open on a project whose name runs to three lines or more moves Remove out from under the first press.** Nothing is asked, and the following presses at that place make copies: 26 of 324 sequences, 130 copies. Identical at `172449a`. At `main` the movement is the same, and the same presses removed the project in 190 of 324. The movement is `main`'s; that the missed press meets Duplicate is this pull request's placement of Remove. Not the question's, not this round's, and not in any criterion of this correction; a defect of the Rename field for the owner to place | 6.1 |
| **G-3** | **The record's account of PDS-RL-10 is narrower than what I measured**: "up to 19 px" against 26.5 px (a question open) and 54 px (a Rename field); and PDS-AC2's and PDS-AC13's rows in its section 27 do not refer to it, as PDS-AC15's does. Its sections 19 and 22 argue that a later press cannot reach another control; that holds only while nothing but the question moves the card | 6.1, 6.4, 7 |
| **G-4** | **A scroll of 2 px between asking and cancelling is taken as the person's, and the page is then left where asking put it.** That is PDS-D10 as decided. With the page moved 12 px between the first press and the cancel, a later tap reached Duplicate or Export in 9 of 108 sequences with Remove just below the bar, and in 0 of 108 elsewhere: F-1 as it was, in the one band where asking moves the page, when the person has scrolled in between. A consequence of the decision, which the owner asked for; A8 should try it with a page still coasting | 4.6 |
| **G-5** | **The two controls that the record has failing at different places fail at the same places here, from either source.** c16 fails D1 at five sizes and c17 at seven, on `172449a`'s source and on the head's. The difference the record reports is therefore not made by the revision in my environment; what made it in the candidate's is not established | 6.3 |
| **G-6** | **The 33.5 px was not chance**: one place, met at two window sizes, gave the same figure. I did not reproduce it and did not establish its cause. At the same zoom, 281 returns of Remove at `00bf1b1` and 279 at the head were each within 1 px | 6.2 |
| **G-7** | **PDS-RL-5 is slightly narrower at the head**: the press after "Remove it" reached the next card's Export at 10 of 22 sizes, where it was 14 at `172449a`. It is still a retained limitation and still downloads a file for every further press | 8.3 |
| **G-8** | **The record says D19 alone runs with motion.** Two other tests switch reduced motion off for themselves, neither on a confirmation. PDS-RL-11's substance stands | 6.4 |
| **G-9** | **My own probes of the gap above Remove did not show the lift's harm, and one more did.** They began with the card at rest, which is the harmless order. Probe 14, with the card lifted at the first tap, shows it at `172449a` and at `00bf1b1` and not at the head | 5.2 |
| **G-10** | **Pushing the review branch uploads a preview version of the production Worker.** Not deployed, no traffic. My first push did so without my knowing; this one will again | 10.4; LIMITATIONS, 2 |

## 12. RO-2, A8, PDS-RL-7, the thresholds and the deferred obligations

**Nothing deferred is discharged by this review, and nothing is dropped.**

**RO-2 stays unresolved.** Five recorded occurrences, the fifth in attempt 1 of CI at `172449a`. It did not occur in
the one CI run at the head, and that explains nothing. I do not claim its cause; its investigation needs its own
authorization.

**The thresholds are untouched and I recalibrate none.** No changed file outside `docs/` mentions one. The record's
figures stand: strip 1.35; Overview 2.1, watch 1.40 to 1.70. The readings at the exact head were 0.981 and 1.680
(section 10.1); the Overview's is near the top of the watch range, and is recorded here for whoever next looks at
it.

**PDS-RL-7 is retained for the consolidated confirmation assessment.** The confirmations corrected before this one,
in the experimental build, were never measured on a page pinched larger, by the candidate or by me, and this review
did not touch them: I pinched the project question and nothing else. What my first review added to that
assessment's scope stands (whether closing a confirmation moves what is seen, and three presses and more, not two),
and this round adds three things it should carry:

- **whether a card or control that a confirmation stands on moves under the pointer.** The 2 px lift was in every
  card of the application and is now gone from project cards only (section 5); other cards keep it;
- **motion as most people have it.** Every browser suite in the repository asks for reduced motion (PDS-RL-11),
  which is how the lift went unseen. The new test D19 is the one test of a confirmation that does not (G-8);
- **something else open at the first press**: another confirmation, or a field that saves and closes when it loses
  the focus, and moves the page as it does (section 6.1).

**For the same assessment, or the consolidated confirmation correction:** PDS-RL-5 (the press after "Remove it"
reaching the next card's Export or Open, whose wider extent the record now states); PDS-RL-6 (Enter held on Remove
opens and closes the question until the key is let go); PDS-RL-8 to PDS-RL-11 as section 6 classifies them; IS-RL-11
to IS-RL-16 and N-9, which the authorization excludes and I did not touch.

**A8, all of it preserved**, as my first review listed it, with what this round adds:

- A real finger on a real phone and tablet, on the question, unpinched and pinched; and the browser's own reach for
  a tap, on which 36 px rests (PDS-RL-1).
- **Safari.** Whether a tap on the bare page is reported to the page, so that leaving cancels. Whether a pressed
  button takes the focus. Double-tap zoom. **And now: whether a cancel puts the page back there.** The correction
  reads `visualViewport.pageTop` and `offsetTop` and scrolls with `behavior: "instant"`; Safari has no scroll
  anchoring, which I imitated by switching anchoring off in Chromium (section 4.3) and which is not Safari.
- **A browser's own zoom, and the operating system's text size**, on a real browser. I emulated a browser's zoom
  (section 6.2); the candidate used a CSS zoom, which is a different thing and is where the one unexplained
  displacement was seen.
- **VoiceOver and TalkBack** on the question: what is announced when it opens and closes, what their double-tap
  activation does when repeated, and whether the page moving back on a cancel disturbs where they are reading.
- Other browsers; a hardware keyboard on a phone; switch access.
- **F-1's correction on a real device**: the band below the application bar, with a finger, three presses and more.
  **And with the page scrolled a little between the presses**, by a finger or by a page still coasting from a
  flick, which no emulation here imitates (G-4, section 4.6).
- **A Rename field left open when Remove is tapped**, with a finger, on projects with short and long names (G-1,
  G-2, section 6.1).
- **The owner's look at project cards that no longer lift** (PDS-D13), which the decision record leaves to the
  acceptance: it is a visible change to the Projects page, small, and the owner's to accept or not.

**PDS-RL-4** stays with the owner: the repository's production smoke removes a project it has made, in its own
browser profile. It was not run against production by the candidate or by me.

**PDS-RL-2 and PDS-RL-3** stand as recorded: a window turned or resized between two presses is not covered; after a
removal the focus falls to the page.

## 13. What remains, and whose it is

| What | Whose |
|---|---|
| **G-1 and G-3.** Whether the Rename-field case of PDS-RL-10 is corrected (a place noted when the pointer goes down, not when the click arrives, is where I would look; I tested no correction) or retained as it is. Either way, PDS-RL-10 and the rows for PDS-AC2 and PDS-AC13 completed in the record, by addition, with the figures of section 6.1 | The owner decides; the candidate writes it, on the owner's authorization. For the consolidated confirmation correction unless the owner wants it before merge |
| **G-4.** A scroll between the first press and the cancel leaves the page where asking put it, and below the bar a later tap can then reach the button above | Retained as what PDS-D10 costs, unless the owner decides otherwise. A8 to try it by hand, with a page still coasting from a flick |
| **G-2.** A Rename field that moves the page when it closes, under whatever is pressed next | The owner, to place. It is not IS-RL-10's. It would be met by any control pressed with a Rename field open, not only Remove |
| **PDS-RL-5**, the press after "Remove it" reaching the next card's first button | The consolidated confirmation correction |
| **PDS-RL-7**, the other confirmations on a pinched page; widened by the first review (closing as well as opening; three presses and more) and by this round (a card that moves under the pointer; motion as most people have it; something else open at the first press) | The consolidated confirmation assessment. Not begun |
| **PDS-RL-8, PDS-RL-9, PDS-RL-11**, as the record has them | Retained; PDS-RL-11 for the consolidated confirmation correction |
| **The 33.5 px**, unexplained | Stays open. Not material; to be looked at again only if it recurs |
| **Why c16 and c17 failed D1 at other places in the candidate's two runs** | Stays open. Not a behaviour of the head |
| **RO-2**, five occurrences, cause not established | Unresolved. Its investigation needs its own authorization |
| **A8**, all of it, with what section 12 adds | Not begun. The owner's to schedule |
| **The thresholds**, not recalibrated; the Overview's ratio of 1.680 at the head, near the top of its watch range | Whoever next looks at performance |
| **The owner's look at project cards that no longer lift** (PDS-D13) | The owner, at the acceptance |
| **Preview versions made by pushing a review branch** (G-10) | The owner, if they want none |
| **Merge, deployment, activation** | The owner. Nothing was merged, deployed or activated by me |

### The state at the end of this review

- Pull request #201: open, draft, not merged, at `536efd1e722ac379391daddfc7440d072928d0a7`, 23 commits, last updated at 18:43:27 UTC; read at 21:22:37 UTC on 24 December 2026 (`outputs/identity/state-at-the-end.txt`). I pushed nothing to it and posted nothing on it.
- `main`: `b7c2a666817ffbbd9dca0f8e25c46aba9a3b1990`, unchanged.
- Production: deployment `7af27b50`, version `e8270b08` at 100%, serving `main`; read at 21:19:13 UTC. Unchanged since the first review.
- This review: one commit on `claude/sleepy-knuth-8spyqs`, after the first review's, adding only this directory.
- On this machine, everything I started was stopped by its own process id, the second worktree removed, and the
  repository left as it was found.
