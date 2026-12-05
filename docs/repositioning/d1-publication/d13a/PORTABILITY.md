# D1.3a: composition portability plan

**A plan only. Nothing here is implemented or authorized.** In D1.3a a project's compositions are kept in this browser,
under the project's UUID, and nowhere else (DESIGN.md, sections 4 and 5). The workspace says so:

- in the list: "Kept in this browser for this project. The project's Export does not include compositions or their
  approvals."
- beside Approve: "Nothing sends it to a server or an agent, and the project's export does not include compositions."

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

## 3. Import rules

| Case | Rule |
|---|---|
| Where it lands | Always a new project with a new UUID (the existing import rule), so the compositions land in an empty scope. Nothing in any existing project or the sample can be overwritten or merged |
| Approval | **None transfers.** A version that was approved on the exporting device arrives as content and reads "Approved on another device: not approved here". It can be approved here only after its checks pass here. No export can carry server approval or publication status, now or later |
| Hash | Each definition's content hash is recomputed. A mismatch refuses that composition, by name, with the reason. The others still import |
| Reference | The compositions' `reference` must equal the imported project's design system. Otherwise the section is refused as a whole, with a reason, and the project imports without it |
| A version that does not validate in the receiving build | Kept and reported, never dropped (the existing loader behaviour), as when a build's base contract changes |
| Duplicate ids within the file | The file is malformed: refused with a reason, as malformed `flows` are today |
| Numbering | Version numbers are kept as exported. There is nothing to collide with, because the project is new |
| An older build or the default build | The section is passed over and dropped, as `flows` is. The default build has no compositions. A later default build should say "This file has compositions; this build does not keep them" instead of dropping them silently |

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
  approved after import.
- A tampered definition (hash mismatch) is refused by name, and the others import.
- A shadcn section in an Astryx project file is refused as a section, and the project still imports.
- An export never contains approval, withdrawal, evidence, authority, session or credential fields. This is a
  structural assertion over the whole file, not a sample.
- The default build imports a file with compositions and drops the section, saying so.
- The sample's records and other projects' records are byte-identical after an import (AC50's rule).

## 7. Decisions for the owner

| # | Decision | Recommendation |
|---|---|---|
| P1 | Which versions travel | All versions, as content. None approved on arrival |
| P2 | Format version | Additive section on 0.1, as `flows` and `blockProvenance` were. Move to 0.2 only if a later section cannot be ignored safely by older builds |
| P3 | Whether Duplicate copies compositions | Not yet. Decide with P1, under the same no-approval rule |
