# A6.2 — Final targeted independent acceptance of SF-1 and SF-2

**Verdict: ACCEPT — ready for product-owner merge authorization.**

No blocking finding and no should-fix finding. Both corrections are implemented as authorized. No legitimate
saver-written definition is refused. Nothing outside the correction changed behavior.

- Reviewed: draft PR #194 at `8f482f5768d280eb46682e8b16e1941ff4535650`, against the previously reviewed
  `22996f4ed64814e23bec20a39cab38fc99531ede` and main `b0815a4af501150509f36ed8f4028bd027f08ea9`.
- Date: 2026-12-16. Identities were read before reviewing and again before this verdict; all agree
  (`identity/identities.txt`).
- The candidate, the pull request and the original review were not modified. Nothing was merged, deployed or
  activated. A6.3 was not begun.

Evidence kinds used below: **[E]** executed independently in this review; **[CI]** read from CI job logs;
**[S]** source or record inspection; **[U]** not verified.

---

## 1. Identities and preservation

| Check | Result | Kind |
| --- | --- | --- |
| Branch heads, PR state, both CI runs, production | As given; same at both readings | E |
| Original review `a6-2-review/` | Tree `97249872…` identical at adf2b09, 1f03897 and the candidate; 70 tracked files; 69 of 69 checksums pass | E |
| 1f03897 | Adds the review folder only; touches nothing else | E |
| Both architecture records and their research evidence | Unchanged | E |
| Earlier reviews | All 35 earlier review folders identical to main's; every `SHA256SUMS` in the tree passes | E |
| eb84430 | Changes `a6-2-integrity-limits.test.ts` only | E |
| d5ef1ed | Changes `validate.ts` and `a6-2-integrity-limits.test.ts` only | E |
| 38a7cb4, f05e07a, 8f482f5 | Documents only | E |
| Non-document changes 22996f4 → 8f482f5 | Exactly `validate.ts` and `a6-2-integrity-limits.test.ts` | E |
| Production | Deployment `02187a2f` serves version `095857fd` at 100%; later versions are undeployed preview uploads | E |

Detail: `identity/preservation.txt`, `identity/identities.txt`.

Read in full: A6.2.md section 18, A6-DECISIONS.md section 9, ROADMAP.md section 7.35, the correction evidence under
`a6-2-evidence/corrections/`, and the current PR description.

## 2. SF-1 — the fixed-point requirement: **resolved**

### 2.1 The correction [S]

`parseDefinition()` in `apps/composer/experimental/portability/validate.ts` now ends:

```ts
const reading = Object.fromEntries(Object.entries(parsed).filter(([key]) => key !== "status"));
return representable(reading) && serialize(reading) === serialize(definition) ? parsed : null;
```

- Only the legacy top-level `status` is removed before comparing.
- Both sides use the existing portable serialization (`serialize` from `hash.ts`, an unchanged blob).
- `null` yields the existing `definition-unrepresentable` refusal carrying the version, which refuses the whole
  composition. No refusal code was added.
- The comparison is the last step of definition reading: after shape, numbers, content and item hashes and the
  version rules, and before the promotion entry is read.

This is the requirement the owner adopted (A6-DECISIONS.md section 9.1), no more and no less.

### 2.2 Differential reproduction [E]

Probe `q1` part A builds files with **valid re-derived content and item hashes** and runs them on both candidates:
8 alterations × finalized versions and drafts × Astryx (4 compositions, 7 versions) and shadcn/ui (2 compositions,
4 versions). 163 rows; every row holds on both sides.

| Alteration | Old candidate 22996f4 | Revised candidate 8f482f5 |
| --- | --- | --- |
| Own `__proto__` in a free-form record (dropped by the parser) | Accepted; planned definition differs from the file's | Composition refused |
| State title with surrounding whitespace | Accepted; planned differs | Composition refused |
| State description with surrounding whitespace | Accepted; planned differs | Composition refused |
| Scenario title with surrounding whitespace | Accepted; planned differs | Composition refused |
| Omitted defaulted field | Accepted; planned differs | Composition refused |
| Reordered strict object members | Accepted; planned differs | Composition refused |

