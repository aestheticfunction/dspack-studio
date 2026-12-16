# A6.2 portable file contract: evidence

Supporting evidence for [../A6.2-ARCHITECTURE.md](../A6.2-ARCHITECTURE.md). Research only. Nothing here is production
code, nothing in `apps/` or `packages/` was changed, no test was added, and every fixture is synthetic. The original
architecture record and its evidence ([../a6-architecture-evidence/](../a6-architecture-evidence/)) are unchanged.
Checksums: [SHA256SUMS](SHA256SUMS) (every file in this folder except itself; verify from this folder with
`sha256sum -c SHA256SUMS`).

## Identity

| File | What it is |
|---|---|
| [identity/identities.sh](identity/identities.sh) | The baseline identities, read-only: `main`, the accepted A6.1 head, the closure commits, the final review, the architecture checkpoint, the unchanged architecture record and evidence, the toolchain, the runtime, the locks, main CI |
| [identity/identities.txt](identity/identities.txt) | Its output on this branch at `f2472f5`, before this record's commit |
| [identity/preserved.sh](identity/preserved.sh) | The A6.1 closure carry-forward and every preserved review, from a clean extract |
| [identity/preserved-reviews.txt](identity/preserved-reviews.txt) | Its output: 35 review folders, 25 checksum files, every entry OK; the final A6.1 review 56 files, 55 of 55 |
| [identity/production.txt](identity/production.txt) | The production deployment and version (a read-only query) |
| [identity/final-head.txt](identity/final-head.txt) | Both scripts run again on the committed head (added by the commit that follows the record's) |

## The prototype

[prototype/contract.mts](prototype/contract.mts) is a **research prototype** of the proposal: the serialization and
the two hashes, the history rule, a saver over an injected reader, the section and item validators, and the stage-zero
planner. It imports nothing from the repository. It exists so that the fixtures, the vectors and the probe's tables
were produced by code following the proposed rules and not written by hand. It is **not** the A6.2 implementation, it
was not reviewed, and it is not wired to anything. Its `self-check` stop code is declared and not implemented.

## Probes

Each probe imports the repository's real modules by absolute path, uses stores in memory, and writes nothing to the
repository.

| Probe | Question | Output |
|---|---|---|
| [probes/q1-serialization.probe.mts](probes/q1-serialization.probe.mts) | A6.2-D2: what changes the portable hash, a canonical alternative and the runtime hash; hashing before or after parsing; `status` removed and put back; the fixed point through a formatted file; the test vectors | [q1-serialization.output.txt](probes/q1-serialization.output.txt) |
| [probes/q2-contract.probe.test.mts](probes/q2-contract.probe.test.mts) | Eight parts. **A** the round trip for both packaged systems through the real validators, loader and shared parser. **B** integrity coverage (D1). **C** the promotion gate as it is today. **D** design-system identity with the real pre-F2 and post-F2 shadcn/ui (D3). **E** the disposition matrix (D4). **F** saving what the build cannot open, duplicates, conflicts, unreadable records, and what the saver reads (D5). **G** release history (D6). **H** no storage, database or network use by the planner | [q2-contract.output.txt](probes/q2-contract.output.txt) |

To run them again, from a copy **outside** the repository (so the test runner writes no cache into it):

```sh
REPO=/path/to/dspack-studio; E="$REPO"/docs/repositioning/d1-publication/functional/a6-2-architecture-evidence
RUN=$(mktemp -d); cp -r "$E"/probes "$E"/prototype "$RUN"/; mkdir "$RUN"/out "$RUN"/vectors "$RUN"/f2old
git -C "$REPO" show 92eac91^:apps/composer/shadcn-v3-project/shadcn-ui.dspack.json   > "$RUN"/f2old/shadcn-ui.dspack.json
git -C "$REPO" show 92eac91^:apps/composer/shadcn-v3-project/shadcn-v3.profile.json  > "$RUN"/f2old/shadcn-v3.profile.json
git -C "$REPO" show 92eac91^:apps/composer/experimental/blocks/shadcn-v3.blocks.json > "$RUN"/f2old/shadcn-v3.blocks.json
# probe 1 (tsx): prints its table and writes the vectors
(cd "$REPO"/packages/composer-core && REPO="$REPO" OUT="$RUN"/vectors ./node_modules/.bin/tsx "$RUN"/probes/q1-serialization.probe.mts)
# probe 2 (the Composer app's own vitest): writes q2.output.txt and the fixtures under $RUN/out
(cd "$REPO"/apps/composer && REPO="$REPO" F2OLD="$RUN"/f2old OUT="$RUN"/out ./node_modules/.bin/vitest run --root "$RUN" --config "$RUN"/probes/vitest.config.mts q2)
# the independent verifier
python3 -I "$E"/vectors/verify.py "$RUN"/vectors/portable-hash-vectors.json "$RUN"/out/fixtures/astryx.composerproject.json "$RUN"/out/fixtures/shadcn.composerproject.json
```

The outputs here were produced that way from these sources at `f2472f5` (code identical to `main`, `b0815a4`) after
`pnpm install --frozen-lockfile`, under Node. `92eac91` is F2's commit; its parent holds the pre-F2 shadcn/ui.

## Vectors

| File | What it is |
|---|---|
| [vectors/portable-hash-vectors.json](vectors/portable-hash-vectors.json) | Fifteen value vectors (input text, expected serialization, expected hash), one definition vector and one item vector, written by probe 1 |
| [vectors/verify.py](vectors/verify.py) | A second implementation of `sha256:json-stringify/1`, written in Python from the record's section 5.3 and sharing no code with the prototype. It reproduces 17 of 17 vectors and every hash in both complete fixtures (10 and 6) |

## Fixtures

All synthetic, each written by the prototype saver from records stored through the repository's real validators.

| File | What it is |
|---|---|
| [fixtures/astryx.composerproject.json](fixtures/astryx.composerproject.json) | A complete project file on Astryx: a twelve-step journey and four compositions |
| [fixtures/shadcn.composerproject.json](fixtures/shadcn.composerproject.json) | A complete project file on shadcn/ui as packaged in this build: a twelve-step journey and two compositions |
| [fixtures/astryx.compositions-section.json](fixtures/astryx.compositions-section.json), [fixtures/shadcn.compositions-section.json](fixtures/shadcn.compositions-section.json) | The two sections alone, for reading |
| [fixtures/shadcn-pre-f2.compositions-section.json](fixtures/shadcn-pre-f2.compositions-section.json) | The section of a copy as the pre-F2 build would have saved it (base `992b51b8…`). Its vocabulary is the pre-F2 contract and profile above, not repeated here |
| [fixtures/empty-bound.compositions-section.json](fixtures/empty-bound.compositions-section.json) | A bound project with no composition |

These are research fixtures. The committed fixtures an implementation owes (record section 10) would be written by the
reviewed implementation, and compared with these.

## Skills

[skills/revisions.md](skills/revisions.md): the packs read as text, their revisions and files, and what each
contributed.

## What is not here

No screenshots: nothing was built or run in a browser, so quota, several tabs and a real `localStorage` are untested.
No test results: no production test was added or changed. The probes are exploratory research, not acceptance
evidence.
