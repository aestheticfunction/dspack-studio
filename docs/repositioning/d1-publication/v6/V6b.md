# V6b: the creative path

V6.0 ([V6.0.md](V6.0.md)) is the accepted design baseline for V6, and [ACCEPTANCE.md](ACCEPTANCE.md) records the owner's
clarifications. The owner accepted V6a and authorized V6b on 2026-12-09. This file covers:

- what V6b built against criteria 1 to 7, 20, 25, 26 and 29 and refinements R4 and R7;
- the decisions made while building it, and where it departs from V6.0;
- every test it changed, and why;
- its verification and screens;
- what it leaves to V6c to V6e and the close;
- the correction the owner required after the independent review: what Try again repeats and keeps, and the focus
  when its draft arrives (M1, section 13).

Everything here is in the experimental build. Three files the default build compiles are edited: `app/state.tsx`,
`app/views/build-view.tsx` and composer-core's index. Section 8 says how, and compares the default artifact with
`main`'s. Nothing activates the experimental workspace publicly.

| | |
|---|---|
| Based on | `main` at `82a0f39`, the V6a merge |
| Authorized by | The owner's acceptance of V6a and authorization of V6b (2026-12-09) |
| Not built | V6c to V6e and the close: Design system's specimens; the sample, Agents and connected Publish; Move to step N; the deferred focus move after a mode switch. C5c, F2, the conversion and Pilot A's save and restore are not started |
| Unchanged | No authority, runner, contract, catalog, emitter, renderer package, pin, protocol baseline or confirmation registry. No approval, publication or governance rule. No new storage record and no shared schema change: a copy's source is recorded in a field the record already has (section 5) |

## 1. The criteria, as built

