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

## 8. A6.2: the portable file contract decided, and its implementation authorized

The product owner accepted the A6.2 architecture checkpoint ([A6.2-ARCHITECTURE.md](A6.2-ARCHITECTURE.md),
`0268b9bbab4dbee56af0b3a75e72db1c615335e4` on `claude/zen-cerf-guson4`, preserved unedited with
[its evidence](a6-2-architecture-evidence/)), **including all six recommended decisions, with the qualifications
below**. Sections 1 to 7 stand as written; the architecture records are not rewritten.

| | |
|---|---|
| Decided on | The A6.2 checkpoint at `0268b9b`, over `main` at `b0815a4` |
| Authorized | **A6.2 only**: the portable file contract, the pure saver, the strict validator and the stage-zero restore planner, as pure functions, unexposed |
| Not authorized | A6.3; any merge, deployment, activation of experimental functionality, hosted AI, paid model call or package release |

### 8.1 The six decisions, with the owner's qualifications

| # | Decision | Qualifications |
|---|---|---|
| **A6.2-D1** Integrity | Adopt the per-version `contentHash` and the per-composition `itemHash` as specified. The item manifest covers the composition's identity, the ordered list of version numbers and content hashes, `finalized`, and both provenance entries. **No section-level hash** | State explicitly that three things are **not detected** by these checks: a whole item's deletion, a change to the section's metadata, and a deliberate alteration followed by recomputing the hashes. A whole item's deletion **may be accidental**; it is not to be described as always a deliberate edit. The hashes establish that serialized content matches within their defined coverage. They do not establish authenticity, approval, verified provenance or that the project file is complete |
| **A6.2-D2** Serialization | Adopt `sha256:json-stringify/1` exactly as the addendum specifies (its section 5.3). Runtime composition and interaction hashes are unchanged. Reproduce all 17 deterministic vectors and every hash of the complete Astryx and shadcn/ui fixtures | **Explicit portable-contract safeguards for non-finite parsed numbers**, numeric overflow such as `1e400` included, which must never silently become `null` in serialization. **Version identities stay unambiguous and exactly representable**: unsafe integers are examined and values that cannot be represented faithfully are refused. ECMAScript's key ordering, duplicate-member interpretation, number and Unicode semantics are kept and **documented**; no claim of raw file-byte integrity. No canonicalizer; no change to the foundational parser. If representing an existing definition faithfully would need a foundational change, stop and report |
| **A6.2-D3** Design-system identity | Exact vocabulary-name matching: `astryx` corresponds to `Astryx`; `shadcn` to `shadcn/ui` | The existing shared project parser still decides whether the travelling vocabulary and profile can be read. A difference in upstream version, DSPack format label or packaged base digest **alone** is no reason to refuse a file that parser accepts. This is not support for every future DSPack format or for arbitrary design systems. Compositions are planned against the **receiving** build's packaged contract. The real pre-F2 and post-F2 shadcn/ui fixtures are used |
| **A6.2-D4** Refusal granularity | Section 8's disposition matrix: the shared parser's whole-file refusals unchanged; invalid metadata refuses the section; a malformed or damaged item refuses that composition; **every** item sharing a duplicate composition identity is refused; a representable but locally unopenable definition is retained; a malformed conversion entry is refused without refusing its composition unnecessarily; a promotion entry that cannot be represented safely refuses the whole composition | Duplicate identities are checked **before** valid items are selected. A shaped item's hashes are checked **before** its semantic rules. A malformed promotion entry must never let finalized versions arrive outside their applicable gate. The planner reports only proposed content and refusals, with `state: "planned"`. It runs no design checks, writes no evidence and evaluates no approval |
| **A6.2-D5** Saving stored content | Read exactly four scoped records through the existing record reader: `versions`, `drafts`, `promotions`, `conversions`. The loaded library is not a source of authored content. Openable and unopenable definitions are both preserved | The refusal and qualified-save matrix as proposed: identical historical duplicates may be written once, with a note, the stored records unchanged; a genuinely identical leftover draft and finalized copy may be written as finalized, with a note; **differing same-key definitions stop the save** (no winner is selected); broken version rules stop the save; unreadable authored-content or promotion records stop the save; an unreadable `conversions` record permits a **qualified** save without that provenance; unavailable release history permits a **qualified** save with the incompleteness flag; withdrawn finalized versions travel as content without any withdrawal record being read. **The saver never returns a section its own strict validator refuses.** No repair, migration, recovery editor or partial omission of authored content. A6.3's interaction must disclose every qualification before the download |
| **A6.2-D6** Release history | `baseSha256` is the saving build's packaged digest. `previousBases` holds distinct earlier saving digests in order of first appearance; at most eight, keeping the first and the last seven of the ordered retained sequence. `previousBasesIncomplete: true` when history is known to be missing or truncated; once set, it is carried forward | Returning to a digest already encountered does not create a new historical occurrence. The history is bounded, unsigned and "as recorded in the copy". It is not a complete travel log, nor a claim about which build created, checked or finalized any composition |

### 8.2 The three departures from the original architecture, confirmed

1. **No change to `app/project-portability.ts`.** The planner reads the additive section from the same file text the
   shared parser accepted.
2. **A malformed promotion entry refuses the entire composition**, not only its draft.
3. **A save stops** when authored content or gate-relevant provenance cannot be faithfully represented.

Format 0.1 and every A6a reader behavior are preserved. The public and experimental exporters continue to write no
compositions until A6.3.

### 8.3 The implementation boundary

Only the pure functions of the addendum's section 9 (`portableHash`, `itemHash`, `historyForSave`,
`buildCompositionsSection`, `validateSection`, `planRestore`), isolated under `apps/composer/experimental/`, unexposed:
no interface, state, workspace or shell module invokes them, and they are not shipped in the default artifact nor wired
into experimental or local-only behavior. The research prototype informs but is not an acceptance oracle; production
code and failing-first tests are written independently. Hashing is asynchronous and browser-compatible without
changing the specified serialized values. The planner invokes the unchanged shared parser, reads the section from the
same accepted text, reinserts the legacy status from explicit finalization, preserves receiving-runtime identity where
the loaders agree, reports locally unopenable definitions without dropping them, mints no project id, produces no
approval, withdrawal or check evidence, and touches no persistence, authority, network or runtime execution. Existing
vocabulary, flows, kept-screen provenance and block-provenance handling are not weakened, and whatever A6.3's existing
restoration paths need stays available without silent omission. File assembly, download, persistence and interface
are A6.3's.

**Unchanged:** `app/project-portability.ts`, `app/state.tsx`, `app/projects.ts`, `app/project-registry.ts`, existing
storage modules and record envelopes, foundational packages, the definition schema and loader, runtime hashes and
identity, authority policy, the prepared-gates locks, dependencies, manifests and the lockfile, workflows and protocol
baselines. A necessary change outside this boundary stops the work for a report.

### 8.4 Privacy and governance, structurally

The saver reads only its four allow-listed records. Independent sentinels planted in approval records, withdrawal and
authorization records, check evidence, authority records, runtime sessions and events, commitments, device
preferences, retired packaged-draft state and unrelated project and Sample records must not reach the section.
Authored data legitimately named `status`, `approval` or `value` is preserved; only the definition's legacy top-level
`status` is removed. Unknown keys are rejected at the applicable level of the new strict section; this is distinct
from the shared project parser's existing treatment of unknown outer-file fields, and A6.2 must not be described as
validating the existing project format more strictly than it does. Fabricated outer-file approval or authority
records never enter the planned records. **The portable file may make a promotion gate applicable; it can never
satisfy that gate or grant approval.** The unsigned-file limitation (promotion provenance deliberately removed and the
item hash recomputed) is characterized, never claimed to be prevented.

### 8.5 The promotion-record safety checkpoint (before A6.3)

The architecture established an inherited weakness: a malformed local `promotions` record can make the promotion gate
cease to apply on that device today (A6.2-ARCHITECTURE.md, K3). **A6.2 does not correct that workspace behavior.** The
authorized saver stops whenever it can detect an unreadable `promotions` record. Added to section 4's before-A6.3
checkpoints, as **a required reconciliation before designer-facing restoration is exposed, not an authorization to
correct anything now**:

7. **Promotion-record safety.** Malformed or unavailable `promotions` records; whether a subsequent write can erase the
   evidence that the record was malformed; gate behavior after a restoration; and the prevention of an approval bypass
   on the receiving device caused by persistence or read failures.

This is kept separate from the unsigned-file authenticity limitation (8.4), which is a property of the file, not of
local storage failure.

### 8.6 Retained

The six before-A6.3 checkpoints of section 4 and section 6's mandatory qualification (an unconfirmed registry commit
never directly authorizes deleting staged project content), now with the seventh above; every exclusion of section 5;
section 7's dispositions and the pre-Pilot A reliability checkpoint. Not implemented in A6.2: restoration writes,
project binding, restore journals and interruption cleanup, persistent restore records, Save or Restore interactions,
production exporter changes, general DSPack interchange, repository import, arbitrary design systems, format 0.2,
PORTABILITY P3 and P5, PROJECT-AGENTS P3 and P4, R9, C5c, catalog expansion, native shadcn/ui typed input and
table-text binding, A7, A8, A9 and the pre-Pilot reliability corrections. Every earlier deferral, accepted finding and
accessibility obligation stands.

## 9. The A6.2 review and the authorized targeted corrections (SF-1, SF-2)

The product owner accepted the findings of the independent A6.2 review
([../a6-2-review/REVIEW.md](../a6-2-review/REVIEW.md), commit `adf2b09a254c8e19c1741ccec2e6e663c2956954` on
`claude/beautiful-mayer-ape0bx`, preserved unedited in the pull request) and the implemented architectural direction.
The review's verdict was ACCEPT within the unexposed boundary; the owner chose nonetheless to **resolve SF-1 before
A6.2 is merged**, so that the portable file contract is settled before its first production consumer exists, and not
to carry it into A6.3 as an eighth checkpoint.

