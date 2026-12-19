# Limits of this review, and its own errors

## What was and was not run

- **One browser engine.** Everything in a browser ran in Chromium (the repository's pinned Playwright, the container's
  Chromium), headless, on Linux. Firefox, Safari, real devices and assistive technology were not run; they remain A8's
  (R28, N29) as recorded.
- **Exceptions were injected, not found.** Every unexpected exception in sections 4 and 6 of the review was produced
  by making a dependency reject: in unit probes through the restore's own dependency object, in the page by replacing
  `SubtleCrypto.prototype.digest` or `LockManager.prototype.request`. I found no natural way to make Web Locks or
  Web Crypto reject in a supported browser on HTTPS, and did not establish how often, if ever, it happens in the field.
- **Two faults could not be injected in the page.** An exception after the list entry was added needs the settling
  timer to reject. That case was run in unit probes only (sections I and J of the unit probe).
- **The full experimental suite was not rerun here.** I ran the A6.3b, A6a-experimental and A6.3a browser specs at the
  head, and my own probes. The other specs of the 1,082 rest on the exact-head CI run, read from its logs.
- **CI names.** The experimental job's reporter prints dots, not test names. That the 30 new browser tests passed in
  CI is inferred from the totals. The unit log does name `a6-3b-corrections.test.ts`.
- **Type checks** were not rerun here; `pnpm -r typecheck` succeeded in the exact-head CI run.
- **The V6d test** that failed once in the candidate's local run (`A6.3b.md` section 22.9) was not investigated here.
  It passed in the exact-head CI run, and the corrections do not reach the Agents view. Its cause is not established.
- **Negative controls are bounded.** 13 unit mutants and 9 page-level changes, chosen by me around the corrected
  lines. The page-level changes were built three, three, two and one to a build; each was attributed by the test and
  assertion that failed, which were distinct within a build. A change that would only show in combination was not
  looked for.
- **Production** was read through the Cloudflare API and by public GET requests only. Nothing was written. Account and
  author fields are not recorded, and other Workers are not listed.
- **N7 and the one-showing limitation** were not re-examined. I confirmed only that the files that carry them are
  unchanged since the first review.

## What the review does not claim

- That the corrected product is free of defects. It claims the three findings are closed, that the checks described
  found nothing material, and what they did not cover.
- That the record states behave the same in a browser whose storage fails in ways the probes did not model.
- Anything about the next roadmap increment, or about Pilot readiness beyond the two items the owner asked about.

## My own errors while working

- **A probe labelled both A2UI versions "0.9.1".** The project name ends "1.0", and my test looked for "1-0". Found
  on the first run; corrected, and the probe rerun. The published observations are from the rerun.
- **A probe waited on a locator that could not match** (an XPath for the confirmation dialog), so the first run's two
  Remove what was copied tests timed out. That was my probe, not the product. The first attempt's output is kept
  (`outputs/browser/browser-r2-run-first-attempt.txt`, `browser-r2-notes-first-attempt.txt`); the corrected probe
  passed 16 of 16.
- **A probe's comparison was too wide.** It reported "every copied key as it was = false" after a successful Finish
  restoring because it counted keys the opened project adds. The corrected check compares the copied keys' text only
  and reports added keys separately.
- **The unit probe's header comment was rewritten after its first run.** The file was run again unchanged afterwards;
  the published run and observations are from that final file.
- **The first review did not identify the two handlers of section 6.** Its F-3 named `onRestoreFile` only, although
  `act` and `confirmRemove` had the same shape at `6c9f2fe`. The candidate found them.