| # | Criterion (V6.0, section 13) | What V6b does | Tests (`composer-v6b.spec.ts`) |
|---|---|---|---|
| 1 | A result is a draft artboard; an example is never a draft | A model's result is shown on Build's stage, on the same artboard as a kept screen, with the draft outline, "Draft · not kept", the request as caption and the outcome pill. The legacy Create page (`build-studio.tsx`, 1,124 lines) is removed: no `h1` "Create", no Starting points, no "Results are newest first", no count line, no bridge paragraph. An example opens in the Example state, with no outline, pill or Keep bar | "1, 2, 6: a request makes a draft…", "5: an example opens read-only…" |
| 2 | One Keep / Discard | The bar under the artboard, **Try again · Discard · Keep screen**, is the only Keep. The list's draft rows only select. Keep keeps under the Inspector's name and into the step chosen there. Discard asks nothing; focus goes to the next draft, else to New… | "1, 2, 6…", "2: Keep puts the draft into the step chosen…", "2: Discard asks nothing…" |
| 3 | A refused draft | No Keep. When one of the design system's rules refused it, the Inspector's "Why it can’t be kept" leads with each rule's name and its rationale, then says why in plain words; the rule's id, the gate and its code are only under Technical details. A refusal with no rule (the emitter's) leads with the plain words. The draft is drawn only when the emit every surface goes through draws it; where the gates refused it, nothing is drawn and the stage says so | "3: a refused draft offers no Keep…"; "3: a draft that breaks one of the design system's rules…" |
| 4 | New… | A modal dialog named by its heading: A screen / A journey, the request box, the model when there is more than one, and Options as a disclosure. Build makes a draft and closes it. Escape and Cancel return focus to New…. The guided first build (A2) runs inside it; the empty press (A3) says why beside Build and keeps the dialog open | "29 and 4: cancelling New… keeps the request…", "4 (A3)…", "4 (A2)…" |
| 5 | No model, no dead ends | Section 4 | Five tests under "criterion 5" |
| 6 | Named from the request; no stale count | `nameFromRequest` names a draft from its request ("Sign-in form with email and password"); the Inspector renames it. There is no draft or result count line anywhere | "1, 2, 6…"; `names.test.ts` |
| 7 | Used in and Reuse | Used in rows are links that open each journey on its step; same-named journeys are told apart by the screen they start at. Reuse holds "Start a composition from this screen…", V4.1's bridge with its behaviour. No conversion control exists, enabled or disabled, and no copy about it | "7: Used in links open each journey on its step…" |
| 20 | Onboarding copy leaves | The empty list's sentences are absent once a screen is kept, and are under ? | "20: the empty list's sentences leave once a screen is kept…" |
| 24 | R4 and R7 | R4: where two controls share their words, the Inspector's Moves on tells them apart by role and container ("Delete account · opens the dialog" and "Delete account · in the dialog · confirms"). R7: on the last step, Walk through's Next reads **Finish the journey** and opens the end (`10-walk-last-step-1440`) | "R4: Moves on names identically labelled controls…", "R7: on the last step…" |
| 25 | Phone | **Partly met.** At 390 × 844 the Keep bar is in view without scrolling, and covers neither the artboard's last content nor a focused control; the toast sits above the bar and never overlaps it (measured). On a window at most 600 px tall the bar stays under the artboard instead (section 3). **Not met:** a journey's artboard starts 251 px from the top, against ≤ 160 px. Meeting it changes V5's toolbar on a phone; after the independent review the owner chose its revised option B, built as B1 after integration (section 11). **B1 meets it: 157 px** at 390 × 844 and 360 × 740 ([B1.md](B1.md)) | "25: on a phone the Keep bar is in view…", "25: on a short window the Keep bar stays under the artboard…"; the chrome measured in `11-phone-journey-chrome-390` |
| 26 | Light and dark | Home, New…, a draft that passed, a refused draft, an example and an outline pass axe, colour contrast included, in both appearances | "26: Home, New…, a draft that passed, a refused draft, an example and an outline pass axe in the dark appearance" and "… light appearance" |
| 29 | Requests survive, and Try again repeats without taking | A request typed in New… stays for the session while its draft is made, when making it fails or is stopped, and when the dialog is cancelled. Since M1 (section 13): Try again repeats what made the draft, a change against the draft it was made from; it never removes a draft that passed, and when both pass both stay; rows tell tries and changes apart; an arriving draft takes focus only from a designer still waiting on Try again, and is otherwise announced | "29: a failed Try again…", "29: a request whose provider fails…", "29 and 4…", and the eight "M1…" tests |

The first visit (V6.0 section 3.1) has its own two tests, with and without a model: the project's name as the title,
"Nothing kept yet", the design system's examples and its outlines, and Describe a screen only when a model is
connected.

**Criterion 26 covers Build's states only.** The Design system views in criterion 26 are V6c's.

## 2. The commits

| Commit | What |
|---|---|
| `dd5d092` | The 21 failing-first tests, run against `main` (`82a0f39`): 21 of 21 failed, each for its stated reason ([evidence/v6b-failing-first.txt](evidence/v6b-failing-first.txt)) |
| `f2f688e` | What "closely enough" means with no model (section 4), as a rule with 37 unit tests, stated and tested before the path that uses it |
| `d2b3af0` | The creative path in experimental Build, and three corrections to V6b's own tests (section 7) |
| `68a0503` | Two refinements to "closely enough", failing first against the previous rule (section 4) |
| `66d6f36` | Found by the older suites: details the draft had dropped, and regressions (section 7) |
| `d949879` | The older suites moved onto the creative path; every change is in section 7 |
| `0811bc8` | V6.0's performance watch: V6a's merge measured and the queue's cost investigated (documentation only; section 9) |
| `51c2676` | Each notice names its operation, so a success clears only its own operation's failure; failing first ([evidence/v6b-notice-hold-first.txt](evidence/v6b-notice-hold-first.txt)) |
| `6a3dc55` | Found by the full suite: the draft artboard was inert, and one support helper waited for the old request box (section 7) |
| `4370b20` | Found on the screens: Build had drawn its buttons and the shell's dialogs bare since the older page went, because that page was what brought the shell's stylesheet; and a name cut at its limit could end on a joining word ("…showing where the"). Found checking criterion 3: a draft a rule refused did not name the rule. Each failing first ([evidence/v6b-shell-styles-first.txt](evidence/v6b-shell-styles-first.txt), [evidence/v6b-rule-name-first.txt](evidence/v6b-rule-name-first.txt)); sections 3 and 10 |
| `65aa276` | This record, its evidence and its screens (documentation only) |
| `ec1544b` | Found by exact-head CI on `65aa276`: on a window at most 600 px tall the Keep bar stuck over the artboard's lower fields. It now stays under the artboard there; failing first ([evidence/v6b-short-window-first.txt](evidence/v6b-short-window-first.txt)); sections 3 and 9 |
| `4631863` | This record's account of that run and fix, and two screens at 640 × 512 (documentation only) |
| `690ab49` | The independent review preserved under [v6b-review/](../v6b-review/), and the owner's acceptance of its conditions in ACCEPTANCE.md section 7 (documentation only) |
| `89f5353` | M1: eight new tests and test 29's amended end, run against `4631863`'s build: eight failed, each for its stated reason, and the guard that a refused draft is still replaced passed ([evidence/v6b-m1-first.txt](evidence/v6b-m1-first.txt)); section 13 |
| `de009a3` | M1: what Try again repeats and keeps, the rows, Ask for a change on every draft that passed, and the focus when a retry's draft arrives; section 13 |
| This commit | This record, V6.0.md's section 3.2 and criterion 29, and ACCEPTANCE.md section 3 for M1 (documentation only) |

Each commit message records its reasons and runs.

## 3. Drafts and Keep

**The stage shows one thing at a time** on the established artboard (V5): Home, a draft, an example, a kept screen, a
journey, or a journey's outline. The list beside it has New…, Drafts · not kept, Journeys, Screens and Examples.

**A draft** is a screen a model made for the designer's request that nobody has kept. It lives in memory, as results
always have, and is lost when the designer leaves the project; leaving with one asks once, as V5's did.

- **The artboard** has the draft outline, the pill ("Drafting…", "Draft · not kept", "Draft · did not pass" or
  "Request kept", for a request that was not drafted), the request as its caption, and one line about its checks. An example replay a model gives says
  so on the artboard: "Example replay: not generated from your request".
- **The bar** under it is Try again, Discard, Keep screen, in that order. When the artboard is taller than the stage,
  it sticks to the bottom of the stage. The stage's scroll padding is the bar's measured height, so the artboard's end
  and a focused control are scrolled clear of it; the toast sits above the bar (criterion 25).
- **On a window at most 600 px tall** (a desktop at 200% zoom, a phone on its side), the bar does not stick: it stays
  after the artboard's last content, as the header scrolls away on a short window (`af-ui.css`). Stuck there, with
  the application bar, it took a third of 640 × 512 and covered the artboard's lower fields (section 9).
- **Keep** goes through `acceptBuildTurn`, which keeps only a draft that passed. It keeps under the name in the
  Inspector, into the journey step chosen there (a waiting step, or a new last one), and says so in a toast. While it
  saves, the button reads "Keeping…". The kept screen is then shown, with focus on its name.
- **Try again** repeats what made the draft, beside it, and never removes a draft that passed. As corrected after the
  independent review; section 13 has the rules.
- **Ask for a change** (the older Refine) is offered on every draft that passed, and changes that draft (section 13). A
  change keeps the draft's name and its step.
- **The Inspector** keeps every detail a result had: the replay notice, the pipeline, the interface block's note, the
  receipt and its timing, under Technical details. Keep's id field is offered for a repository project.

**A refused draft** (criterion 3) has no Keep. Its Inspector's "Why it can’t be kept" depends on what stopped it:

- **One of the design system's rules.** It leads with each rule's name, then why the rule exists in its owner's words,
  then "It breaks shadcn/ui's rules for this kind of screen, so it can't be kept." (`03-build-draft-rule-1440-light`).
  A contract's rules have an id and a rationale but no separate title, so the name is the id in words, as the Library
  already names rules: `rule.button-carries-text` reads "Button carries text". The id, the gate and the finding's own
  words are under Technical details.
- **The emitter** (the breadcrumb, which the profile cannot represent). There is no rule to name, so it leads with "It
  uses shadcn/ui's components in a way its rules don't allow, so it can't be drawn or kept." The emitter's refusal is
  under Technical details.

The count beneath ("1 of shadcn/ui's rules is not met") counts rules, not findings, so one rule broken in two places
reads as one. The draft is drawn only as far as the existing path draws it: a surface the gates refused at emit is not
drawn, and the stage says "Not drawn" and that the checks stopped it before it could be drawn. A request the provider
could not draft is **Not drafted**, with the request kept and Try again. No gate is bypassed and no privacy rule is
relaxed to draw more.

**The draft artboard is operable**, as Build's results always were: its fields take focus and its controls respond, and
nothing it sends leaves the page. A kept screen in Edit is read, not operated, as in V5.

**New…** (criterion 4) is a modal dialog: A screen / A journey as radios, the request box, the model when there is more
than one, and Options. The design system's examples are under the box, and a journey's outlines under the journey's.
Whatever was typed and not built stays for the session, per project, and reopening New… shows it again (criterion 29).
The model's progress and its failures are shown on the draft's own artboard, not in the dialog, which closes on Build.

## 4. Making things with no model

**Examples are examples.** Home and the list's Examples open one of the design system's examples read-only, with a
band, "An example from shadcn/ui. Use it in a journey as it is, or make your own copy to change.", and two actions:

- **Use in a journey…** chooses a journey (or a new one) and a position, and puts the example itself in as a step. The
  step's card says "Example · shadcn/ui". Nothing is copied.
- **Make it my screen…** asks for a name, unique among the project's screens, and keeps a distinct copy. Section 5
  says how its source is recorded.

Examples Composer can't draw now are named on Home and never offered, as in V5.

**A screen request with no model** opens the closest example, in the Example state, with "No model is connected, so
this is shadcn/ui's closest example, not a screen made from your words: “‹request›”." When no example is close enough,
New… opens nothing and says "No shadcn/ui example is close to “‹request›”. Browse the examples, or connect a model."
No draft is made, and nothing unkeepable is created.

**An outline with no model** fills a step only with an example that matches it closely enough. The card says
"Suggested example · shadcn/ui", with **Change…** beside it. A step no example is close to waits and says "No example
is close to “‹step›”", with a way to choose one by hand. Create the journey saves it through the project's one flow
funnel; suggested examples go in as the examples themselves. Their cards say "Suggested example" for the session and
"Example" after a reload. No draft is made.

**What "closely enough" means** (`suggest.ts`, 37 unit tests, stated and tested before it was used):

- A step's words are its title and sentence, or the request, tokenized as Composer's deterministic planner reads a
  goal, without words that only name a kind of component or page ("dialog", "list", "form", "screen"…). Those say how
  something is laid out, not what it is for: "a list of hotels" never matches "a list of workspace members".
- An example's words are its name and its brief, the prompt it was written for. Its long description is not read,
  because it describes components; nor is its purpose, because every example of a purpose would match every step of it.
- Two words match when they share a stem of four letters or more, as the planner matches them.
- An example is close enough when at least two of the step's words match and one of them is in its name; or when the
  step has a single word and it is the first word of the example's name ("Sign up" and "Signup, name and email"). A
  single word that names only what an example acts on is not enough: "The project" is not "Delete project
  confirmation".
- The closest is the one with the most matching words, then the most in its name. When two are equally close, none is
  suggested and the step waits. The answer never depends on the order examples are listed in.
- An example that cannot be drawn now is never suggested.

So "Delete my account" opens the account deletion example; "Delete a photo" and "Show customer reviews" wait.
`68a0503` added the first-word rule and the tie rule after "The project" was given "Delete project confirmation" by the
order of ids; both were unit tests that failed first.

**With a model**, a request makes a draft (section 3), and an outline's steps without a chosen screen are drafted one at
a time once the journey is created; each draft goes into its step when kept.

## 5. Make it my screen, and where its source is recorded

**What happens.** Make it my screen copies the example's surface into a new screen of the project, with a new id and the
chosen name. The copy goes through the same check every kept screen does; a copy the rules refuse is not kept. The
example is unchanged. The copy's Inspector says "From the shadcn/ui example “‹name›”", and does after a reload.
Criterion 5's test makes two copies, checks their distinct ids and unique names, reloads, reads the source, and opens
the example to check that it is still listed under its name as an example.

**Where the source is recorded.** No new field and no new record. The copy is saved as a replay of the example is
saved since R0: `acceptedExampleEntry` with the example as its root. That writes the source's id into the entry's
description, and `replayRootOf` reads it back. This uses a field the stored record already has, so the shared schema
is unchanged.

**Why this is brought to the owner.** The owner asked that if the existing model cannot reliably preserve provenance,
it not be silently omitted, and that the storage decision come back before any shared schema change. V6b preserves
the source through reload, but four things about the way it does so are the owner's to accept or not:

1. **The stored sentence is the replay's.** The description reads "Saved from a demo replay of ‹id›. It was not
   generated from a request." That is true of how the copy was made, but it is not how a designer would describe a
   copy. The designer never sees it: the Inspector shows "From the shadcn/ui example …". An agent or export reading the
   raw description would.
2. **Provenance rests on the description.** The older surface editor, which Build's Technical details still open, can
   edit a screen's description. An edit there would lose the source, and nothing would say so.
3. **An unchanged copy repeats an example** in the project's examples, which the hosted model's prompts learn from:
   the same pairing counts twice until the copy is changed.
4. **Composer treats the copy as that example, kept.** Keeping a replay of the same example finds the copy and
   records the replay as already kept, rather than keeping another screen.

**The bounded choice.** Either accept this for V6 (no schema change), or authorize a small addition later: an optional
`source` on a kept example (its root's id and name, and the design system's version), written by Make it my screen and
read in place of the description. That is a change to the shared example schema and to the agent's writer, so V6b has
not made it.

## 6. Notices, by operation

The owner asked that progress and failure notices be associated with their operation, and that a resolved failure be
cleared only when the corresponding operation succeeds. V6a held every failure until it was dismissed.

- **Every notice V6b's operations give names its operation**: `keep:‹draft›` for Keep, `mine:‹example›` for Make it my
  screen, `use:‹example›` for Use in a journey, `outline:‹journey›` for an outline's drafting. `setNotice` takes the
  subject beside the kind, and the default build ignores it.
- **A held failure is cleared only by a success of its own operation** (`notice-hold.ts`, seven unit tests). A later
  confirmation or fact with the same subject clears it, on screen or held. A success of another operation, the same
  operation's progress or refusal, and a failure with no subject never clear one. A failure with no subject stays until
  dismissed, as in V6a.
- **Where they sit.**
  - **Try again** shows its progress and its failure at the bar: "Trying again…" on the button, and a sentence beside
    the bar (`role="alert"`) when it did not make a better draft.
  - **Keep** shows its progress at the bar ("Keeping…" on the button). A refusal or failure is the notice under the bar,
    as `keep:‹draft›`; a held failure is cleared only when that draft is kept. A local project's "Saving “‹name›”…" names the screen, not
    its id (L2).
  - **Make it my screen and Use in a journey** say a failure in their own dialog, which stays open with what was
    chosen; their success is a toast.
  - **An outline's drafting** says its progress and failure under the bar, as `outline:‹journey›`. Its failure stays
    until it is dismissed or a later drafting of the same journey says its steps are drafted.
  - Section 7 records this as partly meeting V6.0's "inline at the control".
- **The toast and the Keep bar** never overlap: the toast is placed above `--v6-keep-bar`, the bar's measured height,
  and criterion 25's test measures both at 390 px.

## 7. Departures from V6.0, and the tests changed

| V6.0 says | V6b does | Why |
|---|---|---|
| Progress "inline at the control that started it" (section 9) | Keep's progress and Try again's progress and failure: at the bar. Make it my screen and Use in a journey: failures in their dialogs. Keep's failure, an outline's drafting and a local project's saving: under the bar, named for their operation | An outline drafts its steps after its stage has closed, and saving runs through the local agent; their subject ties each notice to its operation, so a failure stays until that operation succeeds |
| "Its Inspector says “From the shadcn/ui example ‹name›”" from the replay ancestry | As stated, from the description field | Section 5: brought to the owner as a bounded storage decision |
| L4: the "Preview only, not run" note leads with its second sentence | Not changed | A Walk through refinement, not in V6b's list; carried to the close |
| R4 in Layers and the Inspector | In the Inspector's Moves on | Build's workspace has no Layers; Compositions' Layers is unchanged |
| Section 12: at 820 and 390 the Keep bar sticks, "always visible"; at 1440 and 1024 it is under the artboard | It sticks to the stage's foot whenever the artboard is taller than the stage, at any width, and never on a window at most 600 px tall | A long draft keeps Keep in reach on a laptop too. A short window has no room for a sticky bar: at 640 × 512 it covered the artboard's lower fields (section 9) |
| Test 3: "the Inspector's first text is the rule's name", on the breadcrumb | The breadcrumb's test checks that the emitter's words are only under Technical details; a second test, a form whose submit button has no words, checks that the rule's name and rationale lead | The breadcrumb is refused by the emitter, not by a rule, so it has no rule's name to lead with. The rule's name is its id in words: contracts give rules no other name |

**Test 29, amended for M1.** "29: a failed Try again leaves the draft as it was and says so beside the bar; a successful
one replaces it" ended by asserting that the first draft was gone after a Try again that passed. The owner's correction
reverses that: both drafts passed, so both stay. Its end now asserts that the first draft's row is still listed, two
rows in all, and its title ends "…a successful one joins it". It failed first against `4631863`'s build on the first
draft's row. Every other assertion in it is unchanged.

**V6b's own tests, corrected while building.** Each still fails without V6b.

- The check that the list has no Keep or Discard was scoped to the list; the draft's bar has both, by design.
- A refused example's technical detail is the emitter's refusal, not A3's empty-press note.
- The phone check asserts that the toast never overlaps the bar, rather than that no toast shows.
- The draft's first test now checks that the draft artboard is not inert and that its first field takes focus. Added
  with the fix for the inert draft below.

**Regressions the older suites found, each fixed in V6b's code** (`66d6f36` and `6a3dc55`):

| Found by | What | Fixed |
|---|---|---|
| V4.1 (K3) | Home listed examples in catalog order, not by purpose | Home orders by purpose, as K3's starters did |
| V5 (D1) | Examples Composer can't draw were not named | Home names every one, drawable or not, and offers only the drawable |
| V5 (44 px) | New… is drawn outside `.bw`, so its controls lost the phone's 44 px | New…'s own rules |
| V5 (A3) | An empty request's Build was not `aria-disabled` | It is, as V5's was |
| Blocks a11y (contrast) | Warning lines on the stage were under 4.5:1 in the light appearance | Body text with a warning rule |
| V5 (criterion 6) | The toolbar repeated the step count the list gives | It says "Journey" |
| V4.1 (Reuse) | The Reuse button's words drifted from the specification | "Start a composition from this screen…" |
| V5 (wording) | Leaving with drafts said "result" | "draft" |
| Beta, blocks, receipts | The draft dropped the receipt, the pipeline, the interface block and the replay notice | Technical details as the older page had them, through `build-view.tsx`'s exported `TechnicalDetails` |
| Blocks a11y (12 tests) | The draft artboard was inert, so its fields could not take focus | Operable, as results were |
| Renderer fidelity (2 tests) | A shared support helper waited for the old request box | It waits for Build's frame or the box |

### Tests changed

Build now opens on its workspace with Home on the stage, the request box is in New…, a result is a draft with one Keep
bar, and an example opens as an example. The older suites asked for the older page's controls. Where a test's subject
remains, it reaches the same behaviour through V6b's controls and keeps its assertion. Where V6.0 removed the subject,
the test is retired or rewritten and its successor named. The shared helpers (`e2e/workspace.ts`, `e2e/v5.ts`,
`e2e/support/composer-browser.ts`) gain `buildIsOpen`, `openNew`, `openNewScreen`, `askForScreen`, `askForChange`,
`keepDraft`, `keptScreenId` and `stubModel`. `showBuildOptions` opens Options as a disclosure in New…. `newProject` waits
for Build's frame.

**Moved, with their assertions** (reached through New…, the draft's bar or the kept screen's Inspector):

| Suite | Tests | What moved |
|---|---|---|
| `composer-beta.spec.ts` | All ten of the owner's-switch tests | The request through New…; Keep through the bar. The posted bytes and notes are checked as before |
| `composer-blocks.spec.ts` | Seven tests | The Block row's digest is read before Keep; a provider failure is the draft's "Not drafted" with the Block row and the budget-aware failure in view; the action manifest from the kept screen |
| `composer-blocks-receipts.spec.ts` | Three tests | The receipt is read under the draft's Technical details while the draft is shown |
| `composer-blocks-provenance.spec.ts`, `composer-blocks-a11y.spec.ts` | Helpers; two tests | The kept screen's id is read from its Inspector; exports through the project chip, as V6a moved them |
| `composer-c5.spec.ts`, `composer-v3-toolbar.spec.ts`, `composer-v40.spec.ts`, `composer-v1-bar.spec.ts`, `composer-layer-order-workspace.spec.ts` | Helpers; one test each | Build's frame rather than the request box; starters as Home's examples |
| `composer-d13a.spec.ts` | Three tests | From a block reads the screen kept through the bar |
| `composer-v2-stage.spec.ts` | One test, at each width | The list's paragraph goes once a draft is kept through the bar |
| `composer-v5-drawing.spec.ts` | Criteria 10, 11 and 13 | A draft is drawn by the same registry; a new draft is selected, in view and focused; A3's empty press is in New… |
| `composer-v5-journeys.spec.ts` | Criteria 4, 6, 14, 16, D1, V2 and V3 | "Drafts" for "Not kept"; the draft's ids, timing and checks under its Technical details; the model list answering late leaves New…'s box where it is; a draft's name from its request |
| `composer-v6a.spec.ts` | Criterion 17's Escape test | The toast is raised by keeping a draft through the bar |

**Retired or rewritten, because V6.0 removed what they tested:**

| Suite | Test before | Now | Why |
|---|---|---|---|
| `composer-v4.spec.ts` | "says what Composer makes, puts the prompt first…" | "offers truthful starting points on Home, and keeps the technical settings one step away in New…" | The heading and three-line introduction are gone (V6.0 section 3.1); the first visit's words are in `composer-v6b.spec.ts` |
| `composer-v4.spec.ts` | "a screen starter runs through the real pipeline, and the page becomes the workspace with the newest result first" | "a screen starter opens its example, never a draft, and its picture is the very screen the artboard draws" | An example is never a draft (criterion 1). C5.md's rule 5, that a picture is never better than the canvas, is kept between Home's picture and the example's artboard |
| `composer-v4.spec.ts` | "a journey starter proposes an outline to edit before anything is built"; "accepting a journey's outline keeps each step's goal…, while the step waits" | "…before anything is made"; "…keeps each step's goal as its sentence (D4)" | With no model, accepting an outline makes the journey at once, each step given its closest example or left waiting (criterion 5). D4's assertion is kept |
| `composer-v4.spec.ts` | "the introduction can be put away and brought back, on this device" | Retired | The introduction is gone. Its successor is criterion 20's test |
| `composer-v4.spec.ts` | "on a phone…, the prompt and its Build button are in the first view" | "on a phone…, New…'s request and its Build button are in view" | The request box is in New… |
| `composer-v41.spec.ts` | "a Build result says where reusable work goes, and the link takes the designer there" | "a kept screen's Reuse section says where reusable work goes, and its button takes the designer there" | The bridge paragraph under results is Reuse in the kept screen's Inspector (criterion 7) |
| `composer-v41.spec.ts` | "the walkthrough ends in Compositions, not in a list nothing can be kept in" | "the walkthrough ends by saying where kept screens go and how one becomes reusable" | The guided build's replay is an example, which is not kept; the walkthrough's end says where kept screens go and points to Reuse |
| `composer-v41.spec.ts` | "from a starter, the Build button and Starting points, the result is on screen and focused" | "from New…, a draft is on screen and focused, and so is the next; an example opened from the list takes focus at its title" | Starting points are Home's examples, which open as examples |
| `composer-v41.spec.ts` | "with ‹case›, Build…" (44 px and no toolbar of older views) | "with ‹case›, New…'s controls are 44 px on a phone, and Build has no toolbar of older views" | The controls are in New… |
| `composer-v5-drawing.spec.ts` | "13: a new project opens on its starting points…"; "13 (A3): an empty Build press…" | "13: a new project opens on its examples…"; "13 (A3): an empty press in New…" | As above |
| `composer-v5-journeys.spec.ts` | "16: a result is listed under Not kept…"; "16: with a result not kept, the browser…"; "6: a result's…"; "16: the model list answering late…; the sections around it reorder"; "V2: …A journey, outlined and A screen each focus their box" | The same tests about a draft, Drafts, New…'s two kinds; "the sections around it reorder" is dropped | "Draft" and "Drafts · not kept" for "result" and "Not kept" (criterion 6); the sections that reordered were the legacy page's |

`composer-v6b.spec.ts` itself gained the empty-press test's `aria-disabled` check and criterion 26's axe test in
`d949879`. No assertion was weakened. Two V5 tests (`composer-v41.spec.ts` lines 253 and 283) still name
`build-bridge`, to assert that it is absent.

## 8. The default build

V6b edits three files the default build compiles, and no others under `apps/` and `packages/` apart from experimental
and test files.

- `state.tsx`: `setNotice` takes an optional subject beside the kind, and `notify` passes both; `acceptBuildTurn` takes
  an optional name. The experimental build's Keep notices and its "Saving “‹name›”…" are behind the literal flag. The
  default build carries the subject and never reads it, and never passes a name.
- `build-view.tsx`: `TechnicalDetails` is exported, with an optional lead and class, for the draft's Inspector. The
  default build calls it as before.
- composer-core's `index.ts` exports `tokenize` and `wordsMatch`, which the planner already uses.

**Compared with `main`.** The default build at `4370b20`'s tree against `main`'s (`82a0f39`), both built at the same
path:

- Of its 30 files, 25 are byte-identical.
- The application chunk is 269 bytes larger: `state.tsx`'s notice subject, which the default build carries and never
  reads, and the minifier's renames around it.
- The runtime differs only by that chunk's hash.
- `index.html`, `index.txt` and `404.html` differ only by the runtime's hash and Next's per-build ids.
- `check-default-artifact`: 30 files clean of 98 markers.
- Smoke: 81 of 81.

**M1 (`de009a3`) edits `state.tsx` again.** `runBuild`'s `refine` takes a draft's id as well as `true`. Only the
experimental build passes an id, and the lookup by id is behind the literal flag, so the default build still changes
the newest draft that passed. Compared with the default build at `4370b20`'s tree, the build above (`ec1544b` and the
documentation commits after it change nothing the default build compiles):

