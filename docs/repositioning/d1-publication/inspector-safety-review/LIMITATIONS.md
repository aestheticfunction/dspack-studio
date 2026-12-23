# Limitations of this review, and the reviewer's own errors

## 1. What this review did not establish

1. **Nothing here was a real device.** One Chromium build (159, by Playwright 1.61.1), emulated sizes, emulated
   input. Touch in particular: a tap's contact and the browser's reach for a nearby control are Chromium's emulation.
   F-6's distances (a reach of a little under 10 px for a 1 px contact, 14 to 16 px for a 16 px contact) are
   measurements of that one browser. Another browser, or a real finger, may reach less or more. A8 stands.
2. **Every time in milliseconds was measured under load.** Several browser queues ran at once on four processors, at
   a load of 9 to 23. Counts of what acted do not depend on it; the durations in sections 6.4 and 9.4 do, and would
   be shorter on an idle machine.
3. **I did not run the complete experimental suite.** I ran the candidate's spec whole, seven earlier interaction
   specs, and composer's unit tests. For the rest the evidence is CI's exact-head run. I did not run the type check.
4. **The local-only build's connected dialogs (IS-RL-14) and "Remove what was copied" (IS-RL-12) were not pressed by
   me.** Their rows in section 12 are from the candidate's evidence, marked [read].
5. **I did not reproduce the CI failures that `ef61734` answers** (0 of 48 without the wait). The judgement that the
   wait cured them rests on the mechanism I measured, the candidate's delayed-timer evidence and two green runs.
6. **I did not reproduce IS-RL-15, and its cause is not established** by anyone (section 10).
7. **A2UI 1.0 was covered more thinly than 0.9.1** by my own probes: the hazard map at 10 sizes for a route against
   25; the keyboard, aimed and repeated presses at one size; taps at the edge at three to four sizes; the scroll
   sweep and the moment after the press almost wholly at 0.9.1. The original probes and the candidate's spec were run
   at both versions in full.
8. **F-6 was measured at the sizes listed in section 6.2, not at every size**, and I did not find the least distance
   that is safe. I know that 18 px and more held against contacts to 32 px, that 13.5 px did not hold against 16 px,
   and that 6 to 9.9 px did not hold against Playwright's own tap.
9. **F-7 was never reached by input a person could make** at this machine's speed. With the processor slowed, clicks
   landed in the scan and none acted in six real attempts a case. Six is few.
10. **The scroll between presses** was swept at 0.9.1; made for real at four upright sizes; and the page's and the
    sheet's scroll were varied one at a time, not together.
11. **N-10** (a third rapid press opening the Playground at 1.0 at 320 × 568) was not looked for at the baselines, so
    I do not know whether it is inherited. It did not occur at 0.9.1 at the same size.
12. **The hazard map samples every frame and timer tick; it cannot see between them.** A passage shorter than a tick
    would be missed. The moment-after-the-press probe exists because of that.
13. **IS-RL-13's Remove step… at 360 × 640, 390 × 844 and 1024 × 768** shares a place with its acting button and did
    not act for my double press 1 s apart, where the candidate's at 100 ms did. I did not find out why.
14. **Production's files were compared with my own build of the default artifact**: 27 of 30 are identical but for
    per-build values, and the other three are the files that name chunks by a content hash, which differs between two
    builds of the same source. That is the same result against my build from `main` and from the head, which is the
    point; it is not a byte-for-byte proof of what production was built from.
15. **Cancelling by keyboard on the approval's routes** was not exercised by my probe, which had pressed Escape first
    (section 8.2). The candidate's tests exercise it and pass.
16. **At 1024 × 480 my map found no place at which the Playground's control could be pressed**, at either version
    (it pressed it at nine other sizes, and the finger-width probe at 1024 × 768). I did not find out why.

## 2. My own errors

Every one of these was in my probes, my scripts or my method. None is the candidate's. Outputs made by a wrong form
of a probe are kept under labels that say so, and no figure in REVIEW.md comes from them.

