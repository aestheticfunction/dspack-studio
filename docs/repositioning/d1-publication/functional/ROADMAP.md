# Composer after V6: the functional roadmap to Pilot A

**The authoritative roadmap.** Written at the V6 closure (`main` at `e3160cf`) and **adopted by the owner at the
functional planning checkpoint (`cbe32c7`)**, with decisions FR-1 to FR-6 approved (section 7.1). Each step still
begins only with its own authorization. **A1 is accepted, merged (`7c57bcd`) and closed** (section 7.6). **A2-0, the
Badge correction, is accepted, merged (`07b6cdf`) and closed** (section 7.7). **F2 is authorized**; its stop condition was
resolved by the owner's decision F2-L, **L1** (section 7.8), and **the revised emitter release candidate was accepted**
(review `00d3e04`). **F2-T2 is complete: dspack-emit 0.10.0 is published** from `2017b47` (tag `v0.10.0`, release
run 48971698382), byte-identical to the reviewed package (F2-IMPLEMENTATION section 12). **F2-T3 was authorized and is stopped
before its pull request**: Build's generator, dspack-gen 0.5.0, carries its own emitter (0.7.0), which refuses the
revised profile. **The owner decided F2-G as G1** (section 7.9): a dspack-gen release compatible with dspack-emit
0.10.0. Its candidate, 0.7.1, is the draft aestheticfunction/dspack-gen#62 at `b0df6bb`, with exact-head CI green,
**independently accepted** (review `d7e36ab`), **merged as `1d427e0`, tagged `v0.7.1` by the owner, published by
release run 49005966715 and verified byte-identical to the release-ready package** (F2-IMPLEMENTATION sections 14 and
15). One decision followed, **F2-BB = BB1** (section 7.10): `block-bench` moves to Composer's generator and emitter in
F2's integration. **The owner then authorized F2-T3's resumption (section 7.12), and Composer's F2 implementation is
complete and verified locally, as a draft pull request from `claude/vibrant-shannon-v2fuf0` for independent
acceptance** (F2-IMPLEMENTATION section 16). **That review accepted F2 with one condition, S1, corrected and accepted in a
targeted review (`ce26592`); #188 merged as `afe90c1` and is verified on `main` and in production. A2, F2, is closed**
(section 7.14; F2-IMPLEMENTATION section 18). **A3 was authorized, stopped at its pre-implementation reconciliation for
two decisions (section 7.15), which the owner made as A3-I = I1 and A3-D = D1, and is implemented as a draft pull
request. The independent review accepted its architecture and governance and asked for targeted revisions; the owner
had S1 to S4, N1, N2 and N5 corrected before merge** (sections 7.16 and 7.17). **The corrections were accepted in a
targeted review (`b1a0bc6`); #189 merged as `3f1bc85` and is verified on `main` and in production, where the default
artifact is unchanged and the conversion absent. A3 is closed** (section 7.18; [A3.md](A3.md), section 20). **A4 was
authorized after A3's closure and is implemented, within section 2.3, as a draft pull request for independent
acceptance; it did not stop, changes no schema, loader rule, authority or lock, and includes repeat authoring**
(section 7.19; [A4.md](A4.md)). **Its independent review (`c353ce7`) was accepted as a basis for targeted revisions;
the owner authorized S1, S2, O1, O3 and O4's corrections, which are made, with O2, O5, O6 and O7 deferred** (section
7.20). **The targeted review of those corrections (`0262839`) accepted S1, O1, O3 and O4 and found one should-fix
over-claim, SF1, which the owner authorized alone and which is corrected** (section 7.21). **The final targeted review
of SF1 (`e62cd19`) returned ACCEPT; #190 merged as `caae8de` and is verified on `main` and in production, where the
default artifact is unchanged and A4's authoring absent. A4 is closed** (section 7.22; [A4.md](A4.md), section 22).
**A5 is authorized and built, within P1 and PG-1 to PG-5. Its independent review (`be412f1`) required targeted revisions;
the owner authorized B1, B2, S1 to S7 and O1, which are corrected. The corrections review (`2fcc96d`) accepted them
except N1, a residual of S1, which the owner authorized alone and which is corrected. The final review of N1 (`e5a93de`)
returned ACCEPT; #191 merged as `4e63493` and is verified on `main` and in production, where the default artifact is
unchanged and A5's Agents and simulation absent. A5 is closed** (section 7.26; [A5.md](A5.md), section 15). **The owner
then took save and restore's decisions PA-1 to PA-4 and authorized A6a alone, the reader's compatibility notice. Its
independent review required one targeted revision, S1, which the owner authorized alone and which is corrected. The
final targeted review (`e73be0a`) returned ACCEPT; #192 merged as `1f44d45` and is verified on `main` and in production,
where the default artifact changes only as A6a intends. A6a is closed, and its notice shipped before A6's writer
(PA-4)** (sections 7.27 to 7.29; [A6a.md](A6a.md), section 17). **A6's read-only architectural reconciliation
(`2e8f105`) proposed three increments; the owner adopted its direction and decisions A6-D1 to A6-D19 with
qualifications, and authorized A6.1 alone** ([A6-DECISIONS.md](A6-DECISIONS.md)). **A6.1, foundations (truthful
finalized states, own-project origin safety, kept unopenable drafts and a registry write that reports failure), was
built, independently reviewed (TARGETED REVISIONS REQUIRED), and corrected for F-1, S-1 and S-2 only. The final
targeted review (`e8ee0fe`) returned ACCEPT; #193 merged as `b0815a4` and is verified on `main` and in production, where
the default artifact is unchanged in content and A6.1's experimental functionality is absent. A6.1 is closed** (sections
7.30 to 7.33; [A6.1.md](A6.1.md), section 17). **A6.2's decision checkpoint (`0268b9b`) was accepted with all six
decisions, A6.2-D1 to A6.2-D6, with qualifications, and A6.2 alone was authorized: the portable file contract, the pure
saver, the strict validator and the stage-zero restore planner, as unexposed pure functions. A6.2 was built,
independently reviewed (`adf2b09`, ACCEPT with SF-1 and SF-2 should-fix) and corrected before merging. The final
targeted review (`85399eb`) returned ACCEPT; #194 merged as `fbe5a5e` and is verified on `main` (after one
owner-authorized rerun of a failed first attempt) and in production, where the default artifact is unchanged in content
and A6.2's pure functions are absent. A6.2 is closed** (sections 7.34 to 7.36; [A6.2.md](A6.2.md), section 19). **A6.3's
read-only architectural reconciliation (`64587c7`) was accepted with the owner's qualifications and its fourteen decisions,
A6.3-D1 to A6.3-D14, taken. A6.3 is split in two (A6.3-D13): A6.3a, promotion-record safety, alone authorized; A6.3b,
persistence, recovery and the designer's experience, not authorized. A6.3a was built as the draft
aestheticfunction/dspack-studio#195; its independent review (`7b080a2`) returned TARGETED REVISIONS REQUIRED; the owner
authorized bounded safety corrections (F-1 to F-6 and a narrow L-4 extension), then a supplemental correction for
R-1 (New composition and Convert a screen, through the same check). The final independent review (`3637a97`) returned
ACCEPT; #195 merged as `e2ecfde` and is verified on `main` (first attempt) and in production, where the default artifact
is unchanged in content and A6.3a is absent. A6.3a is closed** (sections 7.37 to 7.40; [A6.3a.md](A6.3a.md), section
20). **A6.3b was then authorized (A6-DECISIONS.md, section 15) and built as aestheticfunction/dspack-studio#196,
experimental only; its independent review (`756311c`) returned TARGETED REVISIONS REQUIRED; the owner authorized F-1 to
F-3; the targeted independent review (`5a90040`) returned ACCEPT; #196 merged as `c899d6f` and is verified on `main`
(first attempt) and in production, where the default artifact is unchanged in content and A6.3b is absent. A6.3b is
closed, and with it every increment of A6** (sections 7.41 to 7.43; [A6.3b.md](A6.3b.md), section 23).

This page **replaces** the two earlier versions of the roadmap:

- [../v4/ROADMAP.md](../v4/ROADMAP.md) on `main`, written at the C5 checkpoint, before V5;
- the three-track version on the C5c planning pull request (#176, branch `claude/c5c-note`), written after V5.

The three-track structure the owner accepted in principle ([../v6/ACCEPTANCE.md](../v6/ACCEPTANCE.md), section 6)
carries over, with its decisions R-3 (three tracks after V6), R-4 (no visual milestone without evidence from users)
and R-7 (C5c is not a Pilot A prerequisite). R-5, which named Pilot A's prerequisites as that page's A1 to A4, is
replaced by Track A below (decision FR-2); R-6, F2 running beside V6, is moot now that V6 is closed. What is new is
Track A's content: four prerequisites the earlier version did not have, and a sequence for them. #176 keeps its C5c design note; its copy of
the roadmap is superseded by this page and should be dropped when #176 is next updated.

The owner's direction for this page:

- **V6 was the final major visual milestone.** Visual changes from here are driven by functional requirements or by
  what actual users show; no V7 is proposed.
- **Priorities, in order:** structured provenance; F2 and renderer fidelity; screen-to-composition conversion; save and
  restore; appropriate model access; Safari, VoiceOver and real iOS verification; Pilot A.
- **An own project's Playground and Agents is now a product requirement** (the final V6 review's N-9), evaluated
  alongside the conversion ([PROJECT-AGENTS.md](PROJECT-AGENTS.md)).
- **Pilot A is designer evaluation; Pilot B is live agent consumption and publication.** Pilot A does not depend on the
  whole catalog, portability or live-agent programmes, and does not pull Pilot B into it.
- **C5c, catalog expansion, DSPack portability, design-system repository import and live-agent publication stay
  visible** in their own tracks.

---

## 1. Where things stand

