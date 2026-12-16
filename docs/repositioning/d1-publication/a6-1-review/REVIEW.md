# A6.1 — independent acceptance review

**Subject.** A6.1, "Foundations: truthful and safe states that exist today" (G1, G2, G3 and the owner's own-project
origin safety requirement). Draft pull request aestheticfunction/dspack-studio#193, candidate
`0fe84d925a773d9e2fe363e555e568c68ad361d2` on `claude/hopeful-planck-aq8byu`, against `main` at
`1f44d45da86ffbfd03ed718382764ec550b4c27b`.

**Reviewed on** 2026-12-15, in isolated worktrees outside the repository. Nothing in the candidate, PR #193, `main`,
production or any other branch was changed. No correction was implemented, nothing was merged, deployed or activated,
hosted AI was not enabled, no package was released, and A6.2 and A6.3 were not begun.

## Verdict

**TARGETED REVISIONS REQUIRED.**

One defect that A6.1 introduces must be corrected before merge authorization:

- **F-1.** In the Sample, after a person approves a draft and then discards a packaged draft in the same session, a
  finalized version this build cannot open is written to the versions record **twice**. `main` writes it once after the
  same steps. It doubles again in a later session (1, 2, 4 copies observed), and a versions record that holds the same
  finalized definition twice is refused by the unchanged loader as "given twice" once the definition can be opened, so
  the version G2 kept would then not open. The correction is a few lines and one test (section 12).

Everything else that was authorized holds under independent execution: G1's wording and gating, own-project origin
safety, G2 in projects, G3's helper, the Sample's words and approvals, the default artifact, the protected boundaries
and the regression suites. The other findings are should-fix or optional and do not block.

## How to read this review

Each statement carries the kind of evidence behind it:

| Mark | Meaning |
|---|---|
| **[run]** | I executed it in this review (commands, probes or the page in a browser); outputs are in this folder |
| **[CI]** | Read from the exact-head CI logs, not re-run by me |
| **[source]** | Established by reading the code or the diff; not executed |
| **[inference]** | A conclusion drawn from the above, not directly observed |
| **[unverified]** | Not established here |

"Candidate" is `0fe84d9`; "main" is `1f44d45`. Probes R1 to R5 and the browser probes are mine and are not part of the
candidate; their sources are in `probes/`, their outputs in `results/`.

---

## 1. Identities and preservation

All **[run]**: by hand at the start, as a script during the review (`identity/identities-during-review.txt`) and again
before the verdict (`identity/identities-final.txt`; the script is `identity/verify-identities.sh`). The three agree.

| Identity | Verified value |
|---|---|
| PR #193 | open, draft, not merged; head `0fe84d925a773d9e2fe363e555e568c68ad361d2`; base `main` `1f44d45da86ffbfd03ed718382764ec550b4c27b`; 14 commits, 182 files |
| Candidate `0fe84d9` | `0fe84d925a773d9e2fe363e555e568c68ad361d2` = `origin/claude/hopeful-planck-aq8byu` |
| Expected main | `1f44d45da86ffbfd03ed718382764ec550b4c27b` = `origin/main`; it is the merge base of main and the candidate |
| Architecture checkpoint `2e8f105` | `2e8f1058e28577860e630dd525586b5612c45b41` = `origin/claude/zen-cerf-guson4` |
| A6a closure | `e5f75dc25a8594ac78123d94ee960e3f8990ff15`, `6c67cad4716ed5d2f8106436754677cbe8c7d47f` |
| A6a final review `e73be0a` | `e73be0af34fb328960c9c7d355adbcb485ac655b` (on `claude/peaceful-gates-jjh9v8`) |
| Failing-first | `b6ea801249c4fbcb3c223e4b7aab1b4ef5606878`, `2685f1bce08c886282180cf270934eaa0faba24d` |
| Implementation | `e3f035b04d0091f862adda279b325f0809b6e078` |
| Registry relocation | `99d539639166e764dac739546725da74b57bed9f` |
| Last code or test head | `f3e8b0262378e6174ae7506cc636db4a6729bbe9`; the two later commits (`b33bcec`, `0fe84d9`) touch only `docs/` |
| Exact-head CI | run 49613225213, `pull_request`, head `0fe84d9…`, conclusion success (section 8) |
| Toolchain | emitter 0.10.0, generator (lint) 0.7.1, runtime `r1a-3`: read in the page's technical details and in `governance.ts:56`; lockfile and manifests unchanged |
| Production | deployment `00a28c84-2fa9-4d8a-a4a3-f59f8c1fec50` serves version `ce724afc-43b9-4232-aea2-70d40c3381de` at 100%, read-only through the Cloudflare API (`identity/production.txt`) |

Preservation:

- The architecture record `A6-ARCHITECTURE.md` and its evidence directory are byte-identical to `2e8f105` (no path
  differs). The evidence directory holds **22 files; 21 of 21 checksums pass**, from a clean extract.
- The A6a final review folder holds **87 files; 86 of 86 checksums pass**; its tree (`5b9ec55d…`) equals the one at
  `e73be0a`.
- All 32 `*-review` folders present on main have the same tree in the candidate. All 25 `SHA256SUMS` files under `docs/`
  verify from a clean extract of the candidate (the A6.1 evidence: 26 files, 25 of 25).
- The carry-forward is documentation only: `main..2e8f105` changes no path outside `docs/`; the four commits before
  `b6ea801` change none either. Documents modified rather than added between main and the candidate: `PORTABILITY.md`,
  `A6a.md`, `ROADMAP.md`, `SAVE-AND-RESTORE.md`, `v6/ACCEPTANCE.md`.
- No other session's branch was disturbed: this review pushed one new branch and nothing else; the remote refs at the
  start and immediately before the push are identical (`identity/remote-refs.txt`).

## 2. Governing records and skills

Read in full: `A6-DECISIONS.md`, `A6.1.md`, the PR description, the source diff (24 files outside `docs/`, +1,445 −81).
Read in the parts that govern A6.1, not cover to cover: `A6-ARCHITECTURE.md` (the existing invariants and the readers of
`status: "approved"` in section 4, A6.1's sequencing in 11.1 and its acceptance matrix in 12.1, the risks and deferred
work in 14, the foundational changes in 15), its probes and their outputs, the status-reader inventory, `ROADMAP.md`
sections 7.30 and 7.31, and the A6.1 evidence directory. The earlier authority, storage, A3, A4 and A5 acceptance records were consulted through the
suites that enforce them (section 8) rather than re-read line by line; that is a limitation (section 13).

The owner's qualifications in `A6-DECISIONS.md` were taken as governing where they refine the architecture.

gstack, pstack and tstack were read as text only; nothing was installed or executed and no other model was invoked.
Revisions, file hashes and what each contributed are in `skills/revisions.txt`. The files read have the same hashes
the implementer recorded, although two of the three repositories have moved since.

---

## 3. G1 — finalization and approval

**Result: holds.** In an own project the page separates immutable finalized content from an approval recorded on this
device, at both A2UI versions and in both design systems.

### What was exercised

