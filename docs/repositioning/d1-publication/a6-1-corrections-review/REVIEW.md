# A6.1 corrections — final targeted independent acceptance of F-1, S-1 and S-2

## Verdict

**ACCEPT — ready for product-owner merge authorization.**

- **F-1 is corrected.** A finalized definition this build cannot open is written once, unchanged, on every sequence
  exercised; the duplicate growth no longer happens; nothing is repaired, collapsed or dropped.
- **S-1 is corrected.** A write that cannot be confirmed is reported as `commit-unconfirmed`, never as absent, with no
  extra write, retry, rollback or deletion.
- **S-2 is corrected.** The record and the PR description no longer state a cause for the V6d failure.
- **The four CI failures are not reproduced and do not touch the corrected code.** Two of them match a test-helper race
  that an earlier milestone documented and fixed in one test only. The other two are **unexplained**. No failure
  screenshots or traces exist for any run. Section 5 gives the detail and the residual risk.

Nothing in this review was implemented, merged, deployed or changed in PR #193. A6.2 and A6.3 remain unauthorized.

### What the owner should know before authorizing the merge

1. **Two failures stay unexplained.** `composer-playground.spec.ts:561` at A2UI 1.0 and `composer-v2-stage.spec.ts:265`
   at 0.9.1 each failed once in CI and passed every local run. The first shows the same observed state as the earlier
   local V6d failure: Hotel results v1 missing from the Sample's Agents list at A2UI 1.0. That state has now been seen
   twice on this branch and was not found in the logs of the 45 earlier failed runs I read. I could not make it happen.
2. **CI keeps no failure artifacts.** The workflow uploads `playwright-report/`, which the run does not produce, so every
   failed run ends with "No artifacts will be uploaded". A recurrence cannot be diagnosed until that is fixed. This is
   inherited and outside this review's authority.
3. **Two unit-test gaps** (T-1, T-2 in section 6). The corrected code is right on both paths; the committed tests would
   not catch two specific wrong rewrites of it. Optional.
4. **The failed CI attempts are recorded in the PR description, not in the repository's A6.1 record.** This folder
   preserves the logs (section 5). Optional documentation follow-up.

None of these is a material defect or regression within the authorized boundary.

### How to read the evidence labels

| Label | Meaning |
| --- | --- |
| **[E]** | Independently executed in this review |
| **[S]** | Source inspection |
| **[CI]** | Read from GitHub Actions logs |
| **[I]** | Inference; not demonstrated |
| **[U]** | Unverified assumption |

---

## 1. Identities and preservation

Verified at the start and again before the verdict (script: `probes/verify-identities.sh`). **[E]**

- `identity/identities-at-start.txt` is the scripted record, run at 00:52Z on 2026-12-16 once the script was written;
  the same identities were first resolved by hand when the review began.
- `identity/identities-before-verdict.txt` was run at 01:09Z. The two differ only in their date line.

