# Limits of this review

## What it did not establish

1. **Anything outside one Chromium build, at emulated sizes, with emulated input.** The container's Chrome for Testing
   158, driven by the repository's Playwright 1.61.1 through the same wrapper configuration as the original review
   (`probes/zz-review.playwright.config.ts`, unchanged). "390 × 844" and the other sizes are viewport sizes, not
   devices. No real phone or tablet, no Safari, no Firefox, no on-screen keyboard, no zoom, no text-size setting, no
   screen reader. **A8's real-device, other-browser and screen-reader verification is retained in full.**
2. **F-2 and F-3 are Chromium's emulated mouse and touch.** A press is the protocol's mouse-down, three animation
   frames and 80 ms of waiting, and mouse-up; a tap is the protocol's touch tap. No hand, trackpad or finger was
   involved. Other engines may differ in either direction: where a click does not focus a button (Safari, and Firefox
   on macOS, as I understand them) the button cases may not occur; where a tap focuses before the finger lifts, taps
   may be affected as the mouse is here.
3. **The pointer cases are few.** One checkbox (`new-field-required`), one button (`new-field-cancel`), the checkbox's
   label, one text field (`new-field-example`) and one select (`new-field-kind`), in the new-field form of the Design
   tab, at 390 × 844, 768 × 1024 and 844 × 390 (the label, field and select at the first two). I did not press every
   control of the inspector, and I did not try a drag, a double click or a long press. For the select I read only
   whether its list was open after the release (its `:open` state), in a headless browser; I did not choose an option
   with the pointer.
4. **The wide layouts: no case found, not no fault.** At 1440 × 900 and 1024 × 768, with a confirmation open in the
   Sample, I could not place a control of the panel partly under the confirmation at the foot (probe part MC placed
   none in any trial). That is a statement about my construction, not about the layouts.
5. **Positions between whole pixels were not reached.** At a device pixel ratio of 3 the panel positions I asked for a
   third of a pixel apart came out as whole pixels. F-4's band (a field up to half a pixel under the bar) was met only
   where a whole-pixel position happens to fall in it: at the two landscape sizes. On a device whose panel rests at
   fractional positions it may be met elsewhere, or more often.
6. **The whole-pixel search is of three fields from one predecessor each.** Summary from Name, the state's description
   from the state's title, the JSON field from the control before it; at positions where the field's foot is under the
   bar or within 10 px above it. Other ways of arriving (Shift+Tab onto the field; a script) are covered only by the
   walks and the single-step searches, which step 40 px.
7. **Some comparisons ran at A2UI 0.9.1 only**: the backward and forward single-step searches (PB, PF); the
   whole-pixel search and the JSON field at `143e516`'s artifact; the pointer probe at `143e516`'s artifact and at
   `main`'s; the JSON field at short viewports; the V5 budget. Everything stated of the revised head for TR-1, F-2,
   F-3 and F-4 was observed at both versions, and was identical at the two.
8. **E-12's order of events within a frame was not instrumented.** I confirmed its consequences (NC-T2 survives; with
   the second reveal also removed the tests fail; with only it removed they pass). That the observer's first report
   follows the step in the same frame is read from the source and from how a ResizeObserver behaves, not measured.
9. **The mutants are one change each**, built from the revised head, and the `t` mutants ran P1, P2, P6 and P7 only
   (the `i` mutants every I4 test; the unchanged control the whole spec). A mutant that survives those tests might be
   caught by another test of the spec; t4 and t5 are reported as surviving on that footing.
10. **The candidate's own controls, probes and regression runs were read, not rerun with its scripts.** I built my own
    mutants and ran my own regression. Where the two can be compared they agree.
11. **Suites not run by me**: the default suite (109), smoke and product (131), agent mode (90), the local
    demonstration (69) and the experimental and local-only builds against the real local agent (10). CI ran all five
    at this head; the candidate ran the last four.
12. **CI was read, not rerun**, through the REST API: the run, its jobs, the commit it checked out and both jobs'
    logs.
13. **RU-RL-1a's repetition was halved** (1,400 presses against the original review's 2,800), and the original
    review's thirty mutants of the recovery and focus code were not rerun. The grounds are that the source is
    unchanged and the compiled chunks are byte-identical to those I tested.
14. **The V5 budget readings are three pairs on a shared container.** They show no difference between `143e516`'s
    artifact and the revised head's beyond the noise between runs; one reading of `143e516`'s (Overview 1.74) is above
    the top of the watch range and under the limit.
15. **The local-only artifact was built and compared, not opened in a browser.**
16. **Production** was read through Cloudflare's API with GET requests and by fetching the public site's files. I did
    not sign in to the site or exercise it.
