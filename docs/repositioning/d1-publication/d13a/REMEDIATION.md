# D1.3a: remediation of the six conditions

The independent review ([../d13a-review/REVIEW.md](../d13a-review/REVIEW.md), section 12) accepted D1.3a with six
conditions. The owner accepted the review ("Product-owner decision — D1.3a remediation and visual-experience
reassessment"). This record shows, for each condition, what changed, which tests prove it, how those tests failed
first, and what is still limited.

| | |
|---|---|
| Reviewed head | `986b290aba23d2fc742bd1837fee75bf4184074d` (base `c8039f6b6e12f531ade96b605b7d374f71b464c6`) |
| Review preserved in | `d0a1cd3` ([../d13a-review/](../d13a-review/)) |
| Remediation commits | `6ccfbda` (conditions 1 to 3), `1a40e67` (4), `eb404ce` (5), `72fd8f3` (6) |
| Scope | The experimental workspace (`apps/composer/experimental/workspace`), its specs, and one keying fix plus one additive report field in `packages/composer-core/src/compositions/promotion.ts` (conditions 2 and 3). No contract, emitter, renderer package, authority, runner or default-build change |
| Corrected screenshots | [remediation-screens/](remediation-screens/), 2×, from the experimental build at the remediated code |

**Failing first, against the reviewed head.** After the fixes, the eight implementation files the remediation touched
were put back to `986b290`, keeping the new tests, and the tests were run there. The record is in section 8.

---

## Condition 1: the first draft is never a dead end (blocker)

**What the review found.** New composition preselected Destructive action, the first intent in both contracts. In
shadcn/ui that draft could not be drawn (it needs a confirmation the insert list cannot place), could not be
completed, and could not be re-purposed, because the state's Purpose control read its value too late and silently
kept the old one (O1, N1, N2).

**What changed.**
- **No preselected purpose.** The purpose menu starts at "Choose a purpose", and Create without one says "Choose what
  its first screen is for." (`new-composition-form.tsx`).
- **What each purpose asks for, in one line,** read from the contract's own component-choice rules
  (`purposeGuide`, `new-composition.ts`), beside the purpose's own first sentence.
- **Purposes that cannot be completed are marked.** A purpose whose required component the insert list cannot place
  is listed apart, unavailable, with what it needs ("Needs an alert dialog, which can't be added here yet."): in
  shadcn/ui, Destructive action and Record collection; in Astryx, Record collection and Transactional review, as the
  review observed (its section 3.3).
- **The state's Purpose control is repaired (N1).** It reads the chosen value when it is chosen, so a change applies,
  and a state can move away from a purpose that cannot be completed (`state-editor.tsx`).
- **Rules unchanged.** Nothing is passed that the rules refuse: an Astryx data-collection draft is still "Not shown"
  until it has a field and a button.
- **Changing course keeps the draft.** Re-purposing a state edits the same draft; nothing is discarded.

**Tests.**
- Unit (`new-composition.test.ts`, "what each purpose asks for, and whether it can be completed here"): marks exactly
  the purposes the insert list cannot complete; says what each rule asks for; is truthful (an offered purpose passes
  once what it needs is inserted, a marked one cannot).
- Browser (`composer-d13a.spec.ts`, "condition 1: the first draft is never a dead end"), one per design system:
  - shadcn/ui: no purpose is preselected, the two it cannot complete say why, and a destructive draft can be
    re-purposed;
  - Astryx: a chosen purpose says what it needs, the rule still refuses until it has it, and the purpose can change
    and change back.

**Mutation control (N1).** With the Purpose control's late read restored, both condition 1 browser tests fail.

**Screens.** [c1-purpose-required](remediation-screens/c1-purpose-required-1440.jpg),
[c1-state-purpose](remediation-screens/c1-state-purpose-1440.jpg).

## Condition 2: "Remove them" works, or fails visibly

**What the review found.** On a shadcn/ui promotion, "Remove them" for the provider buttons did nothing and logged an
uncaught error (N4). The buttons sit inside a "Shown when" branch in the footer, and `promotionPartKey` keyed parts
without the branch, so the key it returned matched nothing in Structure.

**What changed.**
- `promotionPartKey` (`packages/composer-core/src/compositions/promotion.ts`) keys a part inside a branch the way
  Structure does (`.then` and `.else`). The function is used only by the experimental promotion panel; nothing in the
  authority imports it.
- A removal is tried on a copy first. If it is refused (the part is gone, or other declarations depend on it), the
  panel says why and what to do. Nothing is left uncaught (`promotion-panel.tsx`).

**Tests.**
- Unit, core (`promotion.test.ts`, "a part inside a Shown when branch"): found by the key Structure uses; removing it
  resolves the mapping within its branch.
- Unit, workspace (`promotion.test.ts`, "Remove them on a shadcn/ui promotion"): removes the provider buttons inside
  the footer's branch, keeping the branch; never throws, and a part that is gone or depended on says why and what to do.
- Browser (conditions 2 and 3): "Remove them" removes the provider buttons inside their branch, with no page error.

**Screen.** [c2-remove-them](remediation-screens/c2-remove-them-1440.jpg).

## Condition 3: the promotion report fits its panel

**What the review found.** Opening From a block showed a report whose heading was out of view and whose "Not carried"
list (four field checks) pushed Promote below the fold at 1440 px (O7).

**What changed.**
- The report opens with its heading, what is to resolve, a **count-and-kind line** ("Not carried: 4 checks between
  fields") and Promote, all in view.
- The full sentences are behind a disclosure, "What this means" (`promote-details`). Nothing is concealed: the count
  and kind stay visible before Promote, and the detail is one press away.
- The count and kind come from the core report (`notCarriedSummary`, beside `notCarried`), so they cannot drift from
  the sentences.

**Tests.**
- Unit, core (`promotion.test.ts`, "what is not carried, counted by kind"): the count and kind in a few words, beside
  the full sentence.
- Browser (conditions 2 and 3): the report fits with its heading, counts and Promote in view at 1440 px; the
  disclosure holds the detail.

**Screens.** [c3-promote-summary](remediation-screens/c3-promote-summary-1440.jpg) (closed),
[c3-promote-details](remediation-screens/c3-promote-details-1440.jpg) (open).

## Condition 4: two statements made true

**What the review found.** (O2) An edit's "The checks need to run again" stayed beside "Passes the design rules"
after the checks had run. (N5) A project's approval dialog said the approval "lets the Playground use v1", and a
project has no Playground.

**What changed.**
- A shared check-run counter clears the obsolete message when a check **starts**, or finishes on the draft as it is:
  the toolbar's edit status, the promotion status, the States editor's result and the inspector's edit results. An
  edit made while the checks ran keeps its message, because it is still true (`library.tsx`, `state-editor.tsx`,
  `content-editor.tsx`).
- A project's approval dialog says the approval stays in this browser, for this project. The Sample's wording is
  unchanged. Approval stays explicitly device-local in both.

**Tests.** Browser ("condition 4: two statements made true"): an edit's "checks need to run again" goes when a check
starts; a project's approval never mentions a Playground.

**Screen.** [c4-approve-in-a-project](remediation-screens/c4-approve-in-a-project-1440.jpg).

## Condition 5: shadcn/ui text is editable in place

**What the review found.** Text set at insertion could not be changed: a card's title and description, field labels,
an alert's text, a Select's Daily, Weekly and Monthly, a button's label (N3).

**What changed.** The inspector offers each shadcn/ui element's own text through the existing content editor
(`template-editing.ts`, `content-editor.tsx`): a card's title and description, a field label, a text field's label,
an alert's title and text, a select's options, a button's label and a badge.
- Empty text is refused in words. An option shows fixed text only: "Add a field" is not offered there.
- Another option can be added beside an option ("Option", in the insert list, only after an option).
- Edits go through `editDraft` and `applyContent`, as Astryx text does. Element ids, bindings, actions and the
  immutable-version rule are unchanged: an approved version's text cannot be edited; a change needs a new draft.
- No contract, emitter or shared-package change.

**Tests.**
- Unit (`new-composition.test.ts`, "shadcn/ui text, editable in place"): a Text control for each element that shows
  text, and none for Astryx's labelled props; an edit changes what is drawn and keeps every id, binding and
  declaration; empty text and a field inside an option are refused in words; an option is added beside an option, and
  only there; an approved version's text cannot be edited.
- Browser ("condition 5"): a label, an option, an alert's text and a button's label change on the canvas, keep their
  ids, actions and binding, pass the checks, and survive a reload; an option added after an option appears.

**Limitations.**
- **A select's placeholder is not offered.** The shadcn/ui emitter does not draw `select-value` text, so an editor
  for it would change nothing on the canvas. Follow-up: an emitter change, outside this condition's scope.
- **Option values.** An option's shown text is edited; its value follows the existing template. Separate values are
  part of input collection (CATALOG.md, C5).
- **Wireframe words.** Wireframe controls print implementation words ("SWITCH", "defaultChecked") from the shared
  `packages/wireframe-renderers`. Designer words need a package change, an owner decision
  ([../d13a-visual/README.md](../d13a-visual/README.md), decision 5).

**Screen.** [c5-option-edited](remediation-screens/c5-option-edited-1440.jpg).

## Condition 6: wireframes legible on the shadcn/ui canvas

**What the review found.** On the white shadcn/ui canvas, the designer's own labels in wireframe controls were drawn
at about 1.2 to 1, because the wireframe read `--fg`, `--line` and `--bg-1` from the dark workspace (N6).

**What changed.** Inside a design system's canvas frame, those three tokens derive from the text colour that design
system gives its canvas (`currentColor`, with `color-mix` for the line and fill; `library.tsx`). No colour is fixed;
no workspace appearance reaches the canvas; native rendering is unchanged; the wireframe renderer package is
unchanged.

**Tests.** Browser ("condition 6"): a shadcn/ui form with a wireframe text area, checkbox, switch and separator,
checked with axe's contrast rule on the canvas under a dark and a light workspace. No finding, nothing undetermined,
the same colours under both, and the lowest wireframe ratio recorded as an annotation: **6.37 to 1**.
`e2e/composer-appearance.spec.ts` (canvas independence from the workspace appearance) stays green.

**Screen.** [c6-wireframes-legible](remediation-screens/c6-wireframes-legible-1440.jpg).

---

## 8. Failing-first record

The eight implementation files the remediation touched were put back to the reviewed head `986b290`, the new tests
were kept, and the tests were run: unit with vitest, browser with Playwright against an experimental build of that
tree, retries off. The files were then restored, leaving `git status` clean. Full output, trimmed:
[remediation-failing-first.txt](remediation-failing-first.txt).

| Condition | Unit tests failing at the reviewed head | Browser test at the reviewed head: first failing assertion |
|---|---|---|
| 1 | **3 of 3** (`purposeGuide` does not exist) | **Both fail.** shadcn/ui and Astryx: the purpose menu's value is `"destructive-action"`, expected `""` |
| 2 | **3 of 3**: core, the key is `structured-input@2.0.1`, expected a `.then.` segment; workspace, removal returns nothing where a refusal with a reason is expected | Fails first on condition 3's assertion (below), so the removal step is not reached at that head. The review recorded the uncaught error (N4) |
| 3 | **1 of 1**: `notCarriedSummary` is undefined | **Fails.** The report's heading is out of view on open (viewport ratio 0) |
| 4 | — (browser only) | **Fails.** The stale edit status is still shown when a check starts (`tt-status` count 1, expected 0). The approval wording is not reached at that head; the reviewed head's `library.tsx` reads "It lets the Playground use a version" (line 2795) |
| 5 | **4 of 5**. The fifth guards the existing immutable-version rule, which already held | **Fails.** No Text control is offered for a shadcn/ui field label |
| 6 | — (browser only) | **Fails.** Axe reports **10 colour-contrast findings** on the canvas, at **1.19 to 1.32 to 1** (for example `#e7dfd2` on `#ffffff` for a wireframe's label) |

**Totals at the reviewed head:** 11 of 12 new unit tests fail, and 6 of 6 new browser tests fail. At the remediated
head all of them pass (section 9).

**Mutation control (condition 1, N1),** recorded during implementation: with the Purpose control's late read put back,
both condition 1 browser tests fail.

## 9. Verification at the remediated head

Run locally on this worktree: the code as of `72fd8f3` (the last code change), with the documents and the one corrected assertion below. CI's run at the exact head is recorded in the PR description.

| Check | Command | Result |
|---|---|---|
| Unit tests, every workspace | `pnpm test` | All pass except one apps/agent test that ran over its 5 s limit (below). composer-core 939; apps/composer 1025; apps/authority 418, with 3 skipped as before; block-bench 292; composer-runner 35; shadcn-renderers 32; replay 25; a2ui-ingest 24; worker-runtime 19; wireframe-renderers 11; agui-bridge 10; scenarios 5; a2ui-versions 2; contracts 2 |
| Typecheck | `pnpm -r typecheck` | Clean |
| Experimental build and browser suite | `pnpm --filter composer build:experimental`, then `playwright.composer-experimental.config.ts` | 424 passed, 3 skipped, 1 failed. The failure was an older assertion that condition 3 made out of date (below). After correcting it, the promotion and D1.3a specs pass together on an idle machine: 23 of 23. The 3 skips are existing ones that apply only to A2UI 1.0 |
| Default build and artifact | `pnpm --filter composer build`, then `check-default-artifact.mjs` | 30 files clean of 89 markers |
| Default smoke suite | `playwright.composer-smoke.config.ts` | 50 passed |
| Agent suite | `playwright.composer-agent.config.ts` | 82 passed |
| Local build and artifact isolation | `pnpm --filter composer build:local`, then `check-experimental-deploy.mjs --local-artifact` | Built; `out-local` carries all 4 runner markers and `out-experimental` carries none |
| Local runner suite | `playwright.composer-local.config.ts` | 56 passed |

**One older assertion corrected, at the same strength.** `e2e/composer-promotion.spec.ts` asserted that "Nothing is mapped for you" is in the visible "to resolve" line. Condition 3 moved that explanation under "What this means" on purpose; the visible line keeps the count. The test still asserts the count in the visible line, then opens "What this means" and asserts the same sentence there. The panel code is unchanged.

**The apps/agent timeout.** `apps/agent/src/project.test.ts`, "restoredConflict: authored sub-component blocks re-add until the explicit restore-top-level intent", ran 5142 ms against its 5000 ms limit. It ran alongside the builds, and nothing in apps/agent has changed since `c8039f6`. Run again on an idle machine, apps/agent passes 59 of 59, this test in 4692 ms. That is close to its limit, so it may time out again on a loaded runner. The test and its limit are unchanged.

**One overlap, not a defect.** AC57, which checks that a project's compositions make no network requests beyond the page and the model list, failed once when I ran the specs during the agent suite. That suite serves a local agent on port 8787; the shell's probe found it there and the shell followed up with further requests, which the test correctly flags. AC57 passed in the full run, alone, and in the 23-of-23 run above.

## 10. Boundaries kept

- **Project, Sample, publication and authority boundaries.** No change to project identity, project-scoped storage,
  the Sample's records, the authority's pinned gates, its confirmation registry or approved definitions, the runner,
  or any publication path. Approval remains on this device and is never exported.
- **Default build.** Unchanged: `check-default-artifact` passes, and the remediated code is reachable only in the
  experimental build.
- **No component expansion, no portability implementation.** The catalog and portability plans were corrected as
  plans only ([CATALOG.md](CATALOG.md), [PORTABILITY.md](PORTABILITY.md)).
