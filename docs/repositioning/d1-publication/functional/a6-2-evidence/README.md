# A6.2 portable file contract: implementation evidence

Supporting evidence for [../A6.2.md](../A6.2.md). The implementation itself is under
`apps/composer/experimental/portability/` (seven modules, eight test files, a test helper and five fixtures). Both
architecture records and their evidence ([../a6-architecture-evidence/](../a6-architecture-evidence/),
[../a6-2-architecture-evidence/](../a6-2-architecture-evidence/)) are unchanged. Checksums: [SHA256SUMS](SHA256SUMS)
(every file in this folder except itself; verify from this folder with `sha256sum -c SHA256SUMS`).

Scratch paths in the outputs (`/tmp/claude-0/…`) are where the commands ran; nothing under them is evidence by itself.

## Identity

| File | What it is |
|---|---|
| [identity/identities.sh](identity/identities.sh) | The baseline identities, read-only: `main`, the accepted A6.1 head, the closure commits, the final review, both architecture checkpoints, the unchanged architecture records and evidence, the protected files against `main`, the paths changed outside `docs/` and the new directory, the toolchain, the runtime, main CI |
| [identity/identities-at-start.txt](identity/identities-at-start.txt) | Its output at `0268b9b`, before any A6.2 commit |
| [identity/preserved-at-start.txt](identity/preserved-at-start.txt) | The preserved reviews at the start: 35 review folders, 25 checksum files, all OK; the final A6.1 review 56 files, 55 of 55 |
| [identity/production.sh](identity/production.sh), [identity/production-at-start.txt](identity/production-at-start.txt) | The production deployment and version, read-only through the Cloudflare API |
| [identity/identities-at-final-head.txt](identity/identities-at-final-head.txt), [identity/preserved-at-final-head.txt](identity/preserved-at-final-head.txt), [identity/production-at-final-head.txt](identity/production-at-final-head.txt) | The same three checks run again on the committed record at `fde1231` (added by the commit that follows it); the preserved-reviews output is identical to the start's apart from its date and candidate (`preserved.sh` is the architecture's, `../a6-2-architecture-evidence/identity/preserved.sh`, unedited) |

## Failing first, then passing

| File | What it is |
|---|---|
| [failing-first/tests-against-stubs.txt](failing-first/tests-against-stubs.txt) | Every test against the declared stubs (`fe24277`): 238 tests, 220 failed, 18 passed, 0 skipped, each with its status and the first line of its failure |
| [passing/tests-after-implementation.txt](passing/tests-after-implementation.txt) | The same against the implementation (`02dbf8f`): 240 of 240 |
| [passing/test-changes-since-failing-first.diff](passing/test-changes-since-failing-first.diff) | Every change to a test file between the two: two characterizations added, the test helper's copy fix, the isolation search reading code only |

## Vectors in a browser, and a second implementation

| File | What it is |
|---|---|
| [browser/vectors-in-chromium.mjs](browser/vectors-in-chromium.mjs) | Transpiles `hash.ts` with the repository's TypeScript and runs it in Chromium through Playwright on a routed `https` origin (WebCrypto needs a secure context): every vector, every fixture hash, the numeric and string edge cases. Run from the repository root with `node <path>`; `CHROMIUM_PATH` overrides the browser |
| [browser/vectors-in-chromium.output.txt](browser/vectors-in-chromium.output.txt) | Chromium 158.0.8127.88: 58 checks, 0 failed; 19 fixture hashes recomputed in the browser |
| [cross-check/independent-python.sh](cross-check/independent-python.sh) | The architecture's unedited Python implementation (`verify.py`) over the 17 vectors, this implementation's four committed sections and the architecture's two complete files |
| [cross-check/independent-python.output.txt](cross-check/independent-python.output.txt) | 17 of 17 vectors; 10 of 10, 6 of 6, 3 of 3 and 0 of 0 section hashes; 10 of 10 and 6 of 6 for the complete files |

Firefox and Safari were not exercised: unverified, an A8 obligation.

## Isolation

| File | What it is |
|---|---|
| [isolation/compare-artifacts.py](isolation/compare-artifacts.py) | Compares one build output of `main` with the candidate's, normalising only named per-build values and reporting each normalisation separately |
| [isolation/default-artifact-comparison.txt](isolation/default-artifact-comparison.txt) | The default artifact: both builds' `check-default-artifact` (30 files clean of 123 markers); 30 files, 27 byte-identical, 3 equal after the build id and render key; the same webpack runtime `webpack-b009adc2ee9eca3e.js` |
| [isolation/experimental-and-local.txt](isolation/experimental-and-local.txt) | The experimental and local-only artifacts against `main`'s, and `check-experimental-deploy` with and without `--local-artifact` |
| [isolation/scan-new-markers.mjs](isolation/scan-new-markers.mjs), [isolation/new-markers.txt](isolation/new-markers.txt) | The new modules' markers in none of the six outputs, after a positive control that finds them in each minified module |

