# The S2a reviewer's probes: provenance, and what was reproduced

These files are evidence from the independent review of S2a ([REVIEW.md](REVIEW.md)). It reviewed the exact head `d3003fbe52fbec494b95dead1aae817904723999` ([aestheticfunction/dspack-studio#159](https://github.com/aestheticfunction/dspack-studio/pull/159)). The probes are not part of any test suite and none runs in CI. Each was written to run from `packages/composer-core/src/compositions/`.

| File | What it probes | Tests |
|---|---|---|
| `diff.probe.test.ts` | A differential run: the same 250 seeded random sequences of host operations, recording every answer, log entry and commitment. The reviewer ran it in a base tree (`b547831`, before S2a) and a head tree, and compared the outputs | 1 |
| `zz-pure.probe.test.ts` | Purity and N8. It covers judging from records read back as plain JSON, with inputs frozen and the clock, randomness and network removed; what an accepted judgment shares with the caller's records; pins never issued by `recheck`; unvalidated record shapes; and what a refusal and an acceptance carry | 5 |

## How the files were recovered

The reviewer's files lived only in the review session's scratch container. They were rebuilt from that session's own transcript, which is still accessible. The S2a review began at 2026-12-01 23:27:43 UTC. Of its commands, three touch these probes:

| Time | Command | Effect on the probes |
|---|---|---|
| 23:32:49 | Writes `diff.probe.test.ts` whole (a heredoc), copies it into both trees as `zz-diff.probe.test.ts`, and runs it in each | Creates `diff.probe.test.ts`. Never edited afterwards |
| 23:34:10 | Writes `zz-pure.probe.test.ts` whole (a heredoc) and runs it | Creates `zz-pure.probe.test.ts`. One of its five tests failed on its own expectation (`valuesAreNew`) |
| 23:34:29 | One string replacement, guarded by the reviewer's assertion that the text occurs exactly once. It corrects that expectation to "the accepted values are a new object with five keys, not the event's context", and reruns: 5 of 5 | Edits `zz-pure.probe.test.ts` |

The same 23:34:29 command also made two temporary copies of S2a's own tests as they were at `eccac6b` (`zz-prefix-acceptance.probe.test.ts` and `zz-prefix-journeys.probe.test.ts`). It ran the four first-run survivors against them, then deleted them. They are S2a's tests, not the reviewer's, so they are not kept here.

The rebuild takes each heredoc exactly and applies the one replacement under the reviewer's own assertion. Nothing was added, removed or corrected beyond what the transcript records.

| File | SHA-256 |
|---|---|
| `diff.probe.test.ts` | `f8a75dbc8949bcc5ac730d81f39775e092c1f1ecd605b070bbbd2d5ba9d96a70` |
| `zz-pure.probe.test.ts` | `134a0e5cd0f06f4641477f35b494e1b265cbf8bbab7a5ec5596c5072c5361992` |

[probe-results.txt](probe-results.txt) holds the outputs of the review's evidence commands, in order, as the transcript recorded them, with only ANSI colour codes removed. It also records the review's other checks against the base tree: the head's 70-case table run against `b547831`; the golden left untouched, and failing when one character changes; the journeys against the base tree's task modules; the split modules' lines found verbatim; four further mutations; the deploy build; and CI.

## Verification of the recovery

Rerun on 2026-12-02. Output: [rerun-results.txt](rerun-results.txt).

- **`diff.probe.test.ts`** was run in a fresh worktree at `b547831`, installed offline from the lockfile, and at `main` `57bd911` (the S2a merge, whose tree is identical to `d3003fb`). The outputs, compared with the reviewer's own script with pipeline timings removed, are identical:
  - 250 sequences, 7,217 answers, 7,285 log entries and 101 commitments;
  - all fourteen refusal codes;
  - the normalised digest `133b8314c6f2a073`, the same digest the review recorded.
- **`zz-pure.probe.test.ts`**, at `57bd911`: 5 of 5 pass. Its printed findings match the review's corrected run:
  - the accepted action is the caller's own object;
  - empty pin records, a missing `withdrawn` flag and one pin absent on all sides are judged favourably;
  - the refusal fields seen are `allowed`, `code`, `current`, `expected`, `issues`, `key` and `reason`.

## Reproduced and reported evidence

The review states for each item whether the reviewer reproduced it or relied on what was reported. That distinction is kept here, with what was rerun for this record.

| Evidence | Reviewer | Rerun for this record |
|---|---|---|
| The 70 host cases, run against the base tree | Reproduced | Not rerun separately. The differential covers the same host |
| The 24 journeys, run against the base tree's task modules | Reproduced | Not rerun |
| The differential, 250 sequences | Reproduced | **Reproduced: identical digest** |
| Purity and N8 probe | Reproduced | **Reproduced: 5 of 5** |
| composer-core suite, 850 tests | Reproduced | Not rerun for this record |
| Experimental workspace suite, 441 tests | Reproduced | Not rerun for this record |
| Deploy build, 30 files clean of 76 markers | Reproduced | **Reproduced at `57bd911`** |
| The four first-run survivors: each passes the test as first written and fails the corrected test | Reproduced | Not rerun |
| Four further mutations: three caught, one equivalent | Reproduced | Not rerun |
| CI run 46764210977 on the exact head | Read from CI | Read from CI |
| The other 48 recorded mutations | **Reported, not rerun** | Not rerun |
| Authority suite, typecheck, chunk comparison with production | **Reported or CI, not rerun** | The chunk comparison was repeated after the merge (s2a/README.md, section 10) |
| Full Composer suite | **Partly:** 838 passed; two `app/` files did not load in the reviewer's worktree because a generated demo file was missing | Not rerun. CI runs the generation step |

The 48 mutations and the authority suite stand on this project's own record and on CI, not on independent reproduction.
