# What the re-review did not verify

## Not verified

- **The browser.** Chrome for Testing build 1243 here, not CI's pinned 1228, as in the first review. CI itself passed at the corrected head with 1228.
- **Fractions on other screens.** The 36 px reading is at one device pixel to a CSS pixel, unzoomed. A pinched page, a high-density screen and real browser zoom were not measured; the record says the same, and they are A8's.
- **Real devices and screen readers.** Not touched. A8's.
- **Local-only at A2UI 1.0.** Not run, for the same fixture reason as before. At 0.9.1 one probe ran (32 sequences on four routes). The candidate's `Q9` cannot start on the local-only build (its own CF-RL-7), so the approval route on that build rests on the shared modules being the same two, not on a run here.
- **The whole suite.** Not repeated, by instruction. Run here: `Q9`, `E3`, `M3`, `Q4` by key, `Q5 (CSA-AC4)`, `Q6`, `Q7`, `Q8`, and `composer-interaction-readiness.spec.ts`, not at every combination of fonts and version (the table in REREVIEW.md says which).
- **Three presses, in my own probes.** They press six times, which contains every three. The candidate's `Q9` presses three and six separately, and was run.
- **`Q9`'s own readings.** Its pass and fail were taken from the runs. Its least clearance is in an attachment the review's runner does not keep; the clearances given are from probe G1.
- **The candidate's counts.** "0 of 900", "0 of 432", "0 of 363" and "480 openings" were not reproduced at their size. This review's own reruns are smaller and agree.
- **The negative controls the candidate made** (each half of the correction taken out). Not repeated: that would need a changed build. What was run instead is `Q9` and probe S against the build of `5ea3f9b1`.
- **That lost focus still fails `Q4`.** Shown in the first review; the test's code is unchanged since, so it was not run again.
- **CFR-4, CFR-5, CF-N1, CF-N2.** Not re-examined, as instructed.

## In the outputs, and not the application's

- **Four tests failed on a lost connection.** `Q6 320x568`, `Q6 375x548`, `P6 844x390` and `P7 800x360` failed in `cand-regress-cilike-091` and `cand-sticky-cilike-091` with `ERR_CONNECTION_REFUSED` (three) and a page that never loaded (one). Two of my runs shared one test server, and the run that had started it stopped it when it ended. The four were run again on a server that stays up: 4 of 4 pass (`cand-rerun-cilike-091`). The failed logs are kept.
- **Runs cut short** when I restarted the remaining probes on that server are in `outputs/probes/void/`. Nothing is taken from them.
- **Probe S at 280×620 failed once in its own setup** (the sample was not ready in 30 s while four runs shared the machine). Run again alone at 280×620 and 280×653, both builds: `sticky2-*`.
- **The geometry probe's last check fails in 9 of its 10 tests.** It expects that nothing was restored, and its own deliberate-scroll step restores wherever CC-RL-1 applies. Its six-press step (G2) acted 0 times. The one test that passes is at 320×568 with this machine's fonts, where a scroll reaches nothing.
- **Preview uploads.** Pushing this branch makes the repository's Cloudflare integration upload a preview version of the worker under the branch's alias (two exist from the first review's pushes: `a874cec6`, `11aed779`). They are uploads, not deployments: production stays at deployment `c4537a62`, version `7b69fae6`, 100%. The first review did not record this; it is recorded here.

## The timebox

45 minutes from 15:52 UTC. The record was written inside it.
