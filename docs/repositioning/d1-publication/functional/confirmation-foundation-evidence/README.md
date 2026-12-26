# Shared Confirmation Foundation and Inline Safety: evidence (CSA-1)

Evidence for [../CONFIRMATION-FOUNDATION.md](../CONFIRMATION-FOUNDATION.md). Every project here is disposable, made in a fresh browser profile, on a built artifact served on loopback. Nothing here is run by any suite.

"main" is `73948438`. "here" is `71b0edff`, the last commit that changes the application. A few runs were made at the commits before it and say so: `9ae53d7d`, `13cc3732`. Unless a file says otherwise, the build is the **experimental artifact at A2UI 0.9.1**.

| Directory | What |
|---|---|
| `failing-first/` | The shared spec, as it ended, against main's experimental artifact, and what each press did there |
| `passing/` | The shared spec here: the experimental artifact at both A2UI versions, and the local-only artifact |
| `found/` | Faults of this work itself, at the commits that had them: the sweep pinched to 3 and the three tests made from it, failing at `13cc3732`; the `I4` tests at `9ae53d7d`; one fault of the spec |
| `sweeps/` | The repeated presses at further sizes, phones on their side among them, gaps to 3 seconds, pinches of 1.5 and 3 times, and with reduced motion; `summary.txt` says what the failures were |
| `f7/` | F-7: `before/` and `after/`. `trace-*` is the timeline that shows the cause, `*-still-*` its counter-check; `window-*` the second review's probe, unedited, at normal speed and slowed four and six times |
| `review-probe/` | The second review's own probe of repeated presses, keys and aimed presses, unedited, at `71b0edff`; `summary.txt` |
| `controls/` | Each negative control's one change (`*.diff`) and the tests that failed for it (`*.txt`), 18 of them against `13cc3732` and four against `71b0edff`; `table.md` |
| `stored/` | What the browser stores after each act, main and here, and the two compared |
| `regression/` | The repository's suites, `pnpm test` and the type check. `r091` ran at `9ae53d7d`; `r091b` (`13cc3732`) and `r091c` (`71b0edff`) are what opens a question, a panel or an editor, again; `r10` is A2UI 1.0 at `13cc3732`; `coverage.txt` counts every test once. `typecheck-71b0edff` and `unit-composer-71b0edff` are the final commit's |
| `isolation/` | The three builds and their guards; each artifact against main's, by module |
| `pictures/` | Before, asked and acted, each labelled with its build and commit |
| `production/` | Read-only production readings (GET only), before the work and after the push |
| `baseline/` | Every checksum manifest verified from a clean extract, at the start and at the end |
| `skills/` | The practices read, and their revisions |
| `tools/` | The probes and the scripts that built, ran and summed. The paths are this session's. A probe is copied to `e2e/` to run |