For every refused case on the revised candidate:

1. One refusal, `definition-unrepresentable`, naming the composition and the affected version.
2. None of that composition's versions, draft, promotion or conversion provenance, or report entry is in the plan.
3. Every other composition is planned whole, with its provenance.
4. The file text is unchanged, and planning it again gives the same result.
5. With two compositions altered, both are refused and the rest are planned.

The original review's probe 3 part A, rerun unchanged on the revised candidate, shows the same thing: its 13
non-fixed-point rows are now `REFUSED definition-unrepresentable` and its list of silently altered definitions is
empty (`probes/original-probes-rerun/`).

### 2.3 Order of checks [E]

Probe `q1` part B, 12 rows. A file that is both noncanonical and otherwise wrong gets the earlier, more specific
refusal:

| File | Refusal |
| --- | --- |
| Noncanonical definition, stale content hash | `content-hash-mismatch` at that version |
| Noncanonical definition, stale item hash | `item-hash-mismatch` |
| Travelling definition with `status` | `definition-status-present` |
| Finalized list out of order | `finalized-malformed` |
| Duplicate composition items | `duplicate-composition` for each |
| Noncanonical definition and a malformed promotion entry | `definition-unrepresentable` (definitions are read first) |
| Noncanonical draft only | `definition-unrepresentable` at the draft's version; finalized versions refused with it |

## 3. Positive compatibility controls: **no legitimate definition refused** [E]

Probe `q1` parts C, D and E, on the revised candidate (and identical on the old one).

**Part D, saver-written content, 42 rows.** Sources: the reviewer's Astryx and shadcn/ui worlds (multiple
finalized versions and one draft, A3 conversion provenance, A4 authored data and examples, promoted compositions),
a world with an unopenable finalized version and draft, the committed Astryx, shadcn/ui, pre-F2 (read with the
genuine pre-F2 vocabulary, in both receiving directions) and empty-bound-project fixtures. For every definition:

- Nothing is refused.
- The planned travelling representation equals the file's serialized definition.
- The reported content hash equals the file's and the reviewer's own hash.
- Legacy `status` follows the explicit `finalized` list.
- Stored through the real writers into an in-memory store and read back by the real readers, it is unchanged.
- Saving the restored records again produces the identical items.

The original review's 31-definition corpus (probe 3 part C) and all of probes 1, 2, 4, 5 and 6 give byte-identical
outputs on the revised candidate (24 of 27 output files identical; the three that differ are the SF-1 rows, one
dependent row, and one label).

**Part C, content the parser preserves, 22 rows.** Accepted and planned exactly as the file holds them:
`__proto__` members at nested positions the parser keeps (scenario data, props, template children); reordered
free-form members and integer-like keys; a lone surrogate and an NFD string; inner whitespace. Text respellings
that leave the parsed value unchanged — compact, indented with CRLF, tabs, `e` and `\/` escapes, `1.0`,
`2e0`, `30E-1` — refuse nothing and give the same plan.

**Part E, the saver's boundary, 5 rows.** A stored record written by hand in a form the existing record reader
normalizes is read by that reader, saved with no stop or qualification, travels as the reader's reading, and is
then planned with nothing refused. The saver's input boundary is the existing record reader; the new requirement
applies only to the travelling file. So a saver-written file is a fixed point by construction. The normalization
of hand-altered browser storage is inherited behavior and is not a finding here.

## 4. Test integrity

