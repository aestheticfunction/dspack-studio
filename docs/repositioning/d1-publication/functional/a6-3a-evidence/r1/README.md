# A6.3a supplemental correction (R-1): evidence

What this directory holds, for [A6.3a.md](../../A6.3a.md), section 19 ([A6-DECISIONS.md](../../A6-DECISIONS.md),
section 13). Everything here was produced in this round, from this branch. The earlier evidence
([../](../) and [../corrections/](../corrections/)) and the independent review are unchanged; this directory has its
own manifest so that none of theirs changes. Every value is synthetic; no credential, header, request body or personal
detail is recorded. `SHA256SUMS` lists every file here but itself.

| Directory | What |
|---|---|
| [identity/](identity/) | The reviewed identities resolved at the start (`identities.txt`): the reviewed head `a3acba2`, `main`, the review, the checkpoint and the earlier heads; pull request 195 open and draft; the review's directory, both A6.3a evidence directories, the architecture record and its evidence, and `A6.3a.md` unchanged from `a3acba2`. Checked again on the committed record, from a clean extract: `identities-at-final-head.txt`, `checksums-at-final-head.txt` (every manifest in `docs/`), `production-at-final-head.txt` |
| [failing-first/](failing-first/) | Against `a3acba2`'s three source files (`authoring.ts`, `new-composition.ts`, `conversion.ts`; `head.txt` and `browser-r1-convert-head.txt` record what each run was built from): the R-1 unit suite (`unit-r1-at-candidate.txt` and `.json`, 12 of 35 fail), the await test (`unit-r1-await-at-candidate.txt`, 4 of 4 fail), the R-1 spec when it had New composition and F-4 only (`browser-r1-at-candidate.txt`, 4 of 16 fail) and with Convert a screen added (`browser-r1-with-convert-at-candidate.txt`, 8 of 24 fail) |
| [passing/](passing/) | At the corrected head: the A6.3a unit files with both writers' suites (`a6-3a-and-writers-units.json`, 286 of 286), the R-1 spec (`browser-r1.txt`, 24 of 24; `browser-r1-before-convert-tests.txt`, 16 of 16, before the Convert tests were added) |
| [negative-controls/](negative-controls/) | The scripts (`r1-controls.py`, which reads the corrections' definitions unchanged from `../corrections/negative-controls/corrections-controls.py`, and `r1-browser-controls.py`); `unit/` (40 controls: NC1 to NC12, C1 to C20, M8, NC11+C8 and R-1's R1, R2, R3, R4a, R4b, R5, one JSON report each and `summary.txt`); `unit-first-run/` (R-1's first run, with the original R4 that was not caught, and why: `NOTE.txt`); `browser/` (BR1 to BR3, one rebuild each) |
| [regression/](regression/) | At the corrected head: the repository's `pnpm test` (`repo-test.txt`), `pnpm typecheck`, A6.2's portability tests (`a6-2-portability.json`, 272 of 272), and the browser suites run locally: experimental (`experimental-full.txt`, 1,002 passed, 5 skipped), local-only (`browser-local.txt`, 69), smoke and product (`browser-smoke.txt`, 131), against the real local agent (`browser-agent-experimental.txt`, 10); and `legitimate-workflows.txt`, the results of every spec that makes a composition or converts a screen. Colour codes stripped |
| [isolation/](isolation/) | The corrected head, the reviewed head (`a3acba2`) and `main` (`fbe5a5e`) built in the same directory (`build-head-reviewed-main.sh`, `builds.txt`): the default artifact compared with both, the 123 markers, the experimental and local-only artifacts compared with the reviewed head's, R-1's marker (`scan-r1-markers.mjs`) and the earlier rounds' markers in every artifact |
| [ci/](ci/) | Run 50192325528 at `5575b61` (the last commit that changes code or tests): the run, its jobs and check runs as JSON, the `test` and `protocol-p0` job logs (colour codes stripped; secrets masked by GitHub), `summary.txt` of what was read, and production checked afterwards, read-only (`production-after-r1.txt`) |

## Not here

- Convert's page test cannot hold a real second tab at the moment Build's flow prepares; the other tab's write is made
  in the page (section 19.10, decision 4). New composition's page test uses a real second tab and the real Discard.
- The local browser is the container's Chromium through a wrapper that sets only its path (as in the earlier rounds);
  CI installs its own.
