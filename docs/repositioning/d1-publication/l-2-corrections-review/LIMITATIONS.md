# Limits of this review

## What it did not establish

1. **The causes of RO-1 and RO-2.** Neither is established, by the record or by me. RO-1 I did not investigate again
   in this round; what the first review found stands (its section 3.6). For RO-2 I measured one thing and nothing
   more (REVIEW.md, 6.2): how long the button's busy state lasts when the test is run alone on an idle machine. That
   does not say what happened in any of the recorded failures.
2. **The obligation itself was not swept again.** `discovery.ts` is the same blob as at `e588bf1`, so the first
   review's sweep of the two functions, its 4,320-state comparison and its browser runs of the L-2 spec against the
   base stand as they were. In this round the L-2 spec was run at the revision only (12 of 12).
3. **That L13 fails loudly if its attribution is lost** is read from the helper, not shown with a build in which the
   names are missing.
4. **The four N1 control artifacts are the first review's builds**, made from `e588bf1`'s code. The application code
   is byte-identical at `d702f80`, and the artifact I built at `d702f80` carries the same discovery chunk, so I did
   not rebuild them. The revision built its own controls (`revision/controls/`); they agree with mine.
5. **One browser.** The container's Chrome for Testing 158.0.8127.88, driven by the repository's Playwright 1.61.1
   through a wrapper configuration (`probes/zz-review.playwright.config.ts`) that changes the browser binary, the
   port, the artifact directory and tracing only. L13's stack attribution was checked there and nowhere else.
6. **The local-only webpack runtime** differs from the reviewed head's in chunk hashes and in local variable names.
   I saw the differences and did not prove the two programs equal, as the record's `runtime-alpha.mjs` sets out to. I
   rely on the discovery chunk being byte-identical and on the repository's deploy guard.
7. **Suites not run by me.** The local-only suite (69), agent mode (90), smoke and product (131), the exhibit's suite
   (109) and the real agent (10) were read in CI's log, not run. The complete experimental suite was run once.
8. **CI was read, not rerun**, through the REST API: the run, its jobs and steps, and the two job logs. That the merge
   commit CI checked out has the head's tree was checked through the API.
9. **Production was read, not exercised**: deployments, versions, D1 and custom domains through the Cloudflare API
   with GET requests, and unauthenticated GET requests to the public hostname. Only the scripts the page references
   directly were searched for the L-2 sentence. No account value is recorded. See also "What was and was not touched".
10. **The order of work before the commits** (E-8) cannot be checked by me. I can see when things were committed and
    when the kept reports say their runs began, not when a test was first written or run.
11. **The three new mutants** (V-19, V-21, V-22) are mine and few. V-19 and V-22 are deliberate conditional rewrites,
    not single slips. I did not build any discovery mutant for the browser in this round.
12. **The order-sensitive unit test** (REVIEW.md, 6.4): that the order varies is measured; why it varies is read from
    the code and not instrumented.
13. **Stability.** The restored L13 was repeated 30 times under a moderate load of my own, and ran once in my complete
    run and once in each of CI's two runs. The new unit tests ran at the head in every one of my unit runs
    (13 runs of the file) and never failed there. That is not a guarantee against a rare failure.
14. **Accessibility** was not assessed. RO-2 is recorded for that assessment; this review does not perform it.
15. **The records I did not open.** I read what section 20, A6-DECISIONS section 19 and ROADMAP 7.45 cite, and the
    passages of A4.md and A6.3b.md that record the V6d failure. I did not re-review A4, A5, A6.3a or A6.3b.

## My own errors

1. **A wrong section number in the first review.** Its R-2 named "16 (AC-8)". Section 16 of L-2.md does not mention
   L13; the statement is in section 18's AC-8 row and section 19's item 1. The candidate noticed and corrected the
   right places. The published first review is not edited.
2. **My mutation script failed after its first mutant.** I had added a line to print each new test's failure message
   and it read a string as a record. One mutant had run; the file was restored (the script restores in a `finally`,
   and I checked the blob). Fixed and rerun from the start. The published output is the rerun's.
3. **A traceback of my own in an output.** I cut a summary short with `head`, and the summarizer's broken-pipe
   traceback went into `lifecycle-and-l2-at-revision.txt`. Removed; the results around it are unchanged.
4. **Two counts written before they were counted.** A label in `test-diff-facts.txt` said 18 test titles where the
   pattern finds 10 (the rest are written across lines); and a draft of REVIEW.md said the lifecycle spec's other 26
   tests where it is 24. Both corrected from the outputs.
5. **I did not notice in the first round** that publishing my review caused a preview upload (below).

None of these changed a conclusion.

## What was and was not touched

Nothing was pushed to the pull request's branch, commented on the pull request, merged, deployed or activated. No
correction was implemented. Every mutation was made in a scratch worktree and restored byte for byte. Production was
read only.

This review is one commit on `claude/keen-albattani-yjsl5i` that adds this directory and nothing else. The
repository's Cloudflare integration uploads a preview version of the Composer Worker for any pushed branch. It did so
for the first review's commit (version 718, alias `claude-keen-albattani-yjsl5i`, 19 December 23:07 UTC), and will
have done so for this one. A preview version is not a deployment: production's deployment and its version are the
same before and after (`outputs/production/`). I state it because it is an effect of publishing that reaches the
Cloudflare account.