| Item | Value |
| --- | --- |
| Repository | `aestheticfunction/dspack-studio` |
| Draft PR | #193, open, draft, not merged, 20 commits |
| Revised candidate | `33c870b1a150ee4cc84468deffb7409e1c49fa65` |
| Previously reviewed candidate | `0fe84d925a773d9e2fe363e555e568c68ad361d2` (an ancestor of the revised candidate) |
| Main | `1f44d45da86ffbfd03ed718382764ec550b4c27b` (the merge base) |
| Implementation branch | `claude/hopeful-planck-aq8byu` at the revised candidate |
| Independent review branch | `claude/beautiful-hamilton-si4cqr` |
| Original independent review | `4055ad9bde8227445a517f566b49355b6b32ea4d` |
| Preserved review commit | `c13737a4390d58fb40505403544e41a893cd8c87` |
| Failing-first commit | `b8822834d3f486a8c6d3a136a1e200780e633847` |
| Correction and final code/test commit | `5cb1ddb9c3563fc48aad8a0369d148fa7f9361da` |
| Later documentation commits | `2be2ebce1fc96706505bcc3a3f4f88226948701d`, `f01fb86a078e484cf16aedf54142e54ebfdd37f2`, `33c870b1…` |
| Architecture checkpoint | `2e8f1058e28577860e630dd525586b5612c45b41` |
| CI merge commit tested at the final head | `5a4caec14a1549afecc16022d11d981d10ef72aa` (parents: main and the candidate; its tree equals the candidate's) |
| Emitter, generator, runtime | 0.10.0, 0.7.1, `r1a-3` (no file under `packages/` changed) |
| Production | deployment `00a28c84-2fa9-4d8a-a4a3-f59f8c1fec50` serving version `ce724afc-43b9-4232-aea2-70d40c3381de` at 100% (`identity/production.txt`) |

Preservation **[E]**:

- **The original independent review is byte-identical.** The folder `a6-1-review/` has the same tree
  (`e7560f6641a60cfb2ca78cf01c3a0d92592ae03f`) at `4055ad9`, at `c13737a` and at the revised candidate. It holds 95
  tracked files; 94 of 94 checksums pass from a clean extract.
- **All earlier reviews are unchanged.** The 33 `*-review` folders at the previously reviewed candidate, and the 32 on
  main, have the same trees at the revised candidate.
- **The architecture record is unchanged.** `A6-ARCHITECTURE.md` and `a6-architecture-evidence/` do not differ from
  `2e8f105`; the evidence folder holds 22 files and 21 of 21 checksums pass.
- **All 26 `SHA256SUMS` files under `docs/` verify** from a clean extract (nine older ones are relative to their parent
  folder, as before): `identity/checksum-files.txt`.
- **The commits after `5cb1ddb` change documentation only**: no file outside `docs/`.
- **Records read:** `A6.1.md` section 16 and section 9, `A6-DECISIONS.md` section 6, `ROADMAP.md` section 7.32, the
  current PR description (`identity/pr-193-description.md`) and the implementer's correction evidence
  (`functional/a6-1-evidence/`, 41 files, 40 of 40 checksums pass).
- **Other branches:** `identity/remote-refs-at-start.txt` and `identity/remote-refs-before-verdict.txt` list all 302
  remote refs. The two lists are identical: nothing moved on any branch during this review.

---

## 2. F-1 — finalized-definition preservation

**Disposition: corrected and accepted.**

### 2.1 The change **[S]**

`approvedToStore()` in `apps/composer/experimental/workspace/runtime.ts` now leaves out a kept definition that the list
it is given already contains, comparing by `JSON.stringify`:

```ts
const listed = new Set(approved.map((c) => JSON.stringify(c)));
return [...unopenedOf(loaded).approved.filter((c) => !listed.has(JSON.stringify(c))), ...approved];
```

`loadLibrary`, `approveVersion` and `discardDraftVersion` are unchanged. `draftsToStore()` is unchanged. The full diff
is in `isolation/scope.txt`.

### 2.2 Reproduction on both candidates **[E]**

The original review's probes R2 and R4 were run unedited (their hashes: `probes/unit/original-probes-reused.txt`), and a
new probe R6 covers the boundary (`probes/unit/r6-f1-boundary.probe.test.mts`). Outputs: `results/r2-*.txt`,
`results/r4-*.txt`, `results/r6-*.txt`.

| # | The request's point | Reviewed candidate `0fe84d9` | Revised candidate `33c870b` |
| --- | --- | --- | --- |
| 1 | Approve a draft, then discard a packaged draft | The kept definition is stored twice | Stored once, same bytes |
| 2 | Repeat across sessions | Twice, then four times; a fresh load reports four issues | Once, once; one issue (the one that was always there) |
| 3 | Discard a packaged draft straight after load | Kept once | Kept once |
| 4 | Newly finalized definitions | Present, unchanged | Present, unchanged |
| 5 | A build that can open it reads the record | Refused: "given twice", no entry | Opens it; no issue |
| 6 | Own-project preservation | Chain and record digests `e00b57b46afa71cc`, `d65095140a32f956` | The same digests |
| 7 | Approval, withdrawal, restoration | Generation 0 → 1 → 2; versions record untouched | The same |
| 8 | Two differing definitions at one id and version | Both kept (and one of them duplicated) | Both kept, each once, bytes unchanged |
| 9 | A record that already holds duplicates | Grows from two copies to four | Stays at two: not repaired, not grown |

R2's output on the two candidates differs only in its section E (the duplicate). R6's differs in 15 lines, all of them
duplicate counts and their consequences.

Other reachable combinations of the full stored list and the kept subset, on the revised candidate (R6):

- **Approve, discard, approve again, discard again in one session:** the kept definition stays at one copy throughout.
- **Discard first, then approve, then discard:** one copy.
- **Two differing kept definitions (neither opens):** each kept once.
- **A kept definition beside an opened device version of another id:** both kept unchanged, on a direct discard and
  after an approval.
- **The record changes behind a loaded tab** (injected, not two real tabs): a replaced definition and the remembered one
  are both written; a removed one is written back; a second copy added by another writer stays as stored. The first two
  are the same as before the correction and fall under the retained multi-tab limitation.

### 2.3 Is `JSON.stringify` a reliable comparison here? **[E] [S]**

Yes, for the values this build produces, and it fails safe.

- **Both lists come from the same parser.** `loadLibrary` and `approveVersion` each read the versions record through
  `parseCompositionsSidecar`. The parser's output is stable under its own round trip: 18 of 18 definitions (nine, and
  the same nine with their keys reversed) serialize identically after being written and read again.
