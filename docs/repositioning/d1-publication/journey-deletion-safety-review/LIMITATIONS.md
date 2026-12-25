# Limitations, and the reviewer's own errors

Independent acceptance review of pull request #202 (PJS-1), at `82f9452`. This file says what the review did not
establish, what publishing it does, and what I got wrong on the way.

## 1. What this review did not establish

1. **One browser, emulated touch.** Every tap, pinch, finger drawn over the page, wheel movement and key is desktop
   Chromium's emulation, driven through the DevTools protocol. Nothing here shows what a real phone, Safari, Firefox,
   a real finger or a screen reader does. The accessibility findings are of Chromium's accessibility tree, not of any
   screen reader's speech. All of that is A8's, and it is not begun.
2. **Not the pinned Chromium.** Chromium 159.0.8154.112, the build this session provides, driven by the repository's
   Playwright 1.61.1. The build Playwright 1.61.1 pins is not installed here. CI ran the pinned build; I read its
   results from the log.
3. **The suites I did not run.** Unit tests, type checks, the web suite, the smoke suite as a whole, the experimental
   suite, the local-only suite and the agent suites were not run here: I read them in the log of the exact-head CI
   run, as the brief allows. Run here: the candidate's own spec (60 tests) against my builds of the candidate, of
   main and of four controls; the candidate's one agent test for PJS-AC9; my own five agent tests.
4. **Sizes, journeys and places are sampled.** Seven sizes for the repeated presses, three pinched, five for
   cancelling, two for the states, four for scrolling. Five journeys of my own, or fourteen; the surfaces are the
   example project's. A size, a scale, a name or a place between them may behave differently.
5. **A gap of 0 is the tooling's, not a finger's.** It sends every press to the browser before waiting for any
   answer. Presses were not slowed by a throttled processor, which the candidate's evidence does and I did not repeat.
6. **The pinch.** The scale reached is what the browser made of two moving touch points (1.5 to 3.4 here), and it did
   not always hold: 57 cases stood at a scale of 1 when pressed, and are left out of every pinch figure. Places the
   page could not be drawn to are not counted either: 103 over the published runs, where 224 were pressed pinched. A pinch made *after* the question
   is open was not tried; the words that say where "Delete it" is are computed when the question is placed and not
   again **[read]**, so a later pinch or scroll may leave them out of date. I did not run that.
7. **Text size and page zoom.** Text at 130% to 200% and a page at half and twice its size are in the candidate's J2
   and J6, which pass on my build and in CI. My own probes did not vary them.
8. **Eighteen of the 22 controls were not rebuilt.** I rebuilt `d1-keep-elsewhere`, `d5-always-below`,
   `d6-page-not-held` and `d7-comes-back` from the candidate's own diffs, and the first correction's source
   (`8289b1a1`). The others I read.
9. **Refused saves on one build only.** The agent tests ran against the default build's source served by the
   repository's own agent harness. The experimental and local-only builds against a real agent are CI's (10 passed).
10. **Switching project while a question is open** is the candidate's J10 only. A journey made by hand over a kept
    screen is the candidate's J11 only.
11. **Earlier corrections were not probed again.** That project deletion safety and the corrections before it still
    hold rests on their files being unchanged blobs and on their suites passing in the exact-head CI run.
12. **gstack, pstack and tstack.** The repository describes them as method sources read at their current revisions
    and applied selectively. They are outside what this session can read, so I did not re-read them. I applied what
    the repository's own records say they ask: evidence from a running artifact, not from reading alone; proof that
    each test fails without the change it guards; the smallest change that could be wrong looked for on purpose; and
    a full stop before merge. If the owner holds a requirement of theirs that this misses, it is not verified here.
13. **Production was read, not used.** Two readings by GET of the deployment and version lists and of the served
    files. I did not open the production page in a browser and pressed nothing there.
14. **The timebox.** The review ran from 11:13 UTC and was written up inside two hours. Nothing was extended to cover
    the items above.

## 2. What publishing this review does

