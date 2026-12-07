# Independent acceptance review: V4.1 (#171), C5a and C5b (#172), and the V5 exploration

**Reviewed:** #171 at `c4d3ba337acac2654078f7a1a69cc074ed64cfd6` (CI run 47841495436) and #172 at
`67ea305a81e54c4a1e622ca28d4c49cdec4bbd7c` (CI run 47859484360), which is stacked on #171's head.

**This review changed no implementation code, merged nothing, deployed nothing, activated nothing and did not begin
V5.** It adds this page, its screenshots and its measurements, and nothing else.

## 1. Verdicts

| | Verdict | Merge blockers | Before merge | Carried forward |
|---|---|---|---|---|
| **#171, V4.1** | **Accept with conditions** | None | A1: one sentence of the record corrected | A2 and A3 become V5 acceptance criteria |
| **#172, C5a and C5b** | **Accept with conditions** | None | B1: the record's section 9 corrected | B2 into V5; B3 and B4 into the C5c note; B5 before any default-build activation |
| **Stylesheet layer order** | **Approve, as its own production pull request, with a different statement from the one proposed** | — | — | Six guards, section 5 |
| **Agent rediscovery timeout** | **Justified. It hides no functional regression** | — | — | One optional refinement, section 6 |
| **V5, direction A with C's sentence and outline** | **Proceed, after five domain points and three layout points are settled in V5.0** | — | — | Amended acceptance criteria, section 7.4 |
| **Roadmap** | **V6 directly after V5 is sound.** Land the layer-order fix before V5's first screens. Split the pilot in two | — | — | Section 8 |

K2, K3 and K5 from the V4 review are met. K4 is met in substance and misdescribed in one place (A1).

## 2. How this was checked

- **Continuous integration, as given.** Both runs succeeded on the reviewed commits: `test` and `protocol-p0` passed,
  and `production-hosted-ai-off` was skipped, as it is on pull requests.
- **Built independently**, each head on its own: the experimental artifact and the default artifact, twice.
- **Focused checks only.**
  - #171: the `composer-v41` and `composer-v40` browser specs, 21 passed.
  - #172: the new package's 37 unit tests, the 21 isolation and registry tests, and the `composer-c5` and
    `composer-v41` browser specs, 22 passed.
- **Fresh browser profiles** at 1440, 820 and 390 px, in the dark and the light appearance.
- **Before and after**, with the same project built once on #171's artifact and once on #172's.
- **20 axe scans** of V4.1's five changed pages: no violations.
- **A cascade experiment** for the layer order, on both artifacts (section 5).
- **The V5 prototypes** rendered at 1440, 1024, 820 and 390 px, and stressed with a nine-step journey (section 7).

What it could not check is in section 9. The largest gap: **no screen reader was run.** Roles, names, states and
`aria-readonly` were read from the accessibility tree and the page, not heard.

---

## 3. #171, V4.1: accept with conditions

### 3.1 K2 to K5

| | Asked for | Found | Result |
|---|---|---|---|
| **K2** | Projects says what Composer is for, with pictures | A headline ("Design the screens your agents show people."), one supporting line, **a live storyboard of three real screens** from the Sample, "How Composer works" in three steps, then the ways to start. 1,743 px tall at 1440, with no overflow at any width | **Met** |
| **K3** | Build leads with what works when no model is connected | "Start from an example" comes first, at 435 to 525 px from the top. The request box comes after it, labelled "Or describe your own", with one sentence saying that typed words build an example until a model is connected | **Met** |
| **K4** | The way from exploring to something reusable | Compositions' empty state says what a composition is and leads back to Build. "From a block" says when a block is offered. The walkthrough's last step is "Where your work goes next". The bridge sentence exists, but **not where the record says** (A1) | **Met in substance** |
| **K5** | Results come into view, with focus and an announcement | A new result is scrolled to the top and takes focus (`Turn N: …`). The status line says "N results. Latest: passed every check." This holds for a starter, a second starter and a typed request | **Met** |

| Projects, first visit | Build, first visit, no model | A result, in view and focused |
|---|---|---|
| ![](screens/v41-projects-first-1440.jpg) | ![](screens/v41-build-first-shadcn-1440.jpg) | ![](screens/v41-build-result-shadcn-1440.jpg) |

Phone: [Projects](screens/v41-projects-first-390.jpg), [Build](screens/v41-build-first-shadcn-390.jpg),
[a result](screens/v41-build-result-shadcn-390.jpg). Every Build control is at least 44 px tall at 390 px.
Light appearance: [Projects](screens/v41-light-projects-first-1440.jpg),
[a result at 390 px](screens/v41-light-build-result-390.jpg).

