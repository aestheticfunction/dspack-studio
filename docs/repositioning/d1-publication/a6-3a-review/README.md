# A6.3a: independent acceptance review (promotion-record safety)

**Verdict: TARGETED REVISIONS REQUIRED.** Start with [REVIEW.md](REVIEW.md).

Reviewed: draft pull request 195 of `aestheticfunction/dspack-studio`, candidate
`c12c789a02474a1e30b0803867c7ad157539a92b`, against the architecture checkpoint
`64587c753c14517580e3478bdc2bdd8a2da043a1` and `main` at `fbe5a5ec873183c512ba8c423c8b03e8059b4cda`.

This review changed nothing in the candidate, its branch or the pull request; it implemented no correction, merged
nothing, deployed nothing and did not begin A6.3b. It lives on its own branch, based on `main`, and adds only this
directory.

## What is here

| | |
|---|---|
| [REVIEW.md](REVIEW.md) | The review, by the brief's sections 1 to 14; findings F-1 to F-6; one bounded correction; the verdict |
| [ENFORCEMENT-INVENTORY.md](ENFORCEMENT-INVENTORY.md) | Every consumer of the promotion gate and every writer of the record, with what was run against each |
| [DISCREPANCIES.md](DISCREPANCIES.md) | Differences from the records and the brief; the inherited 27-of-28 manifest; this review's own corrected errors |
| [LIMITATIONS.md](LIMITATIONS.md) | What was not verified; the candidate's limitations recorded without a correction |
| [identity/](identity/) | Identities at the start and before the verdict; preservation of earlier records; all 35 checksum manifests verified from a clean extract |
| [probes/](probes/) | The review's own probes, as run (sources), and the scripts that verify, summarize and mutate |
| [probes/output/](probes/output/) | What each probe recorded (`.jsonl`) and the test results (`.results.txt`), at the candidate and, where the probe applies, at the checkpoint; the two browser seeds the probes used |
| [failing-first/](failing-first/) | The implementer's final unit and browser tests against the checkpoint's unchanged source |
| [passing/](passing/) | The same at the candidate, and the wider regression run |
| [negative-controls/](negative-controls/) | The independent mutation campaign, and the inspection of the implementer's twelve controls |
| [scope/](scope/) | Changed paths, unchanged trees, default-artifact comparison, isolation checks, production (read-only) |
| [ci/](ci/) | Metadata and extracted summaries of the two exact-head CI runs, from their logs |
| [skills/revisions.md](skills/revisions.md) | The skill packs read as text, their revisions and what each contributed |
| `SHA256SUMS` | Checksums of every other file in this directory, relative to it |

## The probes

All drive the product's real modules; none uses the architecture's disposable prototype.

| Probe | What | Runs with |
|---|---|---|
| `zz-review-harness.ts` | A device made through the real authoring writers; a store whose reads and writes can be hooked | (imported) |
| `zz-review-a-states.test.ts` | The nine record states against the real approval, both systems, both A2UI versions | vitest, in `apps/composer` |
| `zz-review-b-writers.test.ts` | Promote and discard against the real storage: unreadable records, failed writes, other tabs, the double read (B7), the stale tab (B8) | vitest |
| `zz-review-c-enforcement.test.ts` | Every consumer over each unknown state, recovery, and changes at chosen boundaries (D1 to D8) | vitest |
| `zz-review-e-sample-nostorage.test.ts` | The packaged Sample and origin (E1 to E7); sessions without storage (F1 to F5). Candidate only | vitest |
| `zz-review-k-fixture.test.ts`, `zz-review-k-connected.spec.ts` | Connected Send in the local-only artifact against the real local runner, recording every outgoing write (K1 to K7) | vitest (seed), Playwright |
| `zz-review-u-fixture.test.ts`, `zz-review-u-page.spec.ts` | What the page says and does (U1 to U5), and asynchronous and storage cases in the page (V1 to V4). Candidate only | vitest (seed), Playwright |
| `mutation-campaign.py` | Sixteen single-change mutants, each restored and verified | python |
| `verify-manifests.py`, `summarize.py`, `compare-artifacts.py`, `ci-extract.sh` | Checksum verification from a clean extract; result summaries; artifact comparison; CI log extraction | python, sh |

To rerun a unit probe: copy `zz-review-harness.ts` and the probe into
`apps/composer/experimental/workspace/` of a worktree at the commit under test and run
`npx vitest run experimental/workspace/<probe>` in `apps/composer` (set `REVIEW_OUT` to a file to keep the records).
The browser probes go in `e2e/` and run with the two wrapper configurations here, which extend the repository's own
experimental and local-only Playwright configurations and set only this container's browser, the output locations and,
optionally, which specs run (`<scratch>` stands for the review's scratch directory). The probes named `zz-review-*`
were never committed to the candidate or to any product path.

**Expected failures.** At the candidate, probe B fails 10 tests (B7 and B8), probe K fails 3 (K3 twice, K4) and probe
U/V fails 4 (U4 and V4 at each A2UI version). These are the reproductions of F-1 (B8 S1 and S2), L-4 (B8 S3), L-3 (B7, the
unavailable case), F-2, F-4 and F-5. Those of F-1, F-2, F-4 and F-5 are meant to pass once the correction is made; B7
and B8 S3 are recorded limitations and will keep failing.

## Evidence classes

Every statement in the review is marked as executed by this review, read from CI logs, read from source, or assumed.
Chromium only; no real Safari, iOS or screen reader was exercised.
