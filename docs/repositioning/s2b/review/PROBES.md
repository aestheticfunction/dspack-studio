# The S2b reviewer's probes: provenance, and what was reproduced

These files are evidence from the independent review of S2b ([REVIEW.md](REVIEW.md)), which reviewed the exact head `0d32422b241bb09531cbb8ff6eae0d8cdbe2049d` ([aestheticfunction/dspack-studio#160](https://github.com/aestheticfunction/dspack-studio/pull/160)). They are not part of any test suite, no CI runs them, and the remediation does not edit them. Each `p*.probe.test.ts` was written to run from `apps/authority/probes/` of that head, with the PR's own test helpers.

| File | What it probes | Runtime |
|---|---|---|
| `p1-settle.probe.test.ts` | B1: a refused settlement and the adapter fence | Worker runtime |
| `p2-confirm.probe.test.ts` | B2: what a confirmation screen binds, for the hotel and the estimate | Worker runtime |
| `p3-core.probe.test.ts` | Settlement in a revocation gap; a refused scope's audit; the alarm with injected faults (B3); stored-byte checks | Node core |
| `p4-capacity.probe.test.ts` | The capacity limits at their boundaries; database uniqueness | Node core |
| `p5-recovery.probe.test.ts` | Dispatch with no request after the acceptance, after a hard kill | Worker runtime |
| `p6-gap.probe.test.ts` | The interval between the commit and the alarm (a mutant that schedules late, killed in between) | Worker runtime |
| `p7-matrix.probe.test.ts` | Session and surface authority, operation uniqueness, privacy, AG-UI | Worker runtime |
| `p8-retry.probe.test.ts` | An autonomous retry with no request to the project (and the post-run re-arm mutant, M9) | Worker runtime |
| `p9-epoch.probe.test.ts` | A newer toolchain epoch, and a pending transition | Node core |
| `p10-attempt.probe.test.ts` | Attempt 2 after a proven no-effect failure, and two of the PR's own commit mutations | Node core |
| `msgdiff.probe.test.ts` | A message differential between the pre-S2b host and the S2b host | composer-core |
| `b2-mutations.py` | Ten mutation controls (M1 to M10) of the reviewer's own, run against the PR's S2b suite | Python driver |

## How the files were recovered

The reviewer's files lived only in the review session's scratch worktree. They were rebuilt from that session's transcript, which is still accessible. The S2b review began at 2026-12-02 11:13:09 UTC with its request and ended at 11:37:55 with the report.

- Each file is the exact body of the heredoc (`cat > file <<'EOF'`) that created it. None was written twice.
- Three later commands changed probe files, and each was applied as originally written, in order:
  1. 11:33:27, a `sed -i` on `p7-matrix.probe.test.ts`: the AG-UI event schemas are read as `(require("@ag-ui/core") as any).EventSchemas`.
  2. 11:33:51, a second `sed -i` on the same file: from `@ag-ui/core/schemas`, the package's schema entry.
  3. 11:35:00, a string replacement on `p9-epoch.probe.test.ts`, under the reviewer's own assertion that the old text is present: a new session at the new epoch is opened instead of submitting on an old surface.
- Four other commands changed `src/` files temporarily, as mutation controls, and restored them (`p6`, `p8`, `p10` and `b2-mutations.py`). They are evidence of the controls, not edits to the probes.

Nothing else was added, removed or corrected.

| File | SHA-256 |
|---|---|
| `b2-mutations.py` | `1932d518c3b71b1cec1f096a66caa998629500bbde62df2cc14aa2a51d086918` |
| `msgdiff.probe.test.ts` | `c20913b4d0df6a85174811e7e6d188735c3d1e873c5d03f458e06325e96a5a01` |
| `p1-settle.probe.test.ts` | `81a8408424359263b1e5858739070c4a201a08aac365b1a296e9249e385d8030` |
| `p10-attempt.probe.test.ts` | `74147b278c1002715f03a8d949d53c7f37bc2f37ddb60dbf1e103bd501faa3cf` |
| `p2-confirm.probe.test.ts` | `d68256da67d012dc2ad0e6ca659da61b37f702db8389c2343680b58d79e0e3bc` |
| `p3-core.probe.test.ts` | `5b3d0573a2eda73e0470c420f676af4236e0dc912c40709c578e695f2354cd5d` |
| `p4-capacity.probe.test.ts` | `858e72f0070b8219fb6a686e9ce3ffda47d5fcbe30e244050c78985231a5b054` |
| `p5-recovery.probe.test.ts` | `e10e2d65e40331b5ae544bfe4caf00cffb091397232cfc522fae76a2cedffdb6` |
| `p6-gap.probe.test.ts` | `5cebbfb34999c30b54464bb42948fa41fce6fe418696f2e0ba0a1ed51c10141e` |
| `p7-matrix.probe.test.ts` | `df61a17d12fbe5545b08541502b86c3776fdc3a877446b7f3bc81d72f8421e4d` |
| `p8-retry.probe.test.ts` | `d1d6aa431bd4b3a29a68379c1d785b185272fa4d5c53c67a48992d1281cc75af` |
| `p9-epoch.probe.test.ts` | `38a9bdb367157aee2f4746ba6ce93b559609d1c25d34953aef1c199f9813269d` |

[probe-results.txt](probe-results.txt) holds the outputs of the review's evidence commands, in order, as the transcript recorded them, with only ANSI colour codes removed.

## The reviewer's ten mutation controls

Each changed one line of the reviewed source, ran the PR's S2b suite (61 tests), and restored the file.

| # | Control | Result at `0d32422` |
|---|---|---|
| M1 | Settlement ignores `expectedStatus` | Killed |
| M2 | No alarm scheduled in the acceptance's own turn | Survived |
| M3 | The hotel confirmation need not name the held intent's hotel | Survived |
| M4 | No limit on open commitments | Survived |
| M5 | No limit on open sessions per credential | Survived |
| M6 | A stale attempt's answer is recorded | Survived |
| M7 | A session of an older toolchain epoch stays live | Survived |
| M8 | An expired session stays live | Killed |
| M9 | The alarm does not re-arm after its run | Survived |
| M10 | A surface of an older toolchain epoch is accepted | Survived |

Their disposition after the remediation is in [../README.md](../README.md), section 13.

## Reproduced and reported evidence

As the review states (its section 11):

| Evidence | Reviewer |
|---|---|
| Sections 2 to 10 of the review, with the probes above | Reproduced |
| The PR's authority suite (25 files, 242 tests), messages (87) and completeness option tests (4) | Reproduced |
| The default artifact check: 30 files clean of 76 markers | Reproduced |
| The ten mutation controls | Reproduced (2 killed, 8 survived) |
| The startup figures | **Reported**: methodology read, no material flaw seen |
| 37 of the PR's 39 mutations | **Reported**, not rerun (two were rerun in `p10`) |

## Rerun at the reviewed head

Before any remediation, the ten runtime probes were run again, unchanged, in a separate worktree at `0d32422`, with the
PR's own dependencies. Each passed: each asserts the review's finding as recorded, so a pass reproduces it.

| Probe | Tests | Reproduced |
|---|---|---|
| `p1-settle` | 7 of 7 | The control succeeds; the viewer is refused before the adapter is touched; each of the five refused requests left a `fenced` row and the commitment ended `failed:adapter` with no actor |
| `p2-confirm` | 7 of 7 | "Budget Inn", one night, Reykjavik, $1 accepted for an intent held at Casa do Rio, 426; `h-102` chosen, `h-101` held and booked, completeness `completed`; the estimate's other title, client, total and unchecked project accepted with `configured:false` |
| `p3-core` | 11 of 11 | Revocation during the fence: `forbidden`, then `failed:adapter:fenced` with no actor; the refused scope wrote no audit row; an injected `SQLITE_FULL` stops the alarm with no next alarm; a row that always throws blocks the queue; an invalid setting re-arms for now on each run |
| `p4-capacity` | 7 of 7 | The table in section 8, including two at once for the last place |
| `p5-recovery` | 4 of 4 | Effect at the adapter after a hard kill (2.3 s) and a graceful restart (2.7 s) with nothing sent to the project; under an invalid setting, 47 CPU ticks in 3 s against 0 idle |
| `p6-gap` | 1 of 1 | At the reviewed source (no late-scheduling mutant applied), the effect arrives during the silence |
| `p7-matrix` | 5 of 5 | Uniqueness across protocols, credentials, versions, rotation and restart; the authority matrix; AG-UI |
| `p8-retry` | 1 of 1 | The retry at about 4 s with nothing sent to the project |
| `p9-epoch` | 2 of 2 | A newer epoch and a pending transition |
| `p10-attempt` | 1 of 1 | Attempt 2 after a proven no-effect failure |

`msgdiff.probe.test.ts` and `b2-mutations.py` were not run again here; their results above are the reviewer's.

These probes stay as they are. The remediation's own tests are separate files under `apps/authority/test/`; each review
finding they answer is named in the S2b record, section 13.

## At the remediated head

The same probes, unchanged, and adapted copies of the three that B2 stops at setup: [../remediation/README.md](../remediation/README.md), section 9. Outputs and diffs: [../remediation/probes-after/](../remediation/probes-after/).
