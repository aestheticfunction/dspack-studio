# Limitations, and the reviewer's own errors

Second, targeted independent acceptance review of pull request #200 at `2ad50c5`. This file says what the review did
not establish, what it shows the first review to have missed, and what I got wrong on the way.

## 1. What this review did not establish

1. **One browser, emulated touch.** Every tap is desktop Chromium's emulation, driven through the DevTools protocol.
   The 16 px reach, on which the judgment that 36 px is enough rests, is that browser's. Nothing here shows what a
   real phone, another browser or a real finger does. That is A8's, and it is not begun.
2. **Sizes are sampled.** The view sweeps cover 37 sizes and the edge taps on the corrected controls 9, chosen to include the smallest screens,
   upright and sideways phones and wide windows. A size between them may behave differently. A2UI 1.0 was run at
   fewer sizes than 0.9.1 throughout (3 or 4 for the edge taps, 11 for the view sweep).
3. **The builds were not run at identical sets of sizes.** The edge taps at `8124f74` and at `main` cover fewer sizes
   than at the revised head, and "the same at `8124f74`" in REVIEW.md section 8 means: the same wherever both were
   run. A state's Remove… at 280 × 653 was run only at the revised head and at `main`.
4. **The for-real attempts are few.** Each case of the edge probe makes one or two for-real attempts; the counts in
   section 8.2 (6 of 24, 7 of 23, 6 of 18) are attempts made, not rates.
5. **Timing figures are this machine's.** Four cores, shared. The timing probes of section 7.2 ran alone; the rest ran
   two queues abreast. The moment after the press is a matter of 10 to 35 ms and I do not claim its figures for any
   other machine.
6. **The page's zoom is a stand-in.** Section 4.5 scales a bare page's lengths with the CSS `zoom` property. I did not
   use the browser's own page zoom, which emulation does not offer, and I did not tap the application at a reduced
   scale.
7. **The controls ran at 0.9.1 only.** The candidate ran them at both versions.
8. **Nothing was read by a screen reader**, by switch access or with a real keyboard on a phone.
9. **What I reused and did not run again.** The original review's own F-5 probe and IR-RL-5 walk; `main` for anything
   but the edge taps and the aimed presses; `ef61734`; IS-RL-15. The revision changes no file they depend on. IS-RL-10
   to IS-RL-15 are outside this review; I pressed none of their controls.
10. **The experimental and local-only artifacts of `8124f74` and of the revised head were built in different
    sessions**, so their comparison carries three small chunks that differ between any two sessions. Only the default
    artifact was rebuilt for all three commits in one session.
11. **The candidate's evidence directory.** I verified its checksums (276 of 276) and compared its claims with my
    measurements wherever the two overlap. I did not re-derive each of its files.
12. **The pull request's description can be edited.** I read it once, at the start; the Overview reading of the exact
    head I took from the CI log and not from it.
13. **Production was read by GET requests only**: Cloudflare's API for the Worker's deployments and versions, and the
    public hostname for the files of the default artifact. I did not use the deployed application.