- **The parser keeps the stored key order.** The same definition stored in two key orders serializes differently in 0 of
  9 cases. So the comparison is sensitive to key order.
- **That sensitivity cannot drop content.** A mismatch keeps both copies. The only way to miss a true duplicate is for
  another writer to re-serialize the kept definition in a different key order between this tab's load and its write.
  That needs a second tab running a different serialization.
- **A hand-stored definition in another key order** stays at one copy through two approve-and-discard cycles (R6 case 8).

The key-order sensitivity belongs with the before-A6.2 checkpoint on serialization rules; it is not a defect in this
correction. No canonical hashing was introduced, and none is recommended here.

### 2.4 Retained, not reopened

A kept definition whose id and version equal a packaged draft being approved is refused by `approveVersion`'s existing
differing-definition check **[S]**. Historical duplicates are left as they are, as authorized.

---

## 3. S-1 — registry commit uncertainty

**Disposition: corrected and accepted.**

Probe R7 (`probes/unit/r7-registry-contract.probe.test.mts`; `results/r7-*.txt`) and the original R3, on both
candidates. **[E]**

| Case | Result on the revised candidate | Entry actually stored | Storage calls |
| --- | --- | --- | --- |
| Write, matching read-back | `ok` | yes | get, set, get |
| Duplicate id | `duplicate` | (the existing one) | get |
| Invalid entry | `invalid` | no | none |
| Unreadable list (not JSON; not a list) | `unreadable` | list untouched | get |
| First read throws | `unavailable` | no | get |
| Store refuses the write (quota) | `not-written` | no | get, set |
| Read-back throws | `commit-unconfirmed` | **yes** | get, set, get |
| Read-back differs: another writer added a project | `commit-unconfirmed` | **yes** | get, set, get |
| Read-back differs: same list, other bytes | `commit-unconfirmed` | **yes** | get, set, get |
| Read-back differs: overwritten from a stale copy | `commit-unconfirmed` | **no** | get, set, get |
| Read-back differs: write accepted, nothing kept | `commit-unconfirmed` | **no** | get, set, get |
| Read-back empty: list removed after the write | `commit-unconfirmed` | **no** | get, set, get |

- **The definite failures are unchanged**: same codes, storage unchanged, existing entries still stored.
- **The wording never says absent.** Both reasons end "so the write could not be confirmed: the project may be listed".
  On the reviewed candidate the code was `not-listed` and the wording said absent.
- **No extra write, retry, rollback or deletion.** Every unconfirmed case makes exactly one write. The source has one
  `setItem`, no `removeItem` and no `clear` **[S]**.
- **No production path uses the helper.** Its only importer is its own test (`isolation/scope.txt`), and none of its
  names or words appear in the default or the experimental artifact (`isolation/default-artifact.txt`) **[E]**.

**The A6.3 prerequisite is explicit** in four places **[S]**: the module header, `A6-DECISIONS.md` section 6 (added to
before-A6.3 questions 2, 3 and 5), `ROADMAP.md` section 7.32 and `A6.1.md` section 16.3. In the module's words: "an
unconfirmed commit never by itself authorizes deleting staged project content. The caller establishes the registry's
current state by project id, accounts for concurrent writers, and defines a safe recovery for a state that stays
unreadable." No recovery strategy was implemented.