**[run]** in the page, against the candidate's experimental build, at A2UI 0.9.1 and 1.0, in a shadcn/ui project and an
Astryx project (22 browser probes, all passing; `probes/browser/`, `results/browser-harvest/cand/`,
`results/logs/review-browser-probes-candidate.txt`). The probes harvest what the page says rather than assert the
implementer's expected strings; the harvest was then read.

| State | What the page says (status · Approval list · agents) | Offered |
|---|---|---|
| Finalized, no local approval | "Finalized · not approved on this device" · "Not approved" for 0.9.1 and 1.0 · not eligible, "A person has not approved it for A2UI X" | Approve for this A2UI version; create draft. No withdraw |
| Approved for the selected version | "Approved on this device for A2UI X" · that version "Approved on this device", the other "Not approved" · eligible; the simulation opens | Withdraw; create draft |
| Approved only for the other version | "Approved on this device for A2UI Y · not for A2UI X" · not eligible at X; Agents lists nothing usable | Approve for X; withdraw (of the recorded approval) |
| Withdrawn (a recorded approval) | "Approval withdrawn on this device" · both versions "Withdrawn on this device" · not eligible | Restore approval… |
| Authority cannot be opened | "Finalized · approvals on this device can’t be read" · both versions "Can’t be read on this device" · not eligible, "can’t be told" | Create draft only: no approve, withdraw or restore |
| Authority evidence unreadable | The same words as above; the unreadable record is left as stored | Create draft only |
| Finalized, asks for a private value | "Finalized · not approved on this device · asks for a private value" · not eligible | Approve is disabled; no withdraw; create draft |
| New draft from finalized content | The draft is v2; the versions record is byte-identical before and after | — |

Sites read in the harvest: the gallery card, the versions list, the status, the version menu, the Approval section
("This version", the per-version list, the eligibility card and its label/answer rows), the approve, withdraw and
restore dialogs, technical details ("v1 · finalized"), the inspector's read-only words, the Agents view (excluded
reasons, kinds, and the simulation after an approval). Promotion details and the element inspector's "finalized" word
were checked by **[source]** only (`promotion-panel.tsx`, `element-inspector.tsx`): no promoted composition was built in
the browser probes.

**The legacy `status: "approved"` literal alone produces no device-approval claim.** **[run]** In every never-approved
state, the only occurrences of approval wording are the row label "Approved on this device" (answered beside it:
"Not for A2UI X", "Withdrawn" or "Can’t be told…") and general sentences ("each A2UI version is approved separately").
For contrast, probes R-G1-1 and R-G1-6 and the Sample harvest were run against **main's** build (8 runs: the Sample's 2
pass, the other 6 fail), and they fail on exactly this: main says "Approved on this device · not for A2UI X"
and "v1 was approved on this device", and offers "Withdraw approval of v1…"
(`results/logs/review-browser-probes-main-contrast.txt`, `results/browser-harvest/main/`).

**A failed authority read is not presented as proof of no approval or as a withdrawal.** **[run]** Probe R-G1-4 first
records a real approval and a real withdrawal, then makes the record unreadable (a stored record of an unknown shape),
then makes the store impossible to open. In both failures the status, lists, menu, eligibility card and Agents say
"can’t be read" / "can’t be told", never "not approved" and never "withdrawn"; the unreadable record is not overwritten.

### The implementer's three decisions here

1. **Unreadable outranks withdrawn.** Correct. **[run]** With a recorded withdrawal behind an unreadable or unopenable
   authority, the page says "can’t be read". Saying "withdrawn" would assert a person's act the build cannot read. No
   eligibility follows from it either way: every state above is ineligible.
2. **Withdrawal only of a recorded approval.** Correct. **[run]** "Withdraw" is absent for a finalized, never-approved
   version and present once an approval is recorded, including when viewed at the other A2UI version.
3. **Approve-for-this-protocol stays for a finalized, never-approved version.** Correct and legitimate. **[run]**
   **[source]** `approveProtocolNow` (`library.tsx:1363`) evaluates eligibility again at the moment of approval, with a
   current passing check, and refuses if anything other than the missing approval stands in the way; the dialog names the
   version and the A2UI version; the record gains exactly one approval, for that A2UI version only.

### The historical withdrawal question

A withdrawal of a version that never held an approval entry is a state main could record (main offered "Withdraw
approval…" for any finalized version). **[run]** I reproduced it in the page by replacing a project's authority record
with the one main writes in that case (one withdrawal at generation 1, no approvals), and in probe R1 by calling the
real withdrawal on a never-approved version.

- It reads "Approval withdrawn on this device", in the status, lists, menu and Agents ("Withdrawn here").
- **What "Restore approval…" does:** it runs the version's checks again now; only if every example behaves as expected
  does it, in one authority change, remove the withdrawal, add a history entry and **record an approval for the A2UI
  version in use** (generation 2). Afterwards the version is eligible at that A2UI version and remains
  `protocol`-ineligible at the other. The record after it, as stored:
  `withdrawn: []`, one `history` entry, one `approvals` entry for the version in use
  (`results/browser-harvest/cand/a2ui-*/g1-3-*.json`).
- **Classification.** It is a new, legitimate authorization: a person's explicit decision in a confirming dialog,
  preceded by fresh checks, recorded for one A2UI version, under the existing withdrawal governance. It is not a bare
  removal of the withdrawal, and it does not grant eligibility without the approval process.
- **Wording.** "Approval withdrawn" and "Restore the approval of v1" imply an approval that never existed, and the
  restore dialog does not name the A2UI version the restored approval is recorded for (the approve dialog does). The
  behavior and both wordings are **inherited**: `withdrawal.ts` is unchanged, probe R1's restore of such a withdrawal gives the same record and eligibility on
  main, and the record discloses the residual (`A6.1.md` section 13). Not an A6.1 regression. Recorded as inherited
  finding I-1.

### The Sample

**[run]** The Sample's harvest (every composition and version, the Approval panel, per-version approvals, eligibility,
the version menus) is **byte-identical between main's build and the candidate's**, at A2UI 0.9.1 and at 1.0
(`results/browser-harvest/{main,cand}/a2ui-*/sample.json`). "Approved in the sample" at 0.9.1, the person's device
approval at 1.0, and Hotel search v1's private-value words are as they were. The one authorized change, the "kept as
stored" load wording, appears only when a stored definition cannot be opened (probe R2). The Sample's stored-record
behavior is **not** unchanged in one sequence: finding F-1.

---

## 4. Own-project origin safety

**Result: holds.**

### The fail-open on main, reproduced

**[run]** Architecture probe 3 re-run on main (`results/probes/architecture-probes-3-4-on-main.txt`), and my probe R1 on
main (`results/probes/r1-main.txt`): the Sample's Hotel results v1, byte for byte (same id, version and content hash),
inside an own Astryx project, and a shadcn/ui version in a shadcn/ui project. With the origin entry missing, unexpected
or wrongly "packaged", main discovers it, authorizes the exact reference, resolves it and a simulated agent chooses it at
A2UI 0.9.1 **with an empty authority record**; a 1.0-only approval also leaks 0.9.1 eligibility; and a 0.9.1 approval is
not even recorded under the corrupted origin.