14. **The moment after the press gives different answers on different runs.** Two taps with nothing between them act
    in about a quarter of runs when the probe runs alone, and in none when it runs beside other work; my own two-tap
    probe found none at all; and a processor slowed four times (the candidate's runs) and six times (mine) disagree
    about whether a click lands. I report each and reconcile none. What a real device does is A8's.

## 2. What this review shows the first review to have missed

The first review is published and is not edited. These are corrections to it.

1. **It tapped only inside the control.** Its finger-width probe made its first tap with a 1 px contact inside the
   edge. A tap that begins outside the edge, on nothing, is given to the control too, and is then that much nearer
   the acting button. So its sentence that the inspector's own controls "held against every contact I tried, to
   32 px", its "18 px held here" in IS-TR-1, and its statement for F-5 that "a finger-wide contact does not change
   that", are true of taps that land on the control and not of taps from just outside it. The candidate found this
   (IS-RL-16), and this review extends it to a state's Remove… (REVIEW.md, section 8).
2. **It did not find Restore approval… on the canvas** at 280 × 653 and 320 × 568, where at `8124f74` the acting
   button was 11.8 px away. Its probe pressed the one nearest point and measured that button only at sizes where it
   stands further off. The candidate's E5 found it.
3. **It did not measure whether both buttons are in view after a pointer's press** at several scroll positions. At
   `8124f74` the canvas's button rests with its foot out of view at 13 of 60 places in this review's sweep.
4. **Its timing probe found no tap in the moment after the press** (F-7). Its part DT, run beside other work, saw no tap act either. Run
   alone, four times over, two taps with nothing between them restore or withdraw an approval in 6 of 24 runs at the
   revised head and 7 of 24 at `8124f74`. The candidate found this.
5. **It called three differing chunks of the default artifact "build identifiers".** Two builds of `main` itself differ
   in the same three chunks. The conclusion was right, that the source made no difference, and the reason given was
   not shown.

## 3. My own errors in this review

No figure in REVIEW.md comes from a faulty run. Each of these is recorded where it happened, in the `progress.txt` of
the outputs concerned.

1. **The edge probe left its own recorder stopping clicks between trials.** On the routes where the control is in a
   menu or on the canvas, the probe's own presses to reopen the menu or close the sheet were stopped, and the cases
   did not complete: 28 of 57 at the revised head at 0.9.1, 24 of 60 at `8124f74`, 15 of 36 at the revised head at
   1.0. My first correction was not enough (the recorder was also installed already stopping) and a rerun failed in
   the same way, 28 of 29. The second correction holds, and every menu and canvas figure in REVIEW.md is from the
   runs after it (`edge-taps-menu-and-canvas-…-again`, `…-at-8124f74-0.9.1`, `…-at-the-revised-head-1.0`). The
   inspector's and the Playground's cases in the earlier runs were not affected, since their set-up presses nothing,
   and they stand. `probes/zz-accept2-edge.spec.ts` is the probe's last form; each run's line of `progress.txt` gives the
   sha256 of the form it used.
2. **In three for-real attempts the probe's first tap pressed a neighbouring control**: Create draft, the menu item
   above Restore approval…, at 640 × 360 and 844 × 390. The probe then read "acted", because a draft changes what the
   page shows. They are counted apart and are not second presses.
3. **I edited `probe-queue.sh` while an instance of it was running.** On finishing its step that instance read on from
   the middle of the lengthened file and started one line of it: the timing probe on control t14, at 18:29 UTC, while
   other queues were running. That run is kept as `…-control-t14-0.9.1-not-alone` and is not used; the probe was run
   again alone. I then put the queue behind a short stub until every queue had finished, and restored it. The
   last step, `w3`, was run by a separate short script while the stub stood; the queue file records the same two
   commands.
4. **I stopped my own first queue** 44 s into its first run, to reorder it, and restarted it; the stopped run's line
   is in `outputs/edge/progress.txt` with a note.
5. **The unit tests' first run was beside two browser queues, and the timeout flag I passed did not reach the
   runner.** Two of 2,419 failed: one at the 5 s default timeout, and one on an assertion that reads a value while
   work is pending. I ran the suite again alone, as CI runs it: 2,419 of 2,419. I did not establish why the second of
   the two failed under load; its file is unchanged by the pull request.
6. **`place-artifacts.sh` writes a `.from` file into each placed artifact directory**, so those directories hold one
   file more than the build made. The comparisons of section 10.3 are of the builds as built, before placing.
7. **`summarise-parts.py` is the first review's with one line changed**: it failed on the one case that left the page
   (N-10), which the first review had summarised from a separate file. Every other first-review probe and summariser
   in `probes/` is unedited.
8. **Pushing the first review uploaded a preview version** of the Worker (version 758, alias
   `claude-zen-dirac-pow8n9`), through the repository's own automation. It is an upload, not a deployment, and
   production was not changed. Pushing this review does the same. A preview version is not served to anyone who does not ask for its alias.
9. The browser's own component updater tried a host this session's network does not allow, three times; it is
   Chromium's, it failed, and nothing depends on it.