---

## 4. S-2 — V6d attribution

**Disposition: corrected and accepted.** **[S]**

- `A6.1.md` section 9 records the failure as observed and says "Its cause is not established"; the earlier explanation
  is called "an inference the log does not support" and withdrawn. The word "seed" now appears only in that withdrawal.
- The PR description says the same.
- The later passing results remain recorded (6 of 6, 20 of 20, 120 of 120, the full run with none failed, exact-head CI).
- `e2e/composer-v6d.spec.ts` and `e2e/a2ui-version.ts` are identical to main. No V6d change was made.
- My focused run at the revised candidate: `composer-v6d.spec.ts:232`, two workers, five repeats, 10 of 10 **[E]**.

The cause remains not established.

---

## 5. The final-head CI failures

### 5.1 The runs **[CI]**

The cleaned job logs are in `ci/`. The failure blocks, with log line numbers, are in `ci/failures-extract.txt`.

| Run | Head | Test job | Experimental suite | Strip / overview ratio |
| --- | --- | --- | --- | --- |
| 49655942649 | `5cb1ddb` | passed | 946 passed, 5 skipped (25.5 min) | 1.05 / 1.60 |
| 49657394711 | `2be2ebce` | passed | 946 passed, 5 skipped (23.5 min) | 1.10 / 1.57 |
| 49658699687 | `f01fb86a` | **failed**, not re-run | 945 passed, 5 skipped, **1 failed** (30.5 min) | 1.11 / 1.65 |
| 49664553880, attempt 1 | `33c870b` | **failed** | 943 passed, 5 skipped, **3 failed** (22.4 min) | 0.98 / 1.68 |
| 49664553880, attempt 2 | `33c870b` | passed | 946 passed, 5 skipped (22.6 min) | 1.08 / 1.58 |

The four heads carry identical code and tests; they differ in documentation only. Two first attempts passed and two
failed. That pattern does not by itself show the failures are harmless, and I have not treated it as doing so.

**No artifact exists for any of these runs.** Each failed job ends with "No files were found with the provided path:
playwright-report/. No artifacts will be uploaded", and the API lists zero artifacts. There are no screenshots, traces
or error-context files to read. The logs are the only evidence.

### 5.2 Each failure

| | `composer-playground.spec.ts:561` | `composer-v1-bar.spec.ts:269` | `composer-v2-stage.spec.ts:265` | `composer-v4.spec.ts:63` |
| --- | --- | --- | --- | --- |
| Run, protocol | 49658699687, A2UI 1.0, at 1280 px | 49664553880 attempt 1, 0.9.1, at 1440 px | same attempt, 0.9.1, at 390 px | same attempt, 0.9.1 |
| What failed **[CI]** | Test timeout, 180 s, at line 568: click on `agents-more-hotel-results-1` | Test timeout, 60 s, in `openOlderPage` (`e2e/workspace.ts:108`) from line 293 | `expect(seen.bottom).toBeLessThan(804)` at line 282 | `toHaveText(["Open Preview", "Open the surface editor"])` at line 92 |
| Observed state **[CI]** | The Agents card for Hotel results v1 never appeared | The link was found but "not visible", 114 retries | The stage's bottom edge was at 1072.98 px | The disclosure held 0 buttons for 5 s |
| Do artifacts establish a cause? | None exist | None exist | None exist | None exist |
| Does it reach the corrected code? **[S]** | No | No | No | No |
| Documented at an earlier milestone? | No. The same observed state as the local V6d:232 failure | **Yes, the same mechanism** (5.3) | No | **Yes, the same mechanism** (5.3) |
| Local result at the revised candidate **[E]** | Passed every run | Passed every run | Passed every run | Passed every run |
| Status | **Unexplained** | Matches an inherited test race; not reproduced | **Unexplained** | Matches an inherited test race; not reproduced |

Why none reaches the corrected code **[S]**: `approvedToStore` runs only when a packaged draft is discarded in the
Sample, which none of these four tests does; the registry helper is imported by nothing. The four spec files and both
shared helpers (`e2e/workspace.ts`, `e2e/a2ui-version.ts`) are identical to main, so every meaningful assertion is
unchanged.