17. **The record's sections 1 to 21 were not read again in full.** They are unchanged but for four marked lines, which
    I read; the rest I rely on from the original review.

## My own errors

1. **The original review did not test pointer activation while the correction moves the panel, and accepted I4-D2
   without it.** It tested I4 with the keyboard and the wheel, and where it needed "a tap or click on a control
   already in view" it put focus there by script; its own LIMITATIONS.md says "I did not drive that with a pointer".
   So it did not see that the guidance step (I4-D2) takes the "Always supplied" checkbox out from under a held mouse
   button, which is F-3, present at `143e516`. Had it done so, F-3 would have stood beside F-1 in the original
   verdict, and TR-1 would have been framed with the pointer in mind. The original verdict (TARGETED REVISIONS
   REQUIRED) would not have been different, and nothing accepted about RU-RL-1, RU-RL-1a or RL1a-D3 is involved. The
   published review is not edited; this is the correction.
2. **A run I stopped kept running for 27 minutes.** The first run of the new probe took every part at both versions in
   one step; the single-step searches made it slow beside another job, and after about 18 minutes I stopped it by
   ending its shell. Its Playwright process and two workers survived (17:59 to 18:26 UTC) until I noticed and ended
   them by process id. Consequences, as far as I can find them:
   - It loaded the machine during the runs made in that time: the end of the original probe's single-Tab search (Q5),
     this probe's steps 1 to 3 as rerun, the first pointer runs, the JSON field at short viewports, and the start of
     the single-step searches. The results of those runs are assertions about geometry and about whether a click
     arrived, identical at the two A2UI versions; the pointer probe was run again alone (`outputs/i4/alone/`) and
     agreed in every held case.
   - Its own web server had ended with its shell, so its pages were answered by whichever of my runs held the same
     port, at times a different build's artifact. Nothing it observed is used.
   - It appended one line (a backward single-step search at 844 × 390) to the observations file of the rerun step 1. I
     removed that line from the file before summarising it. The line, and the stopped run's partial output, are kept
     in `outputs/i4/interrupted/`.
3. **The first form of the pointer probe was unreliable.** Parts M1 and M2 of `zz-review-tr.spec.ts` made a protocol
   call between the press and the release in their "instant" timing, so a frame could pass and the result varied.
   `zz-review-tr-pointer.spec.ts` replaced them, with nothing between press and release but the wait itself, a control
   case, and repeated trials. The first form's outputs are kept (`outputs/i4/tr-pointer-at-*`) and are not relied on.
4. **`probes/identity-scope.sh` named files in the wrong directories, twice.** Its first version named four paths that
   do not exist and tested removed record lines as if additions were appended; both were corrected before any output
   was kept. Later, while writing this review, I found it named the unit file under `shell/` instead of
   `portability/`, so its check that the file changed in comment lines only had examined nothing; corrected, the check
   shows 2 changed lines, both comments, and the output was regenerated.
5. **Two statements in my draft were wrong and were corrected before publication.** I had written that mutant t7
   survives and that t4 is caught; the runs showed the reverse. The text follows the runs.
6. **The probe's expectations were typed for Playwright's transpiler only.** A type check of the new probes with the
   repository's compiler failed for want of Node's types in the scratch worktree, and I did not pursue it; the probes
   ran.
7. **My first read of the pull request's state was taken by hand**, before the script was copied into this review, so
   only its values were kept (they are in `outputs/identity/pr-state.txt`, marked).
8. **The browser asked for its component updates** (`redirector.gvt1.com`) during the runs and the container's proxy
   refused them, as in the original review. Nothing depends on them.

## What was and was not touched

- **Not touched:** pull request #199, its branch `claude/brave-ramanujan-9dup9k`, `main`, production, the original
  review's directory, and every file of the repository outside this directory. Nothing was pushed to the pull
  request's branch; no comment or review was posted on it; nothing was merged, deployed or activated; no correction
  was implemented; no other increment and no reliability assessment was begun. The pull request's state during the
  review and at its end is in `outputs/identity/pr-state.txt`.
- **Read only:** GitHub (the pull request, its commits, CI's run, jobs and logs) and Cloudflare (the Composer Worker's
  deployments, versions and the serving version's bindings; GET requests only).
- **In scratch space only, never committed:** three worktrees of the repository at `a520dda` (to run the tests, to
  build the mutants, and for the unit suites); the artifacts built in them, with `143e516`'s and `main`'s experimental
  artifacts beside the head's; fifteen mutants and an unchanged control, each put back from git before the next; the
  review's files copied into the run worktree (the wrapper configuration and the five probe specs).
- **Published:** this directory, on the reviewer's own branch `claude/gallant-ramanujan-ysz280`, in a commit that adds
  nothing else. No pull request was opened for it.
