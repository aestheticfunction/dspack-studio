# Independent V4 checkpoint review

| | |
|---|---|
| Repository | `aestheticfunction/dspack-studio` |
| Pull request | #169 (draft) |
| Head reviewed | `9ac312fda58af7ffd6ab610ae283a33eb7e170ab` |
| Base | `c0379bfa4dda853de5e08c8ce9d0a27640589740` |
| CI | run 47739354264: success at this head |
| Documents read | `docs/repositioning/d1-publication/v4/`: `V4.md`, `V4.0.md`, `C5.md`, `ROADMAP.md`; `d13a/CATALOG.md`, sections 1 and 2 |

## 1. Verdict

**ACCEPT WITH CONDITIONS** for `9ac312f`.

There is no merge blocker. The change is confined to the experimental build, the default build is unchanged, CI is
green, and every screen I scanned is clean under axe.

V4 fixed how the front door **looks** and how Build **starts**. It did not yet fix what the front door **says**. A
newcomer now meets a calm, modern, consistent product, and can make something within a minute. They still cannot
read, on the first page, what Composer is or why they would use it, and nothing leads them from a screen made in
Build to a reusable composition. Those are the two of your five questions that V4 leaves open.

| # | Condition | When |
|---|---|---|
| K1 | Make `C5.md` true. It says three times that V4 changed the Select's insert entry to "… Which one is chosen is not sent." The build does not: it still reads "One value from a list of options." Either ship the one-line wording (and the same for Long text field) or correct the document | Before merge: you are about to decide C5a and C5b on this document |
| K2 | Projects says what Composer is and why, and shows something made | Before V5's first feature commit |
| K3 | With no model connected, Build's first screen leads with what works | Before V5's first feature commit |
| K4 | One sentence and one link that take a person from Build to Compositions | Before V5's first feature commit |
| K5 | A new result is brought into view, and focus is not lost when Build is pressed | Before V5's first feature commit |

K2 to K5 are small and are written out in section 8. I recommend them as a bounded "V5.0" commit, in the way V4.0
closed the last review's conditions.

**On C5:** authorize C5a and C5b together, as one increment in its own pull request, **before V5's Build work is
judged**, with the safeguards in section 7. Build C5b first, on the Select alone. C5c stays a separate decision.

## 2. What was reviewed, and how

- **Built at the exact head.** Packages, contracts, the experimental artifact and the default artifact, from a clean
  checkout of `9ac312f`. The experimental artifact was served locally and driven with the preinstalled Chromium.
  Nothing was installed.
- **Fresh profile first.** I walked the product from an empty browser profile and wrote down first impressions before
  opening the pull request's own screenshots. I then compared: the pull request's screens are truthful.
- **Both design systems.** A shadcn/ui project ("Benefits enrollment": three compositions, one approved with a newer
  draft, one using Select, Switch, Checkbox and Long text field) and an Astryx project ("Leave requests": one
  composition that passes, one refused). The Sample, with one approval withdrawn.
- **Widths and appearances.** 1440, 820 and 390 px, dark and light, for Projects, the New project dialog, Build's
  first visit and active state, the three galleries and the New composition dialog.
- **Existing CI evidence, not a repeat audit.** Run 47739354264 at this head: composer unit 1,069 passed;
  experimental browser 499 passed, 3 skipped; local build 56; smoke 50; agent 82; root 106 passed, 4 skipped;
  "30 files clean of 89 markers".
- **Focused regression.** `e2e/composer-v4.spec.ts` and `e2e/composer-v40.spec.ts` run locally against my build:
  23 of 23 pass. No test was altered.
- **Default-build isolation, checked independently.** I compared my default artifact at this head with the default
  artifact I built at the previous checkpoint. 30 files each side. 24 are identical by path, 3 are identical in
  content under renamed paths, and `index.html`, `404.html` and `index.txt` differ at identical sizes (the build id).
  No default file contains any of V4's markers or strings.
- **Accessibility.** axe (WCAG 2.0, 2.1 and 2.2, A and AA) on 12 screens at 1440 and 390 px in both appearances:
  48 scans, no violations. Keyboard and focus were checked by hand on the dialogs, the project menu, the version
  menu, the gallery and the Build composer.