### 5.3 A common mechanism?

**Two of the four share one, and it is inherited.** `composer-v1-bar.spec.ts:269` and `composer-v4.spec.ts:63` both
failed inside the shared helper `showOlderPages`, straight after an older page's Back, and both show Build's Technical
details closed after the helper had run.

- **The application reopens that disclosure itself after Back**, a frame or two after Build is drawn
  (`experimental/shell/journeys/workspace.tsx`, the V6a R1 effect, through `focusLater`) **[S]**.
- **The helper reads whether the link is visible and, if not, clicks the summary**, which toggles it. If the read lands
  before the application's reopening and the click after it, the click closes the disclosure **[S]**. The helper's own
  comment says the disclosure "is closed whenever Build is drawn afresh, as after an older page's Back", which is not
  what the application does.
- **An earlier milestone documented exactly this.** Run 48761902150 (2026-12-11, V6 close, C-1) failed
  `composer-v6c.spec.ts:430` with the same signature on the sibling disclosure in Design system's rail. Commit
  `236db0dee4b2a47b6fd39cad73f0d70227bb5a4f` recorded the cause in these words: "the test read the disclosure in
  between, then pressed its summary and closed it again", and made that one test wait for the returned focus
  (`ci/earlier-disclosure-failure-48761902150.txt`) **[CI] [S]**. The shared Build helper was not given the same wait.
- **A6.1 changes none of this.** The shell folder, the helper and both specs are identical to main **[E]**.
- **I did not reproduce it.** In my probe (`probes/browser/older-pages.rspec.ts`,
  `results/browser-older-pages-probe.txt`) the disclosure was already open when Build's frame was first seen, on eight
  of eight returns, and the helper left it open on 20 of 20 returns with the page's animation frames delayed by 0, 40,
  120 and 300 ms **[E]**. So the match is by signature and by the earlier record, not by demonstration **[I]**.

**The other two do not fit it.**

- `composer-v2-stage.spec.ts:265` measured the Sample's stage after choosing the empty scenario and found it 269 px
  taller than allowed. All three attempt-1 failures happened within about 90 seconds of each other, which suggests one
  transient condition on that runner **[I]**, but nothing in the log says what.
- `composer-playground.spec.ts:561` at A2UI 1.0 waited three minutes for a card that depends on the Sample's version
  being approved for 1.0 on the device. The implementer's earlier local failure of `composer-v6d.spec.ts:232`, also at
  1.0, showed the same thing: the eligible Hotel results card was not there. Candidate causes lie in unchanged code: the
  worker-scoped approval fixture, and the Agents panel taking whichever discovery result arrives last **[I]**. A6.1's
  own change on that path is the origin rule in `discovery.ts`, which for the Sample evaluates as it did before **[S]**,
  and the Sample's behavior at 1.0 held in every run of both reviews **[E]**.

### 5.4 Independent runs **[E]**

All at the revised candidate, on the configured two workers, with no test, timeout or fixture changed.

| Run | Result | Log |
| --- | --- | --- |
| The four failed tests, four repeats (every width at those lines, both protocols where configured) | 60 of 60 | `results/browser-four-ci-failed-tests.txt` |
| The same four plus V6d:232, two repeats, with six busy loops on four cores (load average about 8) | 34 of 34 | `results/browser-four-ci-failed-tests-under-load.txt` |
| `composer-v6d.spec.ts:232`, five repeats | 10 of 10 | `results/browser-v6d-232.txt` |
| Targeted regressions (section 6) including the whole V6d file | 315 of 315 | `results/browser-targeted-regressions.txt` |

The implementer's "45 of 45" is consistent: the four lines expand to 15 tests per repeat.

### 5.5 Earlier history **[CI]**

I read the first-attempt test logs of the 45 failed or re-run workflow runs among the last 300 (since 2026-11-26):
`ci/workflow-runs-last-300.tsv`, `ci/earlier-failed-runs-summary.tsv`, `ci/earlier-failed-runs-signatures.txt`.

- None of the four tests failed in any of them.
- The disclosure race appears once before, as above.
- Intermittent first-attempt failures are not new: a push to main failed `composer-v40.spec.ts:124` on its first attempt
  and passed on its second (run 47829990472), and V6d criterion 14 failed once at A2UI 1.0 on a different assertion
  (run 48630725417).
