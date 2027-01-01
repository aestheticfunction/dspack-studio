# CI run 53082826924, attempt 1, on 9459ea2a (pull request 211): failed

2,378 experimental page tests passed, 2 failed, 5 were skipped. Every step before them passed. The four steps after them did not run.
It was not rerun. This is what was found before anything was corrected; the corrections, which the owner then authorized, are in `../corrections/`.

| CI's failure | Cause | Shown by `diagnosis.spec.ts.txt` |
|---|---|---|
| composer-v6a.spec.ts:458, "18: the chip opens its details…": no download | SW-1. Making a project now writes its entry, and some 0.35 s later the time it was opened. Save a copy, begun in between, finds the entry changed, says "This project changed in another tab" and hands over nothing until it is pressed again | B: every time on this branch, never on main. A: main writes both at once |
| composer-confirm-dialogs.spec.ts:312, "M4 Remove…, a project's menu 390x844 Enter 1": focus on the page's body | SW-1. Removing a project now waits for the list's turn, so the dialog can still be open when focus is moved to New project, and the focus is lost | C: 12 of 96 removals on this branch in the last run and 1 of 48 in the first, never in 48 on main |

The correction was first tried in a scratch copy (two files, nine lines added and two removed). With it: A, B and C as on main (0 of 96 removals lose the focus), 46 of 46
of the new unit tests, and 143 of 143 page tests, the two that failed among them.

Files: `test.log` is the job's whole log; `run.json` and `jobs.json` are GitHub's own answers cut to what matters here, and `artifacts.json` is the whole answer. GitHub also keeps the artifact `playwright-test-results`
(ID 18383389032, SHA-256 ddd8b1a2ef4697658f52de5674ec2f5e0f8979a966049ff4bf65299fe5e744ae) until 8 January 2027. This session's network may not download it.