**Does Projects now communicate purpose and value?** Yes. The V4 page described the product in words. This one shows
it: three screens an agent would show a person, in order, drawn by the design system. The pictures are inert and
hidden from assistive technology, and the caption says nothing in them runs.

### 3.2 Conditions

**A1. Before merge, one line of the record.** `V4.1.md` (the K4 row and section 3) says the bridge sentence sits
"under Build's results". It sits at the top of the page, under the heading and above the request box. K5's own
scrolling then moves it about 190 px above the visible area at the moment a result arrives, which is the moment it
was written for. Correct the record to say where it is. Moving the sentence is not asked for: V5 replaces it with a
real action.

**A2. Into V5's acceptance criteria: the walkthrough keeps its own card in view.**

- At step 2, pressing Build scrolls the result to the top and the walkthrough's card, with its text and its Next
  button, goes 290 px above the visible area ([step 2](screens/v41-walkthrough-2-1440.jpg)).
- At step 3, pressing Next leaves focus on the page body.

Both follow from K5 doing its job. If the walkthrough survives V5, it must stay visible beside the result and move
focus to its next step.

**A3. Into V5's acceptance criteria: an empty Build press says why.** The button is correctly `aria-disabled`, not
`disabled`, and keeps focus. But pressing it with nothing typed says nothing, to anyone.

### 3.3 Refinements, not blocking

- The storyboard's frames are about 129 px wide at 390 px. They read as a rhythm of screens, not as screens.
- A rendered example's Alert keeps `role="alert"` inside a live Build result, so a screen reader announces the
  example's content as if it were the application speaking. This predates V4.1.
- The orange "Demo replay" box, the identifiers and the timing line remain on results. V4.1 left them to V5 by
  design. They are the first thing V5's progressive disclosure should remove (section 7.3).

---

## 4. #172, C5a and C5b: accept with conditions

### 4.1 What changed on the screen

The same composition, built on #171 and on #172:

| Before (#171) | After (#172) |
|---|---|
| ![](screens/c5-before-form-canvas-1440.jpg) | ![](screens/c5-after-form-canvas-1440.jpg) |
| ![](screens/c5-before-form-390.jpg) | ![](screens/c5-after-form-390.jpg) |

- Four dashed monospace wireframes become a native switch, checkbox, text area and separator, at both widths.
- The insert list says "Drawn by shadcn/ui" for all of them
  ([before](screens/c5-before-insert-list-1440.jpg), [after](screens/c5-after-insert-list-1440.jpg)).
- The gallery thumbnail loses "Partly a wireframe"
  ([before](screens/c5-before-gallery-1440.jpg), [after](screens/c5-after-gallery-1440.jpg)).
- The design system's examples go from five, three and one wireframes to none, at A2UI 0.9.1 and at 1.0
  ([before](screens/c5-before-corpus-notification-preferences-10.jpg),
  [after](screens/c5-after-corpus-notification-preferences-10.jpg),
  [after, 0.9.1](screens/c5-after-corpus-notification-preferences-091.jpg)).

The owner's pleasure with the native rendering is warranted. Beside the new controls, the existing Select, text field,
card and button visibly lack their borders and fills. That is the stylesheet defect of section 5, not this change.

### 4.2 Behaviour, as tested

| Asked | Found |
|---|---|
| **Shown, collected and canvas-local are distinct** | The corrected contract names five kinds and scopes rule 2 to controls that enter a value. The code has one rule: a control is operable only when it is handed a setter (`selectPresentation`). Value-entry controls with no path to an action are always shown. Tabs and accordions are untouched |
| **The bound Select is preserved** | **By construction, and in unit tests only.** When a Select is handed a setter, the registry's own Select is rendered unchanged, not a copy of it. But no Select in a Composer shadcn/ui surface is bound today: the catalog gives a Select no bindable value, and a composition's inputs are text, date and integer. The operable branch cannot be reached in the product, and the browser spec does not exercise it |
| **What a designer will notice instead** | Every Select in the workspace stops changing. On #171 the Select in the examples view could be changed, though nothing collected it. On #172 it is shown. That is C5b's intent, and it is the honest behaviour. It should be said plainly in the record's summary, because "bound behaviour is preserved" reads as "Selects behave as before" |
| **Pointer** | Pressing a switch, a checkbox's label or a Select changes nothing. The Select does not open. One sentence appears: "Shown as designed. "Email me a summary" doesn't change here: whether it is on is not sent by any action." ([switch](screens/c5-after-pressed-switch-1440.jpg), [Select](screens/c5-after-pressed-select-1440.jpg)) |
| **Keyboard** | Every shown control takes focus, in reading order, with a visible ring ([ring](screens/c5-after-switch-focus-ring.jpg)). Space on a switch changes nothing. Arrow keys in a radio group move focus and choose nothing. Arrow keys, letters, Space, Enter, Home and End on a Select are stopped. Tab and Escape pass |
| **Not disabled, not hidden** | No shown control is `disabled`, `inert`, `aria-hidden` or `tabindex="-1"`. A scripted change is put back |
| **Thumbnails** | `inert` and `aria-hidden`, with five controls inside, none focusable, and no sentence on press |
| **Privacy** | No shown control has a form `name`. The sentence names the control's label, never a value. The text area is read-only, and paste and drop are stopped |
| **Action payloads** | Unchanged. After pressing the button: "Preview only, not run. Send a test email would send nothing else." No shown value appears in it |
| **A2UI 0.9.1 and 1.0** | The same native rendering at both. Both protocol baselines pass in CI |
| **The default artifact** | Rebuilt independently: 30 files at each of three commits (the V4 head, #171, #172). All three stylesheets are byte-identical. Only `index.html`, `404.html` and `index.txt` differ, at identical sizes. Eight C5 and V4.1 markers were searched for: all are present in the experimental artifact and absent from the default one. The package is transpiled only when the experimental flag is set |
| **The repeated theme tokens** | The `@theme inline` block is a copy of `shadcn-renderers`' block, and `styles-parity.test.ts` fails if they drift. Adequate for one copy (B3) |

### 4.3 Are the read-only semantics valid for each role?

| Control | Role | Read-only marking | Valid? |
|---|---|---|---|
| Text area | `textbox` | Native `readonly` | Yes. The browser reports it as read-only |
| Checkbox | `checkbox` | `aria-readonly="true"` | Yes: supported on `checkbox` |
| Switch | `switch` | `aria-readonly="true"` | Yes: supported on `switch` since ARIA 1.2 |
| Radio group | `radiogroup` | `aria-readonly="true"` on the group, none on each radio | Yes, and correctly placed: the group supports it, a radio does not |
| Select | `combobox`, implicit on a native `select` | `aria-readonly="true"`, added when the control mounts | Yes: supported on `combobox`. HTML has no read-only state for `select`, so nothing conflicts |

`aria-readonly` is the right choice over `aria-disabled`. Disabled says "not available". These controls are available
to read and to reach; they only do not change.

**The limit:** validity is not the same as being heard. Support for announcing read-only on a switch, a checkbox, a
radio group and a native `select` varies between screen readers, and this review ran none (B5).

### 4.4 Conditions

**B1. Before merge, the record's section 9.** It names a cascade layer, `astryx`, that does not exist. The built
stylesheet's layers are `properties`, `theme`, `utilities`, `reset` and `astryx-base`. The statement it proposes
therefore does not do what the section says (section 5). Correct the names and mark the proposed statement as subject
to the fix's own record. A production fix will be written from this section.

**B2. Into V5's acceptance criteria: Build draws with the workspace's registry.** At #172's head, Build's starting
points and results still draw the switch, radio group, text area and checkbox as wireframes
([a Build result after C5](screens/c5-after-build-result-still-wireframe-1440.jpg)). A Select in a Build result
still opens and changes. Whether that Select is the legitimate bound case is decided by nothing in Build today,
because the one rule that decides it lives in a registry Build does not use. The record lists this as limitation 5,
and it is acceptable for this increment. But a newcomer's first shadcn/ui screens are in Build, and they have not
changed. The exploration says V5 will fix it. It must be a criterion, not a sentence.

**B3. Into the C5c design note: a written point at which the package is folded in.** See section 4.5.

**B4. Small corrections, with the next change to the package:**

- `changesValue` stops every key except Tab, Escape and the modifiers. F5 on a focused Select does not reload the
  page, and shows the sentence instead. Stop the keys that change or open a Select, and let function keys and
  browser shortcuts pass.
- `ShownGuard` keeps the element it found when it mounted. If the Select is replaced without a remount, the guard
  watches a control that is gone.
- **Putting a Select back can blank it.** After a change that gets past the guard, the Select is set to its
  property's value. Where that value matches no option, the control goes blank and no longer shows what was drawn
  (`ex.invite-teammates-dialog`: "Member — can read and comment" becomes empty). A scripted change did it here. An
  assistive technology that sets a value directly is the realistic case. Put back the drawn state instead.
- A radio group with no label has no accessible name (`ex.notification-preferences`).
- The sentence is written to two live regions, the visible status line and the polite region, so it may be spoken
  twice. The status line also contains the word "Dismiss". This pattern predates C5.
- At A2UI 0.9.1 the examples view showed no action sentence after a button press, and at 1.0 it did. This was not
  investigated, and is probably older than C5.

**B5. Before any default-build activation (the roadmap's step 6): a screen-reader pass** of every shown control, in at
least two screen readers. If read-only is not announced, give each shown control a description that says it.

### 4.5 Architectural assessment

**Is the seam sound? Yes.**

- `withNativeForms` is a pure function from a registry to a registry. It adds names, wraps one and copies none.
- Activation is one line in one experimental file (`registries.ts`), cached per base registry.
- The stylesheet is prefixed (`sf:`) and unlayered, so it cannot collide with, or be beaten by, the stylesheets that
  already exist.
- The default artifact is protected three ways: the conditional `transpilePackages`, the marker check (98 markers)
  and a dedicated isolation test.
- No existing renderer package changed.

**Is the mode rule the right one? Yes, and it is the best part of the design.** A control is operable when it is
handed a setter, and shown otherwise. That is one per-instance fact, derived where the control is drawn, and it is
the same fact the data model already produces. It needs no list of component names and no global switch. C5c can
keep the rule and change only who hands out setters.

**Is it sustainable for further renderer expansion? Not as it stands, and it does not claim to be.** Four things
would make it an accumulating workaround if they were repeated:

| Risk | Why it accumulates | What prevents it |
|---|---|---|
| A package named for forms, with groups B (display) and C (overlays) to follow | Either the name becomes wrong, or a third and fourth sibling appear | Decide now: one experimental sibling for all of shadcn/ui's additions, renamed once |
| `withNativeForms(withNativeLoading(base))` | Each tranche adds a wrapper, and order begins to matter | One ordered list of additions applied by one function |
| A copy of the theme block per package | One parity test per copy, and one more place to drift | A single shared theme source before a second copy exists |
| No written point of consolidation | The record says only that folding into `shadcn-renderers` is "the production-activation decision" | State it: the sibling is folded in at step 6, and no second sibling is created before then |

**Two things C5c must not inherit unchanged:**

- **The four new renders have no operable branch.** The switch, checkbox, radio group and text area are shown-only
  components today. C5c writes their operable behaviour for the first time. It is new work, not a flag.
- **`ShownGuard` is a workaround, and an honest one.** It intercepts events on a real `select` because the registry's
  Select could not be edited. It is justified exactly as long as that constraint holds. Once the Select can be
  changed in its own package, the shown mode belongs inside it, and the guard should be deleted, not extended to
  other controls.

**Conclusion.** The seam, the mode rule, and the isolation are right, and are worth keeping. The packaging is
deliberately provisional. It stays sustainable if the C5c note fixes the point of consolidation (B3) and no further
sibling, prefix or wrapper is added before it.

---

## 5. The stylesheet's layer order

**Recommendation: approve the correction as its own small production pull request. Do not use the statement the record
proposes.**

### 5.1 What is actually happening

The built stylesheet declares its layers in this order, in both artifacts:

```
properties < theme < utilities < reset < astryx-base
```

Astryx's reset (`:where(*) { border: 0 solid }` and its companions) is in a later layer than Tailwind's utilities, so
it wins on every shadcn/ui element, whatever the specificity.

### 5.2 The proposed statement, tested

| Statement | Resulting order | Result |
|---|---|---|
| Proposed: `@layer reset, astryx, theme, base, components, utilities;` | `reset < astryx < theme < base < components < utilities < properties < astryx-base` | Works in Chromium, by accident. It creates three empty layers, leaves `astryx-base` above the utilities, and moves `properties` above them too. `properties` holds Tailwind's fallback values for older Safari and Firefox |
| **Recommended:** `@layer properties, theme, reset, astryx-base, utilities;` | `properties < theme < reset < astryx-base < utilities` | Names the five real layers. Only `utilities` moves |

### 5.3 What the correction changes

Each statement was injected at the top of the page, and every element's computed style was compared before and
after.

- **Nothing changes, on any element,** on these pages: Projects, Design system, Settings, the Sample's gallery, an
  Astryx composition's canvas, the Playground and Agents (experimental build), and the default build's home, Astryx
  example, Preview, Surfaces and Inventory.
  [The Astryx gallery, before](screens/layer-gallery-sample-astryx-before.jpg) and
  [after](screens/layer-gallery-sample-astryx-after.jpg).
- **shadcn/ui pages change as intended:** 234 elements on Build's first visit, 19 on a composition's canvas.
- **Statically:** the 196 compiled utility class names collide with none of Astryx's 1,481 class names and with none
  of the application's. Astryx's reset is written entirely with `:where()`, so it wins only by layer order.

| Before | After |
|---|---|
| ![](screens/layer-expense-report-before.jpg) | ![](screens/layer-expense-report-after.jpg) |
| ![](screens/layer-composition-canvas-shadcn-before.jpg) | ![](screens/layer-composition-canvas-shadcn-after.jpg) |

### 5.4 What the fix must guard against

The record describes the defect as lost "fills and borders". **It is larger than that**, and so is the fix:

1. **Size changes, not only paint.** Text fields gain padding (0 to 4 and 12 px) and go from 16 to 14 px type. Buttons
   gain padding (0 to 8 and 16 px) and weight 500. Card headings go to 18 px and weight 600. Content gets taller. In
   the experiment, a Build canvas clipped its last button (the after picture above). Every fixed-height canvas,
   starting-point picture and gallery thumbnail must be re-measured.
2. **Tests of computed style for all of it**, not only borders and backgrounds: padding, type size, line height and
   weight on a text field, a button and a card heading.
3. **An Astryx no-change test**: computed styles of a fixed set of Astryx pages are identical before and after. The
   experiment found zero differences, and a test should keep it so.
4. **`apps/web`.** It loads the same two stylesheets in a different import order. Check it separately.
5. **A browser that takes the `@supports` fallback.** `properties` exists for browsers without `@property`. Keep it
   below `utilities`, and check one such browser. This review used Chromium only.
6. **One purpose.** Leave the new package's unlayered utilities as they are in this fix. Moving them to the default
   layering belongs to consolidation (B3).

Every screenshot of a shadcn/ui screen taken before the fix will be out of date after it. That is the reason for the
ordering advice in section 8.

---

## 6. The agent rediscovery timeout

**The change:** `describe("rediscover", { timeout: 30_000 }, …)` in `apps/agent/src/project.test.ts`, where the
default was 5 s. Nothing else in `apps/agent` changed, and nothing it depends on.

| Run | What ran beside the agent's tests | `project.test.ts` | `restoredConflict` |
|---|---|---|---|
| CI, #171 | `apps/web` only (1 s) | 9.0 s | 3.6 s |
| CI, #172 | **`apps/composer`'s suite (43 s) on a 4-core runner** | 17.0 s | **6.9 s** |
| This review, idle, at #172 | Nothing | 11.3 s | 4.4 s |

- **Why it slowed.** Adding a workspace package changed the order in which pnpm starts the suites. The agent's tests
  now overlap the heaviest suite in the repository. The code under test is identical.
- **Was the old budget ever safe?** Barely. Idle, the test takes 4.4 s of a 5 s budget. It copies the demo project and
  re-scans it five times.
- **Does 30 s hide a regression?** No functional one: no assertion changed, and all four tests pass with the same
  expectations. It would hide a slowdown of up to about four times. That is an acceptable trade for a test whose
  cost is file-system work.

**Optional, not a condition:** a smaller fixture than the whole demo project would remove the cause instead of
budgeting for it.

---

## 7. V5: design direction

### 7.1 Recommendation

**Proceed with direction A, with C's step sentence and outline, and B deferred.** The owner's reading is right, and
the exploration's comparison supports it:

- A is the only direction with one prominent artboard, which is what makes it a workspace and not a diagram or a
  document.
- It names what moves a walkthrough on in the words of a button the screen already has. Nothing in it looks like
  logic.
- It reuses what V1 to V3 built.
- B's arrows would promise a workflow engine. C alone has no stage.

The provisional approvals of the optional step description, examples behind a disclosure and deferring branching
are all sound. One of them, the step description, carries a consequence the exploration does not mention (D4).

**The exploration is a strong direction and a thin specification.** It draws one state: a three-step journey, on a
1440 px screen, with a step selected. The points below are the ones that would otherwise be discovered during
implementation.

| The storyboard, as drawn | The same, with nine steps |
|---|---|
| ![](screens/v5-a-storyboard-1440.jpg) | ![](screens/v5-a-storyboard-9steps-1440.jpg) |

### 7.2 Domain-model points to settle before V5.0

**D1. Three things, and one conversion that does not exist.**

| | What it is in the model | Versioned, approvable | Can be a step |
|---|---|---|---|
| **Screen** | A kept Build result: one example, with its own example data | No | Yes |
| **Design-system example** | The same shape, from the reference | No | Yes, today: a step's `surfaceId` is any example in the project's merged set |
| **Journey** | An ordered list of references to screens | No | — |
| **Composition** | A parameterised definition with data, inputs, actions, states and scenarios | Yes | **No** |

- The thing a team approves for agents can never appear in a journey.
- **"Make this a composition" is a conversion between two different shapes**, and no converter exists in the
  repository. The only existing conversion reads a block. Section 6 of the exploration lists the action as included.
  The nine criteria do not mention it.
- It needs rules before it is built: what maps, what is refused (a radio group cannot be inserted into a composition
  until C5c), what the two are called afterwards, and a plain statement that they do not stay in step.

*Recommendation:* a new decision, **V5-6**. Write the conversion's rules as a short note during V5.0. Build it as
V5's last part if the note is accepted, or as the next increment if not. Until then, the screen's Inspector keeps
V4.1's link. Say whether the step picker offers the reference's examples.

**D2. `advanceOn` holds action names, not buttons.** The Inspector promises "that screen's own buttons, as
checkboxes". The model cannot always honour that:

- two buttons that send the same action are one choice, not two;
- a button that sends no action cannot move a walkthrough on;
- a name the screen no longer sends is, today, a lint warning (`unknown-action`).

*Recommendation:* one row per action, labelled with the words of every button that sends it. A button with no action
is listed as unable to move on, not as a checkbox. A stale name is shown as "no longer on this screen", with Remove.

**D3. `terminal` should not be offered.** Criterion 3 says "mark the last step". In the model, a `terminal` step that
is not last ends the walkthrough when its button is pressed, and Previous and Next ignore it. So steps after it can
be reached one way and not the other. *Recommendation:* the last step in order is the end. An existing `terminal`
value is carried through untouched, as the legacy editor does today.

**D4. The step description is a production change, with one silent data-loss path.**

- It changes `flowStepSchema` and the browser's `parseFlow`, which the default build shares. **The default artifact's
  bytes will change.** That is expected, and should be said in advance.
- **The legacy flow editor rebuilds each step from a fixed list of fields** (`DraftStep` in `preview-view.tsx`). It
  would drop a description whenever a flow is saved there. The exploration keeps the legacy pages reachable. It must
  carry the field through, as it carries `on` and `terminal`, with a test.
- Build's journey outline already holds a sentence for each step (its `goal`), which is discarded when the flow is
  saved. *Recommendation:* that sentence seeds the description. "Outline only" is then real from the first journey.

**D5. Waiting is not the same as missing, and names are not unique.**

- Criterion 1 covers a step whose screen is not built yet. A step whose screen was **removed** is a different state
  (`dangling-surface`, an error today). It needs its own words and a way to choose another screen. Removing a screen
  that a journey uses should say which journeys.
- Two flows may share a name. Today's Flows page shows two side by side, and the journey starting point creates a new
  one each time. The list needs a rule.

### 7.3 Design points, against the owner's eight concerns

**1. Real rendered thumbnails. Feasible, and it should be a criterion.** The prototype's thumbnails are grey bars.
Build already draws nine live, inert starting-point pictures at 251 by 150 px, in 543 elements in all, and the
gallery draws inert composition thumbnails. V5 should require:

- thumbnails drawn live by the workspace's registry, under the gallery's rules: `inert`, hidden from assistive
  technology, nothing focusable, and no sentences or announcements from inside them;
- one drawing rule shared by the list, the strip and the screen picker;
- cards outside the visible strip not mounted until they are near it;
- a waiting step drawn as its sentence, not as an empty frame;
- a measured budget for a twelve-step Astryx journey, which is the heavy case.

**2. Longer journeys and responsive behaviour. The weakest part of the prototype.**

| Width | Stage | Cards fully visible, of nine | List and Inspector |
|---|---|---|---|
| 1440 | 880 px | 3 | Both open |
| 1024 | 464 px | 1, and the selected card is cut off | Both open |
| 820 | **260 px** | 1 | Both open |
| 390 | 390 px | 1 | **Neither is drawn** |

- At 1440 px the strip holds exactly three cards (836 of 836 px). A fourth step already scrolls.
- The connectors between cards take 92 px each, a third of the strip.
- The strip sits under the artboard at its natural height. A tall screen pushes it below the visible area.
- **The prototype does not use the layout Compositions already has.** Compositions has three layouts (wide, medium
  and narrow), opens its list on demand and closes its Inspector on a narrow screen
  ([1024](screens/v5-ref-compositions-1024.jpg), [820](screens/v5-ref-compositions-820.jpg)). The prototype keeps
  three fixed columns down to 720 px, and then hides two of them
  ([820](screens/v5-a-storyboard-820.jpg), [390](screens/v5-a-storyboard-390.jpg)). On a phone there is no drawn way
  to change journey, choose a screen or edit a step.

*Recommendation:* start from Compositions' existing shell, not from the prototype's grid. Dock the strip to the
bottom of the stage and fit the artboard above it. Use compact cards with the button's words inside the card. Keep
the selected card in view. Make the strip one stop in the tab order, with arrow keys inside it. Treat "Outline only"
as the overview for a long journey.

**3. Screens, journeys and compositions.** See D1. On the screen, the three need three visibly different things in
the same place: a screen is one artboard, a journey is an artboard with a strip, and a composition is an artboard
with a structure tree and an approval. One sentence each, once, in the list's empty state.

**4. Consistency between Build and Compositions.** Criterion 8 asks for it, and the prototype does not yet draw it
(point 2). Two further gaps:

- **Where Build's request box goes.** "New…" hides it. V4.1's gain (K3: lead with what works) must survive: a new
  project's Build still opens on its starting points.
- **Where unkept results live.** Build today is a sequence of turns, each kept or not. The list shows kept screens
  only. Decide whether a result is a screen at once, with Discard, or waits somewhere until it is kept.

**5. Step selection, artboard and Inspector.** The chain is right: the selected card drives the line above the
artboard, the artboard and the Inspector. Three things are undefined:

- **What a press on the artboard does in Edit.** In Compositions it selects a part. Here the screen cannot be edited.
  *Recommendation:* in Edit the artboard is readable and not operable, with one way through: "Open this screen".
- **What the Inspector shows for a screen**, as opposed to a step. It should say which it is editing, and, for a
  screen, which journeys use it.
- **Repetition.** "Notification settings" appears five times at once in the prototype: the line above the artboard,
  the card, the screen's own heading, the Inspector's Title and the Inspector's Screen. Show a step's title only
  where it differs from its screen's name.

**6. A simulated walkthrough, not agent behaviour.** The wording is right: "Walk through", never "run".

| Walk through, as drawn | On a phone |
|---|---|
| ![](screens/v5-a-walk-1440.jpg) | ![](screens/v5-a-walk-390.jpg) |

- It must also look unlike the Playground and Agents, which do simulate an agent: no agent, no transcript, no timing
  line, and no "Demo replay" box.
- Define what a button that does **not** move on does: the same "Preview only, not run" sentence it gives in
  Compositions.
- Draw the end state.
- Escape already closes sheets and menus, and C5 lets it pass. Say which wins.

**7. Progressive disclosure.** Good: View and Technical details hold what today's page puts on top. Three small
things: "passes the rules" on every row is a status that should appear only when it is not true; the step count is
shown three times; and Export catalog's move to Design system should be in the criteria.

**8. Notices and clutter. The prototype over-explains its honesty.** The same fact is stated three times: a note in
the Inspector, a sentence in the walkthrough's banner, and a hint under the artboard. C5's sentence on press makes a
fourth. And there are three ways into the same mode: the Edit and Walk through switch, "Walk from the start", and
"Exit walkthrough".

*Recommendation:*

- one short permanent label in Walk through ("Walkthrough · nothing is sent");
- the full sentence once, on first entry;
- no Inspector note: let the field's own label carry it ("Pressing it goes to step 3");
- C5's sentence only when a shown control is pressed;
- one way in, the switch, and "Start over" inside.

### 7.4 Changes to the proposed acceptance criteria

**Amend:**

| # | Change |
|---|---|
| 1 | Add: a step whose screen was removed is a distinct state with a way to fix it. Say whether reference examples can be steps (D1, D5) |
| 2 | Add: the strip is one tab stop with arrow keys. A step's title is shown only where it differs from its screen's name |
| 3 | Replace "from that screen's own buttons … and mark the last step" with: one row per action, in the words of the buttons that send it; no control for `terminal`; stale names shown with Remove (D2, D3) |
| 4 | Add: an end state; one way in; a non-moving button gives the "Preview only" sentence; Escape's precedence |
| 5 | Add: the honesty statement appears once in Walk through, and nowhere as a permanent note in Edit |
| 6 | Add: no "Demo replay" box, identifiers or timing line outside Technical details. Export catalog is in Design system |
| 7 | **Add 820 px.** Add: the list and the Inspector are reachable at every width, as they are in Compositions |
| 8 | Add: the same three layouts and the same panel behaviour as Compositions, from the same shell |
| 9 | Amend: the step description changes shared code, so the default artifact changes. The legacy editor carries the field through. Fixtures shared by both parsers (D4) |

**Add:**

| # | New criterion |
|---|---|
| 10 | **Build draws with the workspace's registry** everywhere: starting points, results, the artboard, thumbnails and Walk through. The shown mode holds there as in Compositions (B2) |
| 11 | **Thumbnails are real**: drawn live and inert under the gallery's rules, with a measured budget for a twelve-step Astryx journey |
| 12 | **A twelve-step journey is usable** at 1440, 1024, 820 and 390 px: the selected card is always in view, the strip never leaves the stage, and the outline shows every step |
| 13 | **First visit is not regressed**: a new project's Build opens on its starting points (K3); a new result is selected, in view and focused (K5); the walkthrough, if kept, stays in view and moves focus (A2); an empty Build press says why (A3) |
| 14 | **The three things are told apart** in the list and on the stage, and "Make this a composition" follows V5-6's note, or is absent |

**V5.0 should also deliver one page of states for direction A**, drawn at 1440, 820 and 390 px, beside the
failing-first tests: a single screen selected, a new project, New…, Outline only, a waiting step, the end of a
walkthrough, and the Inspector on a phone. That is a day of static work, and it is the cheapest place to find the
next disagreement.

---

## 8. Roadmap

### 8.1 V6 directly after V5, with the C5c note in parallel: sound

- The roadmap's only reason for V6 to wait was that the Design system it redesigns should show "the catalog that will
  stay". V6 redesigns the destination, not its contents. If the catalog reads each component's state from data
  (drawn natively, a wireframe, shown, collected), later tranches change what it lists and not how it looks.
- Preparing C5c's note during V5's review costs nothing and keeps C5c from being started cold.
- **One caution.** V6's "connected Publish experience" presents publication. It must stay local and synthetic, and
  must not present any shown control as collected.

### 8.2 One firm ordering point: the layer-order fix before V5's first screens

V5 puts real shadcn/ui screens on the artboard and in every thumbnail. Until the fix lands, each of them shows
borderless fields and unfilled buttons beside C5's native controls. The fix also changes heights (section 5.4), so
thumbnails and artboards sized before it would be re-measured after it. It is small. Land it first.

**Recommended order:** merge #171 and #172; the layer-order fix; V5, with the C5c note beside it; V6; then the
decision on C5c.

### 8.3 What a meaningful live pilot needs, and what it does not

The roadmap makes one step of "live pilot and external evaluation". It is two different pilots with different
prerequisites, and joining them is what makes the catalog and portability programmes look like prerequisites.

| | **Pilot A: the design tool** | **Pilot B: agents use what was approved** |
|---|---|---|
| The question | Can a design-system team explore screens, shape a journey, make and approve a composition, and understand what an agent would do with it? | Does an agent, through a deployed authority, correctly use an approved composition? |
| Needs | #171, #172, the layer-order fix, V5 and V6, and the four items below | Pilot A, **C5c**, a deployed authority, and C4 for any Astryx tranche component in a consequential step |
| Does not need | C5c, default-build activation of the native controls, Astryx tranches 1 and 2, shadcn/ui groups B and C, DSPack import, repository import, an authority | The remaining catalog groups, repository import |

**Four things Pilot A needs that are not steps on the roadmap today:**

1. **A decision on model access.** Hosted inference is off, and a typed request builds a stock example. A pilot of a
   tool whose first place is "describe a screen" needs either participants' own model connections, or an explicit
   scope of starting points, journeys and compositions only. Either is defensible. It has to be chosen.
2. **A way to keep and hand back work.** Everything is on one device. Export's own description says compositions and
   their approvals stay on the device. A pilot that lasts more than one sitting needs a plain "save a copy of this
   project, with its compositions". That is a small part of the portability programme, not the whole of it: no
   import report, no digest rule, no format decision beyond a copy that the same build can read back.
3. **The screen-reader pass** (B5), on the experimental build the pilot uses.
4. **The owner's two decisions already named:** where the experimental workspace is made reachable, and who takes
   part.

**Longer-term expansion, not pilot prerequisites:** the remaining shadcn/ui and Astryx coverage, the DSPack format
and its import, importing a design system's repository, and the authority transition. Each is better informed by
what Pilot A shows.

External human evaluation stays deferred to the pilot, as directed. Nothing here needs it sooner.

---

## 9. Evidence, and its limits

- **Screenshots:** [screens/](screens), 58 pictures, all taken by this review. Names begin `v41-`, `c5-before-`,
  `c5-after-`, `layer-` and `v5-`. Wide pictures are stored at one CSS pixel per pixel.
- **Measurements and logs:** [evidence/](evidence): the two focused test logs, the axe summaries, the layer
  experiment's per-page differences, the prototype measurements, and the scripts that produced them.
- **The prototypes were not changed.** The nine-step storyboard was made by adding cards to the page in the browser.

**Limits:**

- **No screen reader was run.** Section 4.3 is about validity, not about what is heard.
- **Chromium only.** The layer experiment, in particular, says nothing about the `@supports` fallback path.
- **Focused checks, not the full suites.** The complete runs are CI's.
- **The layer experiment injected a statement into built pages.** It predicts the fix and is not the fix.
- **`apps/web` was not built or inspected.**
- **V5's assessment is of static pictures and of the model's code.** Nothing in section 7 is implementation evidence.
- **No person other than the reviewer looked at any of this.**