| Check | Result | Kind |
| --- | --- | --- |
| Failing-first at eb84430 | 270 tests: 19 failed, 251 passed, 0 skipped. `validate.ts` there is 22996f4's blob | E |
| Nature of the 19 failures | All are assertion failures in the SF-1 tests (a refusal expected, none given). No fixture or harness error | E |
| Original C12 characterization | Preserved verbatim in `a6-2-evidence/corrections/c12-original-characterization.txt`; replaced by a refusal test | S |
| "a definition the saver writes is a fixed point" | Absent at eb84430; restored in d5ef1ed. Its `it(...)` block is character for character the 22996f4 block | E |
| Earlier tests | 238 of the 240 test names at 22996f4 are present; the two absent are the two above. 34 names added, all in the one test file. The other seven test files and the test world are unchanged blobs | E |
| Weakening | None found. No `skip`, `only` or `todo`. Assertions in the changed file rose from 24 to 82 | E, S |
| At the candidate | Eight A6.2 files: 272 passed | E |

**Mutations [E].** Five scratch mutations of the comparison, in a separate worktree, each restored
(`mutations/mutation-results.txt`). All five are killed by the candidate's own tests and by probe `q1`.

| Mutation | Candidate's tests |
| --- | --- |
| M1 comparison removed (reported) | 19 failed |
| M2 `status` retained in the comparison (reported) | 143 failed |
| M3 the parser's reading compared with itself (reported) | 19 failed |
| M4 finalized versions exempt | 12 failed |
| M5 lengths compared instead of content | 3 failed |

## 5. SF-2 — documentation corrections: **all four resolved** [S]

| # | Correction | Found |
| --- | --- | --- |
| a | All parser-normalization cases recorded | A6.2.md C11, C12 and section 14 name the dropped `__proto__`, the three trimmed fields (state title, state description, scenario title), defaults and member order |
| b | Pre-F2 fixture | "the pre-F2 copy 2 in 1" |
| c | CI runs distinguished | Run 49756048822 at 2bb06e5 and run 49763870881 at 22996f4 are named separately, in A6.2.md and ROADMAP.md |
| d | Status lines | PORTABILITY.md and SAVE-AND-RESTORE.md: A6.2 authorized and implemented, under independent acceptance, not merged, not closed |

Also confirmed:

- The fixed-point requirement is recorded as an explicit owner qualification of the disposition matrix
  (A6-DECISIONS.md section 9.1). The change to A6-DECISIONS.md is additions only.
- Neither architecture record was edited.
- A6-DECISIONS.md section 9.3: SF-1 is resolved in A6.2 and is **not** an eighth before-A6.3 checkpoint.
- ROADMAP.md section 7.35 and the PR description are consistent with the above.

## 6. Immediate regression boundary

### 6.1 Independent runs at 8f482f5 [E]

| Run | Result |
| --- | --- |
| Eight A6.2 test files | 272 passed (44 + 43 + 89 + 29 + 39 + 11 + 9 + 8) |
| Composer unit suite | 107 files, 1,883 passed |
| composer-core unit suite | 54 files, 1,104 passed |
| Repository typecheck | exit 0 |
| Hash vectors and fixtures, independent Python serializer | 17 of 17 vectors; 19 of 19 fixture hashes |
| Original probes 1–6 on the revised candidate | 26 of 27 pass; the one failure is the differential that expected the old behavior |

Unchanged behavior, shown by byte-identical probe outputs: finalization, duplicate refusal, promotion and
conversion provenance, release history, the four-record saver allow-list, planner side-effect isolation, the A6a
reader, and the accepted integrity limitations. The hash form, the item manifest and the refusal codes are
unchanged (`hash.ts` and `contract.ts` are unchanged blobs).

### 6.2 CI, from the job logs [CI]

Both runs: attempt 1, success, no failed, retried or flaky test.