- **Scope of the pull request.** 143 files. Outside documents, changes are in `apps/composer` only: `app` (2 files),
  `app/views` (1), `experimental/shell` (13), `experimental/workspace` (12), tests and one Playwright configuration.
  No `packages/`, authority, runner, agent, lockfile or workflow change.

Not done, as directed: no comprehensive protocol, security or full browser-suite audit, no screen-reader session,
no participants, no additional model.

## 3. First impression

Notes from the fresh profile, before I had seen the pull request's screens.

**Projects** ([01](screens/01-projects-first-visit-1440.jpg)). It looks like a current product. The uppercase hero, the
orange box and the always-open form that I criticised at the last checkpoint are gone, and dark and light are equally
finished. The first thing I read is the word "Projects" and a definition of a project: "A project is a set of screens
and journeys made from one design system's own components, checked against its rules as you build." I am told what
a project is before I am told what the product is. There is no picture of anything on the page: six text cards.

**Build** ([06](screens/06-build-first-visit-shadcn-1440.jpg)). "What would you like to make?" is the right question
and the page finally has one clear centre. I typed a request for a health-plan enrollment form. I got the
expense-report example, mostly drawn as dashed placeholder boxes, under an orange "Demo replay" notice
([12](screens/12-typed-request-replay-1440-full.jpg)). The card under the prompt had told me this would happen, and it
is honest. It is still the first thing the page invited me to do, and the one thing that does not work without a
model. What does work, the starters, was a full screen further down.

**Astryx** ([08](screens/08-build-first-visit-astryx-light-1440.jpg), [14](screens/14-astryx-starter-result-1440.jpg)).
The same page with Astryx is a different product: every starter and every result is a finished, attractive screen.
shadcn/ui, which is the first card offered on Projects, shows sketches. This is the strongest single argument for C5a.

**Compositions** ([25](screens/25-gallery-sample-withdrawn-1440.jpg), [26](screens/26-gallery-sample-light-820.jpg)). The
Sample's gallery is the most convincing screen in Composer: real thumbnails, clear standing, and it says honestly
when it will not show something. It is where I first understood what the product is for. I reached it fourth.

## 4. Your five questions

| Can a newcomer understand… | Answer at this head | Why |
|---|---|---|
| **What Composer is** | **Partly.** By doing, yes. By reading the front door, no | Projects defines a project, not Composer. The page's last line is "Composer composes and governs interface representations…". The clearest sentence in the product, "Composer lets you design screens an AI agent can fill with real data, and keeps them on-brand.", is inside the Sample's guide panel |
| **Why they would use it** | **No** | No benefit is stated anywhere a newcomer starts. The cards describe catalogs: "27 components, native React visuals", "6 governed intents and runtime themes" |
| **How to create a screen or a flow** | **Yes** | Build's question, the A screen / A journey switch, the three-step "How Build works", the optional walkthrough, and working starters for both. This is V4's clear success |
| **What they can do without a model** | **Partly** | The notice is honest and calm. It frames what is left as a demonstration ("You can still see how Composer works"), not as work. What a person can really do is never said in one place: replay any starter, outline and walk a journey that is kept, author compositions by hand, check and approve them, and explore the Sample |
| **How to move from exploring to reusable compositions** | **No** | Nothing in Build, its results, the walkthrough or Surfaces mentions Compositions. There is no "make this a composition". "From a block" is empty in a new project and cannot be filled without the agent. The only route is Start blank and the Structure editor |

## 5. Did V4 address the landing-page concerns?

You called the landing experience dated, uninviting and confusing.

- **Dated: addressed.** Typography, spacing, colour and components are now one system across Projects, Build, the
  gallery and the dialogs, in both appearances and at every width I tried.
- **Uninviting: partly addressed.** Build is inviting. Projects is tidy but still a page of text about catalogs, with
  the best showcase (the Sample) fourth, and about 1,100 px down on a phone
  ([02](screens/02-projects-first-visit-light-390-full.jpg)).
- **Confusing: partly addressed.** The structure is now clear: one front door, three places, one creation surface.
  The message is not. A newcomer is still not told what the product is, why it matters, or how Build relates to
  Compositions.

So: a meaningful improvement, and the right foundation, but the original concern is not closed. What remains is
mostly words and ordering, not layout, which is why I have made it a small condition and not a reason to hold the
merge.

## 6. Findings by focus area

### 6.1 Projects, starting points and the Sample

Works well:

- First visit offers three starting tiles; each opens the New project dialog with the design system chosen, and
  nothing is created until it is named ([04](screens/04-new-project-dialog-1440.jpg)).
- Project cards have a correct keyboard menu (Rename…, Duplicate, Export, Remove…). Remove asks first, says what goes
  with it ("3 compositions on this device go too"), starts focus on "Keep it", and returns focus on Escape.
- Honest about the device: "This device only", and Explore says nothing there is kept as a project.

To improve:

- **No value proposition and no picture** (K2).
- **Six cards do the work of four.** "shadcn/ui example" and "Astryx example" open the same Build first visit as a
  new project, in an unsaved read-only project, under a banner with an uppercase "DUPLICATE INTO YOUR PROJECTS" and two
  near-identical notices ([05](screens/05-example-read-only-1440.jpg)). They repeat the start tiles' descriptions word
  for word.
- **Catalog wording.** "The production shadcn/ui v3 catalog — 27 components, native React visuals." The same build's
  Flows page says "16 of 27 components render as wireframe (no native shadcn visual yet)". The card overstates.
- **A project card shows nothing of the project** ([03](screens/03-projects-with-a-project-1440-full.jpg)): a dotted
  panel and two letters. The gallery already knows how to draw a truthful thumbnail.
- Once a project exists, "Start a project" disappears; New project remains in the header, which is enough.

### 6.2 Build's first visit

Works well:

- One composer: kind switch (a real radio group, "What to make"), prompt, model, Options, Build.
- "How Build works" in three steps, and a walkthrough that is optional, runs on the real page and can be left at any
  step ([11](screens/11-walkthrough-step-2-1440.jpg)).
- Starters with truthful pictures: nine for shadcn/ui, six for Astryx; three and two journey outlines.
- The no-model notice is a calm card, not an alarm.

To improve:

- **The page leads with what does not work** (K3). Starters begin about 1,095 px down at 1440×900, 1,230 px at
  820×1180 and 1,500 px at 390×844: below the first screen at every width
  ([07](screens/07-build-first-visit-shadcn-1440-full.jpg), [10](screens/10-build-first-visit-shadcn-820.jpg),
  [09](screens/09-build-first-visit-shadcn-light-390-full.jpg)).
- **Starter curation.** The first shadcn/ui starter is "Delete project confirmation". Subtitles are the intent
  taxonomy ("Destructive action", "Overlay task", "Supplementary detail"). "Project workspace panels" has an almost
  empty picture.
- **The walkthrough ends in the wrong place.** Step 2 says "Look at the result… Below", which is off screen at 900 px.
  The last step is "Where kept screens go" (Surfaces), where nothing can be kept without a model. It never mentions
  Compositions.
- On a phone, Build's own controls are under the product's 44 px standard: place toolbar 38 px, kind switch 32 px,
  model and Options 36 px, and the Settings link in the notice 21 px. The dialogs meet 44 px.

### 6.3 From first visit to active work

Works well:

- The page becomes "Create", keeps the composer, and offers "Starting points" one click away.
- The build status is a polite live region ("1 result. Latest: passed every check.").

To improve:

- **The result is not brought into view** (K5). After a first build the picture starts 722 px down at 1440, 812 px at
  820 and 1,071 px at 390, where it is off the first screen ([15](screens/15-build-active-astryx-390.jpg)). Choosing a
  second starter from "Starting points" leaves the starters open and puts the new result about 1,490 px down with no
  scroll: on a 900 px window nothing visibly changes ([16](screens/16-second-starter-result-off-screen-1440.jpg)).
- **Focus is lost** (K5). Pressing the Build button leaves focus on the document body. Enter in the prompt keeps it.
- **The result area still speaks the old language** ([13](screens/13-shadcn-starter-result-1440-full.jpg)): an orange
  "Demo replay, not generated from your request." box even after choosing a starter, `ex.*` identifiers, a monospace
  timing line, "Closest governed context to your request", an uppercase "USE IT FOR THIS FLOW STEP". This is the
  boundary between V4's work and V5's, and it shows.
- Results are held for the session only, and are gone after a reload. That is honest ("nothing is saved") but is
  worth one line beside the result.

### 6.4 A screen and a journey

- **A screen.** Starter to checked result in one click, in both systems. Astryx results are native and complete;
  shadcn/ui results are largely sketches.