- The A3, A4, A5 and A6a records each say none failed or flaky for their own runs. On this branch, two of nine test-job
  attempts failed.

### 5.6 Assessment

The evidence supports acceptance.

- The corrections are verified directly, at unit level and by probe, on the paths they change.
- No failing path runs corrected code.
- The exact head passed its full suite on the second attempt, and I ran no further CI.
- Roughly 420 local executions of the affected tests and their neighbours passed, including under load.
- Two failures match an inherited, previously documented test race.

**Residual risk, stated plainly:** an intermittent condition at A2UI 1.0 in which the Sample's approved version is
missing from Agents has been seen twice during A6.1 and never diagnosed. I found no evidence that A6.1 causes it and no
evidence that rules it out beyond the source reading and the passing runs. It stays on the retained list (section 8).

The first attempt's failure history is preserved here in full and is not erased by the second attempt.

---

## 6. Test integrity and the immediate regression boundary

### 6.1 Failing-first **[E]**

`b882283`'s two test files were run against the previously reviewed candidate's source.

| | Result | Nature of the failures |
| --- | --- | --- |
| F-1 (`a6-1-f1.test.ts`, 11 tests) | **6 failed, 5 passed** | Behavioral: duplicate copies, the fresh-load issue count, growth across sessions, and a build that can open the definition |
| S-1 (`project-registry.test.ts`, 16 tests) | **5 failed, 11 passed** | Result code and wording: four new cases and one adapted case, all through one shared helper. The storage behavior they describe already existed |

Outputs: `results/failing-first-f1-on-reviewed-candidate.txt`, `results/failing-first-s1-on-reviewed-candidate.txt`.

- **The loader control is meaningful.** "The unchanged loader refuses a versions record that gives one definition
  twice" passes on both candidates, and its companion "opens it" assertion fails on the old one. It is what makes the
  duplicate a real fault and not a counting preference.
- **No earlier assertion was weakened.** One was adapted: `not-listed` became `commit-unconfirmed`, and its other
  assertion was kept (`isolation/scope.txt`).
- **The test files are unchanged** between `b882283` and the revised candidate.

### 6.2 Deliberately wrong implementations **[E]**

Ten scratch mutations at the revised candidate (`probes/mutations.mjs`, `results/mutations.txt`); the baseline is 94 of
94. Every mutation was reverted and the worktree's tracked status is clean.

| | Mutation | Committed tests |
| --- | --- | --- |
| N1 | The correction removed | Detected (6 fail) |
| N2 | Identity by id and version, not by content | **Not detected** |
| N3 | Kept versions never written | Detected (2) |
| N4 | Stored copies collapsed to one (a repair) | Detected (1) |
| N5 | A kept version dropped whenever the list holds anything | **Not detected** |
| N6 | A throwing read-back reported as a definite failure | Detected (1) |
| N7 | A differing read-back reported as success | Detected (4) |
| N8 | A differing read-back retried with a second write | Detected (3) |
| N9 | An unconfirmed write rolled back | Detected (3) |
| N10 | The unconfirmed reason says "not listed" | Detected (3) |

The two undetected mutants each lose content, and my probe R6 shows it (`results/r6-mutant-N2-by-key.txt`,
`results/r6-mutant-N5-drops-when-nonempty.txt`). The corrected code keeps the content on both paths. So:

- **T-1 (optional):** no committed test pins two differing definitions at one id and version on a discard straight
  after load.
- **T-2 (optional):** no committed test pins a kept version beside an opened device version on a discard straight after
  load.

These are coverage notes on correct code. They do not affect acceptance.

### 6.3 Regression runs at the revised candidate **[E]**

| Suite | Result | Expected |
| --- | --- | --- |
| The seven A6.1 unit files | 94 of 94 | 94 |
| Composer units | 1,611 of 1,611 (99 files) | 1,611 |
| composer-core units | 1,104 of 1,104 (54 files) | 1,104 |
| Repository typecheck | exit 0 | pass |
| A6.1 browser spec, both A2UI versions | 14 of 14 | pass |
| V6d:232, five repeats | 10 of 10 | pass |
| Targeted browser regressions | 315 of 315 | pass |