- The application chunk and every other chunk are byte-identical.
- The runtime differs only in the minifier's names for three local variables, and so in its file name.
- `index.html`, `index.txt` and `404.html` differ only by that file name and Next's per-build ids.
- `check-default-artifact`: 30 files clean of 98 markers.
- Smoke was not run again: the application chunk it exercises is byte-identical.

## 9. Verification

Run in Chromium, at this branch's own builds. Exact-head CI is the comprehensive run; it is reported in the pull
request.

| Check | Result |
|---|---|
| Failing first | 21 of 21 new browser tests failed against `main` (`82a0f39`), each for its stated reason; the closeness refinements and three of the seven notice tests failed first against the rule before them ([evidence](evidence/)) |
| The full experimental suite, at `6a3dc55` with the styles fix | 503 of 503 (`composer-experimental`), none flaky. The `composer-experimental-a2ui-1.0` project, at `4370b20`'s tree: 127 passed and 3 skipped, the existing guards for cases that apply only at A2UI 0.9.1 |
| After the last fixes, at `4370b20`'s tree, focused runs | `composer-v6b` and `composer-v6a` 44 of 44; V4, V4.0, V4.1, V5's three specs and D1.1a's two 132 of 132 |
| V5's performance budget, unchanged thresholds (ratio limits 1.35 and 2.1) | Passes at `4370b20`'s tree. Run alone, twice: strip 1.06 and 1.14, Overview 1.58 and 1.47, inside the watch ranges. Inside the four-worker focused run, where other tests share the machine: strip 1.04, Overview 1.84, under the limit but above the watch range, as a shared machine makes it. The counts are unchanged: 6, 12, 6 and 20 mounted |
| Unit tests | Composer 1,222 of 1,222 (`names.test.ts` 16, with the cut-name test); composer-core 949 of 949 |
| Types | `pnpm -r typecheck`: every package clean |
| After the CI fix, at `ec1544b`'s tree, focused runs | `composer-v6b` with the new short-window test and `composer-blocks-a11y` 47 of 47; the other five experimental specs that use a window at most 600 px tall (discovery, P2b, promotion, transitions, V1's bar) 48 of 48. Probed with axe at 640 × 512, 320 × 720 and 320 × 256, the auth form's fields have no neighbour within 24 px |
| The default build | Section 8. `ec1544b` changes only an experimental stylesheet and a test |
| The local build (`build:local`) | `composer-local` 56 of 56; `check-experimental-deploy --local-artifact`: the local artifact carries all four runner markers and the experimental artifact none |
| The connected-model and no-model paths | The model path runs on the deployed origin's hosted model, stubbed in the browser test as `composer-blocks.spec.ts` stubs it, and on the scripted example replay; no model is called and nothing is paid for. The no-model path runs with no model connected. Both appear in criterion 1 to 6's, 25's, 26's and 29's tests and in the screens |
| Governance | Unchanged: Keep goes through `acceptBuildTurn`, which keeps only a draft that passed; a copy goes through the same check; refused drafts and examples are not drawn beyond the existing path. The authority and approval suites pass in the full run |
| Hosted AI and the authority | Not touched; the default and local artifacts are checked as above |
| M1, failing first (`89f5353`) | Against `4631863`'s build: eight of nine failed, each for its stated reason, and the guard passed (section 13) |
| M1, after the fix (`de009a3`), focused runs | `composer-v6b` 34 of 34. Fifteen experimental specs, four workers: V6b, V6a, blocks, blocks provenance, receipts and accessibility, beta, refinement, V4.1, D1.1a and its remediation, library, promotion, V5's drawing and journeys, 267 of 267 |
| M1: V5's performance budget, run alone | Passes: strip 1.03, Overview 1.52, inside the watch ranges; counts 6, 12, 6 and 20 mounted. M1 changes nothing the strip or Overview draws |
| M1: units, types, the local build and the default build | Composer 1,222 of 1,222; `pnpm -r typecheck` clean; `composer-local` 56 of 56 and `check-experimental-deploy --local-artifact` as above; the default build in section 8 |
| M1: the model paths | As above: the model is the deployed origin's, stubbed in the browser test; each test records the requests sent to it, which is how a change's repetition is checked. No model is called and nothing is paid for |

