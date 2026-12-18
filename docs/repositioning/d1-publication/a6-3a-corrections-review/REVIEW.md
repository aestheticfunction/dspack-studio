# A6.3a — final independent acceptance review

**Promotion-record safety, with the first correction cycle (F-1 to F-6, L-4, L-5) and the supplemental R-1 correction**

| | |
|---|---|
| Repository | `aestheticfunction/dspack-studio` |
| Pull request | #195, open, **draft**, base `main` |
| **Reviewed commit** | **`217464fbe490de75ed7ab6cfd1558a935cb74cf7`** (branch `claude/loving-albattani-nqim54`) |
| Base and merge base | `fbe5a5ec873183c512ba8c423c8b03e8059b4cda` (`main`) |
| Last commit changing code or tests | `5575b61` (`44df67a`, `1092ebc`, `217464f` change documents only) |
| Original independent review | `7b080a284d01dc01ef00dfd345e9cb133afa0cd6`, preserved in the pull request as `a6-3a-review/` |
| Architecture checkpoint | `64587c753c14517580e3478bdc2bdd8a2da043a1` |
| Reviewed on | 2026-12-18 |
| Reviewer's changes to the pull request | none: nothing was pushed to its branch, commented, merged, deployed or activated |

## Verdict

**ACCEPT — ready for product-owner merge authorization.**

No material defect was found. Every finding the owner authorized for correction (F-1 to F-6, L-4 in its narrow form,
L-5 under F-2, and R-1) is resolved as authorized, the corrections are pinned by tests that fail without them, and the
default artifact, the production configuration and the governing records are unchanged. Two optional test-coverage
improvements are recorded in section 13; neither is a condition of this verdict.

The pull request stays a draft. Merging it, and anything after it, is the product owner's decision.

## 1. What was reviewed, and how

Read in full at the reviewed commit: `A6-DECISIONS.md` sections 11 (D6 and D7), 12 (the owner's dispositions of the first
review) and 13 (the supplemental R-1 authorization); `A6.3a.md` sections 18 and 19; the original review's `REVIEW.md`,
`LIMITATIONS.md` and `README.md`; the source and test differences from the first candidate (`c12c789`) to the head and
from the corrections' head (`a3acba2`) to the head; and the implementer's evidence for failing-first runs, negative
controls, regression and isolation.

Evidence classes used below: **[run]** this review ran it and kept the output; **[CI]** read from the downloaded logs of
the named run; **[read]** established by reading the code or record.

This review did not rely on the implementer's tests alone. It wrote two probes of its own (`probes/`), reran the first
review's probes against the corrected head, ran 33 single-change mutants and three page-level controls, built every
artifact at `main` and at the head, and read production through read-only API requests. What it did not do is in
[LIMITATIONS.md](LIMITATIONS.md).

## 2. Resolution of the findings

