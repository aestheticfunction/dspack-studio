# A6 architecture reconciliation: evidence

Supporting evidence for [../A6-ARCHITECTURE.md](../A6-ARCHITECTURE.md). Research only: nothing here is production
code, nothing in `apps/` or `packages/` was changed, and every probe ran with synthetic fixtures against in-memory
stores. Checksums: [SHA256SUMS](SHA256SUMS) (every file in this folder except itself; verify from this folder with
`sha256sum -c SHA256SUMS`).

## Identity

| File | What it is |
|---|---|
| [identity/identities.sh](identity/identities.sh) | The baseline identities, read-only: `main`, the accepted A6a head, the closure commits, the final review, the toolchain, the runtime, the locks, main CI |
| [identity/identities.txt](identity/identities.txt) | Its output on this branch, before the architecture commit |
| [identity/preserved.sh](identity/preserved.sh) | The A6a closure carry-forward and every preserved review, from a clean extract of the candidate |
| [identity/preserved-reviews.txt](identity/preserved-reviews.txt) | Its output: 33 review folders, 23 checksum files, every entry OK; the final A6a review 87 files, 86 of 86 |
| [identity/production.txt](identity/production.txt) | The production deployment and version (a read-only query) |
| [identity/final-head.txt](identity/final-head.txt) | Both scripts run again on the committed architecture head (added by the commit that follows the record's) |

## Probes

Each probe imports the repository's real modules by absolute path and writes nothing to the repository.

| Probe | Question | Output |
|---|---|---|
| [probes/p1-hash.probe.mts](probes/p1-hash.probe.mts) | What changes `compositionSha256` and `interactionSha256`; what the parser normalizes, defaults and refuses; whether `status` removed and restored reproduces the hash | [p1-hash.output.txt](probes/p1-hash.output.txt) |
| [probes/p2-storage.probe.test.mts](probes/p2-storage.probe.test.mts) | Stored-record behaviour: an unknown field, another envelope version, a wrong status, an unknown record kind, the composability gate, the project registry, a failed registry write, the released A6a reader on candidate shapes | [p2-storage.output.txt](probes/p2-storage.output.txt) |
| [probes/p3-eligibility.probe.test.mts](probes/p3-eligibility.probe.test.mts) | A finalized definition with no approval here, at both A2UI versions; what `origin` decides; the Sample's twin in a project | [p3-eligibility.output.txt](probes/p3-eligibility.output.txt) |
| [probes/p4-drafts.probe.test.mts](probes/p4-drafts.probe.test.mts) | Stored definitions this build's rules refuse: what load reports and what the next ordinary write does to storage | [p4-drafts.output.txt](probes/p4-drafts.output.txt) |
| [probes/p5-release.probe.test.mts](probes/p5-release.probe.test.mts) | The real F2 shadcn/ui difference: both base digests, and one definition loaded and checked under each release | [p5-release.output.txt](probes/p5-release.output.txt) |

To run them again, from a copy **outside** the repository (so the test runner writes no cache into it):

```sh
REPO=/path/to/dspack-studio; RUN=$(mktemp -d); cp "$REPO"/docs/repositioning/d1-publication/functional/a6-architecture-evidence/probes/*.mts "$RUN"/
# probe 1 (tsx)
(cd "$REPO"/packages/composer-core && REPO="$REPO" ./node_modules/.bin/tsx "$RUN"/p1-hash.probe.mts)
# probes 2 to 5 (the Composer app's own vitest)
mkdir "$RUN"/f2old
git -C "$REPO" show 92eac91^:apps/composer/shadcn-v3-project/shadcn-ui.dspack.json   > "$RUN"/f2old/shadcn-ui.dspack.json
git -C "$REPO" show 92eac91^:apps/composer/shadcn-v3-project/shadcn-v3.profile.json  > "$RUN"/f2old/shadcn-v3.profile.json
git -C "$REPO" show 92eac91^:apps/composer/experimental/blocks/shadcn-v3.blocks.json > "$RUN"/f2old/shadcn-v3.blocks.json
(cd "$REPO"/apps/composer && REPO="$REPO" F2OLD="$RUN"/f2old ./node_modules/.bin/vitest run --root "$RUN" --config "$RUN"/vitest.config.mts)
```

The outputs here were produced that way from these sources at `6c67cad` after `pnpm install --frozen-lockfile`. In
the outputs the run directory reads `<probes>`, and timings are omitted.

## Inventory, release, skills

| File | What it is |
|---|---|
| [inventory/status-readers.md](inventory/status-readers.md) | Every reader of a definition's `status` literal and of `versions.approved`, classified by what it means, with the wording sites, the gate sites and every origin ternary. Compiled by a delegated reader from the code at `6c67cad`; nothing executed |
| [release/f2-digests.txt](release/f2-digests.txt) | The shadcn/ui base and profile digests before and after F2's commit `92eac91`, and how to extract the earlier files |
| [skills/revisions.md](skills/revisions.md) | The skill packs read as text, their revisions and files, and what each contributed |

## What is not here

No screenshots: nothing was built or run in a browser. No test results: no production test was added or changed. The
probes are exploratory research, not acceptance evidence; section 12 of the record lists the failing-first tests an
implementation would owe.