**Exact-head CI on `65aa276` failed two tests of 634**, both in `composer-blocks-a11y.spec.ts`: the Astryx auth-form's
max and long-token calls, at 640 × 512. axe's target size found the form's third field, 20 px tall, with "a safe
clickable space … of 23.4px instead of at least 24px". Every other step before the experimental suites passed, and
the experimental suites had 629 passed, 2 failed and 3 skipped. Both tests passed locally, where the same measure
came to exactly 24 px.

- **The cause was V6b's.** At 640 × 512, 200% zoom of 1280 × 1024, the sticky application bar (96 px) and the
  sticky Keep bar (61 px) took 157 px of 512. The field sat under the Keep bar, so axe measured it against Keep's
  buttons, and a sub-pixel difference in CI's fonts put it under the limit. The test was right: a pointer could not
  reach the field there.
- **The fix**, `ec1544b`, keeps the bar under the artboard on a window at most 600 px tall (section 3). A new
  criterion 25 test failed first against `65aa276`'s build ([evidence](evidence/v6b-short-window-first.txt)).
- **No test was changed or loosened.**

**The performance watch** (V6.0 section 16) gained V6a's merge as row 2 in `0811bc8`. That commit also holds the owner's
requested investigation: V6a's four-at-once drawing queue costs about 160 ms of Overview's time at twelve steps and
300 ms at twenty, at four times throttle. The Overview watch range is recalibrated to 1.40 to 1.70 for builds with the
queue; the limits and counts are unchanged. V6b's own runs are in the table above. They are not rows of the watch,
which records merges to `main`.