### The candidate

**[run]** R1 on the candidate (`results/probes/r1-cand.txt`), both design systems, both A2UI versions:

| Origin entry | Empty authority | Approved for 0.9.1 only | Approved for 1.0 only |
|---|---|---|---|
| `device` (as loaded) | excluded, `protocol` | usable at 0.9.1 only | usable at 1.0 only |
| missing | excluded, `protocol` | usable at 0.9.1 only | usable at 1.0 only |
| unexpected value | excluded, `protocol` | usable at 0.9.1 only | usable at 1.0 only |
| wrongly `packaged` | excluded, `protocol` | usable at 0.9.1 only | usable at 1.0 only |

"Excluded" was observed through each real path: discovery lists it under excluded with the reason kind `protocol`,
exact-reference authorization answers `ineligible`, resolution through the governed host answers `ineligible`, and the
simulated agent chooses nothing. No line of the candidate's output leaks. An approval recorded in another project's
authority grants nothing here **[run]** (R1, and in the page: probe R-G1-6, two Astryx projects holding the same id,
version and content).

Positive controls, identical on main and the candidate **[run]**: a legitimate approval on the receiving project makes
the version usable at that A2UI version only; the genuine packaged Sample's Hotel results v1 is usable at 0.9.1 with an
empty record; at 1.0 the Sample's version is `protocol`-ineligible until a person approves it for 1.0.

### Consumers

**[source]** `originOf` (`runtime.ts:147`) returns `"device"` whenever `ownProject(loaded)` holds. Every eligibility
decision passes through `agentEligibility` with `origin: originOf(…)`: discovery's single funnel (`discovery.ts:57`),
the Approval card (`library.tsx:786`), protocol approval (`:1368`), withdrawal (`:1555`, `:1577`), restoration
(`:1601`), the per-version approval lists (`:1284`, `:1289`). The remaining raw reads of the origin map are the
connected-mode sites (`library.tsx:1343`, `:1354`, `:2363`), which are deferred, and `:2283`, guarded by `ownProject`.
`withdrawal.ts:102`'s default of `"packaged"` is reached only with an origin supplied from `originOf`.

One limit of the tests: reverting all seven `originIn(…)` call sites in `library.tsx` to the old expression is **not
detected** by any unit test (mutation M25, section 7), because production loads always set `"device"` in a project, so
the two forms cannot differ in a reachable state. Those sites rest on source inspection. Optional finding O-1.

### Context continuity

The rule depends on the library's binding. Traced by **[source]**, with the reachable cases run:

| Step | What keeps the binding |
|---|---|
| Project load | `projectContext` accepts only a known project id and a `referenceId` in the composable set; `bindingFor(context)` is passed to `loadLibrary` (`library.tsx:660`, `convert-run.ts:56`, `:81`) |
| Authoring changes | Every writer rebuilds `loaded` by spreading the previous object (`withLibrary`, `createComposition`, `storeConversion`), so `binding` and `stored.unopened` persist. **[run]** R2's ten chained operations |
| Library replacement, protocol change | `LibraryWorkspace` is keyed by `contextKey(context)|a2uiVersion`, so a change of project or A2UI version remounts and reloads with the context's binding. **[run]** switching the A2UI version in the page keeps the standing words correct |
| Authority refresh | Replaces `ready.authority` only; `loaded` is untouched |
| Exact-reference resolution | Goes through discovery's funnel, which reads `ctx.loaded` |

Two sequences I considered and found unreachable, so they are not findings:

- **A project library without a binding.** `ownProject({ binding: undefined })` is `false`, so `originOf` would fall
  back to the origin map. No production path constructs that object: a project context always yields a binding or is
  refused earlier, and `bindingFor` of an unknown reference is refused by `projectContext`. **[source]**, with the
  boundary values **[run]** in R1.
- **An own project misclassified as the Sample.** The Sample's binding id is the constant `"sample"`; project bindings
  are `"astryx"` and `"shadcn"`; nothing assigns the Sample's binding to a project context. **[source]**

The connected Sample's `adoptStored` observation is untouched and remains deferred.

---

## 5. G2 — authored content preservation

**Result: holds in projects, which is where it was authorized; one new defect in the shared Sample writer (F-1).**

### Probe 4 on main

**[run]** Architecture probe 4 reproduces on main: an ordinary edit drops a stored draft this build cannot open, with no
`.preserved` copy (`results/probes/architecture-probes-3-4-on-main.txt`).

### Ordinary authoring, chained

**[run]** Probe R2 (`probes/unit/r2-drafts.probe.test.mts`, `results/probes/r2-{main,cand}.txt`): one session, each
operation continuing from the library the previous one returned, in a shadcn/ui project and an Astryx project, with one
unopenable draft and one unopenable finalized version in storage. The ten operations: create another composition, create
a draft, edit it, promote a block, convert a screen, approve a draft, discard a draft, create a draft again, approve it,
edit again.

| Required | Candidate | Main |
|---|---|---|
| Unopenable draft kept, byte-identical, after every step | yes | lost at step 1 |
| Unopenable finalized version kept, byte-identical | yes | yes in this chain (lost by a Sample discard, below) |
| No duplicate entries; records read `ok` | yes (projects) | — |
| Unrelated project's and the Sample's records unchanged, byte for byte | yes | yes |
| A fresh load reports both as "left out of the library and kept as stored" | yes | "left out" (and the draft is gone) |

Every drafts and versions writer was inspected **[source]**, not only `authoring.ts`: `createDraft`, `editDraft`,
`promoteBlockDraft`, `approveVersion`, `discardDraftVersion` (`authoring.ts`), `createComposition`
(`new-composition.ts`), `storeConversion` (`conversion.ts`, with `convert-run.ts`). Each drafts write goes through
`draftsToStore`. The versions record has two writers: `approveVersion`, which re-reads the stored record, and
`discardDraftVersion`, which writes `approvedToStore(…)`.

