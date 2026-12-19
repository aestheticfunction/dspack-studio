# V6.0: the owner's acceptance and the clarifications reconciled

The product owner accepted the V6.0 product direction and approved decisions O1 to O7. This record carries that
acceptance, the clarifications the owner asked to be reconciled before implementation, and where each was made. The
specification itself is [V6.0.md](V6.0.md). Its evidence is [EXPLORATION.md](EXPLORATION.md), [screens/](screens/),
[current/](current/) and [prototypes/](prototypes/).

## 1. The owner's decisions

| Decision | |
|---|---|
| V5's integration | Accepted ([../v5/ACCEPTANCE.md](../v5/ACCEPTANCE.md)) |
| V6.0 | **Accepted as the design baseline**: the specification, exploration and prototype evidence at `c74875d` on `claude/vibrant-shannon-v2fuf0`. V6 remains the last major visual milestone before capability expansion and Pilot A |
| O1 | A draft artboard with one Keep / Discard bar, and a contextual New… dialog |
| O2 | Make it my screen, keeping the example's provenance |
| O3 | Real governed component specimens, with honest Drawn, Wireframe and Gap states |
| O4 | "Rules" as the designer-facing name for Governance in the experimental Design system |
| O5 | The selected journey step remembered on the device only |
| O6 | Export moves into the project chip's popover |
| O7 | Five separately identifiable implementation pull requests |
| Integration of these documents | No separate CI cycle. They travel into V6a as separate documentation commits, with this record as their provenance |
| V6a | **Authorized**: the shared shell (section 4) |
| The sequence | V6a, V6b, V6c, V6d, V6e, then the close, as [V6.0.md](V6.0.md) section 17 proposed. Each increment is separately identifiable and needs acceptance before integration |
| Reviews | An independent review after V6b and at the close. The other increments take the owner's acceptance on their own verification evidence, unless a material architectural, accessibility, privacy or governance issue warrants one. No comprehensive review is commissioned automatically for small increments |
| V6e beside V6c | Allowed, without stacked branches: each from `main` |
| V5's workspace | Not reopened |

## 2. The clarifications, and where they were made