- **A journey.** The outline is clear and editable: name, steps, each step's purpose, reorder, add
  ([17](screens/17-journey-outline-1440.jpg)). "Create the journey and build its steps" builds every step
  ([18](screens/18-journey-built-1440-full.jpg)). The journey is kept, and can be walked in Flows without a model
  ([19](screens/19-flows-walk-1440.jpg)).
- **Gaps.** Results are listed newest first, which is the reverse of the journey's order. Each needs its own "use it
  for this flow step". After accepting them, nothing offers "walk this journey": the person has to find Flows.
  Flows, Surfaces and Preview are the earlier pages, unchanged. That is V5's work and correctly out of V4's scope.
- With shadcn/ui a walked journey is mostly sketches; one step is a single "TABS" placeholder.

### 6.5 The gallery, thumbnails, refusals, standing and New composition

This is V4's most complete piece of work, and it meets the C5 contract's thumbnail rules.

- **Truthful thumbnails.** Drawn live by the canvas's own registry. Each is `inert` and `aria-hidden`; nothing inside
  takes focus; the whole card is one button named by the composition; Tab passes card to card
  ([23](screens/23-gallery-shadcn-1440.jpg)).
- **Refused and withdrawn are not pictured.** A refused example gives a hatched card: "Not shown: the design rules
  refuse its example." ([24](screens/24-gallery-astryx-refused-1440.jpg)). A withdrawn approval gives "v2 · Approval
  withdrawn" and "Not shown: its approval is withdrawn on this device." ([25](screens/25-gallery-sample-withdrawn-1440.jpg)).
- **Standing** is on the card as chips, including a newer draft beside an approved version, and "Partly a wireframe"
  where that is true.
- **New composition** is a dialog with Start blank and From a block; focus starts on Name; Escape returns focus to
  the opener; fields are 44 px on a phone ([21](screens/21-new-composition-dialog-1440.jpg)).
- **Responsive.** One, two and three columns without overflow ([27](screens/27-gallery-shadcn-light-390.jpg)).
- **The empty state** says what a composition is and offers one action ([20](screens/20-compositions-empty-1440.jpg)).

To improve:

- **From a block is empty in every new project**, and stays empty without the agent
  ([22](screens/22-new-composition-from-a-block-empty-1440.jpg)). The tab promises a route that most people here cannot
  take. In the Sample it works and lists three blocks.
- "v1 · Asks for a private value" is drawn in the same green as an approved chip. It is a caution, not a standing.
- Card summaries are boilerplate: "Dependent details, made in Composer on this device."
- The "Opened …" notice returns above the gallery after every reload, on a wider grid than the page under it.
- The purpose list in the dialog is the intent taxonomy, with two entries disabled ("needs an alert dialog",
  "needs a table").
- **One wording point for the contract.** A draft that has not been checked does show a thumbnail, as its canvas does.
  That is consistent with rule 6's principle. But `C5.md` rule 6 lists "a version that needs a new check" among the
  cases that get no picture, and `V4.md` says "an approved version's checks do not pass". The two should say the
  same thing.

### 6.6 Three places, and Build versus Compositions

- The bar carries Build, Compositions and Design system at every width. At 1440 px they are on the bar's one row; at
  820 and 390 px they are the bar's second line. `aria-current="page"` is set on the place and on the view.
- Build's toolbar (Create, Surfaces, Preview, Flows) and Design system's (Catalog, Governance, Checks) sit in the
  page, where the Compositions toolbar sits. There is no second global row and no menu of places. This matches the
  roadmap's decision.
- The toolbar's container has no role or accessible name. A `navigation` landmark with a name ("Build views") would
  let a screen-reader user tell it from the bar.
- **The distinction is visible but not explained.** Build says "describe a screen… before you keep anything".
  Compositions says "Reusable screens… An agent fills each with data". Both make screens. Nothing says that Build is
  where you explore and Compositions is where a screen becomes a reusable, checked, approved design. This is K4.

### 6.7 Cohesion, typography, accessibility and responsive behaviour

- **Cohesion.** Projects, Build's first visit, the gallery and the dialogs are one voice. The seams are where V4's
  surfaces meet older ones: Build's results, Surfaces, Preview, Flows and the Design system pages.
- **Typography.** Minimum text is 12 px, with one 11 px line ("Check details") inside a Build result. Headings are
  ordered, with one `h1` per page.
