# A6.3b independent acceptance review: limitations

What this review did not establish, and where its own evidence is weaker than it may look.

## Not established

- **Why CI run 50339373413 failed.** The failure was not reproduced: the N7 of `a51cdd4` passed 20 of 20 here and a copy
  of the corrected file without its idle waits passed 15 of 15, as the candidate's own 92 repetitions did. The
  mechanism the candidate names exists and gives the same symptom when forced. That is all that is known. A second
  ordering this review describes (a Projects click during the start-up Projects) is reasoned from the code and was not
  observed.
- **That N7 itself passed in the exact-head CI run.** The experimental suite's reporter prints no test names. The run
  reports 1,047 passed, 5 skipped and no failure of 1,052, and N7 is one of them; its individual result is inferred.
- **Any browser but Chromium, and any real device.** Safari and Firefox, their quota behaviour and Web Locks, iOS,
  VoiceOver and other assistive technology were not exercised. Accessibility was checked by the candidate's axe and
  keyboard spec and by this review's inspection at three widths, in headless Chromium only.
- **The full browser suites locally.** This review ran `pnpm test`, A6.3b's browser specs and the rewritten A6a spec at
  both A2UI versions, and the candidate's cross-artifact spec. The other 1,000 experimental tests and the smoke, agent
  and local-only suites were read from the exact-head CI logs, not rerun.
- **Real historical builds.** The cross-artifact spec was run against artifacts built here from `main` and the head. No
  deployed historical build was exercised.
- **Natural frequency of the one-showing limitation under load.** Forty simultaneous reloads produced no missing row on
  an otherwise idle four-core machine. That is not a rate for a loaded machine or another browser.
- **Storage behaviour over time.** Eviction, private browsing, storage pressure from other origins and browser
  profile corruption were not exercised. F-1's precondition (one record lost, the rest kept) was produced by removing
  the key; this review does not know how often a browser produces that state by itself.

## Bounded

- **The mutation campaign** is 57 single-change mutants in seven files, chosen by this review, run against A6.3b's unit
  tests and, for survivors, the wider portability, workspace and shell unit tests; four survivors were then run against
  the A6.3b browser specs. The dialog components (`save-copy-dialog.tsx`, `what-arrived.tsx`, `restore-rows.tsx`,
  `projects-home.tsx`) and the sentences (`words.ts`) were not mutated. A caught mutant shows a test exists, not that
  it is sufficient.
- **The page-level controls for N7** are five mutants of the sweep. They show that the corrected N7 and N6 still fail
  for those regressions, not for every regression.
- **The unit probes** use a store double and a lock double. They exercise the real functions but not a real browser's
  storage or lock manager; the browser probes and the candidate's specs cover those, in Chromium.
- **The candidate's evidence folder** was verified by checksum in full. Its summaries and tooling were read; its logs
  were sampled, not read line by line.
- **Production** was read through read-only API requests and public GET requests. The two entry bundles production
  serves have different names from this review's own build of `main` and were not compared further; production serves
  `main`, not the pull request.

## This review's own errors, found and corrected while working

- The first version of the manifest verifier resolved nine older manifests against the wrong directory and reported 33
  of 43 in full. Corrected: 42 of 43, the one exception inherited.
- The first run of the unit probe had three failures, all in the probe: seeded neighbours that the product correctly
  offered as restored content without an entry, and an assumed project id that the product correctly skipped because
  it was already listed. Corrected; 123 of 123.
- The first one-showing probe compared all of storage and reported a change; the change was the workspace's own
  navigation record, written by the probe's navigation. Corrected to compare the restore's keys.
- The first "original N7" copy kept one wait of the correction. It is reported for what it is, and the N7 of `a51cdd4`
  was then run unchanged.
- The browser stage of the mutation campaign was stopped by the session's ten-minute limit before its last mutant's
  browser run; that run was made separately against the artifact already built.
- At 320 pixels the UI probe's locator for the refused-file alert matched an empty alert region first and recorded no
  text; the sentence is recorded at 1440 and 390 pixels.

## Scratch paths

Paths of the form `/tmp/claude-0/…/scratchpad/…` in the outputs are this review session's working directories: `head`
is a detached worktree of `6c9f2fe` holding the three artifacts, `probe` a second worktree used for mutants and for
`main`'s artifacts, and `clean` a clean extract of `6c9f2fe`.
