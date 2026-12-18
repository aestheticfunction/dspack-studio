# A6.3a: independent acceptance review of promotion-record safety

**Verdict: TARGETED REVISIONS REQUIRED.**

The fail-closed gate does what the owner decided, wherever this review exercised it: an unreadable promotions record
blocks the approval and the agent use of every composition of this device, from a fresh page and from a stale one, on
both design systems at both A2UI versions, and it writes nothing. The original bypass is closed.

Two material defects remain, and both must be resolved before A6.3a is accepted for merge:

- **F-1 (new in the candidate).** The corrected promotion writers can drop provenance that this tab holds. After
  another tab discards a block-made draft, a promotion in this tab stores that draft again **without** its promotions
  entry and forgets the entry in the session: the draft, its block items unresolved, is **approved in the same
  session**. A discard in this tab does the same after a reload. The checkpoint refused both. No test of the candidate
  covers it.
- **F-2 (the disclosed connected-mode bypass, reproduced).** In the local-only artifact, Send transmits an already
  finalized device version to the runner with no promotion check: while the record is unreadable, and also when the
  record is readable and the version's block items are unresolved. The runner stored both, and a person approved both
  on its authority; one was published to an agent group, while the page said that approval and agent use of versions
  made on this device were unavailable.

Four smaller items belong to the same bounded correction (F-3 to F-6). Nothing here is an architectural blocker.

This review implemented nothing, changed nothing in the candidate or in pull request 195, and deployed nothing.

Evidence classes used below: **[run]** executed by this review in isolated worktrees; **[CI]** read from the logs of
the two exact-head CI runs; **[read]** source inspection only; **[assumed]** not verified.

---

## 1. Identities and preservation

Verified at the start and again before this verdict ([identity/identities.txt](identity/identities.txt)). **[run]**

| | |
|---|---|
| Repository | `aestheticfunction/dspack-studio` |
| Draft pull request | 195, open, draft, base `main`; not modified by this review |
| Candidate | `c12c789a02474a1e30b0803867c7ad157539a92b`, head of `claude/loving-albattani-nqim54` |
| `main` | `fbe5a5ec873183c512ba8c423c8b03e8059b4cda` |
| Architecture checkpoint | `64587c753c14517580e3478bdc2bdd8a2da043a1`, head of `claude/zen-cerf-guson4`, ancestor of the candidate |
| A6.2 closure | `7f8ff998e90a7707bd29bfac56568e6e9e4a3af2` |
| Final A6.2 review | `85399eb0653d8622bf0fa2a7ffc76acc772219c6` |
| Owner decisions | `b0c526bdae204119f87e38c29bc2ca35524650dd` |
| Failing-first commit | `efade000f56df3b7537a80ff8fc4592bd85e9f9b` |
| Last code-bearing commit | `9eaca51183b858e957b89a3b5eb382f8ba4c7f54` |
| Implementation record | `327468582f3d1eed9bb7ae120efb27b46e0ea866` |
| CI | 49939046646 (head `9eaca51`), 49947931126 (head `c12c789`); both `pull_request`, attempt 1, success |
| Production | deployment `ca948f8a-982a-4a63-acbd-d7f621a86a83` serves version `8135182a-e55d-46ad-8595-d2a7e9a7d09c` at 100% |
| Emitter, generator, runtime | 0.10.0, 0.7.1, `r1a-3`: the files that carry them are unchanged |

Preservation, from a clean `git archive` extract of the candidate ([identity/](identity/)): **[run]**

- 35 checksum manifests; **34 verify in full**; 1,922 of 1,923 entries.
- `a6-2-evidence/main-ci-failure`: **27 of 28**. The manifest names `production/prod-specs.log`, which was never
  committed. This is the inherited, acknowledged discrepancy. It is preserved as it is: nothing was fabricated, and
  complete verification of that manifest is **not** claimed.
- The A6.3 architecture evidence: 66 tracked files, 65 of 65 checksums. A6.3a's evidence: 68 of 68.
- Both earlier architecture records (`A6-ARCHITECTURE.md`, `A6.2-ARCHITECTURE.md`) and `A6.3-ARCHITECTURE.md`, `A6.2.md`,
  `A6.1.md`, `A5.md`: the same blobs at the checkpoint and the candidate.
- `a6-2-review` (70 files) is tree-identical to `adf2b09`; `a6-2-corrections-review` (32 files) to `85399eb`. Every
  other preserved review directory (36) is tree-identical to `main`.
- The two commits after `9eaca51` (`3274685`, 64 files; `c12c789`, 6 files) change documentation only. The test files
  are byte-identical from `efade00` to the candidate ([scope/scope-verification.txt](scope/scope-verification.txt)).

