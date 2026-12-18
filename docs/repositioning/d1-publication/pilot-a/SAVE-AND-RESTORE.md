# Pilot A: saving and restoring a project with its compositions

**A bounded plan, and a prerequisite for Pilot A. Nothing here is implemented or authorized.** It takes the smallest
honest part of the composition portability plan ([../d13a/PORTABILITY.md](../d13a/PORTABILITY.md)) that Pilot A
needs, and leaves the rest of portability where the roadmap schedules it.

**Status, at A6.2's closure:** the owner **adopted** this plan and took its decisions PA-1 to PA-4 as recommended
(section 7; [../functional/ROADMAP.md](../functional/ROADMAP.md), section 7.27). **A6a**, section 3.3's notice, is
**closed**: accepted, merged at `1f44d45` and verified in production, in the default and the experimental readers
([../functional/A6a.md](../functional/A6a.md), section 17; roadmap section 7.29). **PA-4's order holds: the notice
shipped before the writer.** A6's architectural reconciliation (`2e8f105`) set three increments, and the owner's
decisions are in [../functional/A6-DECISIONS.md](../functional/A6-DECISIONS.md). **A6.1**, which makes today's
finalized, approval and draft states truthful and safe and saves or restores nothing, is **closed**: merged at `b0815a4`,
verified on `main` and in production, experimental only and not activated ([../functional/A6.1.md](../functional/A6.1.md),
section 17; roadmap section 7.33). **A6.2**, the saver, validator and stage-zero restore planner as unexposed pure
functions, has had its decision checkpoint (A6.2-D1 to A6.2-D6) and is **closed**: independently accepted (`adf2b09`, `85399eb`),
merged at `fbe5a5e` (aestheticfunction/dspack-studio#194) and verified on `main` and in production
([../functional/A6.2.md](../functional/A6.2.md), section 19; roadmap section 7.36). It is unexposed: nothing a
designer can reach saves or restores compositions. The restorer and the two entry points (A6.3) are not authorized. The text below is the plan as adopted, unchanged; A6a's reconciliation of it
against today's code is in A6a.md, sections 11 and 12.

| | |
|---|---|
| Why | Pilot A's second need: "a way to keep and hand back work … a plain 'save a copy of this project, with its compositions'" ([../v41-c5-review/REVIEW.md](../v41-c5-review/REVIEW.md) section 8.3) |
| Builds on | Today's project export, `composerProjectExport` 0.1 (`apps/composer/app/project-portability.ts`), and PORTABILITY.md's corrected rules |
| Facts | Read at `main`, `f0d1754` |
| Placement | After V6, F2 and the screen-to-composition conversion; before Pilot A (section 8) |

## 1. Three things that are not the same

| | **Pilot A save and restore** (this record) | **DSPack portability** | **Repository import** |
|---|---|---|---|
| What | One designer's project, with its screens, journeys and compositions, written to a file they keep, and read back into Composer | A design system and its compositions as an interchange format other tools can read and write, with versioned compatibility | Turning a design system's existing source repository into a contract and profile |
| Who reads the file | Composer | Composer and other tools | Not a file: a repository |
| Compatibility promise | The format version Composer writes today, with the rules below. No promise to other tools | A specification, a format version and a compatibility policy | Per framework and per repository layout |
| Scheduled | Before Pilot A | After V6, as roadmap capability work | After V6, as roadmap capability work |

Nothing in this record decides anything for the other two. Where a rule here would constrain them, it is marked as a
Pilot A choice that the broader programme may revisit.

## 2. What travels today, and what is missing

A project's data lives in this browser. Today's Export already writes most of it:

| Data | Where it lives | In today's file |
|---|---|---|
| Name and description | `composer.projects.v1` | Yes |
| Vocabulary: contract, profile, preview registry | `composer.project.vocab.<id>` | Yes |
| Kept screens | `composer.project.examples.<id>`, merged into the contract's `examples` on export | Yes, inside the contract |
| Journeys and their steps | `composer.project.flows.<id>` | Yes, `flows` (additive on 0.1) |
| How block screens were made | `composer.project.blocks.<id>` | Yes, `blockProvenance` (additive on 0.1) |
| **Compositions: versions and drafts** | The experimental workspace's records, under the project's id | **No** |
| Device approvals, withdrawals, check evidence | The same records | No, and never (section 4) |
| Preferences: appearance, onboarding, last view, panels | The workspace's own records | No, and not needed: they are this device's |

So Pilot A's gap is one thing: **compositions**. Everything else a designer makes already travels.

## 3. The plan

### 3.1 Saving

- **One additive section, `compositions`, on format 0.1**, exactly as PORTABILITY.md section 2 defines it: the
  packaged design system the compositions are bound to, its base digest, and each composition's versions and drafts
  as content, with each version's content hash, the versions that are finalized, and its block provenance where it
  has one.
- **Conversion provenance travels as provenance.** When the screen-to-composition conversion exists
  ([../v5/CONVERSION.md](../v5/CONVERSION.md)), a composition made from a screen carries its conversion record: the
  source screen, its digest and the conversion report. It describes where content came from. It never makes a
  version approved, and nothing on the receiving device treats it as evidence.
- **The writer reads definitions only.** Approval, withdrawal and evidence records are never read by the saver, so
  they cannot be written by mistake. A structural test asserts their absence over the whole file.
- **Unkept work is not saved.** A Build result that was never kept is not part of the project, and the save says so
  in one line: "Saves kept screens, journeys and compositions. Results you have not kept are not saved."

### 3.2 Restoring

| Rule | |
|---|---|
| **Always a new project** | A restore creates a project with a new id, as every import does today. It never overwrites, merges or renumbers anything in an existing project, the sample, or another project. The same name may appear twice in Projects; each shows its date |
| **No approval travels** | Every version arrives unapproved. A version that was finalized arrives immutable, with its number, and reads **"Finalized · not approved on this device"**. It can be approved here once its checks pass here. The product never says it was approved elsewhere |
| **Compositions open where they land** | A project saved from a packaged design system (Astryx, shadcn/ui) restores with an explicit composition binding to that system (PORTABILITY.md section 2), so its compositions can be opened. A project on any other vocabulary restores without the section, and says why |
| **A different release of the design system** | If the file's base digest differs from this build's packaged system (F2 changes shadcn/ui's), every version is marked "Made with a different release of shadcn/ui; run the checks here", and nothing can be approved until a check passes here. Never refused silently, never passed silently |
| **Integrity, not identity** | Each content hash is recomputed. A mismatch refuses that composition by name, "does not match its own hash". The others still restore. The word "verified" is never used: a hash says the file is consistent, not who made it |
| **Malformed content is refused by name** | Two drafts of one composition, a draft numbered below a finalized version, or duplicate ids. Nothing is repaired or renumbered |
| **Provenance is not re-proved** | Block and conversion provenance read "From another device: not verified here". A promoted draft whose open items cannot be re-derived here keeps its approval gate **closed**, with the reason. (PORTABILITY.md's verification of provenance, decision P5, is left to the broader programme) |
| **A short summary that stays** | After a restore, the project keeps one record: how many screens, journeys and compositions arrived, and each refusal by name with its reason. It survives a reload |

### 3.3 An older build, and the default build

A build that does not keep compositions drops the section, because format 0.1's additive sections are ignored by
older readers. So a file opened in the default build would silently lose its compositions. **One release before
the saver writes the section**, the default build's reader says so instead: "This file has compositions; this build
does not keep them." That is PORTABILITY.md's decision P4, and a small default-build change of its own.

### 3.4 Where it is in the product

V6 places the project's actions in the project chip's popover ([../v6/V6.0.md](../v6/V6.0.md), section 9, and its
decision O6). Saving lives there, and restoring lives beside New project on the Projects page, where Import is today.
The names are an owner decision (section 7). Nothing changes in V6 itself.

## 4. What a saved copy never contains

- device approvals, withdrawals and check evidence;
- any authority, publication, audience or connection record, and any approval or publication status of any server;
- sessions, events, typed values, sensitive values, commitments;
- key material, agent credentials or any synthetic credential;
- this device's preferences.

A device export cannot transfer server approval or publication status, now or later.

## 5. What this record does not do

- **No format 0.2**, and no compatibility promise to other tools. That is DSPack portability's.
- **No import of a design system** from a DSPack file or a repository.
- **No Duplicate with compositions** (PORTABILITY.md, decision P3).
- **No server persistence, sync or sharing.** A copy is a file the designer keeps. Two copies restored are two
  projects, never one.
- **No implementation.** It waits for its own authorization.

## 6. Tests the implementation would need

1. **Round trip.** Save a project with kept screens, a journey of at least twelve steps, a composition with a
   finalized version and a draft, and one made from a block. Restore it into a fresh browser profile. Screens,
   journeys and definitions are byte-identical; content hashes match; nothing is approved; finalized versions read
   "Finalized · not approved on this device" and cannot be edited.
2. **No approval, structurally.** The whole file has no approval, withdrawal, evidence, authority, publication,
   session, value or credential field. The assertion is over every key, not a sample.
3. **Nothing else changes.** The sample's records and every other project's records are byte-identical before and
   after a restore.
4. **Binding.** A saved shadcn/ui or Astryx reference project restores with its compositions openable. Its own
   vocabulary is still the file's.
5. **Release difference.** A file whose base digest differs marks every version and keeps Approve unavailable until
   a check passes here.
6. **Refusals by name.** A tampered definition, two drafts, and a draft below a finalized version are each refused by
   name; the rest restores; the word "verified" appears nowhere.
7. **Closed gates stay closed.** A promoted draft whose open items cannot be re-derived arrives with its gate closed
   and the reason.
8. **The summary survives a reload.**
9. **The default build's notice.** A file with compositions, opened in the default build, says that the
   compositions are not kept.
10. **Unkept work.** A result that was not kept is absent from the file, and the save's sentence says so.

## 7. Decisions for the owner

| # | Decision | Recommendation |
|---|---|---|
| PA-1 | Adopt this bounded plan as Pilot A's save and restore, distinct from DSPack portability and repository import | Adopt |
| PA-2 | PORTABILITY.md's decisions it depends on: P1 (all versions as content), P2 (additive on 0.1), P4 (the default build's notice first), P6 (finalized separated from approved in the model, before any restore) | Accept the four. Leave P3 and P5 to the broader programme |
| PA-3 | The words | "Save a copy…" in the project chip; "Restore a copy…" on Projects, replacing Import's place. Export catalog stays a Design system action |
| PA-4 | Placement | After V6, F2 and the conversion; before Pilot A. P4's notice ships one release earlier |

## 8. Placement

| Before | Why |
|---|---|
| V6 | V6 gives the project's actions their place (the chip) and settles Build's kept and unkept work |
| F2 | F2 changes shadcn/ui's contract digest. A copy saved before F2 and restored after it must take the release-difference path, and that path is tested against a real change |
| The conversion | Its provenance travels (3.1). The field can be reserved earlier, but the copy is not complete for Pilot A until conversions exist |
| After this, Pilot A | With the model-access decision, B5, and the activation and participant decisions |