- **Accessibility.** 48 axe scans clean. Dialogs trap and return focus. Menus follow the menu-button pattern. The two
  defects found are the lost focus after Build (K5) and the phone target sizes in Build (6.2).
- **Responsive.** No sideways overflow at 1440, 820 or 390 px in either appearance.
- **Light and dark** are equally complete. Light suits the gallery particularly well.

## 7. C5: the catalog decision

### 7.1 Is the boundary right?

**Yes, with two corrections to the contract before anything is built.**

The three questions in `C5.md` (how a control is drawn, whether a person can operate it, whether its value is
collected) are the right ones to keep apart, and the division of knowledge is right: the registry knows how to draw,
the composition knows what is collected, and only the workspace can join them. Refusing `disabled` and `inert` for a
shown control is also right.

**Correction 1: rule 2 is about inputs, not controls.** As written, "a control is operable only if what is entered
into it can be collected". Read literally, that freezes every control that holds no value at all. There are four
categories, and the contract names only two of them:

| Category | Examples | Operable? | Why |
|---|---|---|---|
| Collected input | Text field bound to a declared input | Yes | Its value is carried by an action |
| **Uncollected input** | Select, Checkbox, Switch, Radio group, Long text field, today | **No: shown** | Rule 2. This is C5b |
| **Locally meaningful interaction** | Tabs, accordion, dialog open and close, menus, tooltips, scrolling, focus on a selectable card | **Yes** | It changes what is in view, not a value. There is nothing to collect, so nothing is implied |
| Thumbnail | Every gallery card's picture | No: inert as a whole | A picture. Already built, at the container |

The third row needs to be written into the contract now. Otherwise C5b, applied honestly, would stop Tabs switching
panels the day Tabs is drawn natively. The fourth should stay a separate mechanism: a thumbnail is `inert` and hidden
from assistive technology because its card carries the name; a shown control must be neither.

**Correction 2: say where the mode comes from outside Compositions.** `C5.md` sets the mode "from the composition's
bindings". The same renders also draw Build's results, Preview, Flows, the Playground and surfaces an agent sends,
where there is no composition. Rule 8 says a shown control is "drawn the same way" there, but not how the workspace
knows. Today the answer can be simple, and I recommend stating it:

- A control of an uncollectable kind (boolean, choice, long text) is **shown**,
- **unless its value is bound in the protocol**, in which case it stays operable.

The second clause is the existing behaviour to protect. `SelectRender` already distinguishes the two: when a setter
reaches it, it writes through the data binding; when none does, it keeps a private local value
(`packages/shadcn-renderers/src/components/SelectRender.tsx`, lines 15 to 34). `buildCatalog` already decides, per
instance, whether a setter survives, by whether the raw property is a data binding
(`packages/a2ui-ingest/src/buildCatalog.tsx`, `onlyBoundSetters`). So the fact C5b needs already exists per instance,
in the shared layer, outside the emitted messages. The private local value is exactly the "operable but not
collected" case. C5b should replace that branch with the shown presentation and leave the bound branch alone.

When C5c is designed, the composition's declared inputs become a second reason to be operable. Nothing in C5a or C5b
needs to anticipate more than that.

One existing case to name, not change: a text field that is not bound to a declared input is operable and not
collected. It conforms by kind. Leave it as it is in this increment, and decide it with C5c.

### 7.2 Safeguards

**Existing Select behaviour**

1. With no mode given, a control behaves exactly as today. Only the experimental workspace asks for shown.
2. A Select whose value is bound in the protocol stays operable, with a test that fails if it does not.
3. A shown control displays its declared state (`defaultValue`, `defaultChecked`, placeholder) and never a remembered
   local one.
4. You should knowingly accept one visible change: in the experimental workspace a Select that can be opened today in
   a composition, a Build result or a walked journey will stop responding. That is the contract working.

**Accessibility**

5. A shown control keeps its accessible name, role and state, stays in the tab order, and is announced as read-only.
   It is not `disabled`, not `inert`, not hidden and not dimmed.
6. A native `<select>` and a checkbox have no `readonly`. The technique is therefore a design choice with real risk:
   `aria-readonly` is announced unevenly on native selects, and it does not by itself stop the control changing.
   Require tests for what matters, not for a technique: name, role and state are identical in both modes; pointer,
   touch, Space, Enter, arrow keys and typing change nothing; focus is visible.
