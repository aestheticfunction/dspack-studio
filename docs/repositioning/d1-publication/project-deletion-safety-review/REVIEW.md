# Project Deletion Safety (IS-RL-10) — independent acceptance review

Pull request #201 of `aestheticfunction/dspack-studio`, draft, at the exact head
`172449ac09c37bb02b3c64610c5e4c8658924b73` (branch `claude/zealous-feynman-l46w63`, base `main` at
`b7c2a666817ffbbd9dca0f8e25c46aba9a3b1990`). Reviewed on 24 December 2026.

The pull request corrects IS-RL-10: on the Projects page of the default artifact, which production serves, a
project's Remove turned under the pointer into "Really remove?", so that a double-click or a double tap removed the
project, irrecoverably. The correction is authorized in `functional/A6-DECISIONS.md`, section 32, and recorded in
`functional/PROJECT-DELETION-SAFETY.md`, with its evidence in `functional/project-deletion-safety-evidence/`.

Read for this review: those three; the pull request's description; the fifteen commits; the source and the spec they
touch; both attempts of the CI run at the head. Those paths are the pull request's. This review is published on its
own branch from `main`, where they do not exist yet.

I was asked nine things, and section 1 answers each. Everything below that is stated as observed was run or read by
me. **[run]** marks what I executed; **[read]** what I read from the repository, from GitHub or from Cloudflare.
Outputs are under `outputs/`, the probes that produced them under `probes/`. What I did not establish, and my own
errors, are in [LIMITATIONS.md](LIMITATIONS.md).

"The record" below is `PROJECT-DELETION-SAFETY.md`; "the head" is `172449a`; "the fifth form" is the correction as it
stood at `e893916`, before the pinch failure was corrected; "Remove" is the button on a project's card, and "Remove
it" and "Keep it" are the two buttons of the question it opens.

## 1. Verdict

**TARGETED REVISIONS REQUIRED.**

Two revisions, both narrow (section 14). **The correction does what it was authorized to do, and I found no way to
remove a project without meaning to.** It is held back by one thing it does besides.

**What is verified.**

- **A repeated press does not confirm the removal** (point 1). 14,592 sequences at the head, at 22 sizes: by mouse,
  by tap in the middle, inside and up to 15 px outside every edge with a narrow and a finger-wide contact, and by
  key. No project removed; no press after the first reached "Remove it"; nothing stored differed once the question
  had opened. At `main` the same probe removed a project in 1,354 of 2,130
  sequences.
- **It holds on a page pinched larger** (point 2). 1,573 sequences with the page pinched by two fingers to between
  1.2 and 3.5 times, at 9 sizes: no project removed by two presses or by six, what is seen moved sideways in none,
  and "Remove it" stood 98.8 px of the screen or more to the side of the finger. The earlier
  form, built and probed the same way, removed the project in 42 of 454 and moved what is seen sideways in 317.
- **Deliberate use works** (point 3). 200 of 200 checks at five sizes: the question is a named group with
  its description; the focus opens on "Keep it"; "Keep it", Escape, leaving by Tab and a press elsewhere cancel and
  change nothing; "Remove it" removes by mouse, tap, Enter, Space and the keyboard alone; axe finds nothing.
- **What is stored is kept** (point 4) by every double press, every cancellation and every way of leaving, byte for
  byte. A deliberate removal leaves exactly what `main`'s leaves. `projects.ts` and `state.tsx` are untouched.
- **"Remove it" pressed again removes no other project** (point 5): 704 sequences of up to ten presses, exactly the
  one project in each. At `main` the same presses removed more than one in 209 of 704, and all five
  in 15.
- **The evidence is sound** (point 6): the first tests fail at `main` 38 of 48 as recorded, the head's spec fails 46
  of 59 there and 3 of 59 at the form that had the pinch failure, and passes 59 of 59 at the head; ten of the 22
  negative controls rebuilt and run again give the record's failures to the test; every total I summed again is the
  record's; 68 manifests, 67 in full, as recorded.
- **The artifacts** (point 7): the default artifact differs in one chunk, in the Projects view and nowhere else. The
  experimental and local-only artifacts are unchanged.
- **CI is accurately represented** (point 8): attempt 1 failed on one test, RO-2, its fifth recorded occurrence;
  attempt 2, a rerun of the failed job on the same commit, passed every step. **RO-2's cause is not established, and
  the pass does not establish it.**
- **Production is intact** (point 9), read by GET only: the same deployment, hosted AI off, no database, and the
  page it serves is `main`'s. Nothing of this pull request is deployed.

**What holds it back: F-1 (section 5).** Press Remove three or more times at one place, with a finger, while it
stands a little below the application bar. The first press asks. Asking moves the page some 13 to 31 px to bring the
question clear of the bar. The second press reaches "Keep it", which cancels, as designed. **The page does not move
back, and the third press lands on the button that now stands there: Duplicate, which copies the project, or Export,
which downloads it.** 61 of 2,310 sequences of six presses, at 8 of 17 sizes, all of them sizes the record reports;
on a pinched page, with Remove near the top of what is seen, 22 of 1,260.

- **It removes nothing**, and the existing projects' records are byte for byte what they were. It cannot reach
  "Remove it".
- It adds copies, or downloads a file, that the person did not ask for. PDS-AC2 says that 3 to 10 presses in a row
  leave the data unchanged, the record says that criterion is met, and the authorization asks for "data intact after
  a cancelled or unintended interaction". **Here it is not unchanged.**
- The correction makes it: at `main` nothing moves. At `main` the second of those presses removes the project.
- None of the candidate's tests or sweeps, and not my own first probe, presses more than twice with Remove there.

I do not think a reviewer may accept a pull request whose record says a criterion is met where it is not, and waive
the criterion on the owner's behalf. Hence the verdict. **Whether F-1 should instead be retained as a recorded
limitation is the owner's decision** (section 14): in no sequence I ran is the head less safe than `main`, whose
defect is live in production now.

**The reported Export or Open on the neighbouring card (PDS-RL-5) is real, and a retained limitation, not a
condition** (section 8). After a deliberate "Remove it", a further press at that place reaches the next card: its
Export at 14 of 22 sizes, which downloads that project's file once for every further press, and its Open at three.
No stored record of any project changes and nothing else is removed. It is wider than the three sizes the record
shows, and it belongs to the consolidated confirmation correction.

**Retained, and not discharged by anything here**: PDS-RL-7, the pinch-zoom verification of the other confirmation
patterns, for the consolidated confirmation assessment; every A8 obligation (section 15); PDS-RL-4; RO-2.

I implemented no correction, did not modify pull request #201 or its branch, ran nothing destructive outside
disposable projects in local artifacts, sent production nothing but GET requests, and merged, deployed, activated and
began nothing.

## 2. What was reviewed, and how

**The commits.** Fifteen, from `main` at `b7c2a66` to `172449a`. The first three are the documentation-only closure of
the increment before this one. Of the other twelve, four change `projects-view.tsx` (`120f285`, `33c7129`, `e893916`,
`cb00979`), four the spec, and four the record and its evidence. The correction took five forms before this one; the
fifth, at `e893916`, is the one whose question, on a page pinched larger, moved what is seen sideways and put "Remove
it" under the finger. `cb00979` corrects that.

**The correction** [read]. One file. A project's Remove now stands at the end of its row of buttons. Pressed, it does
not turn into the removing button: the row is hidden and a question takes its place in the same grid cell, with what
is lost in words, "Remove it" at the start and "Keep it" at the end, over the place where Remove was and 36 px beyond
it. The focus goes to "Keep it" without scrolling. The page is then moved up or down, by `scrollBy`, only as far as
it takes to show the question clear of the application bar. Escape and "Keep it" close it and give the focus back to
Remove; a press or a key anywhere else closes it. There is no delay and no press is ignored. `deleteProject` is
called as before.

