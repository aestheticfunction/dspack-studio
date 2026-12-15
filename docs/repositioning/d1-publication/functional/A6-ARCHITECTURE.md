# A6: architectural reconciliation for project save and restore

**Authorized** by the owner after A6a's closure: a bounded, read-only architectural reconciliation of A6 proper. It is
a design and investigation record. It covers reading, tracing the integrated code, isolated probes with synthetic
fixtures, this document and its evidence.

**Not authorized, and not done:** production code, a schema change, a record migration, a dependency change, a runtime
identity change, a package release, a merge, a deployment, an activation, an implementation pull request. Nothing in
`apps/` or `packages/` differs from `main`.

**Status: at the architecture decision checkpoint.** Nineteen decisions are returned to the owner (section 13). Nothing
proceeds until they are taken and an implementation is separately authorized.

**How to read the evidence labels.** Every claim about behaviour carries one of:

| Label | Meaning |
|---|---|
| **[C]** | Direct code inspection at the baseline head, by me, with the file and line |
| **[C·d]** | Code inspection by a delegated reader (a sub-task of this same session and model, read-only), whose digest I used. Spot-checked where a recommendation rests on it |
| **[E n]** | Reproduced by isolated probe *n* ([a6-architecture-evidence/probes/](a6-architecture-evidence/probes/)): real modules, synthetic fixtures, in-memory stores, nothing written to the repository |
| **[D]** | A statement in a governing record, cited |
| **[I]** | Architectural inference from the above. Not executed |
| **[U]** | An assumption nobody has verified. Each is listed again in section 14 |

## 1. Executive summary

**The question.** How does a Composer project travel between devices with its compositions, so that authored work is
kept, nothing that looks like approval travels, and nothing already on a device is put at risk?

**The answer, in one paragraph.** The smallest safe architecture changes no definition, no hash, no loader, no runtime
identity and no existing stored record. Finalized content and a person's approval are *already* two things in the
integrated code: the definition's `status` literal decides only that content is final and immutable, and agent
eligibility requires a separate approval entry in the device's authority record, which a restore never writes
**[E 3]**. What is missing is truthful wording, a file shape, a binding for the restored project, and a write sequence
that cannot leave a half-restored project. A6 adds those and nothing else.

**The recommended architecture.**