## Regression

| File | What it is |
|---|---|
| [regression/unit-and-typecheck.txt](regression/unit-and-typecheck.txt) | `pnpm test` per package, the A6.2 files inside it, `pnpm -r typecheck`, and two more runs of the A6.2 suite |
| [regression/browser-local.txt](regression/browser-local.txt) | The local browser suites: the first attempt that failed at browser launch (preserved), the wrapper, smoke and product 131 passed, the selected experimental specs 139 passed |
| [ci/summary.txt](ci/summary.txt) | The pull request's exact-head CI, run 49756048822 at `2bb06e5`, read from its logs: steps, unit and browser totals, S3, isolation, performance ratios, protocol P0 and the S3 validators, Workers Builds, and `production-hosted-ai-off` skipped |
| [ci/run-49756048822-test.txt](ci/run-49756048822-test.txt), [ci/run-49756048822-protocol-p0.txt](ci/run-49756048822-protocol-p0.txt) | The two jobs' full logs, as GitHub served them |

## Targeted corrections, SF-1 and SF-2 ([corrections/](corrections/); [../A6.2.md](../A6.2.md), section 18)

| File | What it shows |
|---|---|
| [corrections/review-preserved.sh](corrections/review-preserved.sh), [corrections/review-preserved.txt](corrections/review-preserved.txt) | The independent review copied from `adf2b09` unedited: 70 files, 69 of 69 checksums, tree equal to the review's |
| [corrections/identities-at-start.txt](corrections/identities-at-start.txt), [corrections/preserved-at-start.txt](corrections/preserved-at-start.txt), [corrections/production-at-start.txt](corrections/production-at-start.txt) | The baseline identities (`identity/identities.sh`), every preserved review (36 folders, 26 checksum files, all OK) and production, at `1f03897` |
| [corrections/failing-first.txt](corrections/failing-first.txt) | The SF-1 tests against the unchanged `validate.ts`: 270 tests, 19 failed, 251 passed; per case, what the reviewed candidate planned |
| [corrections/c12-original-characterization.txt](corrections/c12-original-characterization.txt) | C12 as it stood at `22996f4`, verbatim, before it became a refusal test |
| [corrections/implementation.diff](corrections/implementation.diff) | The correction in `validate.ts` |
| [corrections/tests-after-correction.txt](corrections/tests-after-correction.txt), [corrections/test-changes-since-failing-first.diff](corrections/test-changes-since-failing-first.diff) | 272 of 272, three runs; the test changes after the failing-first run (one control added, one existing test restored) |
| [corrections/mutations.txt](corrections/mutations.txt) | Three scratch mutations of the comparison, each caught |
| [corrections/vectors-chromium.txt](corrections/vectors-chromium.txt), [corrections/vectors-python.txt](corrections/vectors-python.txt) | The vectors and fixture hashes again, in Chromium and by the architecture's Python implementation |
| [corrections/regression.txt](corrections/regression.txt), [corrections/artifacts.txt](corrections/artifacts.txt), [corrections/wiring.txt](corrections/wiring.txt) | Typecheck, every unit suite, the local browser suites, the three artifacts against `main`'s, the marker scan, and who imports the modules |
| [corrections/ci-run-49763870881-at-22996f4.txt](corrections/ci-run-49763870881-at-22996f4.txt), [corrections/run-49763870881-test.txt](corrections/run-49763870881-test.txt), [corrections/run-49763870881-protocol-p0.txt](corrections/run-49763870881-protocol-p0.txt) | SF-2(c): the run at the reviewed head `22996f4`, distinct from run 49756048822 at `2bb06e5` |
| [corrections/ci-at-d5ef1ed.txt](corrections/ci-at-d5ef1ed.txt), [corrections/run-49813653026-test.txt](corrections/run-49813653026-test.txt), [corrections/run-49813653026-protocol-p0.txt](corrections/run-49813653026-protocol-p0.txt) | Run 49813653026 at the corrected code `d5ef1ed`, read from its logs |
| [corrections/identities-at-end.txt](corrections/identities-at-end.txt), [corrections/review-preserved-at-end.txt](corrections/review-preserved-at-end.txt), [corrections/preserved-at-end.txt](corrections/preserved-at-end.txt), [corrections/production-at-end.txt](corrections/production-at-end.txt) | The same checks at the end, on the committed record `38a7cb4`; production unchanged |

## Skills

[skills/revisions.md](skills/revisions.md): the gstack, pstack and tstack revisions and files read as text, what each
contributed, and where the owner's instruction governs instead.
