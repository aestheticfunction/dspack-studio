# V6a: the shared shell

V6.0 ([V6.0.md](V6.0.md)) is the accepted design baseline for V6, and [ACCEPTANCE.md](ACCEPTANCE.md) records its
acceptance and the authorization of V6a. This records what V6a built against criteria 14 to 19 and refinements R1 to R3,
the decisions made while building it, where it departs from V6.0, the tests it changed and why, its verification, and
what it leaves to V6b to V6e.

Everything here is in the experimental build. Two files the default build compiles, `app/state.tsx` and
`app/composer.tsx`, are edited; section 8 says how, and compares the default artifact with `main`'s. Nothing activates
the experimental workspace publicly.

| | |
|---|---|
| Based on | `main` at `f0d1754`, the V5 merge, with the documentation commits listed in section 12 |
| Authorized by | The owner's acceptance of V6.0 and authorization of V6a ([ACCEPTANCE.md](ACCEPTANCE.md), section 4) |
| Not built | V6b to V6e. Build's draft artboard, Keep bar, New… and the no-model path; Design system's specimens; the sample, Agents and connected Publish; Move to step N. C5c, F2, the conversion and Pilot A's save and restore are not started |
| Unchanged | No authority, runner, contract, catalog, emitter, renderer package, pin, protocol baseline or confirmation registry. No approval, publication or governance rule. No new storage record: the only new browser storage is a session list of facts already said (section 4) |

## 1. The criteria, as built

| # | Criterion (V6.0, section 13) | What V6a does | Tests (`composer-v6a.spec.ts`) |
|---|---|---|---|
| 14 | One Thumbnail, quiet, honest, on demand, without side effects | `experimental/workspace/thumbnail.tsx` draws every small picture at the five existing sites (section 3). In each: `inert`, `aria-hidden`, nothing in the tab order, no live region, no dialog role or `aria-modal`. Honest states in words: the strip shows the "Partly a wireframe" tag, and the Inspector and the picker, whose pictures are too small for it, say it in words. Mounted near view, at most four drawing at once | "14: Build's starting points…", "14: Build's list, strip, Overview, picker and Inspector…", "14: the Compositions gallery and the Projects page's pictures…", "14: honest states in words…", "14: pictures are mounted near view and at most four draw at once…" |
| 15 | Dialogs framed whole | A dialog's drawn bounds, its actions included, are measured and fitted inside the frame | "15: a dialog's actions lie inside its thumbnail, on the starting points, the list and the strip, at desktop and phone sizes" |
| 16 | The V5 budget holds; a gallery count check | V5's budget test runs unchanged (section 9). The gallery mounts only what is near view | "16: on a phone the Sample's gallery mounts the pictures in and near view…" |
| 17 | The notice is a toast; failures stay | A notice carries its kind. A fact or confirmation is a status toast that takes no focus and leaves; a failure stays as an alert, and a later notice never hides it (section 4). The default build's notice box is unchanged | "17: opening a project says so once…", "17: Escape dismisses the toast and puts focus back…", "17: a failure is not a toast…", "17: a later confirmation never hides an unresolved failure…", "17: at 390 px" and "17: at 820 px the toast is as wide as its words need…" |
| 18 | The project chip's popover holds Export | The chip is a button that opens the project's details with Connect, Rename, Export… and All projects. Export leaves the bar's end. 44 px on a phone | "18: the chip opens its details, with Export, by pointer and keyboard…", "18: on a phone the chip and Export are at least 44 px tall…" |
| 19 | One heading per level | One `h1` outside rendered content on each page checked; the place's name only in the bar (section 5) | "19: Build, empty and with a journey, the gallery and Design system each have one h1…" |
| 24 | R1 to R3 | Section 6 | "R1: Back to Build…", "R2: a wireframe prints no raw property values…", "R3: Edit's scroll region is named for its screen" |

Criterion 16's count check for Design system belongs to V6c, which brings its specimens; V6a has no Design system
pictures to count.

## 2. The commits

