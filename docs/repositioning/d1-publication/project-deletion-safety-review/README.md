# Independent acceptance review: Project Deletion Safety (IS-RL-10)

Pull request #201 of `aestheticfunction/dspack-studio`, draft, at its exact head
`172449ac09c37bb02b3c64610c5e4c8658924b73`, against `main` at `b7c2a666817ffbbd9dca0f8e25c46aba9a3b1990`.

**Verdict: TARGETED REVISIONS REQUIRED.** Two, both narrow: [REVIEW.md](REVIEW.md), sections 1 and 14.

This directory is the review and everything it rests on. It was written on a separate branch from `main` and adds
this directory only. It changes no file of the pull request, and it is not part of the pull request.

## What is here

| | |
|---|---|
| [REVIEW.md](REVIEW.md) | The review: the verdict, what was checked for each of the nine points, the findings, the two revisions, what stays deferred |
| [LIMITATIONS.md](LIMITATIONS.md) | What the review did not establish, and the reviewer's own errors |
| `probes/` | Every script that produced a result: the seven probes and their library, the static server, the runners, the summarising scripts, the Playwright configuration, and the spec as first committed (`zz-ff-07f516b.spec.ts`, the candidate's file at `07f516b`, unedited) |
| `outputs/` | What the scripts wrote: one directory per subject, each with a summary; the raw observations as JSON lines |
| `SHA256SUMS` | The SHA-256 of every other file in this directory |

`outputs/`, by subject:

| Directory | Subject | REVIEW.md |
|---|---|---|
| `identity/` | The commits, the scope of the change, every evidence manifest verified at the head and at `main`, the pull request's state | 2, 9.5, 10.1 |
| `repeat/` | Probe 1: Remove pressed again at one place | 3 |
| `reflow/` | Probe 5: windows whose scrollbars take room | 3.3 |
| `pinch/` | Probe 2: the page pinched larger; the head, the fifth form, `main`, and control m1 | 4 |
| `under-bar/` | Probe 7: six presses with Remove just below the application bar; what is stored afterwards | 5.2 |
| `after-keep/` | Probe 6: the pinch probe with the state after every tap; the head and control m4 | 5.3 |
| `deliberate/` | Probe 3: deliberate use, cancelling, the focus, the keyboard, axe; what a removal leaves at the head and at `main` | 6, 7 |
| `twice/` | Probe 4: "Remove it" pressed again and again; the head and `main` | 8 |
| `candidate-spec/` | The candidate's spec at the head, at `main` and at the fifth form | 9.1 |
| `controls/`, `controls-spec/` | The 14 control builds (their diffs and build logs) and the spec against each | 9.2, 9.3 |
| `candidate-evidence/` | The candidate's evidence summed again | 3.4, 9.2 |
| `regression/` | The default artifact's suites at the head | 9.4 |
| `isolation/` | The three artifacts built from `main` and from the head, compared; the guards | 10 |
| `ci/` | Both attempts of the exact-head run: the run and job records and the totals from the logs | 11 |
| `production/` | Two read-only readings of production | 12 |

`outputs/ci/` holds the three job logs as downloaded from GitHub (named `.log.txt`, since the repository ignores
`*.log`; the bytes are GitHub's), and the run and job records reduced to what the
review reads (`ci-records.json`; people's and runners' details are left out). The SHA-256 of the two `test` logs are
the ones the pull request's description prints.

## Verifying the directory

```
cd docs/repositioning/d1-publication/project-deletion-safety-review
sha256sum -c SHA256SUMS
```

Every line should say OK. `SHA256SUMS` lists every file here but itself.

## Browser

The probes and the spec were run with **Chromium 159.0.8154.112**, the headless shell this session's environment
provides (`/opt/pw-browsers/chromium_headless_shell`), driven by the repository's Playwright 1.61.1. The build that
Playwright 1.61.1 pins is not installed there. `RV_CHROMIUM` names another binary. Touch, taps and the pinch are that
browser's emulation, through the DevTools protocol. See LIMITATIONS.md, section 1.

## Running a probe again

Build an artifact (`probes/build-all.sh` shows the commands), serve it on loopback, and point a probe at it. Every
probe refuses any address but `http://127.0.0.1:<port>`, seeds its own disposable projects into a fresh browser
profile, and removes nothing anywhere else.

```
node probes/rv-serve.mjs <artifact directory> 4901 &
RV_BASE=http://127.0.0.1:4901 RV_LABEL=head RV_OBS=/tmp/obs.jsonl node probes/rv-under-bar.mjs
python3 probes/summarise-under-bar.py /tmp/obs.jsonl
```

The probes import `@playwright/test` and `@axe-core/playwright` from the repository's `node_modules`, so run them from a
checkout with dependencies installed, or copy them beside one. The header of each says what its arguments are.

## What this review did and did not do

- It built the artifacts itself, from `main`, from the head and from the fifth form of the correction, and 14
  control builds, in a second worktree.
- Everything destructive was done to disposable projects in those local artifacts.
- Production was read by GET requests only. Nothing was pressed there and the production smoke was not run against
  it.
- It implemented no correction, pushed nothing to the pull request's branch, posted nothing on the pull request, and
  merged, deployed and activated nothing.
- It records no account value.
