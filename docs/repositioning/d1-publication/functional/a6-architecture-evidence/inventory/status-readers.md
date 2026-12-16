# Readers of a composition definition's `status` literal and of `versions.approved` / `stored.approved` / `entry.approved`

**Provenance.** Everything below is from direct reading of the code at the current HEAD of `/home/user/dspack-studio` (branch `claude/zen-cerf-guson4`). Nothing was executed (no tests, no app run), nothing in the repository was modified.

```
$ git rev-parse HEAD
6c67cad4716ed5d2f8106436754677cbe8c7d47f
```

**Scope.** Non-test source only (`*.test.*`, `*.spec.*`, `test/`, `e2e/` except `e2e/a5-gate.ts`, `scripts/*mutations*`, docs, fixtures, `node_modules`, generated output excluded). Searched: `packages/composer-core/src` (all of it), `packages/worker-runtime/src`, `apps/authority/src`, `apps/composer/experimental` (workspace, workspace/connected, shell, design-system, blocks-runtime.ts), `apps/composer/app`, `apps/composer/lib`, `apps/composer/worker`, `apps/composer-runner/src`, `packages/block-bench`, `e2e/a5-gate.ts`.

**How to read the table.**
- One row per site. Line numbers are 1-based at HEAD. Rows are grouped by file under a heading that gives the full path.
- CLASS is one of: `immutability`, `local-approval`, `check-standing`, `eligibility`, `authority`, `presentation`, `serialization`, `identity`.
- RISK is judged for one hypothetical: a version whose literal is `status: "approved"`, stored in `versions.approved` (so its origin is `"device"`), with **no** approval entry in this device's authority record. `none` / `wording` / `gate` / `needs-check`.
  - `wording` rows marked "(only once withdrawn)" say "approval withdrawn" style words: they need the withdrawn flag as well as the literal, but presume an approval existed.
  - `gate` means the literal is a necessary input to something granted. Every `gate` row here is guarded by another condition; the guards are cited in "Gate sites". I found no site that grants agent eligibility from the literal alone, **except through the origin default** described in "Origin ternaries".
- The origin ternaries are listed in their own section and are not counted in Totals unless the same line also reads `status`.
- Block / blocks-sidecar `status` (a different object with the same literal set) is in "Adjacent: block and sidecar status", not counted in Totals.

**Three things that matter before the table** (details and citations further down):

1. A "final but not approved here" version already exists at HEAD, by three routes: `finalizeHere` in library.tsx:1405-1417 (Send for approval, local-runner build) calls `approveVersion` with no authority, so the definition becomes `status: "approved"` in `versions.approved` and no approval is recorded; `approveVersion` with an unavailable authority (authoring.ts:268-270) does the same and says "The version is approved, but its approval for A2UI … could not be recorded"; and versions approved before protocol approvals existed (comment, workspace/authority.ts:51-53).
2. For such a version the status sentence already says "Approved on this device · not for A2UI X" (version-status.ts:52-60) from the literal and the origin alone. Its short form (list badges, version menu) says "Not approved for A2UI X", which is truthful.
3. Every origin ternary maps an **absent** origin to `"packaged"`, and `"packaged"` is what carries the sample's approval at A2UI 0.9.1 (workspace/authority.ts:101). `adoptStored` (connected/index.ts:45-69) adds versions to the library without an origin entry. A restore path that adds a version without setting its origin to `"device"` would give it the packaged approval.

<!-- MAIN-START -->

## 1. packages/composer-core/src

### packages/composer-core/src/compositions/schema.ts

| file:line | expression | CLASS | what it does with the value | RISK |
|---|---|---|---|---|
| `schema.ts:129` | `status: "draft" or "approved"` (CompositionDefinition type) | serialization | Type of the field. | none |
| `schema.ts:149` | `status` (CompositionsSidecar type) | serialization | Document-level status type, same literal set. | none |
| `schema.ts:178` | `status: z.enum(["draft","approved"])` in `compositionSchema` | serialization | Validates the literal; any other value fails the parse. A third literal would be refused here. | none |
| `schema.ts:258` | `status: z.enum(...)` in `sidecarSchema` | serialization | Validates the document-level status. | none |
| `schema.ts:281` | `status: doc.status` | serialization | Passes the document status into the 0.1 blocks parser probe. | none |
| `schema.ts:335` | `status: doc.status` in `probeSidecar` | serialization | Same pass-through for the prop-spec probe. | none |

### packages/composer-core/src/compositions/versions.ts

| file:line | expression | CLASS | what it does with the value | RISK |
|---|---|---|---|---|
| `versions.ts:44` | `versions.filter(v => v.status === "draft")` | immutability | Version rule: at most one draft per id. | none |
| `versions.ts:45` | `versions.filter(v => v.status === "approved")` → `topApproved` | immutability | Version rule: a draft is numbered above every final version. | none |
| `versions.ts:50` | issue message built from `topApproved` | immutability | Message "draft vN of X is not newer than approved vM; a draft is numbered above every approved version". Shown in the loader-issues list (library.tsx:2248-2252) and as authoring reasons. | wording |
| `versions.ts:89` | `find(v => v.status === "approved")` → `entry.approved` | immutability | Defines `LibraryEntry.approved` = newest version whose literal is approved. Source of every `entry.approved` reader. | none |
| `versions.ts:90` | `find(v => v.status === "draft")` → `entry.draft` | immutability | Defines `LibraryEntry.draft`. | none |
| `versions.ts:118` | `forked = target.status === "approved"` | immutability | Editing a final version forks a draft. | none |
| `versions.ts:119` | reason string when `forked && entry.draft` | immutability | "… edit the draft, not approved vN". Reaches a notice via authoring.ts:69 → library.tsx:1070. | wording |
| `versions.ts:125-127` | `status: draft.status` compared before and after the edit | immutability | An edit may not change id, version or status. | none |
| `versions.ts:149` | `target.status !== "draft"` | immutability | `approveDraft` refuses a non-draft: "X@N is already approved; approved versions do not change". Reaches library.tsx:1247 ("Not approved: …"). | wording |
| `versions.ts:163` | `target.status !== "draft"` | immutability | `discardDraft` refuses a non-draft: "X@N is approved; approved versions are never discarded". Reaches library.tsx:1228. | wording |

### packages/composer-core/src/compositions/load.ts, expand.ts, instantiate.ts

| file:line | expression | CLASS | what it does with the value | RISK |
|---|---|---|---|---|
| `load.ts:40` | `status: block.status` in `upcastBlock` | serialization | A 0.1 block's status becomes the upcast composition's status. | none |
| `load.ts:64` | `status: sidecar.status` in `upcastSidecar` | serialization | Document status carried over. | none |
| `expand.ts:77` | `status: c.status` in `asBlock` | serialization | Block-shaped view of a state so the block validator is reused; the value is not branched on. | none |
| `instantiate.ts:89` | `sha256Hex(JSON.stringify(c))` | identity | The whole definition, status included, is hashed into `compositionSha256` (said at versions.ts:142-144: "its status is part of it"). A draft and its final form hash differently. | none |

### packages/composer-core/src/authority/eligibility.ts

| file:line | expression | CLASS | what it does with the value | RISK |
|---|---|---|---|---|
| `eligibility.ts:71` | `c.status !== "approved"` → finding `status` | eligibility | The first eligibility condition: only the literal `approved` can be eligible. Necessary, not sufficient (see Gate sites). | gate |
| `eligibility.ts:74` | `c.status === "approved"` | eligibility | Only then are withdrawal and staleness evaluated (`approvalStanding`); "a draft has none". Adds findings only. | none |
| `eligibility.ts:83` | `c.status === "approved" ? protocolApproval(...) : null` | eligibility | The person-approval question is asked only for the literal `approved`; its answer (not the literal) decides the `protocol` finding at :89. | none |
| `eligibility.ts:85` | `c.status === "approved" && !current` → finding `checks` | check-standing | A final version without a current passing check gets the `checks` finding. | none |

