# Final independent diff-only review: D1.1a remediation

**Decision: ACCEPT.** Both conditions are resolved. No material merge blocker was demonstrated. D1.1a is ready for integration.

| | |
|---|---|
| Pull request | #163, `aestheticfunction/dspack-studio` |
| Reviewed head | `7932e2da27f3595af3f10092313ca2d2d18f178b` |
| Previously reviewed head | `e56377cc3a73941ec97f1bc17d2113da18f9fe1a` |
| Base | `8e86b83dabccb0880d22ec045b2cdca644f9149c` |
| CI on the reviewed head | Run 47453544929: `head_sha` is the reviewed head; `test` and `protocol-p0` succeeded |
| Scope | Only the correction between the two heads. The full D1.1a design review was not repeated. |
| Method | Both heads built locally (`build:experimental`) and driven in Chromium with my own scripts, plus the PR's remediation spec run against each build. No subagents, no further model calls, nothing installed, no tracked application file modified. |

## 1. C1: Create draft is reachable — resolved

The version menu now carries "Create draft from vN" whenever the composition has no draft. It calls the same function as the primary button.

| Case | Observed on the corrected head |
|---|---|
| Fresh profile at A2UI 1.0, no fixture approvals | Status "Approved in the sample for A2UI 0.9.1 · not for A2UI 1.0"; primary "Approve for A2UI 1.0…"; menu offers "Create draft from v4". I created draft v5, edited its summary and reloaded: the draft and the edit persisted. |
| Withdrawn v4, no draft | Primary "Restore approval…"; menu offers "Create draft from v4". Draft v5 created, edited, reloaded: persisted. |
| Ordinary sample-approved v4 | Primary "Create draft", and the same action in the menu. |
| Composition that already has a draft | No Create draft control on any version (v5, v4, v3, v1). The draft itself has no menu. |
| 820 and 390 px, both A2UI versions | Menu is in the inspector head. Reached by keyboard alone (toggle, then one Tab to the menu); the item is 222 × 44 px, in view, and Enter creates the draft. No horizontal page overflow. |

Invariants, all confirmed in the browser:

- **Source unchanged.** After creating a draft, v4 still reads "Approved in the sample for A2UI 0.9.1 · not for A2UI 1.0" in the fresh case and "Approval withdrawn on this device" in the withdrawn case. The notice says so ("v4 is unchanged; its approval is withdrawn on this device").
- **No approval or restoration.** At A2UI 1.0 the Agents view still showed 0 eligible and 9 not eligible after the draft was created.
- **Numbering and one draft.** The draft is v5 from v4 with v1, v3, v4 intact; storage held exactly `hotel-results@5`.
- **One primary action** in every state, at every width tested.

**Failing-first evidence.** I ran the remediation spec against a build of the previous head: 9 C1 tests failed, each at the missing `version-create-draft` element in the version menu, which is the intended condition. This matches the record's "9 failed, 1 skipped, 2 passed".

![Fresh A2UI 1.0 profile, version menu](screens/01-c1-fresh-a2ui-1.0-version-menu-1440.jpg)

![Version menu at 390 px](screens/04-c1-version-menu-390.jpg)

## 2. C2: canvas within 200 px at 1280 × 800 — resolved

Canvas top at 1280 × 800, measured by me on both builds (top of the live canvas frame):

| Case | Hinting | Previous head | Corrected head |
|---|---|---|---|
| Estimate review, Compositions open | default | 214 | **176** |
| Estimate review, Compositions open | full | 214 | **176** |
| Hotel results, checked draft, Compositions open | default | 176 | 176 |
| Hotel results, checked draft, Compositions open | full | 214 | **176** |

Both original failures reproduce on the previous head and are corrected. Other representative cases on the corrected head (Estimate review with inspector or no panel; Conversion review, Project setup, Hotel search with either panel; the checked draft after reload) all measured 176 under both hintings.

**The 288-case matrix.** The four tracked records hold 72 cases each (5 compositions × approved/draft/checked draft × 3 panel states × natural/widened text, 2 hintings, 2 A2UI versions). Maximum top is 176 in 286 cases and 189 in two (Conversion review draft, inspector open, widened text, full hinting, A2UI 1.0). None exceeds 200. Every case has one chip row, the selected example visible, and the checks pill and canvas tools on the examples' line. The threshold was not relaxed.

**What changed and what did not.** The examples now scroll inside their own row instead of wrapping and pushing the pill onto a second line. Chips are still 32 px high with 13 px text (44 px on narrow layouts), and the pill is still 13 px. Nothing was shrunk. There is no horizontal page overflow.

**Other widths.** 820 px (310) and 390 px first visit (362) are identical between the two heads, so the accepted phone-width correction is preserved. 1024 px improved from 252/289 to 214.

![Estimate review with Compositions open at 1280 × 800, canvas at 176 px](screens/02-c2-estimate-review-compositions-1280-canvas-at-176.jpg)

## 3. Keyboard and example scrolling

Tested on Estimate review with Compositions open (four examples, the last beyond the edge), under both hintings:

- Every example is a Tab stop. Tabbing to the last one scrolls it fully into view; Shift+Tab back to the first does the same in reverse.
- Selecting the last example keeps it fully visible. It stays fully visible after switching to the inspector, to no panel, back to Compositions, and after reload.
- An end chevron (36 × 36 px, with a fade) appears when examples lie beyond the end, and a start chevron when they lie beyond the start. Clicking one pages the row.
- The chevrons are `aria-hidden` and not Tab stops. That is acceptable here: they are a pointer shortcut, and keyboard and assistive-technology users reach every example directly as a button.

