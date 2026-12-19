# The N7 correction, verified locally

The correction (A6.3b.md section 19.4): N7's three showings of Projects after a reload now wait, before the Projects
click, until the page has reopened its project (Build is shown) and no tab holds or waits for that restore's lock
(`navigator.locks.query`, polled up to 30 seconds, the file's convention for its other polls). In the second part the
reloaded tab must also have reopened its project first. Every assertion, the test's 300-second limit and the row
assertion's default 5 seconds are unchanged. Product code is unchanged.

Artifact: `apps/composer/out-experimental` at `a51cdd4` (the product code is identical at the corrected head). Browser
and configuration: `../investigation/specs/exp.config.ts` and `pw.config.ts` (the repository's configuration read
unchanged; only the browser path, trace and output directory differ). Machine: 4 cores, 15 GB, the CI runner's size.

`make-copies.py` writes `copies/n7-orig.spec.ts` (the file at `a51cdd4`) and `copies/n7-fixed.spec.ts` (the corrected
file), each with hooks in N7 that do nothing unless `N7_MODE` is set; the two differ in N7 by the correction only.
`run-matrix.sh` runs a row. `make-copies.py` was changed twice after the probe and control rows ran, in the observation
recording only (a raw dump; then excluding the old page's own restore, whose release an unloaded page cannot log); the
hooks those rows used are unchanged. The copies here are the last version.

| Row | Copy | What is forced | Result |
|---|---|---|---|
| sanity-fixed | corrected | Nothing | 2 passed |
| orig-A4 | original | The reloaded tab's start-up look holds the lock 4 s | **4 failed**, 1 passed: each at the row assertion, as in CI |
| fixed-A4 | corrected | The same | 5 passed |
| orig-B15 | original | This tab's start-up look holds the lock 1.5 s | **3 failed**, 2 passed: each at the row assertion |
| fixed-B15 | corrected | The same | 5 passed |
| nc1-content-deleted | corrected | Before the showing, the restore's journal and content are deleted, as a wrongful clean-up would | **2 failed**, at the row assertion |
| nc2-deciding-look-refused | corrected | This tab's looks at restore locks are refused without asking | **2 failed**, at the row assertion: the wait neither retries nor shows Projects again |
| nc3-live-holder | corrected | The other tab holds the restore's lock and never frees it | **2 failed**, at the new wait after its 30 seconds: it never proceeds while a holder exists |
| load-30 (+ load-30-suite) | the repository's corrected test | One worker, beside the experimental suite in the other (CI's shape) | 30 passed |
| two-at-a-time-20 | the repository's corrected test | Two at a time, 2 workers | 20 passed |
| obs-fixed (+ obs-suite) | corrected, observing | Beside the experimental suite; every look at the restore's lock logged | 20 passed. The look that sets the rows was granted 20 of 20 times and overlapped no other look 20 of 20 times; earlier looks had ended 157 to 1,047 ms before it (median 203) |
| obs-fixed-analysis-counted-old-restore | corrected, observing | As obs-fixed, first analysis | 20 passed; its overlap figures are wrong (the old page's restore counted as never released) and superseded by obs-fixed |
| obs-raw | corrected, observing | Two runs with the raw looks | 2 passed; shows the artifact above |
| a6-3b-specs | the repository's specs | Every A6.3b browser spec at both A2UI versions | 47 passed |

`typecheck/`: `tsc` over the corrected and original spec files together: no error in either; the seven errors listed
are in shared helpers under this ad hoc configuration (no `dom.iterable`) and are the same with the original.

Traces were kept on failure. Thirteen were written (about 3.4 MB each); one is committed,
`orig-A4/results/n7-orig-…-listed-x/trace.zip`, the original failing under probe A as in CI. The others are listed by
SHA-256 in `traces.sha256` and were not committed for size; each failure's `error-context.md` and its JSON report are.