No other file in `packages/composer-core/src/{authority,tasks,discovery,prepared}` reads the definition's status: `authority/record.ts`, `authority/safety.ts`, `discovery/index.ts`, `prepared/*`, `tasks/*` and `compositions/host.ts` contain no read of it (host.ts authorizes by a re-check approval only). `approveProtocolChange` (record.ts:196-202) does not check the literal; its callers do.

## 2. packages/worker-runtime/src

| file:line | expression | CLASS | what it does with the value | RISK |
|---|---|---|---|---|
| `authority-startup.ts:33` | `library.filter(d => d.status === "approved")` | authority | Chooses which packaged versions the startup probe evaluates for eligibility; it then passes `record: EMPTY_AUTHORITY`, `packagedApproval: null` (:35), so each gets the `protocol` finding. Output is diagnostic JSON. | none |
| `authority-startup-shared.ts:28` | same filter | authority | Same, comparison build. | none |
| `authority-startup-independent.ts:28` | same filter | authority | Same, comparison build. | none |

## 3. apps/authority/src

| file:line | expression | CLASS | what it does with the value | RISK |
|---|---|---|---|---|
| `engine.ts:92` | `const status = definition?.status` → probe sidecar `status` | serialization | The candidate's own status is used as the probe document's status when the server parses it. | none |
| `project.ts:882` | `b.definition.status !== "approved"` → `Refusal("not-final")` | authority | Upload admission: only a definition in its final form is stored as a candidate. The refusal code already reads the literal as finality. What is granted is storage only (see Gate sites). | gate |

`project.ts:896` writes `status: "approved"` on a packaged sample before storing it, with the comment "the status is the final form's, and is data only here (O4)" (writer, not a reader). No other server code reads the stored definition's status: approval standing comes from rows in the `approvals` table (`standing`, project.ts:768-780).

`apps/composer-runner/src`: no read of a definition's status (only HTTP statuses).

## 4. apps/composer/experimental/workspace (not library.tsx)

### workspace/storage.ts

| file:line | expression | CLASS | what it does with the value | RISK |
|---|---|---|---|---|
| `storage.ts:284` | `data.approved`, `data.retired` shape check | serialization | Validator of the `versions` record: exactly the keys `approved` and `retired`. A new key (for example a third list) fails `onlyKeys` and the record reads as malformed. | none |
| `storage.ts:287-292` | `data.approved` parsed with a probe sidecar `status: "approved"` | serialization | Each stored version goes through the composition parser. | none |
| `storage.ts:291` | `c.status !== "approved"` → "versions: only approved versions are kept here; drafts have their own record" | serialization | Record partitioning: `versions.approved` may hold only the literal `approved`. The message appears only for another literal. | none |
| `storage.ts:402-404` | probe `status: "draft"`; `c.status !== "draft"` → "drafts: only drafts are stored here; approved versions are packaged and immutable" | serialization | Record partitioning for `drafts`. | none |

The record's own description (storage.ts:89-91) is "versions a person approved here … written only after their re-check passed".

### workspace/runtime.ts

| file:line | expression | CLASS | what it does with the value | RISK |
|---|---|---|---|---|
| `runtime.ts:167` | `status: definition.status` in `validated` | serialization | Probe document status for the loader; not branched on. | none |
| `runtime.ts:206` | `valid(versions.value.approved, "approved version")` | serialization | Loads the stored final versions; one that no longer validates is left out with the issue text "approved version X@N on this device was left out: …", shown in library.tsx:2248-2252. | wording |
| `runtime.ts:207` | `approvedKeys = new Set(approved.map(...))` | serialization | Keys of the stored final versions. | none |
| `runtime.ts:209` | `drafts.filter(c => !approvedKeys.has(key))` | serialization | A stored draft with the same `id@version` as a stored final version is silently dropped ("superseded by the approved version"). A restored final version that collides with a local draft's number would hide that draft, and the next drafts write would remove it. | needs-check |
| `runtime.ts:210` | `replaced = new Set([...approvedKeys, ...])` | serialization | A packaged version with the same key as a stored one is left out of the packaged set (:221). | none |
| `runtime.ts:222` | `createLibrary([...packaged, ...approved, ...storedDrafts])` | serialization | Builds the library. | none |
| `runtime.ts:225` | `for (c of [...approved, ...storedDrafts]) origin.set(key, "device")` | serialization | Everything from `versions.approved` gets origin `"device"`. Also listed under Origin (setter). | none |
| `runtime.ts:233` | `stored: { ..., approved, ... }` | serialization | Publishes the list as `LoadedLibrary.stored.approved`. | none |

### workspace/authoring.ts

| file:line | expression | CLASS | what it does with the value | RISK |
|---|---|---|---|---|
| `authoring.ts:65` | `!entry.approved` → "there is no approved version to start a draft from" | immutability | A draft is started only from a final version. Message appears only when there is none. | none |
| `authoring.ts:66` | `entry.approved` as the default source | immutability | Default starting point of a new draft. | none |
| `authoring.ts:67` | `source.status !== "approved"` → "vN is not an approved version to start a draft from" | immutability | Same rule for an explicit source. | none |
| `authoring.ts:83` | `target.status !== "draft"` → "only a draft can be edited; create a draft first" | immutability | Edit guard. | none |
| `authoring.ts:122` | `loaded.stored.approved.map(clone)` | serialization | Rewrites the `versions` record (to retire a packaged draft) keeping the stored final versions as held in memory. | none |
| `authoring.ts:231` | `draft.status !== "draft"` → "only a draft can be approved" | immutability | Approve guard. | none |
| `authoring.ts:252` | `stored.value.approved.find(c => keyOf(c) === key)` | local-approval | Looks for a stored final version under the same `id@version`. | none |
| `authoring.ts:253` | reason when its content differs | local-approval | "another tab approved a different vN on this device; reload to see it. Nothing was approved here". Membership in `versions.approved` is read as "a tab approved it". A restored version under that number would produce this sentence. | wording |
| `authoring.ts:256` | `[...stored.value.approved.filter(...), r.approved]` | serialization | Appends the newly final definition to the stored list. | none |

`authoring.ts:270` (not a status read): when the authority cannot record the protocol approval, the definition is already written as final and the warning says "The version is approved, but its approval for A2UI X could not be recorded (…), so agents cannot use it yet."

### workspace/version-status.ts