Pushing a branch of this repository makes its hosting provider build a preview and upload a Worker version under the
branch's alias, as the earlier reviews' pushes did. Such a version is not deployed: it serves none of production's
traffic, and the production hostname goes on serving version `caa33ea7`. I did not ask for it, cannot push without
it, and have not deployed, activated or promoted anything.

## 3. The reviewer's own errors

1. **A run replaced, and its figures lost.** I measured what one Tab does on a pinched page three times. The second
   run (39 cases, 7 not wholly shown, the least showing 3% at 1024 × 768 pinched to about 2, and 29% at 390 × 844
   pinched to about 1.4) I deleted and ran again so that its pictures would carry the build's caption. The third
   run, which is the published `tab-default.jsonl`, had 39 pinched cases and 5 not wholly shown, the least showing 14%. The
   pinch does not reach the same scale twice, so the runs are of the same parameters and not of the same cases. The
   3% and 29% cases are therefore reported from my notes and are not in the published observations.
2. **Pinched cases counted that were not pinched.** Until I wrote this up, my pinch figures (225 tried) included 57
   cases in which the pinch had not held and the page stood at a scale of 1 when pressed. The probe records the
   scale of each case; its own last line (`pinch/candidate-*.txt`, "tried 153" and the like) does not separate them.
   `pinch/summary.txt`, from `probes/summarise-pinch.py`, does, and the review's figures are that file's. Nothing
   went wrong in the 57 either.
3. **The record's own defect was not reproduced by my first probe.** Pressing again at the place of "delete" found
   nothing wrong with the first correction (`8289b1a1`): 0 of 94. Only when the probe aimed at "Keep it" after the
   first press did it reach "export catalog". Both runs are published (`outputs/controls/at-8289b1a-*`). The
   candidate's finding of it was right and my first probe would have missed it.
4. **Captions that hid what they labelled.** The build caption first stood at the bottom right, over "Keep it", then
   outside what is seen on a pinched page. The pictures published are the ones taken again with the caption at the
   top of what is seen. A caption is drawn into the page for the picture only, after every measurement of that case.
5. **False alarms from my own probes, corrected before any figure was used.** The accessibility tree gives the two
   buttons' names in capitals, as the style sheet draws them, and my check compared them exactly. "Overflows
   sideways" was flagged for the question when the open editor already overflowed before asking. The summary of the
   aimed presses counted a sequence as asked when its first aimed press had missed "Keep it". A stride in the
   repeat probe gave only two of the four numbers of presses. Each was corrected and the probe run again; the
   published observations are of the published text, except as item 6 says.
6. **Probes edited between runs.** `pj-lib.mjs` (the caption) and `pj-pinch.mjs` (a draw too short to be a draw; the
   closer Tab measurement) changed after the first pinch runs. The observations in `pinch/candidate-*.jsonl` are of
   the earlier text, which lacks the fields `tabShownPart` and `deletedOnPurpose` for the Tab; `tab-default.jsonl` is
   of the published text.
7. **An assertion of mine that was wrong.** My refused-save test first asserted that the focus is on the words after
   five rapid clicks on "Delete it". It is not (finding O-3). I replaced the assertion with a note in the test's
   output; the application was not at fault as the criteria are written.
8. **Summaries written by hand-run commands.** `cancel/summary.txt`, `states/summary.txt` and
   `baseline/summary.txt` are what the probes themselves print at their end, gathered into one file. The candidate
   build's line in `candidate-spec/summary.txt` was added afterwards from the run's JSON report, since that run's
   text output was not kept.
9. **Artifacts built in differently named directories at first.** That left 22 of 30 files identical where the
   record has 25, because the directory's name changes identifiers in three more files. Built in one directory, the figures are the record's
   (`artifacts/same-directory.txt`). Both comparisons are published.
10. **Ten presses that never reached "delete".** At 320 × 568 with the editor open, "delete" stood outside the
   window and my baseline probe does not scroll. They are counted as not reached, not as not deleted.
