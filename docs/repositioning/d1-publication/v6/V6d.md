# V6d: Agents, the Playground and connected Publish in the shell

The owner authorized V6d after V6c's integration ([ACCEPTANCE.md](ACCEPTANCE.md), section 11): the sample's Playground
and Agents, and the local-only connected Publish tab, brought into the workspace's shell per [V6.0.md](V6.0.md)
section 7. It is a designer-facing change: no authority, eligibility rule, approval, publication, confirmation or
protocol behaviour changes. This file covers:

- what V6d built;
- how it meets the acceptance criteria that apply (12, 13, 14, 19, 26, 27 and 28);
- what was found while building it and corrected;
- where it departs from V6.0's text, and why;
- every test it added or changed;
- its verification, its screens and its known limitations;
- what stays scheduled.

| | |
|---|---|
| Based on | `main` at `bbffc92`, #182's merge, plus `e796b9b` (V6c's integration record) |
| Authorized by | The owner's acceptance of V6c and authorization of V6d (2026-12-10) |
| Commits | `e57b721`, the tests, written to fail first; `8cd3471`, the code with the test changes it needs; `a9673ad` then `205501a`, and `d684f37` then `efbd536`, a test and then its fix for each Approved for list (section 3); `939a516`, this record, the screens and the evidence; then, after exact-head CI, `84cfd91` and `cf5eff4`, a test and then its fix for Ask again (section 3), and this record's update |
| New | `e2e/composer-v6d.spec.ts` (22 tests, experimental, run at A2UI 0.9.1 and 1.0) and `e2e/composer-local-v6d.spec.ts` (3 tests, local-only) |
| Edited | Under `apps/composer/experimental/`: `workspace/discovery-panel.tsx`, `workspace/gallery-view.tsx`, `workspace/library.tsx`, `workspace/playground.tsx`, `workspace/connected/panel.tsx`, `workspace/element-inspector.tsx`, `workspace/state-editor.tsx`, `shell/shell-ui.tsx`. The experimental Playwright config (the V6d spec in both A2UI projects) and the local one (its new spec), `e2e/workspace.ts` (a check both V6d specs share), and six places in three existing tests (section 5) |
| Not built | V6e and the close. B3 to B6, M1's refinements and the first visit's hierarchy keep their places (section 8). F2, C5c, `x-source` provenance, the conversion and portability are not started |
| Unchanged | The default build. No discovery rule, eligibility evaluation, approval, publication, confirmation, authority, runner, storage record, protocol schema, catalog, emitter, renderer or pin. The connected Agents view (D1.2) and its words |

## 1. What V6d built

### Agents (the device-only build)

Agents is now a page of the shell, drawn as the Compositions gallery is.

- **Toolbar.** "Agents on this device" is the page's one `h1`. At its end are the A2UI version it evaluates for
  (approvals are per A2UI version) and **Ask again**. It stays in view while the Agents page scrolls inside the frame;
  where the whole window scrolls (a phone, a wide but short window) it scrolls with the page, so it never sits beneath
  the application bar.
- **One sentence** replaces the two paragraphs: "Evaluated from this device’s approvals when asked; nothing is
  published, and no agent outside this page sees it."
- **Could use now.** Each version a simulated agent could use is a card: its picture, its name and version, and its
  standing ("Approved in the sample · not published", or "Approved on this device · not published"). Its one action is
  **Open**, which opens that exact version in Compositions. **More** holds **Test in Playground** and **Resolve as a
  local agent**, as before. Choosing an item returns focus to More before the item runs, so Resolve leaves focus where
  the person was, and Test in Playground still moves it to the Playground.
- **Not yet.** Each version not usable now is a card with its picture (dimmed), its version and standing, its reasons
  as before, and **Open v{n} in Compositions**, which opens its Publish tab where the reasons can be addressed.
- **A resolution** is shown above the groups, so it is in view when Resolve runs from a card low on the page. Its words
  and **Resolve this exact reference again** are unchanged.
- **The machine-readable result** stays, closed, at the page's foot.

The pictures are drawn by the same hook as the Compositions gallery's (`useCardPictures`, extracted from
`gallery-view.tsx`): through the canvas's own pipeline, under the packaged rules, with the canvas's registry, and shown
by the shared Thumbnail. A version whose picture cannot be drawn says why in two or three words ("Withdrawn here",
"Checks don’t pass", "Refused now", "No example to draw"); the card beside it gives the reasons.

### Agents (connected, local-only)

D1.2's connected Agents view is unchanged. The device's own evaluation inside it, closed under "What the Playground on
this device can use", uses the same cards, a heading level lower, and keeps its own heading, sentence and Ask again.