| file:line | expression | CLASS | what it does with the value | RISK |
|---|---|---|---|---|
| `version-status.ts:21` | `status: "draft" or "approved"` (VersionFacts) | presentation | Type of the fact the toolbar status is derived from. | none |
| `version-status.ts:47` | `v.status !== "approved"` → `Draft` | presentation | A non-final version reads "Draft". | none |
| `version-status.ts:48` | (literal approved) `v.withdrawn` → "Approval withdrawn" / "Approval withdrawn on this device" | presentation | Withdrawn standing words. | wording (only once withdrawn) |
| `version-status.ts:52-56` | no approval source for the A2UI version in use: `was = other ? … : v.origin === "device" ? "Approved on this device" : "Approved in the sample"` | local-approval | With no recorded approval for **any** A2UI version, the first clause is still "Approved on this device" (or "Approved in the sample") from the literal and the origin alone. Line 53 (another A2UI version) is from recorded approvals. | wording |
| `version-status.ts:59-60` | `first: was` or `` `${was} · not for A2UI ${protocol}` ``; `short: "Not approved for A2UI X"` | presentation | The status sentence carries `was`; the short form is truthful. | wording |
| `version-status.ts:62-64` | `source === "sample" ? … : …` | presentation | Words from a recorded approval source, not from the literal. | none |
| `version-status.ts:142` | `input.version.status === "draft"` → checks state | check-standing | Only a draft has a checks state in the status. | none |
| `version-status.ts:145` | `status === "draft"` → checks clause | check-standing | Second clause of the sentence for a draft. | none |
| `version-status.ts:152` | `status === "draft"` → draft primary actions | presentation | Draft: resolve / run checks / show fails / approve. Otherwise (:160-163): "Restore approval…", "Approve for A2UI X…" (only when `protocolOnly`), "Create draft". | none |

### workspace/eligibility.ts, discovery.ts, project-agents.ts, discovery-panel.tsx

| file:line | expression | CLASS | what it does with the value | RISK |
|---|---|---|---|---|
| `eligibility.ts:66` | `input.definition.status !== "approved"` → headline "Not eligible for agents: it is a draft." | presentation | Headline wording; a final version gets "Not eligible for agents." | none |
| `eligibility.ts:75-76` | finding `status` → "Only an approved version can be used by agents; this is a draft." | presentation | Words for the core finding; only ever shown for a draft. | none |
| `discovery.ts:76-80` | every `entry.versions` evaluated; `status: c.status` on excluded | presentation | Passes the literal to the "Not yet" list for wording. Eligibility itself is the core gate above. | none |
| `project-agents.ts:66-86` | `status === "draft" ? … : …` in `reasonPath` | presentation | Words under a reason. For the literal `approved`: "In a new draft: … An approved version is not changed." (:79, :81, :86); :71 "run its checks again under the current rules". | wording |
| `project-agents.ts:108` | `cardPath(reasons, status)` | presentation | Passes the literal to `reasonPath`. | none |
| `discovery-panel.tsx:250` | `standing?.(c, n) or (x.status === "draft" ? "Draft" : "Approved")` | presentation | Badge on a "Not yet" card. The literal fallback "Approved" is used only when the `standing` prop is absent or returns ""; library.tsx:3649-3652 always passes it. | wording |
| `discovery-panel.tsx:258-260, 268` | `reasonPath(r, x.status)`, `cardPath(x.reasons, x.status)` | presentation | Passes the literal on (see project-agents.ts). | none |

`discovery-panel.tsx:206` ("Approved in the sample" / "Approved on this device" / "Exact approved version · not published") is on **eligible** cards and comes from `approvedWhere` = `approvalSource` (library.tsx:3645-3648), i.e. from the authority record and origin, not from the literal.

### workspace/withdrawal.ts, gallery.ts, conversion.ts, sample-world.ts, project-records.ts, conversion-links.ts

| file:line | expression | CLASS | what it does with the value | RISK |
|---|---|---|---|---|
| `withdrawal.ts:38` | `c.status !== "approved"` → "only an approved version has an approval to withdraw" | local-approval | Lets a withdrawal proceed for any version whose literal is approved, whether or not an approval exists; success is announced as "Approval of vN withdrawn on this device" (library.tsx:1546). | wording |
| `withdrawal.ts:124` | `!host or c.status !== "approved"` → skip | eligibility | `applyAuthority` withdraws hosts per the authority record only for final versions. It only ever withdraws; a final version that is not withdrawn keeps the host its own check approved. | none |
| `gallery.ts:33` | `entry.approved ?? entry.versions[0]` | presentation | Which version a gallery card stands for. | none |
| `gallery.ts:39` | `version.status === "approved" && facts.withdrawn` → state `withdrawn` | presentation | Card is not drawn; note "Not shown: its approval is withdrawn on this device." (:49). | wording (only once withdrawn) |
| `gallery.ts:40` | `version.status === "approved" && facts.checksPass === false` → `needs-check` | check-standing | A final version whose checks fail is not drawn; a draft is drawn as a preview. | none |
| `conversion.ts:197` | `definition.status !== "draft" or version !== 1` → refuse | immutability | A conversion stores only a draft v1. | none |
| `conversion.ts:354` | `definition.status !== "draft"` → `null` | immutability | The "what is left to author" list exists only for a draft. | none |
| `sample-world.ts:123` | `device.approved.map(c => ({ c, status: "approved" }))` | serialization | Labels device versions by which record they came from, to decide which sample versions are not loaded; `kept.status` is not displayed (`skipSentence`, :142-146). | none |
| `project-records.ts:28` | `versions.value.approved.map(c => c.id)` | presentation | Counts a project's compositions for a delete confirmation. | none |
| `conversion-links.ts:21` | `readRecord("versions").value.approved` | presentation | Finds the latest version of a composition made from a screen (name and number only). | none |

### workspace/promotion-panel.tsx, element-inspector.tsx

| file:line | expression | CLASS | what it does with the value | RISK |
|---|---|---|---|---|
| `promotion-panel.tsx:298` | `editable && definition.status === "draft"` | immutability | Promotion rows are editable only on a draft. | none |
| `promotion-panel.tsx:324-325` | `definition.status === "approved"` → "Every action from the block was resolved before this version was approved." | presentation | Summary line for a promoted composition. Asserts both an approval and that the resolution check ran; a restored version passed neither on this device. | wording |
| `element-inspector.tsx:189` | `definition.status === "approved"` → "This version is approved and cannot change. Create a draft to change what it shows." | immutability | Read-only note. | wording |
| `element-inspector.tsx:245` | `definition.status === "approved"` → "This version is approved and cannot change. Create a draft to change what this element does." | immutability | Read-only note. | wording |

### workspace/connected/ (local-runner build only; replaced by connected-off.ts elsewhere)

| file:line | expression | CLASS | what it does with the value | RISK |
|---|---|---|---|---|
| `connected/model.ts:110` | `def.status !== "approved"` → place `draft` | immutability | A non-final version is a draft place; otherwise not-sent / conflict / stored. The connected words for a final version are "Final on this device" / "In the sample" (:621-626, index.ts:150-152), never "approved". | none |
| `connected/model.ts:471` | `device.status === "approved" && device.sha === target.definitionSha256` → `exact` | identity | Whether this device holds exactly the version an agent was offered (final, same hash); decides navigation only. | none |
| `connected/panel.tsx:646` | `d.def.status === "draft"` → "vN becomes final on this device: it can't change after this." | immutability | Send dialog text for a draft. | none |

## 5. apps/composer/experimental/workspace/library.tsx