| Item | Expected | Run 49823270219 at 8f482f5 |
| --- | --- | --- |
| A6.2 | 272 | 272 |
| Composer | 1,883 | 1,883 |
| composer-core | 1,104 | 1,104 |
| Authority | 421, 3 skipped | 421 passed, 3 skipped |
| Web | 109 passed, 4 skipped | 109 passed, 4 skipped |
| Smoke and product | 131 | 131 |
| Agent mode | 90 | 90 |
| Experimental | 946 passed, 5 skipped | 946 passed, 5 skipped |
| Local-only | 59 | 59 |
| Real local agent | 10 | 10 |
| Protocol P0 | baseline unchanged | baseline unchanged |
| S3 validators | 146, 166, 128 | 146, 166, 128 |
| Strip ratio | 1.01 | 1.0147 |
| Overview ratio | 1.63 | 1.6261 |
| Default artifact | — | 30 files clean of 123 markers |
| Workers Builds | success | success |
| Hosted-AI-off | skipped | skipped (not passed) |

Run 49813653026 at d5ef1ed: test and protocol-p0 success, hosted-AI-off skipped, Workers Builds success, ratios
1.0265 and 1.5766. Existing performance thresholds and the watch are retained.

## 7. Scope and isolation

| Check | Result | Kind |
| --- | --- | --- |
| Non-document changes since 22996f4 | `validate.ts`, `a6-2-integrity-limits.test.ts` only | E |
| Parser, schema, loader, runtime hashes, storage, authority, import/export, dependencies, lockfile, workflows, protocol baseline | Main's blobs and trees | E |
| Consumers of the portability modules | None outside the directory. The one new import is `serialize` from `./hash` inside `validate.ts` | E |
| Both exposed exporters | Unchanged; still write no compositions | E |
| Default artifact, main vs candidate, same directory | 30 files, 27 byte-identical, 3 pages differing only in per-build values | E |
| 123 isolation markers | Effective at both commits (local check and CI) | E, CI |
| Experimental artifact | 59 files, 53 identical, per-build values only | E |
| Local-only artifact | 59 files, 53 identical, per-build values only, once the runtime file's build-to-build variance is accounted for (limitation 7) | E |
| New functionality in any artifact | None: 21 distinctive strings absent from all three artifacts of both commits; two positive controls found | E |
| Production | `095857fd`, no experimental activation | E |

## 8. Retained checkpoints [S]

All seven before-A6.3 checkpoints remain recorded and open: browser quota and storage failures; concurrent
restores and unrelated registry mutations; interruption around registry commitment; cleanup of abandoned journals;
rollback failures and retry; old-build registry concurrency; promotion-record safety.

Also retained: the registry rule that an unconfirmed commit never directly authorizes deletion of staged project
content; disclosure of every saver qualification before download; the optional findings O-1 to O-4, inherited
weaknesses I-1 to I-6 and deferred items DF-1 to DF-7 of the original review; the earlier exclusions,
accessibility obligations, performance watches and the pre-Pilot reliability checkpoint. None was implemented.

## 9. Findings

**Blocking:** none.

**Should-fix:** none.

**Optional (do not affect acceptance):**

- **O-5.** When several versions of one composition are not fixed points, the refusal names only the first
  (for example versions 1 and 3 altered → version 1 named). The whole composition is refused either way, and this
  matches how the existing parser refusal already behaved. `validate.ts`, `parseDefinition` callers. [E]
- **O-6.** A6.2.md section 18.7, "Exact-head CI", records the d5ef1ed run; the run at the final head 8f482f5
  (49823270219) is named only in the PR description. A record cannot name the run of the commit that contains it;
  the closing record can carry it. [S]

**Inherited (not within this correction):** the saver travels the existing record reader's reading of stored
records without comment, including records altered by hand in browser storage (section 3, part E). Artifact
runtime variance (I-5).

**Deferred:** unchanged from the original review.

## 10. Not verified [U]

Safari and Firefox. Chromium vectors were not rerun (unchanged blobs). Browser suites rest on CI logs.
Hosted-AI-off was skipped. See `LIMITATIONS.md`.

## 11. Evidence index

See `README.md`. Every file in this folder other than `SHA256SUMS` is listed in `SHA256SUMS`.
