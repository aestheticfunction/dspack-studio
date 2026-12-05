# D1.1a remediation: conditions C1 and C2, and the authorized refinements

**Status: ready for an independent review confined to C1, C2 and the authorized refinements.** The independent designer-first review ([../d11a-review/REVIEW.md](../d11a-review/REVIEW.md), preserved unedited with its [provenance](../d11a-review/PROVENANCE.md)) concluded ACCEPT WITH CONDITIONS, and the product owner accepted it. Every other D1.1a criterion the review accepted stays closed and was not reopened. Nothing was merged or deployed; no authority, runner, credential or infrastructure was touched; D1.1b is not authorized and nothing of it was built.

| | |
|---|---|
| Reviewed head | `e56377cc3a73941ec97f1bc17d2113da18f9fe1a` (CI run 47388810854, green) |
| Base | `main` at `8e86b83dabccb0880d22ec045b2cdca644f9149c` |
| Corrected head | see the pull request; this document is part of it |
| Evidence | [remediation/](remediation/): the failing-first runs, the layout measurements and the screens |

## 1. C1: "Create draft" is reachable whenever a composition has no draft

**Defect (review, section 5).** "Create draft" existed only as the version bar's primary action. When another next step held that place it disappeared: on a fresh profile previewing A2UI 1.0 the primary is "Approve for A2UI 1.0…", and on a withdrawn version it is "Restore approval…". A designer could then start no draft without first approving or restoring something.