| file:line | expression | CLASS | what it does with the value | RISK |
|---|---|---|---|---|
| `library.tsx:689` | `library.get(...)?.status === "approved" && !h.isWithdrawn(id)` → `h.withdraw(id)` | eligibility | Unreadable authority (`blockAll`): every final version's host is withdrawn. Restrictive only. | none |
| `library.tsx:693` | `entries.find(e => e.approved)` | presentation | Opens on the first composition that has a final version (comment: "one agents could use"). Navigation only. | none |
| `library.tsx:703` | `(first.approved ?? first.versions[0]).version` | presentation | Default version to show. | none |
| `library.tsx:725` | `if (v.status === "approved") shas.set(key, await shaOf(v))` | identity | Keeps a content hash only for final versions (for reading protocol approvals and for the connected view). | none |
| `library.tsx:826` | `definition.status === "draft" && … && !(checkCurrent && check?.approval)` → `preview` | check-standing | A draft without a current passing check is previewed (nothing runs) instead of shown through its host. | none |
| `library.tsx:849` | `if (definition.status === "approved") await syncAuthority()` | eligibility | Reads the authority before showing a final version (so a withdrawal elsewhere applies). | none |
| `library.tsx:879, 893` | `(entry.approved ?? entry.versions[0]).version` | presentation | Version opened when a composition is selected (list, gallery). | none |
| `library.tsx:899` | `library.entry(step.composition)?.approved` | presentation | Guide step fallback target. | none |
| `library.tsx:981` | `definition.status === "draft"` → new host from the check; else re-approve the existing host | check-standing | After Run checks. | none |
| `library.tsx:988` | `definition.status !== "draft" or …` | check-standing | Whether the check clears the "edited since" notes. | none |
| `library.tsx:1069` | `definition.status === "approved" ? definition.version : undefined` | immutability | Start a draft from the final version on screen. | none |
| `library.tsx:1149` | `definition.status !== "draft"` → "only a draft can be edited" | immutability | Edit guard. | none |
| `library.tsx:1233` | `entry?.approved?.version ?? entry?.versions[0]?.version` | presentation | Version shown after a discard. | none |
| `library.tsx:1261-1262` | `entry(...)?.approved?.version` → "…, and vN stays available" | presentation | Part of the approve notice; neutral words. | none |
| `library.tsx:1267` | `v.status === "approved" && hosts.get(key)?.isWithdrawn(v.id)` (`isWithdrawn`) | local-approval | "Whether this version's approval is withdrawn": the literal plus the host's withdrawn flag. Feeds the "(only once withdrawn)" wording rows. | none |
| `library.tsx:1270` | `v.status !== "approved"` → `[]` (`protocolsOf`) | local-approval | For a final version, asks the authority record which A2UI versions a person approved (:1273, with the origin ternary). The literal is only a precondition. | none |
| `library.tsx:1276` | `v.status === "approved" && !isWithdrawn(v) && protocolsOf(v).includes(a2uiVersion)` (`approvedHere`) | local-approval | The green badge. Needs a recorded (or packaged) approval for the A2UI version in use. | none |
| `library.tsx:1285` | `v.status !== "approved"` → `null` (`approvalSource`) | local-approval | For a final version, "sample" or "device" from `protocolApproval` (:1289-1290). The literal is only a precondition. | none |
| `library.tsx:1318` | `status: v.status === "approved" ? "approved" : "draft"`, `origin: originOf(v) === "device" ? "device" : "sample"` (`factsOf`) | presentation | Builds the facts for version-status.ts; the wording risk is there (:52-60). | wording |
| `library.tsx:1325` | `v.status === "approved" ? shas.get(k) : undefined` | identity | Device hash of a final version, passed to the connected short standing. | none |
| `library.tsx:1336` | same, for `approvedThere` | identity | Same, for the connected green badge. | none |
| `library.tsx:1348` | `definition.status !== "approved"` → return (`approveProtocolNow`) | local-approval | A person records an approval for an A2UI version only on a final version, and only if no other eligibility reason remains (:1352-1358). This is the existing way a final-but-unapproved version becomes approved here. | none |
| `library.tsx:1436` | `definition.status === "draft"` → `finalizeHere` | immutability | Send for approval makes a draft final first, **without** recording an approval on this device (:1401-1417). | none |
| `library.tsx:1637` | `definition?.status !== "draft"` → ignore undo/redo keys | immutability | Undo exists only for a draft. | none |
| `library.tsx:1711` | `e.approved ?? e.versions[0]` | presentation | Text the list filter searches. | none |
| `library.tsx:1891` | `definition.status === "draft" && governed` (`editable`) | immutability | Editable vs read-only. | none |
| `library.tsx:1898, 1904` | `definition?.status === "draft"` → promotion and transition issues | immutability | What is left before approval is computed only for a draft. | none |
| `library.tsx:1951` | `current.status !== "draft"` → "Only a draft can be edited." | immutability | Data-field edit guard. | none |
| `library.tsx:2170` | `e.approved ?? e.versions[0]` | presentation | Name and summary shown on a list item. | none |
| `library.tsx:2266` | `definition?.status === "draft" ? (origin === "packaged" ? VERSION_CHANGES[key] : entry?.approved ? describeChanges(entry.approved, definition) : …)` | presentation | What a draft changes from the final version it follows; `describeChanges` can add "Its structure differs from the approved version." (:4395). | wording |
| `library.tsx:2267` | `entry?.approved?.version` (`approvedVersion`) | presentation | Used at :2838/:2840 ("What changed from vN"), :2868 ("newer than vN") and :3882 → :4282. | none |
| `library.tsx:2268, 2271, 2273` | `definition?.status === "draft"` → draft check state, fail count, `draftFacts` | check-standing | A draft's checks, for the toolbar. | none |
| `library.tsx:2318` | `definition?.status === "draft" && governed && …` | check-standing | "Run checks (again)" tool for a draft. | none |
| `library.tsx:2344` | `definition.status === "approved" ? shas.get(key) : undefined` | identity | Device hash for the connected view. | none |
| `library.tsx:2346` | `definition.status === "draft" ? … : null` | check-standing | Draft checks clause for the connected sentence. | none |
| `library.tsx:2442-2459` | `definition.status === "draft" ? [approve, discard] : [open or create draft, …]` | immutability | Version menu actions by draft vs final. | none |
| `library.tsx:2460-2464` | (final, not connected) `isWithdrawn ? "Restore approval of vN…" : "Withdraw approval of vN…"` | local-approval | Offers "Withdraw approval of vN…" for every final version, from the literal alone. | wording |
| `library.tsx:2694` | `definition.status === "draft" && governed && scenario` | immutability | "Edit this example" only on a draft. | none |
| `library.tsx:2737` | `definition?.status === "draft"` → tabs include Examples | immutability | Inspector tabs by draft vs final. | none |
| `library.tsx:2755` | `definition?.status === "draft" && checkCurrent && check` | check-standing | Per-example results for a draft. | none |
| `library.tsx:2764` | `v.status !== "approved" or isWithdrawn(v)` → `standingOf(v).short` (`approvalsOf`) | presentation | Versions list: a draft or withdrawn version uses its short standing. | none |
| `library.tsx:2771` | `if (!parts.length) parts.push(originOf(v) === "device" ? "Approved on this device" : "Approved in the sample")` | local-approval | Versions list: a final version with **no** recorded approval for any A2UI version still reads "Approved on this device" / "Approved in the sample". | wording |
| `library.tsx:2791, 2796` | `definition?.status === "draft"` → blocking issues, readiness block | immutability | "Before it can be approved" list, drafts only. | none |
| `library.tsx:2823` | `definition.status === "draft" && draftState !== "pass"` | check-standing | Draft check-state sentence. | none |
| `library.tsx:2852` | `definition.status === "approved" && governed && entry?.draft` | immutability | "Open draft vN" button on a final version. | none |
| `library.tsx:2867-2868` | `definition.status === "draft"` → "vN is a draft on this device / in the sample, newer than vM. Passing checks does not approve it." + `staysApproved(entry.approved)` | presentation | Draft sentence. `staysApproved` (:1304-1310) says "stays approved …" only with a recorded source, else "is unchanged". | none |
| `library.tsx:2869-2870` | (final) `isWithdrawn` → "vN's approval is withdrawn on this device. … until its approval is restored." | presentation | Withdrawn sentence. | wording (only once withdrawn) |
| `library.tsx:2871-2873` | (final, not withdrawn) `originOf(definition) === "device"` → "vN was approved on this device. It can't change; a further change needs a new draft." else "vN came with the sample, approved in the sample. …" | local-approval | "This version" paragraph, from the literal and the origin alone. | wording |
| `library.tsx:2878-2888` | `definition.status === "approved" && governed` → `<ApprovalLifecycle origin={originOf(definition)} …>` | local-approval | Shows "Withdraw approval…" (:4369) and, in its confirmation, "Withdraw the approval of vN on this device?" (:4320) and "It was approved on this device; the withdrawal is recorded here." / "It was approved in the sample: …" (:4326). | wording |
| `library.tsx:2903, 2905` | `definition.status !== "approved" ? "Not approved: a draft" : isWithdrawn ? "Withdrawn on this device" : source === "sample" ? "Approved in the sample" : source === "device" ? "Approved on this device" : "Not approved"` | local-approval | Per-A2UI-version approval lines. For a final version the words come from `approvalSource`; without one it says "Not approved". | none |
| `library.tsx:2915, 3003` | `… reasons.some(r => r.kind === "protocol") && definition.status === "approved"` | presentation | Shows the "Approve vN for A2UI X…" block; its text (:2919, :3007) says "vN has no approval for any A2UI version on this device." when none is recorded. | none |
| `library.tsx:2957-2963` | `definition.status !== "approved" ? "No: it is a draft" : isWithdrawn ? "Withdrawn" : approvalSource(...) ? "Yes, for A2UI X: a person's decision in this browser" : "Not for A2UI X"` | local-approval | Project "Approved on this device" fact. Truthful without a source. With a source of `"sample"` (a packaged-origin or origin-less version in a project) it would still say "a person's decision in this browser"; I did not establish whether that combination can occur in a project. | needs-check |
| `library.tsx:3025` | `… r.kind === "safety" && definition.status === "approved"` → "vN is unchanged and can still be previewed here." | presentation | Safety note on a final version. | none |
| `library.tsx:3187` | `definition.status === "draft" ? "Details" : "Design"` | presentation | Tab label. | none |
| `library.tsx:3203` | `editable={definition.status === "draft" && governed}` | immutability | Element inspector editable flag. | none |
| `library.tsx:3234, 3244, 3247` | `definition.status === "draft" ? <editors> : <read-only>` | immutability | Design tab: editors vs "What it is". | none |
| `library.tsx:3338` | `definition.status === "draft"` → Examples tab panel | immutability | Examples editor exists for a draft only. | none |
| `library.tsx:3357, 3361` | `definition.status === "draft" && …` | check-standing | Checking / unchecked messages for a draft. | none |
| `library.tsx:3378` | `definition.status === "draft" && publishTab` → "Still a draft: passing checks does not approve it for agents. …" | presentation | Draft note. | none |
| `library.tsx:3383, 3397, 3420` | `!(definition.status === "draft" && !checkCurrent)` etc. | check-standing | When the results table, per-row fixes and the device record line are shown. | none |
| `library.tsx:3470` | `` `v${definition.version} · ${definition.status}` `` | presentation | Technical details row "Version": prints the raw literal ("v3 · approved"). | wording |
| `library.tsx:3534` | `layout === "narrow" && definition.status === "draft" && governed` | presentation | Phone sheet carries the next step for a draft. | none |
| `library.tsx:3603` | `{ status: v.status, sha: v.status === "approved" ? shas.get(key) : undefined }` | identity | Passed to `holdingOf` (connected/model.ts:471). | none |
| `library.tsx:3882 → 4282` | `approvedVersion` → "vN and every other approved version stay available." | presentation | Approve dialog bullet; "approved version" from `entry.approved` alone. | wording |
| `library.tsx:3884` | `definition.status === "approved" ? protocolsOf(definition).filter(…) : []` | local-approval | Other A2UI versions already approved, for the dialog; from the authority record. | none |
| `library.tsx:3896` | `confirm === "discard" && definition?.status === "draft"` | immutability | Discard dialog only for a draft. | none |
| `library.tsx:4112` | `definition.status === "draft" ? "Then run the checks." : "Create a draft to change it."` | immutability | Refusal next-step words. | none |

