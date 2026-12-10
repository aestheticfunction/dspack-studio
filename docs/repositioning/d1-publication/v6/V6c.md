# V6c: the Design system destination

The owner authorized V6c after B1's integration ([ACCEPTANCE.md](ACCEPTANCE.md), section 9): Design system as one
destination of the workspace, per [V6.0.md](V6.0.md) section 6, with the owner's directions on specimens, variants,
coverage and boundaries. This file covers:

- what V6c built;
- how it meets the acceptance criteria the owner named (8 to 12, 14 to 16, 19, 26 to 28);
- what was found while building it and corrected;
- where it departs from V6.0's text, and why;
- every test it added or changed;
- its verification, its screens and its known limitations;
- what stays scheduled.

The coverage baseline the owner asked for is its own file, [V6c-COVERAGE.md](V6c-COVERAGE.md).

| | |
|---|---|
| Based on | `main` at `4b3d955`, #181's merge, plus `e93367e` (B1's integration record) |
| Authorized by | The owner's acceptance of B1 and authorization of V6c (2026-12-10) |
| Commits | `4880d81`, the code and its tests; `a1cdb0c`, this record, the coverage baseline, the screens and the evidence; then two test corrections after exact-head CI, with their records (section 5). After the owner's provisional acceptance at `9dccf35`: `c0046f0`, the correctness checks' tests, written to fail first; then the correction and this record of it (section 8) |
| New | `apps/composer/experimental/design-system/`: `destination.tsx`, `component-page.tsx`, `rules-checks.tsx`, `model.ts`, `specimen.ts`, `ds-css.ts` and `model.test.ts`, then `look.ts` and `look.test.ts` with the correction (section 8). `e2e/composer-v6c.spec.ts` |
| Edited | Under `apps/composer/experimental/`: `shell/place-bar.tsx`, `shell/places.ts`, `workspace/thumbnail.tsx`, `workspace/library.tsx`. Five existing tests, listed in section 5 |
| Not built | V6d, V6e and the close. B3 to B6, M1's refinements and the first visit's hierarchy keep their places (section 9). F2, C5c, `x-source` provenance, the conversion and portability are not started |
| Unchanged | The default build's Catalog, Governance and Checks. No catalog contract, emitter profile, protocol schema, renderer package, toolchain pin, authority, runner, storage record, governance rule, gate, approval or enforcement |

## 1. What V6c built

Everything here is in the experimental build. The default build compiles none of it.

**One destination.** Design system is the workspace's rail, stage and Inspector, like Build. There is no row of views
under the bar. The rail holds, in order:

- **Find a component**, which narrows the gallery as you type;
- **Components**, with its count, then the contract's own categories, each with its count. A component the contract
  gives no category is under "Other". Nothing is guessed;
- **Rules**, with the count of intents;
- **Checks**, with "Not run yet", "All pass" or "N to look at";
- **Export catalog**, V5's export, unchanged;
- a closed **Technical details** at its foot, opening the older pages: the catalog table (with the interface blocks),
  the rule editor, the mapper, and Repository for an agent project.

At 820 and 390 px the rail is a modal sheet, opened from the toolbar like the list elsewhere; Escape closes it and
returns focus.

**The gallery.** The gallery's summary reads, for a new shadcn/ui project, "shadcn/ui 3.2.0 · 34 components in its
contract · 22 drawn · 8 wireframe · 4 gaps": the components our current contract declares, not the upstream
library's. Every figure is computed from the project's contract, its emit report and the registry the
workspace draws with; none is typed in. Filters: All, Drawn, Wireframe and Gaps, each with its count. One card per
component, each a specimen with the component's name, its state and its categories:

- **Drawn**: a one-component surface emitted in the browser by the path Build's screens use and drawn by the
  project's renderer through V6a's shared Thumbnail. **Drawn through its contents** is the same for a component with
  no A2UI component of its own (a form's field set, for instance), whose contents are drawn.
- **Wireframe**: the renderer has no drawing for it, so the honest wireframe is drawn and the card says so.
- **Gap**: the catalog cannot represent it. Nothing is drawn; the card gives the emitter's reason.
- **Not verified** (added by the correction in section 8): the emitter's report says nothing readable about it, so
  Composer claims neither that it is represented nor that it is a gap. None, once the catalog is emitted; until then
  no filter or count is shown.

A note under the gallery says what each state means, that a gap is never drawn as if it could be, and that a
specimen is a reference, not a screen: a screen that uses the component is still checked as a whole.

**What a specimen is.** A specimen comes from the first worked example that uses the component, cut down to it, or
from the bare component where no example uses it. It is drawn only if its surface passes every emission gate (the
browser's emit, as Build calls it) and every rule the design system sets for every screen. Rules an intent sets for a
whole screen ("a destructive screen contains an alert dialog") are about a screen's purpose, which a specimen has
none of; they are listed under Rules that apply and do not refuse the picture. Nothing is relaxed to make a picture.
Where no candidate passes, no specimen is shown, and the card and page say why while keeping the component's state:
Sonner stays a Wireframe, because the catalog represents it and the renderer would draw it as one, and its page names
the rule for every screen that forbids a toaster inside a screen (section 8).

**A component's page.** The stage shows one specimen per treatment the profile and renderer actually produce, each
labelled with the source variants it stands for:

- **shadcn/ui Button**: three treatments for six source variants: Default; Destructive, Outline and Secondary; Ghost
  and Link. A sentence says the catalog carries the six as three, so some look alike, and that keeping each distinct
  is planned (F2).
- **shadcn/ui Badge**: the catalog keeps its four variants apart, but this project's renderer draws them alike, so the
  page shows one treatment and says so. This is measured from the drawing in the browser, not assumed.
- **Astryx Button**: four variants, four treatments.
- A component with no variants shows one specimen.

The Inspector then has, each only where the source has something to say:

- **Use it for** and **Not for**, the contract's own `whenToUse` and `whenNotToUse`;
- **What it does here**: whether it collects a value, sends an action, is shown but not operable, or presents content
  (section 4 of the coverage baseline). A control drawn natively is not necessarily one that collects a value;
- **Rules that apply**, as links to Rules: those that name the component or one of its parts, or select one of its
  categories;
- **In use**, the project's screens and compositions that use it, as links that open them;
- a closed **Technical details**: the properties, the A2UI mapping for 0.9.1 and 1.0, the lifecycle ("described",
  "needs props" or "bare", derived as the catalog table derives it), and the existing editor of the description, Use it
  for, Not for and properties. It saves through the same `saveContract` with the same messages.

**Rules.** Each intent is a card with its name, one-line summary and rule count. A card opens to its full prose and
its rules, each led by what it means; the identifiers, severities and rule types are under Technical details. The
opened intent says "Saving re-checks every surface in the project." Rules no intent limits are shown as applying to
every screen.

**Checks.** It leads with the outcome: "All 14 examples pass every check", with the acknowledged findings counted, or
"N to look at", with one card per finding. **Run checks** calls the same `runValidate` as the existing validation
action. Every finding, as the gates report it, is under a disclosure.

**The older pages at phone width.** The catalog table and the rule editor scrolled sideways at 390 px (216 and 334 px,
documented in V6.0 section 6). Now nothing scrolls the page sideways at 390 or 320 px. The rule editor stacks to one
column. The catalog table's wide tables scroll inside their own region, which is named ("The catalog table, scrolls
sideways") and focusable only while it scrolls.

**The shared Thumbnail.** Every specimen goes through V6a's Thumbnail, unchanged in its guarantees: inert,
`aria-hidden`, no focusable descendant, no live region, dialog semantics neutralised, no action dispatched, mounted
only near view, at most four drawing at once. V6c adds one option to it, `fit="content"`, so a small control is drawn
at its own size, centred, rather than as a speck in a screen-sized frame; it never draws above its own size.

## 2. The acceptance criteria

| # | Criterion | How V6c meets it | Tests |
|---|---|---|---|
| 8 | Design system is one place; no tabs or second row; the default build's views unchanged | The rail holds Find, Components and categories, Rules, Checks, Export catalog. No view row. The default build's files are byte-identical apart from build ids (section 6) | "the rail holds Find, Components…"; "each category's count…"; `composer-v4.spec.ts` (changed, section 5) |
| 9 | Specimens; every count and state computed; a gap draws nothing; no card draws what its renderer cannot | States from the emit report and the registry; gaps give the emitter's reason; specimens pass every emission gate and every-screen rule | "shadcn/ui: one card per component…"; "a gap draws nothing…"; "filters and search…"; "Astryx: 12 components…"; `model.test.ts` (16 tests) |
| 10 | One specimen per real treatment, collapsed variants labelled; Use it for, Not for, Rules that apply, In use; Technical details work as today | Treatments from the emitted catalog, merged when the renderer draws them alike; the editor saves as before | "shadcn/ui Button: three treatments…"; "shadcn/ui Badge…"; "Astryx Button…"; "a gap's page…"; "the Inspector…"; "a component with no use-it-for text…"; "Technical details hold…" |
| 11 | Rules and Checks lead with meaning; Run checks runs what Validate ran | Intent cards; Checks' outcome first, gate table under a disclosure; the same `runValidate` | "Rules: each intent is a card…"; "Checks: opens on the outcome…" |
| 12 | Nothing scrolls sideways at 1440, 1024, 820, 390 (measured), Design system included | Measured on every view of the destination, and the older pages at 390 and 320 | "nothing scrolls sideways at N px…" (four widths); "at 390 and 320 px the older pages…" |
| 14 | One Thumbnail; quiet, inert, no dialog roles, near view, four at once, no side effects | Every specimen through the shared Thumbnail; sampled while the gallery draws | "thumbnails are inert and quiet…" |
| 15 | Dialogs framed whole | The Alert Dialog's and Dialog's actions lie inside their pictures, in the gallery and on the page | "a dialog's specimen is framed whole…" |
| 16 | The V5 budget holds; a count check for Design system | The budget unchanged (section 6). The gallery's 34 pictures: all quiet, fewer than 34 mounted at first, never more than four drawing | "thumbnails are inert and quiet…" |
| 19 | One `h1` per page | The toolbar's title on every view | "nothing scrolls sideways…" asserts it at each width |
| 26 | axe colour contrast, light and dark, every Design system view | axe on the gallery, a component, Rules and Checks, in both appearances | "axe passes on every view in dark"; "… in light" |
| 27 | V5 not regressed | The experimental suites pass; five existing tests changed where they named V5's view row (section 5) | The full experimental run (section 6) |
| 28 | Boundaries | `check-default-artifact` clean; the local-only isolation step passes; no contract, catalog, emitter, pin, authority or runner change | Section 6 |

The A2UI 1.0 test ("at A2UI 1.0 the destination shows the same catalog") checks that counts and specimens do not change
with the protocol.

## 3. Found while building, and corrected

Found in the screens and in reading the data, and corrected before the record:

- **Rule severity.** Every rule read as a note: the code expected `error` and `warn`, and the contracts say `must` and
  `should`. Now read as the contracts write them.
- **Light appearance.** Screens taken with the browser's light preference stayed dark; Composer's light theme is its
  own setting. Taken through the setting, axe found green text below contrast in light. States now show as a dot and
  a border, with text in the body colour.
- **Repetition.** The wireframe sentence was on every card; it is now once, in the note. An intent whose description
  is one sentence showed it twice; now once.
- **Small specimens.** A button drawn in a screen-sized frame was a speck. Hence `fit="content"` (section 1).
- **The Card's specimen.** Its first example holds an open dialog, which covered the card. Candidates holding another
  overlay now come after every other.
- **Disclosures** had no marker and did not read as openable; they have one.
- **Phones.** The gallery showed one card per screenful; it is two across.

Corrected with a test that failed first:

- **The selectable card's behaviour.** Astryx's SelectableCard read as "presents content". Its `isSelected` is under
  `allOf` in the contract, which the behaviour reading missed. It now reads as "shows a state, collects nothing" (the
  card's selection is delivered, with no binding or action). `model.test.ts`, "a selectable card whose selection is only
  delivered…", failed first.
- **The lifecycle line** V6.0 section 6 lists under Technical details was missing. Two assertions failed first on
  `ds-lifecycle` not found ([evidence/v6c-lifecycle-first.txt](evidence/v6c-lifecycle-first.txt)).
- **The older pages' sideways scroll.** The new test failed first at 390 px, the catalog table's page 216 px too wide
  ([evidence/v6c-older-first.txt](evidence/v6c-older-first.txt)). The first correction left the rule editor scrolling
  inside by 119 px at 390, from its form fields; the second stacks those.
- **The Required checkbox** in the property form was stretched to the form's width by the fields' rule, a white bar in
  dark. Three assertions failed first ([evidence/v6c-checkbox-first.txt](evidence/v6c-checkbox-first.txt)); it is now a
  checkbox with a 44 px label.

One wording correction: the Button's note said the catalog "draws" the six variants as three. A catalog carries
treatments; the renderer draws them. It now says "carries".

## 4. Departures from V6.0's text

| V6.0 section 6 says | V6c does | Why |
|---|---|---|
| Filters All, Drawn and Gaps | All, Drawn, Wireframe and Gaps; a filter with no components is hidden | The owner's direction ("All, Drawn, Wireframe and Gaps … where useful"). Astryx has no wireframes, so it shows no Wireframe filter |
| Three states: Drawn, Wireframe, Gap | A fourth, "Drawn through its contents", counted with Drawn | Five shadcn/ui components have no A2UI component and dissolve into their contents. Calling them Drawn alone would claim a mapping they do not have; calling them gaps would deny they can be used |
| Use it for and Not for "from the description and the rules that cite it" | From the contract's `whenToUse` and `whenNotToUse` only | The rules are under Rules that apply. Quoting them again as advice would be inventing usage text |
| Not in V6.0 | "What it does here", the behaviour line | The owner asked that drawn and operable be told apart |
| The older pages (catalog table, rule editor) are not described | Under Technical details at the rail's foot, each with "Back to Design system", returning focus to its opener | The catalog table carries the interface blocks and the rule editor the edits; neither is in the new views, and both must stay reachable |
| Not in V6.0 | `fit="content"` in the shared Thumbnail | Small controls (section 3). One option on the one Thumbnail, not a second mechanism |
| Specimens drawn by "the project's renderer" | Drawn from A2UI 0.9.1 messages, as Composer draws all its screens | The 1.0 test shows the same catalog, counts and specimens at 1.0 |
| "Export catalog…" | "Export catalog", with no ellipsis | It downloads at once, as V5's did; it opens nothing |
| "Show every finding" | "Every finding, as the gates report it" | Says what is under it |

## 5. Tests

**New.**

- `e2e/composer-v6c.spec.ts`: 29 tests, in the experimental project. Its first 26 were run against `main`'s
  experimental build before V6c; all 26 failed, each on an element V6c adds
  ([evidence/v6c-failing-first.txt](evidence/v6c-failing-first.txt); only the filtered output was kept, recovered
  verbatim). The later tests, and the assertions added to existing ones, are in section 3 where they failed first. Two
  were written with what they guard and did not fail first: the content-fit test, which asserts the attribute the fix
  sets, and the dialog-framing test (criterion 15), which guards V6a's framing on the new specimens.
- `apps/composer/experimental/design-system/model.test.ts`: 16 unit tests of states, categories, specimens, variants,
  rules and behaviour. The specimen test emits every component's candidates and has a 60-second timeout, because it ran
  past the default under a loaded machine.
- `apps/composer/experimental/shell/places.test.ts`: one new test, the older pages' routing and their return.

**Changed**, where a test named the view row V6c removes or the old labels:

| Test | Change |
|---|---|
| `places.test.ts`, "gives Design system Repository only for an agent project" | The labels Catalog and Governance become Components and Rules; the test ids are unchanged |
| `e2e/composer-v4.spec.ts`, the three places | Design system's views are asserted in its rail, not in a row under the bar, which no longer exists |
| `e2e/composer-v1-bar.spec.ts:282`, the bar's height across views | Reaches each Design system view through the rail, opening the sheet where it is one |
| `e2e/composer-blocks-provenance.spec.ts:101`, the Catalog's bundled blocks | Opens the catalog table from the rail's Technical details, where the interface blocks now are |
| `e2e/workspace.ts`, `goToView` | In an experimental build, opens the rail (and its Technical details for Repository) before a Design system view; a default build is unchanged |
| `e2e/composer-v5-journeys.spec.ts:659`, Walk through's Escape test | Waits for the step's heading to take focus after Next before focusing a control in the artboard. Added after CI; see below |

`playwright.composer-experimental.config.ts` adds the spec to the experimental project. No assertion was removed or
weakened, and no test was skipped.

**Corrected after exact-head CI.** CI on `a1cdb0c`
([run 48548529660](https://github.com/aestheticfunction/dspack-studio/actions/runs/48548529660)) failed one V6c test,
"a small control fills its specimen, centred, and is never drawn above its own size": it measured the Button specimen
at 1.0016741 against a limit of 1.001. Every other test passed (experimental: 679 passed, 3 skipped).

- **The cause was the measure, not the drawing.** The test divided the button's drawn width by `offsetWidth`, which
  the browser rounds to a whole pixel. In CI's fonts the button is 112.1875 px wide, and 112.1875 / 112 is exactly the
  1.0016741 CI reported. Locally the button is 134.84 px, which rounds up, so the same measure read below 1 and the
  test passed.
- **A probe confirmed it** ([evidence/v6c-scale-probe.txt](evidence/v6c-scale-probe.txt)). The shared Thumbnail
  applies a scale of exactly 1 (`matrix(1, 0, 0, 1, …)`). With the button forced to CI's width, the old measure gives
  CI's 1.0016741 and an unrounded measure gives 0.99999. With the picture drawn 0.5% too large, the unrounded measure
  gives 1.005, so it still catches a small enlargement.
- **The correction** divides the drawn width by the button's own layout width, unrounded, from `getComputedStyle`.
  The limit stays 1.001, and the share and centring assertions are unchanged. Nothing in the product changed. The V6c
  spec passes 29 of 29 locally with it.

**A second correction, after CI on `e62025f`**
([run 48554525577](https://github.com/aestheticfunction/dspack-studio/actions/runs/48554525577)). Every V6c test
passed, but one of V5's Walk-through tests failed: "4: Escape: a control in the artboard keeps it…" (experimental: 679
passed, 3 skipped). It had passed in CI on `a1cdb0c` and in every local run. V6c changes neither the journey code nor
this spec.

- **The test focuses a control in the artboard and presses Escape**, expecting Walk through to stay. In CI, Walk
  through was left instead, as it is when Escape reaches anything that does not handle it.
- **The likely cause is V6a's known deferred focus move.** After Next, Composer moves focus to the step's heading two
  frames later. The test waited only for the heading's text. A local trace
  ([evidence/v6c-walk-focus-trace.txt](evidence/v6c-walk-focus-trace.txt)) shows the test starting its next step while
  that move is still pending. It passes because the move lands about 17 ms before the test's own focus. If the test's
  focus came first, the move would take it back to the heading and Escape would leave Walk through: CI's failure.
- **The failure was not reproduced locally.** Slowing the CPU (6× and 20×) and delaying every animation frame (5 to
  40 ms) all passed, because Playwright's own steps wait on the same frames. The cause above is therefore the likely
  one, not a proven one.
- **The correction** waits for the heading to take focus before focusing the control, as `e19b074` did for five
  similar tests in V6a. No assertion was removed. The Walk-through tests pass, and this one passed five times in a
  row. The application-level correction, that a deferred move must not override a newer focus change, stays
  scheduled for the V6 close.

## 6. Verification

On the final tree, locally:

| Check | Result |
|---|---|
| The experimental suite, both projects | On `a1cdb0c`'s tree: 680 passed, 3 skipped, none failed or flaky. Exact-head CI is recorded in the pull request |
| The V6c spec alone | 28 passed; the dialog-framing test, added after, passed alone. All 29 run in the full suite, and 29 of 29 passed alone after the correction in section 5 |
| The V5 budget, alone, three runs | Counts exact (12: 6 / 527 and 12 / 828; 20: 6 / 594 and 20 / 1365). Strip 0.98, 1.17, 1.12; Overview 1.53, 1.67, 1.64: inside the watch ranges, thresholds unchanged ([evidence/v6c-budget.txt](evidence/v6c-budget.txt)) |
| Unit tests (Composer) | 1,239 of 1,239 in four runs. A fifth, the first, had one failure whose name was lost with the cut output; it did not recur. Recorded as unexplained, not as fixed |
| Types | `tsc --noEmit` clean |
| Default build | `check-default-artifact`: "30 files clean of 98 markers". Against `main`'s default build: 27 of 30 files byte-identical; `index.html`, `404.html` and `index.txt` differ only by the build id, at the same sizes |
| Local-only build | `check-experimental-deploy --local-artifact`: "out-local carries all 4 runner markers; out-experimental carries none" |

The protocol checks, the hosted-AI check and the Cloudflare preview run in CI. Nothing was deployed, nothing in
Cloudflare was changed, and the experimental workspace was not activated publicly.

**Screens** ([screens-v6c/](screens-v6c/)), dark unless named light, one CSS pixel per pixel:

| Screen | Shows |
|---|---|
| `01-gallery-*` | The shadcn/ui gallery at 1440 (and light), 1024, 820, 390 (and light) |
| `02-button-*` | Button's three treatments, at 1440 (and light), 820 and 390 |
| `03-badge-1440`, `03b-badge-technical-1440` | Badge as one treatment, and Technical details with the lifecycle line and the editor |
| `04-gap-tooltip-1440` | A gap's page: nothing drawn, the emitter's reason |
| `05-astryx-gallery-1440`, `06-astryx-selectable-card-1440` | Astryx's gallery, and SelectableCard's treatments (13 variants, 13 treatments) |
| `07-rules-*` | Rules at 1440 (and light), 1024, 390 |
| `08-checks-*` | Checks after Run checks, at 1440 (and light), 820, and 390 light |
| `09-*`, `10-*`, `11-*` | The catalog table, the rule editor and the mapper at 390, nothing scrolling the page sideways |

The scripts that took them are in [evidence/](evidence/) (`shots-v6c*.cjs`, `shots-v6c-jpeg.py`).

## 7. Known limitations

- **The catalog table scrolls inside its region at phone width.** Its tables are 236 px wider than the page at 390 and
  306 px at 320. The page does not scroll; the region does, and is named and reachable by keyboard while it does.
- **Rules selected by category** show the rule's own first sentence, which may not say how it concerns this component:
  Tooltip lists "An alert dialog is a single focused interruption.", because that rule forbids any overlay inside an
  alert dialog. It is accurate, but terse.
- **The shown-not-operable set** for shadcn/ui is typed against the renderer package's `ValueEntry` type, so a new entry
  there fails to compile until it is placed; its membership is still written in Composer. C5c replaces it.
- **Treatment comparison is in the browser.** Only shadcn/ui's Button and Badge and Astryx's Button are asserted by a
  browser test. Every other page was measured once, by a probe, with both comparisons (section 8); the comparison's
  sensitivity is asserted without a browser by `look.test.ts`.
- **Specimens are drawn in the design system's light appearance only.** Drawings are merged only when their markup is
  identical, so a merge holds in either appearance; a dark specimen is not shown.
- **Repository's older page** (agent projects) was not measured at phone width; agent mode runs against the default
  build.
- **The intermittent unit failure** (section 6).
- Checked in Chromium only, with no screen reader.

## 8. The owner's correctness checks, and the correction

The owner provisionally accepted V6c at `9dccf35` (CI run
[48560584167](https://github.com/aestheticfunction/dspack-studio/actions/runs/48560584167)), subject to three bounded
checks before integration ([ACCEPTANCE.md](ACCEPTANCE.md), section 10). They found three honesty defects and one latent
comparison defect, all in the experimental Design system destination. Each is corrected, with tests that failed first
([evidence/v6c-check-failing-first.txt](evidence/v6c-check-failing-first.txt)), so the corrected head goes back to
the owner before it is merged.

**Check 1: specimen validation and capability honesty.**

| Condition | Finding | Result |
|---|---|---|
| No universal rule is omitted | The specimen path keeps every rule without `appliesTo`, the same test the linter uses to scope a rule (`dspack-gen`'s `core/lint/rules.js`: a rule with `appliesTo` applies only to the intents it lists). Rules that warn (`should`) are not refusals, as for a screen. Verified for both contracts: shadcn/ui's 49 rules, Astryx's 14 | Holds; unchanged |
| No screen-generation, composition, approval or publication gate changes | `git diff 4b3d955 9dccf35` is empty for `packages/`, `apps/composer/app/`, the authority, the runner and the agent. The specimen path calls the existing `lintOneSurface` and `browserEmit` with a narrowed copy of the contract; nothing it does reaches another path | Holds; the correction changes none of them either |
| The UI does not imply a specimen is a validated, usable screen | The gallery's note said each picture was drawn "as a screen would be" | **Corrected**: "A specimen is a reference, not a screen: a screen that uses the component is still checked as a whole." |
| A representable component whose specimen is refused stays distinct from an unsupported one | The frame of a refused specimen read "Not drawn", and its words "so it is not drawn", beside a Drawn or Wireframe state. Astryx's Dialog card read "Not drawn … Drawn … so it is not drawn" | **Corrected**: the frame reads "No specimen" (a gap's still reads "Not drawn"), the words "so no specimen is shown"; the state is kept |
| A catalog not yet emitted is unverified, not unsupported | Without an emit report every component was classed a gap ("The catalog has not been emitted yet."), so the filters read "Gaps 34" while emitting, and a component's page claimed the catalog "cannot represent" it. A component the emitter did not report, or reported as a component Composer cannot read, was a gap too | **Corrected**: a new state, **Not verified**, for all three; no filter or count is shown until there is a report; its page says Composer claims neither way |

**Sonner, representation against permission.** The catalog represents Sonner, as its own `Sonner`, and the renderer has no
drawing for it, so its state is Wireframe. The rule `rule.no-toaster-in-surface` is a rule for every screen: Sonner
mounts one Toaster at the app's root, and a surface that declares another splits the toast queue and announces every
toast twice. So no screen may contain it, and no specimen is shown. Its page now says exactly that: "No specimen is
shown. The catalog represents Sonner, and this project's renderer would draw it as a wireframe, but a rule for every
screen forbids it inside a screen:", followed by the rule's meaning, which leads to it in Rules. The rule's raw
finding is not shown there: it names the intent of the surface it was checked in, and a specimen has no purpose of its
own. Astryx's Dialog shows the other kind: drawn natively, but no worked
example uses it, and on its own it fails the catalog's checks (its required `child` has no value after emission); the
page says so, with the check's finding behind "What the check found". No new validation architecture: a refusal now
carries its kind (`rule`, `checks`, `casualty`, `nothing`, `loading`) and, for a rule, the rule's id, which the
existing finding already gives.

**Check 2: variant comparison.** The renderer comparison merged two treatments when nine computed properties (colours,
top border, font weight, text decoration, shadow, opacity) matched for every element drawn. It could merge treatments
differing in size, padding, margin, type size or face, line height, letter spacing, case, alignment, layout, gap,
radius, other borders, outline, background image, words, element, icon or icon geometry, and classes that resolve
alike in one appearance only. `look.test.ts` holds 22 negative controls, one for each, and 21 failed against the first
comparison (a drawing with an icon and one without it already differed in their count of elements); three more show
that identical drawings, and drawings that differ only in generated ids, are still merged, and that an empty frame has
no look. The comparison (`look.ts`) now merges only drawings whose markup (element, classes, inline style, the
attributes that change a drawing, words, SVG geometry and paint) and computed look (layout box, spacing, every border
and radius, typography, colour, shadow, outline, paint) are the same for every element; ids generated per drawing are
left out, and a control shows they do not keep identical drawings apart. Because the classes must match, a merge holds
in either appearance.

Today's merges were real. On all 41 component pages of both systems, the first and the strict comparison give the same
treatments ([evidence/v6c-treatment-merges.txt](evidence/v6c-treatment-merges.txt)). The one merge is shadcn/ui's
Badge, and it is genuine: the catalog emits `default`, `secondary`, `outline` or `destructive`, and the renderer keys
its classes on `neutral`, `info`, `success` and so on, so all four fall back to `neutral` and draw identical markup.
That is a renderer fidelity defect, left to the separate renderer work alongside F2. No screenshot-comparison
framework was added.

**Check 3: coverage terminology.** [V6c-COVERAGE.md](V6c-COVERAGE.md) now describes the 34 and 12 as the components
our current contracts declare, and states that it is a contract-level capability inventory, not evidence of complete
upstream support or of live-agent execution. Its denominators are named as the owner listed them: declared by the
contract; mapped independently; represented through its contents; catalog entries; native renderer and wireframe
fallback; specimen shown (new: 29 of shadcn/ui's 30 representable components, 10 of Astryx's 11); and operability and
value collection. It adds Not verified (0 in both), corrects Astryx's Dialog row (two treatments, neither with a
specimen), and explains Badge's merge. In the product, the gallery's summary now reads "34 components in its contract",
and a collapsed variant's note "The shadcn/ui contract declares 6 variants of Button", so neither reads as a count of
the upstream library.

**What changed.**

- Code, all in `apps/composer/experimental/design-system/`: `model.ts` (the Not verified state and its count),
  `specimen.ts` (a refusal's kind, its rule and its words), `look.ts` (new: the comparison, moved out of
  `component-page.tsx` and made strict), `component-page.tsx` (the frame's words, the page's refusal with the rule
  and its link, no "As drawn" caption under an empty frame, Not verified in Technical details), `destination.tsx` (the
  state's words, the hidden filters, the summary, the note, the Not verified page) and `ds-css.ts`.
- Tests added: `look.test.ts` (25: 22 negative controls and 3 positive ones); in `model.test.ts`, "a component the emitter does not report is unverified…" and
  "a refused specimen says no specimen is shown…"; in `composer-v6c.spec.ts`, "a specimen is a reference, not a
  checked screen…", "Sonner's page…" and "Astryx Dialog…".
- Tests changed: in `model.test.ts`, the test that expected a catalog without a report to be all gaps now expects it
  all Not verified (the behaviour the owner ruled out), the two counts tests carry `unverified: 0`, and Sonner's test
  also asserts the refusal's kind and rule. In `composer-v6c.spec.ts`, the three summary assertions read "components in
  its contract", and the new Sonner test gained one assertion with the fix: an empty frame has no "As drawn" caption.
  No assertion was removed or weakened, and no test was skipped.
- Nothing outside the experimental destination: no gate, rule, approval, publication, catalog, emitter, renderer or
  default-build file.

**Screens** ([screens-v6c/](screens-v6c/)): `12-sonner-card-1440` (Sonner's card and the gallery's note),
`12b-sonner-page-1440` (the refusal naming the rule), `13-astryx-dialog-1440` (drawn natively, no specimen, the
check's finding), and `05-astryx-gallery-1440`, retaken. The script is `evidence/shots-v6c-check.cjs`.

**Verification** of the corrected head (the full experimental suite, unit tests, types, the default and local-only
artifact checks, and exact-head CI) is recorded in #182's description, so that recording it needs no further commit
and CI run.

## 9. What stays scheduled

Not touched by V6c, and in their places ([ACCEPTANCE.md](ACCEPTANCE.md), sections 7 to 9):

- **B3 to B6**: refusal explanations, toast placement, screen names, Reuse's honest label. Before final V6 acceptance.
- **M1's refinements**: R1 and R4 with B5; R2, R3, R6 and the deferred-focus correction at the close; R5.
- **The first visit's hierarchy**, adapting to whether a model is connected.
- **At the close**: `scrollable-region-focusable` (B1's Storyboard axe exclusion removed with its fix), the element-count
  baselines re-recorded, WebKit for R2 where available.
- **The Agents cards** reuse the shared Thumbnail in V6d.
- **F2** keeps the six Button variants distinct; V6c shows the three treatments the catalog carries today.