**The revised "no hidden examples" assertion.** The older test required every example to be inside the row. It now fails if an example lies beyond an edge that is not marked with a "more" indicator, if an example sits under another control, or if the selected example is not fully in the row. That is a real discoverability guarantee, not permission to clip. The remediation spec adds the keyboard test (a focused example scrolls fully into view).

One cosmetic observation, not a condition: when the row is scrolled, the first chip shows partly under the start fade (see the screenshot). This is the intended overflow cue.

![Last example focused by keyboard, start chevron shown](screens/03-c2-last-example-focused-by-keyboard-1280.jpg)

## 4. Copy refinements — accepted

Rendered wording, read in the browser on the corrected head:

| Refinement | Rendered text |
|---|---|
| Device simulation versus publication | "Simulated agents on this device: They can use this version. Not published: no agent outside this page can find it." |
| What an authority is | "Publishing needs a connected authority: the server that approves and publishes versions for agents. This workspace isn't connected to one." |
| Agents rows | "Approved in the sample · not published" for v1, v3, v4; "Approved on this device · not published" for the v5 I approved |
| Masking blocker | "…Mask it before this version can be approved. Masking lets it be approved and tried by simulated agents on this device; it does not make it eligible for publication to agents." (asserted verbatim by the spec, which passed in my run) |
| Private-input version at A2UI 1.0 | "Each A2UI version is approved separately. v1 is approved in the sample for A2UI 0.9.1; that approval does not carry over." The private-value refusal stays a separate sentence. |

No sentence implies that masking enables publication or that device approval is server approval. The approval dialog and panel still say "on this device only" and "not an authority's approval".

**Rules unchanged.** The `eligibility.ts` diff is one headline string; `interaction.ts` is one message string. Hotel search v1 is still "Not usable by agents: it asks for a private value" at both A2UI versions. The desktop guide entry is deferred, as the owner accepted.

## 5. Accepted deviations

All four are retained with regression coverage, and none was reopened:

- 11 Tab stops on a narrow first visit, and 362 px on a phone's first visit: held in `composer-d11a` and `composer-library`.
- 350 px (longest status, returning profile) and 373 px (combined): held by the remediation spec's "accepted deviations" tests on a profile without fixture approvals.

I measured 362 px at 390 × 844 on both heads.

## 6. Regression and CI

Totals read from the CI job log for the reviewed head match the reported figures:

| Suite | CI result |
|---|---|
| Experimental browser suites | 407 passed, 3 skipped |
| Hosted Composer checks | 50 passed |
| Agent mode | 82 passed |
| Replay suites | 106 passed, 4 skipped |
| Composer unit tests | 873 passed |
| Default artifact | 30 files clean of 85 markers |
| `protocol-p0` job | succeeded |

My own run of the remediation spec plus `composer-d11a` against the corrected build: **63 passed, 3 skipped**, the same as the record's focused figure. That run includes the first-run simulation tests, so the first-run path is intact.

**Full-font-hinting evidence, stated accurately.** The comprehensive local full-hinting run (375 passed, 1 skipped, 2 failed) preceded the final wording-expectation updates; its two failures were a test still expecting the superseded sentence. The run after those updates was the focused one (63 passed, 3 skipped). So no comprehensive full-hinting run exists on the exact final head. I consider this sufficient because the layout matrix itself runs under full hinting inside the spec, CI's own font rendering passed all 407, and my independent full-hinting measurements agree.

**Unchanged between the two heads.** The only application files that differ are the four experimental workspace files (`library.tsx`, `discovery-panel.tsx`, `eligibility.ts`, `interaction.ts`). Sample definitions, registered hashes, authoring rules, storage, the authority and shared packages have no diff. The preserved review folder is byte-identical to the review commit, apart from the added `PROVENANCE.md`.

**One documentation gap, not a blocker.** `REMEDIATION.md` cites five log files (`c1-before.log`, `c1-after.log`, `c2-before.log`, and two focused-run logs) that are not in the repository, because `*.log` is gitignored. I reproduced what they would show. Either commit them under another extension or drop the citations; this can be done at any time.

## 7. Research and carried-forward items

- The walkthrough's goal A3 now edits the composition's summary, which applies as typed, and the setup notes warn against canvas text. This avoids the element-text Apply hazard.
- Question 5 tests protocol-specific comprehension, with an intended answer for scoring.
- The observation sheet records window size per goal and guide use.
- The script still states it is for human sessions only. No participant was recruited or contacted.
- All five D1.1b requirements are in `PLAN.md` section 3.2 and `REMEDIATION.md`. The deferred refinements are recorded as maintenance items. Nothing from D1.1b was started.

## 8. Decision

| Item | Disposition |
|---|---|
| C1 | Resolved |
| C2 | Resolved (176 px in both original cases, both hintings; matrix maximum 189) |
| Keyboard and example scrolling | Sound |
| Copy refinements | Accepted; rules unchanged |
| Accepted deviations | Retained and covered |
| Regression and CI | Green on the exact head; totals confirmed |
| Material merge blocker | None demonstrated |

**ACCEPT.** I recommend final acceptance of D1.1a at `7932e2d` without expanding the maintenance scope.
