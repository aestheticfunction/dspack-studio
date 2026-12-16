# D1.3a: composition portability plan

**Status, at A6.2's closure:** through Pilot A's PA-2 the owner accepted **P1, P2, P4 and P6**; P3 and P5 stay
deferred ([../functional/ROADMAP.md](../functional/ROADMAP.md), section 7.27). **P4, the reader's notice, is in
production as A6a**, closed at `1f44d45` ([../functional/A6a.md](../functional/A6a.md), section 17; roadmap section
7.29), one release before any writer of the section. A6.1, which saves nothing, is closed at `b0815a4`
([../functional/A6.1.md](../functional/A6.1.md), section 17; roadmap section 7.33). **A6.2**, the file's writer,
validator and stage-zero restore planner as unexposed pure functions, is **closed**: independently accepted (`adf2b09`, `85399eb`), merged at `fbe5a5e`
(aestheticfunction/dspack-studio#194) and verified on `main` and in production ([../functional/A6.2.md](../functional/A6.2.md),
section 19; roadmap section 7.36). It is not exposed: nothing in the product calls it, and the exporters still write
no compositions. A6.3, the restorer and the two entry points, is not authorized. Nothing else here is implemented or
authorized.

**A plan only. Nothing here is implemented or authorized.** In D1.3a a project's compositions are kept in this browser,
under the project's UUID, and nowhere else (DESIGN.md, sections 4 and 5). The workspace says so:

- in the list: "Kept in this browser for this project. The project's Export does not include compositions or their
  approvals."
- beside Approve: "Nothing sends it to a server or an agent, and the project's export does not include compositions."

**Corrected after the independent D1.3a review** ([../d13a-review/REVIEW.md](../d13a-review/REVIEW.md), section 14.2,
accepted by the owner). The shape is unchanged: an additive `compositions` section on format 0.1, always imported
into a new project, carrying no approval. Eight points the first version left open are now decided in sections 2, 3
and 6: the imported project's binding, finalized content without approval, the one-draft rule, how a hash is worded,
base-digest compatibility, unresolved promotion gates, an import report, and silent loss in older builds.

This plan describes how compositions could later travel with a project. It keeps D1.3a's rules:

- device approval is not server approval;
- nothing is silently overwritten, merged, renumbered or lost;
- no server persistence is assumed.

## 1. What travels today

`composerProjectExport` **0.1** (`apps/composer/app/project-portability.ts`) carries:

- the project's identity;
- its governed vocabulary: contract, mapping profile, preview registry and design system;
- two additive sections, `flows` and `blockProvenance`.

Builds that predate an additive section pass over it and drop it, so a file with one still imports, without that
section, into an older build. An import always creates a new project with a new UUID.

Compositions, their drafts, versions, device approvals, withdrawals and promotions are not exported.

## 2. The plan: an additive `compositions` section on 0.1

