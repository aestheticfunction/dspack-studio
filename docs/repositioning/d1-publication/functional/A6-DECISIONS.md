# A6: the owner's decisions on the architecture record

**A decision record, separate from the architecture.** The architectural reconciliation
([A6-ARCHITECTURE.md](A6-ARCHITECTURE.md), checkpoint `2e8f105`) and its research evidence
([a6-architecture-evidence/](a6-architecture-evidence/)) are preserved **unedited**. This record states what the product
owner decided on that record's section 13, with the owner's qualifications, and what was authorized. It records
decisions only; what A6.1 implemented is in [A6.1.md](A6.1.md).

| | |
|---|---|
| Decided on | The architecture record at `2e8f105` (branch `claude/zen-cerf-guson4`), over `main` at `1f44d45` |
| Disposition | The overall direction is **accepted, with the qualifications below** |
| Authorized | **A6.1 only**: "Foundations — truthful and safe states that exist today" (section 4) |
| Not authorized | A6.2 and A6.3, each needing a separate authorization; any merge, deployment, activation of experimental functionality, hosted AI, paid model call or package release |

## 1. The direction adopted

The architecture avoids a definition-schema change, a runtime identity transition, the migration of existing records
and the invalidation of existing composition identities. The owner adopts that direction.

## 2. Decision register (A6-ARCHITECTURE.md, section 13)

Every decision below is **adopted**. A decision about a later increment sets architectural direction only; it does not
authorize implementation.

| # | Decision | Owner's disposition and qualifications | Increment |
|---|---|---|---|
| A6-D1 | How finalized content is represented apart from approval | **A-1.** Preserve the internal definition representation; separate finalization and approval in the surrounding model | A6.1 (presentation); all |
| A6-D2 | The words for a finalized version nobody approved here | Presentation derived from **authority**, not from a restore marker. **Distinguish an unavailable authority from an empty authority record** | A6.1 |
| A6-D3 | The portable integrity hash | Separate portable integrity from runtime identity. `sha256:json-stringify/1` is acceptable **in principle** for Composer's bounded file format. **Before A6.2:** reconcile integrity coverage of finalization metadata and gate-relevant provenance. **Runtime hashing does not change** | A6.2 |
| A6-D4 | The travelling definition omits `status` | Omit the legacy status; finalization is represented explicitly in the file | A6.2 |
| A6-D5 | Where the composition binding lives | The explicit composition binding is added inside an imported project's existing registry source | A6.3 |
| A6-D6 | The stored-record strategy | Preserve existing workspace record shapes; a separate restore record kind in A6.3 | A6.3 |
| A6-D7 | Fix the inherited draft loss first | Correct the inherited draft loss **before** introducing restoration | A6.1 |
| A6-D8 | Items grouped per composition | Versions grouped by composition inside `compositions.items` | A6.2 |
| A6-D9 | Failure granularity | Adopt the proposed granularity. Preserve representable but locally unsupported definitions; refuse malformed compositions by name. **Every duplicate item with the same composition identity is refused**, rather than a winner selected | A6.2 / A6.3 |
| A6-D10 | A bound project with no compositions | Write an empty composition section for a supported bound project with no compositions, so its restored copy remains composable | A6.2 |
| A6-D11 | Release differences | Preserve the saving and receiving base digests and project-level history. Wording describes **a different packaged version of the design system**, not necessarily a different upstream release. **Before A6.2:** reconcile design-system identity matching with genuine version differences | A6.2 / A6.3 |
| A6-D12 | Provenance scope for Pilot A | Carry actual conversion and promotion provenance without inventing historical reports. Receiving-device re-derivation governs. **A malformed or missing required promotion entry must not bypass a gate** | A6.2 / A6.3 |
| A6-D13 | The default reader's block-provenance loss (Q5) | Kept separately deferred. The later Save interaction must disclose the limitations of older and public builds | Deferred |
| A6-D14 | The restore write strategy | Staged restore, payload read-back, registry-last commit and interruption recovery adopted as the proposed direction. **Before A6.3:** establish concurrency and cleanup safety in actual browser storage. (A6.1 adds only the registry write that reports failure, G3) | A6.1 (G3); A6.3 |
| A6-D15 | The export boundary, and withdrawn versions | Adopt the export allow-list. The saver does not read withdrawal, approval, evidence or authority records. Withdrawn versions travel only as finalized content and arrive without approval | A6.2 |
| A6-D16 | PA-3's placement | In the experimental workspace, Import and project Export become **"Restore a copy…"** and **"Save a copy…"**. The default interface is unchanged | A6.3 |
| A6-D17 | Where the persistent report lives | A persistent report in the separate restore record, reached through project details and Compositions | A6.3 |
| A6-D18 | Three increments | Three independently accepted increments: A6.1, A6.2, A6.3 | All |
| A6-D19 | The provenance label | "as recorded in the copy" for travelling provenance | A6.2 / A6.3 |