| Required | Result |
|---|---|
| A hidden composition id cannot be reused | **[run]** `takenIds` includes hidden drafts' and versions' ids; a new composition, a conversion and a promotion avoid them (R2; the implementer's unit tests; mutation M8 detected) |
| A hidden draft cannot be replaced by a new draft of the same composition | **[run]** `createDraft` is refused and the record is unchanged (main creates v2 and replaces it) |
| One-draft invariant | **[run]** intact: refusal, not a second draft |
| New numbers exceed all stored versions, unopenable ones included | **[run]** hidden finalized v5 gives draft v6, approved, then v7 (main: v2, v3) |
| Refusal paths leave content unchanged | **[run]** refused create, refused approve (collision), a full store: records byte-identical |
| Promotion and conversion provenance stay with the right composition | **[run]** R2's chain; **[source]** `gone` uses `takenIds`, so a composition held only by a hidden version keeps its provenance (mutation M9 detected) |
| Malformed and incompatible records keep the existing rules | **[run]** Probe R5: identical output on main and the candidate (a not-JSON drafts record is kept under `.preserved` on write; another envelope version is not overwritten; a malformed versions record refuses approval; a load writes nothing) |
| No storage schema or envelope change | **[run]** The same ordinary chain with nothing unopenable gives identical record digests on main and the candidate (shadcn `e00b57b46afa71cc`, astryx `d65095140a32f956`); **[source]** `storage.ts` has no diff |

### The superseded draft

A stored draft with the id and version of a finalized version is left out of the library without a report and removed
from the record by the next write. **[run]** R2 section C: this happens whether the draft's content equals the finalized
version's or **differs** from it, and it is **identical on main**. In a single tab the state arises only as the
leftover of an approval whose draft cleanup failed, where the contents are the same: the legitimate cleanup case. A
draft with different content at a finalized key needs a second tab (another tab approved a different definition under
that number while this draft was open), which `approveVersion` already refuses to overwrite. So A6.1 introduces no new
way to lose distinct authored content here; the silent drop of a *different* draft in the multi-tab case is inherited
(I-3). New on the candidate, and correct: an *unopenable* draft at a finalized key is kept.

### The stale library question

`draftsToStore` and `approvedToStore` preserve what the loaded library recorded as unopened at load time. **[run]** R2
section B, storage changed after load and before this tab's next ordinary write:

| Case | Candidate | Main | Classification |
|---|---|---|---|
| B1 Another tab adds a hidden draft and an openable draft | Both lost by this tab's write | Both lost, and the original hidden draft too | Inherited last-writer-wins: the drafts record is written from this tab's snapshot |
| B2 Another tab removes the hidden draft | Written back by this tab | Not written back | Same limitation, now also applying to hidden drafts; nothing is lost |
| B3 Another tab changes the hidden draft | Reverts to this tab's copy | Dropped | Same limitation; the candidate loses less than main |
| B4 Another tab adds a hidden finalized version, then this tab approves | Kept (`approveVersion` re-reads) | Kept | No issue |

- **Not a defect introduced by A6.1.** The drafts record was always written whole from the tab's snapshot; A6.1 adds the
  hidden drafts to what that snapshot writes. In no case does the candidate lose something main keeps.
- **Not a failure of the authorized G2 invariant.** G2 is "an ordinary write by this build does not drop a stored
  definition it could not open". In a single tab it holds for every writer.
- **An inherited multi-tab synchronization limit,** unchanged in kind. It is the "actual browser storage failure and
  concurrency behavior" question retained before A6.3. Recorded as deferred D-2; no redesign is proposed here.

### Finding F-1 (new, the Sample only)

**[run]** R2 section E and probe R4 (`results/probes/r2-cand.txt`, `r4-cand.txt`, with main's for contrast). Full
statement in section 12. In short: `approveVersion` returns the re-read stored list, hidden versions included, as the
in-memory `stored.approved`; A6.1's change to `discardDraftVersion` then writes
`approvedToStore(loaded, loaded.stored.approved)`, which prepends the hidden versions a second time. It needs a
packaged draft to discard, so it cannot occur in a project (**[source]**; **[run]** no duplicates in the project chain).

The same change also **fixes** an inherited loss: on main, discarding a packaged draft straight after load writes the
versions record without the unopenable finalized version (it is lost); on the candidate it is kept, once. So the
candidate's versions writer is better than main's in one sequence and worse in another.

---

## 6. G3 — registry writes

**Result: the helper does what it is authorized to do; its failure codes need one clarification before A6.3 relies on
them (S-1).**

**[run]** Probe R3 against the candidate's `app/project-registry.ts` (`results/probes/r3-cand.txt`):

| Case | Result | Registry afterwards |
|---|---|---|
| Successful addition (empty and non-empty list) | `ok` | New entry first; every existing entry verbatim, in place |
| Existing unknown entries (an unknown source kind, non-objects) | `ok` | Kept verbatim |
| Duplicate id (of a valid or a not-understood entry) | `duplicate` | Unchanged; no write |
| Invalid new entry | `invalid` | Unchanged; no write |
| Quota failure | `not-written` | Unchanged |
| No window, localStorage throws, first read throws | `unavailable` | Untouched |
| Not JSON, an object, empty string, `null`, a number | `unreadable` | **Never overwritten** |
| Write accepted but not kept | `not-listed` | Entry absent |
| `setItem` succeeds, the read-back **throws** | `not-listed` | **Entry present** |
| Another writer adds a project before the read-back | `not-listed` | **Entry present** (and `projects.ts` lists it) |
| Another writer overwrites from a stale copy | `not-listed` | Entry absent |
| The store returns the same list with different bytes | `not-listed` | Entry present |

- The key (`composer.projects.v1`) and the entry predicate agree with `projects.ts` **[run]**: `reference`, `agent` and
  `imported` are accepted by both; `repository` and a missing kind are refused by both. The implementer's agreement test
  passes, and mutations of the key and the filter are detected (M19, M21).
- **No production import path calls it.** **[run]** The only importer in the repository is its own test; neither the
  default nor the experimental artifact contains `addProjectEntry` or its messages.
- `app/projects.ts` is byte-identical to main's. `createProject` still drops a registry entry it does not understand
  when it writes (**[run]**, inherited I-4), and still reports a project when its write fails (W2, disclosed).

### Commit uncertainty

What the helper can guarantee:

1. **`ok: true` is sound.** The list was written and, at the moment of the read-back, read back exactly as written.
2. **`not-written` and the pre-write codes (`unavailable`, `unreadable`, `invalid`, `duplicate`) mean no write
   happened.**
3. **`not-listed` means "not confirmed", not "absent".** When `setItem` succeeds and the read-back throws or differs,
   the entry may be in the registry (three of the five cases above) or not. The helper cannot tell, and does not try
   again.

So not every `ok: false` is proof that nothing was written. The module's header says it will "say truthfully whether it
is listed", and the code is named `not-listed`; both overstate case 3 (S-1).

**Consequences for A6.3** (recorded, not implemented): a staged restore must treat `not-listed` as an uncertain commit.
Before deleting staged payload or reporting failure it must re-read the registry by project id; if the entry is present,
the restore committed. Rollback must be keyed on that re-read, not on the code. A registry write by an older build or by
`createProject` in another tab can remove an entry this helper preserved. These belong to the retained before-A6.3
questions 2, 3 and 6.

---

## 7. Test integrity

### Failing-first, reproduced

| Evidence | Reported | Reproduced **[run]** |
|---|---|---|
| Unit tests at `b6ea801` against main's source | 42 failed, 27 passed (69) | 42 failed, 27 passed |
| Unit tests at `2685f1b` against main's source | 42 failed, 27 passed | 42 failed, 27 passed |
| Browser spec at `b6ea801` against main's experimental build | 10 failed, 4 passed (14) | 10 failed, 4 passed |
| Browser spec at `2685f1b` against main's build | 10 failed, 4 passed | 10 failed, 4 passed |

Outputs: `results/failing-first/`. What the failures are:

- **Genuine behavior on main:** the drafts tests (23 of 27 fail: data loss), the origin tests (4 of 13: the fail-open),
  and all ten browser failures (main's words "Approved on this device · not for A2UI X", the offered withdrawal, the
  private-value standing, the unread states read as "not approved", the dropped draft and the load wording).
- **New input:** the standing tests (6 of 19 fail) pass a new `own` argument that main ignores.
- **Missing helper, not behavior:** the registry tests (9 of 10 fail) with `addProjectEntry is not a function`. The
  tenth characterizes `createProject`'s silent failure and passes on main.

The four browser tests that pass on main are the two controls at each A2UI version: a person's approval makes the
version usable (F3), and the Sample is as it was (F7).

### The two corrected assertions in `2685f1b`

**[source]** and **[run]**. The first versions compared the stored bytes with the fixture's JSON text; the corrected
ones compare with the bytes that were in storage before the operation (asserted present first), and the browser F6
compares structurally. The stored form is the parser's normalization of the fixture, so comparing with the fixture's own
key order tested the fixture, not preservation. The corrected assertions still fail on main for the intended reason and
are not weaker for data preservation: a writer that dropped, replaced or altered the stored definition still fails them.

### Negative controls and mutations

**[run]** 25 deliberately wrong scratch implementations, each applied alone to a scratch worktree and run against the
six A6.1 unit files, then restored (`probes/mutations/run.mjs`, `results/mutations/mutations-units.txt`; the worktree was
clean afterwards).

- **24 detected:** the `originOf` rule, `ownProject`, discovery's origin argument, `draftsToStore`, `approvedToStore`,
  the hidden-draft refusal, numbering above hidden versions, `takenIds`, provenance on discard, recording of unopened
  definitions, both standing branches, the unread-before-withdrawn order, the eligibility unread words, the gallery's
  unreadable state, the registry's read-back, duplicate, unreadable, filter, quota and key, and three individual
  writers.
- **1 not detected (M25):** all seven `originIn(…)` call sites in `library.tsx` reverted to the old expression; 78 of 78
  still pass. See section 4 and O-1.
- **Not covered by any test, found by probe:** F-1. No test approves and then discards a packaged draft in the Sample
  with an unopenable finalized version in storage.

Browser-level negative control: the failing-first run on main is the control for the page's gating. Without A6.1's
source, F1, F2, F4, F5 and F6 fail at both A2UI versions.

Gate-integrity read of the diff **[run]** (`isolation/scope-and-protected-paths.txt`): no existing test or spec is
modified, removed, skipped or focused; no suppression pragma; no timeout, retry or worker value changed; the one
modified config adds the new spec to both projects.

### Tests added with the implementation

Assessed apart from the failing-first tests: `a6-1-unread.test.ts` (6 tests; 3 fail on main per the implementer's
evidence, not re-run by me against main), `a6-1-records.test.ts` (M1, a characterization that passes on main by design),
the F5 eligibility-word assertions and the registry agreement test. They pass on the candidate **[run]** and each is hit
by a detected mutation (M12 to M15, M19, M21) except the records characterization, which is a compatibility check
rather than a regression test.

---

## 8. Independent regression runs

All **[run]** against the candidate unless marked.

| Run | Result | Output |
|---|---|---|
| The six A6.1 unit files | 78 of 78 | `results/logs/unit-a6-1-candidate.txt` |
| Composer units | 1,595 of 1,595 (98 files) | `results/logs/unit-composer-candidate.txt` |
| composer-core units | 1,104 of 1,104 (54 files) | `results/logs/unit-composer-core-candidate.txt` |
| Repository typecheck (`pnpm -r typecheck`) | exit 0 | `results/logs/typecheck-candidate.txt` |
| A6.1 browser spec, both A2UI versions | 14 of 14 | `results/logs/browser-a6-1-candidate.txt` |
| Targeted browser regressions, two workers: A1, A3 conversion and corrections, A4 data fields, A5 agents and lifecycle, A6a, D1.3a project isolation, authoring, withdrawal, authority, discovery, V4.0, P2b review, promotion, C5, V6d, library, and the A6.1 spec | 344 of 344 | `results/logs/browser-targeted-candidate.txt` |
| Sample V6d regression (inside the above), both versions | passed | same |
| My browser probes, both versions | 22 of 22 | `results/logs/review-browser-probes-candidate.txt` |
| The whole experimental suite, three workers (not the configured two) | 946 passed, 5 skipped, 0 failed | `results/logs/browser-experimental-full-three-workers.txt` |

### `composer-v6d.spec.ts:232` at A2UI 1.0

The implementer's three-worker full run had one failure there. What the evidence shows:

- **The failure itself** (the implementer's log, `functional/a6-1-evidence/passing/browser-experimental-full.txt`): the
  locator `discovery-eligible-hotel-results-1` → `[data-thumbnail]` was not found for 20 s. The message does not
  distinguish "the card was absent" from "the card was present without a mounted thumbnail"; the error-context file was
  not kept.
- **The implementer's stated cause** ("the fixture's 1.0 approval was not in place in that worker"; in the PR
  description, "the Sample's 1.0 approval seed was missing in one worker") is an **[inference]** that its own log does
  not support: tests of the same file that need Hotel results to be usable at 1.0 (`:137` and `:168`, numbered 915 and 918 in
  that log) passed before it (928) in that run, a file's tests run in order in one worker, and the approval seed is a
  worker-scoped fixture. The same test passed at 0.9.1 in that run.
- **Re-runs [run]:** the focused test on the configured two workers, ten repetitions at each version: **20 of 20**
  (`results/logs/browser-v6d-232-two-workers-x10.txt`). The V6d, withdrawal and V6e specs at 1.0 on three workers, three
  repetitions: **120 of 120** (`results/logs/browser-v6d-withdrawal-v6e-three-workers-x3.txt`). The whole experimental suite once on three workers:
  **946 passed, 5 skipped, 0 failed** (951 tests, 17.8 minutes; `:232` passed at both versions;
  `results/logs/browser-experimental-full-three-workers.txt`). That is the implementer's failing arrangement, repeated
  once, without the failure.
- **A6.1's relation to it [source]:** `e2e/composer-v6d.spec.ts` and the fixture `e2e/a2ui-version.ts` are unchanged
  against main; in the Sample `originOf` is the old expression, and `own` and the unread state are false, so the Sample's
  eligibility path is as on main; the Sample's page harvest is byte-identical to main's.
- **Exact-head CI** passed the suite on the configured two workers, V6d at both versions included.

**Classification.** Not reproduced. I do not attribute it to worker count or fixture timing: nothing here establishes a
cause. It is **not shown to be an A6.1 regression** (no changed code on its path, and it does not recur), **not shown to
be a product defect**, and most consistent with an inherited test-timing sensitivity under load **[inference]**. Its
cause is **[unverified]**. The record's and the PR's statement of the cause should be reworded as unestablished (S-2).

### Exact-head CI, run 49613225213

**[CI]** Read from the job logs (`ci/`, with `ci/ci-extract.txt` citing log lines).

- **What it tested.** `refs/pull/193/merge` = `be4a833d845a8368fe935e9fb5fca70d384a6caf`, the merge of `0fe84d9` into
  `1f44d45`. **[run]** I fetched that commit: its parents are main and the candidate, and its tree
  (`3e41fd99699fda9d49856f80c288b00fa05bc221`) **equals the candidate's tree**, so CI tested exactly the candidate's
  content.
- **Jobs.** `test` success (every step success; "Upload Playwright report on failure" skipped, as it is on success);
  `protocol-p0` success; Workers Builds success (a build, no deployment); **`production-hosted-ai-off` skipped — not
  passed**: it runs on main only.

| Expected | Read from the log |
|---|---|
| Composer 1,595 | 1,595 passed (98 files) |
| composer-core 1,104 | 1,104 passed (54 files) |
| Authority 421, 3 skipped | 421 passed, 3 skipped (424) |
| Experimental 946 passed, 5 skipped | 946 passed, 5 skipped (951 tests, two workers) |
| Web 109 passed, 4 skipped | 109 passed, 4 skipped |
| Smoke and product 131 | 131 passed |
| Agent mode 90 | 90 passed |
| Local-only 59 | 59 passed |
| Real local agent 10 | 10 passed |
| Protocol P0 baseline unchanged | `baseline unchanged` |
| S3 validators passing | mcp 146 pass (1 n/a), a2ui 166, agui 128; S3 interop 190 of 190 checks |
| Strip 1.04 | 1.0429 |
| Overview 1.68 | 1.6819 |

No failed, flaky or did-not-run line is in the `test` log. `check-default-artifact: 30 files clean of 123 markers`;
`out-local carries all 4 runner markers; out-experimental carries none`.

**Thresholds and the watch range are unchanged.** The limits are `strip: 1.35, overview: 2.1`
(`e2e/composer-v5-drawing.spec.ts:153`, no diff against main); the Overview watch range is 1.40 to 1.70. Overview at
1.68 is within the limit and **inside the watch range, near its upper end**; the same run on `f3e8b02` read 1.63 and the
implementer's local run 1.65. A6.1 changes nothing on the Overview's path **[source]**; the watch stands as it was.

---

## 9. Scope, storage and artifact isolation

**Result: holds.** `isolation/scope-and-protected-paths.txt` **[run]**.

| Boundary | Verified |
|---|---|
| Definition schema, loader, runtime composition and interaction hashes, runtime identity | No file under `packages/` differs from main; `COMPOSITIONS_RUNTIME_VERSION` is `r1a-3` |
| Prepared-gates lock | Unchanged; CI: "artifact 038449ff… matches its lock" **[CI]** |
| Foundational packages, server authority | `packages/`, `apps/authority`, `apps/agent`, `apps/web`, `apps/composer-runner`: 0 files changed |
| Storage record schemas and envelopes | `storage.ts`, `context.ts`, `authority.ts`, `withdrawal.ts`, `project-records.ts`, `device-data.ts`: 0 files changed; record digests equal main's for the same writes (section 5) |
| Dependencies, manifests, lockfile, workflows, protocol baselines | 0 files changed |
| Stored-record migration | None: a load writes nothing (R5; the implementer's M1 test) |

Existing stored records remain compatible **[run]**: records written by main read `ok` on the candidate and the reverse
(the same shapes); an older build still drops an unopenable draft on its own next write, which the record states and
A6.1 cannot change.

### The default artifact

**[run]** Built from main's source and from the candidate's **in the same directory**
(`isolation/default-artifact-same-directory.txt`):

- 30 files each; the same paths once the build-id directory is normalized.
- **27 byte-identical**, every script and stylesheet included; the webpack runtime keeps the name
  `webpack-b009adc2ee9eca3e.js`.
- **3 differ** (`404.html`, `index.html`, `index.txt`), only in the build id and the per-build render key.
- `check-default-artifact`: 30 files clean of **123 markers**, on both.
- No file contains `addProjectEntry`, its messages, "not approved on this device", "kept as stored", `finalOnly`,
  `approvalsUnread`, or any workspace key: no A6.1 experimental functionality enters the default artifact.

A first comparison of builds made in two *different* directories showed two entry chunks with different names
(`isolation/default-artifact-different-directories.txt`). Their contents differ only in two webpack module ids, which
follow the build directory's path. The same-directory comparison removes it. Recorded as a harness effect (section 13),
not a difference of the candidate.

Other isolation:

- `check-experimental-deploy` passes on the candidate **[run]**. Local-only isolation ("out-local carries all 4 runner
  markers; out-experimental carries none") is **[CI]**; I did not build the local artifact.
- **Nothing of save or restore was implemented [run] [source]:** no saver, restorer, binding, restore record, journal,
  or Save/Restore interaction appears in the diff.
- **Production** still serves version `ce724afc` under deployment `00a28c84` **[run]**.

### The registry module's relocation (`99d5396`)

**[source]** It moves `addProjectEntry` out of `projects.ts` (−57 lines there, back to main's bytes) into
`app/project-registry.ts` (+90), and adds the agreement test. The reason given, that an unused export in `projects.ts`
renamed the default build's webpack runtime, is consistent with what I observed: with the module unimported, the
candidate's default artifact keeps production's runtime name **[run]**. The duplication of the key and the entry
predicate is the cost; the agreement test and mutations M19 and M21 cover it.

---

## 10. The implementer's decisions and residuals

`A6.1.md` section 12:

| # | Decision | Assessment |
|---|---|---|
| 1 | "Can’t be read" outranks "withdrawn" | **Sound.** Verified in the page with a real withdrawal behind the failure (section 3) |
| 2 | Unread wording changes the words, not eligibility | **Sound.** `own` reaches only the wording; every finding still decides (**[source]**; mutations M11 to M14 detected). One leftover: with the authority unreadable, the Agents card still adds "In Checks: approve it for this A2UI version", an action the page correctly does not offer in that state (O-2) |
| 3 | Withdrawal offered only of a recorded approval; restoring a pre-existing withdrawal as before | **Sound.** Section 3; the historical case is inherited (I-1) |
| 4 | Approve-for-this-protocol stays for a finalized, never-approved version | **Sound and legitimate:** fresh evaluation, explicit dialog, one A2UI version |
| 5 | G2 applies in the Sample too | **Reasonable in principle** (the writers are shared, and it fixes an inherited loss of an unopenable finalized version on discard), **but this is where F-1 arises.** The Sample's versions write was changed without a test of the approve-then-discard sequence |
| 6 | Refuse a new draft over a hidden draft; renumber above a hidden finalized version | **Sound.** Refusal protects the one-draft rule without overwriting; renumbering replaces nothing. The collision message for a hidden finalized version says "reload to see it", which a reload will not do for a version this build cannot open (O-3) |
| 7 | The registry write in a module of its own | **Sound.** Keeps the default artifact unchanged; verified (section 9) |
| 8 | "Finalized" in project-only words without a Sample branch | **Sound.** `project-agents.ts`'s words are shown only in a project (**[source]**) |

On terminology: composer-core's own messages still say "approved" for a finalized version (inventory rows 17 to 20).
They belong to a foundational package and surface as load issues and refusals, not as project-facing approval claims.
I found no new project-facing place where a status alone reads as an approval. No foundational package change is
warranted to rename internal terminology.

`A6.1.md` section 13's residuals are accurate as far as they go. Three things it does not list: F-1; that `not-listed`
can be returned while the entry is listed (S-1); and the multi-tab limits of the unopened snapshot (D-2).

Backward compatibility is kept distinct from the acknowledged fact that older builds retain their inherited draft loss:
existing records read unchanged, and nothing here protects a record from a build without A6.1.

## 11. Later architectural checkpoints

**[run]** Both lists are still recorded, unresolved, in `A6-DECISIONS.md` section 4 and summarized in `ROADMAP.md`
section 7.30.

- **Before A6.2 (six):** integrity coverage of finalization metadata and gate-relevant provenance; exact serialization
  and key-order sensitivity; design-system identity against differing packaged versions; file-, section-, composition-
  and version-level refusal rules; preservation of unavailable stored definitions when saving; truthful release history
  and its bounded length.
- **Before A6.3 (six):** actual browser quota and storage failures; concurrent restores and unrelated registry
  mutations; interruption immediately before or after the registry commit; cleanup of abandoned restore journals;
  rollback failures and retry; whether old-build registry writes need a documented concurrency limitation.

None was resolved or implemented in this review. Observations from this review that bear on them are recorded as
deferred findings D-1 to D-3. The exclusions in `A6-DECISIONS.md` section 5 stand as written (R9, the shadcn/ui
decisions, PORTABILITY P3 and P5, PROJECT-AGENTS P3 and P4, C5c, A7, A8, A9 and the rest).

---

## 12. Findings

### Blocking

#### F-1. The Sample writes an unopenable finalized version twice after an approval and a packaged-draft discard

- **Kind.** New regression, introduced by A6.1 (`e3f035b`). Main writes the version once after the same steps.
- **Reproduction.** In the Sample, with a finalized version in this device's versions record that the Sample's design
  system refuses (the state G2 exists for): approve a draft (for example the packaged draft Conversion review v1), then,
  without reloading, discard a packaged draft (Estimate review v1). The versions record's `approved` list now holds the
  unopenable version twice. As run: `probes/unit/r2-drafts.probe.test.mts` section E and
  `probes/unit/r4-duplicate-consequence.probe.test.mts`.

  ```
  candidate  versions record afterwards: approved ["elsewhere@1","elsewhere@1","conversion-review@1"]   read: ok
  main       versions record afterwards: approved ["elsewhere@1","conversion-review@1"]                 read: ok
  candidate  session 2 (approve a new draft, discard Project setup v1): elsewhere@1 × 4
  ```

- **Source.** `apps/composer/experimental/workspace/authoring.ts:274` builds `approved` from the re-read stored record,
  which includes versions this build cannot open; `:296` returns it as the in-memory `stored.approved`;
  `:137` (`discardDraftVersion`) writes `approvedToStore(loaded, loaded.stored.approved)`; `runtime.ts:160` prepends
  `unopenedOf(loaded).approved` unconditionally. Lines 274 and 296 are unchanged from main; the prepending at `:137` is
  A6.1's.
- **Impact.**
  - The record still reads `ok`, the kept bytes are intact and nothing is lost at that moment. No approval or
    eligibility is affected.
  - Each later session that repeats the sequence doubles the copies. The Sample has three packaged drafts, so the count
    is bounded (at most eight).
  - A fresh load reports the same "kept as stored" line once per copy.
  - **If the kept definition later becomes openable, it does not open.** The unchanged loader refuses a versions record
    that gives the same definition twice ("`<id>@<v>` is given twice") and leaves the composition out of the library
    (R4 part b, the same on main for such a record). So the sequence can turn "kept until a build can open it" into
    "kept, and refused when a build can".
  - A later saver that reads the stored record (A6.2, "saving unopenable definitions") would meet the duplicates.
  - Reach: the Sample only, and only with an unopenable finalized version in its device record. Not reachable in a
    project, which has no packaged draft, so its discard never writes the versions record. Experimental artifact only;
    not in production.
- **Smallest correction.** Make `approvedToStore` (and, for symmetry, `draftsToStore`) leave out an unopened definition
  whose `id@version` is already in the list being written:

  ```ts
  const key = (c) => `${c.id}@${c.version}`;
  const have = new Set(approved.map(key));
  return [...unopenedOf(loaded).approved.filter((c) => !have.has(key(c))), ...approved];
  ```

  (or keep only opened versions in the in-memory `stored.approved` at `authoring.ts:296`). Add one unit test: the
  Sample, an unopenable finalized version stored, approve a draft, discard a packaged draft, and the record holds it
  exactly once; and the same sequence twice across a reload. No loader, schema or package change is needed.
- **Why it blocks.** It is a defect in the preservation writer that the gate itself changed, deterministic, untested,
  new against main, and it can defeat the purpose of keeping the definition. It is also small and local.

### Should-fix (not blocking)

#### S-1. `not-listed` can be returned while the entry is listed

- **Kind.** A contract overstatement in new code that nothing uses yet; not a regression.
- **Reproduction.** Probe R3 cases 8, 9b and 9d: `setItem` succeeds and the read-back throws, or another writer adds a
  project before the read-back, or the store returns equal content with different bytes. Result `not-listed`; the entry
  is in the registry.
- **Source.** `apps/composer/app/project-registry.ts:3` ("say truthfully whether it is listed"), `:45` (the code's
  name), `:77-83`.
- **Impact.** None today. A caller that reads `not-listed` as "nothing was written" would report a failure for a
  project that exists, or delete staged content for it.
- **Smallest correction.** State in the header and in `A6.1.md` section 5.4 that `not-listed` means the write could not
  be confirmed and the entry may be present; optionally rename the code (`unconfirmed`). No behavior change. It may be
  taken with F-1 or carried, as written, into A6.3's design (D-1).

#### S-2. The record and the PR state an unestablished cause for the V6d failure

- **Kind.** Documentation accuracy.
- **Source.** `A6.1.md` section 9 ("so the fixture's 1.0 approval was not in place in that worker"); the PR
  description ("the Sample's 1.0 approval seed was missing in one worker").
- **Impact.** A reader takes an inference for an observation (section 8).
- **Smallest correction.** Say that the eligible card's thumbnail was not found, that the cause was not established, and
  that it did not recur in focused or three-worker re-runs or in CI.

### Optional

- **O-1. No test guards the page's `originOf` call sites.** Mutation M25 survives (section 7). A small static test (no
  `origin.get(` in `library.tsx` outside the connected-mode and `ownProject`-guarded lines) would hold the rule. Not a
  defect: the forms cannot differ in a reachable state.
- **O-2. Agents suggests an action the page withholds when approvals can't be read.** With the authority unreadable the
  excluded card still says "In Checks: approve it for this A2UI version" (`project-agents.ts:77`), while Checks correctly
  offers no approval. Skip that line when an `authority` reason is present. The same line pointed at a disabled button on
  main.
- **O-3. "Reload to see it" for a version a reload will not show.** `authoring.ts:271`: when the colliding finalized
  version is one this build cannot open, say it is kept on this device and cannot be opened by this build.
- **O-4. The label "Approved on this device" answered "Not for A2UI X"** in the eligibility card, for a version that has
  no approval for any A2UI version. Truthful, and the list above it says "Not approved" for both; "No" would be plainer.

### Inherited (not A6.1's; no action requested here)

- **I-1.** A pre-existing withdrawal of a never-approved version reads "Approval withdrawn", and "Restore approval…"
  performs a fresh, legitimate approval while speaking of restoring; the restore dialog does not name the A2UI version
  (section 3). Disclosed in the record.
- **I-2.** After any withdrawal, both A2UI versions read "Withdrawn on this device", including one never approved.
- **I-3.** A stored draft at a finalized version's key is removed by the next write without a report, even when its
  content differs; reachable only across tabs (section 5).
- **I-4.** `createProject` drops registry entries it does not understand when it writes, and reports a project when its
  write fails (W2).
- **I-5.** composer-core's "approved" wording for finalized versions in load issues and refusals.
- **I-6.** Builds without A6.1 still drop an unopenable draft on their next write.
- **I-7.** `ownProject` is false for a library with no binding; no production path constructs one.

### Deferred (for the checkpoints that own them)

- **D-1 (before A6.3, questions 2 and 3).** Treat `not-listed` as an uncertain commit: re-read by id before cleanup or
  rollback (section 6).
- **D-2 (before A6.3, questions 1 and 2).** The unopened set is a load-time snapshot: across tabs, a hidden draft added
  elsewhere is lost by this tab's write, and one removed elsewhere is written back (section 5). A restore that writes
  drafts or versions while another tab is open meets the same limit.
- **D-3 (before A6.2, question 5).** A saver must decide what a versions record with duplicate entries means, and
  whether "kept as stored" definitions are saved; F-1's correction removes the one known producer of duplicates.
- The connected Sample's `adoptStored` observation, unchanged.

---

## 13. Discrepancies, harness errors and limitations

### Discrepancies between the records and what was found

| Item | Record | Found |
|---|---|---|
| Exact-head CI run | `A6.1.md` and `ROADMAP.md` 7.31 cite run 49602072144 at `f3e8b02` (Overview 1.63) | The final head `0fe84d9` has run 49613225213 (Overview 1.68); the PR description carries both. A record cannot hold the result of its own last commit; the later commits are documentation only |
| Targeted browser regressions | 230 of 230 | My set is larger (344 of 344); not comparable one for one |
| V6d failure's cause | Stated as fact | Not established (S-2) |
| Residuals | `A6.1.md` section 13 | Omits F-1, S-1 and D-2 |
| Default artifact | 27 identical, 3 pages differ | Confirmed when built in one directory; a cross-directory build differs in two more files by module ids only |

### Harness errors in this review

- **Browser revision.** The installed Playwright (1.61.1) expects a Chromium revision other than the container's; the
  browser would not launch from the default location. Worked around with a directory of symlinks and
  `PLAYWRIGHT_BROWSERS_PATH`; nothing was installed. The implementer recorded the same.
- **My probes' own errors, corrected before use:** R3 first reported an invalid entry without an id as "in storage"
  (it matched `undefined`); my browser probes' first "no approval claim" pattern matched a row label and two general
  sentences, and was tightened to the status words and the sentences that state an approval (the harvests themselves
  were unaffected); R4 first called `createDraft` with the wrong arguments in its second session.
- **Shell.** Two background commands ended with a failing `tail` after their real steps had succeeded; a parallel
  two-build command built only one artifact and the other was rebuilt. Nine `SHA256SUMS` files first appeared to fail because their paths are
  relative to their parent folder; all verify from the right base.
- **Scratch state.** The four failing-first test files were left staged in the main worktree after the unit
  reproduction and were removed (`git reset --hard`) before main's artifacts were built.
- **Build directory.** See section 9.

### Limitations

- **Not re-run by me:** the full experimental suite on the configured two workers (I ran it once on three), the web, smoke, agent-mode,
  local-only and real-local-agent suites, authority units, protocol P0 and the S3 validators. They are **[CI]**. The
  local-only artifact was not built here.
- **Not exercised in the page:** promotion details and the element inspector's words (source only); the legacy
  version-1 authority record's migration in a project; a real browser's quota or a private-mode storage refusal (the
  probes use injected failures).
- **Devices and assistive technology:** nothing beyond the existing suites; no real device.
- **The V6d failure's cause** is not established.
- **Multi-tab behavior** was probed with in-memory stores and injected changes, not two real tabs.
- **Earlier acceptance records** (authority, storage, A3, A4, A5) were relied on through their regression suites, not
  re-audited.
- **Unverified assumption:** that no deployed or shared experimental build has yet written a duplicate through F-1. The
  experimental artifact is not activated in production, so none is expected; I did not inspect any real browser's
  storage.

---

## 14. Evidence in this folder

| Path | Contents |
|---|---|
| `identity/` | Identities and preserved records during the review and before the verdict; the verification script; remote refs at the start and before the push; production, read-only |
| `ci/` | Run 49613225213: both job logs (timestamps and colour codes removed) and an extract citing log lines |
| `probes/unit/` | R1 origin safety, R2 draft and version preservation, R3 registry, R4 the duplicate's consequences, R5 malformed records; the vitest config |
| `probes/browser/` | The page probes (G1 states, the Sample), their helpers and config |
| `probes/mutations/` | The scratch-mutation script |
| `probes/isolation/` | The artifact comparison script |
| `results/probes/` | Each probe's output on main and on the candidate; architecture probes 3 and 4 re-run on main |
| `results/failing-first/` | The failing-first unit and browser runs against main |
| `results/mutations/` | The mutation run |
| `results/logs/` | Unit, typecheck and browser runs against the candidate; the V6d re-runs |
| `results/browser-harvest/` | What the page said, per case, A2UI version and build (JSON) |
| `isolation/` | Scope and protected paths; the default artifact comparisons |
| `screenshots/` | Twelve screens from the browser probes |
| `skills/revisions.txt` | The skill texts read, their revisions and what each contributed |
| `SHA256SUMS` | Checksums of every other file here |

To run a unit probe: `cd <worktree>/apps/composer && REPO=<worktree> ./node_modules/.bin/vitest run --root <probes/unit>
--config <probes/unit>/vitest.config.mts r1` (or `r2` … `r5`), with `node_modules` in the probe folder linked to the
worktree's. The browser probes need `SCRATCH`, `TARGET=cand|main`, worktrees named `wt-cand` and `wt-main` under
`SCRATCH` with their experimental builds, and import the candidate's own `e2e` helpers.

---

## Verdict

**TARGETED REVISIONS REQUIRED.**

- **Required:** F-1.
- **Should-fix, not blocking:** S-1, S-2.
- **Optional:** O-1 to O-4.
- **Inherited and deferred:** recorded above; no action in A6.1.

After F-1 is corrected with its test, a targeted re-review of that change, the A6.1 unit files, the Sample's
approve-and-discard sequence and the exact-head CI would be sufficient; nothing else found here needs to be revisited.

This review stops here. PR #193 was not modified; nothing was merged or deployed; A6.2 was not begun.