| Commit | What |
|---|---|
| `9ae6983` | The sixteen failing-first tests, run against this tree's experimental build: 16 of 16 failed, each on its V6a assertion ([evidence/v6a-failing-first.txt](evidence/v6a-failing-first.txt)) |
| `d1bfef4` | The shared Thumbnail at every site, and two test-premise corrections (section 7) |
| `ea146a4` | Notices by kind, the toast, the project chip's details, and the four existing tests that read what moved |
| `070f9a1` | One heading per level, R1 to R3, and the R2 test's premise correction |
| `caec35a` | Five existing tests whose premise V6a changes on purpose, found by the first full run (section 7) |
| `d932390` | Criterion 17, failing first: a new test that a later notice never hides a failure, and the Escape test made stricter, so that focus must go back where it was. Both failed against `070f9a1`'s build ([evidence/v6a-failing-first-2.txt](evidence/v6a-failing-first-2.txt)). The spec now has seventeen tests |
| `41de90d` | A later notice never hides an unresolved failure; Escape on the toast gives focus back |
| `6a1147c` | The one failure of the second full run: an existing test exported from the bar's end, where Export no longer is (section 7) |
| `c691dcd` | Found in the screens: the strip's tag was hidden, because tags were hidden with the words under 140 px, and the test had read hidden text. The test now requires the tag to be seen in the strip, and "Partly a wireframe" in words in the Inspector and the picker. Failed first against `6a1147c`'s build ([evidence/v6a-failing-first-3.txt](evidence/v6a-failing-first-3.txt)) |
| `4e33e3d` | Found in the screens: the Inspector's card cut "Partly a wireframe" off on its count's line, and its button's name did not say it. It is now its own line and part of the name. Failed first against `c691dcd`'s build (same file) |
| `ac05007` | Found in the screens: on a phone the toast was squeezed to half the window, six lines for a short sentence. It is now as wide as its words, inside a 16 px gutter. Two new tests, at 390 and 820 px; the 390 px one failed first against `4e33e3d`'s build (same file). The spec now has nineteen tests |
| `c6cfa8b` | This record, its evidence and its screens (documentation only) |
| `e19b074` | After exact-head CI on `c6cfa8b`: five of V5's Walk-through tests wait for Composer's own focus move before moving focus (sections 7 and 9) |

Each commit message records its reasons and runs.

## 3. One Thumbnail

**Where it draws.** Each site keeps its frame's size and scale in its own classes; what a thumbnail is, is decided once.

| Site | Before V6a | Now |
|---|---|---|
| Build's starting points | `bs-thumb`: its own `A2uiCanvas`, `inert` and `aria-hidden`, always mounted, live regions not silenced | The Thumbnail, with the "Partly a wireframe" tag where it is one |
| Build's list, strip, Overview, picker and Inspector | `journeys/canvas.tsx`'s `Thumb` and `LazyThumb`, with V5's hushing | The Thumbnail; the strip's cards carry the tag; the picker and the Inspector, whose pictures are 120 px wide or less, say it in their words, and the Inspector's button name says it |
| The Compositions gallery | `cg-thumb`: `inert` and `aria-hidden` alone; the final V5 review counted 15 live regions | The Thumbnail, silent |
| The Projects page's journey and the Sample's card | `sc-frame` and `sc-thumb` | The Thumbnail |

**What every thumbnail guarantees** (V6.0, section 8), each checked at every site by criterion 14's tests:

1. Real governed rendering, by the canvas's renderer and registry. Never an image.
2. `inert` on the frame.
3. Nothing focusable: every descendant that could take focus has `tabindex="-1"` as well.
4. `aria-hidden="true"` on the frame; the card outside names it.
5. Silent: `aria-live` is set to `off` and the `status`, `alert` and `log` roles to `none`, as they are drawn. A
   mutation observer keeps this true when the drawing changes.
6. No dialog semantics and no side effects: `dialog` and `alertdialog` become `none` (kept as `data-thumb-dialog` for
   fitting) and `aria-modal` is removed. The test records focus, the page's `aria-hidden` and `inert`, and the body's
   overflow while dialog thumbnails draw: focus never enters a thumbnail, nothing outside is hidden, and scrolling is
   not locked.
7. Private data stays out: a thumbnail draws the messages its site gives it, the surface's own example data. Nothing is
   captured, cached as pixels or stored.