1. **The original-probe plan was far too long** for the time I had. I stopped my own run after its first label and
   restarted it with a trimmed plan (`probes/original-probe-runs.sh`, steps 2 to 8). Nothing of the original probes'
   own text was changed.
2. **`summarise-accept.py` crashed twice** on shapes of my own records (a dictionary where I had assumed a string; an
   empty case). Corrected; the tables in `outputs/accept/summary-hazard-maps.txt` are from the corrected script.
3. **The inventory probe's first run failed three cases on its own errors** (a menu opened by script, a stale box):
   IS-RL-12a, IS-RL-13a and IS-RL-13b. Corrected and rerun (label `…-probe-corrected`). Its "offered after" column
   matches any nearby text that begins "Restore": for IS-RL-13 it shows "Restore defaults", which is unrelated, and
   for a project "Restore a copy…", which restores from an exported file. Neither is an undo, and section 12 says so.
4. **The finger-width probe at first stopped looking for places at 1,440 px of scroll**, so the state routes "did not
   complete", at both versions. The cap was removed and the states run alone at 0.9.1 only (label
   `finger-width-states-at-head-0.9.1`). For the state editor, a finger-wide contact was therefore tried at 0.9.1 and
   not at 1.0; the state editor's own tests are not in the 1.0 suite either.
5. **My main probe (`zz-accept-is.spec.ts`) was wrong in five ways before it was right**: the keyboard part failed
   on the order of two of its own steps, twice over, for different routes; the aimed part pressed where the control
   was not yet pressable; the walk classed header controls above the tabs as under them (216 false stops) until it
   hit-tested instead of comparing boxes; and the pointer part asserted that the panel does not move, which fails
   equally at `main` for one field. That last is now recorded and not asserted.
6. **The real scroll between presses was wrong three ways in turn**: I pressed the item's middle, which the acting
   button does not reach, so "nothing acted" meant nothing; I then scrolled by the wrong distance; then corrected
   both. The two wrong forms' outputs are kept
   (`scroll-between-presses-wheel-then-middle-…`, `scroll-between-presses-wheel-wrong-distance-…`). Section 7's 16 of
   16 is from the corrected form.
7. **The close-and-focus probe had three forms.** The first two decided the sheet was gone by a test that is always
   true for a fixed element, so they reported it gone at 0 ms; that was wrong as a measurement of when it goes, and
   by accident it made their "focus at once" a focus made at the click, which is the case section 9.4's second row
   reports and labels as such. The third form tests properly, and shows that in the page the sheet is never seen gone
   before the toggle has focus. All three are kept (`close-and-focus-first-form-…`, `-second-form-…`, and the
   unlabelled third).
8. **I ran composer's unit tests in a worktree holding nineteen of my own artifact directories**, on a busy machine.
   Five tests failed for those two reasons and pass in a clean worktree (section 11.2).
9. **Several runs used earlier copies of my probe.** Each progress line records the file's sha256. The hazard maps
   used the first copy, whose map part did not change afterwards. The A2UI 1.0 run of the keyboard part used a copy
   with error 5's fault for the menu's and the canvas's routes: ten cases failed on my probe's own step and were
   rerun with the final form, 10 of 10 (`keyboard-menu-and-canvas-at-head-1.0`).
10. **I took a real observation for a time-out.** One repeated-press case at 1.0 failed twice on a missing element
    before I looked at the page and found it had gone to the Playground (N-10). Three traced reruns are kept
    (`repeated-presses-withdraw-sample-traced-…`); the first two had the trace in the wrong place.
11. **Two tap cases of the repeated presses at 844 × 390** timed out in my set-up under load and were not rerun. A
    case of the aimed taps did not act because my probe tapped a box read while the sheet was settling (section 8.1).
12. **Three markers in `exposure-by-build.sh` said nothing** (the built text is split or shared) and were dropped;
    the script says which.
13. **In drafting I first wrote that the branch's Overview readings lay between 1.557 and 1.650**, from the part of
    the list I had on screen. The full list has 1.734 and 1.737. Corrected before publication (section 11.6), and
    noted here because it is the kind of error a reader should know I can make.
