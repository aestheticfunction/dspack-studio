# Probes used in the targeted review of S1

None of these is part of the candidate. Each was copied into a scratch worktree, run there, and removed again. The
candidate's branch, its pull request and the implementation session's checkout were never written to.

## Worktree and builds

One detached worktree in a scratch folder, at `88f686e` (the revised candidate). Built there: `out`,
`out-experimental`, `out-local`. A clean copy of each was kept beside the worktree and compared by digest after every
step that moved an artifact.

The previous candidate, `3195e62`, was not rebuilt. Its three artifacts are the clean builds kept from the original
review (`a6a-review/`), whose digests are recorded there and re-checked in `isolation/isolation.txt`.

The repository pins Playwright 1.61.1, which looks for Chromium build 1228; the container carries build 1243. A
scratch folder of symlinks named for build 1228 pointed at the installed browser, and `PLAYWRIGHT_BROWSERS_PATH` named
that folder. Nothing in the repository was changed for this.

## Reused from the original review, unchanged

| File (in `a6a-review/probes/`) | Copied to | Run with | Records |
|---|---|---|---|
| `lib.ts` | `e2e/zz-a6a-review-lib.ts` | (shared by every browser probe; holds the reviewer's own storage snapshot and the on-screen measurement) | |
| `s1-repro.spec.ts` | `e2e/zz-a6a-review-s1.spec.ts` | project `rv-s1` | `results/probes/<build>/s1-<build>-<width>.json`, `screenshots/` |

## Written for this review

| File | Copied to | Run with | Records |
|---|---|---|---|
| `s1-accept-default.spec.ts` | `e2e/zz-a6a-s1-default.spec.ts` | project `s1-default` | `results/probes/<build>/s1-accept-default-*.json` |
| `s1-accept-experimental.spec.ts` | `e2e/zz-a6a-s1-experimental.spec.ts` | project `s1-experimental` | `results/probes/<build>/s1-accept-experimental-*.json` |
| `s1-keyboard-repeat.spec.ts` | `e2e/zz-a6a-s1-keyboard.spec.ts` | project `s1-keyboard`, with and without `A6A_LISTEN=1` | `results/probes/<build>/s1-keyboard-repeat-*.json` |
| `s1-keyboard-diagnose.spec.ts` | `e2e/zz-a6a-s1-kd.spec.ts` | project `s1-keyboard-diagnose` (revised build only) | `results/probes/revised/s1-keyboard-diagnose-revised.json` |
| `review.config.ts` | `zz-a6a-s1-review.config.ts` at the worktree root | `pnpm exec playwright test --config zz-a6a-s1-review.config.ts --project=<name> --trace off` | |

Environment: `A6A_BUILD` is `revised` (serves `out` and `out-experimental` on ports 4333 and 4335) or `previous`
(serves the copies of `3195e62`'s artifacts on 4343 and 4345); `A6A_OUT` is where records and screenshots go. The
config serves built artifacts with the repository's own `e2e/serve-composer.mjs`.

The probes observe and record. They assert only what they need in order to continue (that Build opened). The verdict
is read from the records, so the same probe runs on both builds and shows the difference between them.

### What `s1-accept-default.spec.ts` does

At 320 × 640, 390 × 844 and 1440 × 900, each case in a fresh browser context sized from the start:

1. The same populated file three times under one name. After the second: wait 1.5 s, scroll down in Build, visit
   Surfaces, Flows and Build again. Storage is compared before and after each import.
2. Two different populated files under one project name.
3. An ordinary file alone, and an ordinary file after a populated one.
4. Opening another project after a populated import.
5. An ordinary file whose project name contains the disclosure's sentence, first and after a populated import.
6. A refused import, then a cancelled one, then another populated import.
7. Two populated imports by keyboard.
8. A reload after a populated import, then an ordinary import; what is in `sessionStorage`; whether any stored key or
   value names the event.

**How visibility is measured.** `look()` in `lib.ts` reads the notice's bounding box and the share of it inside the
viewport (`ratio`: 1 is wholly on screen, 0 wholly off). It is not a DOM-presence check.

**How scrolling is attributed.** Before the page loads, `Element.prototype.scrollIntoView` is wrapped to count calls
and to record, for each call, whether the element holds the notice, what the notice said then, whether Build was open
and where the page was. A call on any other element is counted separately. This shows which import caused a scroll
and that nothing else did.

`results/probes/summarize.py` prints a record compactly; its output for each default record is beside it as
`summary-default-<build>-<width>.txt`. In those summaries `[P4]` marks a notice whose text contains the disclosure's
sentence, which in case 5 is an ordinary notice with that sentence in the project's name.

### What `s1-accept-experimental.spec.ts` does

At 320 × 640 and 390 × 844: a populated file twice under one name, the first warning element marked so that a
replacement can be told from the same element; then Dismiss by keyboard and a third import. At 1440 × 900: the same
two imports in a workspace that already holds a Sample draft, an Astryx project with a composition, an earlier import
and IndexedDB records, with every other stored record compared byte for byte.

### The keyboard probes

Written after one run of case 7 waited five minutes for a file chooser. `REVIEW.md` section 12 gives the account:
the probe registered its chooser listener in the same instant as it pressed the key, and Playwright intercepts a
chooser only once a listener is registered. With a listener registered when the page is created, as the candidate's
own keyboard test does, 96 of 96 presses opened the chooser.

## The candidate's own tests

Run unmodified, with the repository's own configs, by a script that first removed every probe above from the
worktree:

- **Failing first.** The spec files at `c1285e9` are byte-identical to `88f686e`'s, and the production code at
  `c1285e9` is byte-identical to `3195e62`'s (`isolation/scope.txt`). So the revised candidate's specs were run
  against `3195e62`'s clean artifacts, put in place of the revised ones and then restored (digests checked).
- **At the revised candidate.** Portability units, Composer units, typecheck (Composer and every package), the
  default and experimental A6a specs, the whole smoke and product suite, and the experimental specs that import or
  export projects.

Logs are in `results/logs/`, with terminal colour codes removed and scratch paths replaced by `<scratch>`.

## Scripts

- `identity/check.sh`, `identity/preserved.sh`: read-only identity and preserved-review checks.
- `isolation/scope.sh`: what changed between `3195e62` and `88f686e`, by path.
- `isolation/isolation.sh`: the default-artifact comparison, the marker scan with its negative controls, what each
  artifact carries, and the experimental and local-only checks. It takes the scratch folder as `SP`, moves an
  artifact aside for the negative controls and restores it, checking digests.
- `isolation/small-files.py`: every differing file of the default artifact other than the application chunk,
  compared token by token.

## Removed afterwards

The probe copies, the scratch config, the copies of `3195e62`'s artifacts and the worktree itself.