**From V6a, carried as the owner directed.** Composer's focus move after a mode switch is deferred a frame or two and
can override a more recent intentional focus change. The owner has directed that it yield; that correction is
scheduled for the V6 close (V6.0 section 17). V6a's synchronization fixes to five V5 tests are retained. V6a's one
unexplained 60-second click timeout, in a local run after those fixes, has not recurred in any later run, local or CI.
Its cause is not known.

## 10. Screens

58 screenshots are in [`screens-v6b`](screens-v6b/), taken by [`evidence/shots-v6b.mts`](evidence/shots-v6b.mts) from
this branch's experimental build at twice device scale and kept at one CSS pixel per pixel as JPEG, quality 82. A name ending `-light` is the light appearance;
the others are dark. Both model paths are synthetic, as in the tests. The last change in `4370b20`, a gap under a refused
draft's rule list, came after the other 54 were taken; none of them shows that list, and `03-build-draft-rule-1440-light`
was retaken after it. The two at 640 × 512 were taken from `ec1544b`'s build; the fix there changes no window over
600 px tall, and every other screen's window is at least 768 px tall. After M1, `06-build-try-again-failed-1440` was retaken for the
new sentence, and `06-build-try-again-both-1440` was added, both from `de009a3`'s build; M1 changes nothing else the
screens show.

