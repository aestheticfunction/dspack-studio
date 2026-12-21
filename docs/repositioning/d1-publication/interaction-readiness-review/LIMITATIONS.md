# Limits of this review

## What it did not establish

1. **Anything outside one Chromium build, at emulated sizes, with emulated input.** The container's Chrome for Testing
   158.0.8127.88, driven by the repository's Playwright 1.61.1 through a wrapper configuration
   (`probes/zz-review.playwright.config.ts`) that changes the browser binary, the port, the artifact directory, the
   output directory, the projects run and tracing only. "360 × 800" and the other sizes are viewport sizes, not
   devices. No real phone or tablet, no Safari, no Firefox, no on-screen keyboard, no zoom, no text-size setting. I4
   rests on two things the engine does by itself (it scrolls to a newly focused control before `focusin`; it scrolls
   to a text area's caret, not its box), and both were observed in this engine only. **A8's real-device, other-browser
   and screen-reader verification is retained in full.**
2. **What a screen reader says or does.** None was run, by the candidate or by me. What is established is the markup
   (`role="alert"`, `role="status"`, `aria-busy`, the alert inserted anew), where focus is, and what is drawn where.
   RL1a-D3's behaviour with a reading cursor that moves without moving focus is reasoned, not observed (REVIEW.md,
   section 6).
3. **RL1a-D3 where a click does not move focus.** In Chromium a click on a control focuses it. I could not run an
   engine in which it does not.
4. **Every fault is injected**, as the candidate's are (IR-RL-2): into the page's own `LockManager.prototype.request`
   (rejecting, throwing, delayed) and `requestAnimationFrame`. No real failure of Web Locks was produced, and I do not
   know an ordinary condition in which a top-level page gets one. N-1 needs an injected delay of a lock request.
5. **F-1's extent is what my search reached.** The pairwise search (Q5) steps the panel 40 px at a time, tries the
   controls shown clear at each step, and ran at A2UI 0.9.1 only, at four sizes at the head and two at `main`. A finer
   step would find more positions for the same two fields. The walks and the search were made in one tab of the
   inspector (the one that holds the data fields) of one draft composition, made from a sign-up screen, with the
   new-field form open, and the confirmations on the Sample's approval section; the inspector's other tabs and other
   compositions were not walked, so I do not know whether a third multi-line field exists elsewhere with the same
   behaviour. The walks (Q1) ran at both A2UI versions and showed F-1 at 800 × 360 and 844 × 390 in both. "Focus put
   on the control without scrolling" is `focus({ preventScroll: true })`, standing for a tap or click on a control
   already in view; I did not drive that with a pointer.
6. **The percentage "shown" is geometry.** A stop's box against the bar's and the tabs' boxes, and nine sampled points
   hit-tested; the guidance's box likewise. It is not a picture compared by eye, and I kept no screenshots.
7. **IR-RL-5's rise in wholly hidden stops is counted, not explained.** At the head the stops wholly under the tabs
   going backwards are level or higher than at `main` at the narrow sizes. I did not isolate whether the scroll
   padding, the guidance reveal or only the different place the walk turns back from causes it. The walks are one path
   each.
8. **`promote-confirm` was exercised briefly.** At three sizes, at both A2UI versions: where it is, what scrolls it,
   its own three controls, and the dialog's walk (4 stops by Tab, 6 by Shift+Tab). No wheel sweep and no pairwise
   search in its scroller. "No obstruction observed" is about that walk.
9. **The mechanism of the base's focus loss is read, its frequency measured.** With ordinary timing `main`'s artifact
   lost focus in none of my 800 presses; the previous review and the record's baseline did lose it. My evidence that
   `main` loses it is with the processor slowed four times and with the page's frames answered on the next microtask,
   both injected. Rates are this container's, with four processors and two workers; a rate of zero here does not show
   a race is impossible elsewhere.
10. **A key that repeats inside the two frames after the move is asked for** was not exercised (REVIEW.md, section 6).
11. **The mutants ran at A2UI 0.9.1**, the unchanged control at both versions. Each is one change; I did not combine
    them. Three survivors are called equivalent on my reading of the code and of Chromium's behaviour, not by proof.
12. **The candidate's negative controls and repeated runs were read, not rerun.** I ran thirty mutants and my own
    repeated presses instead; where they overlap the record's, the results agree. The candidate's probe of Chromium's
    order of scroll and `focusin` (`step-3/probe-focus-order/`) was read, and my rebuild of the second build behaves
    as that order predicts; I did not rerun their probe.
13. **Suites not run by me.** The local demonstration (69), agent mode (90), smoke and product (131), the exhibit's
    suite (109 and 4 skipped) and the real agent (10) were read in CI's log and in the candidate's evidence. I ran
    `pnpm test`, `pnpm -r typecheck`, the candidate's spec, my probe, the V5 budget test and the complete experimental
    suite.
