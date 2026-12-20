# L-2 — targeted independent acceptance review of the corrections

The targeted independent acceptance review of the corrections to L-2 (in-flight reference authorization and
resolution), draft pull request #197 of `aestheticfunction/dspack-studio`, at the exact head
`d702f800fd24c0fb5f10a6f4bd5680b2a0931e27`. It follows the first review, [../l-2-review/](../l-2-review/) (`04505a9`,
of the head `e588bf1`), which returned TARGETED REVISIONS REQUIRED.

**Verdict: ACCEPT.** L13's coverage of N1's refusal branch is restored at both A2UI versions with nothing weakened;
the record is corrected by addition; G1, R6 and R7 pin the three decisions at both design systems and both A2UI
versions, each failing under its mutant. The production implementation is unchanged. The coverage is equivalent to
what A5 accepted, and stronger in how L13 finds its hold, which in my judgement is sufficient to accept the documented
qualification to AC-8; that acceptance is the owner's. The review is [REVIEW.md](REVIEW.md); what it did not
establish, and my own errors, are in [LIMITATIONS.md](LIMITATIONS.md).

Two reliability observations are recorded for pre-Pilot reliability and accessibility assessment, **RO-1** (the
inspector failure) and **RO-2** (V6d's keyboard-focus test, "Ask again keeps keyboard focus while it asks, and says
so"). Neither has an established cause, and neither is a condition of the verdict. The reliability checkpoint's six
items are kept separately and unchanged (REVIEW.md, section 6).

This directory is published on the branch `claude/keen-albattani-yjsl5i`, after the first review's commit. This commit
adds only this directory. The pull request and its branch were not changed: nothing was pushed to it, commented,
merged, deployed or activated, no correction was implemented, and no other increment was begun
(`outputs/identity/pr-state.txt`).

## Contents

| Path | What it is |
|---|---|
| `REVIEW.md` | The review and its verdict |
| `LIMITATIONS.md` | The limits of this review, and its own errors |
| `SHA256SUMS` | SHA-256 of every other file here, relative to this directory (`sha256sum -c SHA256SUMS`) |
| `probes/browser-l13.sh` | The restored L13 and the unchanged L14, with the first review's RV-N1 and A5's spec as accepted, against six artifacts: the revision's, the base's, and each N1 guard removed at head and at base |
| `probes/zz-review-attribution.spec.ts`, `attribution-summary.py` | The revision's lifecycle spec with its init script also keeping each call's stack, and L13's helper writing out what it saw; the summary of that |
| `probes/mutation-unit-r2.py` | 32 one-change mutants of `discovery.ts` (the first review's 29, and V-19, V-21, V-22) against the revised unit file and the first review's unit probe |
| `probes/build-revision.sh`, `artifact-compare.py` | The default, experimental and local-only artifacts built at `d702f80`, and their comparison with the first review's builds of `e588bf1` |
| `probes/ci-extract.py` | What CI's test-job log says: the commit checked out, every total, the reporter's marks counted |
| `probes/revision-evidence-spot-checks.py` | The revision's own evidence checked against the files it summarizes and against this review's runs |
| `probes/zz-review-race.test.ts` | The interleaving of an older unit test that failed once in this review's `pnpm test`, repeated (REVIEW.md, 6.4) |
| `probes/zz-review-v6d.spec.ts`, `v6d-timing-summary.py` | V6d's test with the button's changes timed by an observer (RO-2), and the summary |
| `probes/production-read-only.py` | The read-only production read-out |
| `outputs/identity/` | The pull request's state at the start and the end; blobs and scope per commit; what the two test diffs removed and kept |
| `outputs/controls/` | The browser controls of L13 and L14, with the failing assertions in full |
| `outputs/browser/` | The attribution diagnostic; the whole lifecycle and L-2 specs at the revision; L13 repeated 30 times |
| `outputs/unit/` | The revised unit file at the head and at `59ccf00`'s `discovery.ts`; ten repeats |
| `outputs/mutation/` | The mutation run against the revised file, and its comparison with the first review's run |
| `outputs/regression/` | `pnpm test` twice and `pnpm -r typecheck`, with the one unit failure and its repetition; the complete experimental suite at the revision |
| `outputs/ci/` | Run 50561990795: identifiers, jobs and steps, the commit checked out and its tree, totals, every run for the branch |
| `outputs/artifacts/` | The artifacts of the revision compared with the reviewed head's; the build logs |
| `outputs/preservation/` | Every checksum manifest verified from a clean extract of `d702f80`; what changed since `e588bf1` and what did not; spot checks of the revision's evidence |
| `outputs/production/` | The read-only production read-out at the start and at the end |
| `outputs/ro/` | RO-2: the busy state's duration, the test run alone |

Used from the first review, unchanged, at [../l-2-review/probes/](../l-2-review/probes/): `zz-review.playwright.config.ts`
(the wrapper configuration), `zz-review-n1.spec.ts` (RV-N1), `zz-review-l2.test.ts` (the unit probe),
`build-mutants.py` (the four N1 control artifacts), `page-summary.py` and `verify-manifests.py`.

## Reproducing

From a checkout of `d702f80` with dependencies installed and the artifacts built (`probes/build-revision.sh`).

- **Browser controls:** build the N1 controls with the first review's `build-mutants.py`, copy each artifact to
  `apps/composer/out-<label>` (a plain lowercase name) and the revision's experimental artifact to
  `apps/composer/out-rev`; copy the first review's `zz-review-n1.spec.ts` into `e2e/`, `59ccf00`'s
  `e2e/composer-a5-lifecycle.spec.ts` to `e2e/zz-review-a5-lifecycle-original.spec.ts`, and the wrapper configuration
  to the repository root; then `probes/browser-l13.sh <worktree> <out dir> <json dir> <first review's probes dir>`.
- **Attribution diagnostic:** copy `probes/zz-review-attribution.spec.ts` into `e2e/`, then
  `REVIEW_OUT_DIR=out-rev REVIEW_EXTRA=zz-review-attribution.spec.ts REVIEW_OBS=<prefix> npx playwright test -c zz-review.playwright.config.ts zz-review-attribution -g L13 --trace off`.
- **Unit mutants:** `probes/mutation-unit-r2.py <worktree with the first review's unit probe and base copy in place> <out dir>`.
- **The unit race and V6d's timing:** copy `probes/zz-review-race.test.ts` into
  `apps/composer/experimental/workspace/` and run it with vitest; copy `probes/zz-review-v6d.spec.ts` into `e2e/` and
  run it as the attribution diagnostic is run, with `REVIEW_OBS=<file>` and `--repeat-each 20`.
- **Checksums:** `sha256sum -c SHA256SUMS` from this directory.

Mutations change files only in a scratch worktree and restore them. Paths inside the outputs are this review's
container's. Every value in every probe is synthetic. No Cloudflare account value is recorded.