| Screens | What they show |
|---|---|
| `01-build-first-*` (1440, 1024, 820, 390, both appearances), `01-build-first-model-1440` | Home with no model: the project's name, "Nothing kept yet", the examples by purpose and the outlines. With a model, Describe a screen is offered as well |
| `05-new-screen-*`, `05-new-journey-*` (1440 and 390, both appearances) | New… for a screen and for a journey |
| `02-build-draft-*` (four widths, both appearances), `02-build-kept-toast-390` | A draft that passed: its pill, caption and outcome, the Keep bar, and the Inspector's "Keep it as" and "Put it into". On a phone, Keep's confirmation sits above the bar |
| `03-build-draft-refused-*` (1440 and 390, both appearances) | A refused draft: no Keep, the Inspector leading with why, and nothing drawn where the gates did not draw it |
| `03-build-draft-rule-1440-light` | A draft one of shadcn/ui's rules refused: the Inspector leads with the rule's name, "Button carries text", and why the rule exists |
| `02-build-draft-short-640`, `02-build-draft-short-640-end` | A draft on a window 512 px tall (200% zoom): the form with nothing over it, and at the page's end the Keep bar after the artboard's last button |
| `06-build-not-drafted-1440`, `06-build-try-again-failed-1440` | A request the provider could not draft, with the request kept and Try again; a failed Try again, with the draft as it was and the sentence beside its bar |
| `06-build-try-again-both-1440` | M1: a change tried again. Its row reads "Try 2 · Changed: …" beside the first change and the draft it was made from, all three listed under Drafts; the Inspector reads "You asked to change it" and names the source |
| `04-build-example-*` (1440 and 390, both appearances), `04-build-closest-example-1440`, `04-build-none-close-1440` | An example, read-only, with its band and two actions. With no model, a request opens the closest example and says it is not made from the words; a request no example is close to says so, and nothing is made |
| `05-outline-suggested-*` (1440 both appearances, 390), `05-journey-suggested-*` (1440, both appearances) | An outline with suggested examples and a step that waits and says why; the journey created from it |
| `06-make-mine-name-*`, `06-make-mine-copy-*` (1440, both appearances) | Make it my screen: naming the copy, then the copy with its source in the Inspector |
| `06-use-in-journey-1440` | Use in a journey…, choosing where the example goes |
| `07-build-screen-reuse-*` (1440 and 390, both appearances) | A kept screen used in three journeys, two of them same-named: the Used in links and Reuse |
| `10-walk-last-step-1440` | R7: Walk through's last step, with Finish the journey |
| `11-phone-journey-chrome-390` | A journey on a phone as it opens: the chrome above its artboard, which criterion 25 limits to 160 px (section 11) |

