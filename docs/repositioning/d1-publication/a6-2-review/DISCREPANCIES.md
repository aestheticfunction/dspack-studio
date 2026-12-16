# Discrepancies

Differences between what the candidate's records say and what this review found, and the corrections this review made
to **its own** work. None is a blocking finding. Where one is also a finding, its number in REVIEW.md is given.

## 1. Between the candidate's record and what was found

| # | The record says | What was found | Weight |
|---|---|---|---|
| D-1 | A6.2.md C12 and section 14: "the record parser drops an own `__proto__` member" is the one discovered case in which a hand-made file's planned definition differs from what its hash covers | There are **three more fields** with the same property: the parser trims surrounding whitespace from a state's `title`, a state's `description` and a scenario's `title` (`packages/composer-core/src/compositions/schema.ts:229, 230, 247`). A hand-made file holding `" Title "` is accepted, its `contentHash` covers the spaces, and the planned record holds `"Title"`. Probe 3a, rows 14 to 16 | Part of SF-1 |
| D-2 | A6.2.md line 212: "the pre-F2 copy 1 in 1" | The pre-F2 fixture holds **2 versions in 1 item** (`delete-account`). The total the record gives, 19 hashes, is right: 12 content hashes (6 + 4 + 2) and 7 item hashes (4 + 2 + 1) | Wording (SF-2) |
| D-3 | A6.2.md line 20 and ROADMAP.md line 878 call run 49756048822, at `2bb06e5`, the exact-head CI | The pull request's head is `22996f4`. Its own run is **49763870881**, attempt 1, success. The record could not name a run of the commit that records it, and the two later commits are documentation only, so nothing is misstated about the code; but the ratios differ between the runs (strip 0.975 and overview 1.569 at `2bb06e5`; **1.07 and 1.60** at `22996f4`), and the closing record should carry the head's | Wording (SF-2) |
| D-4 | PORTABILITY.md line 8 and SAVE-AND-RESTORE.md line 15: "(A6.2 and A6.3) are not authorized" | Both lines are dated "after A6.1's closure" and were true then. The same pull request's ROADMAP.md section 7.34 and A6-DECISIONS.md section 8 record A6.2 as authorized and built. Merged as they are, the two status lines would be stale on `main` | Wording (SF-2) |
| D-5 | The candidate's artifact comparison reports the experimental and local-only artifacts as differing only by per-build values | True, and reproduced. This review's **first** pair of local-only builds also showed 68 swapped local variable names in the webpack runtime file. Three further builds of each commit showed it is variance between builds of `main` **itself** (main's first build has one form; main's second and third builds and all three candidate builds have the other). Against main's second build the candidate differs only by per-build values. The candidate's comparison did not meet this variance, so it does not mention it | Inherited (I-5) |
| D-6 | A6.2.md describes the earlier harness attempt in which `beforeAll` failures skipped 179 tests | It is disclosed in prose only; no log or commit of it exists to inspect. It is not acceptance evidence and was not used as any. The committed failing-first state at `fe24277` was reproduced instead: 238 tests, 220 failed, 18 passed, 0 skipped | None |
| D-7 | F31's test evaluates `receivingEnv()` and the plans inside the spied region | It does not cover what merely **loading** the seven modules touches. Probe 5 does (nothing). A coverage note, not a defect | Optional (O-1) |
| D-8 | A6.2.md: "35 review folders and 25 checksum files" | Reconciled: 34 review folders at `main` plus `a6-1-corrections-review` added by this pull request; 25 of the repository's 29 `SHA256SUMS` files are in review folders. All 29 verify. Twelve of the older lists hold paths relative to the folder **above** their `evidence/` directory, and verify from there | None |

## 2. Expectations of this review that the code corrected

| # | What was expected | What is so | Consequence |
|---|---|---|---|
| R-1 | A version using F2's `actionVariant` would not open under the pre-F2 contract | It opens. The existing loader's "opens" does not judge a template's props against the contract; only, for example, an unknown `purpose` intent closes a definition. A case with an unknown `purpose` was added and is kept, `opens: false`, `identity: null` | `opens: true` is a statement by the loader, not a design check. Carried to A6.3's wording (DF-3) |
| R-2 | A conversion read back from storage would be member-for-member identical to the planned entry | The storage validator rebuilds each entry, so `project` sits in another member position. Content is equal | Compared with sorted keys; recorded as form only |

## 3. Errors in this review's own probes and scripts, all corrected before the recorded outputs

| Where | Error | Correction |
|---|---|---|
| Probe 3, part E | The control definition was not in the parser's member order, so the control itself was "not a fixed point" | The control is now the parser's own output |
| Probe 4 | A wrong import path for the installed toolchain | Corrected to `../lib/toolchain.mjs` |
| Probe 5 | The word scan for completeness claims matched "complete" inside `previousBasesIncomplete`; the storage module's default store reads `window.localStorage`, and `window` was undefined under the test runner, so the trap could not have fired | The scan excludes that field name and has its own row; `window` is defined as the global object before the modules load, and the negative control "the storage module's reader … then reaches for localStorage" shows the trap firing |
| Probe 6, part C | See R-1 | The expectation was wrong, not the candidate |
| `chromium_vectors.mjs` | The two composite vectors name their hash `contentHash` and `itemHash`, not `sha256` | Mapped |
| Artifact comparison | A line-by-line diff of minified bundles did not finish in useful time and was stopped | Replaced by a positional comparison that classifies every differing span |
| Import graph | Assumed a `scripts/` directory at the repository root | Walks `apps/` and `packages/` |
| Checksum verification of earlier reviews | First run verified every list from its own directory; twelve older lists are relative to the parent | Verified from the directory each list's paths are relative to (D-8) |