**Correction.** The version-actions menu (the "…" beside the status sentence on wider screens, in the inspector's head on a phone) now offers **"Create draft from v*N*"** on any approved version of a composition that has no draft. It calls the same `startDraft` as the primary action, from the version on screen, under the unchanged authoring rules (`authoring.ts`, `createDraft`): one draft per composition, a draft only from an approved version, the next free number. It approves, restores and changes nothing else; the source version keeps its standing. The primary-action model is unchanged: still one primary action, which is "Create draft" where nothing else comes first. The menu's targets are 44 px at narrow widths.

**Tests** (`e2e/composer-d11a-remediation.spec.ts`, "C1", in both A2UI projects):

| Case | What it proves |
|---|---|
| A fresh profile previewing A2UI 1.0, the 1.0 fixture's approvals turned off | The primary is "Approve for A2UI 1.0…"; the menu creates v5; v5 is stored, its name is edited, applied and kept across a reload; v4 still reads "Approved in the sample for A2UI 0.9.1 · not for A2UI 1.0"; the menu then offers no second draft |
| A withdrawn version without a draft (A2UI 0.9.1; at 1.0 without approvals there is nothing to withdraw) | Withdrawn through the Publish panel; the primary is "Restore approval…"; the menu creates an editable, stored draft; v4 stays "Approval withdrawn on this device" |
| An ordinary approved version | The primary and the menu both offer it; exactly one primary action; the draft is v5 |
| A composition that already has a draft | Neither the primary nor the menu offers "Create draft" on v4, v3 or v1; one draft stored |
| 820 and 390 px | The menu in the inspector's head; its item is at least 44 px high; Enter creates the draft, which is editable |

**Failing first.** Against the reviewed build: 9 failed, 1 skipped (the withdrawn case at 1.0, by design), 2 passed (the "already has a draft" case, which asserts an absence). Every failure was the missing menu item ([remediation/c1-before.log.txt](remediation/c1-before.log.txt)). After the correction: all pass ([remediation/c1-after.log.txt](remediation/c1-after.log.txt)).

## 2. C2: the canvas starts within 200 px at 1280 × 800

**Defect (review, section 4).** On wider screens the example chips, the example's outcome (the checks pill) and the canvas tools shared one row only while they fitted. When they did not, the pill and the tools wrapped onto a row of their own and the canvas moved down 38 px: 214 px for Estimate review with Compositions open, and for a checked Hotel results draft under full font hinting.

**Correction** (`library.tsx`, CSS and the chips' row):

- The examples take the room the pill and the tools leave, up to their own width, and **scroll sideways within their own region** when they need more. They no longer push the pill or the tools onto a second row. The tools (undo, redo, Select) and the pill stay on the examples' line and are never hidden.
- **Keyboard:** every example stays a Tab stop, in order. A focused example is scrolled fully into view, clear of the edge (as on a phone since D0.1).
- **The selected example** is scrolled fully into view whenever the row changes: a different composition, version or example, a panel opening or closing, a resize, a reload.
- **An edge with more beyond it says so** with a chevron and a fade. On wider screens the chevron pages the examples for a pointer; it is not a separate Tab stop, nor announced, because the keyboard and assistive technology already reach every example.
- Nothing shrank: chips keep their 32 px height (44 px on a phone), 13 px type and padding. No threshold was relaxed, and the phone-width status correction (`f51b74d`) is untouched.

**The layout matrix** (`composer-d11a-remediation`, "C2"): at 1280 × 800, every sample composition (Hotel search, Hotel results, Estimate review, Project setup, Conversion review); approved where it has an approved version, then a draft, unchecked and checked; with no panel, Compositions or the inspector open (one side panel at a time at 1280); at the browser's own text widths and with the examples, the pill and the status sentence widened by 0.16 em per letter, beyond the row's spare room. It runs in both A2UI projects, in default font hinting and, in a separately launched browser, full hinting. Each case asserts: the frame within 200 px; the pill and the tools on the examples' line; the examples on one row; the selected example fully visible; every example beyond an edge announced by that edge. A further test reproduces the review's two 214 px cases by name, and another drives the scrolling examples by keyboard and checks the selected one after a panel change and a reload.

**Failing first.** Against the build with C1 and without C2, every C2 test failed in both projects ([remediation/c2-before.log.txt](remediation/c2-before.log.txt)). The matrix reproduced the review's cases independently:

| Case at 1280 × 800 | Default hinting | Full hinting |
|---|---|---|
| Estimate review, draft, Compositions or inspector open, checked or not | **214** | **214** |
| Hotel results, checked draft, Compositions open | 176 | **214** |
| Any composition with widened text (14 cases per run) | up to **251** | up to **251** |

After the correction every case is within the bound; the measurements are in section 3.

**Superseded expectation.** One D0.1 assertion said that on wider screens every example is drawn inside its row ("none is ever hidden"; `composer-library`, "toolbar state matrix"). The owner's decision prefers examples that scroll within their own region, so that test now counts an example as hidden when it is under a control, beyond an edge that does not say so, or when the selected example is out of view. Its other assertions, its panel and width matrix and its 200 px and 60% bounds are unchanged. No other test was changed for C2.

## 3. Layout measurements after the correction

At 1280 × 800, from the C2 matrix on the corrected build: 288 cases (72 per run: four runs, A2UI 0.9.1 and 1.0, default and full font hinting). Raw values: [remediation/layout-after-default-0.9.1.json](remediation/layout-after-default-0.9.1.json), [-full-0.9.1](remediation/layout-after-full-0.9.1.json), [-default-1.0](remediation/layout-after-default-1.0.json), [-full-1.0](remediation/layout-after-full-1.0.json). Each row covers no panel, Compositions and the inspector.

| Composition | Version | Frame top, all four runs, natural text | Widened text, highest | Cases where examples scroll |
|---|---|---|---|---|
| Hotel search | approved (v2) | 176 | 176 | 0 of 24 |
| Hotel search | draft, unchecked / checked | 176 / 176 | 176 / 176 | 0 / 0 of 24 |
| Hotel results | approved (v4) | 176 | 176 | 8 of 24 |
| Hotel results | draft, unchecked / checked | 176 / 176 | 176 / 176 | 12 / 14 of 24 |
| Estimate review | draft, unchecked / checked | 176 / 176 (**214** before) | 176 / 176 | 20 / 20 of 24 |
| Project setup | draft, unchecked / checked | 176 / 176 | 176 / 176 | 0 / 0 of 24 |
| Conversion review | draft, unchecked / checked | 176 / 176 | 189 / 189 | 0 / 0 of 24 |

- **Every case is within 200 px**; the highest is 189 px. With natural text the frame starts at 176 px everywhere, as it did for Hotel results at the reviewed head. A checked Hotel results draft under full hinting, 214 px before, is 176.
- In every case the pill and the canvas tools are on the examples' line, the examples are on one row, the selected example is fully visible, and every example beyond an edge is announced.
- Conversion review's 189 px with widened text comes from its widened status sentence wrapping in the version bar above the toolbar, not from the toolbar, which stays one row. The bar's wrapping is D1.1a's accepted behaviour.
- The reviewed head measured 172 px before D1.1a and 176 after on Hotel results (README, section 4); that figure stands.

**Screens** ([remediation/screens/](remediation/screens/)), against the corrected build:

| Screen | Shows |
|---|---|
| [c2-estimate-review-1280-compositions.jpg](remediation/screens/c2-estimate-review-1280-compositions.jpg) | The review's 214 px case: Estimate review with Compositions open, now 176. The fourth example runs under the edge's chevron; the pill and undo, redo and Select share its row. Compare [the review's screen](../d11a-review/screens/12-estimate-review-1280-canvas-at-214.jpg) |
| [c2-estimate-review-1280-inspector-scrolling-examples.jpg](remediation/screens/c2-estimate-review-1280-inspector-scrolling-examples.jpg) | The same with the inspector open: a narrower row, the same line |
| [c2-hotel-results-checked-draft-1280-full-hinting.jpg](remediation/screens/c2-hotel-results-checked-draft-1280-full-hinting.jpg) | The review's other 214 px case, under full hinting: 176 |
| [c1-fresh-1.0-version-menu-1440.jpg](remediation/screens/c1-fresh-1.0-version-menu-1440.jpg) | A fresh profile at A2UI 1.0: the primary is "Approve for A2UI 1.0…" and the menu offers "Create draft from v4" |
| [c1-version-menu-390.jpg](remediation/screens/c1-version-menu-390.jpg) | On a phone, the menu in the inspector's head, with 44 px items |
| [copy-publish-panel-1440.jpg](remediation/screens/copy-publish-panel-1440.jpg), [copy-agents-view-1440.jpg](remediation/screens/copy-agents-view-1440.jpg) | The refined Publish panel and Agents view wording |

## 4. Accepted deviations

The owner accepted each of these as a bounded, observed deviation. None is a revised target, and each stays held by a test at its observed value.

| # | Deviation | Observed | Target | Where it is held |
|---|---|---|---|---|
| AD1 | Tab stops from the skip link to the primary action on a phone's or tablet's first visit: the guide's entry comes first | 11 | 10 | `composer-d11a`, "AC14, first visit" |
| AD2 | The frame's top on a phone's first visit (390 × 844), with the guide's entry on the scope row | 362 px | 340 px | `composer-d11a`, AC15 |
| AD3 | The frame's top on a phone for a returning profile, with the longest status sentence ("Approved in the sample for A2UI 0.9.1 · not for A2UI 1.0", three lines) | 350 px | 340 px | `composer-d11a`, "AC15, AC28: … whatever the text metrics" |
| AD4 | AD2 and AD3 together: a first visit at A2UI 1.0 with that sentence | 373 px | 340 px | `composer-d11a-remediation`, "accepted deviations …: AD4, a first visit" (AD3 is held there too, from a profile without the 1.0 fixture's approvals) |

## 5. Copy refinements

Wording only. No eligibility, private-input or authoring rule changed, and nothing implies that publication or an authority exists here.

| # | Where | Before | After | Test |
|---|---|---|---|---|
| 1 | Publish, "Simulated agents on this device:" | "Eligible for agents on this device. Not published: no agent can find it yet." | "They can use this version. Not published: no agent outside this page can find it." | remediation, "Publish: eligibility …" |
| 1 | The same headline, not eligible | "Not eligible for agents yet." | "Not eligible for agents." | (unit: `eligibility.test.ts`, unchanged) |
| 2 | Publish, "Publishing and agents" | "Publishing needs a connected authority, and this workspace isn't connected to one." | "Publishing needs a connected authority: the server that approves and publishes versions for agents. This workspace isn't connected to one." | remediation, "Publish: …" |
| 3 | Agents view, each eligible row | "Exact approved version available · not published" | "Approved in the sample · not published" or "Approved on this device · not published", from the approval for the A2UI version in view | remediation, "Publish: …" and "Agents view: …"; `composer-discovery` (updated) |
| 4 | The masking blocker | "… Mask it before this version can be approved." | adds "Masking lets it be approved and tried by simulated agents on this device; it does not make it eligible for publication to agents." | remediation, "the masking blocker …"; `interaction.test.ts` (unchanged, still matches) |
| 7 | Publish at A2UI 1.0, a private version | "v1 is approved in the sample for A2UI 0.9.1 · asks for a private value; that approval does not carry over." | "v1 is approved in the sample for A2UI 0.9.1; that approval does not carry over." | remediation, "at A2UI 1.0 the Publish panel …" |
| 6 | A desktop entry to the guide | (none) | **Not made; deferred.** An entry ahead of the canvas would add a Tab stop before the primary action on every desktop visit (AC14 holds 10 there), and the review's third recommendation makes the guide's future depend on whether people open it, which the revised walkthrough now records. No toolbar row was added | (none) |

"Yet" kept where a later step is real and named: "Not checked yet" (a draft whose checks have not run), the recording failures in `authoring.ts` and `withdrawal.ts` ("could not be recorded …, so agents cannot use it yet", where retrying records it), and the editors' "nothing … yet" hints, which describe a draft still being built.

## 6. Deferred

Recorded for later work; none is part of this remediation. Each is the review's, with its section.

| Item | Review | Note |
|---|---|---|
| Sample-collision notices: where they appear, merging v3 and v4, how to load the sample's versions | refinement 5, section 7 | D1 maintenance |
| Focus after withdrawal, after leaving the Corpus, and after closing the phone sheet | refinement 8, section 9 | D1 maintenance |
| Both panels at 1440: 252 px, and a 76 px jump when the status sentence opens Publish beside Compositions | refinement 9, section 4 | No bound is set at 1440; D1 maintenance |
| The Playground lists every blocking version of a task at once | refinement 10, section 5 | D1.2 (tasks in full) |
| "Compositions" names three controls at once | refinement 11, section 3 | D1 maintenance |
| "What changed" calls a one-word text edit a structural difference | refinement 12 | D1 maintenance |
| A desktop entry to the guide | refinement 6, section 10 | After the walkthrough's guide-use observation |
| Editing the text an element shows needs its own "Apply"; typing and then pressing "Run checks" discards the edit without a word | outside D1.1a's change, section 12 | The review met it on a text that mixes words and data; every element text goes through the same editor (`content-editor.tsx`, unchanged since before D1.1a), plain text included. Only the composition's name and summary apply as typed. Kept out of the walkthrough's goals |

The same list is carried in [../PLAN.md](../PLAN.md), section 3.1.

## 7. D1.1b requirements carried forward

D1.1b is not authorized. When it is, these five requirements from the review (section 12) apply, in addition to [../PLAN.md](../PLAN.md) section 3.2, which now lists them. They preserve the runner's boundaries, the immutable submission workflow, the authoritative read-back, credential isolation, the confirmation restrictions and the distinction between the device and the server.

1. The send step refuses a version that asks for a private value, masked or not, before anything is sent, with the sentence the Publish panel already uses.
2. "How a version reaches agents" gains the send step, and stops saying that checks happen on the authority.
3. The status sentence gains the authority's real states. The device wording ("on this device", "in the sample") stays distinct from the authority's, and a device approval never satisfies a server one.
4. The confirmation-review sentence ("engineering has reviewed, outside Composer") shows the authority's actual answer.
5. Fixture-created approvals are not the only A2UI 1.0 state the suites see once 1.0 is something an authority can hold. (The C1 tests already start from no fixture approvals.)

## 8. The walkthrough

[WALKTHROUGH.md](WALKTHROUGH.md) is revised as the owner decided (review, section 13): goal A3 is now a plain text change (Hotel results' summary, in the Design tab, which applies as it is typed) instead of the note that mixes text and data, with its separate Apply, which is recorded in section 6; question 5 asks about an approval in another A2UI version; the sheet records the window size at every goal and whether, when and from where the guide is opened. No participant was recruited or contacted. Automated tests and AI walkthroughs are not human research and none is reported as such.

## 9. Verification

Local, on the corrected head, against `apps/composer/out-experimental` built from it:

| Check | Result |
|---|---|
| C1 failing first | Before: 9 failed, 1 skipped by design, 2 passed (absence cases). After: all pass ([c1-before.log.txt](remediation/c1-before.log.txt), [c1-after.log.txt](remediation/c1-after.log.txt)) |
| C2 failing first | Before: all 8 C2 tests failed (both A2UI projects); the 214 px cases reproduced ([c2-before.log.txt](remediation/c2-before.log.txt)). After: all pass |
| Experimental browser suite, default hinting, both A2UI projects | **407 passed, 3 skipped**: the earlier skip, and two of this remediation's own by design (the withdrawn case and the device-approved Agents row need A2UI 0.9.1) |
| The same, full font hinting | 375 passed, 1 skipped, 2 failed: both the AC1 test, which that run loaded before its superseded sentence was updated. Re-run with the remediation spec added: `composer-d11a` and `composer-d11a-remediation` **63 passed, 3 skipped** ([after-full-hinting-focused.log.txt](remediation/after-full-hinting-focused.log.txt)) |
| Remediation, library and discovery specs, default hinting | 108 passed, 2 skipped ([after-default-focused.log.txt](remediation/after-default-focused.log.txt)) |
| Composer unit tests | 873 passed, including the sample world's AC18 hash test: Hotel results v3 and v4 still hash to the registry's entries |
| Typecheck | clean |
| Default build and `check-default-artifact` | 30 files clean of 85 markers: nothing experimental in the default artifact |
| `git diff 8e86b83 -- apps/authority packages` | empty: no authority or shared-package change |
| `git diff e56377c` over the sample compositions, `sample-world.ts`, `authoring.ts`, `storage.ts` and `apps/composer/src` | empty: no sample, authoring-rule or storage change, so existing device drafts and approvals load as before; the persistence and migration suites pass unchanged |
| A fresh profile's first Playground run | passes unchanged (`composer-d11a` AC17, `composer-playground`) |
| Protocol baselines | unchanged; `protocol-p0` runs in CI |

**Superseded expectations, all intentional and listed:** the D0.1 "no example hidden" definition (section 2), the authority sentence in `composer-d11a` AC1 and the Agents row in `composer-discovery` (section 5). No test was skipped, quarantined or loosened otherwise, and no threshold changed.

CI on the exact corrected head is reported in the pull request.

## 10. Production

The production record of the planning merge is unchanged: [../../s3/README.md](../../s3/README.md), section 19, and the PR #162 verification. Production still serves `main` at `8e86b83`; nothing was deployed since.

**The planning merge's production smoke failure, settled.** After the planning merge the hosted smoke reported one failure, on the clean-load test ("first run is the Projects hub, and it loads clean"). Re-run read-only for this remediation, against production at `8e86b83`: 31 passed, 1 failed, the same test. The one unexpected console error is `net::ERR_TUNNEL_CONNECTION_FAILED` for `https://static.cloudflareinsights.com/beacon.min.js/…`, the Cloudflare Web Analytics beacon, which this session's egress proxy refuses; the only other failed request is the expected `localhost:8787` probe. It is environmental: the same exception recorded at S3 (32 of 33, "the beacon and the favicon 404"), and the same test passes in CI's hosted smoke (50 / 50 on the reviewed head). **Disposition: not a production defect; no action, and no production change was made.** The smoke's allowlist was not widened to hide it.