**What looking at them found.** Two defects, each fixed failing first in `4370b20` and every screen retaken. Checking
criterion 3 against them found a third: a draft a rule refused said why in general words but did not name the rule
(section 3).

- Build drew New…, the Keep bar's buttons, New…'s Draft it and Options, and every shell button and dialog on its stage as
  bare text. The shell's stylesheet had come onto Build with the older page, and V6b removed that page. The tests check
  behaviour, so none noticed; a new test now checks the computed styles of New…, Draft it, Keep and Try again.
- A name cut at its limit could end on a joining word: the refused draft's title read "Documentation page header showing
  where the". A cut name now ends on the last word that is not a joining word ("Documentation page header showing"); a
  name that was not cut keeps the designer's last word.

## 11. Known limitations, and what later increments inherit

**Decided after the independent review** (ACCEPTANCE.md section 7). Criterion 25's first clause goes to B1, the
review's revised option B: the name and step line open the list, a View menu holds the three stops, and the mode switch
reads "Edit" and "Walk", on one row wherever the toolbar's width allows. It is built after #180's integration and before
V6c, with its own measured acceptance. Built as recorded in [B1.md](B1.md). The source of a copy goes to B2, a structured `x-source` extension, approved in
direction as a separate increment after V6. B3 to B6, the first visit's hierarchy and the review's other findings are
closed in the remaining V6 work. The account below is as it was brought to the owner.

**Criterion 25's first clause is not met.** At 390 × 844 a journey's artboard starts
251 px from the top of the window (`11-phone-journey-chrome-390`), against V6.0's ≤ 160 px. V6b's phone test measured
only the Keep bar's clause. This clause had no test until the screens were reviewed, and then it failed. Where the
251 px goes, measured:

| Rows | From the top |
|---|---|
| The bar: the project chip, at least 44 px since V6a, and the places on a second row since V4 | 0 to 92 |
| V5's toolbar, first row: the journey's name, on two lines, with Edit and Walk through | 100 to 144 |
| V5's toolbar, second row: the three stops and the two panel toggles | 160 to 204 |
| The stage's padding and V5's step line ("Step 1 of 3 · Invite a teammate") | 209 to 241 |
| The artboard | from 251 |

V6.0's prototype reaches its figure with one toolbar row: the list toggle, the name, the stops and the Inspector
toggle. It has no Edit or Walk through, and V6.0 does not say where they go on a phone. With phone targets at 44 px:

- Keeping V5's two rows, the artboard cannot start above about 210 px, even with every gap reduced.
- One row with the step line kept under it gives about 170 to 190 px.
- One row with the step line in the toolbar, under the name, gives about 150 px.

Each way changes V5's accepted toolbar on a phone, which the owner asked not to reopen, so V6b has not changed it. The
choices:

- **(a)** One row on a phone: the list toggle, the name, one control for the three stops, Walk through as a button that
  becomes Edit while walking, and the Inspector toggle. The step line stays above the artboard. About 170 to 190 px.
- **(b)** As (a), with the step line under the name in the toolbar. About 150 px; meets the clause. **Recommended:** it
  keeps every control and every word V5 shows, on a phone only; wider layouts are unchanged.
- **(c)** Keep V5's toolbar and restate the clause at what it allows.

