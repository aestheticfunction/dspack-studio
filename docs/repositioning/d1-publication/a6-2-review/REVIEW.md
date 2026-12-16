# A6.2 · Independent acceptance review of the portable file contract

Candidate `22996f4ed64814e23bec20a39cab38fc99531ede`, draft pull request aestheticfunction/dspack-studio#194, against
`main` `b0815a4af501150509f36ed8f4028bd027f08ea9`. Reviewed 2026-12-16 in isolated worktrees. The candidate, the pull
request, production and every earlier record were read and not changed.

## 1. Verdict

**ACCEPT — ready for product-owner merge authorization.**

| | |
|---|---|
| Blocking | **None** |
| Should-fix, not blocking | **SF-1** an accepted definition can be planned differently from what its content hash covers (hand-made files only; an owner decision, to be settled before A6.3). **SF-2** four corrections to the written record, for the closing commit |
| Optional | O-1 to O-4 |
| Inherited, unchanged by A6.2 | I-1 to I-6 |
| Deferred to A6.3 and later, all still recorded | The seven before-A6.3 checkpoints and the retained items (section 15) |

The acceptance is of what A6.2 is: seven pure, unexposed modules, their tests and fixtures. It does not accept SF-1's
behavior as the contract's final word. **Merging is safe as the code stands because nothing can reach the planner; it
should be accompanied by recording SF-1 as an eighth before-A6.3 checkpoint.**

### 1.1 Why

1. **The six decisions and the three departures are implemented as accepted**, and nothing earlier is reopened. Every
   row of the F1 to F34 matrix holds under this review's own probes, which share no code with the candidate's tests
   (about 1,200 checked rows; `probes/output/`).
2. **The hash form is the specified one.** A serializer written for this review in Python, and the specification's
   text run in Chromium 158, reproduce all 17 vectors and every hash of the four committed sections, and agree with
   the candidate's `hash.ts` on 50 further cases. Non-finite numbers are refused by all of them and never hashed as
   `null`.
3. **Every saver-written definition arrives exactly as saved.** For 31 stored definitions assembled for this review, the
   planned record without `status` serializes to the bytes the file holds, survives the real storage writers and
   readers unchanged, and saves again to the same hashes.
4. **The boundaries hold with the real modules, and the detectors were shown to work.** The saver reads exactly four
   records and writes nothing. The planner, with the default receiving environment, touches no storage, network,
   clock, randomness or authority. Twenty-seven negative controls fire.
5. **Nothing is exposed.** No file outside the new directory imports or names it; none of it is in any of the three
   built artifacts; the default artifact is main's, byte for byte, apart from per-build values; production is on
   `095857fd`.
6. **The tests are real.** The failing-first state reproduces (238 tests, 220 failed, 18 passed, 0 skipped). No
   assertion was weakened afterwards. All 31 scratch mutations fail the candidate's own tests.

### 1.2 The one substantive finding, in short (SF-1)

The planner returns the **record parser's reading** of each definition. For a file the saver wrote, that reading is
the file's content. For a hand-made file whose hashes were recomputed, it can differ in content, silently: an own
`__proto__` member at the top of a free-form record is dropped (the candidate reports this, C12), and **surrounding
whitespace in a state's title, a state's description and a scenario's title is trimmed (the candidate does not report
this)**. The file is accepted, nothing is refused or noted, and the plan reports the file's `contentHash` beside a
record that hash does not describe.

The candidate implements the accepted disposition matrix as written: its row for `definition-unrepresentable` names
only a definition the parser **refuses**. The behavior is nonetheless at odds with the plain words of the accepted
architecture ("a definition is never changed by travelling"; "what it cannot represent is refused by name") and of
SAVE-AND-RESTORE.md ("nothing is repaired"). A refusal at the portability boundary needs no change to the
foundational parser. Because it would add a disposition to an accepted matrix, it is the owner's decision, not the
implementer's and not this review's. Section 8 gives the reproduction, the locations and the smallest correction.

### 1.3 The strongest case against accepting, and why it does not prevail

*Against:* A6.2 **is** the contract. Once merged, its dispositions are what A6.3 is built on; changing one later is a
contract change. The correction is three lines in a file this pull request adds. The candidate's test of the
`__proto__` case asserts the lossy output, so the suite would defend the behavior. And the candidate's own
enumeration of the lossy cases is incomplete. This project has corrected should-fix findings before merging before.

*Why ACCEPT stands:* the finding needs an owner decision that this review cannot make and the implementer correctly
did not make (A6.2-D2: "stop and report"). No saver-written file, no gate, no approval and no stored record is
affected. Nothing invokes the planner, and nothing can until A6.3, which is separately authorized and already has a
list of safety checkpoints that must be settled first; the inherited promotion-record weakness is handled in exactly
that way. A characterization test that records lossy behavior is not treated here as proof that the behavior is
acceptable: it is the reason the finding exists. If the owner prefers the contract's dispositions to be final at
merge, the correction in section 8.5 is small enough for a targeted correction first; either order is sound.

## 2. How to read this record

Each statement carries the kind of evidence behind it:

| Tag | Meaning |
|---|---|
| **[E]** | Independent execution by this review: its own probes, scripts, builds and runs, with outputs in this folder |
| **[CI]** | Read from the job logs of the named CI run, not rerun |
| **[S]** | Source or record inspection only |
| **[U]** | Not verified; an assumption or someone else's statement |

Folder map: section 18. What was not done: `LIMITATIONS.md`. Where the candidate's record and the findings differ:
`DISCREPANCIES.md`.

## 3. Identities and preservation

Verified before reviewing and again at 2026-12-16T12:42Z, immediately before the verdict; the two readings agree
(`identity/identities.txt`). **[E]**

