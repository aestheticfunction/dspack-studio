# Limitations, and the reviewer's own errors

Second independent acceptance review of pull request #201, at `536efd1`. This file says what the review did not
establish and what I got wrong on the way. The first review's file,
[../project-deletion-safety-review/LIMITATIONS.md](../project-deletion-safety-review/LIMITATIONS.md), still
applies where this one does not say otherwise.

## 1. What this review did not establish

1. **One browser, emulated touch.** As before: every tap, pinch, finger drawn over the page and wheel movement is
   desktop Chromium's emulation, driven through the DevTools protocol. Nothing here shows what a real phone, Safari,
   Firefox or a real finger does. That is A8's, and it is not begun.
2. **Not the pinned Chromium.** Chromium 159.0.8154.112, the headless shell this session provides, driven by the
   repository's Playwright 1.61.1. The build Playwright 1.61.1 pins is not installed here. CI ran the pinned build;
   I read its results from the logs.
3. **The pinch.** As before, the scale reached is what the browser made of two moving touch points (1.2 to 3.6
   here), and places the page could not be drawn to are not counted: 1,491 at the head, where 1,533 were placed
   (1,451 and 1,573 at `172449a`). The two runs are of the same parameters and not of the same sequences.
4. **Sizes, cards and places are sampled.** 22 sizes for the repeated presses, 17 under the application bar, 9
   pinched, 8 for the ways of leaving, 2 to 6 for the rest. The band under the bar is in steps of 3 px. A size, a
   scale or a place between them may behave differently. My first review missed F-1 for exactly this reason, the
   candidate's own sweep then found the lift where neither of us had pressed, and this review found G-1 only when
   it pressed with something else open. **The state with something else open is the most thinly sampled thing
   here**: a Rename field or another card's question; three to six sizes; projects whose names I chose. A
   description being edited, a new-project form half filled, a file being imported, or two things open at once
   were not tried.
5. **A busy machine.** Most of this review ran with three queues of probes and the spec side by side on four cores,
   with a load of 5 to 21. The probes wait for the page to settle after each press and do not depend on a time
   limit, but a probe that presses 80 ms apart on a loaded machine is not pressing as evenly as on an idle one. No
   run was repeated alone, because none showed a failure to explain. The spec's two full runs at the head, on that
   machine, took 9.1 and 9.6 minutes and passed.
6. **The suites I did not run.** Unit tests, type checks, the web suite, the agent suites, the experimental suite
   and the local-only suite were not run here: I read them in the log of the exact-head CI run. The default artifact's
   suites I did run, against my own build of the head: 234 passed (section 9.3).
7. **The controls were run against the tests that concern them, not against the whole spec.** The candidate's eleven
   controls of this round against D15 to D19 (44 tests); c16 and c17 against D1 only. A first queue that would have
   run every control against all 103 tests was stopped by me after its first run, when it was clear it would take
   hours on this machine. Each control failed exactly as many of the 44 as the record has it failing, and the same
   tests by number; that no control fails any of the 59 earlier tests I did not see for myself. The original 22
   controls I did not rebuild on the head's source, except c16 and c17; the candidate's comparison of them
   (`controls/original-22-against-the-recorded-runs.txt`) I read.
8. **The 33.5 px displacement is not explained by me either.** Section 6.2 says what I could and could not show.
   The sweep that produced it cannot be replayed: its generator of places was replaced, and the one in the
   repository is the new one.
9. **A browser's own zoom is emulated**, by a smaller or larger viewport with a matching device scale factor. That
   is what a browser's zoom does to a page's layout; it is not the browser's zoom control, and it says nothing of
   the operating system's text size or of a minimum font size.
10. **Scroll anchoring switched off is not Safari.** It removes one thing Chromium does that Safari does not. What
    else differs there is A8's.
11. **What a deliberate scroll is.** I scrolled by the wheel, by a finger drawn over the page, by the Down key and
    by `scrollBy` from the page. A scrollbar dragged, a keyboard's Space or Page Down, a trackpad's momentum that is
    still running when the question closes, and a browser's "find in page" were not tried.
12. **The lift, elsewhere.** I looked at project cards, and at one other card on the same page for contrast.
    Whether any other confirmation in the application stands on something that moves under the pointer is
    PDS-RL-11's, and I did not look.