**Independence.** I built every artifact myself. Of the candidate's I ran its spec, and applied ten of its control diffs; I ran none of its probes. The probes are mine. I had
read two of the candidate's first (`lib.mjs` and `pinched.mjs`), and mine differ from its in kind where that mattered: the pinch is made by two
fingers (touch events through the DevTools protocol), and the page is then drawn under one finger to where Remove is
wanted, where the candidate's sets the scale and the offset from outside; the placements are chosen and not random;
every sequence compares everything the origin stores (localStorage, sessionStorage, every IndexedDB store
and the cookies) with what it stored before.

**The builds** [run; `outputs/isolation/`, `outputs/controls/`]. From `main`, from the head and from `e893916` (the
fifth form), each in the same directory with the same commands: the default, experimental and local-only artifacts of
`main` and of the head, and the default artifact of the fifth form. And 14 control artifacts, each the head's source
with one change, built in a second worktree so that the reviewed checkout was never modified: 10 of the candidate's
22 (its `.diff` files applied unedited) and 4 of my own.

**The browser.** Chromium 159.0.8154.112 (the headless shell this session provides), driven by the repository's
Playwright 1.61.1. It is not the build that Playwright 1.61.1 downloads, which is not installed here; it is the
version the candidate's own probes print. CI ran the pinned build. Touch is that browser's emulation
([LIMITATIONS.md](LIMITATIONS.md), section 1).

**The probes** (`probes/`), all against artifacts served on loopback only, with five disposable projects seeded into
a fresh browser profile. Each refuses any address but `http://127.0.0.1:<port>`.

| | Probe | What it does |
|---|---|---|
| 1 | `rv-repeat.mjs` | Remove pressed again at one place: mouse, tap (middle, inside and up to 15 px outside each edge, two contacts), keys. 22 sizes, 5 cards, 4 placements in the window |
| 2 | `rv-pinch.mjs` | The page pinched by two fingers to about 1.3, 2 and 3 times, drawn under one finger, then tapped twice and on to six times; Enter twice; a double-click on a desktop with a touch screen |
| 3 | `rv-deliberate.mjs` | The question used on purpose: its name and description, the focus, every way of cancelling and of removing, the keyboard alone, a browser that does not focus a pressed button, axe |
| 4 | `rv-twice.mjs` | "Remove it" pressed two to ten times at one place (PDS-RL-5) |
| 5 | `rv-reflow.mjs` | Windows whose scrollbars take room, at heights where asking brings a scrollbar in |
| 6 | `rv-pinch-trace.mjs` | Probe 2 with the state recorded after every tap (made from it by `make-trace-probe.py`) |
| 7 | `rv-under-bar.mjs` | Six presses at one place with Remove just below the application bar |

Probes 6 and 7 were written during the review, after probe 2 showed what section 5 reports.

**The sizes.** The 17 the pull request reports (280 × 653 to 2560 × 1440) and 5 of my own: 500 × 800 and 544 × 700,
in the band where the cards go from one column to two; 915 × 412; 1366 × 768; 3840 × 2160.

## 3. A repeated press does not confirm the removal (point 1)

### 3.1 Two presses and more, for real [run; `outputs/repeat/summary-head.txt`]

Probe 1, at the head: 22 sizes, each of five cards (which differ in height), with the card's Remove in the middle of
the window, 2 px below the application bar, at the window's bottom edge, and cut by the bottom edge so that 45% of
it shows.

| | Sequences | Of which asked | **Projects removed** | Stored records differed after it had asked |
|---|---|---|---|---|
| Mouse: two presses 0, 80, 300 and 1,200 ms apart, in the middle and near two corners; a double-click, twice; four presses; two slow ones | 4,400 | 4,400 | **0** | 0 |
| Tap: the middle; 2 px inside each edge; 3, 8, 12 and 15 px outside each edge and 9 px outside each corner; contacts of 1 and 16 px; five taps | 9,202 | 7,295 | **0** | 0 |
| Keys: Enter, Space and the numeric Enter twice; Enter twice 600 ms apart; Enter then Space; Enter and Space five times; Enter and Space held | 990 | 990 | **0** | 0 |
| **All** | **14,592** | 12,685 | **0** | **0** |

- **No sequence removed a project.**
- **No press after the first reached "Remove it".** In the 11,695 sequences by mouse and by tap that asked, the second
  press reached "Keep it" in 8,666, the question's words or its row in 1,729 and no control in 1,300. The third and
  later presses reached Remove, "Keep it", the words or no control, and nothing else.
- **"Remove it" was never near the pressed point.** The least distance to the side, measured with the question open
  after the first press, was 57.7 px by mouse and 42.8 px by tap, the latter from a tap 12 px outside Remove's left edge with a 16 px
  contact, both at 280 × 653.
  It was within 16 px, the reach by which this browser gives a tap to a nearby button, in no sequence.
- **Where a tap did not ask, it had not pressed Remove.** In 1,907 tap sequences the question did not open: in 1,883
  the first tap, from outside an edge, reached something else or nothing, and in 24 a tap on a Remove cut by the
  window's bottom edge produced no click. 400 of them changed what is stored: a tap from above Remove's top edge
  reached Duplicate, the button above it where the row wraps, and made a copy (736 copies in all). That is a tap on
  Duplicate's side of the gap between two buttons. `main` has the same kind of thing with other
  neighbours, since Remove stood elsewhere in its row there: on the same 8 sizes and two cards, 164 tap sequences
  that never pressed Remove changed what is stored at `main` (Rename, Duplicate or Open reached) and 68 at the head. It is not a repeated press on Remove and I do not
  count it against the correction. None of them removed anything.

The placements of probe 1 do not include the band just below the application bar where section 5's finding lives,
and its taps under the bar were two and five at 2 px below it. Section 5 is what probe 1 missed.

### 3.2 The same probe at `main` [run; `outputs/repeat/summary-main.txt`]

The probe unchanged, against the default artifact I built from `main`, at 8 of the 22 sizes (320 × 568, 390 × 844,
540 × 720, 844 × 390, 1024 × 768, 1440 × 900, 1920 × 1080, 2560 × 1440) and two of the five cards. The head's column
is the head's own run, cut down to the same sizes and cards.

| | Sequences | Sequences that removed a project at `main` | At the head |
|---|---|---|---|
| Mouse | 640 | **560** (599 projects) | 0 |
| Tap | 1,346, of which 835 pressed Remove at `main` | **666** (690 projects) | 0 |
| Keys | 144 | **128**: every kind but Space held | 0 |
| All | 2,130 | **1,354** | **0** |

At `main` the least distance to the side was 0 px: the removing button stood under the pressed point. Two presses 1,200 ms apart removed the project in 56 of 64. So the probe finds the defect
where it is, and the 0 at the head is not a probe that cannot see.

### 3.3 A window whose scrollbars take room [run; `outputs/reflow/summary-head.txt`]

The question is taller than the row it replaces. In a window with classic scrollbars, at a height where the page
just fits, asking can bring a 15 px scrollbar in, and the page becomes narrower under the pointer between the two
presses. Probe 5 looks for that: 13 widths from 390 to 2,560 px, the window's height set from 1 px under the page's
height to 48 px over it, with one, two, three and five projects, by mouse and by tap.

**2,860 double presses, all of which asked: none removed a project and nothing stored differed.** A scrollbar came
in on asking 258 times, at 9 of the widths. The buttons then moved sideways by up to 15 px. The number of columns
changed in none. "Remove it" stood 123.7 px or more to the side of the pressed point throughout, and 128.7 px or
more where a scrollbar had come in. The 36 px by which "Keep it" reaches beyond Remove is more than the scrollbar
takes.

### 3.4 The candidate's own sweeps, summed again [read, run; `outputs/candidate-evidence/resum.txt`]

From the raw files in the evidence directory, with a script of mine: 459 double presses at 17 sizes, none removed
anything, and at `main` 432 of 459 did; the acting button over the pressed place at 0 of the places measured at the
head and at 280 at `main`; 1,760 sequences, 1,332 asked, 5,674 presses, no project removed, at 13 sizes and at a page
zoom of 50% (300 sequences, 201 asked) and text at 200%; 381 double taps on a pinched page, all asked, none removed,
no sideways movement, "Remove it" 102.5 px or more aside, and 48 of 48 removed at `main`. **Every figure is the
record's.**

