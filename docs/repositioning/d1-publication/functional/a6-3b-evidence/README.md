# A6.3b evidence

The evidence for [../A6.3b.md](../A6.3b.md): persistence, recovery and the Save and Restore experience. Every file is
listed in [SHA256SUMS](SHA256SUMS) (`sha256sum -c SHA256SUMS` from this directory). Paths inside the outputs are this
container's (the repository at `/home/user/dspack-studio`, a scratch directory under `/tmp`); nothing in them is needed
to read the results. Every value in every test is synthetic. The Cloudflare account id is never printed.

| Directory | What it holds |
|---|---|
| [identity/](identity/) | At the start (A6.3b.md section 1): the baseline identities and preservation, the checksum manifests from a clean extract of `b534210`, production and the authority's absence, read-only. At the documentation-complete head `087c4b7` (section 20): `identities.sh` and `production.py`, their outputs, and every manifest from a clean extract (`*-at-final-head.txt`); the first output of `identities.sh`, whose comparison was wrong, is kept |
| [tools/](tools/) | `checksums.sh`, which verifies every manifest under `docs/` from a clean `git archive` extract of a commit |
| [failing-first/](failing-first/) | The five new unit files against the source before the code they test, in the order run; the Dismiss focus defect in the browser; the main browser spec against `main`'s experimental artifact (all 10 fail at the Save dialog) |
| [passing/](passing/) | The A6.3b unit files at the head (218 of 218, vitest JSON and text); the A6.3b browser specs at both A2UI versions with the rewritten A6a spec (52 of 52, with the JSON report and its annotations); a measurement of the page's width at 320 px |
| [negative-controls/](negative-controls/) | `run-unit-nc.py`, seven unit controls, and `run-browser-nc.sh`, two controls in a rebuilt artifact. Each reverts one protection and restores the file, checked by SHA-256; one output per control, the diffs and a summary. `browser/first-attempt-build-failed/` is an invalid first attempt, kept (A6.3b.md section 13) |
| [isolation/](isolation/) | `at-final-head.txt` reconfirms the scan and the default comparison at `087c4b7`. `build-both.sh` builds the default, experimental and local-only artifacts at `main` (`e2ecfde`) and at the head; `compare-artifacts.py` (A6.2's, copied unchanged) compares them; `explain-chunks.py` accounts for each differing experimental and local-only chunk; `scan-a6-3b-markers.mjs` looks for A6.3b's 16 words, its control first |
| [cross-artifact/](cross-artifact/) | R20, R23 and N25 against the built default artifact and `main`'s experimental artifact: the spec, its configuration and its output, 3 of 3. Local only, never in CI |
| [regression/](regression/) | The experimental suite at both A2UI versions (1,047 passed, 5 skipped); the first run of the affected existing specs (22 failures, each from a renamed control or a new dialog) and the revised runs; smoke and product 131; agent mode 90; local-only 69; against the real agent 10; the repository's `pnpm test` and `pnpm -r typecheck`; A6.2's and A6.3a's units, with the first run's isolation failure (A6.3b.md section 11.3); the Playwright wrappers used |
| [ci/](ci/) | Exact-head CI (A6.3b.md section 19): run 50326313562 at `087c4b7` and run 50326109859 at `61bffc9`, their metadata, jobs and check runs (the Cloudflare account id written `<account>`), the four job logs as GitHub served them, `summary.txt`, and production after CI, read-only |