| Area | Recommendation | Changes to foundations |
|---|---|---|
| A. Finalized content and approval | Keep the definition model. The legacy literal `status: "approved"` means *final content* only. A restored finalized version is stored in the new project's existing `versions` record, loads with origin `"device"`, and reads **"Finalized · not approved on this device"** because the wording is decided from the authority record, never from the literal | None. No schema, hash, loader, runtime or prepared-gates change |
| B. Identity and integrity | A separate portable integrity hash, `sha256:json-stringify/1`, over each definition exactly as it travels. Deliberately not the runtime identity. The receiving device computes its own runtime hash after loading | None. No canonical hashing in Composer |
| C. Stored records | No existing record kind changes shape or envelope. One new per-project record kind (`restore`) and one additive field on the project registry entry (`source.compositions`). Standing rule: a later shape change to an A6 record raises its envelope version | One inherited data-loss defect should be fixed first (section 6.C, A6-D7) |
| D. File format | Format 0.1 kept. One additive `compositions` section; every composition inside `items`; one item per composition with its versions inside. The travelling definition omits `status`; `finalized` is the only statement of finality | None |
| E. Release differences | The file names the saving build's base digest and any earlier ones. The receiving project records the file's and its own. Checks always run under the receiving build. Content is never refused for a release difference | None |
| F. Provenance and gates | Conversion and promotion records travel as they are stored, with `project` rewritten per entry. No report travels. A promotion gate is always the receiving build's own re-derivation | None |
| G. Consistency | Staged write: validate in memory, write every payload record under a fresh unlisted identity, read back, then list the project with one registry write. Any storage failure removes everything | A registry write that reports failure (today's swallows it) |
| H. Isolation | The saver is an allow-list reader of definition and provenance records. Approval, evidence, authority, sessions, commitments and preferences are never opened. Tested by record and path, not by field name | None |

**Three findings change what the earlier plans assumed.**

1. **P6's separation needs no definition-model change.** A6a.md section 12, row 1, says "a model change is required
   before restore". The probes show the separation already holds for eligibility at both A2UI versions **[E 3]**; what
   must change is the *surrounding* model: the wording, and the form that travels. This is the first of the owner's
   three listed alternatives. The other two are compared in section 6.A.
2. **One value of `origin` is fail-open.** Eight sites (seven in `library.tsx`, one in `discovery.ts`) compute
   `origin.get(k) === "device" ? "device" : "packaged"`. Anything that is not exactly `"device"` becomes `"packaged"`,
   and a packaged origin carries the packaged approval at A2UI 0.9.1: the probe turns the same never-approved version
   from ineligible to **eligible** by that one value **[E 3]**. Restored content must therefore load with origin
   `"device"`, and no third origin value may ever be introduced.
3. **An inherited defect would falsify "kept, never dropped".** A stored draft that this build's rules refuse is left
   out at load, and is then **silently removed from storage by the next ordinary draft write**, with no preserved copy
   **[E 4]**. A restore across a release difference makes that case ordinary. It should be fixed before a restorer
   exists (A6-D7).

**Sequencing.** Three independently reviewable increments (section 11): foundations that make existing states truthful
and safe; the file's writer and validator as pure functions; then persistence, the report and the two entry points.
None changes the emitter (0.10.0), the generator (0.7.1), the composition runtime (`r1a-3`), the prepared-gates lock,
the protocol baselines or any accepted finding, deferral or threshold.

## 2. Exact baseline identities

Verified on 15 December 2026 ([identities.txt](a6-architecture-evidence/identity/identities.txt),
[preserved-reviews.txt](a6-architecture-evidence/identity/preserved-reviews.txt),
[production.txt](a6-architecture-evidence/identity/production.txt); run again on the committed head in
[final-head.txt](a6-architecture-evidence/identity/final-head.txt)).

| | |
|---|---|
| Repository | `aestheticfunction/dspack-studio` |
| `main` | `1f44d45da86ffbfd03ed718382764ec550b4c27b`, as expected. Its parents are `4e63493…` and the accepted A6a head `88f686e9fb2671806a1230b793448ee8de67fa46`; its tree (`4e29e971…`) equals the accepted head's |
| A6a closure branch | `claude/gallant-archimedes-shjhtg` at `6c67cad4716ed5d2f8106436754677cbe8c7d47f`: `main` plus `e5f75dc` (the final review, preserved) and `6c67cad` (A6a closed) |
| Final independent review | `e73be0af34fb328960c9c7d355adbcb485ac655b` on `claude/peaceful-gates-jjh9v8`. Its patch-id equals `e5f75dc`'s (`73e7e025…`) |
| Architecture branch | `claude/zen-cerf-guson4`, isolated: started at `main`, the two closure commits carried in by fast-forward (identical hashes, documentation only: 107 paths, none outside `docs/`). No implementation or review branch was touched |
| The final A6a review | `d1-publication/a6a-corrections-review/`: **87 tracked files; 86 of 86 checksums**. Its tree (`5b9ec55d…`) is the same at `e73be0a`, `e5f75dc`, `6c67cad` and this branch |
| Every earlier review | 33 review folders. The 32 that exist on `main` are tree-identical to `main`'s. Each of the 23 checksum files verifies in full from a clean extract (`a6a-review`: 102 of 102). Ten folders have no checksum file, as before |
| Main CI | Run `49564063998`: head `1f44d45`, push on `main`, attempt 1, success. Jobs `test`, `protocol-p0`, `production-hosted-ai-off`: success |
| Emitter, generator | `@aestheticfunction/dspack-emit` `^0.10.0` (lock 0.10.0); `dspack-gen` `^0.7.1` and `0.7.1` (lock 0.7.1). The inherited `dspack-gen@0.6.0` alias and `dspack-emit@0.7.0` are in the lockfile as at `main` |
| Composition runtime | `COMPOSITIONS_RUNTIME_VERSION = "r1a-3"` (`composer-core` `compositions/governance.ts:56`) |
| Prepared-gates locks | `apps/authority/` and `packages/worker-runtime/`: byte-identical to `main`'s |
| Production | Script `dspack-studio-composer`: deployment `00a28c84-2fa9-4d8a-a4a3-f59f8c1fec50` serves version `ce724afc-43b9-4232-aea2-70d40c3381de` at 100% (read-only query) |
| Install | `pnpm install --frozen-lockfile`: exit 0; lockfile unchanged; working tree clean |

### 2.1 What was read, and how

| Record | How |
|---|---|
| [SAVE-AND-RESTORE.md](../pilot-a/SAVE-AND-RESTORE.md), [PORTABILITY.md](../d13a/PORTABILITY.md), [A6a.md](A6a.md) sections 11, 12, 12.1 and 17 | In full, by me |
| [ROADMAP.md](ROADMAP.md) | Its A6, A6a and PA entries (sections 2.1, 7.26 to 7.29, 8) by me; the whole by a delegated reader |
| The original and targeted A6a reviews; D1.3a's design, storage and remediation records; A1 ([STRUCTURED-PROVENANCE.md](STRUCTURED-PROVENANCE.md), [A1.md](A1.md)); A3; A4; [A5.md](A5.md) and [PROJECT-AGENTS.md](PROJECT-AGENTS.md); F2 and F2-IMPLEMENTATION; `DECISIONS.md` on authority, prepared gates and runtime identity | In full by five delegated readers, each returning a digest with file and line. I verified by direct inspection every code claim a recommendation rests on |
| The integrated code | Traced directly: the definition schema, loader, version rules, governor, pins, eligibility, authority record, the workspace's storage, context, runtime, authoring, authority, version status, withdrawal, discovery, the project registry, the portability reader and writer, the import and export paths, block provenance |

Delegated readers are sub-tasks of this session on the same model. No other model was invoked.

### 2.2 Skills consulted, as text only

No script, binary, hook or telemetry from any pack was installed or run, and no "outside voice" was invoked.
Revisions and files: [a6-architecture-evidence/skills/revisions.md](a6-architecture-evidence/skills/revisions.md).

| Pack | Revision | What it contributed here |
|---|---|---|
| gstack | `00a8d7d38b7b38b0d54641c7dbe82b0bff66e5fd` (1.111.7.0) | "What already exists" before adding (section 6.A: the approval path for a finalized version already exists). Enum and value completeness: trace a new value through every consumer (found the fail-open `origin` ternary). Gate integrity: data loss and fail-open paths past a gate are always blocking (A6-D7). Data-migration questions: old reader on new data, new reader on old data, interruption, rollback (section 6.C). One realistic failure per new path (section 6.G) |
| pstack (`cursor/plugins`) | `f99500fad55ea7f3fd1e54fc392364c0762321bc` (0.15.51) | Blast radius per change (section 3.3). Subtract before you add (no new stored representation). Separate before serializing (the travelling form is not the stored form). Make operations idempotent: "what if the previous run crashed at every point" (the staging journal). Sequence verifiable units (section 11). Failing-first tests, behaviour not implementation (section 12) |
| tstack | `b4260d887cf22bd26617cdf86847138577d46414` | The evidence ladder: label what is proven, inferred and assumed. Council-style comparison of alternatives per decision |

Where a pack's guidance conflicts with the owner's instruction, the owner's instruction governs: tstack's "complete
end to end until a pull request is ready" and pstack's "never block on the human" are overridden by the stop at this
checkpoint.

## 3. Current architecture and dependency map

### 3.1 The layers, end to end

```
 composer-core (packages/composer-core/src)                    apps/composer
 ───────────────────────────────────────────                   ─────────────────────────────────────────────
 compositions/schema.ts   CompositionDefinition (zod, strict)   app/projects.ts          registry, vocabulary
 compositions/load.ts     loader, base-digest binding           app/project-portability  format 0.1 reader/writer
 compositions/versions.ts version rules, check evidence         app/state.tsx            import, export, delete
 compositions/instantiate pins: the two content hashes          app/block-provenance.ts  per-project provenance
 compositions/governance  governor, runtime "r1a-3"
 compositions/host.ts     governed host                         experimental/workspace/
 authority/record.ts      approval entries, withdrawal            context.ts   which project may compose; scope
 authority/eligibility.ts the one eligibility gate                storage.ts   record kinds, envelopes, validators
 blocks/digest.ts         base digest of a contract               runtime.ts   bindings, loadLibrary, checks, hosts
 blocks/provenance.ts     block provenance, trust                 authoring.ts drafts, promote, approve
 prepared/                prepared gates and their lock           authority.ts device authority (IndexedDB)
                                                                  eligibility.ts, version-status.ts, withdrawal.ts
 apps/authority, packages/worker-runtime                          library.tsx  the workspace surface
 server authority and connected Sample (Astryx only)              discovery*.ts, project-agents.ts (A5)
```

### 3.2 What each part does today

| Part | What the code does | Evidence |
|---|---|---|
| **Definition schema** | `compositionSchema`: strict; `status: "draft" \| "approved"` required; `parameters`, `data`, `inputs`, `actions`, `scenarios` default to `[]`; `parameters`, `data`, each state's `template` and each scenario's `data` are free-form records. An unknown key or status literal is refused | **[C]** `schema.ts:174-248`; **[E 1]** |
| **Loader** | `loadCompositions` parses the sidecar, then compares `contractDigest(baseContract)` with the sidecar's `baseSha256`; a mismatch makes nothing usable. `compositionIssues` checks intents, components and declared actions against the contract. It does **not** check a template's props against the contract; the checks (lint) do | **[C]** `load.ts:225-236`; **[E 5]** |
| **Draft and approved versions** | One draft per composition, numbered above every approved version. `approveDraft` flips `status` (the hash changes). An approved version is never edited: an edit forks a draft | **[C]** `versions.ts`; `authoring.ts:61-99, 229-262` |
| **Workspace library** | `loadLibrary` reads `drafts`, `versions`, `promotions`, `conversions`; validates each stored definition under the context's binding; a definition that fails is "left out and reported". It sets `origin` to `"device"` for stored definitions and `"packaged"` for the build's own | **[C]** `runtime.ts:183-235` |
| **Check evidence** | Every version is checked at every load, and the result written to the `approvals` record: "evidence, never authorization". Pins: contract, profile, toolchain (with the runtime), interaction and composition hashes, id, version, message version | **[C]** `runtime.ts:256-262`, `instantiate.ts:49, 86-93`; **[E 3]** |
| **A person's approval** | A `ProtocolApprovalEntry` in the per-context authority record (IndexedDB, record version 2), naming the composition, version, `compositionSha256`, A2UI version and generation. It names no project, contract or toolchain | **[C]** `authority/record.ts`; **[E 3]** |
| **Withdrawal and reapproval** | In the same authority record: `withdrawn`, `history`, a monotone `generation`. A withdrawal voids the approval entries; a restoration re-checks | **[C]** `withdrawal.ts`, `record.ts` |
| **Hashes** | `compositionSha256 = sha256(JSON.stringify(definition))` over the parser's output, `status` included. `interactionSha256` over `{data, inputs, actions}` | **[C]** `instantiate.ts:86-93`; **[E 1]** |
| **Eligibility** | `evaluateEligibility`, evaluated when asked and never stored: status, authority, withdrawn or stale, checks, safety, promotion, intent, protocol approval | **[C]** `authority/eligibility.ts`; **[E 3]** |
| **Packaged approval** | `browserPackagedApproval(origin)`: `"0.9.1"` for `"packaged"`, `null` for `"device"`. A packaged origin is approved at 0.9.1 with no entry | **[C]** `workspace/authority.ts:94-109`; **[E 3]** |
| **Governed host** | A host exposes a version only with an approval issued by `recheck` under the same pins; `hostFor` builds it from the load's check | **[C]** `runtime.ts:266`; `host.ts` |
| **Local and server authority, connected Sample** | The device authority is per context: database `composer.experimental.workspace` for the Sample, `composer.experimental.workspace.project.<id>` for a project. The server authority and the connected demonstration serve the Astryx Sample only; the server refuses a candidate whose `status` is not `"approved"` as `not-final` ("the status is the final form's, and is data only here") | **[C]** `context.ts`; `apps/authority/src/project.ts:882, 896`; **[C·d]** |
| **Runtime and toolchain identity** | `toolchainSha256` is the hash of `{lint, emit, runtime}`; the browser's is `0ae459ed…` for `{0.7.1, 0.10.0, r1a-3}`. The prepared-gates lock pins the Astryx contract, profile, toolchain, A2UI versions and compiler; only `--update-lock` rewrites it, "which makes every server approval need a person again" | **[C·d]** `gates.ts:118`, `prepared/index.ts`, `prepare-gates.mjs` |
| **Per-project storage** | localStorage envelopes `{schema, version, data}`; every kind at version 1; validators accept only known keys. Read statuses: `missing`, `ok`, `malformed`, `incompatible`, `unavailable`. A project's records live under `composer.experimental.workspace.project.<id>.<kind>`; the Sample keeps the unscoped keys | **[C]** `storage.ts`, `context.ts`; **[E 2]** |
| **Project registry and vocabulary** | `composer.projects.v1`: a plain array, no envelope. An entry is valid with an id, a name and `source.kind` in `reference`, `agent`, `imported`. Vocabulary, examples delta, flows and block provenance are separate keys by project id | **[C]** `projects.ts`; **[E 2]** |
| **Who may compose** | `projectContext(project)`: only `source.kind === "reference"` on `astryx` or `shadcn`. An imported project has reason `"source"`: Compositions says why and stores nothing | **[C]** `context.ts:47-53`; **[E 2]** |
| **A1 provenance** | `x-source` inside the contract's examples. It already travels in today's file | **[C·d]** |
| **A3 conversion record** | `conversions`: `{composition, screen: {id, name}, project, at, surface: {form, sha256}, source?}`. No report is stored; the report is re-derived from the draft and the governor. One entry that names another project makes the whole record read as malformed | **[C]** `storage.ts:143-151, 417-421`; **[C·d]** |
| **Block promotion** | `promotions`: `{composition, block, version, reference, source?}`. The gate, `promotionBlockers`, is re-derived from the build's packaged block. No promotion record: the gate does not apply. Block not found: the gate is closed | **[C]** `runtime.ts:135-151` |
| **Block provenance** | Per project, keyed by example; trusted only when its `baseSha256` is the build's. Written, exported and imported by the experimental build only. On import the write is not awaited and its failure is discarded | **[C]** `state.tsx:770-781`; `blocks-runtime.ts:516-545`; **[C·d]** |
| **Project export** | `buildProjectExport`: name, description, vocabulary, flows, block provenance (experimental). No compositions | **[C]** `project-portability.ts`; `state.tsx:820-863` |
| **Project import** | `importProject`: the registry entry is written **first** (`createProject`), then vocabulary and flows, each rolled back on failure; then block provenance, not awaited. The released A6a reader reports a `compositions` section as absent, empty or present, by `items.length` alone | **[C]** `state.tsx:750-800`; **[E 2]** |
| **Default and experimental artifacts** | Everything under `experimental/` is reached through a dynamic import behind the literal flag; the default artifact is scanned (30 files clean of 123 markers). A6a's reader is in both builds | **[D]** A6a.md section 9 and 17 |

### 3.3 Dependency and blast-radius map

What each *possible* change would touch. The recommended architecture uses only the rows marked **used**.

| Possible change | Packages and layers | Tests, locks and contracts that move | Used? |
|---|---|---|---|
| A new `status` literal, or renaming it | `composer-core` schema, loader, versions, host, eligibility; the workspace's storage validators; the server authority (`not-final`); `worker-runtime` startup | Every `compositionSha256` of every existing version; every approval and withdrawal entry bound to one; `acceptance.golden.json` (10 hashes), `transitions.test.ts`, `eligibility.test.ts`, `discovery.test.ts`, `task-journeys.golden.json`, `confirmation-contracts.ts`, the P0 instance cases and the agent-interface transcript; a sidecar version; a runtime bump and so both prepared-gates locks | **No** |
| A defaulted field added to the schema | The same hashes move for every definition the default touches **[E 1]** | As above | **No** |
| A canonical hash across Composer | Pins, host, authority record, discovery references, the server | Every pin and golden; a toolchain transition with an owner's authorization, as F2-T3 required | **No** |
| A new field on an existing version-1 record | The workspace's `storage.ts` validator | An older build reads the record as malformed and overwrites it on its next write **[E 2]** | **No** |
| A new record kind under a project's scope | `storage.ts` (kind, validator, default) | Storage tests. Older builds neither read nor write it; Delete removes it **[E 2]** | **Used** (`restore`) |
| An additive field inside the registry entry's `source` | `projects.ts` type; `context.ts` (`projectContext`) | `context.test.ts`, `project-binding.test.ts`. Older builds keep the field through rename and touch **[E 2]** | **Used** (`source.compositions`) |
| A new `source.kind` | `projects.ts` validator | An older build **drops the whole entry** from the registry on its next write **[E 2]** | **No** |
| An additive section on format 0.1 | `project-portability.ts`; the experimental saver and restorer | The released A6a reader says its sentence for any non-empty `items` **[E 2]** | **Used** |
| Format 0.2 | Every reader | Every released build refuses the file **[E 2]** | **No** |
| Wording decided from the authority record | `version-status.ts`, `library.tsx`, the presentation sites of section 4.3 | `version-status.test.ts`, browser specs that pin the sentence | **Used** |
| A registry write that reports failure | `projects.ts` (shared with the default build) | Projects tests; the default artifact comparison | **Used** |
| Draft writers that keep what they cannot load | `authoring.ts` | `authoring.test.ts` | **Used** (A6-D7) |

## 4. Existing invariants

A6 must leave each of these true. Each is in the integrated code today.

### 4.1 Invariants A6 preserves

| # | Invariant | Evidence |
|---|---|---|
| I1 | A finalized version's content never changes. An edit forks a draft with a higher number | **[C]** `authoring.ts:81-83` |
| I2 | A definition's identity is the hash of the loader's output. Nothing else names a version to an approval, a withdrawal, a pin or a discovery reference | **[C]** `instantiate.ts:86-93` |
| I3 | Check evidence never authorizes. It is rewritten by every load | **[C]** `versions.ts`, `runtime.ts:256-262`; **[E 3]** |
| I4 | Agent eligibility needs a person's approval entry for this exact hash and A2UI version, in this context's own authority record, unless the version is the build's own packaged one at 0.9.1 | **[E 3]** |
| I5 | Eligibility is evaluated when asked and never stored | **[C]** `authority/eligibility.ts` |
| I6 | A context's records and authority database are its own. The Sample keeps the unscoped keys; a project reads and writes only under its id | **[C]** `context.ts`; **[E 3]** |
| I7 | A composition validates only under the binding of the context that owns it; a project's binding is this build's packaged contract for its reference | **[C]** `runtime.ts:77-85` |
| I8 | A record written by another envelope version is never overwritten | **[C]** `storage.ts:461`; **[E 2]** |
| I9 | A promoted draft cannot be approved while a block action is unresolved, and stays blocked when its block cannot be found | **[C]** `runtime.ts:145-151`, `authoring.ts:241-242` |
| I10 | Provenance (A1, A3, promotion source) is shown and never read by anything that checks, approves or authorizes | **[C]** `storage.ts:133-142`; `library.tsx:3887` ("Said, never a gate") |
| I11 | Delete removes the registry entry first and the records after, so an interruption leaves unreachable records, never a listed project missing its compositions | **[C]** `project-records.ts:5-7`, `state.tsx:889-904` |
| I12 | The default artifact carries none of the experimental workspace | **[D]** A6a.md section 9 |
| I13 | An imported project's vocabulary is the file's, kept inline, and its `source.kind` is `"imported"` | **[C]** `state.tsx:575-615` |

### 4.2 Inherited weaknesses A6 must not inherit

| # | Weakness today | Evidence | Bears on |
|---|---|---|---|
| W1 | A stored **draft** this build's rules refuse is dropped from storage by the next draft write (create, edit, promote, approve, discard), with no `.preserved` copy. Finalized versions are not affected: approval re-reads the stored record. PORTABILITY.md section 3 calls "kept and reported, never dropped" "the existing loader behaviour"; for drafts it is not | **[E 4]** A and B; **[C]** `authoring.ts:53-55` | C, E; A6-D7 |
| W2 | `createProject` returns a project even when the registry write fails (quota): the import reports success for a project that is not listed and is gone after a reload, leaving an orphaned vocabulary key | **[E 2]** G; **[C]** `projects.ts:257-270` | G; A6-D14 |
| W3 | Block provenance is imported without awaiting the write, and a failure is discarded | **[C]** `state.tsx:776-779` | G |
| W4 | A malformed record is copied once to `<key>.preserved`; a second malformed original is overwritten with no copy | **[E 2]** A | C |
| W5 | No promotion record means the promotion gate does not apply. A draft restored without its promotion record could be approved with block actions unresolved | **[C]** `runtime.ts:146-147` | F, G |
| W6 | One conversion entry naming another project voids every conversion in the record | **[C]** `storage.ts:417-421` | F |
| W7 | The `origin` ternary is fail-open into the packaged approval | **[E 3]** B | A |
| W8 | An older build's export of a project omits its compositions with no notice at the moment of export | **[C]** `state.tsx:820-863` | C, residual |
| W9 | Opening a file in a default build loses its block provenance with no notice (Q5) | **[D]** A6a.md section 11 | F; A6-D13 |

### 4.3 Every reader of `status: "approved"` and `versions.approved`, by what it means

The full inventory, with file, line, class and risk for each site, is in
[a6-architecture-evidence/inventory/status-readers.md](a6-architecture-evidence/inventory/status-readers.md)
(**[C·d]**, spot-checked). It has **152 sites**: immutability 39, presentation 40, serialization 26, local approval 16,
check standing 14, identity 7, eligibility 6, authority 4. For a finalized version with no approval here, 123 carry no
risk, **25 would say something untrue**, 2 are gates where the literal is necessary and never sufficient, and 2 need a
check (section 14.2). The classes are not equivalent, and the summary below is what the recommendation rests on.

| Meaning | Where | What it decides | For a finalized version with no approval here |
|---|---|---|---|
| **Content immutability** | `versions.ts` (version rules, `editComposition`, `approveDraft`, `discardDraft`); `authoring.ts` ("only a draft can be edited", "only a draft can be approved", "no approved version to start a draft from"); `element-inspector.tsx`; `template-editing`, `new-composition.ts` | Read-only or editable; fork on edit; draft numbering | **Correct as it is.** This is exactly what the literal should keep meaning |
| **Serialization** | `storage.ts` validators (`versions` holds only `"approved"`, `drafts` only `"draft"`) **[E 2]** C; `load.ts` and the sidecar schema; `runtime.ts` (partition into `approved` and `storedDrafts`); `project-records.ts` (`compositionCount`); `design-system/destination.tsx` ("in use"); `conversion-links.ts` | Which record a definition lives in; counts | **Correct.** A restored finalized version in `versions.approved` is counted and deleted with its project by every existing reader |
| **Hashing and identity** | `instantiate.ts` (`status` is inside the hashed text) | The runtime identity | **Unchanged**, by keeping the literal |
| **Check standing** | `versions.ts` (`approvalStatus`), `runtime.ts` (`checkVersion`), `authoring.ts` (`checkIsCurrent`) | Whether a check is current. Independent of `status` | **Correct.** Checks run here, under this build |
| **Eligibility** | `authority/eligibility.ts`: a draft yields the `status` finding; an approved-status version continues to the authority, check, safety, promotion, intent and **protocol** findings. `discovery.ts`, `project-agents.ts`, `e2e/a5-gate.ts` go through the same gate | Whether agents may be offered it | **Closed** by the protocol finding, at both A2UI versions **[E 3]**. The literal alone never grants |
| **Local approval** | `authority/record.ts` (`protocolApproval`); `workspace/authority.ts`; `withdrawal.ts`; `library.tsx` (`approveProtocolNow`, lines 1344-1366) | Whether a person approved this hash for this A2UI version here | **Not approved.** The record is empty for a new project. `approveProtocolNow` is the existing, legitimate way to approve a finalized version here, with everything re-judged first |
| **Publication or authority** | `apps/authority/src/project.ts:882, 896` (`not-final`); `worker-runtime` startup (`status === "approved"` with `packagedApproval: null`); `connected/model.ts` | What the server will consider; what the connected Sample shows | **Not reached.** Astryx Sample only; a project is never connected. The server already treats the literal as "the final form's, and data only" |
| **Presentation** | `version-status.ts` (`standingOf`, `primaryOf`); `library.tsx` (status sentence, menus, lifecycle, notices); `discovery-panel.tsx:250` (fallback label `"Approved"`); `gallery.ts`; `promotion-panel.tsx`; `element-inspector.tsx` ("This version is approved and cannot change") | The words a person reads | **Untruthful today.** `standingOf` would say "Approved on this device · not for A2UI 0.9.1" of a version nobody approved here **[E 3]**. Every such site must take its words from the authority record (A6-D2) |

The `origin` value is a ninth reader in effect: `library.tsx` lines 785, 1273, 1278, 1350, 1537, 1559 and 1583, and
`discovery.ts:57`, turn any value that is not `"device"`, an absent one included, into `"packaged"`; `withdrawal.ts:102`
defaults a missing origin the same way. `"packaged"` is approved at A2UI 0.9.1 with no entry **[E 3]**. For stored
definitions it is safe today because `loadLibrary` and every authoring path set `"device"` explicitly. A6 must do the
same, and test it.

**"Final, with no approval recorded here" is not a new state.** The integrated code already produces it three ways
**[C]**: `finalizeHere` ("Make a checked draft final on this device… No A2UI approval is recorded on this device",
`library.tsx:1400-1417`, the connected flow); `approveVersion` when the authority cannot record ("The version is
approved, but its approval for A2UI x could not be recorded", `authoring.ts:268-270`); and versions approved before
protocol approvals existed (`workspace/authority.ts`, its comment on legacy versions). And connected mode already
words the literal as finality: "Final on this device · not sent" (`connected/model.ts:622-626`); the server's refusal
is `not-final`. Only the device-only sentence equates final with approved.

## 5. Reconciliation of Q1 to Q5 and every A6a section 12 consideration

| A6a item | Reconciliation | Where |
|---|---|---|
| **Row 1** · Finalized content separated from device approval (P6) | Separated in the surrounding model, not in the definition. The stored literal keeps meaning "final content"; approval is the authority record's alone, which a restore never writes; the travelling form omits `status` so the file cannot say "approved"; the words come from the authority record. Row 1's "a model change is required" is met by those changes, with no change to the definition model. **Returned to the owner** because the row's wording can be read as requiring a definition change | 6.A; A6-D1, A6-D2, A6-D4 |
| **Row 2** · Reapproval and exact-version identity | A restored version keeps its id and number in the new project's scope. Its runtime identity is computed on the receiving device. Approval there is `approveProtocolNow`: a current passing check under this build's contract, profile and toolchain, then a person's approval bound to the hash computed here | 6.A, 6.E |
| **Row 3** · Stored-version compatibility | No existing record changes. One new kind; one additive registry field. Behaviour in an older build is established by probe | 6.C; A6-D5, A6-D6 |
| **Row 4** · Explicit binding for imported projects | `source: { kind: "imported", compositions: { reference } }`, only `astryx` or `shadcn`; the base digests are in the `restore` record | 6.C, 6.D; A6-D5 |
| **Row 5** · Definition-only export | An allow-list reader and a structural test by record and path. The Sample-id collision is isolated by scope, by the per-project authority database and by origin **[E 3]** C | 6.H; A6-D15 |
| **Row 6** · Content hashes and canonicalization | A named portable form, separate from the runtime identity, confined to the file boundary | 6.B; A6-D3 |
| **Row 7** · Release differences | Both digests recorded; checks under the receiving build; content never refused for the difference. The real F2 difference is in the acceptance matrix **[E 5]** | 6.E; A6-D11 |
| **Row 8** · A1 and A3 provenance as non-authorizing metadata | Carried as stored; `project` rewritten on every entry before the first write; validated per entry | 6.F; A6-D12 |
| **Row 9** · Unresolved promotion gates stay closed | The gate is always the receiving build's re-derivation. The promotion record is written before the draft, so the gate applies from the first moment | 6.F, 6.G |
| **Row 10** · Partial refusal reporting and persistence | The `restore` record, written with the payload and read back before the project is listed | 6.G; section 10 |
| **Row 11** · Failure recovery and storage consistency | Staged write, registry last, a journal for interrupted runs, block provenance awaited inside the transaction | 6.G; A6-D14 |
| **Row 12** · Whether the conversion record can supply a report | It cannot, and none is invented. The existing code re-derives the report on the receiving device from the draft and the governor | 6.F; A6-D12 |
| **Q1** · `status` is inside the content hash | Decided together with P6: the runtime hash keeps `status`; the file's integrity hash is over a form without it; the two are deliberately different and are never compared with each other | 6.A, 6.B |
| **Q2** · The hash is over the parser's output | The portable hash is over the file's own JSON value, so it does not depend on the schema's shape or defaults. Probe 1 reproduces each case Q2 names | 6.B; **[E 1]** |
| **Q3** · A new field on a version-1 record | Reproduced. Resolved by adding no field to any existing record | 6.C; **[E 2]** A, B |
| **Q4** · All portable content inside `compositions.items` | Kept. Section-level keys are metadata only; the released reader's three answers are reproduced for each candidate shape | 6.D; **[E 2]** H |
| **Q5** · The default reader drops block provenance | Recommended to stay separately deferred, with the save dialog's sentence covering it | 6.F; A6-D13 |
| Review's note on row 8 | Met: `project` is rewritten per entry in memory, before any write | 6.F |
| Review's note on row 11 | Met: the report is composed from read-back facts inside the staged write, never in the step that raises A6a's notice; A6a's notice is not raised when the compositions are restored | 6.G |

### 5.1 Contradictions found, returned and not resolved

| # | Contradiction | Where | Returned as |
|---|---|---|---|
| X1 | Duplicate composition identities: "the file is malformed: refused with a reason" (PORTABILITY.md section 3); "refused by name" (SAVE-AND-RESTORE.md section 3.2); "it refuses a malformed section by name and still imports the project" (A6a.md section 4.2) | **[D]** | A6-D9 |
| X2 | "Malformed content is refused by name" (SAVE-AND-RESTORE.md 3.2) against "a version that does not validate in the receiving build: kept and reported, never dropped" (PORTABILITY.md section 3). Neither says where one ends and the other begins | **[D]** | A6-D9 |
| X3 | "The word 'verified' is never used" (SAVE-AND-RESTORE.md 3.2; both plans' tests) against the provenance label "From another device: not verified here" (the same section; PORTABILITY.md section 3) | **[D]** | A6-D19 |
| X4 | PA-3 as recommended said "Restore a copy…" takes Import's place; PA-3 as taken does not say so | **[D]** SAVE-AND-RESTORE.md section 7; ROADMAP 7.27 | A6-D16 |
| X5 | "Versions that were approved when exported" does not say how a version whose approval was withdrawn is listed. The saver may not read withdrawal records (P1, section 6.H), so it cannot know | **[D]**; **[I]** | A6-D15 |
| X6 | `compositions.reference` is `"astryx" \| "shadcn"` in the adopted shape; sidecars and provenance use `{name, dspack, version}` | **[D]**; **[C·d]** | Section 8.1 (the adopted string is kept) |
| X7 | "A different release of shadcn/ui": F2 changed the base digest while the contract's version stayed `3.2.0` | **[E 5]** A | A6-D11 |
| X8 | F2's records say a changed toolchain "needs a person's approval again". On a device, a person's approval entry names no contract or toolchain, so it stands again once the automatic re-check passes; only the server binds pins and an epoch | **[C·d]** `record.ts:44-53` | Recorded. Not A6's to change (section 14) |
| X9 | SAVE-AND-RESTORE.md says block provenance "is in today's file". Only the experimental build writes or reads it | **[C]** | A6-D13 |
| X10 | A6a.md row 1 says a model change is required; the probes show eligibility already separates | **[E 3]** | A6-D1 |
| X11 | PORTABILITY.md's P3 and P4 and PROJECT-AGENTS.md's P3 and P4 are different decisions with the same labels | **[D]** | Recorded. This record writes "PORTABILITY P3" where it matters |

## 6. Alternatives and trade-offs for decision areas A to H

### 6.A Finalized content and approval (P6)

**What P6 requires.** A restored finalized version keeps its id and number in the new project's scope; is immutable;
arrives with no device approval, withdrawal history or check evidence; reads "Finalized · not approved on this
device"; is ineligible until checks and approval happen here; can be inspected and used to start a new draft.

**What the code already does with a finalized definition that nobody approved here [E 3].** A status-`"approved"`
shadcn/ui definition was written alone into a fresh project's `versions` record. Nothing else was written.

| Requirement | Observed |
|---|---|
| Keeps id and number | Loads as `notification-settings@1`, no load issue |
| Immutable | `status` is `"approved"`: every immutability reader treats it as final (4.3) |
| No approval | The project's authority record is `{version: 2, generation: 0, withdrawn: [], history: []}`. `protocolApproval` is `{approved: false, why: "none"}` at A2UI 0.9.1 and at 1.0 |
| Ineligible | `eligible: false`, reason `protocol`, at both A2UI versions |
| Checks here | The load checked it under this build and wrote this build's own evidence. Nothing came from a file |
| Inspectable | The host shows it (preview works) |
| New draft | `createDraft` needs only an approved-status version to start from **[C]** `authoring.ts:61-67` |
| Truthful words | **No.** `standingOf` says "Approved on this device · not for A2UI 0.9.1" |
| Safe against a wrong origin | **Only while origin is `"device"`.** With origin `"packaged"` the same version is `eligible: true` at 0.9.1 |

So one requirement fails (the words) and one holds only by a convention that A6 must make a tested rule (the origin).

**The alternatives.**

| | **A-1 · Keep the definition; separate in the surrounding model** | **A-2 · An explicit finalized form in the definition** (a `"finalized"` literal, or `status` renamed) | **A-3 · A versioned stored-content form mapped into runtime definitions** (stored: content without `status`, plus `finalized`; mapped to the runtime literal at load) |
|---|---|---|---|
| Existing definitions | Unchanged | Every stored and packaged definition must be rewritten or dual-read. The parser refuses an unknown literal today **[E 1]** | Unchanged at run time; every stored record is re-shaped |
| Existing approvals | Unchanged | Every approval and withdrawal entry is bound to a hash that no longer exists. A withdrawal bound to the old hash would no longer match: **a withdrawn version could read as not withdrawn** | Unchanged if the mapping reproduces the parser's output exactly; probe 1 shows it can |
| Content hashes | Unchanged | **Change for every finalized version** (`status` is in the hash) **[E 1]** | Unchanged |
| Loader or runtime contract | Unchanged | Changes: schema, sidecar version, version rules, host, eligibility's status finding, the server's `not-final` | Unchanged in `composer-core`; a new mapping layer in the workspace |
| Prepared gates, toolchain transition | None | A runtime bump ("raise it with any change to what an instance is accepted as"), so both prepared-gates locks are rewritten and every server approval needs a person again; an owner's authorization as F2-T3 required | None |
| Discovery, eligibility, host | Unchanged. Eligibility is already closed without an approval entry | Every consumer of the literal is re-audited for the new value; a missed one is a new fail-open or fail-closed path | Unchanged |
| Local and server authority | Unchanged | The server's candidate check and the worker's startup filter change | Unchanged |
| Migration and rollback | None. Rollback is removing code | A stored-data migration on every device, interruptible, and not reversible once an older build is reopened: the older build reads the new literal as malformed and overwrites it (Q3) | A new record kind or envelope for every project's definitions; old and new records coexist during the move; an older build cannot read the new form |
| Complexity and tests | Wording sites, one facts field, one origin rule | The largest: goldens, pins, the P0 cases, the agent-interface transcript, the confirmation contracts | Medium: a second representation of every definition, and every reader of `versions` and `drafts` goes through the mapping |
| Future DSPack portability | The stored literal stays legacy; the *travelling* form is already clean (it omits `status`; A6-D4), which is the part portability cares about | Cleanest inside Composer | Clean in storage; the benefit over A-1 is only that the stored bytes do not contain the word |

**Recommendation: A-1.** It is the only option that invalidates nothing. A-2 changes every identity to rename a
meaning the code already keeps apart, and its withdrawal consequence is a safety regression. A-3 buys cleaner stored
bytes at the cost of re-shaping every project's records, and those bytes are never shown to a person.

**What A-1 consists of.**

1. **Storage.** Restored finalized versions go into the new project's existing `versions` record; the restored draft
   into `drafts`. Both validators already require exactly this **[E 2]** C.
2. **Origin.** Restored versions load with origin `"device"`, as `loadLibrary` already assigns to everything stored.
   The origin type stays closed at two values. A failing-first test pins that a stored version in a project context
   can never be evaluated with the packaged approval.
3. **Approval.** None is written. The existing `approveProtocolNow` is the only way a finalized version becomes
   approved here: it re-judges a current passing check, withdrawal, safety, promotion and intent, then records a
   person's approval for this hash and this A2UI version **[C]** `library.tsx:1344-1366`.
4. **Words.** In a project, the status sentence takes its first clause from the authority record. A finalized version
   with no approval entry at any A2UI version and no withdrawal reads **"Finalized · not approved on this device"**.
   Once approved for one A2UI version it reads as any device approval does today. The literal alone never produces the
   word "Approved" (A6-D2). The `restore` record adds where it came from ("Restored from a copy"), and is never what
   makes the sentence truthful: if that record were lost, the sentence would still be right.
5. **Every presentation site** in the inventory with a wording risk is changed in the same increment, and a browser
   assertion checks that no text on a restored project's Compositions or Agents pages says "approved" of a version
   with no approval entry.

**Trade-offs accepted.**

- The stored record still contains the word `"approved"`. Nobody reads the stored bytes; every reader is classified in
  4.3; the file does not contain it.
- A-1's wording rule also changes two rare existing cases in a project: a version whose approval could not be recorded
  ("its approval for A2UI x could not be recorded") and a device whose authority database was cleared. Both hold no
  approval the device will honour, and both would read "Finalized · not approved on this device". That is more
  truthful than today's sentence, and it is a visible change (A6-D2).
- A finalized version that asks for a private value can be approved only as a draft with the field masked
  (`approveVersion`); `approveProtocolNow` refuses it on the safety finding. Restored, it stays "Finalized · not
  approved on this device · asks for a private value", and the way forward is a new draft **[I]**.

### 6.B Content identity and portable integrity (Q1, Q2, with P6)

**The current algorithms [C][E 1].**

- `compositionSha256 = hex(sha256(utf8(JSON.stringify(definition))))`, where `definition` is the **parser's output**:
  keys of each declared object in the schema's order (`id, version, status, name, summary, parameters, data, inputs,
  actions, states, scenarios`), defaults filled, free-form records as they were given.
- `interactionSha256` is the same over `{data, inputs, actions}`.
- Computed in `compositionPins` (`instantiate.ts:86-93`). Persisted in check evidence (`approvals`), in approval and
  withdrawal entries, in the server's approval rows and in discovery references. Compared by `samePins`, by the host,
  by `protocolApproval` and by the authority.

**What changes the runtime hash [E 1].** Reference: composition `a4913da8…f30d`, interaction `ba5170a1…f295`.

| Change to the file | Composition hash | Interaction hash |
|---|---|---|
| Whitespace | Same | Same |
| Top-level keys reordered | Same | Same |
| Keys reordered inside a strict object (a state, a scenario) | Same | Same |
| A defaulted field omitted (`inputs`, `actions`) | Same | Same |
| Keys reordered inside a parameter spec, a state's template or a scenario's data | **Changes** | Same |
| Keys reordered inside a data spec | **Changes** | **Changes** |
| An array reordered | **Changes** | Changes if it is `data`, `inputs` or `actions` |
| `status` draft against approved | **Changes** | Same |
| A field added, removed or changed | **Changes** | Changes if it is in `data`, `inputs` or `actions` |
| `status` removed, then put back and parsed | **Same** | Same |
| An unknown key, an unknown status literal, a missing `status` | Refused by the parser | |

And, by inference from the same mechanism **[I]**: a new defaulted field in the schema, or a reordered schema, changes
the hash of every unchanged definition. The project already treats that as a governed event: the runtime version's
rule is to rise "with any change to what an instance is accepted as", and F2 moved identities only through an
authorized transition with the authority's pin named in the authorization **[C·d]**.

**The options.**

| | **B-1 · The existing runtime form, named for format 0.1** | **B-2 · A separate portable integrity hash** | **B-3 · A coordinated identity migration** |
|---|---|---|---|
| What is hashed | The parser's output, `status` included: `sha256:loader-json/1` | The definition's JSON value exactly as it is in the file: `JSON.stringify(JSON.parse(text))` of that value, no replacer, no indent. Named `sha256:json-stringify/1` | A canonical form everywhere |
| Exported hash and the receiving device's runtime identity | **Identical**, when the two builds' parsers agree | **Deliberately different.** The file's hash is never an identity. The receiving device computes its own `compositionSha256` after loading | Identical, after every identity has moved |
| Whitespace | Insensitive | Insensitive | Insensitive |
| Top-level keys reordered | Insensitive | **Sensitive** | Insensitive |
| Nested free-form keys reordered | Sensitive | Sensitive | Insensitive |
| Arrays reordered | Sensitive | Sensitive | Sensitive |
| Fields added or removed | Sensitive | Sensitive | Sensitive |
| Schema defaults change between builds | **A false mismatch** for every definition the default touches: an honest file reads as altered | No effect | No effect on the form; the identity still moves |
| Draft or finalized representation | In the hash (`status`): the hash of a finalized version states `"approved"` | Not in the hash: the travelling definition has no `status` | Depends on the form chosen |
| Design-system releases differ | No effect: the contract is not hashed **[E 5]** B | No effect | No effect |
| Loader or runtime versions differ | Exposed to any parser-output change | Not exposed | Not exposed |
| Existing approvals | Untouched | Untouched | **All invalidated**: every pin, approval, withdrawal, golden and server row. A toolchain transition and an owner's authorization |
| Risk of being taken for approval | Higher: the file's hash equals the identity that approval entries are bound to | Lower: it equals nothing on any device | — |

**Recommendation: B-2.** The portable hash answers one question: *is this definition the bytes the saver wrote?* It
should not be able to fail because two honest builds parse differently, and it should not be the same string that
approvals name. B-1's failure mode is the worst kind for a restore: every composition in an old saved copy refused as
"does not match its own hash" after a loader change. B-3 is not necessary for anything A6 needs, and the instruction
not to introduce canonical hashing across Composer stands.

**What B-2 is, exactly.**

- `hashForm: "sha256:json-stringify/1"` at the section level. Per version: `contentHash`, 64 lowercase hex.
- The saver writes each definition as its parser holds it, minus `status`, and hashes that value.
- The restorer hashes the value it read from the file, before any parsing by the composition loader. A mismatch
  refuses that composition by name. An unknown `hashForm` is an unsupported future structure: the section is refused
  and the rest of the file is restored.
- Limits, stated in the format: the form is ECMAScript's `JSON.stringify`, so a number is hashed as JavaScript writes
  it, and duplicate keys resolve as `JSON.parse` resolves them. A tool that re-serializes the file with sorted keys
  changes the hash, and also the definition's runtime identity on the receiving device; it is reported as a mismatch,
  which is true. A stricter interchange form (RFC 8785, for instance) is DSPack portability's decision (C4), and the
  named form leaves room for it.

**Integrity, authenticity, approval, eligibility.**

| | Established by a matching hash? | Established by |
|---|---|---|
| **Integrity**: the definition is as the saver wrote it | Yes, against accident. Anyone who edits the file can recompute the hash | `contentHash` |
| **Authenticity**: who wrote it | **No.** Nothing in the file is signed | Nothing in A6. Out of scope |
| **Approval**: a person approved it | **No.** Not even when the hash equals an approved definition's on this device | A person, here, through `approveProtocolNow` |
| **Eligibility**: agents may be offered it | **No** | The gate, evaluated here, when asked |

The report's words follow this: "Arrived as saved" for a match; never "verified", "trusted" or "authentic".

### 6.C Stored-record compatibility (Q3)

**Reproduced behaviour [E 2][E 4].**

| Situation | What happens |
|---|---|
| A newer build reads an existing record | Unchanged shapes read as `ok` |
| An older build reads a version-1 record with a field it does not know | `malformed`; the value in use is the empty default |
| …and the older build then writes that kind | The original is copied once to `<key>.preserved` and the live record is overwritten: the new field is gone. A second such original is overwritten with **no** copy (the preserved slot is taken) |
| An older build reads a record under another envelope version | `incompatible`; never overwritten; no preserved copy needed; that kind "is kept for this session only" in the older build |
| An older build meets a record **kind** it does not know, under a project's scope | It never reads or writes it. The bytes are identical after the older build writes its own kinds. Delete removes it with the project (`projectKeys`) |
| An older build meets a registry entry with an unknown field inside `source` | The entry is valid; the field survives rename and touch; Duplicate copies `source` with it |
| An older build meets a registry entry with an unknown `source.kind` | **The entry is dropped from the registry on the next write** |
| Any released experimental build opens an imported project's Compositions | `projectContext` answers `"source"`: the workspace does not open, so no composition record of that project is read or written by that build |
| Two tabs on different builds | Each behaves as its own row above. The older tab cannot reach a restored project's compositions; it can rename, duplicate, export (without compositions, W8) and delete the project |
| A draft this build's rules refuse | Left out at load, then **dropped by the next draft write, with no copy** (W1) |
| A finalized version this build's rules refuse | Left out at load, and **kept** in storage through a later approval |
| Storage quota exceeded on a workspace record | `writeRecord` returns `{ok: false}`; the caller says "kept for this session only" |
| Storage quota exceeded on the registry | Swallowed: `createProject` still returns a project (W2) |

**The record kinds A6 needs, and the choice for each.**

| State | Keep the existing envelope unchanged | A separate record kind | A versioned envelope and migration | Recommendation |
|---|---|---|---|---|
| **Finalized composition state** | `versions.approved`, exactly as today. Nothing new to read; every existing reader counts and deletes it | A `finalized` kind: every reader of `versions` must also read it, and approval would have to move a definition between two records | `versions` at version 2: every existing project's record must be migrated; an older build can no longer save approvals for any project | **Existing envelope, unchanged** |
| **Draft** | `drafts`, as today | — | — | **Existing, unchanged** |
| **Composition binding** | A field on an existing workspace record: Q3's loss | A `binding` workspace kind: `projectContext` must read storage; the binding is not atomic with listing | — | **An additive field on the registry entry**: `source.compositions.reference`. Tolerated by every older build, atomic with listing, and read by the one function that already decides composability (A6-D5) |
| **Restore report** | Cannot: no existing record is the right shape | A `restore` kind under the project's scope | — | **A new kind, version 1** |
| **Conversion provenance** | `conversions`, as today, with `project` rewritten | — | — | **Existing, unchanged** |
| **Promotion provenance** | `promotions`, as today | — | — | **Existing, unchanged** |
| **Unresolved promotion gates** | Not stored today; re-derived | A stored report would be a second opinion that could disagree with the gate | — | **Not stored** (6.F) |
| **Compatibility information** (base digests, what could not be opened) | — | Inside the `restore` kind | — | **Inside `restore`** |

**The strategy that protects authored work.**

1. **No existing record changes shape or envelope.** A6 therefore introduces no new instance of Q3.
2. **Standing rule for A6's own records:** the `restore` record is strict at version 1, and any later change to its
   shape raises its envelope version. An older build then reads it as `incompatible` and never overwrites it.
3. **Never a new `source.kind`.** The restored project stays `"imported"`, which is also what the owner requires.
4. **Fix W1 before a restorer exists** (A6-D7). Draft writers build the record from what is stored, not from what
   loaded, so a draft this build cannot open stays in storage until a build that can open it, or the designer,
   decides. Without this, "kept, never dropped" is false for drafts.
5. **The saver reads the stored records, not the loaded library**, so a definition this build cannot open still
   travels. If `drafts` or `versions` reads as malformed, incompatible or unavailable, Save a copy… stops and says
   which record it could not read; it never writes a file that silently lacks compositions.
6. **A `.preserved` copy is not relied on anywhere.** It is single-slot (W4) and nothing reads it back.

**Inherited, and introduced.**

| Risk | Inherited or introduced | After A6 |
|---|---|---|
| Q3's overwrite of a record with an unknown field | Inherited | Unchanged; A6 adds no field |
| W1 draft loss | Inherited; A6 would make it common across a release difference | Fixed first (A6-D7) |
| W2 registry write swallowed | Inherited | Not used by restore; the import path can adopt the same honest write (A6-D14) |
| W8 an older build exports a restored project without its compositions | Introduced for restored projects (inherited for reference projects) | Residual. Cannot be changed in a released build; the Save dialog says it |
| A restored project duplicated | Introduced | The duplicate is bound and has no compositions, exactly like a duplicate of a reference project today. PORTABILITY P3 stays deferred |
| An older build deletes a restored project | Introduced | Correct: every record under the project's scope is removed |

### 6.D Project file format and explicit composition binding (Q4)

**Format 0.1 is kept.** No material incompatibility was found: the released reader accepts the additive section and
says A6a's sentence for it; a 0.2 file is refused by every released build **[E 2]** H.

**The adopted shape's ambiguity.** PORTABILITY.md writes each item as one `definition` and one `contentHash` beside
`finalized: number[]`. One definition cannot carry several finalized version numbers, and P1 says every version
travels. Two readings are consistent with the released reader, which only counts `items`:

| | **R1 · One item per composition, its versions inside** | **R2 · One item per version** |
|---|---|---|
| `finalized: number[]` | Kept as adopted, once per composition | Becomes a boolean per item, or is repeated |
| Composition-level facts (promotion, conversion, the one-draft rule) | Stated once | Repeated, and can disagree between items |
| Refusing one composition | One item | A scan across items |
| Released A6a reader | "present" **[E 2]** H | "present" **[E 2]** H |

**Recommendation: R1** (A6-D8). The complete proposed shape is in section 8.1.

**The binding.** The file's section names `reference: "astryx" | "shadcn"` and the saving build's `baseSha256`. On
restore the project is created as `source: { kind: "imported", compositions: { reference } }` with the file's
vocabulary kept inline, exactly as any imported project. The binding names only a packaged reference this build has;
any other value restores the project with no binding.

| Destination | Effect of the binding |
|---|---|
| **Build** | **None.** Build draws with the project's own imported vocabulary, as for any imported project. Interface blocks stay unavailable: they require `source.kind === "reference"` **[C]** `blocks/eligibility.ts:64`, `blocks-runtime.ts:136`. Kept screens that were made with a block keep whatever provenance the bundled sidecars vouch for |
| **Compositions** | **Opens**, in the project's own scope, under **this build's packaged contract** for the named reference: the same binding a reference project uses. A composition is validated, checked and drawn by that contract, never by the vocabulary in the file |
| **Design system** | Shows the project's imported vocabulary, as today. Its "in use" lists read the project's compositions through the same context **[C]** `destination.tsx:154-165`. Export catalog is unchanged |
| **Agents** | The project's A5 page opens through the same context. Every restored version reads "Not yet: not approved on this device" until approved here, as PROJECT-AGENTS.md section 4 already expects |

The one place the two can differ is a release difference: Build and Design system show the vocabulary that travelled;
Compositions checks with this build's. The restore report says so in one sentence (6.E).

**No arbitrary design system is supported.** The binding is a claim that the project's compositions belong to one of
the two packaged references. Before it is honoured, the file's vocabulary must name the same design system: the
contract's `name`, `dspack` and `version` must equal the packaged reference's. If they do not, the section is refused
and the project is restored unbound. This is a comparison of names, not a proof: it stops compositions being bound
by mistake to a vocabulary of another design system. It does not need to be more, because a composition is validated,
checked and drawn by this build's packaged contract and never by the vocabulary in the file (`library.tsx:3832` says
so to the designer today: "checked and drawn with … as packaged").

**Validation boundaries and failure granularity** (A6-D9).

| Finding | Granularity | Outcome |
|---|---|---|
| Not JSON; not `composerProjectExport` 0.1; vocabulary or flows unreadable | **File** | Refused whole, as today. Nothing is created |
| `compositions` absent | — | A plain import, as today. No binding |
| `compositions.items` empty, section otherwise valid | — | The project is bound; no composition arrives (A6-D10) |
| Section not an object; `items` not an array; unknown `reference`; unknown `hashForm`; malformed `baseSha256` or `previousBases`; an unknown section-level key | **Section** | Screens and journeys are restored as an unbound imported project. The report says the compositions were not restored, and why. A6a's sentence is the fallback wording |
| The vocabulary does not name the bound reference's design system | **Section** | As above |
| An item with an unknown key, a missing field or a wrong type | **Composition** | Refused by name (by position when it has no readable id) |
| Two items with one composition id | **Composition** | Every item with that id is refused by name: neither can be preferred |
| Two versions with one number; two drafts; a draft not numbered above every finalized version; a `finalized` number with no version; `status` present in a travelling definition | **Composition** | Refused by name |
| `contentHash` does not match | **Composition** | Refused by name, in the plans' words: "does not match its own hash" |
| A definition this build's schema cannot parse (an unknown key, a field of a later schema) | **Composition** | Refused by name: "made with a newer Composer" |
| A definition that parses but this build's contract refuses at load (an intent or component it does not have) | **Version** | **Kept** in storage and reported as "kept; cannot be opened in this build". Never dropped, never shown as usable |
| A definition that loads but fails this build's checks | **Version** | **Kept and openable.** "Finalized · not approved on this device"; its checks say what fails; it cannot be approved here until a new draft passes |
| A conversion or promotion entry that is malformed | **Entry** | That entry is dropped and named. For a promotion entry, its composition's **draft is refused** with it (W5); its finalized versions arrive |
| Refusals leave nothing to restore | — | The project is still restored with its screens and journeys, bound, and the report lists every refusal |

This reconciles the three plans as follows, and each line is the owner's to confirm: *malformed* means "cannot be
represented by this build" and is refused by name; *does not validate in the receiving build* means "is a definition,
but this build's design system disagrees" and is kept; *duplicate identities* refuse the compositions involved, not
the file.

### 6.E Design-system release differences

**The mechanism today [C][E 5].** A reference's base digest is `sha256(JSON.stringify(contract))` of the packaged
contract. Each bundled sidecar carries it. A project's compositions are bound to this build's packaged contract, and
no stored composition record carries a digest.

**The real difference F2 introduced** (commit `92eac91`, 12 December 2026), recomputed from both trees:

| | Before | This build |
|---|---|---|
| shadcn/ui base digest | `992b51b8215792bb71cad38af691bc07a01cacd7a4049e256cd20f11fea01e63` | `17f6d6d6d74255afab1943a43c93601d2656bcd65688ccaf4d3a1a3c96ff96e7` |
| Profile digest | `ebe6b40f…7573` | `1a3c89ab…5eea` |
| Reference `{name, dspack, version}` | `shadcn/ui`, `0.4`, `3.2.0` | The same |
| What changed | — | `alert-dialog` gains `actionVariant`; two examples state it; one description reworded |
| Record | | [release/f2-digests.txt](a6-architecture-evidence/release/f2-digests.txt) |
| Astryx base digest | `4c6ce46d…1889` | The same |

**One definition under each release [E 5].**

| Definition | Loads before F2 | Checks before F2 | Loads here | Checks here |
|---|---|---|---|---|
| Made before F2 (no `actionVariant`) | Yes | Pass | Yes | Pass |
| Made after F2 (`actionVariant: "destructive"`) | **Yes** | **Refused**: "prop 'actionVariant' is not declared on component 'alert-dialog'" | Yes | Pass |

So the real difference never makes content unloadable. Older content passes here. Newer content restored into an
older build loads, is immutable, and **fails that build's checks**: it cannot be approved there until a new draft
removes what that release lacks. That is the path to design for, and it needs no refusal.

**The restoration path.**

1. The file states `baseSha256` (the saving build's digest for the reference) and `previousBases` (earlier ones).
2. The receiving build compares `baseSha256` with its own. They are recorded side by side in the `restore` record:
   `base: { file, here, previous }`. Neither replaces the other.
3. Every restored version is written as it arrived. Nothing is rewritten to fit this release.
4. The first load checks every version under this build's contract, profile and toolchain, and writes this build's
   own evidence. No evidence came from the file, so nothing can imply the exporting device's checks still hold.
5. Approval needs a passing check here and a person, for every version, whether or not the releases differ.
6. Every restored version is marked, in the plans' words, "Made with a different release of shadcn/ui; run the
   checks here", and the report says once: "This copy was saved with a different release of shadcn/ui. Compositions
   are checked here with this build's." The workspace runs each version's checks when the project's Compositions
   opens, so the checks shown beside the mark are always this build's."

**Resaving and a third build.** The saver writes its own build's digest as `baseSha256` and carries the history
forward: `previousBases` is the `restore` record's `previous` list, then its `file` digest when it differs from this
build's, oldest first, without repeats, at most eight. A project saved by build A, restored and resaved by B, and
restored by C arrives with `baseSha256: B` and `previousBases: [A]`; C records `{file: B, here: C, previous: [A]}`.
The original context is never overwritten. If the `restore` record cannot be read when resaving, the Save dialog says
that the copy's earlier releases are not recorded in the file; it does not write a guess.

**What is not claimed.** The history is per project, not per version: no stored record says which release a version
was finalized under, and the saver may not read check evidence to find out (6.H). The file therefore never says "this
version was made with release X".

**Where content is refused, not kept.** Only where it cannot be represented: a definition this build's schema cannot
parse (6.D). A digest difference alone never refuses anything.

**A wording problem (X7).** F2 changed the digest at an unchanged `3.2.0`. "A different release" is the plans' word
and is the clearest one for a designer; technically the difference is in Composer's packaged copy of the design
system, not in shadcn/ui's version number. The words are the owner's (A6-D11).

### 6.F Provenance and closed promotion gates (Q5)

**The records as they are [C].**

- **A1**: `x-source` on a contract example. It travels inside the vocabulary today and needs nothing.
- **A3**: `conversions`, one entry per composition made from a kept screen:
  `{composition, screen: {id, name}, project, at, surface: {form: "sha256:loader-json/1", sha256}, source?}`.
  **No report is stored.** The conversion report is re-derived from the draft and the governor; the screen's standing
  compares the kept screen's current digest with the entry's.
- **Promotion**: `promotions`, `{composition, block, version, reference, source?: {surface, expansionDigest}}`. The
  report is re-derived from the build's packaged block and is never stored.

**The conversion report: three options.**

| | Carry the record with no report | Carry a re-derived report as historical metadata | Re-derive on the receiving device |
|---|---|---|---|
| Invents history | No | **Yes, in effect**: a report derived at save time under the saving build's rules is not the report the designer saw at conversion | No |
| Needs new stored state | No | Yes | No |
| Truthful on a release difference | Yes | A second opinion that can disagree with the receiving build's | Yes: it is this build's opinion, labelled as such |
| Code | None | A new field, a validator, wording for "an opinion from the file" | **Exists already** |

**Recommendation: carry the record with no report, and let the existing code re-derive it** (the first and third
options together; A6-D12). The kept screen travels in the vocabulary with its example id, so `screen.id` still
resolves and the screen's standing works unchanged.

**Rewriting `project`.** Each entry is validated on its own in memory, then written with `project` set to the new
project's id. An entry that fails is left out and named in the report; the others are unaffected. Because the write
is one record with every `project` already rewritten, the `foreign` guard (W6) cannot fire. The saver does not need to
write the old project id at all, and the recommended file shape omits it.

**Block promotions.**

| Rule | How it holds |
|---|---|
| An unresolved report from the file may keep a gate closed | Recommended: **no report travels.** The gate is this build's re-derivation, every time. A travelling report could only add a second way to be closed, and a reader that trusted it for anything else would be a new risk |
| A missing or empty report cannot open a gate | Nothing in the file can open a gate: the gate reads only the promotion entry and this build's block |
| A gate opens only through the existing local process | Unchanged: `promotionBlockers` is empty only when every block action is declared and no id is computed from data |
| A promoted draft whose report cannot be re-derived stays closed, with an explanation | Unchanged: "The block it was promoted from (… v…) is not available, so its actions cannot be checked." |
| A promoted draft never arrives without its promotion entry | **New, and required by W5.** The promotion record is written before the draft and read back; if a composition's promotion entry is malformed, its draft is refused by name |

PORTABILITY.md's `unresolved?: PromotionReport` field is therefore recommended to be omitted for Pilot A. PORTABILITY
P5 stays deferred, and nothing here verifies provenance: a promotion entry is a statement in a file that keeps a gate
*applicable*; it is never evidence that a gate is satisfied.

**Q5: the default reader drops block provenance.** A file opened in a default build loses its `blockProvenance`
section with no notice. For Pilot A:

| | A small disclosure now | Stay separately deferred |
|---|---|---|
| What is lost | Non-authorizing provenance ("made with a block") of kept screens. The screens and journeys are kept | The same |
| Who meets it | Someone who opens a pilot copy in the public build. Any A6 copy with compositions already raises A6a's notice there | The same |
| Cost | A second change to the default artifact and its own review cycle, for a section only the experimental build writes | None |

**Recommendation: stay separately deferred** (A6-D13), with A6's Save dialog saying that older versions and the public
build keep screens and journeys only. Neither option is implemented here.

### 6.G Restore consistency and failure recovery

**Today's write sequence [C]** (`state.tsx:750-800`).

```
parse ─▶ createProject (REGISTRY written first; a failed write is swallowed)
      ─▶ saveVocab        (failure: rmStoredProject, error returned)
      ─▶ saveFlows        (failure: rmStoredProject, error returned)
      ─▶ block provenance (dynamic import; NOT awaited; failure discarded)
      ─▶ openProject, notice
```

A project is listed before any of its content exists, and the last step can fail unseen. Adding five composition
records to this sequence would multiply both problems.

**Can the registry be the final commit point?** Yes. Listing is one `setItem` of one key, which either happens or does
not. Everything else is keyed by a project id that nothing can reach until it is listed. So: write everything under a
fresh id first, list last. Two things are missing today and are small: a registry write that reports failure, and a
way to find an interrupted run's leftovers without guessing.

**localStorage and IndexedDB, separately.**

| | localStorage | IndexedDB |
|---|---|---|
| What a restore writes | Vocabulary, flows, block provenance, `promotions`, `versions`, `drafts`, `conversions`, `restore`, the journal, the registry | **Nothing** |
| Why | Every project record lives there today | The only IndexedDB data is the device authority. A restore must not create approval state, and the workspace creates an empty authority record itself when the project's Compositions first opens |
| Transactions | None: each key is atomic, a group is not. Hence staging and a single commit key | Would give a real transaction, at the cost of moving project storage: a migration, and out of scope |
| A stale database under the new id | — | Not possible: the id is a fresh UUID. Rollback still asks for the database's deletion, as Delete does |

**The staged write.**

```
0  VALIDATE   Parse and validate the whole file in memory. Decide every refusal. Build the write plan
              and the report. No storage is touched. A file-level refusal ends here: nothing was written.
1  JOURNAL    Mint a new project id. Write composer.experimental.restore.<id> = { startedAt }.
              If this write fails: stop. Nothing else was written.
2  PAYLOAD    Write, in this order, each write checked:
                a  vocabulary                      (largest; fails first if space is short)
                b  flows
                c  block provenance                (awaited; its result checked)
                d  promotions                      (before any draft: W5)
                e  versions   (finalized)
                f  drafts
                g  conversions                     (project already rewritten)
                h  restore    (the report)
3  READ BACK  Read every record written. Each must read as ok and hold what the plan wrote.
4  COMMIT     Write the registry with the new entry, through a write that reports failure.
              Read the registry back: the entry must be listed.
5  CLEAR      Remove the journal. Open the project. Show the report.
```

**Failure at each stage.**

| Stage | Failure | Rollback | What the designer sees | Retry |
|---|---|---|---|---|
| 0 | The file is refused | Nothing to undo | The existing whole-file refusal, in the file chooser's place | Choose another file |
| 1 | The journal cannot be written (storage full or unavailable) | Nothing to undo | "Nothing was restored: this browser's storage is full or unavailable. No project was added." | After freeing space |
| 2a–2h | A write fails | Remove every key of the new id (the same removal Delete uses), then the journal | "Nothing was restored: storage ran out while saving *the journeys*. No project was added. Remove a project you no longer need, then choose the file again." The stage is named | A retry mints another id; nothing from the failed run is reused |
| 3 | A record does not read back | As 2 | "Nothing was restored: this browser did not keep what was written." | As 2 |
| 4 | The registry write fails or the entry is not listed | As 2 | As 2, naming the project list | As 2 |
| 5 | The journal cannot be removed | None needed: the project is committed | The project opens; the report shows | The next start sees a journal whose id is listed and removes only the journal |
| Any | The tab is closed or crashes | By the next start (below) | Nothing is listed. No report exists to claim otherwise | Choose the file again |
| Rollback itself fails | Storage became unavailable | The journal remains; the next start finishes it | "Nothing was restored. Some unused data may remain in this browser until Composer next opens." | — |

**Interrupted runs.** On opening Projects, each journal key is examined. If its id is listed, the journal is removed.
If its id is not listed, the registry read was `ok`, and the journal is older than a few minutes, every key of that
id is removed and then the journal. Cleanup acts only on an id a journal names. It never infers leftovers from the
registry's absence of an entry, so an unreadable registry removes nothing. The age threshold keeps one tab from
cleaning another tab's restore in flight; stage 3's read-back catches the case where it happened anyway **[I]**.

**Why the requirements hold.**

| Requirement | By construction |
|---|---|
| Every restore creates a new identity | The id is minted in stage 1, every time |
| Nothing existing is overwritten | Every key written contains the new id; the registry write adds one entry. The Sample's unscoped keys are never addressed |
| No listed project whose report claims what did not arrive | The report is a payload record, read back before listing; the project is listed only after everything else exists |
| Refusals are distinguishable from storage failures | Refusals are decided in stage 0 and appear in a *successful* restore's report. A storage failure means no project and no report |
| A defined recovery for interruption | The journal |
| A retry cannot merge copies or revive authority | A new id per attempt; no IndexedDB write; the failed attempt's keys are removed by id |
| A successful report reflects committed content | Stage 3 |

**The swallowed block-provenance write is not copied.** Stage 2c awaits the provenance store's write and checks it;
the existing `void … .catch(() => undefined)` pattern is replaced for the restore path only.

**No server persistence or sync is introduced.**

### 6.H Privacy, approval and authority isolation

**The export boundary is an allow-list.** The saver opens exactly these, and no general enumeration of a project's
keys:

| Read | What for |
|---|---|
| The registry entry (name, description, `source`) | The file's name; the binding's reference |
| Vocabulary, examples delta, flows, block provenance | As today's export |
| `versions` (`approved` only), `drafts` | The definitions |
| `promotions`, `conversions` | Provenance |
| `restore` (`base` only) | `previousBases` |

**Never opened**, by construction and by test:

| Never read | Where it lives |
|---|---|
| Device approval and withdrawal | The per-context authority database (IndexedDB); the legacy `authorization` record |
| Check evidence | `approvals` |
| Authority and publication records, audience, connection state | The server; `connected/`; session state |
| Runtime sessions, events, typed values | Memory; `sessionStorage` |
| Commitments | `commitment.<key>` records |
| Credentials and key material | Not in project storage; never addressed |
| Device preferences | `library`, `view`, `appearance`, `onboarding`, `buildIntro`, `context`, `journeyPlace` |
| `versions.retired` | Device state about packaged versions, not content |

**Authored example data against collected values.** A definition's scenarios (`scenarios[].data`) and data specs are
the designer's authored examples: they are content and they travel (A4). Values a person typed into a running
preview, a session's events and a commitment are runtime state: they live outside the definition and are never read.
The boundary is *where a value is stored*, not what it is called.

**How the structural test identifies prohibited records.** By record and path, never by field name:

1. **The reader's surface.** The saver takes a store wrapper that records every key it reads. The test asserts the
   set is a subset of the allow-list for a project that also has approvals, evidence, a withdrawal, commitments and
   preferences. A forbidden key read fails the test whatever the output looks like.
2. **The file's shape.** A strict schema of the section: every key at the section, item and version level is known.
   Inside `definition`, the definition's own strict schema governs. A designer's data field named `status`,
   `approval` or `value` is inside a free-form record of a definition and is legitimate; a key named `approvals` at
   the item level is not in the schema and fails.
3. **Sentinels.** The fixture plants unique marker strings in every forbidden record (an approval entry's
   `approvedAt`, an evidence pin, a commitment, a typed value). The test asserts none appears anywhere in the file's
   text. This catches a leak through any path the first two miss.
4. **A negative control** for each: a deliberately leaking saver must fail.

**Restoring never imports approval.**

| Even if | Why nothing transfers | Evidence |
|---|---|---|
| The file's definition carries an approved status | A travelling definition with `status` is refused (6.D). The restorer writes the literal itself, from `finalized`, and the literal grants nothing | **[E 3]** A |
| Its content hash matches an approved definition here | The portable hash is not an identity. Even the runtime hash matching does not help: approval entries are read only from the new project's own authority database, which is empty | **[E 3]** C |
| Its id and version match an existing project's or the Sample's | Records are scoped by the new project's id; the Sample's are unscoped and never addressed. The twin of the Sample's `hotel-results@1`, byte for byte and hash for hash, is ineligible in a project | **[E 3]** C |
| The file contains approval-like fields | Unknown keys refuse the item or the section. No reader of the file has a path that writes an authority record | **[I]** |
| It contains copied authority or check records | The same; and restore writes nothing to IndexedDB and nothing to `approvals` | **[I]** |
| It was saved from this same browser | A restore is always a new project, with a new scope and a new, empty authority database. The original project's approvals stay with the original | **[I]** |

**What the probe also shows, as a caution.** An approval entry names no project: the Sample's twin evaluated against
*another* context's authority record that approved that hash is eligible **[E 3]** C. Isolation therefore rests on
three things together, each of which A6 must keep and test: the per-project authority database, the scoped store, and
origin `"device"`. Authoritative discovery (A5) reads the open project's own context and goes through the same gate,
so a restored version appears as "Not yet: not approved on this device" until approved here.

**A consequence to accept (X5).** Because withdrawal is never read, a version whose approval was withdrawn on the
saving device travels as finalized content like any other, and arrives unapproved. The reason it was withdrawn does
not travel. The alternative is reading withdrawal state, which P1 excludes.

## 7. Recommended architecture

### 7.1 In one picture

```
 SAVING DEVICE                                THE FILE (composerProjectExport 0.1)          RECEIVING DEVICE
 ────────────────────────────────             ─────────────────────────────────────         ────────────────────────────────────────
 registry entry ───────────────┐              name, description, exportedAt                  0 validate in memory, decide refusals
 vocabulary, flows, block prov ┼─ as today ─▶ contract, profile, previewRegistry             1 journal(new id)
                               │              flows, blockProvenance                         2 write payload under the new id:
 versions.approved ─┐          │              compositions:                                      vocabulary, flows, block provenance
 drafts ────────────┼ definitions             reference, baseSha256, previousBases            promotions ▶ versions ▶ drafts
                    │ minus `status`  ──────▶   hashForm                                         conversions (project rewritten)
 promotions ────────┤ + contentHash             items[]: composition, versions[],               restore (the report, the digests)
 conversions ───────┘ + finalized[]                      finalized[], promotedFrom?,          3 read back
                                                         convertedFrom?                        4 list the project:
 NEVER OPENED: approvals (evidence),                                                             source: { kind: "imported",
 authority database, authorization,           contains no status, no approval, no                         compositions: { reference } }
 commitments, sessions, preferences           evidence, no authority, no project id            5 clear the journal; show the report

                                                                                              then, as for any project:
                                                                                              load ▶ checks under THIS build ▶
                                                                                              "Finalized · not approved on this device"
                                                                                              ▶ a person approves here ▶ eligible
```

### 7.2 The rules, stated once

1. **A definition is never changed by travelling.** The saver removes `status` and the restorer puts the legacy
   literal back from `finalized`; the loader's output on the receiving device is what it was on the saving device
   when the two builds' loaders agree.
2. **Finality travels; approval does not exist in the file.** `finalized` says which versions' content is final.
3. **The file's hash is integrity only**, in a named form, and is never compared with a runtime identity.
4. **A restore is always a new project**, listed last, removed whole on any storage failure.
5. **Checks and approval are the receiving device's**, under the receiving build's design system, for every version.
6. **Words come from the authority record.** No sentence says "approved" because of a literal.
7. **Origin is `"device"`** for everything restored, and the origin type has two values.
8. **A gate is only ever this build's own re-derivation.** The file can make a gate applicable; it cannot satisfy one.
9. **What this build cannot open is kept and named**; what it cannot represent is refused by name.
10. **The saver opens an allow-list of records.**

### 7.3 What is deliberately not built

A general portability framework; a canonical hash; a migration; a second representation of a definition; a stored
promotion or conversion report; a provenance verifier (PORTABILITY P5); Duplicate with compositions (PORTABILITY P3);
blocks in a restored project's Build; format 0.2; anything on the server.

## 8. Proposed file and stored-record shapes

Proposals only. Nothing here is implemented or accepted.

### 8.1 The file: the additive `compositions` section on format 0.1

```ts
interface ProjectExport {            // unchanged: composerProjectExport "0.1"
  // …name, description, exportedAt, contract, profile, previewRegistry, flows?, blockProvenance?
  compositions?: CompositionsSection;
}

interface CompositionsSection {
  /** The packaged design system the compositions are bound to. */
  reference: "astryx" | "shadcn";
  /** The SAVING build's base digest for that reference (64 hex). */
  baseSha256: string;
  /** Earlier base digests this project's compositions travelled through, oldest first. At most 8. Absent on a first save. */
  previousBases?: string[];
  /** The form of every contentHash below. */
  hashForm: "sha256:json-stringify/1";
  /** Every composition. All portable composition content is inside this array (Q4). */
  items: CompositionItem[];
}

interface CompositionItem {
  /** The composition's id. Equals every definition's id below. */
  composition: string;
  /** Every version, ascending. At most one is not finalized, and it is the highest. */
  versions: Array<{
    /** The definition as its parser holds it, WITHOUT `status`. */
    definition: Omit<CompositionDefinition, "status">;
    /** sha256 of JSON.stringify(definition) as it is in this file. Integrity only. */
    contentHash: string;
  }>;
  /** The version numbers whose content is final. Says nothing about approval. */
  finalized: number[];
  /** Block promotion provenance, as stored. Makes the promotion gate applicable; never satisfies it. */
  promotedFrom?: { block: string; version: number; reference: string; source?: { surface: string; expansionDigest: string } };
  /** A3 conversion provenance, as stored, without the project id. No report. */
  convertedFrom?: { screen: { id: string; name: string }; at: string; surface: { form: "sha256:loader-json/1"; sha256: string }; source?: ExampleSource };
}
```

Notes on the shape:

- **What is not in it:** `status`; any approval, withdrawal or evidence; any pin or runtime hash; a toolchain or
  runtime version; the saving project's id; a device or person; a promotion or conversion report; `versions.retired`.
- **`reference` is the adopted string** (X6). The design system's `{name, dspack, version}` is already in the file's
  contract, and the restorer compares the two.
- **Section-level keys are metadata.** The released A6a reader answers "empty" for `items: []` whatever else the
  section holds and "present" for one or more items **[E 2]** H, so nothing a designer authored is outside `items`.
- **An example**, abridged:

```json
"compositions": {
  "reference": "shadcn",
  "baseSha256": "17f6d6d6d74255afab1943a43c93601d2656bcd65688ccaf4d3a1a3c96ff96e7",
  "previousBases": ["992b51b8215792bb71cad38af691bc07a01cacd7a4049e256cd20f11fea01e63"],
  "hashForm": "sha256:json-stringify/1",
  "items": [
    {
      "composition": "delete-account",
      "versions": [
        { "definition": { "id": "delete-account", "version": 1, "name": "Delete account", "…": "…" }, "contentHash": "…64 hex…" },
        { "definition": { "id": "delete-account", "version": 2, "name": "Delete account", "…": "…" }, "contentHash": "…64 hex…" }
      ],
      "finalized": [1],
      "convertedFrom": { "screen": { "id": "danger-zone", "name": "Danger zone" }, "at": "2026-12-14T10:02:11.000Z", "surface": { "form": "sha256:loader-json/1", "sha256": "…" } }
    }
  ]
}
```

### 8.2 Stored records on the receiving device

| Record | Shape | New? |
|---|---|---|
| Registry entry, `composer.projects.v1` | `{ id, name, description, source: { kind: "imported", compositions?: { reference: "astryx" \| "shadcn" } }, createdAt, updatedAt, lastOpenedAt }` | One additive optional field inside `source` |
| `…project.<id>.versions` (v1) | `{ approved: CompositionDefinition[] /* each status "approved" */, retired: [] }` | Unchanged |
| `…project.<id>.drafts` (v1) | `{ drafts: CompositionDefinition[] /* status "draft" */ }` | Unchanged |
| `…project.<id>.promotions` (v1) | `{ promoted: Promotion[] }` | Unchanged |
| `…project.<id>.conversions` (v1) | `{ converted: Conversion[] /* project = the new id */ }` | Unchanged |
| `…project.<id>.restore` (v1) | Below | **New kind** |
| `composer.experimental.restore.<id>` | `{ startedAt: string }` | **New key**, exists only during a restore |
| Vocabulary, flows, block provenance | As any imported project | Unchanged |
| Authority database, `approvals` | **Not written by restore.** Created empty by the workspace; evidence written by the first load's checks | Unchanged |

```ts
/** composer.experimental.workspace/restore, version 1. Strict. Written once, by a restore; never edited. */
interface RestoreRecord {
  restoredAt: string;                                   // ISO 8601
  file: { name: string; exportedAt: string };           // as the file said; display only
  reference: "astryx" | "shadcn" | null;                // null: the section was absent or refused
  base: { file: string; here: string; previous: string[] } | null;
  kept: { screens: number; journeys: number };
  compositions: Array<{
    composition: string;
    name: string;
    versions: Array<{
      version: number;
      finalized: boolean;
      contentHash: string;                              // the file's
      identity: string | null;                          // compositionSha256 computed HERE; null if it cannot be opened
      opens: boolean;                                   // false: kept, cannot be opened in this build
    }>;
  }>;
  refused: Array<{
    scope: "section" | "composition" | "version" | "conversion" | "promotion";
    composition?: string;                               // an id from the file, bounded and escaped on display
    version?: number;
    code: RefusalCode;                                  // a closed list; the words are this build's, never the file's
  }>;
}
```

The record holds counts, ids, hashes and codes. It holds no sentence from the file, so a file cannot put words into
the report.

## 9. Compatibility, migration and rollback strategy

### 9.1 Compatibility matrix

| A file or a project… | In a build before A6a | In A6a (production today) | In an A6 build |
|---|---|---|---|
| An A6 copy with compositions, opened | Imported without compositions, in silence (the reason A6a shipped first; PA-4) | Imported without them; A6a's sentence is said | Restored: a new bound project, with its report |
| An A6 copy with no compositions (`items: []`) | Imported; nothing lost but the binding | Imported; no notice (correctly: nothing authored is lost) | Restored, bound, composable |
| A copy written before A6 | — | Imported | Imported as today: unbound, no report needed |
| A 0.2 file | Refused | Refused | Refused |
| A restored project's registry entry, met by an older build | Listed as an imported project; `source.compositions` kept through rename and touch | The same | — |
| A restored project's Compositions, in an older experimental build | Unavailable ("source"); nothing read or written | The same | Opens |
| A restored project exported by an older build | Screens and journeys only (W8) | The same | With compositions |
| A restored project deleted by an older build | Every record removed, the `restore` record included | The same | The same |
| Existing reference projects and the Sample | — | — | **Untouched.** No record of theirs changes shape; no hash, pin or approval moves |

### 9.2 Migration

**There is none.** No stored record is rewritten, moved, renamed or re-versioned. No definition's hash changes. No
approval, withdrawal, evidence record, golden, lock or baseline moves. The only new stored state belongs to projects
that a restore creates.

### 9.3 Rollback

| Rolled back | Effect on data |
|---|---|
| Increment 3 (persistence and interaction) | Restored projects become ordinary imported projects in the older build: listed, their Compositions unavailable, their composition records untouched and intact. Rolling forward again opens them |
| Increment 2 (the file) | No stored effect: pure functions |
| Increment 1 (foundations) | No stored effect. The wording returns to today's; W1 returns |
| A restore that failed | Its keys are removed by its own id; nothing else is touched |

Rollback never revives an approval, because no approval is ever stored by A6.

## 10. Designer interaction and reporting

Minimal, in the experimental build, consistent with PA-3. The default build's Export and Import keep their words and
behaviour, and A6a's notice stays. Nothing else on either page is redesigned.

### 10.1 Saving

**Entry.** The project chip's "Export…" becomes **"Save a copy…"**. The Projects card menu's "Export" becomes "Save a
copy…" for the same action. Export catalog stays a Design system action.

```
┌─ Save a copy of “Billing settings” ────────────────────────────────────┐
│                                                                        │
│  This copy includes what you have kept:                                │
│    14 screens · 3 journeys                                             │
│    5 compositions (9 finalized versions, 2 drafts)                     │
│                                                                        │
│  Not included                                                          │
│    · Build results you have not kept.                                  │
│    · Approvals and check results. They stay on this device: on         │
│      another device every version arrives not approved.                │
│                                                                        │
│  Older versions of Composer, and the public build, open this copy      │
│  with its screens and journeys only.                                   │
│                                                                        │
│  ▸ Details                                                             │
│                                                                        │
│                                        [ Cancel ]   [ Save a copy ]    │
└────────────────────────────────────────────────────────────────────────┘
```

- **Details** (closed by default): the design system and its base digest; earlier releases when there are any; the
  compositions by name with their version counts.
- When there are unkept results in Build: the "not included" line names how many.
- When a record cannot be read: the dialog says which, saves nothing, and offers no silent alternative.
- Moved, not removed: the two sentences that say the project's export "does not include compositions or
  approvals" (`library.tsx:3099`, `:3832`) are rewritten in the same change that makes their first half false
  (D1.3a's "move before remove"). Their second half stays true and stays said: a saved copy never includes approvals.

### 10.2 Restoring

**Entry.** On Projects, **"Restore a copy…"** beside New project, using the existing file chooser (A6-D16).

**On success.** The new project opens. A confirmation says one sentence and offers the report:

> Restored “Billing settings” as a new project: 14 screens, 3 journeys, 5 compositions. 1 composition was not
> restored. **See what arrived**

**The report** is a dialog over the page, built from the `restore` record:

```
┌─ What arrived · restored 15 December 2026 ─────────────────────────────┐
│  From “Billing settings”, saved 14 December 2026.                      │
│                                                                        │
│  Kept      14 screens · 3 journeys                                     │
│                                                                        │
│  Compositions   4 restored · 1 not restored                            │
│    Delete account        v1 Finalized · v2 Draft                       │
│    Notification settings v1 Finalized                                  │
│    Records table         v1 Draft · made from a block: its actions     │
│                          must be resolved here before it can be        │
│                          finalized                                     │
│    Sign in               v1, v2 Finalized · v2 cannot be opened in     │
│                          this build; it is kept                        │
│                                                                        │
│  Not restored                                                          │
│    Invoice summary       Does not match its own hash                   │
│                                                                        │
│  Nothing here is approved on this device. Each finalized version       │
│  needs its checks to pass here and your approval before agents can     │
│  use it.                                         [ Open Compositions ] │
│                                                                        │
│  ⓘ This copy was saved with a different release of shadcn/ui.          │
│    Compositions are checked here with this build's.                    │
│                                                                        │
│  ▸ Technical details                                                   │
└────────────────────────────────────────────────────────────────────────┘
```

- **Technical details** (closed by default): per version, the file's integrity hash and this device's identity; both
  base digests and any earlier ones; each refusal's code.
- **Next steps are named**: a refused composition says what to do ("Save a new copy on the device it came from");
  a version that cannot be opened says it is kept.
- **Where it lives after a reload.** The `restore` record persists. It is found in two places: a line in the project
  chip's details, "Restored from a copy · 15 Dec · **What arrived**"; and a standing line at the top of the
  project's Compositions page until the designer dismisses it. Dismissing hides the line, never the record (A6-D17).
- **On Projects**, the card's source label reads "Restored copy" where it reads "Imported" today.

**Truthful states in Compositions and Agents.**

| State | Words |
|---|---|
| Finalized, no approval here | **Finalized · not approved on this device** (the adopted words; connected mode already says "Final on this device") |
| …from a different release | The same, with "Made with a different release of shadcn/ui; run the checks here" |
| …its checks fail here | The same, with the checks' own findings; Approve is unavailable and says why |
| …approved here for one A2UI version | "Approved on this device for A2UI 1.0", as any device approval |
| Draft | "Draft", as today |
| Promoted draft with unresolved actions | The existing promotion sentences |
| Agents page | "Not yet: not approved on this device" |
| Provenance | "Made from the screen *Danger zone*, as recorded in the copy" (A6-D19) |

**On failure.** Nothing is listed. A failure notice that stays: what happened, that no project was added, and what to
do (section 6.G's table). The chosen file is untouched and can be chosen again.

**Same name.** A restore keeps the file's name, as Import does today; two restores of one file are two projects with
the same name, told apart by "Restored copy · date" on the card.

## 11. Implementation sequencing

Three increments, each independently reviewable and mergeable without exposing unfinished or unsafe behaviour. Fewer
was considered: folding the file into the last increment saves one review and loses a separate review of the one
artefact that outlives the code, the format. Folding the foundations in would ship the fix for W1 and the wording
change behind a new capability instead of ahead of it.

### 11.1 A6.1 · Foundations: truthful and safe states that exist today

| | |
|---|---|
| **Scope** | (a) Wording from the authority record: in a project, a finalized version with no approval entry reads "Finalized · not approved on this device", at every presentation site in the inventory. (b) W1: draft writers keep stored drafts this build cannot open. (c) The origin rule as a test: a stored version in a project is never evaluated with the packaged approval. (d) W2: a registry write that reports failure, used by nothing yet except its tests |
| **Files** | `experimental/workspace/version-status.ts`, `library.tsx`, `discovery-panel.tsx`, `gallery.ts`, `element-inspector.tsx`, `promotion-panel.tsx`, `authoring.ts`; `app/projects.ts`; their tests |
| **Owner decisions needed** | A6-D1, A6-D2, A6-D7, A6-D14 (the registry write only) |
| **Governance** | No definition, hash, pin, lock, baseline or runtime change. Experimental only, except one added function in `projects.ts` that the default build does not call |
| **Migration** | None |
| **Runtime and toolchain** | Unchanged: emitter 0.10.0, generator 0.7.1, `r1a-3` |
| **Acceptance** | Rows M1 to M9 of section 12. The default artifact is compared with `main`'s and scanned (30 files clean of 123 markers) |
| **Isolation** | Nothing can be restored yet. Every change is reachable today only through existing states |
| **Mergeable alone** | Yes. It makes two rare existing states more truthful and removes an existing data-loss path |

### 11.2 A6.2 · The file: writer and validator, as pure functions

| | |
|---|---|
| **Scope** | The travelling form and its hash; the section's strict schema; the saver as a function from an allow-listed reader to a section; the restorer's stage 0 as a function from a file to a write plan and a report. No storage write, no UI |
| **Files** | New modules under `apps/composer/experimental/` only; `app/project-portability.ts` gains the section's type and passes the section through unparsed; tests and fixtures, including a pre-F2 shadcn/ui fixture |
| **Owner decisions needed** | A6-D3, A6-D4, A6-D8, A6-D9, A6-D10, A6-D11, A6-D12, A6-D15 |
| **Governance** | The format's first written specification. No runtime identity involved |
| **Migration** | None |
| **Runtime and toolchain** | Unchanged |
| **Acceptance** | Rows F1 to F22 of section 12, as unit and fixture tests. The released A6a reader's answers for every written shape |
| **Isolation** | Nothing calls the functions from the interface. The exporter still writes no compositions |
| **Mergeable alone** | Yes. Nothing is exposed; PA-4's order is already satisfied (A6a is in production) |

### 11.3 A6.3 · Persistence, the report and the two entry points

| | |
|---|---|
| **Scope** | The staged write and its journal; `source.compositions` and `projectContext`; the `restore` record kind; the report; "Save a copy…" and "Restore a copy…"; the moved limit sentences; A6a's notice not raised when compositions are restored |
| **Files** | `experimental/workspace/storage.ts` (one kind), `context.ts`, `project-compositions.tsx`, `library.tsx`; `experimental/shell/project-chip.tsx`, `projects-home.tsx`; a restore module under `experimental/`; `app/state.tsx` (the experimental branch of import and export); browser specs |
| **Owner decisions needed** | A6-D5, A6-D6, A6-D13, A6-D14, A6-D16, A6-D17, A6-D18, A6-D19 |
| **Governance** | New stored state for new projects only. No approval state written. Experimental only; the default artifact is compared and scanned |
| **Migration** | None |
| **Runtime and toolchain** | Unchanged |
| **Acceptance** | Rows R1 to R30 of section 12, in the browser; exact-head CI; then A8's real-device checks |
| **Isolation** | Behind the experimental flag, as the whole workspace is |
| **Mergeable alone** | Yes, after A6.1 and A6.2 |

**What the sequence does not contain:** a foundational finalization or identity change. None is required.

## 12. Acceptance matrix

**Kinds.** **FF**: a required failing-first behavioural test, written to fail on its intended assertion before the
code exists. **NC**: a negative control showing the assertion can fail. **PR**: an exploratory research probe, already
run here; it informs and is not acceptance. **Levels.** **core**: `composer-core` or pure module tests. **unit**:
Composer unit tests. **fix**: needs a committed fixture. **br**: experimental browser coverage. **ci**: exact-head CI.
**dev**: real-device validation under A8.

### 12.1 Foundations (A6.1)

| # | Behaviour | Kind | Level | Probe |
|---|---|---|---|---|
| M1 | Existing stored records of every kind read as `ok` after the change; no key is rewritten by a load | FF | unit, fix | PR 2 |
| M2 | In a project, a finalized version with an empty authority record reads "Finalized · not approved on this device" at A2UI 0.9.1 and 1.0; never "Approved" | FF | unit, br | PR 3 |
| M3 | The same version is ineligible with reason `protocol` at both A2UI versions | FF | unit | PR 3 |
| M4 | A stored version in a project context cannot be evaluated with the packaged approval, whatever its origin entry holds | FF, NC | unit | PR 3 |
| M5 | The Sample's sentences and standing are unchanged, word for word | FF | unit, br | — |
| M6 | A stored draft this build cannot open is still in storage after create, edit, promote, approve and discard of another draft | FF | unit | PR 4 |
| M7 | A registry write under a full store reports failure, and nothing is listed | FF | unit | PR 2 |
| M8 | The default artifact: the same files as `main`'s, clean of every marker | — | ci | — |
| M9 | Every earlier threshold holds: strip limit 1.35, Overview limit 2.1, watch range 1.40 to 1.70 | — | br, ci | — |

### 12.2 The file (A6.2)

| # | Behaviour | Kind | Level | Probe |
|---|---|---|---|---|
| F1 | A saved section round-trips through the validator to the same definitions, and each definition's runtime hash on the receiving side equals the saving side's | FF | unit | PR 1 |
| F2 | Astryx and shadcn/ui projects each save and validate | FF | unit, fix | — |
| F3 | Multiple finalized versions and one draft: `finalized` lists exactly the finalized numbers; the draft is the highest | FF | unit | — |
| F4 | The file's text contains no `"status"` key at a definition's top level and no `"approved"` literal written by the saver | FF, NC | unit | PR 1 |
| F5 | Hash tampering: one changed character in a definition refuses that composition by name; the others arrive | FF, NC | unit | PR 1 |
| F6 | Serialization differences: whitespace changed, the hash holds; keys reordered or an array reordered, the composition is refused as changed | FF | unit | PR 1 |
| F7 | An unknown `hashForm`, an unknown `reference`, a malformed digest, an unknown section key: the section is refused; screens and journeys are planned | FF | unit | — |
| F8 | Malformed versions: an unknown key, a missing field, a `status` present: the composition is refused by name | FF | unit | PR 1 |
| F9 | Duplicate composition ids; duplicate version numbers; two drafts; a draft below a finalized version: each refused at composition level | FF | unit | — |
| F10 | A definition this build's contract refuses at load is planned as kept, `opens: false` | FF | unit, fix | PR 4 |
| F11 | The vocabulary does not name the bound design system: the section is refused | FF | unit | — |
| F12 | The released A6a reader answers "present" for every non-empty file the saver writes and "empty" for `items: []` | FF | unit | PR 2 |
| F13 | A3 conversion provenance travels; every planned entry names the new project; one malformed entry is dropped by name and the others stay | FF | unit | — |
| F14 | A4 authored data and examples travel inside the definition, byte for byte | FF | unit, fix | — |
| F15 | A promoted composition's promotion entry travels; a malformed one refuses that composition's draft | FF | unit | — |
| F16 | Privacy: with approvals, evidence, a withdrawal, commitments, sessions and preferences present, the saver reads only allow-listed keys | FF, NC | unit | — |
| F17 | Privacy: sentinels planted in every forbidden record appear nowhere in the file | FF, NC | unit | — |
| F18 | A designer's data fields named `status`, `approval` and `value` travel and are not refused | FF | unit | — |
| F19 | A file with fabricated approval fields, or copied authority or evidence records, at any level: refused at the level they appear; no plan writes approval state | FF | unit | — |
| F20 | Different releases: a file with base `992b51b8…` validates in this build (`17f6d6d6…`); both digests are in the plan; nothing is refused for the difference | FF | unit, fix | PR 5 |
| F21 | Resaving: the saver carries `previousBases` forward, oldest first, without repeats | FF | unit | — |
| F22 | A journey of at least twelve steps travels in `flows`, unchanged by the new section | FF | unit, fix | — |

### 12.3 Persistence and interaction (A6.3)

| # | Behaviour | Kind | Level | Probe |
|---|---|---|---|---|
| R1 | A complete round trip into a fresh browser profile: screens, a twelve-step journey, compositions with several finalized versions and one draft | FF | br | — |
| R2 | The same on Astryx and on shadcn/ui | FF | br | — |
| R3 | At both A2UI versions: every restored finalized version is ineligible and reads "Finalized · not approved on this device" | FF | br | PR 3 |
| R4 | Immutable: a finalized version cannot be edited; "New draft" forks a higher number | FF | br | — |
| R5 | No transferred approval: the new project's authority database is empty after restore; `approvals` holds only evidence written by this device's first load | FF | br | PR 3 |
| R6 | Fresh checks and approval here: a passing check and a person's approval make it eligible for that A2UI version only | FF | br | — |
| R7 | A5 discovery: the project's Agents page lists nothing usable before approval and the version after it | FF | br | — |
| R8 | Same-name and repeated restores: two new projects, separate scopes, neither changed by the other | FF | br | — |
| R9 | Cross-project and Sample isolation: an own composition with the Sample's id, version and bytes is ineligible in the project; the Sample's records and authority are byte-identical before and after | FF, NC | br | PR 3 |
| R10 | Restoring a copy saved from this same browser imports no approval from the original project | FF | br | — |
| R11 | Different releases, with the real F2 difference: the report says so; checks run with this build's; nothing is refused | FF | br, fix | PR 5 |
| R12 | Unresolved promotion gates: a promoted draft arrives with its gate applicable; Approve is unavailable until its actions are resolved here | FF | br | — |
| R13 | A promoted draft whose block this build lacks stays closed, with the existing sentence | FF | unit | — |
| R14 | Interrupted writes: a failure injected at each of stages 1 to 4 lists no project, leaves no key of the new id, and says what happened | FF | unit, br | PR 2 |
| R15 | A storage failure and a per-composition refusal produce different, distinguishable outcomes | FF | br | — |
| R16 | An abandoned run (a journal with an unlisted id) is cleaned on the next start; a journal with a listed id only loses its journal; an unreadable registry cleans nothing | FF, NC | unit | — |
| R17 | The report persists across a reload and is reachable from the project chip and the Compositions page | FF | br | — |
| R18 | The report reflects read-back content: a write altered between stages 2 and 3 fails the restore | FF, NC | unit | — |
| R19 | Resaving a restored project and restoring it into a third profile: definitions unchanged; `previousBases` grows; the original digest is still shown | FF | br, fix | — |
| R20 | A6a's disclosure in the default build is unchanged for an A6 copy | FF | br | PR 2 |
| R21 | A6a's notice is not raised in the experimental build when the compositions were restored; it is the fallback wording when the section was refused | FF | br | — |
| R22 | Default and experimental artifact isolation: the default artifact is clean of every marker | — | ci | — |
| R23 | An older build's view: a restored project's registry entry survives rename and touch with its binding; its composition records are untouched | FF | unit | PR 2 |
| R24 | The Save dialog's counts equal what the file holds; unkept Build results are not in the file | FF | br | — |
| R25 | A record that cannot be read stops the save with its name; no file is written | FF | unit, br | — |
| R26 | The two limit sentences are replaced in the same change that makes them false | FF | br | — |
| R27 | Keyboard and screen-reader paths for both dialogs and the report | FF | br | — |
| R28 | Real devices: Safari on macOS, VoiceOver, a real iPhone; the file chooser and the download; storage behaviour over days | — | dev (A8) | — |
| R29 | Exact-head CI on each increment's candidate | — | ci | — |
| R30 | Earlier thresholds and accepted findings hold | — | br, ci | — |

**What each kind of test needs.**

| Need | Rows |
|---|---|
| Foundational packages (`composer-core`, `worker-runtime`, the authority) | **None.** The recommended architecture leaves them untouched; their existing suites are regression only. A-2 or B-3 would have put most of this matrix there |
| Migration fixtures | M1 (a stored record of every kind, as `main` writes it); F10; the pre-F2 shadcn/ui contract for F20, R11 and R19 |
| Experimental browser coverage | M2, M5, M9 and every row marked **br** in 12.3 |
| Exact-head CI | M8, R22, R29, on each increment's candidate |
| Real-device validation | R28, under A8, by a person |
| No package release | Every row |

## 13. Owner decision register

Nineteen decisions. The identifiers are stable. PA-1 to PA-4 and PORTABILITY P1, P2, P4 and P6 are not reopened: no
incompatibility was found that prevents their safe implementation. PORTABILITY P3 and P5 stay deferred.

### A6-D1 · How finalized content is represented apart from approval

| | |
|---|---|
| **Question** | P6 separates finalized content from device approval. Where does that separation live? |
| **Options** | **A-1** keep the definition and its legacy literal; separate in the surrounding model. **A-2** an explicit finalized form in the definition. **A-3** a versioned stored-content form mapped into runtime definitions |
| **Recommendation** | **A-1** |
| **Reasons** | Eligibility already requires a separate approval entry at both A2UI versions **[E 3]**. A-2 changes every finalized version's hash, voids every approval and withdrawal binding, and needs a runtime bump and both prepared-gates locks rewritten. A-3 re-shapes every project's records for bytes nobody reads |
| **Consequences of accepting** | The stored literal `"approved"` is defined, in writing, as "final content". A6a.md section 12 row 1's "model change" is read as a change to the surrounding model. Every presentation site is changed (A6-D2) |
| **Unchanged** | The schema, the loader, every hash, pin, approval, golden, lock, baseline and the runtime `r1a-3` |

### A6-D2 · The words for a finalized version nobody approved here

| | |
|---|---|
| **Question** | What decides that a version reads "Finalized · not approved on this device"? |
| **Options** | **(a)** the authority record: no approval entry at any A2UI version and no withdrawal. **(b)** a marker that the version arrived by restore. **(c)** both must hold |
| **Recommendation** | **(a)**, in project contexts; the `restore` record adds only where it came from |
| **Reasons** | With (b) or (c), losing the marker makes the interface say "Approved on this device" of something nobody approved. With (a) there is no record whose loss produces an untrue sentence |
| **Consequences of accepting** | Two rare existing states in a project also read this way: an approval that could not be recorded, and a cleared authority database. The Sample's sentences do not change |
| **Unchanged** | Eligibility, which never read the words; every sentence for a version that has an approval entry |

### A6-D3 · The portable integrity hash

| | |
|---|---|
| **Question** | What is `contentHash`, and is it the runtime identity? |
| **Options** | **B-1** the existing runtime form, named `sha256:loader-json/1`. **B-2** a separate hash of the definition as it is in the file, `sha256:json-stringify/1`. **B-3** a canonical identity across Composer |
| **Recommendation** | **B-2** |
| **Reasons** | B-1 makes an honest file fail whenever two builds' parsers differ, and puts the string approvals name into a portable file. B-3 invalidates every approval for no A6 need |
| **Consequences of accepting** | The file's hash and the device's identity are deliberately different and are both shown, under Technical details. Top-level key order in the file becomes significant to the file's hash. The form is JavaScript's `JSON.stringify`; a stricter interchange form is C4's |
| **Unchanged** | `compositionSha256`, `interactionSha256`, every pin and comparison |

### A6-D4 · The travelling definition omits `status`

| | |
|---|---|
| **Question** | Does a definition in the file carry `status`? |
| **Options** | **(a)** no: `finalized` is the only statement of finality, and a `status` in the file refuses the composition. **(b)** yes, "as stored", and it must agree with `finalized` |
| **Recommendation** | **(a)** |
| **Reasons** | The file then cannot contain the word "approved", and there is one source of truth. Removing and restoring `status` reproduces the runtime hash exactly **[E 1]** |
| **Consequences of accepting** | PORTABILITY.md's "definition, as stored" is refined: as stored, without `status` |
| **Unchanged** | The stored definition and its hash on both devices |

### A6-D5 · Where the composition binding lives

| | |
|---|---|
| **Question** | Where is a restored project's binding recorded? |
| **Options** | **(a)** on the registry entry: `source: { kind: "imported", compositions: { reference } }`. **(b)** a new workspace record kind under the project's scope |
| **Recommendation** | **(a)** |
| **Reasons** | It is committed atomically with listing; it is read by `projectContext`, the one function that decides composability; older builds keep it through rename and touch and never act on it **[E 2]** |
| **Consequences of accepting** | Duplicating a restored project gives a bound project with no compositions, like duplicating a reference project today. `projects.ts`'s source type gains one optional field |
| **Unchanged** | `source.kind` stays `"imported"`; the vocabulary stays the file's; no new `source.kind` is ever introduced |

### A6-D6 · The stored-record strategy

| | |
|---|---|
| **Question** | How does A6 add stored state without endangering existing records (Q3)? |
| **Options** | **(a)** no change to any existing record; one new kind, `restore`; later shape changes raise that kind's envelope version. **(b)** new fields on existing records. **(c)** versioned envelopes with a migration |
| **Recommendation** | **(a)** |
| **Reasons** | (b) is Q3's overwrite, reproduced **[E 2]**. (c) migrates every project and stops older builds saving that kind |
| **Consequences of accepting** | A standing rule for A6's records. Restored finalized versions live in `versions.approved` |
| **Unchanged** | Every existing record's shape, envelope and validator |

### A6-D7 · Fix the inherited draft loss first

| | |
|---|---|
| **Question** | A stored draft this build cannot open is dropped by the next draft write, with no copy **[E 4]**. What does A6 do about it? |
| **Options** | **(a)** fix it in A6.1: draft writers keep what they cannot open. **(b)** leave it, and have restore refuse any draft this build cannot open. **(c)** leave it and write such drafts anyway |
| **Recommendation** | **(a)** |
| **Reasons** | (c) makes "kept, never dropped" false. (b) refuses authored work that a later build could open, and leaves the loss in place for existing projects across any release change |
| **Consequences of accepting** | A change to `authoring.ts` outside restore's own code, with its own failing-first test. An existing data-loss path closes for every project |
| **Unchanged** | What loads, what is shown, what can be approved |

### A6-D8 · Items grouped per composition

| | |
|---|---|
| **Question** | Is an item a composition or a version? The adopted shape reads both ways |
| **Options** | **R1** one item per composition, `versions[]` inside, `finalized: number[]` once. **R2** one item per version |
| **Recommendation** | **R1** |
| **Reasons** | It keeps `finalized: number[]` as adopted; composition-level facts are stated once; one refusal is one item. The released reader answers the same for both **[E 2]** |
| **Consequences of accepting** | The item gains `composition` and `versions`; `definition` and `contentHash` move inside each version |
| **Unchanged** | Format 0.1; every composition inside `items` |

### A6-D9 · Failure granularity, and three plans' differing words

| | |
|---|---|
| **Question** | What is refused when part of the section is wrong: the file, the section, a composition or a version (X1, X2)? |
| **Options** | **(a)** section 6.D's table: file-level refusals as today; structural problems refuse the section; malformed, duplicate, altered or newer-schema compositions are refused by name; a definition this build's design system disagrees with is kept. **(b)** duplicates refuse the whole file (PORTABILITY.md). **(c)** any malformed composition refuses the section |
| **Recommendation** | **(a)** |
| **Reasons** | It loses the least authored work while never guessing. (b) and (c) discard good compositions for one bad one |
| **Consequences of accepting** | The three plans' sentences are read as section 6.D's last paragraph says. A restore can succeed with refusals, each named in the report |
| **Unchanged** | Today's whole-file refusals |

### A6-D10 · A bound project with no compositions

| | |
|---|---|
| **Question** | When a project has no composition yet, is the section written, with `items: []`? |
| **Options** | **(a)** yes: the restored copy is bound and can compose. **(b)** no: it restores as a plain imported project, whose Compositions is unavailable |
| **Recommendation** | **(a)** |
| **Reasons** | Under (b), restoring a copy of a new project gives a project that can never have compositions. The released reader says nothing for an empty section, which is right: nothing authored is lost there |
| **Consequences of accepting** | The section appears in every copy of a project on a packaged design system |
| **Unchanged** | A6a's notice fires only for a non-empty section |

### A6-D11 · Release differences: what is recorded, and what it is called

| | |
|---|---|
| **Question** | How are the saving and receiving design-system releases represented, and what word does the designer read (X7)? |
| **Options** | Representation: **(a)** `baseSha256` is the saving build's; `previousBases` carries history; the receiving project records `{file, here, previous}`. **(b)** one "original" digest, never updated. Words: **"a different release of shadcn/ui"**, or "a different packaged copy of shadcn/ui" |
| **Recommendation** | **(a)**, with **"a different release of shadcn/ui"**, and the digests under Technical details |
| **Reasons** | (a) never replaces the original context and never claims more than is known (per project, not per version). "Release" is the plans' word and the clearest; the precise fact is one disclosure away |
| **Consequences of accepting** | A digest difference never refuses content. F2's difference at an unchanged `3.2.0` is called a release |
| **Unchanged** | How a binding checks: always this build's packaged contract |

### A6-D12 · Provenance scope for Pilot A

| | |
|---|---|
| **Question** | What provenance travels, and does any report travel? |
| **Options** | **(a)** conversion and promotion entries as stored, without the project id, and **no report**; the receiving build re-derives. **(b)** also a re-derived conversion report as historical metadata. **(c)** also PORTABILITY.md's `unresolved` promotion report |
| **Recommendation** | **(a)** |
| **Reasons** | The conversion record holds no report, and one derived at save time is not history. A travelling promotion report can only duplicate the gate. The re-derivation code exists |
| **Consequences of accepting** | PORTABILITY.md's `unresolved` field is omitted for Pilot A. SAVE-AND-RESTORE.md 3.1's "the conversion report" is not carried |
| **Unchanged** | PORTABILITY P5 deferred. Provenance never authorizes |

### A6-D13 · The default reader's block-provenance loss (Q5)

| | |
|---|---|
| **Question** | Does Pilot A need a small disclosure in the default build for dropped block provenance? |
| **Options** | **(a)** stay separately deferred; A6's Save dialog says older versions and the public build keep screens and journeys only. **(b)** a small disclosure in the default reader now |
| **Recommendation** | **(a)** |
| **Reasons** | What is lost is non-authorizing provenance; the screens survive; pilot copies with compositions already raise A6a's notice there. (b) is a second default-artifact change with its own review |
| **Consequences of accepting** | Q5 stays open and recorded |
| **Unchanged** | The default artifact; A6a |

### A6-D14 · The restore write strategy

| | |
|---|---|
| **Question** | How is a restore made all-or-nothing across several stores? |
| **Options** | **(a)** staged write under an unlisted id, read back, registry last, a journal for interruption; a registry write that reports failure. **(b)** today's order (registry first) with rollback. **(c)** move project storage to IndexedDB for a real transaction |
| **Recommendation** | **(a)** |
| **Reasons** | (b) lists a project before its content exists, and its registry write hides failure **[E 2]**. (c) is a storage migration |
| **Consequences of accepting** | One new function in `projects.ts` (shared code; the default build does not call it), and one transient key. Whether the existing Import path also adopts the honest write is a separate, optional correction of W2 |
| **Unchanged** | No server persistence; no sync; nothing written to IndexedDB by a restore |

### A6-D15 · The export boundary, and withdrawn versions

| | |
|---|---|
| **Question** | What may the saver read, and how is that tested (X5)? |
| **Options** | **(a)** an allow-list of records; tested by keys read, by a strict file schema and by planted sentinels; withdrawal is never read, so a withdrawn version travels as finalized content. **(b)** also read withdrawal, to leave withdrawn versions out or mark them |
| **Recommendation** | **(a)** |
| **Reasons** | (b) reads device approval state, which P1 excludes. A field-name test would forbid a designer's own field names |
| **Consequences of accepting** | A version withdrawn on the saving device arrives as "Finalized · not approved on this device" with no sign it was withdrawn |
| **Unchanged** | Nothing about approval, evidence or authority is ever in a file |

### A6-D16 · PA-3's placement, exactly

| | |
|---|---|
| **Question** | In the experimental build, does "Restore a copy…" replace "Import…" or sit beside it, and is the card menu's "Export" renamed (X4)? |
| **Options** | **(a)** replace: one entry, "Restore a copy…", that opens any 0.1 file; "Export…" and the card's "Export" both become "Save a copy…". **(b)** keep "Import…" beside it |
| **Recommendation** | **(a)**, experimental build only |
| **Reasons** | One action per intent. A file without compositions restores as today's import does |
| **Consequences of accepting** | The words "Import" and "Export" leave the experimental Projects page and chip. Export catalog stays in Design system |
| **Unchanged** | The default build's Import and Export, word for word |

### A6-D17 · Where the persistent report lives

| | |
|---|---|
| **Question** | Where is the restore report kept and found after a reload? |
| **Options** | **(a)** the `restore` record; found from the project chip's details and a dismissible line on the project's Compositions page. **(b)** a notice only, as A6a's is. **(c)** its own destination |
| **Recommendation** | **(a)** |
| **Reasons** | (b) does not survive a reload (A6a's D5 said its notice is not the report). (c) adds a destination for one dialog |
| **Consequences of accepting** | One line in the chip's details for restored projects |
| **Unchanged** | The shell's destinations |

### A6-D18 · Three increments

| | |
|---|---|
| **Question** | How is A6 divided for implementation and acceptance? |
| **Options** | **(a)** three: foundations; the file; persistence and interaction. **(b)** two: foundations; everything else. **(c)** one |
| **Recommendation** | **(a)** |
| **Reasons** | The format gets its own review; the W1 fix and the wording land ahead of the capability that depends on them. No foundational finalization or identity increment is needed |
| **Consequences of accepting** | Three authorizations, three independent acceptances |
| **Unchanged** | Each stops for independent acceptance; none merges or deploys itself |

### A6-D19 · The provenance label

| | |
|---|---|
| **Question** | The plans say both that "verified" is never used and that provenance reads "not verified here" (X3). What does it read? |
| **Options** | **(a)** "as recorded in the copy". **(b)** "not verified here" |
| **Recommendation** | **(a)** |
| **Reasons** | It says where the statement comes from without a word that implies a check exists |
| **Consequences of accepting** | The word "verified" appears nowhere in restore's interface |
| **Unchanged** | Provenance is shown and never a gate |

## 14. Risks, unresolved questions and deferred work

### 14.1 Risks

| # | Risk | Likelihood and effect | Mitigation |
|---|---|---|---|
| K1 | A presentation site is missed and says "Approved" of a restored version | Medium; untruthful, not unsafe | The inventory; M2; a browser assertion over the whole Compositions and Agents pages |
| K2 | A future change introduces a third origin value | Low; **unsafe** (packaged approval at 0.9.1) | M4, with a negative control; the type stays a two-value union |
| K3 | localStorage quota: a large project cannot be restored | Medium on small quotas; the restore fails whole and says so | Vocabulary first; the stage named; nothing listed |
| K4 | Two tabs: one cleans another's restore in flight | Low | The age threshold; stage 3's read-back |
| K5 | An older build exports a restored project without its compositions (W8) | Medium for anyone running two builds; silent in that build | The Save dialog's sentence; cannot be fixed in a released build |
| K6 | A tool re-serializes a copy and every composition reads as changed | Low | True and reported by name; the form is documented |
| K7 | A designer reads "release" as shadcn/ui's version (X7) | Medium; a wording confusion | Technical details; A6-D11 |
| K8 | A withdrawn version travels with no sign of its withdrawal (X5) | Low; it arrives unapproved and must pass checks and a person here | A6-D15, accepted knowingly |
| K9 | The W1 fix changes the drafts record's contents for an existing project that holds an unopenable draft | Low; the draft stays where it would have been dropped | M6 |
| K10 | Wording change reaches two existing states (A6-D2) | Low | Named in the decision; M5 pins the Sample |

### 14.2 Unverified assumptions

| # | Assumption | Why unverified | Verified by |
|---|---|---|---|
| U1 | Browser storage behaves as the in-memory stores do under quota, across tabs and after a crash | The probes ran under Node with in-memory stores | R14, R16 in a browser; R28 on real devices |
| U2 | Safari's storage eviction does not separate a project's localStorage from its registry | Not observable here | A8's storage observations |
| U3 | The download and the file chooser work for a larger file on iOS | Not exercised | R28 |
| U4 | An unused export added to `projects.ts` leaves the default artifact byte-identical | Not built here | M8 |
| U5 | The age threshold is enough to keep tabs from cleaning each other | Inference | R16; a lock is the fallback if it is not |
| U6 | A finalized version that asks for a private value cannot be approved through `approveProtocolNow` | Read in the code, not executed | A unit test in A6.1 |
| U7 | The inventory of status readers is complete | Compiled by a delegated reader; spot-checked | K1's browser assertion |
| U8 | `runtime.ts:209`: a stored finalized version supersedes a stored draft with the same id and number, and the next draft write removes the draft | Read, not executed. A restore cannot reach it: the project is new, and one number twice in a file refuses the composition | F9 |
| U9 | `library.tsx:2957-2963` would say "a person's decision in this browser" of a sample-sourced approval in a project | Not established whether the combination can occur | A6.1's wording review |

### 14.3 Unresolved questions returned to the owner

Each is a row of section 5.1 and a decision of section 13. Two are recorded and not A6's to decide: X8 (a device
approval is not bound to the contract or toolchain, while F2's records say a changed toolchain needs a person again)
and X11 (two documents use the labels P3 and P4 for different decisions).

### 14.4 An observation outside A6's scope, returned and not acted on

Found while tracing the origin rule. **Read in the code, not executed [C]; not A6's to change.**

`adoptStored` (`experimental/workspace/connected/index.ts:45-69`; the local-runner build only, a no-op elsewhere)
adds versions held by the test authority to the device's library and sets **no origin** for them. Every origin
ternary then reads the absent entry as `"packaged"`. For a version adopted at load, the device's own evaluation at
A2UI 0.9.1 would therefore need only a passing check, no withdrawal and no safety finding; one adopted after load
holds no approval generation and stays ineligible. Whether the device's own evaluation of an adopted version is ever
shown or used as a grant while connected was not established. It is the same fail-open default that finding 2
describes, reached by a different path, and it is why section 7.2's rule 7 is stated as a tested rule. It is recorded
for the owner; nothing here changes it.

### 14.5 Deferred work, unchanged

Format 0.2. General DSPack interchange portability (C4). Repository import. Arbitrary design-system rendering.
Duplicate with compositions (PORTABILITY P3). Expanded provenance verification (PORTABILITY P5). R9's complete
agent-facing contract. PROJECT-AGENTS P4 (model-driven selection and filling) and P3 (designer-authored tasks). C5c.
Catalog expansion. Native shadcn/ui typed input and table-text binding. Live agent execution. Server persistence,
publication and sync. A7, A8, A9. Experimental activation and paid inference. Q5's disclosure (A6-D13). Blocks in a
restored project's Build. Every earlier accepted finding, deferral and performance threshold stands.

## 15. Exact foundational changes that require explicit authorization

**None of the following is authorized by this record.** Each is listed because it changes code that existed before
A6, and each needs the owner's explicit authorization with its increment.

| # | Change | Where | Why it is foundational | Increment | Decision |
|---|---|---|---|---|---|
| G1 | The status sentence's first clause is decided from the authority record in project contexts | `experimental/workspace/version-status.ts` and every presentation site in the inventory | Changes accepted wording for two existing states | A6.1 | A6-D2 |
| G2 | Draft writers keep stored drafts this build cannot open | `experimental/workspace/authoring.ts` | Changes what an existing record holds after an ordinary write | A6.1 | A6-D7 |
| G3 | A registry write that reports failure | `app/projects.ts` (shared with the default build) | Shared code; the default artifact must be shown unchanged | A6.1 | A6-D14 |
| G4 | One optional field inside the registry entry's `source` | `app/projects.ts`, `experimental/workspace/context.ts` | A new stored field, read by the function that decides composability | A6.3 | A6-D5 |
| G5 | One new workspace record kind, `restore` | `experimental/workspace/storage.ts` | New stored state | A6.3 | A6-D6 |
| G6 | One additive section on project export format 0.1 | `app/project-portability.ts` and the experimental saver | The format's first extension since `blockProvenance` | A6.2 | A6-D3, D4, D8 |
| G7 | The experimental import and export paths write and read compositions; A6a's notice is not raised when they are restored | `app/state.tsx` (experimental branches) | Changes what A6a's shipped path does in the experimental build | A6.3 | A6-D16 |

**Not required, and not proposed:** a change to `CompositionDefinition`, the loader, `compositionSha256` or
`interactionSha256`; a canonical hash; a sidecar version; `COMPOSITIONS_RUNTIME_VERSION`; the prepared-gates locks;
the emitter or the generator; the protocol baselines; the server authority; any stored-record migration; a package
release.

## 16. The architecture decision checkpoint

| | |
|---|---|
| Delivered | This record; its evidence ([a6-architecture-evidence/](a6-architecture-evidence/README.md)): identities, the carry-forward and preserved-review checks, five probes with sources and outputs, the status-reader inventory, the skill revisions, the F2 digests, and checksums |
| Branch | `claude/zen-cerf-guson4`: `main` + A6a's two closure commits + this record and its evidence. Documentation only. No pull request |
| Not done | Any implementation, schema change, migration, dependency or runtime change, release, merge, deployment or activation |
| Waiting for | The owner's decisions A6-D1 to A6-D19, and a separate authorization for A6.1 |
