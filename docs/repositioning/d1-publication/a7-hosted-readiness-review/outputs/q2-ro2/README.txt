Q2 (70b9ed31) and RO-2 (fd2e5dc7): the independent review's own runs. 29 December 2026, 22:59 to 23:31 UTC.
Candidate fd2e5dc7 built here (experimental artifact), served as files; Chromium on Linux; 4 processors SHARED with other review work, so every time
and every natural count below was taken on a loaded machine. Probes: ../../probes/q2-ro2/. Nothing was committed, pushed or run in CI.

How the runs were arranged (00-scratch-copies.txt): three untracked copies of the candidate's e2e/ beside it: e2e-fixed (the candidate's tests),
e2e-q2orig (confirmations.ts as before 70b9ed31 = main's), e2e-ro2orig (composer-v6d.spec.ts as before fd2e5dc7 = main's). Each has the same review
harness added to its fixture file a2ui-version.ts (harness.fixture.txt), which does nothing unless an RV_ variable is set. No spec or helper under test
is edited. Faulty application artifacts (controls/control-{a,b,c,d}.applied.diff) were built in a second scratch checkout and served as out-nc{a,b,c,d}.

Result of each file ("x of y" are the runner's own counts; both A2UI versions unless said):
 01  corrected Q2 (outline, pinched to 3) and RO-2, nothing arranged                                   4 of 4 pass
 02  what the two commits change outside docs/; CI's page-test totals in the four attempts              (record)
 10  Q2 ORIGINAL set-up, animation frames held 800 ms after the outline opens                          6 of 6 FAIL, 36 "not pressed" lines, CI's symptom
 11  Q2 CORRECTED set-up, the same condition                                                           6 of 6 pass, 18 sequences each
 12  Q2 original, Chrome's CPU throttling x6 (nothing in the page)                                     INCONCLUSIVE: 3 failed loading the page (the probe's doing), 3 passed
 13  CI attempt 2's first diagnosis line beside the induced one                                        same panel (0 of 1479 in 695), focus (h2.bw-plan__h), control at 1500 px
 14  what the application does to a scroll made just after the outline opens (kept for A8)             by script: undone; by wheel or after Tab: not
 20  RO-2 ORIGINAL test, frames held 400 ms from the button's focus                                    3 of 20 FAIL (CI's message); the watcher usually began after the key
 21, 22, 22b  the checking state timed: 10.8 to 38.3 ms over 10 presses (natural); 1 or 2 frames fall inside it
 23  RO-2 ORIGINAL test, the runner's evaluate delivered 100 ms late                                   30 of 30 FAIL: Received ["Ask again"], as CI
 24  RO-2 CORRECTED test, the same condition                                                           30 of 30 pass
 25  RO-2 CORRECTED test, frames held 400 ms from the button's focus                                   30 of 30 pass
 26  RO-2 ORIGINAL test, nothing arranged, 30 runs a version                                           2 of 60 FAIL (both at A2UI 1.0), CI's message
 27  RO-2 CORRECTED test, nothing arranged, 30 runs a version                                          60 of 60 pass
 30  RO-2 corrected test against four faulty artifacts:
     a  never says "Checking…" (still marked unavailable)      2 of 2 FAIL at the words: ["Ask again", "Ask again (unavailable)"]
     b  says "Checking…", never marked unavailable             2 of 2 FAIL at the words: ["Ask again", "Checking…"]
     c  after a press it never comes back                      2 of 2 FAIL at toHaveText("Ask again"): "Checking…"
     d  a press takes the focus from the button                2 of 2 FAIL at the focus: ["discovery-refresh", "BODY"]
 40  Q2 corrected, artifact that never focuses the outline's heading                                   2 of 2 FAIL at the new wait (toBeFocused)
 41  Q2 original, the same artifact                                                                    2 of 2 pass (the original did not look at this focus)
 42  Q2 corrected, artifact that focuses the heading once, 1.2 s late                                  2 of 2 PASS (it waits; lateness under 5 s is not seen)
 43  Q2 original, the same artifact                                                                    2 of 2 FAIL (3 sequences of 6)
 44  Q2 corrected, artifact that focuses the heading as now and AGAIN 1.5 s later                      2 of 2 FAIL (3 sequences of 6): not hidden by the wait
 45  Q2 corrected, the control covered by an element of the review's                                   2 of 2 FAIL: "COVERED" at all six places, 0 sequences
 50  "A data field's Remove", pinched to 2, ORIGINAL set-up, the focus-back timer held 600 ms          2 of 2 FAIL (0 sequences)
 51  the same, CORRECTED set-up                                                                        2 of 2 pass
 60  corrected: the whole composer-v6d spec                                                            44 of 44 pass
 61  corrected: every test of "Discard the outline", "A data field's Remove", Q5 and M5                64 of 64 pass

Demonstrated here: mechanisms that give CI's results exactly. Not demonstrated, and not claimed: that these mechanisms are what happened in any CI run.