| Identity | Value | |
|---|---|---|
| Candidate | `22996f4ed64814e23bec20a39cab38fc99531ede`, head of `claude/brave-shannon-6qog9s` | as given |
| PR #194 | open, **draft**, not merged, head `22996f4`, base `main` `b0815a4`, 12 commits, 145 files | as given |
| `main` | `b0815a4af501150509f36ed8f4028bd027f08ea9` | as expected |
| A6.2 architecture checkpoint | `0268b9bbab4dbee56af0b3a75e72db1c615335e4`, head of `claude/zen-cerf-guson4` | as given |
| Original architecture checkpoint | `2e8f1058e28577860e630dd525586b5612c45b41` | resolves |
| A6.1 closure commits | `fce251ae408b262defb2e461a96990e7d62529eb`, `f2472f5d89e3cb77136b439bed1325bd1ea37158` | resolve; the first two commits of this PR |
| Final A6.1 review | `e8ee0fe02efb91eadcf4dd4b90a55e5f49604303` | as given |
| Failing-first / implementation | `fe24277ea18d1a4e92ca49ecf096db1b462fd18c` / `02dbf8f10947c6cb2b3c92340974ba51efc4a0fe` | resolve |
| Browser vectors / isolation evidence | `3ce2d3d5129b51bacd239c2a3faa799ae59e0cd8` / `58f2134a69add454052b2ca645aeb143d468bbc7` | resolve |
| Earlier verified head | `2bb06e5f8d545d88907c910078bb2ac8a166d22c`; the two later commits are documentation only | resolves |
| Earlier CI / exact-head CI | 49756048822 (at `2bb06e5`) / **49763870881, attempt 1, at `22996f4`**, both success | as given |
| Emitter / generator / runtime | 0.10.0 / 0.7.1 / `r1a-3`, read from the installed packages and the source | as given |
| Production | deployment `02187a2f-5587-4c74-b118-1d7619f5391c` serves version `095857fd-06f3-411c-b9b1-7842ee16b8c4` at 100%. This PR's two uploads are previews under a branch alias, not deployed | as given |

Preservation (`identity/earlier-reviews-and-checksums.txt`, `scope/scope-and-protected-files.txt`) **[E]**:

- **Both architecture records and their evidence are unchanged.** `A6.2-ARCHITECTURE.md` and its evidence folder are
  the same blob and tree at the candidate and at `0268b9b`; `A6-ARCHITECTURE.md` and its evidence are the same at the
  candidate, `main` and `2e8f105`.
- **A6.2 architecture evidence: 23 tracked files, 22 of 22 checksums valid.** Original architecture evidence: 22
  files, 21 of 21.
- **The final A6.1 review: 56 tracked files, 55 of 55 checksums valid**, and its tree at the candidate is its tree at
  `e8ee0fe`.
- **Every earlier review is unchanged.** All 34 review folders on `main` have the same tree at the candidate. All 29
  `SHA256SUMS` files in the repository verify.
- **The candidate adds exactly 21 files outside documentation**, all under `apps/composer/experimental/portability/`:
  7 modules, 8 test files, `test-world.ts` and 5 fixtures. Otherwise 116 documentation files are added and 8 are
  modified (additions only in `A6-DECISIONS.md`).
- **No existing production source or test file changed.** Thirty protected files and seventeen directories
  (`.github`, `packages`, `e2e`, `apps/web`, `apps/agent`, `apps/authority`, `apps/composer-runner`,
  `apps/composer/app`, `scripts`, `lib`, the experimental workspace, the packaged compositions, blocks and design
  systems, the protocol check and S3) have the same blob or tree at both commits, the lockfile included.

## 4. Governing records, and the skill packs

Read in full: `A6.2-ARCHITECTURE.md`, `A6.2.md`, `A6-DECISIONS.md` section 8, the architecture's fixtures, vectors
and independent serializer. Read in the parts that bear on A6.2: `A6-ARCHITECTURE.md` (sections 4, 7, 8.1, 11.2,
12.2), `A6.1.md` section 17, `A6a.md` sections 4, 12 and 12.1, `ROADMAP.md` 7.33 and 7.34, `SAVE-AND-RESTORE.md`
sections 3 and 4, `PORTABILITY.md` sections 2 and 3. Inspected in the code: the storage readers and writers, the
definition parser and its schema, the promotion gate, the packaged bindings and the shared project parser. **[S]**

**The architecture prototype was not used as an oracle.** Its fixtures and vectors are inputs; every expected value
in this review was recomputed by code written for it.

Three skill packs were read as text at pinned revisions; nothing was installed or run. Revisions, file digests and
what each contributed are in `skills/revisions.md`. The contribution that mattered most: "never accept a golden that
records wrong output" turned the candidate's characterization of C12 into probe 3a, which found the undisclosed
half of SF-1.

## 5. The implementation boundary

All seven modules, their eight test files, the test world and the five fixtures were read. **[S]**

| Decision | Where | Standing |
|---|---|---|
| A6.2-D1 integrity | `hash.ts`, `validate.ts` | Implemented as specified; the three undetected changes are characterized, not hidden (section 6) |
| A6.2-D2 serialization | `hash.ts`, `contract.ts` | Implemented; non-finite and unsafe numbers refused on both sides |
| A6.2-D3 design-system identity | `validate.ts`, `plan.ts` | Implemented; exact name match, release difference reported and never a refusal |
| A6.2-D4 refusal granularity | `validate.ts` | The matrix as accepted; see SF-1 for a case the matrix does not name |
| A6.2-D5 saving | `save.ts` | Implemented; four records, stops and qualifications as decided |
| A6.2-D6 release history | `history.ts` | Implemented |
| Departure 1: no change to `app/project-portability.ts` | — | The file is main's blob; the planner reads the section from the same text the shared parser accepted |
| Departure 2: a malformed promotion entry refuses the whole composition | `validate.ts` | Holds, finalized versions included |
| Departure 3: a save stops when content or gate-relevant provenance cannot be faithfully represented | `save.ts` | Holds |

**Nothing invokes it.** An import graph built with the TypeScript parser over 741 source files finds no file outside
the directory that imports or names it; the text search agrees (0 files; 14 inside as a control). The modules' value
imports from outside the directory are exactly: `validate.ts` → composer-core's `exampleSourceProblems`,
`CONVERSION_DIGEST_FORM`, `parseCompositionsSidecar`; `plan.ts` → `compositionPins`, `parseProjectImport`; `env.ts` →
`bindingFor`, `definitionIssues`. `save.ts` imports storage **types** only. No module names a storage writer, an
authority function, `localStorage` or `indexedDB`. **[E]** (`scope/import-graph.txt`)