| | Authorized requirement (A6-DECISIONS 12.1, 13) | Result at `217464f` | Evidence |
|---|---|---|---|
| **F-1** | Promote and discard keep valid stored entries added since load **and** applicable entries the workspace holds, by one reconciliation shared with the gate; conflicting entries are not silently chosen between; provenance is not removed while a definition of its composition is stored; no automatic repair | **Resolved.** `reconcilePromotions` (runtime.ts:223) is the one mechanism, used by the gate (`promotionState`) and both writers (authoring.ts:79). A conflict is a blocker in the gate and a refusal in both writers. Discard writes the union back before its drafts write and removes an entry only when the removal was stored and no definition of the composition remains | [run] first review's probe B: B8 S1 and S2 now pass on both design systems; this review's probes P, R and T; mutants M14 to M21, M23, M24 all detected |
| **L-4** (narrow) | An ordinary edit from a stale workspace does not store a known promoted composition without its provenance; preferably a truthful refusal with reload guidance; content and provenance preserved; covered in the receiving workspace after a reload | **Resolved.** One exported check, `staleDrafts` (authoring.ts:104), refuses in `createDraft`, `editDraft` and `approveVersion` with "reload this page", writes nothing, and a reload recovers | [run] probe P (edit, new draft, approval; three stale states; both design systems; in session and after a reload); probe Q; mutants M01 to M07 detected |
| **F-2** | The existing gate on the actual final definition before `connection.send`, for unknown state and for known unresolved provenance; again immediately before the outgoing send; early enough not to make or finalize an unneeded version; the existing connected refusal | **Resolved.** Early gate at library.tsx:1472 (before any finalization or numbering), late gate at 1511 on the definition carried, directly before the page's **only** `connection.send` call (1513) | [run] connected spec against the real local runner, 10 of 10; first review's probe K rerun: K2, K3 (both), K4 and K5 now refused with no request leaving; page control PB2 detected by S6 |
| **L-5** | F-2 is not bypassable through versions adopted from the authority without an origin entry; missing origin is not evidence of a packaged version | **Resolved.** `promotionBlockersToSend` (runtime.ts:297) grants the packaged exemption only when the origin says packaged **and** the content equals a packaged entry; every other consumer of the exemption is unchanged | [run] probe S with the real `adoptStored`: packaged passes; adopted, forged-origin and look-alike versions are held; mutants M26, M27, M28 detected |
| **F-3** | One more gate evaluation immediately before the authority update, keeping the first; no claim of transactional isolation; recorded approvals and withdrawals untouched | **Resolved.** library.tsx:1394, directly before `authority.update` (1396) | [run] corrections spec F-3 on both design systems and both A2UI versions; page control PB1 detected by all four; the first review's V1 rerun shows the added read (three reads before the write, two at the candidate) |
| **F-4** | The discard outcome is shown and announced when the only composition is removed | **Resolved** in the gallery's empty state (library.tsx:3939). See section 8 for the unreachable canvas branch | [run] first review's U4 rerun: notice visible, `role="status"`, announced; R-1 spec F-4 at two widths; page control PB3 detected by 12 tests |
| **F-5** | A persistent workspace whose adapter becomes inaccessible is not turned into a session-only one; a promotion whose provenance cannot be saved is refused | **Resolved.** authoring.ts:315 refuses when the write fails and the library was loaded from a store | [run] first review's V4 rerun: nothing made, nothing stored, nothing after a reload; probe T; mutant M25 detected |
| **F-6** | Four copy corrections, including the Agents hint in `project-agents.ts` | **Resolved** | [run] first review's U5 rerun (the sentences as shown); mutant M32 detected; [read] the four strings |
| **R-1** | `createComposition` and `storeConversion` reuse the existing L-4 check; failing first for both writers on both design systems; legitimate workflows unaffected; every draft-writing path respects the invariant | **Resolved.** new-composition.ts:123 and conversion.ts:214 call the same `staleDrafts`; no second mechanism | [run] probe P for both writers; failing-first reproduction (section 9); mutants M09 to M13 detected; 86 existing New composition and Convert browser tests pass |

## 3. Provenance across all seven draft-writing paths

The inventory was taken independently by searching the workspace for writes of the drafts record: `createDraft` (authoring.ts:150),
`editDraft` (179), `discardDraftVersion` (216), `promoteBlockDraft` (316), `approveVersion` (386), `createComposition`
(new-composition.ts:125) and `storeConversion` (conversion.ts:222). There is no eighth. The implementer's inventory test
locks the same seven by the same search.

This review's probe P ran every writer from a workspace that is out of date in three ways, on both design systems
(42 cases), and asked the same question each time: **after the operation, is any stored definition of a promoted
composition without its entry, and can it be approved, here or after a reload?** [run, 116 of 116 with probes Q to T]

| Stale state | `createDraft`, `editDraft`, `approveVersion`, `createComposition`, `storeConversion` | `discardDraftVersion`, `promoteBlockDraft` |
|---|---|---|
| Another workspace discarded X with its entry | Refused with reload guidance; nothing written; X stays discarded | Proceed; X is written back **with** its entry (the union) |
| The stored record names a different block for X | Refused; nothing written; the gate in this workspace holds X with the conflict sentence | Refused; nothing written |
| X's entry alone left the stored record | Refused; nothing written | Proceed; the entry is written back |

In no case was a promoted composition stored by the product without its provenance, and in no case was X approved in
the stale workspace or after a reload where the stored state was the product's own. Two behaviours in this table are
inherited or authorized, not defects; they are I-1 and I-2 in section 13.

## 4. Placement of the shared check, and legitimate workflows

**Placement.** In each of the five writers that use it, `staleDrafts` runs after the writer's last `await` and before its
first write [read], so nothing another tab does while the writer waits is missed:

- `createDraft` and `editDraft`: before the drafts write (authoring.ts:148, 177).
- `approveVersion`: after the late gate's `await` and synchronously before the versions write, on the approved draft
  **and** every other draft the cleanup stores (382).