7. A sighted person who presses a faithful checkbox and sees nothing happen will think it is broken. Say so in the
   workspace's own chrome (the Inspector for the selected control, and one line by the canvas), never in the design
   system's pixels. Pressing it should still select it for editing.
8. axe at 1440 and 390 px is necessary and not sufficient. A screen-reader pass is deferred to the pilot, as it was
   for Spinner and Skeleton. Keep activation experimental until that pass is done.

**Emitted protocol compatibility**

9. The mode never appears in a prop, a catalog entry, a contract or a message. It travels beside them.
10. A parity test for every affected component under A2UI 0.9.1 and 1.0: messages, catalog, contract digest and action
    payloads are byte-identical in either mode.
11. An action payload is unchanged by anything pressed, chosen or typed into a shown control.
12. Every existing approval survives. An approved composition that contains a Select is still approved, with the same
    digest, after the change.

**Privacy**

13. A shown control holds no entered value: not in the page, not in memory, not in storage. A read-only long text
    field cannot be typed into.
14. Thumbnails keep their own rules: inert as a whole, private inputs empty, drawn on demand, never stored or sent.

**Default-build isolation**

15. New renders live in a separate entry point that only the experimental workspace imports, as `native-loading` does,
    with an isolation test like `p2b-isolation.test.ts`.
16. **Two things will touch what the default build ships, and should be decided openly, not discovered.**
    The package stylesheet is compiled from `./components`, so new renders there add rules to the stylesheet the
    default artifact serves (Spinner and Skeleton already did this, through a safelist). And giving the existing
    Select a shown mode means changing `SelectRender` or `buildCatalog`, both of which the default build bundles.
    Prefer keeping the default artifact byte-identical: put the new renders and their styles outside the default's
    import graph, and apply the Select's shown presentation in the experimental registry layer
    (`apps/composer/experimental/workspace/registries.ts`). If that proves impractical, the fallback is a default
    artifact that is behaviourally identical with a reviewed, additive-only diff, treated as a production change and
    approved by you as one.
17. Do not create a second registry object for the mode. `registryFor` caches by catalog content and then by
    identifier, and a new registry defines new custom elements.
18. However the mode is carried, prove that it reaches renders mounted inside the canvas's custom elements. I did not
    verify that, and it is the main implementation risk.

**Truth in words**

19. Fix K1 first. The Select's and Long text field's insert entries should say their value is not sent, and `C5.md`
    section 3's table should match the build ([31](screens/31-insert-panel-select-entry-1440.jpg),
    [32](screens/32-canvas-select-operable-1440.jpg)).

### 7.3 Recommendation and sequencing

**Authorize C5a and C5b together, before V5's Build work is judged.** I agree with your inclination, for three
reasons.

- **It is the largest remaining quality gap a newcomer sees.** shadcn/ui is the first card on Projects, and its
  results, journeys and thumbnails are sketches. V5 puts Build's results on a stage; without C5a every V5 screen and
  checkpoint would be judged through placeholders.
- **They cannot honestly be separated.** C5a without C5b would add four more controls that look real, respond, and
  collect nothing. C5b without C5a fixes one control.
- **The work does not collide with V5.** C5 is renderer packages and the registry layer. V5 is the shell and the
  workspace.

Suggested order:

1. **V5.0**: conditions K2 to K5 (small, words and ordering).
2. **C5b on the Select alone**: the mode, the corrected contract, and the full safeguard tests on one existing
   control. This proves the interface and closes today's one rule-2 non-conformance.
3. **C5a**: Separator and Label first (not inputs, no mode needed), then Checkbox, Switch, Long text field and Radio
   group, each born in the shown mode, so no native control is ever operable and uncollected.
4. **V5's Build and stage work**, then its checkpoint.

Steps 2 and 3 are one pull request with its own checkpoint. V5's layout work that does not depend on how controls are
drawn can proceed beside it.

**C5c** (collecting booleans, choices and long text) remains its own design and decision. Nothing above presumes it.

## 8. Blockers, conditions, refinements, and V5 and V6

### 8.1 Merge blockers

None.

### 8.2 Conditions