| | |
|---|---|
| Decided on | The reviewed candidate `22996f4ed64814e23bec20a39cab38fc99531ede` (draft pull request aestheticfunction/dspack-studio#194) and the review at `adf2b09` |
| Authorized | **SF-1 and SF-2 only** |
| Not authorized | Reopening the six accepted decisions beyond the qualification in 9.1; the review's optional findings O-1 to O-4; its inherited weaknesses I-1 to I-6; any merge, deployment, activation or A6.3 |

### 9.1 The fixed-point requirement (a qualification of A6.2-D4)

A6.2-D4's disposition matrix (A6.2-ARCHITECTURE.md, section 8, and 8.1 above) is extended with one explicit rule:

> **A travelling definition must be representable by the receiving record parser without changing its serialized
> travelling content.**

After the existing definition parser succeeds: (1) remove only the parsed definition's top-level legacy `status`;
(2) serialize the result with the existing portable serialization function; (3) compare it with the serialized
definition the file supplies; (4) if they differ, refuse the **entire composition** with the existing code
`definition-unrepresentable`. The comparison is made after the existing shape, integrity and semantic checks, at the
definition-parser boundary, with the existing serialization and no other equality or canonicalization algorithm. The
file is not changed; no foundational parser change is authorized.

**Consequences explicitly accepted.** The rule may refuse externally constructed files that contain authored members
the record parser would silently remove; contain whitespace it would trim; omit fields it would supply as defaults; or
arrange strict object members differently from the stored representation. These conservative refusals are accepted for
the bounded Composer format used in Pilot A, with no exception for semantically equivalent external forms. Whitespace
or indentation outside JSON string values stays irrelevant under the existing hash specification. The rule must not
refuse a legitimate saver-written definition; if it did, the incompatibility is reported before any foundational
mechanism is changed.

The original architecture records are not edited: this is a qualification of their matrix. It also answers the review's
reading of A6-ARCHITECTURE.md 7.2, rules 1 and 9 ("a definition is never changed by travelling"; "what it cannot
represent is refused by name") for hand-made files.

### 9.2 SF-2: record corrections

Four corrections to the written record, none concerning code: every parser-normalization case named, the three trimmed
fields with the dropped `__proto__` member (C12); the pre-F2 fixture is two versions in one item; run 49756048822 at
`2bb06e5` is distinguished from run 49763870881 at the reviewed head `22996f4`; the status lines of PORTABILITY.md and
SAVE-AND-RESTORE.md say that A6.2 is authorized, implemented and under acceptance, and not that it is merged or closed.

### 9.3 Retained

All seven before-A6.3 checkpoints stay open (quota and storage failures; concurrent restores and unrelated registry
mutations; interruption around registry commitment; safe cleanup of abandoned journals; rollback failures and retry;
old-build registry concurrency; promotion-record safety), with the mandatory registry commit-uncertainty rule and the
requirement to disclose every saver qualification before download. SF-1 is resolved in A6.2, **not** added as an
eighth checkpoint. The pre-Pilot reliability checkpoint, every earlier exclusion, the performance watches and the
accessibility obligations stand. What was done is in [A6.2.md](A6.2.md), section 18.

## 10. A6.2 accepted and closed

The product owner accepted the final targeted independent review
([../a6-2-corrections-review/REVIEW.md](../a6-2-corrections-review/REVIEW.md), `85399eb`, ACCEPT) and authorized:
- the merge of #194 at its accepted head `8f482f5`;
- its verification;
- A6.2's documentation-only closure.

A6.2 merged as `fbe5a5e`. Main CI's first attempt failed on a block-bench timeout. The owner then authorized exactly one
rerun of the failed job, and it passed. A6.2 is closed ([A6.2.md](A6.2.md), section 19). Sections 8 and 9 stand as
written: no accepted decision is rewritten, and the portable file contract is not reopened.

| | Decision |
|---|---|
| SF-1 | Accepted. The fixed-point requirement of section 9.1 stands as A6.2-D4's qualification. The foundational parser, runtime hashes, portable hash form, item manifest and storage schemas are unchanged |
| SF-2 | Accepted |
| O-5 | Only the first non-fixed-point version is named in a refusal. Recorded and deferred; no implementation change |
| O-6 | Resolved in the closure record, which names every candidate, correction and main CI run ([A6.2.md](A6.2.md), section 19.6) |
| Main CI | Run 49863271135, attempt 1, failed: `live/dry-run.test.ts` in block-bench timed out at 5,450 ms against vitest's 5,000 ms default, and the downstream checks were skipped. Attempt 2, the `test` job alone rerun once under this authorization, passed every step. **The cause is not established.** The success does not erase the failure, and the failure evidence is preserved unchanged |
| Pre-Pilot A reliability checkpoint | Gains a sixth item: the block-bench dry-run timeout on `main`, an additional observed failure with an unestablished cause. Recorded, not authorized. No reliability change, timeout, workflow or threshold is changed |
| Retained | Every previous optional and inherited finding. A6.2-D1's integrity limitations. All seven before-A6.3 checkpoints of sections 4 and 8.5. The mandatory registry commit-uncertainty rule and the disclosure of every saver qualification before download. SF-1 is not an eighth checkpoint |
| Not authorized | A6.3. It requires a separate architectural reconciliation, product-owner decisions and then its own implementation authorization |

## 11. A6.3: the owner's decisions on the architecture, and the authorization of A6.3a

The product owner accepted the architectural direction of the A6.3 checkpoint
([A6.3-ARCHITECTURE.md](A6.3-ARCHITECTURE.md), `64587c753c14517580e3478bdc2bdd8a2da043a1` on `claude/zen-cerf-guson4`,
preserved **unedited** with [its evidence](a6-3-architecture-evidence/)), **subject to the explicit qualifications
below**, and disposed of its fourteen decisions (its section 13). Sections 1 to 10 stand as written; the architecture
records are not rewritten.

| | |
|---|---|
| Decided on | The A6.3 checkpoint at `64587c7`, over `main` at `fbe5a5e` (A6.2's accepted head `8f482f5`, closure `7f8ff99`, final review `85399eb`) |
| Authorized | **A6.3a only: promotion-record safety** (A6.3-D6 and A6.3-D7, 11.2) |
| Not authorized | A6.3b: persistence, recovery, Save and Restore interactions. Any merge, deployment, activation of experimental functionality, hosted AI, authority provisioning, paid model call or package release |
| Sequencing | A6.3a is independently accepted, merged and closed **before** any A6.3b implementation (A6.3-D13) |

### 11.1 The fourteen decisions

The qualifications to D1 to D5, D8 to D12 and D14 are **architectural decisions for the A6.3b reconciliation, not
implementation authorization**. Only D6 and D7 are authorized for implementation, in A6.3a.

| # | Disposition | The owner's decision and qualifications |
|---|---|---|
| **A6.3-D1** Registry commitment | Accepted, with qualification | A successful add is insufficient: the registry entry is reestablished by its exact id and its content verified. An entry that may have committed and is subsequently absent is **not** automatically re-added; the staged content is preserved and an explicit **Finish restoring** is offered instead. An unconfirmed registry commit never directly authorizes deletion |
| **A6.3-D2** Web Locks | Accepted: restore-specific coordination for bounded Pilot A use | Web Locks for cooperating restores and recovery. No claim of protection from writers that do not acquire the same locks. Simultaneous unrelated project-list mutation across tabs is **outside the supported Pilot A operating model**, and the limitation is stated explicitly. Shared registry writers are not redesigned and the default build is not modernized |
| **A6.3-D3** Journal and cleanup | Accepted, with qualification | Cleanup acquires and **holds** the relevant restore lock throughout its destructive work; observing a free lock is insufficient. An unreadable journal, an unreadable registry, an uncertain commitment or an active restore requires preservation. Without reliable locking, destructive cleanup and recovery are disabled; manual confirmation is not a substitute for establishing safe ownership |
| **A6.3-D4** Recovery | Accepted: the proposed Projects recovery rows | **Finish restoring** establishes the identity, binding and integrity of the staged content before listing it. **Remove what was copied** is explicit, confirmed, narrowly scoped and safely coordinated. Deliberately removed projects are not automatically resurrected |
| **A6.3-D5** Persistence limitations | Accepted for controlled Pilot A use: the observed browser crash-durability, quota and noncooperating-writer limitations | No claim of guaranteed persistence, universal quota or atomic restoration. No arbitrary disk-flush delay as a guarantee. The source file remains untouched and should be retained |
| **A6.3-D6** Fail-closed promotion gate | **Accepted and explicitly authorized for A6.3a** | When promotion state is malformed, incompatible or unavailable, approval and agent eligibility are prevented for all affected compositions, **already approved versions included**. This **suspends** eligibility; it does not delete, rewrite or permanently revoke existing approval records. Normal behavior is preserved for genuinely absent and valid promotion records. Eligibility is reevaluated through the existing rules when the record becomes readable again |
| **A6.3-D7** Promotion writers | **Accepted and explicitly authorized for A6.3a** | Promotion and discard paths do not overwrite a promotion record whose state cannot be established. Its original content is preserved and the failure reported truthfully |
| **A6.3-D8** Save preview | Accepted | The preview describes the exact prepared bytes. If relevant inputs change, nothing is downloaded, a fresh preview is prepared and another explicit Save is required, accounting for changes during asynchronous preparation as well as while the dialog is open. No claim of a transactional snapshot against noncooperating writers |
| **A6.3-D9** Screens-and-journeys-only fallback | Accepted, as an explicit qualification to the saver-stop decision | Offered only as a separately chosen fallback, clearly disclosing that **all** compositions are excluded, not merely the problematic one, with a distinguishable suggested filename. A complete project copy is never silently downgraded into it |
| **A6.3-D10** Wording | Accepted: the experimental A6a warning is replaced with truthful restore reporting | The default build remains unchanged. An integrity mismatch is not described as proof that someone changed the file after saving it. Future save success is not promised for unavailable but retained versions. A loader's successful opening is not described as a passed check |
| **A6.3-D11** Persistent report | Accepted | **What arrived** opens once after restoration, is retained through the project chip, with a dismissible Compositions notice. Historical restore facts and current approval or eligibility state stay distinct. Technical details secondary and normally collapsed; required save qualifications and material restoration exceptions stay visible |
| **A6.3-D12** Older-build compatibility | Accepted: the proposed limited policy | Tested behavior of the current default and experimental artifacts is distinguished from the unverified behavior of actual historical builds. Sequential compatibility is bounded by the accepted reader and storage behavior. Concurrent mutation by older builds is unsupported |
| **A6.3-D13** Sequencing | Accepted: two increments | **A6.3a**, promotion-record safety; **A6.3b**, persistence, recovery and designer experience. A6.3a is independently accepted, merged and closed before A6.3b implementation |
| **A6.3-D14** Stored shapes | Accepted, with qualifications | The A6.2 planner's not-stated release comparison values are preserved. Recovery requires sufficient recorded information and read-back validation to establish whether staged content is intact. These details are reconciled **before** A6.3b is authorized. No portable-format change and no foundational migration |

### 11.2 The authorization of A6.3a

**Scope.** `experimental/workspace/runtime.ts`, `experimental/workspace/authoring.ts`, the relevant existing
presentation in `experimental/workspace/library.tsx`, focused tests and acceptance evidence. The architecture's proposed
file list is not permission to modify unrelated behavior. Any further source location materially necessary to prevent
an actual bypass is identified, with the smallest change explained, **before** proceeding outside this boundary.

**Not authorized in A6.3a.** A foundational authority policy change, a schema change, a record-envelope change, a
runtime-hash change or a storage migration; a repair editor or the recovery of lost historical provenance; a new
governance destination; Save and Restore features; restore metadata or restored-project behavior.

**What it must do.**
1. Reproduce, failing first, the checkpoint's real approval bypass with valid compositions that pass their own checks
   but have unresolved promotion blockers, across the nine record states (valid record with the block available or
   unavailable; invalid JSON; unknown record fields; a truncated record; an incompatible envelope; storage access
   unavailable; a genuinely absent record; a valid record without the composition's entry), through the real approval
   path, and the writer behavior that overwrites an unreadable record and loses gate-relevant provenance. The
   disposable architecture prototype is research evidence, not an acceptance oracle.
2. Carry the actual read status through the loaded workspace state and distinguish a genuinely non-promoted
   composition, known promotion provenance, and **unknown** promotion state, which the existing gate mechanism blocks.
   Verify every enforcement boundary (draft approval, finalization, protocol-specific approval, existing approved
   versions, discovery and eligibility, reference authorization and resolution, presentation), and establish a
   freshness or revalidation boundary where stale loaded state could bypass the correction, not merely disabled
   controls. A broader foundational change returns to the owner.
3. Promote and discard never replace an unreadable record with an empty or stale list; no misleading success after a
   failed promotion-record write; no partial mutation that leaves a newly promoted composition usable without its
   provenance. A sequence that cannot satisfy this within the correction returns to the owner as the smallest
   sequencing decision.
4. Use the existing storage-warning pattern, in plain language, with a retry or reload path; do not suggest every
   composition was promoted, claim a suspended approval was withdrawn, or recommend deleting browser data.
5. Acceptance: N17 to N19 failing first with the immediate safety extensions, at both A2UI versions and on both
   packaged design systems; negative controls; the regression and isolation baselines (A6.2's 272 tests and portable
   contract, the prepared-gates locks, the Protocol P0 baseline, S3 validation, the default artifact's isolation and
   its 123 markers, experimental and local-only separation, performance thresholds and watches); exact-head CI with
   its logs read, and no automatic rerun or change of timeouts, workflows, tests or thresholds to obtain a pass.

**Kept separate.** The unsigned-file limitation (8.4). A6.3b's restored projects will always receive an explicit
promotions record, an empty one included; whether a later absence of that expected record needs its own fail-closed
state is an **A6.3b reconciliation requirement**, not part of A6.3a.

### 11.3 The inherited checksum discrepancy, acknowledged

From a clean extract of the checkpoint, every evidence manifest verifies except one inherited from A6.2:
`a6-2-evidence/main-ci-failure/SHA256SUMS` lists 28 files, of which **27 are tracked and match**; the 28th,
`production/prod-specs.log`, was never committed (the repository ignores `*.log`). The owner acknowledged it. The
original evidence is preserved; the missing log is not fabricated, the historical evidence is not rewritten, and no
28/28 verification is claimed from a clean extract.

### 11.4 Retained

The pre-Pilot A reliability checkpoint stays at **six** items. The Overview ratio of 1.714 stays recorded as an
excursion, not a hard-limit failure. Every earlier exclusion, finding, deferral, performance watch and accessibility
obligation stands. What A6.3a did is in [A6.3a.md](A6.3a.md).

## 12. The A6.3a review and the owner's dispositions: bounded safety corrections

The independent review of the A6.3a candidate ([REVIEW.md](../a6-3a-review/REVIEW.md), `7b080a284d01dc01ef00dfd345e9cb133afa0cd6`
on `claude/charming-fermi-mf1g80`, of candidate `c12c789a02474a1e30b0803867c7ad157539a92b`, pull request 195) returned
**TARGETED REVISIONS REQUIRED**. The product owner accepted that verdict. The independently accepted portions of A6.3a
stay accepted; the original architecture is not reopened and unrelated implementation is not repeated. The review is
preserved **unedited** (69 tracked files, 68 valid checksums, tree equal to `7b080a2`'s), with every architecture
record and earlier review.

| | |
|---|---|
| Authorized | **F-1 to F-6**, with the qualifications below, and a **narrow extension for L-4** (stale-edit provenance loss) |
| Additional file | `experimental/workspace/project-agents.ts`, **for the Agents hint of F-6 only** |
| Not authorized | A6.3b. A server-side promotion policy, runner redesign, publication-protocol change, historical authority repair or retroactive unpublication. A cross-store transactional redesign. Automatic repair, a migration, a new storage subsystem, restoration metadata, a repair interface or a governance destination. Discovery changes. Any merge, deployment, activation of experimental functionality, hosted AI, authority provisioning or package publication |

### 12.1 The dispositions

| | Finding | The owner's disposition and qualifications |
|---|---|---|
| **F-1** | A stale tab's promote or discard drops provenance it holds | **Accepted; correction authorized.** Both writers preserve valid stored entries added since the workspace loaded and applicable entries the workspace holds that the stored list lacks, by one reconciliation mechanism shared with the gate: the union, then the operation's own addition or removal. Neither writer silently discards applicable provenance while persisting composition content it still holds. Qualifications: conflicting entries whose meaning cannot be established are **not** silently chosen between; provenance is not removed while any corresponding authored definition remains stored; the protections against unreadable records and a failed draft removal stay; no claim to resolve general last-writer-wins concurrency; no automatic repair or migration. Reproduced failing first on both design systems; gate behavior verified in the current workspace and after a reload; the existing controls for entries added by another workspace kept |
| **L-4** (narrow extension) | An ordinary edit in a stale tab stores again a draft another tab discarded, without its entry | **Not deferred to A6.3b.** The smallest safe correction within `authoring.ts` that prevents an ordinary edit from persisting a known promoted composition without its applicable provenance: preferably a truthful stale-state refusal with reload guidance, not a synchronization mechanism. The designer's stored content and provenance are preserved. Failing-first coverage includes the receiving workspace after a reload. Unrelated stale-draft editing, project-list coordination and multi-tab conflicts are not solved. If the invariant cannot be met within a narrow authoring correction, the architectural decision returns to the owner |
| **F-2** | Connected Send transmits a finalized device version the local gate refuses | **Narrow client-side correction in `library.tsx` authorized.** The existing promotion gate is evaluated for the actual final definition before `connection.send`, for both unknown promotion state and known provenance with unresolved obligations; revalidated after asynchronous preparation, immediately before the outgoing send; refused early enough, where appropriate, to avoid creating or finalizing an unnecessary version; presented with the existing connected refusal. Verified in the local-only connected workflow with the outgoing transport observed: a refused operation does not transmit its definition. Valid connected behavior and the genuinely packaged Sample exemption are preserved. **Connected origin (L-5):** F-2 must not be bypassable through versions adopted from the authority without an origin entry; missing origin information is not evidence that a version is genuinely packaged. A minimal client-side origin distinction, if necessary, is documented with its exact scope and impact; one that would modify the connected adoption architecture returns to the owner. No claim that the client can prevent a storage change after a request has been transmitted |
| **F-3** | `approveProtocolNow` has no late gate before `authority.update` | **Authorized:** one more gate evaluation immediately before the consequential authority update, keeping the original evaluation and the protocol-specific approval rules. The asynchronous-boundary finding reproduced independently. No claim of transactional isolation between browser storage and authority persistence. Recorded approvals and withdrawals untouched |
| **F-4** | A discard that removes the project's only composition shows no notice | **Authorized:** the existing discard outcome notice is shown, and the outcome announced, when the only composition is removed; the absence of a selected definition does not hide it. No new notification system |
| **F-5** | A promotion made while the storage adapter is missing in a persistent workspace loses its provenance | **Authorized.** Genuine session-only behavior is accepted; a previously persistent workspace is **not** converted into an unrestricted session-only one. A workspace loaded without persistent storage is distinguished from a persistent workspace whose adapter becomes inaccessible; in the latter, a promotion whose provenance cannot be saved is refused, and no later edit or reload exposes the composition without it. The existing loaded-library storage information is used; no new storage subsystem or restoration metadata |
| **F-6** | Copy | **Authorized:** remove the duplicated "so"; remove "Not approved: nothing was approved"; correct the capital after the protocol-approval refusal's colon; correct the block-resolution hint in `project-agents.ts`. An unknown state does not imply that a composition was promoted or that resolving block actions repairs an unreadable record; suspended eligibility stays distinct from withdrawn approval. No repair interface, governance destination or unrelated redesign |

### 12.2 Retained limitations

| | Limitation | Disposition |
|---|---|---|
| L-1 | A writer landing after `approveVersion`'s late gate | Retained: the transaction limitation. No cross-store transactional redesign |
| **L-2** | `authorizeReference` and `resolve` decide once per call | Recorded as a **required, separately authorized pre-Pilot authorization-safety obligation** for in-flight reference authorization and resolution, including the existing before/after host-rendering precedent in `session.ts`. **Not** an authorized reliability implementation, and no discovery change in this correction |
| L-3 | The generic writer's internal read; an unavailable read treated as writable | Retained and documented; no stronger conditional-write guarantee is claimed than the implementation provides |
| L-4 | Stale-edit provenance loss | Corrected **only** in the narrow case of 12.1 |
| L-5 | Adopted versions without an origin entry | Verified as part of F-2; broader adoption changes need a separate decision |
| L-6 | Accessibility observations (notification announcement, focus recovery) | Retained under A8 |
| M8 | The defence-in-depth origin mutation the candidate's tests missed | A focused regression assertion; the accepted packaged exemption is not changed |

### 12.3 Acceptance and stop

Failing-first tests for every behavioral correction; the review's reproduced findings used as evidence, not as a
substitute for acceptance; both A2UI versions and both packaged design systems where applicable; bounded mutation or
fault-injection controls for the new protections; every original test and its meaningful assertions preserved, and no
test weakened because it exposes another defect, with newly discovered issues disclosed and material blockers
distinguished from inherited limitations. The regression, isolation and CI baselines of 11.2 apply, with the connected
correction exercised against the real local-only artifact and runner in an isolated synthetic environment, and
outgoing-request evidence recorded without credentials or unrelated data. Hosted-AI-off is **skipped** on the pull
request, not passed. Production is unchanged.

The seven A6.3b reconciliation checkpoints, the six pre-Pilot reliability observations, and the mandatory registry and
save-qualification rules are preserved; L-2 is recorded separately from them (12.2). The corrected candidate is pushed
to draft pull request 195 and stops at the **targeted independent review checkpoint**, which covers these corrections
and their immediate regression boundary only. What was done is in [A6.3a.md](A6.3a.md), section 18.

## 13. R-1: the owner's supplemental authorization

The corrected candidate (`a3acba2a198e7d024b8b24191a48e07264245e15`, pull request 195) returned **R-1** for the owner's
decision ([A6.3a.md](A6.3a.md), section 18.10): New composition (`new-composition.ts`) and Convert a screen
(`conversion.ts`) store every draft the page holds, as the L-4 writers did, so a stale tab could store a block-made
draft without its block information. The product owner authorized a **narrowly bounded A6.3a supplemental correction
for R-1**, including changes to those two files.

| | |
|---|---|
| Authorized | The established provenance-preservation invariant applied consistently across both remaining draft writers, **reusing the existing protection** (the L-4 check of 12.1) rather than introducing another independent mechanism |
| Additional files | `experimental/workspace/new-composition.ts` and `experimental/workspace/conversion.ts` |
| Required | The reviewed identities verified and all existing evidence preserved. Failing-first regression tests for both affected writers across both design systems. The legitimate New composition and Convert a screen workflows verified unaffected. Focused coverage for the outstanding empty-project canvas notice. Every draft-writing pathway confirmed to respect the same invariant. Existing tests, architecture decisions, scope boundaries and deferred obligations preserved. The relevant negative controls, regression suites, artifact isolation checks and exact-head CI repeated. The supplemental authorization, implementation, evidence and remaining limitations recorded |
| Not authorized | Broader multi-tab coordination, a storage redesign, any change to authority semantics, A6.3b. A merge, deployment or activation; the pull request stays in draft |

The candidate stops at the **targeted independent acceptance checkpoint**, not self-accepted. The retained limitations
of 12.2, L-2 as a separately authorized pre-Pilot authorization-safety obligation, the seven A6.3b reconciliation
checkpoints, the six pre-Pilot reliability observations and the mandatory registry and save-qualification rules stand
unchanged. What was done is in [A6.3a.md](A6.3a.md), section 19.

## 14. A6.3a accepted and closed

The product owner accepted the final independent review of the corrections and R-1
([../a6-3a-corrections-review/REVIEW.md](../a6-3a-corrections-review/REVIEW.md), `3637a973d220a2ff79a124b110dadf13c613b97c`,
ACCEPT) and authorized:
- the merge of pull request 195 at its exact accepted head `217464fbe490de75ed7ab6cfd1558a935cb74cf7`, following the
  A6.2 merge and closure procedure;
- its verification on `main` and in production;
- A6.3a's documentation-only closure.

A6.3a merged as `e2ecfde`; main CI passed on its first attempt; production serves the merge, with the default artifact
unchanged in content and A6.3a absent. A6.3a is closed ([A6.3a.md](A6.3a.md), section 20). Sections 11 to 13 stand as
written: no accepted decision is rewritten, and the accepted architecture is not widened.

| | Decision |
|---|---|
| A6.3-D6 and A6.3-D7 | Implemented and accepted as corrected: the fail-closed promotion gate and the protected promotion writers, with F-1 to F-6, the narrow L-4 extension, L-5 under F-2 (12.1) and R-1 (13) |
| **O-1** | No test fails if `approveVersion`'s stale check stops covering the draft being approved (the review's mutant M08). Recorded as an **optional test-hardening opportunity**; not authorized, not implemented. The code is correct (the review's probe R2) |
| **O-2** | No test fails if `samePromotion` stops comparing the Build source (the review's mutant M33). Recorded as an **optional test-hardening opportunity**; not authorized, not implemented. The code is correct (the review's probe W) |
| **O-3** | The stale refusal names "another tab or window" as the cause, also for a record changed by other means. Recorded as a **deferred UX refinement**; the wording is unchanged. The guidance, reload, is correct either way |
| Retained | The review's inherited limitations I-1 to I-6: a stale discard or promotion writes back a draft another tab discarded, with its entry (I-1); no automatic repair of a stored definition whose entry was removed by something other than the product (I-2); L-1, L-3 and L-6 (I-3); the unreachable canvas empty-project notice (I-4); the in-flight cases after the late Send gate or inside the authority's write (I-5); the inherited manifest at 27 of 28 (I-6). Every limitation of 12.2, and every earlier optional and inherited finding |
| **L-2** | Unchanged: a **required, separately authorized pre-Pilot authorization-safety obligation** for in-flight reference authorization and resolution. Not implemented; not one of the six reliability items |
| Carried | The seven A6.3b reconciliation checkpoints, including multi-tab coordination; the pre-Pilot A reliability checkpoint's **six** items, recorded, not authorized; the mandatory registry commit-uncertainty rule and the disclosure of every saver qualification before download; the existing performance thresholds and the Overview watch, with its excursions recorded and nothing recalibrated |
| Not authorized | O-1, O-2 and O-3 themselves; any further functionality; experimental activation, hosted AI, authority provisioning, package publication; **A6.3b**, which requires its focused reconciliation of the owner's qualifications and a separate implementation authorization |

## 15. A6.3b authorized

The product owner accepted A6.3a's formal closure (section 14) and **authorized the implementation of A6.3b strictly
within the accepted architecture ([A6.3-ARCHITECTURE.md](A6.3-ARCHITECTURE.md)) and the owner's decisions** (11.1,
12, 13 and 14). Sections 1 to 14 stand as written; no accepted decision is rewritten here.

| | |
|---|---|
| Code baseline | Merged `main` at `e2ecfde444dac1baed658836c1b78b8d59c0d600` |
| Closure-record reference | `b534210` (A6.3a's closure) |
| Authorized | **A6.3b: persistence, recovery and the Save and Restore experience**, including the accepted designer-facing specifications (the architecture's sections 5, 6, 10 and 11, as qualified by A6.3-D1 to D5 and D8 to D14) |
| Before implementation | Verify the baseline identities, the production configuration and the preservation of the governing records; read the architecture, this record through section 14, the A6.2 and A6.3a closure records and the applicable evidence; reconcile all seven A6.3b checkpoints against the accepted decisions and the current source; establish the implementation sequence, the affected-file inventory and the acceptance matrix |
| Invariants | The established provenance and approval invariants. Existing projects preserved. **Every saver qualification disclosed before download.** **An unconfirmed registry commit is never treated as authorization to delete staged content** |
| Attention | Accessibility, responsive layouts, understandable recovery guidance and the normal designer workflow |
| Procedure | Failing-first tests, independent negative controls, real-browser verification, regression, artifact isolation and evidence preservation, as established |
| Retained | Every previously accepted limitation, deferred obligation and performance threshold |
| Not authorized | Broadened storage coordination; hosted AI; authority infrastructure; unrelated improvements. Any merge, deployment or activation of the functionality. Self-acceptance |
| Conflicts | A material architectural conflict returns to the product owner for a decision; the contract is not silently redefined |
| Stop | A draft pull request, at the **independent acceptance checkpoint** |

What the reconciliation found and what was done are in [A6.3b.md](A6.3b.md).

## 16. The A6.3b review and the owner's supplemental authorization: F-1, F-2 and F-3

The independent review of the A6.3b candidate ([REVIEW.md](../a6-3b-review/REVIEW.md),
`756311c0bd20b5d152843671688c9416de5ba794` on `claude/nice-darwin-jrawqr`, of candidate
`6c9f2fe7a9ef3bcce8a268b22b5740a54fda3852`, pull request 196) returned **TARGETED REVISIONS REQUIRED**. The product
owner accepted that review and authorized targeted corrections for **F-1, F-2 and F-3 only**. The review is preserved
**unedited** (70 tracked files, 69 valid checksums, tree equal to `756311c`'s). Sections 1 to 15 stand as written; no
accepted decision is rewritten here.

| | |
|---|---|
| Correction baseline | Draft pull request 196 at its exact head `6c9f2fe7a9ef3bcce8a268b22b5740a54fda3852` |
| **F-1** (Save integrity) | **Authorized.** The existing RD-5 fail-closed invariant extended to Save a copy. No separate provenance policy; the existing approval boundary not weakened. Legitimately absent optional records distinguished from missing approval-critical information. The expressly authorized screens-and-journeys-only fallback preserved where applicable under A6.3-D9, with clear disclosure |
| **F-2** (Qualification disclosure) | **Authorized.** Focused regression coverage that every applicable saver qualification is visible before the download, including the corrected F-1 state |
| **F-3** (Restore error presentation) | **Authorized.** A clear, actionable outcome when an unexpected restore failure occurs; the interface does not remain indefinitely in a reading state. Every journal, registry confirmation and data-preservation rule preserved: **an unexpected exception never authorizes uncertain cleanup** |
| Required | Failing-first evidence, positive controls and bounded negative controls for the corrections. The relevant unit, browser, regression and artifact isolation checks repeated at both supported A2UI versions and both packaged design systems. The supplemental authorization, the changed-file inventory, the implementation, the evidence and the exact-head CI results recorded |
| Accepted, not revisited | The N7 synchronization correction (`7a14f06`). The disclosed **one-showing recovery visibility limitation**, accepted **for Pilot** |
| Deferred | The review's **O-1 to O-7** |
| Retained | Every existing limitation, accessibility obligation (A8, R28 and N29 among them), reliability checkpoint (the six pre-Pilot items; L-2) and performance threshold, with the Overview watch |
| Not authorized | Anything beyond F-1, F-2 and F-3. Any merge, deployment or activation of functionality; self-acceptance; the next roadmap increment. The pull request stays in draft |

The candidate stops at the **targeted independent acceptance checkpoint**. What was done is in [A6.3b.md](A6.3b.md),
section 22.

## 17. A6.3b accepted and closed

The product owner accepted the final independent review of the corrections
([../a6-3b-corrections-review/REVIEW.md](../a6-3b-corrections-review/REVIEW.md), `5a9004038cc8e216b4c0b821eba200ad67ff3a75`,
ACCEPT) and authorized:
- the merge of pull request 196 at its exact accepted head `14d14c3293a0840213657921256ab9eaf4e8df95`, following the
  A6.2 and A6.3a merge and closure procedure;
- its verification on `main` and in production;
- A6.3b's documentation-only closure.

A6.3b merged as `c899d6f`; main CI passed on its first attempt; production serves the merge, with the default artifact
unchanged in content and A6.3b absent. A6.3b is closed ([A6.3b.md](A6.3b.md), section 23). Sections 15 and 16 stand as written: no accepted
decision is rewritten, and the accepted architecture is not widened.

| | Decision |
|---|---|
| A6.3b | Implemented and accepted as corrected: persistence, recovery and the Save and Restore experience (A6.3-D1 to D5 and D8 to D14, RD-1 to RD-12), with F-1, F-2 and F-3 (section 16) |
| **Pre-Pilot recovery UX obligation** | The final review's R-1: an exception inside **Finish restoring** (`act`) or **Remove what was copied** (`confirmRemove`) in `projects-home.tsx` is not presented to the designer (a status line left at "Restoring “…”…" with `aria-busy="true"`, or silence, and focus that can fall to the page body). The data and recovery rules hold in full. Recorded as a **required pre-Pilot recovery UX obligation**, to be corrected under its own authorization before Pilot. It is **separate from the pre-Pilot A reliability checkpoint** and its six items, and separate from L-2. Not implemented |
| **Deferred UX refinement** | The final review's U-1: after the screens-and-journeys file downloads, the status line and the project's notice say "Saved a copy of “…”.". Recorded as a **deferred UX refinement**; the wording is unchanged. Everything is disclosed before the press (A6.3-D9 and F-2 are met) |
| Optional findings | The final review's U-2, T-1 and T-2 are recorded as it wrote them; not authorized, not implemented. The first review's **O-1 to O-7** stay deferred (section 16) |
| Accepted, not revisited | The N7 synchronization correction (`7a14f06`) and the one-showing recovery visibility limitation, accepted for Pilot (section 16) |
| **L-2** | Unchanged: a **required, separately authorized pre-Pilot authorization-safety obligation** for in-flight reference authorization and resolution. Not implemented; not one of the six reliability items |
| Carried | The pre-Pilot A reliability checkpoint's **six** items, recorded, not authorized; A8's real-device and assistive-technology obligations, R28 and N29 among them, not executed; every limitation of sections 12.2 and 14 and of [A6.3b.md](A6.3b.md), section 17; the existing performance thresholds (strip 1.35; Overview 2.1 with its 1.40 to 1.70 watch range), with the excursions recorded and nothing recalibrated |
| Not authorized | Any further correction; experimental activation, hosted AI, authority provisioning, package publication; **the next roadmap increment**, which requires its own authorization |

## 18. L-2 authorized

The product owner accepted the post-A6.3b Pilot A readiness assessment and **authorized L-2 alone as the next bounded
implementation increment**: the required pre-Pilot authorization-safety obligation for in-flight reference
authorization and resolution (sections 12.2, 14 and 17). Sections 1 to 17 stand as written; no accepted decision is
rewritten here.

| | |
|---|---|
| Code baseline | Merged `main` at `c899d6f01413b13849b7f3bf026018955d73060c` |
| Closure-record reference | `59ccf00` (A6.3b's closure), with its outstanding closure records preserved and incorporated |
| Authorized | **L-2**: `authorizeReference` and `resolve` (discovery.ts) see a change that lands during the call, and `resolve` authorizes again after `host.show`, using the established authorization safeguards (the before-and-after host-rendering precedent in `session.ts`; A6.3a's late gate) where applicable |
| Before implementation | Reconcile the existing authorization and resolution boundaries with the accepted architecture; define the precise acceptance criteria and the retained limitations |
| Correction | The narrowest necessary to satisfy the obligation |
| Procedure | Failing-first tests; positive and negative controls; both supported design systems and both A2UI versions; regression; artifact isolation; evidence preservation; exact-head CI |
| Not authorized | A discovery redesign; a change of authority policy; a transaction across stores. The pre-Pilot recovery UX obligation, I4, the reliability checkpoint, the typed-input assessment, A8 and activation work, each separately authorized. Any merge, deployment or activation. Self-acceptance |
| Conflicts | A material architectural decision, or an invariant that cannot be satisfied within the authorized scope, returns to the product owner |
| Stop | A draft pull request, at the **independent acceptance checkpoint** |

What the reconciliation found and what was done are in [L-2.md](L-2.md).

## 19. The L-2 review and the owner's authorization: F-1 and F-2

The independent review of L-2 ([REVIEW.md](../l-2-review/REVIEW.md), `04505a9876739615a2e985f9ea1217f848da4460` on
`claude/keen-albattani-yjsl5i`, of candidate `e588bf1c87129b53222bb2e15ef09884f9b5043f`, pull request 197) returned
**TARGETED REVISIONS REQUIRED**. It found the correction in `discovery.ts` satisfies the L-2 authorization-safety
obligation and asked for no change to it. The product owner accepted that review and authorized **targeted test and
documentation corrections for F-1 and F-2 only**. The review is preserved **unedited** (67 tracked files, 66 valid
checksums, tree equal to `04505a9`'s). Sections 1 to 18 stand as written; no accepted decision is rewritten here.

| | |
|---|---|
| Correction baseline | Draft pull request 197 at its exact head `e588bf1c87129b53222bb2e15ef09884f9b5043f` |
| **F-1** (A5's L13) | **Authorized.** L13's intended regression coverage restored in accordance with the review, at both A2UI versions: a browser test of N1's refusal branch that fails when that guard is removed from the head's build. L14 and every existing assertion that remains applicable preserved. The record corrected (the review's R-2) |
| **F-2** (three plan decisions untested) | **Authorized.** Focused tests for the three decisions the review identified (L2-RD-1's order of the confirming reads, L2-RD-4's authorization after the rendering, L2-RD-7's throwing confirmation), shown to detect the corresponding regressions while preserving legitimate behaviour |
| **F-3** (the inspector failure) | **Recorded** as a distinct, **unresolved pre-Pilot reliability observation**, outside L-2. It is not attributed to Playwright or to the application without sufficient evidence |
| Required | Preservation verified; the L-2 record updated; the relevant regression and isolation checks repeated; exact-head CI |
| Not authorized | Any change to production implementation, `discovery.ts` included; any change of authority semantics; any expansion of scope; any change of a performance threshold. Any merge, deployment or activation of functionality; self-acceptance. The pull request stays in draft |
| Separately authorized, as before | The recovery UX obligation, I4, the reliability checkpoint, the typed-input assessment, A8 and activation |

The candidate stops at the **targeted independent acceptance checkpoint**. What was done is in [L-2.md](L-2.md),
section 20.

## 20. L-2 accepted and closed

The product owner accepted the targeted independent review of the corrections
([../l-2-corrections-review/REVIEW.md](../l-2-corrections-review/REVIEW.md), `90d25b0`, ACCEPT), **including the AC-8
qualification**, and authorized:
- the merge of pull request 197 at its exact accepted head `d702f800fd24c0fb5f10a6f4bd5680b2a0931e27`, following the
  established merge and closure procedure;
- its verification on `main` and in production;
- L-2's documentation-only closure.

L-2 merged as `0f6dd7b`. Main CI's first attempt failed: one experimental browser test, RO-2. The evidence was
preserved and closure stopped (`04d9d3c`). The owner then authorized **one rerun of the failed `test` job** against
the unchanged merge commit, with formal closure if it passed. Attempt 2, the failed job alone, passed every step.
Production serves the merge, with the default artifact unchanged in content and L-2 absent. L-2 is closed
([L-2.md](L-2.md), section 21). Sections 18 and 19 stand as written: no accepted decision is rewritten, and the
accepted architecture is not widened.

| | Decision |
|---|---|
| L-2 | Implemented and accepted as corrected: in-flight reference authorization and resolution (`authorizeReference`, `resolve`), L2-RD-1 to RD-7, with F-1 and F-2 (section 19). **The required pre-Pilot authorization-safety obligation L-2 is satisfied**, within RL-1 to RL-5 |
| **The AC-8 qualification** | **Accepted.** A5's lifecycle spec is changed (L13's hold and the helper L13 and L14 share), with every assertion kept; each test still fails for the defect it was accepted to catch, at both A2UI versions. AC-8 is met in substance, not as written |
| **RO-1** | The inspector failure (`composer-authority.spec.ts:131`): recorded as a **distinct, unresolved pre-Pilot reliability observation**. Cause not established; not attributed |
| **RO-2** | V6d's keyboard-focus test (`composer-v6d.spec.ts:102`): retained as an **unresolved, recurring pre-Pilot reliability and accessibility issue requiring targeted investigation**. Four recorded instances, the fourth in main CI's first attempt on the merge, the first in CI. Cause not established; the investigation is separately authorized |
| **RO-3** | The withdrawal-test ordering observation (`withdrawal.test.ts`, the final review's 6.4): recorded as a **distinct, unresolved pre-Pilot reliability observation**. The test expects an order the code does not promise; the property it names held every time; no product defect shown; not L-2's |
| The reliability checkpoint | **RO-1, RO-2 and RO-3 are recorded separately from it** and are not among its items. The pre-Pilot A reliability checkpoint stays recorded, not authorized, with its **six** items unchanged |
| **Performance excursions** | Overview **1.714** at `e588bf1` and **1.733** at `d702f80`, above the 1.40 to 1.70 watch range and below the 2.1 limit, not reported before: **recorded**. Nothing recalibrated |
| **The mutation-script concern** | From the automatic post-merge review: L-2's two mutation scripts would count a mutant whose test runner never started as caught. **Recorded for the pre-Pilot reliability assessment.** No recorded mutation result was affected; the scripts are unchanged |
| Optional findings | The final review's **O-1** (the narrower mutants V-19 and V-22, the optional mutation-coverage improvements): **deferred**. O-2 to O-5 recorded as it wrote them; not authorized, not implemented |
| Carried | RL-1 to RL-5; L-1 and L-3 to L-8; the pre-Pilot recovery UX obligation; I4; the typed-input assessment; A8's real-device and assistive-technology obligations, R28 and N29 among them, not executed; U-1 and A6.3b's O-1 to O-7 deferred; every limitation of sections 12.2 and 14; the existing performance thresholds (strip 1.35; Overview 2.1 with its 1.40 to 1.70 watch range), with the excursions recorded and nothing recalibrated |
| Not authorized | Any further correction; experimental activation, hosted AI, authority provisioning, package publication; **the next increment**, which requires its own authorization |

## 21. The pre-Pilot recovery UX correction authorized

The product owner accepted L-2's formal closure (section 20) and **authorized the bounded pre-Pilot recovery UX
correction**: the final A6.3b review's R-1, recorded as a required pre-Pilot recovery UX obligation (section 17).
Sections 1 to 20 stand as written; no accepted decision is rewritten here.

| | |
|---|---|
| Code baseline | Merged `main` at `0f6dd7b542152a3f66abd2ddc5f03e9cacd93967` |
| Closure-record reference | `4e6d683` (L-2's closure), with its outstanding closure records preserved and incorporated |
| Authorized | **R-1 only**: an unexpected exception during **Finish restoring** or **Remove what was copied** (`projects-home.tsx`), following the established **F-3 error-presentation pattern** (section 16) |
| Required outcome | The designer receives a clear, actionable outcome; any busy state is cleared; the appropriate recovery controls remain available |
| Invariants | Staged content, existing projects and journal integrity preserved; the registry confirmation requirements unchanged: **an unexpected exception never authorizes uncertain cleanup**, and an unconfirmed registry commit is never treated as authorization to delete staged content |
| Procedure | Failing-first tests, positive controls and bounded negative controls; keyboard focus, announcements and retry behaviour verified at both packaged design systems and both supported A2UI versions; the relevant regression, artifact isolation and exact-head CI checks repeated; the implementation and evidence recorded |
| Not authorized | A recovery redesign; any change of storage or lock semantics; revisiting the accepted one-showing recovery visibility limitation; the optional wording refinements (U-1, U-2 among them). I4, the reliability checkpoint, the catalog assessment, A7, A8 and activation, each separately authorized. Any merge, deployment or activation. Self-acceptance |
| Stop | A draft pull request, at the **independent acceptance checkpoint** |

What the reconciliation found and what was done are in [RECOVERY-UX.md](RECOVERY-UX.md).

## 22. Recovery UX accepted and closed

The product owner accepted the independent acceptance review of the pre-Pilot recovery UX correction
([../recovery-ux-review/REVIEW.md](../recovery-ux-review/REVIEW.md), `66092bd`, ACCEPT, no material finding) and
authorized:
- the merge of pull request 198 at its exact accepted head `95494f33f6deb5092ef6f37291c183e8db8c815f`, following the
  established merge and closure procedure;
- its verification on `main`, in production and in artifact isolation;
- the increment's formal closure, stopping before closure, with no rerun, if main CI failed.

The correction merged as `697aa66`, its tree the accepted head's. Main CI passed every job on its first attempt (run
50677108627). Production serves the merge, with the default artifact unchanged in content and the correction absent.
The increment is closed ([RECOVERY-UX.md](RECOVERY-UX.md), section 20). Section 21 stands as written: no accepted
decision is rewritten, and the accepted architecture is not widened.

| | Decision |
|---|---|
| The correction | Implemented and accepted: an unexpected exception during Finish restoring or Remove what was copied is presented by the F-3 pattern (RU-RD-1 to RD-7, with E-6's refinement and F4). **The required pre-Pilot recovery UX obligation (section 17; the final A6.3b review's R-1) is satisfied** |
| **RU-RL-1** | Check again, and the sweep after a returned outcome (and at Projects' first showing), are not guarded against a Web Locks rejection: **a required pre-Pilot correction**. The review's measurements are retained: Check again leaves "Checking…" busy with no alert under the same single condition as R-1's cases, needing no timing; after a returned outcome the busy line stays or nothing is said and a row is stale, with focus on the page body, when the fault begins in the short interval before the sweep. Data and recovery rules hold. Not begun; separately authorized |
| **RU-RL-1a** | After a returned refusal of Finish restoring, the one-frame focus move: **a required pre-Pilot correction**, an accessibility item (A6.3b's R27, N28, P-7). The review's measurements are retained: focus left on the page body after 22 of 1,300 presses of Enter at the head and 5 of 400 at `main`, none of 3,800 clicks; the corrected exception path 0 of 2,600. Not begun; separately authorized |
| **RO-4** | The V6a R3 intermittent failure (`composer-v6a.spec.ts:611`, A2UI 0.9.1; the review's G-1): recorded as a **distinct, unresolved pre-Pilot reliability observation**, alongside RO-1 to RO-3. Once in 64 runs at the head, none in 63 at `main`'s artifact; passed in both CI runs. Cause not established; not attributed |
| The reliability checkpoint | **RO-1 to RO-4 are recorded separately from it** and are not among its items. The pre-Pilot A reliability checkpoint stays recorded, not authorized, with its **six** items unchanged |
| **Optional test hardening** | The surviving mutation-coverage observations, M12 (T-1: a `catch` that runs Finish restoring again) and M10 (T-2: E-6's first focus order), with T-3 to T-5: **retained as optional test hardening**. Not implemented |
| **Performance excursion** | Overview **1.7270** at `95494f3`, above the 1.40 to 1.70 watch range and below the 2.1 limit, not reported before: **recorded**. `main` 1.6909. Nothing recalibrated |
| The automatic post-merge review | One unrequested comment on #198: the new focus move can take focus back if the designer moved elsewhere while the action was pending. The mechanism holds in the source; not exercised. **Recorded for the owner beside RU-RL-1a.** Not implemented |
| Carried | RU-RL-2 to RU-RL-4; L-2's RL-1 to RL-5; L-1 and L-3 to L-8; the mutation-script concern; the one-showing recovery visibility limitation, accepted and not revisited; I4; the typed-input assessment; the catalog assessment; A7; A8's real-device and assistive-technology obligations, R28 and N29 among them, not executed; U-1, U-2 and the optional wording refinements; A6.3b's O-1 to O-7 and L-2's final review's O-1 deferred; the review's I-1 to I-3; the existing performance thresholds (strip 1.35; Overview 2.1 with its 1.40 to 1.70 watch range), with the excursions recorded and nothing recalibrated |
| Not authorized | Any further correction; experimental activation, hosted AI, authority provisioning, package publication; **the next increment**, which requires its own authorization |

## 23. The pre-Pilot interaction-readiness increment authorized: I4, RU-RL-1 and RU-RL-1a

The product owner accepted the formal closure of Recovery UX (section 22) and **authorized a bounded pre-Pilot
accessibility and interaction-readiness increment** covering **I4**, **RU-RL-1** and **RU-RL-1a**. Sections 1 to 22
stand as written; no accepted decision is rewritten here.

| | |
|---|---|
| Code baseline | Merged `main` at `697aa664cd1762df12b2ef3d895adcc45e20c90e` |
| Closure-record reference | `91315e9` (Recovery UX's closure), with its outstanding closure records preserved and incorporated |
| Reconciliation | The three findings reconciled with the source before implementation, **each with its own acceptance criteria** |
| I4 | Correct the sticky approval bar's obstruction of keyboard focus; verify the affected interactions at 360 and 390 px and across the relevant desktop and mobile layouts |
| RU-RL-1 | Accurate, actionable exception handling for Check again and for the recovery sweep after returned outcomes, preserving every data, journal, registry confirmation and lock invariant |
| RU-RL-1a | Correct the intermittent loss of keyboard focus after a refused recovery action; verify the separately reported focus-stealing concern; recovery must not override a designer who has deliberately moved focus elsewhere |
| Mechanisms | The established accessibility and error-presentation mechanisms reused where applicable |
| Procedure | Failing-first evidence, positive and negative controls, keyboard-only verification and repeated timing-sensitive tests; the relevant unit, browser, regression, artifact-isolation and exact-head CI checks repeated |
| Preserved | The mandatory real-device and screen-reader verification under **A8**, not begun |
| Not authorized | A workspace redesign; a change of recovery architecture; the reliability checkpoint; remediation of historical evidence; catalog expansion; A7; A8. Any merge, deployment or activation. Self-acceptance |
| Stop | A draft pull request, at the **independent acceptance checkpoint** |

What the reconciliation found and what was done are in [INTERACTION-READINESS.md](INTERACTION-READINESS.md).

## 24. Targeted revisions of the interaction-readiness increment directed

The product owner directed targeted revisions of pull request 199 at `143e516`, on the independent acceptance review
([../interaction-readiness-review/REVIEW.md](../interaction-readiness-review/REVIEW.md), `fad47fb`: TARGETED
REVISIONS REQUIRED; one material finding, F-1). Sections 1 to 23 stand as written; no accepted decision is rewritten
here.

| | Decision |
|---|---|
| The review | Preserved unedited, its 144 checksums verified |
| **TR-1** | Directed: both multi-line fields (`edit-summary`, `state-description-input`) and their guidance kept clear of the sticky bar at the reported portrait and landscape sizes, with failing-first evidence and a negative control |
| **TR-2** | Directed: the acceptance record and the identified code commentary corrected accurately |
| RU-RL-1, RU-RL-1a, RL1a-D3 | **The review's conclusions accepted.** Those corrections are not reopened |
| **IR-RL-5** | The inspector's sticky tabs over a focused control: designated **a mandatory pre-Pilot accessibility correction, separately authorized**. **Not implemented in this pull request** |
| Preserved | Every other deferred finding (the review's N-1 to N-4, D3-1, T-1 to T-6, P-1, G-1 among them), every reliability observation (RO-1 to RO-4) and the reliability checkpoint's six items, A8's obligations (real-device, other-browser and screen-reader verification, R28 and N29 among them, with the review's three additions), and the performance thresholds (strip 1.35; Overview 2.1 with its 1.40 to 1.70 watch range), nothing recalibrated |
| Procedure | Regression, artifact isolation, evidence verification and exact-head CI, completed again |
| Not authorized | A merge, a deployment or an activation; any subsequent increment; IR-RL-5's correction until separately authorized |
| Stop | Pull request 199 kept in draft, at **targeted independent acceptance** |

What the revision found and did is in [INTERACTION-READINESS.md](INTERACTION-READINESS.md), sections 22 onwards.

## 25. Second targeted revisions of the interaction-readiness increment directed

The product owner accepted the targeted independent review's verdict on pull request 199 at `a520dda`
([../interaction-readiness-corrections-review/REVIEW.md](../interaction-readiness-corrections-review/REVIEW.md),
published at `6b04c37`: TARGETED REVISIONS REQUIRED; F-2 the condition, F-3 disclosed, F-4 required) and directed a
second set of targeted revisions. Sections 1 to 24 stand as written; no accepted decision is rewritten here.

| | Decision |
|---|---|
| The reviews | The second review preserved unedited, its 158 checksums verified, together with the original review's preservation (144) |
| **TR-3** | Directed, **explicitly extended to F-3**, which shares F-2's interaction mechanism: automatic panel scrolling does not interrupt ordinary pointer activation. Failing-first tests for F-2 and for F-3, and meaningful negative controls. Keyboard navigation, guidance visibility, touch behaviour and deliberate user focus changes preserved |
| **TR-4** | Directed: F-4's subpixel overlap corrected at the reported landscape sizes, with the actual geometry of the field, its guidance and its focus indicator verified |
| The interaction matrix | Keyboard, mouse and emulated touch exercised together before the implementation is completed. No input modality's correctness traded for another's |
| **TR-5** | Directed: the acceptance record corrected by addition, the inaccurate explanation of the 1.7 px case included |
| E-12, RU-RL-1, RU-RL-1a, RL1a-D3, IR-RL-8 | **The review's conclusions accepted.** Not reopened |
| **IR-RL-5** | Kept as designated (section 24): a mandatory pre-Pilot accessibility correction, separately authorized; not implemented in this pull request |
| A8 | Every obligation retained, the review's newly identified real-device pointer checks included (its section 11, additions 4 to 6) |
| Procedure | Regression, artifact isolation, evidence verification, production verification and exact-head CI, completed again |
| Not authorized | A merge, a deployment or an activation; unrelated accessibility remediation; any subsequent roadmap increment; IR-RL-5's correction until separately authorized |
| Stop | Pull request 199 kept in draft, at **targeted independent acceptance** |

What the revision found and did is in [INTERACTION-READINESS.md](INTERACTION-READINESS.md), sections 24 onwards.

## 26. Interaction readiness accepted and closed

The product owner accepted the final independent review of the pre-Pilot interaction-readiness increment
([../interaction-readiness-second-corrections-review/REVIEW.md](../interaction-readiness-second-corrections-review/REVIEW.md),
`e09306d`, ACCEPT) and authorized:
- the merge of pull request 199 at its exact accepted head `eebbb07c33efd8340815a93e02909aa4c717c7cd`, following the
  established merge and closure procedure;
- its verification on `main`, in production and in artifact isolation, with hosted AI still off and no authority
  deployed;
- the increment's formal closure, stopping before closure, with no rerun, if main CI failed.

The increment merged as `a7094c0`, its tree the accepted head's. Main CI passed every job on its first attempt (run 51058990333). Production serves the merge, with the
default artifact unchanged in content and the increment absent. The increment is closed
([INTERACTION-READINESS.md](INTERACTION-READINESS.md), section 26). Sections 23 to 25 stand as written: no accepted
decision is rewritten, and the accepted architecture is not widened.

| | Decision |
|---|---|
| The increment | Implemented and accepted, after two rounds of targeted revisions (TR-1 to TR-5): **I4 is corrected**, and **RU-RL-1 and RU-RL-1a, the required pre-Pilot corrections of section 22, are satisfied**, with the separately reported focus-stealing concern. RL1a-D3, E-12 and IR-RL-8 as accepted |
| **F-5** | A second press where a state's Remove… was pressed can land on the confirmation's removing button: **designated, beside IR-RL-5, a separate mandatory pre-Pilot correction**, each separately authorized. **The hazard**: the confirmation focuses "Keep it", the browser scrolls, and "Remove it and update 3 declarations" comes to rest with its right end on the leftmost 12 px of where Remove… was pressed; a second press there, mouse or tap, at 100 ms or 1,000 ms, removes. **Inherited** from `main` at landscape phone sizes (640 × 360, 800 × 360, 667 × 375, 844 × 390, 880 × 450) and at 375 × 548. **Widened by this pull request since `143e516`**, unchanged by TR-3 to TR-5: more positions at those sizes (to 14; 21 at 375 × 548), and new at 360 × 640, 390 × 664 and 375 × 667, where `main` has none; likely, not shown, by I4-D1's scroll padding. **The consequence is destructive**: the state is removed and the declarations depending on it are rewritten. **There is no Undo**: state edits are not in the Undo history. Not implemented |
| **IR-RL-5** | Unchanged: a mandatory pre-Pilot accessibility correction, separately authorized (section 24). Not implemented |
| **IR-RL-9** | **Not material to Pilot; retained under A8**, without further implementation. **Supplemented by addition** with the final review's findings: a lost second press is the common case; another control is activated only 1 to 5 px above the bar's edge (the next state's row selected; a pending description applied by its own Apply, not restorable by Undo; focus moved to the next field), never destructively; a double or triple click near the bar does not select what was pointed at, once, and a dragged selection is unaffected; ordinary repeated use works; the kind select's first move is the browser's own scroll |
| **Performance excursion** | Overview **1.7257** at `eebbb07` (run 50954818539), above the 1.40 to 1.70 watch range and below the 2.1 limit: **recorded as a watch-range excursion**, not a threshold failure. `main` 1.6186. The thresholds and the watch range unchanged; nothing recalibrated |
| N-5, N-6, N-7 | N-5 unchanged, the owner's to choose; N-6 (three untested lines of TR3-D2 and TR3-D3) recorded, the blur path an A8 item; N-7 resolved by recording the excursion |
| **A8** | **Retained in full, mandatory before Pilot, not begun**, with the nine additions of the three reviews, the final review's three among them: a double tap and a double click near the bar on real devices; the window losing focus during a press; F-5 on real devices, before and after its correction |
| The automatic post-merge review | One unrequested comment on #199: an evidence probe (`step-3/probe-focus-order/run.js`) cannot run where it is committed, beneath `"type": "module"`. The claim holds; the probe reproduces when run as CommonJS. Recorded as the candidate's own error (E-17); the preserved evidence is not changed |
| Carried | IR-RL-1 to IR-RL-4 and IR-RL-6 to IR-RL-8; the reviews' test obligations (T-2, the 8 px, `example-json`); RU-RL-2 to RU-RL-4; **RO-1, RO-2 (recurring; targeted investigation required), RO-3 and RO-4**, separate from the checkpoint; the mutation-script concern; the pre-Pilot A reliability checkpoint's **six** items, recorded, not authorized; Recovery UX's optional test hardening (T-1 to T-5) and I-1 to I-3; the typed-input assessment; the catalog assessment; A7; L-2's RL-1 to RL-5; L-1 and L-3 to L-8; the one-showing recovery visibility limitation, accepted; U-1, U-2, A6.3b's O-1 to O-7 and L-2's final review's O-1 deferred; the strip limit 1.35 and the Overview limit 2.1 with its 1.40 to 1.70 watch, its excursions recorded and nothing recalibrated |
| Not authorized | F-5's and IR-RL-5's corrections until separately authorized; experimental activation, hosted AI, authority provisioning, package publication, paid inference; **the next increment**, which requires its own authorization |

## 27. Inspector Interaction Safety authorized (F-5 and IR-RL-5)

The product owner authorized a bounded pre-Pilot increment, provisionally titled Inspector Interaction Safety, for the
two corrections designated mandatory in sections 24 and 26. Sections 1 to 26 stand as written; no accepted decision is
rewritten here.

| | |
|---|---|
| Code baseline | `main` at `a7094c0eb4ffc991405323888fcb8ed7720509d0` |
| Closure-record reference | The documentation-only closure records through `76876aa`, incorporated by the established procedure |
| Reconciliation | Both findings reconciled with the governing records, the source and the independent review at `e09306d` before implementation; the plan and separate acceptance criteria recorded |
| **F-5** | Prevent an ordinary repeated mouse press or tap on a state's Remove… control from confirming the removal because the confirmation appears beneath the original pointer position. Deliberate confirmation, cancellation, keyboard operation and the state and dependency semantics preserved. No arbitrary global delay; no redesign of Undo |
| **IR-RL-5** | Correct the inspector's sticky tabs obscuring keyboard-focused controls, backward navigation at narrow sizes included. The accepted I4 approval-bar correction and the keyboard, mouse and touch behaviour of pull request 199 preserved |
| Verification | Failing-first evidence for both; the reported viewport sizes, both A2UI versions, keyboard, mouse and emulated touch; meaningful negative controls; recovery behaviour, artifact isolation, performance thresholds and historical records preserved; regression, evidence checksums, read-only production verification and exact-head CI |
| **E-17** | To be recorded without editing the preserved historical evidence |
| Not authorized | A merge, a deployment or an activation; unrelated accessibility remediation; the reliability checkpoint; any subsequent roadmap increment |
| Stop | A draft pull request, at **independent acceptance** |

What the reconciliation found and what was done are in [INSPECTOR-SAFETY.md](INSPECTOR-SAFETY.md). The corrections are built and
await independent acceptance. One question is for the owner: Withdraw approval… has F-5's hazard too (IS-RL-1) and was
left as it is.

## 28. Inspector Interaction Safety extended to IS-RL-1

The product owner answered the question section 27 left: a narrow extension of pull request 200, at `5d15c3f`, to resolve
IS-RL-1. Section 27 stands as written.

| | |
|---|---|
| Baseline | Pull request 200 at `5d15c3fcce41951bae7d9da4c8a8938e46bdb097` |
| **IS-RL-1** | Apply the confirmation-placement principle established for F-5 to **Withdraw approval…**, preventing an unintended withdrawal from a repeated press or tap at the original control's position |
| Before implementation | The authorization and the acceptance criteria recorded |
| Preserved | Deliberate withdrawal, cancellation, keyboard operation and the existing approval semantics; F-5, IR-RL-5 and all previously accepted interaction behaviour |
| Verification | Failing-first evidence and a meaningful negative control; regression, isolation, evidence verification and exact-head CI |
| **IS-RL-5** | Retained under A8; its scope is not widened |
| Stop for a decision | If the correction requires substantially different architecture or changes to approval semantics |
| Review activity | May be monitored read-only; not acted on without authorization |
| Not authorized | A merge, a deployment, an activation, or a subsequent increment |
| Stop | Pull request 200 kept in draft, at **independent acceptance** |

The criteria and what was done are in [INSPECTOR-SAFETY.md](INSPECTOR-SAFETY.md), sections 17 onward. Withdraw approval… is corrected and awaits
independent acceptance. The same fault was found on three neighbours, which this authorization does not name and which are left as
they were, for the owner: the version menu's withdrawal (IS-RL-6), Restore approval… (IS-RL-7) and the Playground's withdrawal (IS-RL-8).

## 29. Inspector Interaction Safety: one final extension (IS-RL-7, IS-RL-8, IS-RL-6)

The product owner answered the question section 28 left, after exact-head CI passed at `6a3ac10` (run 51172879890): one final bounded
extension of pull request 200. Sections 27 and 28 stand as written.

| | |
|---|---|
| Baseline | Pull request 200 at `6a3ac1084ffd6c21f86a2995732aeb3a5a6f0898` |
| **IS-RL-7, IS-RL-8** | The established confirmation-placement principle applied to **Restore approval…** and **the Playground's withdrawal**, wherever appropriate |
| **IS-RL-6** | **The version menu's withdrawal** reconciled separately: a narrowly scoped correction that prevents accidental confirmation, with no arbitrary delay and no change of approval semantics. Substantial architectural change would stop for a decision |
| Before implementation | The plan and the acceptance criteria recorded |
| Verification | Failing-first evidence and meaningful negative controls for all three; deliberate confirmation, cancellation, keyboard, mouse and touch; regression, isolation, evidence verification and exact-head CI |
| Inventory | One bounded inventory of the remaining approval and destructive confirmation controls: findings reported, not implemented |
| Preserved | All previously accepted behaviour, the deferred obligations and A8's requirements |
| Not authorized | A merge, a deployment, an activation, or a subsequent increment |
| Stop | Pull request 200 kept in draft, at **independent acceptance** |

The plan, the criteria and what was done are in [INSPECTOR-SAFETY.md](INSPECTOR-SAFETY.md), sections 29 onward.

**Done.** All three are corrected, by placement only; IS-RL-6 needed one small module (`confirm-place.ts`) and no architectural change. Its limit, a
scroll between the two presses where no column is free, is recorded. The inventory found the same fault in other controls that were
there before (**IS-RL-10 to IS-RL-14**); IS-RL-9 is a toolbar 6 px too wide at 320 px, and IS-RL-15 a rare loss in the test tooling. None is changed.
They ask for the owner's decision, **IS-RL-10 first**: on the default build's Projects page, which production serves, a second press removes a project for good.
Pull request 200 is a draft at independent acceptance. Nothing was merged, deployed or activated.

## 30. Inspector Interaction Safety: the independent review accepted; IS-TR-1 and IS-TR-2 authorized

The product owner accepted the targeted independent review of pull request 200 at `8124f74`, published at `5b393a0`: **TARGETED REVISIONS REQUIRED**. It is
preserved unedited in [../inspector-safety-review/](../inspector-safety-review/), the same git tree, its 207 checksums verified. Sections 27 to 29 stand as written.

| | |
|---|---|
| Baseline | Pull request 200 at `8124f74414e6f1785f62c032a2ad893577c98c55` |
| **IS-TR-1** | **F-6 corrected for IS-RL-8 and IS-RL-6**, accounting for how a browser moves a tap near a control's edge; tests that fail first at the reviewed head; meaningful negative controls. Deliberate confirmation, cancellation, keyboard, mouse and approval semantics preserved; no arbitrary delay, no unrelated architectural change |
| **IS-TR-2** | **The acceptance record corrected by addition**: IX-AC2 and IX-AC3; the five unintended CI failures; the scroll between presses; the inventory's inaccuracies; the two Overview readings above the watch range |
| **Accepted, not reopened** | The review's conclusions on F-5, IR-RL-5, IS-RL-1, IS-RL-7 and the test synchronization at `ef61734` |
| Retained | **IS-RL-15 as an unconfirmed reliability observation.** Every A8 obligation, with the review's three new real-device checks (its section 14, items 10 to 12) |
| Verification | Regression, isolation, evidence verification and exact-head CI |
| Not authorized | IS-RL-10 to IS-RL-14; a merge, a deployment, an activation, or another increment |
| Stop | Pull request 200 kept in draft, at **targeted independent acceptance** |

The plan, the criteria, what was done and the corrections are in [INSPECTOR-SAFETY.md](INSPECTOR-SAFETY.md), sections 41 onward.

## 31. Inspector Interaction Safety accepted and closed

The product owner accepted the final independent review of pull request 200
([../inspector-safety-revisions-review/REVIEW.md](../inspector-safety-revisions-review/REVIEW.md), `8c66e5b`, ACCEPT) and authorized its merge, pinned to the accepted head
`2ad50c5b02abbf808ce644b6177c887cfb2e3c7e`, its verification, and the increment's formal closure, stopping before closure, with no rerun, if main CI failed. Sections 27 to 30 stand as written.

The increment merged as `b7c2a66`, its tree the accepted head's. Main CI passed every job on its first attempt (run 51461711183). Production serves the merge (`e8270b08`), with the
default artifact unchanged in content and the increment absent. The increment is closed ([INSPECTOR-SAFETY.md](INSPECTOR-SAFETY.md), section 51).

| | Decision |
|---|---|
| The increment | Accepted: **F-5 and IR-RL-5, the mandatory pre-Pilot corrections of section 26, are corrected**, with IS-RL-1 and IS-RL-6 to IS-RL-8, F-6, IS-TR-1 and IS-TR-2. What is left of F-5's hazard is IS-RL-16 |
| **IS-RL-16** | **Corrected by addition; section 8 of the final review is its authoritative scope.** Three controls, not two: Withdraw approval…, Restore approval… **and a state's Remove… where other states depend on it**. Two taps from just outside the control's edge can confirm, on upright phones 280 to 375 px wide. **For Remove… the state is removed, unintended, and the declarations that depend on it are changed, without Undo.** Inherited, and narrowed by the increment. Experimental and local-only builds. **A mandatory pre-Pilot correction**, the state's Remove… first. Not implemented |
| **IS-RL-10** | **Preserved as a priority production correction**: the default build's Projects page, where a second press on Remove permanently removes the project at every size. Not implemented |
| The remaining pre-Pilot confirmation corrections | Preserved, none implemented: IS-RL-16 and IS-RL-11, with IS-RL-12 to IS-RL-14 and N-9 as inventoried and classified |
| **Performance** | Overview **1.784** at `2ad50c5` (run 51360953620): **recorded as a watch-range excursion**, below the 2.1 limit, the fourth and highest of the pull request (1.737, 1.734, 1.702); the merge's run on `main` read 1.729. Every threshold and the watch range retained; nothing recalibrated |
| **CI history** | **Eight red runs preserved**, with their logs: `3b45afc` by design; `e994782`, `a54e8d6`, `9d269c5`, `41964a8`, `afc0401` (the tests' own helper); `7eb401c`, `94f7b9c` (the second form's clipping). None rerun |
| Reliability | IS-RL-15 unconfirmed, its cause not established; RO-1 to RO-4; the reliability checkpoint's six items, recorded, not authorized |
| **A8** | **Retained in full, mandatory before Pilot, not begun**, with fourteen additions, the final review's two among them (the page shown smaller than its natural size; the resting place on a slow device) |
| Carried | Everything section 26 carries but F-5 and IR-RL-5; IS-RL-2 to IS-RL-5, IS-RL-9, N-10; the final review's N-13 (untested placement logic) and its recommendation that F-7 be closed by design, both for the consolidated confirmation correction |
| Not authorized | Any further correction; experimental activation, hosted AI, authority provisioning, package publication, paid inference; **the next increment**, which requires its own authorization |

## 32. Project Deletion Safety authorized (IS-RL-10)

The product owner authorized a bounded, priority production correction for **IS-RL-10**, titled provisionally Project Deletion Safety. Sections 26 to 31 stand as written.

| | |
|---|---|
| Baseline | `main` at `b7c2a666817ffbbd9dca0f8e25c46aba9a3b1990`, with the documentation-only closure records through `3cdbcdf`, by the established procedure |
| **Outcome** | An ordinary repeated mouse press or tap on Remove, on the default build's Projects page, does not confirm the permanent removal of a project. **Confirming takes a distinct, deliberate interaction.** Cancellation, keyboard accessibility, focus management and intentional deletion preserved. Not by an arbitrary delay alone, nor by a nominal separation without evidence |
| **The default artifact** | **Unlike the experimental increments before it, this one is meant to change the default artifact.** Those changes are authorized; unrelated differences are not |
| Verification | The defect reproduced with disposable projects in local artifacts only; failing-first tests and meaningful negative controls; repeated clicks, edge taps, small and large sizes, deliberate confirmation and cancellation; data intact after a cancelled or unintended interaction; storage, identity and deletion semantics preserved; regression and artifact boundaries; read-only production verification; exact-head CI |
| Preserved | Performance thresholds, historical records, evidence manifests and every deferred obligation |
| Not authorized | **Any destructive action against production**; a merge, a deployment, hosted AI, a change of authority; IS-RL-11 to IS-RL-16, N-9 or any other confirmation correction |
| Stop | A draft pull request, at **independent acceptance** |

The reconciliation, the plan and the criteria are in [PROJECT-DELETION-SAFETY.md](PROJECT-DELETION-SAFETY.md).

The correction is implemented and awaits independent acceptance (PROJECT-DELETION-SAFETY.md, sections 9 to 16). For the owner there: PDS-RL-4 (the production smoke removes a project it made itself), PDS-RL-5 and
PDS-RL-7. Nothing was merged, deployed or activated, and no destructive action was tried on production.

## 33. Project Deletion Safety: the independent review accepted; PDS-TR-1 and PDS-TR-2 authorized

The product owner accepted the verdict of the independent review of pull request 201 at `172449a`, published at `c0aeca0` ([../project-deletion-safety-review/](../project-deletion-safety-review/)):
**targeted revisions required**. No way was found to remove a project without meaning to; F-1 is what holds it back. Section 32 stands as written.

| | |
|---|---|
| Authorized | **PDS-TR-1 and PDS-TR-2 only** |
| **PDS-TR-1** (F-1) | Repeated taps at the original Remove position do not duplicate or export a project after the question was cancelled. Failing-first evidence for the band 15 to 45 px below the application bar, for three to ten presses, and for a page pinched larger; a meaningful negative control |
| **PDS-TR-2** | The record corrected **by addition**, the PDS-AC2 shortfall and the wider extent of PDS-RL-5 included |
| Preserved | The verified protection against accidental removal; deliberate confirmation, cancellation, the keyboard, the focus, what is stored; the original acceptance criteria, **not weakened**; RO-2's CI history and its unresolved status; every deferred obligation; A8 |
| Limit | Two hours for the first investigation. If it needs substantially broader changes to the Projects view or to how a removal is confirmed, stop for an owner decision |
| Not authorized | Destructive testing in production; a merge, a deployment, an activation; any next increment |
| Stop | Pull request 201, still a draft, at **targeted independent acceptance** |

The plan, the result and the corrections of the record: [PROJECT-DELETION-SAFETY.md](PROJECT-DELETION-SAFETY.md), from section 17.

The corrections are implemented and await targeted independent acceptance (PROJECT-DELETION-SAFETY.md, sections 21 to 29). No substantially broader change was needed: one file of the application, and an
hour and a half of the two hours, 35 minutes at first and 55 when this increment's own sweep found a second way to the same result: a project's card lifted by 2 px under the pointer, which could give the third tap to the button above Remove. **Project cards no longer
lift** (PDS-D13): a small change to how the page looks, for the owner to see at the acceptance. The shortfall of PDS-AC2 at `172449a` and the wider extent of PDS-RL-5 are recorded there, in section 23.

**RO-2: a fifth recorded occurrence, the second in CI**, in the first attempt at `172449a` (run 51509795151). The owner authorized one rerun of the failed `test` job on the unchanged commit; it passed every step. Section 20 stands: the cause is
not established, the pass establishes nothing about it, and its investigation is separately authorized. Evidence: PROJECT-DELETION-SAFETY.md, section 23.

## 34. Project Deletion Safety accepted, with PDS-AC2 qualified, and closed

The product owner accepted the final independent review of pull request 201 ([../project-deletion-safety-revisions-review/REVIEW.md](../project-deletion-safety-revisions-review/REVIEW.md), `e17f25d`, ACCEPT) and authorized its merge, pinned to `536efd1e722ac379391daddfc7440d072928d0a7`, its verification and the formal closure. Sections 32 and 33 stand as written.

It merged as `2cbb171`, its tree the accepted head's. Main CI passed every job on its first attempt (run 51680158810). Production serves it (`caa33ea7`). The increment is closed ([PROJECT-DELETION-SAFETY.md](PROJECT-DELETION-SAFETY.md), section 30).

| | Decision |
|---|---|
| **IS-RL-10** | **Corrected, accepted and in production** |
| **PDS-AC2** | **Accepted with two retained exceptions; not unconditionally satisfied.** With a Rename field open when Remove is first pressed, later taps can duplicate or export a project: **G-1**, after a cancel, tapped 2 to 4 px above Remove; **G-2**, with a name of three lines or more, where nothing is asked. No project is removed in either. **Both go to the consolidated confirmation assessment** |
| **G-4** | **Retained as a consequence of respecting a deliberate scroll** (PDS-D10). A8 tries it with a page still coasting |
| After the merge | An automatic review found that a page drawn sideways only is not seen as moved, so a cancel still moves it up or down. Confirmed; no data involved; an exception to PDS-AC15. Not corrected; for the owner to place, with the same assessment until then |
| **RO-2** | Unresolved, five recorded occurrences, cause not established; both CI attempts at `172449a` preserved |
| Retained | Every deferred finding; the performance thresholds; **A8 in full, mandatory before Pilot, not begun** |
| Not authorized | Further implementation; the production smoke that removes a project; hosted AI; authority deployment; **the next increment** |

## 35. The Consolidated Confirmation Safety Assessment accepted with amendments; CSA-0 authorized

The product owner accepted the assessment's architectural direction ([../confirmation-safety-assessment/](../confirmation-safety-assessment/), preserved unedited), subject to six amendments, and authorized **CSA-0 only**: the assessment, its
evidence and these decisions finalized and preserved. Section 34 stands as written.

| | Decision |
|---|---|
| **OD-1** | IS-RL-12, IS-RL-13, N-9 and CS-1 to CS-4 **join the mandatory pre-Pilot scope**, with IS-RL-16 and IS-RL-11 |
| **OD-2** | The confirmation-safety standard, as amended below |
| **OD-3** | Examples and outline steps: a recoverable removal, with a receipt and **Put back** |
| **OD-4** | Production corrections need separate authorization. **Journey deletion is its own priority increment, PJS-1**; the other production findings are not bundled into it |
| **OD-5** | IS-RL-14 at the **end of CSA-2**, with no change to authority or execution. It stays outside Pilot A's connected-execution scope |
| **OD-6** | The scope is not narrowed to desktop |

| Amendment | |
|---|---|
| **Clearance** | 36 CSS px is the least placement clearance, **not a guarantee of safety**. The governing requirement is that repeated interaction at the first place causes no unintended consequential act, verified by behaviour. Nothing is claimed for real devices or other browsers before A8. An acting button outside what is seen stays discoverable and deliberately reachable by pointer, keyboard and assistive technology |
| **Rapid interactions** | Verification includes no gap at all and gaps under 60 ms; what was measured is kept apart from what is not verified. No timer, ignored press or artificial delay |
| **Recovery** | Its semantics defined before implementation: identity, content, order and relationships kept; later work never silently overwritten; **no general undo** |
| **Classes** | Class 3 is split. **3A**, authored data, order or settings changed: mandatory for controls in scope. **3B**, navigation, a download or a removable duplicate: retained only by the owner's explicit acceptance. CS-3 is 3A |
| **Boundaries** | The shared module owns presentation and interaction. Existing handlers keep eligibility, authority, persistence, publication and execution. No new authority mechanism, stored-format migration, runtime contract change or execution capability |
| **Open findings** | F-7, N-13 and every other finding stay open until implemented and independently verified |

| | |
|---|---|
| Sequence | CSA-0; **PJS-1**, separately authorized; CSA-1, shared module and questions in place; CSA-2, shared dialogs; CSA-3, recoverable removals; CSA-4, the remaining production findings, separately authorized |
| Preserved | **G-4 as an accepted limitation**; every other reliability, performance and A8 obligation |
| The push | `claude/happy-cori-3s891s`, documentation only, authorized with the preview Worker upload it causes, provided that receives no production traffic |
| Not authorized | **Any implementation**; a change to application code, tests, workflows, thresholds, authority or production configuration; an implementation pull request; a merge, a production deployment, an activation |
| Stop | Product-owner authorization of the next increment |

The amended standard, the recovery contract, the revised manifest, PJS-1's proposed scope and what remains uncertain: [CONFIRMATION-SAFETY.md](CONFIRMATION-SAFETY.md).

## 36. Journey deletion in production: PJS-1 authorized (25 December 2026)

The product owner accepted CSA-0 at `b7f4a6b` and authorized **PJS-1 only**. Section 35 stands as written.

| | Decision |
|---|---|
| **JD-1** | PJS-1 is authorized **across all three builds**, in `preview-view.tsx` only. A second application file, a change to storage or a wider scope stops the work for authorization |
| **JD-2** | A confirmation may go at once after a deliberate confirmation. No timer, ignored input, debouncing or artificial delay. **Repeated interaction must not reach another consequential action** |
| **JD-3** | For CSA-3, later: **Put back refuses, with an explanation the person can act on, when a referenced state it needs no longer exists. Receipts last for the session.** Not implemented now |
| **JD-4** | **Discarding the outline and discarding an unkept draft screen join the mandatory pre-Pilot inventory.** Their placement is to be proposed, not implemented: [JOURNEY-DELETION-SAFETY.md](JOURNEY-DELETION-SAFETY.md), section 9 |

| | |
|---|---|
| Journey deletion | The existing semantics, storage and relationships are kept. No new recovery mechanism |
| Evidence | Disposable local data only; normal and reduced motion; rapid and zero-gap sequences; measured results kept apart from claims about real devices |
| If CI fails | It is preserved and the work stops for the owner's decision. No automatic rerun, RO-2 included |
| Production | Read-only verification. No destructive test there, not on a disposable project either |
| Authorized | A draft pull request; ordinary branch preview uploads |
| Not authorized | CSA-1 to CSA-4; a change to storage, authority, execution, publication, approval semantics, thresholds or workflows; a merge, a production deployment, activation |
| Stop | Independent acceptance |

## 37. PJS-1 accepted with PJS-AC4 qualified, and closed; the placement of the two discards; CSA-4 deferred (25 December 2026)

The product owner accepted the independent review of pull request 202 ([../journey-deletion-safety-review/REVIEW.md](../journey-deletion-safety-review/REVIEW.md), `e639ab5c`, ACCEPT) and authorized its merge, pinned to `82f94527aee3e33c93b717945f9f7325594f479e`, the ordinary production deployment that results, and the formal closure. Section 36 stands as written.

It merged as `73948438`, its tree the accepted head's. Main CI passed every job on its first attempt (run 51793136043). Production serves it (`7b69fae6`). The increment is closed ([JOURNEY-DELETION-SAFETY.md](JOURNEY-DELETION-SAFETY.md), section 17).

| | Decision |
|---|---|
| **CS-5** | **Corrected, accepted and in production** |
| **O-1** | A retained limitation, under A8. **PJS-AC4 is accepted with that one exception; not unconditionally satisfied**: on a pinched page, Tab does not always bring "Delete it" wholly into view |
| **O-2** | The record corrected by addition. The missing test is kept for the next authorized change to that spec |
| **O-3** | Accepted |
| **O-4** | **An inherited data-integrity concern about concurrent saves, outside PJS-1.** Its relevance to the workflows intended for Pilot A is to be assessed at the reliability checkpoint, beside that checkpoint's six items. No correction |
| **O-5** | Carried under A8 |
| **O-6** | The baseline figures corrected by addition |
| **JD-5** | **Discarding the outline and discarding an unkept draft screen both belong in CSA-1.** This settles JD-4 |
| **JD-6** | **The recovery receipt for CSA-3 stays limited to examples and outline steps.** OD-3 is not extended; JD-3 stands |
| **JD-7** | **CSA-4 is deferred until after Pilot A** |
| **After the merge** | GitHub's automatic reviewer posted two findings, both confirmed locally and neither able to delete an unconfirmed journey: Escape in the editor's fields does not close the question (PJS-RL-13), and the held height is wrong under a page style the application does not set (PJS-RL-14). **The owner has not decided on either.** Not corrected |
| Not authorized | A further correction to the application or the tests in PJS-1; a destructive test in production, or a change to a browser's storage there; hosted AI; authority deployment; **CSA-1 or any later increment** |

## 38. CSA-1 authorized; the two post-merge findings placed (25 December 2026)

The product owner accepted the formal closure of PJS-1 (`63885617`) and authorized **CSA-1 only**. Section 37 stands as written.

| | Decision |
|---|---|
| **CSA-1** | The smallest shared confirmation foundation, for: IS-RL-16 (state removal first); IS-RL-13 and N-9; structure Remove; CS-1, CS-3 and CS-4 for these; F-7 and N-13; the Playground's Escape, without reopening its placement; discarding the outline; discarding an unkept draft screen |
| Both discards | **A confirmation, not a recovery receipt** |
| Boundaries | The foundation owns presentation and interaction only. No state framework, storage format, general Undo or runtime contract. It is to serve CSA-2 and CSA-3, **neither begun** |
| **36 px** | **A placement minimum, not proof of behavioral safety** |
| **F-7** | Its cause is established before it is called resolved; otherwise it is reported as unresolved |
| **PJS-RL-13** | A retained limitation, under A8 |
| **PJS-RL-14** | Accepted as a documented limitation; the check with real browser zoom stays under A8 |
| **CSA-4** | Still deferred until after Pilot A |
| Builds | The experimental artifact is the target; the local-only one where it applies; both A2UI versions. **The default artifact is unchanged in content. A control that cannot be corrected without changing it stops the work for a decision** |
| Timebox | Six hours of implementation and local verification, CI waiting excluded; then a bounded checkpoint, not a silent extension |
| If CI fails | It is preserved and the work stops. No automatic rerun |
| Production | GET only |
| Authorized | A draft pull request; ordinary branch preview uploads |
| Not authorized | A change to `preview-view.tsx`; CSA-2, CSA-3, CSA-4; the reliability checkpoint; A7; A8; a merge, a production deployment, activation |
| Stop | Independent acceptance |

Record: [CONFIRMATION-FOUNDATION.md](CONFIRMATION-FOUNDATION.md).

## 39. CSA-1: one bounded correction after CI failed (26 December 2026)

CI run 51852296198 failed at `94e2ed7c`: four existing approval tests, at both A2UI versions, all because of CSA-1's own placement code. Section 38 stands as written. The product owner authorized one correction **within CSA-1**.

| | Decision |
|---|---|
| Corrected | Only the shared placement behind `IS-RL-6 E3` at 280×620, 280×653 and 300×580, and `IS-RL-6 M3` at 360×640 |
| Kept | **The side-by-side protection of the canvas's confirmation at narrow widths, also when the page is scrolled between two presses** |
| Made the same | A question's geometry, whether a pointer or a key opened it |
| Measured from | The space there is and the controls as drawn; not a font, a browser version or a fixed text width |
| Unchanged | Every test assertion, threshold and safety guarantee; the workflow; `preview-view.tsx`; the default artifact's content |
| Outside it | CF-N1, CF-N2 and every retained finding |
| Timebox | 90 minutes, CI excluded; if it is not enough, the remaining problem is reported |
| CI | The failed run is preserved and not repeated. **One push, one new run**; if that fails, it is preserved and the work stops |
| Not authorized | A merge, a deployment, activation, any later increment |
| Stop | Independent acceptance, once CI has passed |

Record: [CONFIRMATION-FOUNDATION.md](CONFIRMATION-FOUNDATION.md), sections 20 to 27.

## 40. CSA-1: one test assertion synchronized after CI's second failure (26 December 2026)

CI run 51883693694 failed at `6cae3e87` on one of CSA-1's own tests, which read the keyboard focus once. The product owner authorized a change to **that assertion only**: it waits, within bounds, for the focus to reach a meaningful element, and must still fail if the focus is lost. No application code, sleep, retry, longer timeout, skip or workflow change. Both failed runs are preserved. The timing explanation is recorded as **inferred** for CI. Timebox 30 minutes, one push, one CI run; if it fails, the work stops. Not authorized: a merge, a deployment, activation, a later increment.

Record: [CONFIRMATION-FOUNDATION.md](CONFIRMATION-FOUNDATION.md), sections 28 to 31.

## 41. CSA-1: one bounded remediation of the independent review's CFR-1 (26 December 2026)

CI passed at `5ea3f9b1` (run 51899670043, attempt 1). The independent review then found that the application itself could move an open approval question under a repeated press, and asked for targeted revisions. Sections 38 to 40 stand as written. **CSA-1 stays unaccepted.** The product owner authorized one remediation.

| | Decision |
|---|---|
| Corrected | **CFR-1**: presses repeated at the place first pressed, a tap's reach included, never cause a consequential act through a focus or a scroll the application makes. As narrowly as the demonstrated mechanism permits |
| Not by | A delay, ignored presses, a disabled button, or scrolling for accessibility switched off everywhere |
| Kept | Deliberate confirmation and cancellation; keyboard navigation and its reveal of the focus; a person's own scrolling; the sticky bar's protections; approval, storage, authority and execution |
| **36 px** | To be closed if that is safe within the time; otherwise the exact deviation comes back for an explicit decision. **It is not to be called met unless it is** |
| CC-RL-1 | Its description is corrected from CFR-2. A person's own scroll is kept apart from one the application makes |
| CFR-4, CFR-5 | Recorded for A8, not corrected |
| CF-N1, CF-N2 | As decided before |
| Review | Its record is not modified |
| Timebox | 90 minutes, CI excluded. If it is not enough, the blocker is reported |
| CI | One push, one new run. If it fails, it is preserved and the work stops |
| Not authorized | A merge, a deployment, activation, a workflow change, CSA-2 |
| Stop | Independent re-review, once CI has passed |

Record: [CONFIRMATION-FOUNDATION.md](CONFIRMATION-FOUNDATION.md), sections 32 to 40.

## 42. CSA-1 accepted and closed (26 December 2026)

The product owner accepted CSA-1 at `a583fe58e6f2284148fd48f60a5685c3740e0cc3` on the independent re-review (`cbcd1844`, ACCEPT) and authorized the merge of pull request 203, its verification and the closure. Sections 38 to 41 stand as written.

It merged as `d1a0f92d`, its tree the accepted head's. Main CI passed every job on its first attempt (run 51992465771). Production serves the merge (`867f251b`), its content unchanged. The increment is closed ([CONFIRMATION-FOUNDATION.md](CONFIRMATION-FOUNDATION.md), section 41).

| | Decision |
|---|---|
| **CFR-1** | **Corrected and accepted** |
| **CC-RL-1** | **Accepted as a documented limitation**: a person's own scroll between two presses |
| CFR-2, CFR-4, CFR-5, CF-N1, CF-N2, A8 | As agreed before |
| **After the merge** | GitHub's automatic reviewer posted six comments: CF-N3 to CF-N6. **The owner has not decided on them.** Not corrected |
| Not authorized | CSA-2 or any later increment; activation |

## 43. CSA-2 authorized: the shared confirmation dialogs (26 December 2026)

The product owner accepted CSA-1's closure and authorized **CSA-2, Shared Confirmation Dialogs, only**.

| | Decision |
|---|---|
| Baseline | `main` at `d1a0f92d`; the closure's records at `6722ec15` |
| In this order | **A.** CF-N4, a narrow follow-up, not a reopening of CSA-1. **B.** IS-RL-11, on every route that uses the approval dialog. **C.** IS-RL-12: Remove what was copied, Remove from list, Remove project, Discard draft. **D.** IS-RL-14, last: the connected Approve, Stop publishing and Publish |
| Kept | Each operation's consequence, eligibility, refusal and persistence. The connected withdrawal's reason. Connected authority, publication and execution. **D gives Pilot A no connected execution** |
| D stops | If it needs substantial architectural or domain changes, for a separate decision |
| Not by | Timers, ignored presses, delays, pointer tracking, or conditions on what is visible |
| Findings | **CF-N3** to the reliability checkpoint. **CF-N4** corrected here. **CF-N5** unconfirmed, to A8. **CF-N6** deferred visual polish |
| Timebox | 4.5 hours of active work, CI excluded |
| CI | One draft pull request, one run. If it fails, it is preserved and the work stops. If it passes, it stops at independent acceptance |
| Not authorized | CSA-3's receipts, reopening PJS-1, CSA-4, a merge, a deployment, activation |

Record: [CONFIRMATION-DIALOGS.md](CONFIRMATION-DIALOGS.md).

## 44. CSA-2's first CI run failed: one diagnostic commit and one more run (27 December 2026)

Run 52037814039 failed at `74165177` on CSA-1's test `Q2 Discard the outline`, pinched to 3, at both A2UI versions: it pressed none of its six places, and the log did not say why. The work stopped, as section 43 says.

| | Decision |
|---|---|
| Authorized | **One test-only diagnostic commit and one new CI run** |
| Kept | Every assertion, threshold and required press. A run that presses nothing still fails |
| Not by | Waits, retries or skips; a change to the application, the builds or the workflows |
| If it passes | The failure is recorded as unexplained and kept for the reliability checkpoint |
| If it fails | The evidence is kept and the work stops |

It passed at `35803639` (run 52056601705, attempt 1). **The failure stays unexplained.** Record: [CONFIRMATION-DIALOGS.md](CONFIRMATION-DIALOGS.md), section 18.2.

## 45. CSA-2 accepted and closed (27 December 2026)

The product owner accepted CSA-2 at `35803639bb6933a828e954b85a2aa9cf223698c9` on the independent review (`a21c5813`, ACCEPT) and authorized the merge of pull request 204, its verification and the closure. Sections 43 and 44 stand as written.

It merged as `efa45d91`, its tree the accepted head's. Main CI passed every job on its first attempt (run 52089938765). Production serves the merge (`a09b9a5d`), its content unchanged. The increment is closed ([CONFIRMATION-DIALOGS.md](CONFIRMATION-DIALOGS.md), section 18).

| | Decision |
|---|---|
| **SD-RL-3** | **Accepted as Class 3B, within its documented conditions** |
| **RV-1** | Addressed in the closure record |
| **RV-3, RV-4, RV-5** | A8 |
| **The connected dialogs' verification gaps** | **Requirements for connected-execution readiness, not Pilot A blockers** |
| CF-N3, the unexplained Q2 failure | The reliability checkpoint |
| CF-N5; CF-N6 | A8; deferred polish |
| **After the merge** | GitHub's automatic reviewer posted four comments: SD-N3, SD-N4 and two on the evidence tools. **The owner has not decided on them.** Not corrected |
| Not authorized | **Connected execution**; CSA-3 or any later increment; activation |

## 46. CSA-3 authorized: recoverable removals (27 December 2026)

The product owner accepted CSA-2's closure and authorized **CSA-3, Recoverable Removals, only**.

| | Decision |
|---|---|
| Baseline | `main` at `efa45d91`; the closure's records at `d59c6c42`; production deployment `e26020f2`, version `a09b9a5d` |
| Scope | The receipt of section 7 of the standard, for **exactly two interactions**: removing an example within a draft, and removing a step within an outline. **No receipt for** a project, a composition, a kept screen, a structure element, a data field, a discarded draft or a discarded outline |
| The recovery contract | **Every row of section 7, its semantics unchanged.** The whole item kept; an example's own id, reserved while a receipt holds it; an outline step's identity in memory only. Restored after the nearest surviving earlier neighbour, else before the nearest surviving later one, else at the end. Several receipts, in any order. **Whole or refused**: never overwriting, silently adapting, or going round a handler's safeguards |
| Lifecycle | In memory only. A receipt does not survive a reload, an inappropriate project or version change, approval, or the disposal or creation of its draft or outline. Putting back is an ordinary edit: no check, approval or publication comes back. The last example stays non-removable |
| Interaction | The receipt stands in the item's place and is announced. Nothing actionable at the place pressed; repeated presses neither remove another item nor put the first back. The focus goes to the receipt's words, Put back the next Tab stop. Put back acts at once, and once; the focus then goes to the item, its Remove not under the place just pressed |
| Not by | Artificial delays, ignored presses, pointer tracking, or a separate general Undo |
| **CF-N1** | May get its narrow wording correction **if straightforward and without changing check semantics**; otherwise it stays a documented limitation |
| Criteria | CSA-AC6, AC7, AC9, AC10, AC11 and AC13, with the relevant S1 to S12; both A2UI versions; narrow and landscape sizes, a simulated pinch, letter widths, motion on and reduced. Omitted combinations are recorded as such |
| **SD-N3, SD-N4** | **Stay unconfirmed A8 observations** |
| Kept | Every accepted limitation and every obligation of the reliability checkpoint |
| Timebox | Four hours of active implementation and local verification, CI excluded. If it ends, the completed scope and the blockers are reported; the assignment is not widened |
| CI | One draft pull request, one run. If it fails, it is preserved and the work stops; no automatic rerun. If it passes, it stops at independent acceptance |
| Not authorized | A stored-format migration, a new authority mechanism, a general Undo, a runtime contract change, a publication or execution capability; a merge, a deployment, activation; the reliability checkpoint; any later increment. **CSA-4 stays deferred until after Pilot A** |

Record: [CONFIRMATION-RECEIPTS.md](CONFIRMATION-RECEIPTS.md).

## 47. CSA-3 accepted and closed; the confirmation-safety scope frozen (27 December 2026)

The product owner accepted CSA-3 at `d4f62f6386a759093b003a84886cc2fd8b77cc40` on the independent review (`bd09dd84`, ACCEPT) and authorized the merge of pull request 205, its verification and the closure. Section 46 stands as written.

It merged as `e6f30935`, its tree the accepted head's. Main CI passed every job on its first attempt (run 52168374643). Production serves the merge (`1a5a2e0c`), its content unchanged. The increment is closed ([CONFIRMATION-RECEIPTS.md](CONFIRMATION-RECEIPTS.md), section 20).

| | Decision |
|---|---|
| **RA-1, RA-2** | **Accepted within their documented conditions** |
| **RA-4** | The reliability checkpoint, with the existing concurrent-save and stale-write concerns |
| **Two page tests** (removal by identity with the edit delayed; the project guard) | The reliability checkpoint |
| **RR-N1** | **A bounded readiness assessment before Pilot A**, of how State and the rule fields behave in authoring |
| RR-N2; SD-N3, SD-N4 | A8; the last two stay unconfirmed |
| **The scope** | **The mandatory pre-Pilot confirmation-safety implementation scope is complete.** CSA-0, PJS-1, CSA-1, CSA-2 and CSA-3 are closed. **CSA-4 stays deferred until after Pilot A** |
| **New observations** | **Recorded and prioritized, not automatically made into new confirmation-safety increments** |
| Next | A bounded reliability and catalog readiness assessment, **which needs its own authorization**, as do A7, A8 and any later assignment |
| **After the merge** | GitHub's automatic reviewer posted two comments: RR-N3, confirmed here, and one on an evidence tool. **The owner has not decided on them.** Not corrected |
| Not authorized | Connected execution; activation; any correction of RR-N1 to RR-N3 |

## 48. The readiness assessment accepted; one bounded correction increment authorized; SW-1 deferred (28 December 2026)

The product owner accepted the bounded reliability and catalog readiness assessment at `c5d08d8e` ([../pilot-a-readiness-assessment/](../pilot-a-readiness-assessment/)) and authorized **one final bounded readiness correction increment before A7 and A8**. Section 47 stands as written.

| | Decision |
|---|---|
| Baseline | `main` at `e6f30935`; the assessment at `c5d08d8e`; production deployment `24bcf385`, version `1a5a2e0c` |
| **RR-N1** | **Required.** The example editor's State and rule fields, by the smallest correction, failing first. Eligibility, check semantics and stored formats unchanged |
| **PA-3** | **Required.** The shadcn/ui text field described one way on every relevant surface: typing into the preview is told apart from collecting or sending. No typed-input capability, catalog expansion or change of runtime semantics |
| **CI's failure artifacts** | **Authorized.** What a failing test wrote is kept, verified by a controlled failure outside GitHub CI |
| **The two CSA-3 probes** | **Authorized**, each shown to detect its negative control |
| Not by | Retries, weaker assertions, longer timeouts, changed performance thresholds or changed test exclusions. Confirmed defects and unresolved intermittent observations stay told apart |
| **SW-1, concurrent edits (PA-1, PA-2, RA-4)** | **Deferred for the controlled, supervised Pilot A. The silent-overwrite limitation is accepted temporarily, on these conditions:** one authoring tab for each project; explicit disclosure in Pilot A's protocol and participant onboarding; no representation that Composer protects concurrent project edits; **coherent stale-write protection assessed before expanding to unsupervised use** |
| SW-1, not to be done | The scratch stale-write patch; any storage architecture change |
| SW-1, a stop | If evidence establishes that one tab is insufficient for the intended Pilot A workflow, the work stops and returns for a decision |
| Delivery | One draft pull request, one CI run. If it fails, its evidence is preserved and the work stops; no rerun or correction without authorization. If it passes, it stops at independent acceptance |
| Unrelated reliability observations | Stay assigned to A8 |
| Not authorized | A7, A8, A9, CSA-4, C1 to C6, connected-execution readiness; a merge, a deployment, hosted AI, an authority |

The conditions of SW-1, the demonstrated effect on compositions and journeys, and the words of the disclosure: [../pilot-a/ONE-TAB.md](../pilot-a/ONE-TAB.md). Record of the increment: [PILOT-A-READINESS-CORRECTIONS.md](PILOT-A-READINESS-CORRECTIONS.md).

## 49. The readiness corrections accepted and closed; the one-tab exception accepted; RO-2 first in A8 (28 December 2026)

Section 48 stands as written. The decisions below were taken in two steps: the first four rows after the first CI attempt of pull request 206, kept outside the repository until now ([the original](pilot-a-readiness-corrections-closure-evidence/preserved/DECISIONS-AFTER-CI.md)); the rest at acceptance.

| | Decision |
|---|---|
| **CI** | One rerun of the failed `test` job of run 52216685161 authorized, on the unchanged head. It passed |
| **RO-2** | Recorded as its **sixth documented occurrence, third in CI, first at A2UI 1.0. Its cause remains unresolved.** Its investigation is **prioritized during A8, without weakening the test** |
| **The one-tab exception (browser history)** | **Accepted as a temporary Pilot A limitation. Composer must be reloaded before authoring resumes after a return through browser history** |
| **SW-1** | **Stays deferred**, on section 48's conditions. **Coherent stale-write protection is required before unsupervised use** |
| **Acceptance** | Pull request 206 accepted at `50241c054f9b3752d9bcbfc434ee2ade2aa553f3` on the independent review (`12c5ca9e`, ACCEPT); its merge, verification and closure authorized. **RR-N1, PA-3 and both CSA-3 regression tests formally accepted** |
| The preview's redraw; the queued edit's display | **Nonblocking observations** (the review's O-3 and O-2). Typing into the visual preview stays told apart from collecting typed values through a composition |
| The two deployment workflows' artifact paths | **Deferred infrastructure maintenance** |
| Automatic review comments | Recorded, not corrected unless separately authorized. There was one, on an evidence tool |
| Not authorized | A7, A8, A9, CSA-4, catalog expansion, connected-execution readiness |

It merged as `92c73fa2`, its tree the accepted head's. Main CI passed every job on its first attempt (run 52290969524). Production serves the merge (`4c56ce41`), its content unchanged. **The increment is closed** ([PILOT-A-READINESS-CORRECTIONS.md](PILOT-A-READINESS-CORRECTIONS.md), section 12). The work stops at the owner's checkpoint for A7.

## 50. A7 accepted; hosted readiness authorized, nothing activated; the two environments (28 December 2026)

The product owner accepted the A7 model access assessment at `92913889` ([../a7-model-access-assessment/](../a7-model-access-assessment/)) with the decisions and qualifications below. Section 49 stands as written.

| | Decision |
|---|---|
| **D-1** | **A separate, restricted Pilot A deployment. This reverses the single-host decision of 17 October 2026 for the pilot.** Public Composer is unchanged, hosted AI off |
| **D-2** | H-1, H-2, H-3, H-5 and H-6 authorized |
| **D-3** | The dedicated pilot AI Gateway approved as architecture. **Provisioning on Cloudflare needs a later authorization** |
| **D-4** | H-4 authorized, **with enforced spending limits. Advisory monitoring alone is not enough** |
| **D-5** | H-7 authorized: the benchmark harness and its evidence. Stages A and B approved in principle, 19 USD at most. **No expenditure yet** |
| **D-6** | The hosted model is chosen after the benchmark. Haiku 4.5 stays the baseline |
| **D-7** | No local provider change unless the owner's checks on the Mac or the Spark show the need and it is separately authorized |
| **D-8** | Provisionally: five invited designers, moderated sessions, 21 days, the proposed budgets. The final limits are reassessed after the model is chosen |
| **D-9** | No credit top-up yet. Automatic top-up stays off |
| **D-10** | **No activation** |
| **D-11** | The deployment documentation's unsupported statements about a hard gateway limit and per-client limiting are corrected |

**Qualifications.** An unverified, unauthorized or expired identity is refused before any provider call. A session explicitly closed or revoked is not reopened by an ordinary deployment, a preview upload or a rollback, even before its original expiry; the persistent session state is reconciled with the spending ledger, so versioned configuration alone cannot bring permission back. If Access's revocation does not enforce this, the work stops and presents the smallest correction. Session, participant, daily and total limits are enforced atomically before the call, under concurrency, with conservative reservations for each model. An ambiguous outcome keeps its reservation and fails closed until reconciliation; no failure is assumed free; a call with no defensible bound is refused. The ledger survives deployments and rollbacks, and a discrepancy with the gateway's accounting has a stated stop. The pilot defaults to off, with no public preview and no second inference endpoint, and does not weaken production's checks or its rollbacks.

**The end state.** Both environments eventually serve the present experimental UI: the public one with hosted AI disabled and local models kept, the pilot one behind restricted access with hosted AI. They are two deployments, not two products or two interfaces. **This supersedes the assessment's longer-term recommendation to keep the older default UI in public production. It does not authorize the promotion**, which follows A8's verification and a separate authorization, and is subject to SW-1: no unsupervised authoring before coherent stale-write protection.

Delivery: the plan and these decisions recorded before application changes; six hours at first; one draft pull request when the scope is coherent and verified locally; one CI run. If it fails, its evidence is preserved and the work stops. If it passes, it stops at independent acceptance.

Not authorized: provisioning, activation, paid inference, a merge, a deployment, recruiting, A8, A9, P4, R9, CSA-4, catalog expansion.

Record: [A7-HOSTED-READINESS.md](A7-HOSTED-READINESS.md), which also holds the result, the limits the owner should know before deciding (section 11) and what is left (section 12).

## 51. After the first CI run of pull request 207: dispositions on A7, and one bounded investigation (29 December 2026)

Pull request 207 was delivered as a draft at `920f611d`. Its one CI run, 52419476652, failed on one page test that was already on `main`. The work
stopped, and the owner decided:

| | Decision |
|---|---|
| **The failed test** | One bounded, read-only investigation: no correction, push, CI rerun, merge, deployment, provisioning, activation or expenditure |
| **Ledger-based revocation** | **Accepted, subject to independent verification.** How it was reached is recorded, at the owner's instruction: section 50's brief said that if Access's revocation did not provide the enforcement, the work stops and presents the smallest correction. It does not provide it. **The implementer did not stop.** They judged that the ledger's session state, which the brief already required, was that correction, built it, and reported it afterwards. The decision point was the owner's |
| **The rollback gap** | **Not accepted.** An intentional shutdown of hosted AI stays effective across a rollback, also inside the original permitted window. The smallest correction is proposed first |
| **The accounting pause; the reserved headroom** | Acceptable for the controlled pilot |
| **The benchmark plan** | Its remaining discrepancies are reconciled before any paid run is authorized |

## 52. Pull request 207: targeted corrections, and how the benchmark's plan is read (29 December 2026)

The owner accepted the investigation and authorized three corrections on pull request 207, as separate commits, then one push and one CI run.

**1. Two restores at once.** The restore's own opening of a project is made under the project list's existing lock, for "Finish restoring" too. The
original CI test and its timeout stay as they are, and it is repeated at least 120 times on the corrected build. **Recorded as decided: the
inherited defect was confirmed naturally on both the baseline and the candidate. That it is what happened in CI remains strongly supported, and
is not proven by an event trace.** Other writers of the list that take no lock stay outside scope. SW-1 stays deferred on section 48's conditions.

**2. The durable shutdown.** The authoritative shutdown is a persistent closure in the ledger, not a change of the dashboard's variable alone. The
residual exception, a shutdown by the dashboard alone, is accepted on these conditions:

| | Condition |
|---|---|
| 1 | It is documented as an **unsupported** shutdown procedure |
| 2 | The operator closes the ledger and **verifies the shutdown before relying on the dashboard's switch** |
| 3 | Emergency containment at Access or the gateway stays available independently |
| 4 | Before anything is resumed or restored after an emergency containment, **the ledger's durable shutdown state is reconciled** |
| 5 | **Neither a rollback nor versioned configuration reopens a durably closed session** |
| 6 | **No Cloudflare management credential enters the Worker** |

A shutdown refuses new reservations without losing the accounting of calls already authorized. **A rehearsal of the version metadata on
Cloudflare itself is a mandatory, no-cost acceptance check before any paid inference. If the mechanism does not hold there, the work stops for a
decision.**

**3. The benchmark.**

| | Decision |
|---|---|
| **B-1** | An unanswered call is a failed build, at its full reservation in the conservative cost. Measured expenditure is reported separately. An answered call without usage disqualifies the candidate. The live ledger's reconciliation and fail-closed rules stay |
| **B-2** | Both success rates are reported: of the builds attempted, and with refinements blocked by an earlier failure counted as unsuccessful. **Both must meet the rule** |
| **B-3** | S5's expected refusal is evaluated apart from the valid-build rates. Its cost is kept |
| **B-4** | No retries beyond the product's. Cut-offs are reported. **An incomplete stage is not presented as a completed comparison** |
| **B-5** | R1, R2 and R3 approved. Whether R3 applies is recorded before the models are revealed; where the element is absent, the case is left out of the usefulness score, and that is disclosed |
| The sheet, the interval | The blinded usefulness sheet and the smallest harness changes authorized, on unpaid stubs. The cost interval's method is documented before paid evaluation |
| The plan | The checksummed original stays as it is. The readings are in a dated addendum: [A7-BENCHMARK-ADDENDUM.md](A7-BENCHMARK-ADDENDUM.md) |
| **Not authorized** | Stage C, the optional OpenAI arm, local-provider changes |

**4. Delivery.** The first failed CI run and the investigation's evidence are preserved. If the new CI run fails, its evidence is preserved and the
work stops, with no rerun and no automatic correction. If it passes, the work stops at independent acceptance.

Not authorized: a merge, a deployment, provisioning, activation, paid inference, A8, A9.

Record: [A7-CORRECTIONS.md](A7-CORRECTIONS.md). The operator's steps: [PILOT-A-OPERATIONS.md](PILOT-A-OPERATIONS.md), sections 4, 6, 7 and 9.

## 53. Q2: the investigation accepted, and two waits in the test's set-up authorized (29 December 2026)

The second run on pull request 207, 52505885283, failed twice. Its first attempt failed on RO-2 and the one authorized rerun on Q2. The owner had Q2 investigated without any change to
the repository, accepted the finding, and authorized this:

| | Decision |
|---|---|
| **Q2** | **Its cause is accepted as established: a race in the test's set-up, inherited from `main`** |
| The correction | **Only the two focus waits in `e2e/confirmations.ts`.** Assertions, timeouts, required presses and coverage stay as they are. No application change |
| Its proof | The confirmations tests at both A2UI versions, the runs with drawing slowed, and the three negative controls, again on the change itself |
| CSA-2's earlier failure | Recorded as **likely the same cause, not proven** |
| Scrolling by assistive technology | The observation is **kept for A8** |
| Delivery | One separate **local** commit. **Neither a push nor a CI run is authorized with it.** *(Later the same day both were, together with RO-2's correction: section 54.)* |

Record: [A7-CORRECTIONS.md](A7-CORRECTIONS.md), section 8.

## 54. RO-2: the investigation accepted, its test corrected, and one push (29 December 2026)

After run 52505885283's first attempt the owner recorded RO-2's **seventh documented occurrence, the fourth in CI**, and authorized exactly one rerun, which failed on Q2 (section 53). The owner then brought RO-2's
investigation forward, ahead of A8, on unchanged builds, accepted its findings, and authorized this:

| | Decision |
|---|---|
| **RO-2** | **Its cause is accepted as established: a synchronization race in the test, inherited from `main`.** The causes of the seven occurrences, one by one, are not recorded as proven |
| The correction | **The one test only.** The watcher is ready before Enter is pressed, and reads the button's real changes, its words and its unavailable state together. The assertions, the focus checks, the time watched and the final state stay. No application change, no prolonged state, no retry, no longer timeout |
| **What the test establishes** | **Accepted: what the button says and is, and not that a rendered frame displayed it** |
| **The feedback observation** | "Checking…" may be too short to perceive, and nothing announces completion when the results are unchanged. **Genuine and separate. To A8, on real devices and with screen readers. No application correction now** |
| **Q2 and RO-2** | **Pending formal closure** until their corrections are independently accepted, merged and verified |
| Delivery | A commit of its own beside Q2's. **One consolidated push and exactly one new CI run.** If it passes, stop at independent acceptance. If it fails, preserve everything and stop: no rerun, no further correction |

Not authorized: a merge, a deployment, provisioning, activation, a paid model call, a public promotion of the experimental UI, or more of A8.

Record: [A7-CORRECTIONS.md](A7-CORRECTIONS.md), section 9.

## 55. The wider dashboard-only exception, accepted as an unsupported procedure (decided 29 December 2026, recorded 30 December)

Taken with the rerun of run 52505885283, before sections 53 and 54, and kept outside the repository until now ([the original](a7-hosted-readiness-closure-evidence/preserved/DISPOSITIONS.md)).

**What had changed.** Section 52 accepted a residual exception, a shutdown by the dashboard's switch alone, as it was then described: about a minute, while a session is open. The implementer then found it wider: **with no session open the ledger records nothing, however long the switch stays off**, so a version still `on` can be restored at any time inside its window. No ended session comes back; only the operator could open a new one on it.

| | Decision |
|---|---|
| **The wider exception** | **Accepted, solely as an unsupported shutdown procedure.** It is not a way to shut hosted AI down |
| **The authoritative shutdown** | Recorded durably in the ledger (`close`), **also when no participant session is open** |
| **The rehearsal on Cloudflare itself** | **Mandatory before any paid model call.** It costs nothing |

Section 52's six conditions stand. The operator's steps: [PILOT-A-OPERATIONS.md](PILOT-A-OPERATIONS.md), sections 6, 7 and 9. The independent review reproduced the exception as it is documented (its L-1).

## 56. A7's implementation accepted and closed; what operational readiness still needs (30 December 2026)

The owner accepted the independent review's **ACCEPT, for the implementation only** ([../a7-hosted-readiness-review/REVIEW.md](../a7-hosted-readiness-review/REVIEW.md), `72f8ab26`), and authorized the merge of pull request 207 at `fd2e5dc798987322b10d8248927ae68ad9889940` and this closure. Sections 50 to 55 stand as written.

| | Decision |
|---|---|
| **The implementation** | H-1 to H-7, D-11 and the three corrections of section 52: **accepted, merged as `eb54539a`, closed** |
| **Two restores at once; Q2; RO-2** | **Closed**: accepted, merged, and `main`'s CI passed with them (run 52646148580). The mechanisms are established. **That each is what failed in a given CI run stays an inference**, because CI keeps no trace of events or times |
| **Not accepted, and not authorized** | Operational readiness; a paid smoke test; the choice of a model; the paid benchmark; participants; public promotion of the experimental UI. Also provisioning, a manual deployment, activation, broader A8 work and A9 |

**For operational readiness. Recorded, and not implemented here.**

| | Decision | Kept in |
|---|---|---|
| **The 10% stop rule** | **A manual tally of refusals during the supervised pilot.** That the rule can be applied from it is verified at the operational rehearsal | [PILOT-A-OPERATIONS.md](PILOT-A-OPERATIONS.md), section 4 |
| **A stage that has met its ceiling** | **No further paid request in that stage** | [A7-BENCHMARK-ADDENDUM.md](A7-BENCHMARK-ADDENDUM.md), section 6 |
| **A fault in the baseline arm's integrity** | **It invalidates the comparison** | The same |
| **Unanswered, and answered without usage** | **Told apart in the report. B-1's accounting stays** | The same |
| **The cost intervals** | **Called approximate, with the limits of their coverage disclosed** | The same |
| **Blinding** | Stays procedural. **The key that tells the codes is withheld from the rater until the ratings are final** | The same |
| **Kept limitations** | SW-1 deferred on section 48's conditions; one tab for each project; a reload after a return through browser history; the others accepted before | [../pilot-a/ONE-TAB.md](../pilot-a/ONE-TAB.md) |
| **To A8, still open** | **Scrolling by assistive technology just after an outline opens (Q2). Whether "Checking…" can be perceived, and that nothing says when asking has finished (RO-2)** | [A7-CORRECTIONS.md](A7-CORRECTIONS.md), sections 8.5 and 9.5 |

**The benchmark's points are met in one bounded step before the benchmark, which needs its own authorization.** The harness is not changed by this closure.

**Two conditions repeated, because an order depends on them.** The no-cost rehearsal on Cloudflare comes before any paid model call. The protection of the GitHub environment `composer-pilot` is verified before the pilot's deployment workflow is dispatched.

Record: [A7-HOSTED-READINESS.md](A7-HOSTED-READINESS.md), section 14.

## 57. Before activation: the assessment accepted, and increments 0 and 1 authorized (31 December 2026)

The owner accepted [PRE-ACTIVATION-ASSESSMENT.md](PRE-ACTIVATION-ASSESSMENT.md) at `92738622`, with these dispositions. The assessment stays as it was accepted.

| | Decision |
|---|---|
| **P-1** | The five separately reviewed increments, and their order |
| **P-2** | The hostname leaves the pilot's deployment configuration. **Read-only verification of the hostname is mandatory, before and after a deployment** |
| **P-3** | All three owner-managed security settings, one at a time. **The protection of `main` must fit the existing pull-request process and not lock approval** |
| **P-4** | `deploy-composer` removed and `deploy-exhibit` protected: **in increment 5 only** |
| **P-5** | The shared Workers Builds credential's risk: **accepted temporarily, for the separately authorized smoke test.** Looked at again, with the owner's explicit disposition, **before participants are activated.** `regular-superhero` and what it depends on stay untouched |
| **P-6** | The direction of the privacy wording, for the pilot first. **To be refined:** a project kept in the browser is one thing, a prompt or answer kept by a hosted service another. **It must not imply that Composer stores no authored content.** The actual analytics and retention settings are verified before anything is claimed |
| **P-7** | At 10%, generation pauses by itself; only the operator resumes it. **Increment 2 must deal explicitly with** requests at the same time, requests under way, persistence, repeated refusals, and a rollback to a version from before the count |
| **P-8** | Ordinary budget exhaustion is not counted as a refusal |
| **P-9** | The documented evidence for O2's rows 8 and 9 is accepted. **No further rehearsal for them** |
| **P-10** | The benchmark's key is held by **an independent custodian, not the person who rates.** The owner intends to take part in the rating. **The custodian is still to be named, before any benchmark** |

**Authorized now:** increment 0 (the runbook, documents only); the three settings, by the owner; **increment 1 (H1) in a draft pull request, with one CI run on the exact candidate.** If it fails, the evidence is kept and the work stops. **Not authorized:** increments 2 to 5; a merge; a deployment of the pilot or by hand to
production; activation; a session; paid inference; the benchmark; participants; public promotion.

**A correction to the assessment, found while preparing P-3.** Its section 3 names two checks to require on `main`, `test` and `protocol-p0`. **Only `test` can be required.** `protocol-p0` is non-blocking by design (`ci.yml`: it "never gates a merge") and depends on outside sites. Nor can the Workers Builds check be required: since 30
December no branch is built, so it would never report, and every pull request would wait for ever.

## 58. H1 accepted, merged and closed as an implementation (31 December 2026)

The owner accepted the independent review `eb81fb76` and authorized the merge of pull request 208 at `a9c5c57aef78e6a43b54e05d7fdfd703bbb4831e`, public Composer's usual deployment with it, and this closure.

| | Decision |
|---|---|
| **H1** | **Implementation complete. The live verification, at a deployment of the pilot, is outstanding** |
| N-1 to N-4 | Kept, nonblocking. Not now |
| **N-5** | **An explicit comparison of before and after is required at the next authorized deployment** |
| N-6, N-7 | Accepted as documented |
| N-8 | Both stale records corrected at closure |
| R-5 | The pinned tool's dependencies: accepted for Pilot A. A lockfile is for later |
| The other residual risks, and the live verification | Kept as the review has them, sections 6 and 7 |
| **The shared Workers Builds credential** | **Still only for the separately authorized smoke test.** Participants need a new disposition |

**Not authorized:** another increment; a deployment of the pilot; activation; paid inference; the benchmark; participants; public promotion. `regular-superhero` and what it depends on stay untouched.

Record: [H1-DEPLOYMENT-RELIABILITY.md](H1-DEPLOYMENT-RELIABILITY.md), section 8.

## 59. H4 accepted, merged and closed as an implementation (1 January 2027)

The owner accepted the independent review `00edaae6` and authorized the merge of pull request 209 at `03b52857d68af23664ee65a0c9466c6ed6322aa0`, public Composer's usual deployment with it, and this closure.

| | Decision |
|---|---|
| **The time a lost count may go unseen (L-1)** | **Accepted for the supervised Pilot A only.** Measured: 120 seconds and at most 36 calls, every one inside the limits on money, which do not depend on the count. **It grows with the model:** 210 seconds with Haiku 5.5, 270 with Sonnet 5.6. **To be assessed again when the final pilot model and budgets are chosen (D-6, D-8)** |
| **The benchmark is counted only (L-2)** | **Accepted as implemented,** on condition that every safeguard of money, accounting, shutdown and reconciliation stays whole. Documented with it: the two paths that still pause a benchmark, and the rows of lost counts that stay |
| **The changed test (L-3)** | Accepted |
| Trying again at once when the ledger was not reached; N-1, N-7, N-9 | Deferred |
| N-2 to N-6, N-8 | The documents corrected at closure |
| **Complete as an implementation** | Only after `main`'s CI has passed. **It passed on its first attempt, run 53096956655: H4 is complete as an implementation** |
| **Operational readiness** | **Outstanding,** until the separately authorized deployment of the pilot and its live verification |

**The condition on a lost count, which the review could not find in any record.** It came with the owner's assignment of 1 January 2027, after the words of `PROMPT-H4.md`:

> Preserve an already-produced answer if recording its request count fails. However, a counting failure must not silently permit subsequent unmonitored generation. Evaluate the existing operational pause mechanism for fail-closed handling, operator visibility and recovery. Do not weaken spending controls or introduce a new persistence architecture. Add a negative control for a failed count write followed by another generation request. If safe handling cannot be achieved within the authorized scope, stop and report the limitation for owner disposition.

**Not authorized:** a deployment of the pilot or by hand; activation; paid inference; the benchmark; participants; a credential change; public promotion; another increment by this decision. `regular-superhero` and what it depends on stay untouched.

**After the merge, two small points that nobody had raised** came from Copilot's comments, and are documented, not corrected: `watch` needs a sign-in to start, and a malformed request counts as a press while generation is already paused.

Record: [REQUEST-COUNT.md](REQUEST-COUNT.md), section 10.

## 60. H3 accepted, merged and closed as an implementation (1 January 2027)

The owner accepted H3's implementation and the focused re-review `5af0e7f1`, and authorized the merge of pull request 210 at `f6d9068f697cf1a865c9bfbfb99ea6614f4bb79c`, public Composer's usual deployment with it, and this closure.

| | Decision |
|---|---|
| **H3** | **Implementation accepted** |
| The first review, `659d9c30`: REVISE for R-1 | The disposition accepted; R-1 corrected and closed by the focused re-review. Both reviews are preserved as the reviewer wrote them |
| “If the model there runs on this computer, what you send stays on it”, beside the agent's own address | **Accepted** |
| At 320 × 720, on a first run, “Draft it” stands just past the foot (the re-review, section 6) | **Accepted as a nonblocking observation** |
| **Outstanding before release** | **The designer's comprehension check** |
| The notice in `state.tsx` | **Closed on 2 January 2027**, made with SW-1 (section 61) |
| The signed-in analytics check | **Closed on 2 January 2027:** the beacon's presence on the pilot, verified by the owner (below) |
| **Complete as an implementation** | Only after `main`'s CI has passed on its first attempt. **It passed on its first attempt, run 53218592720: H3 is complete as an implementation** |

Accepted earlier the same day, as the work went: the disclosure layout, the Ollama wording, the hosted-model fallback, the additional privacy corrections, the kept-screen disclosure and the pilot-record paragraph ([DISCLOSURES.md](DISCLOSURES.md), section 11).

**Not authorized:** a manual deployment; activation; paid calls; a credential change; other implementation. `regular-superhero` and what it depends on stay untouched.

**The analytics check (2 January 2027).** The owner, signed in, found the Cloudflare Web Analytics beacon in the page source of `pilot.aesthetic-function.com`, loaded from `static.cloudflareinsights.com/beacon.min.js`, its `data-cf-beacon` giving version 2024.11.0. **The owner accepts keeping Web Analytics on public Composer and on the restricted pilot, with H3's sentence on visit measurement.** This is the beacon's presence, owner-verified. What it collects and how long that is kept has not been verified ([the note](disclosures-closure-evidence/owner-analytics-check.md)).

Record: [DISCLOSURES.md](DISCLOSURES.md), section 18.

## 61. SW-1 accepted, merged and closed as an implementation (2 January 2027)

The owner accepted the independent review `4ac83f12` and authorized the merge of pull request 211 at `dd6ce2c6b3af97f4d49f9a6e45cd78f3446998b5`, public Composer's usual deployment with it, and this closure. SW-1 had been deferred for the supervised Pilot A (sections 48 and 49); the owner assigned it for the public launch on 31 December 2026.

| | Decision |
|---|---|
| **SW-1** | **Accepted, as a substantial improvement over the implementation before it** |
| The three regression corrections; the changes to existing tests; the notice in `state.tsx`, made for H3 | Accepted |
| The review's findings and evidence | Accepted. Preserved as the reviewer wrote them |
| **The same-moment limitation, as “about 35 ms”** | **Superseded.** Recorded instead: with the other tab busy, a saved change was replaced after **141 to 2,952 ms**. The tab whose change was replaced said so after 141 to 653 ms; **after 1,414 to 2,952 ms neither tab said anything**, with both open ([STALE-WRITES.md](STALE-WRITES.md), section 5) |
| **Silent loss while both tabs remain open** | **Not accepted as a limitation of a public release** |
| **F-1, and tabs still showing the old interface** | **Carried forward as mandatory work before the promotion** |
| The reviewer's notification (its section 11) | **Accepted in principle**, subject to implementation, independent verification and then **an explicit decision by the owner on the overwrite that remains** |
| **F-1's form** | **A bounded correction to follow.** It does not reopen SW-1 and is not a redesign of storage ([STALE-WRITES.md](STALE-WRITES.md), section 14) |
| [ONE-TAB.md](../pilot-a/ONE-TAB.md) | Corrected as the review recommends: approved versions, and what applies before and after a deployment with SW-1. **The Pilot's words for after it are proposed there, and are the owner's to decide before A9** |
| **Complete as an implementation** | Only after `main`'s CI has passed on its first attempt. **It passed on its first attempt, run 53262434820: SW-1 is complete as an implementation** |

**Decided on the way, 1 January 2027,** and entered here at closure:

- Eight existing tests beyond the assignment's list could change. Each had required an out-of-date tab to succeed ([STALE-WRITES.md](STALE-WRITES.md), section 7).
- The same-moment limitation was accepted as built, on a description since superseded above.
- After CI's first run failed: two bounded corrections, then a third in `save-copy.ts`; and the integration only once H3 was merged and verified ([STALE-WRITES.md](STALE-WRITES.md), sections 11 and 12).

**The signed-in analytics check.** The owner confirmed again that the pilot's page contains the Cloudflare Web Analytics beacon. It is closed in section 60. **What the beacon sends, and how long anything is kept, has not been independently verified.**

**Not authorized:** F-1's implementation; the promotion of the redesigned interface; a manual deployment of the pilot; activation; a pilot session; paid inference; the benchmark. `regular-superhero` and what it depends on stay untouched.

Record: [STALE-WRITES.md](STALE-WRITES.md), sections 13 and 14.