The targeted set covers Sample authoring, approval, withdrawal and discard; own-project preservation; and their
neighbours: authoring, withdrawal, authority, discovery, promotion, P2b review, library, D13a, A6a, A1, A3 conversion
and corrections, A4 data fields, A5 agents and lifecycle, and the whole V6d file.

### 6.4 Broad coverage, from the successful exact-head attempt **[CI]**

Run 49664553880, attempt 2, on merge `5a4caec`:

| Item | Result | Expected |
| --- | --- | --- |
| Composer | 1,611 | 1,611 |
| composer-core | 1,104 | 1,104 |
| Authority | 421 passed, 3 skipped | 421, 3 skipped |
| Experimental | 946 passed, 5 skipped | 946, 5 skipped |
| Web | 109 passed, 4 skipped | 109, 4 skipped |
| Smoke and product | 131 | 131 |
| Agent mode | 90 | 90 |
| Local-only | 59 | 59 |
| Real local agent | 10 | 10 |
| Protocol P0 | baseline unchanged | unchanged |
| S3 validators | MCP 146 (1 not applicable), A2UI 166, AG-UI 128, all passing | passing |
| Strip ratio | 1.0803 | 1.08 |
| Overview ratio | 1.5755 | 1.58 |
| Prepared-gates artifact | matches its lock | — |

**Hosted-AI-off was skipped on the PR in every run. It did not pass; it did not run.**

The performance thresholds and the watch range are unchanged: no spec and no helper differs from main, and the
Playwright configuration differs only by the two changed lines that add the A6.1 spec. The strip ratio has ranged from 0.98 to
1.11 and the overview ratio from 1.57 to 1.68 across the five attempts.

---

## 7. Scope and isolation

**[E]** unless marked. Evidence: `isolation/scope.txt`, `isolation/default-artifact.txt`,
`identity/identities-before-verdict.txt`.

- **The only non-documentation changes since the previously reviewed candidate are the four named files:**
  `runtime.ts` (+12 −2), `project-registry.ts` (+19 −4), `project-registry.test.ts` (+81 −2) and `a6-1-f1.test.ts`
  (new, 259 lines).
- **Nothing protected changed**, against main and against the previous candidate: `packages/`, `apps/authority`,
  `apps/agent`, `apps/web`, `apps/composer-runner`, `.github/`, the lockfile, the manifests, the Next configuration, the
  build scripts, `projects.ts`, `storage.ts`, `context.ts`, `authority.ts`, `withdrawal.ts`, `project-records.ts`,
  `device-data.ts` and the protocol baselines all show zero changed files. So there is no change to foundational
  packages, the definition schema, the loader, hashes, runtime identity (`r1a-3`), prepared-gates locks, server
  authority, storage schemas, envelopes, dependencies, workflows or baselines.
- **The default artifact matches main.** Built from both in one directory: 30 files each, 27 byte-identical, and
  `404.html`, `index.html` and `index.txt` equal once the build id and one per-build 21-character key are normalized.
- **All 123 isolation markers hold**: `check-default-artifact: 30 files clean of 123 markers`, locally on both builds
  and in CI.
- **Experimental and local-only isolation hold.** `check-experimental-deploy: configs and artifact pass` locally. From
  CI: "out-local carries all 4 runner markers; out-experimental carries none" **[CI]**.
- **The registry helper is in no shipped artifact.** None of `addProjectEntry`, `commit-unconfirmed`, `could not be
  confirmed`, `project-registry`, `approvedToStore` or `unopenedOf` appears in either default artifact; the registry's
  names and words do not appear in the experimental artifact either.
- **Production is unchanged**: version `ce724afc` at 100% on deployment `00a28c84`.
- **No saver, restorer, binding, journal or persistent restore report was introduced.** The added production lines name
  none; the module header's sentence about A6.3 is prose.

---

## 8. Retained observations

Not reopened. All stand as recorded in the original review and in `A6-DECISIONS.md` section 6:

- The last-writer-wins multi-tab limitations.
- Historical withdrawals and their inherited wording.
- The earlier builds' draft-loss behavior.
- `createProject`'s silent failure.
- The connected Sample's origin observation.
- **The V6d failure's cause, not established**, now joined by the same observed state in `composer-playground.spec.ts:561`
  at A2UI 1.0 (section 5.3).
