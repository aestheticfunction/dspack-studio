# D1 revision: the accepted critique and how the plan changed

**Status.** On 4 December 2026 the product owner accepted the independent D1 product and UX critique, **APPROVE WITH REVISIONS**, with all eight major findings (M1 to M8), revised the plan as recorded here, and authorized **D1.1a only** (decisions 219 to 230). This file is the index of that revision: where each finding went, which increment carries it, and which earlier decisions it amends.

## 1. The critique, preserved

| | |
|---|---|
| Where | [critique/](critique/): [CRITIQUE.md](critique/CRITIQUE.md), [EVIDENCE.md](critique/EVIDENCE.md), the disposable [prototype](critique/prototype/index.html) and its [screens](critique/screens/) |
| Reviewed | The planning head `aff1cdb` (PR #162) against the application at `34872aa` |
| Source branch | `claude/af-composer-d1-critique-kt764z`, head `e733c332ff6893dddb98c1476dab03c8c35e7e53` (two commits: `aefffac`, `e733c33`) |
| How it was brought in | A merge commit on the planning branch (`61b7bd7`, parents `aff1cdb` and `e733c33`). The critique's files were not edited. Its findings are not rewritten anywhere in this folder; the planning documents cite them |
| Prototype | Illustrative, synthetic, not application source, imported by nothing. It is design guidance for D1.1a, not implementation source (decision 230) |

**The critique's disclosure, recorded as the owner accepted it.** The critique reports that no other model or provider was used and that no council was convened, but that early in its review the session started eight read-only reader passes, helpers of the same model within the session, to read the repository and return quotations with file and line. Seven reported; the eighth was stopped before it reported. They gathered facts and formed no part of the design position, and the reviewer re-checked directly the code claims the major findings rest on ([CRITIQUE.md](critique/CRITIQUE.md), "How this critique was made"; [EVIDENCE.md](critique/EVIDENCE.md), section 6). The owner accepted the critique with that disclosure. **No additional model calls or delegated subagents are authorized from here on** (decision 219), and none was used in this revision.

## 2. The major findings, and where they went

| # | Finding (the critique's words, shortened) | Revision made | Documents | Carried by |
|---|---|---|---|---|
| M1 | The lifecycle strip draws one line through independent states | Strip removed. One version picker, one status sentence, at most one primary action, and a contextual Publish panel. A five-stage line survives only as a one-time explanation | [DIRECTION.md](DIRECTION.md), [WIREFRAMES.md](WIREFRAMES.md) W1, W2, W6, [PUBLICATION.md](PUBLICATION.md) §4 | D1.1a (device mode), D1.1b (authority rows) |
| M2 | Nothing sends a draft to the authority | "Send for approval" added: it makes the exact version immutable and does not approve it; its confirmation, partial and conflict cases, and its acceptance criteria | PUBLICATION.md §2 to §4, WIREFRAMES.md W3, F1, [PLAN.md](PLAN.md) §3.2 | D1.1b |
| M3 | Screens show facts the authority does not supply | Removed or re-sourced: approver and time, group display names, key counts for non-publishers, pre-publication review status, "v3 and v4 are reviewed", a rules change under way, "this group's keys can't be used" | WIREFRAMES.md W2 to W5, PUBLICATION.md §3 | This revision |
| M4 | The agent view's example cannot occur; "ready" and "can complete" mislead | The five-level model (published record, offered, selected, screens in place, eligible to run), each observation with its source, time and test key. W4 corrected | PUBLICATION.md §2, §3, WIREFRAMES.md W4 | D1.1b (the version in view), D1.2 (in full) |
| M5 | Masking the member number works on the device and fails on the authority | One sample world built from the authority's own synthetic test definitions; a first run with no editing and no approval; packaged approvals labelled "Approved in the sample" | PLAN.md §3.1, [PRODUCT.md](PRODUCT.md) §4, [AUDIT.md](AUDIT.md) T1 | D1.1a |
| M6 | "Nothing has changed" is said where it is not known | Uncertain and partial states; reconciliation from an authoritative read before any deliberate retry | PUBLICATION.md §3, WIREFRAMES.md interaction states, F4 | D1.1b |
| M7 | Scope and navigation deferred until after the research that depends on them | One truthful scope label at every width, one navigation system inside the Library, the segments Compositions, Playground and Agents. Kept apart from project-scoped persistence | PLAN.md §2, §3.1, WIREFRAMES.md W1, W6 | D1.1a |
| M8 | The runner hands the page more than it should hold | Route allowlist, no forwarded agent routes, keys kept in the runner, loopback binding with Host and Origin checks, reseeding, a default test person with every role, switching in harness chrome, and a separate local-only artifact | PUBLICATION.md §6, PLAN.md §3.2 | D1.1b, if separately authorized |

## 3. The minor refinements, by increment

| # | Refinement | Where | Increment |
|---|---|---|---|
| R9 | Remove the numeric totals from the direction assessment | DIRECTION.md | Done in this revision |
| R10 | Withdrawal asks for one of the authority's five reasons; it covers every A2UI version, restoration is per A2UI version | PUBLICATION.md §3, WIREFRAMES.md F2 | D1.1b (device withdrawal keeps its existing dialog in D1.1a) |
| R11 | The approve action names its A2UI version in the button, the dialog and the success notice | WIREFRAMES.md W1, W3 | **D1.1a** for device approval; D1.1b for the authority |
| R12 | Say where the existing toolbar controls go | WIREFRAMES.md W1 | **D1.1a** |
| R13 | "Publisher" (or tenant admin), never "project administrator" | PRODUCT.md, PUBLICATION.md, WIREFRAMES.md | Done in this revision |
| R14 | Isolation markers that survive minification | PLAN.md AC2, AC35 | **D1.1a** for the new workspace strings; D1.1b for the authority client |
| R15 | Sample approvals read "Approved in the sample", never "a person approved" | PLAN.md AC17 | **D1.1a** |
| R16 | Two stale sentences say structure editing is unavailable | PLAN.md §3.1 | **D1.1a** |
| R17 | The Agents tab badges a withdrawn version "Approved" | PLAN.md §3.1 | **D1.1a** |
| R18 | 44 px targets for the toolbar, tabs and chips at 820 and 390 | PLAN.md AC31 | **D1.1a** |
| R19 | Translation table: the send, validation and publication codes; multi-cause codes that do not assert one cause | PUBLICATION.md §3 | Table written now; implemented in D1.1b |
| R20 | The folder sits beside an unrelated older `d1/` | [README.md](README.md) | Done in the planning PR |
| R21 | "Start anyway" makes the same call as "Start" | PLAN.md §3.1 | **D1.1a** |
| R22 | The private-input sentence must not tell a designer to hide the field | PUBLICATION.md §3 | **D1.1a** for the device copy about agents; D1.1b for the authority's code |
| R23 | Cite the earlier decisions on the fresh state, the sample-approval residual and the unredesigned production application | PLAN.md PD9, PD10, DIRECTION.md | Done in this revision |
| R24 | Audit corrections (N1, A2) | AUDIT.md | Done in this revision |
| R25 | METHODOLOGY.md and PLAN.md disagree on what D1.0 removes | [METHODOLOGY.md](METHODOLOGY.md) | Done in this revision |
| R26 | Cite the earlier record where the plan departs from or repeats it | Section 4 below, DIRECTION.md | Done in this revision |
| R27 | Owner-decision labels collide with S0's O1 to O14; S0's O12 is answered in effect | PLAN.md §5 (prefix **PD**), section 4 below | Done in this revision |
| R28 | Astryx (canvas) and the shared theme compiler (workspace) are two things | DIRECTION.md, PLAN.md §3.1 | Done in this revision; held by test in D1.1a |
| R29 | `check_task`'s third confirmation status, `unresolved`, belongs with "Missing a screen" | PUBLICATION.md §3 | Table written now; implemented in D1.1b |

## 4. Earlier decisions this revision amends or settles

Each is revised knowingly, with the reason. None is an S1 to S3 decision, and no authority decision changes.

| Earlier record | What it said | Now |
|---|---|---|
| Decision 91; `e2e/composer-library.spec.ts` | The Library and the Playground are two destinations of one canvas-first frame; the header's switch is exactly Library, Playground, Corpus, beside "Astryx sample" | **Amended.** One frame kept. The switch becomes Compositions, Playground, Agents; Corpus moves into reference material with its content unchanged. The end-to-end expectation is updated as an intended supersession (decision 221) |
| M1 workspace review, "label now, decide later" | The Library's scope label stays; single-bar consolidation waits for an undefined "workspace cutover" | **Settled in its smallest form.** One truthful scope label at every width; no project navigation, banners or second label inside the Library. Project-scoped persistence stays D1.3 or later (decision 221) |
| Decision 100 | A taller phone header so the switch keeps 44 px targets | **Kept.** The scope label may add one short row at 390 px |
| Decision 69 | The draft's next step sits beside the draft chip when the inspector is closed | **Kept**, and generalized: the one primary action sits beside the status sentence at every panel state |
| Decision 66 | Withdrawal through version management, never the Structure toolbar | **Kept.** Withdrawal stays a quiet action in the Publish panel, not a toolbar button |
| Decision 27 | Draft status is said separately from passing checks; the legacy production application is not redesigned | **Kept.** The status sentence states each in its own clause. The default-build cleanup (PD9) is a correction of copy and repetition, not a redesign |
| Decisions 23, 37, 39 | Canvas design system and workspace appearance are separate | **Kept and named** (R28): Astryx renders the canvas; the shared theme compiler styles the workspace |
| Decisions 26, 30 | Layout targets and one measurement reference: the top of the canvas frame | **Kept.** D1.1a is measured exactly that way (AC15) |
| Decisions 49, 52, 53 | Hotel search v1 stays immutable and unmasked; a historical approval never exempts a version | **Kept.** v1 stays byte-identical and visibly unusable by agents. The non-private Hotel search v2 is added beside it, not in its place |
| Decision 107 | The estimate drafts are approved by a person on each device | **Kept.** "Convert an estimate" stays the designer's hands-on approval exercise |
| P2b acceptance record, accepted residual | Packaged approved definitions count as approved for 0.9.1 with no person | **Extended knowingly** (decision 223): Hotel search v2 and Hotel results v3 and v4 join Hotel results v1. Every one reads "Approved in the sample"; none is described as a person's approval; none carries any weight on an authority |
| M1 workspace review, decision 1 | "Published" adopted for this capability | **Kept** (decision 222). The plan's proposal to say "share" (its O7) is withdrawn |
| R0 review; approved workspace prototype | Publish as a destination, with an Agent view, Check and Deliver | **Superseded for D1.** Publish is a panel beside the version, because the authority publishes one version at a time. The agent perspective is the Agents segment |
| PROPOSAL.md | The published object was a versioned package of several compositions | **Not adopted in D1.** Releases stay deferred; the two fourth-direction candidates in the critique (§3.5) are kept on file |
| Decision 21 | Three to five designers; no AI walkthrough is a human test; no participant contacted without the owner | **Inherited** by the revised walkthrough (PLAN.md §4) |
| S0 planning, its O12 | Whether and when to build a Composer admin panel in the experimental Library (never decided) | **Settled** (decision 227): no admin panel. D1.1b would add a designer-facing Publish panel limited to an allowlist of routes, with no group, key or role administration |
| The plan's own O1 to O12 | Labels that collide with S0's O1 to O14 | **Renamed PD1 to PD12**; the critique's O13 to O17 become PD13 to PD17; the owner's further decisions are PD18 to PD21 (PLAN.md §5) |

## 5. What this revision did not do

- No application, package, authority, registry, test, workflow or deployment file was changed by the revision. D1.1a is a separate pull request.
- No model call, subagent, reader pass, framework installation, hook or telemetry.
- No participant was contacted.