**The exporters still write no compositions.** The one call site of the project exporter (`app/state.tsx`, unchanged)
passes name, description, vocabulary, date, flows and block provenance. **[S]**, and the experimental browser suite,
which exercises the export, passes at the head **[CI]**.

## 6. D1 and D2 · Integrity and serialization

**Reproduction.** **[E]** (`integrity/`)

| What | By | Result |
|---|---|---|
| The 17 deterministic vectors | A serializer written for this review in Python (`independent_serializer.py`) | 17 of 17 |
| Every hash of the committed sections (12 content hashes, 7 item hashes) | the same | 19 of 19 |
| The architecture's own files and sections | the same | 16 of 16 and 19 of 19; the four section fixtures are byte-identical to the architecture's |
| 50 further cases chosen for this review (`hash-cases.json`) | Python against the candidate's `hash.ts` in Node | 46 agree; 4 non-finite cases refused by both |
| Vectors, cases and all four sections | Chromium 158: the specification's text, and the candidate's `hash.ts` bundled | 134 rows hold (`chromium.output.txt`) |

**The item manifest** is exactly `{composition, versions: [{version, contentHash}], finalized, promotedFrom ?? null,
convertedFrom ?? null}`, in that member order, checked by recomputing each committed item hash from a manifest built
by hand (`probes/output/p1c-item-manifest.txt`). **Hashes are taken over the value `JSON.parse` returns, before the
definition parser sees it** (`validate.ts`: the content and item hashes are checked before `parseDefinition` runs;
confirmed by probe 3a, where a hash covers content the parser then drops). **[E]**

**Exercises.** Each row is a file changed by this review and planned by the candidate (`probes/output/p1b`, `p2c`,
`p2e`, `p2f`). **[E]**

| Change | Result |
|---|---|
| A definition changed by one character | `content-hash-mismatch`, naming the version; the other compositions are planned |
| A version removed; versions reordered | `item-hash-mismatch` |
| `finalized`: a number removed, the draft's number added | `item-hash-mismatch` |
| Promotion provenance removed, substituted, re-versioned; conversion provenance removed or changed | `item-hash-mismatch` |
| Whitespace and line endings (LF, CRLF, tabs, indentation), number respellings (`2.50e1`, `1E2`), escape respellings (`A`, `\/`) | The hashes hold |
| Top-level and nested keys reordered; an array reordered | Refused as changed |
| Integer-like object keys | Hash in ECMAScript's order (ascending integers first), in all three implementations |
| Duplicate JSON members | The last wins, as `JSON.parse` specifies; hashed accordingly |
| Lone surrogates; NFC against NFD | Preserved as written; NFC and NFD hash differently (no normalization) |
| Negative zero | Written `0`, as `JSON.stringify` specifies; documented by the candidate |
| `1e400`, `-1e400`, at any depth, provenance entries included | `number-not-representable`, before any hash. **Never hashed as `null`**: the hash of `[1e400]` is refused and is not the hash of `[null]` |
| Version numbers, `finalized` entries and a promotion's version beyond 2^53 | `version-number-invalid`, `finalized-malformed`, `promotion-malformed` |

No canonical hashing was introduced and no runtime hash changed: `compositionPins` and the conversion digest are
untouched modules. **Safari and Firefox were not exercised and remain unverified.** **[U]**

**The accepted limitations, characterized** (`probes/output/p6b-accepted-integrity-limits.txt`). **[E]** These were
accepted by the owner and are not defects.

| Limitation | What happens | The control that shows what **is** detected |
|---|---|---|
| A whole item deleted | Accepted; the rest plans. May be accidental | A file cut short is refused whole |
| Valid-looking section metadata changed (base digest, history, flag) | Accepted | Metadata that is not valid-looking refuses the section |
| Items reordered | Accepted | An item's **versions** reordered: refused |
| Content altered, hashes recomputed | Accepted | Altered without recomputation: `content-hash-mismatch`; only the content hash recomputed: `item-hash-mismatch` |
| Promotion provenance removed, item hash recomputed | Accepted; no entry planned; the gate does not apply | Removed without recomputation: `item-hash-mismatch` |

**No planner result implies more than it knows.** The report's only state is `"planned"`. No report, refusal code or
module string says verified, authentic, trusted, complete, approved or valid. The letters "approv" occur in the
modules only as the legacy status literal the planner puts back from `finalized`. **[E]**

## 7. D3 and D4 · Validation, compatibility and refusal

The complete disposition matrix of the architecture's section 8 was exercised against the real, unchanged shared
project parser: 465 rows across file, section and composition levels (`probes/output/p2a` to `p2h`). **[E]**

| Requirement | Standing |
|---|---|
| Whole-file refusal remains the shared parser's decision | Holds: 26 file-level rows; the refusal is the parser's own sentence, untouched |
| A section-level refusal leaves an unbound project plan | Holds: 104 rows; screens and journeys are planned, `binding: null`, no composition record planned |
| Valid items survive another item's refusal | Holds |
| **Every** duplicate item is refused, including where only one is otherwise valid | Holds, two and three duplicates; duplicates are found before any item is selected |
| A hash mismatch is distinguished from a rule failure | Holds: distinct codes, hashes before rules |
| A legacy `status` in a travelling definition | Refused |
| Finality and version rules | Two drafts, a draft below a finalized version, duplicate numbers, a `finalized` number with no version: each refused |
| A representable but locally unopenable definition | Retained: `opens: false`, `identity: null` |
| A malformed conversion entry | Dropped and named; its composition stays |
| A malformed promotion entry | Refuses the whole composition, finalized versions included |
| A promotion naming a block this build lacks | Planned as written; loaded from the planned records, the gate is closed |
| Fabricated approval and authority records, at file, section, item, version and definition level | Refused at the level they appear, or ignored by the shared parser at the outer level as it always has; **none enters a planned record** (40 rows) |

**Both packaged design systems**, and **the genuine pre-F2 and post-F2 shadcn/ui releases in both directions**
(`probes/output/p6c-pre-and-post-f2.txt`). The pre-F2 vocabulary, profile and blocks are the files at the parent of
the F2 commit `92eac91`, not a reconstruction. **[E]**

