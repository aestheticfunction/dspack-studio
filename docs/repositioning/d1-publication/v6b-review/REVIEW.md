# V6b and the complete creative path: independent acceptance review

| | |
|---|---|
| Pull request | #180, `claude/vibrant-shannon-v2fuf0` (draft) |
| Head reviewed | `46318631308f6d7c26443c7021bd701e62d25ba5` |
| Base | `82a0f394dd885d973cabb143c1a1051b7becd1f9` (`main` with V6a, #179) |
| CI | run 48334898225 on the exact head: success |
| Read | `V6.0.md`, `ACCEPTANCE.md`, `V6a.md`, `V6b.md` (all of it, including departures, changed tests and evidence) |
| Date | 2026-12-09 |

## 1. Verdict

**ACCEPT WITH CONDITIONS** for `4631863`.

There is **one merge blocker**, a single bounded change in how Try again settles (section 4). Everything else is
either a bounded correction that can follow the merge, or a refinement.

- **Blocker.** Try again on a draft made by *Ask for a change* sends only the change's words as a new request, and
  when the result passes it discards the changed draft. In the same function, Try again also discards a draft that
  had already passed whenever the new one passes. Both lose work without asking.
- **Criterion 25** stays partly met until the phone toolbar is corrected (section 5). It does not block the merge:
  V5 measured the same 251 px, and the experimental workspace is not activated.
- **Provenance** should be made structural before Pilot A, not before integration (section 6).

What this review did not do: it is Chromium on Linux only, with no screen reader and no real device. Every model
answer came from my own stub; no paid call was made. I did not repeat the repository suites: CI ran them on the
exact head, and I ran two specs locally (section 9).

## 2. The product question

*Can a designer unfamiliar with Composer now move naturally from an idea or an example into a useful screen, a
journey, and eventually reusable composition authoring?*

**Into a screen and a journey: yes.** This is the first version in which Build reads as one workspace. **Into
reusable composition authoring: not yet.** The path names the destination and then drops the designer at a blank
form.

I built the experimental artifact at the head and walked it before reading `V6b.md` or its screenshots.

**What works as one experience**

- One vocabulary holds throughout: example, draft, screen, journey, composition. Each has one look and one line of
  status under the title ("Example · from shadcn/ui", "Draft · not kept", "Kept · used in 1 journey").
- The artboard is the subject at every width. The stage shows the screen, and the Inspector says what it is.
- An example leads to both next steps from the same band: *Use in a journey…* and *Make it my screen…*.
- A draft has one decision in one place: the bar under the artboard.
- A journey's outline is edited before anything is made. Each step says honestly what it holds: a suggested
  example, a chosen screen, or that it waits and why.
- Nothing I tried produced an unkeepable result or a dead end without a model.
- The request survives everything I did to it: cancel, Escape, a failed provider, a refused draft.

**Where it still reads as separate features**

1. **The last hop.** *Start a composition from this screen…* opens Compositions' New composition on **Start blank**,
   with an empty name and purpose. Nothing of the screen arrives, for a kept draft and for a copy of an example
   alike (`p17-reuse-handoff.txt`, `screens/p16-compositions-new.jpg`). This is V4.1's bridge behaving as specified
   ("with this screen's block where one exists"), and conversion is deferred. But the button's words promise the
   screen. Until conversion exists, the button should say what it does (section 10, B6).
2. **With a model connected, the first view still leads with examples.** "Describe a screen…" and "Outline a
   journey" are below the fold at 1440 × 900 and far down at 390. The green New… carries it, but on a phone New… is
   inside the list sheet.
3. **Changing a draft makes a second draft with the same name.** After *Ask for a change* the list shows
   "Expense report for approval" twice, with nothing telling the two apart.
4. **The deterministic outliner is the weakest link without a model.** "Sign up, verify email, choose a plan"
   became "Sign up, verify email, choose a" and an invented "Review the outcome of: Sign up,". A journey outlined
   without a name is called "Untitled flow", the only place the old word survives.
5. **Draft names from terse requests are odd**: "a form for this" is named "This"; a journey step's draft is
   "Teammate by email with a role" although its step is titled "Invite the teammate".

None of these five is a merge condition.

## 3. Closure of V6b's criteria

| | Criterion | Status | Basis |
|---|---|---|---|
| 1 | A result is a draft artboard; an example is never a draft | **Met** | Draft outline, pill, request caption and outcome on the stage; none of the legacy headings. With no model a matched example shows in the Example state. One wording slip: choosing "Example replay" while a hosted model is connected says "No model is connected" |
| 2 | One Keep / Discard | **Met** | The bar is the only Keep. List rows have neither. Keep uses the Inspector's name and journey. Discard does not ask |
| 3 | A refused draft | **Met as written** | No Keep. The Inspector leads with the rule's name and rationale; gate and code only under Technical details. No gate is bypassed. The owner's preference for a concise explanation first is a change to the criterion's own order (section 8) |
| 4 | New… | **Met** | Modal, two kinds, request box focused, draft made and dialog closed, Escape and Cancel return focus to New… |
| 5 | No model, no dead ends | **Met**, with the storage decision returned to the owner as the criterion allows | Section 7 for matching, section 6 for the source |
| 6 | Named from the request; no stale count | **Met** | No "(demo replay)" or identifier as a name; no count line |
| 7 | Used in and Reuse; no conversion control | **Met** | Links open the journey on its step. No element says "convert". See section 2, item 1, for the hand-off's words |
| 20 | Onboarding copy leaves | **Met** | Gone after the first kept screen; under ? afterwards |
| 24 | R4 and R7 | **Met** | By the PR's own tests, which pass in CI and in my local run. I did not probe these two separately |
| 25 | Phone | **Partly met** | Section 5. The Keep bar clause holds for a draft taller than the window. The 160 px clause does not (251 px measured). One measured claim is wrong: the toast does overlap the bar when the draft is short |
| 26 | Light and dark | **Met** | axe (WCAG 2 A and AA, 2.1 AA, 2.2 AA) found nothing on six or seven states each at 1440 and 390 in Neutral light and at 1024 and 820 in dark, apart from one V5 finding (section 8) |
| 29 | Requests survive | **Met, except Try again on a changed draft** | Section 4 |

## 4. The merge blocker: what Try again replaces

All of this is in one function, the settle step of `tryAgain` in
`apps/composer/experimental/shell/journeys/workspace.tsx`. Evidence: `p10-draft-semantics.txt`, sections a to d.

### 4.1 Try again on a changed draft asks for something else

Steps: draft a screen, *Ask for a change* ("add a field for the cost centre"), then press Try again on the changed
draft.

- The model is sent the change's words alone, as a new request: the plan call's user content is
  `add a field for the cost centre`. The call is not a refinement of the earlier draft.
- When the result passes, it **takes the changed draft's place and the changed draft is discarded**. The caption
  changes from "You asked to change it: …" to "You asked for “add a field for the cost centre”".
- The same happens from a failed change's *Not drafted* state: Try again makes a screen from the change's words.

A designer who refined a draft and pressed Try again loses the refined draft and gets a screen for a request they
never made. `tryAgain` calls `runBuild({ goal: turn.prompt, … })` without `refine`, whatever kind of draft it is on.

### 4.2 "Better" means "passed"

`better` is true when the new draft passed, or when the old one had not passed and the new one could be drawn.

- **Passed, then passed:** the earlier passing draft is discarded and replaced, silently. There is no undo and no
  second row. Passing the checks says the new draft is allowed. It does not say the designer prefers it.
- **Passed, then refused:** the earlier draft stays, correctly. The note says "the new draft did not pass the checks
  **either**", although the earlier one passed.

V6.0 section 3.2 specifies the replacement, so this is the specification's gap as much as the implementation's.

### 4.3 The bounded correction

1. **Try again repeats what made the draft.** On a changed draft it repeats the change against the draft it was
   made from. On a first draft it repeats the request, as now.
2. **Try again never removes a draft that passed.** When both passed, the new draft joins the list beside the old
   one and is selected; the designer discards the one they do not want. Replacement stays for the case it suits: the
   earlier draft was refused or not drafted.
3. **Drop "better" from the words**, and "either" where the earlier draft passed.
4. Tests, failing first: (a) Try again on a changed draft sends a refinement and leaves the changed draft in the
   list until the new one arrives; (b) passed then passed leaves two rows; (c) the passed-then-refused note.

Criterion 29 then reads as true without exception.

## 5. Phone layout: criterion 25 and option B

### 5.1 What I measured

Journey on the stage, Edit, Storyboard or Screen (`p19-mobile-chrome.txt`):

| Window | Application bar | Toolbar | Step line | Artboard starts | Artboard visible |
|---|---|---|---|---|---|
| 390 × 844 | 0–96 | 96–209 (two rows) | 223–241 | **251** | 593 px (70%) |
| 360 × 740 | 0–96 | 96–209 | 223–241 | 251 | 489 px (66%) |
| 320 × 568 | 0–96 | 96–209 | 223–241 | 251 | 317 px (56%) |
| 640 × 512 | 0–96 | 96–213 (two rows) | 227–245 | 255 | 257 px (50%) |
| 844 × 390 | 0–57 | 57–174 (two rows) | 188–206 | 216 | 174 px (45%) |
| 820 × 1180 | 0–57 | 57–174 (two rows) | 188–206 | 216 | 647 px (55%) |

- V6b's 251 px is right.
- Every toolbar control is at least 44 × 44 at every width.
- **Walk through is worse than Edit:** the artboard starts at **363 px** at 390 × 844, because a "Nothing is sent"
  row and a 110 px introduction sit above it on every walk (`screens/p19-390x844-storyboard-walk.jpg`).
- The toolbar takes two rows at 640, 820 and 844 px wide, where one row has room to spare.
- The 160 px target came from a prototype that had no Edit / Walk through switch (`V6b.md` section 11).

### 5.2 Can option B reach 160 px?

**In height, yes. In width, only if one control leaves the row.**

- Height: 160 − 96 leaves 64 px. One row of 44 px targets with 4 px above and below is 52 px, ending at 148. With
  the step line inside that row, the artboard can start at about 156 to 160 px.
- Width at 390 px (358 usable): list toggle 44, one control for the three stops 44, the mode switch, Inspector
  toggle 44, and four 8 px gaps.

| Mode switch | Left for the name and the step line |
|---|---|
| "Edit" and "Walk through" in full (146 px) | 48 px |
| One button, "Walk through" that becomes "Edit" (101 px), as `V6b.md` (b) describes | 93 px |
| Two segments reading "Edit" and "Walk" (97 px) | 97 px |

About 95 px holds roughly 14 characters a line: "Journey with E…" over "3 of 3 · Custo…". That meets the number by
cutting the heading it was meant to present more efficiently. I do not recommend option B in that form.

### 5.3 Recommended correction for Opus

Option B, with the width found by making the name the list's opener. Phone widths only; wider layouts keep V5's
controls and words.

1. **One row, 52 px, in this order:** name block, View, mode switch, Inspector.
2. **Name block (flexible width).** Line one is the journey's name, one line, cut with an ellipsis. Line two is the
   step line ("3 of 3 · Customer order detail"), one line, cut with an ellipsis. Pressing the block opens the list,
   which is where the designer chooses what the stage shows. The separate list toggle is not drawn at this width.
   At 390 px the block is about 149 px, roughly 22 characters; at 360 px about 119 px.
3. **View** is one 44 × 44 button showing the current stop's icon, named "View: Storyboard". It opens a menu of
   Overview, Storyboard and Screen as radio items **with their names**. Today the three stops are icon-only on a
   phone, so naming them is a gain.
4. **Mode switch** keeps two segments and `aria-pressed`. The visible words are "Edit" and "Walk"; the accessible
   names stay "Edit" and "Walk through". A single button that changes its word hides which mode is current.
5. **Inspector** toggle is unchanged, 44 × 44.
6. **Walk through:** show the introduction once per journey, then keep it behind the "Nothing is sent" chip.
   Target: the artboard starts at or under 220 px while walking.
7. **Apply one row wherever the toolbar would otherwise wrap**, not only under 480 px: decide by the toolbar's own
   width. That brings 844 × 390 to about 120 px and 640 × 512 to about 160 px.

**What must not change**

- Every target stays at least 44 × 44. Do not shrink a control to fit.
- The name stays the page's `h1`. The step line stays a heading that takes focus, because keyboard progression
  moves focus to it. So the press target is a button whose hit area covers the block, not a button wrapped around
  both headings.
- The list toggle keeps its test id, `aria-expanded` and `aria-controls` on the new target.
- Escape closes the View menu and returns focus to its button; arrow keys move within it.
- Tab order follows the visual order.

**Acceptance, as tests**

- 390 × 844 and 360 × 740, Edit, Storyboard and Screen, with a 38-character journey name: artboard top ≤ 160 px; no
  sideways scroll; every toolbar control ≥ 44 × 44; the step line shows its count and at least 12 characters of the
  step's title.
- 320 × 568: the row may wrap to two. No sideways scroll, targets ≥ 44, and the figure is stated, not hidden.
- 844 × 390 and 640 × 512: one row.
- Walk through at 390 × 844: artboard top ≤ 220 px after the first walk.

**If the owner would rather not move the list toggle:** keep all five controls and put a slim step line under the
row. That is `V6b.md` option (a) at about 172 px, with the step heading readable in full. Restate the clause at
≤ 176 px. The difference between the two is 12 to 16 px.

### 5.4 The Keep bar

Measured with a tall form and with a short one (`p20-keep-bar-shadcn.txt`, `p20-keep-bar-astryx.txt`):

| Window | Bar | In view without scrolling | Artboard visible above it |
|---|---|---|---|
| 390 × 844 | stuck to the bottom, 110 px | Yes | 517 px (61%) |
| 360 × 740 | stuck, 110 px | Yes | 413 px (56%) |
| 1024 × 768 and 1440 × 900 | stuck, 60 px | Yes | 73% and 77% |
| 640 × 512 | under the artboard | No | 313 px (61%) |
| 844 × 390 | under the artboard | No | 230 px (59%) |
| 320 × 568 | under the artboard, 162 px | No | 329 px (58%) |

- **The short-window fix is real.** `ec1544b` is six lines of CSS (the bar is not stuck when the window is at most
  600 px tall), one new test and its failing-first output. No existing test was changed. At 640 × 512 axe finds
  nothing on the shadcn/ui form or on the Astryx sign-up form, and no focused control is under the bar.
- **Its cost:** on a short window Keep is out of view until the artboard is scrolled past, and Keep exists nowhere
  else. At 320 × 568, a real phone size, that is 1,066 px down. A one-line bar (buttons only, about 56 px) would
  keep it in view on short windows. Refinement, not a condition.
- **The artboard's last content is clear of the bar** at every size once scrolled.
- **Two toast faults**, both from one cause: the toast is always lifted by the bar's height, whether or not the bar
  is stuck to the window's bottom.
  - Short draft at 390 × 844: the bar follows the artboard and sits mid-window, and the toast lands on its buttons
    (`screens/p20-astryx-dark-390x844-short-draft.jpg`). `V6b.md` says the toast "never overlaps" the bar.
  - Short window: the toast floats 77 px up (178 px at 320 × 568), over the form's fields
    (`screens/p20-shadcn-dark-640x512-draft.jpg`).
  - Correction: apply the lift only while the bar is stuck to the window's bottom (section 10, B4).
- On a phone, a toast shown while a tall draft is on stage covers the artboard's last buttons for its six seconds.
  Transient, and the same on kept screens.

## 6. Structured provenance

### 6.1 What V6b does now

Confirmed in the stored record (`p21-provenance.txt`):

```json
{ "id": "ex.chat-1", "intent": "structured-input", "name": "Team expenses",
  "prompt": "a form to submit an expense report for approval",
  "description": "Saved from a demo replay of ex.expense-report-form. It was not generated from a request." }
```

`V6b.md` section 5 is candid about this, and its four caveats are all true. What I add to them:

| | Finding | Evidence |
|---|---|---|
| a | **Each unchanged copy is sent to the model again.** One, two, three identical few-shot pairs (same request, same surface) with zero, one, two copies: 3,405, 6,753 and 10,101 characters of context for the same request | `p22-model-context.txt` |
| b | The record holds the example's id only: **no name and no design-system version**. The Inspector shows the source only while that id still resolves, so if the example is renamed or removed in a later design-system version the line disappears without a word | `inspector.tsx`, `replayRootOf` |
| c | The shared specification defines `description` as "What the example shows and why it is correct." The replay sentence is neither | dspack-spec 0.4.4 schema |
| d | A second copy of the same example is allowed and is offered **the example's own name**, so "Expense report submission" can be both an example and one of my screens | `p21-provenance.txt` |
| e | The core's replay integrity report (`findProbableReplays`) will count every copy as a labelled replay. Nothing in the interface shows that report today | `build.ts` |

### 6.2 The field: use an extension property, not `source`

**A plain `source` field would make every project's contract invalid.** The shared example schema
(`@aestheticfunction/dspack-spec` 0.4.4, `$defs/exampleEntry`, in both the 0.3 and 0.4 schemas) has
`additionalProperties: false` and the properties `id`, `intent`, `name`, `description`, `prompt`, `surface`. Adding
`source` needs a specification release: the shared-schema change the owner has not approved.

**The same schema already permits what is needed.** It has `patternProperties: { "^x-": {} }`, and the
specification says any object may carry `x-` properties and that consumers must ignore the ones they do not
recognize. Composer already keeps provenance this way: the bootstrap ledger is `metadata["x-bootstrap"]`, and the
agent refuses a save that drops it.

Recommended shape, on the example entry:

```json
"x-source": {
  "kind": "example-copy",
  "example": { "id": "ex.expense-report-form", "name": "Expense report submission" },
  "system": { "name": "shadcn/ui", "version": "3.2.0" }
}
```

| Concern | Assessment |
|---|---|
| Source identity and design-system version | `example.id` and `example.name`; `system.name` and `system.version` from the contract's own `name` and `version`. With the name and version recorded, the Inspector can still say where a screen came from after the example is gone |
| Copy or kept replay | `kind`: `example-copy` for Make it my screen, `example-replay` for a kept replay. Today both are the same sentence |
| Distinct from the description | The description is no longer written or read for provenance. It is the designer's again, and an edit in the older surface editor cannot lose the source |
| Distinct from approval standing | It is a property of a worked example in the contract. Approval belongs to compositions and their versions. Nothing about approval reads it, and it must stay that way |
| Reload | Stored with the entry in the browser's contract, as now |
| Export and import | Valid under dspack 0.3 and 0.4 with no schema change, so the existing export and import validation pass it. Add one round-trip test |
| Agent writes | **The one writer that must change.** `exampleEntry` in `apps/agent/src/project.ts` builds the entry from a fixed list of fields and would drop it. It should carry a well-formed `x-source` through and refuse a malformed one. The duplicate-delivery check compares canonical entries, so the field must be on both sides of that comparison |
| Existing stored records | Read `x-source` first; fall back to `replayRootOf(description)` for records made before. No migration is required. One may rewrite old copies opportunistically when they are next saved |
| Older versions | An older Composer ignores the field, as the specification requires. It shows the copy as an ordinary kept screen with no source line, and existing entries pass through a save untouched |
| Default artifact | The reader and writer for copies live in the experimental workspace. The shared edits are small: the helper in `composer-core`, and the agent's writer. Expect the default application chunk to change by the helper's size; the marker check stays as it is |
| Duplicate context | When Composer assembles a request's examples, skip an entry whose `x-source` names an example and whose surface is still equal to that example's. A changed copy is new material and is sent |
| Replay lookups | `scriptedReplaySource` and `alreadyKept` should match on `kind: example-replay` only, so a deliberate copy is not treated as "already kept" |
| Conversion (later) | A composition converted from a screen can carry the screen's `x-source` into its own provenance, so ancestry reads example → screen → composition |
| Pilot A save and restore | Restore must return the field unchanged. If Pilot A's saved form is the exported contract, this is the export row above; if it is a separate record, that record needs the same pass-through |

Keep it bounded: one extension property with a fixed, validated shape, written by two writers and read by four
readers. No change to the shared specification, and no general pass-through of arbitrary `x-` properties.

### 6.3 When

**A bounded correction after V6b merges and before Pilot A.** Not before integration.

- Nothing is lost by merging as it is: the source survives reload and export today, and the sentence is
  machine-readable, so old records stay readable.
- The experimental workspace is not activated, so few such records exist.
- The correction touches the agent's writer and `composer-core`, outside V6b's diff. It deserves its own review
  rather than a late addition to this one.
- It should land before Pilot A, because save and restore is where a description-borne source is most likely to be
  edited or dropped, and before conversion work reads ancestry.

## 7. Functional and architectural acceptance

| Asked | Finding |
|---|---|
| One primary Keep / Discard | **Yes.** One bar, named as a group ("This draft"), in the order Try again, Discard, Keep screen. Nothing else keeps a draft |
| Work preserved when Try again or a change fails | **Yes for failures.** A failed retry leaves the draft and says so in an alert. A failed change adds a *Not drafted* row and leaves the original. **No when the retry succeeds** (section 4) |
| Requests survive cancellation and failure | **Yes.** Escape and Cancel keep the words, per kind, for the session. After a provider failure the request is on the frame and Try again makes the draft |
| Duplicate names and existing screens | **Partly.** Make it my screen makes the name unique among screens. **Keep does not:** two drafts can be kept as "Expenses" with no warning. A blank name is kept as the raw request ("an expense claim"), not as the proposed name |
| No silent loss of drafts during navigation | **Yes.** Compositions, Design system and the older pages keep drafts. Projects asks once ("1 draft isn't kept…"). A reload raises the browser's own warning |
| Attribution of progress, failure and success | **Yes.** "Drafting step 1 of “…”" as a status; a failed step raises an alert that names it and says the rest wait; Keep's toast names the screen and the step it filled. Step drafts are made one at a time, about 7.5 s apart, and the notice keeps naming the finished step during the gap |
| No-model matching | **Meaningful and conservative.** Of 28 requests, 11 opened an example and each was a defensible match; 17 opened none, including every unrelated one and every tie. It never substituted. It is stricter than a designer would be: "invite people", "review an order" and "email preferences" find nothing, and "an order" opens the loading-state table, not the order detail. Naming near misses in the "none is close" message would help (`p18-no-model-matching.txt`) |
| Refused and unavailable states | **Yes.** No Keep on a refused draft. The three examples that cannot be drawn are named as not offered and cannot be opened. The stub's refusals went through the product's own checks |
| Model drafts, replays and copies kept apart | **Yes in the interface.** A model draft says "Made by …"; a copy says "From the shadcn/ui example “…”"; an example says "Example · from shadcn/ui". In storage a copy and a kept replay are the same sentence (section 6) |
| Both A2UI versions | **Identical.** Five drafts at 0.9.1 and 1.0: same outcome, same named controls, same dialog behaviour (`p25-both-a2ui-versions.txt`). CI runs the suites at both |

**Busy states say nothing.** While one draft is being made, Try again on another draft looks enabled and does
nothing; New…'s "Draft it" is disabled with no words saying why. There is no Stop.

**Model labels.** "Made by" shows the provider's fixed label, not the model that answered. In tests my stub sits
behind the hosted provider, so the page says "Claude Haiku (hosted)" although nothing was called. That is true only
of tests. In real use the label names the configured hosted provider, and the model the gateway reports is recorded
in the receipt under Technical details. If the gateway ever serves a different model, "Made by" would not say so:
it should read from the reply once that can happen. Not a condition.

**Focus is taken when Try again settles** (`p12-deferred-focus.txt`). When the new draft arrives, focus moves to its
article even if the person is typing in the Inspector's name field, has focus on New…, or is in a field of the
draft. In the first case the name was cut at "Expense cla" and the rest of the typing went nowhere. This is new in V6b and belongs with the deferred-focus correction at the V6 close
(section 11). A draft that arrives from New… does not do this: it is selected when it is requested.

## 8. Visual and accessibility

Desktop, tablet and phone, dark and Neutral light (`p23-visual-pass.txt`, `p23-visual-pass-light.txt`, `screens/`).

- **Artboard prominence:** good at every width. The draft's dashed outline and pill are enough to mark it without
  competing with the screen.
- **New… dialog:** a native modal dialog; focus goes to the request box, stays inside, and returns to New… on
  Escape or Cancel. The hierarchy is right at the top (kind, box, button). Under the box, the note, the sentence,
  the settings link and "Options" read as a loose stack of small text.
- **Inspector:** ordered by what the designer needs next: what it is, the request, who made it, purpose, checks,
  how to keep it, how to change it. On a phone it is a sheet with a 44 px Close.
- **Keep bar and toast:** section 5.4.
- **Tall forms:** scroll under the stuck bar with the last content clear of it once scrolled.
- **Onboarding to active work:** clean. The glossary stays in the list while there are drafts but nothing kept,
  which is right.
- **Thumbnails:** inert, hidden from assistive technology, nothing focusable or announced inside
  (`p26-thumbnails.txt`). With New… open over Home, 22 live drawings are mounted on a desktop. Under a 4× slower
  processor at 390 px, typing 37 characters in New… took about 2.1 s while they drew. Worth watching, not failing.

**Refusal explanations (the owner's preference).** As built, a rule refusal reads: the rule's name; eight lines of
rationale in contract language ("aria-label is not among its declared props … a Button emitted without text"); "It
still breaks shadcn/ui's rules … after several tries"; and a count. Three faults:

- Nothing says what to do.
- The count can disagree with what is shown: "2 of shadcn/ui's rules are not met" under one named rule.
- A refusal that is not a rule breach (the design system has no drawing for a component) is worded as one: "It uses
  shadcn/ui's components in a way its rules don't allow."

Recommended order: one sentence on what is wrong in plain words ("A button here has no visible text"); one on what
to do ("Try again, or ask for the button to have a label"); then "Why this rule exists" as a disclosure holding the
rationale. Criterion 3 would need its wording changed to match.

**The two short-window failures** were corrected, not hidden (section 5.4).

**One axe finding, and it is V5's.** With a kept screen taller than the stage, the stage is a scrollable region that
is not keyboard-focusable, at 1024 × 768 and 390 × 844. I reproduced it on the V5 build at `adca753`
(`p24-stage-scroll-region-v5-vs-v6b.txt`). Current Chromium and Firefox make such regions focusable on their own;
Safari does not. Carried to the V6 close.

**Smaller focus losses:** after a Used in link, after "Leave it waiting" on an outline step, and on first opening a
new project, focus falls to the page body.

## 9. Test integrity, isolation and performance

**Changed tests** (`git diff` of every changed spec against the base):

- No test was skipped, marked to fix, or narrowed with `only`. No retry was added. The added timeouts are waits for
  drafts to appear.
- Seventeen existing specs changed. Thirteen keep every title. In the other four, 17 titles were reworded for the new places
  ("Build button" → "New…", "result" → "draft"), and one was retired: "the introduction can be put away and brought
  back", for an introduction V6b removed. Its successor is criterion 20's test.
- I read the migrated tests' diffs for `composer-blocks-a11y`, `composer-layer-order-workspace`,
  `composer-v5-drawing` and the late-model-list test. Each changes how the test reaches its subject and keeps what
  it asserts. The one assertion removed (the order of two sections) describes a layout that no longer exists.
- `composer-v6b.spec.ts` adds 24 tests.

**Local run.** `composer-v6b.spec.ts` and `composer-blocks-a11y.spec.ts` on my build: **47 passed**
(`local-v6b-a11y-specs.txt`).

**Default artifact.** Against the base's default artifact (`isolation-default-artifact.txt`):

- 30 files in each. 23 are byte-identical. Two manifests are identical in content under a new build id.
- The application chunk grows by **269 bytes** (685,262 → 685,531), as `V6b.md` says, for the shared notice
  subject. The runtime chunk and three HTML files differ only in hashes and the build id.
- None of ten V6b markers I chose ("Make it my screen", "Keep screen", `bw-keep`, …) is in the default artifact.
  `noticeSubject` is, as stated.
- `check-default-artifact`: 30 files clean of 98 markers. `check-experimental-deploy`, with and without
  `--local-artifact`: pass; the local artifact carries all four runner markers and the experimental one carries
  none.

**Performance watch.** On this head CI measured strip 1.03 and Overview 1.61, against limits of 1.35 and 2.1.

- The limits and the exact mounted counts (6, 12, 6, 20) are unchanged in the diff.
- Overview's 1.61 is inside the watch range V6.0 section 16 recalibrated to 1.40–1.70. The recalibration is of the
  watch range, not of the gate, and its reasoning holds: V6a draws at most four thumbnails at once, so Overview
  draws in waves, and the three-way experiment there isolates the queue as the cause. No regression to investigate.
- **The element-count gate has gone slack.** It allows 1.25 × the counts recorded for V5 (1,056, 1,357, 1,123,
  1,894). The stage now has 527, 828, 594 and 1,365, so the page could double at twelve steps before the gate
  noticed. Re-record the counts at the V6 close. That tightens the gate.

## 10. Blockers, corrections and refinements

**Merge blocker**

| | | Where |
|---|---|---|
| M1 | Try again repeats what made the draft, and never removes a draft that passed | Section 4.3 |

**Bounded corrections** (each small; none blocks the merge)

| | | When |
|---|---|---|
| B1 | Phone toolbar, option B as section 5.3 specifies | Before V6c builds on the toolbar |
| B2 | Structured provenance as `x-source` (section 6) | Before Pilot A |
| B3 | Refusal explanations: what is wrong, what to do, rationale behind a disclosure; a count that matches; a gap not worded as a breach | Within V6 |
| B4 | Lift the toast only while the Keep bar is stuck to the window's bottom | Within V6 |
| B5 | Keep under a name another screen has: make it unique or say so; a blank name keeps the proposed name | Within V6 |
| B6 | Reuse's button says what it opens when the screen has no block ("Start a new composition…"), and carries the screen's name and purpose into the form | Within V6 |

**Nonblocking refinements**

1. Say why Try again and "Draft it" do nothing while another draft is being made.
2. Tell a changed draft from its original in the list.
3. Say "Example replay is chosen" where the page now says "No model is connected" with a hosted model available.
4. Name near misses when no example is close.
5. "Untitled flow" → "Untitled journey".
6. Name a step's draft after its step's title.
7. A second copy of an example should not be offered the example's own name.
8. With a model connected, bring "Describe a screen…" above the examples on first visit.
9. Return focus after a Used in link, after "Leave it waiting", and on opening a new project.
10. A one-line Keep bar on short windows, so Keep stays in view.
11. Tidy the stack of small text under New…'s request box.

## 11. Carried forward

**Into V6c–V6e**

- The toolbar correction (B1) before more is added to the toolbar.
- The deterministic outliner's splitting and titles (section 2, item 4), wherever no-model creation is next touched.
- New…'s example grid doubles the live drawings when opened over Home: consider pausing Home's while the dialog is
  open.
- "Made by" should read from the reply when more than one hosted model can answer.
- The seven refinements carried from the V5 final review stand unless V6b closed them. It closed one that I can
  confirm: Next on a walk's last step is now "Finish the journey" (R7). I did not re-check the other six here.

**Into the V6 close**

- **Deferred focus.** The existing correction, plus V6b's new case: a settled Try again must not take focus from a
  field the person is in. Rapid focus changes are ordinary behaviour; the rule is that an arrival never moves focus
  out of an editable control, and announces itself instead.
- The stage as an unfocusable scroll region with a tall kept screen (V5's).
- Re-record the budget test's element counts.
- Criterion 3's wording, if B3 is adopted; criterion 25's figure, if section 5.3's fallback is taken.
- Watch the two budget ratios on the remaining merges, as V6.0 section 16 already does.

## 12. Method and evidence

- **Builds.** The default, experimental and local-only artifacts at `4631863`, and the default artifact at
  `82a0f39`, built in this container (`evidence/scripts/build-all.sh.txt`). Served statically on local ports.
- **Model.** `/api/models` and `/api/propose` answered by my own stub in every probe (`lib.cjs.txt`): a plan, an
  outline or a surface taken from the design system's own examples, or a provider failure. Nothing left the machine.
- **Browser.** The container's Chromium. Not the repository's pinned build.
- **Order.** First-impression walks (`f01`–`f04`) before `V6b.md` and its screenshots; probes `p10`–`p26` after.
- **Principles used.** From the pinned material: form a first impression before reading the author's account;
  measure rather than estimate; prefer the smallest correction that removes the cause; say what was not checked.

| Path | Holds |
|---|---|
| `evidence/scripts/` | Every probe as run, with `.txt` appended so nothing here is picked up as code |
| `evidence/out/` | Each probe's output; the CI extract; the local spec run |
| `screens/` | 48 of my captures. File names begin with the probe that took them |
| `evidence/SHA256SUMS` | Hashes of everything above |

**Corrections to my own probes, kept in the outputs**

- `p10` section j and `p11` first run: my script pressed a disabled button and waited too briefly; both were redone
  (`p11-arrival-leaving-requests.txt`).
- `p10` section b prints "any undo/restore control: 1". That is my pattern matching an unrelated button. There is
  no undo for a replaced draft; I checked the source.
- `p15` and `p16` each stop at a late step on a locator of mine, after the findings they are cited for.
- `p20`'s Astryx run was meant to be in the light appearance and was not: the option I passed does not select it.
  The captures are dark and are named so. The light captures are `p23`'s, taken by choosing Neutral light in
  Settings.
- `p23`'s first run (in `p23-visual-pass.txt`) has the same fault for its "light" rows; only its dark rows are
  cited. `p23-visual-pass-light.txt` is the light run.
