# The remediation of CFR-1: evidence

Evidence for [../CONFIRMATION-FOUNDATION.md](../CONFIRMATION-FOUNDATION.md), sections 32 to 40. The earlier evidence directories and the independent review are unchanged.

**Builds, as the notes name them.** `final-*`: the reviewed candidate's application (`d00030c5`, that of `5ea3f9b1`). `cfr-*`: the corrected one, `626d6a57`. `cfr-d-experimental`: built a minute before that commit from the same source; [isolation/probed-build-is-the-committed-one.txt](isolation/probed-build-is-the-committed-one.txt) shows it is the same program. `cfr-a-experimental`: the panel's rule without the added pixel. `cfr-ctl-experimental`: the added pixel without the panel's rule. `main73-*`: `main`. **Fonts:** `ci-like` is CI's setting reproduced; `installed` is this machine's.

| | What |
|---|---|
| `application.diff`, `test.diff` | The whole change to the application; the whole change to the tests |
| `q9-by-case.txt` | The regression test on every build: places pressed, least clearance, what restored, what moved |
| `clearance-of-the-canvas.txt` | 480 openings on each build, not rounded |
| `pictures/before-and-after.png` | The reviewer's sequence on both builds |
| `reproduction/` | Before any change to the application: the review's probes D, M and T, unedited; six presses all round, and `all-round.txt`, each step of the 15 that restored; `Q9` and its project twin, failing |
| `after/` | The same on the corrected build, and the review's F-7 (V) and geometry (G) probes. `W-*`: all twelve ways to a confirmation, watched on every frame for movement. `K-*`: clearance of the nine controls. `key-*`: why the geometry probe's key step can find no menu. `summary.txt` reads them |
| `scrolled-on-purpose/` | CC-RL-1: pressed, scrolled, pressed again, on the reviewed build, the corrected one and `main`. "Moved by less than the scroll": the sticky bar had stopped at the panel's foot (`sticky-check.jsonl`, one case looked into) |
| `controls/` | `Q9` with each half of the correction taken out |
| `regression/` | The existing tests, and what ran on the local-only build. `q9-on-the-local-only-build.CANNOT-START.txt`: its preparation needs a Sample approval that build does not hold |
| `isolation/`, `production/`, `baseline/`, `skills.md`, `tools/` | The three artifacts compared; production by GET only; every manifest from a clean extract; the packs read; the scripts, with this session's paths. The review's own probes are in its record and are not copied |
