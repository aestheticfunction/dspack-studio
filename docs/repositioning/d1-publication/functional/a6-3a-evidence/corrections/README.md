# A6.3a targeted corrections: evidence

What this directory holds, for [A6.3a.md](../../A6.3a.md), section 18 ([A6-DECISIONS.md](../../A6-DECISIONS.md),
section 12). Everything here was produced in this round, from this branch; the review's own probes and outputs are in
[../../../a6-3a-review/](../../../a6-3a-review/), preserved unedited and not copied. Every value is synthetic; no
credential, header, request body or personal detail is recorded. `SHA256SUMS` lists every file here but itself.

| Directory | What |
|---|---|
| [identity/](identity/) | The owner's identities resolved; the review directory's preservation (tree equal to `7b080a2`'s, 69 tracked files, 68 of 68 checksums from a clean extract); the architecture record, its evidence and the 37 earlier review directories unchanged. Checked again on the committed record (`920951e`) from a clean extract: `identities-at-final-head.txt`, `checksums-at-final-head.txt` (every manifest in `docs/`), `production-at-final-head.txt` |
| [failing-first/](failing-first/) | Against the reviewed candidate's source (`c12c789`): the unit run when the tests were written (`unit-a6-3a-corrections.txt`, 25 of 35 fail; `unit-head.txt` the commit it ran on), the fault-injection pair (`unit-fault-injection-at-candidate.txt`, 2 of 2 fail), the final unit files (`units-final-at-candidate.json`: corrections 27 of 38 fail, `promotion.test.ts` 1 of 7 at its added assertion, the original A6.3a suite 98 of 98 pass), the local-only connected run (`local-a6-3a.txt`, 5 of 10 fail; `local-observations.jsonl`, what left the page), the experimental page run (`experimental-a6-3a-corrections.txt`, 14 of 14 fail) and F-3's rerun with the event order (`experimental-f3-rerun.txt`) |
| [passing/](passing/) | At the corrected head (`457407c`): the A6.3a unit files (`a6-3a-units.json`, 143 of 143: corrections 38, the original suite 98, `promotion.test.ts` 7), A6.2's portability tests (`a6-2-portability.json`, 272 of 272), and the lines of the corrections spec (14 of 14), the connected Send spec (10 of 10) and the original A6.3a spec (18 of 18) taken from the full suites in `regression/` |
| [connected/](connected/) | The connected-enforcement record (`summary.txt`): each case's outgoing writes (method, path, the `id@version` the body carried), the notice shown, and whether the runner holds the definition afterwards, at the candidate (`observations-candidate.jsonl`) and corrected (`observations-corrected.jsonl`, from the full local-only run at `457407c`) |
| [negative-controls/](negative-controls/) | The scripts (`corrections-controls.py`, `corrections-controls-combined.py`, `browser-controls.py`); `unit/` (NC1 to NC12 restated, C1 to C20, M8, and NC11+C8 combined; one JSON report each and `summary.txt`); `browser/` (B1 to B6, one rebuild each) |
| [probes/](probes/) | R-1: the probe of New composition and Convert a screen in a stale tab, and its output. Run once, copied next to the workspace's tests and removed; not part of the suite |
| [regression/](regression/) | At `457407c`: the repository's `pnpm test` (`repo-test.txt`, every package, Composer 2,019 and composer-core 1,104 among them) and `pnpm typecheck`; the browser suites run locally: experimental (978 passed, 5 skipped), local-only (69), smoke and product (131), against the real local agent (10). Colour codes stripped |
| [isolation/](isolation/) | Head (`457407c`) and `main` (`fbe5a5e`) built in the same directory: the default artifact compared, the 123 markers, the corrections' markers and the first round's in every artifact, the experimental and local-only separation checks |
| [ci/](ci/) | Run 50153672029 at `457407c`: the run, its jobs and check runs as JSON, the `test` and `protocol-p0` job logs (colour codes stripped; secrets masked by GitHub), `summary.txt` of what was read, and production checked afterwards, read-only |

## Not here

- The review's probes were not re-run as acceptance; this round's tests reproduce the findings independently.
- The local browser is the container's Chromium through a wrapper that sets only its path (as in A6.2 and the first
  round); CI installs its own.
