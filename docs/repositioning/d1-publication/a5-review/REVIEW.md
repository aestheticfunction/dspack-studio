# A5: independent architecture, governance and designer-experience acceptance review

**Verdict: TARGETED REVISIONS REQUIRED.**

A5 delivers the adopted scope (P1, PG-1 to PG-5) truthfully in its ordinary, sequential use: discovery stays
authoritative, the UI reconstructs no eligibility, resolution uses the exact authorized version through the governed host,
no version is substituted, nothing is published, run, committed or sent, private values are redacted, the project's
records and the device authority are unchanged by a simulation, the reason paths lead to real recovery, and the
foundational packages, runtime, schemas, loader, authority, registry, toolchain and lock are untouched.

It is not accepted as it stands because the simulation's asynchronous lifecycle lets an **earlier result overwrite a newer
selection or authorization decision**. Under controlled delays, and transiently under natural timing, the simulation
draws one composition's surface beneath another's description, labels it with the wrong explanation and explains a press
against the wrong definition (B1); and a showing that began before a withdrawal completes after the withdrawal was
reported and draws the withdrawn version's surface beneath "Refused … Nothing is drawn from it here" (B2). Both are named
acceptance checks in the brief (section 4) and both fail. The corrections are small and local to
`agent-simulation.tsx`; no scope, contract or foundational change is needed.

Seven should-fix findings accompany them (S1 to S7): a stale evaluation that replaces the newer refusal's reason with a
wrong one, a busy state that never ends when a showing fails, the over-claiming consequential wording "commits
something: asks for confirmation", an untrue private-value recovery sentence, a vacuous authority assertion in the A5
browser spec, the R9 description gap's visibility to the designer, and a fixed 60 ms arrival-focus timer that makes the
candidate's own J6 intermittent (it failed once in the reviewer's full experimental run). None of them needs a new
capability.

The reviewer implemented no correction. The candidate is unmodified.

---

## 1. Identities

Verified at the start (`identity/identities-first-check.txt`, 12:44:59Z) and again before the verdict
(`identity/identities-second-check.txt`, 14:34:07Z): unchanged. No newer CI run exists for the head; PR #191 was last
updated at 08:47:15Z.

| | Expected | Observed |
|---|---|---|
| Draft PR | #191 | #191, open, draft, not merged, mergeable_state clean |
| Candidate | 69b5c18 | `69b5c1885c88b0f4abb3588cd827c07508cb78b6` (PR head) |
| Implementation branch | claude/zealous-newton-5ctvpm | PR head_ref `claude/zealous-newton-5ctvpm`, at 69b5c18 |
| Implementation commit | 75f9c3d | `75f9c3d9d9ea57d341aa054e40c9c2a12796b38f` "feat(a5): …"; 75f9c3d..69b5c18 changes `docs/` only |
| Expected main | caae8dee134c3c8217b68485177b2aeeeb6dcba2 | `origin/main` and PR base; merge-base of the candidate |
| Exact-head CI | 49239619966 | pull_request, attempt 1, success, head 69b5c18 |
| Emitter | 0.10.0 | `dspack-emit` ^0.10.0, installed 0.10.0 |
| Generator | 0.7.1 | `dspack-gen` ^0.7.1, installed 0.7.1 |

The pre-existing legacy aliases (`dspack-gen` 0.6.0, `dspack-emit` 0.7.0) are unchanged from main. `pnpm-lock.yaml`
and `packages/` have no diff from main. Work was done in an isolated detached worktree of the candidate; the
implementation branch was only fetched, never checked out or written.

## 2. Governing records and skills consulted

Read: `functional/A5.md`, `functional/PROJECT-AGENTS.md`, `functional/ROADMAP.md` (authoritative), `functional/A4.md`
sections 12, 21 and 22, the A3 conversion and A4 data-authoring acceptance records, V6d's Agents and discovery records,
and the final A4 independent review (`a4-sf1-review/REVIEW.md`).

