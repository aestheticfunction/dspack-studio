# Limitations of this review

What this review did not do, could not do, or took from someone else's evidence.

## Not exercised

| # | What | Standing |
|---|---|---|
| L-1 | **Safari and Firefox.** The vectors, the 50 hash cases and the four committed sections were reproduced in Node 22, in Python (an independent serializer) and in Chromium 158 (headless). No WebKit or Gecko engine was run | **Unverified.** The form depends on ECMAScript's `JSON.parse`, `JSON.stringify` and key ordering, which are specified, but agreement in those engines is an assumption until exercised |
| L-2 | **The browser suites, locally.** The web, smoke and product, agent-mode, experimental (946), local-only (59) and real-local-agent (10) suites were not rerun. Their totals were read from the job logs of the exact-head run | CI evidence only |
| L-3 | **Hosted-AI-off.** The `production-hosted-ai-off` job was **skipped** in both runs | Not passed, not failed; no evidence either way from this pull request |
| L-4 | **What production serves.** The Cloudflare API was read for the current deployment and version. The served pages were not fetched | The deployment identity is verified; the served content is the candidate's own closure evidence for A6.1 |
| L-5 | **The disclosed earlier harness attempt** (179 tests skipped by `beforeAll` failures) | Not inspectable: no artifact of it exists. Not evidence |
| L-6 | **Real browser storage.** The planned records were stored and read back through the real storage writers and validators over an in-memory store. No `localStorage` quota, no IndexedDB, no concurrent tab | By design: these are A6.3's checkpoints 1 to 6 |
| L-7 | **A mutation score.** 31 mutations were chosen over the ten named areas; no exhaustive or tool-generated mutation run was made | As the brief directs |
| L-8 | **Windows or macOS builds.** All builds were on Linux, in one directory per comparison | — |

## Read, not executed

| # | What |
|---|---|
| L-9 | A6-ARCHITECTURE.md was read in the sections that bear on A6.2 (4, 7, 8.1, 11.2, 12.2), not in full; its alternatives and trade-offs (section 6) were not reread, since A6.2-ARCHITECTURE.md supersedes them for this increment. A6.2-ARCHITECTURE.md, A6.2.md and A6-DECISIONS.md section 8 were read in full |
| L-10 | A6.1.md was read for its closure section (17, chiefly 17.9, what is carried into A6.2 and A6.3) and A6a.md for its compatibility readings (4, 12, 12.1); PORTABILITY.md sections 2 and 3 and SAVE-AND-RESTORE.md sections 3 and 4. ROADMAP.md was read for section 7.34 and the retained items of 7.33 |
| L-11 | The three skill packs were read as text. None was run (see `skills/revisions.md`) |

## Bounds of what the probes show

| # | What |
|---|---|
| L-12 | The parser-normalization enumeration (probe 3a) covers the normalizations found by reading the schema (defaults, the three trimmed fields, strict-object member order, the free-form record's `__proto__`) and 35 hand-made cases. It is an enumeration from the schema as it stands at the candidate, not a proof over every possible input. The general boundary rule in SF-1 would cover cases an enumeration could miss; that is one reason it is the one recommended |
| L-13 | The saver-written corpus that is proved a fixed point is 16 Astryx and 15 shadcn/ui stored definitions assembled for this review (17 A3 conversions of real examples, 6 promoted blocks, 6 packaged compositions, 2 with A4-authored data), and the committed fixtures. Unopenable definitions and authored fields named `status`, `approval` and `value` were exercised through the saver and planner in probes 4 and 2. Other definitions were not tried |
| L-14 | Side-effect instrumentation is by traps on globals and wrapped modules under the test runner. It detects use, not possession of a reference, and it runs in Node, not in a browser page. The 20 negative controls show what it does detect |
| L-15 | Artifact isolation by marker strings cannot see a module with no distinctive literal. `history.ts` is such a module; it is covered by the import graph and by the byte comparison of the default artifact, not by a marker |
| L-16 | The account identifier of the production deployment is deliberately not recorded in this evidence |