### The Playground and Compositions

- **"Library" becomes "Compositions"** wherever the Playground or Compositions says it: Open … in Compositions (three
  links), the two withdrawal sentences, Compositions' "preview only" announcement and its start-up failure, and the
  Inspector's two notes on previewed actions.
- **One `h1` per page.** The Compositions version bar's title and the Playground toolbar's title are now the page's
  `h1`. The visually hidden "Composition Library" and "Interactive Playground" headings are gone. Before a screen is
  shown, the Playground's title says what the page asks for ("Choose a task"), or names the task running, never the
  place. The Compositions panel's hidden heading is "All compositions", as the gallery's is, so the place's name is in
  the bar only. The Playground's title is 17 px on wide screens, as the Compositions bar's and the Agents toolbar's are.

### Connected Publish (local-only)

The Publish tab reads as the Inspector's other sections do: facts first, as labelled lines, then actions.

- **Approved for**: one labelled line per A2UI version, its label beside its words, holding only facts (the approval and
  the authority's checks). The Sample's own Publish tab shows its Approved for the same way. After the lines and their
  note come the actions: **Approve for A2UI …** or **Restore for A2UI …** for each version that needs one, then
  **Withdraw approval…**. Each names the A2UI version it is for, so it reads the same away from its line.
- **Published to**: each record is a labelled line; a live record keeps its own **Stop publishing…** at the end of its
  line, because that label needs its line. **Publish to an agent group for A2UI …** follows the records.
- Every word, confirmation, dialog, test id and data attribute is unchanged. D1.1b's and D1.2's local tests pass
  unchanged.

## 2. The acceptance criteria

| # | Criterion | How V6d meets it | Tests |
|---|---|---|---|
| 12 | Nothing scrolls sideways at 1440, 1024, 820, 390 | Agents and the Playground measured at each width; the connected Publish tab at 1440 and 390 | "12 at N px…" (four widths); "V6d: the Publish tab at N px…" (local) |
| 13 | Agents: one sentence, Open per card, More's two items. Playground says Compositions. Connected Publish keeps every word and test; the local isolation step passes | As section 1 | "13: one toolbar holds the title…"; "13: a version agents could use is a card…"; "13: More works by keyboard…"; "13: a version agents can't use yet…"; "13: Agents and the Playground say Compositions…"; "13 and 26: Ask again keeps keyboard focus…"; "13 at N px: the Sample's Approved for…"; "V6d: Approved for is its facts…" (local); the D1.1b and D1.2 local suites, unchanged |
| 14 | One Thumbnail; quiet, inert, no dialog roles, near view, four at once, no side effects | Every Agents picture through the shared Thumbnail and the gallery's drawing hook | "14: inert, hidden, quiet, no dialog semantics…"; "14: at 390 px, only the pictures near view are mounted" |
| 19 | One `h1` per page; the place's name in the bar only | Compositions, the Playground (choosing and running) and Agents | "19: Compositions, the Playground and Agents…" |
| 26 | axe colour contrast, light and dark | Agents (with a resolution and More open) and the Playground, both appearances, at 1440 and 390; the Publish tab at 1440 and 390 | "26 in dark/light at N px…"; "V6d: the Publish tab at N px…" (local) |
| 27 | V5 not regressed | The experimental suites pass. Existing tests changed in six places: four pressed an Agents action that is now in More, one found the bar's title as an `h2`, and one axe scan now runs from the page's top (section 5) | The full experimental run (section 6) |
| 28 | Boundaries | `check-default-artifact` clean; the local-only isolation step passes; no contract, catalog, emitter, pin, authority or runner change | Section 6 |

## 3. Found while building, and corrected

- **The card's More menu would have been clipped.** Gallery cards clip their contents to round the picture's corners,
  which would cut off a menu opening past the card's edge. Agents cards do not clip; their pictures keep the corners.
- **On a phone every Agents picture mounted at once.** The Agents view scrolls inside itself on wide screens, and kept
  that style where the whole page scrolls instead. The shared Thumbnail measures nearness from the nearest scroller, so
  every picture counted as near. Where the page scrolls as a whole, the Agents view no longer claims to scroll; the
  pictures mount by their distance from the window, as the test now asserts.
- **In a wide but short window the Agents toolbar hid beneath the application bar.** Below 600 px of height the whole
  window scrolls, and the toolbar, sticky at the top, held to the window's top, beneath the sticky application bar: its
  title, A2UI control and Ask again were hidden, focus included (WCAG 2.2 SC 2.4.11). Measured at 1280 × 560 and
  1024 × 560, the two overlapped by 48 px. Where the whole window scrolls, the toolbar now scrolls with the page, as it
  already did on a phone. Two new tests failed for this before the fix (section 5).
- **Axe reported a card's link beneath the sticky application bar.** The full run's A2UI 1.0 pass failed the existing
  discovery test at 390 px: focusing the machine-readable details at the page's foot had scrolled a not-yet card's
  **Open v… in Compositions** link part-way beneath the application bar, and axe's target-size rule reported it as
  partly covered by the bar's Compositions and Playground buttons. On a phone the window scrolls and the bar stays on
  top (V1.11), so content passes beneath it; with V6d's taller cards, the A2UI 1.0 page left a link there. This is not
  changed in the product. What matters is that nothing reached by keyboard is left beneath the bar, and a new test
  asserts it for every Agents control, forwards and backwards. The existing test now scans from the page's top (section 5).
  The toolbar defect above was found while diagnosing this; it was not this finding's cause.
- **The Approved for lines sat side by side** (found in V6d's screens). The list has two columns, label and words, and
  each A2UI version's line is wrapped in its own element; each wrapper took one cell, so the 0.9.1 line filled the first
  column and the 1.0 line sat beside it in the second, each label above its words. In the connected tab, D1.1b's Approve
  button inside the 1.0 line had kept that column wide; once V6d moved the button to the actions after the lines, the
  1.0 words were squeezed to 32 px and broke mid-word. The Sample's own Publish tab had the same structure, untouched by
  V6d, with short words that fitted, so after V6d the two tabs no longer matched. Each line now spans both columns and
  shares them (a subgrid), in both lists, from one rule in the workspace's stylesheet. Tests failed for this before each
  fix (section 5).
- **Ask again gave up focus whenever it asked** (found by exact-head CI on `939a516`). Ask again was disabled while
  discovery ran, and a disabled button gives up focus. Pressing it by keyboard dropped focus to the page; so did the
  page asking again on its own, which it does whenever the library changes, if Ask again had focus at that moment
  (WCAG 2.2 SC 2.4.3). CI's A2UI 1.0 pass of "14: … drawing moves nothing" hit the second case: the test focuses Ask
  again just after opening Agents, and on CI's slower machine the page asked again after that. Locally the same test
  passed every time, so the test that exposes it deterministically presses Enter on Ask again. The defect predates V6d
  (the button was disabled the same way on `main`); V6d made it visible by putting Ask again in the page's toolbar and
  asserting that focus stays put. It is not the V5 deferred focus move scheduled for the close, which is a different
  mechanism. Ask again now says "Checking…", is marked `aria-disabled` and ignores a second press while it asks, and
  keeps focus throughout. The criterion 14 test is unchanged. A test failed for this before the fix (section 5).
- **The Compositions panel's hidden heading repeated the place's name** ("Compositions"). It is "All compositions",
  as the gallery's heading is. The phone sheet it names is still found by the existing test, which matches "Compositions"
  within its name.

## 4. Departures from V6.0's text

| V6.0 section 7 says | V6d does | Why |
|---|---|---|
| Prototype screen 40 shows Test in Playground as a visible button | Open is the one action; More holds Test in Playground and Resolve | Section 7's text and criterion 13, which govern |
| Not in V6.0 | Not-yet cards carry a dimmed picture | The same work, recognisable in both groups; dimmed so they do not read as usable |
| Not in V6.0 | The resolution moved above the groups | Resolve runs from a card anywhere on the page; its answer must be in view |
| "Facts first, as labelled lines, then actions" for Publish | Stop publishing… stays at the end of its record's line | Its label, unchanged by the owner's direction, does not name the group or A2UI version; away from its line it would be ambiguous |

## 5. Tests

**Added, experimental** (`e2e/composer-v6d.spec.ts`, 22 tests). Sixteen were written first, against `main`'s code:
13 failed for the reasons expected and 3 passed (the sideways guards at 1440, 1024 and 820, which already held)
([evidence/v6d-failing-first.txt](evidence/v6d-failing-first.txt)). Six were added later (section 3): three after the
first full run, two after the screens and one after exact-head CI:

- "12 at 1280 × 560…" and "12 at 1024 × 560: where the whole window scrolls, the Agents toolbar never sits beneath
  the application bar". Both failed against V6d's earlier build, the toolbar 48 px beneath the bar
  ([evidence/v6d-failing-first-toolbar.txt](evidence/v6d-failing-first-toolbar.txt)), and pass with the fix.
- "12 and 26 at 390 px: every Agents control reached by keyboard, forwards or backwards, is clear of the bar". A guard:
  it passed on the earlier build too, since on a phone the toolbar already scrolled with the page.
- "13 at 1440 px…" and "13 at 390 px: the Sample's Approved for is one labelled line per A2UI version". Both failed
  against V6d's build before the fix, under both A2UI versions: each label sat above its words, the two lines side by
  side ([evidence/v6d-failing-first-sample-lines.txt](evidence/v6d-failing-first-sample-lines.txt)).
- "13 and 26: Ask again keeps keyboard focus while it asks, and says so". It presses Enter on Ask again and watches
  every frame until the answer is back: focus must stay on Ask again, which must say "Checking…" and be marked
  unavailable meanwhile. It failed against `939a516`'s build under both A2UI versions, focus on the page's body
  ([evidence/v6d-failing-first-ask-again.txt](evidence/v6d-failing-first-ask-again.txt)), and passes with the fix.

The spec is registered in both A2UI projects (0.9.1 and 1.0), since the Agents page is evaluated per A2UI version; all
22 pass in each.

**Added, local-only** (`e2e/composer-local-v6d.spec.ts`, 3 tests), registered in the local config. Written first,
against the local-only build of `main`'s code: the facts-then-actions test failed for the reason expected (an Approve
button among the per-version lines), and the two axe and sideways guards passed, as they already held
([evidence/v6d-failing-first-local.txt](evidence/v6d-failing-first-local.txt)). After the screens, all three gained one
assertion, that Approved for is one labelled line per A2UI version, and all three failed for it against V6d's local
build before the fix ([evidence/v6d-failing-first-lines.txt](evidence/v6d-failing-first-lines.txt)). The check is in
`e2e/workspace.ts`, shared with the experimental test of the Sample's list.

**Changed** (no assertion removed; each listed with its reason):

| Test | Change |
|---|---|
| `e2e/composer-discovery.spec.ts`, the eight demonstrations | Opens the card's More before Resolve as a local agent |
| `e2e/composer-discovery.spec.ts`, axe at 1440 and 390 | Reaches Resolve by keyboard through More (Enter, then End), asserting Resolve has focus before pressing Enter |
| `e2e/composer-playground.spec.ts`, the Playground at each width | Opens the card's More before Test in Playground |
| `e2e/composer-playground.spec.ts`, the Playground in a custom appearance | Opens the card's More before Test in Playground |
| `e2e/composer-v3-toolbar.spec.ts`, `toolbarRow` and "one row at 1024, 1280 and 1440 px…" | The bar's title is found as the `h1` it now is (criterion 19), where it was found as an `h2`. The same six controls must share one row |
| `e2e/composer-discovery.spec.ts`, "the Agents view passes axe at 390 px…" | Returns the page to its top before the axe scan, after the keyboard steps, which are unchanged. Focusing the details at the page's foot had left a card's link beneath the sticky application bar, where axe's target-size rule reports whatever is there (section 3). That no control reached by keyboard is left beneath the bar is asserted by a new V6d test |

## 6. Verification

On `efbd536`'s code, before exact-head CI, locally:

| Check | Result |
|---|---|
| The experimental suite, both projects | 725 passed, 3 skipped, none failed or flaky (11.2 minutes). Exact-head CI is recorded in the pull request. An earlier full run, before the toolbar fix, failed one test: the axe finding in section 3 |
| The V6d spec, with V3's toolbar spec | 60 of 60: the V6d spec's 21 tests under each A2UI version, and V3's toolbar tests with the bar's title as an `h1` |
| The local-only suite | 59 of 59 (3.8 minutes): D1.1b's and D1.2's tests, unchanged, and V6d's three |
| The V5 budget, alone, three runs | Counts exact and as V6c's (12: 6 / 527 and 12 / 828; 20: 6 / 594 and 20 / 1365). Strip 1.11, 0.98, 0.97; Overview 1.62, 1.54, 1.49: inside the watch ranges, thresholds unchanged ([evidence/v6d-budget.txt](evidence/v6d-budget.txt)) |
| Unit tests (Composer) | 1,266 of 1,266 |
| Types | `tsc --noEmit` clean |
| Default build | `check-default-artifact`: "30 files clean of 98 markers". Against `main`'s default build, built in the same worktree from `main`'s experimental sources: 25 of 30 files byte-identical at the same path; the build-id directory's two files are identical under the new id; `index.html`, `404.html` and `index.txt` are the same size and differ only by the build id and one per-build token |
| Local-only build | `check-experimental-deploy --local-artifact`: "out-local carries all 4 runner markers; out-experimental carries none" |

**After exact-head CI.** CI on `939a516` ([run 48630725417](https://github.com/aestheticfunction/dspack-studio/actions/runs/48630725417))
passed every check but one test: the experimental step had 724 passed, 1 failed and 3 skipped, the failure being the
Ask again finding in section 3. On the corrected code (`cf5eff4`), locally:

| Check | Result |
|---|---|
| The V6d and discovery specs, both projects | 52 of 52 |
| The other experimental specs that open Agents (D1.1a, its remediation, D1.3a, the Playground), both projects | 113 passed, 3 skipped (the existing guards for the older protocol version) |
| The local-only Agents specs (D1.2's, D1.3a's and V6d's) | 16 of 16 |
| Types | `tsc --noEmit` clean |
| Default build | `check-default-artifact`: "30 files clean of 98 markers"; against `main`'s, the same result as above |
| Local-only build | `check-experimental-deploy --local-artifact`: "out-local carries all 4 runner markers; out-experimental carries none" |

The full suites were not re-run locally; exact-head CI on the new head runs them, and is recorded in the pull request.

The protocol checks, the hosted-AI check and the Cloudflare preview run in CI. Nothing was deployed, nothing in
Cloudflare was changed, the experimental workspace was not activated publicly, and the local runner stayed on loopback
with its synthetic people, groups and keys.

**Screens** ([screens-v6d/](screens-v6d/)), dark unless named light, one CSS pixel per pixel:

| Screen | Shows |
|---|---|
| `01-agents-*` | Agents at 1440 (and light), 1024, 820 and 390 (and light): the toolbar, the sentence, and the Could use now cards with their pictures |
| `02-agents-more-1440` | A card's More open: Test in Playground and Resolve as a local agent |
| `03-agents-not-yet-*` | The Not yet cards, dimmed, each with its reasons and Open v… in Compositions, at 1440 and 390 |
| `04-playground-*` | The Playground choosing a task, its title the page's one `h1`, at 1440 (and light), 1024, 820 and 390 (and light) |
| `05-playground-fix-in-compositions-1440` | A task that cannot run yet, with Open … in Compositions |
| `06-connected-publish-*` | The local-only connected Publish tab for Hotel results v4, at 1440 and 390, dark and light: Approved for as labelled lines, its actions after it, then Published to |
| `before/*` | Agents, the Playground and Compositions as they were on `main`, dark, at 1440, 820 and 390 |

The connected Publish tab as it was is in D1.1b's record
([../d11b/screens/02-v4-publish-panel-1440.jpg](../d11b/screens/02-v4-publish-panel-1440.jpg)), and V6.0's
exploration of it in [screens/42-connected-publish-1440.jpg](screens/42-connected-publish-1440.jpg). The scripts that
took them are in [evidence/](evidence/): `shots-v6d.cjs` (experimental), `shots-v6d-local.cjs` (against the local
demonstration runner, reset before each shot) and `shots-v6d-before.cjs`.
The `06` screens were retaken after the connected Approved for fix; nothing corrected after the screens changes what
`01` to `05` show.

## 7. Known limitations

- **The connected Agents view (D1.2) is not restyled.** V6.0 section 7 names the device-only Agents page; the
  connected view keeps D1.2's layout, with the device's own evaluation drawn as cards inside its disclosure.
- **Stop publishing… is per record line**, not in an action row (section 4).
- **On a phone, content scrolls beneath the sticky application bar** (V1.11), so a control can be partly covered while
  it passes beneath it. Reached by keyboard, every Agents control is scrolled clear of the bar (section 3).
- **Before screens are dark only.** The script set the browser's colour scheme, which Composer does not follow, so its
  light captures came out dark and are not kept. There is no before screen of the connected Publish tab in this
  record; D1.1b's is linked in section 6.
- Checked in Chromium only, with no screen reader.

## 8. What stays scheduled

Not touched by V6d, and in their places ([ACCEPTANCE.md](ACCEPTANCE.md), sections 7 to 11):

- **V6e**, long-journey organization.
- **B3 to B6**: refusal explanations, toast placement, screen names, Reuse's honest label. Before final V6 acceptance.
- **M1's refinements**: R1 and R4 with B5; R2, R3, R6 and the deferred-focus correction at the close; R5.
- **The first visit's hierarchy**, adapting to whether a model is connected.
- **At the close**: `scrollable-region-focusable` (B1's Storyboard axe exclusion removed with its fix), the element-count
  baselines re-recorded, WebKit for R2 where available, Repository's phone layout, a screen-reader pass.
- **The catalog expansion programme** carries V6c's items: Astryx Dialog's reference specimens, shadcn/ui Badge's
  variants alongside F2, native rendering and interactive capability, and the upstream inventory.