- `createComposition`: after `await validated(...)`, before the drafts write (new-composition.ts:123).
- `storeConversion`: after its `await` and its read of the conversions record, before either write, so a refusal leaves
  no conversion record behind (conversion.ts:214).

Mutants that move the check before the await in either R-1 writer (M11, M12), after the conversions write (M13), or drop
either half of approval's list (M07, M08) change behaviour; all but M08 are detected by the implementer's suites, and M08
by this review's probe R2 (O-1 in section 13).

**Legitimate workflows.** The check returns without refusing when the workspace holds no promotion, has no store, or the
record cannot be read (the gate, not this check, governs that state) [read]. Probe Q confirms [run]: a current workspace
edits, creates, converts, promotes, discards and approves as before; a workspace that merely missed an entry **added**
elsewhere is not refused; a project that never promoted anything is never refused; with the record unreadable, edits,
new compositions and conversions are still stored while approval and promotion are refused and the record's bytes are
unchanged; with no device storage the session-only behaviour is unchanged; and after any refusal a reload lets the same
action succeed. In the browser, 86 existing tests of New composition and Convert a screen (`composer-a3-conversion`,
`composer-a3-corrections`, `composer-d13a`, `composer-a5-agents`) pass at the head [run], and the full experimental suite
passes in CI [CI].

## 5. Connected Send and protocol approval

**Send.** One transmission path exists: the single `connection.send` call in `sendNow` [read]. It is gated twice by
`promotionBlockersToSend`, before anything is finalized or numbered and immediately before the call. Against the real
local runner with outgoing requests observed [run]: a resolved version is sent; a draft and a finalized version over an
unreadable record are refused and nothing leaves; a finalized version with unresolved block items is refused; a
genuinely packaged Sample version is sent as before; a refusal comes before a draft is made final or a next number is
made; a record damaged during preparation is refused at the late gate; and Send is not offered for an unresolved draft.