- The six before-A6.2 and six before-A6.3 architectural checkpoints, with the registry commit-uncertainty qualification
  on before-A6.3 questions 2, 3 and 5.
- All previous exclusions, accessibility obligations and performance watches.

Added by this review, for a later separately authorized change and not for A6.1:

- **The `showOlderPages` helper's read-then-toggle race** (inherited; the V6c test was fixed for it, the shared helper
  was not).
- **CI uploads no failure artifacts** (inherited workflow path).
- **The `JSON.stringify` identity is key-order sensitive** (fails safe; belongs to the before-A6.2 serialization
  checkpoint).

---

## 9. Findings

| Class | Finding |
| --- | --- |
| Blocking | None |
| Should-fix | None |
| Optional | **T-1, T-2:** two unit-test gaps on correct code (6.2). **D-1:** the failed CI attempts are disclosed in the PR description but not in `A6.1.md`, whose section 16.7 cites only the run at `5cb1ddb`; a later documentation-only note could cite this folder |
| Inherited | The older-pages helper race; no CI failure artifacts; intermittent first-attempt failures in the experimental suite |
| Unexplained | `composer-playground.spec.ts:561` at A2UI 1.0; `composer-v2-stage.spec.ts:265` at 0.9.1 |
| Deferred | Everything in section 8 |

---

## 10. Discrepancies, harness errors and limitations

**Discrepancies**

- My first pass counted 25 checksum files under `docs/`, 16 of them verifying. It had extracted only
  `d1-publication/`, and nine older files are relative to their parent folder. A full extract gives 26 of 26; the line
  "SHA256SUMS files under docs: 25; verifying: 16" in the two identity files is that first pass's count and is
  superseded by this one.
- D-1 above.
- No other figure in the request differed from what I measured or read.

**Harness errors**

- A `sed` call received an empty line number because CI uses the dot reporter, which prints no per-test mark; I read the
  numbered failure blocks instead.
- Probe R6's first version read the authority through the wrong reader in case 2 and printed only availability; it was
  corrected, the parser case was extended and case 12 was added, then it was re-run on both candidates.
- The first write of `identity/production.txt` failed on shell quoting and recorded no deployments; it was rewritten.
- My probe of the disclosure race measured 0 ms between Build's frame and the reopened disclosure. Its timer may have
  been starved while the page rendered, so the figure shows the order, not a precise interval.

**Limitations**

- **No failure artifacts exist**, so no CI failure's cause could be established from evidence. Two are explained only by
  signature and an earlier record; two are not explained at all.
- **The disclosure race was not reproduced**, and the unexplained failures were not reproduced under load or otherwise.
- **Multi-tab behavior** was probed with injected storage changes, not two real tabs.
- **The local-only artifact was not built here**; that isolation rests on CI.
- **Main's experimental build was not rebuilt** for this review; that the failing paths are inherited rests on those
  files being identical to main.
- **Broad suites were not re-run locally in full**; the web, smoke, agent, local-only, real-agent, authority and
  protocol results are CI evidence from attempt 2.
- **No skill script was installed or run.** The original review's text-only skills record stands; nothing further was
  consulted for this narrower review.

**Other sessions' work.** The remote refs at the start and before the verdict are identical (`identity/`). This review
pushes only to `claude/beautiful-hamilton-si4cqr`, creates no pull request and changes nothing else. Run 49664553880
was read again before the verdict: attempt 2, success, at the revised candidate; no further CI was started.

---

## 11. What this folder holds

| Path | Contents |
| --- | --- |
| `REVIEW.md` | This review |
| `identity/` | Identities at the start and before the verdict, remote refs at both times, every checksum file verified, production, the PR description as read |
| `probes/` | The identity script, the two new unit probes and their configuration, the hashes of the reused original probes, the mutation runner, the artifact comparison, the browser probe |
| `results/` | Probe outputs on both candidates, mutant outputs, failing-first runs, unit, typecheck and browser logs |
| `ci/` | Cleaned logs of all five test-job attempts and protocol P0, the failure extract, the run history, the earlier failures and the earlier disclosure failure |
| `isolation/` | The scope of the corrections and the default-artifact comparison |
| `SHA256SUMS` | Checksums of every other file here |