## 2. Governing records and guidance

Read: `A6.3-ARCHITECTURE.md` sections 4.5, 8, 13 and 14; `A6.3a.md` in full; `A6-DECISIONS.md` section 11;
`ROADMAP.md`'s A6.3a entry (lines 58 to 60 and 144); the A6.3 architecture and A6.3a evidence; the A5, A6.1 and A6.2
records where they bear on origin, eligibility and the deferred `adoptStored` observation. The integrated source was
inspected directly. The architecture's disposable prototype was not used as an oracle: every probe drives the real
loader, gate, writers, approval, discovery and page.

gstack, pstack and tstack were read **as text only**, at the revisions the architecture records pin; nothing was
installed or executed ([skills/revisions.md](skills/revisions.md)).

## 3. The original bypass, reproduced and closed

**Probe A** ([probes/zz-review-a-states.test.ts](probes/zz-review-a-states.test.ts)): the nine states, on Astryx and
shadcn/ui, at A2UI 0.9.1 and 1.0. The fixture is this review's own, made through the real authoring writers
(`createComposition`, `approveVersion`, `createDraft`, `promoteBlockDraft`, `editDraft`, the product's own "Remove
them" resolution): a block-made Guide steps draft whose own check passes and whose block item is unresolved, among
others. The approval is the real `approveVersion` with a check that passed for exactly that draft. **[run]**

| State of the promotions record | Checkpoint `64587c7` | Candidate `c12c789` |
|---|---|---|
| Valid, block available | refused by the block's item | the same |
| Valid, block unavailable | refused ("the block … is not available") | the same |
| Invalid JSON | **APPROVED**, stored as approved; gate returned nothing | refused, nothing written, no `.preserved` |
| Unknown record fields | **APPROVED** | refused |
| Truncated | **APPROVED** | refused |
| Incompatible envelope | **APPROVED** | refused |
| Storage read unavailable | **APPROVED** | refused |
| Genuinely absent | approved (never promoted) | the same |
| Valid, no entry for the composition | approved (never promoted) | the same |

Checkpoint: 20 of 38 tests fail, each on the intended assertion. Candidate: 38 of 38 pass. The unknown-state refusal
is "this project's block information can't be read, so Composer can't tell whether this composition was made from a
block with items to resolve"; an ordinary draft is refused too, as the owner decided.

The unsafe overwrite and discard are reproduced in section 7. The final unit and browser suites against the
checkpoint are in section 10.

## 4. Enforcement coverage

Every consumer of the gate is traced in [ENFORCEMENT-INVENTORY.md](ENFORCEMENT-INVENTORY.md). **Probe C**
([probes/zz-review-c-enforcement.test.ts](probes/zz-review-c-enforcement.test.ts)) exercises them over each unknown
state, from a context loaded before the damage and from one loaded after it, on both systems and both versions.
**[run]** Candidate 76 of 76; checkpoint 68 of 76 fail.

| Consumer | Candidate, record unreadable |
|---|---|
| Draft approval and finalization (`approveVersion`) | refused, twice gated (authoring.ts:278 and :298) |
| Approval for an A2UI version (`approveProtocolNow`) | refused from a stale page (probe U5, the implementer's P3) |
| Eligibility (`agentEligibility` through the Library's effect) | not eligible, reason kind `promotion` |
| Discovery | offers nothing of this device; each exclusion says why |
| `authorizeReference`, `resolve` | `ineligible` |
| Simulated agent | chooses nothing; a use begun before the damage is refused (D7) |
| Connected Send of a draft | refused: "Not sent: …" (probe K2, K5) |
| **Connected Send of a finalized device version** | **not gated: F-2** |

Already approved device versions become ineligible while the record cannot be read; every stored key and the
authority record are byte-identical before and after; no `.preserved` copy is made. When the record is readable again,
the same context offers exactly the versions the existing rules allow: the approved ones return, a withdrawn version
stays withdrawn, and a version finalized with an unresolved block item (finalized while the record was absent, and
approved in the authority) stays blocked by its block. Nothing is approved, waived or restored by the recovery.

The refusals are the gate's, not disabled controls. Where the page does not offer a control (a block-made draft with
unresolved items is not offered Send or Approve), the handler behind it was driven through another route and refused
there.

## 5. Freshness and asynchronous boundaries

Changes were placed at specific boundaries with a store whose reads and writes can be hooked, and in the page with
hooks on `Storage` and on IndexedDB transactions. **[run]**

| Boundary | Observed on the candidate | Class |
|---|---|---|
| Record damaged after a library or discovery view loaded | every consumer refuses at its next call; the page shows the notice at its next render | closed |
| During `approveVersion`, at its versions read (after the first gate, before the late gate) | refused: "nothing was approved: …"; only the injected damage changed (D1) | closed |
| During `approveVersion`, at the versions write (after the late gate, same synchronous task) | approved (D2) | not closable without a transaction; another tab cannot interleave inside a synchronous task |
| During `approveVersion`, at its authority update | approval recorded; nothing offered while unreadable (D3) | residual; eligibility re-reads |
| **`approveProtocolNow`: after its gate read, before `authority.update`** | **approval recorded while the record is unreadable** (probe V1, both A2UI versions) | **stale asynchronous decision: F-3** |
| Discovery, damaged while it lists | nothing listed after the damage (D4) | closed |
| `authorizeReference`, damaged after its gate read | returns `ok` for that call; the next call refuses (D5) | stale asynchronous decision, milliseconds wide; limitation L-2 |
| `resolve`, damaged while the governed host renders | returns the rendering; no re-authorization after `host.show` (D6) | limitation L-2 |
| Simulated agent, damaged between discovery and use | the use is refused (D7) | closed |
| Loaded while unreadable, then readable | the gate follows the record at once; a block-made draft is still refused by its block (D8) | closed |
| Connected Send, damaged as the first call leaves | sent (K6) | covered by F-2's correction as far as a client can |

What this review does **not** claim: that every boundary is safe because it called the gate earlier. The late gate
in `approveVersion` is close to its consequential write. `approveProtocolNow` has no late gate (F-3).
`authorizeReference` and `resolve` (discovery.ts, unchanged by A6.3a) decide once per call; `session.ts`, which shows
screens to a person, re-authorizes before and after `host.show` (session.ts:281 and :285), and `resolve` does not. The
approval recorded in D3 and V1 never makes a version usable by itself: eligibility reads the record again at every
use, and it stayed ineligible until the record could be read. A6.3a is not required to provide a transaction against
noncooperating writers, and none is claimed.

## 6. The connected-mode send bypass (F-2)

**Probe K** ([probes/zz-review-k-connected.spec.ts](probes/zz-review-k-connected.spec.ts)) runs the local-only
artifact against the real local runner, through the real connected workflow. Every write the page sends to the runner
is recorded where it leaves the page (method, path, the definition the body carries), and the runner's own list of
stored definitions and its authority record are read back. The Sample's device records are the real writers'
([probes/zz-review-k-fixture.test.ts](probes/zz-review-k-fixture.test.ts)). **[run]**

| Case | Checkpoint | Candidate |
|---|---|---|
| K1 a block-made **draft**, block item unresolved, record readable | Send not offered; no write | the same |
| K2 an ordinary **draft**, record made unreadable while the confirmation is open | **sent**: `POST candidates` carries v6 | refused: "Not sent: the Sample's block information can't be read, …"; no write; still a draft |
| K3 an **already finalized** device version, record unreadable before the page loads | sent | **sent**: `POST candidates` carries `hotel-results@5`; the runner stores it |
| K3 the same, record made unreadable after the page loaded | sent | **sent** |
| K4 an already finalized **block-made** version with two block items unresolved, record readable | sent | **sent**: `POST candidates` carries `records-table@1` |
| K5 Send as the next number from a finalized version, record unreadable | **sent** as v6 | refused: "Draft v6 was made from v5, and not sent: …"; no write |
| K6 record made unreadable as `POST candidates` leaves the page | sent | sent (the gate had passed before the change) |
| K7 a genuinely packaged Sample version, record unreadable | sent | sent, as the owner accepts |

On the candidate, after K3: the page offered **Approve for A2UI 0.9.1** and **Publish**; both succeeded
(`POST …/approvals`, `POST publications`); the authority reads `approved` for 0.9.1 and the version is published to
`concierge-test`, while the page's notice still reads "Approval and agent use of versions made on this device are
unavailable until that information can be read." After K4 the authority reads `approved` for a version whose block
items the local gate refuses (the same writer refused it while it was a draft: "the block's actions "records_create",
… cannot be bound").

**Assessment.** The runner receives definitions that the applicable local gate refuses. The candidate narrows the
bypass (drafts are gated, K2 and K5) but leaves the finalized-version path as it was. That path matters for exactly
the versions A6.3a exists for: a device version whose promotion state cannot be established (K3), and one whose
block obligations are known to be unresolved (K4; the pre-A6.3a build could finalize such a version over an
unreadable record). The artifact is local-only and not deployed; that limits who is exposed today, not what the code
does. It is **actionable before A6.3a's closure**.

**Smallest correction** (not implemented): in `sendNow`, immediately before `connection.send` (library.tsx:1491),
after any finalization and after the hash is computed, evaluate the existing gate on the version about to be sent,
`promotionBlockers(state.loaded, final)`, and refuse with "Not sent: …" when it returns anything. This one check
covers the unknown state for device versions, known unresolved items and an unavailable block; a packaged Sample
version passes the unknown state as it does everywhere else (K7 stays as it is); and its position makes it the late
revalidation for the draft and next-number paths too. The implementer's suggested refusal "while `promotionState` is
unknown" at the top of `sendNow` would not cover K4.

No change to the runner, to the authority or to the publication protocol is needed or recommended. Approve and
Publish on the authority do not need a gate of their own: a definition is immutable once the authority stores it, so
gating its entry is sufficient. Versions already on an authority are historical; no repair is authorized. The
exchange itself (K6: a change while the request is in flight) cannot be closed by a client.

## 7. Promotion-record writers

**Probe B** ([probes/zz-review-b-writers.test.ts](probes/zz-review-b-writers.test.ts)), against the real storage
implementation (`readRecord`, `writeRecord`, the scoped store), over an in-memory `Storage`. **[run]** Candidate 58 of
68 pass (the 10 failures are the reproductions of F-1, L-3 and L-4 below); checkpoint 8 of 68.

| | Checkpoint | Candidate |
|---|---|---|
| Promote over an unreadable record, before and after load (20 cases) | 4 of 20 keep the record; a `.preserved` copy made in 12 | 20 of 20 byte-identical; no `.preserved`; refused, "…so nothing was made"; nothing written |
| Discard over an unreadable record (20 cases) | 12 of 20 keep it | 20 of 20 byte-identical; the draft is discarded; the result says the record was left as it is |
| The provenance write fails | a session draft is made; its next edit stores it; after a reload it has no entry and the gate returns nothing | refused; nothing written |
| The draft's removal fails | the entry is removed; after a reload the draft is back and ungated | the entry is kept; the draft stays gated |
| Readable-record promote and discard | unchanged | unchanged |
| Another tab's entry, added since the view loaded | dropped | kept |

### F-1. A stale tab's promote or discard drops provenance it holds (new in the candidate)

Two tabs on one project. Tab A holds a block-made draft X whose block item is unresolved. In tab B the designer
discards X: the draft and its entry leave storage. Tab A is not reloaded. **[run]** (probe B8, both design systems)

| Then, in tab A | Checkpoint | Candidate |
|---|---|---|
| **S1** promotes another block | X's entry is written back; X is refused in the session and after a reload | X's draft is back in storage, its entry is **not**; the session's gate returns nothing; **X is APPROVED in the session**, and after a reload |
| **S2** discards a different block-made draft | X is refused in the session and after a reload | refused in the session (the session still holds the entry); **APPROVED after a reload** |
| **S3** edits X | APPROVED after a reload | the same (inherited; limitation L-4) |

- **Source.** `promoteBlockDraft` builds the list from the stored record alone (authoring.ts:230) and that list also
  replaces what the session holds (`withLibrary(loaded, library, { drafts, promotions }, origin)`, :240), while its
  drafts write stores every draft the tab holds, X included (:236). `discardDraftVersion` writes the stored list less
  its own entry (:155 to :157) and its drafts write stores X again (:140).
- **Impact.** A block-made draft with unresolved block items is approved through the real approval, from ordinary
  actions in two cooperating tabs of the product, with no damaged record and no foreign writer. In S1 it needs no
  reload.
- **Invariant.** The owner's "no partial mutation grants eligibility" and "entries … are not silently removed"; the
  candidate's own design statement (A6.3a.md 5.2): "an entry this tab holds is never dropped because another tab's
  discard removed it." The gate honours it (`promotionState` merges what is held with what is stored); the writers
  do not.
- **Why it was not caught.** The implementer's NC7 and NC10 test one direction only (the writer must keep what
  another tab **added**). Its held-provenance control tests the gate, not the writers. Section 10.
- **Smallest correction** (not implemented), in authoring.ts only: both writers start from the same merged list the
  gate uses, the stored entries plus any entry this tab holds that the stored record lacks, then add or remove their
  own entry; `promoteBlockDraft` keeps that merged list for the session. Failing-first tests: S1 and S2, in the
  session and after a reload.
- **Owner authorization.** None beyond authorizing the correction: it is inside the authorized writers.

### The double read, and other writer questions

- **The writer's read and `writeRecord`'s own read** (probe B7). A record that becomes *incompatible* between them
  is refused by `writeRecord` and reported. One that becomes *malformed* is replaced, with the other bytes kept in
  `.preserved`; one whose reads start to throw is replaced with no copy (`writeRecord` treats an unavailable read as
  writable; storage.ts:454 to 461, unchanged). Both reads are in one synchronous task with nothing awaited between
  them, so another tab cannot place a change there; the probe needed a hook inside the read. Classified as
  unsupported noncooperating concurrency and inherited `writeRecord` behaviour, not a new defect (limitation L-3).
- **Held and stored information that disagree** (probe B9). An entry the tab holds keeps gating in that tab whatever
  the stored record says; an entry the record gains counts at once in a tab that loaded without it.
- **Intentional discard and loss of provenance** are told apart everywhere except in F-1 and L-4.

## 8. The packaged Sample, and sessions without storage

**Probe E** ([probes/zz-review-e-sample-nostorage.test.ts](probes/zz-review-e-sample-nostorage.test.ts)). **[run]**
12 of 12 on the candidate.

The packaged exemption is sound:

- With the Sample's record unreadable, all 8 packaged versions are unblocked and every device version is blocked,
  including a device version **of a packaged composition** (`hotel-results@5`). Agents are offered exactly the
  packaged versions a readable record offers.
- A promotion never takes a packaged composition's id: forced to, it made `conversion-review-2`, origin `device`.
- Origin is not stored metadata. The loader derives it from which record a version came from (runtime.ts:336 to
  338), and every real writer leaves `device`; so missing, wrong or stale stored origin cannot exist. A library
  object with a forged origin map does exempt a Sample version, but nothing in the product builds one, with one
  local-only exception below.
- In an own project every version is this device's whatever its origin map says (5 of 5 blocked with the map forged
  to `packaged` and with it empty).
- One project's unreadable record leaves another project and the Sample exactly as they were, and the reverse.
- **Local-only, recorded:** `adoptStored` (connected/index.ts:45) adds a version read from the runner's authority
  with no origin entry, so it counts as packaged and is exempt (limitation L-5; the A6.1 deferred observation).

Sessions without storage, distinguished:

| Case | What the implementation does | Safe? |
|---|---|---|
| A genuinely ephemeral workspace (`loadLibrary(null)`) | the session's own provenance gates its own draft; nothing persistent exists to hide | yes |
| No storage adapter from the start (`window.localStorage` throws or is absent) | `browserStore()` is null; the workspace loads with no project and no device content (probe V3, in the page: no error) | yes |
| A scoped store whose record reads throw | unknown; approval refused, said, nothing written (probes F3 and V2) | yes |
| A persistent workspace whose adapter is missing for an approval | refused: nothing can be written. The gate itself answers "known" (probe F4) | yes, by the write |
| **A persistent workspace whose adapter is missing for one promotion, then returns** | the draft is kept for the session with no stored entry; its next edit stores the draft; after a reload it has no provenance (probes F5 and V4, in the page) | **no: F-5** |

The owner accepts session-only behaviour only when it cannot hide unknown persistent provenance. The implementation
decides by `store === null` alone and so cannot tell the first row from the last. The library already knows the
difference: `loaded.source` is null only for a library that was loaded without a store. No restoration metadata is
involved. The explicit empty record for future restored projects, and its later disappearance, remain A6.3b matters.

## 9. What the designer is told

**Probes U** ([probes/zz-review-u-page.spec.ts](probes/zz-review-u-page.spec.ts)), in the experimental artifact at
both A2UI versions. **[run]** 16 of 20 pass; the 4 failures are F-4 and F-5, at each version.

- **An approved version is not shown as withdrawn.** Its standing still reads "Approved on this device for A2UI …";
  its approval line still reads approved; eligibility reads "Not eligible for agents. This project's block
  information can't be read, …". The same from a stale page and after a reload. Nothing stored changes.
- **The notice** is plain: "Composer couldn't read this project's block information. Approval and agent use are
  unavailable until that information can be read. Your compositions and their approvals are kept as they are. Try
  again". It does not say that every composition was promoted, that anything was withdrawn or that data should be
  deleted.
- **Try again** works from the keyboard (Enter and Space). While still unreadable it announces "The block
  information still can't be read."; once readable, "The block information can be read again. Approval and agent use
  follow the usual rules.", the notice goes, the approved version is eligible again, and the block-made draft is
  still offered "resolve", not approval.
- **A refused promotion** reports what happened, as an alert in the dialog; nothing is made and the record is kept.
- **A discard** over an unreadable record says the record "was left as it is" when other compositions remain
  ("Nothing selected"). **When the discarded draft was the project's only composition, no notice is shown** and the
  announcement is only "Draft v1 discarded." (F-4).
- **Copy, for a narrow correction** (F-6): the refused promotion has two "so" clauses; the late approval refusal
  reads "Not approved: nothing was approved: …"; the A2UI-version refusal capitalizes after its colon ("…for A2UI
  0.9.1: This project's…"); and in Agents the unknown-state exclusion is followed by the block hint "In a new draft:
  resolve what the block left open. A finalized version is not changed." (project-agents.ts:81), which tells the
  designer of a never-promoted composition to do something that cannot help and implies it came from a block.
- **Accessibility, observed in Chromium only.** The notice is a paragraph with no role and is outside every live
  region: when the record becomes unreadable mid-session nothing announces it (the refusals and Try again are
  announced). After a successful Try again the button is gone and focus falls to the document body. Real Safari, iOS
  and screen-reader validation were not exercised and remain A8 obligations.

No new governance destination or repair interface exists or is proposed.

## 10. Test integrity

- **Failing first, unit.** The final unit file against the checkpoint's unchanged source: **98 tests, 69 failed, 29
  passed**, as recorded. All 69 failures are assertion failures, none a compile or harness error; the 29 are
  controls ([failing-first/unit-at-checkpoint.txt](failing-first/unit-at-checkpoint.txt)). **[run]**
- **Failing first, browser.** The spec against the checkpoint's experimental artifact: **18 tests, 16 failed, 2
  passed** (the P5 controls), each failure a named expectation
  ([failing-first/browser-at-checkpoint.txt](failing-first/browser-at-checkpoint.txt)). **[run]**
- **Passing.** 98 of 98 and 18 of 18 at the candidate ([passing/](passing/)). **[run]**
- **Test changes.** The test files are byte-identical from the failing-first commit to the candidate. The four
  harness corrections of A6.3a.md 8.3 predate that commit and were read: none weakens a behaviour check.
- **The fixture.** The suite's own test regenerates the browser fixture and compares it; it passes at both commits.
  One precision: the fixture's *ordinary* finalized version is a hand-built definition stored through the storage
  writer (`writeRecord("versions", …)`), not through an approval; everything promotion-related is made by the
  authoring writers. This review's fixtures build the ordinary version through `createComposition` and
  `approveVersion` and reach the same results, so the difference is immaterial; the record's phrase "written only
  through the real writers" is slightly broader than what the code does.
- **The narrowed comparison** (P1 compares versions, drafts, promotions and any `.preserved`). It excludes the
  `approvals` record and the remembered selection. `approvals` is evidence that checks and approvals append to; no
  decision reads it (authoring.ts:305, runtime.ts:371 are its only readers, both to append). No check of an
  authoring or authorization mutation was lost; the unit suite compares every stored key and the authority record.
- **The twelve negative controls** were read: each reverts one protection, fails on its intended assertion and
  restores its file by checksum ([negative-controls/SUMMARY.md](negative-controls/SUMMARY.md)).
- **Gaps.** No test covers F-1 (the writers' other direction), F-2 (no connected test in the suite), F-3 (the
  A2UI-version approval's asynchronous window), F-4 or F-5.

### Independent mutation campaign

Sixteen single-change mutants of the candidate's source, each run against the implementer's suite and this review's
unit probes, each file restored from git and verified
([negative-controls/](negative-controls/), [probes/mutation-campaign.py](probes/mutation-campaign.py)). **[run]**

| Risk | Mutants | Implementer's suite (98) | Review probes (194; 10 fail unmutated) |
|---|---|---|---|
| Fail-open unknown state | M1, M13 | 53, 11 fail | 102, 23 fail |
| Stale loaded promotion information | M2, M16, M12, M14 | 34, 33, 1, 1 fail | 80, 76, 34, 14 fail |
| Missing late approval check | M3 | 1 fails | 14 fail |
| Unsafe promotion write | M4, M5, M10 | 4, 2, 1 fail | 26, 12 fail; M10: B6 newly fails |
| Unsafe discard sequencing | M6, M7, M11 | 1, 5, 1 fail | 12, 30 fail; M11: nothing newly fails |
| Incorrect packaged-origin exemption | M8, M9 | **0**, 1 fail | E5 newly fails; 12 fail |
| Loss of provenance, enforcement lost in discovery | M10, M11, M12, M15 | 1, 1, 1, 30 fail | as above; M15: 74 fail |

- All 16 mutants applied; all 16 restored byte for byte; **every failure in both suites is an assertion failure**, none
  a compile or harness error.
- The implementer's suite detects 15 of 16 on assertions that name the behaviour. It does not detect **M8** (the
  own-project line of `originOf` removed). In real flows the loader marks every stored version as this device's, so
  that line is defence in depth; this review's E5 detects it with a forged origin map. A one-line test would close
  it. Not material.
- **M10 and M11 bear directly on F-1.** Reverting the writers to "write this tab's copy" makes this review's F-1
  reproductions pass (B8 S1 under M10, B8 S2 under M11) while the "kept what another tab added" tests fail. Neither
  rule holds both directions; the union does.
- This review's probe B6 does not newly detect M11 (its discard follows a promotion that refreshed the session's
  list); the implementer's test does. A weakness of the probe, recorded.
- The implementer's twelve controls were read, and eight were reproduced with the same counts by M1, M3, M4, M5, M6,
  M7, M10 and M11.

## 11. Regression and CI

Independent execution at the candidate ([passing/regression-at-candidate.txt](passing/regression-at-candidate.txt)):
**[run]**

- A6.3a unit 98 of 98; A6.3a browser 18 of 18 (both experimental projects).
- `pnpm test` at the root, exit 0: Composer 1,981 in 108 files; composer-core 1,104; authority 421 and 3 skipped;
  block-bench 305; every other package as CI reports it.
- A6.2's portability tests, counted separately: **272** in 8 files.
- `pnpm -r typecheck`, exit 0. Default, experimental and local-only builds, exit 0 at both commits.
- Full browser regression was **not** rerun locally; it rests on exact-head CI.

Both CI runs, from their actual logs ([ci/](ci/)): **[CI]**

| | Expected | 49939046646 (`9eaca51`) | 49947931126 (`c12c789`) |
|---|---|---|---|
| Composer | 1,981 | 1,981 | 1,981 |
| composer-core | 1,104 | 1,104 | 1,104 |
| Authority | 421, 3 skipped | 421, 3 skipped | 421, 3 skipped |
| block-bench | 305 | 305 | 305 |
| Experimental browser | 964 passed, 5 skipped | 964, 5 | 964, 5 |
| Smoke and product | 131 | 131 | 131 |
| Local-only | 59 | 59 | 59 |
| Real local agent | 10 | 10 | 10 |
| Protocol P0 | baseline unchanged | baseline unchanged | baseline unchanged |
| S3 validators | passing | passing | passing |
| Overview ratio | about 1.61 on the final head | 1.644 | 1.610 |
| Workers Builds | success | success | success |
| `production-hosted-ai-off` | skipped, not passed | **skipped** | **skipped** |

No `##[error]` line, no retry and no flaky test in either test job. A6.2's 272 run inside the Composer total. No
discrepancy with the expected results was found. CI was not rerun; no workflow, timeout or threshold was touched.

## 12. Scope and isolation

[scope/](scope/). **[run]**

- Changed outside `docs/`, from the checkpoint and from `main` alike: exactly `runtime.ts` (+51 −4), `authoring.ts`
  (+32 −7), `library.tsx` (+43 −5) under `apps/composer/experimental/workspace/`; the added unit test, browser
  fixture and spec; and two `testMatch` lines in `playwright.composer-experimental.config.ts`, which register the
  spec in the two experimental projects. That is test registration, not a workflow or threshold change.
- Unchanged, by tree or blob identity across `main`, the checkpoint and the candidate: every package; the authority
  and its policy; `storage.ts` (record schemas and envelopes); `discovery.ts`, `eligibility.ts`, `context.ts`,
  `session.ts`; `experimental/portability/` (the portable file contract and its hashes); the runtime identity
  `r1a-3` and both prepared-gates locks; the lockfile; `.github/`; the runner; the connected client.
- **Default artifact.** Built at both commits by this review. In the same directory, 27 of 30 files are
  byte-identical and the other three (`404.html`, `index.html`, `index.txt`) differ in two per-build identifiers
  only. In separate directories three entry chunks also differ, in webpack module ids alone (the same sizes and
  tokens); that is a property of the build directory, recorded so that it is not mistaken for a change.
  `check-default-artifact`: 30 files clean of **123 markers**, at both. No A6.3a string is in the default artifact.
- **Experimental and local-only.** A6.3a's words are in 3 files of each at the candidate and in none at the
  checkpoint. `check-experimental-deploy`: `out-local` carries all 4 runner markers, `out-experimental` none.
- **Production.** Read-only: deployment `ca948f8a` serves version `8135182a` at 100%. Five later versions are
  uploaded and not deployed; no exposure is inferred from them. The files production serves (26 fetched) are clean of
  the 123 markers and contain no experimental or A6.3a string.

## 13. Retained decisions and exclusions

Confirmed unchanged and not implemented: restoration writes, project binding, journals and cleanup, Web Locks
coordination, Save and Restore interactions, What arrived, the partial-copy fallback, restore record shapes and
older-build integration. All A6.3b decisions and qualifications (A6.3-D1 to D5, D8 to D12, D14) remain recorded in
`A6-DECISIONS.md` section 11. The seven reconciliation checkpoints stand, with promotion-record safety **still
pending**: this review does not close it. The six-item pre-Pilot reliability checkpoint, the performance watches
(the Overview ratio of 1.714 stays an excursion), A6.2's integrity limitations, the unsigned-file limitation and
every earlier exclusion and accessibility obligation stand. No repair or migration of historical promotion records
was made or is recommended.

## 14. Findings, and one bounded correction

| | Finding | Material | Source | Needs owner authorization |
|---|---|---|---|---|
| **F-1** | A stale tab's promote or discard drops provenance it holds; a block-made draft is approved | **yes** | authoring.ts:230, :240, :155 | no (inside the authorized writers) |
| **F-2** | Connected Send transmits a finalized device version the local gate refuses | **yes** | library.tsx:1449 to 1491 | **yes**: the implementer read it as outside its authorization; the owner's preferred client-side check, nothing else |
| F-3 | `approveProtocolNow` has no late read of the record before `authority.update` | no | library.tsx:1369 to 1384 | no |
| F-4 | A discard that removes the project's only composition shows no notice | no | library.tsx:2667 to 2675 | no |
| F-5 | A promotion made while the storage adapter is missing in a persistent workspace loses its provenance at the next edit | no (rare) | authoring.ts:235 | no; it answers the implementer's question 5.3 |
| F-6 | Copy: two "so" clauses; "Not approved: nothing was approved"; a capital after a colon; the block hint after the unknown-state reason | no | authoring.ts:229, :299; library.tsx:1382; project-agents.ts:81 | the last one only (a file outside the three) |

**The correction, as one bounded change** (none of it implemented here):

1. **authoring.ts, both writers** (F-1): write, and keep for the session, the stored entries plus the entries this
   tab holds that the record lacks, plus or minus the writer's own.
2. **library.tsx, `sendNow`** (F-2): `promotionBlockers(state.loaded, final)` immediately before `connection.send`;
   refuse with "Not sent: …".
3. **library.tsx, `approveProtocolNow`** (F-3): read the gate once more immediately before `authority.update`, as
   `approveVersion` does before its write.
4. **library.tsx** (F-4): show the same notice in the empty-project state.
5. **authoring.ts, `promoteBlockDraft`** (F-5): treat a failed provenance write as a refusal whenever the library was
   loaded from a store (`store || loaded.source`), keeping the session-only draft for a library that never had one.
6. **Copy** (F-6), within the three files; the Agents hint only if the owner authorizes `project-agents.ts`.
7. **Tests, failing first:** F-1's S1 and S2; a local-only browser test of Send that records the outgoing calls
   (K3, K4, with K1, K2, K5 and K7 as controls); the A2UI-version approval with the record damaged at the authority
   update; the empty-project discard; the missing-adapter promotion. This review's probes can be used as they are.

Recorded, and **not** part of the correction:

- **L-1** a writer landing after `approveVersion`'s late gate (D2, D3): not closable without a transaction.
- **L-2** `authorizeReference` and `resolve` decide once per call (D5, D6): discovery.ts, outside A6.3a's files; for
  the pre-Pilot reliability checkpoint if the owner wants it.
- **L-3** the double read inside one synchronous task, and `writeRecord` treating an unavailable read as writable
  (B7): storage.ts, unchanged and out of scope.
- **L-4** an edit in a stale tab stores again a draft another tab discarded, without its entry (B8 S3): inherited
  last-writer-wins on the drafts record, present at the checkpoint, and gate-relevant after a reload. It is not a
  promotion writer and is not closed by the correction above; it belongs with A6.3b's multi-tab coordination unless
  the owner chooses to authorize it sooner.
- **L-5** `adoptStored` versions count as packaged in the connected Sample: the A6.1 deferred observation, now also
  exempt from the unknown state.
- **L-6** the accessibility observations of section 9: A8.

Discrepancies, including this review's own harness errors, are in [DISCREPANCIES.md](DISCREPANCIES.md); what was not
verified is in [LIMITATIONS.md](LIMITATIONS.md).

## Verdict

**TARGETED REVISIONS REQUIRED.** A6.3a is not ready for the product owner's merge authorization.

- The fail-closed gate, its freshness at every consumer A6.3a changed, the unreadable-record protections of both
  writers, the Sample exemption, isolation, regression and CI are **verified**.
- **F-1** must be corrected: it is a new way, introduced by the correction itself, to approve a block-made draft with
  unresolved block items.
- **F-2**, the disclosed connected-mode bypass, is **reproduced** and is disposed of as follows: it is a real bypass
  of the applicable local gate, for the unknown state and for known unresolved items; it is not dismissed on the
  ground that the artifact is local-only; it is to be closed by the narrow client-side check of section 6 before
  A6.3a is accepted, with the owner's authorization for that change.
- F-3 to F-6 are small and belong in the same correction.

The review stops here. Nothing was implemented, merged, deployed or activated; pull request 195 and the candidate
branch are untouched; A6.3b was not begun.