13. **Production was read, not used.** Two readings by GET. I did not open the production page in a browser.

## 2. What publishing this review does

Pushing a branch of this repository makes its hosting provider build a preview and upload a Worker version under
the branch's alias. My first review's push did so (version `9769cb72`, at 12:23:20 UTC on 24 December, alias of this
review's branch), which I did not know when I pushed and saw only in this round's reading of the version list.
Pushing this review will do so again. Such a version is not deployed: it serves none of production's traffic, and
the production hostname goes on serving version `e8270b08`. I did not ask for it, cannot push without it, and have
not deployed, activated or promoted anything. If the owner would rather the review branch produced no preview
versions, that is a setting of the repository's integration, and theirs.

## 3. The reviewer's own errors

1. **I had not pressed Remove with anything else open, in either review.** Every probe of the first review, and
   every probe I planned for this one, starts from a list on which nothing is open. The record's own PDS-RL-10 is
   what sent me to the state in which a Rename field or another card's question is open, late in this review, and
   that is where section 6.1's finding is. It is therefore sampled more narrowly than the rest: three to six sizes,
   two places, five aims. My first review's sentence under its point 4, that storage is unchanged whenever deletion
   is not confirmed "except for the F-1 copies", was wider than what I had sampled: with a Rename field open,
   `172449a` also made copies that are not F-1's (`outputs/other/summary.txt`, `outputs/rename-open/`).
2. **My first probe of the gap above Remove missed the place that matters.** It pressed above the middle of Remove.
   Duplicate and Export stand above Remove's left end where the row wraps. The six runs of `outputs/gap/` therefore
   show the lift and the page put back, and say nothing of the button above. `outputs/gap-left/` presses where it
   stands, and still showed no harm at any build: it begins with the card at rest, and the harm needs the card
   lifted at the first tap and at rest later. Probe 14 (`outputs/lifted-first/`) begins that way and shows it.
   A third build's run of the gap's left end (`00bf1b1`) I stopped part-way and deleted, unpublished, once it was
   clear that the probe could not show what it was for.
3. **A wrong explanation, held for a while.** I took the card's 2 px lift to explain ten sequences of my first
   review in which a tap near Remove's top edge had not asked. It does not. They are taps exactly 8 px above
   Remove's top, which is the bottom edge of the button above; which of two identical taps the browser gives to
   that button varies, and it does so at the head, at `172449a` and at `main`. None of them had asked, and my
   first review's sentence about them ("where a tap did not ask, it had not pressed Remove") stands.
4. **Queues stopped and rearranged.** I stopped four of my own waiting queues and replaced them, twice, to bring
   forward the runs the verdict turned on. What was dropped in doing so, and is therefore not in this review: the
   run with something else open at `172449a` in its second, targeted form (the first form has both builds); the
   gap's left end with presses 300 ms apart and under reduced motion; a page moved by 3 px between presses; a
   browser's zoom of 200%; and a browser's zoom of 50% with something else open. The first control queue is in
   section 1, item 7.
5. **A probe edited while it was in use.** `rv2-again.mjs` gained the case "a Rename field on the card itself"
   after its first runs had started. The runs in `outputs/other/` are of the earlier text, which differs only in
   lacking that case; every other run is of the published text.
6. **Figures corrected before publication.** Recounts changed several figures in my drafts: the comparisons of
   leaves in section 4.4, the number of D15's tests (18), and the counts of taps that asked in section 3.3. The
   published figures are the recounted ones, and each can be re-derived from the observations beside it.
7. **A field of probe 12 that was always 0.** Its `removed` field looked for a word my own library does not write,
   so every record of the published runs has `removed: 0`, at `main` too, where projects were removed. The
   summarising script does not use the field: it counts a removal from a press that reached "Remove it"
   (`probes/summarise-rename-open.py`), and that is where the 190 of 324 at `main` come from. The line is corrected
   in the published probe, with a comment; the published observations are of the uncorrected text.
8. **Summarising scripts written after the runs.** `summarise-other.py` gained its breakdown by where Remove was
   pressed after both runs had ended. It reads the same observations; nothing was run again.
9. **The preview versions**, in section 2 above.