`library.tsx` contains no direct read of `stored.approved`, `versions.approved` or `approvedKeys`; it reaches the stored list only through `loadLibrary`/authoring. Its only read of `stored.*` is the record read status at :3526 (look-alike).

## 6. apps/composer/experimental, other

| file:line | expression | CLASS | what it does with the value | RISK |
|---|---|---|---|---|
| `design-system/destination.tsx:159` | `readRecord("versions", store).value.approved` | presentation | "In use" list for a component: latest version of each composition, names and numbers only. | none |

`apps/composer/experimental/shell/*`: no read of a definition's status or of the stored lists. `apps/composer/experimental/blocks-runtime.ts` reads block status only (Adjacent section).

## 7. apps/composer/app

No site. `apps/composer/app`, `apps/composer/lib` and `apps/composer/worker` do not read a composition definition's status or the stored lists (matches there are look-alikes or block status; see the last two sections).

## 8. Other

| file:line | expression | CLASS | what it does with the value | RISK |
|---|---|---|---|---|
| `e2e/a5-gate.ts:159` | `r.versions?.data.approved`, `r.drafts?.data.drafts` | serialization | Test helper: reads the project's raw localStorage records to find the newest composition id. Depends on the `versions` record's shape. | none |

`e2e/a5-gate.ts:171, 178` expect `data-standing="draft"` then `"device"` on the status button; that attribute is `standingOf(...).kind` (version-status.ts), so it is `"device"` only with a recorded device approval, and `"not-here"` for a final version without one.

<!-- MAIN-END -->

## Totals

Counted from the table rows in sections 1 to 8 (152 rows; a row that cites a short line range or two adjacent lines doing the same thing is one row). The origin ternaries, the adjacent block-status sites, the writers and the static copy are not counted.

| CLASS | rows | of which `none` | `wording` | `wording` (only once withdrawn) | `gate` | `needs-check` |
|---|---|---|---|---|---|---|
| immutability | 39 | 33 | 6 | 0 | 0 | 0 |
| local-approval | 16 | 8 | 7 | 0 | 0 | 1 |
| check-standing | 14 | 14 | 0 | 0 | 0 | 0 |
| eligibility | 6 | 5 | 0 | 0 | 1 | 0 |
| authority | 4 | 3 | 0 | 0 | 1 | 0 |
| presentation | 40 | 29 | 8 | 3 | 0 | 0 |
| serialization | 26 | 24 | 1 | 0 | 0 | 1 |
| identity | 7 | 7 | 0 | 0 | 0 | 0 |
| **total** | **152** | **123** | **22** | **3** | **2** | **2** |

| RISK | rows |
|---|---|
| none | 123 |
| wording | 25 (22 from the literal and origin alone, 3 only once withdrawn) |
| gate | 2 (both guarded; see Gate sites) |
| needs-check | 2 (`runtime.ts:209` draft superseded by a same-numbered stored final version; `library.tsx:2957-2963` "a person's decision in this browser" for a sample-sourced approval in a project) |

The 22 unconditional wording rows are 20 distinct user-visible places (items 1 to 20 under "Wording sites": item 1 covers three rows).

## Wording sites

Flat list of every row with RISK `wording`, with the exact user-visible string.

**From the literal (and at most the origin) alone:**