| Direction | Result |
|---|---|
| A pre-F2 copy (base `992b51b8…`) planned in this build (`17f6d6d6…`) | Accepted and bound; every version opens; release reads "packaged version different, upstream version same, format same"; both digests are in the plan; nothing refused |
| This build's copy planned under the pre-F2 contract | Accepted; every version planned and opens, the ones using F2's `actionVariant` included (the existing loader does not judge props: R-1 in `DISCREPANCIES.md`); a definition with an unknown `purpose` is kept unopened |
| A vocabulary that differs in version, format label or base digest alone | Never refused for it |
| A vocabulary that shares only the name `shadcn/ui` | Accepted and bound. **A matching name establishes neither authenticity nor support for an arbitrary design system**; the compositions are planned against the receiving build's packaged contract, as D3 decides |
| Another name, or none | `vocabulary-other-system` / `vocabulary-unnamed`; the project is planned unbound |

**The released A6a reader** says "present" for every non-empty section the saver writes and "empty" for a bound
project's `items: []`, the agreed behavior (`probes/output/p2h-a6a-reader.txt`). **[E]**

## 8. Parser normalization and planned-record compatibility (C1 to C12)

### 8.1 C1 to C10

Each was checked against the owner's decisions and exercised. **[E]** C1 (a 23rd code, `number-not-representable`,
before any hash) and C2 (safe integers on both sides) implement D2's qualifications. C3 and C4 keep "shape, hashes,
rules" and name each changed version. C5 (`promotedFrom: null` is malformed) is the stricter reading. C6 keeps file
text out of refusals. C7 gives the saver what its self-check needs. C8 makes a carried flag a qualification. C9
reduces the planner's seams to one. C10 carries `blockProvenance` as the existing import does. None reopens a
decision.

### 8.2 C11 and C12, reproduced

`probes/output/p3a-hashed-against-planned.txt` compares, for 35 hand-made files, the definition the content hash
covers with the definition that is planned. **[E]**

| What the file holds | Disposition | Planned against hashed |
|---|---|---|
| An own `__proto__` member at the top of a scenario's data, a template, a data spec, a parameter spec or an action's payload | **Accepted** | **Content dropped**: the member and everything under it. Reported by the candidate (C12) |
| Surrounding whitespace in a state's `title`, a state's `description` or a scenario's `title` | **Accepted** | **Content changed**: trimmed. **Not reported by the candidate** |
| `__proto__` nested below the top of a free-form record | Accepted | Equal: the parser keeps it |
| `__proto__` at the top of the definition or in a state, guard or scenario | `definition-unrepresentable` | — |
| A defaulted member omitted (`parameters`, `data`, `inputs`, `actions`, `scenarios`) | Accepted | Form only: the default is added |
| Top-level or strict-object members in another order | Accepted | Form only: schema order |
| Free-form members in another order, integer-like keys, negative zero, number respellings, lone surrogates, NFD text, duplicate members, long text, nested arrays | Accepted | Equal |

### 8.3 The five questions

**Is any ordinary saver-written definition affected? No.** The saver reads through the storage reader, which runs
the same parser, so what it writes is already the parser's output. Shown three ways: 16 Astryx and 15 shadcn/ui
stored definitions assembled for this review (17 A3 conversions of real examples, 6 promoted blocks, 6 packaged
compositions and 2 with A4-authored data) each plan to a record that serializes, without
`status`, to the bytes the file holds; each survives the real storage writer and reader with equal content; and each
saves again from the receiving side to the same content hashes (`p3c`). Composer's own writer cannot store a
`__proto__` member: it stores the validator's rebuilt value (`p3d`). **[E]**

**Is other representable content silently dropped or altered? Yes: the three trimmed fields**, and nothing else
found. The enumeration is from the schema as it stands and 35 cases; it is not a proof over all inputs
(`LIMITATIONS.md` L-12). **[E]**

**Which normalizations are legitimate existing parser behavior?** Defaults and member order: they change a
definition's form and nothing a designer authored, and the loader's output is the same. They are why a hand-made
file in another form is not a fixed point, and they are harmless. Dropping a data member and trimming a string
change content. Both are also existing behavior of the foundational parser, on `main` today, and A6.2 did not
introduce them (I-1). **[S]**

**Does materially lossy parsing violate the accepted preservation guarantee?** For everything the saver writes, the
guarantee holds without exception. For a hand-made file, the planner's behavior is at odds with the accepted
architecture's plain words, while conforming to the accepted matrix:

| Accepted text | Standing for a hand-made file with a dropped member or a trimmed string |
|---|---|
| `A6-ARCHITECTURE.md` 7.2, rule 1: "A definition is never changed by travelling" | Changed on arrival |
| Rule 9: "what it cannot represent is refused by name" | Storage cannot hold it as written; it is accepted, altered |
| `SAVE-AND-RESTORE.md` 3.2: "Nothing is repaired or renumbered" | Silently normalized |
| `A6-ARCHITECTURE.md` 8.1: the travelling definition is "the definition as its parser holds it, WITHOUT `status`" | The file's definition is not as the parser holds it; the natural check of that sentence is the fixed-point rule of section 8.5 |
| A6.2-D1: the hashes "establish that serialized content matches within their defined coverage" | True of the file; the plan reports that hash beside a record it does not describe |
| `A6.2-ARCHITECTURE.md` section 8, the matrix row: "A definition this build's parser refuses … `definition-unrepresentable`" | **Implemented exactly.** The row does not name a definition the parser accepts and alters |

So: not a violation of the accepted matrix or of any F-row, and not a defect of implementation against its
specification. It is a case the accepted record did not consider, in which the record's own stated rules point the
other way. **How material:** no gate, approval, authority or stored record is affected; a file must be made by hand
or by another tool and its hashes recomputed, a class A6.2-D1 already says the hashes do not detect. But D1's
accepted limitation is that an altered file is accepted **as altered**; here what is planned is not what the file
holds, and nothing says so.

**Could such cases be refused at the portability boundary without changing the foundational parser? Yes**
(section 8.5; `probes/output/p3f-scratch-boundary-rule.txt`). C12's reason, "changing it would be a foundational
parser change", is true of changing the parser and not of refusing at the boundary.

### 8.4 Planned records through the real storage validators

Using the real `writeRecord` and `readRecord` over isolated in-memory stores (`p3b`, `p3e`). **[E]**