## 4. With the page pinched larger (point 2)

### 4.1 How it was done [run]

Probe 2 does not set a scale. It pinches: two touch points moved apart on the page, through the DevTools protocol,
until the scale that the browser reports is near 1.3, 2 or 3 times (it reached 1.2 to 1.5, 1.9 to 2.2 and 2.3 to 3.5).
It then draws the page under one finger, one direction at a time, until the card's Remove stands where it is wanted in
what is seen: at the left edge, a quarter across, in the middle, at the right edge, cut in half by the left edge and
by the right edge; and in the middle of the height, near the bottom and near the top. Where the page's own edge keeps
Remove from a place, that place is recorded as not reachable and not counted (1,451 at the head). Then it taps Remove at one place of the
screen twice, and on to six times, with a narrow contact and with one 16 px wide on the screen, 70 and 400 ms apart;
presses Enter twice; and, on a desktop with a touch screen, double-clicks.

Nine sizes: seven emulated phones and tablets, upright and sideways (320 × 568 to 1024 × 768), and two desktops with
a touch screen (1280 × 720, 1440 × 900). Three cards.

### 4.2 At the head [run; `outputs/pinch/summary-head.txt`]

| | |
|---|---|
| Sequences placed | **1,573**, every one of which asked: 1,260 by tap, 252 by Enter twice, 61 by double-click |
| **Projects removed by two presses** | **0** |
| **Projects removed by six** | **0** |
| **What is seen moved sideways when the question opened** | **in 0 of 1,573** |
| It moved up or down | in 843, by up to 153.7 px of the screen |
| **"Remove it" after the first press** | **98.8 px of the screen or more to the side of the finger**; within 16 px of it in no sequence; in the finger's columns in none |
| Under the finger after the first press | "Keep it" in 1,362; the question's words in 208; the card in 3 |
| What is seen moved sideways after the second press | in 0 |
| A tap reached "Remove it" | in 0 of 1,260 sequences of six |

**The correction holds on a pinched page.** Asking moves what is seen up or down only, at every size, scale and
place I reached, and the removing button stays far to the side.

One thing it does not hold is section 5's: in 22 of the 1,260 sequences of six taps, all with Remove near the top
of what is seen, a tap after "Keep it" reached Duplicate or Export.

### 4.3 The failure of the earlier form, reproduced [run; `outputs/pinch/summary-fifth.txt`]

The same probe against the default artifact I built from `e893916`, at four of the nine sizes (390 × 844, 844 × 390,
768 × 1024, 1280 × 720 with touch) and two of the three cards. The head's column is its own run cut down to the same
sizes and cards.

| | The fifth form | The head |
|---|---|---|
| Sequences placed | 454 | 473 |
| **Two presses removed the project** | **42** | **0** |
| **What is seen moved sideways when the question opened** | **in 317**, by 1.4 to 935.3 px of the screen | **in 0** |
| "Remove it" in the finger's columns after the first press | in 80; within 16 px of it in 51 | in 0 |
| Under the finger after the first press: the removing button | in 48 | in 0 |

The removals were at 844 × 390 pinched to 1.9 and 3 times (10 and 7), at 768 × 1024 pinched to 1.7 and 3.5 times
(10 and 1) and at 1280 × 720 pinched to 2 and 3.5 times (10 and 4). At 390 × 844 what is seen moved sideways in 46
sequences and none removed. **That is the failure the record reports of its earlier form, by a pinch made another
way, and the head does not have it.** The candidate's own D14 fails at that form and passes at the head here too
(section 9.1).

### 4.4 At `main` [run; `outputs/pinch/summary-main.txt`]

The same probe at four sizes (390 × 844, 844 × 390, 1024 × 768, 1440 × 900 with touch), pinched to between 1.9 and
2.2 times, two cards: **201 sequences placed, and two presses removed the project in all 201**. The removing button
was under the finger after the first press in all 201, and six taps removed 403 projects. Nothing moved sideways at
`main` either; there it did not need to.

### 4.5 What this does not show

Emulated touch in one browser. Whether a real phone moves what is seen as this browser does when a control takes the
focus or a page scrolls under a pinch, and what Safari's double-tap zoom does with two taps on a button, are not
shown by this and stay with A8 (section 15). **Only the project question was pinched.** The other confirmation
patterns were not measured on a pinched page: that is PDS-RL-7, retained for the consolidated confirmation
assessment.

## 5. Three or more presses at one place (F-1)

This is the finding that decides the verdict. It is not a deletion.

### 5.1 What the criterion says [read]

PDS-AC2 (the record, section 5): "By mouse, by tap and by a 16 px contact; 0 to 3,000 ms apart; in the middle, 1, 3
and 6 px inside each edge, and 1 to 15 px outside it; and 3 to 10 presses in a row: **no project is removed and the
data is unchanged**", where "unchanged" is defined above the table as "every stored record, byte for byte". Section 14
says it is met. Section 11 says of the 1,760 sequences of 2 to 10 presses: "No project removed. Nothing else changed
either, unless the page was scrolled between presses and another control, Duplicate or Open, came under the pointer",
the scroll meant being the probe's own. The authorization (A6-DECISIONS.md, section 32) asks for "data intact after a
cancelled or unintended interaction".

### 5.2 Remove just below the application bar [run; `outputs/under-bar/summary-head.txt`]

Probe 7 puts a card's Remove with its top 0 to 45 px below the foot of the application bar, in steps of 3 px, and
presses six times at one place of the window, 80 ms apart: by tap with a 16 px contact, by tap with Playwright's
narrow contact, and by mouse. Three cards, the 17 of the 22 sizes at which the page can be scrolled that far. Nothing
is scrolled or moved by the probe between the presses.

| | Sequences of six | A project removed | A press reached another control | Stored records differed |
|---|---|---|---|---|
| Tap, 16 px contact | 770 | 0 | **53**: Duplicate in 29, Export in 24 | **29** |
| Tap, narrow contact | 770 | 0 | **8**: Duplicate in 6, Export in 2 | **6** |
| Mouse | 770 | 0 | 0 | 0 |
| All | 2,310 | **0** | **61** | **35** |

It happens at 8 of the 17 sizes, every one of them a size the record reports: 280 × 653 (Export), 360 × 640 (Duplicate),
412 × 915 (Export), 600 × 960 (Export), 640 × 360 (Duplicate), 844 × 390 (Export), 1024 × 480 (Duplicate) and
1024 × 768 (Duplicate), with Remove's top 15 to 45 px below the bar's foot. In 55 of the 61 the order is the same:
**the first press asks, the second reaches "Keep it", the third reaches Duplicate or Export**. In the other 6 it is
the fifth or the sixth press, after the question was opened and cancelled twice.

What happens, as measured:

1. Remove stands a little below the bar. The question is taller than the row of buttons it replaces, and its top
   would be under the bar. The correction moves the page to bring it clear (PDS-D5, as designed): by 13 to 31 px in
   these sequences (by 1 to 5 px at 640 × 360, where the rest of the movement came when the question closed).
2. The finger is now over the question's words, some 14 px above "Keep it". A tap is given to the button nearest it,
   which is "Keep it". The question closes. That is the correction working: the second tap cancels.
3. **The page does not move back.** It stood 20 to 31 px from where it began after the second press. Remove is now
   lower than the finger by that much, and what stands above Remove is the row above it wherever the card's buttons
   wrap into two rows: Duplicate or Export.
4. The third tap is given to that button. Duplicate makes a copy of the project, and each further tap another.
   Export downloads the project's file.

The mouse never did it in 770 sequences: its second press lands on the question's words, which are no control, and the
question stays open. A narrow contact did it 8 times.

**What is stored afterwards** (`outputs/under-bar/what-is-stored.txt`): the five projects' own entries and every
record under their ids are byte for byte what they were. Two entries and two `composer.project.flows.<id>` records
are added, named "Review one copy" and "Review one copy copy". Nothing is lost and nothing of an existing project
changes. The data is not unchanged.

### 5.3 On a page pinched larger [run; `outputs/pinch/summary-head.txt`, `outputs/after-keep/summary.txt`]