**Earlier decisions.** PA-1 to PA-4 and PORTABILITY P1, P2, P4 and P6 remain adopted. PORTABILITY P3 and P5 remain
deferred.

## 3. The authorization of A6.1

Authorized, from A6-ARCHITECTURE.md section 15:

- **G1** — authority-derived finalized and approval wording.
- **G2** — preserve stored drafts that cannot be opened.
- **G3** — a registry write that accurately reports failure, unused by production import paths for now.

And, additionally, **a minimal own-project origin safety correction**: an own-project version must never receive packaged
approval, whatever its origin metadata (missing, unexpected or wrongly packaged), enforced at the smallest
workspace-level boundary, without changing the shared eligibility algorithm and without a third origin type.

Not authorized: G4 to G7; any change to the `CompositionDefinition` schema, the loader, runtime composition or
interaction hashes, runtime identity, prepared-gates locks, foundational packages, server authority policy, existing
storage record schemas or envelope versions, dependencies, manifests, the lockfile or protocol baselines; any
stored-record migration. The local runner's `adoptStored` observation stays a separate deferred concern.

## 4. Checkpoints retained for later increments (questions, not tasks)

**Before A6.2**

1. Whether portable integrity should cover finalization metadata and gate-relevant provenance as well as definition
   content.
2. Exact serialization and key-order sensitivity.
3. Design-system identity matching versus differing packaged versions.
4. Precise file-level, section-level, composition-level and version-level refusal rules.
5. Preservation of unavailable stored definitions when saving.
6. Truthful treatment of release history and its bounded length.

**Before A6.3**

1. Actual browser quota and storage failures.
2. Concurrent restores and unrelated registry mutations.
3. Interruption immediately before or after registry commitment.
4. Cleanup of abandoned restore journals without deleting a live restore.
5. Rollback failures and retry behavior.
6. Whether old-build registry writes require an explicit documented concurrency limitation.

No portable writer, validator, restorer, binding, restore record, report, Save or Restore interaction is authorized by
these decisions.

## 5. Exclusions retained

Every earlier deferral stands: R9 before PROJECT-AGENTS P4 or external consumption; native shadcn/ui typed input and
table-text binding; PORTABILITY P3 and P5; PROJECT-AGENTS P3 and P4; C5c; general DSPack interoperability; repository
import; catalog expansion; format 0.2; the existing connected Sample observation; A7, A8 and A9; accessibility and
real-device obligations; the existing Overview performance watch. The legacy default interface is not modernized. No
canonical runtime hashing, new definition schema, migration or runtime transition is introduced.

## 6. The A6.1 review and the authorized corrections (F-1, S-1, S-2)

The independent A6.1 review ([../a6-1-review/REVIEW.md](../a6-1-review/REVIEW.md), `4055ad9`, preserved unedited)
returned **TARGETED REVISIONS REQUIRED**. The product owner accepted that verdict and recorded:

| | Decision |
|---|---|
| Accepted | G1; own-project origin safety; G2's independently verified own-project behavior; G3's existing write behavior; the protected architecture; artifact isolation |
| Authorized | **F-1**: correct the duplicate write of an unopenable finalized version (the Sample: an approval, then a packaged-draft discard). **S-1**: replace `not-listed` with an uncertainty result (`commit-unconfirmed`) and document the registry result contract. **S-2**: correct the unsupported attribution of the V6d failure in `A6.1.md` and the pull request. Nothing else |
| F-1's qualifications | De-duplication by version identity is acceptable only if it preserves all authored content and does not silently resolve conflicting definitions; alternatively, keep a consistent distinction between the loaded approved subset and the full stored list. No additional persistence representation. Identical duplicates are distinguished from conflicting same-key definitions, and the existing refusal or conflict behavior is preserved. No general repair or migration of malformed or conflicting historical records. If broader storage semantics are needed, stop and report |
| S-1's limits | No additional registry write, automatic retry, rollback or deletion; no production consumer; `projects.ts`, `createProject` and both import paths unchanged |
| Retained, not implemented | Historical withdrawals of never-approved versions (restoring one runs fresh checks and records a legitimate new approval for the selected A2UI version); composer-core's terminology; last-writer-wins multi-tab limits; differing-content superseded drafts in inherited multi-tab cases; older-build draft loss; `createProject`'s silent failure; the connected Sample's deferred origin observation; the review's optional and inherited findings and test-coverage and wording notes; the unestablished V6d failure cause |
| Not authorized | Reopening the other accepted findings; a broader storage or authority redesign; self-acceptance, merge, deployment, activation, hosted AI, package publication, A6.2 or A6.3 |

**Qualification added to the before-A6.3 checkpoints** (section 4, questions 2, 3 and 5; a mandatory prerequisite,
not implemented in A6.1): an unconfirmed registry commit must never directly authorize deletion of staged project
content. A6.3 must establish the current registry state by project id, account for concurrency, and define safe
recovery when the state remains unreadable.

The six before-A6.2 and six before-A6.3 checkpoints of section 4 otherwise stand as written. No later checkpoint is
authorized for implementation, and every exclusion of section 5, accessibility obligation and performance watch remains
in force. The next independent review verifies F-1, S-1, S-2 and their immediate regression boundary only.

## 7. A6.1 accepted and closed

The product owner accepted the final targeted independent review
([../a6-1-corrections-review/REVIEW.md](../a6-1-corrections-review/REVIEW.md), `e8ee0fe`, ACCEPT) and authorized the
merge of #193 at its accepted head, its verification and A6.1's documentation-only closure. A6.1 merged as `b0815a4` and
is closed ([A6.1.md](A6.1.md), section 17). Sections 1 to 6 stand as written.

| | Decision |
|---|---|
| F-1 | Accepted. Serialized-content comparison is accepted within the existing storage representation; no canonical hashing or historical repair is authorized |
| S-1 | Accepted. The A6.3 qualification of section 6 remains mandatory |
| S-2 | Accepted. The V6d failure's cause remains unestablished |
| Optional findings | The two unit-test mutation-coverage gaps (T-1, T-2) are recorded and deferred; the accepted tests are not modified to close them |
| CI reliability | The failed CI attempts are recorded in full ([A6.1.md](A6.1.md), section 17.6). A **pre-Pilot A reliability checkpoint** is recorded, not authorized: CI failure-artifact collection and retained screenshots and traces; the intermittent Sample Agents presentation at A2UI 1.0; the inherited disclosure test race; the unexplained stage-height failure; the two optional F-1 coverage gaps. No functional milestone is introduced and the CI workflow is not changed |
| Not authorized | A6.2 and A6.3. **A6.2 requires a separate product-owner decision checkpoint** on section 4's six before-A6.2 questions, and then its own implementation authorization. Section 4's six before-A6.3 checkpoints, with section 6's qualification, and section 5's exclusions are carried unchanged |