1. `apps/composer/experimental/workspace/version-status.ts:52-56, 59-60` — status sentence, first clause: "Approved on this device" or "Approved in the sample", then " · not for A2UI {protocol}" (or alone when the version asks for a private value). Reached from `factsOf` (`library.tsx:1318`).
2. `apps/composer/experimental/workspace/library.tsx:2771` — versions list: "Approved on this device" / "Approved in the sample".
3. `library.tsx:2871-2873` — "v{n} was approved on this device. It can’t change; a further change needs a new draft." / "v{n} came with the sample, approved in the sample. It can’t change; a further change needs a new draft."
4. `library.tsx:2460-2464` — version menu action "Withdraw approval of v{n}…" (and "Restore approval of v{n}…" once withdrawn).
5. `library.tsx:2878-2888` with `:4320, :4326, :4331, :4334, :4369` — "Withdraw approval…"; "Withdraw the approval of v{n} on this device?"; "It was approved on this device; the withdrawal is recorded here." / "It was approved in the sample: it is withdrawn on this device only, by a local record."; "Withdraw approval of v{n}"; "Keep it approved".
6. `library.tsx:3470` — Technical details: "v{n} · approved" (the raw literal).
7. `library.tsx:3882 → 4282` — approve dialog: "v{n} and every other approved version stay available."
8. `library.tsx:2266 → 4395` — "Its structure differs from the approved version."
9. `apps/composer/experimental/workspace/withdrawal.ts:38` (permits it) → `library.tsx:1546-1547` — "Approval of v{n} withdrawn on this device. v{n} itself is unchanged, and no other version is used in its place." / "Approval of version {n} withdrawn."
10. `apps/composer/experimental/workspace/promotion-panel.tsx:324-325` — "Every action from the block was resolved before this version was approved."
11. `apps/composer/experimental/workspace/element-inspector.tsx:189` — "This version is approved and cannot change. Create a draft to change what it shows."
12. `element-inspector.tsx:245` — "This version is approved and cannot change. Create a draft to change what this element does."
13. `apps/composer/experimental/workspace/project-agents.ts:79, 81, 86` — "In a new draft: add an example that reaches that state. An approved version is not changed." / "In a new draft: resolve what the block left open. An approved version is not changed." / "In a new draft: change the part it names. An approved version is not changed."
14. `apps/composer/experimental/workspace/discovery-panel.tsx:250` — badge "v{n} · Approved" (fallback only; not reached while library.tsx passes `standing`).
15. `apps/composer/experimental/workspace/authoring.ts:253` — "another tab approved a different v{n} on this device; reload to see it. Nothing was approved here" (shown as "Not approved: …", `library.tsx:1247`).
16. `apps/composer/experimental/workspace/runtime.ts:206` — loader issue "approved version {id}@{n} on this device was left out: {reason}" (`library.tsx:2248-2252`).
17. `packages/composer-core/src/compositions/versions.ts:50` — "draft v{n} of {id} is not newer than approved v{m}; a draft is numbered above every approved version".
18. `versions.ts:119` — "{id} already has draft v{d}; edit the draft, not approved v{n}".
19. `versions.ts:149` — "{id}@{n} is already approved; approved versions do not change".
20. `versions.ts:163` — "{id}@{n} is approved; approved versions are never discarded".

**Only once withdrawn (the literal plus the withdrawn flag; the words presume an approval existed):**

21. `version-status.ts:48` — "Approval withdrawn" / "Approval withdrawn on this device".
22. `library.tsx:2869-2870` — "v{n}'s approval is withdrawn on this device. v{n} is unchanged, and nothing may use it, in any A2UI version, until its approval is restored."
23. `apps/composer/experimental/workspace/gallery.ts:39` (→ `:49`) — "Not shown: its approval is withdrawn on this device."

**Static copy that assumes final means approved (not readers of the literal, so not in the table or Totals; found while reading, not an exhaustive list):**

- `library.tsx:1235` — "Draft v{n} discarded. The approved versions are unchanged."
- `library.tsx:4237` — "The approved versions are not affected. This cannot be undone here."
- `library.tsx:2219` — "To change a composition, choose “Create draft” on an approved version, …"
- `library.tsx:3528` — "Drafts or approvals saved on this device could not be read, so they are not shown." (the `versions` record called "approvals")
- `library.tsx:2309` — title "Run a simulated agent journey on this exact approved version" (shown only when eligible).
- `apps/composer/experimental/workspace/authoring.ts:270` — "The version is approved, but its approval for A2UI {v} could not be recorded ({reason}), so agents cannot use it yet."
- `apps/composer/experimental/workspace/authoring.ts:245, 251, 258` — "the approved version did not pass its own re-check, so nothing was approved"; "the versions approved on this device could not be read, so nothing was approved"; "nothing was approved: {reason}".
- `apps/composer/experimental/workspace/playground.tsx:306` — "{title} v{n} was approved on this device after this run started." (derived from a version becoming eligible, which needs an approval; it would be wrong only for a sample-origin version).

**Truthful already for a final version with no approval (for contrast):** `version-status.ts:60` short "Not approved for A2UI {protocol}" (list badges, gallery badges, version menu, the "Not yet" card badge); `library.tsx:2905` "Not approved"; `library.tsx:2963` "Not for A2UI {v}"; `library.tsx:2919, 3007` "v{n} has no approval for any A2UI version on this device."; workspace `eligibility.ts:96` "A person has not approved it for A2UI {v}. Passing checks at {v} does not approve it."; the connected words "Final on this device · not sent" (`connected/model.ts:622-626`, `connected/index.ts:152`).

## Gate sites

Every row with RISK `gate`, and what stands between the literal and the grant.

1. **`packages/composer-core/src/authority/eligibility.ts:71`** (agent eligibility; reached in the browser through `apps/composer/experimental/workspace/eligibility.ts:60`, `discovery.ts:55-58`, `library.tsx:776-786, 1352`). The literal is necessary, not sufficient: `eligible` is `findings.length === 0` (`eligibility.ts:92`), and a final version also needs
   - an available authority (`:72`);
   - not withdrawn, and an approval generation held by the caller that is not older than the latest withdrawal (`:74-80`, `record.ts:135-138`);
   - **a person's approval for the A2UI version in use** (`:83`, `:89` → `record.ts:168-177`): an entry in the record's `approvals` for this exact id, version, hash and A2UI version, recorded at or after the latest withdrawal (`record.ts:171-172`), **or** a packaged approval the caller passes, in its own A2UI version, only while never withdrawn (`record.ts:173-175`);
   - a current passing check of exactly this definition (`:84-85`);
   - no safety, promotion or transition finding (`:86-88`).

   In the browser the packaged approval is passed only for origin `"packaged"` (`workspace/authority.ts:101`, `PACKAGED_APPROVAL_PROTOCOL = "0.9.1"` at `:94`). So for a version with origin `"device"` the one thing between the literal and eligibility that a check cannot supply is an `approvals` entry in the IndexedDB authority record, written only by `approveVersion` (`authoring.ts:269`), `approveProtocolNow` (`library.tsx:1360`) or a restoration (`withdrawal.ts:82`, `:102`). For a version whose origin resolves to `"packaged"` nothing else is needed at A2UI 0.9.1 beyond a passing check and no withdrawal; see the next section for when an origin resolves to `"packaged"`.

   The approval generation is not a person's act: at load every version, of any status, is given one (`library.tsx:683`, `approvalGen` for every host).