The same thing happens on a pinched page, by a second cause as well. In the pinch probe (section 4), of 1,260
sequences of six taps at the head, **22 reached Duplicate (18) or Export (4)**, all 22 with Remove near the top of
what is seen, at 1024 × 768 pinched to 2, 2.3 and 3 times and at 844 × 390 pinched to 1.9 times; first at the third
tap in 16 and at the fifth in 6. Stored records differed after 18. No tap reached "Remove it" and none removed
anything.

Probe 6 is the pinch probe with the state recorded after every tap. With Remove near the top of what is seen, after
the second tap reached "Keep it", what is seen had moved up or down by up to a further 92.8 px of the screen, beyond
what asking had moved it. The record after one such sequence (1024 × 768 pinched to 2, the trial that led me to it):
before the first tap Remove's top is 45.2 px below the top of what is seen; after "Keep it" it is 66.9 px below it,
the focus is on Remove, and the finger is on the row above.

The cause I could isolate is the focus given back. `projects-view.tsx` line 134 gives the focus back to Remove with
`focus()`, where the question's own focus is taken with `focus({ preventScroll: true })` (line 52). A browser scrolls
a focused element into view, and on a pinched page it also keeps it clear of the root's scroll padding (67 px, the
application bar's height), although the bar is not in what is seen there. **This is a diagnosis and not a correction:**
I built a control, m4, that differs from the head in that one call (`outputs/controls/m4-…diff`), and ran the same
probe against it:

| Remove near the top of what is seen, 45 sequences each | Head | m4 |
|---|---|---|
| What is seen moved further after "Keep it", at most | 92.8 px of the screen | 20.3 px |
| A later tap reached another control | 9: Duplicate in 8, Export in 1 | 1: Export |
| Stored records differed after | 8 | 0 |

So the focus given back is the larger part of it on a pinched page, and not all of it. Unpinched it is no part of it:
m4 behaves as the head does under the bar (a press reached another control in 29 of 135 sequences at three sizes, and
in 29 of 135 at the head at the same three; `outputs/under-bar/summary-m4.txt`). The page that has moved on asking and stays moved is the other cause, on both.

With Remove in the middle of the height of what is seen, no later tap reached another control in any of 36 sequences
at the head.

### 5.4 Why the candidate's evidence does not show it [read, run]

- **The sweeps never put Remove there.** `pressed-again.mjs` brings Remove into view with `scrollIntoView` and a block
  of "center", "nearest" or "end". None of the three leaves its top 15 to 45 px below the bar. My own probe 1 did not
  either: its placement "right under the application bar" is at the bar's foot, where it does not happen, and its
  taps there were two. I found it in the pinch probe's six taps and then looked for it unpinched.
- **The spec's tests of three or more presses are in the middle of the window** (D2, D9, D10), and D12 and D13, which
  place Remove against the bar, press once.
- **The pinched tests and sweeps tap twice** (D14; `pinched.mjs`, 381 double taps).
- The 1,760 sequences record "other records changed in N (0 of them with no scroll between the presses)". That is
  true of what was sampled. The sentence built on it in section 11 is wider than the sample.

The candidate's spec passes against m4, 59 of 59, as it does at the head: no test holds either behaviour.

### 5.5 What it is, and what it is not

- **It is not a deletion, and it cannot become one by this route.** A project is removed only by a press on "Remove
  it". The question is open only after a press on Remove, and "Remove it" is then 42.8 px or more to the side of the
  pressed point and the page moves up or down only (sections 3 and 4). In 2,310 + 1,260 + 81 sequences of six
  presses none reached "Remove it".
- **It changes what is stored without the person meaning it**: a copy is made, or a file is downloaded. Both can be
  undone: a copy by removing it, deliberately.
- **It is made by this correction.** At `main` there is no question and nothing moves. At `main` the second of these
  presses removes the project, for good, which is worse in every one of these sequences.
- **It takes three presses**, a finger-wide contact in 53 of 61, and Remove in a band some 10 to 30 px deep below the
  bar, or near the top of what is seen on a pinched page; and a card narrow enough that its buttons wrap.
- **It is the same kind of thing as PDS-RL-5** (section 8): a press repeated after the question has closed reaches
  whatever now stands there. PDS-RL-5 needs a deliberate press on "Remove it" first. This does not.

By the criterion as the plan wrote it and as section 14 claims it, PDS-AC2 is not met for 3 to 10 presses in a row.
Its first clause, that no project is removed, is met everywhere I looked.

## 6. Deliberate removal, cancelling, the focus, the keyboard (point 3)

Probe 3, at 320 × 568, 390 × 844, 768 × 1024, 1440 × 900 and 2560 × 1440, on the head's default artifact, with five
disposable projects written again before each removal. **200 checks, 200 passed** [run; `outputs/deliberate/head.txt`].

**What the question is.**

- A group with a name, "Remove “<the project's name>”?", and a description: "Remove this project? Its screens and
  journeys go with it. This cannot be undone." Found by role and name, with exactly two buttons, "Remove it" then
  "Keep it".
- While it asks, the card's own five buttons are out of the accessibility tree and cannot take the focus.
- Both buttons are in view and uncovered when it opens, 95.1 × 32 px and 110 × 32 px (WCAG 2.5.8 asks 24 × 24), and
  the page does not overflow sideways, at every one of the five sizes.
- axe, WCAG 2.0 to 2.2 at A and AA, over the whole page: no violation with the question open and none with it
  closed.

**The focus.**

- Asked by mouse, by Enter or by Space, the focus is on "Keep it", and after a key it is shown as focused (a 2 px
  outline). So a second Enter or Space presses "Keep it".
- Shift+Tab goes to "Remove it" and the question stays. Tab goes back to "Keep it".
- Tab on from "Keep it", or Shift+Tab back past "Remove it", leaves the question, which closes; the focus is on the
  control the person went to, and nothing stored differs.
- Answered by "Keep it" or Escape, the focus goes back to the card's Remove. (This is the call that section 5.3
  measures on a pinched page.)
- After a deliberate removal the focus falls to the page: PDS-RL-3, as recorded.

**Cancelling.** Each of these closes the question and leaves every stored record byte for byte: "Keep it" by mouse,
by tap, by Enter and by Space; Escape on "Keep it" and on "Remove it"; a press on the page's heading; a tap on the
bare page; a press on another card's Rename, which opens that field; another card's Remove, which opens that card's
question and closes this one. A press on the question's own words does not close it. After all of them and a reload,
the five projects and every record are as they were.

