# Limits of this review

## What it did not establish

1. **The inspector failure's cause.** Not reproduced in 300 restorations of the kept fixture state, 80 repetitions of
   the test's own steps, or one complete run of the suite. I narrowed what the failure means and where its cause must
   lie (REVIEW.md, 3.6); I did not find it. That the test ran in worker 5, and so that the kept file is the state it
   started from, rests on the candidate's report, which was not preserved in a form I could check. I cannot exclude a
   cause in the application.
2. **The residual window is not measured in time.** RL-1 is located by position (the call's final reads), not by how
   long it lasts in a browser.
3. **My unit probe orders events as its harness does.** It injects a change at every event of a call, in the order
   those events occur with an in-memory authority and Node's hashing. There the authority's read is slower than the
   host's hashing, so an authorization started together with a rendering always finishes after it, and the probe
   cannot see mutant V-09. In a browser the order may differ. V-09's survival is established against the candidate's
   tests and browser spec, not characterized further.
4. **The mutants are single changes**, 29 in `discovery.ts` and two in `simulation-lifecycle.ts`. Only four of mine were
   built and run in the browser (V-06, V-07, V-09, V-18), and the two N1 controls at head and base.
5. **RV-N1 is a probe, not a test proposal.** It reaches its state because, in that project, discovery hashes longer
   than the authorization (30 digests in one revision). A test should measure that in the build under test.
6. **One browser.** The container's Chrome for Testing 158.0.8127.88, driven by the repository's Playwright 1.61.1
   through a wrapper configuration (`probes/zz-review.playwright.config.ts`) that changes the browser binary, the
   port, the artifact directory and tracing only. Not Firefox or WebKit; not the browser build Playwright pins.
7. **Suites not run by me.** The local-only suite (69), agent mode (90), smoke and product (131), the exhibit's suite
   (109) and the real agent (10) were read in CI's log, not run. The complete experimental suite was run once, with
   one failure of my own setup (my own errors, 8).
8. **CI was read, not rerun.** Through the REST API: the run, its jobs and steps, and the two job logs. That the merge
   commit CI checked out has the head's tree was checked through the API.
9. **Artifacts.** The default artifact is compared file by file and the experimental chunk's differing region is shown.
   The local-only chunk's differing region is large because the minifier renamed identifiers around the change; I did
   not reduce it further, and rely on the repository's own check that it carries the runner markers and the
   experimental artifact none.
10. **Production was read, not exercised.** Deployments, versions, D1 and custom domains through the Cloudflare API
    with GET requests, and three unauthenticated GET requests to the public hostname. Only the scripts the page
    references directly were searched for the L-2 sentence. No account value is recorded.
11. **The two closure commits before L-2's own** (`405c255`, `59ccf00`, A6.3b's) were checked for scope (documents
    only), for the preserved review's tree and for their manifests, not reviewed for content: A6.3b's closure is not
    this review's subject.
12. **Accessibility, performance and wording** of the one new sentence were not reviewed beyond reading it. It is
    reachable only by two changes inside one call (RL-4).
13. **The records I did not open.** Of the governing architecture I read what L-2.md and A6-DECISIONS section 18 cite;
    I did not re-review A6.3a or A6.3b.

## My own errors while working

1. **A probe that seeded a version its sample does not hold.** My unit probe's ordinary case named Hotel results v3 in
   a sample that does not hold it; the seed failed (`compositions.0.id: Required`). Corrected to v1. No result came
   from the wrong seed.
2. **My probe's first oracle was too weak.** It called an `ok` across a change "residual" whenever no later read
   existed, so a mutant that removes a read made its own defect look like the residual. Running the mutants against
   my own probe showed it: fourteen of the 29 passed it, seven of them only for this reason. I added a third
   category ("wide": answered `ok` with awaited work still to come), required it to be zero at the head and non-zero
   at the base, and reran everything. Both passes are kept (`outputs/unit/unit-probe-notes-first-oracle.txt` and
   `-strengthened.txt`; `outputs/mutation/unit-mutants-first-pass.txt` and `-second-pass.txt`). The first pass's
   totals for "seen" and for the head's residual were right; what it lacked was the distinction. Seven mutants still
   pass the probe (R-M2, R-M6, V-09, V-10, V-12, V-13, V-15): it is a sweep for answers given across a change, not a
   test of the result's shape or of the host's answer. The candidate's tests catch five of those seven.
3. **Four browser runs that did not start.** I named artifact directories `out-V-06` and so on; the server accepts a
   plain lowercase name and refused them, and my runner printed empty totals. Renamed and rerun
   (`browser-controls-discovery.txt`). The failed attempts are left in `browser-controls.txt`, with a note.
4. **A miscount, caught before use.** I first counted the dot reporter's marks in CI's log with a byte-wise `grep` and
   got nonsense for the multi-byte marks. Recounted in Python: 1,089 passed, 5 skipped, nothing else.
5. **A wrong base path in manifest verification.** My first pass checked every manifest from its own directory and
   reported ten as failing; those ten list paths relative to their parent. The script now tries both
   (`probes/verify-manifests.py`). The published figures are from the corrected script.
6. **A count stated from memory.** A draft of REVIEW.md said 40 directories were compared for preservation; the output
   says 55. Corrected from the output.
7. **A misleading last line.** The second mutation pass ran my probe only, and its closing line reads "not caught by
   the candidate's unit file: none". It says nothing about the candidate's tests. A note at the top of the file says
   so.
8. **A failure of my own making in the complete run.** I ran the complete experimental suite from a worktree that held
   the copied artifacts but not the files the build generates beside the source. One test (D1.1a's AC36) reads one of
   them and failed with `ENOENT`. I copied the generated files in while the run was in progress, after that test had
   failed; no other test of the suite reads them. Alone, with the file present, the test passes at both A2UI
   versions. So my complete run is 1,088 passed, 5 skipped and 1 failed for this reason, not a clean pass, and CI's
   run at the exact head (1,089 passed, 5 skipped) is the clean one.

None of these changed a conclusion. The second led to a stronger one.

## What was and was not touched

Nothing was pushed to the pull request's branch, commented on the pull request, merged, deployed or activated. No
correction was implemented. Every mutation was made in a scratch worktree and restored byte for byte. Production was
read only. This review is one commit on `claude/keen-albattani-yjsl5i` that adds this directory and nothing else.