| # | Condition | What "done" looks like |
|---|---|---|
| K1 | `C5.md` matches the build | The Select entry reads "… Which one is chosen is not sent." and Long text field's says its text is not sent, with a test; or `C5.md` sections 3, 4 and its last line are corrected to say the wording is not yet changed |
| K2 | Projects says what Composer is, and why | One sentence above "Projects" in plain words (the Sample guide's sentence is a good start), one line of benefit, and one real picture: the Sample's thumbnails, or the Sample card first with a thumbnail. Catalog counts move out of the lead; "native React visuals" is made true or removed |
| K3 | Build leads with what works when no model is connected | Starters are visible on the first screen at 1440, 820 and 390 px (beside or directly under the composer), and the notice says what a person can do here, not only what is off |
| K4 | A bridge from Build to Compositions | One sentence saying how they relate, and a link, in at least two of: a Build result, the walkthrough's last step, the Compositions empty state. A true "make this a composition" action is V5's |
| K5 | Results arrive in view | A new result scrolls into view and takes focus (or the status does), including when chosen from Starting points; pressing Build never leaves focus on the body |

### 8.3 Bounded refinements (not conditions)

- Reduce Explore to the Sample plus, at most, one example; drop the uppercase banner and the duplicate notice in the
  read-only example.
- Give project cards a truthful thumbnail of their most recent screen or composition.
- Reorder the starters so the first is constructive, and replace taxonomy subtitles with plain ones.
- After a journey's steps are accepted, offer "Walk this journey"; list journey results in journey order.
- Raise Build's phone targets to 44 px.
- Draw "Asks for a private value" as a caution, not in the approved green.
- Dismiss the "Opened …" notice after first view, and align it to the page grid.
- Name Build's and Design system's toolbars as navigation landmarks.
- Hide "From a block" in a project that has no blocks, or say on the tab how blocks come to exist.
- Make `C5.md` rule 6 and `V4.md` say the same thing about unchecked drafts.

### 8.4 V5 and V6

- **V5.** Put Build's result on the stage, in the Compositions layout, and retire the result area's older language
  (the orange replay box, identifiers, timings, uppercase actions). Make Surfaces the list, Preview the stage and
  Flow a mode, as decided. Add the real "make this a composition" action, which is the structural answer to K4.
  Persist Build's results, or say plainly that they are not kept.
- **V6.** Design system as one destination with three tabs, the Sample and Agents on the same grid, and the
  five-width design pass. Include the local build's Publish panel, as `V4.0.md` already notes.
- **Pilot.** Hold the first-impression questions in section 4 as the pilot's opening script. They are the test V4 was
  built to pass, and two of the five are still open.

## 9. The four V4.0 conditions

All four are met in the build. I verified each directly and did not repeat the earlier review.

| # | Condition | Verified |
|---|---|---|
| C1 | Version actions are in the version menu | With the Inspector closed, a draft's menu has "Discard draft v2…" ([28](screens/28-v40-draft-version-menu-1440.jpg)). It opens a modal "Discard draft v2?" with focus on "Keep the draft"; Escape returns focus to the version button ([29](screens/29-v40-discard-dialog-1440.jpg)). An approved version with a newer draft offers "Open draft v2", which returns focus to the version button |
| C2 | One short draft status | "Draft · not checked", "Draft · checks pass", "Draft · 1 example fails". "Approved on this device for A2UI 0.9.1" is kept. At 1024 px with the Inspector open the status is one line and the toolbar is 44 px ([30](screens/30-v40-draft-1024-inspector-open.jpg)); one line at 390 px |
| C3 | The toolbar owns Approve | No authoring foot in the Inspector. Run checks and Approve are the toolbar's primary. More holds "Run checks again" |
| C4 | The roadmap record | `ROADMAP.md` records the three-place decision and defers human evaluation to the pilot. `v1-v3/REVIEW.md` section 5 is struck through and points to it |

## 10. Limits of this review

- One reviewer, one browser engine (Chromium), no assistive technology beyond axe and manual keyboard checks.
- The first-impression assessment is a reviewer's reading, not evidence from designers. The pilot is where it is tested.
- The C5 assessment is from reading the renderer, registry and catalog-building code. Nothing was prototyped.
- My journey fixture was created twice by my own scripts, so Flows opened the older of two same-named journeys. That
  is my artefact, not a product defect, and no finding rests on it.
- No implementation code was changed. Nothing was merged, deployed or activated, and no further milestone was begun.