| What | Status | Record |
|---|---|---|
| **The visual programme, V1 to V6** | **Closed.** V6 merged at `e3160cf` and verified in production | [../v6/V6-CLOSURE.md](../v6/V6-CLOSURE.md) |
| Rendering fidelity so far | The layer order (#173), F1's containment (#177) and the dialog drawing (#178) are in production. V6 closed with today's shadcn/ui buttons, because F2 was not run beside it | [../f2/F2.md](../f2/F2.md), section 9 |
| **F2**, button emphasis | **Closed.** Accepted (reviews `3c72efa` and, for S1, `ce26592`), merged at `afe90c1` (aestheticfunction/dspack-studio#188), verified on `main` and in production. Emitter 0.10.0 and generator 0.7.1 published; `block-bench` aligned (BB1) | [../f2/F2.md](../f2/F2.md), [../f2/F2-IMPLEMENTATION.md](../f2/F2-IMPLEMENTATION.md), sections 10 to 18 |
| **The Badge correction**, A2-0 | **Closed.** Accepted and merged at `07b6cdf` (aestheticfunction/dspack-studio#187), verified on `main` and in production | [../badge-rendering/BADGE.md](../badge-rendering/BADGE.md), section 9 |
| **Structured provenance** (`x-source`), A1 | **Closed.** Accepted in full and merged at `7c57bcd` (aestheticfunction/dspack-studio#186), verified on `main` and in production | [A1.md](A1.md), section 16 |
| **The conversion**, A3 | **Closed.** Built as A3, amended by the owner's decisions A3-I = I1 and A3-D = D1, independently reviewed (`bb07ca9`), corrected and accepted (`b1a0bc6`), merged at `3f1bc85` (aestheticfunction/dspack-studio#189), verified on `main` and in production. Experimental only: not activated in production | [../v5/CONVERSION.md](../v5/CONVERSION.md); [A3.md](A3.md), sections 19 and 20 |
| **Data fields**, A4 | **Closed.** Merged at `caae8de` (aestheticfunction/dspack-studio#190), verified on `main` and in production. Experimental only | [A4.md](A4.md), section 22 |
| **An own project's Agents**, A5 | **Closed.** Accepted (`e5a93de`), merged at `4e63493` (aestheticfunction/dspack-studio#191), verified on `main` and in production. Experimental only: not activated. P1 as adopted: a project's Agents view of discovery's answer, eligibility in the Approval section, and "Try it as an agent would", simulated on this device. No project Playground (PG-2), no model, no task, nothing published or run. Experimental only | [A5.md](A5.md); [PROJECT-AGENTS.md](PROJECT-AGENTS.md) |
| **Pilot A's save and restore** | A bounded plan, **adopted** with its four decisions PA-1 to PA-4 (section 7.27). **A6a**, the reader's notice, is **closed**: accepted (`e73be0a`), merged at `1f44d45` (aestheticfunction/dspack-studio#192), verified on `main` and in production, in the default and the experimental readers (section 7.29). **A6's architecture** (`2e8f105`) is reconciled and its decisions taken (section 7.30); **A6.1** is **closed**: accepted (`e8ee0fe`), merged at `b0815a4` (aestheticfunction/dspack-studio#193), verified on `main` and in production, experimental only and not activated (section 7.33); **A6.2**, the portable file contract as unexposed pure functions, is **closed**: accepted (`adf2b09`, `85399eb`), merged at `fbe5a5e` (aestheticfunction/dspack-studio#194), verified on `main` and in production, not exposed (section 7.36). **A6.3's architecture** (`64587c7`) is accepted with qualifications and its decisions taken; **A6.3a**, promotion-record safety, is **closed**: reviewed (`7b080a2`, TARGETED REVISIONS REQUIRED), corrected with R-1, accepted (`3637a97`), merged at `e2ecfde` (aestheticfunction/dspack-studio#195), verified on `main` and in production, experimental only and not activated; **A6.3b**, persistence, recovery and the Save and Restore experience, is **closed**: reviewed (`756311c`, TARGETED REVISIONS REQUIRED), corrected (F-1 to F-3), accepted (`5a90040`), merged at `c899d6f` (aestheticfunction/dspack-studio#196), verified on `main` and in production, experimental only and not activated (sections 7.37 to 7.43) | [../pilot-a/SAVE-AND-RESTORE.md](../pilot-a/SAVE-AND-RESTORE.md); [A6a.md](A6a.md); [A6-DECISIONS.md](A6-DECISIONS.md); [A6.1.md](A6.1.md); [A6.2.md](A6.2.md); [A6.3-ARCHITECTURE.md](A6.3-ARCHITECTURE.md); [A6.3a.md](A6.3a.md); [A6.3b.md](A6.3b.md) |
| **C5c**, collected values | Design note, revised for P1 to P4; **planning only**, on #176, awaiting architectural acceptance | #176, `c5c/C5C.md` |
| Manual verification | Safari, VoiceOver and iOS scripts written; **none has been run** | [../v6/V6-SAFARI.md](../v6/V6-SAFARI.md), [../v6/V6-VOICEOVER.md](../v6/V6-VOICEOVER.md) |
| The live-agent work so far | The local authority (S1 to S3), the local runner and the connected Agents view: synthetic and local; no authority deployed | [../PUBLICATION.md](../PUBLICATION.md) |

### 1.1 What reviewing the plans against the integrated code found

Three things the earlier roadmap did not account for. Each was read in the code at `e3160cf`, not inferred.

1. **A converted composition cannot yet be given data.** The conversion makes a draft whose `data` is empty, and its
   report tells the designer to "bind it to data in the template" ([../v5/CONVERSION.md](../v5/CONVERSION.md),
   section 3). But nothing in Compositions declares a new data field: the template editor binds text to fields already
   declared (`fieldsInScope`, `template-editing.ts`), and the example form "never adds a field that is not declared"
   (`data-form.tsx`). Fields come only from a block's promotion or a blank composition's one `title`. So the step the
   report sends a designer to is a dead end, and an agent has nothing to "populate". This is the missing
   **typed-bindings** step on the display side, and it is added to Track A as A4.
2. **An own project has no agent view at all.** The Agents and Playground destinations, discovery and resolution are
   gated to the Sample (`isSample`, `workspace/library.tsx`), though discovery itself is context-generic
   (`workspace/discovery.ts`) and each project already has its own device authority and approvals. Added as A5.
3. **The provenance helpers now meet a copy they were not written for.** Make it my screen (V6b) stores a copy of an
   example as if it were a kept replay. Beyond the four issues V6b recorded, reading the code shows a fifth: a demo
   replay plays the *last* example of a purpose (`scriptedReplaySource`), which after Make it my screen is the copy,
   and then names the *original* example as what it replayed. If the copy has been changed since, the replay is
   mislabelled. Not yet reproduced in a browser; the provenance scope makes it a failing-first test.

---

## 2. Track A: Pilot A, the design tool

### 2.1 The sequence

| # | Step | What it delivers | Depends on | Production | Planned in |
|---|---|---|---|---|---|
| **A1** | **Structured provenance** · **closed** (`7c57bcd`) | `x-source` on example entries: copies and kept replays told apart, the source kept through every writer, unchanged copies not sent twice as model context | Nothing new | **Yes, small**: shared `composer-core` and the agent change what a kept replay stores; nothing visible changes in the default build (decision SP-1), apart from problem 5's correction | [STRUCTURED-PROVENANCE.md](STRUCTURED-PROVENANCE.md); as built, [A1.md](A1.md) |
| **A2** | **F2, button emphasis**, and the renderer fidelity it carries · **closed: merged at `afe90c1` and verified in production (section 7.14)** | Six variants, declared destructive confirms, triggers' own emphasis, visible focus; one emitter release and its toolchain transition | The owner's approval of the design and the emitter release; **the authority's toolchain pin named in its authorization** (F2-T3) | **Yes.** The default build's shadcn/ui buttons change | [../f2/F2.md](../f2/F2.md); implementation plan, [../f2/F2-IMPLEMENTATION.md](../f2/F2-IMPLEMENTATION.md), with the Badge correction as A2-0, its own production PR before F2 (decision F2-B, decided) |
| **A3** | **The screen-to-composition conversion**, first cut | "Make a composition from this screen…" in a screen's Reuse section, with its honest report and device provenance record | A1 (a copied example's source is read through it); A2 (the rendering it converts, and the release difference it is tested against) | No. Experimental | [../v5/CONVERSION.md](../v5/CONVERSION.md) |
| **A4** | **Data fields in compositions** (new) · **closed: merged at `caae8de` and verified on `main` and in production (sections 7.19 to 7.22)** | Declare a typed data field on a draft, bind text to it, give the example data a value; so a converted composition can be filled by an agent | A3 (its main source of drafts with no data). Useful without it for blank compositions | No. Experimental | Section 2.3; as built, [A4.md](A4.md) |
| **A5** | **An own project's Agents view** (new; N-9) · **closed: merged at `4e63493` and verified on `main` and in production (sections 7.23 to 7.26)** | The smallest credible version: what an agent could use now and why not, and "Try it as an agent would" on one composition, simulated on this device | A3 and A4 for its value; the existing discovery, eligibility and governed host | No. Experimental | [PROJECT-AGENTS.md](PROJECT-AGENTS.md), option P1; as built, [A5.md](A5.md) |
| *(candidate)* | **P4, model-driven selection and filling** | A model chooses and fills one eligible composition from a designer's request, simulated on this device: eligible exact versions only, validated declared data, the governed host; nothing published or executed, no tools, no commitments | A5 (P1); A7's model-access decision (FR-7); **a complete agent-facing input contract** (section 7.24, R9) | No. Experimental | Section 7.3. **Not authorized and not yet a prerequisite**: evaluated after A5 and A7, then decided |
| **A6a** | **The reader's compatibility notice** (P4) · **closed: merged at `1f44d45`, in production (sections 7.27 to 7.29)** | A project file with compositions, opened in a build that cannot keep them, says "This file has compositions; this build does not keep them." In the default and the experimental readers; nothing restored; the writer, the format and every other import rule unchanged | Nothing new. It must be in production **one release before** A6's exporter writes the section (PA-4) | **Yes, small**: the default build's import notice | [../d13a/PORTABILITY.md](../d13a/PORTABILITY.md), P4; [../pilot-a/SAVE-AND-RESTORE.md](../pilot-a/SAVE-AND-RESTORE.md), section 3.3; as built, [A6a.md](A6a.md) |
| **A6** | **Save and restore** a project with its compositions · **in three increments (A6-D18): A6.1 closed, A6.2 closed; A6.3 in two (A6.3-D13): A6.3a closed; A6.3b closed. Every increment closed, experimental only, not activated** | One additive `compositions` section on format 0.1; restore as a new project; no approval transferred; "Save a copy…" and "Restore a copy…" (PA-3) | A1 and A3 (their provenance travels as provenance); A2 (a real release difference to test); **A6a, merged and verified in production first** | Its own authorization decides | [../pilot-a/SAVE-AND-RESTORE.md](../pilot-a/SAVE-AND-RESTORE.md), adopted (PA-1 to PA-4); [A6-ARCHITECTURE.md](A6-ARCHITECTURE.md) (`2e8f105`); the owner's decisions, [A6-DECISIONS.md](A6-DECISIONS.md) |
| **A6.1** | **Foundations: truthful and safe states that exist today** · **closed: accepted, merged at `b0815a4`, verified on `main` and in production (section 7.33)** | In a project, a finalized version no one approved here reads "Finalized · not approved on this device", and an unreadable authority is never read as no approval (G1); an own project's version never carries the packaged approval, whatever its origin entry (origin safety); a stored draft this build can't open survives ordinary authoring (G2); a registry write that reports failure, or an unconfirmed commit, used by nothing yet (G3, S-1); a version this build can't open is written once (F-1). Nothing saved or restored | A6a; the owner's decisions A6-D1, A6-D2, A6-D7, A6-D14 | No: experimental only; the default artifact unchanged but for per-build identifiers | [A6-ARCHITECTURE.md](A6-ARCHITECTURE.md), sections 11.1 and 15; as built, [A6.1.md](A6.1.md) |
| **A6.2** | **The file: writer and validator, as pure functions** · **closed: accepted, merged at `fbe5a5e`, verified on `main` and in production, unexposed (section 7.36)** | The `compositions` section's portable hash, strict validator, release history, saver and stage-zero restore planner, unexposed, with no entry point | A6.1 accepted (done); the before-A6.2 decisions, taken as A6.2-D1 to A6.2-D6 ([A6-DECISIONS.md](A6-DECISIONS.md), section 8) | No: unexposed; in no artifact | [A6.2-ARCHITECTURE.md](A6.2-ARCHITECTURE.md) (`0268b9b`); [../a6-2-review/REVIEW.md](../a6-2-review/REVIEW.md) (`adf2b09`); [../a6-2-corrections-review/REVIEW.md](../a6-2-corrections-review/REVIEW.md) (`85399eb`); [A6.2.md](A6.2.md) |
| **A6.3a** | **Promotion-record safety** · **closed: accepted, merged at `e2ecfde`, verified on `main` and in production, experimental only (section 7.40)** | An unreadable promotions record suspends approval and agent use of this device's compositions, approved versions included, read again at every use; promote and discard never replace it; nothing approval or withdrawal recorded is touched | A6.2 closed (done); A6.3's architecture (`64587c7`) and the owner's decisions A6.3-D6 and A6.3-D7 ([A6-DECISIONS.md](A6-DECISIONS.md), section 11) | No: experimental only; the default artifact unchanged but for per-build identifiers | [A6.3-ARCHITECTURE.md](A6.3-ARCHITECTURE.md), sections 4.5 and 8; [../a6-3a-review/REVIEW.md](../a6-3a-review/REVIEW.md) (`7b080a2`); [../a6-3a-corrections-review/REVIEW.md](../a6-3a-corrections-review/REVIEW.md) (`3637a97`); as built, [A6.3a.md](A6.3a.md) |
| **A6.3b** | **Persistence, recovery and the designer's experience** · **closed: accepted, merged at `c899d6f`, verified on `main` and in production, experimental only (section 7.43)** | Staged restore, the restore record and report, recovery, "Save a copy…" and "Restore a copy…" | **A6.3a accepted, merged and closed** (A6.3-D13); a focused reconciliation of the owner's qualifications to A6.3-D1 to D5, D8 to D12 and D14; then its own authorization | Its own authorization decides | [A6.3-ARCHITECTURE.md](A6.3-ARCHITECTURE.md); [A6-DECISIONS.md](A6-DECISIONS.md), section 11 |
| **A7** | **Model access for Pilot A** | The owner's decision on how participants reach a model (section 2.4); implementation only if the chosen option needs it | Nothing in A1 to A6 waits for it | Depends on the option | Section 2.4 |
| **A8** | **Readiness verification on real devices** | The Safari script in Safari on macOS, the VoiceOver script with VoiceOver, the iOS section on a real iPhone, each recorded by a person; the storage observations recorded over days | A1 to A6 built, so the checks cover what participants will use | No | The two scripts |
| **A9** | **Pilot A** | Designer evaluation | A1 to A8; the owner's decisions on activation (where the experimental workspace is reachable) and participants | Yes, in whatever form activation takes | Section 5 |

**Order and why.**

- **A1 first.** It is the smallest, and both A3 and A6 read what it stores: the conversion's record names the screen's
  source, and save and restore carries it. It also fixes a correctness gap V6 opened (section 1.1, item 3) while the
  number of stored copies is still small.
- **A2 next, and its design can be approved now.** It is the one large production change on the track, and
  [../v5/CONVERSION.md](../v5/CONVERSION.md) places the conversion after it so drafts are made from screens drawn as
  the design system intends. A1 and A2 touch different code (A1: `composer-core/src/build.ts`, the agent's example
  writer, the experimental Inspector; A2: the emitter, the shadcn/ui contract and profile, the renderers, the
  toolchain pins), so A2's emitter release can be prepared while A1 is in review. They merge one at a time.
- **A3 then A4, back to back.** The conversion is central to the product proposition; data fields make its
  authoring-needed path completable. Pilot A needs both.
- **A5 after A4.** It can be built earlier, but until a designer can convert a screen and give it data, there is little
  of their own for an agent to use.
- **A6 last of the building steps**, as its plan says, with A6a one release before it. **A6a is a step of its own**:
  independently accepted, merged and verified in production before A6's saver and restorer are authorized (PA-4).
  **Done:** A6a is closed and in production (section 7.29); A6's writer may ship only in a later release.
- **A6 in three increments** (A6-D18), each independently accepted: A6.1 makes existing states truthful and safe and
  removes an inherited data-loss path before anything can be restored (A6-D7); A6.2 adds the file as pure functions;
  A6.3 adds persistence and the entry points. Each needs its own authorization (section 7.30). **A6.3 is itself two
  increments (A6.3-D13):** A6.3a, promotion-record safety, independently accepted, merged and closed before any A6.3b
  implementation; A6.3b, persistence, recovery and the designer's experience, after a focused reconciliation of the
  owner's qualifications and its own authorization (section 7.37).

### 2.2 What changed from the earlier Track A

| Earlier (#176's roadmap) | Now | Why |
|---|---|---|
| A1 F2 | A2 | Structured provenance goes first (owner's priority order) |
| A2 Conversion | A3, followed by A4 | Section 1.1, item 1 |
| A3 Save and restore | A6 | Unchanged in content; it now also carries A1's provenance |
| A4 The screen-reader pass (B5), two screen readers | A8, real Safari, VoiceOver and iOS | The owner's readiness requirements after V6. A second screen reader (NVDA on Windows) is added only if participants will use Windows (decision FR-8) |
| A5 Pilot A | A9 | |
| (none) | A1 structured provenance; A4 data fields; A5 an own project's Agents; A7 model access | Owner's priorities after V6, and section 1.1 |

### 2.3 A4, data fields: the bounded scope

Not designed in detail here; this is the scope the owner would authorize.

- **In:** on a draft composition, "Add a data field…" with a name and a type: text, number, true or false, and a list
  of items with text and number fields (the shape the Sample's own compositions use). The field appears in the
  template editor's existing "Add a field" list and in the existing example-data form. Removing a field that the
  template still uses is refused, naming the uses. Every edit goes through `editComposition` and the composition's own
  data checks (`expand.ts`), as today.
- **And, for repeated rows:** "Repeat for each item in ‹list›" on a row, which the conversion report already promises
  ("replace them with a list bound to data"). If this proves larger than the scalar fields, it is split out and the
  conversion report says so in the meantime.
- **Out:** inputs beyond text (C5c's kinds), parameters authoring beyond today's editor, data sources, and anything an
  agent sends back (that is inputs and actions, which exist).
- **Unchanged:** approval, the authority's pins, the confirmation registry, and approved definitions. Approved versions
  stay immutable; fields are added to drafts.

**As built** ([A4.md](A4.md)): every "In" item, and the repeated rows, which were not split out: the existing `$each`
made "Repeat for each item" one bounded operation. Not built, and said in the report where it matters: the words of a
shadcn/ui table's cells, head and caption cannot be chosen from data, and rows written into a part's value cannot be
repeated (A4.md, sections 8, 17 and 18).

### 2.4 Model access: the options

Pilot A asks whether a designer can explore screens and journeys with a model. Production has hosted generation off,
and no paid inference is authorized. The decision is needed before A9, not before A1 to A6.

| Option | What participants get | Cost and risk |
|---|---|---|
| **(a) No model** | Examples, journey starters and demo replays only. Build says so before anyone types | No cost. Tests reuse, not creation: the creative path's main question goes unasked |
| **(b) The participant's own local model** | The local agent with a model on their machine (the existing Ollama path) | No paid inference. Setup is heavy for designers; quality varies by machine and model |
| **(c) Hosted generation for the pilot's deployment only** | The existing hosted path, switched on for the experimental deployment, with a spending cap, rate limit and an end date | Paid inference, which needs explicit authorization. The production default build stays off |
| **(d) Moderated sessions** | A facilitator's machine runs the model (b) while the participant drives | No paid inference; no unmoderated use; fewer participants |

**Recommendation:** decide with the pilot's form. For moderated sessions, (d). For unmoderated participants, (c), with
its cap and end date authorized explicitly. (a) only as the fallback the product already handles.

---

## 3. Track C: capabilities

Unchanged in content; dependencies updated for A1 to A6. Each step is experimental first.

| # | Step | Depends on | Production | Planned in |
|---|---|---|---|---|
| C1 | **C5c. Collected values**: booleans, choices and long text; the runtime version raised (its own toolchain transition); the shadcn/ui overlay profile | A2's emitter release (its report correction, E5); the owner's architectural decision (C5C.md, section 10) | No | #176, `c5c/C5C.md` |
| C2 | **shadcn/ui's native controls in the default build** | C1; A8's screen-reader results | Yes | [../d13a/CATALOG.md](../d13a/CATALOG.md), section 2 |
| C3 | **Astryx tranche 1**, forms and feedback (10 components) | C1, whose kinds its controls share | No | CATALOG, section 3 |
| C4 | **DSPack portability**: the format beyond Pilot A's copy, its import report and compatibility policy | C1; **A6**, which it extends; **A1**, whose `x-source` shape it either adopts or versions | Experimental first | [../d13a/PORTABILITY.md](../d13a/PORTABILITY.md) |
| C5 | **shadcn/ui group B**, then **Astryx tranche 2**, then **shadcn/ui group C**; native Tabs where its renderer is scheduled | C2 and C3 | Experimental first, each | CATALOG; [../v6/V6c-COVERAGE.md](../v6/V6c-COVERAGE.md) is the baseline |
| C6 | **Importing a design-system repository** | C4; V6's Design system (its home); a renderer strategy for a system Composer has no renderers for | No | [../PLAN.md](../PLAN.md) |

**An architectural consideration for C5 and C6, recorded at F2-L (section 7.8).** DSPack's grammar gives a compound's
sub-components no design properties of their own, so a design system whose sub-components carry variants (shadcn/ui's
`AlertDialogAction` takes its look from `buttonVariants`) is represented by a property on the compound. That works for
one emphasis per sub-component kind; it cannot say two actions in one compound differ. Catalog expansion and repository
import meet it first. Whether to extend the grammar is a later decision for those steps; **no dspack-gen change is
authorized**.

The coverage carry-forwards the owner set at V6c's integration stay here: valid reference specimens for Astryx
Dialog's Standard and Fullscreen treatments, Badge's variants drawn correctly (with A2), native rendering and
interactive capability, and broader upstream inventory. No validation is relaxed to make a specimen available.

**Order within the track:** C1, then C2 and C3 in either order, then C4, C5 and C6. Pilot A's evidence may reorder C3 to
C6.

## 4. Track B: live agents and Pilot B

| # | Step | Depends on | Production | Planned in |
|---|---|---|---|---|
| B0 | **Designer-authored agent tasks** (new): a task over a project's own compositions, with its steps, tools, conditions and its one consequential action, so an agent can act across several compositions in a designer's project | A5, which it extends from one composition to a task; C1 for any non-text input in a task | No | A design note when authorized ([PROJECT-AGENTS.md](PROJECT-AGENTS.md), option P3) |
| B1 | **Live agent consumption and publication** through a deployed authority | An authority deployment decision, **not authorized**; C1; reviewed confirmation contracts for any consequential step | Yes. The first step that deploys an authority | [../PUBLICATION.md](../PUBLICATION.md) |
| B2 | **Pilot B** | A9; B1; its own deployment and release decision | Yes | Section 5 |

Pilot A shows what an agent *would* do with a designer's own composition, on their device (A5). It does not show an
agent completing a task with tools and a consequential commitment in their project (B0), or any agent outside the
page using it (B1). Those stay in Track B.

---

## 5. The pilots

- **Pilot A** asks whether a design-system team can explore screens and journeys, turn a screen into a reusable
  composition, give it data and actions, approve it on their device, and understand what an agent would do with it and
  why it is or is not available, all in their own project.
- **Pilot B** asks whether an agent, through a deployed authority, correctly uses an approved composition.
- Participant recruitment and public activation stay outside this work until the owner authorizes them.

## 6. The dependencies, drawn

A solid arrow is a dependency; a dotted arrow is an order chosen, not a dependency.

```mermaid
flowchart LR
  V6["V6 · done"] --> A1["A1 · Structured provenance · done"]
  A1 --> A3["A3 · Conversion"]
  A2["A2 · F2"] --> A3
  A3 --> A4["A4 · Data fields"]
  A4 --> A5["A5 · Own project's Agents"]
  A5 -.-> P4["P4 · Model-driven simulation (candidate)"]
  A7 -.-> P4
  A1 --> A6["A6 · Save and restore (A6.1 closed → A6.2 closed → A6.3a closed → A6.3b closed)"]
  A2 --> A6
  A3 --> A6
  A6a["A6a · The reader's notice · closed"] --> A6
  A5 --> A8["A8 · Safari, VoiceOver, iOS"]
  A6 --> A8
  A7["A7 · Model access decision"] --> A9["A9 · Pilot A"]
  A8 --> A9
  A1 -.-> A20["A2-0 · Badge · closed"]
  A20 -.-> A2
  A2 --> C1["C1 · C5c"]
  C1 --> C2["C2 · Native controls in production"]
  A8 --> C2
  C1 --> C3["C3 · Astryx tranche 1"]
  C1 --> C4["C4 · DSPack portability"]
  A6 --> C4
  C2 --> C5["C5 · Group B, tranche 2, group C"]
  C3 --> C5
  C4 --> C6["C6 · Repository import"]
  A5 --> B0["B0 · Designer-authored tasks"]
  C1 --> B1["B1 · Live agents"]
  B0 -.-> B1
  A9 --> B2["B2 · Pilot B"]
  B1 --> B2
  A9 -.-> C3
```

## 7. Decisions for this checkpoint

**Taken at the checkpoint** (section 7.1 records how):

| # | Decision | Recommendation |
|---|---|---|
| FR-1 | Adopt this page as the roadmap, replacing [../v4/ROADMAP.md](../v4/ROADMAP.md) and #176's copy; #176 keeps only its C5c note | Adopt |
| FR-2 | Track A's sequence, A1 to A9 (section 2.1) | Adopt |
| FR-3 | Authorize **A1, structured provenance**, within [STRUCTURED-PROVENANCE.md](STRUCTURED-PROVENANCE.md), with its decisions SP-1 to SP-6 | Authorize |
| FR-4 | Approve **F2's design** (F2-T1, F2-T4, F2-T5, F2-T6) now, so its implementation plan can be prepared during A1's review; authorize its implementation, the emitter release (F2-T2) and the authority's pin (F2-T3) separately, after A1 is accepted | Approve the design now; implementation after A1 |
| FR-5 | Add **A4, data fields**, to Pilot A's prerequisites, within section 2.3 | Add |
| FR-6 | Adopt **option P1** as the scope of an own project's Agents for Pilot A (A5), with decisions PG-1 to PG-5 in [PROJECT-AGENTS.md](PROJECT-AGENTS.md); P3 goes to Track B as B0 | Adopt |

### 7.1 The owner's decisions at the functional planning checkpoint

The owner accepted the formal V6 closure at `e3160cf` and this planning at `cbe32c7`, and approved FR-1 to FR-6 with
these clarifications:

| # | Decision | As approved |
|---|---|---|
| FR-1 | The roadmap | **Adopted.** This page is authoritative; [../v4/ROADMAP.md](../v4/ROADMAP.md) is superseded; #176 stays the C5c planning pull request |
| FR-2 | The sequence | **A1 to A9 adopted** |
| FR-3 | A1, structured provenance | **Authorized** within [STRUCTURED-PROVENANCE.md](STRUCTURED-PROVENANCE.md), SP-1 to SP-6, **including SP-1's bounded production storage and model-context changes**. No specification release, emitter release, toolchain pin change, authority deployment or approval transition. If A1 would need a compositions runtime-version change under the governance identity rules, it stops and reports. Further requirements: section 7.2 |
| FR-4 | F2's design | **F2-T1, T4, T5 and T6 approved**: one coherent button-emphasis change set; six source-faithful variants; explicitly declared destructive confirmations; a distinct link treatment; visible focus; backwards rendering compatibility; explicit re-check and reapproval, never a silent approval migration; separate F2 and C5c toolchain transitions; `block-bench` on its existing emitter boundary. The emitter changes E1 to E7 stay together. **F2's implementation, the emitter release (F2-T2) and the authority's toolchain pin (F2-T3) need their own authorization after A1's acceptance.** Its implementation plan may be prepared during A1's review; nothing is modified or released before that authorization. The Badge fidelity finding stays with the renderer work, with an assessment of whether it belongs in F2's scope or a later catalog correction |
| FR-5 | A4, data field authoring | **Added as a Pilot A prerequisite**, within section 2.3. A3 and A4 stay separate authorizations, but **their experience and acceptance criteria are designed together**: A3's specification accounts for A4's declarations and bindings, so a converted draft never leads to another dead end. Typed display data stays separate from C5c's collected input values; draft edits stay distinct from immutable approved versions |
| FR-6 | An own project's Agents | **P1 and PG-1 to PG-5 adopted** as the minimum for Pilot A. No task, tool, confirmation requirement or task readiness is fabricated to expose a Playground. **P4 stays an explicit product decision** (section 7.3), not deferred to Pilot B by default |

### 7.2 A1's further requirements

- Keep four kinds apart: an intentional example copy, a kept replay, ordinary new work, and legacy provenance of
  unknown kind. The source record stays independent of approval, eligibility, publication and execution.
- Verify every reader and writer: Make it my screen; Build's Keep, browser and connected; the agent's example writer
  and its retry comparison; whole-document saves; the older surface editor; browser storage; export and import; and
  older readers and writers. Strict validation on write, tolerant reading. Legacy records are never rewritten and
  their kind is never guessed. Where an older writer cannot keep the extension, the actual loss path is documented,
  exercised with a representative older build where practical.
- Reproduce problem 5 before correcting it, and check that no other route replays a changed designer screen under the
  example's identity: an edited structured copy, an edited kept replay, legacy provenance, an ordinary duplicate, a
  renamed or removed source, and several replay generations. Provenance never implies that current content equals
  its source. SP-5 and SP-6 are reviewed against this; any adjustment is the smallest necessary, with no unrestricted
  third kind and no version history.
- Model context: the bounded de-duplication rule, shown on canonical comparison, missing sources, mismatched purposes,
  legacy records and ordering; differences in prompt or description that affect an example's instructional value are
  kept; surface equality is not claimed as broader equivalence. Measured on the existing synthetic fixture.
- Delivery: a draft pull request with exact-head CI, then a stop for focused independent acceptance before merging,
  because A1 changes shared writers and stored project data.

### 7.3 P4, model-driven selection and filling: an open product decision

P1 shows governed discovery, the designer's own choice, declared data and rendering. P4 could show a model choosing
and filling an eligible composition from a designer's request, which may be the stronger demonstration of what
Composer is for. The owner keeps it as a candidate enhancement **before Pilot A**, to be evaluated after P1 and the
model-access decision (FR-7), as a bounded, non-consequential, single-composition simulation: eligible exact versions
only, validated declared data, the existing governed host; nothing published or executed, no tools, no commitments.
P1 never implies autonomous selection. P4 is not authorized and not yet a Pilot A prerequisite. The full project
Playground and designer-authored tasks stay in Track B (B0).

### 7.4 The owner's decisions at A1's provisional acceptance

A1 was provisionally accepted at `14af99f`, subject to focused independent acceptance, and is not merged before it.

| | Decision |
|---|---|
| A-1 | **Retained** for unchanged scripted replays: no stacked "(demo replay)" suffixes and no other change to the default build's experience. **Its scope goes to the independent review:** the exception must cover the actual scripted transformation (the first text node, or the top-level `id` of a surface with no text), not any designer text that ends in " (refined)" or " (refined N)". No correction is pushed before the reviewer establishes whether this is a real attribution defect |
| A-2 | **Accepted**: model context leaves out an example only when its few-shot pair is exactly its source's |
| Older writers | The documented limitations, and no automatic legacy migration, **accepted** |
| F2 | Its implementation plan is prepared during the review ([../f2/F2-IMPLEMENTATION.md](../f2/F2-IMPLEMENTATION.md)). Nothing implemented, released, changed in the contracts or moved in the authority's pins |
| P4 | Stays visible here (section 7.3, and its candidate row in section 2.1) |

### 7.5 The owner's decisions on the independent review of A1

The independent review at `10de1f1` ([../a1-review/REVIEW.md](../a1-review/REVIEW.md)) was **accepted, subject to
closing C-A1-1**. It confirms the architecture, the structured record, model-context deduplication, the compatibility
boundaries and governance isolation; those are not reopened.

| | Decision |
|---|---|
| C-A1-1 | **The narrowed comparison is authorized** and is built on #186 ([A1.md](A1.md), section 14): the scripted marker is ignored only on the first text node, by the same depth-first walk scripted refinement uses, and the top-level `id` only when the surface has no text node. Everything else is compared exactly. The walk is shared by the browser, the agent and the comparison. The ambiguity when a designer writes, removes or renumbers a marker at exactly that place is **accepted**; no digest, ancestry, version history or new record shape |
| Source claim | The record is a source claim, not a verified editing history |
| Model context | Stays strictly exact; no marker normalization |
| Mixed versions | **Authorized** as a bounded production-facing correction under A1: when a connected agent saves a screen but does not keep its source record, Composer says the screen was saved and the source information was not kept. No retry, rewrite or reconstruction. Updating the agent preserves future records; it does not recover lost ones |
| F2-B | **Decided: Badge is corrected in its own small production PR, A2-0, before F2.** It restores the four declared treatments from the design system's own visual semantics, with no catalog, emitter or governance change. Before implementing it: confirm the effect on governed confirmation surfaces and any renderer-review requirement, and keep before-and-after evidence of the eight Badges in the four packaged examples. **Not started**; neither A2-0 nor F2 starts during A1's correction. *(Correction, section 7.6: the four examples author eight Badges, but only two are drawn.)* |
| F2 | Its plan is accepted in direction. Its implementation, the emitter release and the authority's pin change still need their own authorization |
| A3 to A5, P4 | The differentiator demonstration is evaluated as one designer-to-agent experience: conversion, data fields, own-project Agents, and possibly P4. P4 is **not** authorized and **not yet** a Pilot A prerequisite |

### 7.6 The owner's decisions at A1's integration

The final targeted review of C-A1-2 at `edb7d4b` ([../a1-c-a1-2-review/REVIEW.md](../a1-c-a1-2-review/REVIEW.md)) was
accepted. C-A1-2 is closed and **A1 is accepted in full**.

| | Decision |
|---|---|
| A1 | **Merged** at the accepted head `7daa49f` by merge commit `7c57bcd`, and verified: main CI, the automatic production deployment, the default artifact's boundaries, hosted AI off, production smoke, the authority absent ([../v6/ACCEPTANCE.md](../v6/ACCEPTANCE.md), section 17). **Closed**; no further A1 refinement is authorized |
| The final review | Preserved unedited with its evidence, checksums and provenance ([../a1-c-a1-2-review/](../a1-c-a1-2-review/PROVENANCE.md)), carried in the next authorized PR, not in a documentation-only CI cycle |
| Observations | The review's six, O-1 to O-6 ([A1.md](A1.md), section 16), **recorded and not implemented**. The standing warning's announcement is added to the VoiceOver script (steps 4.3 to 4.5). The accepted mobile chrome limitation stays accepted |
| A2-0, Badge | **Authorized**, as its own draft PR, separate from F2: confirm the four shadcn/ui variants against their intended treatments; failing-first tests; correct the renderer mapping with no catalog, contract, emitter, protocol, governance runtime or authority pin change; before-and-after evidence of the packaged examples and the Design system specimens; both A2UI versions; Astryx unaffected; light and dark, with foreground and background contrast; approval standing and the confirmation-contract boundaries kept. Stops for acceptance |
| A correction to section 7.5 | The four packaged shadcn/ui examples author **eight** Badges, but the default build draws **two**: order-detail-summary's "Delivered" and import-run-status's "Needs attention", in both A2UI versions. support-ticket-queue's three are emitted as table-cell text, and workspace-members-directory is not emitted under the current profile. A2-0's evidence covers the two drawn, plus all four variants side by side ([../badge-rendering/BADGE.md](../badge-rendering/BADGE.md)) |
| F2 | Unchanged: implementation, the emitter release and the authority's pin change need their own authorization. Not combined with A2-0 |
| A3, A4, A5, P4 | **Kept connected**: the designer-to-agent experience is planned as one, and the own-project agent demonstration is a product requirement, not a cosmetic destination. P4 stays a candidate, not authorized |
| Not authorized | Further V6 work, further A1 refinement, paid inference, delegated agents, experimental activation, an authority deployment |

### 7.7 The owner's decisions at A2-0's integration

A2-0, the Badge renderer correction, was accepted at `ee37c16`, with no further independent review for a bounded
correction.

| | Decision |
|---|---|
| A2-0 | **Merged** at the accepted head by merge commit `07b6cdf`, and verified: main CI, the automatic production deployment, the default artifact's boundaries, hosted AI off, production smoke and corrections, the authority absent, the local-only artifact's isolation ([../v6/ACCEPTANCE.md](../v6/ACCEPTANCE.md), section 18). **Closed** |
| The omitted-variant limitation | **Kept** for future catalog and renderer work, unchanged ([../badge-rendering/BADGE.md](../badge-rendering/BADGE.md), section 7) |
| Faint wireframe text | **Recorded** as its own rendering accessibility observation, not corrected: on the default build's light canvases the wireframe renderer's text inherits the page's light `--fg` (Progress about 1.2:1 to 1.3:1; Avatar by the same rule). Not a reopening of V6 and not part of A2-0 (BADGE.md section 9) |
| The performance watch | Row 10 recorded without recalibration; it completes the ten merges ([../v6/V6.0.md](../v6/V6.0.md), section 16) |
| F2 | **Authorized** within F2.md and F2-IMPLEMENTATION.md, including **F2-T2** (the emitter's release work, E1 to E7, proposed as 0.10.0) and **F2-T3** (the authority's toolchain pin and the prepared gates' verification). F2-T1, T4, T5 and T6 unchanged. The emitter's release candidate stops for targeted independent acceptance before it is published; no unpublished emitter in `main`. F2's acceptance criteria add **the destructive Button's text contrast in both appearances** (A2-0 measured 2.77:1 unsoftened in dark) |
| F2's stop condition | **Reached** before the release candidate's review: dspack-gen's lint (0.5.0, and every later version) refuses any property on a sub-component, and its generation grammar gives sub-components none, so a confirm's emphasis cannot be declared on `alert-dialog-action` ([../f2/F2-IMPLEMENTATION.md](../f2/F2-IMPLEMENTATION.md), section 10). **Decision F2-L is the owner's**: the recommendation is a property on the `alert-dialog` compound, described as how shadcn/ui applies it, with no dspack-gen change |
| A3, A4, A5, P4 | **Kept connected**; the own-project agent demonstration stays a product requirement evaluated with the conversion and data binding. P4 stays a candidate, not authorized |
| Not authorized | C5c, catalog expansion, renderer consolidation, native Tabs, A3 or other functional work; an authority deployment, experimental activation, paid inference, delegated agents |

### 7.8 The owner's decisions on F2-L

The owner accepted A2-0's integration and closure, and the decision to stop F2 at the lint condition rather than work
around it.

| | Decision |
|---|---|
| F2-L | **Decided: L1.** The confirm's emphasis is declared on the `alert-dialog` compound (`actionVariant`, Button's six source values, default `default`). It is a compound-level DSPack design declaration, not a claim that shadcn/ui's `AlertDialogAction` has a `variant` prop: shadcn/ui applies the look through `className={buttonVariants({ variant })}`, and the contract records the difference ([../f2/F2.md](../f2/F2.md), section 3.1). **L2 and L3 are not pursued** |
| The sub-component-property limitation | **Recorded** as a future architectural consideration for catalog expansion (C5) and repository import (C6), section 3. **No dspack-gen change authorized** |
| The release candidate | **Revised**: E1's new sub-component selector removed (unpublished, so never a supported API); E3 and E4 extended to the compound's own `self.props` read, with an explicit value map, a default and closed-vocabulary validation; E2, E5, E6 and E7 kept, with the frozen v1 behaviour and E5's report correction for C5c. Still 0.10.0 |
| The semantics | Declared by the designer, never inferred from labels; accepted by the existing lint and grammar; `confirmVariant` structural, not bindable; undeclared means `primary`; declared `destructive` maps to `destructive` whatever the label; invalid values and bindings fail closed; no confirm synthesized for an emphasis; renderer precedence, old catalogs, confirm messages and execution unchanged |
| The checkpoint | **Done** ([../f2/F2-IMPLEMENTATION.md](../f2/F2-IMPLEMENTATION.md), section 11; evidence in `../f2/evidence/rc-l1/`): the emitter's suites at both versions; lint acceptance; the packed candidate in a scratch copy of Composer; 36 of 36 outputs byte-identical for Astryx, the older shadcn contract and today's production pair; the prepared gates' artifact digest unchanged while the toolchain identity changes, so existing approvals need a re-check; older emitters refuse the new route features at load; E5 sufficient for C5c |
| Next | The emitter's draft PR and its exact-head CI, then **targeted independent acceptance**. No merge, tag or publish before it. F2-T2 and F2-T3 stay in effect within the revised scope |
| Not authorized | A lint release or grammar expansion, a protocol change, an authority deployment, experimental activation; A3, C5c, catalog expansion and other functional milestones |

**Needed later**, before the step named:

| # | Decision | Before |
|---|---|---|
| FR-7 | Model access for Pilot A (section 2.4) | A9; and before P4 is evaluated (section 7.3) |
| FR-8 | Who runs the Safari, VoiceOver and iOS scripts, on which devices; and whether participants will use Windows, which would add NVDA | A8 |
| PA-1 to PA-4 | Save and restore's own decisions ([../pilot-a/SAVE-AND-RESTORE.md](../pilot-a/SAVE-AND-RESTORE.md), section 7) | A6. **Taken** (section 7.27) |
| C5c-D1 to D12 | C5c's architectural decisions (#176) | C1; **not** Pilot A |
| — | Activation (where the experimental workspace is reachable) and participants | A9 |
| — | An authority deployment | B1 |

### 7.9 The owner's decisions on F2-G

Made on the F2-T3 stop report (F2-IMPLEMENTATION section 13). The record of the work is section 14 there.

| | Decision |
|---|---|
| F2-G | **G1.** A supported dspack-gen release compatible with the published dspack-emit 0.10.0, proposed as 0.7.1, subject to the compatibility findings and the repository's release conventions. **This supersedes the earlier restriction against a dspack-gen dependency release and a lint-pin transition for F2.** No grammar expansion, no unrelated generator feature, no publication before independent acceptance |
| The F2 work so far | Preserved (`72e00f4` to `c1723ae`). Not reverted, not merged, and no broken pull request opened |
| Compatibility first | Generator 0.5.0 against 0.7.0, measured on clean installs with scripted adapters. Stop if the upgrade needs unrelated behaviour changes, materially raises model-request cost, weakens governance or breaks compatibility. **Measured; none of the four** |
| The candidate | Dependency only, with failing-first tests through the complete pipeline, a Spinner at A2UI 1.0, and the packed candidate through Composer's actual Build in a scratch copy |
| The lint and toolchain move | Rehearsed in scratch only, distinct from the committed emitter-only checkpoint. **Not committed here until the generator is independently accepted, published and verified** |
| `block-bench` | Regenerating the affected deterministic shadcn/ui request records is approved when the contract lands: offline, with content compared, sizes and token estimates updated, live-run history preserved, its emitter kept, its method unchanged. Two request-hash changes were expected; **more must be reported before they are accepted** |
| F2's remaining acceptance | Every browser, accessibility, provenance, generated-artifact, governance and performance check still stands, and is not begun in place of the generator work. The foreground-coloured focus ring is provisionally accepted, subject to measurement; `fixture-006` stays as it is |
| External methods | gstack, pstack and tstack read at their current revisions and applied selectively; supplemental only; nothing installed, no script of theirs run (F2-IMPLEMENTATION 14.2) |
| Stop | At the review-ready generator candidate. No merge, tag or publish; no Composer deployment; no hosted AI; no C5c; no A3 |

**Reported back, for decision (F2-BB; decided as BB1, section 7.10).** `block-bench` loads the shipped shadcn/ui profile with its own emitter, 0.7.0,
which refuses the revised profile, so it can neither run its suite nor regenerate its records while it keeps that
emitter. And F2's contract changes all 22 recorded shadcn/ui generation requests, not two. The recommendation is BB1:
move `block-bench` to the generator and emitter Composer uses and regenerate its deterministic records with its own
script. This reverses F2-T5's "existing `block-bench` dependency boundary" (FR-4), whose premise was wrong. It does not
hold up the generator's acceptance.

**For catalog expansion and repository import (Track C), from this stop:** a package that both Composer and its
generator depend on has to move in both, in order: emitter, then generator, then Composer. Any future emitter release
that changes what a profile may say needs the generator's range checked before Composer's work begins.

### 7.10 The owner's decision on F2-BB

| | Decision |
|---|---|
| F2-BB | **BB1.** `block-bench` moves to the same generator and emitter versions as Composer during F2's integration |
| Supersedes | Keeping `block-bench`'s emitter (F2-T5's boundary under FR-4), and regenerating only two request records (7.9) |
| Accepted | The 22 affected shadcn/ui request records and the measured 0.27% request-byte increase |
| Conditions | The published and verified dspack-gen 0.7.1 and dspack-emit 0.10.0; regeneration through `block-bench`'s own script; live-model history and the benchmark's method preserved; every changed measurement and gate verdict explained; no live model, no inference cost; no frozen outdated contract; no hash edited by hand |
| Held | Until dspack-gen 0.7.1 is independently accepted, published and verified. aestheticfunction/dspack-gen#62's review target does not change; nothing is merged, tagged or published, and Composer's implementation does not continue at this checkpoint |

Record: F2-IMPLEMENTATION section 14.10.

### 7.11 The owner's decisions at dspack-gen 0.7.1's release authorization

| | Decision |
|---|---|
| Release | dspack-gen 0.7.1 from aestheticfunction/dspack-gen#62 (`b0df6bb`), with only its changelog heading dated. **Merged** (`1d427e0`, same tree as the release-ready `e315df6`; main CI green). The tag was refused by this session's proxy on both routes; **the owner pushed `v0.7.1`, the release workflow published it, and the published package is verified** (F2-IMPLEMENTATION 15.8) |
| F2-BB1, added | `block-bench` emits per A2UI version and validates each against its own catalog, with failing-first tests, distinct passed/failed/not-executed gates, regeneration by its script, the changed method explained, live-model history untouched, no model calls. Not the cross-version comparison or its bare `false`. Implemented with BB1, not now |
| F2's Composer acceptance | Still requires the twelve browser failures fixed (six keyboard focus, one hover contrast, two dark fills, one stale selector, two scrollable-region keyboard access) |
| Theme alias | Recorded as outside the emission path; no theme-dependency consolidation now |
| Held | Composer's generator and lint pins, BB1, the twelve failures and F2's Composer pull request, until 0.7.1 is published and verified and the owner authorizes F2-T3's resumption |

Record: F2-IMPLEMENTATION section 15.

### 7.12 The owner's decisions at F2-T3's resumption

| | Decision |
|---|---|
| F2-T3 | **Resumed and authorized through a review-ready pull request**: the generator and lint transition from the published packages, BB1 with its version-correct validation, the twelve browser failures, and all remaining F2 acceptance evidence. Not merging, not deploying |
| Generator and lint transition | Its own commit, toolchain only: dspack-gen `^0.7.1` and both lint pins, both locks rebuilt by their script. The artifact digest is unchanged, the toolchain identity changes, stale prepared gates are refused, and earlier approvals need an explicit re-check. Kept apart from the emitter-only checkpoint and from F2's own artifact changes |
| BB1 | `block-bench` on Composer's generator and emitter; each A2UI version's messages gated against that version's catalog; a gate that never ran is never a pass; records regenerated by the bench script; live-model history untouched; no model called. All 22 shadcn/ui request records and the measured +13,496 bytes (+0.27%) accounted for |
| The twelve browser failures | All resolved without weakening an assertion: the stale selector by role and name, the scrollable region by real keyboard access and not an axe exclusion |
| Fidelity and accessibility | Six distinct treatments measured in a browser; 4.5:1 text, 3:1 focus, the 2 px offset; triggers' and confirms' declared emphasis; nothing inferred from a label; historical messages unchanged; Astryx unchanged |
| History | Kept as made; no rewrite or force-push to tidy it |
| Outside F2 | The theme alias; further package modernization; sub-component grammar; catalog expansion; C5c; nested-dialog extraction; the concurrent withdrawal test; A3 and later |
| Not authorized | Merging the pull request; deploying; hosted AI or paid inference; a generator or emitter change |

**Where it stands:** implemented and verified locally, as a draft pull request from `claude/vibrant-shannon-v2fuf0`
for independent acceptance. Record: F2-IMPLEMENTATION section 16.

### 7.13 The owner's decision on S1 (the F2 Composer review)

| | Decision |
|---|---|
| The review | Accepted (`3c72efa`); no architectural or governance defect reopens F2. Preserved unedited under `d1-publication/f2-composer-acceptance-review/` |
| S1 | **Resolved before #188 merges**: the project-deletion confirmation at phone width, which F2's non-wrapping Button label widened. Corrected in the two dialog footers by wrapping actions when their container cannot hold one row; desktop unchanged; nothing hidden, shrunk or truncated |
| Other findings | Remain accepted as recorded |
| Edit cannot pan its artboard (I1) | Recorded for future designer-experience work; not redesigned under S1 |
| Not authorized | Merging; deploying; A3; foundational package changes; hosted AI; claiming Safari, iOS or VoiceOver validation |

**Where it stands:** corrected on #188 for targeted independent verification of S1. Record: F2-IMPLEMENTATION
section 17.

### 7.14 F2 accepted, integrated and closed

| | Decision or result |
|---|---|
| The S1 review | Accepted (`ce26592`), with no blocking or should-fix finding; preserved unedited under `d1-publication/f2-s1-review/` |
| The merge | #188 merged by merge commit `afe90c1`, pinned to the accepted head `f2f2532`; its tree is the accepted head's |
| Main CI | Run 49059567916 passed `test`, `protocol-p0`, `production-hosted-ai-off` and the Workers Builds check. Unit tests: shadcn-renderers 107, composer-core 1,025, block-bench 305, Composer 1,360, agent 66, authority 418 (3 skipped). Browser suites: web 109 (4 skipped), smoke and product 120, agent mode 90, experimental 819 (5 skipped), local-only 59, against the real agent 10. None failed or flaky. Protocol P0 inspected: "baseline unchanged", every catalog check passes at both versions, the S3 interop validators pass; Overview 1.55, in range |
| Production | Version `d3579040`, the one the merge's Workers Build uploaded, serves 100%. 22 of the merged tree's 30 default-build files are byte-identical on production, including the renderer chunk with S1's footer and the stylesheet; the rest are the usual build-dependent files. Smoke 31 of 32 (the accepted beacon exception); F2's spec and the earlier corrections 54 of 54 against production. Hosted AI off, authority absent, no experimental or local-runner marker |
| A2, F2 | **Closed** |
| Deferred, unchanged | Edit-mode artboard panning; a single label wider than a dialog; the inherited order-detail clipping at 360 px; the Overview performance watch; real Safari, iOS and VoiceOver validation (A8); the nested alert-dialog extraction limit; the concurrent withdrawal test; broader component coverage (Track C) |
| Next | A3 receives its own authorization; nothing in it has started |

Record: F2-IMPLEMENTATION section 18; [../v6/ACCEPTANCE.md](../v6/ACCEPTANCE.md), section 19.

### 7.15 A3 authorized, and stopped at its reconciliation

The owner authorized A3 after F2's closure: implementation through a review-ready draft pull request, within this
roadmap and [../v5/CONVERSION.md](../v5/CONVERSION.md), experimental only, with architectural stop conditions.

| | |
|---|---|
| Baseline | `main` at `afe90c1`; a clean branch from it, with the F2 closure records carried forward as documentation only |
| Reconciliation | The specification read against the merged code, and its mapping run through the real loader and checks on every packaged example of both design systems, at A2UI 0.9.1 and 1.0 ([A3.md](A3.md), section 2). Astryx fits as written |
| **The stop** | Two rows do not fit a current composition invariant. **A3-I:** a shadcn/ui text field cannot be a typed input, because the loader admits one only on a `text-input` node and shadcn/ui's is `input`. **A3-D:** a screen whose parts share a literal id (shadcn/ui Tabs) cannot be a template, because the loader needs each id once |
| Recommended | **I1:** convert within today's invariant; a shadcn/ui text field is carried and listed as not sent; the gap gets its own decision. **D1:** a fifth refusal, naming the ids. Neither changes the loader, the authority, the runtime version or a pin |
| Not done | Any implementation; a pull request; any change to `composer-core`'s acceptance, the authority, a lock or a pin; A4 |

**Decided:** A3-I = I1 and A3-D = D1 (section 7.16).

### 7.16 The owner's decisions on A3-I and A3-D, and A3 as built

The owner accepted the reconciliation and decided both questions as recommended. A3 resumed under its original
authorization, amended only by these.

| | Decision or result |
|---|---|
| **A3-I = I1** | A shadcn/ui text field is carried as it is, with its id and properties; no typed input is declared for it; it is listed with the controls whose value is not sent, saying typed input for this component is not available in compositions yet. Astryx's mapping stands. Nothing says a typed value is checked, sent or required before another action |
| **A3-D = D1** | A fifth refusal: a literal id on more than one part. No draft, no record; the ids are named; the screen is offered; nothing is renamed, removed or namespaced |
| Readings accepted | Undrawn parts by the workspace's own drawing rule; limits and date kinds tested with fixture contracts; an AlertDialog without an id reported as needing authoring; a journey step converts through its screen's Inspector; until A4 the report says data fields cannot be added yet |
| Built | `convertScreen` in `composer-core`, pure and deterministic; the workspace's facts from the real emitter, loader and re-check; a versioned device record written with the draft or not at all; the Reuse entry, the report dialog, and provenance in both Inspectors ([A3.md](A3.md), section 4) |
| Outcomes, identical at A2UI 0.9.1 and 1.0 | Astryx (6): 5 made with checks passing at once, 1 made needing authoring. shadcn/ui (14): 2 made with checks passing, 6 made needing authoring, 2 refused for a radio group, 3 refused by the rules, 1 refused for shared ids ([A3.md](A3.md), section 6). Not complete shadcn/ui form support |
| Governance | A converted composition is a draft; approval asks for its own passing check; no confirmation-registry entry, approval, approved definition, authority file, runtime version, pin or lock changes ([A3.md](A3.md), section 10) |
| Not done | A4 or any later milestone; I2; any loader, authority, emitter, generator or schema change; a merge, deployment or activation |

**Recorded for later decisions** (CONVERSION.md section 9; [A3.md](A3.md), section 16):

| | When |
|---|---|
| **Native typed input for shadcn/ui**: the loader's acceptance rule, password safeguards, input values across rendering, the runtime version and toolchain, the prepared-gates locks and approval transitions. Its own authorization; not assumed to come with A4 | To be revisited before Pilot A, preferably after A4 and before A5's evaluation scenarios are final |
| The discrepancy between C5 and D1.3a's record of shadcn/ui input support and the merged loader | Recorded; settled with the decision above |
| **An identity model for compound components** (a tab and its panel share an id by design), which also matters for repository import | Not scheduled; not implemented |

**Next:** independent acceptance of A3. A4 receives its own authorization after it.

### 7.17 A3's independent review, and the owner's dispositions

The independent review ([../a3-review/REVIEW.md](../a3-review/REVIEW.md), on `claude/magical-ptolemy-94p4nb` at
`bb07ca9`, carried into the pull request unedited) accepted A3's architecture, scope, mapping, governance, I1, D1 and
artifact isolation, with no blocking finding, and asked for targeted revisions. The owner's decision: resolve S1 to S4
before merge, with N1, N2 and N5, and correct the record's inaccuracies, without reopening the architecture.

| | Disposition |
|---|---|
| S1, S2 | The Inspector's list reads the draft's own declared actions and typed fields, matched by the governed attachment; each typed field no action sends is named on its own. Corrected |
| S3 | The Parameters sentence says only what the definition holds. Corrected |
| S4 | Refusals say why, offer no step that is not one, and name no internal milestone. Corrected |
| N1, N2 | The approval dialog says approval does not resolve what is left to author; checks and approval are said apart from what agents may run. Corrected |
| N5 | A conversion record naming another project is not read or written in this project's store. Corrected |
| N4, N6 | Corrected in [A3.md](A3.md) |
| N3, N7 to N9 | Deferred |

No authority, loader, schema, runtime version, manifest, emitter, generator or prepared-gates lock changed
([A3.md](A3.md), section 19). **Next:** targeted acceptance of the corrections; then the owner's decision on merging.
A4 receives its own authorization after A3's acceptance.

### 7.18 A3 accepted, integrated and closed

| | Decision or result |
|---|---|
| The corrections review | Accepted `b6c6652` (`b1a0bc6` on `claude/magical-ptolemy-94p4nb`), with no blocking or should-fix finding; preserved unedited under `d1-publication/a3-corrections-review/`, 16 of 16 checksums |
| C1 | An optional nit: a carried typed field stops reading as unsent while its action has two dispatchers; the duplicate-dispatcher line and the failed governed check remain, so approval is impossible. No commit for it; **a targeted regression requirement for A4** |
| The merge | #189 merged by merge commit `3f1bc85`, pinned to the accepted head `b6c6652`; its tree is the accepted head's |
| Main CI | Run 49129553154 passed `test`, `protocol-p0`, `production-hosted-ai-off` and the Workers Builds check. Unit tests: composer-core 1,073, Composer 1,422, authority 421 (3 skipped). Browser suites: web 109 (4 skipped), smoke and product 120, agent mode 90, experimental 855 (5 skipped) with both A3 specs at A2UI 0.9.1 and 1.0, local-only 59, against the real agent 10. None failed or flaky. Protocol P0 inspected: "baseline unchanged"; S3 validators pass. Overview 1.65, strip 0.99, in range; counts exact |
| Production | Version `6a568c80`, the one the merge's Workers Build uploaded, serves 100%, with bindings and settings identical to `d3579040`'s. The merged default build is byte-identical to `main`'s apart from build-dependent files; production serves the same entry chunks F2's closure recorded. Marker scan clean, conversion absent; smoke 31 of 32 (the beacon exception, with Chromium's favicon request); F2 and earlier rendering 54 of 54. Hosted AI off, authority absent, no experimental or local-runner marker |
| A3 | **Closed** |
| Carried to A4, within its scope | Track data-field bindings one by one; declared data is not bound data; accurate per-field and per-action feedback; **C1**; partial authoring never clears an unrelated requirement; replace the fixed-text guidance with A4's own controls; agent-supplied data apart from collected input; revisit native shadcn/ui typed input after A4, before A5's scenarios are final ([A3.md](A3.md), section 20.7) |
| Deferred, unchanged | The compound-component identity model; real Safari, iOS and VoiceOver (A8); the inherited responsive limits; password safeguards with native typed input; broader catalog coverage (Track C); N3 and N7 to N9; the items deferred at F2's closure |
| Next | A4 receives its own authorization; nothing in it has started |

Record: [A3.md](A3.md), section 20; [../v6/ACCEPTANCE.md](../v6/ACCEPTANCE.md), section 20.

### 7.19 A4 authorized, and as built

Authorized by the owner after A3's closure: designer-authored data fields and bindings, within section 2.3, through a
review-ready draft pull request and exact-head CI. Experimental only.

| | Decision or result |
|---|---|
| Baseline | `main` at `3f1bc85`; A3's closure records carried in first, documentation only (`d7228c6`, `eaf1eca`, `2eb5a29`), with both independent reviews and their evidence unedited |
| Reconciliation | No stop. Every A4 capability is already accepted by the composition schema, the loader and `expand.ts` (text, numbers, lists and repeats are the Sample's own; `boolean` is the schema's); A4 adds authoring operations over them. No schema, loader acceptance, runtime version, authority, registry, toolchain identity or lock changes |
| Built | "Add a data field…" in a draft's Details (text, number, true or false, a list of items with text and number fields), with its example value in the same validated edit; binding through the existing "What it shows"; removal refused while anything reads the field, in any state or scope; "Repeat for each item" |
| Repeat authoring | **In A4**, not split out. Refused for an element holding a declared action or a typed field: no action identity is rewritten. (As built, the declared-action refusal claimed a way through that does not exist; corrected, section 7.20) |
| Reference integrity | Editor-side: every reference in a definition is read; an edit that would add a reference to nothing declared is refused. The loader is unchanged |
| A3.md section 20.7 | Carried: data fields tracked one by one; declared is not bound; fixed text allowed; guidance apart from checks and approval; the fixed-text and rows guidance replaced ([../v5/CONVERSION.md](../v5/CONVERSION.md), section 12); coverage said for multi-state drafts. **C1 resolved**, with a test committed failing first |
| Governance | Drafts only; approved versions byte-identical; a new draft from an approved version has no approval; no approval criterion added; provenance and the source screen untouched; confirmation review as before |
| Production | No. The default artifact is clean of A4's markers, eight of them added to its check |
| For later decisions | Binding the words of a shadcn/ui table's cells, head and caption; editing a declared field in place; data fields in undo history. **Native shadcn/ui typed input is to be revisited now**, before A5's evaluation scenarios are final (section 7.16) |
| Not done | A5 or any later milestone; P4; any typed-input, catalog, emitter, generator, schema, authority or approval change; a merge, deployment or activation |

Record: [A4.md](A4.md).

### 7.20 A4's independent review and its corrections

The independent review (`c353ce7` on `claude/epic-bell-carr1b`, [../a4-review/REVIEW.md](../a4-review/REVIEW.md))
accepted A4's architecture, reference integrity and governance, and found two should-fix defects in what a designer is
told. The owner accepted it as a basis for targeted revisions and authorized only these corrections; A4 is not yet
accepted for merge.

| Finding | Disposition |
|---|---|
| **S1.** The repeat refusal for an element with a declared action sent the designer to a control that does not exist | **Corrected in words.** "This element contains a button (“Book”) with a declared action. Repeating elements with declared actions is not supported here yet." No action-removal operation; the loader's repeated-action requirements unchanged |
| **S2.** An optional field joined with text, or an optional number shown alone, cannot be drawn without its value, and nobody said so | **Corrected in words.** Said where the field is declared, where it is chosen (before Apply), on the canvas (no longer called a design rule for this failure; other expand failures keep the inherited title), in the remaining-authoring list and under checks, naming the field and the text. Fallbacks, guards and conditions that protect it give no warning; the Sample gives none. No runtime, schema, `$concat`, loader, check or approval change |
| **O1.** Two repeats of different lists could share an item name, so a moved reference silently read the other list | **Corrected** (elevated by the owner). A new repeat's item name avoids every loop name in use, deterministically; the move is then refused by the editor's existing guard. Existing definitions untouched |
| **O3.** Stopping a repeat after a reload works without losing the element, but nothing said how | **Corrected in words**, in the Inspector and the removal refusal; the path is verified in the browser to restore the template byte for byte. No "Stop repeating" control |
| **O4.** Approval is offered while a data-field form holds an unfinished declaration | **Corrected in words**: the dialog says the unfinished field is not included. Approval is unchanged and approves the stored draft byte for byte |
| O2, O5, O7 | Deferred, recorded |
| O6 (focus after "Used by") | Deferred; retained for the later designer-experience and accessibility validation |

Added to A5's considerations: a field may be optional according to the data declaration while a particular template
expression cannot expand without it; validated input is not proof of successful expansion; A5 must preserve the
governed host's refusal behaviour and must not treat declared optionality as a guarantee that a surface can be drawn.
This is a consideration, not an authorization.

Record: [A4.md](A4.md), section 20.

### 7.21 The corrections review, and SF1

The targeted independent review of the corrections (`0262839`,
[../a4-corrections-review/REVIEW.md](../a4-corrections-review/REVIEW.md)) accepted S1, O1, O3 and O4. They are not
reopened. It found one should-fix over-claim, **SF1**. The remaining-authoring list named an example as unable to be
drawn wherever its data lacked an optional value, even where the text needing it is not drawn: a repeat over no items,
or a branch not taken.

The owner authorized SF1 alone.

**Corrected.** An example is named only where its expansion was refused and the existing attribution traces the refusal
to that use. The general guidance stays, worded for where the text is drawn (the review's N3).

**Not changed:** the runtime, the schema, the loader, the checks, approval, authority, descriptions and dispatch.

Recorded, not implemented:

| Finding | Status |
|---|---|
| I1, I2 | Inherited wording |
| N1 (the note before Apply is not announced) | Retained under O6 and A8 |
| I4 (at 390 and 360 px, keyboard focus and its guidance under the sticky approval bar) | Retained under O6 and A8, and **to be verified and resolved before Pilot A readiness** |

Safari, real iOS and VoiceOver remain unverified. The A5 consideration stands: schema-valid data does not guarantee
expansion.

Record: [A4.md](A4.md), section 21.

### 7.22 A4 accepted, integrated and closed

| | Decision or result |
|---|---|
| The final review | ACCEPT of `73a5b8f` (`e62cd19` on `claude/epic-bell-carr1b`): no blocking or should-fix finding; one optional observation on inherited S2 wording, needing no correction. Preserved unedited under `d1-publication/a4-sf1-review/`, 47 of 47 checksums. Both earlier reviews remain byte-identical |
| Dispositions | S1, S2, SF1, O1, O3 and O4 corrected and accepted; O2, O5 and O7 deferred; O6 deferred and retained for the accessibility validation; A3's C1 fixed in A4 and held through every review |
| The merge | #190 merged by merge commit `caae8de`, pinned to the accepted head `73a5b8f`; its tree (`42ab805`) is the accepted head's |
| Main CI | Run 49216089083 passed `test`, `protocol-p0`, `production-hosted-ai-off` and the Workers Builds check. Unit tests: composer-core 1,104, Composer 1,462, authority 421 (3 skipped). Browser suites: web 109 (4 skipped), smoke and product 120, agent mode 90, experimental 883 (5 skipped) with A4's spec at A2UI 0.9.1 and 1.0, local-only 59, against the real agent 10. None failed or flaky. Protocol P0 “baseline unchanged”, its fail counts the recorded upstream rows. Strip 1.01, Overview 1.58, inside the watch range; nothing recalibrated |
| Production | Version `72489375`, the one the merge's Workers Build uploaded, serves 100%, with bindings and settings identical to `6a568c80`'s. The merged default build is byte-identical to `main`'s apart from build-dependent files; production serves the same entry chunks F2's and A3's closures recorded. Marker scan clean, A4's authoring absent; smoke 31 of 32 (the beacon and favicon exception); rendering 54 of 54; hosted AI off, only `scripted`; no authority database, namespace or routes |
| A4 | **Closed.** In the experimental workspace only; not publicly available, not activated |
| Carried, unchanged | Inherited repeat-item collisions; in-place field editing; a stop-repeating control; fallback and conditional binding; repeating declared actions or typed inputs; true or false as text; shadcn/ui table text; native shadcn/ui typed inputs and their password safeguards; I1 and I2; the deferred designer-experience findings; the responsive and performance watch; broader component coverage (Track C) |
| Retained under O6 and A8 | N1, the guidance before Apply is not announced; I4, the sticky approval bar over keyboard focus at 360 and 390 px, **to be resolved and verified before Pilot A readiness**; Safari, real iOS and VoiceOver |
| For A5 | Agent data conforms to declared types and constraints; schema-valid data does not guarantee expansion; missing optional data alone does not establish failure; governed expansion and refusal are authoritative; an unused field is not a defect; checks and approval do not establish fitness for every task; authored is not eligible; existing project, version and governance boundaries hold. Native shadcn/ui typed input and shadcn/ui table text remain **separate owner decisions before A5's scenarios are final** |
| Next | A5 receives its own authorization; nothing in it has started |

Record: [A4.md](A4.md), section 22; [../v6/ACCEPTANCE.md](../v6/ACCEPTANCE.md), section 21.

### 7.23 A5 authorized, and as built

| | Decision or result |
|---|---|
| Authorization | A5 within the adopted P1 scope and PG-1 to PG-5: implementation, local verification, a draft pull request and exact-head CI; stop for independent acceptance. No merge, deployment, activation, A6 or later step |
| The owner's decisions for A5 | **Native shadcn/ui typed inputs**: not in A5; kept as a separate, high-priority architectural assessment before Pilot A readiness, covering the loader, sensitive and password inputs, rendering, runtime identity, toolchain changes, locks and approval transitions. **shadcn/ui table text**: not in A5; a separate authoring enhancement needing its own authorization; no table, row-value, binding or emitter semantics changed for A5. **Scenarios**: Astryx where typed inputs are declared; shadcn/ui for data-filled display compositions and supported actions. Neither capability is a prerequisite of A5 |
| Baseline | `main` at `caae8de`; A4's four closure commits carried in, documentation only, every review byte-identical and checksummed ([A5.md](A5.md), section 1) |
| Reconciliation | Discovery, eligibility, the agent-facing description, exact-version resolution and the governed host serve a project unchanged. Nothing foundational changes; no stop. Found: a fourth bar place overflows at 820, 360 and 320 px, so Agents is a view of a project's Compositions (D1); "the same purpose" has no rule, so step 2 is discovery's whole eligible list, unranked; a list's item fields are not in the agent-facing description (existing behaviour, recorded) ([A5.md](A5.md), sections 3 and 4) |
| As built | A project's Agents view of `discover()`'s two lists, with each reason's path or the words that nothing in the project changes it; the eligibility box in a project's Approval section with six facts said apart (checks, device approval, eligibility, task suitability, publication, execution); "Try it as an agent would" in four steps under "Agent simulation · on this device · nothing is sent.", the designer choosing, the composition's own examples and declared fields, the governed host's result or refusal; presses explained, nothing dispatched; a consequential action said to need a task, which a project has none of; changes in another tab reflected without a reload, a reference no longer usable refused and never replaced. One additive change outside the UI: a refused resolution carries the host's own `stage` and `rule` ([A5.md](A5.md), section 7) |
| Evidence | Unit tests failing first against a stub (12 failed: 11 stub, 1 real), then Composer 1,481 and `composer-core` 1,104 passed, typecheck clean. The A5 browser spec failing first against the baseline build (10 failed, the Sample's 2 passed), then 14 of 14 at A2UI 0.9.1 and 1.0: a kept screen to simulation in Astryx and in shadcn/ui, lists and A4's expander refusal, exclusions and a withdrawal in another tab, the Sample, layouts and themes with axe, several compositions and a private value. Records and authority unchanged by a simulation; no request. Default artifact clean of 119 markers; local-only isolation holds ([A5.md](A5.md), sections 8 to 10) |
| Limitations | A list's item fields are not described to agents; A4's inherited S2 wording reads "the text of a text" for an Astryx text; the project's Agents is not a bar place; no shadcn/ui typed input, table text or repeated interactive element is demonstrated; nothing can commit a consequential action (no tasks: B0/P3); Safari, real iOS and VoiceOver unverified, N1 and I4 retained under O6 and A8 ([A5.md](A5.md), section 11) |
| Not done | P4, P3, a project Playground, live execution, publication, authority capabilities, native shadcn/ui typed inputs, shadcn/ui table text, C5c, catalog expansion, DSPack import or export, A6 or later; a merge, deployment or activation |
| Next | Independent acceptance of A5: done, section 7.24 |

Record: [A5.md](A5.md).

### 7.24 A5's independent review, and its targeted corrections

| | Decision or result |
|---|---|
| The review | TARGETED REVISIONS REQUIRED (`be412f1`, branch `claude/zealous-cori-db01w0`), of `69b5c18`. Preserved unedited in `539ffb6`: 126 files, 125 of 125 checksums, tree equal to `be412f1`'s |
| The owner's decision | Accept the verdict; correct B1, B2, S1 to S7 and O1 only, within A5's scope; no merge, deployment, activation, release, hosted AI or A6 |
| B1, B2, S1, S2, O1 | The simulation's asynchronous lifecycle moved into `simulation-lifecycle.ts`: every evaluation and showing carries its request, selection and authority epoch, and is applied only while all three are current and the simulation is open. A drawn surface keeps its own reference, definition and input, and is drawn only while it is the chosen one's and the latest evaluation allows it. Failures end, are said as unknown standing (not a withdrawal or a refusal), and can be checked again. No eligibility predicate added; `discover`, `authorizeReference` and `resolve` unchanged. Four resizes: 24 authority reads and 216 digests before, none after |
| S3, S4, S6 | "Consequential: an agent cannot commit this from a composition alone."; the private-value path distinguishes an authority's agents from this device's simulation, with no masking advice (R22); step 3 says the form knows more than an agent is told, and parameters are said apart. Words only |
| S5 | J1's authority comparison reads the project's own database and store, asserts the approval record and is shown sensitive on an isolated copy |
| S7 | No arrival timer: focus moves to Agents' heading only if it has not moved since the press; return focuses the originating Try button, or the heading |
| Evidence | Failing first: 20 real browser failures of the candidate (L1 to L11, both A2UI versions), 16 controller tests against a stub, 5 wording tests (2 real), S5's vacuity shown. Passing: the lifecycle spec 24 of 24 (L1 to L11 also 66 of 66 over three repeats), the A5 journeys 14 of 14, J6 10 of 10 repeats, Composer 1,501 and `composer-core` 1,104 units, typecheck, the full experimental, local-only, smoke and real-agent suites ([A5.md](A5.md), sections 13.4 and 13.6). One gap in the first correction (a set-aside showing not said while an earlier surface was drawn) was found by the screenshot run, failed first (L12) and is corrected |
| R9, for later decisions | A complete agent-facing input contract (scalar constraints, enum choices, list item schemas and limits, nested objects, parameters and defaults, action payloads) and project- or authority-scoped references, **before P4 and before any external consumption**. Not implemented; no contract change authorized |
| Kept as classified | O2 to O7 deferred (optional); I1 to I4 inherited (O6/A8 with N1, I4-A4, Safari, iOS, VoiceOver); the review's D1 to D3 separate future decisions |
| Not done | O2 to O7, I1 to I4, native shadcn/ui typed inputs, table text, repeated interactive authoring, P3, P4, C5c, catalog expansion, live execution, A6; a merge, deployment or activation |
| Next | Targeted independent acceptance of the corrections: done, section 7.25 |

Record: [A5.md](A5.md), section 13; [../a5-review/REVIEW.md](../a5-review/REVIEW.md).

### 7.25 The corrections review, and N1

| | Decision or result |
|---|---|
| The review | TARGETED REVISIONS REQUIRED (`2fcc96d`), of `f89ab9e`, with one should-fix finding, N1. Preserved unedited in `1339869`: 105 files, 104 of 104 checksums, tree equal to `2fcc96d`'s; the original A5 review and every earlier review unchanged |
| The owner's decision | B1, B2, S2 to S7 and O1 accepted; S1 accepted except N1; L12 accepted. N1 alone authorized, with its regression evidence and records. Nothing reopened or broadened; no merge, deployment, activation, release, hosted AI, self-acceptance or A6 |
| N1 | An evaluation already pending when a showing's own authorization refused the version, or failed to read the authority, could restore a usable standing with its older answer. Corrected as the review recommended: once the showing's own token is current, its refusal and its failure also set pending evaluations aside (`7461c16`). No change to discovery, authorization, resolution, the governed host or the authorization policy |
| Evidence | Failing first (`af7e781`): 3 real unit failures and 2 controls passing; L13 and L14 4 of 4 real failures at both A2UI versions. Passing: units 21 of 21 and 44 of 44; L13 and L14 12 of 12 over three repeats; the lifecycle spec and J1 to J7 42 of 42; Composer 1,506 and `composer-core` 1,104; typecheck; local-only 59; isolation and the eleven markers. The two controls each catch an over-broad variant ([A5.md](A5.md), section 14) |
| Retained as classified | OA (with D2), OB, OC, OD, N2 (O6/A8), OT, the shared `DiscoveryPanel` refresh; O2 to O7, I1 to I4, D1 to D3; R9's agent-facing contract before P4 and external consumption; the shadcn/ui typed-input and table-text decisions; O6/A8, including the sticky approval bar over focus at 360 and 390 px |
| Next | Targeted independent acceptance of N1: done, ACCEPT (section 7.26) |

Record: [A5.md](A5.md), section 14; [../a5-corrections-review/REVIEW.md](../a5-corrections-review/REVIEW.md).

### 7.26 A5 accepted, integrated and closed

| | Decision or result |
|---|---|
| The final review | ACCEPT of `4c1f2d9` (`e5a93de` on `claude/zealous-cori-db01w0`): no blocking or should-fix finding; two optional coverage observations, NO1 and NO2, recorded without implementation. Preserved unedited under `d1-publication/a5-n1-review/` (`accd4b3`), 53 files, 52 of 52 checksums. Every earlier review byte-identical |
| Dispositions | B1, B2, S1 to S7, O1, L12 and N1 corrected and accepted; OA (with D2), OB, OC, OD, N2 and OT optional and retained; O2 to O7 deferred; I1 to I4 inherited; D1 to D3 future decisions |
| The merge | #191 merged by merge commit `4e63493`, pinned to the accepted head `4c1f2d9`; parents `caae8de` and `4c1f2d9`; its tree (`4b6585b4`) is the accepted head's |
| Main CI | Run 49432101601 passed `test`, `protocol-p0`, `production-hosted-ai-off` (ran on `main`) and the Workers Builds check. Unit tests: composer-core 1,104, Composer 1,506, authority 421 (3 skipped). Browser suites: web 109 (4 skipped), smoke and product 120, agent mode 90, experimental 925 (5 skipped) with A5's journeys and lifecycle spec at A2UI 0.9.1 and 1.0, local-only 59, against the real agent 10. None failed or flaky. Protocol P0 "baseline unchanged", its fail counts the recorded upstream rows. Strip 0.96, Overview 1.59; nothing recalibrated |
| Production | Version `a38036ec`, the one the merge's Workers Build uploaded, serves 100% (deployment `3b60f0df`), with bindings and settings identical to `72489375`'s. The default artifact is unchanged: the same entry chunks as A4's closure; marker scan clean of all 123 markers, the eleven A5 markers and the runner markers absent; smoke 31 of 32 (the beacon exception); rendering 54 of 54; hosted AI off, only `scripted`; no authority database, namespace or routes |
| A5 | **Closed.** In the experimental workspace only; not publicly available, not activated |
| Carried, unchanged | R9's agent-facing input contract before P4 and external consumption; the native shadcn/ui typed-input and table-text decisions; the shared `DiscoveryPanel` refresh; OA (with D2), OB, OC, OD, N2, OT, NO1, NO2; O2 to O7, I1 to I4, D1 to D3; the performance watch and every other recorded deferral |
| Retained under O6 and A8 | The sticky approval bar over keyboard focus at 360 and 390 px, **to be resolved and verified before Pilot A readiness**; unannounced guidance and the live region after recovery; Safari, real iOS and VoiceOver |
| Not authorized by the closure | Live agent selection, external consumption, publication, action execution or consequential commitments |
| Next | A6 receives its own authorization; nothing in it has started |

Record: [A5.md](A5.md), section 15; [../v6/ACCEPTANCE.md](../v6/ACCEPTANCE.md), section 22.

### 7.27 PA-1 to PA-4, and A6a authorized and as built

| | Decision or result |
|---|---|
| The owner's decisions | A5's closure report accepted; A5 formally closed. **PA-1**: the bounded Pilot A save-and-restore plan adopted, distinct from DSPack portability and design-system repository import. **PA-2**: PORTABILITY.md's P1, P2, P4 and P6 accepted; P3 and P5 deferred. **PA-3**: "Save a copy…" in the project chip and "Restore a copy…" on Projects; Export catalog stays a Design system action. **PA-4**: the roadmap's sequencing; A6a's notice ships one release before A6's exporter writes compositions. They set A6's direction and do not authorize all of it |
| Authorization | **A6a only**: reconciliation, implementation and tests, local verification, a draft pull request, exact-head CI, documentation and evidence; stop for independent acceptance. No merge, manual deployment, experimental activation, hosted AI, paid inference, package release, authority provisioning or A6 proper. A6a may change the default artifact; its isolation scan may not be weakened |
| Baseline | `main` at `4e63493`. A5's closure records carried in as documentation only (`accd4b3` → `b4edc43`, `58eb2ef` → `cabc9df`), tree equal to `58eb2ef`'s. The final A5 review: 53 files, 52 of 52. Every earlier review is tree-identical, and each checksum file verifies. Emitter 0.10.0, generator 0.7.1, the protocol baselines, the prepared-gates lock and runtime `r1a-3` are unchanged ([A6a.md](A6a.md), section 1) |
| Reconciliation | One reader serves both builds, and it dropped a `compositions` section in silence. Neither build can keep an imported project's compositions. The writer writes none. A truthful disclosure needs no change to the interaction or the format: **no stop**. An empty section is no compositions; an unreadable one is treated as present. The export screen's sentence belongs to A6's exporter ([A6a.md](A6a.md), section 4) |
| As built | **Default:** the import's own notice says P4's sentence. It also says the project was imported without them, that the file still has them, and that an export will not include them. This replaces "Export again to move it on". It is brought into view when Build opens below the fold on a phone. **Experimental:** a standing warning with Dismiss, beside the unchanged toast. Nothing of the section is read into the project or stored. The writer, the format, refusals, identity and every other record are unchanged ([A6a.md](A6a.md), sections 5 to 7) |
| Evidence | **Failing first:** 7 of 21 unit tests, and 2 of 5 browser tests in each build (6 with the phone journeys), each failing on its intended assertion. **Passing:** units 21 of 21 (Composer 1,517, `composer-core` 1,104); browser 6 of 6 in each build; two negative controls show the byte-identity assertions can fail. **Before and after screenshots** at 1440 and 390 px. **The default artifact** is the same 30 files, with one chunk changed. The strings it adds are exactly A6a's, and the scan is clean of all 123 markers. Local-only isolation holds. **Exact-head CI** on #192 at `286e442` (run 49453374772) passed `test` and `protocol-p0`, with "baseline unchanged" and the S3 validators passing, and the Workers Build. `production-hosted-ai-off` was skipped, as on every pull request. Experimental 931 (5 skipped), smoke and product 126; strip 0.99, Overview 1.65; nothing recalibrated. Production is unchanged ([A6a.md](A6a.md), sections 8 to 10) |
| Carried into A6 | [A6a.md](A6a.md), section 12. Definitions carry `status: "approved"`, so P6's separation is a model change before any restore. Composition hashes are SHA-256 of `JSON.stringify` with no canonical form, so "recomputed and compared" needs one named. The conversion record holds no report, and its `project` must be rewritten to the new project. The binding, record versions and an import report are new stored state, and a multi-store restore needs an order and rollback. None of these is implemented or resolved |
| Carried, unchanged | Every deferral in section 7.26, including R9, the shadcn/ui typed-input and table-text decisions, O6/A8 and the Overview performance watch; P3 and P5 |
| Next | Independent acceptance of A6a. Once it is accepted, merged and verified in production, A6's saver and restorer need a separate authorization |

Record: [A6a.md](A6a.md).

### 7.28 A6a's independent review, and the S1 correction

| | |
|---|---|
| The review | `e85a527` (on `claude/peaceful-gates-jjh9v8`), of candidate `3195e62` and its CI run 49459583717: **TARGETED REVISIONS REQUIRED**. Nothing blocking. One "should fix", **S1**: at 320 and 390 px, a second import with compositions under the same project name left the default build's disclosure above the screen, because the step that brings it into view depended on the notice's text, and the text did not change. Optional O1 to O5; six qualifications of the A6 inputs |
| The owner's decision | The verdict accepted, and every reviewed area but S1. **S1's minimal correction, focused regression evidence and documentation only.** O3 not to be implemented. No architecture reopened, no legacy redesign, no A6 proper, merge, deployment, experimental activation, hosted AI, package release or self-acceptance |
| Preserved | The review, unedited, as `fdfaaa9`: 103 files, 102 of 102 checksums, tree equal to `e85a527`'s; every earlier review unchanged ([A6a.md](A6a.md), section 15.2) |
| Reproduced | With the review's own probe, on `3195e62`'s build: the second import's notice at −466.5 to −312 (320) and −119.5 to −4 (390), none of it on screen. Records equal the review's |
| Corrected | `0caeb3b`. The default build counts its disclosures (`importDisclosure`, raised once per import whose compositions were not kept; never stored), and the step runs once per new count instead of per notice text. A project name containing the sentence no longer moves the page (O2). Wording, styling, focus, the experimental warning, the reader, the writer and format 0.1 unchanged. The experimental source is byte-identical to `3195e62`'s |
| Evidence | **Failing first** (`c1285e9`): 3 of 5 new default tests fail on `3195e62`'s code: the same file twice and two files under one name (ratio 0), and the name containing the sentence (page moved). The ordinary-import, project-opening, refusal and cancel guards pass before and after, as does one experimental guard. **Passing:** default spec 11 of 11, experimental 7 of 7, smoke and product 131, units 1,517. **Measured** at 1440, 390 and 320 px, before and after, with screenshots. **The default artifact** against `3195e62`'s: the same 30 files, one chunk +110 bytes, no string literal added; the scan clean of all 123 markers. **Exact-head CI** at `6749298` (run 49532327810) passed `test` and `protocol-p0` ("baseline unchanged", the S3 validators passing) and the Workers Build, which deployed nothing. Smoke and product 131, experimental 932 (5 skipped), local-only 59. Strip 1.02; Overview 1.73, above the watch range and below its limit, nothing recalibrated. `production-hosted-ai-off` was skipped, as on every pull request. Production is unchanged ([A6a.md](A6a.md), sections 15.3 to 15.8) |
| Recorded for A6 | Five qualifications ([A6a.md](A6a.md), section 12.1). `status` is inside the content hash, so finalized-state separation and content identity are one decision. The hash is over the parser's output, so top-level key order in a file does not change it and nested order can. A new field in a version-1 record can be overwritten by an older build. Composition content must stay in `compositions.items`. The default reader's block-provenance loss is still to be addressed. None implemented |
| Carried, unchanged | D1 to D6 as accepted and qualified; R9; the native shadcn/ui decisions; P3 and P5; O6/A8; real-device validation; the Overview performance watch; every earlier deferral |
| Next | A targeted independent review of S1 and its immediate regression boundary. Then acceptance, merge and production verification of A6a, before any authorization of A6 proper |

Record: [A6a.md](A6a.md), sections 15 and 16.

### 7.29 A6a accepted, integrated and closed

| | Decision or result |
|---|---|
| The final review | ACCEPT of `88f686e` (`e73be0a` on `claude/peaceful-gates-jjh9v8`): S1 resolved; no blocking or should-fix finding. Preserved unedited under `d1-publication/a6a-corrections-review/` (`e5f75dc`), 87 files, 86 of 86 checksums. The original review (`e85a527`) and every earlier review byte-identical |
| Dispositions | S1 corrected and accepted; O2 resolved by S1; O5 met; O1, O3 (not implemented) and O4 and the inherited observations as recorded; the repeated identical disclosure's announcement unverified, under A8; the implementer's unidentified unit failure still disclosed, not attributed to the reviewer's identified cause. No further correction cycle |
| The merge | #192 merged by merge commit `1f44d45`, pinned to the accepted head `88f686e`; parents `4e63493` and `88f686e`; its tree (`4e29e971`) is the accepted head's |
| Main CI | Run 49564063998 passed `test`, `protocol-p0`, `production-hosted-ai-off` (ran on `main`, 20 rounds spanning the deployment) and the Workers Builds check. Unit tests: composer-core 1,104, Composer 1,517, authority 421 (3 skipped). Typecheck passed. Browser suites: web 109 (4 skipped), smoke and product 131 with A6a's default spec, agent mode 90, experimental 932 (5 skipped) with A6a's experimental spec, local-only 59, against the real agent 10. None failed or flaky. Default artifact 30 files clean of 123 markers; local-only isolation holds. Protocol P0 "baseline unchanged", its fail counts the recorded upstream rows; the S3 validators pass. Strip 1.13, Overview 1.66; nothing recalibrated |
| Production | Version `ce724afc`, the one the merge's Workers Build uploaded, serves 100% (deployment `00a28c84`), with bindings and settings identical to `a38036ec`'s. **The default artifact changes as A6a intends:** production serves the merged default build, with chunk 414 (the reader and the disclosure) and the webpack runtime renamed, and every other file name as at A5; marker scan clean of all 123 markers; the experimental warning, workspace, A5's simulation and the runner absent. Smoke 31 of 32 (the beacon exception); rendering 54 of 54; **A6a's default spec 11 of 11 against the live site**, the five journeys with synthetic files, the disclosure on screen after repeated same-name imports at 390 and 320 px and the export still without compositions; hosted AI off, only `scripted`; no authority database, namespace or routes |
| A6a | **Closed.** In production, in the default and the experimental readers. **PA-4 met: the notice shipped before A6's writer** |
| Carried into A6, unchanged | Section 12's considerations and section 12.1's Q1 to Q5 ([A6a.md](A6a.md)): `status` inside the content hash; the hash over the parser's output; a new field in a version-1 record overwritten by an older build; composition content inside `compositions.items`; the default reader's block-provenance loss. A3's conversion record as it is (`composition`, `screen`, `project`, `at`, `surface`, `source`; no report), with its `project` to be rewritten on restore. None implemented |
| Carried, unchanged | R9 before P4 and external consumption; the native shadcn/ui typed-input and table-text decisions; P3 and P5; O6/A8 (the sticky approval bar at 360 and 390 px, screen-reader announcements, Safari, real iOS, VoiceOver); every A5 and earlier optional, inherited and deferred finding; the Overview performance watch |
| Next | **A6 proper begins with a separate, read-only architectural reconciliation, under its own authorization.** Nothing in it has started |

Record: [A6a.md](A6a.md), section 17; [../v6/ACCEPTANCE.md](../v6/ACCEPTANCE.md), section 23.

### 7.30 A6's architecture, and the owner's decisions

| | Decision or result |
|---|---|
| The reconciliation | Read-only, on `claude/zen-cerf-guson4`, checkpoint `2e8f105`: [A6-ARCHITECTURE.md](A6-ARCHITECTURE.md) with its evidence (probes 1 to 5, the 152-site status-reader inventory), 22 files, 21 of 21 checksums. Nothing under `apps/` or `packages/` changed |
| The owner's decision | The direction is adopted: no definition-schema change, runtime identity transition, record migration or invalidation of composition identities. A6-D1 to A6-D19 adopted with qualifications, recorded apart from the unedited architecture in [A6-DECISIONS.md](A6-DECISIONS.md). PA-1 to PA-4 and P1, P2, P4 and P6 stand; P3 and P5 deferred |
| Authorization | **A6.1 only**: G1, G2, G3 and a minimal own-project origin safety correction. Not G4 to G7, A6.2 or A6.3; no change to the definition schema, loader, runtime hashes or identity, gates locks, foundational packages, server authority policy, record schemas, envelope versions, dependencies or protocol baselines; no migration, merge, deployment, activation, hosted AI, paid model or release |
| Checkpoints | Before A6.2: integrity coverage of finalization metadata and gate-relevant provenance; serialization and key order; design-system identity against differing packaged versions; refusal rules at each level; preserving unavailable definitions when saving; release history. Before A6.3: real browser quota and storage failures; concurrent restores and registry mutations; interruption around the registry commit; journal cleanup; rollback and retry; old builds' registry writes ([A6-DECISIONS.md](A6-DECISIONS.md), section 4) |

### 7.31 A6.1 authorized, and as built

| | Decision or result |
|---|---|
| Baseline | `main` at `1f44d45`; the A6a closure (`e5f75dc`, `6c67cad`) and the architecture (`d6cb1bc`, `2e8f105`) carried as documentation only. A6a's final review 87 files, 86 of 86; every earlier review verifies. Emitter 0.10.0, generator 0.7.1, runtime `r1a-3`; production `ce724afc` at 100% (deployment `00a28c84`) |
| As built | **G1**: in a project, the status, lists, gallery, Approval section, version menu, Agents card, eligibility words, inspector, promotion details and technical details say "Finalized · not approved on this device" for a finalized version with no approval here, and "approvals on this device can't be read" when the authority can't be read; withdrawal is offered only of a recorded approval. **Origin**: `originOf` makes every own-project version this device's, whatever its origin entry, at the workspace boundary; composer-core's eligibility unchanged. **G2**: unopenable stored definitions are kept by every drafts and versions writer, their ids taken, numbering above them, a colliding draft refused. **G3**: `addProjectEntry`, in a module nothing imports. The Sample is unchanged ([A6.1.md](A6.1.md), section 5) |
| Evidence | Failing first: 42 of 69 unit tests and 10 of 14 browser tests, on their intended assertions, against the unchanged source; G2 and origin failures reproduce existing behavior, G1's standing and G3's are new inputs and a new function. Passing: see [A6.1.md](A6.1.md), sections 7 to 9. The default artifact: 30 files, 27 byte-identical, the runtime keeping production's name; clean of 123 markers. A first placement of G3 in `projects.ts` renamed the default webpack runtime and was moved. Exact-head CI at `f3e8b02` (run 49602072144): `test` and `protocol-p0` success, Composer 1,595 units, the experimental suite 946 passed (5 skipped), `baseline unchanged`, strip 1.04 and Overview 1.63; `production-hosted-ai-off` skipped. Production unchanged on `ce724afc` |
| Next | Superseded by section 7.32 |

Record: [A6.1.md](A6.1.md); the decisions, [A6-DECISIONS.md](A6-DECISIONS.md).

### 7.32 A6.1 reviewed; F-1, S-1 and S-2 corrected

| | Decision or result |
|---|---|
| Review | `4055ad9` ([../a6-1-review/REVIEW.md](../a6-1-review/REVIEW.md)), of `0fe84d9`: **TARGETED REVISIONS REQUIRED**. Preserved unedited at `c13737a`: 95 files, 94 of 94 checksums, the tree equal to `4055ad9`'s |
| Owner's decision | The verdict accepted. G1, own-project origin safety, G2 in projects, G3's write behavior, the protected architecture and artifact isolation accepted. **F-1, S-1 and S-2 authorized, nothing else** ([A6-DECISIONS.md](A6-DECISIONS.md), section 6) |
| F-1 | In the Sample, an approval and then a packaged-draft discard wrote a finalized version this build can't open a second time (four after a second session), and a record holding it twice is refused "given twice" once a build can open it. Corrected in `approvedToStore`: a kept definition is not written again when the list holds an identical one; differing definitions under one id and version are both kept, never resolved; copies already stored are not repaired |
| S-1 | `addProjectEntry`'s `not-listed` is now `commit-unconfirmed`: written, not confirmed, possibly listed. Still unused. **A6.3 prerequisite:** an unconfirmed commit never directly authorizes deleting staged project content; A6.3 establishes the registry state by project id, accounts for concurrency and defines safe recovery when it stays unreadable |
| S-2 | The V6d failure's cause is recorded as not established; every later result is listed |
| Evidence | Failing first (`b882283`): F-1 6 of 11, S-1 5 of 16, on their intended assertions. Corrected (`5cb1ddb`): A6.1 units 94 of 94, Composer 1,611, composer-core 1,104, typecheck; targeted browser regressions 274 of 274 on two workers, V6d included; the default artifact as before (27 of 30 identical, 123 markers clean); local-only isolation holds. Exact-head CI at `5cb1ddb` (run 49655942649): `test` and `protocol-p0` success, Composer 1,611, experimental 946 passed (5 skipped), `baseline unchanged`, strip 1.05 and Overview 1.60; `production-hosted-ai-off` skipped. Details: [A6.1.md](A6.1.md), section 16 |
| Retained | Every finding the owner retained (I-1 to I-7, O-1 to O-4, D-2, the V6d cause), the six before-A6.2 and six before-A6.3 checkpoints, every exclusion, accessibility obligation and performance watch |
| Next | Superseded by section 7.33 |

### 7.33 A6.1 accepted, integrated and closed

| | Decision or result |
|---|---|
| The final review | ACCEPT of `33c870b` (`e8ee0fe` on `claude/beautiful-hamilton-si4cqr`): F-1, S-1 and S-2 corrected; no blocking or should-fix finding; T-1, T-2 and D-1 optional. Preserved unedited under `d1-publication/a6-1-corrections-review/` (`fce251a`), 56 files, 55 of 55 checksums, its tree equal to `e8ee0fe`'s. The original review (`4055ad9`, 95 files, 94 of 94) and every earlier review byte-identical |
| Dispositions | **F-1** accepted: no identical duplicate through the approval-then-discard sequence; differing definitions at one id and version preserved; historical duplicates neither repaired nor expanded; serialized-content comparison accepted within the existing storage representation, with no canonical hashing or repair authorized. **S-1** accepted: `commit-unconfirmed` represents an uncertain registry write; no retry, rollback, deletion or production consumer. **S-2** accepted: the V6d attribution withdrawn, its cause unestablished. **T-1, T-2** recorded and deferred; the accepted tests unchanged. **D-1** met by [A6.1.md](A6.1.md) section 17.6 |
| The merge | #193 marked ready and merged by merge commit `b0815a4`, pinned to the accepted head `33c870b`; parents `1f44d45` and `33c870b`; its tree (`31032699`) is the accepted head's. No unreviewed change entered `main` |
| Main CI | Run 49697165826 passed `test`, `protocol-p0`, `production-hosted-ai-off` (ran on `main`, 20 rounds spanning the deployment) and the Workers Builds check. Unit tests: Composer 1,611, composer-core 1,104, authority 421 (3 skipped); typecheck passed; prepared gates match their lock; the independent agent 190 of 190. Browser suites: web 109 (4 skipped), smoke and product 131, agent mode 90, experimental 946 (5 skipped), local-only 59, against the real agent 10. None failed or flaky. Default artifact 30 files clean of 123 markers; experimental and local-only isolation hold. Protocol P0 "baseline unchanged"; the S3 validators pass. Strip 1.07, Overview 1.61; nothing recalibrated |
| Production | Version `095857fd`, uploaded by the merge's Workers Build, serves 100% (deployment `02187a2f`), with bindings and settings identical to `ce724afc`'s. **The default artifact is unchanged in content:** production serves the merged default build, every chunk name as at A6a's closure; marker scan clean of all 123 markers; A6.1's wording, writers and registry helper, the experimental workspace, A5's simulation and the runner absent. Smoke 31 of 32 (the beacon exception); rendering 54 of 54; A6a's default spec 11 of 11; hosted AI off, only `scripted`, `/api/propose` refused before any provider call; no authority database, namespace or routes. A6.1's experimental functionality was not exercised in production |
| CI history | The accepted head's first attempt failed three experimental tests and the previous documentation head one: `composer-v1-bar:269` and `composer-v4:63` (Technical details not visible or empty; the signature of an inherited disclosure race, not reproduced, not conclusively established), `composer-v2-stage:265` (stage height; cause unestablished) and `composer-playground:561` at A2UI 1.0 (Hotel results v1 missing from Agents; cause unestablished; the eligible Sample card missing has now been seen twice during A6.1). No demonstrated causal connection to the corrections, not conclusively excluded. Repetitions 60 of 60, under load 34 of 34, targeted regressions 315 of 315; the re-run passed. Logs preserved in `a6-1-corrections-review/ci/` |
| Pre-Pilot A reliability checkpoint | **Recorded, not authorized:** (1) correct CI's failure-artifact collection and verify that screenshots and traces are retained; (2) investigate the intermittent Sample Agents presentation at A2UI 1.0; (3) review the inherited disclosure test race; (4) investigate the unexplained stage-height failure; (5) retain the two optional F-1 mutation-coverage gaps. No new functional milestone; the CI workflow unchanged |
| A6.1 | **Closed.** Experimental functionality implemented and independently accepted; not activated in production. A6.2 and A6.3 not begun |
| Carried into A6.2 and A6.3, unchanged | The six before-A6.2 decisions (integrity coverage including finalization metadata and gate-relevant provenance; serialization and key order; design-system identity against differing packaged releases; refusal boundaries; preserving unavailable definitions when saving; release history and its bound) and the six before-A6.3 checkpoints, with the mandatory qualification that an unconfirmed registry commit never directly authorizes deleting staged project content ([A6-DECISIONS.md](A6-DECISIONS.md), sections 4 and 6). None decided or implemented |
| Carried, unchanged | R9 before PROJECT-AGENTS P4 and external consumption; native shadcn/ui typed input and table-text binding; P3 and P5; PROJECT-AGENTS P3 and P4; C5c; general DSPack interoperability; repository import; catalog expansion; format 0.2; the connected Sample observation; A7, A8 and A9; O6/A8's accessibility and real-device obligations; the retained A6.1 findings (I-1 to I-7, O-1 to O-4, D-2, the V6d cause); the Overview performance watch |
| Next | **A6.2 requires a separate product-owner decision checkpoint and then its own implementation authorization.** Nothing in it has started |

Record: [A6.1.md](A6.1.md), section 17; [../v6/ACCEPTANCE.md](../v6/ACCEPTANCE.md), section 24.

### 7.34 A6.2's decisions taken; A6.2 authorized and built

| | Decision or result |
|---|---|
| The checkpoint | [A6.2-ARCHITECTURE.md](A6.2-ARCHITECTURE.md), `0268b9bbab4dbee56af0b3a75e72db1c615335e4` on `claude/zen-cerf-guson4`, over `main` at `b0815a4`, documentation only; preserved unedited with its evidence (23 files, 22 of 22 checksums) |
| The owner's decisions | All six recommendations accepted with qualifications ([A6-DECISIONS.md](A6-DECISIONS.md), section 8): **D1** a per-version `contentHash` and a per-composition `itemHash`, no section hash, the undetected cases (whole-item deletion, which may be accidental; section metadata; alteration with recomputed hashes) stated; **D2** `sha256:json-stringify/1`, runtime hashes unchanged, non-finite numbers never written as `null`, version identities exactly representable; **D3** exact design-system name matching, release differences reported and not refused; **D4** section 8's refusal matrix, duplicates first, hashes before rules, a malformed promotion entry refusing the whole composition; **D5** exactly four records read, stops and qualified saves as proposed, never a section the validator refuses; **D6** bounded, unsigned history with a carried-forward incompleteness flag. The three departures confirmed |
| Authorization | **A6.2 only**: the contract, the pure saver, the strict validator and the stage-zero restore planner, unexposed. Not A6.3; no change to `project-portability.ts`, `state.tsx`, `projects.ts`, `project-registry.ts`, storage modules or envelopes, foundational packages, the schema, loader, runtime hashes or identity, authority policy, gates locks, dependencies, manifests, the lockfile, workflows or protocol baselines; no merge, deployment, activation, hosted AI, paid model or release |
| Added checkpoint | **Before A6.3, seventh: promotion-record safety** (malformed or unavailable `promotions` records, erasure by a later write, gate behavior after restoration, no receiving-device approval bypass from persistence or read failures). The inherited weakness is not corrected in A6.2; the saver stops when it detects an unreadable `promotions` record ([A6-DECISIONS.md](A6-DECISIONS.md), section 8.5) |
| As built | Seven modules under `apps/composer/experimental/portability/` and 240 unit tests (220 failing first against stubs, 18 controls passing, none skipped; 240 of 240 after). All 17 vectors and every fixture hash reproduced in Node, in Chromium 158 and by the independent Python implementation; Firefox and Safari unverified (A8). No existing file outside `docs/` changed; the default, experimental and local-only artifacts equal `main`'s apart from per-build values; no new-code marker in any. F1 to F34 pass ([A6.2.md](A6.2.md), section 10) |
| Status | **Draft pull request aestheticfunction/dspack-studio#194; stopped at the independent acceptance checkpoint.** CI, two runs (corrected by SF-2: this row first named only the first): run 49756048822 at `2bb06e5`, the last code-bearing commit before the CI record (strip 0.98, Overview 1.57), and run **49763870881 at `22996f4`, the head the independent review examined** (strip **1.07**, Overview **1.60**, inside the 1.40 to 1.70 watch range). Both: `test`, `protocol-p0` ("baseline unchanged") and Workers Builds success, `production-hosted-ai-off` skipped (it runs only on `main`); unit and browser totals as `main`'s plus the 240 new tests, none failed or flaky. Not self-accepted, merged or deployed. A6.3 not begun. Superseded by section 7.35 |
| Carried, unchanged | The before-A6.3 checkpoints 1 to 6 with the mandatory registry rule, now with the seventh; every exclusion and deferral of section 7.33; the pre-Pilot A reliability checkpoint; the Overview performance watch |

Record: [A6.2.md](A6.2.md); [A6-DECISIONS.md](A6-DECISIONS.md), section 8.

### 7.35 A6.2 reviewed; the owner's targeted corrections SF-1 and SF-2

| | Decision or result |
|---|---|
| The review | [../a6-2-review/REVIEW.md](../a6-2-review/REVIEW.md), `adf2b09a254c8e19c1741ccec2e6e663c2956954` on `claude/beautiful-mayer-ape0bx`, of the candidate `22996f4`: **ACCEPT**; no blocking finding; SF-1 and SF-2 should-fix; O-1 to O-4 optional; I-1 to I-6 inherited. Preserved unedited in the pull request (70 files, 69 of 69 checksums, tree `97249872…` equal to the review's) |
| The owner's decision | Findings and direction accepted. **SF-1 resolved before merging**, not carried into A6.3 as an eighth checkpoint: the contract is settled before its first production consumer. A6.2-D4 gains the **fixed-point requirement**: a travelling definition must be representable by the receiving record parser without changing its serialized travelling content, else the whole composition is refused with the existing `definition-unrepresentable`; the conservative refusals of hand-made files in another form are accepted ([A6-DECISIONS.md](A6-DECISIONS.md), section 9) |
| Authorization | **SF-1 and SF-2 only.** Not the optional findings or the inherited weaknesses; no change to the parser, schema, runtime identity or hashes, hash form, item manifest, storage, shared project parser, promotion gate, authority or existing import and export paths; no merge, deployment, activation or A6.3 |
| As corrected | SF-1: one function in `validate.ts` compares the parser's reading without `status` with the file's definition through the hash form's own `serialize`. Failing first: 17 focused cases (the dropped `__proto__` member in five free-form records, the three trimmed fields, omitted defaults, reordered strict members; finalized versions and drafts, both systems), C12 converted to a refusal, and a several-compositions case, each accepted and planned differently from its content hash at `22996f4`. 13 positive controls: every committed fixture, both systems, pre-F2 and post-F2, unopenable definitions, A3 and A4 content, saver-written definitions beyond the fixtures, nested `__proto__` the parser keeps, respellings, the empty bound project. SF-2: the four record corrections ([A6.2.md](A6.2.md), section 18) |
| Status | **Draft pull request aestheticfunction/dspack-studio#194; stopped at the targeted independent review checkpoint** for SF-1, SF-2 and their immediate regression boundary ([A6.2.md](A6.2.md), section 18). Not self-accepted, merged or deployed. A6.3 not begun. Superseded by section 7.36 |
| Carried, unchanged | All seven before-A6.3 checkpoints, with the mandatory registry commit-uncertainty rule and the disclosure of every saver qualification before download; the pre-Pilot A reliability checkpoint; every exclusion, the performance watches and the accessibility obligations |

Record: [A6.2.md](A6.2.md), section 18; [A6-DECISIONS.md](A6-DECISIONS.md), section 9.

### 7.36 A6.2 accepted, integrated and closed

| | Decision or result |
|---|---|
| The final review | ACCEPT of `8f482f5` (`85399eb` on `claude/beautiful-mayer-ape0bx`): SF-1 and SF-2 corrected; O-5 and O-6 optional. Preserved unedited under `d1-publication/a6-2-corrections-review/` (`4c836dd`): 32 files, 31 of 31 checksums, its tree equal to `85399eb`'s. The original review (`adf2b09`, 70 files, 69 of 69) and every earlier review are byte-identical. Its independent evidence is retained: 163 altered-file rows, the 31-definition corpus and five mutation controls |
| Dispositions | **SF-1** accepted: the fixed-point requirement stands; a different representation refuses the whole composition (`definition-unrepresentable`); conservative refusal of noncanonical hand-made files is accepted; the parser, runtime hashes, hash form, item manifest and storage schemas are unchanged. **SF-2** accepted. **O-5** recorded and deferred. **O-6** resolved by [A6.2.md](A6.2.md) section 19.6 |
| The merge | #194 was marked ready and merged by merge commit `fbe5a5e`, pinned to the accepted head `8f482f5`. Parents `b0815a4` and `8f482f5`; tree `70402178`, the accepted head's. No unreviewed change entered `main` |
| Main CI | Run 49863271135. **Attempt 1 failed:** block-bench's `live/dry-run.test.ts` timed out (5,450 ms against vitest's 5,000 ms default), and the downstream checks were skipped. The evidence is preserved (`3bcc486`), and closure stopped. **Attempt 2**, the `test` job alone rerun once under the owner's authorization, **passed every step**. Units: Composer 1,883 (A6.2 272), composer-core 1,104, authority 421 (3 skipped), block-bench 305. Typecheck passed; the prepared gates match their lock; the independent agent 190 of 190; S3 interop 4 of 4. Browser suites: web 109 (4 skipped), smoke and product 131, agent mode 90, experimental 946 (5 skipped), local-only 59, against the real agent 10; none failed or flaky. Default artifact 30 files clean of 123 markers; experimental and local-only isolation hold. Strip 1.07; **Overview 1.71, above the 1.40 to 1.70 watch range**, below the 2.1 limit, counts as recorded; nothing recalibrated. From attempt 1, once: `protocol-p0` "baseline unchanged" with the S3 validators passing; `production-hosted-ai-off` ran on `main` (20 rounds) and passed; Workers Builds passed |
| Production | Version `8135182a`, uploaded by the merge's Workers Build, serves 100% (deployment `ca948f8a`), with bindings and settings identical to `095857fd`'s, unchanged at 20:40Z. **The default artifact is unchanged in content.** The marker scan is clean of all 123 markers, and no A6.2 module is in any served file; the experimental workspace, A5's simulation and the runner are absent. Smoke 31 of 32 (the beacon exception, with Chromium's favicon 404); rendering 54 of 54; A6a's default spec 11 of 11. Hosted AI is off: only `scripted`, and `/api/propose` is refused before any provider call. No authority database, namespace or routes. A6.2's functions were not exercised in production |
| CI history (O-6) | 49756048822 at `2bb06e5`; 49763870881 at `22996f4` (the reviewed candidate); 49813653026 at `d5ef1ed` (the last code/test commit); 49823270219 at `8f482f5` (the accepted head); 49863271135 at `fbe5a5e` (`main`), attempt 1 failed and attempt 2 passed |
| Pre-Pilot A reliability checkpoint | **Recorded, not authorized**, with section 7.33's five items and now a sixth: **(6) the block-bench dry-run timeout on `main`** (run 49863271135, attempt 1), an additional observed failure with an unestablished cause. Its earlier CI times were 2.3 to 3.7 s; alone, about 0.7 s. No reliability change; the test's timeout, the CI workflow and the thresholds are unchanged |
| A6.2 | **Closed.** The portable file contract is implemented and independently accepted. The pure functions remain unexposed. No Save or Restore interaction exists; both exporters still write no compositions. A6.3 not begun |
| Carried into A6.3, unchanged | All seven before-A6.3 checkpoints: quota and storage failures; concurrent restores and unrelated registry mutations; interruption around registry commitment; safe journal cleanup; rollback failures and retry; old-build registry concurrency; promotion-record safety. With them, the mandatory rules: an unconfirmed registry commit never directly authorizes deletion of staged project content, and every saver qualification is disclosed before download. SF-1 is resolved, not an eighth checkpoint |
| Carried, unchanged | R9 before PROJECT-AGENTS P4 and external consumption; native shadcn/ui typed input and table-text binding; P3 and P5; PROJECT-AGENTS P3 and P4; C5c; general DSPack interoperability; repository import; catalog expansion; format 0.2; A7, A8 and A9; O6/A8's accessibility and real-device obligations; Firefox and Safari vector validation (A8); every retained A6.1 and A6.2 finding; the Overview performance watch |
| Next | **A6.3 requires a separate architectural reconciliation, product-owner decisions and then its own implementation authorization.** Nothing in it has started |

Record: [A6.2.md](A6.2.md), section 19; [A6-DECISIONS.md](A6-DECISIONS.md), section 10; [../v6/ACCEPTANCE.md](../v6/ACCEPTANCE.md), section 25.

### 7.37 A6.3's architecture, the owner's decisions, and A6.3a authorized and built

| | Decision or result |
|---|---|
| The checkpoint | [A6.3-ARCHITECTURE.md](A6.3-ARCHITECTURE.md), `64587c753c14517580e3478bdc2bdd8a2da043a1` on `claude/zen-cerf-guson4`, over `main` at `fbe5a5e`, documentation only; preserved unedited with [its evidence](a6-3-architecture-evidence/) (66 tracked files, 65 of 65 checksums) |
| The owner's decisions | The direction accepted, subject to explicit qualifications; **A6.3-D1 to A6.3-D14** disposed of ([A6-DECISIONS.md](A6-DECISIONS.md), section 11). **D6**, the fail-closed promotion gate, and **D7**, the promotion writers, accepted and authorized for A6.3a. **D13**: two increments, A6.3a closed before A6.3b begins. The qualifications to D1 to D5, D8 to D12 and D14 are architectural decisions for A6.3b's reconciliation, not implementation authorization |
| Authorization | **A6.3a only**: `runtime.ts`, `authoring.ts`, the relevant presentation in `library.tsx`, focused tests and evidence. No foundational authority policy, schema, record envelope, runtime hash or storage migration; no repair editor or recovery of lost provenance; no restore metadata; no merge, deployment, activation, hosted AI, authority provisioning or release; A6.3b not begun |
| Inherited discrepancy | From a clean extract, `a6-2-evidence/main-ci-failure/SHA256SUMS` lists 28 files and 27 are tracked and match (`production/prod-specs.log` was never committed). Acknowledged by the owner; preserved as it is, nothing fabricated or rewritten, no 28/28 claimed |
| As built | Three promotion states: not promoted, known provenance, **unknown** (the record malformed, written by another version, or its read refused). Unknown blocks approval and agent use of every composition of the device through the existing promotion gate, so draft approval, finalization, protocol-specific approval, approved versions, discovery, reference authorization and resolution all refuse; approval and withdrawal records are untouched, and the existing rules decide again once the record can be read. The gate reads the record again at every use, and approval once more just before it writes, so stale loaded state cannot approve or offer. Promote and discard read the record as stored now and never replace one they cannot read; a promotion whose provenance cannot be saved makes nothing; a discard removes provenance only once the draft's removal is stored. The inspector's storage-warning pattern: "Composer couldn’t read this project’s block information. Approval and agent use are unavailable until that information can be read." with Try again. 126 lines added and 16 removed in the three files; no other source changed ([A6.3a.md](A6.3a.md), sections 4 to 7) |
| Evidence | **Failing first**, against the checkpoint's source: 69 of 98 unit tests (every unknown state approved the block-made draft through the real approval path) and 16 of 18 browser tests at both A2UI versions on both design systems, the controls passing. **Passing:** 98 of 98, 18 of 18; Composer 1,981 units (A6.2's 272 unchanged), composer-core 1,104, typecheck. **Negative controls:** 12, each caught. **Isolation:** the default artifact equals the checkpoint's apart from per-build values (27 of 30 byte-identical, the runtime's name unchanged), clean of the 123 markers; A6.3a's words only in the experimental and local-only artifacts. **Regression, local:** A6.2's 272 of 272; the repository's `pnpm test` (prepared gates included); experimental 964 passed (5 skipped), smoke and product 131, local-only 59, against the real agent 10 ([A6.3a.md](A6.3a.md), sections 8 to 12) |
| Exact-head CI | Run 49939046646 at `9eaca51`, the last code-bearing commit: `test` and `protocol-p0` success ("baseline unchanged", the S3 validators passing), Workers Builds success (an uploaded version, not deployed); `production-hosted-ai-off` skipped, as on every pull request. Composer 1,981 units, composer-core 1,104, authority 421 (3 skipped); typecheck; prepared gates match their lock; the independent agent 190 of 190. Browser: web 109 (4 skipped), smoke and product 131, agent mode 90, experimental 964 (5 skipped), local-only 59, against the real agent 10; none failed or flaky. Default artifact 30 files clean of 123 markers; local-only isolation holds. Strip 1.07, Overview 1.64; nothing recalibrated or rerun ([A6.3a.md](A6.3a.md), section 13) |
| Points for the reviewer | The Sample's packaged versions are not suspended (a promotion never takes a packaged id); a session with no device storage keeps its own provenance; the local-only connected send of an already finalized version does not pass the promotion gate, identified and not changed, with its smallest change stated ([A6.3a.md](A6.3a.md), sections 5 and 14) |
| Status | **Draft pull request aestheticfunction/dspack-studio#195; stopped at the independent acceptance checkpoint.** Not self-accepted, merged or deployed; production unchanged on `8135182a`. Superseded by section 7.38 |
| Carried, unchanged | A6.3b's reconciliation of the owner's qualifications, including whether a later absence of a restored project's expected promotions record needs its own fail-closed state (A6.3-D14); the unsigned-file limitation; the pre-Pilot A reliability checkpoint's **six** items; the Overview ratio of 1.714 recorded as an excursion, not a hard-limit failure; every exclusion, deferral, finding, performance watch and accessibility obligation of section 7.36 |
| Next | Independent acceptance of A6.3a. A6.3b requires its focused reconciliation and a separate implementation authorization after A6.3a is closed |

Record: [A6.3a.md](A6.3a.md); [A6-DECISIONS.md](A6-DECISIONS.md), section 11.

### 7.38 A6.3a's independent review, the owner's dispositions, and the targeted corrections

| | Decision or result |
|---|---|
| The review | [REVIEW.md](../a6-3a-review/REVIEW.md), `7b080a284d01dc01ef00dfd345e9cb133afa0cd6` on `claude/charming-fermi-mf1g80`, of candidate `c12c789`: **TARGETED REVISIONS REQUIRED**. The fail-closed gate, its freshness, the writers' unreadable-record protections, the Sample exemption, isolation, regression and CI verified; **F-1** (a stale tab's promote or discard dropped provenance it held) and **F-2** (connected Send transmitted a version the local gate refuses) material; F-3 to F-6 small; L-1 to L-6 recorded. Preserved unedited (69 tracked files, 68 of 68 checksums, tree equal to `7b080a2`'s) |
| The owner's dispositions | The verdict accepted; the accepted portions stay accepted. **F-1 to F-6 authorized** with qualifications; a **narrow L-4 extension** (stale-edit provenance loss) not deferred to A6.3b; `project-agents.ts` for the Agents hint only. L-1 and L-3 retained; **L-2 recorded as a required, separately authorized pre-Pilot authorization-safety obligation** (in-flight reference authorization and resolution); L-5 verified within F-2; L-6 under A8 ([A6-DECISIONS.md](A6-DECISIONS.md), section 12) |
| As corrected | One reconciliation of stored and held provenance for the gate and both writers, the operation's change applied to the union; conflicting entries never chosen between (the gate holds the composition, the writers refuse, a reload decides); provenance not removed while its composition is stored. A stale edit, new draft or approval that would store a block-made draft without its entry is refused with reload guidance. Connected Send gated before anything changes and again immediately before the request leaves, with missing origin information not taken for a packaged version. Protocol approval gated once more before the authority's update. The discard outcome shown and announced with no composition left. A persistent workspace whose storage adapter is gone refuses a promotion it cannot record. The four copy corrections ([A6.3a.md](A6.3a.md), section 18) |
| Evidence | [a6-3a-evidence/corrections/](a6-3a-evidence/corrections/): **failing first** against the candidate (unit 27 of 38, page 14 of 14, local-only connected Send 5 of 10, with what left the page); passing (38 and 98 of 98 units, 14 and 10 page, the original 18); **connected enforcement** at the transport (a refused Send writes nothing; the runner holds nothing); **negative controls** (NC1 to NC12 restated, 11 alone and NC11 with C8; C1 to C20; M8; page B1 to B6: each caught); isolation (the default artifact equal to `main`'s but for its per-build values, the 123 markers absent); regression |
| Returned for decision | **R-1**: New composition (`new-composition.ts`) and Convert a screen (`conversion.ts`) store held drafts as the L-4 writers did; in a stale tab either can store a block-made draft without its entry, approvable after a reload. Inherited, reproduced, outside the authorized files; the smallest change (the same check, about three lines in each) is stated and **not made** ([A6.3a.md](A6.3a.md), section 18.10). **Since authorized and corrected: section 7.39** |
| Exact-head CI | Run 50153672029 at `457407c`, the last code-bearing commit, attempt 1: `test` and `protocol-p0` success ("baseline unchanged", the S3 validators passing), Workers Builds success (an uploaded version, not deployed); `production-hosted-ai-off` skipped, as on every pull request. Composer 2,019 units, composer-core 1,104, authority 421 (3 skipped); experimental 978 (5 skipped), local-only 69, smoke 131, agent mode 90, web 109 (4 skipped), the real agent 10; no failed or flaky test; `check-default-artifact` clean of 123 markers. Strip 0.99, Overview 1.68 (inside the watch range; nothing recalibrated) |
| Status | **Draft pull request aestheticfunction/dspack-studio#195; stopped at the targeted independent review checkpoint.** Not self-accepted, merged or deployed; production unchanged on `8135182a`. A6.3b not begun |
| Carried, unchanged | The seven A6.3b reconciliation checkpoints; the pre-Pilot A reliability checkpoint's **six** items, with L-2 recorded separately as an authorization-safety obligation; the mandatory registry commit-uncertainty rule and the disclosure of every saver qualification before download; the Overview ratio of 1.714 recorded as an excursion; every exclusion, deferral, finding, performance watch and accessibility obligation of section 7.37 |
| Next | A targeted independent review of these corrections and their immediate regression boundary, and the owner's decision on R-1. A6.3b requires its focused reconciliation and a separate implementation authorization after A6.3a is closed |

Record: [A6.3a.md](A6.3a.md), section 18; [A6-DECISIONS.md](A6-DECISIONS.md), section 12.

### 7.39 R-1: the owner's supplemental authorization and its correction

| | Decision or result |
|---|---|
| The decision | R-1 (section 7.38) **authorized** as a narrowly bounded A6.3a supplemental correction, including `new-composition.ts` and `conversion.ts`: the established provenance-preservation invariant applied consistently across both remaining draft writers by **reusing the existing protection**. No broader multi-tab coordination, storage redesign or change to authority semantics; A6.3b not begun ([A6-DECISIONS.md](A6-DECISIONS.md), section 13) |
| As corrected | The L-4 check (`staleDrafts`, `authoring.ts`), exported unchanged, is called by New composition and Convert a screen on exactly the drafts each is about to store, after its own await and before any write: a block-made draft another tab discarded with its block information, or recorded differently, is refused with the same reload guidance and nothing is written. 15 lines added and 4 removed in the three files; no other source changed. **Every writer of the drafts record** (seven, five in `authoring.ts`) now keeps the same invariant, checked by one test over all seven on both design systems ([A6.3a.md](A6.3a.md), section 19) |
| Evidence | [a6-3a-evidence/r1/](a6-3a-evidence/r1/): **failing first** against the reviewed head `a3acba2` (unit 12 of 35 and the await test 4 of 4; page 8 of 24: stale New composition and stale Convert at both A2UI versions on both systems, the discarded draft stored again); passing (286 of 286 units; the R-1 spec 24 of 24); the legitimate New composition and Convert workflows unchanged (their suites, the A3 conversion specs and the R-1 controls); **negative controls** (the earlier 34 repeated, 33 caught alone with NC11 by NC11+C8, as before; R-1's R1 to R5 with R4a and R4b; page BR1 to BR3: each caught); isolation (the default artifact equal to `main`'s and the reviewed head's but for per-build values, the 123 markers absent; the experimental and local-only artifacts differing from the reviewed head's only in the chunks of the three changed files); regression (the repository's `pnpm test` with Composer 2,058, typecheck, A6.2's 272 of 272; experimental 1,002 passed and 5 skipped, local-only 69, smoke 131, the real agent 10) |
| The empty-project notice | Covered in the page by every route to a project with no composition. The canvas's own empty-project branch **cannot render in a project** (the gallery always shows there), so its notice can never be shown; the gallery's is what a designer sees, and is tested. Recorded; the branch not changed ([A6.3a.md](A6.3a.md), section 19.6) |
| Exact-head CI | Run 50192325528 at `5575b61`, the last commit that changes code or tests, attempt 1: `test` and `protocol-p0` success ("baseline unchanged", the S3 validators passing), Workers Builds success (an uploaded version, not deployed); `production-hosted-ai-off` skipped, as on every pull request. Composer 2,058 units, composer-core 1,104, authority 421 (3 skipped); experimental 1,002 (5 skipped), local-only 69, smoke 131, agent mode 90, web 109 (4 skipped), the real agent 10; no failed or flaky test; `check-default-artifact` clean of 123 markers. Strip 1.08; **Overview 1.7005, just above the 1.40 to 1.70 watch range**: an excursion below the 2.1 limit, like `main`'s 1.714; nothing recalibrated or rerun |
| Status | **Draft pull request aestheticfunction/dspack-studio#195; stopped at the targeted independent acceptance checkpoint.** Not self-accepted, merged or deployed; production unchanged on `8135182a`. A6.3b not begun. Superseded by section 7.40 |
| Carried, unchanged | L-1, L-3, L-5 and L-6 as recorded; **L-2** a required, separately authorized pre-Pilot authorization-safety obligation, not implemented; the seven A6.3b reconciliation checkpoints; the pre-Pilot A reliability checkpoint's **six** items; the mandatory registry commit-uncertainty rule and the disclosure of every saver qualification before download; the Overview ratio of 1.714 recorded as an excursion; every exclusion, deferral, finding, performance watch and accessibility obligation of sections 7.37 and 7.38 |
| Next | A targeted independent acceptance review of the R-1 correction and its immediate regression boundary. A6.3b requires its focused reconciliation and a separate implementation authorization after A6.3a is closed |

Record: [A6.3a.md](A6.3a.md), section 19; [A6-DECISIONS.md](A6-DECISIONS.md), section 13.

### 7.40 A6.3a accepted, integrated and closed

| | Decision or result |
|---|---|
| The final review | ACCEPT of `217464f` (`3637a97` on `claude/zen-brahmagupta-vy01ax`): F-1 to F-6, L-4 (narrow), L-5 and R-1 resolved as authorized; no material defect; O-1 and O-2 optional; O-3 an observation; I-1 to I-6 inherited. Preserved unedited under `d1-publication/a6-3a-corrections-review/` (`09ea49e`): 57 files, 56 of 56 checksums, its tree equal to `3637a97`'s. The original review (`7b080a2`, 69 files, 68 of 68) and every earlier review are byte-identical |
| Dispositions | The corrections accepted. **O-1** and **O-2** recorded as **optional test-hardening opportunities**; **O-3** recorded as a **deferred UX refinement**; none implemented. I-1 to I-6 retained ([A6-DECISIONS.md](A6-DECISIONS.md), section 14) |
| The merge | #195 was marked ready and merged by merge commit `e2ecfde`, pinned to the accepted head `217464f`. Parents `fbe5a5e` and `217464f`; tree `89ed0aa4`, the accepted head's. No unreviewed change entered `main` |
| Main CI | Run 50277902691, **attempt 1, passed every step**. Units: Composer 2,058, composer-core 1,104, authority 421 (3 skipped), block-bench 305. Typecheck passed; the prepared gates match their lock; the independent agent 190 of 190; S3 interop 4 of 4. Browser suites: web 109 (4 skipped), smoke and product 131, agent mode 90, experimental 1,002 (5 skipped), local-only 69, against the real agent 10; none failed or flaky. Default artifact 30 files clean of 123 markers; experimental and local-only isolation hold. Strip 1.06; Overview 1.64, inside the watch range. `protocol-p0` "baseline unchanged" with the S3 validators passing; `production-hosted-ai-off` ran on `main` (20 rounds, spanning the deployment) and passed; Workers Builds passed. Nothing rerun; no timeout, workflow, threshold or test changed |
| Production | Version `7907a785`, uploaded by the merge's Workers Build, serves 100% (deployment `cd6501a0`), with bindings and settings identical to `8135182a`'s. **The default artifact is unchanged in content:** 26 of the 29 served files byte-identical to `8135182a`'s, the pages differing only in build-dependent values. Clean of all 123 markers; no A6.3a marker in any served file; the experimental workspace, A5's simulation and the runner absent. Smoke 31 of 32 (the beacon exception, with Chromium's favicon 404); rendering 54 of 54; A6a's default spec 11 of 11. Hosted AI is off: only `scripted`, and `/api/propose` is refused before any provider call. No authority database, namespace or routes. A6.3a was not exercised in production |
| CI history | Eleven pull-request runs, every one passing on attempt 1, from 49939046646 at `9eaca51` to 50201282011 at the accepted head; 49947931126 at `c12c789` (the first review's candidate) and 50192325528 at `5575b61` (the last code/test commit) among them; then 50277902691 at `e2ecfde` (`main`). Overview above the watch range at three documentation- or test-only heads (`920951e` 1.72, not reported before; `5575b61` 1.7005; `217464f` 1.7148), each below the limit and recorded as an excursion ([A6.3a.md](A6.3a.md), section 20.6) |
| A6.3a | **Closed.** Promotion-record safety is implemented and independently accepted. Experimental only; nothing activated. A6.3b not begun |
| Carried into A6.3b, unchanged | The seven A6.3b reconciliation checkpoints, including multi-tab coordination and A6.3-D14's open question on a restored project's later-absent promotions record; the mandatory registry commit-uncertainty rule and the disclosure of every saver qualification before download |
| Carried, unchanged | The pre-Pilot A reliability checkpoint's **six** items, recorded, not authorized; **L-2**, a required, separately authorized pre-Pilot authorization-safety obligation, not implemented; L-1, L-3, L-5 and L-6; the unsigned-file limitation; the existing performance thresholds and the Overview watch, with its excursions recorded and nothing recalibrated; every exclusion, deferral, finding and accessibility obligation of sections 7.36 to 7.39 |
| Next | **A6.3b requires its focused reconciliation of the owner's qualifications and a separate implementation authorization.** Nothing in it has started |

Record: [A6.3a.md](A6.3a.md), section 20; [A6-DECISIONS.md](A6-DECISIONS.md), section 14; [../v6/ACCEPTANCE.md](../v6/ACCEPTANCE.md), section 26.

### 7.41 A6.3b: authorized, built, and stopped at the independent acceptance checkpoint

| | Decision or result |
|---|---|
| The authorization | A6.3b, strictly within the accepted architecture (`64587c7`) and the owner's decisions A6.3-D1 to D5 and D8 to D14; code baseline `main` at `e2ecfde`, closure-record reference `b534210`. Existing projects preserved; every saver qualification disclosed before download; an unconfirmed registry commit never authorizes deleting staged content. Not authorized: a merge, deployment or activation; hosted AI; authority infrastructure; broadened storage coordination; unrelated improvements ([A6-DECISIONS.md](A6-DECISIONS.md), section 15) |
| Before any code | The baseline, production and the governing records verified; the seven checkpoints reconciled against the decisions and the source, with twelve reconciliation decisions (RD-1 to RD-12) named for the reviewer, among them **RD-5**: a restored project whose promotions record later goes missing fails closed (A6.3-D14's question); the sequence, the affected files and the acceptance matrix ([A6.3b.md](A6.3b.md), sections 1 to 7, `61ce94e`, unchanged since) |
| As built | Experimental only. **Save a copy…** previews the exact copy, says every qualification and note above the button, compares the project again at the press (D8), and offers the screens-and-journeys file only as a separate choice when a faithful copy is impossible (D9). **Restore a copy…** stages under its own Web Lock with a journal, commits inside the registry's lock, re-establishes the entry by id and checks its content without a second add (D1, RD-1), and opens **What arrived** once (D11). Recovery rows (**Finish restoring**, **Remove what was copied**, **Check again**) act only while the restore's lock is held (D3, D4); without Web Locks nothing starts and nothing is removed (RD-2). The A6a experimental warning is replaced by truthful reporting (D10). No file under `app/` changes; the default build's Import, Export and A6a notice are unchanged |
| Evidence | [a6-3b-evidence/](a6-3b-evidence/): failing first (unit 77/77, 11/11, 106/107, 2/14, 4/7; the browser Dismiss focus defect; the main spec 10/10 against `main`'s artifact); passing (units 218/218; browser 52/52 at A2UI 0.9.1 and 1.0; cross-artifact R20, R23 and N25 3/3); negative controls (seven unit and two in a rebuilt artifact, each caught; an invalid first attempt kept); isolation (the default artifact equal to `main`'s but for per-build values, clean of 134 markers; A6.3b's 16 words only in the head's experimental and local-only artifacts); regression (experimental 1,047 passed and 5 skipped, smoke 131, agent mode 90, local-only 69, the real agent 10; `pnpm test` with Composer 2,277; typecheck) |
| Points for the reviewer | Departures P-1 to P-8, with **P-5** (RD-5's blocker reuses the unreadable-record sentence); residual wording outside the authorized files; the dormant A6a warning code; an unreproduced 344 px width reading; the one-showing recovery visibility limitation; the final-head failure, its unconfirmed cause and N7's correction ([A6.3b.md](A6.3b.md), sections 10, 17 and 19) |
| Exact-head CI | Run 50326313562 at `087c4b7`, the documentation-complete head, and run 50326109859 at `61bffc9`, the first after the last code/test commit `3b678be`; attempt 1 each, read from the logs. `test` and `protocol-p0` success ("baseline unchanged", the S3 validators passing); Workers Builds success (preview uploads, not deployed); `production-hosted-ai-off` **skipped**, as on every pull request. Composer 2,277 units, composer-core 1,104, authority 421 (3 skipped); experimental 1,047 (5 skipped), local-only 69, smoke 131, agent mode 90, web 109 (4 skipped), the real agent 10; no failed or flaky test; `check-default-artifact` clean of 134 markers. Strip 1.055 and Overview 1.642 at `087c4b7`; **Overview 1.763 at `61bffc9`** (the same code), above the 1.40 to 1.70 watch range and below the 2.1 limit: an excursion, recorded; nothing rerun or recalibrated. R28 and N29 not executed ([A6.3b.md](A6.3b.md), sections 19 and 20) |
| The final head's failure and N7's correction | Run 50339373413 at `a51cdd4` (documentation only) **failed one test**: N7's second part showed no "did not finish" row on the first showing after the other tab reloaded; the local-only and real-agent steps after it did not run. Nothing rerun. A bounded local investigation found a **probable cause, not confirmed**: a tab reloaded with a project open renders Projects for a moment before it reopens the project, and that unseen look takes the restore's lock briefly; a look that finds the lock held leaves the restore alone (A6.3-ARCHITECTURE.md section 5), so the asserted showing could find it held. Forced, the mechanism reproduces the symptom exactly; it was not reproduced in 92 natural repetitions. **Correction 1** (`7a14f06`, the test only): N7 shows Projects after a reload only once no look at that restore's lock is in progress; assertions and timeouts unchanged. Original N7 fails under the forced timings (4 of 5, 3 of 5), the corrected one passes (10 of 10); three negative controls caught; 50 runs under load passed. **Disclosed for the acceptance review**: a restore that did not finish can be missing from Projects for one showing while another look at its lock is in progress; nothing is lost and the next showing offers it ([A6.3b.md](A6.3b.md), sections 17 and 19.1 to 19.5) |
| Status | **Draft pull request aestheticfunction/dspack-studio#196; stopped at the independent acceptance checkpoint.** Not self-accepted, merged, deployed or activated; production unchanged on `7907a785`. Superseded by section 7.42 |
| Carried, unchanged | A6.3-D2's limitation for writers that take no lock; D5's (no persistence, universal quota or atomic restoration guaranteed); D12's (historical builds unverified, concurrent mutation by older builds unsupported); real-device evidence (R28, N29) under A8, not executed; the pre-Pilot A reliability checkpoint's **six** items; **L-2**, a required, separately authorized pre-Pilot authorization-safety obligation; the unsigned-file limitation; the strip limit 1.35 and the Overview limit 2.1 with its 1.40 to 1.70 watch range, nothing recalibrated; every exclusion, deferral, finding and accessibility obligation of section 7.40 |
| Next | Independent acceptance of A6.3b |

Record: [A6.3b.md](A6.3b.md); [A6-DECISIONS.md](A6-DECISIONS.md), section 15.

### 7.42 A6.3b's independent review, the owner's supplemental authorization, and the targeted corrections

| | Decision or result |
|---|---|
| The review | [REVIEW.md](../a6-3b-review/REVIEW.md), `756311c0bd20b5d152843671688c9416de5ba794` on `claude/nice-darwin-jrawqr`, of candidate `6c9f2fe`: **TARGETED REVISIONS REQUIRED**. Preserved unedited (`6c1428f`; tree equal to `756311c`'s, 70 files, 69 of 69 checksums from a clean extract) |
| The owner's decision | The review accepted; **F-1, F-2 and F-3 authorized only**, on pull request 196 at `6c9f2fe`. The N7 correction and the one-showing recovery visibility limitation accepted for Pilot, not revisited. **O-1 to O-7 deferred.** Every limitation, accessibility obligation, reliability checkpoint and performance threshold retained ([A6-DECISIONS.md](A6-DECISIONS.md), section 16) |
| Before any code | The reconciliation of F-1 to F-3 against the source, the planned files and the acceptance matrix C1 to C12 with six negative controls ([A6.3b.md](A6.3b.md), sections 22.1 to 22.4, `aa999a7`) |
| As corrected | **F-1**: Save a copy reads a restored project's promotions record through `promotionsRead`, the function the gate and the writers use, so RD-5's fail-closed state reaches it: a restored project whose record is missing gets A6.2's own `promotions-unreadable` stop, no Save button, and the screens-and-journeys file only as the separate, disclosed choice (A6.3-D9); a project made here without the record, and the optional conversions record, read as before. **F-2**: tests that every saver qualification and note is shown before the Save button, and the blocked F-1 state before anything downloads. **F-3**: a restore that throws stops being busy and says so, with what to do next; the rows are derived again by the existing sweep, and nothing is removed by the exception (`178430a` the tests, `58888a5` the corrections; seven files) |
| Evidence | [a6-3b-evidence/corrections/](a6-3b-evidence/corrections/): **failing first** against `6c9f2fe`'s code (unit 4 of 23; browser 16 of 30 for F-1 and F-3, both design systems, both A2UI versions, plus 2 from my own test error, corrected and recorded); **passing** (unit 23 of 23 and 1,560 of 1,560 across portability, workspace and shell; browser 30 of 30); **negative controls** (four unit and five in rebuilt artifacts, each caught, each file restored by SHA-256); **isolation** (the default artifact equal to `6c9f2fe`'s and `main`'s but for per-build values, clean of 135 markers; F-3's sentence only in the experimental and local-only artifacts); **regression** (`pnpm test` with Composer 2,300; typecheck; smoke 131, agent mode 90, local-only 69, the real agent 10; experimental 1,076 passed, 5 skipped and **1 failed**: V6d's Ask again test, which the corrections do not reach, not reproduced in 40 repetitions at the corrections head and at `6c9f2fe`, and recorded once before as sensitive to load (A4)) |
| Points for the reviewer | F-1 reuses P-5's sentence; C7's classification corrected; one more negative control than planned (S04); **newly observed, not corrected**: Finish restoring and Remove what was copied have the same `try … finally` without a `catch` that F-3 corrected for Restore a copy; after the screens-and-journeys file downloads, the status line says "Saved a copy of …" ([A6.3b.md](A6.3b.md), section 22.11) |
| Exact-head CI | In the pull request's description ([A6.3b.md](A6.3b.md), section 22.13) |
| Status | **Draft pull request aestheticfunction/dspack-studio#196; stopped at the targeted independent acceptance checkpoint.** Not self-accepted, merged, deployed or activated; the next roadmap increment not begun. Superseded by section 7.43 |
| Carried, unchanged | Everything carried in section 7.41; O-1 to O-7 deferred; the one-showing limitation accepted for Pilot; R28 and N29 under A8, not executed; the strip limit 1.35 and the Overview limit 2.1 with its 1.40 to 1.70 watch |
| Next | A targeted independent acceptance review of F-1 to F-3 and their immediate regression boundary |

Record: [A6.3b.md](A6.3b.md), section 22; [A6-DECISIONS.md](A6-DECISIONS.md), section 16.

### 7.43 A6.3b accepted, integrated and closed

| | Decision or result |
|---|---|
| The final review | ACCEPT of `14d14c3` (`5a90040` on `claude/nice-darwin-jrawqr`): F-1 to F-3 closed; no material finding; R-1 (the remaining error handling) to be recorded and deferred; U-1, U-2, T-1 and T-2 optional. Preserved unedited under `d1-publication/a6-3b-corrections-review/` (`405c255`): 66 files, 65 of 65 checksums, its tree equal to `5a90040`'s. The first review (`756311c`, 70 files, 69 of 69) and every earlier review are byte-identical |
| Dispositions | The corrections accepted. **The final review's R-1** (an exception inside Finish restoring or Remove what was copied is not presented) recorded as a **required pre-Pilot recovery UX obligation**, separate from the reliability checkpoint; **U-1** (the "Saved a copy" sentence after the screens-and-journeys file) recorded as a **deferred UX refinement**; U-2, T-1 and T-2 recorded as optional; none implemented. O-1 to O-7 deferred; N7 and the one-showing limitation accepted for Pilot ([A6-DECISIONS.md](A6-DECISIONS.md), section 17) |
| The merge | #196 was marked ready and merged by merge commit `c899d6f`, pinned to the accepted head `14d14c3`. Parents `e2ecfde` and `14d14c3`; tree `1497617c`, the accepted head's. No unreviewed change entered `main` |
| Main CI | Run 50499066120, **attempt 1, passed every step**. Units: Composer 2,300, composer-core 1,104, authority 421 (3 skipped), block-bench 305. Typecheck passed; the prepared gates match their lock; the independent agent 190 of 190; S3 interop 4 of 4. Browser suites: web 109 (4 skipped), smoke and product 131, agent mode 90, experimental 1,077 (5 skipped), local-only 69, against the real agent 10; none failed or flaky. Default artifact 30 files clean of 135 markers; experimental and local-only isolation hold. Strip 1.00; Overview 1.65, inside the watch range. `protocol-p0` "baseline unchanged" with the S3 validators passing; `production-hosted-ai-off` ran on `main` (20 rounds, spanning the deployment) and passed; Workers Builds passed. Nothing rerun; no timeout, workflow, threshold or test changed |
| Production | Version `c5ba85c6`, uploaded by the merge's Workers Build, serves 100% (deployment `48470200`), with bindings and settings identical to `7907a785`'s. **The default artifact is unchanged in content:** 26 of the 29 served files byte-identical to `7907a785`'s, the pages differing only in build-dependent values. Clean of all 135 markers; none of A6.3b's 16 markers or F-3's sentence in any served file; the experimental workspace, A5's simulation and the runner absent. Smoke 31 of 32 (the beacon exception, with Chromium's favicon 404); rendering 54 of 54; A6a's default spec 11 of 11. Hosted AI is off: only `scripted`, and `/api/propose` is refused before any provider call. No authority database, namespace or routes. A6.3b was not exercised in production |
| CI history | Five pull-request runs, each on attempt 1: four passed and one failed (50339373413 at `a51cdd4`, N7, investigated and corrected, section 7.41); 50399262317 at `6c9f2fe` (the first review's candidate) and 50453912394 at `14d14c3` (the accepted head, the first run after the last code/test commit `58888a5`) among them; then run 50499066120, attempt 1 at `c899d6f` (`main`). Overview above the watch range once, 1.763 at `61bffc9`, below the limit and recorded as an excursion; the merge 1.65 ([A6.3b.md](A6.3b.md), section 23.6) |
| A6.3b | **Closed.** Persistence, recovery and the Save and Restore experience are implemented and independently accepted. Experimental only; nothing activated. **Every increment of A6 is closed** |
| Carried, unchanged | **The new pre-Pilot recovery UX obligation**; the pre-Pilot A reliability checkpoint's **six** items, recorded, not authorized; **L-2**, a required, separately authorized pre-Pilot authorization-safety obligation, not implemented; A8's real-device obligations (R28 and N29 not executed); A6.3-D2's, D5's and D12's limitations; the unsigned-file limitation; O-1 to O-7 and U-1 deferred; the strip limit 1.35 and the Overview limit 2.1 with its 1.40 to 1.70 watch, its excursions recorded and nothing recalibrated; every exclusion, deferral, finding and accessibility obligation of sections 7.40 to 7.42 |
| Next | **The next roadmap increment requires its own authorization.** Nothing in it has started |

Record: [A6.3b.md](A6.3b.md), section 23; [A6-DECISIONS.md](A6-DECISIONS.md), section 17; [../v6/ACCEPTANCE.md](../v6/ACCEPTANCE.md), section 27.

### 7.44 L-2: authorized, built, and stopped at the independent acceptance checkpoint

| | Decision or result |
|---|---|
| The authorization | The owner accepted the post-A6.3b Pilot A readiness assessment and authorized **L-2 alone**: in-flight reference authorization and resolution (`authorizeReference`, `resolve`), with the established safeguards, failing-first tests, both design systems and both A2UI versions, regression, isolation, evidence and exact-head CI, stopping at a draft pull request for independent acceptance ([A6-DECISIONS.md](A6-DECISIONS.md), section 18) |
| Baseline | `main` at `c899d6f`; this branch fast-forwarded to A6.3b's closure `59ccf00`, keeping `405c255` and `59ccf00` as they are |
| Reconciliation | The two boundaries, the shared records they read, the accepted rules they must keep, L2-RD-1 to RD-7, AC-1 to AC-10 and RL-1 to RL-5, before any code ([L-2.md](L-2.md), sections 1 to 8). No material decision found |
| Not authorized | A discovery redesign; a change of authority policy; a transaction across stores; the pre-Pilot recovery UX obligation, I4, the reliability checkpoint's six items, the typed-input assessment, A8 and activation, each separately authorized; a merge, deployment or activation |
| Failing first | `78f4712`, at code identical to `59ccf00`: the L-2 units 48 of 72 failing and the browser spec 8 of 12, every failure on its intended assertion, every control passing ([L-2.md](L-2.md), section 10) |
| As built | `3edf4ea`, one source file (`discovery.ts`): `authorizeReference` confirms an eligible evaluation against the authority record and the promotion gate's state, evaluates once more on a difference and refuses on a second, fail closed; `resolve` authorizes again after `host.show`, before looking at the host's answer. No exported type, signature or caller changed; nothing written (section 9) |
| Evidence | [l-2-evidence/](l-2-evidence/): units 72 of 72 and browser 12 of 12 at Astryx and shadcn/ui, A2UI 0.9.1 and 1.0 (B2 held at 64 positions, never drawn); eleven mutations, each caught; the default artifact unchanged but for per-build values, and the experimental and local-only artifacts differing in content only in the two corrected functions (the rest renamings and per-build values); `pnpm test` (Composer 2,372), typecheck, local-only 69, smoke and product 131, agent mode 90, the real agent 10; the experimental suite's second complete run 1,088 passed with 1 failure (below), its third 1,089 passed with none failing (sections 11 to 14) |
| For the reviewer | **E-7**: A5's L13 and L14 failed at the head because their hold point, after a revision's last authority read, no longer exists (the confirmation is that read and nothing is hashed after it; measured). Their helper was changed, test only, to hold before it (`18e73b9`); the adapted L13 no longer catches the loss of N1's refusal-branch guard in the browser, the unit test does. Departs from AC-8 as written; not decided here. The experimental suite's second complete run failed once: R4's inspector gate at A2UI 1.0, on a path that does not reach `discovery.ts`, from a saved state that held the approval it did not read; 40 of 40 alone, cause not established. E-1 and E-2: two new tests corrected after the correction was written, each re-run at the base (sections 13.1, 13.2 and 15) |
| Exact-head CI | In the pull request's description (section 17) |
| Status | **Draft pull request; stopped at the independent acceptance checkpoint.** Not self-accepted, merged, deployed or activated; nothing else begun |
| Carried, unchanged | RL-1 to RL-5; L-1 and L-3 to L-8; R-1; U-1 deferred; O-1 to O-7; the reliability checkpoint's six items; I4; the typed-input assessment; A8 (R28 and N29 not executed); the strip limit 1.35 and the Overview limit 2.1 with its 1.40 to 1.70 watch |

### 7.45 L-2's independent review, the owner's authorization, and the targeted corrections F-1 and F-2

| | Decision or result |
|---|---|
| The review | **TARGETED REVISIONS REQUIRED** (`04505a9`, preserved unedited: 67 files, 66 of 66 checksums). The correction satisfies the L-2 obligation, and no change to `discovery.ts` was asked for. F-1: A5's adapted L13 no longer caught the loss of N1's refusal-branch guard, and the record's reason for that was contradicted by measurement. F-2: three of the plan's decisions (V-07, V-09, V-18) were pinned by no test. F-3: the inspector failure is not L-2's |
| The owner's decision | The review accepted; **targeted test and documentation corrections for F-1 and F-2 only**, on pull request 197 at `e588bf1`. The inspector failure recorded as a distinct, unresolved pre-Pilot reliability observation, not attributed. No production change, no change of authority semantics, scope or performance thresholds ([A6-DECISIONS.md](A6-DECISIONS.md), section 19) |
| F-1 | L13 restored, test only. It holds the simulation's evaluation's discovery, identified by stack in the build under test, while its authorization runs to its confirming read. Its assertions are A5's. It fails at both A2UI versions with the refusal-branch guard removed, at the head and at the base; it passes at both. L14 unchanged; it still fails with the failure-branch guard removed. The record corrected by addition ([L-2.md](L-2.md), sections 20.5 to 20.7) |
| F-2 | Unit tests G1, R6 and R7 at Astryx and shadcn/ui, A2UI 0.9.1 and 1.0: each fails under its mutant (V-07, V-09, V-18) and passes at the head, each with a positive control. Of the review's 29 mutants, every one caught before is still caught. The revised file fails 60 of 84 at `59ccf00`'s code and passes 84 of 84 at the head (section 20.7) |
| RO-1 | The inspector failure: seen twice (10 and 19 December), never reproduced, cause not established, not attributed. Recorded separately from L-2 and from the reliability checkpoint's six items; its investigation, and whether it joins that checkpoint, are separately authorized (section 20.8) |
| Regression and isolation | `pnpm test` (Composer 2,384), typecheck, A5's lifecycle spec 28 of 28. The complete experimental suite at the revision: 1,088 passed, 5 skipped, 1 failed. The failure is V6d's transient "Checking…" sample at A2UI 0.9.1, its third recorded instance after A4's and A6.3b's; this round changes no application code, and the test passed 20 of 20 alone at the revision and at the reviewed head. The default artifact unchanged but for per-build values; the discovery chunk byte-identical in the experimental and local-only artifacts; the deploy guards pass (sections 20.9 and 20.10) |
| Departures | The round's plan was not committed before its tests (E-8); L13 holds discovery rather than the review's suggested point (E-9); two tooling corrections (E-10, E-11) (section 20.11) |
| Exact-head CI | In the pull request's description (section 20.13) |
| Status | **Draft pull request; stopped at the targeted independent acceptance checkpoint.** Not self-accepted, merged, deployed or activated; nothing else begun |
| Carried, unchanged | RL-1 to RL-5; AC-8 not met as written in one respect (A5's spec changed, its assertions kept and its coverage equivalent); **RO-1**; L-1 and L-3 to L-8; R-1; U-1 deferred; O-1 to O-7; the reliability checkpoint's six items; I4; the typed-input assessment; A8 (R28 and N29 not executed); the strip limit 1.35 and the Overview limit 2.1 with its 1.40 to 1.70 watch |

### 7.46 L-2 accepted, integrated and closed

| | Decision or result |
|---|---|
| The final review | ACCEPT of `d702f80` (`90d25b0` on `claude/keen-albattani-yjsl5i`): R-1 to R-3 done, each with its control reproduced; the AC-8 qualification sufficient in the reviewer's judgement; RO-1, RO-2, the order-sensitive unit test and O-1 to O-5 not conditions. Preserved unedited under `d1-publication/l-2-corrections-review/` (`9ba5de8`): 40 files, 39 of 39 checksums, its tree equal to `90d25b0`'s. The first review (`04505a9`, 67 files, 66 of 66) and every earlier review are byte-identical |
| The owner's decisions | The final review accepted, **with the AC-8 qualification** (A5's spec changed, its assertions kept and its coverage equivalent: met in substance, not as written). **RO-1, RO-2 and RO-3** (the withdrawal-test ordering observation) recorded **separately from the six-item reliability checkpoint**; **RO-2 retained as an unresolved, recurring pre-Pilot reliability and accessibility issue requiring targeted investigation**. The optional mutation-coverage improvements (the final review's O-1) deferred; O-2 to O-5 recorded. The two unreported performance excursions recorded. The mutation-script concern recorded for the reliability assessment, no recorded result affected ([A6-DECISIONS.md](A6-DECISIONS.md), section 20) |
| The merge | #197 was marked ready and merged by merge commit `0f6dd7b`, pinned to the accepted head `d702f80`. Parents `c899d6f` and `d702f80`; tree `de91f59c`, the accepted head's. No unreviewed change entered `main` |
| Main CI | Run 50604274911. **Attempt 1 failed:** one experimental browser test, **RO-2** (`composer-v6d.spec.ts:102`, A2UI 0.9.1: the busy words not sampled, focus held), its fourth recorded instance and the first in CI; the local-only and real-agent steps did not run; no failure artifact was kept (the checkpoint's item 1). The evidence is preserved (`04d9d3c`), and closure stopped. **Attempt 2**, the `test` job alone rerun once under the owner's authorization, **passed every step**. Units: Composer 2,384, composer-core 1,104, authority 421 (3 skipped), block-bench 305. Typecheck passed; the prepared gates match their lock; the independent agent 190 of 190; S3 interop 4 of 4. Browser suites: web 109 (4 skipped), smoke and product 131, agent mode 90, experimental 1,089 (5 skipped), local-only 69, against the real agent 10; none failed or flaky. Default artifact 30 files clean of 135 markers; experimental and local-only isolation hold. Strip 1.00; Overview 1.69, inside the watch range. From attempt 1, once: `protocol-p0` "baseline unchanged" with the S3 validators passing; `production-hosted-ai-off` ran on `main` (20 rounds, spanning the deployment) and passed; Workers Builds passed. No code, test, timeout, threshold or workflow changed |
| Production | Version `40cab3b9`, uploaded by the merge's Workers Build, serves 100% (deployment `20694888`), with bindings and settings identical to `c5ba85c6`'s; unchanged after both attempts. **The default artifact is unchanged in content:** 26 of the 29 served files byte-identical to `c5ba85c6`'s, the pages differing only in build-dependent values; byte-identical again after attempt 2. Clean of all 135 markers; L-2's sentence in no served file; the experimental workspace, A5's simulation and the runner absent. Smoke 31 of 32 (the beacon exception, with Chromium's favicon 404); rendering 54 of 54; A6a's default spec 11 of 11. Hosted AI is off: only `scripted`, and `/api/propose` is refused before any provider call. No authority database or routes. L-2 was not exercised in production |
| CI history | Three pull-request runs, each passing on attempt 1: 50532291157 at `e588bf1` (the first review's candidate), 50561837254 at `aa39c97` (the first run after the last code/test commit `5b41ca6`) and 50561990795 at `d702f80` (the accepted head); then run 50604274911 at `0f6dd7b` (`main`), attempt 1 failed (RO-2) and attempt 2 passed. **Overview above the watch range twice, not reported before:** 1.714 at `e588bf1` and 1.733 at `d702f80`, below the limit and recorded as excursions; `main` 1.66 and 1.69 ([L-2.md](L-2.md), section 21.6) |
| Post-merge | GitHub's Copilot reviewer, started automatically at the merge, posted one unrequested comment on #197: L-2's two mutation scripts would count a mutant whose runner never started as caught. No recorded mutation result rests on that; the scripts are unchanged; recorded for the reliability assessment |
| L-2 | **Closed.** The required pre-Pilot authorization-safety obligation for in-flight reference authorization and resolution is **satisfied**, within RL-1 to RL-5 (RL-1's residual window needs a transaction across stores, not authorized). Experimental only; nothing activated |
| Carried, unchanged | RL-1 to RL-5; **RO-1, RO-2 (recurring; targeted investigation required) and RO-3**, separate from the checkpoint; the mutation-script concern; the pre-Pilot A reliability checkpoint's **six** items, recorded, not authorized; **the pre-Pilot recovery UX obligation**; I4; the typed-input assessment; A8's real-device obligations (R28 and N29 not executed); L-1 and L-3 to L-8; A6.3-D2's, D5's and D12's limitations; the unsigned-file limitation; U-1, A6.3b's O-1 to O-7 and the final review's O-1 deferred; the strip limit 1.35 and the Overview limit 2.1 with its 1.40 to 1.70 watch, its excursions recorded and nothing recalibrated |
| Next | **The next roadmap increment requires its own authorization.** Nothing in it has started. Recovery UX not begun; nothing activated |

Record: [L-2.md](L-2.md), section 21; [A6-DECISIONS.md](A6-DECISIONS.md), section 20; evidence [l-2-evidence/main-ci-failure/](l-2-evidence/main-ci-failure/) and [l-2-evidence/closure/](l-2-evidence/closure/).

### 7.47 The pre-Pilot recovery UX correction (R-1): authorized, built, at the independent acceptance checkpoint

| | Decision or result |
|---|---|
| The authorization | The owner accepted L-2's formal closure and authorized the **bounded pre-Pilot recovery UX correction**: R-1 only, an unexpected exception during Finish restoring or Remove what was copied, presented by the established F-3 pattern, with staged content, existing projects, journal integrity and the registry confirmation requirements preserved; failing-first tests, positive and bounded negative controls, keyboard focus, announcements and retry at both design systems and both A2UI versions, regression, isolation, evidence and exact-head CI, stopping at a draft pull request for independent acceptance ([A6-DECISIONS.md](A6-DECISIONS.md), section 21) |
| Baseline | `main` at `0f6dd7b`; this branch fast-forwarded to L-2's closure `4e6d683`, keeping `9ba5de8`, `04d9d3c` and `4e6d683` as they are |
| Reconciliation | The two paths, F-3's pattern, the recovery rules they must keep, RU-RD-1 to RD-7, RU-AC-1 to AC-11 and RU-RL-1 to RL-4, before any code ([RECOVERY-UX.md](RECOVERY-UX.md), sections 1 to 8). No material decision found |
| Not authorized | A recovery redesign; a change of storage or lock semantics; the one-showing limitation (accepted, not revisited); optional wording refinements; I4, the reliability checkpoint, the catalog assessment, A7, A8 and activation, each separately authorized; a merge, deployment or activation |
| Result | Built on `claude/determined-hypatia-sehtfo` as a draft pull request, experimental only: Finish restoring and Remove what was copied, when they throw, say so in the existing alert, stop being busy, keep everything the sweep would keep, and return focus to the row's own button for a retry. Three product files changed (`projects-home.tsx`, `words.ts`, the marker script). Failing first at `4e6d683`; 15 unit and 28 browser tests pass at both design systems and both A2UI versions; six browser and two unit negative controls, one caught only after F4 was added; the complete experimental suite 1,117 passed, 5 skipped, none failed; the default artifact unchanged in content. Departures E-1 to E-9, RU-RL-1 confirmed and RU-RL-1a newly observed ([RECOVERY-UX.md](RECOVERY-UX.md), sections 9 to 19). **Not accepted: the independent review decides** |

### 7.48 Recovery UX accepted, integrated and closed

| | Decision or result |
|---|---|
| The review | ACCEPT of `95494f3`, no material finding (`66092bd` on `claude/beautiful-franklin-94w8ou`): R-1 resolved for both actions at both design systems and both A2UI versions; the sentences true in 260 fault cases per design system; nothing removed, changed or listed by an exception; ten of twelve mutants caught, the other two accounted for. Preserved unedited under `d1-publication/recovery-ux-review/` (`e843901`): 105 files, 104 of 104 checksums, its tree equal to `66092bd`'s. Every earlier review is byte-identical |
| The owner's decisions | The review accepted. **RU-RL-1 and RU-RL-1a recorded as required pre-Pilot corrections**, with the review's measurements (Check again busy with no alert under R-1's single condition; focus left on the page body after 22 of 1,300 Enter presses following a returned refusal at the head, 5 of 400 at `main`). **The V6a R3 intermittent failure recorded as RO-4**, alongside RO-1 to RO-3, separate from the six-item reliability checkpoint. The surviving mutation-coverage observations (M10, M12; T-1 to T-5) retained as optional test hardening. Every existing obligation and threshold preserved ([A6-DECISIONS.md](A6-DECISIONS.md), section 22) |
| The merge | #198 was marked ready and merged by merge commit `697aa66`, pinned to the accepted head `95494f3`. Parents `0f6dd7b` and `95494f3`; tree `2fed69f3`, the accepted head's. No unreviewed change entered `main` |
| Main CI | Run 50677108627, **attempt 1, every job passed**; nothing rerun. Units: Composer 2,399, composer-core 1,104, authority 421 (3 skipped), block-bench 305. Typecheck passed; the prepared gates match their lock; the independent agent 190 of 190; S3 interop 4 of 4. Browser suites: web 109 (4 skipped), smoke and product 131, agent mode 90, experimental 1,117 (5 skipped), local-only 69, against the real agent 10; none failed or flaky. Default artifact 30 files clean of 137 markers; experimental and local-only isolation hold. Strip 1.0254; Overview 1.6909, inside the watch range. `protocol-p0` "baseline unchanged"; `production-hosted-ai-off` ran on `main` (20 rounds, spanning the deployment) and passed; Workers Builds passed |
| Production | Version `fc49c96c`, uploaded by the merge's Workers Build, serves 100% (deployment `a24faa66`), with bindings and settings identical to `40cab3b9`'s; unchanged after main CI. **The default artifact is unchanged in content:** 26 of the 29 served files byte-identical to `40cab3b9`'s, the pages differing only in build-dependent values; byte-identical again after main CI. Clean of all 137 markers; none of R-1's phrases served. Smoke 31 of 32 (the beacon exception, with Chromium's favicon 404); rendering 54 of 54; A6a's default spec 11 of 11. Hosted AI is off. No authority database or routes. The correction was not exercised in production |
| CI history | One pull-request run, 50634464804 at `95494f3` (the accepted head), passing on attempt 1; then run 50677108627 at `697aa66` (`main`), passing on attempt 1. **Overview above the watch range once, not reported before:** 1.7270 at `95494f3`, below the limit and recorded as an excursion; `main` 1.6909 ([RECOVERY-UX.md](RECOVERY-UX.md), section 20.6) |
| Post-merge | GitHub's Copilot reviewer, started automatically at the merge, posted one unrequested comment on #198: the new focus move can take focus back if the designer moved elsewhere while the action was pending. The mechanism holds in the source; not exercised; recorded for the owner beside RU-RL-1a; not implemented |
| Recovery UX | **Closed.** The required pre-Pilot recovery UX obligation (the final A6.3b review's R-1) is **satisfied**. Experimental only; nothing activated |
| Carried, unchanged | **RU-RL-1 and RU-RL-1a, required pre-Pilot corrections**; RU-RL-2 to RU-RL-4; **RO-1, RO-2 (recurring; targeted investigation required), RO-3 and RO-4**, separate from the checkpoint; the mutation-script concern; the pre-Pilot A reliability checkpoint's **six** items, recorded, not authorized; optional test hardening (T-1 to T-5); I4; the typed-input assessment; the catalog assessment; A7; A8's real-device obligations (R28 and N29 not executed); L-2's RL-1 to RL-5; L-1 and L-3 to L-8; the one-showing recovery visibility limitation, accepted; U-1, U-2, A6.3b's O-1 to O-7 and L-2's final review's O-1 deferred; the strip limit 1.35 and the Overview limit 2.1 with its 1.40 to 1.70 watch, its excursions recorded and nothing recalibrated |
| Next | **The next roadmap increment requires its own authorization.** Nothing in it has started; nothing activated |

Record: [RECOVERY-UX.md](RECOVERY-UX.md), section 20; [A6-DECISIONS.md](A6-DECISIONS.md), section 22; evidence [recovery-ux-evidence/closure/](recovery-ux-evidence/closure/).

### 7.49 The pre-Pilot interaction-readiness increment (I4, RU-RL-1, RU-RL-1a): authorized, built, at the independent acceptance checkpoint

| | Decision or result |
|---|---|
| The authorization | The owner accepted Recovery UX's formal closure and authorized a **bounded pre-Pilot accessibility and interaction-readiness increment**: I4 (the sticky approval bar over keyboard focus, at 360 and 390 px and across the relevant layouts), RU-RL-1 (accurate, actionable exception handling for Check again and the sweep after returned outcomes, every recovery invariant preserved) and RU-RL-1a (focus lost after a refused recovery action, with the focus-stealing concern; recovery never overriding a designer who moved focus), reusing established mechanisms; failing-first, controls, keyboard-only and repeated timing tests, regression, isolation and exact-head CI; A8's real-device and screen-reader verification preserved; stopping at a draft pull request for independent acceptance ([A6-DECISIONS.md](A6-DECISIONS.md), section 23) |
| Baseline | `main` at `697aa66`; this branch fast-forwarded to Recovery UX's closure `91315e9`, keeping `e843901`, `19bd31c` and `91315e9` as they are |
| Reconciliation | Each finding against the source and the accepted rules; I4-D1 to D4, RL1-D1 to D7, RL1a-D1 to D4; separate acceptance criteria I4-AC1 to AC7, RL1-AC1 to AC8, RL1a-AC1 to AC6, and IR-AC1 to AC4; IR-RL-1 to RL-5, before any code ([INTERACTION-READINESS.md](INTERACTION-READINESS.md), sections 1 to 8). No material decision found. Newly observed and not corrected: the inspector's sticky tabs over controls reached backwards (IR-RL-5) |
| Not authorized | A workspace redesign; a change of recovery architecture; the reliability checkpoint; remediation of historical evidence; catalog expansion; A7; A8; a merge, deployment or activation |
| Built | **I4**: while a sticky bar is shown in the inspector, the panel's scroll padding is the bar's height and 8 px, in place before focus moves; a frame after focus, a control's guidance, a tab under a confirmation standing in the panel's flow, or a confirmation drawn over the tabs with focus in it, is scrolled clear (`sticky-clearance.ts`, one call in `library.tsx`). **RU-RL-1**: a rejected sweep is caught wherever it runs and said by one sentence pair, `RESTORE.checkStopped`; a returned outcome is still said; nothing is removed, finished or retried in its place. **RU-RL-1a**: each focus move made when a recovery action settles enables the controls at once (`flushSync`), then moves after two frames, and only if focus is still where the designer chose the action, or lost (`focusLater`'s new `from`). Code head `150807a` ([INTERACTION-READINESS.md](INTERACTION-READINESS.md), section 9) |
| Results | Failing first at the baseline (21 of 29 browser tests per A2UI version; K7, P3 at 360 px and P5 when added). At the head 36 of 36 per version, and 180 of 180 repeated five times. Focus lost to the page body after 0 of 1,600 presses of Enter and 0 of 1,600 clicks (17 and 1 at the baseline). 17 negative controls, each caught at both versions. I4's stated means corrected at step 3, because Chromium scrolls before `focusin`, and two tests added (sections 3.9, 17). Isolation: the default artifact unchanged; every experimental and local-only difference accounted for. Regression: every package's units and typecheck; the complete experimental suite 1,189 passed and 5 skipped; local-only 69, smoke and product 131, agent mode 90, the real agent 10, all passed (sections 10 to 16) |

### 7.50 Targeted revisions of the interaction-readiness increment: directed, built, at targeted independent acceptance

| | Decision or result |
|---|---|
| The review | Independent acceptance review of pull request 199 at `143e516` ([../interaction-readiness-review/REVIEW.md](../interaction-readiness-review/REVIEW.md), `fad47fb`): **TARGETED REVISIONS REQUIRED**. One material finding, F-1: a multi-line field reached by Tab can be left partly under the sticky bar, its guidance wholly under it, at 360, 390 and 768 px and on the plain walk at 800 × 360 and 844 × 390; I4-AC2 and I4-AC3 had been recorded as met. Preserved unedited, 144 of 144 checksums |
| The direction | TR-1 (both multi-line fields and their guidance, at the reported portrait and landscape sizes, failing first, with a negative control) and TR-2 (the acceptance record and the identified commentary corrected). RU-RL-1, RU-RL-1a and RL1a-D3 accepted, not reopened. **IR-RL-5 designated a mandatory, separately authorized pre-Pilot accessibility correction, not implemented here.** Everything else preserved. Stop at targeted independent acceptance, in draft ([A6-DECISIONS.md](A6-DECISIONS.md), section 24) |
| Reconciliation | F-1 confirmed in the source: Chromium scrolls a text area's caret, not its box, into view, and `reveal()`'s overlap step does nothing for a bar at the panel's foot. TR1-D1 to D4, TR2-D1 to D5, TR1-AC1 to AC6, TR2-AC1 to AC3 and TR-AC4, before any code ([INTERACTION-READINESS.md](INTERACTION-READINESS.md), section 22) |
| Not authorized | A merge, deployment or activation; IR-RL-5's correction; any subsequent increment |
| Built | **TR-1** (TR1-D1): in `reveal()`, when the focused control overlaps a bar at the panel's foot, the control's own bottom joins its guidance in what is scrolled to end 8 px above the bar, capped so its top never passes under the tabs; the scroll back for a sticky tab under a bar in the flow is as before. **TR-2**: the module's header (`promote-confirm` is in the New composition dialog's own scroller), `reveal()`'s comment, the Check again comment in `projects-home.tsx` and the unit file's header corrected; the record's sections 3.1, 18 and 20 corrected by marked additions. Tests P6 and P7, and 800 × 360 and 844 × 390 in the spec's table. Revised code head `9aca42de` ([INTERACTION-READINESS.md](INTERACTION-READINESS.md), section 23) |
| Results | Failing first at `143e516`'s artifact: P6 and P7, 7 of 7 failed per A2UI version (26 of 63 single Tabs per version left a field under the bar). At the revised head the spec 43 of 43 per version, 215 of 215 repeated five times; P6 63 positions per version with none on the bar or under the tabs. NC-T1 and NC-T3 caught at both versions; NC-T2 survived, equivalent in effect, explained by two probes (E-12, TR1-AC3 amended where it stands); I4's five earlier controls caught. The review's probe: stops under the tabs equal `143e516`'s at every size and direction (IR-RL-5 not added to), none under the bar, its assertion 16 of 16. Isolation: the default artifact unchanged; against `143e516` only the module carrying TR1-D1 differs. Regression: every package's units and typecheck; the experimental suite 1,203 passed and 5 skipped; local-only 69, smoke and product 131, agent mode 90, the real agent 10, all passed. Production unchanged (section 23) |

### 7.51 Second targeted revisions of the interaction-readiness increment: directed, built, at targeted independent acceptance

| | Decision or result |
|---|---|
| The review | Targeted independent acceptance review of pull request 199 at `a520dda` ([../interaction-readiness-corrections-review/REVIEW.md](../interaction-readiness-corrections-review/REVIEW.md), `6b04c37`): **TARGETED REVISIONS REQUIRED**. TR-1 resolves F-1 for the keyboard; TR-2 accurate. **F-2**, the condition: with TR-1, a control partly under the sticky bar and pressed with a mouse is moved before the button is released and does not receive its click. **F-3**: the same mechanism in I4-D2 since `143e516`. **F-4**: a half-pixel gap leaves Summary's hint hidden at one position at each landscape size. Preserved unedited, 158 of 158 checksums; the original review's 144 of 144 |
| The direction | TR-3 (F-2, explicitly extended to F-3: automatic scrolling does not interrupt ordinary pointer activation; keyboard, guidance, touch and deliberate focus preserved), TR-4 (F-4, with the field's, guidance's and focus indicator's geometry verified) and TR-5 (the record, by addition, the 1.7 px explanation included); the keyboard, mouse and touch matrix exercised before the implementation is completed. E-12, RU-RL-1, RU-RL-1a, RL1a-D3 and IR-RL-8 accepted, not reopened. IR-RL-5 kept as designated. A8 retained with the review's pointer checks. Stop at targeted independent acceptance, in draft ([A6-DECISIONS.md](A6-DECISIONS.md), section 25) |
| Reconciliation | F-2 and F-3 are one mechanism: the reveal is made a frame after focus, and a mouse press focuses at the button's going down, so the panel moves before the release and the click goes to the common ancestor. F-4: step 3 of `reveal()` lacks the half-pixel tolerance of the overlap. TR3-D1 to D5, TR4-D1, TR-D6; TR3-AC1 to AC7, TR4-AC1 to AC3, TR5-AC1 and TR-AC8, before any code ([INTERACTION-READINESS.md](INTERACTION-READINESS.md), section 24) |
| Not authorized | A merge, deployment or activation; unrelated accessibility remediation; IR-RL-5's correction; any subsequent increment |
| Built | **TR-3** (TR3-D1, TR3-D2): no reveal is made while a primary pointer press that began in the panel lasts; it is made on the frame after the press ends (pointer up or cancel, the window's blur, a key other than a modifier). **TR-4** (TR4-D1): step 3 of `reveal()` has the overlap's half-pixel tolerance. **TR-5**: the 1.7 px explanation corrected (R-3, R-4), R-5 beside TR1-D2, IR-RL-8 beside section 22.6, three criteria marked after observing, by addition. Tests P8 to P11. Second revised code head `efd4a2ff` ([INTERACTION-READINESS.md](INTERACTION-READINESS.md), section 25) |
| Results | Failing first at `a520dda`'s artifact: P8 and P9, 5 of 5 failed per A2UI version (F-4 at its two positions; 24 of 24 presses lost); P10 and P11 passed there, as controls. At the head the spec 53 of 53 per version, 265 of 265 five times over. NC-P1, NC-P2, NC-P3, NC-P5 and NC-F4 caught; NC-P4 survived P11 as first written and is caught by it corrected (E-15). The matrix, 339 rows a version: no row worse than at `a520dda`, keyboard and touch unchanged; 24 double clicks lost, delivered at `main` (IR-RL-9, new, the owner's to direct). N-5 unchanged. Isolation: the default artifact unchanged; against `a520dda` only the module carrying TR-3 and TR-4 differs. Regression: every package's units and typecheck; the experimental suite 1,223 passed and 5 skipped; local-only 69, smoke and product 131, agent mode 90, the real agent 10, all passed. Production unchanged (section 25) |

### 7.52 Interaction readiness accepted, integrated and closed

| | Decision or result |
|---|---|
| The review | Final targeted independent review of pull request 199 at `eebbb07` (`e09306d` on `claude/gallant-ramanujan-ysz280`): **ACCEPT**. TR-3 resolves F-2 and F-3 (120 of 120 and 30 of 30 held presses delivered; the panel moved during a press in 0 of 726 placements; keyboard and touch unchanged); TR-4 resolves F-4; E-15 accurate; TR-5 accurate and by addition; recovery and accessibility intact. IR-RL-9 not material to Pilot; F-5 material to Pilot, separate, not a condition. Preserved unedited under `d1-publication/interaction-readiness-second-corrections-review/` (`1173c20`): 212 files, 211 of 211 checksums, its tree equal to `e09306d`'s. The two earlier reviews' 144 and 158 verified; every earlier review byte-identical |
| The owner's decisions | The review accepted; the merge and closure authorized. **F-5 designated, beside IR-RL-5, a separate mandatory pre-Pilot correction**: a second press where a state's Remove… was pressed can remove the state, the dependent declarations rewritten, with no Undo; inherited from `main` at landscape phone sizes, widened by this pull request since `143e516` (new at 360 × 640, 390 × 664 and 375 × 667). **IR-RL-9 supplemented by addition** with the final review's findings and kept under A8. **Overview 1.7257 recorded as a watch-range excursion**, thresholds unchanged. Every other obligation preserved ([A6-DECISIONS.md](A6-DECISIONS.md), section 26) |
| The merge | #199 was marked ready and merged by merge commit `a7094c0`, pinned to the accepted head `eebbb07`. Parents `697aa66` and `eebbb07`; tree `3d20f6bc`, the accepted head's. No unreviewed change entered `main` |
| Main CI | Run 51058990333, **attempt 1, every job passed**; nothing rerun. Units: Composer 2,415, composer-core 1,104, authority 421 (3 skipped), block-bench 305. Typecheck passed; the prepared gates match their lock; the independent agent 190 of 190; S3 interop 4 of 4. Browser suites: web 109 (4 skipped), smoke and product 131, agent mode 90, experimental 1,223 (5 skipped), local-only 69, against the real agent 10; none failed or flaky. Default artifact 30 files clean of 138 markers; experimental and local-only isolation hold. Strip 1.0679; Overview 1.6186, inside the watch range. `protocol-p0` "baseline unchanged"; `production-hosted-ai-off` ran on `main` (20 rounds, spanning the deployment) and passed; Workers Builds passed |
| Production | Version `c52fc021`, uploaded by the merge's Workers Build, serves 100% (deployment `ab486c29`), with bindings and settings identical to `fc49c96c`'s; unchanged after main CI, the served files byte-identical again. **The default artifact is unchanged in content:** 26 of the 29 served files byte-identical to `fc49c96c`'s, the pages differing only in build-dependent values. Clean of all 138 markers; none of the increment's markers served. Smoke 31 of 32 (the beacon exception, with Chromium's favicon 404); rendering 54 of 54; A6a's default spec 11 of 11. Hosted AI is off. No authority database or routes. The increment was not exercised in production |
| CI history | Three pull-request runs, each passing on attempt 1: 50724356979 at `143e516`, 50829525288 at `a520dda`, 50954818539 at `eebbb07` (the accepted head); then run 51058990333 at `a7094c0` (`main`), passing on attempt 1 (Overview 1.6186). **Overview above the watch range once:** 1.7257 at `eebbb07`, below the limit, recorded as an excursion ([INTERACTION-READINESS.md](INTERACTION-READINESS.md), section 26.6) |
| Post-merge | GitHub's Copilot reviewer, started automatically at the merge, posted one unrequested comment on #199: the committed focus-order probe cannot run beneath the root's `"type": "module"`. The claim holds; recorded as the candidate's own error, E-17; the probe reproduces as CommonJS; the preserved evidence is not changed |
| Interaction readiness | **Closed.** I4 corrected; **RU-RL-1 and RU-RL-1a satisfied**. Experimental only; nothing activated |
| Carried, unchanged | **F-5 and IR-RL-5, mandatory pre-Pilot corrections**, each separately authorized; IR-RL-1 to IR-RL-4 and IR-RL-6 to IR-RL-9; N-5, N-6; the reviews' test obligations; RU-RL-2 to RU-RL-4; **RO-1, RO-2 (recurring; targeted investigation required), RO-3 and RO-4**, separate from the checkpoint; the mutation-script concern; the pre-Pilot A reliability checkpoint's **six** items, recorded, not authorized; optional test hardening (Recovery UX's T-1 to T-5); the typed-input assessment; the catalog assessment; A7; **A8's real-device, other-browser and screen-reader obligations, with nine additions** (R28 and N29 not executed); L-2's RL-1 to RL-5; L-1 and L-3 to L-8; the one-showing recovery visibility limitation, accepted; U-1, U-2, A6.3b's O-1 to O-7 and L-2's final review's O-1 deferred; the strip limit 1.35 and the Overview limit 2.1 with its 1.40 to 1.70 watch, its excursions recorded and nothing recalibrated |
| Next | **The next roadmap increment requires its own authorization.** Nothing in it has started; nothing activated |

Record: [INTERACTION-READINESS.md](INTERACTION-READINESS.md), section 26; [A6-DECISIONS.md](A6-DECISIONS.md), section 26; evidence [interaction-readiness-evidence/closure/](interaction-readiness-evidence/closure/).

### 7.53 Inspector Interaction Safety (F-5, IR-RL-5): authorized, at the independent acceptance checkpoint

The owner authorized the two mandatory pre-Pilot corrections that interaction readiness's closure carried, as one
bounded increment ([A6-DECISIONS.md](A6-DECISIONS.md), section 27; [INSPECTOR-SAFETY.md](INSPECTOR-SAFETY.md)): **F-5**,
a second press where a state's Remove… was pressed can remove the state; and **IR-RL-5**, the inspector's sticky tabs
cover a control reached by keyboard. E-17 is recorded with the preserved evidence unchanged. The reconciliation found
F-5's hazard on Withdraw approval… as well (IS-RL-1); it is outside the authorization and is recorded for the owner. The
stop is a draft pull request at independent acceptance. The reliability checkpoint, A7 and A8 are not begun.

The owner then extended it, in the same pull request, to resolve IS-RL-1 ([A6-DECISIONS.md](A6-DECISIONS.md), section 28;
INSPECTOR-SAFETY.md, sections 17 onward). IS-RL-5 is retained under A8. Withdraw approval… is
corrected; three neighbours with the same fault (IS-RL-6 to IS-RL-8) are recorded for the owner and not changed. The stop is the same.

The owner then authorized one final extension, to those three ([A6-DECISIONS.md](A6-DECISIONS.md), section 29; INSPECTOR-SAFETY.md, sections 29
onward), with one inventory of the remaining confirmations, reported only. The three are corrected. The inventory's findings (IS-RL-10 to
IS-RL-14, the first of them in the build production serves), IS-RL-9 and IS-RL-15 are recorded for the owner and not changed. The stop is the same.

The independent review of `8124f74` ([../inspector-safety-review/](../inspector-safety-review/)) asked for targeted revisions, which the owner authorized
([A6-DECISIONS.md](A6-DECISIONS.md), section 30; INSPECTOR-SAFETY.md, sections 41 onward): the Playground's withdrawal and the version menu's items made safe against a
repeated tap at their edge (F-6), and the record corrected by addition. IS-RL-10 to IS-RL-14 are not implemented. A8 keeps every item, with three more
checks on real devices. The stop is targeted independent acceptance.

### 7.54 Inspector Interaction Safety accepted, integrated and closed

| | Decision or result |
|---|---|
| The review | Final targeted independent review of pull request 200 at `2ad50c5` (`8c66e5b` on `claude/zen-dirac-pow8n9`): **ACCEPT**. Preserved unedited under `d1-publication/inspector-safety-revisions-review/` (`9bdd193`), 234 of 234 checksums; the first review's 207 verified again |
| The merge | #200 merged as `b7c2a66`, pinned to the accepted head. Parents `a7094c0` and `2ad50c5`; tree `bfcd56e6`, the accepted head's |
| Main CI | Run 51461711183 on `b7c2a66`: **every job passed on the first attempt**. Composer 2,419 units; experimental browser 1,587 passed, none flaky; Overview 1.729, a watch-range excursion below the 2.1 limit |
| Production | Version `e8270b08` (deployment `7af27b50`) serves 100%, its settings identical to `c52fc021`'s. **The default artifact is unchanged in content**; clean of all 138 markers. Smoke 31 of 32 (the known beacon exception), rendering 54 of 54, A6a's default spec 11 of 11. Hosted AI off; no authority. The increment is not in production |
| Corrected | **F-5 and IR-RL-5**, the mandatory pre-Pilot corrections of 7.52, with IS-RL-1 and IS-RL-6 to IS-RL-8. Experimental only |
| **IS-RL-16** | Corrected by addition: three controls, **a state's Remove… first**: two taps from just outside its edge can remove the state and change the declarations that depend on it, without Undo. **A mandatory pre-Pilot correction**, not implemented |
| **IS-RL-10** | **A priority production correction**: a second press on Remove, on the Projects page production serves, permanently removes the project. Not implemented |
| History | Eight red pull-request runs preserved, with their logs; Overview 1.784 at the accepted head, a watch-range excursion; thresholds unchanged |
| Carried, unchanged | The remaining pre-Pilot confirmation corrections (IS-RL-11 to IS-RL-14 and N-9, beside IS-RL-16); IS-RL-15 and RO-1 to RO-4; the reliability checkpoint; A7; **A8 in full, with fourteen additions**; every other item 7.52 carries |
| Next | **The next increment requires its own authorization.** Nothing in it has started; nothing activated |

Record: [INSPECTOR-SAFETY.md](INSPECTOR-SAFETY.md), section 51; [A6-DECISIONS.md](A6-DECISIONS.md), section 31; evidence [inspector-safety-closure-evidence/](inspector-safety-closure-evidence/).

### 7.55 Project Deletion Safety authorized (IS-RL-10)

A bounded, priority **production** correction, authorized by the owner ([A6-DECISIONS.md](A6-DECISIONS.md), section 32): on the default build's Projects page a repeated press, tap or key on Remove
does not remove the project. It changes the default artifact, by intent, and nothing in the experimental or local-only builds. Reconciliation, plan and criteria:
[PROJECT-DELETION-SAFETY.md](PROJECT-DELETION-SAFETY.md). The stop is a draft pull request at independent acceptance. IS-RL-11 to IS-RL-16, N-9 and everything else 7.54 carries are unchanged.

**Implemented**, one file of the application changed. Remove stands at the end of its row and asks, in the place of the card's buttons: "Keep it" is over the place that was pressed and has the focus, "Remove it" is
at the other end. No delay, and no press ignored. Results, five faults found in the correction's own earlier forms, and what is retained: PROJECT-DELETION-SAFETY.md, sections 9 to 16. Nothing merged or deployed.

### 7.56 Project Deletion Safety: the independent review accepted; two targeted revisions

The independent review of pull request 201 at `172449a` found **no way to remove a project without meaning to**, and one thing the correction did besides (F-1): with Remove a little below the application bar, a third tap at the same
place, after the second had cancelled, duplicated or downloaded the project. The owner accepted the verdict and authorized PDS-TR-1 and PDS-TR-2 only ([A6-DECISIONS.md](A6-DECISIONS.md), section 33). The review is preserved unedited under
`d1-publication/project-deletion-safety-review/`.

**Implemented**, in the same one file: cancelling puts the page back, so that Remove stands where it was pressed and a third press is the first again; and a project's card no longer lifts by 2 px under the pointer, which could send a third tap to the button above Remove. How the question is asked is unchanged. The record is corrected by addition, PDS-AC2's
shortfall at `172449a` and the wider extent of PDS-RL-5 included: [PROJECT-DELETION-SAFETY.md](PROJECT-DELETION-SAFETY.md), sections 17 to 29. RO-2 has a fifth recorded occurrence, the second in CI, and stays unresolved. Everything 7.54 carries is
unchanged. The stop is the same draft pull request at **targeted independent acceptance**; nothing merged, deployed or activated.

### 7.57 Project Deletion Safety accepted, integrated and closed

| | Decision or result |
|---|---|
| The review | Final independent review of pull request 201 at `536efd1` (`e17f25d`): **ACCEPT**. Preserved unedited (`c477909`), 277 of 277 checksums; the first review's 210 verified again |
| The merge | #201 merged as `2cbb171`; parents `b7c2a66` and `536efd1`; tree `21a09a4c`, the accepted head's |
| Main CI | Run 51680158810: **every job passed on the first attempt**. Smoke 234; experimental 1,587; Overview 1.597 |
| Production | Version `caa33ea7` (deployment `579347bf`) serves 100%. **The default artifact changed as intended, in the Projects view only.** Experimental and local-only unchanged in content. Hosted AI off; no authority |
| **IS-RL-10** | **Corrected in production** |
| **PDS-AC2** | **Qualified**: two retained exceptions, G-1 and G-2, both with a Rename field left open; copies or a download, no project removed. For the consolidated confirmation assessment, with a sideways-only case found after the merge (PDS-AC15). G-4 retained as the cost of respecting a scroll |
| Carried, unchanged | RO-2, unresolved, five occurrences; IS-RL-11 to IS-RL-16 and N-9; PDS-RL-1 to PDS-RL-11; the thresholds; A7; **A8 in full** |
| Next | **The next increment requires its own authorization.** Nothing in it has started |

Record: [PROJECT-DELETION-SAFETY.md](PROJECT-DELETION-SAFETY.md), section 30; [A6-DECISIONS.md](A6-DECISIONS.md), section 34; evidence [project-deletion-safety-closure-evidence/](project-deletion-safety-closure-evidence/).

### 7.58 Confirmation safety: the assessment accepted with amendments (CSA-0)

A read-only assessment of every destructive and approval confirmation found that they share few rules, and that pinched pages, double presses on removals that never ask, and one production control were not covered. The owner accepted its direction with
six amendments ([A6-DECISIONS.md](A6-DECISIONS.md), section 35). **Nothing is implemented.**

| Increment | What | Before Pilot A | Authorization |
|---|---|---|---|
| **CSA-0** | The assessment, its evidence and the decisions, preserved | - | Given; done |
| **PJS-1** | Production journey deletion: one press deletes a journey today | Priority, **production** | **Separate** |
| **CSA-1** | Shared module; questions in place: IS-RL-16, IS-RL-13, N-9, with CS-1, CS-3 and CS-4 | **Mandatory** | Needed |
| **CSA-2** | Shared dialogs: IS-RL-11, IS-RL-12; IS-RL-14 last | **Mandatory** (IS-RL-14: outside Pilot A's connected execution) | Needed |
| **CSA-3** | Recoverable removals: examples and outline steps (CS-2) | **Mandatory** | Needed |
| **CSA-4** | PDS-RL-5, PDS-RL-10, G-1, G-2, the sideways exception | No, **production** | **Separate** |

This places the confirmation corrections that 7.54 and 7.57 carry. G-4 stays an accepted limitation. RO-2, the thresholds, A7 and **A8 in full** are carried unchanged.

Record: [CONFIRMATION-SAFETY.md](CONFIRMATION-SAFETY.md); evidence [confirmation-safety-evidence/](confirmation-safety-evidence/).

## 8. Unchanged boundaries

- The experimental, default and local artifacts stay separate; the default build changes only in a step marked
  "Production: yes", each with a post-merge production check.
- Hosted AI stays off in production; no paid inference until FR-7 authorizes it, if it does.
- No authority is deployed; no participants are recruited; no public activation.
- No device export, restore or conversion transfers approval or publication status, now or later.
- Provenance is information, never approval standing.
- No change to the authority, the runner, the contract, the emitter, the protocol baselines or the confirmation
  registry unless a step's own authorization names it. A2 is the first step whose authorization must name the
  authority's toolchain pin.

### 7.59 Production Journey Deletion Safety (PJS-1): built, at independent acceptance

PJS-1 is authorized across all three builds ([A6-DECISIONS.md](A6-DECISIONS.md), section 36). Plan, criteria and results: [JOURNEY-DELETION-SAFETY.md](JOURNEY-DELETION-SAFETY.md).

**"delete" in Preview now asks, and "Keep it" stands exactly where it was pressed.** The question names the journey, its steps, what stays and what is unsaved; "Delete it" is always to the side of the pressed place. One application file, no delay, storage and deletion as before. **Not merged and not deployed: production still deletes a journey on one press.** What was not completed, and the limitations, are in sections 15 and 16 of the record.

**Two controls join the mandatory pre-Pilot inventory**: discarding the outline and discarding an unkept draft screen. Proposed, for the owner to decide: the first in CSA-1, the second in CSA-3 (section 9 of that record). CSA-1 to CSA-4 each still need their own authorization.

### 7.60 Production Journey Deletion Safety accepted, integrated and closed

7.59 stands as written; it describes the work before acceptance.

| | Decision or result |
|---|---|
| The review | Independent review of pull request 202 at `82f9452` (`e639ab5c`): **ACCEPT**. Preserved unedited (`7b76483a`), 202 of 202 checksums |
| The merge | #202 merged as `73948438`; parents `2cbb171` and `82f9452`; tree `dfa7f198`, the accepted head's |
| Main CI | Run 51793136043: **every job passed on the first attempt**. The counts are the accepted head's: smoke 294, agent 91, experimental 1,587, local-only 69 |
| Production | Version `7b69fae6` (deployment `c4537a62`) serves 100%. **All three artifacts changed as intended, in Preview only.** Hosted AI off; no authority; no experimental or local-only code served |
| **CS-5** | **Corrected in production** |
| **PJS-AC4** | **Qualified**: one retained exception, O-1, under A8. No journey removed by it |
| To A8 | O-1 and O-5 |
| **To the reliability checkpoint** | **O-4**: two saves in flight at once in a repository project, the later undoing the earlier. Inherited. **Its relevance to the workflows intended for Pilot A is to be assessed there**, beside the six items; no correction is authorized |
| To the next authorized change of the journey deletion spec | O-2's test |
| Post-merge | GitHub's Copilot reviewer, started automatically at the merge, posted two unrequested findings on #202. Both confirmed on a local build, neither able to delete an unconfirmed journey: PJS-RL-13 and PJS-RL-14. Recorded for the owner to place; not implemented |
| Next | **CSA-1 requires its own authorization.** Nothing in it has started |

**The confirmation increments, as now decided.** This replaces the rows for them in 7.58 and the proposal at the end of 7.59.

| Increment | What | Before Pilot A |
|---|---|---|
| **CSA-1** | As in 7.58, **with discarding the outline and discarding an unkept draft screen** | **Mandatory** |
| **CSA-2** | Unchanged | **Mandatory**, as in 7.58 |
| **CSA-3** | Examples and outline steps only | **Mandatory** |
| **CSA-4** | Unchanged | **Deferred until after Pilot A** |

Record: [JOURNEY-DELETION-SAFETY.md](JOURNEY-DELETION-SAFETY.md), section 17; [A6-DECISIONS.md](A6-DECISIONS.md), section 37; evidence [journey-deletion-safety-closure-evidence/](journey-deletion-safety-closure-evidence/).

### 7.61 CSA-1, the shared confirmation foundation and inline safety: implemented, at independent acceptance

| | Decision or result |
|---|---|
| Authorization | The product owner accepted 7.60's closure and authorized **CSA-1 only**, with a timebox of six hours ([A6-DECISIONS.md](A6-DECISIONS.md), section 38) |
| Placed | **PJS-RL-13** retained under A8. **PJS-RL-14** accepted as documented; real browser zoom under A8. **CSA-4** still after Pilot A |
| What was made | `experimental/confirm/`, one question in place, used by the nine inline controls of the inventory. Escape and the focus in the Playground's withdrawal. **Both discards now ask first** |
| **F-7** | **Resolved for what was measured.** Its cause was a timer's focus that scrolled the panel after the question was placed; opening is now one step |
| The default artifact | **Unchanged in content**: only build identifiers differ |
| Record | [CONFIRMATION-FOUNDATION.md](CONFIRMATION-FOUNDATION.md): the plan, sections 1 to 9; the results, sections 10 to 19 |
| Not begun | CSA-2, CSA-3, CSA-4, the reliability checkpoint, A7, A8. Nothing merged, deployed or activated |

### 7.62 CSA-1, corrected after CI failed: at independent acceptance once CI passes

| | Decision or result |
|---|---|
| What failed | CI run 51852296198 at `94e2ed7c`: `IS-RL-6 E3` at three narrow sizes and `M3` at 360×640, at both A2UI versions. **Caused by 7.61.** The run is preserved, not repeated |
| Why it was not seen | CI draws the same font slightly wider. 7.61 was measured on one machine only |
| Authorization | One bounded correction within CSA-1, 90 minutes, one push, one new CI run ([A6-DECISIONS.md](A6-DECISIONS.md), section 39) |
| Corrected | The acting button stays beside the canvas's control wherever a row there shows both buttons, and a key's question stands as a pointer's. Widths come from the space and the words as drawn. A new test draws the text at several widths, so that no machine's font decides it |
| Record | [CONFIRMATION-FOUNDATION.md](CONFIRMATION-FOUNDATION.md), sections 20 to 27 |
| Not begun | As in 7.61. Nothing merged, deployed or activated |

### 7.63 CSA-1, one test synchronized after CI's second failure: at independent acceptance once CI passes

CI run 51883693694 passed everything 7.62 corrected and failed one of CSA-1's own tests, which read the keyboard focus once, before the application had given it. One assertion now waits for it; the application is unchanged ([A6-DECISIONS.md](A6-DECISIONS.md), section 40). **To the reliability checkpoint:** a failed CI run keeps no Playwright report, because none is written. Record: [CONFIRMATION-FOUNDATION.md](CONFIRMATION-FOUNDATION.md), sections 28 to 31. Nothing merged, deployed or activated.

### 7.64 CSA-1, the independent review's CFR-1 corrected: at independent re-review once CI passes

CI passed at `5ea3f9b1`. The independent review then showed that a press on the panel's words made the application scroll the panel, so that an open question moved under the next press and an approval was restored. The panel is no longer scrolled for that, and a new test presses on and on at and around the control on the narrowest screens. The 36 px clearance the review measured at 35.6 px is closed ([A6-DECISIONS.md](A6-DECISIONS.md), section 41). **To A8:** CFR-4 and CFR-5. Record: [CONFIRMATION-FOUNDATION.md](CONFIRMATION-FOUNDATION.md), sections 32 to 40. **CSA-1 is not accepted.** Nothing merged, deployed or activated.

### 7.65 CSA-1 accepted, integrated and closed

7.61 to 7.64 stand as written; they describe the work before acceptance.

| | Decision or result |
|---|---|
| The review | Independent re-review of pull request 203 at `a583fe58` (`cbcd1844`): **ACCEPT**. It and the first review are preserved unedited (`3c82a7cf`) |
| The merge | #203 merged as `d1a0f92d`; parents `73948438` and `a583fe58`; tree `40962759`, the accepted head's |
| Main CI | Run 51992465771: **every job passed on the first attempt**, with the accepted head's counts |
| Production | Version `867f251b` (deployment `1d5a2ee2`) serves 100%. **Its content is unchanged.** Hosted AI off; no authority; no experimental or local-only code served |
| **CFR-1** | **Closed.** Clearance 36.000 px at the least, measured independently |
| **CC-RL-1** | Accepted as a documented limitation |
| To A8 | CFR-4, CFR-5, the clearance on pinched pages and high-density screens, and all assigned before |
| To the reliability checkpoint | A failed CI run keeps no Playwright report; O-4 and all assigned before |
| Post-merge | GitHub's automatic reviewer posted six unrequested comments. Recorded as CF-N3 to CF-N6 for the owner to place; not implemented |
| Next | **CSA-2, mandatory before Pilot A, requires its own authorization.** Nothing in it has started |

Record: [CONFIRMATION-FOUNDATION.md](CONFIRMATION-FOUNDATION.md), section 41; [A6-DECISIONS.md](A6-DECISIONS.md), section 42; evidence [confirmation-foundation-closure-evidence/](confirmation-foundation-closure-evidence/).

### 7.66 CSA-2: implemented; CI, then independent acceptance

7.65 stands as written; CF-N3 to CF-N6 were placed by the owner with this authorization (A6-DECISIONS.md, section 43).

| | |
|---|---|
| Done | CF-N4; IS-RL-11; IS-RL-12; IS-RL-14 last, by its drawing alone. One draft pull request. **The default artifact does not change** |
| Not accepted | It waits for its one CI run, then for independent acceptance. Not merged, deployed or activated |
| New, not corrected | SD-N1, SD-N2: two layout faults of Projects, as at `main`. Limitations SD-RL-1 to SD-RL-6 |
| Next | Independent acceptance, once CI has passed. **CSA-3 requires its own authorization**, and has not started |

Record: [CONFIRMATION-DIALOGS.md](CONFIRMATION-DIALOGS.md).

### 7.67 CSA-2 accepted, integrated and closed

7.66 stands as written; it describes the work before acceptance.

| | Decision or result |
|---|---|
| The review | Independent review of pull request 204 at `35803639` (`a21c5813`): **ACCEPT**. Preserved unedited (`115bfc45`) |
| The pull request's CI | Run 52037814039 failed at `74165177`; one test-only diagnostic commit and one more run were authorized; run 52056601705 passed at `35803639`. **The failure is unexplained** |
| The merge | #204 merged as `efa45d91`; parents `d1a0f92d` and `35803639`; tree `1519e43d`, the accepted head's |
| Main CI | Run 52089938765: **every job passed on the first attempt**, with the accepted head's counts |
| Production | Version `a09b9a5d` (deployment `e26020f2`) serves 100%. **Its content is unchanged.** Hosted AI off; no authority; no experimental or local-only code served |
| **Closed** | CF-N4, IS-RL-11, IS-RL-12, IS-RL-14 |
| **SD-RL-3** | Accepted as Class 3B within its documented conditions |
| To A8 | RV-3, RV-4, RV-5, CF-N5, and all assigned before |
| To the reliability checkpoint | The unexplained Q2 failure (explained on 29 December 2026: [A7-CORRECTIONS.md](A7-CORRECTIONS.md), section 8), CF-N3, and all assigned before |
| To connected-execution readiness | What of the connected dialogs is not verified. Not a Pilot A blocker; **connected execution is not authorized** |
| Post-merge | GitHub's automatic reviewer posted four unrequested comments. SD-N3 and SD-N4 are for the owner to place; not implemented |
| Next | **CSA-3, mandatory before Pilot A, requires its own authorization.** Nothing in it has started |

Record: [CONFIRMATION-DIALOGS.md](CONFIRMATION-DIALOGS.md), section 18; [A6-DECISIONS.md](A6-DECISIONS.md), sections 44 and 45; evidence [confirmation-dialogs-closure-evidence/](confirmation-dialogs-closure-evidence/).

### 7.68 CSA-3: implemented; CI, then independent acceptance

7.67 stands as written. The owner accepted CSA-2's closure and authorized CSA-3, recoverable removals only (A6-DECISIONS.md, section 46).

| | |
|---|---|
| Done | **CS-2**, for exactly two removals: an example in a draft, a step in an outline. Each leaves a receipt in its place, with **Put back**, under the recovery contract of CONFIRMATION-SAFETY.md, section 7, every row as written. CF-N1's words corrected. One draft pull request. **The default artifact does not change** |
| Not done, by instruction | No receipt for a project, a composition, a kept screen, a structure element, a data field, a discarded draft or a discarded outline. No stored-format migration, authority mechanism, general Undo, runtime contract change, publication or execution capability |
| Not accepted | It waits for its one CI run, then for independent acceptance. Not merged, deployed or activated |
| New, not corrected | RR-N1: an example's State field does not keep a choice, as at `main`. RR-N2: axe's target-size rule on the outline at 320 px, by scroll position, as at `main`. Limitations RR-L1 to RR-L8 |
| Carried | SD-N3 and SD-N4 stay unconfirmed A8 observations. Every earlier limitation and every obligation of the reliability checkpoint stands. The reliability checkpoint has not begun |
| Next | Independent acceptance, once CI has passed. **CSA-4 stays deferred until after Pilot A** |

Record: [CONFIRMATION-RECEIPTS.md](CONFIRMATION-RECEIPTS.md); evidence [confirmation-receipts-evidence/](confirmation-receipts-evidence/).

### 7.69 CSA-3 accepted, integrated and closed; confirmation safety complete before Pilot A

7.68 stands as written; it describes the work before acceptance.

| | Decision or result |
|---|---|
| The review | Independent review of pull request 205 at `d4f62f63` (`bd09dd84`): **ACCEPT**. Preserved unedited (`d0a454e6`) |
| The merge | #205 merged as `e6f30935`; parents `efa45d91` and `d4f62f63`; tree `e1b4a940`, the accepted head's |
| CI | The pull request's one run, 52132138020, and main's, 52168374643: **every job passed on the first attempt** |
| Production | Version `1a5a2e0c` (deployment `24bcf385`) serves 100%. **Its content is unchanged.** Hosted AI off; no authority; no experimental or local-only code served |
| Accepted limitations | RA-1, RA-2, within their documented conditions |
| To the reliability checkpoint | RA-4, with O-4 and the stale-write concerns; two page tests; all assigned before |
| Before Pilot A | RR-N1: a bounded readiness assessment of State and rule-field authoring |
| To A8 | RR-N2, SD-N3, SD-N4, RA-6, and all assigned before |
| Post-merge | RR-N3 (the space round a receipt does not close, presentation only) is for the owner to place; not corrected |
| **Confirmation safety** | **The mandatory pre-Pilot implementation scope is complete**: CSA-0, PJS-1, CSA-1, CSA-2 and CSA-3 are closed. New observations are recorded and prioritized, not automatically made into increments. CSA-4 stays deferred until after Pilot A |
| Next | **A bounded reliability and catalog readiness assessment, which requires its own authorization.** It, A7 and A8 have not begun |

Record: [CONFIRMATION-RECEIPTS.md](CONFIRMATION-RECEIPTS.md), section 20; [A6-DECISIONS.md](A6-DECISIONS.md), section 47; [CONFIRMATION-SAFETY.md](CONFIRMATION-SAFETY.md), section 17; evidence [confirmation-receipts-closure-evidence/](confirmation-receipts-closure-evidence/).

### 7.70 The readiness assessment accepted; targeted corrections implemented; CI, then independent acceptance

7.69 stands as written. The owner accepted the readiness assessment (`c5d08d8e`) and authorized one final bounded correction increment before A7 and A8 (A6-DECISIONS.md, section 48).

| | |
|---|---|
| Done | **RR-N1**: an example's State and rule fields keep what is chosen. **PA-3**: the shadcn/ui text field is described one way, in seven places. **CI** keeps what a failing page test wrote. **Two CSA-3 review probes** are in the suite. One draft pull request. **The default artifact does not change** |
| **SW-1** | **Deferred by the owner, for the controlled, supervised Pilot A**, on four conditions. The disclosure that Pilot A's protocol and onboarding must carry: [../pilot-a/ONE-TAB.md](../pilot-a/ONE-TAB.md) |
| New, for the owner | In one tab, returning by the browser's Back button to an *earlier* Composer page and editing there puts back later work. Outside the Pilot's workflow; closed by "reload first" in the disclosure; judged not to meet the stop condition |
| Not accepted | It waits for its one CI run, then for independent acceptance. Not merged, deployed or activated |
| To A8, unchanged | Items 2 and 4, RO-1, RO-2, RO-4, IS-RL-15, Q2 (RO-2's and Q2's causes established since: [A7-CORRECTIONS.md](A7-CORRECTIONS.md), sections 9 and 8); conversion outcomes; wireframe and undrawn components' wording; RR-N2, SD-N3, SD-N4, RA-6 |
| After the Pilot, unchanged | Items 3, 5 and 6, RO-3, CF-N3, O-4, PA-4, PA-6, the mutation script, RR-N3 as accepted. **Before unsupervised use: stale-write protection** |
| Next | Independent acceptance, once CI has passed. **A7 and A8 have not begun**, and each needs its own authorization |

Record: [PILOT-A-READINESS-CORRECTIONS.md](PILOT-A-READINESS-CORRECTIONS.md); evidence [pilot-a-readiness-corrections-evidence/](pilot-a-readiness-corrections-evidence/).

### 7.71 The targeted readiness corrections accepted, integrated and closed

7.70 stands as written; it describes the work before acceptance.

| | Decision or result |
|---|---|
| The review | Independent review of pull request 206 at `50241c05` (`12c5ca9e`): **ACCEPT**. Preserved unedited (`a56ca134`) |
| The merge | #206 merged as `92c73fa2`; parents `e6f30935` and `50241c05`; tree `1eb2e78e`, the accepted head's |
| CI | The pull request's run, 52216685161: **attempt 1 failed on RO-2; attempt 2, the one rerun the owner authorized, passed.** Main's, 52290969524: every job passed on the first attempt |
| Production | Version `4c56ce41` (deployment `3d098044`) serves 100%. **Its content is unchanged.** Hosted AI off; no authority; no experimental or local-only code served |
| Accepted | RR-N1, PA-3, both CSA-3 regression tests. CI's failure evidence worked in a real failure on GitHub |
| **SW-1** | **Deferred, for the supervised Pilot A only**: one authoring tab for each project, and **Composer reloaded before authoring resumes after a return through browser history** (7.70's exception, now accepted) |
| **Before unsupervised use** | **Coherent stale-write protection is required** |
| **To A8, first** | **RO-2**: six documented occurrences, three in CI, one at A2UI 1.0; cause unresolved; the test is not weakened (cause established on 29 December 2026: [A7-CORRECTIONS.md](A7-CORRECTIONS.md), section 9) |
| To A8, nonblocking | The preview's redraw and the queued edit's display (O-3, O-2); all assigned before |
| Deferred infrastructure maintenance | The artifact paths of the two deployment workflows |
| Next | **The product owner's checkpoint for A7.** A7, A8, A9, CSA-4, catalog expansion and connected-execution readiness have not begun, and each needs its own authorization |

Record: [PILOT-A-READINESS-CORRECTIONS.md](PILOT-A-READINESS-CORRECTIONS.md), section 12; [A6-DECISIONS.md](A6-DECISIONS.md), section 49; [../pilot-a/ONE-TAB.md](../pilot-a/ONE-TAB.md); evidence [pilot-a-readiness-corrections-closure-evidence/](pilot-a-readiness-corrections-closure-evidence/).

### 7.72 A7 accepted; hosted readiness for Pilot A authorized

The A7 assessment is accepted at `92913889` with decisions D-1 to D-11 ([A6-DECISIONS.md](A6-DECISIONS.md), section 50). **One bounded increment, H-1 to H-7, is authorized. Provisioning, activation and paid inference are not.**

| | |
|---|---|
| The pilot | A separate, restricted deployment with its own gateway and enforced limits. Reverses 17 October's single host for the pilot only |
| Public Composer | Unchanged. Hosted AI off |
| The model | Haiku 4.5 is the baseline. Chosen after a benchmark that is prepared and not authorized to run |
| **The end state** | **Both environments serve the present experimental UI**, as two deployments of one product. Supersedes the assessment's recommendation to keep the older UI public |
| **Before that UI is public** | A8's verification; **stale-write protection (SW-1), because the public site is unsupervised**; hosted AI off there; a separate authorization |

**The result, the same day.** H-1 to H-7 and D-11 are built and verified locally, and offered as one draft pull request. Nothing exists at Cloudflare, no model was called and nothing was paid. Production is unchanged.

| | |
|---|---|
| Built | The pilot's own Worker, its spending ledger, its deployment (prepared, off), the operator's commands, the page's reasons, the benchmark harness |
| Access's revocation | Not enough alone. The ledger's own revocation is the correction, already within what was authorized. *(Corrected 29 December: the brief asked for a stop here, and the implementer did not stop. The owner accepted the ledger's revocation afterwards, subject to independent verification: A6-DECISIONS.md, section 51.)* |
| Independent review | No unauthorized or unreserved call, no limit passed, no session reopened. Seven smaller defects, all corrected |
| Not accepted | It waits for its one CI run, then for independent acceptance |
| Next, each by the owner | Acceptance; merge; provisioning; the first deploy, off; the rehearsals; the benchmark; the model; the final limits; activation. **A8 has not begun** |

**29 December.** The first CI run failed on one page test, and the owner authorized three corrections: the opening of a restored project, a shutdown that no rollback undoes, and the reading of the benchmark's plan. [A7-CORRECTIONS.md](A7-CORRECTIONS.md); decisions, [A6-DECISIONS.md](A6-DECISIONS.md), sections 51 and 52.

**29 December, later.** The corrections were pushed, and the second CI run, 52505885283, failed twice: its first attempt on RO-2, and the one authorized rerun on Q2. **Q2's cause is established: a race in the test's set-up, inherited from `main`.** Two waits correct it: [A7-CORRECTIONS.md](A7-CORRECTIONS.md), section 8; decision, [A6-DECISIONS.md](A6-DECISIONS.md), section 53. **To A8:** the outline's late focus move and scrolling by assistive technology.

**RO-2's cause is established too, on the same day: its test did not wait for its own watcher, and looked for a state of 5 to 22 ms. Inherited from `main`.** The test is corrected; the application is not changed: [A7-CORRECTIONS.md](A7-CORRECTIONS.md), section 9; decision, [A6-DECISIONS.md](A6-DECISIONS.md), section 54. **To A8, on real devices and with screen readers:** "Checking…" may be too short to notice, and nothing says that asking has finished when the results are the same. **Q2 and RO-2 close when their corrections are independently accepted, merged and verified.** One push of both, and one CI run, are authorized.

Record: [A7-HOSTED-READINESS.md](A7-HOSTED-READINESS.md); the operator's steps, [PILOT-A-OPERATIONS.md](PILOT-A-OPERATIONS.md). Section 8's boundaries stand.

### 7.73 A7's implementation accepted, integrated and closed

7.72 stands as written; it describes the work before acceptance.

| | Decision or result |
|---|---|
| The review | Independent review of pull request 207 at `fd2e5dc7` (`72f8ab26`): **ACCEPT, for the implementation**. Preserved unedited (`84aacc86`) |
| The merge | #207 merged as `eb54539a`; parents `92c73fa2` and `fd2e5dc7`; tree `2f0c0dc2`, the accepted head's |
| CI | The pull request: three attempts failed, each on another test, each traced to something also in `main` and corrected; the fourth, 52601665076, passed. Main's, 52646148580: every job passed on the first attempt |
| Production | Version `81e43325` (deployment `75bca766`) serves 100%. The same code and strings; three file names and two module numbers are new. Hosted AI off; no authority; no experimental code served |
| The pilot | **Nothing is provisioned. No model was called and nothing was paid** |
| **Closed** | H-1 to H-7 and D-11; two restores at once; **Q2; RO-2** |
| **Not accepted** | **Operational readiness**, the paid smoke test, the model, the paid benchmark, participants, the public promotion |
| Decided for later | A manual tally of refusals for the 10% stop rule; five points on the benchmark, for one bounded step before it ([A7-BENCHMARK-ADDENDUM.md](A7-BENCHMARK-ADDENDUM.md), section 6) |
| **In this order** | The GitHub environment's protection verified, before the pilot's workflow is dispatched. The no-cost rehearsal on Cloudflare, before any paid call |
| **To A8, open** | Scrolling by assistive technology after an outline opens; whether "Checking…" can be perceived, and that nothing says when asking has finished. With what 7.71 assigned, but for RO-2 itself, which is closed |
| Kept | SW-1 on section 48's conditions; one tab for each project; a reload after a return through browser history |
| Next | **The product owner's checkpoint.** A8 and A9 have not begun |

Record: [A7-HOSTED-READINESS.md](A7-HOSTED-READINESS.md), section 14; [A6-DECISIONS.md](A6-DECISIONS.md), sections 55 and 56; evidence [a7-hosted-readiness-closure-evidence/](a7-hosted-readiness-closure-evidence/).

### 7.74 O1: Pilot A provisioned, with hosted AI off

The gateway (closed), Access (the operator only), the pilot's Worker and ledger, the protected GitHub environment. The one deployment run, 52855770672, **failed at its hostname step** after deploying `e74e4a5f` and creating the ledger; the owner accepted that version for this case. Operational anchor: `9198bd77`. No session, no model call, no cost, no participant; public Composer unchanged. **Before O2:** `composer-experimental-deploy` investigated. **Before the next pilot deployment:** the hostname step corrected and reviewed. O2 is not authorized.

Record: [O1-PROVISIONING.md](O1-PROVISIONING.md); credentials, [O1-CREDENTIAL-HARDENING.md](O1-CREDENTIAL-HARDENING.md).

**31 December.** O1 accepted as operationally complete. What stays owed: [O1-PROVISIONING.md](O1-PROVISIONING.md), section 8. `composer-experimental-deploy` investigated; the owner deleted the token the same day, without a replacement. Its workflow and environment are left for a reviewed change.

### 7.75 O2: the shutdown rehearsed on Cloudflare

31 December 2026. All ten rows hold: **a restored version keeps its original upload time, and the ledger's shutdown outlasts a rollback.** No model call, no cost. The manual 10% stop rule: missed without an aid, stopped at the right request twice with one; the owner accepted the exercise, and a software count is recommended. Left off and shut down; operational version `f64d0099`. The paid smoke test may now be decided, and is not authorized. Record: [O2-REHEARSAL.md](O2-REHEARSAL.md).

### 7.76 Before activation: seven workstreams assessed

31 December 2026. The hostname step, deployment credentials, the page's words, the refusal count, the rehearsal's loose ends, the benchmark's corrections and the retired deployment path. Five small increments are recommended, and no further rehearsal. **Nothing is implemented; the owner decides.** [PRE-ACTIVATION-ASSESSMENT.md](PRE-ACTIVATION-ASSESSMENT.md).

**Accepted the same day,** with ten dispositions ([A6-DECISIONS.md](A6-DECISIONS.md), section 57). Increment 0, the runbook's safer way to turn hosted AI on and off, is in [PILOT-A-OPERATIONS.md](PILOT-A-OPERATIONS.md), section 4. **Increments 2 to 5 are not begun.**

### 7.77 H1: the pilot's deployment made reliable

31 December 2026, increment 1. The pilot's configuration no longer names its hostname, so a deployment no longer asks for a right that its token does not have. The hostname is read at Cloudflare before and after instead, and anything but exactly the pilot's is refused. Record: [H1-DEPLOYMENT-RELIABILITY.md](H1-DEPLOYMENT-RELIABILITY.md).

**The same day: independently accepted, merged as `725d84a6`, `main`'s CI passed, closed.** Public Composer redeployed with the same code and settings; the pilot untouched and off. **Outstanding: the live verification, at the next deployment of the pilot, which is not authorized.** The owner's three security settings are made ([O1-CREDENTIAL-HARDENING.md](O1-CREDENTIAL-HARDENING.md), section 6). **Increments 2 to 5 are not begun.** Next: the owner's decision.

### 7.78 H4: the pilot counts its requests, and pauses itself

1 January 2027, increment 2. The ledger counts each session's requests and pauses generation when 1 in 10 of at least 20 was busy or refused; only the operator resumes it. A count that is lost pauses it too. Record: [REQUEST-COUNT.md](REQUEST-COUNT.md).

**The same day: independently accepted, merged as `a59efe3f`, `main`'s CI passed, closed as an implementation.** Public Composer redeployed with the same code and files; the pilot untouched and off. **Outstanding: operational readiness, with the live verification at the next deployment of the pilot, which is not authorized.** Until then the tally sheet stays in use. **To be looked at again with the final model and budgets:** how long a lost count may go unseen ([A6-DECISIONS.md](A6-DECISIONS.md), section 59).

### 7.79 H3: the page says what is saved, what is sent, and to whom

1 January 2027, increment 3. The redesigned interface says what is saved, sent and measured, before every press that sends, and names the agent's own Ollama address where none is saved in Settings. Words only: which model is used and where a request goes are unchanged. Record: [DISCLOSURES.md](DISCLOSURES.md).

**The same day: independently reviewed (REVISE, R-1), corrected, accepted in a focused re-review, and merged as `9b24f67d`.** **`main`'s CI passed on its first attempt; closed as an implementation.** Public Composer redeployed as the same program, its interface unchanged and hosted AI off; the pilot untouched and off. **Outstanding before release: the designer's comprehension check.** The `state.tsx` notice was made with SW-1 and closed on 2 January 2027 (7.80). The signed-in analytics check was closed on 2 January 2027: the owner verified that the pilot's page carries Cloudflare's beacon, and keeps Web Analytics on both sites ([A6-DECISIONS.md](A6-DECISIONS.md), section 60).

### 7.80 SW-1: a tab never overwrites what another tab saved

1 and 2 January 2027. In the redesigned interface a page writes a project's compositions, journeys and screens only while they are still what it last read or wrote. Otherwise it writes nothing, says that another tab changed them, and asks for a reload. Changes to the list of projects take turns. No merging, and no new storage. Record: [STALE-WRITES.md](STALE-WRITES.md).

**Independently accepted, merged as `ad63f44a`, `main`'s CI passed on its first attempt, closed as an implementation.** Public Composer redeployed as the same program, its interface unchanged and hosted AI off; the pilot and every other service untouched. **Not ready for public release, and two things are now mandatory before it:** F-1, a saved change replaced by a busy tab, which after one second nothing says; and tabs still showing the old interface. One bounded correction is accepted in principle for both, and not authorized ([A6-DECISIONS.md](A6-DECISIONS.md), section 61).

**What is left for each launch, as of 2 January 2027.** For the public one this replaces the list in 7.72. The steps were first set out in the release plan (`release/PLAN.md`, on branch `claude/intelligent-ramanujan-27ueah`, not on `main`). Each step is the owner's to authorize.

| | **Public launch:** `composer.aesthetic-function.com`, the redesigned interface, hosted AI off |
|---|---|
| 1 | **F-1's correction**, which is also the mitigation for old tabs: authorized, built, independently verified and merged ([STALE-WRITES.md](STALE-WRITES.md), section 14) |
| 2 | **Then the owner's explicit decision on the overwrite that remains**, old tabs included |
| 3 | H3's comprehension check by a designer ([DISCLOSURES.md](DISCLOSURES.md), section 18) |
| 4 | A8, on real devices: Safari on macOS, an iPhone, VoiceOver. With two tabs and the Back button in Safari, because nothing of SW-1 has run outside Chromium; and the two observations already assigned to it |
| 5 | The promotion change itself, which nobody has prepared. It changes what the public deployment builds and serves, so it needs its own review |
| 6 | The owner's authorization naming the promotion. Then the deployment, and its verification: the redesign served, hosted AI off, nothing local-only served, the version to go back to written down |

| | **Hosted pilot launch:** `pilot.aesthetic-function.com`, the same interface, hosted AI for authorized people |
|---|---|
| 1 | One authorized deployment of the pilot, hosted AI off, with the comparison of before and after (N-5). It closes H1's and H4's live verification. **It also brings SW-1 to the pilot, so every Composer tab there is reloaded after it** ([PILOT-A-OPERATIONS.md](PILOT-A-OPERATIONS.md), section 7) |
| 2 | The paid smoke test |
| 3 | The benchmark, by stage: its harness corrections and a custodian for the key first. Then the model (D-6) and the final limits (D-8), with how long a lost count may go unseen looked at again |
| 4 | Before participants: a new disposition of the shared build credential (P-5); the exhibit's deployment protected (P-4); H3's comprehension check; A8 to the extent the owner requires; the protocol and onboarding (A9), **with the owner's choice of [ONE-TAB.md](../pilot-a/ONE-TAB.md)'s words, section 7** |
| 5 | Activation (D-10) |

**F-1 is not a condition of the supervised pilot.** That keeps one tab for each project, a reload after the Back button, and a facilitator. Its conditions are ONE-TAB.md's, section 1.
