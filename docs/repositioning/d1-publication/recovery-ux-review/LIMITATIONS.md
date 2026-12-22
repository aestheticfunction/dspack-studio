# Limits of this review

## What it did not establish

1. **What a screen reader says.** No assistive technology was run, by the candidate (RU-RL-4) or by me. What is
   established is the markup (`role="alert"`, `role="status"`, `aria-busy`, the buttons' names), the insertion of a
   new alert node on each failure, the tab order and where focus is, in Chromium.
2. **One browser, one machine.** The container's Chrome for Testing 158.0.8127.88, driven by the repository's
   Playwright 1.61.1 through a wrapper configuration (`probes/zz-review.playwright.config.ts`) that changes the
   browser binary, the port, the artifact directory, the output directory and tracing only. Every timing and every
   rate in REVIEW.md (the 17 to 134 ms to the alert; how often focus was lost in sections 6.4 and 9.3) is this
   container's, with four cores and two Playwright workers. On another machine or browser the rates may differ; a
   rate of zero here does not show a race is impossible there.
3. **Every fault is injected.** As the candidate's are (RU-RL-3): into the page's own `SubtleCrypto.prototype.digest`,
   `LockManager.prototype.request` and `setTimeout`, and in the unit probe into the dependencies `restore.ts` is
   given. No real failure of Web Locks or Web Crypto was produced, and I do not know of an ordinary condition in
   which a top-level page gets one.
4. **The mechanism of RU-RL-1a is read, its frequency measured.** That focus is lost because the one-frame move runs
   while the button is still disabled is what the code and E-6 say and what the comparison in 6.4 and 9.3 is
   consistent with. I did not instrument a lost press to show the button's disabled state at the moment of the move.
5. **RU-RL-1's third call site.** `settle` is also called after Restore a copy returns certain outcomes
   (`onRestoreFile`). I exercised the sweep after Finish restoring and after Remove what was copied, Check again, and
   Projects' first showing. Not the sweep after Restore a copy.
6. **E-6's first run.** Its log was overwritten; the candidate kept the lines from its session's transcript, which I
   cannot check against anything. I rebuilt the order E-6 describes and measured that (6.4).
7. **The candidate's negative controls NC-1 to NC-6 and its unit mutants MU-1 and MU-2 were read, not rerun.** I ran
   twelve mutants of my own instead; where they overlap the record's, the results agree.
8. **Suites not run by me.** The local-only suite (69), agent mode (90), smoke and product (131), the exhibit's suite
   (109 and 4 skipped) and the real agent (10) were read in CI's log and in the candidate's evidence. I ran
   `pnpm test`, `pnpm -r typecheck`, the candidate's spec, my probe and the complete experimental suite.
9. **My complete run of the experimental suite is one run, and it had one failure.** 1,116 passed, 1 failed, 5
   skipped. The failure (`composer-v6a.spec.ts` R3) is outside the correction, in sources the pull request does not
   change, and passed 63 of 63 at the head and 63 of 63 at `main`'s artifact when repeated. I did not find why it
   failed once, and I did not run the complete suite again. That the complete suite passes at the head rests on CI's
   run, not on mine.
10. **CI was read, not rerun**, through the REST API: the run, its jobs and steps, the check runs on the commit, and
   the two job logs. The experimental step's reporter prints no test names; that the 28 recovery tests ran there
   follows from the count and the configuration, and from my own complete run.
11. **The local-only artifact was built and compared, not opened in a browser.**
12. **The candidate's isolation scripts were not rerun.** I compared the artifacts with my own script, which accounts
    for every byte that differs in a different way from theirs; the conclusions are the same.
13. **The inherited edge in `removeCopied`** (REVIEW.md, I-3) was seen in the unit probe with an injected storage
    fault only. I did not look for a browser condition that produces it.
14. **Production** was read through Cloudflare's API with GET requests and by fetching the public site's files. I did
    not operate the production site.

## My own errors

Each was found and corrected in this review, before the output it affects was kept. The probes as published are the
corrected ones.

1. **The browser probe's first run (one design system, one A2UI version) had 3 of 17 tests fail for my reasons, not
   the candidate's.** (a) My counter of injected faults was not incremented by the digest fault, so an assertion that
   the fault had fired failed. (b) I looked for the tab order after `blur()`, which in Chromium does not reset where
   Tab starts from; the probe now starts from the top of the document. (c) I assumed a journal at the stage
   "unconfirmed" gives a row with Check again. `sweepRestores` never returns such a row; the probe now uses a journal
   that cannot be read, which does.
2. **A tautology.** One assertion in P2 compared a value with itself (`expect(await fired(page)).toBe(await
   fired(page))`). It now compares with the count taken before Keep it.
3. **P4d compared the whole store across two reloads** and reported a difference: the project list's text carries
   times that change when a page is shown. It now reports the restore's keys (journal included) and the list's ids,
   which are unchanged, and names the one key whose text differs.
4. **The unit probe had one over-complicated comparison** that I simplified before its first run.
5. **`artifact-compare.py` missed a per-build value.** Its pattern for Next's render key did not match keys that
   begin with a hyphen, so the local-only `404.html` was reported as differing. Fixed; the outputs kept are from the
   fixed script.
6. **Counting CI's reporter marks.** My first count of the dot reporter's marks in the experimental step gave 1,001
   and then 1,105, against the step's own total of 1,117 passed and 5 skipped. The reporter's marks share lines with
   what the tests print, so whole lines of marks undercount. `ci-extract.py` no longer offers a count as a total; it
   reports each step's "Running N tests" line, its total line, the absence of any failed, flaky, interrupted or
   did-not-run line, and that no failure mark stands in any line made only of marks.
7. **`identity-scope.sh` printed two things badly**: a comparison of the configuration's changed lines as bare
   counts, and a git error where a directory did not exist at the base. Both are replaced (a byte comparison of the
   head's configuration, with the new spec's name taken out, against the base's; and "absent"). Rerun; the output kept
   is the rerun.
8. **`marker-guard.sh` first failed in all four cases, the clean one included**, because the guard reads the block
   ids from `experimental/blocks/` and my scratch copy did not have that directory. Copied; rerun; the output kept is
   the rerun.
9. **`page-at-failure.py` first read Playwright's whole error file**, which also quotes the test's source, and so
   counted an "alert" in every page: the empty one is Next.js's route announcer. It now reads the page snapshot only
   and counts empty announcers apart.
10. **I did not save my first read of the pull request's state.** I read it at the start (open, draft, not merged,
    head `95494f3`, base `0f6dd7b`, last updated 2026-12-20T14:53:21Z) and saved it to a file only at 18:23 UTC and
    again at the end. Both saved reads show the same values and the same "updated" time as the first.
11. **The browser probe changed twice after `probe-at-head.txt` was made, in P5 only.** First a switch
    (`REVIEW_P5=existing`) so that P5 can measure the existing path alone against an artifact built from `main`; then
    the index of each lost press and a switch for the order of the series (`REVIEW_P5_ORDER`), after the first
    100-press runs gave exactly one loss in each series and I wanted to rule out my own order. P1 to P4 are as they
    ran. So the first 100-press runs at the head and at `main` carry no indices, and the later runs do. The probe as
    published was then run whole, once more, at the head (`outputs/browser/probe-at-head-as-published.txt`). It passed
    68 of 68, with P1 to P4 as before. Its P5, 25 presses each, lost focus in 1 of 100 presses by Enter on the
    returned-refusal path and in none on the exception path or by click. That run was made after the tallies of
    sections 6.4 and 9.3 and is not in them or in the sums of `outputs/rl/summary.txt`; it agrees with them.
12. **The unit failing-first output was first made by commands typed one at a time.** I gathered them into
    `probes/unit-failing-first.sh` and ran that; the results are the same (5 failed and 10 passed; the same; 1 failed
    and 14 passed; 15 of 15). The output kept is the script's.
13. **`probes/extra-runs.sh` was not itself run.** The runs it lists (E-6's first order measured and run against the
    candidate's spec; P5 with indices in both orders) were made from queue scripts in scratch space, one after
    another, with the commands it now holds. I gathered them into one file so that they can be repeated.

## What was and was not touched

- **Not touched:** pull request #198, its branch `claude/determined-hypatia-sehtfo`, `main`, production, and every
  file of the repository outside this directory. Nothing was pushed to the pull request's branch; no comment or
  review was posted on it; nothing was merged, deployed or activated; no correction was implemented; I4 was not
  begun. The pull request's state during the review and at its end is in `outputs/identity/pr-state.txt`.
- **Read only:** GitHub (the pull request, its commits, CI's run, jobs and logs, the check runs) and Cloudflare (the
  Composer Worker's deployments, versions and the serving version's bindings; GET requests only).
- **In scratch space only, never committed:** two worktrees of the repository, at the head and for the mutants; the
  artifacts built in them; the mutants, each put back and compared with the head's file after its build; the three
  review files copied into the head's worktree (the wrapper configuration, the browser probe, the unit probe).
- **Published:** this directory, on the reviewer's own branch `claude/beautiful-franklin-94w8ou`, in a commit that
  adds nothing else.
