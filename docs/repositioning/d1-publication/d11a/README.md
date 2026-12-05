# D1.1a: a truthful workspace and a first success

**Status: accepted and integrated.** The final independent review of the remediation (ACCEPT) is preserved in [../d11a-review/remediation-review/](../d11a-review/remediation-review/); the owner accepted it, and PR #163 was merged at the accepted head `7932e2d` (merge commit `5bc4eff`) and verified on `main` and in production ([ACCEPTANCE.md](ACCEPTANCE.md)). Nothing reaches an authority and nothing simulates one: the public Composer and its default build are unchanged, and no authority, registry, protocol, deployment or infrastructure was touched. The first independent designer-first review is preserved in [../d11a-review/](../d11a-review/); its two conditions and the authorized refinements are corrected as recorded in [REMEDIATION.md](REMEDIATION.md). Sections 1 to 9 below describe D1.1a as reviewed, with the owner's later decisions noted where they apply. The human walkthrough in [WALKTHROUGH.md](WALKTHROUGH.md) needs the owner's authorization.

| | |
|---|---|
| Base | `main` at `8e86b83` (the merged D1 planning record, #162) |
| Head | `7932e2d`, accepted and merged as `5bc4eff` ([ACCEPTANCE.md](ACCEPTANCE.md)) |
| Plan | [../PLAN.md](../PLAN.md), section 3.1 (items 1 to 12) and section 4 (AC1 to AC36) |
| Walkthrough | [WALKTHROUGH.md](WALKTHROUGH.md): six uncoached goals, comprehension questions, observation sheet (revised after the review) |
| Independent review | [../d11a-review/](../d11a-review/): ACCEPT WITH CONDITIONS, preserved unedited with its provenance |
| Final review | [../d11a-review/remediation-review/](../d11a-review/remediation-review/): ACCEPT, on the remediation alone, preserved unedited with its provenance |
| Acceptance | [ACCEPTANCE.md](ACCEPTANCE.md): the owner's acceptance, the integration and the production verification |
| Remediation | [REMEDIATION.md](REMEDIATION.md): conditions C1 and C2, the authorized copy refinements, the accepted deviations, the deferred refinements and the D1.1b requirements carried forward |
| Screens | [screens/](screens/): before and after at 1440, 820 and 390 px |

## 1. What changed, by plan item

| # | Item | What a designer now sees | Where |
|---|---|---|---|
| 1 | Compact version and status | One version picker whose rows carry each version's standing; one status sentence of at most two clauses, which opens the Publish panel; draft status and checks in their own clauses ("Draft on this device · checks pass"). The version radios, the "Not approved" disclosure and the overlapping inspector sentences are gone. The checks pill left the version bar: it now sits with the canvas tools and reports only the example on screen, never the version's standing | `library.tsx` (version bar) |
| 2 | One contextual primary action | Beside the status sentence at every panel state: Create draft, Run checks, Show what fails, Show what's left, Resolve from the block (n), Approve for A2UI x…, Restore approval…, or none while checks run or a draft already exists | `library.tsx` (`primary`) |
| 3 | The Publish panel, device-only | This version; Approval (on this device, per A2UI version); Publishing and agents: "Not published. Publishing needs a connected authority, and this workspace isn't connected to one." No publication control. On a screen that commits something, the confirmation-step rule, with no review status claimed. "How a version reaches agents" is a closed explanation, not status | `library.tsx` (`tabpanel-publish`) |
| 4 | Local and sample approval wording | "Approved in the sample" and "Approved on this device for A2UI x", everywhere an approval appears: status sentence, picker, Publish panel, notices, the Agents view and the Playground. Never a bare "Approved" where its source matters, never "a person approved" for a sample version | `library.tsx`, `playground.tsx`, `discovery-panel.tsx` |
| 5 | Scope | One label at every width: "Astryx sample · This device only" | `library.tsx` (`scope-label`) |
| 6 | One navigation | Inside the Library, the open project's navigation, chip, Export, example banner and notice are not rendered; they return when the project is shown again | `app/composer.tsx` (experimental build only) |
| 7 | Segments | Compositions, Playground, Agents: a group inside the one navigation, not a second one. Agents replaces the left panel's Agents tab, labelled as a local evaluation on this device | `library.tsx`, `discovery-panel.tsx` |
| 8 | Corpus as reference material | "Reference corpus" in the Compositions panel; its component is unchanged | `library.tsx`, `corpus.tsx` (unchanged) |
| 9 | The A2UI version in approval | The A2UI selector leaves the header and becomes a preview control (version bar, canvas toolbar, Playground toolbar or Agents view, by width and view). The approve action, its dialog and its result each name the A2UI version | `library.tsx`, `playground.tsx` |
| 10 | The sample world | Hotel search v2 and Hotel results v3 and v4 added, built as the authority's test candidates are, approved in the sample; a fresh profile completes "Reserve a hotel" with no editing and no approval. Hotel search v1 keeps its member number and its refusal. The packaged Hotel results v2 draft is not loaded; a device version that collides with the sample is kept and named | `sample-world.ts`, `runtime.ts`, `device-data.ts` |
| 11 | Stale copy | The structure-editing-unavailable sentences (R16), the withdrawn "Approved" badge (R17), "Start anyway" (R21), "Coming next" (moved into the Publish panel) are gone; the private-input sentence does not teach hiding the field (R22, section 7) | `library.tsx`, `playground.tsx`, `discovery-panel.tsx` |
| 12 | Keyboard, accessibility, responsive | Picker, status and action are consecutive Tab stops within 10 of the skip link at every width; dialogs and sheets contain focus and return it; 44 px targets on narrow screens; no horizontal overflow; panel buttons end the bar at every width; on a phone the status sentence wraps inside its own pill before the action leaves its row, so the canvas never moves with the sentence's length or the platform's text metrics | `library.tsx` |

Also corrected while testing: the Playground no longer says a version was "approved after this run started" for a run on an older version that was already superseded when the run began (it compared with the newest version instead of the one available at the start); the note now survives a visit to the Library and Start again.

## 2. Explicitly not done

As the plan excludes: the runner; any authority connection or client; Send for approval; server approval, publication, withdrawal or restoration; any publication control; any simulated server state; the Agents view per group and key; credentials and groups; review requests; step pinning; draft execution in the Playground; project-scoped persistence; any authority, registry, protocol, deployment or infrastructure change; the default-build cleanup (O9). The EPIPE oversized-request race remains a separate maintenance task. No participant was contacted. No model call, subagent or paid inference was used.

## 3. Acceptance criteria

Every D1.1a criterion from [../PLAN.md](../PLAN.md), section 4. "Spec" names the browser test that asserts it; the new focused tests are in `e2e/composer-d11a.spec.ts`, which runs at A2UI 0.9.1 and 1.0.

| AC | Result | Evidence |
|---|---|---|
| AC1 | **Met** | One label, "Astryx sample · This device only", at 1440, 820 and 390 (measured). No send or publish control; the Publish panel says why. `composer-d11a`: "AC1, AC29"; `composer-playground`: "fresh device (D1.1a, AC1)" |
| AC9 | **Met** | No control offers to review, certify or mark a step; the only sentence about it says approval does not cover a review. `composer-d11a`: "AC9", over every workspace control's accessible name |
| AC10 | **Met** | Every approval on screen says "in the sample" or "on this device", through every tab of every version, a draft, its approval and the Agents view. `composer-d11a`: "AC10"; `composer-library` (`approvedWhere`) |
| AC13 | **Met** | `git diff 8e86b83 -- apps/authority packages` is empty: `apps/authority/src`, `confirmation-contracts.ts` and every package are unchanged. No boundary-test allowlist changed |
| AC14 | **Met, one recorded deviation** | Picker, status sentence and primary action are consecutive stops, 10 from the skip link at 1440, 1280, 1024, 820 and 390, approved and draft, inspector open or closed (before: 85 at 1440 with the inspector open, 29 closed). On a phone's or tablet's first visit, 11: the guide's own entry (section 5, D1). Dialog is modal, keeps focus, Escape returns it. Axe: no finding at 1440, 820 and 390 in the Library, a draft's Publish panel and the dialog. `composer-d11a`: the four "AC14" tests |
| AC15 | **Met at 1280; at 390 met with the guide hidden, 362 on a first visit** | Canvas frame top, approved and draft: 1280 × 800, 176 (bound 200; before 172). 390 × 844, 340 with the guide hidden (aim 340; before 412) and 362 on a first visit (before 460). No horizontal scroll at 1440, 1280, 820 or 390. Section 4; `composer-library`: the 1280 and 390 layout tests; `composer-d11a`: "AC15, AC28: … whatever the text metrics", which widens the sentence and the action past the row's spare room and holds the frame where it was |
| AC17 | **Met** | A fresh profile completes "Reserve a hotel" with no editing and no approval; sample versions read "Approved in the sample"; Hotel search v1 reads as not usable by agents with its private-input reason. `composer-playground`: "fresh device"; `composer-d11a`: "AC17"; `first-run.test.ts` |
| AC18 | **Met** | Hotel results v3 and v4 hash to the confirmation registry's exact entries; a drift fails. `sample-world.test.ts`: both "AC18" tests |
| AC24 | **Met** | With a project open: one scope label and one navigation landmark at 1440, 820 and 390; no project navigation, chip, Export, banner or notice (before: the project's chip and banner beside the Library). The 1440 screen is pixel-identical to the Library with no project open. `composer-d11a`: "AC24" at three widths |
| AC26 | **Met (device)** | "Approve for A2UI 0.9.1…", "Approve v5 on this device for A2UI 0.9.1?", and the result notice each name the version, at 0.9.1 and 1.0. `composer-d11a`: "AC14, AC26" |
| AC27 | **Met** | One status sentence and the Publish panel; the Design and Checks tabs, the toolbar and the canvas tools say nothing about standing, approved or draft. `composer-d11a`: "AC27". Interpretation in section 5, I2 |
| AC28 | **Met** | The primary action stays on the title's line in every panel configuration at 1440, 1280, 1024, 820 and 390. `composer-library`: "toolbar state matrix"; at 390 the action also keeps the status sentence's row when text is wider than here (`composer-d11a`: "AC15, AC28") |
| AC29 | **Met** | "Not published. Publishing needs a connected authority, and this workspace isn't connected to one." No publication control and no simulated server state. `composer-d11a`: "AC1, AC29" (exact text) |
| AC30 | **Met** | Every existing experimental suite passes at 0.9.1 and 1.0, with only the expectations listed in section 8 changed |
| AC31 | **Met** | At 390 no workspace or header target is under 44 px (before: 4). At 820 the toolbar, tabs, chips, picker, status and action are 44 px; the 4 smaller targets are the global header's brand and three links, unchanged from before and outside AC31's list. `composer-library`: "phone controls are 44 px targets" |
| AC32 | **Met** | 1280 × 800: 78.1% with Compositions open, 73.4% with the Inspector open (before: the same). `composer-library`: "1280 px: one side panel at a time" and the toolbar matrix |
| AC33 | **Met** | A device version numbered like a sample version is kept, never overwritten, and the Library names the sample versions it kept out. `sample-world.test.ts`: "AC33"; `composer-d11a`: "AC33" |
| AC34 | **Met** | The packaged sidecar and Hotel search v1 are byte-identical; v1 keeps its member number. `sample-world.test.ts`: "AC34"; the existing pins |
| AC35 | **Met** | `check-default-artifact`: 30 files clean of 85 markers, nine of them new for D1.1a ("This device only", "Publishing needs a connected authority", "Approved in the sample", the new test ids) |
| AC36 | **Met** | "Reference corpus" opens from the Compositions panel; its surfaces equal the emitted `emit.astryx.json` surfaces. `composer-d11a`: "AC36"; `composer-p2b` |

## 4. Measurements

Measured in Chromium against the before build (the experimental artifact built at `34872aa`, whose application code is identical to the base `8e86b83`; only documents changed between them) and the after build, fresh profile, every `/api` request refused. The method is the plan's: the top of the canvas frame (decisions 26 and 30), and Tab presses from the focused skip link. Raw values: [screens/before-measurements.json](screens/before-measurements.json) and [screens/after-measurements.json](screens/after-measurements.json).

| Measure | Before | After | Target |
|---|---|---|---|
| Frame top, 1280 × 800, approved and draft | 172 | 176 | ≤ 200 |
| Frame top, 390 × 844, guide hidden, approved and draft | 412 | **340** | toward 300, aim ≤ 340 |
| Frame top, 390 × 844, first visit | 460 | 362 | as above |
| Frame top, 820 × 1180 (guide hidden / first visit) | 308 / 308 | 290 / 310 | none set |
| Frame top, 1440 × 900 | 172 | 176 | none set |
| Tab stops, skip link to the next action, 1440, inspector open | 85 | **10** | ≤ 10 |
| Tab stops, the same, inspector closed | 29 | 10 | ≤ 10 |
| Tab stops, first visit at 820 and 390 | not measured | 11 (the guide's entry) | ≤ 10 |
| Canvas share at 1280, Compositions / Inspector open | 78.1% / 73.4% | 78.1% / 73.4% | ≥ 60% |
| Canvas share at 1440, Compositions / Inspector open | 80.6% / 56.9% | 80.6% / 56.9% | none set |
| Scope labels at 1440 / 820 / 390 | 1 / 0 / 0 ("Astryx sample") | 1 / 1 / 1 | exactly 1 |
| Navigation landmarks in the Library | 1, plus the project's chip, Export and banner when a project is open | 1, nothing of the project's | 1 |
| Header height at 1440 / 820 / 390 | 59 / 121 / 209 | 59 / 121 / 147 | none set |
| Targets under 44 px at 390 | 4 | 0 | 0 |
| Horizontal overflow at 1440, 1280, 820, 390 | none | none | none |
| Playground, first visit | "Cannot run yet. Hotel search has no version agents can use", with "Start anyway" | "Reserve a hotel" ready; completes with no editing or approval | completes |
| Page errors | none | none | none |

What lies above the frame at 390 × 844, first visit: the header's links (44 px), the scope row with the guide's entry (22 px label, 44 px row), the segments (46), the version bar's two rows (picker and panel buttons 44; status and action 44), the example chips (48) and the canvas tools (checks and the A2UI preview control, 44). With the guide hidden the scope row shrinks and the frame starts at 340.

### Screens

Fresh profile, every `/api` request refused, deviceScaleFactor 2. All in [screens/](screens/).

| What | Before | After |
|---|---|---|
| The Library, first visit, 1440 / 820 / 390 | `before-library-first-open-{1440,820,390}.jpg` | `after-library-first-open-{1440,820,390}.jpg` |
| The version bar, guide hidden, panels closed | (the version radios, in the first-visit screens) | `after-library-bar-{1440,820,390}.jpg` |
| A project open, then the Library | `before-project-open-library-{1440,390}.jpg` | `after-library-project-open-1440.jpg` (identical to the first visit) |
| A draft and where its standing is said | `before-draft-inspector-1440.jpg` | `after-draft-ready-to-approve-1440.jpg` |
| The Publish panel, a sample version | none existed | `after-publish-{1440,390}.jpg` |
| Approving a draft: the dialog and the result | none | `after-approve-dialog-1440.jpg`, `after-approved-on-this-device-1440.jpg` |
| Hotel search v1, the private-input refusal | none | `after-private-refusal-1440.jpg` |
| The Playground, first visit | `before-playground-first-visit-{1440,820,390}.jpg` | `after-playground-first-visit-{1440,390}.jpg` |
| The Playground, "Reserve a hotel" completed | could not run | `after-playground-completed-1440.jpg` |
| Agents | a left-panel tab | `after-agents-{1440,390}.jpg` |
| The reference corpus | a destination button | `after-corpus-1440.jpg` |

## 5. Deviations and interpretations

Where a target is not fully met, the measured result and the reason are given; no measurement method was changed.

**D1. One Tab stop over on a phone's or tablet's first visit (AC14).** At 820 and 390, before the guide has been opened or hidden, the guide's own entry ("New here? Try the guide") sits on the scope row, ahead of the version picker in reading order, so the primary action is the 11th stop. In every other case, at every width, it is the 10th. The entry is the phone's only way into the guide, which lives in the Compositions drawer, and it is what a first-time visitor is most likely to want. The alternative is to move it into the version bar after the primary action, as a compact Guide button: that meets 10 at the cost of a less visible first-run entry and a narrower title at 390. The test (`composer-d11a`: "AC14, first visit") holds the deviation to exactly that one stop. **Accepted by the owner as a bounded, observed deviation, not a revised target** ([REMEDIATION.md](REMEDIATION.md), section 4).

**D2. The frame starts at 362 px on a phone's first visit (AC15).** With the guide hidden it starts at 340, which meets the aim; on the first visit, the guide's entry is a 44 px target on the scope row and the frame starts 22 px lower. Every row above the frame is a 44 px target row except the scope label (section 4). The bound "no lower than today's 460" holds in both cases. **Accepted by the owner as a bounded, observed deviation** ([REMEDIATION.md](REMEDIATION.md), section 4), as are 350 px with the longest status sentence on a returning profile and 373 px with both.

**D3. The frame starts 4 px lower at 1280 and 1440 (176, before 172).** The version bar is 54 px high, with the 42 px picker, the status sentence and the primary action on one row, where the version radios stood. It stays within the 200 px bound.

**Interpretations, recorded for review:**

- **I1. The checks pill moved.** It left the version bar for the canvas tools and reports only the example on screen ("Passes the design rules", "Not shown, as expected", "Not shown", "Preview · not checked"), never the version's standing. For a withdrawn version it now says "Not shown" (it said "Approval withdrawn", repeating the status sentence). The version's checks appear in the status sentence's second clause for a draft ("Draft on this device · checks pass") and in the Checks tab.
- **I2. "One sentence and one panel" (AC27).** The status sentence and the Publish panel state the standing of the version on screen. The picker's rows and the Compositions list also carry each version's standing, so that one can be chosen; they are indexes of every version, not statements about the one on screen. The Design and Checks tabs, the toolbar and the canvas tools say nothing about standing. When nothing can be drawn because a version's approval was withdrawn, the canvas explains the empty frame ("Approval withdrawn on this device", with what to do); that is the reason for an empty canvas, as the refusal of an example is, not a second status line.
- **I3. "Approved versions" as a set.** In sentences about a set ("v4 and every other approved version stay available", "the sample's approved versions"), "approved" is not qualified, because each member is qualified where it is listed. Every approval of a particular version says "in the sample" or "on this device" (AC10).
- **I4. Tab stops from the skip link.** As the plan states it: the skip link focused, then Tab, without activating the link (activating it moves focus to the main region and shortens the count). Before and after were measured the same way.
- **I5. Panel buttons last at narrow widths.** At 820 and 390 the Compositions and Inspector buttons come after the primary action in reading order, though they are drawn on the bar's first row beside the picker, so that the picker, status and action are consecutive stops. At wider widths they were already last.
- **I6. A device version that collides with the sample.** It is kept and the sample version of that number is not loaded; the Compositions list names which sample versions were kept out (AC33). Nothing is renumbered.
- **I7. The global header at 820.** Its brand and three links are 34 px high (23 px for the brand), as before. AC31 lists the toolbar, tabs and chips at 820; the header's links are outside D1.1a and unchanged.

## 6. Regression results

All local and synthetic: every `/api` request refused, no model, authority or server called.

| Suite | Result |
|---|---|
| Unit tests (`pnpm test`, every workspace) | composer 873 / 873, composer-core 937 / 937, authority 417 passed and 3 skipped (as on the base), every other package green. One `apps/agent` test timed out at 5.5 s against its 5 s limit while a build ran beside it; alone, `apps/agent` passes 59 / 59. D1.1a does not touch `apps/agent` |
| Experimental workspace units (`vitest run experimental`) | 462 / 462, including `sample-world.test.ts` (AC18, AC33, AC34) and `first-run.test.ts` (AC17) |
| Typechecks (`pnpm -r typecheck`) | pass |
| Default build and isolation check (`pnpm --filter composer build`) | pass: 30 files clean of 85 markers |
| Browser, `composer-experimental` (A2UI 0.9.1), every spec | **264 / 264** passed |
| Browser, `composer-experimental-a2ui-1.0`, its specs | **113 passed, 1 skipped** by design (AC17's private-input check runs at 0.9.1 only). The first full run had one failure: the 390 px layout test measured the canvas frame before it was mounted, a race in its helper that is the same on the base (the checks can report before the canvas mounts the frame). The helper now waits for the frame; its thresholds are unchanged. Alone the test passed 6 / 6 before the change; the full 1.0 run then passed |
| Browser, both projects, with CI's text metrics (`--font-render-hinting=full`) | **377 passed, 1 skipped**, the same as with this repository's own metrics. Both failures CI reported on the earlier heads reproduce on the previous build this way |
| CI on the exact head | see the pull request |

The browser runs use the experimental build of this head, four workers, traces off.

**What CI found, and the correction.** On the first two heads CI failed two tests that passed here: the 390 px layout test at A2UI 1.0 (the frame at 390, not 340 or above) and the 390 px governed-case comparison (Hotel results "three", 84 pixels up to 4 levels apart between its 0.9.1 and 1.0 pages). Both had one cause, and it was the product's, not the tests'. CI's Chromium draws hinted text slightly wider: "Approved on this device for A2UI 1.0" and "Create draft" together come out 13 px wider than here, and the phone's version bar had 10 px to spare. So the action moved onto a third row of its own and the canvas moved 50 px down. Launching Chromium here with full font hinting reproduced both failures exactly.

On a phone, the status sentence now gives way, as it already did on wider bars. It wraps inside its own 44 px pill, keeping each "·" with the word before it and every A2UI version's name whole; only where lines may break changes, never the words. The action keeps its row whatever the sentence's length or the platform's text metrics. A new test (`composer-d11a`: "AC15, AC28: … whatever the text metrics") widens the sentence and the action by the row's spare room plus 24 px. It requires the action, the bar and the frame to stay where they were. It failed on the previous build at both A2UI versions and passes now. No threshold and no other test changed.

The longest sentence belongs to a version not approved for the previewed A2UI version: "Approved in the sample for A2UI 0.9.1 · not for A2UI 1.0". On a phone it now takes three lines beside "Approve for A2UI 1.0…", and the frame starts at 350 px (390 before this correction).

## 7. Private inputs: the local evaluation and the authority (R22, decision 53)

Two rules meet on Hotel search v1, and D1.1a keeps both, worded so that neither is mistaken for the other:

- **The authority** (`composer-core` discovery readiness, `private-input-unsupported`) never offers agents a screen that asks for a private value, masked or not. The status sentence and the Publish panel give the accepted R22 sentence: "It asks for a private value (member number). Agents can't be offered screens that do." It does not suggest hiding or masking the field as a way to agents; `eligibility.test.ts` forbids that wording.
- **The device's own eligibility** (`composer-core` safety rules, decision 53) lets a simulated agent on this device use a version whose private input is masked. Where that applies, the Publish panel says so in its own note, scoped to this device: "Simulated agents on this device may use it here; an authority never offers agents a screen that asks for one." Where it does not, the note says only that a version that doesn't ask for a private value can be offered to agents.

No rule changed. Whether the local evaluation should follow the authority's stricter rule is a question for D1.1b, recorded here and not decided.

## 8. Intentionally superseded test expectations

Only expectations that D1.1a changes on purpose were updated; no test was skipped, quarantined or weakened. Each spec's change, in the order of the plan's items:

| Spec | What it expected before | What it expects now | Item |
|---|---|---|---|
| `composer-library` | Version radios, the destination buttons Library / Playground / Corpus, Hotel results v1 as the default, the packaged v2 draft, the version's standing in the Design tab, the checks pill as status | The picker, the segments, v4 (the sample's newest) as the default, a draft made from the version on screen, standing in the status sentence and the Publish panel, the pill as the example's outcome | 1, 2, 3, 7, 10 |
| `composer-authoring` | Hotel search v1 → v2 drafts; "stays approved and unchanged"; the stale-check sentence | v2 → v3 (v2 is the sample's); "stays approved in the sample and unchanged"; "It is not checked as it is now…" | 4, 10 |
| `composer-playground` | A refusal on the first visit; Hotel results v1; destination buttons; the A2UI selector's own row below the segments at 390 | "Reserve a hotel" ready on a fresh device; v4; the segments; the selector's row inside the Playground toolbar; the newer-version note qualified "on this device" | 4, 7, 9, 10 |
| `composer-p2b`, `composer-p2b-review`, `composer-p2b-default` | The header's A2UI select; approvals unqualified; the Corpus destination | The selector as a preview control; "approved in the sample for A2UI 0.9.1"; the corpus from the Compositions panel | 4, 8, 9 |
| `composer-authority`, `composer-discovery`, `composer-tasks`, `composer-withdrawal`, `composer-interaction` | The left panel's Agents tab; withdraw and restore on the toolbar; Hotel results v1 as the default | The Agents segment; withdraw and restore in the Publish panel; versions chosen explicitly; the private-input note scoped to this device | 3, 4, 7, 10 |
| `composer-refinement`, `composer-states`, `composer-transitions`, `composer-template`, `composer-appearance`, `composer-promotion` | The packaged Hotel results v2 draft; undo on the toolbar with the inspector open | The same draft made from v1 (`draftFrom`, now v5); undo in the inspector's head (decision 26) | 1, 10 |
| `composer-library` (helper) | `compositionTop` measured the frame at once | It waits for the frame to be visible, then measures; no threshold changed | robustness |
| `a2ui-version.ts` (fixture) | A person approves Hotel results v1 for 1.0 | A person approves the sample's versions agents may use (Hotel results v1, v3, v4; Hotel search v2) for 1.0, through the real primary action and dialog | 9, 10 |

## 9. What only people can tell us

These are assumptions the automated checks cannot test. Each maps to a goal in [WALKTHROUGH.md](WALKTHROUGH.md).

1. "Approved in the sample" is read as a convenience of the page, not as anyone's decision (A2, comprehension 2).
2. "Not published" and "needs a connected authority" are understood without knowing what an authority is (A2, comprehension 3 and 6).
3. Designers notice the A2UI version in the approval and remember it afterwards (A3, comprehension 4 and 5).
4. One status sentence and one next action are enough to proceed without opening the inspector (A3).
5. The first successful run is believed and understood as a simulation (A1).
6. The scope label is noticed at all, at desktop and phone widths (A6).
7. The confirmation-step sentence is not read as something the designer can or should do (comprehension 7).
8. The private-value refusal is understood, and not read as an instruction to remove the field (A5).

## How to evaluate it

```bash
pnpm install
```

```bash
pnpm --filter composer build:experimental
```

```bash
cd apps/composer && COMPOSER_OUT_DIR=out-experimental PORT=3315 node ../../e2e/serve-composer.mjs
```

Open `http://localhost:3315/` in a fresh browser profile and choose Library. Everything is local; requests to `/api` are not needed. The default build (`pnpm --filter composer build`) runs the isolation check, which fails if any D1.1a marker reaches it.