| Record | Result |
|---|---|
| Versions, drafts | Every planned definition is stored and read back with equal content, both design systems |
| Promotions | Every planned entry is accepted by storage. Field boundaries agree: 45 boundary entries (missing, extra, mistyped, over-long and unsafe fields) get the same answer from the planner's validator and from storage, or a stricter one from the planner. **Nothing the planner accepts does storage refuse** |
| Conversions | With a synthetic receiving project id assigned to `project`, every planned entry is stored and read back with equal content (the storage validator rebuilds the entry, so member order differs: form only). No planned entry names a project |

What is an A6.2 question and what is A6.3's: that planned records are **storable** is A6.2's, and holds. How they are
written (order, journal, rollback, quota, the `project` rewrite before the first write, the promotion record's
safety) is A6.3's, unbuilt and unauthorized here.

### 8.5 SF-1 as an actionable finding

| | |
|---|---|
| **Reproduction** | Take any saver-written file. In one definition, change a state's `"title":"Results"` to `"title":" Results "` (or add `"__proto__":{"x":1}` to a scenario's `data`). Recompute that version's `contentHash` and the item's `itemHash`. `planRestore` returns `ok: true`, nothing refused, the version reported with the recomputed `contentHash`, and a planned definition whose title is `"Results"` (or whose data lacks the member). Probe 3a, rows 2, 4, 7 to 9 and 14 to 16; `probes/p3-parser-normalization.test.ts` |
| **Source** | `apps/composer/experimental/portability/validate.ts:54` (`parseDefinition`) and `:132-133` (its one use: refuses only when the parser returns nothing). Reported unchanged at `plan.ts:120`. The foundational causes, not to be changed: `packages/composer-core/src/compositions/schema.ts:229, 230, 247` (`.trim()`), and the free-form records (`z.record`) |
| **Impact today** | None. Nothing calls the planner |
| **Impact at A6.3 if unchanged** | A file not written by Composer could restore with content that differs from what its hashes cover, with no refusal and no note; any sentence that a version "arrived as saved" or "matches its hash" would be untrue for it. Whitespace or a data member named `__proto__`: small, but silent, and contrary to the stated rules |
| **Smallest correction** | In `validate.ts`, after `parseDefinition` succeeds: refuse with the existing code `definition-unrepresentable` when the parsed definition, without `status`, does not serialize to what the file's definition serializes to. Three lines, in the new directory, no parser change, no new code. Then: the candidate's `__proto__` characterization (`a6-2-integrity-limits.test.ts:130`) becomes a refusal test; C12 and the matrix row gain "or cannot hold as written" |
| **What the correction would change** | It refuses **no** saver-written definition (0 of 29 saver-form definitions in probe 3f; the candidate's own fixed-point test, line 142, already asserts the property it relies on). It refuses the eight content cases above. It also refuses a hand-made file whose definition omits a default or orders strict members differently, which is form only; such a file is already refused today unless its hashes were recomputed. A narrower rule (refuse an own `__proto__` anywhere) misses the trimmed fields and refuses nested members the parser keeps; it is not recommended |
| **Accepted invariant violated?** | Not the accepted D4 matrix, nor any F-row. It is contrary to the plain words of architecture rules 1 and 9 for hand-made files. The correction adds a disposition to an accepted matrix: **an owner decision** |
| **Recommended** | Record it as an eighth before-A6.3 checkpoint with the general rule as the proposed disposition; decide before any A6.3 wording about a version's content is written. If the general rule is not adopted, A6.3 must not say that an arrived version matches its hash |
| **The saver's side** | A stored record whose **text** holds such a member (possible only by editing browser storage by hand) is read without it by the existing reader, and saved without it, with no note (`p3d`). The saver reads through the existing reader as D5 requires; this is inherited (I-1) and no correction is proposed |

## 9. D5 · The saver

`buildCompositionsSection()` was run over the real scoped record reader on stores built for this review
(`probes/output/p4a` to `p4e`; 213 rows). **[E]**

| Stored state | Result |
|---|---|
| Several finalized versions and one draft | Saved; `finalized` lists exactly the finalized numbers |
| An unopenable draft; an unopenable finalized version | Both saved; planned here `opens: false`; planned under the binding they fit, they open |
| Historical identical duplicates | Written once; note `identical-duplicate`; the stored record unchanged |
| An identical leftover draft and finalized copy | Written as finalized; note `leftover-draft-copy` |
| Differing definitions under one key | **Stop** `conflicting-definitions`; no winner selected. Copies that differ only in free-form member order also stop: conservative, and consistent with the hash form (O-2) |
| Broken version rules (two drafts, a draft below a finalized version) | **Stop** `version-rules` |
| `versions`, `drafts` or `promotions` unreadable (malformed, another envelope version, unavailable) | **Stop**, naming the record |
| `conversions` unreadable | Saved, **qualified** `conversions-not-included`, with no conversion provenance |
| Orphan provenance entries | Not written; note `provenance-without-composition` (an orphan naming another system's label is also only noted: O-3) |
| Release history unavailable | Saved, **qualified** `history-incomplete`, flag written |
| A finalized version whose approval was withdrawn | Saved byte-identically to the same store without the withdrawal; the authorization record is never read; the withdrawal's digest is nowhere in the result |
| Stored numbers the form cannot write (`1e400`, `-1e400`, a version beyond 2^53, in stored text the reader accepts) | **Stop** `content-unrepresentable` / `promotion-unrepresentable` |

- **Every faithfully representable authored definition travels**, and differing definitions are never collapsed.
- **The saver modifies nothing.** The write log is empty and the store is byte-identical after every save and
  every stop.
- **The saver never returns a section its own validator refuses.** Every returned section was planned and accepted
  whole, by a check independent of the saver's own. The candidate's F29 tests, in which a saver given inputs that
  would produce a refused section stops with `self-check`, pass; a mutation in which the saver writes a promotion
  entry the format cannot hold is killed (M6c, `mutations/mutation-results.txt`).
- **Deterministic**: the same store saves to the same bytes; insertion order of stored records does not change the
  output (items are written sorted by id).
- **Saver-written definitions survive planning and the receiving record parser unchanged**, A3 conversion and A4
  authored data included (section 8.3).

No repair or migration was implemented or is proposed; its absence is an accepted limitation.

## 10. Structural privacy and side-effect boundaries

**The saver** (`probes/output/p4c-structural-privacy.txt`, `p4d-negative-controls.txt`), over an instrumented real
scoped store holding sentinels chosen for this review. **[E]**

- **Exactly four records are read, once each**: the project's `versions`, `drafts`, `promotions` and `conversions`
  keys. No read of approvals, withdrawal or authorization records, authority records, check evidence, runtime
  sessions or events, commitments, device preferences, preserved copies, the Sample's unscoped keys or another
  project's records.
- **No sentinel reaches the result**: not in the section, the notes, the qualifications or a stop.
- **Retired packaged-draft state is not serialized**, although the `versions` record that contains it is read.
- **Authored fields named `status`, `approval` and `value`**, in data, examples and template props, travel unchanged.
  Only the definition's legacy top-level `status` is removed.
- No project id is in the result.
- Negative controls: a reader that also reads approvals, a reader that writes, a result holding the retired list, a
  result holding an approvals record: each is detected.

**The planner** (`probes/output/p5-planner-side-effects.txt`; 116 rows). Traps were installed on the globals before
the seven modules were loaded, and the storage, runtime, project and authority modules were wrapped. **[E]**

- **Loading the seven modules touches nothing.**
- **`receivingEnv()`, the default receiving environment, calls only `bindingFor`.** It is built from the actual
  workspace runtime, not a mock. Its `opens` calls only `definitionIssues` (the existing loader with the receiving
  build's base contract).
- Fourteen files (accepted, partly refused, section-refused, file-refused, both design systems) planned with the
  default environment: **no `localStorage`, `sessionStorage`, `indexedDB`, `fetch`, `XMLHttpRequest` or `WebSocket`
  access; no `Date.now`; no `crypto.randomUUID`, `getRandomValues` or `Math.random`; no storage read or write; no
  check evidence; no authority call; no project id.** Nothing trapped is touched other than `bindingFor` and
  `definitionIssues`. A file the shared parser refuses returns exactly `{ok: false, error}`.
- The result is `state: "planned"` and proposed records, and nothing else. The type admits no other state.
- **Twenty negative controls** show each trap firing, including the storage module's default reader reaching
  `localStorage`, a leaky environment handed to `planRestore`, and an id minted the way `projects.ts` mints one.

## 11. D6 · Release history and existing project content

**History** (`probes/output/p6a-release-history.txt`; 23 rows). **[E]**

| Sequence | Result |
|---|---|
| A → B → C → A | The fourth save, under A again, records A, B, C: first-appearance order, and returning to A adds no second occurrence |
| Repeated saves under one digest | Nothing added |
| More than eight earlier distinct digests | **The earliest and the latest seven are kept**, flag `previousBasesIncomplete: true` |
| Unreadable history | Saved from the current digest alone, flag set, qualification `history-incomplete` |
| A restored copy with the flag set | Carried forward, and still a qualification |
| Purity | Inputs are not mutated; the same inputs give the same output |

History is descriptive, bounded and supplied by the copy. Nothing in the planner's report presents it as verified
provenance or as a statement about when any composition was made. **[E]**

**Existing project content stays available to A6.3** (`probes/output/p6d-project-content-carried.txt`; 28 rows). The
planned project carries the vocabulary and profile, the kept screens with their sources, the preview registry, a
twelve-step journey and, as the existing import path does, `blockProvenance` when it is an object; identically
whether the section is accepted, refused or absent. **[E]** This is carriage, **not new validation of the outer
project format**: the shared parser decides what it always decided, and `app/project-portability.ts` is main's blob.
The 21 existing project-portability unit tests and the A6a browser specs pass unchanged. **[E]**, **[CI]**

## 12. Test integrity

**Failing-first, reproduced at `fe24277`** in its own worktree (`test-integrity/`: the run, test by test, and
the failures classified with the test changes since). **[E]**

| | Expected | Found |
|---|---|---|
| Tests | 238 | 238 |
| Failed | 220 | 220 |
| Passed (controls and characterizations) | 18 | 18 |
| Skipped | 0 | 0 |

Of the 220 failures, 219 are the declared stub's "not implemented" and 1 is the import-graph assertion. **All are
missing implementation; none reproduces a behavioral defect**, as is right for new functions. The 18 that pass
assert existing behavior (the shared parser, the A6a reader, the storage reader) and controls.

**The earlier harness attempt** (179 tests skipped by `beforeAll` failures) is disclosed in prose only. It cannot be
inspected and is not acceptance evidence. The committed failing-first state has no skips, and the remaining
`beforeAll` hooks only set environment stubs. **[S]**

**Changes to tests since failing-first.** **[E]**

| Change | Assessment |
|---|---|
| 237 test names unchanged; assertion counts unchanged in seven of eight files | No assertion removed or loosened in the hunks read |
| Two tests added (238 → 240): the `__proto__` characterization and the fixed-point test | The fixed-point test is a real property and SF-1's correction relies on it. The `__proto__` test **records lossy output**; it is a description, not an acceptance (SF-1) |
| Vocabulary fixtures copied per test, not shared | Removes shared mutable state between tests; strengthens isolation |
| One test renamed: the isolation search now strips comments before searching | Narrower search, justified: a comment naming a forbidden identifier is not a use. This review's parser-based graph, which ignores comments by construction, agrees with it |

**Scratch mutations** (`mutations/`): 31 mutations over the ten named areas, applied one at a time in a scratch
worktree and reverted. **[E]**

| Area | Mutations | Candidate's tests | Survivors |
|---|---|---|---|
| Item-hash coverage | 4 | all killed | 0 |
| Finalization handling | 3 | all killed | 0 |
| Duplicate item winner selection | 2 | all killed | 0 |
| Unopenable definitions dropped | 2 | all killed | 0 |
| Conflicting definition selection | 2 | all killed | 0 |
| Malformed promotion entry accepted | 3 | all killed | 0 |
| Forbidden record reads | 3 | all killed | 0 |
| Silent optional metadata loss | 3 | all killed | 0 |
| Release-history truncation | 3 | all killed | 0 |
| Planner side effects | 4 | all killed | 0 |
| Two more: a non-finite number serialized as `null`; an unreadable promotions record no longer stopping the save | 2 | all killed | 0 |

Each mutation failed between 1 and 94 of the candidate's tests, by assertion and not by compile error; this review's
probes killed all 31 as well. **No mutation survived**, so none exposes a defect or a coverage gap. The scratch
worktree was clean afterwards and the unmutated suite passed again. All temporary changes are restored.

## 13. Regression and CI

**Run by this review at the candidate** (`regression/unit-and-typecheck.txt`). **[E]**

| Suite | Result |
|---|---|
| The eight A6.2 test files | 240 passed (43 saver, 89 validator, 29 planner, 39 hash, 12 integrity limits, 11 isolation, 9 history, 8 fixtures) |
| Composer units, 107 files | 1,851 passed. Includes the storage, project-portability (21), project-registry (16), project-records, project-binding, promotion, A6.1 (78 in six files), C5 and P2b isolation and compositions-isolation units |
| composer-core units, 54 files | 1,104 passed |
| Repository typecheck | exit 0 |

**Exact-head CI, run 49763870881, attempt 1, at `22996f4`**, read from the job logs (`ci/`). **[CI]**

| Expected | Found |
|---|---|
| A6.2: 240 new tests | 240 |
| Composer 1,851 | 1,851 (107 files) |
| composer-core 1,104 | 1,104 |
| Authority 421, three skipped | 421 passed, 3 skipped |
| Web 109 passed, four skipped | 109 passed, 4 skipped |
| Smoke and product 131 | 131 |
| Agent mode 90 | 90 |
| Experimental 946 passed, five skipped | 946 passed, 5 skipped |
| Local-only 59 | 59 |
| Real local agent 10 | 10 |
| Protocol P0 baseline unchanged | "baseline unchanged" |
| S3 validators 146, 166, 128 | 146, 166, 128 |
| Strip ratio 1.07 | 1.0743 |
| Overview ratio 1.60 | 1.5982 |
| Workers Builds success | success |
| Hosted-AI-off | **skipped, not passed** |

Also in the log: `check-default-artifact: 30 files clean of 123 markers`; `out-local carries all 4 runner markers;
out-experimental carries none`. No failed or retried test line was found. The earlier run 49756048822 at `2bb06e5`
has the same totals; its ratios were 0.975 and 1.569. The performance thresholds and the Overview watch are
unchanged and retained; the Overview ratio at the head is close to its threshold, as before, on code this pull
request does not touch. No existing test or workflow was modified by the candidate or by this review.

The browser suites were not rerun locally: nothing in this review gave a specific reason to (`LIMITATIONS.md` L-2).

## 14. Scope and artifact isolation

Builds of `main` and of the candidate in the same directory (`scope/`). **[E]**

| Artifact | Files | Identical | Differences |
|---|---|---|---|
| Default | 30 | **27** | Three pages (`404.html`, `index.html`, `index.txt`): the build id and a per-build render key, nothing else |
| Experimental | 59 | 53 | Build id, render key, the demo-assets `generatedAt` timestamp in two chunks, those chunks' content-hash names, and the runtime's map of them |
| Local-only | 59 | 53 | The same. A first pair of builds also differed by 68 swapped minifier names in the runtime file; three more builds of each commit showed it is variance between builds of `main` itself (I-5). Against main's second build the candidate differs only by per-build values |

- **All 123 isolation markers remain effective**: the repository's own check passes on the default artifact at both
  commits, and at the head in CI.
- **None of the new functionality is in any shipped artifact.** Twenty-one strings taken from the new modules are in
  none of the six artifacts at either commit; each is in its module's source; known experimental markers are found
  by the same search in the experimental and local-only artifacts and not in the default. `history.ts` has no
  distinctive literal and is covered by the import graph and the byte comparison, not by a marker (O-4).
- **The candidate's import-graph test and marker controls** were read. The test reads import statements with a
  regular expression that matches the single-line named form every module uses; this review's parser-based graph
  gives the same answer and would also catch default, namespace and dynamic imports (O-1).
- **Both exposed exporters are unchanged** and write no compositions.
- **A6a identifies the saver's non-empty sections as present, and a bound project's empty section as empty.**
- **No protected change**: schema, loader, hashes, runtime, authority, storage, dependencies, lockfile, workflows and
  the protocol baseline are main's blobs.
- **Production remains on `095857fd`**, with no experimental activation.

## 15. Retained A6.3 checkpoints

All seven before-A6.3 checkpoints remain recorded (`A6-DECISIONS.md` sections 4 and 8.5; `ROADMAP.md` 7.34). **[S]**

| # | Checkpoint | Recorded |
|---|---|---|
| 1 | Actual browser quota and storage failures | Yes |
| 2 | Concurrent restores and unrelated registry mutations | Yes |
| 3 | Interruption around registry commitment | Yes |
| 4 | Safe cleanup of abandoned journals | Yes |
| 5 | Rollback failures and retry behavior | Yes |
| 6 | Old-build registry concurrency limitations | Yes |
| 7 | Promotion-record safety | Yes (section 8.5) |

- **The mandatory registry rule is preserved**: an unconfirmed commit never directly authorizes deletion of staged
  project content (`A6-DECISIONS.md` sections 6 and 8.6).
- **Every saver qualification must be disclosed before the download**: recorded in D5's qualification and in
  `A6.2.md`. The saver returns its qualifications as data so that A6.3 can.
- **The inherited malformed-promotion-record weakness** remains a separate A6.3 safety checkpoint. No correction was
  made or proposed here.
- **Retained unchanged**: the pre-Pilot reliability checkpoint, R9, PORTABILITY P3 and P5, PROJECT-AGENTS P3 and P4,
  C5c, the shadcn/ui decisions, the Overview watch, and every earlier exclusion and accessibility obligation.

Nothing of A6.3 was begun: no restoration write, no interaction, no file assembly, no download.

## 16. Findings

### 16.1 Blocking

None.

### 16.2 Should-fix, not blocking

**SF-1 · An accepted definition can be planned differently from what its content hash covers.** Section 8.5 gives the
reproduction, source, impact, smallest correction and standing against the accepted invariants. Hand-made files
only; an owner decision; recommended as an eighth before-A6.3 checkpoint.

**SF-2 · Four corrections to the written record**, for the commit that closes A6.2. None concerns code.

| # | Where | Correction |
|---|---|---|
| a | `A6.2.md` C12 and section 14 | Name the three trimmed fields beside `__proto__`; replace "changing it would be a foundational parser change" with the distinction between changing the parser and refusing at the boundary |
| b | `A6.2.md` line 212 | "the pre-F2 copy 1 in 1" → "2 in 1" |
| c | `A6.2.md` line 20, `ROADMAP.md` line 878 | Name run 49763870881 at `22996f4` as the head's run, with its ratios (1.07 and 1.60) |
| d | `PORTABILITY.md` line 8, `SAVE-AND-RESTORE.md` line 15 | The status lines say A6.2 is not authorized; true when written, stale once this merges |

Impact: a reader of the record is misinformed in small ways; (a) matters because the owner's acceptance of C12 would
otherwise rest on an incomplete list. Violates no invariant.

### 16.3 Optional

| # | Finding | Note |
|---|---|---|
| O-1 | The candidate's F31 test does not cover what loading the modules touches, and its import-graph test reads imports by regular expression | Both are true today under this review's stronger checks. A parser-based graph and a load-time trap would keep them true |
| O-2 | Stored copies that differ only in free-form member order stop the save as conflicting | Conservative and consistent with the hash form. A6.3's words for this stop should not say the content differs |
| O-3 | An orphan promotion entry naming another system's label is noted, not stopped | Nothing travels for it; the note is enough |
| O-4 | `history.ts` has no literal a marker scan could find | Covered by the import graph. A named constant would let the marker scan cover it too |

### 16.4 Inherited (on `main` today; not introduced and not changed by A6.2)

| # | Weakness | Standing |
|---|---|---|
| I-1 | The definition parser drops a top-level `__proto__` member of a free-form record and trims three strings | Foundational; not to be changed here. Its consequence at the portability boundary is SF-1 |
| I-2 | A missing or malformed promotion record means the promotion gate does not apply | Before-A6.3 checkpoint 7 |
| I-3 | The default reader loses block provenance without a notice (A6a Q5); block provenance is imported without awaiting the write | Recorded for A6; the planner carries it as the existing path does and validates nothing new |
| I-4 | The loader's "opens" does not judge template props against the contract | `opens: true` is not a design check; the planner runs none, as decided |
| I-5 | The webpack runtime file's local names vary between builds of the same commit | A build property of `main`; no bearing on isolation |
| I-6 | One conversion entry naming another project voids every conversion in the record (architecture W6) | A6.3 must set `project` on every entry before its first write; the planner names no project, as decided |

### 16.5 Deferred (to A6.3 or later; all still recorded)

| # | Item |
|---|---|
| DF-1 | The seven before-A6.3 checkpoints (section 15) |
| DF-2 | Proposed by this review: SF-1 as an eighth checkpoint |
| DF-3 | A6.3's wording: `opens: true` is the loader's statement, not a passed check; no sentence may say verified, authentic, approved or complete; a whole item's deletion may be accidental |
| DF-4 | Disclosure of every saver qualification before the download |
| DF-5 | Safari and Firefox validation of the hash form: **unverified** |
| DF-6 | The hosted-AI-off job: skipped in both runs |
| DF-7 | R9, PORTABILITY P3 and P5, PROJECT-AGENTS P3 and P4, C5c, the shadcn/ui decisions, the pre-Pilot reliability checkpoint, the Overview watch, earlier exclusions and accessibility obligations |

## 17. What rests on which kind of evidence

| Independent execution | CI evidence only | Source inspection only | Unverified |
|---|---|---|---|
| Identities; preservation; the 21-file boundary; hash vectors and fixtures in Python, Node and Chromium; the disposition matrix; both design systems and the genuine pre-F2 release; parser normalization; planned records through storage; the saver's dispositions; privacy and side-effect boundaries with negative controls; history; carried project content; failing-first; test diffs; mutations; the A6.2, composer and composer-core units; typecheck; same-directory builds, marker scan and import graph; the production deployment's identity | The browser suites (web, smoke and product, agent mode, experimental, local-only, real local agent); authority and the other package units; protocol P0; the S3 validators; the performance ratios; Workers Builds | That the exporter's call site passes no compositions; the recorded checkpoints and retained items; C1 to C10 against the decisions; the reading of the governing records | Safari and Firefox; hosted-AI-off; what production serves; the earlier harness attempt; inputs outside the enumerated cases (`LIMITATIONS.md`) |

## 18. Evidence in this folder

| Path | Holds |
|---|---|
| `REVIEW.md` | This record |
| `README.md` | How each probe and script was run |
| `DISCREPANCIES.md`, `LIMITATIONS.md` | Differences from the candidate's record and corrections to this review's own work; what was not done |
| `identity/` | Identities at both readings; the pull request as read; every checksum file and earlier review verified |
| `integrity/` | The independent serializer, the 50 cases and how they were made, the vector and fixture results, the Chromium harness and its output |
| `probes/` | The six probe files and the reviewer's world; `probes/output/` their 27 outputs |
| `negative-controls/` | Where each detector is shown firing |
| `mutations/` | The mutation runner, its results as text and as data |
| `test-integrity/` | The failing-first reproduction |
| `regression/` | Unit and typecheck results at the candidate |
| `ci/` | The summarizer and the summaries of both runs' job logs, the protocol and S3 excerpt, the check runs |
| `scope/` | The artifact comparisons, the import graph, the boundary and protected-file record |
| `skills/` | The skill packs' revisions, file digests and contributions |
| `SHA256SUMS` | The digest of every other file here |

## 19. What this review did not do

It did not modify the candidate or pull request #194, implement any correction, merge, deploy, activate anything,
enable hosted AI, release a package, change a test or a workflow, or begin A6.3. Its probes were copied into an
isolated worktree as untracked files and removed; its mutations were applied in a scratch worktree and reverted. It
adds only this folder, on its own branch, with no pull request.

**Verdict: ACCEPT — ready for product-owner merge authorization**, with SF-1 to be recorded as a before-A6.3
checkpoint and SF-2 corrected in the closing record.
