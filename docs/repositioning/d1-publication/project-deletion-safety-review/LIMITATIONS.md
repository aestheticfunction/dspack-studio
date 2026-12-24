# Limitations, and the reviewer's own errors

Independent acceptance review of pull request #201 at `172449a`. This file says what the review did not establish and
what I got wrong on the way.

## 1. What this review did not establish

1. **One browser, emulated touch.** Every tap, pinch and drag is desktop Chromium's emulation, driven through the
   DevTools protocol. The 16 px by which a tap is given to a nearby button, on which the 36 px rests, is that
   browser's. Nothing here shows what a real phone, Safari, Firefox or a real finger does. That is A8's, and it is
   not begun.
2. **Not the pinned Chromium.** The browser is Chromium 159.0.8154.112, the headless shell this session provides,
   driven by the repository's Playwright 1.61.1 through `executablePath`. The build that Playwright 1.61.1 downloads
   is not installed here. The candidate's own probes print the same version; CI ran the pinned build, and I read its
   results from the logs and did not reproduce them.
3. **The pinch is a real gesture in an emulated browser, and it is not exact.** The scale reached is what the browser
   made of two moving touch points: 1.2 to 1.5, 1.9 to 2.2 and 2.3 to 3.5, not 1.3, 1.8 and 3. The page is drawn to
   its place by one finger and lands within 4 px of it sideways; up and down the page's ends can keep it from the
   place, and 1,451 places at the head could not be reached at all and are not counted. The desktop sizes are a
   desktop viewport with touch, which pinches; a phone's viewport is emulated at the other seven.
4. **Sizes, cards and places are sampled.** 22 sizes for the repeated presses, 9 for the pinch, 17 for the presses
   under the application bar (the page cannot be scrolled that far at the other 5), 5 for the deliberate checks. A
   size, a scale or a place between them may behave differently. Section 5's finding was missed by my own first
   probe for exactly this reason.
5. **The band of section 5 is measured in steps of 3 px, at one gap between presses (80 ms), with three cards.** The
   counts there (61 of 2,310; 22 of 1,260) are of the sequences I ran, not rates of anything a person does. I did
   not look for Open or Rename coming under the third press; Duplicate and Export are what I saw.
6. **The cause of section 5 is established in part.** That the page has moved on asking and does not move back is
   measured. That the focus given back moves what is seen on a pinched page is shown by one control (m4), at four
   sizes and two scales. What moves what is seen by the 20 px that m4 still shows after "Keep it" I did not
   establish. I did not design or test a correction.
7. **The builds were not run at identical sets of sizes.** `main` and the fifth form ran subsets: the repeat probe at
   `main` at 8 sizes and two cards; the pinch at the fifth form at 4 sizes and at `main` at 4 sizes and one scale.
   "At `main`" in REVIEW.md means: wherever it was run. The under-the-bar probe was not run at `main`, where the
   second of its presses removes the project.
8. **The controls.** I rebuilt 10 of the candidate's 22 and ran the whole spec against each; the other 12 I checked
   from its raw output only. Of my own four, only m1 and m4 were run against a probe of mine, and at a subset.
9. **Regression.** I ran the candidate's spec and the default artifact's suites (both projects of the smoke
   configuration) locally. I did not run the experimental suite (1,592 tests, over an hour in CI), the local-only
   suite, the agent suites, the web suite, `pnpm test` or the typecheck: for those I read both CI attempts' logs.
10. **RO-2.** I read the failure from the log. I did not run that test, I could not read the two 20-run checks the
    pull request's description cites (they are not in the repository), and I establish no cause.
11. **The owner's authorization of the rerun** is read from the pull request's description. GitHub shows that the
    rerun happened and what it ran, not who authorized it.
12. **Nothing was read by a screen reader**, by switch access or with a hardware keyboard on a phone. The question's
    name and description are read from the accessibility tree and checked by axe; what VoiceOver or TalkBack says,
    and what their double-tap activation does with a repeated activation, is A8's.
13. **Production was read, not used.** GET requests only. I pressed nothing there, made and removed no project, and
    did not run the repository's production smoke (PDS-RL-4). That the defect is live there I infer from the served
    chunk being byte-identical to my build of `main`, in which the defect is reproduced locally.
14. **Timing is this machine's.** Four cores, shared, with several probes abreast for most of the session. Presses
    "60 ms apart" were at least that far apart and often further. No result here depends on a delay, which is the
    design's point, but a figure that does (the gaps themselves) is not exact.
15. **The other confirmation patterns were not examined**, pinched or not (PDS-RL-7). They are outside this pull
    request and outside this review, and are retained for the consolidated confirmation assessment.

## 2. The reviewer's own errors

1. **My first probe missed the finding.** Probe 1's placement "under the bar" is 2 px below the bar's foot, and
   section 5's band begins some 15 px below it. 14,592 sequences passed over it. The pinch probe's six taps found it,
   pinched; I then looked unpinched and found it there too. A review that had stopped at probe 1 would have accepted.
2. **I edited a script while it was running.** `controls.sh` was building the candidate's controls when I added the
   m4 case to it. The loop finished from memory, all eleven artifacts were built and kept (`outputs/controls/
   build.txt`), and the shell then failed to parse the rest of the file, so that run's own last line, "worktree
   restored", was not printed. I checked the worktree by hand afterwards and the later run of the script printed it.
3. **A queue of mine waited on a server it had started.** `queue-m4.sh` used a bare `wait`, which also waits for
   the static server started in the same shell. The trace run at the head had finished; nothing else started until
   I noticed, stopped the script and ran the m4 trace directly. The script is published as it was, with a note.
   `outputs/after-keep/progress.txt` carries a line I wrote by hand for the head's run for that reason.
4. **The pinch run at the head was started three times.** The first two were stopped because I was still correcting
   the probe (the drag's slop, and one direction per drag). Every pinch result here is from the final probe; no
   result of the stopped runs is used.
5. **The spec was run against the m4 control separately**, because the queue had listed the control artifacts before
   m4 was built.
6. **Probes were copied into the repository's `e2e/` by mistake at the start** and removed at once; nothing was
   committed. Two untracked files were then placed in the checkout on purpose and removed at the end:
   `zz-review.playwright.config.ts` at the root and `e2e/zz-ff-07f516b.spec.ts`, the spec as first committed. No
   tracked file of the pull request was changed at any time, and the control builds were made in a second worktree.
7. **Three of my summarising scripts were corrected after their first use**: `verify-manifests.py` (older manifests
   give paths from a parent directory, and I first reported nine of them absent), `artifact-compare.py` (the
   minifier's local names and two timestamps read as differences) and `production-read-only.py` (the build id, and
   the page as a browser asks for it). `summarise-repeat.py` first counted a duplicated project as a negative
   removal. The outputs published are from the corrected scripts.
8. **I stopped my own queue to finish sooner.** `queue-probes.sh` ran the remaining probes one after another. After
   the run of probe 4 at `main` I stopped it, left the reflow probe it had started running, and started what
   remained abreast with `queue-rest.sh`: the pinch probe at the fifth form and at `main`, and the repeat probe at
   `main`. For some eight minutes nine browsers shared four cores. Each of those runs is complete; their timing is
   looser than the others' (section 1, item 14).
9. **A count in the first draft of section 5 was wrong** (54 of 61 for 55) and was corrected from the script's
   output before publication. The figures in REVIEW.md are from the summaries under `outputs/`.