2. **`apps/authority/src/project.ts:882`** (server upload). The literal admits the definition to the server's store as a candidate, nothing more. Approval on the server is a row in the `approvals` table: `standing` (`project.ts:768-780`) answers `approved` only for a row with current pins and toolchain epoch recorded at or after the latest withdrawal; the approve operation inserts that row (`project.ts:1012-1017`, restoration at `:1089`); publication requires `standing.state === "approved"` and the matching approval id (`project.ts:1167`); execution re-reads it (`execution.ts:756`). A packaged definition enters "in its final form, with no approval" (`project.ts:889-899`), and the comment at `:766` says a packaged approval never counts.

Not marked `gate`, listed so they are not missed:

- `packages/worker-runtime/src/authority-startup*.ts:28/28/33` select the literal `approved` but evaluate with `packagedApproval: null` and an empty record (`authority-startup.ts:35`), so nothing is eligible from the literal.
- `library.tsx:1348` (`approveProtocolNow`) lets a person record an approval for a final version; it is the person's own act and refuses while any non-protocol eligibility reason remains (`:1353-1358`).
- `library.tsx:2308` ("Test in Playground") requires `eligibility.value.eligible`, not the literal.
- Drawing a final version on the canvas or in a gallery card needs its own passing check and no withdrawal (`runtime.ts:266-270`, `gallery.ts:39-42`), never a person's approval; that is true of drafts too (previewed), so nothing is widened by the literal.
- `apps/composer/experimental/workspace/runtime.ts:209` (`needs-check`, not a gate): a stored final version silently supersedes a stored draft with the same `id@version`.

## Origin ternaries

The origin map is `LoadedLibrary.origin: Map<"<id>@<version>", "packaged" | "device">` (`runtime.ts:108`). Its only consumer that decides an approval is `browserPackagedApproval(origin)` (`workspace/authority.ts:101`): `"packaged"` → the packaged approval at A2UI 0.9.1, `"device"` → `null`.

**Exact form `origin.get(k) === "device" ? "device" : "packaged"`** (an absent entry becomes `"packaged"`):

