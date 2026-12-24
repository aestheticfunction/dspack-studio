# Second independent acceptance review: Project Deletion Safety (IS-RL-10), targeted revisions

Pull request #201 of `aestheticfunction/dspack-studio`, draft, at its exact head
`536efd1e722ac379391daddfc7440d072928d0a7`, against `main` at `b7c2a666817ffbbd9dca0f8e25c46aba9a3b1990`.

**Verdict: ACCEPT**, with one finding the owner should read first: with a Rename field left open, a later tap near
Remove can still reach Duplicate or Export after a cancel (G-1). [REVIEW.md](REVIEW.md), sections 1 and 6.1.

This follows the review of the same pull request at `172449a`, in
[../project-deletion-safety-review/](../project-deletion-safety-review/), which required two targeted revisions
(PDS-TR-1 and PDS-TR-2). It is limited to those two and to whether what was accepted before still holds.

This directory is the review and everything it rests on. It was written on a separate branch from `main`, on top of
the first review, and adds this directory only. It changes no file of the pull request and none of the first
review, and it is not part of the pull request.

## What is here

| | |
|---|---|
| [REVIEW.md](REVIEW.md) | The review: the verdict, what was checked for each of the seven points, the findings, what stays deferred |
| [LIMITATIONS.md](LIMITATIONS.md) | What the review did not establish, and the reviewer's own errors |
| `probes/` | Every script that produced a result. The first review's probes, **unedited** (`rv-*.mjs`, their runners and summarising scripts: byte for byte the files in `../project-deletion-safety-review/probes/`), and what is new here: `rv2-again.mjs` (probe 8), `rv2-put-back.mjs` (probe 9), `rv2-hover.mjs` (probe 10), `rv2-d1-trace.mjs` (probe 11), `rv2-rename-open.mjs` (probe 12), `rv2-card-heights.mjs` (probe 13), `rv2-lifted-first.mjs` (probe 14), their summarising scripts, the queues that ran them, and the scripts that built the variant artifacts |
| `outputs/` | What the scripts wrote: one directory per subject, each with a summary; the raw observations as JSON lines |
| `SHA256SUMS` | The SHA-256 of every other file in this directory |

`outputs/`, by subject:

| Directory | Subject | REVIEW.md |
|---|---|---|
| `identity/` | The scope of the change since `172449a`, every evidence manifest verified at the head, the pull request's state | 2, 7, 10.3 |
| `under-bar/` | Probe 7 at the head: six presses with Remove just below the application bar; where the page stood after each cancel, the head and `172449a` | 3.1, 4.2 |
| `pinch/`, `after-keep/` | Probes 2 and 6 at the head: the page pinched larger | 3.2 |
| `repeat/` | Probe 1 at the head: Remove pressed again at one place, edge taps included | 3.3, 8 |
| `put-back/` | Probe 9: what a cancel does to the page and to the focus; the head and `172449a`; and the head with scroll anchoring off | 4 |
| `hover/` | Probe 10: what a card does under the pointer, with motion as most people have it and reduced | 5.1 |
| `gap/`, `gap-left/` | Probe 8 in the 8 px above Remove: above its middle at the three builds and both motion settings; above its left end at the head and `172449a` | 5.2 |
| `lifted-first/` | Probe 14: the card lifted at the first tap, at the three builds, both motion settings | 5.2 |
| `other/`, `other2/` | Probe 8 with another card's question, or a Rename field, open at the first press: the first run at the head and `172449a`; the second, targeted run at the head | 6.1 |
| `rename-open/` | Probe 12: a Rename field left open and Remove pressed inside it, at the head, `172449a` and `main`; probe 13: what closing the field does to a card's height | 6.1 |
| `zoom/` | Probe 8 on a page at another size: a CSS zoom and a browser's zoom emulated | 6.2 |
| `nudge/` | Probe 8 with the page moved a few px under the hand between presses | 4.6 |
| `d1-trace/` | Probe 11: the candidate's test D1 step by step on two of its controls, on both sources | 6.3 |
| `deliberate/`, `twice/`, `reflow/` | Probes 3, 4 and 5 at the head: deliberate use and storage; "Remove it" repeated; windows whose scrollbars take room | 8 |
| `candidate-spec/` | The candidate's spec at the head, at `172449a` and at `00bf1b1` | 9.1 |
| `controls/`, `controls-spec/` | The control builds (their diffs and build logs) and the tests against each | 6.3, 9.2 |
| `regression/` | The default artifact's suites at the head | 9.3 |
| `artifacts/`, `isolation/` | The three artifacts built from the head, compared with `main`'s and with `172449a`'s; the guards | 10.2 |
| `ci/` | The exact-head run: the run and job records, the two job logs, the totals | 10.1 |
| `production/` | Two read-only readings of production | 10.4 |

`outputs/ci/` holds the two job logs as downloaded from GitHub (named `.log.txt`, since the repository ignores
`*.log`; the bytes are GitHub's), and the run and job records reduced to what the review reads (`ci-records.json`;
people's and runners' details are left out).

The builds are named in the outputs as they were when run: `revised` is the head, `536efd1`; `172449a` is the head
first reviewed (in the first review's own outputs it is called `head`); `00bf1b1` is the correction as first made in
this round, before project cards stopped lifting.

## Verifying the directory

```
cd docs/repositioning/d1-publication/project-deletion-safety-revisions-review
sha256sum -c SHA256SUMS
```

Every line should say OK. `SHA256SUMS` lists every file here but itself.

## Browser

As in the first review: **Chromium 159.0.8154.112**, the headless shell this session's environment provides
(`/opt/pw-browsers/chromium_headless_shell`), driven by the repository's Playwright 1.61.1. The build that Playwright
1.61.1 pins is not installed there. `RV_CHROMIUM` names another binary. Touch, taps, the pinch, a finger drawn over
the page and the wheel are that browser's emulation, through the DevTools protocol. See LIMITATIONS.md.

## Running a probe again

Build an artifact (`probes/variant-setup.sh`, `variants.sh` and `controls.sh` show the commands), serve it on loopback, and point a probe at it. Every
probe refuses any address but `http://127.0.0.1:<port>`, seeds its own disposable projects into a fresh browser
profile, and removes nothing anywhere else.

```
node probes/rv-serve.mjs <artifact directory> 4901 &
RV_BASE=http://127.0.0.1:4901 RV_LABEL=revised RV_OBS=/tmp/obs.jsonl node probes/rv2-put-back.mjs
python3 probes/summarise-put-back.py revised=/tmp/obs.jsonl
```

The probes import `@playwright/test` from the repository's `node_modules`, so run them from a checkout with
dependencies installed, or copy them beside one. The header of each says what its arguments are.

## What this review did and did not do

- It built the three artifacts from the head itself, and in a second worktree the correction as first made
  (`00bf1b1`) and 15 control builds; and it served `main`'s default artifact, built in the first review, for one
  comparison.
- Everything destructive was done to disposable projects in those local artifacts.
- Production was read by GET requests only. Nothing was pressed there and the production smoke was not run against
  it.
- It implemented no correction, pushed nothing to the pull request's branch, posted nothing on the pull request, and
  merged, deployed and activated nothing.
- It records no account value.