| Clarification | Where V6.0 now says it |
|---|---|
| **Relevance before completeness.** A suggested example must match; with none close enough the step waits and says why; no unrelated example is substituted; Change is easy | Section 4; section 1, V6-A3; criterion 5; test 5. What "closely enough" means is V6b's to define and test first: today's replay chooses by intent alone and has no closeness measure |
| A suggested example is clearly distinct from a screen made for the request | Section 4: "Suggested example · ‹system›" on the card, strip and Inspector, never a draft's outline |
| A selected worked example is an example, not a draft | Section 3.1 (Draft and Example rows); criterion 1 |
| **Make it my screen** makes a distinct, editable screen, leaves the example unchanged, and keeps the source's identity and ancestry through a reload | Section 4; criterion 5; test 5 |
| If the record cannot carry that provenance reliably, it is not silently left out: the bounded storage decision comes to the owner before any shared schema change | Section 4 (it replaces the earlier "the line is left out" rule) |
| **Specimens show what the project's catalog and renderer support.** Six source Button variants are never shown as six distinct treatments while the profile collapses them; the page may explain the mapping; F2 keeps them distinct later | Section 6 (the component page); criterion 10; tests 8 to 11. shadcn/ui's Button today draws three treatments for six variants, read from the profile |
| Counts and Drawn, Wireframe and Gap come from the actual project, not the prototype | Status line; section 6 (the toolbar); criterion 9 |
| **A refused draft** keeps every rendering, validation and privacy boundary; it is drawn only as far as the existing safe path permits, otherwise an honest refused or unavailable state; no gate is bypassed | Section 3.3; criterion 3; test 3 |
| New… keeps the request through generation, failure and cancellation | Section 3.4; new criterion 29; test 29 |
| Try again never silently destroys work when a request fails | Section 3.2 (Try again); section 3.1 (Draft, unavailable); criterion 29 |
| The sticky phone Keep bar never hides the artboard's content or a focused control | Section 12 (widths); criterion 25; tests 25 and 26 |
| Export stays easy to find by keyboard, pointer and touch | Section 9 (the chip's popover); criterion 18; tests 17 and 18 |
| Toasts never take focus and never hide an unresolved failure | Section 9 (the notice's kinds); criterion 17; tests 17 and 18 |
| A dialog's thumbnail cannot manage focus, run an action or cause any other side effect | Section 8, invariant 6; criterion 14; tests 14 and 15 |
| Move to step N and accessible Overview reordering approved; **Alt+← and Alt+→ dropped**, because they move through browser history | Section 10; section 12 (keyboard); section 1, V6-E1; criteria 21 and 22; tests 21 to 23. Overview's keyboard move starts from a Move control, so the arrow keys keep V5's meaning outside a move |
| The conversion's place is reserved in Reuse, with **no disabled or misleading control and no permanent copy about the unfinished feature** | Section 5 (the "comes later" line is removed); test 7 |

## 3. Every change to V6.0.md since the accepted baseline

All in [V6.0.md](V6.0.md); the baseline text is at `c74875d`.

| Section | Change |
|---|---|
| Status | Accepted; the baseline named; the prototypes' numbers said to be illustrative |
| 1 | V6-A3, V6-B2 and V6-E1 restated as above |
| 3.1 | Drafts come only from a model; an example is never a draft; an unavailable attempt keeps the earlier draft |
| 3.2 | Try again replaces a draft only when a new one arrives |
| 3.3 | A refused draft is drawn only as far as the existing path permits; no gate is bypassed |
| 3.4 | The request is never lost |
| 4 | Relevance before completeness; the distinct Suggested example; Make it my screen's provenance, and the owner's storage decision if it cannot be kept |
| 5 | No conversion control or copy |
| 6 | Counts computed from the project; one specimen per drawn treatment, naming the variants it stands for |
| 8 | Invariant 6 adds "no side effects" |
| 9 | Toasts never hide failures and never cover the Keep bar; failures are never toasts; Export stays discoverable |
| 10 | No Alt+arrow shortcuts; Overview's keyboard move starts from Move |
| 12 | The sticky Keep bar reserves its height and keeps focus clear; no browser-reserved shortcut |
| 13 | Criteria 1, 3, 5, 9, 10, 14, 17, 18, 21, 22 and 25 amended; criterion 29 added |
| 14 | Tests 3, 5, 7, 8 to 11, 14 and 15, 17 and 18, 21 to 23, and 25 and 26 amended; test 29 added |
| 15 | The owner's approval of O1 to O7 recorded |
| 17 | The sequence and the review policy as approved |
| 3.2 (M1, after the V6b review) | Try again repeats the operation that made the draft, never removes a draft that passed, and keeps both when both pass; an arrival takes no focus from the designer and is announced instead; rows say which try and which change; the Inspector names a change's source; Ask for a change on every draft that passed |
| 13 and 14 (M1) | Criterion 29 and its test restated as above |
| 16 (after #180's merge) | Row 3 of the performance watch, with a focused local calibration; the range, limits and counts unchanged |

## 4. V6a, as authorized

The shared shell. Its record is [V6a.md](V6a.md).

- One shared Thumbnail across every existing thumbnail site, with whole-dialog fitting and honest states. Every
  existing thumbnail guarantee is kept, and later specimens and Agents cards reuse it rather than adding another.
- The notice's kinds and the transient confirmation.
- The project chip's details and Export.
- Heading and chrome simplification.
- Refinements R1 to R3.
- V5's performance thresholds and deterministic gates are unchanged.
- Focused failing-first tests, inspection in a real browser, representative screens, and the experimental, default
  and local artifact boundaries and governance behaviour verified.
- A draft pull request with exact-head CI, then a stop for acceptance.

## 5. What this acceptance does not authorize

- **C5c.** #176 stays a planning-only draft until its architectural acceptance. The authority's runtime version,
  the profile overlay, compatibility and the wire representations remain material decisions.
- **F2's implementation.** Its product direction stands; its technical design, the emitter release and the
  authority's toolchain pin transition need explicit authorization.
- **The conversion**, which follows V6 and F2.
- **Pilot A's save and restore**, which stays bounded and never transfers approval standing.
- These are prepared for one coordinated architectural acceptance at the appropriate checkpoint, not reopened during
  V6a.
- Model delegation, tooling installation, paid inference, participant recruitment, public activation of the
  experimental build, or an authority deployment.
- Any change to the unrelated staged files in the main checkout.

## 6. The roadmap

The three tracks are accepted in principle: Track A (Pilot A's prerequisites and designer evaluation), Track C
(capabilities, catalog expansion and portability) and Track B (live agents, the authority and Pilot B). Neither C5c,
catalog expansion nor repository import is a prerequisite for Pilot A. Astryx and shadcn/ui expansion, DSPack import
and export, and importing existing design-system repositories stay explicitly sequenced. After V6, no major visual
milestone begins without evidence from real users. The roadmap's text is on #176.

## 7. V6b: the independent review's conditions, as accepted

The owner accepted the independent review of V6b ([../v6b-review/REVIEW.md](../v6b-review/REVIEW.md), at `4631863`)
with its stated conditions, and did not reopen V6b's design. The review is preserved with its provenance in
[../v6b-review/](../v6b-review/).

**Before integration: M1, with the retry's focus.** Passing the checks does not show that a new draft is better or
that the designer prefers it. Try again:

- repeats the operation that made the selected draft. A change is repeated against the draft it was made from, with
  that draft's context, not sent as a request of its own. The operation's context is kept so a change can be repeated
  faithfully even when its source draft is no longer selected;
- never removes a draft that passed. When both pass, both stay and the new one is selected;
- keeps useful work when a retry fails or is refused, and replaces an earlier draft only where that suits: the earlier
  draft was refused or not drafted;
- drops the words "better" and "either" where they mislead;
- lets the list tell an alternate draft from a changed one, without a version history for drafts.

A finished asynchronous operation never takes focus from an editable control, or from a more recent navigation or
focus change; the new draft's arrival is announced instead. The broader deferred-focus correction stays with the V6
close. Criterion 29 and the affected wording of V6.0 are updated to match. Tests fail first; exact-head CI is green;
then a targeted independent acceptance of M1 and the focus correction, before #180 is integrated.

**B1, the phone toolbar: the review's revised option B** (section 5.3). The journey's name and step line open the list
and look pressable; a named View menu holds Overview, Storyboard and Screen; the mode switch shows "Edit" and "Walk"
with full accessible names; the Inspector toggle is unchanged; one row wherever the toolbar's own width allows, not at
a phone-only breakpoint. Walk through's introduction shows on first use, then behind the persistent "Nothing is sent"
control. Headings, focus, full names, expanded states, keyboard use and 44 × 44 px targets are kept. Measured
acceptance: Edit's artboard at or under 160 px at 390 × 844 and 360 × 740 where the layout stays usable; wrapping, not
shrinking, at 320 px; no needless second row at 640 × 512 and 844 × 390; Walk through's artboard at or under 220 px at
390 × 844 after the introduction. If the name block proves materially less discoverable, or the headings are cut too
far, the readable fallback is authorized at a limit of 176 px, with the reason and the measurements recorded.
Accessibility is never traded for the number. B1 follows the merge, is separately identifiable, and is finished before
V6c adds chrome; it needs no comprehensive review cycle of its own.

**B2, structured provenance: approved in direction.** An `x-source` extension property on the example entry, through
the existing extension mechanism, with no plain `source` property and no specification release: distinct
`example-copy` and `example-replay` kinds; the example's id and name; the design system's name and version; a fixed,
validated shape; kept through browser storage, export, import and agent writes; the description sentence as a read
fallback for older records; a copy told apart from a kept replay; unchanged copies not sent again as model context,
changed ones still sent. Provenance is not approval standing. Older writers' behaviour is verified, not assumed, and
composer-core, the agent and the default artifact are accounted for. It is a separate implementation with its own
acceptance after V6, before the conversion and Pilot A's save and restore. It does not block V6b's integration; until
then the description field carries the source, as V6b.md section 5 describes.

**B3 to B6: approved, batched into the remaining V6 work** and closed before V6's final acceptance, without a pull
request or full review each.

- **B3, refusals.** Lead with what is wrong, then what the designer can do, then the rationale behind a disclosure. A
  rule count that matches the rules shown. A missing renderer or unsupported component is not worded as a rule breach.
  Criterion 3 is updated. Every gate and privacy safeguard stays.
- **B4, the toast.** Lifted only while the Keep bar is actually stuck; verified with tall drafts, short drafts and
  short windows; never over the Keep bar, the artboard's content or a focused control.
- **B5, names.** A kept screen's name is unique or told apart from its twin; a blank name keeps the proposed name, not
  the raw request; copies of examples follow the same rule.
- **B6, Reuse.** Where a screen cannot be carried into a composition, the action reads "Start a new composition…", with
  the name and a supported purpose filled in, and nothing implying that structure, actions or approval were carried.
  The conversion stays deferred.

**The first visit adapts to what is connected.** With a model, describing a screen or a journey is prominent; without
one, examples and journey starting points lead. Examples stay available in both. On a phone the primary way to create
is found without first opening the list. A bounded change to the hierarchy, not a new onboarding.

**Carried forward** to the V6 close and the increments that touch them: busy states that say why; "Example replay"
worded accurately; the no-model outliner's splitting and naming; a step's draft named from the step's title; focus
restored after contextual navigation; keyboard access to a tall stage; no duplicate live thumbnails behind New…; "Made
by" from the model that answered, where that is known; and a compact Keep bar on short windows if it can be had
without bringing back the accessibility fault. The budget test's element counts are re-recorded at the V6 close; the
timing thresholds and the method are unchanged.

**The sequence:** M1 and the retry's focus; green exact-head CI on #180; a targeted independent acceptance; then #180's
integration with the usual main CI and production checks; B1 before V6c builds on the toolbar; V6c, V6d and V6e
through their gates; B3 to B6 and the refinements closed before V6's final acceptance. V6c's feature work does not
begin until #180 is accepted and integrated. No C5c or F2 implementation, authority change, paid inference, public
activation or recruitment.

## 8. V6b integrated; M1 accepted; B1 authorized

The owner accepted the targeted independent review of M1 and the retry's focus
([../v6b-m1-review/REVIEW.md](../v6b-m1-review/REVIEW.md), `6ca47fb` on `claude/af-composer-d1-critique-kt764z`)
**without conditions**. M1 is closed and no merge blocker remained. The accepted targets were #180 at
`58842760483d40f7e8c28ba465af221c99a1c8b0`, CI run 48401376086.

**The reviews, preserved.** The M1 review is in [../v6b-m1-review/](../v6b-m1-review/) with its provenance. The raw
outputs the two earlier reviews' commits had lost (`.gitignore` ignores every `out/` directory) were recovered in
`bace600` on the review branch and are brought unchanged into [../v5-final-review/](../v5-final-review/) (19 files) and
[../v6b-review/](../v6b-review/) (24 files). Every brought blob equals `bace600`'s, the M1 review's equal `6ca47fb`'s,
and each review's `SHA256SUMS` verifies in full: 49, 96 and 28 files. This travels in B1's first documentation commit
(`e167691`), so the accepted head was not changed.

**The merge.** #180 merged by merge commit `28cf4cb365fdb1f068fa9ffccde0872115c8db87`, whose tree equals the accepted
head's.

**Main CI on the merge commit** (run [48443101359](https://github.com/aestheticfunction/dspack-studio/actions/runs/48443101359); excerpt in [evidence/v6b-merge-main-ci.txt](evidence/v6b-merge-main-ci.txt)):

| Job | Result |
|---|---|
| `test` | Succeeded, none flaky. Unit tests in every package (composer-core 949; the authority 418 passed, 3 skipped). The replay suite 109 passed, 4 skipped; the smoke configuration (the default build) 81 of 81; agent mode 82; the experimental suite 640 passed, 3 skipped; the local demonstration 56. `check-default-artifact`: "30 files clean of 98 markers". The same counts as the accepted head's run |
| `protocol-p0` | Succeeded |
| `production-hosted-ai-off` | Succeeded |
| Workers Builds (`dspack-studio-composer`) | Succeeded |
| The V5 budget | Counts exactly 6 / 12 and 6 / 20. Strip **1.09**, inside its range. Overview **1.76**, outside its watch range (1.40 to 1.70) and under its 2.1 limit: row 3 of the performance watch ([V6.0.md](V6.0.md), section 16), with a focused local calibration and no extra CI run |

**Production.** The normal automatic deployment of the default Composer. Every check was read-only; nothing was changed
in Cloudflare.

| Check | Result |
|---|---|
| Deployment | One new deployment, `aee55783-9abf-41e2-a369-46b106e9dce5` (2026-12-10 00:50 UTC), serving version `ec5767d2-6ee3-4bb3-913a-e1576989a835` at 100%, triggered by its upload. The previous, `4cf78f9f`, was V6a's ([evidence/v6b-merge-production-cloudflare.txt](evidence/v6b-merge-production-cloudflare.txt)) |
| `HOSTED_AI` | `"off"` (plain text) on the active version, as is `BETA_OPERATOR_LOG` |
| Hosted generation | Unavailable: `/api/models` answers `{"models":["scripted"]}` |
| What production serves | The page and every file it loads, compared with a default build of the merge commit's tree ([evidence/v6b-merge-production-served.txt](evidence/v6b-merge-production-served.txt)). 17 of 20 files are byte-identical. The page differs by its build id. Two chunks are named differently, with the same sizes as the local ones: the page chunk loads the same module (46145) under a different entry id, and `main-app` differs in one module id. This is the build-dependent difference recorded since D1.1b |
| Default artifact | "30 files clean of 98 markers" on the default build; "20 files clean of 98 markers" over the files production serves |
| Local-only artifact | CI's isolation step on the merge commit: the local-only artifact carries all four runner markers and the deployable experimental artifact none. The local demonstration passed 56 of 56. The local-only artifact is never deployed |
| Existing production corrections | F1's containment and #178's dialog and button rendering specs, read-only against the deployed site: 17 of 17 ([evidence/v6b-merge-production-corrections.txt](evidence/v6b-merge-production-corrections.txt)) |
| Production smoke | 31 passed, 1 failed: the clean-load test, with one console error, `net::ERR_TUNNEL_CONNECTION_FAILED`, from the Cloudflare Web Analytics beacon, which this session's egress proxy refuses ([evidence/v6b-merge-production-smoke.txt](evidence/v6b-merge-production-smoke.txt)). It is the accepted environmental exception ([../d11b/ACCEPTANCE.md](../d11b/ACCEPTANCE.md), section 3). Nothing was widened to hide it |
| No authority | No authority Worker (the scripts are `af-site`, `dspack-studio`, `dspack-studio-composer` and `regular-superhero`), no D1 database, no authority Durable Object namespace (the one namespace is `af-site`'s), no Workers route. The active version's bindings are `AI`, `ASSETS`, `BETA_OPERATOR_LOG`, `HOSTED_AI` and `PROPOSE_RATE_LIMIT` |

The experimental workspace was not activated publicly, and no authority was deployed.

**M1's six refinements, accepted as non-blocking** (the review's section 7):

| | Refinement | Where |
|---|---|---|
| R1 | Keep the try number and the settling information on the draft's own record, not in Build's page state, so alternate drafts stay told apart after leaving Build and returning; show the selected try on the stage and in the Inspector | With B5 (names), within V6 |
| R4 | Tell same-named source drafts apart, without a version history | With B5 |
| R2 | Decide whether the designer is still waiting by intentional interaction, not by DOM focus alone; never switch the draft under an open dialog or Inspector sheet; keep selection, text, scroll and editing context | The V6 close, with the deferred-focus correction |
| R3 | Repeated identical outcomes can be announced again; visible, unintrusive completion feedback on phones | The V6 close |
| R6 | Replacing a refused draft is consistent and never destroys active work | The V6 close |
| R5 | A retried first request reuses its original planning context, without another planning call or a mismatched restatement; a regression test with a synthetic planner that would answer differently the second time | Within the remaining V6 work |

**WebKit.** This environment has Chromium only; WebKit is not installed, and installing it is not authorized. R2's
WebKit check therefore stays an explicit browser-verification requirement for the V6 close, and is not reported as
verified.

**The rest of V6 keeps its scope** (section 7): B3 to B6, the first visit's hierarchy, refusal explanations, the
toast's placement (never over a focused control, an Inspector field or Keep / Discard) and the accessibility
refinements, batched into the remaining increments without a review cycle each. B2's `x-source` provenance stays a
separate correction after V6, before the conversion and Pilot A's save and restore.

**B1, authorized.** The compact responsive toolbar, as section 7 describes it, with the 176 px fallback for Edit
available if the compact row compromises readability or discoverability. Before-and-after measurements and screens are
required; no independent review unless a material concern arises. B1 is recorded in [B1.md](B1.md).

**The sequence:** #180 integrated and verified (above); B1 as a bounded, separately identifiable correction, with
exact-head CI and the owner's acceptance; then V6c, which does not begin before B1 is accepted and integrated; then V6d,
V6e and the close through their gates. No F2, C5c, conversion, portability or authority implementation.

## 9. B1 integrated; V6c authorized

The owner accepted B1 as implemented. The compact toolbar is the preferred direction. The journey name's truncation at
360 px is accepted, and the 176 px fallback is not required. No further independent review of B1. The accepted targets
were #181 at `4b1c4a940acb41490dac0bcbc910d002a8c3bf89`, base `28cf4cb365fdb1f068fa9ffccde0872115c8db87`, CI run
48458109709.

**The merge.** #181 merged by merge commit `4b3d9550635b7ca244579e4c6f22437f5fe26131`, whose tree equals the accepted
head's.

**Main CI on the merge commit** (run [48528267375](https://github.com/aestheticfunction/dspack-studio/actions/runs/48528267375); excerpt in [evidence/v6b1-merge-main-ci.txt](evidence/v6b1-merge-main-ci.txt)):

| Job | Result |
|---|---|
| `test` | Succeeded, none flaky. Unit tests in every package (composer-core 949; the authority 418 passed, 3 skipped; Composer 1,222). The replay suite 109 passed, 4 skipped; the smoke configuration (the default build) 81 of 81; agent mode 82; the experimental suite 651 passed, 3 skipped; the local demonstration 56. `check-default-artifact`: "30 files clean of 98 markers". The same counts as the accepted head's run |
| `protocol-p0` | Succeeded |
| `production-hosted-ai-off` | Succeeded |
| Workers Builds (`dspack-studio-composer`) | Succeeded |
| The V5 budget | Counts exactly 6 / 12 and 6 / 20. Strip **1.04** and Overview **1.64**, both inside their watch ranges: row 4 of the performance watch ([V6.0.md](V6.0.md), section 16). Nothing recalibrated |

**Production.** The normal automatic deployment of the default Composer. Every check was read-only; nothing was changed
in Cloudflare.

| Check | Result |
|---|---|
| Deployment | One new deployment, `24dea8ab-1691-4ba8-9803-fe5e5447870e` (2026-12-10 10:47 UTC), serving version `6ef68169-8719-4e2e-97b7-abc29e0c0c95` at 100%, triggered by its upload. The previous, `aee55783`, was V6b's ([evidence/v6b1-merge-production-cloudflare.txt](evidence/v6b1-merge-production-cloudflare.txt)) |
| `HOSTED_AI` | `"off"` (plain text) on the active version, as is `BETA_OPERATOR_LOG` |
| Hosted generation | Unavailable: `/api/models` answers `{"models":["scripted"]}` |
| What production serves | The page and every file it loads, compared with a default build of the merge commit's tree ([evidence/v6b1-merge-production-served.txt](evidence/v6b1-merge-production-served.txt)). 13 of 16 files are byte-identical; the page differs by its build id, and the same two chunks as after #180 are named differently (the build-dependent difference recorded since D1.1b). 15 of the 16 are byte-identical to what production served after #180's merge: B1 changed only the experimental build |
| Default artifact | "30 files clean of 98 markers" on the default build; "16 files clean of 98 markers" over the files production serves |
| Local-only artifact | CI's isolation step on the merge commit: the local-only artifact carries all four runner markers and the deployable experimental artifact none. The local demonstration passed 56 of 56. The local-only artifact is never deployed |
| Existing production corrections | F1's containment and #178's dialog and button rendering specs, read-only against the deployed site: 17 of 17 ([evidence/v6b1-merge-production-corrections.txt](evidence/v6b1-merge-production-corrections.txt)) |
| Production smoke | 31 passed, 1 failed: the clean-load test, with one console error, `net::ERR_TUNNEL_CONNECTION_FAILED`, from the Cloudflare Web Analytics beacon, which this session's egress proxy refuses ([evidence/v6b1-merge-production-smoke.txt](evidence/v6b1-merge-production-smoke.txt)). The accepted environmental exception ([../d11b/ACCEPTANCE.md](../d11b/ACCEPTANCE.md), section 3); nothing was widened to hide it |
| No authority | No authority Worker (the scripts are `af-site`, `dspack-studio`, `dspack-studio-composer` and `regular-superhero`), no D1 database, no authority Durable Object namespace (the one namespace is `af-site`'s), no Workers route. The active version's bindings are `AI`, `ASSETS`, `BETA_OPERATOR_LOG`, `HOSTED_AI` and `PROPOSE_RATE_LIMIT` |

The experimental workspace was not activated publicly, and no authority was deployed.

**The toolbar against the drawn screen.** B1's figures measure where the artboard begins under the toolbar (157 px at
390 and 360). Where a step is partly a wireframe, the artboard first shows its 49 px notice and the drawn screen begins
at 214 px; that is what the 390 px screenshot of step 3 shows. The distinction is recorded in [B1.md](B1.md),
section 1. The notice stays; nothing is hidden to reach a measurement.

**Carried to the V6 close.** The stage's scroll region that the keyboard cannot reach on a tall screen with nothing
focusable (`scrollable-region-focusable`). B1's Storyboard axe run leaves that one rule out; the exclusion is removed
when the defect is corrected, and the close's record says so.

**V6c, authorized:** the Design system destination, per [V6.0.md](V6.0.md) section 6 and its criteria, with the owner's
directions:

- One destination in the workspace shell: component search, components by the catalog's declared categories, Rules,
  Checks, and Export catalog as an action. The rail, stage and Inspector, with their responsive panels; no new global
  navigation row.
- A gallery of specimens drawn from the project's own catalog and renderer through the shared Thumbnail. Every count,
  category and state comes from the project; nothing is invented. Drawn, Wireframe and Gap are told apart, with
  filters where useful. Representable, drawn natively and operable are told apart: a control drawn natively is not
  necessarily one that collects a value.
- A component page with one specimen per treatment the profile and renderer actually produce, collapsed source variants
  labelled as such, and the current Button mappings verified rather than taken from the prototype. F2 keeps the six
  Button variants; V6c does not implement F2.
- Use it for, Not for, Rules that apply, In use, and Technical details (properties, mappings, the existing description
  editor with its behaviour and storage), each only where the source information exists.
- Rules that lead with intent and meaning; Checks that lead with the outcome. Run checks runs the same checks as the
  existing validation action. No rule, gate, approval standing or enforcement changes.
- A coverage baseline for Astryx and shadcn/ui, with clear denominators. No catalog contract, emitter profile,
  protocol schema, renderer package or toolchain pin changes.
- The experimental Catalog and Governance pages' sideways overflow at phone width is resolved. The default build's
  Catalog, Governance and Checks are unchanged.

V6c is delivered as its own draft PR with exact-head CI and stops for the owner's acceptance; no independent review
unless a material concern arises. B3 to B6, M1's refinements (R1 and R4 with B5; R2, R3, R6 and the deferred-focus
correction at the close; R5), the first visit's hierarchy and the close's items keep their schedule. V6d, V6e, F2,
C5c, `x-source` provenance, the conversion and portability are not begun.

## 10. V6c provisionally accepted; three correctness checks before integration

The owner provisionally accepted V6c's implementation and direction at `9dccf352b9c50d8b392fe92ee034777596dba25c` (#182,
base `4b3d9550635b7ca244579e4c6f22437f5fe26131`, CI run 48560584167), subject to bounded correctness checks before
integration.

**Accepted:** Design system as one workspace destination; the visual gallery and the contextual Inspector; the explicit
Wireframe filter; "Drawn through its contents" as a distinct state; the distinction between representation, rendering
and interactivity; Rules and Checks as designer-facing experiences; the shared Thumbnail's content-fit option; the
technical editors staying reachable. The coverage baseline is kept as the starting measurement for catalog expansion,
and its 34 (shadcn/ui) and 12 (Astryx) are always the components our current contracts declare, never the complete
upstream design systems.

**The checks:**

1. **Specimen validation and capability honesty.** Evaluating the rules for every screen apart from an intent's rules
   is accepted for an inert component reference, provided no universal rule is omitted; no screen-generation,
   composition, approval or publication gate changes; the UI does not imply a specimen is a validated, usable screen; a
   representable component whose specimen is refused stays distinct from an unsupported one; and a catalog not yet
   emitted is shown as unverified or unavailable, never as unsupported. Sonner is the example of representation
   against governance permission. Clarify narrowly; no new validation architecture.
2. **Variant comparison.** Check whether comparing selected computed styles can merge treatments that differ in
   dimensions or spacing, type size, layout or alignment, radius, content or icons, or theme-dependent appearance.
   Keep treatments distinct wherever equivalence cannot be established reliably; add a focused negative control if a
   material false-equivalence case exists; no screenshot-comparison framework. F2 and the renderer fidelity
   corrections stay separate.
3. **Coverage terminology.** The record distinguishes contract-described components, independently mapped components,
   components represented through their contents, catalog entries, native renderer availability, wireframe fallback,
   actual specimen availability, and operability and value collection. It is a contract-level capability inventory,
   not evidence of complete upstream support or of live-agent execution.

**Integration.** With no material defect, #182 is merged at the accepted head. If a bounded correction is needed, it is
batched with its focused regression tests, given green exact-head CI, reported, and its head accepted by the owner
before merging. No comprehensive independent review unless a material governance, privacy, accessibility or
architectural concern emerges. Then a merge commit and the usual verification: main CI, the automatic production
deployment, the default artifact, hosted AI off, no authority, local-only isolation, the performance watch. The
experimental workspace stays isolated.

**The outcome** is in [V6c.md](V6c.md), section 8: a bounded correction was needed (an unverified state, refusal
wording that keeps the component's state and names the rule, the gallery's note, a strict comparison with 22 negative
controls, and the coverage record's terms). Its head goes back to the owner before merging.

**V6d, authorized after integration:** Sample, Playground, Agents and the connected Publish experience in the workspace
shell, per [V6.0.md](V6.0.md) section 7 and its criteria: consistency of look and interaction, not a redesign of the
authority or agent behaviour. Every approval and publication distinction, agent eligibility and discovery condition,
protocol selection, scope and audience restriction, confirmation and refusal, local-only boundary, and test and
diagnostic capability is preserved. Agents' cards use the shared Thumbnail. The experience says what an agent can
discover, what it can use, and why a composition may not be available yet; a local demonstration never implies public
publication. Compositions, Playground and Agents read as views of the same work. Its own draft PR, with screens,
exact-head CI, criterion closure and artifact isolation, then a stop for acceptance. V6e, F2, C5c, `x-source`
provenance, the conversion and portability are not begun.

**Carried forward.** B3 to B6, M1's refinements, the first visit's hierarchy, the stage's keyboard reach and the other
close items keep their schedule. The deferred focus move has now contributed to several CI failures: if it causes
another, the bounded application correction is brought forward rather than another test synchronization and another
full CI cycle. The unexplained unit-test failure stays recorded without an invented cause. Repository's phone layout,
WebKit and screen-reader checks remain outstanding.

## 11. V6c integrated; V6d authorized

The owner accepted V6c at the corrected head `2bffb2373c3f6a7a350b5812c0acb213af543a74`, exact-head CI run 48580012185.
All three correctness checks of section 10 are closed. No further independent review.

**The coverage baseline.** The corrected terms and specimen counts are accepted. Four items go to the catalog expansion
programme, not V6:

- valid reference specimens for Astryx Dialog's Standard and Fullscreen treatments;
- correct shadcn/ui Badge variant rendering, alongside F2;
- native rendering and interactive capability expansion;
- broader upstream component inventory and contract coverage.

No validation is relaxed to make a specimen available. The strict treatment comparison is a conservative presentation
mechanism: it keeps treatments apart unless their markup and computed look match. It is not a formal guarantee of
visual equivalence for arbitrary future design systems.

**The merge.** #182 merged by merge commit `bbffc92724e45098300b192143c03480ddbb7289`, whose tree equals the accepted
head's. GitHub refused to mark the pull request ready for review for about eight minutes (HTTP 503, "temporarily
unavailable"); nothing was changed while it did.

**Main CI on the merge commit** (run [48602403454](https://github.com/aestheticfunction/dspack-studio/actions/runs/48602403454); excerpt in [evidence/v6c-merge-main-ci.txt](evidence/v6c-merge-main-ci.txt)):

| Job | Result |
|---|---|
| `test` | Succeeded, none flaky. Composer's unit tests 1,266; the authority 418 passed, 3 skipped; composer-core 949. The replay suite 109 passed, 4 skipped; the smoke configuration (the default build) 81 of 81; agent mode 82; the experimental suite 683 passed, 3 skipped; the local demonstration 56. `check-default-artifact`: "30 files clean of 98 markers". The same counts as the accepted head's run |
| `protocol-p0` | Succeeded |
| `production-hosted-ai-off` | Succeeded |
| Workers Builds (`dspack-studio-composer`) | Succeeded |
| The V5 budget | Counts exactly 6 / 12 and 6 / 20. Strip **1.04** and Overview **1.49**, both inside their watch ranges: row 5 of the performance watch ([V6.0.md](V6.0.md), section 16). Nothing recalibrated |

**Production.** The normal automatic deployment of the default Composer. Every check was read-only; nothing was changed
in Cloudflare.

| Check | Result |
|---|---|
| Deployment | One new deployment, `a7be58f9-a8b6-40bb-9268-de5be576e61e` (2026-12-10 17:22 UTC), serving version `abdbeb42-dc6d-4665-b568-64bfc9f23567` at 100%, triggered by its upload. The previous, `24dea8ab`, was B1's ([evidence/v6c-merge-production-cloudflare.txt](evidence/v6c-merge-production-cloudflare.txt)) |
| `HOSTED_AI` | `"off"` (plain text) on the active version, as is `BETA_OPERATOR_LOG` |
| Hosted generation | Unavailable: `/api/models` answers `{"models":["scripted"]}` |
| What production serves | The page and every file it loads, compared with a default build of the merge commit's tree ([evidence/v6c-merge-production-served.txt](evidence/v6c-merge-production-served.txt)). 13 of 16 files are byte-identical; the page differs by its build id, and the same two chunks as after #181 are named differently (the build-dependent difference recorded since D1.1b). 15 of the 16 are byte-identical to what production served after #181's merge, and the page differs only by its build id: V6c changed only the experimental build |
| Default artifact | "30 files clean of 98 markers" on the default build; "16 files clean of 98 markers" over the files production serves |
| Local-only artifact | CI's isolation step on the merge commit: the local-only artifact carries all four runner markers and the deployable experimental artifact none. The local demonstration passed 56 of 56. The local-only artifact is never deployed |
| Existing production corrections | F1's containment and #178's dialog and button rendering specs, read-only against the deployed site: 17 of 17 ([evidence/v6c-merge-production-corrections.txt](evidence/v6c-merge-production-corrections.txt)) |
| Production smoke | 31 passed, 1 failed: the clean-load test, with one console error, `net::ERR_TUNNEL_CONNECTION_FAILED`, from the Cloudflare Web Analytics beacon, which this session's egress proxy refuses ([evidence/v6c-merge-production-smoke.txt](evidence/v6c-merge-production-smoke.txt)). The accepted environmental exception ([../d11b/ACCEPTANCE.md](../d11b/ACCEPTANCE.md), section 3); nothing was widened to hide it |
| No authority | No authority Worker (the scripts are `af-site`, `dspack-studio`, `dspack-studio-composer` and `regular-superhero`), no D1 database, no authority Durable Object namespace (the one namespace is `af-site`'s), no Workers route. The active version's bindings are `AI`, `ASSETS`, `BETA_OPERATOR_LOG`, `HOSTED_AI` and `PROPOSE_RATE_LIMIT` |

The experimental workspace was not activated publicly, and no authority was deployed.

**V6d, authorized:** Sample, Playground, Agents and the connected Publish experience in the workspace shell, per
[V6.0.md](V6.0.md) section 7 and the owner's directions in section 10:

- consistent navigation, typography, spacing, hierarchy and interaction across the destinations;
- clear distinctions between designing, approving, testing, discovering and publishing a composition;
- what an agent can discover, what it can use, and why something may not be available;
- the shared Thumbnail for Agents' cards;
- honest wording for a local demonstration, simulated behaviour and actual publication;
- responsive layouts and keyboard access.

Every governance, authority, protocol, privacy, confirmation, eligibility and publication safeguard is preserved: a
designer-facing improvement, not a redesign of the authority. Its own draft PR with the applicable criteria closed,
screens at desktop, tablet and phone in both appearances, failing-first tests, green exact-head CI, the three artifacts'
isolation, and its limitations; then a stop for acceptance before merging it or starting V6e. If the deferred focus
move causes another CI failure, bringing its bounded application correction forward is assessed rather than another
test synchronization. The V6 close's refinements and the later roadmap keep their schedule.

## 12. V6d integrated; V6e authorized

The owner accepted V6d at `1d19e8fbdaeee3980e6470f178503820a9697204`, exact-head CI run 48638558097, with no further
independent review: the Ask again accessibility correction, the shared Approved for layout and the documented
departures from V6.0 are accepted. The connected Agents view's existing layout stays until the later live-agent work.

**The merge.** #183 merged by merge commit `e256f469a2a81b7514490f4a1d4f4a74d14ff92b`, whose tree equals the accepted
head's.

**Main CI on the merge commit** (run [48654138190](https://github.com/aestheticfunction/dspack-studio/actions/runs/48654138190); excerpt in [evidence/v6d-merge-main-ci.txt](evidence/v6d-merge-main-ci.txt)):

| Job | Result |
|---|---|
| `test` | Succeeded, none flaky. Composer's unit tests 1,266; the authority 418 passed, 3 skipped; composer-core 949. The replay suite 109 passed, 4 skipped; the smoke configuration (the default build) 81 of 81; agent mode 82; the experimental suite 727 passed, 3 skipped; the local demonstration 59. `check-default-artifact`: "30 files clean of 98 markers"; the isolation step: the local-only artifact carries all four runner markers, the deployable experimental artifact none |
| `protocol-p0` | Succeeded |
| `production-hosted-ai-off` | Succeeded |
| Workers Builds (`dspack-studio-composer`) | Succeeded |
| The V5 budget | Counts exactly 6 / 12 and 6 / 20. Strip **1.19** and Overview **1.58**, both inside their watch ranges: row 6 of the performance watch ([V6.0.md](V6.0.md), section 16). Nothing recalibrated |

**Production.** The normal automatic deployment of the default Composer. Every check was read-only; nothing was changed
in Cloudflare.

| Check | Result |
|---|---|
| Deployment | One new deployment, `f51ba328-1c3e-4858-a235-6e84d3bb1817` (2026-12-10 21:43 UTC), serving version `e9548e91-4b31-4b09-b0d8-22c506808c2e` at 100%, triggered by its upload. The previous, `a7be58f9`, was V6c's ([evidence/v6d-merge-production-cloudflare.txt](evidence/v6d-merge-production-cloudflare.txt)) |
| `HOSTED_AI` | `"off"` (plain text) on the active version, as is `BETA_OPERATOR_LOG` |
| Hosted generation | Unavailable: `/api/models` answers `{"models":["scripted"]}` |
| What production serves | The page and every file it loads (20, counting its six preloaded fonts), compared with a default build of V6d's tree ([evidence/v6d-merge-production-served.txt](evidence/v6d-merge-production-served.txt)). 17 byte-identical; the page differs by its per-build ids and the names of two chunks, which are named as after #182's merge: the build-dependent difference recorded since D1.1b. V6d changed only the experimental and local-only builds |
| Default artifact | "30 files clean of 98 markers" on the default build; "20 files clean of 98 markers" over the files production serves |
| Local-only artifact | CI's isolation step on the merge commit, as above. The local demonstration passed 59 of 59. The local-only artifact is never deployed |
| Existing production corrections | F1's containment and #178's dialog and button rendering specs, read-only against the deployed site: 17 of 17 ([evidence/v6d-merge-production-corrections.txt](evidence/v6d-merge-production-corrections.txt)) |
| Production smoke | 31 passed, 1 failed: the clean-load test, with the Cloudflare Web Analytics beacon's `net::ERR_TUNNEL_CONNECTION_FAILED`, which this session's egress proxy refuses ([evidence/v6d-merge-production-smoke.txt](evidence/v6d-merge-production-smoke.txt)). The accepted environmental exception ([../d11b/ACCEPTANCE.md](../d11b/ACCEPTANCE.md), section 3); nothing was widened to hide it |
| No authority | No authority Worker (the scripts are `af-site`, `dspack-studio`, `dspack-studio-composer` and `regular-superhero`), no D1 database, no authority Durable Object namespace (the one namespace is `af-site`'s), no Workers route. The active version's bindings are `AI`, `ASSETS`, `BETA_OPERATOR_LOG`, `HOSTED_AI` and `PROPOSE_RATE_LIMIT` |

The experimental workspace was not activated publicly, and no authority was deployed.

**V6e, authorized:** long-journey organization, per [V6.0.md](V6.0.md) section 10 and criteria 21 to 23, with the
owner's directions:

- **Direct repositioning:** a Position section in the step's Inspector with the step's place and the total, Move to
  step N, Earlier and Later, and clear refusal of an invalid or out-of-range position. Step 18 to step 2 of twenty is
  one move. The selected step, its screen, its description, its action associations and all other journey data are
  kept; focus stays on the control used; the moved step is shown in Overview and the strip, and its new position
  announced. No Alt+Left, Alt+Right or other browser-reserved shortcut.
- **Overview reordering:** a clear Move action; the arrow keys choose the drop position while moving; Enter commits;
  Escape cancels without change; the current and proposed positions announced; a pointer drag with an unambiguous
  drop position; Move to… as the touch alternative. V5's keys outside a move. A drag never selects another document,
  activates a thumbnail or dispatches a screen action.
- **Storyboard continuation:** accurate counts of the steps beyond each end of the strip, the selected card kept whole,
  and no announcement repeating what the listbox already says.
- **The remembered step (O5):** across reloads, on this device only, by the step's identity, with removed steps,
  removed journeys and stale records handled safely; no shared persistence, synchronization, publication or approval
  change.

The model stays Overview, Storyboard, Screen and Walk through: no infinite canvas, zoom, pan, branching editor or new
navigation mode. The shared shell and Thumbnail are used; Tabs keeps its honest fallback. Its own draft PR with green
exact-head CI, the criteria closed, screens, the artifacts verified and its limitations; then a stop for acceptance.
After V6e, the items carried to the V6 close are consolidated into one bounded plan ([V6-CLOSE.md](V6-CLOSE.md)); the
close itself, F2, C5c, structured provenance, the conversion, save and restore, and portability are not started.

---

## 13. V6e integrated; the V6 close authorized

The owner accepted V6e at `850db47d905a5c514b26654777c6ff3513f342ed`, exact-head CI run 48665285319, with the documented
departures from V6.0 and the implementation of O5, and no further independent review at this checkpoint.

**The merge.** #184 merged by merge commit `ed8c481930110d7276941330a884d2a3412465d4`, whose tree equals the accepted
head's.

**Main CI on the merge commit** (run [48692860678](https://github.com/aestheticfunction/dspack-studio/actions/runs/48692860678); excerpt in [evidence/v6e-merge-main-ci.txt](evidence/v6e-merge-main-ci.txt)):

| Job | Result |
|---|---|
| `test` | Succeeded, none flaky. Composer's unit tests 1,277; the authority 418 passed, 3 skipped; composer-core 949. The replay suite 109 passed, 4 skipped; the smoke configuration (the default build) 81 of 81; agent mode 82; the experimental suite 749 passed, 3 skipped; the local demonstration 59. `check-default-artifact`: "30 files clean of 98 markers"; the isolation step: the local-only artifact carries all four runner markers, the deployable experimental artifact none |
| `protocol-p0` | Succeeded |
| `production-hosted-ai-off` | Succeeded |
| Workers Builds (`dspack-studio-composer`) | Succeeded |
| The V5 budget | Counts exactly 6 / 12 and 6 / 20 mounted; stage elements 531 / 831 and 598 / 1,368. Strip **1.06** and Overview **1.56**, both inside their watch ranges: row 7 of the performance watch ([V6.0.md](V6.0.md), section 16). Nothing recalibrated |

**Production.** The normal automatic deployment of the default Composer. Every check was read-only; nothing was changed
in Cloudflare.

| Check | Result |
|---|---|
| Deployment | One new deployment, `7f0be3c7-7a97-439d-8488-e78b6e18e2de` (2026-12-11 01:48 UTC), serving version `2fb7abe4-d824-446d-aea3-3b4d6a622c55` at 100%, triggered by its upload. The previous, `f51ba328`, was V6d's ([evidence/v6e-merge-production-cloudflare.txt](evidence/v6e-merge-production-cloudflare.txt)) |
| `HOSTED_AI` | `"off"` (plain text) on the active version, as is `BETA_OPERATOR_LOG` |
| Hosted generation | Unavailable: `/api/models` answers `{"models":["scripted"]}` |
| What production serves | The page and every file it loads (16, counting its six preloaded fonts), compared with a default build of the merge commit's tree, built in a separate clean worktree ([evidence/v6e-merge-production-served.txt](evidence/v6e-merge-production-served.txt)). 13 byte-identical; the page differs by its per-build ids and the names of two chunks, which are the files production has served since #182's merge: the build-dependent difference recorded since D1.1b. V6e changed only the experimental and local-only builds |
| Default artifact | "30 files clean of 98 markers" on the default build; "16 files clean of 98 markers" over the files production serves |
| Local-only artifact | CI's isolation step on the merge commit, as above. The local demonstration passed 59 of 59. The local-only artifact is never deployed |
| Existing production corrections | F1's containment and #178's dialog and button rendering specs, read-only against the deployed site: 17 of 17 ([evidence/v6e-merge-production-corrections.txt](evidence/v6e-merge-production-corrections.txt)) |
| Production smoke | 31 passed, 1 failed: the clean-load test, with the Cloudflare Web Analytics beacon's `net::ERR_TUNNEL_CONNECTION_FAILED`, which this session's egress proxy refuses ([evidence/v6e-merge-production-smoke.txt](evidence/v6e-merge-production-smoke.txt)). The accepted environmental exception ([../d11b/ACCEPTANCE.md](../d11b/ACCEPTANCE.md), section 3); nothing was widened to hide it |
| No authority | No authority Worker (the scripts are `af-site`, `dspack-studio`, `dspack-studio-composer` and `regular-superhero`), no D1 database, no authority Durable Object namespace (the one namespace is `af-site`'s), no Workers route. The active version's bindings are `AI`, `ASSETS`, `BETA_OPERATOR_LOG`, `HOSTED_AI` and `PROPOSE_RATE_LIMIT` |

The experimental workspace was not activated publicly, and no authority was deployed.

**The V6 close, authorized** after the integration is verified: the bounded plan in [V6-CLOSE.md](V6-CLOSE.md), in its
sequence, beginning with A1. The owner's four decisions, recorded in that plan's section 3 before implementation:

1. **One consolidated pull request**, groups A, B, C and D separately identifiable in its history; no intermediate
   acceptance unless a genuine architectural or product decision arises.
2. **WebKit:** Chromium-only verification here, with a concise manual Safari script for R2, B1 and the relevant
   interactions. Actual Safari verification is a Pilot A readiness requirement.
3. **Screen reader:** a concise VoiceOver script. Actual assistive-technology testing is a Pilot A readiness
   requirement; axe and live-region text assertions are not presented as equivalent to it.
4. **Baselines:** the new measured element counts with the existing 1.25 tolerance; mounted-thumbnail counts exact;
   the timing method and thresholds unchanged.

The close ends with its own draft pull request, green exact-head CI and a stop for the final independent review and
the owner's acceptance; it is not merged before that review. V6 is the last major visual milestone: no V7 is proposed
or begun without evidence from actual users. F2, C5c, structured provenance, the conversion, save and restore, catalog
expansion and portability are not started under this authorization.

## 14. The final V6 review accepted; C-1 to close

The owner accepted the independent final review of V6
([../v6-final-review/REVIEW.md](../v6-final-review/REVIEW.md), commit `2efce6c` on
`claude/af-composer-d1-critique-kt764z`; reviewed head #185 at `69183f474eafaeeba11b032206e9c41ceb050a62`, CI run
[48714068132](https://github.com/aestheticfunction/dspack-studio/actions/runs/48714068132)): its overall verdict and
its product assessment. The review is preserved unedited with its evidence and screens, and its provenance in
[../v6-final-review/PROVENANCE.md](../v6-final-review/PROVENANCE.md). Its ignored `evidence/out/` directory was
checked and is included (all 30 files).

**V6 is the final major visual milestone.** The visual direction is accepted, the existing Keep bar layout included. No
V7 is started and no settled design decision is reopened. V6 is recorded as closed subject to C-1's closure and the
final integration.

**The decisions:**

1. **C-1, the one condition, is corrected on #185** and only C-1: the notice's hover hold no longer survives a change of
   place, and begins only when the pointer moves over the notice
   ([V6-CLOSE-RECORD.md](V6-CLOSE-RECORD.md), section 11). Failing-first tests with real pointer presses cover keeping
   a short draft and a refused first draft; the control shows an intentional hover still holds the notice. The step is
   added to the Safari script.
2. **K is accepted as a documented limitation** and is not redesigned.
3. **N-1 to N-9 stay as nonblocking observations**, for evaluation with real users or with their functional work. None
   is implemented in this correction.
4. **The review's additions to the Safari, iOS and VoiceOver scripts are accepted** and made. Immediate browser checks
   are kept apart from the longer-term storage observations. No manual verification has been performed, and none is
   claimed.
5. **The Pilot A prerequisites stand:** structured provenance; F2 and renderer fidelity; screen-to-composition
   conversion, central to the product proposition, its priority kept within the agreed sequence; save and restore;
   appropriate model access; and real Safari, VoiceOver and iOS touch verification.
6. **An own project has no Playground or Agents destination** (N-9). That capability is evaluated during functional
   planning, without another visual milestone, and is not added in this pull request.

**Bounds.** One push of the correction, its records and the preserved review, then exact-head CI, then a stop for a
targeted independent acceptance of C-1. #185 is not merged until the owner authorizes it. No assertion weakened, no new
skip, and no governance, catalog, emitter or authority change; no paid inference; no public activation. Structured
provenance, F2, the conversion, save and restore, C5c and catalog expansion are not started.

## 15. V6 accepted, integrated and closed; functional planning

The owner accepted V6 and the C-1 correction at `c61a24bd4f0c4397cb123decaf7ff253fe858a75`, with the targeted
independent review of C-1 ([../v6-c1-review/REVIEW.md](../v6-c1-review/REVIEW.md), commit `ea9319e`) and no remaining
merge conditions.

**The merge.** #185 merged by merge commit `e3160cfba05e0be3b3447b697389dc8dcfeed7ca`, pinned to the accepted head;
its tree, `71298f1a…`, equals the accepted head's.

**The integration checks** are in [V6-CLOSURE.md](V6-CLOSURE.md), section 3, with their evidence in
`evidence/v6-close-merge-*.txt`: main CI (run 48789448679), the automatic production deployment, the default artifact,
what production serves, the production corrections (17 of 17), production smoke (31 of 32, the accepted beacon
exception), hosted AI off, no authority, and the experimental workspace not activated.

**Recorded at the owner's direction:**

1. **The C-1 review is preserved unedited** with its evidence and provenance under
   [../v6-c1-review/](../v6-c1-review/PROVENANCE.md), in this documentation increment; the accepted head was not changed
   to include it. Its ignored `evidence/out/` directory is included (all 13 files), and its 20 checksums verify.
2. **The new nonblocking observation, N-10:** focus falls to the page body when a notice joins the Keep bar while
   focus is inside it; the same before C-1's correction ([V6-CLOSURE.md](V6-CLOSURE.md), section 6). Step 6.7 of
   [V6-SAFARI.md](V6-SAFARI.md) records what Safari does.
3. **The integration run's performance**: row 8 of the performance watch ([V6.0.md](V6.0.md), section 16).
4. **V6 is the final major visual milestone.** No V7 is proposed; the visual redesign is not reopened. Visual
   refinements from here are driven by functional requirements or by actual user evaluation.

**Functional planning** follows, as the owner directed, prepared for the next checkpoint and not begun:

- the updated roadmap and its dependencies, [../functional/ROADMAP.md](../functional/ROADMAP.md), replacing
  [../v4/ROADMAP.md](../v4/ROADMAP.md);
- the bounded structured-provenance scope, [../functional/STRUCTURED-PROVENANCE.md](../functional/STRUCTURED-PROVENANCE.md);
- N-9 elevated to a product requirement and assessed alongside the conversion,
  [../functional/PROJECT-AGENTS.md](../functional/PROJECT-AGENTS.md).

No functional implementation begins until that checkpoint is accepted. No activation, authority deployment, paid
inference or further delegated review.

## 16. A1, structured provenance: the reviews, and C-A1-2

A1 is on aestheticfunction/dspack-studio#186, a draft, recorded in [../functional/A1.md](../functional/A1.md).

1. **The independent review of `14af99f`** (`10de1f1`) was accepted subject to C-A1-1, the replay attribution. The
   owner also authorized the mixed-version warning. Both were built in `f3e629e`, `ef4e815`, `5eab34b` and `46022c1`
   (A1.md, section 14); exact-head CI on `0256a79` passed (run 48857924596).
2. **The targeted review of `0256a79`** (`25a7917`, preserved unedited under
   [../a1-c-a1-1-review/](../a1-c-a1-1-review/PROVENANCE.md), its 41 checksums verified and its ignored `evidence/out/`
   included) was accepted. C-A1-1 is closed. Structured provenance, replay attribution, exact model-context
   deduplication and mixed-version save reconciliation are accepted.
3. **C-A1-2, the warning not reaching a sighted designer,** is corrected in one bounded batch (A1.md, section 15):
   - the default build says the warning on the turn's own focused "Saved as …" line, in view, as well as in the notice;
   - the experimental and local-only builds keep the save as the ordinary toast and show the whole warning in a notice
     of its own that stays until dismissed, takes no focus, and is raised again by each save that loses the record;
   - "Check what was saved" says both the save and the loss.
   Tests were written first (`52cda8c`); 12 of 15 new browser tests failed against `0256a79`'s code, and the three that
   passed are the compatible-agent controls. All 15 pass with the fix (`db397e9`).
4. **N-1** is accepted, with one regression test and one line in the record. **N-2 to N-5** remain nonblocking
   observations.
5. **Unchanged:** the provenance schema, the marker-attribution rule, governance (`r1a-3`), catalog, emitter,
   protocol, authority, approval, eligibility, discovery and publication. V6 remains closed.

A1 stops for targeted acceptance of C-A1-2. It is not merged, nothing is deployed, the experimental workspace is not
activated, and neither the Badge correction nor F2 has started.

## 17. A1 accepted, integrated and closed; the Badge correction authorized

The owner accepted the final targeted review of C-A1-2 at `edb7d4b`
([../a1-c-a1-2-review/REVIEW.md](../a1-c-a1-2-review/REVIEW.md)). C-A1-2 is closed and **A1 is accepted in full**.

**Before merging:** the accepted head `7daa49f13fa144d0d30c0926401324055c601793` was still #186's head, its base was
`main` at `e3160cf`, GitHub reported it mergeable, and its exact-head CI (run 48892419001) had passed every check.

**The merge.** aestheticfunction/dspack-studio#186 merged by merge commit
`7c57bcd72250fd8b07ab1c213f205fe8e27a0313`, pinned to the accepted head; its tree equals the accepted head's.

**The integration checks**, with their evidence in `../functional/a1-evidence/a1-merge-*.txt`:

| Check | Result |
|---|---|
| Main CI (run 48908463408) | `test`, `protocol-p0`, `production-hosted-ai-off` and the Workers Builds check passed. Unit tests: composer-core 1,019, Composer 1,320, agent 66, authority 418 (3 skipped). Browser suites: web 109 (4 skipped), smoke and product 83, agent mode 90, experimental 810 (3 skipped), local-only 59, experimental and local-only against the real agent 10 |
| Production deployment | Automatic, from the merge's version upload; the new version serves 100% of traffic |
| Default artifact | A clean build of `7c57bcd`: 30 files clean of all 98 markers. What production serves matches it apart from Next's module ids |
| Production smoke and corrections | 31 of 32, the one failure the accepted beacon exception; corrections 17 of 17 |
| Hosted AI | Off: `HOSTED_AI` is `off`, and `/api/models` offers only `scripted` |
| Authority | Absent: no D1 database, no authority Durable Object namespace, no routes |
| Local-only artifact | Only it carries the runner (`check-experimental-deploy`) |
| Experimental workspace | Not activated; its deploy workflow has not run |
| Performance watch | Row 9 ([V6.0.md](V6.0.md), section 16): strip 1.08, Overview 1.64, counts exact, in range |

**Recorded at the owner's direction:**

1. **The final review is preserved unedited** under [../a1-c-a1-2-review/](../a1-c-a1-2-review/PROVENANCE.md): its 52
   files identical to `edb7d4b`, its 51 checksums verified, its ignored `evidence/out/` included. It is carried in the
   next authorized PR, the Badge correction's, not in a documentation-only CI cycle.
2. **A1 is closed** here and in the roadmap ([../functional/ROADMAP.md](../functional/ROADMAP.md), section 7.6).
3. **The review's six observations, O-1 to O-6,** are recorded without being implemented
   ([../functional/A1.md](../functional/A1.md), section 16). The standing provenance warning's announcement is added to
   the VoiceOver script ([V6-VOICEOVER.md](V6-VOICEOVER.md), steps 4.3 to 4.5). The accepted mobile chrome limitation
   stays accepted.

**Authorized next: the Badge correction, A2-0,** as its own draft PR, separate from F2
([../badge-rendering/BADGE.md](../badge-rendering/BADGE.md)). F2's implementation, its emitter release and the
authority's pin change still need their own authorization. A3, A4, A5 and the P4 candidate stay connected in the
functional planning. No further V6 work or A1 refinement, paid inference, delegated agents, experimental activation
or authority deployment.

## 18. A2-0 accepted, integrated and closed; F2 authorized

The owner accepted A2-0, the Badge renderer correction, at `ee37c166335959248ff9edc69b299915d6427b0b`, with no further
independent review for a bounded correction ([../badge-rendering/BADGE.md](../badge-rendering/BADGE.md)).

**Before merging:** the accepted head was still #187's head, its base was `main` at `7c57bcd`, GitHub reported it
mergeable, and its exact-head CI (run 48912732407) had passed every check.

**The merge.** aestheticfunction/dspack-studio#187 merged by merge commit
`07b6cdf1ac16de861835c18805f774ceae00b9a0`, pinned to the accepted head; its tree equals the accepted head's.

**The integration checks**, with their evidence in `../badge-rendering/evidence/a20-merge-*.txt`:

| Check | Result |
|---|---|
| Main CI (run 48918516011) | `test`, `protocol-p0`, `production-hosted-ai-off` and the Workers Builds check passed. Unit tests: shadcn-renderers 51, composer-core 1,019, Composer 1,320, agent 66, authority 418 (3 skipped). Browser suites: web 109 (4 skipped), smoke and product 87, agent mode 90, experimental 810 (3 skipped), local-only 59, against the real agent 10. None failed or flaky |
| Production deployment | Automatic, from the merge's version upload; the new version serves 100% of traffic |
| Default artifact | A clean build of `07b6cdf`: 30 files clean of all 98 markers. Production serves the same files apart from the build-dependent ones (its pages, build manifests and entry chunks, which differ only by build id and module ids); its 26 fetched files are clean of the 98 markers, and its stylesheet carries the Badge rules |
| Production smoke | 31 of 32, the one failure the accepted beacon exception |
| Production corrections and Badge | 21 of 21: the canvas containment, dialog rendering and Badge rendering specs against production |
| Hosted AI | Off: `HOSTED_AI` is `off`, and `/api/models` offers only `scripted` |
| Authority | Absent: no D1 database, no authority Durable Object namespace, no routes |
| Local-only artifact | Only it carries the runner (`check-experimental-deploy`) |
| Experimental workspace | Not activated; its deploy workflow has not run |
| Performance watch | Row 10 ([V6.0.md](V6.0.md), section 16): strip 1.04, Overview 1.695, counts exact, in range. It completes the ten-merge watch; nothing recalibrated |

**Recorded at the owner's direction:**

1. **A2-0 is closed** here, in the roadmap ([../functional/ROADMAP.md](../functional/ROADMAP.md), section 7.7) and in
   [../badge-rendering/BADGE.md](../badge-rendering/BADGE.md), section 9.
2. **The omitted-variant limitation stays** for future catalog and renderer work, unchanged (BADGE.md section 7): a Badge
   with no variant draws as the neutral grey, not shadcn/ui's default.
3. **A separate rendering accessibility observation:** wireframe text on light canvases in the default build is faint.
   The wireframe renderer draws its text in `var(--fg, inherit)`, and the default build's page sets `--fg` to a light
   colour for its dark theme, so on Preview's white canvas the Progress wireframe's text measures about 1.2:1 to 1.3:1.
   The experimental canvases reset `--fg` and are not affected. Avatar's wireframe uses the same rule. It is recorded,
   not corrected: it does not reopen V6 or widen A2-0 (BADGE.md section 9).
4. **The performance watch's result** is recorded without recalibration (V6.0.md section 16, row 10).

**Authorized next: F2,** within F2.md and F2-IMPLEMENTATION.md, including F2-T2 (the emitter's release work, E1 to E7,
proposed as 0.10.0) and F2-T3 (the authority's toolchain pin and the prepared gates' verification), with targeted
independent acceptance of the emitter's release candidate before anything is published. F2's work reached a stop
condition before that checkpoint: lint refuses a property on a sub-component
([../f2/F2-IMPLEMENTATION.md](../f2/F2-IMPLEMENTATION.md), section 10). Nothing is published, and the decision is the
owner's. No C5c, catalog expansion, renderer consolidation, native Tabs, A3 or other functional work; no authority
deployment, experimental activation, paid inference or delegated agents.

## 19. F2 accepted, integrated and closed

The owner accepted the targeted S1 review (`ce26592`) and, with it, F2: every acceptance condition of the consolidated
review (`3c72efa`) is met, and no blocking or should-fix finding remains
([../f2/F2-IMPLEMENTATION.md](../f2/F2-IMPLEMENTATION.md), sections 16 to 18).

**Before merging:** #188 was still at the accepted head `f2f25322044a53c726779d3a05da91364228b4c5`, its base was `main`
at `07b6cdf`, GitHub reported it mergeable and clean, and its exact-head CI (run 49044558093) had passed `test`,
`protocol-p0` and the Workers Builds check (`production-hosted-ai-off` runs only on `main`). It had no reviews or review
comments, and nothing in its diff touches the Worker's configuration, the workflows, or the headers and redirects. Both
reviews' checksums verify. The pull request's description was corrected to attribute the Overview ratio 1.44 to the
author's local run and 1.67 to CI on `d736c06`.

**The merge.** aestheticfunction/dspack-studio#188 was marked ready and merged by merge commit
`afe90c16ce7262050c32153957435e099c4978ca`, pinned to the accepted head; its tree (`865d13f`) equals the accepted head's.

**The integration checks**, with their evidence in `../f2/evidence/merge/`:

| Check | Result |
|---|---|
| Main CI (run 49059567916) | Run 49059567916 passed `test`, `protocol-p0`, `production-hosted-ai-off` and the Workers Builds check. Unit tests: shadcn-renderers 107, composer-core 1,025, block-bench 305, Composer 1,360, agent 66, authority 418 (3 skipped). Browser suites: web 109 (4 skipped), smoke and product 120, agent mode 90, experimental 819 (5 skipped), local-only 59, against the real agent 10. None failed or flaky. Protocol P0 inspected: "baseline unchanged", every catalog check passes at both versions, the S3 interop validators pass |
| Production deployment | Automatic: the merge's Workers Build uploaded version `d3579040`, and deployment `b683dca9` serves it at 100% |
| Default artifact | A clean build of `afe90c1`: 30 files clean of all 98 markers. Production serves 22 of them byte for byte, including the renderer chunk with S1's wrapping footer and the stylesheet; the other 8 are the build-dependent pages, manifests and entry chunks. No experimental or local-runner marker in anything production serves |
| Production smoke | 31 of 32, the one failure the accepted beacon exception |
| Production corrections and F2 | 54 of 54 against production: F2's button spec (the six variants, focus, hover, pressed, disabled, forced colours, triggers, both delete confirmations, dispatch, S1 at 360, 390, 768 and 1440 px, a narrow drawing, long labels), canvas containment with its Astryx guards, dialog rendering and Badge rendering |
| Hosted AI | Off: `production-hosted-ai-off` passed ("Hosted generation is off"), `HOSTED_AI` is `off`, and `/api/models` offers only `scripted` |
| Authority | Absent: no D1 database, no authority Durable Object namespace, no routes |
| Local-only artifact and experimental workspace | Only the local-only artifact carries the runner; the experimental workspace is not activated, and its six-treatment Design system page is verified by main CI's experimental suite, not in production |
| Exhibits site | Unaffected: it deploys only by its manual workflow, last run 2026-08-04 |
| Performance watch | Strip 0.98, Overview 1.55, inside the 1.40 to 1.70 watch range and the 2.1 limit; mounted-thumbnail and element counts exact and unchanged; nothing recalibrated |

**Recorded at the owner's direction:**

1. **A2, F2, is closed** here, in the roadmap ([../functional/ROADMAP.md](../functional/ROADMAP.md), section 7.14) and in
   F2-IMPLEMENTATION section 18.
2. **The S1 review is preserved unedited** under `../f2-s1-review/`, its checksums verified.
3. **Deferred, unchanged:** Edit-mode artboard panning; a single label wider than a dialog; the inherited order-detail
   clipping at 360 px; the Overview performance watch; real Safari, iOS and VoiceOver validation (A8); the nested
   alert-dialog extraction limit; the concurrent withdrawal test; broader component coverage.

**Next: A3,** which receives its own authorization. Nothing in it has started; no experimental activation, hosted AI,
paid inference, emitter or generator change, catalog expansion or C5c.

## 20. A3 accepted, integrated and closed

The owner accepted the targeted corrections review (`b1a0bc6`) and, with it, A3: the independent review (`bb07ca9`)
had accepted the architecture, scope, mapping, governance, I1, D1 and artifact isolation, and the corrections S1 to S4,
N1, N2 and N5 are resolved with no blocking or should-fix finding ([../functional/A3.md](../functional/A3.md), sections
19 and 20). C1 is an optional nit, carried to A4 as a regression requirement.

**Before merging:** #189 was still at the accepted head `b6c665216ebfd2697826f60bd61492f2e624ba0d`, its base `main` at
`afe90c1`, mergeable and clean, with exact-head CI (run 49121746858) passed. No rulesets or review threads; nothing in
its diff touches the authority's source, the loader, the schema, a runtime version, a manifest, the lockfile, a lock,
the emitter, the generator, a workflow or the Worker's configuration. Both reviews' checksums verify.

**The merge.** aestheticfunction/dspack-studio#189 was marked ready and merged by merge commit
`3f1bc85a5bfbb8a41fb76ad647c36c780fa6ad18`, pinned to the accepted head; its tree (`f643bdd`) equals the accepted head's.

**The integration checks**, with their evidence in `../functional/a3-evidence/merge/`:

| Check | Result |
|---|---|
| Main CI (run 49129553154) | Passed `test`, `protocol-p0`, `production-hosted-ai-off` and the Workers Builds check. Unit tests: composer-core 1,073, Composer 1,422, authority 421 (3 skipped). Browser suites: web 109 (4 skipped), smoke and product 120, agent mode 90, experimental 855 (5 skipped), local-only 59, against the real agent 10. None failed or flaky. Protocol P0 inspected: "baseline unchanged"; the S3 interop validators pass |
| Production deployment | Automatic: the merge's Workers Build uploaded version `6a568c80`, and deployment `85d27703` serves it at 100%, with bindings and settings identical to `d3579040`'s |
| Default artifact | A clean build of `3f1bc85`: 30 files clean of all 104 markers, byte-identical to `main`'s build apart from build-dependent files. Production serves 22 of them byte for byte; the other 8 are the build-dependent pages, manifests and entry chunks, the entry chunks the same as at F2's closure. No conversion, provenance, experimental or local-runner marker in anything production serves |
| Production smoke | 31 of 32, the one failure environmental: the beacon exception, with Chromium's own favicon request answering 404 |
| Production rendering | 54 of 54: F2's button spec, canvas containment, dialog rendering and Badge rendering |
| Hosted AI | Off: `production-hosted-ai-off` passed on `main`, `HOSTED_AI` is `off`, and `/api/models` offers only `scripted` |
| Authority | Absent: no D1 database, no authority Durable Object namespace, no routes |
| Experimental workspace | Not activated; A3's behaviour is verified by main CI's experimental suite at A2UI 0.9.1 and 1.0, not in production |
| Performance watch | Strip 0.99, Overview 1.65, inside the 1.40 to 1.70 watch range and the 2.1 limit; counts exact; nothing recalibrated |

**Recorded at the owner's direction:**

1. **A3 is closed** here, in the roadmap ([../functional/ROADMAP.md](../functional/ROADMAP.md), section 7.18) and in
   A3.md section 20.
2. **The corrections review is preserved unedited** under `../a3-corrections-review/`, its checksums verified.
3. **Carried to A4, within its scope:** individual data-field binding tracking, declared versus bound data, accurate
   per-field and per-action feedback, C1, no clearing of unrelated requirements, actionable data-field guidance in
   place of A3's fixed-text lines, agent-supplied data kept apart from collected input, and native shadcn/ui typed input
   revisited after A4 and before A5's scenarios are final.
4. **Deferred, unchanged:** the compound-component identity model; real Safari, iOS and VoiceOver (A8); the inherited
   responsive limits; password safeguards; broader catalog coverage; N3 and N7 to N9; the items deferred at F2's closure.

**Next: A4,** which receives its own authorization. Nothing in it has started; no experimental activation, hosted AI,
paid inference, emitter or generator change, catalog expansion, C5c or native shadcn/ui typed input.

## 21. A4 accepted, integrated and closed

The owner accepted the final targeted review of SF1 (`e62cd19`, ACCEPT, no blocking or should-fix finding) and, with it,
A4: designer-authored data fields and bindings in compositions ([../functional/A4.md](../functional/A4.md), sections 20
to 22). The independent review (`c353ce7`) and the corrections review (`0262839`) had found S1, S2, SF1 and the optional
O1 to O7; S1, S2, SF1, O1, O3 and O4 are corrected and accepted, O2, O5 and O7 deferred, and O6 retained for the
accessibility validation. A3's C1 is fixed in A4 and held through every review.

**Before merging:** #190 was still at the accepted head `73a5b8f1db46fa167f44c6aef9f8bf75aa6e0cde`, its base `main` at
`3f1bc85`, mergeable and clean, with exact-head CI (run 49193867886) passed; `production-hosted-ai-off` skipped there, as
on every pull request. No rulesets, reviews or review threads; nothing in its diff touches the authority's source, the
schema, the loader, a runtime version, a manifest, the lockfile, a lock, the emitter, the generator, a workflow or the
Worker's configuration. All three reviews' checksums verify (44, 66 and 47).

**The merge.** aestheticfunction/dspack-studio#190 was marked ready and merged by merge commit
`caae8dee134c3c8217b68485177b2aeeeb6dcba2`, pinned to the accepted head; its parents are `3f1bc85` and `73a5b8f`, and
its tree (`42ab805`) equals the accepted head's.

**The integration checks**, with their evidence in `../functional/a4-evidence/merge/`:

| Check | Result |
|---|---|
| Main CI (run 49216089083) | Passed `test`, `protocol-p0`, `production-hosted-ai-off` and the Workers Builds check. Unit tests: composer-core 1,104, Composer 1,462, authority 421 (3 skipped). Browser suites: web 109 (4 skipped), smoke and product 120, agent mode 90, experimental 883 (5 skipped) with A4's spec at A2UI 0.9.1 and 1.0, local-only 59, against the real agent 10. None failed or flaky. Protocol P0 inspected: “baseline unchanged”, its fail counts the recorded upstream conformance rows; the S3 interop validators pass |
| Production deployment | Automatic: the merge's Workers Build uploaded version `72489375`, and deployment `c55b9003` serves it at 100%, with bindings and settings identical to `6a568c80`'s |
| Default artifact | A clean build of `caae8de`: 30 files clean of all 112 markers, byte-identical to `main`'s build apart from build-dependent files. Production serves 22 of them byte for byte, and its build manifests byte for byte under its own build id; the rest are the pages and entry chunks, the entry chunks the same as at F2's and A3's closures. No data-field authoring, conversion, experimental or local-runner marker in anything production serves |
| Production smoke | 31 of 32, the one failure environmental: the beacon exception, with Chromium's own favicon request answering 404 |
| Production rendering | 54 of 54: F2's button spec, canvas containment, dialog rendering and Badge rendering |
| Hosted AI | Off: `production-hosted-ai-off` passed on `main`, `HOSTED_AI` is `off`, and `/api/models` offers only `scripted` |
| Authority | Absent: no D1 database, no authority Durable Object namespace, no routes |
| Experimental workspace | Not activated; A4's behaviour is verified by the exact-head and main CI experimental suites at A2UI 0.9.1 and 1.0, not in production. It is not publicly available |
| Performance watch | Strip 1.01, Overview 1.58, inside the 1.40 to 1.70 watch range and the 2.1 limit (the exact-head run's 1.74 was above the watch range, below the limit); counts exact; nothing recalibrated |

**Recorded at the owner's direction:**

1. **A4 is closed** here, in the roadmap ([../functional/ROADMAP.md](../functional/ROADMAP.md), section 7.22) and in
   A4.md section 22.
2. **The final review is preserved unedited** under `../a4-sf1-review/`, its tree and 47 checksums verified; the two
   earlier reviews remain byte-identical.
3. **Carried, unchanged:** inherited repeat-item collisions; in-place editing of declared fields; a stop-repeating
   control; fallback and conditional binding; repeating elements with declared actions or typed inputs; true or false
   as text; shadcn/ui table text; native shadcn/ui typed inputs and their password safeguards; the inherited canvas
   and Inspector wording (I1, I2); the deferred designer-experience findings; the responsive and performance watch;
   broader component coverage.
4. **Retained under O6 and A8:** the guidance before Apply is not announced to assistive technology; the sticky approval
   bar obscures keyboard-focused controls at 360 and 390 px, **to be resolved and verified before Pilot A readiness**;
   Safari, real iOS and VoiceOver.
5. **For A5, recorded and not implemented:** agent-supplied data conforms to declared types and constraints; schema-valid
   data does not guarantee expansion; missing optional data alone does not establish failure; governed expansion and
   refusal are authoritative; an unused field is not a defect; checks and approval do not establish fitness for every
   agent task; an authored draft is not thereby eligible; existing project, version and governance boundaries hold.
   Native shadcn/ui typed input and shadcn/ui table text remain separate owner decisions before A5's scenarios are final.

**Next: A5,** which receives its own authorization. Nothing in it has started; no experimental activation, hosted AI,
paid inference, emitter or generator change, catalog expansion, C5c or native shadcn/ui typed input.

## 22. A5 accepted, integrated and closed

The owner accepted the final independent review of N1 (`e5a93de`, ACCEPT, no blocking or should-fix finding) and, with
it, A5: an own project's Agents and its governed simulation, option P1 with PG-1 to PG-5
([../functional/A5.md](../functional/A5.md), sections 13 to 15). The independent review (`be412f1`) found B1, B2, S1 to
S7 and the optional O1 to O7; the corrections review (`2fcc96d`) accepted B1, B2, S2 to S7 and O1, and S1 except one
residual, N1, which was then corrected. The two optional coverage observations NO1 and NO2 are recorded without
implementation.

**Before merging:** #191 was still at the accepted head `4c1f2d9541c63a98a0b780dd565058ab17ab14d8`, its base `main` at
`caae8de`, mergeable and clean, with no review threads and exact-head CI (run 49403288757) passed;
`production-hosted-ai-off` skipped there, as on every pull request. Nothing in its diff touches `packages/`, the lockfile,
a manifest, a workflow, the Worker's configuration, the authority, the protocol baselines or the performance thresholds.
Every review's checksums verify (125, 104 and 52, and the earlier 32, 16, 44, 66 and 47).

**The merge.** aestheticfunction/dspack-studio#191 was marked ready and merged by merge commit
`4e634939c8ece0b92caf88f51d32eb8d93fca369`, pinned to the accepted head; its parents are `caae8de` and `4c1f2d9`, and
its tree (`4b6585b4`) equals the accepted head's.

**The integration checks**, with their evidence in `../functional/a5-evidence/merge/`:

| Check | Result |
|---|---|
| Main CI (run 49432101601) | Passed `test`, `protocol-p0`, `production-hosted-ai-off` and the Workers Builds check. Unit tests: composer-core 1,104, Composer 1,506, authority 421 (3 skipped). Browser suites: web 109 (4 skipped), smoke and product 120, agent mode 90, experimental 925 (5 skipped) with A5's journeys and lifecycle spec at A2UI 0.9.1 and 1.0, local-only 59, against the real agent 10. None failed or flaky. Protocol P0 inspected: "baseline unchanged", its fail counts the recorded upstream conformance rows; the S3 interop validators pass |
| Production deployment | Automatic: the merge's Workers Build uploaded version `a38036ec`, and deployment `3b60f0df` serves it at 100%, with bindings and settings identical to `72489375`'s |
| Default artifact | A clean build of the merged tree: 30 files clean of all 123 markers, with the same file names as A4's merged build. Production serves 22 of them byte for byte, and its build manifests byte for byte under its own build id; the rest are the pages and entry chunks, the entry chunks the same as at F2's, A3's and A4's closures. No A5, A4, A3, experimental or local-runner marker in anything production serves |
| Production smoke | 31 of 32, the one failure environmental: the proxy refuses Cloudflare's analytics beacon |
| Production rendering | 54 of 54: F2's button spec, canvas containment, dialog rendering and Badge rendering |
| Hosted AI | Off: `production-hosted-ai-off` ran and passed on `main`, `HOSTED_AI` is `off`, and `/api/models` offers only `scripted` |
| Authority | Absent: no D1 database, no authority Durable Object namespace, no routes |
| Experimental workspace | Not activated; A5's behaviour is verified by the exact-head and main CI experimental suites at A2UI 0.9.1 and 1.0, not in production. It is not publicly available |
| Performance watch | Strip 0.96, Overview 1.59, inside the 1.40 to 1.70 watch range and the 2.1 limit (the exact-head run's 1.77 was above the watch range, below the limit); counts exact; nothing recalibrated |

**Recorded at the owner's direction:**

1. **A5 is closed** here, in the roadmap ([../functional/ROADMAP.md](../functional/ROADMAP.md), section 7.26) and in
   A5.md section 15.
2. **The final review is preserved unedited** under `../a5-n1-review/`, its tree and 52 checksums verified; the earlier
   reviews remain byte-identical.
3. **Carried, unchanged:** R9's complete agent-facing input contract, a prerequisite for P4 and external consumption;
   the native shadcn/ui typed-input and table-text decisions; the shared `DiscoveryPanel` refresh; OA (with D2), OB,
   OC, OD, N2, OT, NO1 and NO2; O2 to O7, I1 to I4, D1 to D3; the performance watch and every other recorded deferral.
4. **Retained under O6 and A8:** the sticky approval bar obscures keyboard-focused controls at 360 and 390 px, **to be
   resolved and verified before Pilot A readiness**; unannounced guidance and the live region after recovery; Safari,
   real iOS and VoiceOver.
5. **Not authorized by the closure:** live agent selection, external consumption, publication, action execution or
   consequential commitments.

**Next: A6,** which receives its own authorization. Nothing in it has started; no experimental activation, hosted AI,
authority provisioning, package publication or paid inference.

## 23. A6a accepted, integrated and closed

After A5's closure the owner took save and restore's decisions PA-1 to PA-4 and authorized A6a alone: the reader's
compatibility notice, PORTABILITY.md's P4 ([../functional/A6a.md](../functional/A6a.md)). Its independent review
(`e85a527`) required one targeted revision, S1: a second import with compositions under the same project name left the
default build's disclosure off screen on a phone. The owner authorized S1's minimal correction alone. The final targeted
review (`e73be0a`, ACCEPT, no blocking or should-fix finding) accepted it, and with it A6a.

**Before merging:** #192 was still at the accepted head `88f686e9fb2671806a1230b793448ee8de67fa46`, its base `main` at
`4e63493`, mergeable and clean, with no review threads and exact-head CI (run 49539439323) passed, protocol P0
"baseline unchanged"; `production-hosted-ai-off` skipped there, as on every pull request. Nothing in its diff touches
`packages/`, the lockfile, a manifest, a workflow, the Worker's configuration, the authority, the protocol baselines or
the performance thresholds. The final review's 87 files and 86 checksums verify; the original review is byte-identical
to `e85a527`, and every earlier review is unchanged.

**The merge.** aestheticfunction/dspack-studio#192 was marked ready and merged by merge commit
`1f44d45da86ffbfd03ed718382764ec550b4c27b`, pinned to the accepted head; its parents are `4e63493` and `88f686e`, and
its tree (`4e29e971`) equals the accepted head's.

**The integration checks**, with their evidence in `../functional/a6a-evidence/closure/`:

| Check | Result |
|---|---|
| Main CI (run 49564063998) | Passed `test`, `protocol-p0`, `production-hosted-ai-off` and the Workers Builds check. Unit tests: composer-core 1,104, Composer 1,517, authority 421 (3 skipped); typecheck passed. Browser suites: web 109 (4 skipped), smoke and product 131 with A6a's default spec, agent mode 90, experimental 932 (5 skipped) with A6a's experimental spec, local-only 59, against the real agent 10. None failed or flaky. Default artifact clean of 123 markers; local-only isolation holds. Protocol P0 inspected: "baseline unchanged", its fail counts the recorded upstream conformance rows; the S3 interop validators pass. Strip 1.13, Overview 1.66, inside the watch range (the exact head's 1.73 was above it, below the limit); nothing recalibrated |
| Production deployment | Automatic: the merge's Workers Build uploaded version `ce724afc`, and deployment `00a28c84` serves it at 100%, with bindings and settings identical to `a38036ec`'s |
| Default artifact | **Changed, as A6a intends.** Production serves the merged tree's default build: chunk 414 (the reader and the disclosure) and the webpack runtime that names it are new; every other file name is as at A5, the entry chunks included. Its pages equal the local build's apart from build-dependent values and the edge's analytics beacon. The P4 sentence is served in chunk 414 alone. No experimental, A3, A4, A5 or local-runner marker in anything production serves; the scan is clean of all 123 markers |
| A6a in production | A6a's default spec against the live site, 11 of 11, with synthetic files: an ordinary import without a disclosure; a populated section disclosed, under a new identity, with nothing else changed and no claim of restoring; the disclosure on screen after repeated same-name imports at 390 and 320 px; an ordinary import after a populated one moving nothing; an export still without compositions |
| Production smoke | 31 of 32, the one failure environmental: the proxy refuses Cloudflare's analytics beacon |
| Production rendering | 54 of 54 |
| Hosted AI | Off: `production-hosted-ai-off` ran and passed on `main`, `HOSTED_AI` is `off`, and `/api/models` offers only `scripted` |
| Authority | Absent: no D1 database, no authority Durable Object namespace, no routes |
| Experimental workspace | Not activated; the experimental warning is verified by the exact-head and main CI experimental suites, not in production |

**Recorded at the owner's direction:**

1. **A6a is closed** here, in the roadmap ([../functional/ROADMAP.md](../functional/ROADMAP.md), section 7.29) and in
   A6a.md section 17. **Its notice shipped before A6's writer (PA-4).**
2. **The final review is preserved unedited** under `../a6a-corrections-review/`, its tree and 86 checksums verified;
   the earlier reviews remain byte-identical.
3. **Carried into A6, not implemented:** A6a.md section 12 and its qualifications Q1 to Q5; A3's conversion record as
   it is, and the rewriting of its `project` on restore.
4. **Carried, unchanged:** R9 before P4 and external consumption; the native shadcn/ui typed-input and table-text
   decisions; P3 and P5; O6/A8, including the sticky approval bar at 360 and 390 px, screen-reader announcements (the
   repeated identical disclosure among them), Safari, real iOS and VoiceOver; every A5 and earlier optional, inherited
   and deferred finding; the Overview performance watch.

**Next: A6 proper,** which begins with a separate, read-only architectural reconciliation under its own authorization.
Nothing in it has started; no experimental activation, hosted AI, authority provisioning, package publication or paid
inference.

## 24. A6.1 accepted, integrated and closed

After A6a's closure, A6's read-only architectural reconciliation (`2e8f105`) proposed three increments. The owner
adopted its direction and decisions A6-D1 to A6-D19, with qualifications, and authorized A6.1 alone: foundations,
truthful and safe states that exist today ([../functional/A6-DECISIONS.md](../functional/A6-DECISIONS.md);
[../functional/A6.1.md](../functional/A6.1.md)). Its independent review (`4055ad9`) required targeted revisions: F-1,
the duplicate write of a finalized version this build cannot open (blocking), S-1, the registry helper's result for a
write it cannot confirm, and S-2, an unsupported attribution of a CI failure. The owner authorized those three alone.
The final targeted review (`e8ee0fe`, ACCEPT, no blocking or should-fix finding) accepted them, and with them A6.1.

**Before merging:** #193 was still at the accepted head `33c870b1a150ee4cc84468deffb7409e1c49fa65`, its base `main` at
`1f44d45`, mergeable and clean, with no reviews or review threads. Exact-head CI (run 49664553880) failed three
experimental tests on its first attempt and passed on its second; protocol P0 "baseline unchanged";
`production-hosted-ai-off` skipped there, as on every pull request. No file outside `docs/` changed after `5cb1ddb`, and
nothing in the diff touches `packages/`, the lockfile, a workspace manifest, a workflow, the authority, the runner, the
protocol baselines or the performance thresholds. The final review's 56 files and 55 checksums verify; the original
review is byte-identical to `4055ad9` (95 files, 94 checksums), and every earlier review is unchanged.

**The merge.** aestheticfunction/dspack-studio#193 was marked ready and merged by merge commit
`b0815a4af501150509f36ed8f4028bd027f08ea9`, pinned to the accepted head; its parents are `1f44d45` and `33c870b`, and
its tree (`31032699`) equals the accepted head's.

**The integration checks**, with their evidence in `../functional/a6-1-evidence/closure/`:

| Check | Result |
|---|---|
| Main CI (run 49697165826) | Passed `test`, `protocol-p0`, `production-hosted-ai-off` and the Workers Builds check. Unit tests: composer-core 1,104, Composer 1,611, authority 421 (3 skipped); typecheck passed; the prepared gates match their lock; the independent agent 190 of 190. Browser suites: web 109 (4 skipped), smoke and product 131, agent mode 90, experimental 946 (5 skipped) with A6.1's spec, local-only 59, against the real agent 10. None failed or flaky. Default artifact clean of 123 markers; experimental and local-only isolation hold. Protocol P0: "baseline unchanged", its fail counts the recorded upstream conformance rows; the S3 validators pass. Strip 1.07, Overview 1.61, inside the watch range; nothing recalibrated |
| Production deployment | Automatic: the merge's Workers Build uploaded version `095857fd`, and deployment `02187a2f` serves it at 100%, with bindings and settings identical to `ce724afc`'s |
| Default artifact | **Unchanged in content.** Production serves the merged tree's default build, every file name as at A6a's closure; its pages equal the local build's apart from build-dependent values and the edge's analytics beacon. No A6.1 wording, writer or registry helper, and no experimental, A5 or local-runner marker in anything production serves; the scan is clean of all 123 markers |
| A6.1 in production | **Not present and not exercised.** A6.1 is experimental only; its acceptance rests on the experimental artifact, its CI and the two independent reviews |
| Production smoke | 31 of 32, the one failure environmental: the proxy refuses Cloudflare's analytics beacon |
| Production rendering | 54 of 54 |
| A6a's default build | A6a's default spec against the live site, 11 of 11 |
| Hosted AI | Off: `production-hosted-ai-off` ran and passed on `main`, `HOSTED_AI` is `off`, `/api/models` offers only `scripted`, and `/api/propose` is refused before any provider call |
| Authority | Absent: no D1 database, no authority Durable Object namespace, no routes |

**Recorded at the owner's direction:**

1. **A6.1 is closed** here, in the roadmap ([../functional/ROADMAP.md](../functional/ROADMAP.md), section 7.33) and in
   A6.1.md section 17. Its experimental functionality is implemented and independently accepted, and not activated in
   production. A6.2 and A6.3 have not begun.
2. **The final review is preserved unedited** under `../a6-1-corrections-review/`, its tree and 55 checksums verified;
   the earlier reviews remain byte-identical.
3. **The dispositions:** F-1, S-1 and S-2 accepted as corrected; the S-1 prerequisite for A6.3 mandatory (an unconfirmed
   registry commit never directly authorizes deletion of staged project content); the two optional mutation-coverage
   gaps recorded and deferred, with the accepted tests unchanged.
4. **The CI history is kept in full**, including the two failed first attempts (A6.1.md section 17.6; the logs in
   `../a6-1-corrections-review/ci/`). None of the four failures has an established cause; two match the signature of an
   inherited disclosure race, and the eligible Sample card missing from Agents at A2UI 1.0 has been seen twice.
5. **A pre-Pilot A reliability checkpoint is recorded, not authorized:** CI failure-artifact collection; the intermittent
   Sample Agents presentation at A2UI 1.0; the inherited disclosure test race; the unexplained stage-height failure; the
   two optional F-1 coverage gaps.
6. **Carried, unchanged:** the six before-A6.2 decisions and the six before-A6.3 checkpoints; R9 before P4 and external
   consumption; the native shadcn/ui typed-input and table-text decisions; P3 and P5; PROJECT-AGENTS P3 and P4; C5c;
   O6/A8's accessibility and real-device obligations; every retained A6.1 finding; the Overview performance watch.

**Next: A6.2,** which requires a separate product-owner decision checkpoint and then its own implementation
authorization. Nothing in it has started; no experimental activation, hosted AI, authority provisioning, package
publication or paid inference.

## 25. A6.2 accepted, integrated and closed

After A6.1's closure, A6.2's architecture checkpoint (`0268b9b`) was accepted with all six decisions, A6.2-D1 to
A6.2-D6, with qualifications ([../functional/A6-DECISIONS.md](../functional/A6-DECISIONS.md), section 8). A6.2 alone was
authorized: the portable file contract, the pure saver, the strict validator and the stage-zero restore planner, as
unexposed pure functions ([../functional/A6.2.md](../functional/A6.2.md)).

Its independent review (`adf2b09`) returned ACCEPT, with SF-1 (parser normalization of travelling definitions) and
SF-2 (four record corrections) should-fix. The owner resolved both before merging, adding the fixed-point requirement
to A6.2-D4 (A6-DECISIONS.md, section 9). The final targeted review (`85399eb`, ACCEPT) accepted them, and with them
A6.2.

**Before merging**, #194 met every condition:
- it was still at the accepted head `8f482f5768d280eb46682e8b16e1941ff4535650`, with its base `main` at `b0815a4`;
- it was mergeable and clean, with no reviews or review threads;
- both correction CI runs (49813653026 at `d5ef1ed`, 49823270219 at `8f482f5`) passed on attempt 1, with protocol P0
  "baseline unchanged";
- nothing outside `docs/` changed after `d5ef1ed`;
- the final review's 32 files and 31 checksums verify, the original review is byte-identical to `adf2b09` (70 files,
  69 checksums), and every earlier review and both architecture records are unchanged;
- production served `095857fd`.

**The merge.** aestheticfunction/dspack-studio#194 was marked ready and merged by merge commit
`fbe5a5ec873183c512ba8c423c8b03e8059b4cda`, pinned to the accepted head. Its parents are `b0815a4` and `8f482f5`, and
its tree (`70402178`) equals the accepted head's.

**The integration checks**, with their evidence in `../functional/a6-2-evidence/closure/` and
`../functional/a6-2-evidence/main-ci-failure/`:

| Check | Result |
|---|---|
| Main CI (run 49863271135), attempt 1 | **Failed:** one block-bench test, `live/dry-run.test.ts`, timed out (5,450 ms against vitest's 5,000 ms default), and every later step of `test` was skipped. `protocol-p0` ("baseline unchanged", the S3 validators passing), `production-hosted-ai-off` (ran on `main`, 20 rounds) and Workers Builds passed. Closure stopped; the evidence is preserved unchanged |
| Main CI, attempt 2 | The owner authorized exactly one rerun of the failed job. **Passed every step.** Units: Composer 1,883 (A6.2 272), composer-core 1,104, authority 421 (3 skipped), block-bench 305. Typecheck passed; the prepared gates match their lock; the independent agent 190 of 190; S3 interop 4 of 4. Browser suites: web 109 (4 skipped), smoke and product 131, agent mode 90, experimental 946 (5 skipped), local-only 59, against the real agent 10; none failed or flaky. Default artifact clean of 123 markers; experimental and local-only isolation hold. Strip 1.07; Overview 1.71, above the watch range and below the limit; nothing recalibrated |
| The timeout's cause | **Not established.** The merge changed nothing block-bench uses. Earlier CI times were 2.3 to 3.7 s; alone, about 0.7 s. The rerun's success erases nothing |
| Production deployment | Automatic: the merge's Workers Build uploaded version `8135182a`, and deployment `ca948f8a` serves it at 100%, with bindings and settings identical to `095857fd`'s |
| Default artifact | **Unchanged in content.** Its pages equal the merged build's apart from build-dependent values and the edge's analytics beacon. No A6.2 module, experimental, A5 or local-runner marker is in anything production serves; the scan is clean of all 123 markers |
| A6.2 in production | **Not present and not exercised.** The functions are unexposed; their acceptance rests on the independent reviews, the tests, the regression evidence and artifact isolation |
| Production smoke | 31 of 32, the one failure environmental: the proxy refuses Cloudflare's analytics beacon, and Chromium's own favicon request answers 404 |
| Production rendering | 54 of 54 |
| A6a's default build | A6a's default spec against the live site, 11 of 11 |
| Hosted AI | Off: `HOSTED_AI` is `off`, `/api/models` offers only `scripted`, and `/api/propose` is refused before any provider call |
| Authority | Absent: no D1 database, no authority Durable Object namespace, no routes |

**Recorded at the owner's direction:**

1. **A6.2 is closed** here, in the roadmap ([../functional/ROADMAP.md](../functional/ROADMAP.md), section 7.36) and in
   A6.2.md section 19.
   - The portable file contract is implemented and independently accepted.
   - The pure functions remain unexposed.
   - No Save or Restore interaction exists.
   - A6.3 has not begun.
2. **The final review is preserved unedited** under `../a6-2-corrections-review/`, with its tree and 31 checksums
   verified. The earlier reviews remain byte-identical.
3. **The dispositions:**
   - SF-1 and SF-2 are accepted.
   - O-5 (only the first non-fixed-point version is named) is recorded and deferred.
   - O-6 is resolved: every candidate, correction and main CI run is distinguished (A6.2.md section 19.6).
4. **The pre-Pilot A reliability checkpoint** gains a sixth item: the block-bench dry-run timeout on `main`, an
   observed failure with an unestablished cause. It is recorded, not authorized.
5. **Carried, unchanged:**
   - all seven before-A6.3 checkpoints, with the mandatory registry commit-uncertainty rule and the disclosure of every
     saver qualification before download;
   - R9 before P4 and external consumption; P3 and P5; PROJECT-AGENTS P3 and P4; C5c; catalog expansion;
   - the native shadcn/ui typed-input and table-text decisions;
   - O6/A8's accessibility and real-device obligations;
   - every retained A6.1 and A6.2 finding;
   - the Overview performance watch.

**Next: A6.3,** which requires a separate architectural reconciliation, product-owner decisions and then its own
implementation authorization. Nothing in it has started. No experimental activation, hosted AI, authority
provisioning, package publication or paid inference.

## 26. A6.3a accepted, integrated and closed

After A6.2's closure, A6.3's architectural reconciliation (`64587c7`) was accepted with the owner's qualifications, and
its fourteen decisions, A6.3-D1 to A6.3-D14, were taken. A6.3 was split in two (A6.3-D13), and A6.3a alone was
authorized: promotion-record safety, the fail-closed promotion gate (D6) and protected promotion writers (D7), in the
experimental workspace ([../functional/A6-DECISIONS.md](../functional/A6-DECISIONS.md), section 11;
[../functional/A6.3a.md](../functional/A6.3a.md)).

Its independent review (`7b080a2`) returned TARGETED REVISIONS REQUIRED: F-1 (a stale tab's promote or discard dropped
provenance it held) and F-2 (connected Send transmitted a version the local gate refuses) material, F-3 to F-6 small.
The owner authorized bounded corrections with a narrow L-4 extension (A6-DECISIONS.md, section 12), then a supplemental
correction for R-1, New composition and Convert a screen through the same check (section 13). The final independent
review (`3637a97`, ACCEPT) accepted them, and with them A6.3a.

**Before merging**, #195 met every condition:
- it was still at the accepted head `217464fbe490de75ed7ab6cfd1558a935cb74cf7`, with its base `main` at `fbe5a5e`;
- it was mergeable and clean, with no reviews or review threads;
- every one of its eleven CI runs passed on attempt 1, among them 50192325528 at `5575b61` (the last commit that
  changes code or tests) and 50201282011 at the accepted head, with protocol P0 "baseline unchanged";
- nothing outside `docs/` changed after `5575b61`;
- the final review's 57 files and 56 checksums verify, the original review is byte-identical to `7b080a2` (69 files,
  68 checksums), and every earlier review and the architecture records are unchanged;
- production served `8135182a`.

**The merge.** aestheticfunction/dspack-studio#195 was marked ready and merged by merge commit
`e2ecfde444dac1baed658836c1b78b8d59c0d600`, pinned to the accepted head. Its parents are `fbe5a5e` and `217464f`, and
its tree (`89ed0aa4`) equals the accepted head's.

**The integration checks**, with their evidence in `../functional/a6-3a-evidence/closure/`:

| Check | Result |
|---|---|
| Main CI (run 50277902691) | **Passed on its first attempt, every step.** Units: Composer 2,058, composer-core 1,104, authority 421 (3 skipped), block-bench 305. Typecheck passed; the prepared gates match their lock; the independent agent 190 of 190; S3 interop 4 of 4. Browser suites: web 109 (4 skipped), smoke and product 131, agent mode 90, experimental 1,002 (5 skipped), local-only 69, against the real agent 10; none failed or flaky. Default artifact clean of 123 markers; experimental and local-only isolation hold. Strip 1.06; Overview 1.64, inside the watch range. `protocol-p0` "baseline unchanged", the S3 validators passing; `production-hosted-ai-off` ran on `main` (20 rounds) and passed; Workers Builds passed. Nothing rerun |
| Production deployment | Automatic: the merge's Workers Build uploaded version `7907a785`, and deployment `cd6501a0` serves it at 100%, with bindings and settings identical to `8135182a`'s |
| Default artifact | **Unchanged in content.** 26 of production's 29 served files are byte-identical to what `8135182a` served; the three pages equal the merged build's apart from build-dependent values and the edge's analytics beacon. Clean of all 123 markers; no A6.3a marker, experimental workspace, A5 or local-runner string in anything production serves |
| A6.3a in production | **Not present and not exercised.** It is experimental only; its acceptance rests on the independent reviews, the tests, the negative controls, the regression and connected evidence, and artifact isolation |
| Production smoke | 31 of 32, the one failure environmental: the proxy refuses Cloudflare's analytics beacon, and Chromium's own favicon request answers 404 |
| Production rendering | 54 of 54 |
| A6a's default build | A6a's default spec against the live site, 11 of 11 |
| Hosted AI | Off: `HOSTED_AI` is `off`, `/api/models` offers only `scripted`, and `/api/propose` is refused before any provider call |
| Authority | Absent: no D1 database, no authority Durable Object namespace, no routes |

**Recorded at the owner's direction:**

1. **A6.3a is closed** here, in the roadmap ([../functional/ROADMAP.md](../functional/ROADMAP.md), section 7.40) and in
   A6.3a.md section 20.
   - Promotion-record safety is implemented and independently accepted.
   - It is experimental only, and nothing was activated.
   - A6.3b has not begun.
2. **The final review is preserved unedited** under `../a6-3a-corrections-review/`, with its tree and 56 checksums
   verified. The earlier reviews remain byte-identical.
3. **The dispositions:**
   - F-1 to F-6, the narrow L-4 extension, L-5 under F-2 and R-1 are accepted as corrected.
   - O-1 and O-2 (two mutants no test detects; the code is correct) are recorded as optional test-hardening
     opportunities.
   - O-3 (the stale refusal names another tab or window as the cause) is recorded as a deferred UX refinement.
   - I-1 to I-6 are retained.
4. **Carried, unchanged:**
   - the seven A6.3b reconciliation checkpoints, with the mandatory registry commit-uncertainty rule and the disclosure
     of every saver qualification before download;
   - the pre-Pilot A reliability checkpoint's six items, recorded, not authorized;
   - L-2, a required, separately authorized pre-Pilot authorization-safety obligation;
   - every retained A6.1, A6.2 and A6.3a finding; O6/A8's accessibility and real-device obligations;
   - the existing performance thresholds and the Overview watch, its excursions recorded.

**Next: A6.3b,** which requires a focused reconciliation of the owner's qualifications and then its own implementation
authorization. Nothing in it has started. No experimental activation, hosted AI, authority provisioning, package
publication or paid inference.

## 27. A6.3b accepted, integrated and closed

After A6.3a's closure, the owner authorized A6.3b strictly within the accepted architecture and decisions: persistence,
recovery and the Save and Restore experience, in the experimental workspace
([../functional/A6-DECISIONS.md](../functional/A6-DECISIONS.md), section 15; [../functional/A6.3b.md](../functional/A6.3b.md)).

Its independent review (`756311c`) returned TARGETED REVISIONS REQUIRED: F-1 (Save a copy did not apply RD-5's
fail-closed rule) material, F-2 (no test pinned the saver's notes before the download) and F-3 (a restore that threw left
a busy status and no alert) not material. The owner authorized F-1 to F-3 only, accepted N7's synchronization correction
and the one-showing recovery visibility limitation for Pilot, and deferred O-1 to O-7 (A6-DECISIONS.md, section 16). The
targeted independent review (`5a90040`, ACCEPT) accepted the corrections, and with them A6.3b.

**Before merging**, #196 met every condition:
- it was still at the accepted head `14d14c3293a0840213657921256ab9eaf4e8df95`, with its base `main` at `e2ecfde`;
- it was mergeable and clean, with no reviews or review threads;
- run 50453912394 at the accepted head, the first after `58888a5` (the last commit that changes code or tests), passed
  on attempt 1 with protocol P0 "baseline unchanged"; of its five runs, the one failure (`a51cdd4`, N7) was investigated
  and corrected before the review;
- nothing outside `docs/` changed after `58888a5`;
- the final review's 66 files and 65 checksums verify, the first review is byte-identical to `756311c` (70 files,
  69 checksums), and every earlier review and the governing records are unchanged;
- production served `7907a785`.

**The merge.** aestheticfunction/dspack-studio#196 was marked ready and merged by merge commit
`c899d6f01413b13849b7f3bf026018955d73060c`, pinned to the accepted head. Its parents are `e2ecfde` and `14d14c3`, and
its tree (`1497617c`) equals the accepted head's.

**The integration checks**, with their evidence in `../functional/a6-3b-evidence/closure/`:

| Check | Result |
|---|---|
| Main CI (run 50499066120, attempt 1) | **Passed on its first attempt, every step.** Units: Composer 2,300, composer-core 1,104, authority 421 (3 skipped), block-bench 305. Typecheck passed; the prepared gates match their lock; the independent agent 190 of 190; S3 interop 4 of 4. Browser suites: web 109 (4 skipped), smoke and product 131, agent mode 90, experimental 1,077 (5 skipped), local-only 69, against the real agent 10; none failed or flaky. Default artifact clean of 135 markers; experimental and local-only isolation hold. Strip 1.00; Overview 1.65, inside the watch range. `protocol-p0` "baseline unchanged", the S3 validators passing; `production-hosted-ai-off` ran on `main` (20 rounds) and passed; Workers Builds passed. Nothing rerun |
| Production deployment | Automatic: the merge's Workers Build uploaded version `c5ba85c6`, and deployment `48470200` serves it at 100%, with bindings and settings identical to `7907a785`'s |
| Default artifact | **Unchanged in content.** 26 of production's 29 served files are byte-identical to what `7907a785` served; the three pages equal the merged build's apart from build-dependent values and the edge's analytics beacon. Clean of all 135 markers; no A6.3b marker, experimental workspace, A5 or local-runner string in anything production serves |
| A6.3b in production | **Not present and not exercised.** It is experimental only; its acceptance rests on the independent reviews, the tests, the negative controls, the regression evidence and artifact isolation |
| Production smoke | 31 of 32, the one failure environmental: the proxy refuses Cloudflare's analytics beacon, and Chromium's own favicon request answers 404 |
| Production rendering | 54 of 54 |
| A6a's default build | A6a's default spec against the live site, 11 of 11 |
| Hosted AI | Off: `HOSTED_AI` is `off`, `/api/models` offers only `scripted`, and `/api/propose` is refused before any provider call |
| Authority | Absent: no D1 database, no authority Durable Object namespace, no routes |

**Recorded at the owner's direction:**

1. **A6.3b is closed** here, in the roadmap ([../functional/ROADMAP.md](../functional/ROADMAP.md), section 7.43) and in
   A6.3b.md section 23.
   - Persistence, recovery and the Save and Restore experience are implemented and independently accepted.
   - They are experimental only, and nothing was activated.
   - Every increment of A6 is now closed. The next roadmap increment has not begun.
2. **The final review is preserved unedited** under `../a6-3b-corrections-review/`, with its tree and 65 checksums
   verified. The earlier reviews remain byte-identical.
3. **The dispositions:**
   - F-1 to F-3 are accepted as corrected.
   - The remaining exception handling in Finish restoring and Remove what was copied (the final review's R-1) is a
     **required pre-Pilot recovery UX obligation**, separate from the pre-Pilot A reliability checkpoint.
   - The "Saved a copy" sentence after the screens-and-journeys file (U-1) is a deferred UX refinement.
   - U-2, T-1 and T-2 are recorded as optional; O-1 to O-7 stay deferred; N7 and the one-showing limitation stay
     accepted for Pilot.
4. **Carried, unchanged:**
   - the pre-Pilot A reliability checkpoint's six items, recorded, not authorized;
   - L-2, a required, separately authorized pre-Pilot authorization-safety obligation;
   - every retained A6.1, A6.2, A6.3a and A6.3b finding and limitation; A8's accessibility and real-device obligations,
     R28 and N29 among them;
   - the existing performance thresholds and the Overview watch, its excursions recorded.

**Next:** the next roadmap increment requires its own authorization. Nothing in it has started. No experimental
activation, hosted AI, authority provisioning, package publication or paid inference.