Skills, as text only (`identity/skill-revisions.txt`): gstack 49d578f (1.111.3.0; the implementer read 48c50b7,
1.111.2.0), pstack 0a7e681 and tstack b4260d8 (both as the implementer). Read: gstack `review/gate-integrity.md`,
`review/references/blocker-gate.md`, `review/checklist.md`, `review/design-checklist.md`, `qa-only`, `design-review`;
pstack boundary discipline, experience first, attack the premise, test behaviour not implementation, prove it works,
blast radius, separate before serializing shared state; tstack full-stop. **No script or binary from them was executed**
(blocker-gate.md's `gstack-review-precision` helper was not run; its four evidence gates were applied by hand), and no
model was called through them.

## 3. A4 closure carry-forward and preserved reviews

`identity/a4-closure-carry-forward.txt`, `identity/preserved-reviews-check.txt`.

- The four A4 closure commits on main's side of the candidate (4c40bdd, 5788a37, 314d15a, 519bb1f) are patch-identical to
  3d94f00, 10e508c, 399d9da and 3d76ff1; trees equal (`ba8c902e…`); nothing outside `docs/`.
- `a4-sf1-review` tree `74f35c59…` at e62cd19 and in the candidate; `a4-sf1-review/REVIEW.md` sha256
  `22e0da271b2bcff9e3bae96c2875bb8a53a222a87079b649972d38943a6230af`, as committed.
- Checksums: a3-review 32/32, a3-corrections-review 16/16, a4-review 44/44, a4-corrections-review 66/66,
  a4-sf1-review 47/47, all OK; no untracked or ignored file in them.

## 4. Scope and boundary

`scope/scope-check.txt`. Eleven non-documentation paths change: `agent-simulation.tsx` (new), `project-agents.ts`
(new), `project-agents.test.ts` (new), `discovery.ts` (adds `stage` and `rule` to a refused resolution, informational),
`discovery-panel.tsx`, `library.tsx`, `shell/app-bar.tsx` (the place link dispatches `ab:place`),
`scripts/check-default-artifact.mjs` (seven markers), `e2e/composer-a5-agents.spec.ts`, `e2e/composer-d13a.spec.ts`
(comment only), `playwright.composer-experimental.config.ts` (spec lists). Nothing under `packages/`,
`apps/authority`, `apps/composer/lib`, `app/`, `apps/web`, the lockfile, any `package.json`, `.github`, wrangler, the
serve script, protocol checks or earlier review folders.

| Requirement | Finding | How established |
|---|---|---|
| Discovery remains authoritative | Yes. Agents and step 1/2 render `discover()`'s eligible and excluded lists; the simulation's `found`/`standing` come from `discover`/`authorizeReference` | Code (`discovery-panel.tsx`, `agent-simulation.tsx:104-118`); F2, F3, S5 |
| Eligibility not reconstructed by the UI | Yes. No eligibility predicate in A5 code; the six facts read the same `agentEligibility` result and the Library's existing standing | Code; `library.tsx:2937-2975` |
| Exact authorized version | Yes in sequence: `resolve` re-authorizes the exact reference (id, version, definition hash) at the moment of the call | Code `discovery.ts:117-136`; unit `a5r-reference-probe` (unknown, altered) |
| Through the governed host | Yes: `createHost` → `approve` → `show` per resolution | Code `discovery.ts:123-126` |
| No silent substitution | Yes: refusal says "No other version is used in its place"; no fallback anywhere. **But** B2: a showing that completes after a withdrawal draws the withdrawn (same) version | S2 |
| No invented approval/publication/task/tool/confirmation/execution | Behaviour: none invoked (no `host.act`, tool, task, commitment; P1 storage and request dumps). Wording: S3 ("asks for confirmation") over-claims | Code grep; P1 |
| A3/A4 guidance not an eligibility criterion | Yes: nothing reads remaining-authoring guidance; an unused required data field is not a reason (approved and eligible in S3 probe) | Code; S3-S6-S8 log |
| No foundational change | Yes | `scope/scope-check.txt` |

**P1 and PG-1 to PG-5** (PROJECT-AGENTS section 5): PG-1 delivered (Agents for a project, experimental, device-local);
PG-2 delivered (no project Playground, none shown; "More" replaced by the visible button); PG-3 delivered (the designer
chooses; the panel says so; whole eligible list, unranked: `discover` iterates library order, no ranking); PG-4
delivered (only the composition's own examples and declared fields; an example expected to be refused is offered and
labelled); PG-5 delivered (nothing publishes from a project; "Published: No"). P1's acceptance criteria 3-12 hold in
sequential use; criterion 5 ("refuses a version that stops being eligible while the panel is open") is violated by B2's
race.

## 5. Asynchronous correctness (priority)

Probes: `probes/a5r-async.spec.ts` with the gate in `probes/a5r-common.ts`. The scenario names here (C0, S1-S9) are the
probes' test and log names; they are not the findings of section 12 (B1-B2, S1-S7), which are always named with their
class where both could be meant. The gate wraps `crypto.subtle.digest` and
observes the authority store's reads **in the page only**; holding a digest only delays the app's own promise, the way a
slow device or long composition orders the same work. Nothing is answered, skipped or changed by the probe. Logs in
`results/async/`, pictures in `screenshots/`.

| # | Scenario | Result (0.9.1 and 1.0) | Class |
|---|---|---|---|
| C0 | Calibration | Idle: 0 reads. Four window resizes: **24 authority read-write transactions, 216 digests** (evaluate re-runs on every parent render: `context` is a new function each render, `library.tsx:3557`). One Show it: 1 read, 12 digests, ordered shaOf → read → eligibility → approve → show | Observation (O1) |
| S1 | Choose A, Show it held, choose B, release A | **Fails.** Chosen B, description "Open slots", surface A's sign-up; stale note "This shows the data from before your change"; technical details B's reference with A's state and 7 components; live region "Shown: Sign up v1" after "Shown: Open slots v1"; pressing A's "Create account" explained against B's definition | **B1** (controlled delay) |
| S1n | Natural timing, mouse, 6× CPU, 10 rounds | 0 settled, 0 transient wrong surfaces | Not reproduced this way |
| S1k | Natural timing, keyboard arrows through the two radios, 6 rounds per setting | 1× CPU: 0. **4× CPU, 30 ms between keys: 12 transient wrong surfaces; 6× CPU, 60 ms: 9**, each with the stale note shown; 0 settled wrong (the newer auto-show corrected them). Final state after arrowing: chosen composition with no surface (the D4 one-time show consumed) | **B1** reachable naturally (transient) |
| S2 | Show it held after its authorization; withdraw in another tab; release | **Fails.** The refusal is shown ("Its approval is withdrawn… Nothing is drawn from it here"), step 3 says "Nothing to fill: it is not usable now", then the earlier showing completes: **the withdrawn version's surface is drawn**, announced "Shown: Sign up v1, drawn by the governed host.", and a press is explained ("would send submit … Nothing was sent") | **B2** (controlled delay; natural window: milliseconds) |
| S3 | Data changed while a showing is pending | Correct: completes with the earlier data and is marked stale; Show it again clears it | Pass |
| S4 | A re-render's evaluation reads the authority before a withdrawal, completes after the withdrawal's evaluation | Standing stays refused (eligibility consults the live context maps), but the **accurate reason "Its approval is withdrawn on this device" is replaced by "It was withdrawn and restored since this tab checked it. Run its checks here."**, whose instruction does not help. Swept over five hold points (4, 8, 12, 16, 20 digests after the reads) at 0.9.1 and run at 0 at 1.0: same | **S1 (should-fix)** |
| S5 | Withdraw/restore four times while open; then the recovery path | Withdrawn: refused with the right reason. Restored elsewhere: stays refused, "It was withdrawn and restored since this tab checked it. Run its checks here." (by design: this tab must re-check). Recovery: Back → card "Open its Checks (v1)" → Checks → run checks → eligible → drawn. 66 authority reads in three cycles | Pass (inherited display note, I3) |
| S6 | Leave while a showing is pending | No error; Agents shown; focus returns to the card's "Try it" | Pass |
| S7 | Switch A2UI version during a pending operation | No version control while simulating; the switch is on Agents' toolbar, and the workspace remounts by key (`library.tsx:281`), dropping the simulation (D7) | Not reachable as a race |
| S8 | Return to a previously chosen composition | Description, made-from note, machine-readable reference and surface all A's; edited data reset to the example ("Nothing you change is kept" says so) | Pass |
| S9 | The authority read fails during Show it | **"Showing…" with aria-disabled stays for good** after the store is readable again; a forced press does nothing; an unhandled rejection reaches the page; `choose()` does not reset `busy` (code); leaving and re-entering recovers | **S2 (should-fix)**; trigger artificial (a throwing IndexedDB transaction, as a closing or evicted connection gives) |

Reachable versus artificial: B1 is reachable with ordinary keyboard use on a slowed device (transient, self-correcting
in these runs; a settled wrong state needs the older showing to finish last, which S1 forces). B2's window is the few
milliseconds between the authority read and `show` finishing; it needs a withdrawal from another tab inside that
window, so it is rare naturally, but nothing in the code prevents it and its consequence is exactly what the brief names
("a withdrawn reference cannot become visible again because an earlier request completes"). S9's trigger is
environmental. Not every hold point is meaningful: S2's first attempt held inside eligibility and correctly produced a
refusal; S4's first attempt held before the read (both recorded, section 13).

## 6. Agent-facing contract completeness (R9)

Probe: `probes/a5r-contract-probe.test.ts` (unit; a rich Astryx definition, approved through the real path), output
`results/r9-contract-probe.txt`; source `composer-core/src/discovery/index.ts:28-36` (`declarationsOf`: "names and kinds,
never values"). Discovery was not extended.

| Information | Designer's definition | Machine-readable description (agent receives) | Simulation words (step 1) | Simulation data form (step 3) | Governed host enforces |
|---|---|---|---|---|---|
| Scalar type | yes | yes (`string`, `integer`, `boolean`, `array`, `enum`, `object`) | yes ("Text", "Number", …) | yes | yes |
| Required / optional | yes | yes | yes ("always supplied" / optional) | yes | yes |
| Description text | yes | yes | yes | label only | n/a |
| String length, number range | yes (1..80, 0..99) | **no** | **no** | yes (`maxlength`, `min`/`max`) | yes ("longer than 80", "above 99") |
| Enum choices | yes | **no** (type only; code) | **no** ("One of a set of choices") | yes (a select) | yes |
| List limit `maxItems` | yes (3) | **no** | **no** | yes (Add disabled when full) | yes ("more than 3 items") |
| List item field names, types, requiredness, constraints | yes (`time` string 1..20 required; `seats` integer 1..9) | **no** (only "slots: array") | **no** ("List of items") | yes (per-item fields) | yes ("$.slots.0.time: required", "below 1", "'room' is not declared", "expected an object") |
| Nested objects | yes | type `object` only | "Group of values" | yes or JSON | yes |
| Parameters and defaults | yes (`title`, default "Notice") | **merged into `data`, no default** | listed under "Data an agent supplies" | **not offered** | supplying it as data is **refused** ("'title' is not declared data"); omitted, the default is drawn (D8) |
| Inputs | yes | name, kind, required, private | yes | n/a (typed on the surface) | n/a |
| Input constraints (e.g. maxLength) | yes | **no** | no | n/a | at render |
| Action payload | yes (keys and value sources) | payload **key names** (`sends`), `carriesInputs`, `consequential`, `intendedNext`; no payload types | yes | n/a | n/a |
| Examples | yes | only when asked (local evaluation); they reveal item shape implicitly | not shown in step 1 | loaded | n/a |

Does the simulation distinguish what an agent receives from what the editor knows? **Partly.** Step 1 shows only
what the agent receives (words and the machine-readable disclosure), which is correct. Step 3's form is drawn from the
full definition, with every constraint and the list's item fields, and nothing tells the designer that an agent would not
be told those (should-fix S6). The parameter case misleads in the other direction: step 1 says an agent supplies `title`,
and supplying it is refused (latent in projects, which promotion and conversion give no parameters; real for the
Sample's Hotel search v1 and any external consumer).

Classification:

1. **A5's deterministic, designer-operated simulation: should-fix (S6), not blocking.** The designer fills the form, the
   host enforces every constraint, and refusals are said in the data checks' words; nothing an agent "infers" is
   simulated. The gap is honesty about what the agent sees, not correctness of what is drawn.
2. **P4 (model-driven selection and data generation): prerequisite.** A model given only the current description cannot
   know a list's item fields, limits, lengths, ranges or enum choices, and would be told to supply a parameter that is
   refused. It would have to guess or lean on examples, which are a local-evaluation affordance, not a contract.
3. **Future external agent consumption: prerequisite**, with references that are content-addressed but not
   project-scoped (section 8).

**Recommendation:** a complete agent-facing data description (item fields, constraints, limits, enum choices, and
parameters described as parameters with defaults, or excluded) must precede P4 and any external consumption. It is a
contract change in composer-core's discovery and the authority's description, decided separately; it is not an A5
correction.

## 7. Consequential actions and privacy

**Wording** (every statement; `agent-simulation.tsx`, `project-agents.ts`):

| Where | Words | Assessment |
|---|---|---|
| Step 1, "What it can send" (`agent-simulation.tsx:318`) | " · commits something: asks for confirmation" | **Over-claims (S3).** It mirrors the editor's inherited label "Asks for confirmation (consequential)" (`element-inspector.tsx:578`), but in the description of what an agent receives it reads as a fact about this composition: that the action commits and that a confirmation is asked. The agent receives only `consequential: true`. In a project there is no task and no reviewed confirmation; a one-state composition (A5's own J2) asks nothing before the press. It contradicts the press note below it |
| Press note (`project-agents.ts:24, 26`) | "An agent can't commit this from a composition alone. A task decides it, after a confirmation step." + "This project has no task, so nothing here can commit it." | Accurate; PROJECT-AGENTS 3.3's sentence plus the project's truth |
| Nothing sent (`project-agents.ts:28`) | "Nothing was sent, and nothing ran." | Accurate (P1: no request, storage byte-identical) |
| Distinctions row "Run by an agent" | "Never here: trying it shows what would be sent, and nothing runs" | Accurate |
| Banner | "Agent simulation · on this device · nothing is sent." | Accurate |

No wording says a composition is a task, that a confirmation contract exists, or that a press executes anything, apart
from S3. No simulation code calls `host.act`, a tool, a task, a planner or a commitment (grep of the A5 files;
`ProtocolCanvas` receives `onAction`, which only describes).

**Privacy** (`probes/a5r-functional.spec.ts` P1, both A2UI versions; `results/functional/fn-P1-*.log`): the email
input made private through its inspector is masked (`type=password`); the machine-readable description says
`"private": true` and holds no value. After typing a private value and a name and pressing the action:

- The note says "email input (private, not shown)"; the recordable form shows `"emailInput":"[sensitive]"`; the typed
  name appears (a non-private value the designer typed, said locally).
- The private value is in **no** page text, current live-region text, technical detail, storage
  (localStorage, sessionStorage, every IndexedDB store), request or console line. It is in the markup only as the masked
  input's own `value` attribute: the designer's local typing, never disclosed to an agent, a record or a request.
- No request at all was made during the simulation; storage was byte-identical before and after; no commitment, session
  or task key appeared.

**Private-value recovery sentence (S4).** For a version that asks for an unmasked private value, the Agents card says
"Nothing in this project changes this: agents are never offered a screen that asks for a private value"
(`project-agents.ts:83`). The same build offers simulated agents a masked private field (J7, P1 here), and the project's
own eligibility box says "Simulated agents on this device may use it here; an authority never offers agents a screen
that asks for one" (`library.tsx:2933`). R22's rule (never teach masking as the way to agents) is respected by saying
nothing about masking; it does not require an untrue sentence.

## 8. Functional and governance probes

`probes/a5r-functional.spec.ts`, `probes/a5r-reference-probe.test.ts`, the async spec, and the candidate's J1-J7 run
independently (section 10). Both A2UI versions unless noted.

| Probe | Observed |
|---|---|
| Astryx and shadcn/ui | Astryx in every reviewer probe; shadcn/ui through J2 (independent run; stubbed model as the spec does) |
| Empty project (F1) | Agents reachable from the Compositions gallery ("Agents on this device"); empty text "This project has no compositions yet…"; axe clean; Back returns to Compositions |
| Several compositions (S-probes, J7) | Both listed, unranked; the designer chooses |
| Draft (F2) | Card "Only an approved version can be used by agents; this is a draft." + "In Checks: run its checks, then approve it." → "Open its Checks (v1)" lands on Checks with the eligibility box; approving makes it eligible; Try it draws |
| Withdrawn, restored, stale (S5) | Reasons and paths as above; recovery by running checks in this tab |
| Wrong-protocol approval (F3) | "A person has not approved it for A2UI 1.0. Passing checks at 1.0 does not approve it." → "In Checks: approve it for this A2UI version." → "Approve for A2UI 1.0…" → eligible; and the reverse at 1.0 → 0.9.1 |
| Altered and cross-project references (unit) | Unknown in another project ("there is no open-slots v1 here; no other version is used in its place"); a different definition with the same id and version: "altered"; the same definition as a draft: "altered" (the hash includes status; wording slightly loose); **a byte-identical definition approved in another project resolves there** under that project's own approval: content-addressed, not project-scoped (deferred D3) |
| Multiple eligible versions | Discovery iterates library order; no rank, score or recommendation in code or UI |
| Unused data field | A required field nothing shows: checks pass, approved, eligible, and described as "always supplied" (S3 probe) |
| Valid/invalid scalars, empty/populated lists, optional conditional, schema-valid but expander-refused, examples expected to be refused | Unit R9 probe (host refusals and data-check words agree) and J1/J3 (independent run) |
| State selection and parameter defaults | Code and R9 probe: `resolve` takes data and state; parameters take declared defaults (D8) |
| Consequential action | J2 (independent run). The reviewer's attempt to mark the sign-up's Create account consequential left the control unchecked with no message (I4, inherited editor) |
| Private inputs | P1 (section 7) |
| Approved version never edited in place | On an approved version the editor offers no Add data field; the approved-versions record is unchanged after Agents, a simulation and the return (F2) |
| Records and authority before/after a complete simulation | P1: every storage area byte-identical; F2: no project record changed |
| D7 | No A2UI control while simulating; switching on Agents stays on Agents and closes the simulation; reload on Agents returns to Compositions |

**The six facts in the Approval section** (`library.tsx:2937-2975`) against the records: *Checks* "Pass under the current
rules: evidence, not an approval" (A4/V-series: checks are evidence); *Approved on this device* "Yes, for A2UI x: a
person's decision in this browser" / "Withdrawn" / "No: it is a draft" (device-local approval, per A2UI version;
PROJECT-AGENTS 3.4); *Simulated agents here* from `agentEligibility`; *Suits every agent task* "Not established"
(PROJECT-AGENTS 3.3 step 4); *Published* "No … no agent outside this page can find it" (PG-5); *Run by an agent* "Never
here" (3.4's actual execution). They match the records. One inherited inconsistency: after a restoration in another tab,
"Approved on this device: Withdrawn" (from the loaded library's withdrawn marker, the same source as the pre-A5 version
status) sits beside the reason "It was withdrawn and restored since this tab checked it" (I3).

## 9. Designer experience

`probes/a5r-dx.spec.ts` (Agents and simulation at 1440, 1024, 820, 390 and 360 px, Neutral dark and light; every Tab
stop against the sticky bar; axe WCAG 2.2 AA tags, including the refusal state), F1-F3, and the pictures in
`screenshots/`. Chromium only.

**D1-D8:**

| | Decision | Assessment |
|---|---|---|
| D1 | Agents is a view of Compositions, not a bar place | Acceptable direction; discoverability is adequate from the Compositions gallery ("Agents on this device") and the eligibility box's "See it in Agents", but **nothing in Build points to it** (F1: no Agents entry on Build) (O3) |
| D2 | Visible "Try it as an agent would" | Holds; primary button on each eligible card |
| D3 | Whole eligible list, unranked | Holds |
| D4 | Shown once on opening; a changed surface marked as earlier data | Holds in sequence (S3). **Violated by B1** (the stale label on another composition's surface). On opening, the surface starts at 1281 px at 1440×900 and ~1540-1600 px on phones: the result is not in view without scrolling (O2) |
| D5 | Revision changes re-authorize; refusal clears the surface | Holds in sequence (S5). **Violated by B2**; S1's wrong reason |
| D6 | Every example offered, refused ones labelled | Holds (J3, unit) |
| D7 | Reload on Agents returns to Compositions; a switch stays on Agents and closes the simulation | Holds (F3) |
| D8 | Parameters take declared defaults | Holds for resolution; the description invites supplying a parameter that is refused (R9) |

**The ten designer questions** (ordinary controls from a kept Build screen, F2/F3/S5): (1) find Agents: from
Compositions, yes; from Build, no pointer (O3). (2) understand unavailability: yes, each reason in words. (3) address it:
yes, each path leads to the right tab (Checks) and the right primary action; focus lands on the page body after the
path link (O4). (4) recognise eligibility: yes ("Could use now", the eligibility box, "See it in Agents"); arriving on Agents, focus
goes to its heading after a fixed 60 ms, whatever was focused meanwhile (S7). (5) enter: yes, focus on the heading. (6) understand what an agent receives: yes for names, kinds, requiredness; not told the
form knows more (S6). (7) choose: yes, with the race B1. (8) supply data: yes, with the data checks' words before
showing. (9) understand rendering and refusals: yes in sequence; B2 contradicts. (10) return without losing work: yes;
Back to Agents restores focus to the card's Try button; Back to compositions returns to the composition; nothing typed
in the simulation is kept, which the step says.

Layout and access: no horizontal overflow at any width or scheme; axe clean on Agents and the simulation at every width
and both schemes, and on the refusal state at 1440 px; no simulation Tab stop under the sticky bar at 1440, 390 or 360; targets that
axe accepts, several under 44 px (the "Open its Checks" link is 20 px tall at desktop) (O5). The simulation's refusal
offers no link to where it is addressed; it sends the designer back to Agents (O6).

**O6 and A8 obligations retained, untouched:** N1 (guidance before Apply not announced) and I4-A4 (the sticky approval
bar over keyboard focus at 360 and 390 px in the Approval section) remain open under O6 and A8; this review did not
re-measure the Approval section's sticky bar. **No Safari, iOS or VoiceOver validation was performed.**

## 10. Test integrity and regression

| Run | Result | Evidence |
|---|---|---|
| Frozen install | exit 0, lockfile unchanged | `scope/install.txt` |
| Builds: contracts, default, experimental, local | all exit 0 | `scope/build-*.txt` |
| Default artifact | "check-default-artifact: 30 files clean of 119 markers" | `scope/artifact-isolation.txt` |
| Seven A5 markers | each: default 0, experimental 1, local 1 | same |
| Local-only isolation | "out-local carries all 4 runner markers; out-experimental carries none" | same |
| All unit suites (`pnpm -r test`) | all pass; composer 1,487 in 93 files = the candidate's 1,481 in 91 + the reviewer's two probe files (6 tests); composer-core 1,104 in 54 | `results/runs/unit-all.txt` |
| Typecheck (`pnpm -r typecheck`) | exit 0 | `results/runs/typecheck.txt` |
| Experimental suite, both A2UI versions (includes A5 J1-J7 at both, A3, A4, V6d, discovery, withdrawal, authority, library, playground, tasks, p2b, d13a, V5 budget) | **896 passed, 1 failed, 5 skipped (26.7 min)**. The failure: A5 J6 at 1.0, line 684 (focus not on Try after Back). Every A3, A4, V6d, discovery, withdrawal, authority and Sample test passed | `results/runs/experimental-suite.txt`, `experimental-suite-J6-1.0-error-context.md`; wrapper `probes/playwright.a5r-exp.config.ts` names this container's Chromium; nothing else differs |
| J6 alone, `--repeat-each 5`, both versions | 9 passed, **1 failed** (0.9.1, line 681: Enter on the focused Try opened nothing) | `results/runs/j6-repeat-5.txt` |
| Focus probes (reviewer) | Agents' arrival timer moves focus from Try to the Agents heading 17-19 ms after the test focused Try (1x CPU, 2 of 2); J6's own sequence replayed 30 times at 1x, 4x, 8x CPU: 0 failures (the round trip ends about 100 ms after arrival, so the timer finds no heading) | `probes/a5r-focus.spec.ts`, `results/focus/`; S7 |
| Failing first, unit (reproduced) | 13 failed, 6 passed of 19: 12 stub failures (11 as recorded plus `purposeBeyond`, added later) and **1 real behavioural failure** (`resolve()` gave no `stage`, R6) against baseline `discovery.ts`; the 6 passes are project discovery and valid resolution | `results/runs/failing-first-unit-reproduced.txt`; reviewer's stub `probes/project-agents.stub.ts` |
| Failing first, browser (reproduced) | The candidate's A5 spec (byte-identical) against main's experimental artifact, built by the reviewer at caae8de: **12 failed, 2 passed**. Every failure is the **missing control** `project-agents-open-panel` (15 s action timeout); J5 (the Sample's Agents) passes at both versions. As reported (10 failed, 2 passed for J1-J6), plus J7 at both versions, which the implementer did not run against main. These failures prove the spec cannot pass on main, not that each later assertion fails first | `results/runs/failing-first-browser-reproduced.txt`, `baseline-build.txt`; `probes/playwright.a5r-baseline.config.ts` |

**The three disclosed unit-test corrections** do not weaken anything: (1) the undeclared-field test asserts one element
of the issue list equals the data checks' first line (`toContain` on an array is exact element equality); (2) the
expander's words are asserted from the real host refusal (`project-agents.test.ts:414-419`), stronger than a synthetic
reason, and a non-missing-value expander reason is asserted not to be said as one (`:283`); (3) the stage test asserts
schema validity through `validateInstanceInput` directly (`:413`), the canonical check. **The four browser-harness
amendments** wait for real signals (the "Now showing A2UI" announcement; the gallery or editor), choose the theme
through Settings and assert the computed colour scheme (stronger), and picture each step; none removes an assertion.

**One vacuous assertion (S5):** J1's `authorityOf` (`e2e/composer-a5-agents.spec.ts:76-95`) keeps only IndexedDB
databases whose *name* contains "authority". The project's database is
`composer.experimental.workspace.project.<id>` (its *store* is named `authority`), so the helper returns `{}` before and
after and `expect(await authorityOf(page)).toBe(before.authority)` (`:410`) compares `"{}"` with `"{}"`. The property it
was meant to prove holds (P1's full dump is byte-identical), but the test does not prove it.

No async lifecycle test exists in the candidate (the unit tests are function-level; J1-J7 are sequential); none of B1,
B2, S1 or S2 is covered.

### 10.1 Exact-head CI (run 49239619966, 69b5c18)

`ci/` (the test job in `ci/test-job-151482700990-extract.txt`). Jobs: `protocol-p0` success, `test` success (07:57-08:45Z), `production-hosted-ai-off` **skipped** (not passed;
its log is unavailable, "BlobNotFound").

- **protocol-p0**: "A2UI P0 conformance at upstream 36725eee042d"; spec-runner conformance pass 66, **fail 33**,
  diagnostic pass 14, **fail 32**; python-a2ui-core pass 35, **fail 17**, n/a 8; web-core pass 59; dart-a2ui-lint pass 4
  (+2 diagnostic); mcp-transport pass 48; catalog-schema pass 2, n/a 2; then "**baseline unchanged**". The fail rows are
  the known upstream rows recorded in the baselines, not passing tests. S3 interop: s3-mcp 146 pass (1 n/a), s3-a2ui 166,
  s3-agui 128.
- **test**: unit suites as above (composer 1,481/91, composer-core 1,104/54, authority 421 + 3 skipped); independent
  agent "190/190 checks"; Playwright: 109 passed (4 skipped), 120, 90, **897 passed, 5 skipped (27.3 min)** (the
  experimental suite), 59 (local), 10 (agent-experimental).
- **Performance watch (V5 budget)**: counts equal to the recorded ones (12 steps: strip 6/531, overview 12/831; 20
  steps: strip 6/598, overview 20/1368); medians strip 66.4/71.7 ms, Overview 382.1/626.7 ms; ratios strip **1.08**
  (limit 1.35), Overview **1.64** (limit 2.1). Limits unchanged in the candidate; not recalibrated here.
- Cloudflare Workers Builds: success (a check run; not inspected further).

## 11. Roadmap boundary

Nothing excluded entered A5: no P4, P3, native shadcn/ui typed input, shadcn/ui table-text binding, C5c, own-project
Playground or connected Publish, live agent execution, catalog expansion, A6. None of the required revisions needs any of
them.

**Prerequisites discovered for P4 or Pilot A (separate from A5's acceptance):**

- P4: a complete agent-facing data description (section 6), and the lifecycle discipline B1/B2 require, since a model's
  choices would arrive asynchronously too.
- External consumption (Pilot A and later): the description above; references bound to their project or authority (a
  byte-identical definition approved in another project resolves there).
- Pilot A readiness: O6/A8 (N1, I4-A4, Safari, iOS, VoiceOver) as already recorded.

## 12. Findings

### Blocking (targeted revisions required)

**B1. A showing or an evaluation that completes after the designer chose another composition is applied to the new
choice.**
- *Reproduction:* `probes/a5r-async.spec.ts` S1 (deterministic: hold A's Show it, choose B, release) and S1k (natural:
  arrow keys through the radios at 4× CPU, 30 ms apart: 12 transient wrong surfaces in 6 rounds).
- *Location:* `apps/composer/experimental/workspace/agent-simulation.tsx:133-147` (`showIt` sets `shown` with no check
  that `chosen` is still the reference it resolved), `:149-155` (auto-show), `:104-118` (`evaluate` sets `found` and
  `standing` with no check), `:205` (`stale` compares a key that cannot tell another composition from changed data),
  `:166-177` (`onAction` explains against the current `definition`, not the drawn one), `:502-520` (technical details read
  `chosen` beside `shown`'s state and components).
- *Impact:* a surface, its stale label, its technical reference and an action explanation that belong to different
  compositions; the announcement says the old composition was shown. Breaks D4 and PROJECT-AGENTS criterion 8 under
  timing a keyboard user on a slow device produces.
- *Evidence:* `results/async/async-S1-*.log`, `async-S1k-0.9.1.log`; `screenshots/async-S1-*`.
- *Smallest correction:* give each `showIt` and `evaluate` call a request number (a ref), and apply a result only if it is
  still the latest and its reference equals the current `chosen`; store the reference in `shown` and compute `stale` and
  the technical reference from `shown`'s own reference; build `wouldSend` from the drawn surface's definition. A unit or
  browser test with a controlled delay (as S1) should fail first.

**B2. A showing that completes after a newer refusal draws the refused (withdrawn) version.**
- *Reproduction:* S2: Show it, hold after its authorization, withdraw in another tab (the simulation refuses), release.
- *Location:* `agent-simulation.tsx:139-145` (the result is applied whatever `standing` became meanwhile) and `:439-453`
  (the surface renders whenever `shown.resolution.ok`, regardless of `standing`); `discovery.ts:118-126` (authorization is
  read once, before `createHost`/`approve`/`show`, by design of a single call).
- *Impact:* beneath "Refused … Nothing is drawn from it here" and step 3's "Nothing to fill: it is not usable now", the
  withdrawn version's surface is drawn and announced as shown by the governed host, and a press is explained. Exactly the
  brief's "a withdrawn reference cannot become visible again because an earlier request completes"; PROJECT-AGENTS
  criterion 5.
- *Evidence:* `results/async/async-S2-*.log`; `screenshots/async-S2-2-after-earlier-showing-*.png`,
  `async-S2-3-press-on-withdrawn-*.png`.
- *Smallest correction:* in the simulation, discard a showing whose request is no longer the latest or that completes
  while `standing` is refused, and render the surface only when `standing?.ok` and `shown`'s reference equals `chosen`
  (the same request token as B1). Optionally, re-read the authorization generation after `show` in `resolve` and refuse
  if it moved; that is a discovery-module change and not required for A5.

### Should-fix

**S1. A stale evaluation replaces the newer refusal's reason with a wrong one.** S4 (five hold points, both versions):
"Its approval is withdrawn on this device" becomes "It was withdrawn and restored since this tab checked it. Run its
checks here." while it is withdrawn. Location `agent-simulation.tsx:104-118`. Correction: B1's latest-request guard on
`evaluate`.

**S2. A failed showing leaves "Showing…" for good.** S9: a rejected `resolve` (the authority store cannot be read)
leaves `busy` true with `aria-disabled`, raises an unhandled rejection, and is not reset by choosing another
composition (`choose()` leaves `busy` as it is); leaving and re-entering recovers. `evaluate` has no catch either. Location `agent-simulation.tsx:133-147`, `:104-118`. Correction:
`try/finally` for `busy`, and say the failure in the refusal area ("Not shown: this device's approvals could not be
read").

**S3. "commits something: asks for confirmation" over-claims.** `agent-simulation.tsx:318`. In the description of what
an agent receives, it states that the action commits and that a confirmation is asked; neither is established for a
project composition, and the press note beneath it says the opposite. Correction: e.g. " · consequential: an agent can't
commit it from a composition alone" (PROJECT-AGENTS 3.3's own terms).

**S4. The private-value recovery sentence is untrue in this build.** `project-agents.ts:83`: "agents are never offered
a screen that asks for a private value" while simulated agents here are offered a masked one (J7, P1) and the eligibility
box says so (`library.tsx:2933`). Correction: e.g. "Nothing in this project makes it available to an authority's agents:
an authority never offers a screen that asks for a private value." (no masking advice, per R22).

**S5. J1's authority assertion is vacuous.** `e2e/composer-a5-agents.spec.ts:76-95, 410`. Correction: select databases
holding a store named `authority` (or the project's database by name) and assert the dump is non-empty before comparing.

**S6. The designer is not told the form knows more than an agent is told.** Step 3's form shows item fields, limits and
ranges an agent does not receive (section 6), and step 1 lists a parameter as data an agent supplies though supplying it
is refused. Correction (A5-sized, no contract change): one sentence in step 3, e.g. "This form knows your definition; an
agent is told only what step 1 shows: names, kinds and whether each is always supplied", and list parameters apart
("set by the composition; an agent does not supply it") or omit them from "Data an agent supplies".

**S7. A fixed 60 ms timer pulls focus to the Agents heading whatever happened since, and makes the candidate's J6
intermittent.**
- *Reproduction:* `probes/a5r-focus.spec.ts` FOCUS at 1x CPU: focus Try as soon as Agents is drawn; 17-19 ms later focus
  moves to the Agents heading (both versions; at 4x CPU the cards draw after the timer, 0 of 2). The candidate's J6 does
  exactly this (`openAgents`, then focus Try and Enter): it failed in 1 of 10 repeats at line 681 (Enter pressed on the
  heading opens nothing) and in the full run at line 684 (focus not on Try after Back).
- *Location:* `apps/composer/experimental/workspace/library.tsx:493` (new in A5): `openAgents` schedules
  `setTimeout(() => document.getElementById("cl-agents-title")?.focus(), 60)` unconditionally.
- *Impact:* a required browser gate fails intermittently (2 of 12 J6 runs in this container: 1 of 2 in the full run, 1 of
  10 alone; CI passed J6 at both versions). For a person, focus moved in the first 60 ms after arrival (longer on a busy
  device, where the timer can run late) is pulled back to the heading. The line-684 mechanism is consistent with the same
  timer running after the round trip, which ends about 100 ms after arrival (`results/focus/focus-j6-*.log`), but it was
  not reproduced (0 of 30 replays). Not a governance defect.
- *Evidence:* `results/runs/experimental-suite.txt`, `j6-repeat-5.txt`, `results/focus/`.
- *Smallest correction:* focus the heading only if focus has not moved since the press (as the canvas heading does at
  `library.tsx:2029`: `if (!at || at === document.body)`), or from an effect when the Agents page mounts; in J6, wait for
  the Agents heading to be focused after `openAgents` before focusing Try, which also asserts the arrival focus.

### Optional

- **O1.** `evaluate` re-runs on every parent render (`context` identity, `library.tsx:3557`): 6 authority read-write
  transactions per resize. Pass a stable callback or key the effect on `revision` and `chosen` only. Reduces B1/S1
  exposure.
- **O2.** The drawn result is out of view when the simulation opens (surface top 1281 px at 1440×900). Consider moving
  step 4 up or announcing "Shown below".
- **O3.** Build has no pointer to Agents; a designer learns of it only in Compositions.
- **O4.** After a reason path ("Open its Checks"), focus lands on the page body; move it to the Approval section's
  heading.
- **O5.** Several targets under 44 px (axe's WCAG 2.2 target-size passes).
- **O6.** The simulation's refusal gives no direct link to its path; it sends the designer back to Agents.
- **O7.** A draft with the same content as a referenced approved version is refused as "altered"; "not approved here"
  would be truer (unit reference probe).

### Inherited (not introduced by A5)

- **I1.** O6/A8: N1 and I4-A4 (sticky approval bar over focus at 390/360 in the Approval section), Safari, iOS,
  VoiceOver: unchanged and still open.
- **I2.** The editor labels the consequential control "Asks for confirmation (consequential)" (`element-inspector.tsx:578`,
  A4); S3's words come from it.
- **I3.** After a restoration in another tab, this tab's version status, Approval section and Agents card say "Approval
  withdrawn" and offer "Restore approval…" while eligibility says "withdrawn and restored since this tab checked it"; the
  A5 fact row reads the same pre-A5 source.
- **I4.** Marking the sign-up's "Create account" (carrying a private input) consequential left the checkbox unchecked
  with no message (P1). Cause not established; the editor is A4's.

### Deferred (not A5 acceptance requirements)

- **D1.** A complete agent-facing data description (section 6): before P4 and external consumption.
- **D2.** Re-checking authorization after `show` inside `resolve` (discovery module), if wanted beyond B2's UI guard.
- **D3.** Project- or authority-scoped references for external consumption.

## 13. Observed, reported and unverified

**Independently observed** (this review, with evidence here): identities; carry-forward and checksums; scope; builds and
isolation; unit suites and typecheck; failing-first unit; R9 contract; every async probe; privacy, storage and requests;
the functional journeys; D1-D8; layouts, axe and tab stops; CI logs read directly.

**Implementer-reported, not independently reproduced:** the two "defects the pictures found, fixed" (including the
distinctions failure "Received: 8.359375"); the implementer's own screenshots; the S3/O-items' history before 75f9c3d.

**Unverified:** Safari, iOS, VoiceOver, real devices; natural-timing frequency of B2 (only the deterministic form was
reproduced); the cause of I4; the mechanism of J6's line-684 failure (S7; consistent with the arrival timer, not
reproduced); the hosted-AI-off job (skipped).

**Reviewer runs against the exact-head CI:** CI passed the experimental suite (897 passed, 5 skipped); the reviewer's run
of the same 902 tests had one intermittent failure (J6 at 1.0, S7). Neither is a threshold or budget question; nothing was
recalibrated.

**Discrepancies with A5.md:** section 12 records CI at 1fde2d0 (run 49234030021); the exact-head run is 49239619966 at
69b5c18 (documentation-only difference). A5.md's "discovery.test.ts 8" refers to the existing, unchanged file run beside
the new one; project contexts are tested in `project-agents.test.ts`. A5.md's claim that "no change to approvals, the
authority" is asserted in a browser test rests on the vacuous check (S5); the property itself holds (P1).

**Reviewer errors and corrections:** the gate's first IndexedDB hook matched a database name and never fired (fixed to
the store name, which is also how S5 was found); `otherTab` first ran before the gallery was drawn; S2's first hold point
was inside eligibility (a correct refusal, not a defect); S4's first attempt held before the read; the 0.9.1 log of S4's unswept run (0 digests) was overwritten by the sweep's
last run and is not preserved (`async-S4-sweep-20-0.9.1.log` is that last run; the 1.0 log is the unswept run); S3's first attempt
used compositions that declare no data; the C4 calibration expected a restoration to make the reference usable again
(it is refused by design until this tab re-checks); a stub for `fillIssues` and the first full-suite attempt without the
container's browser path (stopped, logged as attempt 1). None of these is counted as a finding.

**Limitations:** Chromium only, emulated widths; the gate delays only digests and observes reads (it cannot pause
between two React updates); S1k's transient counts depend on this container's speed; the Agents tab-stop walk started
from a non-focusable container and was incomplete at some widths (the simulation's walk was complete at 1440, 390 and
360 px); focus after Back was read at once in one run and after the app's short delay in the other (restored to the
card's Try button); shadcn/ui's simulation was
exercised through the candidate's J2, not a reviewer probe. During the baseline browser run the proxy refused two
connections to `redirector.gvt1.com`: Chromium's component updater, browser background traffic, not the app (P1 found
no request from the page).

**Decisions taken by the reviewer:** classification by blocker-gate.md's four evidence gates (anchors, verbatim source,
trigger and trace, guards read), applied by hand; B1 and B2 blocking because each is a verified race reachable in the
product and named as an acceptance check in the brief; R9 not blocking for A5 and a prerequisite for P4; S7 should-fix rather than blocking because it affects
focus in the first moments after arrival and the stability of a test, not what is authorized, drawn or said, and CI
passed it at the exact head.

## 14. Evidence index

- `identity/`: identities first and second check, A4 carry-forward, preserved checksums, skill revisions.
- `scope/`: scope check, install, builds, artifact isolation.
- `probes/`: `a5r-common.ts`, `a5r-async.spec.ts`, `a5r-functional.spec.ts`, `a5r-dx.spec.ts`,
  `a5r-focus.spec.ts`, `playwright.a5r.config.ts`, `playwright.a5r-exp.config.ts`, `playwright.a5r-baseline.config.ts`,
  `a5r-contract-probe.test.ts`, `a5r-reference-probe.test.ts`, `project-agents.stub.ts`. Reviewer files only; never part of the candidate. To rerun,
  copy them into a worktree of 69b5c18 (specs and configs at the root and `e2e/`, unit probes in
  `apps/composer/experimental/workspace/`).
- `results/`: `async/`, `functional/`, `dx/`, `focus/`, `r9-contract-probe.txt`, `reference-probe.txt`, `runs/` (units,
  typecheck, the full experimental run, J6 repeats, failing first for units and browser, the baseline build).
- `ci/`: job metadata, the protocol-p0 log, the hosted-AI-off job's log response, and
  `test-job-151482700990-extract.txt` (steps, every unit and Playwright summary, the V5 budget line, isolation; the full
  log's SHA-256 is recorded in it).
- `screenshots/`: async, functional and layout pictures. The layout set (`dx-*`) is at deviceScaleFactor 2; the async
  and functional pictures (`async-*`, `fn-*`) were taken at 1 as probe evidence.
- `SHA256SUMS`: every file above.
