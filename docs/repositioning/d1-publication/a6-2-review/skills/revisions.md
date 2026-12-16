# Skill packs used as text-only guidance

Three public skill packs were fetched (shallow, at the pinned revisions below) into a scratch directory outside the
repository and **read as text**. Nothing was installed. No script, hook, binary or setup step from any of them was
executed, and none of their text was treated as an instruction to this review: each was read for the questions it
suggests asking, and those questions were then answered by this review's own probes.

| Pack | Source | Revision |
|---|---|---|
| gstack | `github.com/garrytan/gstack` | `00a8d7d38b7b38b0d54641c7dbe82b0bff66e5fd` |
| pstack | `github.com/cursor/plugins` (directory `pstack/`) | `f99500fad55ea7f3fd1e54fc392364c0762321bc` |
| tstack | `github.com/t3dotgg/tstack` | `b4260d887cf22bd26617cdf86847138577d46414` |

The revisions and the file digests are the same ones the candidate's own record names, so the implementer and the
reviewer read the same text.

## Files read (first 16 hexadecimal digits of each file's SHA-256)

| Pack | File | SHA-256 (first 16) |
|---|---|---|
| gstack | `review/gate-integrity.md` | `9813e8e007796492` |
| gstack | `specialists/data-migration.md` | `b6fd9eb229002ea5` |
| gstack | `specialists/testing.md` | `a4aff81071d6b0b3` |
| gstack | `specialists/api-contract.md` | `b18076fbf9b7eaba` |
| gstack | `specialists/security.md` | `8e42b47bc01b1731` |
| gstack | `specialists/testing-reliability.md` | `b2c7bdf0a173b3b8` |
| pstack | `blast-radius` | `4248d03e22365207` |
| pstack | `principle-test-behavior-not-implementation` | `42afc1a2c7176363` |
| pstack | `principle-prove-it-works` | `3d6c482e341974cf` |
| pstack | `principle-boundary-discipline` | `c02c26cca3906bfd` |
| pstack | `tdd` | `eeb868e2dfebee52` |
| tstack | `full-stop` | `47845d55b7fadc34` |
| tstack | `council` | `44c72131c024e50e` |

## Practical contributions

| Guidance | What it changed in this review |
|---|---|
| gstack gate-integrity: a green run that ran nothing; counted results over a status badge | Totals were read from each runner's own summary lines in the CI job logs (`ci/`), not from the check-run conclusions. The failing-first run was reproduced and counted (238 / 220 / 18 / 0), and the 220 failures were classified by message (`test-integrity/`). The earlier attempt in which `beforeAll` failures skipped 179 tests is treated as no evidence at all |
| gstack gate-integrity: a test changed after its failing-first commit; proof of one class offered for another | Every test file was compared between `fe24277` and the candidate by test name and by assertion count; the hunks were read. The architecture prototype was not used as an oracle: hashes were recomputed with a serializer written for this review in another language, and in Chromium from the specification text |
| gstack testing: never accept a golden that records wrong output | The candidate's characterization test of the dropped `__proto__` member was treated as a description of behavior, not as acceptance of it. That is what led to probe 3a, which enumerates every accepted difference between what a content hash covers and what is planned, and found the three trimmed fields the candidate's record does not name (finding SF-1) |
| gstack testing-reliability, pstack prove-it-works: a negative assertion needs a positive control | Every "nothing was read / written / shipped" statement here has a control in which the reviewer makes the prohibited thing happen and the detector fires (`negative-controls/INDEX.md`) |
| pstack blast-radius: prove the one fact by running real code | "Unexposed" was established three ways rather than by reading: an import graph built with the TypeScript parser over 741 source files, a marker scan of six built artifacts at both commits, and a byte comparison of same-directory builds |
| pstack test-behavior-not-implementation: imagine the edit that should fail a test, and the one that should not | 31 scratch mutations over the ten areas the brief names; every one fails the candidate's own tests (`mutations/`) |
| pstack boundary-discipline; gstack api-contract and security: validate at the boundary; what crosses it unvalidated | The disposition matrix was exercised level by level (file, section, composition, entry), and each planned record was then put through the real storage writers and readers (probe 3b, 3e): nothing the planner accepts is refused or damaged by storage |
| gstack data-migration: old reader, new data | The released A6a reader was run on sections the saver wrote, non-empty and empty (probe 2h) |
| tstack full-stop | The review stops at the verdict. Nothing was merged, deployed, activated or corrected |
| tstack council | Not used as a process (no sub-reviewers were run). Its one borrowed idea: state the strongest case against the verdict before giving it (REVIEW.md, section 2.3) |