The measurement is ready as a test for whichever is chosen. It is not committed failing or skipped.

- **Make it my screen's source** is recorded in the description field (section 5) until B2.
- **A retry's try count and a change's source** are held with the drafts, in memory; leaving the project discards them
  with the drafts.
- **A retry that arrives while the designer is busy** is announced politely and listed under Drafts; the row is its
  only visible sign, by design, so nothing moves under the designer.
- **Progress is at the control for Keep and Try again only** (sections 6 and 7).
- **A failure with no subject** (one raised outside V6b's operations) stays until dismissed, as in V6a.
- **Drafts are in memory**, as results always were: leaving the project discards them, after asking once.
- **The closeness rule** reads names and briefs only. An example with a vague name or no brief is suggested less often.
  That is the safe side: such a step waits rather than being given an unrelated example.
- **L4** ("Preview only, not run" leading with its second sentence) is carried to the close.
- **Composer's deferred focus move after a mode switch** is the close's (section 9).
- **Tabs** keeps its honest wireframe and its tag until native Tabs exists (R5, V6e).
- **Checked in Chromium only**, with axe and the keyboard; no screen reader was used (L5).

## 12. Documentation commits

Five documentation commits are on this branch, none with a CI cycle of its own:

- `0811bc8`, the V6a merge's performance row and the investigation, before V6b's later code.
- `65aa276`: this record, its failing-first evidence, the screens and the script that takes them.
- `4631863`: this record's account of exact-head CI on `65aa276` and its fix, and the two screens at 640 × 512. Exact-head
  CI on it passed and is the run the independent review reviewed.
- `690ab49`: the independent review, preserved under [v6b-review/](../v6b-review/) with its provenance, and the owner's
  acceptance of its conditions (ACCEPTANCE.md section 7).
- The last, after `de009a3`: this record's section 13 and the other M1 entries, V6.0.md's section 3.2 and criterion 29, and
  ACCEPTANCE.md section 3. Exact-head CI on it is the pull request's comprehensive run for M1.

## 13. M1 and the retry's focus, after the independent review

The independent review (`a688afc`, preserved in [v6b-review/](../v6b-review/), sections 4 and 7) found two faults in
Try again. Pressed on a changed draft, it sent the change's words to the model as a new request. And a draft that passed
was replaced whenever the new one passed too. The owner accepted the review's correction and added to it
(ACCEPTANCE.md section 7). This is what changed. Nothing else in V6b's design did.

**What Try again repeats.**

- **On a first draft:** the request as it was asked, with its purpose, as before.
- **On a changed draft, or a change that was not drafted:** the change, against the draft it was made from. As when
  the change was first asked, that draft's request and screen go before the change's words, and no new plan is
  asked for.
- **Finding that draft:** `runBuild` takes its id (section 8), so it is found among the session's drafts even when it
  is not selected, when a newer draft has passed since, or when it was discarded.
- **If it cannot be found,** Try again says so beside the bar and makes nothing. Within a session that cannot happen,
  because drafts stay in memory until the project is left.

**What it keeps.** Passing the checks says a draft is allowed, not that the designer prefers it.

| The draft shown | The new draft | What happens |
|---|---|---|
| Passed | Passed | Both stay. The new one is selected, under the focus rule below |
| Passed | Drawn, did not pass | Not added. Beside the bar: "Trying again made a draft that did not pass the checks, so it was not added. This draft is unchanged." |
| Passed | Not drafted, or needs a component the system lacks | Not added. "Trying again made nothing: the model could not make a screen this time. This draft is unchanged." (or the component sentence) |
| Did not pass, or not drafted | Passed, or drawn and refused | The new one takes its place, with its name and step. If the designer is busy with the old one, both stay |
| Did not pass, or not drafted | Not drafted | Not added; the note says so, and "Your request is kept." for a request that was not drafted |

No note says "better" or "either".

**Telling drafts apart.**

- **In the list,** a row gives the try ("Try 2") and the change it was asked for ("Changed: add a field for the cost
  centre"), after any status. A change that was not drafted is named after the draft it was made from, not after the
  change's words.
- **The try count** starts at the first draft and includes failed tries, so a row can read "Try 3" when the second try
  made nothing.
- **On the stage,** the accessible name gives the try: "Draft: Expense report, try 2".
- **In the Inspector,** a change's draft reads "You asked to change it" and names the draft it was made from.

There is no version history beyond this.

**Ask for a change, on every draft that passed.** It was offered on the newest draft that passed only, because
`runBuild` could change only that one, so of two kept drafts the older would have lost it. It now changes the draft it
is asked of.

**Focus.**

- **Shown with focus only while the designer is waiting.** A new draft is shown, with focus, only if focus is still on
  the Try again button, or nowhere.
- **Otherwise announced.** The selection and focus stay where the designer put them, and a polite live region outside
  the stage (`bw-draft-live`) says, for example, "Another draft of “Expense report” is ready: try 2. It is listed under
  Drafts, not kept."
- **What this covers:** the three cases the review reproduced (typing the name in the Inspector, focus in a field of
  the draft, moving to New…) and choosing another row.
- **What it does not cover:** Composer's other deferred focus moves, after a mode switch and after a Used in link,
  which stay with the V6 close.

**Tests.** Failing first against `4631863`'s build: eight new tests and test 29's amended end (section 7)
([evidence/v6b-m1-first.txt](evidence/v6b-m1-first.txt)). Eight failed, each for its stated reason, and one guard passed:

| Test | Failed first because |
|---|---|
| 29's amended end | The first draft's row was gone |
| Try again on a changed draft | A new plan was asked for with the change's words alone |
| Try again on a change that was not drafted | The same |
| A change repeated after a newer draft passed and its source was discarded | The same |
| Passed, then passed | The first draft was gone |
| Passed, then refused | The note read "did not make a better draft: … did not pass the checks either" |
| Typing the name while a retry settles | Focus was taken; the name was cut at "Expense cla" |
| Focus moved to New…, then into a field of the draft | Focus was taken |
| Refused, then passed (a guard) | Passed: that replacement is kept |

The tests also check that the source's request and screen are sent with the change; that rows are told apart; that
the first of two passing drafts can still be kept and changed; and that the arrival is announced. The synthetic
model in these tests records every request and holds a generation until the test lets it answer, so the moment of
arrival is the test's to choose.