8. Honest states: a picture; preparing (a skeleton); refused ("Doesn't pass the rules now"); unavailable (an approval
   withdrawn: "Not shown", with the reason on the card); a waiting step's sentence; or nothing. "Partly a wireframe"
   is a corner tag, shown in frames 120 px wide or wider (the strip's cards are about 138 px). A state's words are
   hidden in frames narrower than 140 px, and the tag in frames narrower than 120 px; there the card beside the picture
   says them, as the list, the picker and the Inspector do. A component without a native renderer is never shown as
   drawn.
9. On demand: mounted within 160 px of the visible area by default, and at most four draw at once, in view order; a
   drawing that takes longer than 1.2 s gives its place to the next.

**Fitting.** A picture is fitted to the frame's width and top-aligned, as before. When what is drawn holds a dialog,
the picture is scaled and moved so that the dialog's drawn bounds fit inside the frame, centred over a dimmed page.
The bounds are measured from the drawing, never assumed, and refitted when the drawing changes. Criterion 15's test
checks that Send invitations and Cancel, and the delete confirmation's actions, lie inside the starting point's frame,
the list's 56 px frame and the strip's card.

**For V6c and V6d.** Design system's specimens and the Agents cards are to use this component, not another. A site
passes a `ThumbnailContent` (a picture with its catalog, registry, messages and drawing key, or one of the states),
its frame and scale classes, the canvas name and the design system's scope. A specimen of a component with no native
renderer passes the wireframe picture with its tag, or the unavailable state, never a drawn one.

## 4. Notices and the project chip

**Kinds.** `setNotice` takes an optional kind: fact, confirmation, progress, refusal or failure. Of the notices in
`app/state.tsx`, 3 are facts ("Opened …", an example opened), 7 are confirmations, 8 are progress and 13 are failures;
the rest have no kind and are shown as refusals, the safe default V6.0 names.

| Kind | Experimental build |
|---|---|
| Fact, confirmation | A toast at the foot of the window (bottom right from 900 px): `role="status"`, takes no focus, about six seconds, paused while hovered or focused, Escape dismisses it and puts focus back where it was. A fact is said once a session, and its toast offers Project details. Presses pass through the toast except on its one button |
| Progress | Stays under the bar, `aria-busy`, with no Dismiss; the outcome replaces it |
| Refusal (and no kind) | Stays under the bar until dismissed or replaced by the next answer: `role="status"` with Dismiss |
| Failure | Stays under the bar as an alert with Dismiss. **A later notice never hides it**: the application has one notice at a time, so when another replaces an undismissed failure, the failure is held and stays above the new notice until it is dismissed or left behind by choosing a destination from the bar (V3's rule) |

The default build keeps its notice box: its branch in `composer.tsx` is the condition it always had, and it never reads
the kind.

**The chip.** The project chip is a button (`aria-haspopup="dialog"`, `aria-expanded`) whose name says it holds the
project's details and Export. Its popover is a non-modal dialog under the chip: the design system, where the project is
kept ("Kept on this device only", the connected path, or the example's text), the local-agent sentence the old notice
repeated, Connect the local agent, Rename, Export… and All projects. Focus moves into it; Escape and Export return focus
to the chip; a press outside closes it. The toast's Project details opens it. On a phone the chip and every item are at
least 44 px tall. The bar's end no longer has Export.

## 5. Headings

- Build's list no longer has a heading "Build", which repeated the bar. The list is named "Screens and journeys", and its
  groups (Not kept, Journeys, Screens) are `h2`s, the page's second level under the toolbar's `h1`. Focus that went to the
  old heading goes to the list.
- The gallery's heading is "All compositions", which says what it shows, rather than the place's name.
- Criterion 19's test reads each page's `h1`s outside rendered content and hidden regions: one on Build empty, Build with
  a journey, the gallery and Design system, and no heading below the bar repeats a place's name.

## 6. Refinements R1 to R3

- **R1.** Back to Build from an older page remembers which page it was. When Build opens it reopens the list and its
  Technical details and puts focus on the link that opened that page. At narrow widths the list is a sheet, so the sheet
  opens again with focus on the link, where the person left it.
- **R2.** A wireframe prints only what a person would see. `hiddenValuesOf` reads from the catalog the values that are
  never text: style tokens (an enum), counts (a number), names, ids and keys. The invitation dialog's wireframe no longer
  prints "invitees", "caption", "member" or its row count; its label, placeholder and help text stay. Experimental only:
  the shared wireframe package, and so the default build, are unchanged. Two unit tests in
  `honest-wireframe.test.tsx`. Two things a wireframe still draws are not values: the disabled chip that stands for a
  button's action reads "action", the prop's name, since V5 removed the event's name (V5 condition V3); and a component
  with nothing to print, such as a column, draws a grey line.
- **R3.** Edit's scroll region is named for its screen, "Invite a teammate canvas", as Walk through's already is.

## 7. Departures from V6.0, and the tests changed

| V6.0 says | V6a does | Why |
|---|---|---|
| Progress sits "inline at the control that started it" (section 9) | Progress stays under the bar, busy, with no Dismiss | Moving each saving notice to its control is L2's work, with Build's controls in V6b |
| "Failures that lose work stay until resolved" | A failure stays until the person dismisses it, even after a later success | Telling which success resolves which failure needs a notice to name its subject; V6b's L2 work at the control is where that belongs. Until then, holding a failure too long is the honest side |
| A count check for Design system (criterion 16) | Not in V6a | Design system has no pictures until V6c |

**V6a's own tests, corrected after the failing-first run.** Three tests' premises were wrong. Each corrected test still
fails without V6a, on an assertion that is unchanged.

- The withdrawal is in the Inspector's Publish tab (`composer-authority.spec.ts`), not a version menu.
- The gallery's count is taken at 390 × 844: at 1440 × 900 all five of the Sample's cards are near view, so nothing could
  be left unmounted.
- R2's test read every word on the board, so the help text's "Up to 20 people" counted as a bare number. It now reads the
  sketch's printed values, and also checks that the visible text stays.

**Existing tests changed.** Each keeps its assertion at the place V6a moved it to.

| Test | Change | Why |
|---|---|---|
| `composer-v1-bar.spec.ts`, V1.6 | The bar's Tab order has the chip, and no Export | Criterion 18 |
| `composer-v1-bar.spec.ts`, V1.7 bar check | The bar has no Export; the chip's name contains Export | Criterion 18 |
| `composer-v1-bar.spec.ts`, V1.1 | At 900 px the long name holds one row, not two | Export left the bar, so the long name fits |
| `composer-v1-bar.spec.ts`, V1.11 | The bar is sticky at 900 × 400; static is still checked at 390 × 400 and 320 × 256 | As above: one row is 57 px, a fifth of 400 or less |
| `composer-v1-bar.spec.ts`, V1.7 at 820 and 390 | After Back to Build, focus is checked on the link, and the sheet is closed before the next destination | R1 reopens the narrow layout's list sheet |
| `composer-v4.spec.ts`, Build's first run | Each starter is brought into view and checked drawn in turn | Criterion 14 draws a picture as it comes near view |
| `composer-v41.spec.ts`, K2 | The element registry is read once every frame has drawn | "shown" says the journey is ready; drawing follows |
| `composer-d13a.spec.ts` | Export through the chip; the duplicate's confirmation from the toast | Criteria 18 and 17 |
| `composer-v5-journeys.spec.ts`, section 11 test 5 | "Saved …" from the toast | Criterion 17 |
| `composer-v5-layout.spec.ts`, sheets | The list sheet is named "Screens and journeys" | Criterion 19 |
| `composer-blocks-a11y.spec.ts`, surfaces beyond the blocks | Exports through the project chip's details (`6a1147c`) | Criterion 18. The second full run's one failure |
| `composer-v5-journeys.spec.ts`, V3's honest-artboards test and the four Walk-through dialog tests | Each waits for Composer's own focus move before moving focus itself: the frame after leaving Walk through, and the heading's focus on entering it, as the other Walk-through tests already do (`e19b074`) | Exact-head CI on `c6cfa8b` failed two of them (section 9). No assertion changed |

The first full run also had one timeout in V5's Walk through Escape test, while a second Playwright run of mine shared
the machine. Alone it passed three times of three, and it is unchanged.

## 8. The default build

V6a edits two files the default build compiles, and no others under `apps/` and `packages/` apart from experimental and
test files.

- `composer.tsx`: the notices component is loaded behind the literal flag, and the notice box's condition is the flag's
  choice between the experimental component and the box's original condition. The V3 ref that remembers the notice left
  behind now also counts departures; it is created only in the experimental branch.
- `state.tsx`: `setNotice` takes an optional kind, held beside the notice, and `dismissNotice` clears both. This is not
  behind the flag: the default build carries the kind and never reads it.

**Compared with `main`.** `main` (`f0d1754`) and this branch were each built with `pnpm --filter composer build`,
which ends with `check-default-artifact`. Both builds write 30 files.

| Files | Result |
|---|---|
| 25, including the build and SSG manifests (compared with the build id mapped) | Byte-identical to `main`'s |
| `chunks/201`, the application chunk | 684,561 bytes on `main`, 685,262 here. The difference is `state.tsx`'s notice kind, held and cleared but never read, and the minifier's local names around it. The toast, the chip's details and the Thumbnail are absent |
| The webpack runtime | Differs only by chunk 201's hash |
| `index.html`, `index.txt`, `404.html` | Differ only by the build id and Next's per-build render key |

- `check-default-artifact`: 30 files clean of 98 markers, on both.
- The smoke suite (`composer-product`) on this branch's default build: 81 of 81.
- That comparison was made on the code at `6a1147c`. The later commits change four experimental files only
  (`inspector.tsx`, `picker.tsx`, `notices.tsx`, `thumbnail-css.ts`). The default build was made again at `ac05007`: it
  is the same 30 files, identical to the `6a1147c` build but for the build id and the render key, and clean of the 98
  markers.

## 9. Verification

Run in Chromium, at this branch's own builds. Exact-head CI is the comprehensive run; it is reported in the pull
request.

| Check | Result |
|---|---|
| Failing first | 16 of 16 new tests failed against the tree before V6a, each on its V6a assertion; criterion 17's two later tests, the stricter honest-states test, and the 390 px toast-width test, each failed first too; the 820 px toast-width test passed before the fix and guards the wider layout ([evidence](evidence/)) |
| The full experimental suite, at `41de90d` | 603 passed, 1 failed, 3 skipped, of 607. The failure was an existing test that exported from the bar's end; `6a1147c` moves it to the chip, and it passed alone |
| After the last fixes, focused runs | `c691dcd` and `4e33e3d`: 82 of 82 (`composer-v6a`, `composer-v5-drawing`, `composer-v5-journeys`, `composer-v5-layout`, `layer-order-workspace`). `ac05007`: 94 of 94 (`composer-v6a`, `composer-d13a`, `composer-v5-journeys`, `composer-v1-bar`). The full suite was not run again locally after these four commits |
| V5's performance budget, unchanged thresholds (ratio limits 1.35 and 2.1) | Strip and Overview ratios: 1.08 and 1.70 in the full run; 1.25 and 1.81 after `c691dcd`; 0.91 and 1.52 after `4e33e3d`. The deterministic counts are unchanged: 6, 12, 6, and 20 mounted |
| Unit tests | Composer 1,156 of 1,156, with `honest-wireframe.test.tsx`'s two new tests; every package suite passes |
| Types | `tsc` clean; each `next build` type-checks as well |
| The default build | Section 8 |
| The local build (`build:local`) | `composer-local`: 56 of 56. The local artifact carries the four runner markers; the experimental artifact carries none; the deploy configuration check passes |
| Governance | Unchanged: no rule, gate, approval, publication or confirmation-registry change. Criterion 14's honest-states test draws a refused screen as refused and a withdrawn approval as "Not shown" with its reason; the authority and approval suites pass in the full run |
| Hosted AI and the authority | Not touched; the default and local artifacts are checked as above |

**Exact-head CI on `c6cfa8b`.** Everything passed except two of V5's tests in `composer-v5-journeys.spec.ts`: 604
passed, 2 failed, 3 skipped. Both are races between a test and Composer's own focus move after a mode switch (V5's
criterion 4), which Composer makes a frame or two later:

- **V3's honest-artboards test.** Leaving Walk through, the test waited for the Edit switch to have focus, then moved
  focus to the strip. The press focuses the switch itself, so that wait can be over before Composer's move, which then
  takes focus back from the strip. V5's own CI hit the same race once, at `f629379`; its fix waited for the press's focus.
- **Escape on the opener of the open dialog.** Entering Walk through, the test focused the dialog's first control
  before Composer put focus on the step's heading, so Shift+Tab started from the heading.

Neither reproduced here: 12 of 12 with two workers, and 20 of 20 with four workers while every core was kept busy.
`e19b074` makes each test wait for Composer's move first, as the other Walk-through tests already do, and gives the
three other Walk-through dialog tests that move focus at once the same wait. No assertion changed. The changed tests
then passed 30 of 30 with four workers on busy cores. The whole V5 journeys spec was run four times: three runs passed
36 of 36; the first had one click that timed out after 60 s, in a test the abbreviated output did not name, and it did
not recur.

**Found by looking at the screens.** Three defects were found by reading the retaken screens rather than by the
tests, and each was fixed test-first (section 2):

- The strip's "Partly a wireframe" tag was hidden: its frame is under 140 px, where the words are hidden, and the test
  had read the tag's text without asking whether it was seen (`c691dcd`).
- The Inspector's screen card cut the words off on its count's line, and its button's name did not carry them
  (`4e33e3d`).
- On a phone the toast was squeezed to half the window: as a centred box with `left: 50%`, it shrank to fit the space
  to the right of its own left edge (`ac05007`).

## 10. Screens

36 screens, taken on the experimental build of `ac05007` at 1440, 1024, 820, 390 and 320 px, in the dark and light
appearances where the appearance matters. They are in [screens-v6a/](screens-v6a/); the script that takes them is
[evidence/shots-v6a.mts](evidence/shots-v6a.mts).

| Screens | What they show |
|---|---|
| `01-toast` | Opening a project: the toast, one line at 390 px, with Project details |
| `02-chip-details` | The project chip's details, with Connect, Rename, Export… and All projects, at the four widths |
| `03-failure-stays` | A failure stays as an alert with Dismiss |
| `04-overview` | A twelve-step journey's Overview, every card drawn through the Thumbnail |
| `05-starters` | Build's starting points; the invitation dialog framed whole, its actions inside the picture |
| `06-honest-states` | The strip and the list: partly a wireframe (tagged), refused, drawn and waiting; the Inspector's card in words |
| `07-gallery` | The Compositions gallery, silent pictures, mounted near view |
| `08-build-journey` | Build with a journey, one `h1`, the place's name in the bar only |
| `09-wireframe-words` | R2: the invitation wireframe without its field name, style token, option key or row count |
| `10-edit-region-320` | R3: Edit's scroll region at 320 px, named for its screen |

## 11. Known limitations, and what later increments inherit

- **A failure stays after a later success**, until dismissed (section 7). V6b's L2 work names the subject at the control.
- **Progress is under the bar**, not at its control (section 7).
- **Build's working view is still headed "Create"**; V6b replaces it.
- **The toast and the Keep bar.** The toast sits above `--v6-keep-bar`, which V6b's Keep bar is to set; V6b measures that
  neither covers the other (criterion 25).
- **Design system's count check** is V6c's (section 1).
- **Tabs** keeps its honest wireframe and its tag until native Tabs exists (R5, V6e).
- **Composer's focus move after a mode switch is deferred a frame or two** (V5). It takes focus from anything focused
  in between. A person can't move focus that quickly, but the tests could (section 9). Making the move yield to a later
  one belongs to the V6 close, with V6e's keyboard work.
- **Checked in Chromium only**, with axe and the keyboard; no screen reader was used (L5).

## 12. Provenance of the documentation commits

The owner asked for the V6.0 records to reach `main` with V6a as separate documentation commits, without a CI cycle of
their own. They are on this branch before V6a's code:

| Commit | What |
|---|---|
| `5922d8a` | The final V5 review preserved under `v5-final-review/`, with V5's acceptance and production verification |
| `0db7237` | V6.0's specification, design exploration, prototypes, measurements and acceptance criteria |
| `8ef3368` | F2's technical design for carrying button emphasis (planning only) |
| `3594d43` | Pilot A's bounded save and restore (planning only) |
| `c74875d` | CONVERSION.md, amended after the V5 checkpoint review (planning only) |
| `93f832e` | V6.0's acceptance, decisions O1 to O7, and the owner's clarifications reconciled into the criteria |

C5c's planning record stays on its own draft, #176.
