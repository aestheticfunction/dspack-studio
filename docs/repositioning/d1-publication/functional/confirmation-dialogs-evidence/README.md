# Shared Confirmation Dialogs: evidence (CSA-2)

Evidence for [../CONFIRMATION-DIALOGS.md](../CONFIRMATION-DIALOGS.md). Every project here is disposable, made in a fresh browser profile, on a built artifact served on loopback; the connected runs use the repository's own demonstration runner and its synthetic authority. Nothing under `tools/` is run by any suite.

"main" is `d1a0f92d`. "here" is `1bd33c97`, the last commit that changes the application. Unless a file says otherwise, the build is the **experimental artifact at A2UI 0.9.1**. Chromium, on Linux.

| Directory | What |
|---|---|
| `failing-first/` | CF-N4's test at main, before its correction. The dialogs' specs at main: `dialogs-main-*` and `connected-main.txt` as they were when the application was first changed; `final-*`, as they ended |
| `passing/` | The same specs here, at both A2UI versions, and the connected one on the local-only build; CSA-1's shared spec here, at both versions; every local-only spec with CI's fonts; the clearance of 346 openings, not rounded. `*.jsonl` is what each case measured. `earlier/`: the same specs before the last corrections to the tests |
| `found/` | Faults of this work itself, at its own earlier builds |
| `sweeps/` | Repeated presses at further sizes, gaps to 3 seconds, pinches of 1.5 and 3 times, reduced motion, a processor slowed four times, and CI's fonts |
| `controls/` | Each negative control's one change (`*.diff`) and the tests that failed for it (`*.txt`) |
| `stored/` | What the browser stores after each act, main and here, and the two compared; what presses on the safe choice go on to, main and here |
| `regression/` | The existing suites that open one of these dialogs, at A2UI 0.9.1, and at 1.0 with CI's fonts; the two failures there, repeated here and at main; the existing local-only suites, unit tests and the type check |
| `isolation/` | The three builds and their guards; each artifact against main's, by module |
| `pictures/` | Each dialog, asked and acted, main and here; the dashed box is the place pressed |
| `production/` | Read-only production readings (GET only), before the work and before the pull request |
| `baseline/` | Every checksum manifest verified from a clean extract, at the start and at the end |
| `skills/` | The practices read, and their revisions |
| `tools/` | The probes and the scripts that built, ran and summed. The paths are this session's. A probe is copied to `e2e/` to run |