**Removing on purpose** works by mouse, by tap, by Enter, by Space, and by the keyboard alone from the top of the
page (Tab to the card's Remove, Enter, Shift+Tab, Enter): the project goes at once, with the records under its id and
nothing else, and it is still so after a reload. Removing the project that is open clears the pointer to it.

**A browser that does not give the focus to a pressed button** (Safari; Firefox on a Mac), imitated in Chromium by
refusing the focus on every pressed button: "Keep it" still cancels and "Remove it" still removes that project and
nothing else. This is an imitation; the real browsers are A8's.

**Enter held down on Remove** opens the question, and the key's repeats then press "Keep it", Remove again, and so
on until it is let go (PDS-RL-6, as recorded). In my 220 such sequences at 22 sizes, 110 with Enter and 110 with Space, no
project was removed and nothing stored differed.

**What I did not check here**: a screen reader's announcements; the order in which a switch or a braille display
meets the two buttons; forced colours and reduced motion beyond what the candidate's spec holds. All A8's.

## 7. Data, identity and storage semantics (point 4)

**The code that stores and removes is not touched** [read]. Between `main` and the head, one file under `apps/` or
`packages/` differs: `apps/composer/app/views/projects-view.tsx`. In it `deleteProject(p.id)` and
`duplicateProject(p.id)` are called as before, each from one place. `projects.ts` and `state.tsx` are byte for byte
`main`'s. No storage key is added, renamed or read differently.

**When the removal is not deliberately confirmed, nothing stored changes** [run]. "Stored" here is everything the
origin holds: every `localStorage` and `sessionStorage` entry, every IndexedDB store and the cookies, compared as
strings before and after.

| What was done at the head | Sequences | Stored afterwards |
|---|---|---|
| Remove pressed 2 to 10 times, once the question had opened (section 3) | 12,685 | Byte for byte the same in all |
| Remove pressed 2 to 6 times on a pinched page (section 4) | 1,573 | The same in all but the 18 of section 5 |
| "Keep it", Escape, a press elsewhere, Tab away (section 6) | 10 ways at 5 sizes, then a reload | The same |
| The candidate's own D2, D5, D9, D10 and D14, which compare every stored record | 59 tests, twice | Pass |

**The exceptions, all of them in this review**:

- **Section 5 (F-1)**: copies added by Duplicate under a third or later press. The existing projects' entries and
  records are byte for byte the same; entries and `composer.project.flows.<new id>` are added.
- **A first tap from just above Remove's top edge in a narrow card reaches Duplicate**, which stands right above it
  there: 400 of my 9,202 tap sequences at the head, all with the tap outside Remove. The question never opened in
  them. `main` has the same with its own neighbours of Remove: 164 such sequences against the head's 68 on the same
  8 sizes and two cards (section 3.1). The candidate's record names it among its departures.

**Identity** [run]. A project's `id`, name, description, `createdAt` and `updatedAt`, and the order of the list, are
part of the bytes compared above: none changes by asking, cancelling or leaving. Nothing is re-written on the way:
`composer.projects.v1` is the same string, not an equal one.

**A deliberate removal leaves exactly what `main`'s leaves** [run; `outputs/deliberate/`]. The same seed, with a
fixed clock, removed at the head and at `main` by mouse, tap, Enter, Space and the keyboard alone at five sizes, and
with the project open: the 30 records of what is stored afterwards are one file at both, byte for byte
(SHA-256 `20450db7…e422f`). The project's entry and the four records under its id go
(`composer.project.flows|examples|vocab|blocks.<id>`); the pointer `composer.lastProject.v1` is cleared if it named
that project; the other projects' records, the appearance setting and an unrelated record I planted stay. After a
reload it is still so.

**The removal is still final.** There is no undo, at the head as at `main`. The correction makes the confirmation
harder to give by accident; it does not make a removal recoverable. That is the authorized scope.

## 8. "Remove it" pressed again and again; PDS-RL-5 classified (point 5)

### 8.1 What I measured [run; `outputs/twice/summary-head.txt`, `summary-main.txt`]

Probe 4 opens the question, aims at the middle of "Remove it", and presses there two times and ten times, by mouse and
by tap (60, 90 and 400 ms apart, two contacts), and by key (Enter ten times, and Enter held). 22 sizes; five, two and
one project; the first card and a middle one. After every press it records how many projects are left, what the
press reached, whether a file was downloaded and whether the Projects page was left.

| | Head | `main`, the same probe on "Really remove?" |
|---|---|---|
| Sequences | 704 | 704 |
| **Removed exactly the project aimed at** | **704** | 495 |
| **Removed more than one** | **0** | **209**: 82 by mouse and 127 by tap; two in 133, three in 60, four in 1, **all five in 15** |
| A file was downloaded (a card's Export) | 196 of the 528 by mouse and tap | 0 |
| A project was opened (a card's Open) | 39 of the 528 | 17 |
| By key, anything but the one removal | 0 of 176 | 0 of 176 |
| Stored records that differed, beside those under the removed project's id | `composer.projects.v1` (the entry gone) in all; `composer.lastProject.v1` in the 39 that opened a project; **nothing else** | `composer.projects.v1` in all; **the records of other projects, gone, in the 209**; the pointer in the 17; and copies made where a press reached Duplicate |

**The record's claim holds: pressed again, "Remove it" removes no other project.** Not in 704 sequences of up to ten
presses, at any size, with one project, two or five.

**The reported interaction is real**, and wider than the three sizes of the record's `removed-twice.txt`:

- When the project is removed its card goes, and the next card takes the place. The second press lands on that card,
  where "Remove it" was: at the start of the row. **At 14 of the 22 sizes that is the next card's Export**, and the
  press downloads that project's file: in 196 sequences, and nine times over in 162 of them, once for each further
  press.
- **At 500 × 800, 540 × 720 and 544 × 700 it is the next card's Open** (and once at 320 × 568): the project is opened
  in the workspace, in 39 sequences. The presses that follow land in the Build view, on the field for what to build,
  on the provider's and the model's selectors, on a label or the heading. None of them started anything, and nothing
  was stored but the pointer to the project last opened.
- Where no card takes the place (the last project removed, or the place falls between cards), the later presses
  reach no control.
- **By key it does not happen.** After the removal the focus falls to the page (PDS-RL-3), and Enter does nothing
  more: 176 of 176.

### 8.2 Classification

**PDS-RL-5 is a retained limitation, correctly reported, and not a defect of this correction's outcome. It is not a
condition of acceptance.**

- **It is not an inadvertent deletion and cannot become one.** The first press on "Remove it" is the deliberate one.
  Nothing a further press reaches removes anything, and PDS-AC4 ("Pressed twice, it still removes only that one") is
  met.
- **What it does is recoverable.** A downloaded file is a copy of a project that is still there. An opened project is
  closed again from the workspace. No stored record of any project changes.
- **It is an improvement on `main`**, where the same presses removed a second project and more (the right-hand
  column).
- **It is not harmless to the person.** A file they did not ask for, nine times, or a workspace they did not open,
  directly after removing something for good, is a confusing thing to be shown. And the project whose file is
  downloaded or which is opened is **not** the one they acted on.
- **Its kind is the one section 5 describes**: when a control goes away under a press, the next press at that place
  reaches whatever stands there now. Here it follows a deliberate confirmation. In section 5 it follows a
  cancellation, without any deliberate act, which is why I treat the two differently.

It belongs to the consolidated confirmation correction, with the question of what should stand where a removed card
was for the moment after it goes. The record should say at how many sizes it happens and that the count of
downloads follows the count of presses; `removed-twice.txt` shows three sizes and four presses.

## 9. Failing first, the controls, regression and the evidence's integrity (point 6)

### 9.1 Failing first [run; `outputs/candidate-spec/progress.txt`]

Each run is the spec named, unedited, against an artifact I built and served, with this session's Chromium.

| Spec | Artifact | Result | The record says |
|---|---|---|---|
| As first committed, `07f516b` (48 tests), before any correction | `main` | **38 failed, 10 passed** | 38 failed, 10 passed |
| The head's (59 tests) | `main` | **46 failed, 13 passed** | 38, and the 8 of D12 to D14; the 13 are its controls, which must pass at `main` |
| The head's | The fifth form, `e893916` | **3 failed, 56 passed**: the three D14 tests, "asking does not move the page sideways, and tapped twice removes nothing", at 390 × 844 and 844 × 390 pinched to 2 and 768 × 1024 pinched to 2.5 | The same three |
| The head's | The head, twice | **59 passed, 59 passed** | 59, three times |

The tests fail at `main` on the assertions written for the defect: the project was removed; the removing button
shares Remove's columns; there is no button that cancels. They are not failing for want of a selector. The pinch
tests fail at the form that had the pinch failure and pass at the head.

### 9.2 The candidate's controls, built and run again [run; `outputs/controls/`, `outputs/controls-spec/progress.txt`]

Ten of the 22, chosen to cover each part of the design: the placement (c01, c03, c05), a delay in place of it (c06,
c12), the focus (c07, c08), leaving (c13, c15) and the pinch correction (c21). Each `.diff` applied unedited to the
head in a second worktree, built, served, and the whole spec run against it.

| Control | Failed here | Failed in the record |
|---|---|---|
| c01 Remove not at the end of its row | 31 | 31 |
| c03 half the reach | 14 | 14 |
| c05 the two buttons changed over | 35 | 35 |
| c06 changed over, with a delay | 33 | 33 |
| c07 the focus on "Remove it" | 6 | 6 |
| c08 the focus not moved | 4 | 4 |
| c12 a delay as well | 7 | 7 |
| c13 leaving does not cancel | 18 | 18 |
| c15 leaving when the focus is lost | 4 | 4 |
| c21 brought into view by `scrollIntoView` | 3 | 3 |

**All ten agree, to the test.** For the other twelve I read the raw output of each of the candidate's runs against
its summary and against the record's table (`outputs/candidate-evidence/controls-check.txt`): all 22 agree, each
runs 59 tests, and each control's diff changes `projects-view.tsx` and nothing else.

c06 and c12 are the evidence that the correction does not rest on a delay, as the authorization requires: with the
buttons changed over, a half-second delay is beaten by a second press half a second later (c06 fails D2), and with
them in the right place a delay only makes a deliberate press do nothing (c12 fails D4, D8 and D10).

### 9.3 Four controls of my own [run; `outputs/controls/m*.diff`, `outputs/controls-spec/progress.txt`]

Each is one call or one line of the correction changed.

| Control | The change | The candidate's spec | What my probes show |
|---|---|---|---|
| m1 | The question takes the focus with `focus()`, without `preventScroll` | **59 passed** | No difference in 174 pinched sequences at 390 × 844 and 844 × 390 (scales 2 to 3.5): none removed, none moved sideways (`outputs/pinch/summary-m1.txt`) |
| m2 | What is seen is taken to be the window (`innerHeight`), not `visualViewport` | **59 passed** | Not measured |
| m3 | A key elsewhere does not close the question (the `keyup` listener removed) | **2 failed, 57 passed**: D5, leaving by Tab and by Shift+Tab | Not measured |
| m4 | The focus is given back to Remove with `preventScroll` | **59 passed** | Section 5.3 |

- **m3 is held**: D5 fails as it should.
- **m1, m2 and m4 pass the whole spec.** No test holds these three calls, each of which the record gives a reason
  for. That does not make them wrong. For m1 I found no case in which the call matters; it may be a precaution, and
  my pinch run against it covers two sizes. For m2 I measured nothing and do not know. m4 is the call of section
  5.3: the head's behaviour there and the behaviour without it both pass.
- A suite that passes with a line changed says nothing about that line. For the calls that guard a pinched page,
  which is where the earlier form failed, the record's own rule (a control that fails for each part of the design)
  is not met.

### 9.4 Regression [run, read; `outputs/regression/`]

**What I ran**, against the head's default artifact built and served by me:

- The candidate's spec: 59 passed, twice (section 9.1).
- **The default artifact's suites, both projects of `playwright.composer-smoke.config.ts`: the repository's 13 spec
  files, 190 passed, 0 failed.** That is the record's figure and CI's (`outputs/regression/summary.txt`). One of the
  13 is `composer-prod-smoke.spec.ts`, which makes a project and removes it: here it ran against the local artifact
  on loopback, never against production.
- In the same run, because I had placed it in `e2e/` for section 9.1 and my copy of the configuration lists it, **the spec
  as first committed ran against the head: 41 passed, 7 failed** of 48. Six are D2 at six sizes, "a tap on Remove
  (right, 1 px inside) asks"; one is D1 at 390 × 844, where 7 of the sampled points of the pressed place were no
  longer over the question. Both assertions were changed by the candidate after the tests were first written, and
  the record says so (section 10, "Departures from the plan, in the tests"). See F-7.

**What I read** and did not run: the experimental suite, the local-only suite, the agent suites, the web suite, the
unit tests and the typecheck, from both CI attempts' logs (section 11). The record's totals for them are the logs'.

**No existing spec file is changed** by the pull request, no assertion in one is weakened, and no threshold is
touched. `playwright.composer-smoke.config.ts` gains the new spec's name in one line.

### 9.5 The evidence's integrity [run; `outputs/identity/`]

- **Every manifest in the repository, checked at the head from the files as committed**: 68 manifests, 67 verifying
  in full. The other is `a6-2-evidence/main-ci-failure`, 27 of 28, inherited: it is the same at `main`, where there
  are 65 manifests and 64 verify in full. The three that are new are `inspector-safety-revisions-review` (my last
  review, 234 of 234, preserved byte for byte), `inspector-safety-closure-evidence` (66 of 66) and
  `project-deletion-safety-evidence` (136 of 136). That is the record's count.
- **Historical records are unedited.** No path that existed at `main` is modified but the five of section 10.1.
- **The evidence says what the record says it says**, wherever I summed it again (sections 3.4 and 9.2). Its probes
  print the same Chromium version as mine.
- **It contains no account value**: no token, no account identifier. Its production reading names the account's
  other Workers and their public hostnames, as the closure records before it do.
- **One claim is wider than its evidence**: section 11's sentence about 2 to 10 presses, and with it PDS-AC2's "Yes"
  (section 5.4 here). The evidence itself is sound; what it sampled does not reach the band.

## 10. The artifacts (point 7)

### 10.1 What the pull request changes [read; `outputs/identity/scope.txt`]

`main` at `b7c2a66` is an ancestor of the head. From it to the head: 441 paths added and 5 modified. Outside `docs/`
there are three: `apps/composer/app/views/projects-view.tsx` (modified), `e2e/composer-project-deletion.spec.ts`
(added) and `playwright.composer-smoke.config.ts` (one line: the spec's name added to the `composer-product` project).
`projects.ts` and `state.tsx`, where a project is removed, are untouched, as are the stylesheet, the workflows, the
lockfile and every `package.json`. No existing spec has a changed line, and no performance threshold is mentioned in
any changed file outside `docs/`.

Of the modified records, `A6-DECISIONS.md` (32 lines added, none removed) and `ROADMAP.md` (20 added, none removed) are
changed by addition. `INSPECTOR-SAFETY.md` has one line changed. That is the closure of the increment before this one
(`3cdbcdf`, a documentation-only record the branch starts from, as the authorization's baseline says); from `3cdbcdf`
to the head it does not change.

### 10.2 The three artifacts, built here from `main` and from the head [run; `outputs/isolation/`]

Each built in the same directory with the same commands (`probes/build-all.sh`), so that what differs is what the
source makes differ.

| Artifact | Files | Result |
|---|---|---|
| **Default** | 30 and 30, the same paths | 23 byte-identical. Six differ in per-build values only: the two manifests, whose path holds the build id; `index.html`, `index.txt` and `404.html`, in the build's 21-character keys; and the webpack runtime, which is the same 2,002 tokens with 13 one-letter names given out differently. **One differs in substance: chunk `414`**, 693,442 bytes at `main` and 695,538 at the head |
| **Experimental** | 58 and 58 | **No difference beyond per-build values**: the build id, two `generatedAt` timestamps, the per-build keys, and a runtime that is the same program with its letters given out differently |
| **Local-only** | 58 and 58 | **The same** |

Chunk `414`, with the minifier's local names made one: 10 differing stretches, 92 tokens out and 910 in, all between
tokens 104,309 and 107,054 of 143,223. Every one of them is in the Projects view, between its "no builds yet" string
and the examples section that follows it: the new `RemoveQuestion` function; the two refs and the layout effect that
gives the focus back; the grid that holds the row of buttons and the question in one cell; the row hidden while the
question is open; the "Really remove?" button gone; Remove's `marginInlineStart: auto` and its press recorded; the
question rendered. Nothing else in the chunk differs. The record counts the same difference its own way (11
statements out and 70 in, in 6 places) and names the same file.

The record says 25 files are byte-identical where I find 23. The two are the manifests: their path contains the build
id, which differed between my two builds and evidently did not between the candidate's. Their contents are identical
in mine.

**The deployment guards pass on every artifact built here**: `check-default-artifact.mjs` at the head, "30 files
clean of 138 markers"; `check-experimental-deploy.mjs` on the experimental artifact and, with `--local-artifact`, on
the local-only one.

The default artifact's change is confined to the authorized correction. The experimental and local-only artifacts are
unchanged.

## 11. Exact-head CI (point 8)

[read from GitHub: the run and job records of both attempts and the three job logs, downloaded whole;
`outputs/ci/`, where the logs are kept as downloaded and the records are reduced to what is read here]

One workflow run at the exact head, 51509795151, on `172449ac09c37bb02b3c64610c5e4c8658924b73`, event
`pull_request`. It has two attempts.

| | Attempt 1 | Attempt 2 |
|---|---|---|
| Run | started 04:31:40Z, concluded **failure** at 05:51:45Z | started 07:18:12Z, concluded **success** at 08:59:35Z |
| `protocol-p0` | job 159188200487, success, 04:31:49Z to 04:37:28Z | **not run again**: attempt 2 lists it as job 159268555418 with attempt 1's times (04:31:49Z to 04:37:28Z), carried over |
| `production-hosted-ai-off` | skipped | skipped |
| `test` | job 159188200874, **failure**, 04:31:55Z to 05:51:45Z | job 159268552900, **success**, 07:18:22Z to 08:59:34Z |
| Unit tests, summed over the packages from the log | 4,598, and the 4 of the S3 interoperability step | 4,598, and 4 |
| Typecheck | passes | passes |
| Web | 109 passed, 4 skipped | 109 passed, 4 skipped |
| Default artifact (smoke and product) | 190 passed | 190 passed |
| Agent | 90 passed | 90 passed |
| Experimental, both A2UI versions (1,592 tests) | **1,586 passed, 1 failed, 5 skipped** | **1,587 passed, 5 skipped** |
| Local-only build, its guard, the local-only suite (69), the agent with the experimental build (10) | **not run**: the job stopped at the failed step | 69 passed; 10 passed; the guard passes |
| Strip and Overview ratios printed by the performance test | 1.133 and 1.622 | 1.030 and 1.652 |

**Attempt 1's one failure** is `e2e/composer-v6d.spec.ts:102`, "V6d, criterion 13: Agents in the shell › 13 and 26:
Ask again keeps keyboard focus while it asks, and says so", in the `composer-experimental` project. The assertion that
failed is the one at line 131: the button's text was expected to be "Checking… (unavailable)" and "Ask again" was
received. The assertion before it, at line 129, that the focus stays on the button, passed. That is the test and the
form recorded as **RO-2** in `A6-DECISIONS.md`, section 20. The step that uploads a failure artifact ran and found no
files, so the log is all that CI kept.

**The rerun** is attempt 2 of the same run, on the same commit, and it ran the failed `test` job only. The pull
request's description says the owner authorized one rerun; I have that from the description and cannot read the
authorization itself from GitHub. Between the attempts the head did not move: both records name the same commit, and
the branch has no commit after it.

**The count.** Section 20 of `A6-DECISIONS.md` records four occurrences before this one, the fourth being the first in
CI, on `main` at `0f6dd7b`. This is the fifth, and the second in CI, as the description says.

**The description is accurate** in every figure above that it gives, and the SHA-256 of the two `test` job logs I
downloaded are the ones it prints: `5ca31c95…00b0e` for the failed one and `96d4c3c0…1c680` for the passing one.

Three things about it, none of which changes that:

1. **The cause of RO-2 is not established, and I do not claim one.** The description says so too. It also says the
   failure is "not from this change", on the grounds that the page is one of the experimental build, which the branch
   leaves unchanged. The second half I can confirm: the experimental artifact built from the head is the same program
   as the one built from `main` (section 10.2). That makes a cause in this change unlikely. It does not establish what
   the cause is, and a pass on a second attempt does not either.
2. **The two checks of 20 runs each that the description cites are not in the repository** (a commit would move the
   head), so I could not read them. I did not run that test.
3. **The first attempt's record is preserved only by GitHub and by the two hashes in the description.** The
   description says the logs go into the records at the closure. Until then the hashes are what ties them down. `outputs/ci/` here holds the three job logs as I
   downloaded them at 09:54Z, with the totals I took from them and the line of each in the log, so that the first
   attempt's record is in the repository from this review on.

Attempt 1 never ran the local-only steps. The claim that every suite passes at the exact head therefore rests on
attempt 2 alone for those four steps, and on both attempts for the rest except the experimental suite.

## 12. Production (point 9)

[read, GET requests only; `outputs/production/before.txt`, `after.txt`, and the SHA-256 of every served file beside
each. Nothing was pressed on production, no project was made or removed there, and no request other than GET was
sent. The repository's production smoke, which removes a project it makes (PDS-RL-4), was not run against
production. No account value is recorded.]

Read at 10:40Z and again at 12:05Z on 24 December. The two readings are the same in every line but the time, and
the 30 lines of served hashes are identical:

| | |
|---|---|
| Worker | `dspack-studio-composer`, on the custom domain `composer.aesthetic-function.com` |
| Deployment | `7af27b50`, made 23 December 23:18:40Z, version `e8270b08` at 100%. It is the deployment the candidate's own readings name |
| Bindings of the serving version | `AI`, `ASSETS`, `BETA_OPERATOR_LOG` "off", **`HOSTED_AI` "off"**, `PROPOSE_RATE_LIMIT` |
| Later uploads | Versions 769 to 771 are previews of this branch (alias `claude-zealous-feynman-l46w63`), the latest `659aae1c` at 04:33:57Z, under 3 minutes after the head commit's own time (04:31:12Z). **None is deployed.** Its `HOSTED_AI` is "off" |
| D1 databases in the account | 0 |
| `GET /api/models` | `{"models":["scripted"]}` |
| `GET /api/authority`, `/api/authority/health` | 404 |
| Files served | 28 with 200. All 29 files of the candidate's "before" reading and all 29 of its "after" are served now with the same SHA-256 |

**What production serves is `main`, and not this correction.** The chunk that holds the Projects page,
`414.d6a2a8d6f591cf58.js`, is byte for byte the chunk of that name that I built from `main`
(SHA-256 `8cdbd3b0…5bba`). It contains "Really remove?" once and "Remove this project?" not at all. 24 of the 28
served files are byte-identical to my build of `main` under the same name, and the other four differ in per-build
values. **So the defect is live, the correction is not deployed, and nothing of this pull request has reached
production.** That is as it should be at this stop.

One reading differs from the candidate's by the request and not by the site: `index.html` and `404.html` are served
with 7,891 and 10,065 bytes to a plain request and with 8,258 and 10,432 to one that asks as a browser does, because
the edge adds its analytics beacon to pages a browser asks for (recorded in `docs/deployment.md`). The candidate's
hashes for those two are of the second form, and I read both.

Production's identity and isolation are intact.

## 13. Findings

| | Finding | Weight |
|---|---|---|
| **F-1** | **Three or more presses at one place can reach Duplicate or Export after "Keep it" has cancelled** (section 5). With Remove a little below the application bar: 61 of 2,310 sequences of six presses at 8 of 17 sizes, 53 of them with a finger-wide contact, none by mouse; stored records differed after 35. On a pinched page with Remove near the top of what is seen: 22 of 1,260. **No project is removed.** The existing projects' records are untouched; copies are added or a file is downloaded. It is made by the correction (the page moved on asking and not moved back; on a pinched page also the focus given back). **PDS-AC2's "the data is unchanged" for 3 to 10 presses in a row is not met there, and section 14 of the record says it is.** No test and no sweep of the candidate's places Remove there with more than two presses | **Decides the verdict.** PDS-TR-1, PDS-TR-2 |
| **F-2** | **PDS-RL-5 is real and wider than reported** (section 8): at 14 of 22 sizes the press after "Remove it" downloads the next project's file, as many times as it is repeated; at 3 sizes (once at a fourth) it opens the next project. No other project is removed in 704 sequences, where `main` removed more than one in 209 of 704 | Retained limitation, not a condition. Its extent belongs in the record (PDS-TR-2) |
| **F-3** | **Three calls of the correction are held by no test** (section 9.3): the candidate's spec passes 59 of 59 with the question's `preventScroll` removed (m1), with `visualViewport` replaced by the window (m2), and with the focus given back without scrolling (m4). m1 changed nothing in 174 pinched sequences. m2 I did not measure. m4 is part of F-1 | m4 with PDS-TR-1. m1 and m2 should gain a test or a line in the record when the file is next touched |
| **F-4** | **The record's sentence on 2 to 10 presses is wider than its sample** (sections 5.4, 9.5). The evidence is sound and re-sums to the record's figures | PDS-TR-2 |
| **F-5** | **Exact-head CI is accurately described, and rests on one attempt for four steps** (section 11): attempt 1 stopped at the experimental suite and never ran the local-only build, its guard, the local-only suite or the agent with the experimental build. The first attempt's log and the two 20-run checks are outside the repository until the closure. **RO-2's cause is not established** | For the closure. Not a condition |
| **F-6** | **Production serves `main`**, with the defect in it (section 12). Nothing of this pull request is deployed | For the owner. As it should be at this stop |
| **F-7** | **The tests as first written do not all pass at the head, and one of them had met F-1's ground** (section 9.4). The spec as first committed fails 7 of 48 at the head, on two assertions the candidate later changed: that a tap 1 px inside Remove's edge asks (now from 3 px), and that every point of the pressed place is over the question (now: over no control but "Keep it"). The record discloses both. The second is the displacement of section 5: with Remove near the bar the page moves on asking and the pressed place is over the card's own text. The first test refused that; the changed one allows it; what a third press then meets was not followed | Disclosed, and the first change I find reasonable (2 px inside always asked in my probe). The second is part of PDS-TR-1's ground. Not a separate condition |

What I looked for and did not find: a sequence of two presses, taps or keys that removes a project (sections 3, 4);
any sideways movement of what is seen on asking (section 4); a stored record of an existing project changed by
anything but a deliberate removal (sections 5.2, 7); a second project removed by repeating "Remove it" (section 8);
a control result or a total that differs from the record's (section 9); a difference in the experimental or
local-only artifact (section 10); a change of production (section 12).

## 14. The targeted revisions

Two, and narrow. Neither reopens the design: the placement, the absence of a delay, the focus on "Keep it", leaving
that cancels and the vertical-only movement on asking are verified and should stay as they are.

**PDS-TR-1. Presses repeated at one place must leave the data unchanged wherever Remove can be pressed.** PDS-AC2's
second clause is to hold where it does not now: with Remove's top anywhere from the application bar's foot to some
50 px below it, at every size, by a finger-wide contact as well as a narrow one; and on a page pinched larger with
Remove near the top of what is seen. Three to ten presses in a row at one place reach Remove, the question's own
buttons and words, or no control, and every stored record is byte for byte what it was.

- With tests that fail first at `172449a` on that assertion, unpinched and pinched, and at least one control that
  takes the correction away again.
- Not by a delay and not by ignoring a press, as the authorization says.
- Without losing what is verified here: in particular, asking must still move what is seen up or down only on a
  pinched page (D14), both buttons must still be in view when the question opens (D12, D13), and "Keep it" must
  still be what a second press at Remove's place meets.
- How is the candidate's to design. What I measured that bears on it is in section 5: the page moves on asking and
  does not move back when the question closes; on a pinched page the focus given back moves what is seen as well;
  and changing that one call (m4) removes most of the pinched cases and none of the unpinched ones. I tested no
  correction.

**PDS-TR-2. The record, by addition.** Nothing earlier edited.

1. Section 11's sentence on 2 to 10 presses and section 14's "Yes" for PDS-AC2, qualified for what was sampled at
   `172449a`, with what F-1 is and where.
2. PDS-RL-5's extent: at how many sizes the next card's Export or Open is reached, and that the downloads follow the
   presses (section 8).
3. The calls that no test holds (m1, m2), either given a test or named as such.

A second review can be confined to PDS-TR-1 and PDS-TR-2 and to whether what is verified here is preserved.

**For the owner.** The verdict is on the criteria as the plan wrote them and the authorization's "data intact after a
cancelled or unintended interaction". Whether F-1 is instead to be retained as a recorded limitation, so that the
correction can go to production without another round, is a decision about the criterion, and it is the owner's and
not mine or the candidate's. What I can say for it: **in no sequence I ran is the head less safe than `main`**, the
defect at `main` is live in production now (section 12), and F-1 removes nothing. What I can say against it: F-1
changes what a person has stored without their meaning to, on the path the correction exists to make safe, and the
record at `172449a` says it does not.

## 15. A8, PDS-RL-7, the thresholds and the deferred obligations

**Nothing deferred is discharged by this review, and nothing is dropped.**

**PDS-RL-7 is retained for the consolidated confirmation assessment.** The confirmations corrected before this one, in
the experimental build, rest on a distance to the side and on the page moving up and down only. Neither was ever
measured on a page pinched larger, by the candidate or by me. I pinched the project question and nothing else. What
this review adds to that assessment's scope, from section 5: **it should ask not only whether opening a confirmation
moves what is seen, but whether closing one does**, since a focus given back without `preventScroll` moved what is
seen here by up to 93 px of the screen; and it should press three and more times, not twice.

**For the same assessment, or the consolidated confirmation correction:** PDS-RL-5 (section 8); PDS-RL-6, Enter held
on Remove opens and closes the question until the key is let go, which I saw too and which removes nothing (220
sequences at 22 sizes, with Enter and with Space); IS-RL-11 to IS-RL-16 and N-9, which the authorization excludes and I
did not touch.

**A8, all of it preserved**, with what this increment adds to it:

- A real finger on a real phone and tablet, on the question, unpinched and pinched; and the browser's own reach for
  a tap, on which 36 px rests (PDS-RL-1).
- **Safari.** Whether a tap on the bare page is reported to the page, so that leaving cancels (the record's own
  note). Whether a pressed button takes the focus: imitated here in Chromium only (section 6). **And double-tap
  zoom**: two quick taps on a control can zoom the page in Safari, which neither the candidate nor I could try; it
  moves what is seen between or after the taps, which is the premise that failed once already.
- **VoiceOver and TalkBack** on the question: what is announced when it opens and when it closes, and what their
  double-tap activation does when it is repeated. The name and the description are in the accessibility tree; no
  screen reader has read them.
- Other browsers; a hardware keyboard on a phone; switch access.
- F-1 on a real device, once it is corrected or retained.

**The thresholds are untouched.** No changed file outside `docs/` mentions one. The record's figures stand: strip
1.35; Overview 2.1, watch 1.40 to 1.70. The readings at the exact head were 1.133 and 1.622 in attempt 1 and 1.030
and 1.652 in attempt 2 (section 11), both inside.

**RO-2** stays open and unexplained, with five recorded occurrences. Its investigation needs its own authorization.

**PDS-RL-4** stays with the owner: the repository's production smoke removes a project it has made, in its own
browser profile. It was not run against production by the candidate or by me.

**PDS-RL-2 and PDS-RL-3** stand as recorded: a window turned or resized between two presses is not covered; after a
removal the focus falls to the page.

## 16. What remains, and whose

| | Whose |
|---|---|
| PDS-TR-1 and PDS-TR-2, on the pull request's own branch, or the decision to retain F-1 as a recorded limitation instead | The candidate, on the owner's authorization. The decision is the owner's |
| A second review, confined to the two revisions and to what is preserved | An independent reviewer, when asked |
| Merging, deploying, activating, the production smoke (PDS-RL-4) | The owner. None is authorized by this review |
| The consolidated confirmation assessment, with PDS-RL-7, PDS-RL-5, PDS-RL-6 and what section 15 adds | Its own increment, on its own authorization |
| A8 | Its own increment. Not begun |
| RO-2 | Open. Its investigation needs its own authorization |
| The first CI attempt's log into the records | The closure, as the description says. A copy is in `outputs/ci/` here |

**What I did not do.** I implemented no correction and designed none. I did not modify pull request #201, push to its
branch, or comment on it. I did not merge, deploy or activate anything, and began no other increment. I ran nothing
destructive but on disposable projects in artifacts I built and served on loopback. I sent production GET requests
only.

**State at the end of the review** (`outputs/identity/pr-state-at-the-end.txt`, 12:05Z): pull request #201 open, draft,
not merged, 15 commits, head `172449ac09c37bb02b3c64610c5e4c8658924b73`, last updated 09:00:40Z; `main` at
`b7c2a666817ffbbd9dca0f8e25c46aba9a3b1990`; one workflow run at the head, attempt 2, success; production on
deployment `7af27b50`, unchanged.