Following the `flows` and `blockProvenance` precedent (D1.2 review: "composition portability as an additive export
section"):

```
compositions?: {
  reference: "astryx" | "shadcn";            // the packaged design system the compositions are bound to
  baseSha256: string;                         // that reference's base digest when exported
  items: Array<{
    definition: CompositionDefinition;        // as stored: id, name, states, templates, data, examples
    contentHash: string;                      // the version's content hash, recomputed and compared on import
    promotedFrom?: { block, version, reference, source?: { surface, expansionDigest } };
  }>;
}
```

**What it carries:** each composition's versions as content (drafts and approved versions alike), its content hash,
and its Build provenance where it has one.

**What it never carries:**

- device approvals and withdrawals;
- check evidence;
- the device authority's records;
- any authority, publication or connection record;
- sessions, events and values;
- key material or synthetic credentials.

The record validators already refuse anything but compositions, check evidence and device decisions in a project's
records. The exporter reads only definitions, so the excluded kinds are never read.

**Two additions to each item**, from the review:

```
    finalized: number[];                      // the version numbers whose content is immutable (were approved when exported)
    unresolved?: PromotionReport;             // new: a copy of the exporting device's report; it can only keep a gate closed
```

`finalized` says which versions are immutable content. It is **not** an approval and is never read as one (section 3,
"Finalized content").

`unresolved` would be a **new serialized record**. *Corrected after the final review (B7):* the first version called it
"the report the device keeps today in its `promotions` record". It is not. The `promotions` record keeps the block, its
version, the reference and the source digest; the report is **re-derived from the source block** each time it is
needed, and never stored. So a travelling copy is only the exporting device's opinion. It can keep a promoted draft's
approval gate closed, but it can **never open one on its own**: on the receiving device the gate opens only when that
device re-derives the report from a block it holds and can verify, or when the items are resolved there.

### The receiving project's binding

Today an imported project has `source.kind: "imported"`, and Compositions is unavailable in it: "Compositions need a
packaged design system, shadcn/ui or Astryx … This project's vocabulary is imported or comes from a repository"
(`experimental/workspace/project-compositions.tsx`). Delivering compositions into it as it stands would put them where
they cannot be opened.

The import therefore gives the new project a **separate, explicit composition binding**, `{ reference, baseSha256 }`,
set only when the file's `compositions.reference` is one of the two packaged systems (`astryx`, `shadcn`).

- `source.kind` stays `"imported"`: the project's own vocabulary is still the file's.
- The compositions are checked and drawn with the packaged system named by the binding, exactly as a reference
  project's are today. The workspace keeps saying so ("checked and drawn with shadcn/ui as packaged").
- This is **not** support for arbitrary imported design systems. A file whose reference is anything else imports its
  project without the section, and the import report says why.

## 3. Import rules

| Case | Rule |
|---|---|
| Where it lands | Always a new project with a new UUID (the existing import rule), so the compositions land in an empty scope. Nothing in any existing project or the sample can be overwritten or merged |
| Binding | The new project gets the composition binding of section 2 only when the reference is `astryx` or `shadcn`. Otherwise the section is refused as a whole, with a reason, and the project imports without it |
| Approval | **None transfers**, and no export can carry server approval or publication status, now or later |
| Finalized content | A version listed in `finalized` arrives **immutable, with its number**, and reads **"Finalized · not approved on this device"**. It can be approved here after its checks pass here. The product never says it was approved elsewhere: the device cannot verify that. *Corrected:* the first version said "Approved on another device: not approved here". In the model, *finalized* (immutable content) and *approved* (a device decision bound to a hash) become separate facts; today a version in the approved list with no device approval reads "Approved on this device · not for A2UI 0.9.1", which would be false for imported content |
| One draft | At most one draft per composition, and it must be the highest version. A composition with two drafts, or a draft numbered below a finalized version, is refused **by name** with the reason. Nothing is renumbered |
| Hash | Each definition's content hash is recomputed. A mismatch refuses that composition, by name: "does not match its own hash". The hash proves the file is internally consistent, not who wrote it, so the product never says "verified". The others still import |
| Base digest | Equal to the packaged system's: import. **Different**: import the content, mark every version "Made with a different release of shadcn/ui (or Astryx); run the checks here", and allow no approval until a check passes here. Never refused silently, never passed silently |
| Promotion provenance | `promotedFrom` travels, but the receiving project holds neither the Build surface nor its example, so it cannot re-prove it. It reads "From a block, on another device: not verified here", unless the same file's `blockProvenance` and example verify on import. Whether `blockSchemaSha256` is part of that verification is decision P5 |
| Unresolved promotion gates | The receiving device decides the gate. Where the file's block provenance verifies here, the report is **re-derived from that block**, as on the exporting device. A travelling `unresolved` copy can only keep the gate closed: it never opens one, and an empty or missing copy is not evidence that nothing is left to resolve. A promoted draft whose report cannot be re-derived here keeps the gate **closed**, with the reason. The gate is never opened by default. *Corrected after the final review (B7)* |
| A version that does not validate in the receiving build | Kept and reported, never dropped (the existing loader behaviour) |
| Duplicate ids within the file | The file is malformed: refused with a reason, as malformed `flows` are today |
| Import report | Kept on the project, not only shown as a notice: each composition as imported or refused, with its reason, and the section's binding or why there is none. It survives a reload |
| An older build, or the default build | Format 0.1 gives older builds nothing to warn on, so they drop the section silently. One release **before** the exporter writes the section, the experimental and default builds' readers say "This file has compositions; this build does not keep them". The default-build change is its own decision (P4). The export screen states that older builds drop compositions |

## 4. Server persistence: not now

No server persistence is authorized, and this plan assumes none.

- When compositions are one day kept by a server, that is the authority's own state: approved definitions,
  publication, audiences, under its pinned gates.
- The device's export stays a device artifact. It can propose content to a server (a draft for review). It cannot
  carry or claim the server's approval or publication status.
- The server decides by its own checks and its own people.

That separation is the reason the export carries content and hashes, and no decisions.

## 5. Related, and not part of this plan

- **Duplicate** copies no compositions today (DESIGN.md, section 6). A later decision could copy them as content,
  under the same rule: no approval travels.
- **Two tabs, one project**: the last whole-record write wins (pre-existing). Portability does not change it.

## 6. Tests the implementation would need

- Round trip: export, import into a new project, then compare definitions and hashes byte for byte. No version is
  approved after import; finalized versions read "Finalized · not approved on this device" and cannot be edited.
- An imported project with a packaged reference opens Compositions through its binding; its `source.kind` is still
  `"imported"`. A file with any other reference imports without the section, and the report says why.
- A tampered definition is refused by name with "does not match its own hash", and the others import. The word
  "verified" appears nowhere in the import's output.
- Two drafts of one composition, and a draft below a finalized version, are each refused by name; nothing is
  renumbered.
- A different `baseSha256` marks every version with the release note, and Approve stays unavailable until a check
  passes here.
- A promoted draft with an `unresolved` copy arrives with its gate closed and the same items. A copy that lists nothing
  does not open the gate. A promoted draft whose report cannot be re-derived here arrives closed, with a reason.
- The import report is on the project after a reload.
- A shadcn section in an Astryx project file is refused as a section, and the project still imports.
- An export never contains approval, withdrawal, evidence, authority, session or credential fields. This is a
  structural assertion over the whole file, not a sample.
- Exporting a project whose composition id equals a connected Sample composition's id writes no authority field.
- The reader's notice: a build that does not keep compositions says so on import, rather than dropping them silently.
- The sample's records and other projects' records are byte-identical after an import (AC50's rule).

## 7. Decisions for the owner

| # | Decision | Recommendation |
|---|---|---|
| P1 | Which versions travel | All versions, as content. Finalized versions stay immutable; none is approved on arrival |
| P2 | Format version | Additive section on 0.1, as `flows` and `blockProvenance` were. Move to 0.2 only if a later section cannot be ignored safely by older builds |
| P3 | Whether Duplicate copies compositions | Not yet. Decide with P1, under the same no-approval rule |
| P4 | The reader's notice in the default build | Ship it one release before the exporter writes the section, as its own small default-build change |
| P5 | Whether `blockSchemaSha256` is part of verifying promotion provenance on import | Yes, if the block's schema travels in the same file; otherwise provenance reads "not verified here" |
| P6 | Separating *finalized* from *approved* in the model | Yes, before portability: imported content must be immutable without claiming any approval |