The first review's K6 injects its damage as the request leaves the page, after the late gate has passed; the version is
then sent. That is the case the owner excluded ("no claim that the client can prevent a storage change after a request
has been transmitted"), and the implementer's connected spec records it without asserting it. Not a defect.

**Protocol approval.** The first gate is kept (through eligibility) and a second runs directly before
`authority.update`. The first review's V1 injects its damage inside the authority's own write, after the second gate has
read the record; the approval is then recorded, the version is not offered to agents while the record is unreadable, and
it is offered again once the record is readable. That is the transactional boundary the owner declined to claim
("no claim of transactional isolation between browser storage and authority persistence"). Not a defect. The window the
first review reported, the whole of the eligibility evaluation, is closed: the implementer's F-3 test damages the record
in that window and nothing is recorded, and removing the gate (PB1) makes all four of those tests fail.

## 6. Existing approval, withdrawal and provenance records

- `authority.ts`, `withdrawal.ts`, `eligibility.ts`, `storage.ts`, `discovery.ts`, `session.ts`, `connected.ts` and
  `context.ts` are unchanged from `main` [run, by diff].
- The first review's probes A (38 of 38) and C (76 of 76) pass at the head [run]. They assert, for every unreadable
  state, that the promotions record and the authority's approvals **and withdrawal** are byte for byte unchanged, that a
  withdrawn approval stays withdrawn through damage and recovery, and that recovery changes no record.
- A refused operation writes nothing: asserted by store snapshot in every refusal of probes P to T [run]. No `.preserved`
  copy is made and an unreadable record's bytes are never replaced.
- In the page, an approved version over an unreadable record keeps "Approved on this device", its use by agents is
  suspended rather than withdrawn, and Try again restores it (first review's U1 and U2 rerun) [run].
- No migration and no automatic repair exist in the change [read].

## 7. The existing test's fixture change, and the overlapping NC11 and C8 protections

**`promotion.test.ts`** is the only pre-existing test file changed (12 lines). Its fixture forged an entry in the page's
copy only; under the corrected rule that is a conflict, not the state the test names, so the fixture now writes the same
forged entry to the store. The original assertion (`toEqual([expect.stringContaining("is not available")])`) is
unchanged, and one assertion is **added** for the page-only forgery ("name different blocks"). No assertion was removed
or weakened [read]. At the first candidate's source, 1 of its 7 tests fails; at the head, 7 of 7 pass [run]. The change
makes the fixture mean what it meant before; it does not relax the test.

**NC11 and C8.** Discard removes X's entry only if the draft's removal was stored (`gone && written.ok`, the original
NC11 protection) and no definition of X remains stored (`!storedDefinitionOf`, the F-1 protection, C8). When the drafts
write fails the draft is still stored, so C8 alone already keeps the entry: with respect to the invariant the two
overlap. This review confirmed it independently [run]: removing NC11 alone (M22) fails no test in the implementer's
suites or in this review's probes; removing C8 alone (M21) fails 2; removing both (M23) fails 3 in the implementer's
suites and 4 in the probes. The implementer disclosed the same result and kept both guards. That is the right outcome:
NC11 is kept as defence in depth, the pair is pinned, and neither guard can be removed together with the other unnoticed.

## 8. What the designer sees

Read from the page at the head at both A2UI versions, or from the writers' own results where noted [run]:

- **Stale refusal** (the writers' results in probe P; shown in the page by the R-1 spec's tests). "This project's block
  information changed in another tab or window after this page loaded. Reload the page to see what is saved", with what
  was not done ("This change was not saved", "No draft was made", "No composition was made", "the draft was not made",
  "Nothing was made", "Nothing was discarded"). It says what happened, that nothing was written, and the one action that
  recovers; the action works (probe Q).
- **Conflict.** "This page and this project's saved block information name different blocks for this composition, so
  Composer can't tell which block's items apply. Reload the page to read what is saved." Neither side is chosen.
- **Unreadable record.** "Not approved: this project's block information can't be read, so Composer can't tell whether
  this composition was made from a block with items to resolve." One "so", no "Not approved: nothing was approved", a
  lower-case clause after the protocol refusal's colon. The inspector note keeps Try again, which is reachable and
  operable by keyboard and announces both outcomes.
- **Send.** "Not sent: …" before anything changes; "v6 is final on this device, and was not sent: …" when the late gate
  refuses after finalization, which tells the designer truthfully that the version exists here and did not leave.
- **Agents.** For an unknown state the hint is "Nothing in this composition changes this. Reload the page to read this
  project's block information again", so it no longer implies the composition was promoted or that resolving block
  actions repairs the record.
- **Promotion over a lost adapter.** An alert: "its block information could not be saved on this device, so nothing was
  made".
- **Empty project.** After the only composition is discarded the gallery's empty state shows the outcome notice above
  "No compositions yet" and announces it.

**The unreachable canvas notice.** The canvas's own empty branch also carries the notice, but a project with no
composition always opens on the gallery, so that branch is not reached. Under the review's terms this needs no
correction if the gallery presents the intended notice consistently, and it does: the R-1 spec's F-4 tests (wide and
narrow, both design systems, both A2UI versions: 8) and the corrections spec's F-4 tests (4) pass, the first review's U4
passes in both of its cases (the only composition discarded; others remaining), and all 12 implementer tests fail when the gallery's notice is removed (PB3). I-4.

## 9. Test integrity

**Units at the head [run].** `pnpm test` exits 0: Composer 2,058 in 111 files; composer-core 1,104; authority 421 with 3
skipped; block-bench 305; and every other package passing. `pnpm -r typecheck` exits 0. The same totals appear in CI.

**Failing first, reproduced [run].** With the head's tests run against earlier source:

| Tests | Source | Result |
|---|---|---|
| `a6-3a-r1` and `a6-3a-r1-await` | the corrections' head, `a3acba2` | 16 of 39 fail (12 of 35, and 4 of 4), all by assertion |
| `a6-3a-corrections` | the first candidate, `c12c789` | 27 of 38 fail (one by a missing export, as the implementer disclosed) |
| `promotion.test` | `c12c789` | 1 of 7 fails |
| `a6-3a-promotion-safety` | `c12c789` | 98 of 98 pass: the first round's guarantees were not rewritten |

These match the implementer's record. The tests fail for the reason they name, not because a symbol is missing (with the
one disclosed exception).

**Negative controls.** The implementer's final unit run has 40 controls, 39 detected and NC11 alone not detected (section
7); the first run of R-1's controls, with one undetected placement control, is kept as run, with a truthful note that the
moved code is synchronous and so not observable, and with the two replacement controls that are [read]. This review's
own campaign [run]: **33 single-change mutants, 30 detected by the implementer's suites.** The three that are not:

| Mutant | Meaning | Assessment |
|---|---|---|
| M22 | NC11 alone | Equivalent with respect to the invariant while C8 stands (section 7). Not a gap |
| M08 | Approval's stale check omits the draft being approved | Behaviour at the head is correct and is detected by this review's probe R2 (2 failures). A coverage gap: O-1 |
| M33 | `samePromotion` ignores the Build source | Behaviour at the head is correct and is detected by this review's probe W (3 of 4 fail under the mutant). A coverage gap: O-2 |

**Page-level controls [run].** Three protections removed from `library.tsx` in one rebuilt pair of artifacts: the F-3 gate
(4 tests fail), the late Send gate (S6 fails), the gallery's notice (12 tests fail); the other 40 and 9 tests pass. The
implementer's six page controls and three R-1 browser controls report the same detections [read].

**Browser at the head [run].** The three A6.3a specs at both A2UI versions, 56 of 56; the connected spec, 10 of 10; the
first review's page probes, 20 of 20, and connected probes, 8 of 8; 86 legitimate-workflow tests. No retry was needed in
any run.

**Exact-head CI [CI].** Run 50201282011 at `217464f` and run 50192325528 at `5575b61`, both `pull_request` runs on #195,
attempt 1, concluded success: `test` success with every step passing, `protocol-p0` success ("baseline unchanged"),
Workers Builds success. **`production-hosted-ai-off` is skipped, not passed**, as on every pull request. Both runs: units
as above; web 109 passed and 4 skipped; smoke 131; agent mode 90; experimental **1,002** passed and 5 skipped;
local-only 69; real agent 10; no failed, flaky or retried test; `check-default-artifact: 30 files clean of 123 markers`;
`out-local carries all 4 runner markers; out-experimental carries none`. All 11 runs on the branch are attempt 1 and
successful: no rerun was used to get a pass.

**Performance [CI].** Limits are unchanged in `e2e/composer-v5-drawing.spec.ts` (strip 1.35, Overview 2.1), and that file
is unchanged from `main`.

| Run | Strip | Overview | Against the existing 1.40 to 1.70 watch range and 2.1 hard limit |
|---|---|---|---|
| 50192325528 at `5575b61` | 1.0751 | **1.7005** | Just above the watch range; below the hard limit |
| 50201282011 at `217464f` | 1.0589 | **1.7148** | Just above the watch range; below the hard limit |

Both are **watch excursions, not limit failures**: the test passed in both runs, as the hard limit defines. They are
recorded, as the 1.714 on `main` already is. This review recalibrates neither figure. `A6.3a.md` records the first; the
second belongs to the run of the final documents-only commit and so could not be recorded in it. The change touches no
rendering code [read]. Whether repeated readings at the top of the range call for attention is for the existing
performance watch, not for this checkpoint.

## 10. Artifact isolation, production configuration, activation

- **Default artifact [run].** Built at `main` and at the head in one directory: 30 files each; 27 byte-identical; `404.html`,
  `index.html` and `index.txt` differ only in the build id and one per-build key. `check-default-artifact` reports 30 files
  clean of 123 markers at both. Eleven strings of A6.3a, its corrections and R-1 (ten of them new in this pull request)
  occur in **no** file of the default artifact at either commit, and all eleven in the experimental and local-only
  artifacts at the head.
- **Experimental artifact [run].** Three chunks carry the changed workspace code; two more differ only by an embedded
  build time; `out-local` carries all four runner markers and `out-experimental` none.
- **Changed files [run].** Outside `docs/`, 19 files, all within the experimental workspace, its tests and fixtures, four
  browser specs and two Playwright configurations (additions to `testMatch` only). Unchanged: every `wrangler` file,
  `.github`, `packages/`, the authority, runner, agent and web apps, Composer's `app/` and `lib/`, the lockfile and every
  package manifest.
- **Production [run, read-only].** `wrangler.jsonc` keeps `HOSTED_AI: "off"` and serves `./apps/composer/out`. At
  2026-12-18T03:11Z the active deployment was `ca948f8a-982a-4a63-acbd-d7f621a86a83`, created 2026-12-16T17:48Z, serving
  version `8135182a-e55d-46ad-8595-d2a7e9a7d09c` at 100%. The versions uploaded by this branch's Workers Builds are in no
  deployment, and no deployment has been created since.
- **Activation.** Nothing in the change adds a flag, a route, a default or a configuration value that turns the
  experimental workspace on [read].

## 11. Governing records, earlier reviews, deferred obligations

- **The original review** is in the pull request as `a6-3a-review/` with the same git tree as at `7b080a2`
  (`b8d710f9…`); its 68 checksums verify [run].