14. **CI was read, not rerun**, through the REST API: the run, its jobs and steps, the commit it checked out and its
    tree, and the totals in the job logs.
15. **The local-only artifact was built and compared, not opened in a browser.**
16. **The candidate's isolation scripts were not rerun.** I compared the artifacts with my own script.
17. **The V5 budget readings are four pairs on a shared container.** They show that the head is not distinguishable
    from `main` there and that both are inside the limits; they are not a calibration, and none was made.
18. **Production** was read through Cloudflare's API with GET requests and by fetching the public site's files. I did
    not operate the production site.

## My own errors

Each was found and corrected in this review. The probes as published are the corrected ones.

1. **My probe's first run at the head failed 10 of 74 tests, and 6 of the 10 were my own faults.** Q4 compared the
   padding with `expect.closeTo` inside `toBe`, which never matches; it now compares the rounded number with the bar's
   height and 8. A2 expected a click on a blank part of the page to have focus restored; in Chromium the click puts
   focus on `main`, which is another element, and D3 rightly leaves it there; the assertion now classifies each act by
   where it left focus. The other four failures are F-1 (Q1 at 800 × 360 and 844 × 390, both A2UI versions) and stand.
   That first run is kept (`outputs/probe/probe-at-head.txt`), and the probe as published was run again whole at the
   head and at `main`'s artifact (`probe-as-published-*`).
2. **The probe changed after its first runs.** After `probe-at-head` and `probe-at-base` were made I added the stops'
   identifiers to Q3, a plain reload to R3, a longer wait before A3's last reading, and the two assertion corrections
   above. The figures in REVIEW.md for Q3, R3, A2 and A3 are from the runs of the published file. The pairwise runs
   (`probe-pairs-*`, Q5) and the repeated presses (`outputs/rl/`, A1) were made with the file as it stood then; I did
   not change Q5 or A1 afterwards, but no copy of the earlier file was kept to show it.
3. **A2 hung on its first trial.** A locator action waited to the test's own timeout. The probe now sets a 12-second
   action timeout.
4. **A run piped through `tail` outlived the tool's time limit, and its server stayed on the port**, so the next run
   stopped on "port already used". I stopped my own server processes by their process ids and reran, writing to a
   file.
5. **The first mutant builds all failed**, because the application's build accepts only three artifact directory names
   and I had given a fourth. I stopped the job, deleted its outputs, and changed `probes/mutant-runs.sh` to build in a
   second worktree under an accepted name and move the artifact. Every mutant result kept is from the corrected
   script, and both worktrees were compared with the head after each mutant.
6. **The mechanism check was written twice.** As an ES module it could not find Playwright; as first laid out its
   targets were wholly out of view, where Chromium centres them and the case does not arise. The kept output is from
   the version that places each target against the clear line.
7. **`probes/identity-scope.sh` named a file in the wrong directory** (`portability/runtime.ts` for
   `workspace/runtime.ts`). Corrected and rerun.
8. **`probes/artifact-compare.py` took three attempts** to compare minified chunks without reporting renamed
   one-letter identifiers as differences. The kept output is from the last.
9. **`probes/probe-summary.py` shortened lines before it replaced identifiers**, so identical blocks did not collapse.
   Corrected.
10. **The first unit regression run was made while two browser jobs ran**, and two tests of
    `simulation-lifecycle.test.ts`, a file the pull request does not touch, failed in it. Repeated alone (REVIEW.md,
    section 8.2).
11. **I did not save my first read of the pull request's state.** I read it at the start (open, draft, head `143e516`,
    base `697aa66`) and saved a read only in the middle of the review and at its end. Both saved reads show the same
    head, base and "updated" time.
12. **The browser asked for its component updates** (`redirector.gvt1.com`) during the runs and the container's proxy
    refused them. Nothing in a test depends on them; the refusals are noise in the logs.

## What was and was not touched

- **Not touched:** pull request #199, its branch `claude/brave-ramanujan-9dup9k`, `main`, production, and every file
  of the repository outside this directory. Nothing was pushed to the pull request's branch; no comment or review was
  posted on it; nothing was merged, deployed or activated; no correction was implemented; the reliability assessment
  was not begun. The pull request's state during the review and at its end is in `outputs/identity/pr-state.txt`.
- **Read only:** GitHub (the pull request, its commits, CI's run, jobs and logs) and Cloudflare (the Composer Worker's
  deployments, versions and the serving version's bindings; GET requests only).
- **In scratch space only, never committed:** three worktrees of the repository (to run the tests at the head, to
  build the mutants, and for the unit suites); the artifacts built in them, with `main`'s experimental artifact beside
  the head's; the mutants, each put back before the next; the two review files copied into the head's worktree (the
  wrapper configuration and the browser probe).
- **Published:** this directory, on the reviewer's own branch `claude/gallant-ramanujan-ysz280`, in a commit that adds
  nothing else. No pull request was opened for it.
