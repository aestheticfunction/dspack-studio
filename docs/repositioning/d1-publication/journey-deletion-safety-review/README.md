# Independent acceptance review: Production Journey Deletion Safety (PJS-1)

Pull request #202 of `aestheticfunction/dspack-studio`, draft, at its exact head
`82f94527aee3e33c93b717945f9f7325594f479e`, against `main` at `2cbb1718e8a2eaead6282da9544ed6231d932cda`.

**Verdict: ACCEPT.** No material defect within PJS-1 was found. Six findings go to the owner for disposition, none a
required revision; the two to read first are O-1 (on a pinched page, Tab does not always bring "Delete it" wholly
into view) and O-2 (the one uncaught negative control is reachable, and the record says it is not).
[REVIEW.md](REVIEW.md), sections 1, 4 and 5.

PJS-1 concerns the legacy Preview view that the default, experimental and local-only builds share. Nothing here
speaks for Pilot A's candidate interface. Every picture carries its build variant and commit in a caption.

This directory is the review and everything it rests on. It was written on a separate branch from `main` and adds
this directory only. It changes no file of the pull request, and it is not part of the pull request.

## What is here

| | |
|---|---|
| [REVIEW.md](REVIEW.md) | The review: the verdict, the identities verified, what was checked for each of the eight priorities, the findings, the recommended owner decisions, what stays deferred |
| [LIMITATIONS.md](LIMITATIONS.md) | What the review did not establish, what publishing it does, and the reviewer's own errors |
| `probes/` | Every script that produced a result: the library (`pj-lib.mjs`), the server (`pj-serve.mjs`), the probes (`pj-baseline`, `pj-repeat`, `pj-deliberate`, `pj-cancel`, `pj-states`, `pj-scroll`, `pj-pinch`, `pj-after-focus`), the review's own agent tests (`specs/pj-refused.spec.ts`), the wrapper that runs the candidate's spec against a served artifact (`zz-review.playwright.config.ts`, `pj-spec.sh`), the scripts that built the artifacts and the control variants (`build3.sh`, `pj-variants.sh`), and the scripts for manifests, artifacts, production and the summaries |
| `outputs/` | What the scripts wrote: one directory per subject, each with a summary; the raw observations as JSON lines; pictures |
| `SHA256SUMS` | The SHA-256 of every other file in this directory |

`outputs/`, by subject:

| Directory | Subject | REVIEW.md |
|---|---|---|
| `identity/` | The scope of the change; every evidence manifest verified from a clean extract of the candidate | 2 |
| `ci/` | The exact-head run: the run and job records, the `test` job's log, the totals at the head and at main | 2, 3.8 |
| `production/` | Two read-only readings of production | 2, 3.8 |
| `artifacts/` | The three artifacts built from main and from the candidate, compared file by file; built in one directory, and what differs | 3.8 |
| `baseline/` | Probe 1: one activation of "delete" at main, three builds; the same at the candidate | 3.1 |
| `repeat/` | Probe 2: pressed again at the place of "delete", three builds, reduced motion | 3.2 |
| `keep/` | Probe 2, aimed at "Keep it" after the first press | 3.2, 3.6 |
| `pinch/` | Probe 7: the page pinched larger; where the words say "Delete it" is; one Tab; the page drawn to it. `summary.txt` is the authority for the figures | 3.2, 3.4, O-1 |
| `deliberate/` | Probe 3: deliberate deletion, what is stored against main's, presses that follow | 3.3 |
| `cancel/` | Probe 4: the question's names and words, the ways of cancelling, focus, sizes | 3.4 |
| `states/` | Probe 5: the editor, a rename, another journey, a surface, keyboard repetition | 3.5 |
| `refused/` | The candidate's test for PJS-AC9, and the review's five tests of refused and slow saves against the real local agent | 3.5, O-4 |
| `after-focus/` | Probe 10: where the focus is after "Delete it" is pressed again | O-3 |
| `scroll/` | Probe 6: deliberate scrolling with the question open | 3.6 |
| `controls/` | The control variants built here (their diffs and build logs); the probes against the first correction's source (`at-8289b1a-*`) and against the uncaught control (`d7-comes-back-states.*`) | 3.6, 3.7, O-2 |
| `candidate-spec/` | The candidate's own spec against the candidate, main and four controls | 3.1, 3.7 |

`outputs/ci/job-test.log.txt` is the job's log as downloaded from GitHub (named `.log.txt`, since the repository
ignores `*.log`). The run and job records are reduced to what the review reads.

The builds are named in the outputs as `<variant>@<commit>`: `default@main-2cbb171`,
`experimental@candidate-82f9452`, and so on; a control is `default@candidate-82f9452+<what was changed>`.

## Verifying the directory

```
cd docs/repositioning/d1-publication/journey-deletion-safety-review
sha256sum -c SHA256SUMS
```

Every line should say OK. `SHA256SUMS` lists every file here but itself.

## Browser

**Chromium 159.0.8154.112**, the build this session's environment provides, driven by the repository's Playwright
1.61.1: the headless shell for the probes, the full browser for the spec runs. The build that Playwright 1.61.1
pins is not installed there. Touch, taps, the pinch, a finger drawn over the page and the wheel are that browser's
emulation, through the DevTools protocol. See LIMITATIONS.md.

## Running a probe again

Build an artifact (`probes/build3.sh` and `probes/pj-variants.sh` show the commands), serve it on loopback, and
point a probe at it. Every probe refuses any address but `http://127.0.0.1:<port>`, seeds its own disposable
journeys into a fresh browser profile, and deletes nothing anywhere else.

```
node probes/pj-serve.mjs <artifact directory> 4902 &
RV_BASE=http://127.0.0.1:4902 RV_LABEL=default@candidate-82f9452 RV_OBS=/tmp/obs.jsonl node probes/pj-repeat.mjs
python3 probes/summarise-repeat.py /tmp/obs.jsonl
```

The probes import `@playwright/test` from a checkout with dependencies installed; `RV_REQUIRE` names its
`package.json`. The header of each probe says what its arguments are.

## What this review did and did not do

- It built the three artifacts from main and from the candidate itself, and five variants of the candidate's
  default build: four of the candidate's own controls and the first correction's source.
- Everything destructive was done to disposable journeys in those local artifacts.
- Production was read by GET requests only. Nothing was pressed there.
- It implemented no correction, pushed nothing to the pull request's branch, posted nothing on the pull request,
  and merged, deployed and activated nothing.
- It records no account value.