- **Every manifest [run],** from a clean extract of the head: 38 manifests, 37 verify in full, 2,181 of 2,182 entries. The
  one exception is inherited and already acknowledged (`a6-2-evidence/main-ci-failure`, 27 of 28: a log that was never
  committed), unchanged by this pull request.
- **Earlier reviews [run].** Of the 38 review directories at the head, 36 have the same tree as on `main`,
  `a6-2-corrections-review` the same as at `85399eb`, and `a6-3a-review` the same as at `7b080a2`.
- **Architecture [run].** `A6.3-ARCHITECTURE.md`, its evidence, `A6-ARCHITECTURE.md`, `A6.2-ARCHITECTURE.md`, `A6.2.md`,
  `A6.1.md` and `A5.md` are identical to the checkpoint `64587c7`.
- **Decisions and records [run].** `A6-DECISIONS.md` is appended to only (no line removed since the first candidate).
  `A6.3a.md` before section 18 changes only its status line and two table rows; section 18 is unchanged since `a3acba2`.
  The first round's evidence is unchanged since `c12c789`, and the corrections' since `a3acba2`.
- **Deferred obligations [read]** are restated unchanged in `ROADMAP.md` 7.38 and 7.39: the seven A6.3b reconciliation
  checkpoints; the pre-Pilot A reliability checkpoint's six items; L-2 as a separately authorized authorization-safety
  obligation; the registry commit-uncertainty and saver-qualification rules; L-1, L-3 and L-6 as retained. A6.3b is not
  begun: no multi-tab coordination, storage event, lock or synchronization was added [read].

## 12. Discrepancies between the record and what was found

None. Every count, commit, run and result this review checked in `A6.3a.md` sections 18 and 19 and in `ROADMAP.md` 7.38
and 7.39 matched what it measured or read.

## 13. Classification of everything observed

### Material defects

**None.**

### Optional improvements (not conditions of acceptance)

| | Observation | Why it is optional |
|---|---|---|
| **O-1** | No test in the pull request fails if `approveVersion`'s stale check stops covering the draft being approved (M08). The case: another tab discards X while X's own approval is waiting | The code is correct and this review's probe R2 demonstrates it: the approval is refused with reload guidance and the versions record is untouched. A focused regression test could be added with a later change; the probe is offered in `probes/` |
| **O-2** | No test fails if `samePromotion` stops comparing the Build source (M33) | The code is correct (probe W). The fields matter only when one composition is promoted twice from the same block version through different Build expansions |
| **O-3** | The stale refusal names "another tab or window" as the cause | True for every state the product itself produces. A record changed by other means would receive the same sentence; the guidance (reload) is correct either way |

### Inherited limitations (accepted or retained by the owner; unchanged)

| | Limitation | Basis |
|---|---|---|
| **I-1** | A stale **discard** or **promotion** writes back a draft that another tab discarded, with its entry | The authorized union ("applicable entries the workspace holds that the stored list lacks") and last-writer-wins, which the owner did not ask this change to resolve. Provenance is never lost; a discard in one tab can be undone by a stale write in another |
| **I-2** | A stored definition whose entry was removed by something other than the product is not repaired by the five refusing writers; after a reload it is treated as the stored record says | "No automatic repair or migration" (12.1) |
| **I-3** | L-1 (a writer landing after approval's late gate), L-3 (the generic writer's internal read; the gate's read precedes a further await), L-6 (accessibility observations, under A8) | Retained in 12.2. The first review's probe B still shows B7 (L-3) as it did |
| **I-4** | The canvas's empty-project branch carries a notice that cannot be reached | Section 8; no correction required while the gallery presents it consistently |
| **I-5** | The in-flight cases: a record damaged after the late Send gate or inside the authority's write | The owner's two explicit non-claims (F-2, F-3) |
| **I-6** | One inherited manifest at 27 of 28 | Acknowledged before this work; unchanged |

### Already deferred obligations (not part of A6.3a)

The seven A6.3b reconciliation checkpoints, including multi-tab coordination; the six pre-Pilot A reliability items;
L-2, in-flight reference authorization and resolution, as a required and separately authorized pre-Pilot obligation; the
Overview readings as a performance watch.

Nothing in this review recommends widening the accepted architecture.

## 14. Verdict

**ACCEPT — ready for product-owner merge authorization**, for pull request #195 at
`217464fbe490de75ed7ab6cfd1558a935cb74cf7`.

This verdict applies to that commit only. A later commit on the branch is not covered by it.