| site | passed to | effect |
|---|---|---|
| `library.tsx:785` | `agentEligibility({ origin })` | Eligibility shown in the inspector for the version on screen. |
| `library.tsx:1273` | `approvedProtocols(authority, v, sha, origin)` in `protocolsOf` | Which A2UI versions count as approved (green badge via `approvedHere` :1276, versions list, dialogs). |
| `library.tsx:1278` | `originOf(v)` helper | Used at :1289, :1318, :2771, :2868, :2871, :2882. |
| `library.tsx:1350` | `agentEligibility` (:1352) and `approveProtocolChange(..., origin)` (:1360) | The approve-for-A2UI action. |
| `library.tsx:1537` | `withdrawApproval({ origin })` | Stored on the withdrawal entry (`record.ts:211-215`); `WithdrawalEntry.origin` is validated (`record.ts:83`, `storage.ts:303`) and I found no reader that decides anything from it. |
| `library.tsx:1559` | `withdrawApproval({ origin })` (Playground's withdraw) | Same. |
| `library.tsx:1583` | `restoreApproval({ origin })` | Used at `withdrawal.ts:102`. |
| `discovery.ts:57` | `agentEligibility({ origin })` | **Local discovery, the Agents view, the Playground and the agent simulation** all evaluate through this (`library.tsx:3569-3573, 3726-3730`). |

**Equivalents:**

| site | form | note |
|---|---|---|
| `library.tsx:1289` | `protocolApproval(authority, v, sha, line, originOf(v))` | `approvalSource`: "sample" when the answer's source is packaged. |
| `library.tsx:1318` | `originOf(v) === "device" ? "device" : "sample"` | `factsOf` → `version-status.ts:54`. |
| `version-status.ts:54` | `v.origin === "device" ? "Approved on this device" : "Approved in the sample"` | Wording site 1. |
| `library.tsx:2771` | `originOf(v) === "device" ? "Approved on this device" : "Approved in the sample"` | Wording site 2. |
| `library.tsx:2868` | `originOf(definition) === "device" ? "on this device" : "in the sample"` | Draft sentence. |
| `library.tsx:2871` | `originOf(definition) === "device" ? … : …` | Wording site 3. |
| `library.tsx:2882 → 4326` | `origin={originOf(definition)}`; `origin === "packaged" ? "It was approved in the sample: …" : "It was approved on this device; …"` | Wording site 5. |
| `withdrawal.ts:102` | `options.origin ?? "packaged"` | Default when a caller passes none (library.tsx always passes one). |
| `workspace/authority.ts:101` | `origin === "packaged" ? PACKAGED_APPROVAL_PROTOCOL : null` | The consumer: where the origin becomes an approval. Also behind `:107-108`, `:112-113`, `:121-122`. |
| `library.tsx:2263, 2266, 3899` | raw `origin.get(key)`; `origin === "packaged"` | Opposite default: an absent origin is **not** packaged here (packaged change notes; the discard dialog's "sample draft" wording). |
| `library.tsx:1325, 1336, 2343` | raw `origin.get(k)` passed to `connectedShort`, `approvedThere`, `viewOf` | → `connected/model.ts:110, 112`: `origin === "device" ? "device" : "sample"` (absent → "sample"); `:114` `here: origin !== undefined`. |
| `library.tsx:1359, 3062` | `e.protocol.source === "packaged" ? "in the sample" : "on this device"` | Words from the answer's source, which follows the origin. |

**Every place that sets origin values:**

| site | value |
|---|---|
| `runtime.ts:223-224` | New map; every packaged version (and, in the sample world, each sample addition, `:221`) → `"packaged"`. |
| `runtime.ts:225` | Every version from `versions.approved` and every stored draft → `"device"`. |
| `authoring.ts:72` | `createDraft` → `"device"`. |
| `authoring.ts:99` | `editDraft` → `"device"`. |
| `authoring.ts:126-127` | `discardDraftVersion` → entry deleted. |
| `authoring.ts:200` | `promoteBlockDraft` → `"device"`. |
| `authoring.ts:264` | `approveVersion` → `"device"`. |
| `authoring.ts:49-50` | `withLibrary` carries the map forward unchanged when none is given. |
| `conversion.ts:220` | `storeConversion` → `"device"`. |
| `new-composition.ts:120` | `createComposition` → `"device"`. |
| `connected/index.ts:45-69` (`adoptStored`) | **Sets nothing.** Versions adopted from the test authority join `loaded.library` with no origin entry (local-runner build only; `connected-off.ts:22` is a no-op elsewhere). |

Consequence, read from the code and not run: a version in the library with no origin entry is treated as `"packaged"` by every exact-form ternary above. For a version adopted at load (`library.tsx:663-666`, before the checks at `:673-681` and `approvalGen` at `:683`), local eligibility at A2UI 0.9.1 then needs only a passing check, no withdrawal and no safety finding, and the device's own evaluation is still drawn below the connected Agents view (`library.tsx:3619-3700`). A version adopted after load (`library.tsx:1028-1056`) gets no `approvalGen` entry, so it stays ineligible ("unheld"). Either way its device-side words would be the sample's ("Approved in the sample"), although connected the toolbar shows the authority's sentence instead.

Unrelated `origin` fields with the same name: the server's `definitions.origin` column, `"upload" | "packaged"` (`apps/authority/src/project.ts:40, 784, 903`); `ElementOrigin` in `compositions/structure.ts:146-156` and `library.tsx:1880-1887`.

## Writers of the literal (not readers; for completeness)

- `packages/composer-core/src/compositions/versions.ts:123` (`draft.status = "draft"` on fork), `:150` (`status: "approved"` in `approveDraft`).
- `packages/composer-core/src/compositions/conversion.ts:447`, `promotion.ts:177` (`status: "draft"` for a new composition).
- `apps/authority/src/project.ts:896` (`status: "approved"` on a packaged sample before storing).
- `apps/composer/experimental/workspace/sample-world.ts:52` (`d.status = "approved"` for the reviewed sample versions), `new-composition.ts:91` (`status: "draft"`).
- Probe documents: `packages/composer-core/src/compositions/schema.ts:342` (probe block `"draft"`), `apps/composer/experimental/workspace/storage.ts:289, 402` (probe sidecar `"approved"` / `"draft"`).

## Adjacent: block and blocks-sidecar status (same literal set, a different object; not counted)

Connected to compositions only through the 0.1 upcast (`compositions/load.ts:40, 64`, in the table).

- `packages/composer-core/src/blocks/schema.ts:93, 114` (types), `:187, :217` (zod enums).
- `packages/composer-core/src/blocks/eligibility.ts:69` (`sidecar.status !== "approved"` → `sidecar-not-approved`), `:70` (only blocks with `status === "approved"` are offered).
- `packages/composer-core/src/blocks/manifest.ts:132, 137` (a surface is verifiably a block only against an approved sidecar and an approved block).
- `packages/composer-core/src/blocks/provenance.ts:241` (`offered` needs both approved).
- `apps/composer/experimental/blocks-runtime.ts:628, 635, 636, 691` (`sidecarStatus`, `status`, `offered`, `usable[].status`).
- `apps/composer/app/views/settings-view.tsx:372` (prints `{b.id} ({b.status})`), `inventory-view.tsx:174, 203` (prints the sidecar and block status).
- `packages/block-bench/src/bench.ts:341, 343`, `live/preflight.ts:117, 119, 122`, `live/evaluate.ts:173` (reports "provisional" / "draft").

## Excluded look-alikes

One line each: what it is, why it is not the definition's status.

- `packages/composer-core/src/compositions/governance.ts:40, 247`; `blocks/phase.ts:67, 424`; `apps/composer/app/validation.ts:52`; `apps/composer/app/views/build-view.tsx:95-96, 465-466`; `packages/block-bench/src/bench.ts:269, 296` — gate status `PASS`/`FAIL`.
- `packages/composer-core/src/compositions/acceptance.ts:92-220`, `host.ts:236-724`; `apps/composer/experimental/workspace/commitments.ts:42-109`, `session.ts:150-589`, `playground.tsx:171-1081`, `library.tsx:3082-3087`; `apps/authority/src/execution.ts:168-1387`, `project.ts:237, 703-707`, `project-schema.ts:121-123` — commitment outcome status (`pending`/`succeeded`/…).
- `packages/composer-core/src/compositions/versions.ts:191-212`; `library.tsx:1253, 1412, 3422-3424` — `ApprovalState.status` of a stored check record (`none`/`current`/`needs-recheck`).
- `apps/composer/experimental/workspace/storage.ts:212, 425-463`, `appearance.ts:179`, `appearance-settings.tsx:52`, `authority.ts:148-149`, `authoring.ts:138, 251, 263`, `conversion.ts:206-207`, `conversion-links.ts:20`, `project-records.ts:27`, `runtime.ts:233, 261`, `library.tsx:3526`; `shell/journeys/place.ts:35-53` — `ReadResult.status` of a stored record (`ok`/`missing`/`malformed`/…).
- `packages/composer-core/src/compositions/promotion.ts:44-274`; `apps/composer/experimental/workspace/promotion-panel.tsx:196-338` — promotion mapping / constraint / row status (`mappable`, `blocking`, `to-resolve`, …).
- `packages/composer-core/src/tasks/completeness.ts:40-172`, `records.ts:50`; `playground.tsx:767-1149` — task completion status.
- `packages/composer-core/src/tasks/estimate.ts:18-175`; `apps/authority/src/tasks.ts:176-223`, `adapter.ts:36-38, 206-207` — sample business data: an estimate's status `"Approved"`.
- `packages/composer-core/src/tasks/hotel.ts:122, 218`; `apps/authority/src/execution.ts:1225` — tool output `status: "reserved"`.
- `packages/composer-core/src/tasks/catalog.ts:45`; `authority/eligibility.ts:33` — the eligibility finding **kind** named `"status"` (a label for the finding produced at `eligibility.ts:71`, not a read).
- `apps/authority/src/project.ts:768-777, 1012, 1167, 1232`, `execution.ts:756`; `apps/composer/experimental/workspace/connected/model.ts:44, 632-642`, `index.ts:163, 171`, `panel.tsx:315-428`, `connection.ts:328-532` — the **authority's** approval standing state `"approved"` (from approval rows), not the definition's literal.
- `packages/composer-core/src/authority/record.ts:149-200`, `eligibility.ts:89, 94`; `compositions/host.ts:285, 461-501`; `apps/composer/experimental/workspace/discovery.ts:125`, `session.ts:271`, `withdrawal.ts:95`, `library.tsx:1290, 1359, 3062` — booleans named `approved` on `ProtocolApproval` and on a host's `ApproveResult`.
- `apps/composer/experimental/workspace/authoring.ts:244, 276`, `library.tsx:1253, 1412, 1416` — `r.approved`: the definition `approveDraft`/`approveVersion` returned (a result field, not a stored list).
- `packages/composer-core/src/compositions/host.ts:313, 474` — host log event kind `"approved"`.
- `apps/composer/experimental/workspace/connected/model.ts:98, 610-617`, `index.ts:138, 149`, `panel.tsx:191` — `Place.kind === "draft"`, derived from the literal at `model.ts:110` (which is in the table).
- `library.tsx:429, 1369, 1384, 2329, 3882, 4251, 4279` — the approve dialog's `kind: "draft" | "protocol"` and the action id `"draft-approve"`.
- `apps/composer/experimental/workspace/version-status.ts:32`, `e2e/a5-gate.ts:171, 178` — `StandingKind` `"draft"` / `data-standing`, derived from the literal at `version-status.ts:47` (in the table).
- `apps/authority/src/internal.ts:89-124`, `index.ts:130-453`, `adapter.ts:123-308`, `agent/mcp.ts:171-212`, `project.ts:348-351, 1430-1440`; `apps/composer-runner/src/server.ts:184-378`, `demo.ts:104-126`; `apps/composer/experimental/workspace/connected/client.ts:18-75`, `connection.ts:213`; `packages/block-bench/live/preflight.ts:56-64` — HTTP status.
- `apps/authority/src/directory.ts:71-393`, `project.ts:240, 825`, `internal.ts:89` — person / tenant / project status (`active`, `disabled`, `invited`).
- `packages/composer-core/src/blocks/receipts.ts:280, 406`; `apps/composer/app/state.tsx:1769`, `views/build-view.tsx:338`; `shell/journeys/unkept.ts:39` — streaming progress status.
- `packages/composer-core/src/blocks/provenance.ts:11-257`; `apps/composer/app/views/preview-view.tsx:804-806` — provenance verdict status (`inert`/`refinable`/`unavailable`).
- `packages/composer-core/src/ledger.ts:265, 276` — a contract ledger path named `/status`.
- `packages/scenarios/src/registry.ts:36, 61, 93, 136` — scenario registry status `"ready"`.
- `apps/composer/app/views/settings-view.tsx:186-479` — connection-test status.
- `apps/composer/app/views/scenario-view.tsx:175, 180`; `shell/journeys/workspace.tsx:226` — the strings `"draft"` as a surface name / stage name.
- `apps/composer-runner/src/harness-page.ts:95` — a CSS class `.status`.
- `packages/composer-core/src/compositions/spike/evidence.ts` — spike script; reads only `host.approve(...).approved` and commitment status.
