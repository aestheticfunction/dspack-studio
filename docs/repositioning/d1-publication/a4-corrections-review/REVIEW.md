# A4 corrections: targeted independent acceptance

**Verdict: TARGETED REVISIONS REQUIRED.** One should-fix finding, a few lines in one function. Nothing is blocking, and
no architectural or governance decision is needed.

| | |
|---|---|
| Repository | `aestheticfunction/dspack-studio` |
| Draft PR | #190 (open, draft, mergeable, `mergeable_state` clean) |
| Revised candidate | `53ac540138005a8c097f0c2e805dbdeeef74b45c` on `claude/confident-babbage-5so4qr` |
| Previously reviewed head | `c9d4073f910fb13a3299f77beac3c3428a368535` (an ancestor of the candidate) |
| Expected main | `3f1bc85a5bfbb8a41fb76ad647c36c780fa6ad18` (the PR's base) |
| Original independent review | `c353ce7` on `claude/epic-bell-carr1b`, in [../a4-review/REVIEW.md](../a4-review/REVIEW.md) |
| Exact-head CI | run `49180658314` (pull_request, attempt 1, success) |
| Emitter, generator | 0.10.0 and 0.7.1, resolved and unchanged |
| Reviewer's stance | Independent and read-only. I did not modify the candidate, merge, deploy, activate anything or begin A5, and incurred no paid inference |

This pass continues the original review. It is not a new architectural review. I accept the architecture, reference
integrity and governance as the first review found them. The scope is the five authorized corrections, S1, S2, O1, O3
and O4, and their blast radius.

## 0. Dispositions

| Finding | Disposition | Basis |
|---|---|---|
| **S1** The repeat refusal for an element with a declared action | **Accepted** | Section 5 |
| **S2** An optional field that a text needs | **Corrected, except one over-claim: SF1** | Section 6. The declaration hint, the note before Apply, the canvas, Checks and the governed path agree with the runtime. The remaining-authoring list can name an example as unable to be drawn when the use is not drawn at all |
| **O1** Repeat-item identity | **Accepted.** Inherited collisions are deferred, as acknowledged | Section 7 |
| **O3** Recovering from a repeat after a reload | **Accepted** | Section 8 |
| **O4** Approval with an unfinished data-field form | **Accepted** | Section 9 |
| O2, O5, O7 | Deferred, as authorized; not reviewed | |
| O6 | Deferred; retained for designer-experience and accessibility validation. Two related observations are added for that pass (N1, I4) | Section 12 |

**Blocking:** none.
**Should-fix:** SF1 (section 6.6).
**Optional:** N1 to N5 (section 12).
**Inherited, not acceptance conditions:** I1 to I6 (section 12).

How evidence is labelled throughout:
- **Reproduced**: I ran it, at the candidate.
- **Implementer**: the implementation agent's claim in A4.md section 20.
- **CI**: read from the exact-head job logs.

## 1. Identities

Both checks used the GitHub REST API: one before any review work, one before this verdict. Both are in
`evidence/results/identities-first-check.txt` and `identities-second-check.txt`. Every value matched the authorization
both times:
- PR #190: open, draft, not merged, mergeable, `clean`.
- Head `53ac540`; base and `main` `3f1bc85`.
- Implementation branch `53ac540`; review branch `c353ce7`.
- Run `49180658314`, the only run for that head:
  - `test` (job `151292457632`): success.
  - `protocol-p0` (job `151292458092`): success.
  - `production-hosted-ai-off` (job `151292458875`): skipped. It runs on push to `main` only, and I do not claim it ran.

The five commits since the reviewed head are:
- `9e926da`: the review, preserved.
- `2b0f14d`: failing-first tests.
- `7832875`: the corrections.
- `36ffb25`: browser journeys and screenshots.
- `53ac540`: records.

## 2. The original review is preserved byte for byte (reproduced)

`docs/repositioning/d1-publication/a4-review/` has the same tree hash, `c1a85074fe737c318ade60fd98d0044619e191b2`, at
`c353ce7`, `9e926da` and `53ac540`. It holds 46 files, and `git ls-tree -r` is identical for every file (mode, blob and
path). `sha256sum -c` on its 44-line `evidence/SHA256SUMS` gives 44 OK, both in the candidate checkout and on the
review branch. Evidence: `evidence/results/preserved-review-check.txt`.

## 3. External skills and methods

I used the same revisions as the first review, read there as text: gstack `a3f7389b675ded2cd8de088c7cf67f5f03cdb193`,
pstack (cursor/plugins) `67f6abcbeaa4b549c30f7fd7074424b3f747dcab` and tstack `1b7c50ecfdd85154180fa0282a75a7f635ea451e`.
I fetched nothing new in this pass and ran no external script or additional model.

| Pack | Method, and what it did here |
|---|---|
| gstack | **`review/checklist.md` (gate integrity).** Applied to the three amended assertions, the failing-first stubs, and the claim that guidance adds no gate. |
| | **`review/references/blocker-gate.md`.** SF1 has a path and line, a verbatim quote, a trigger trace and a checked caller, but no gate, data or governance consequence, so it is should-fix, not blocking. |
| | **`edge-case-audit`, `qa/sections/worst-case.md`.** Zero items, zero values, several optional fields, untaken branches. |
| | **`qa-only`.** Observed, expected and evidence, with no fixing of the candidate. |
| | **`design-review`.** 390 and 360 px, keyboard-only declaration, focus. |
| pstack | **`blast-radius`.** What else the five corrections touch: the report, the canvas, Checks, the governed host, the default artifact, the first review's probes. |
| | **`tdd`.** The failing-first run, with each failure sorted as behavioural or absence. |
| | **`principle-prove-it-works`, `principle-test-behavior-not-implementation`.** Every S2 claim is compared with the real expander, `expandInstance`, the governed check and the host, not with the candidate's own helpers. |
| | **`interrogate`, `principle-attack-the-premise`.** "A guard or condition suppresses guidance only where it protects", tested against constructs built to break it. |
| tstack | **`full-stop`.** Read-only; the PR's head, base and checks re-checked before handoff. |
| | **`full-send` (proof section only).** Evidence I observed myself, in a running app. |

## 4. What changed since the reviewed head

Outside `docs/` and `e2e/`, the candidate changed:
- Seven Composer workspace source files: `content-editor.tsx`, `conversion.ts`, `data-fields-panel.tsx`,
  `data-fields.ts`, `element-inspector.tsx`, `library.tsx` and `template-editing.ts`.
- The workspace's `data-fields.test.ts`.
- Two `composer-core` sources, `compositions/conversion.ts` and `compositions/data-fields.ts`, and the core's
  `data-fields.test.ts`.

It also changed one browser spec, A4.md section 20, ROADMAP section 7.20, two rows of CONVERSION.md section 12, and the
evidence folder. No CSS changed.

Reproduced as unchanged against `main` (`evidence/results/locks-and-toolchain.txt`):
- `load.ts`, `schema.ts`, `governance.ts` and `blocks/` (the expander).
- `apps/authority`.
- Both `prepared-gates.lock.json` files.
- Every `package.json` and `pnpm-lock.yaml`.
- `.github/` and `docs/repositioning/protocol-check/`.

`COMPOSITIONS_RUNTIME_VERSION` is `r1a-3`. Every package resolves `dspack-emit` 0.10.0 and `dspack-gen` 0.7.1.

## 5. S1: the repeat refusal (accepted)

**Reproduced, function level** (`evidence/probes/a4-corr-probe-1.test.ts`, S1e). I converted an Astryx screen whose
first row holds a button and whose second holds a confirmation dialog. The conversion declares `book_1` on `book-1` and
`cancel_2` on `cancel-2`. Repeating each element through the editor's dry run and `editDraft` is refused:

| Selected | Refusal |
|---|---|
| `#slot-1`, the row | “this element contains a button (“Book”) with a declared action. Repeating elements with declared actions is not supported here yet” |
| `#book-1`, the button | “this element is a button (“Book”) …” |
| `#slot-2`, the row | “this element contains a confirmation dialog (“Cancel this booking?”) …” |
| `#cancel-2`, the dialog | “this element is a confirmation dialog (“Cancel this booking?”) …” |

None of the old words (“declaration first”, “declare the action again”, “remove that action”) appears. The definition
and the whole store are byte-identical afterwards.

**Reproduced, in the browser** (CQ2, CQ2b and CQ2c, both A2UI versions; shots `cq2-01`, `cq2-02`):
- The same four refusals appear, prefixed “Not repeated:”.
- CQ2c separates what selecting writes from what a refusal writes:
  - Each refusal writes nothing.
  - Over the whole run, only the project's `library` record changed: UI navigation preferences (`composition`,
    `version`, `panel`, `opened`), written by selecting.
  - `drafts`, `approvals` and `conversions` are byte-identical.
  - Undo stays disabled.

**Documentation.** A4.md section 20.3 and ROADMAP section 7.20 no longer claim the unavailable operation exists. The
conversion report's general “select one row and choose “Repeat for each item”” remains, recorded by the implementer as a
limitation. Not elevated, as instructed.

**Observation, optional (N2).** A shadcn-style button whose words are in `text`, not `props.label`, is refused as
“contains a button with a declared action”, with no label (S1f). It is honest and generic. Naming it is a nicety.

## 6. S2: optional fields and expansion truthfulness (corrected, except SF1)

### 6.1 The analysis against the runtime (reproduced)

`optionalValueUses` (core `data-fields.ts:617`) says which text uses of an optional field may meet no value.
`missingValueAt` (`:647`) traces an expander failure path back to element, slot and field. I tested both against the
real expander with seventeen constructs, C1 to C17. Each was built as a definition and loaded, and every example went
through `expandInstance`. For each, the report's per-example claim is compared with what the runtime did. Results are in
`evidence/results/corr-probe-1.txt`.

| Construct | Listed as a use? | Runtime and claim agree? |
|---|---|---|
| C4 `$if {$eq:[field, literal]}` protects the join | No (protected) | Yes: drawn for 0, 3 and absent |
| C6 guard `present` | No | Yes |
| C8 guard `all` (nested) | No | Yes |
| C12 nested `$if` | No | Yes |
| C15 `$if` on an item field inside `$each` | No | Yes |
| C3 `$if` on the field: the `else` branch joins it | The `else` use only | Yes, traced to `template.children.0.else.0.text.$concat.1` |
| C5 `$eq` whose left side has a `default` (proves nothing) | Yes | Yes: absent fails, 0 and 2 draw |
| C7 guard `empty` (proves absence) | Yes, in state “no sub” | Yes, traced with the state named |
| C9 three optional fields in two texts | All three | Yes: the claims shrink as values are supplied, and every trace names the field the expander stopped at |
| C10 an item's optional field in `$each` | Yes | Yes, including an empty list (drawn, no claim) and only the second item lacking a value |
| C11 an item's optional field in `$map` | Yes | Yes, traced to `…props.items.value.value.$concat.1` |
| C16 a guard shadowed by the item name | Yes | Yes |
| C17 a state pinned by the example | Yes | Yes, with the pinned state named |
| C13 `$concat` in a node id | No | No claim, no trace. The canvas keeps the generic words. The editor cannot author this (`assignId` writes literals) |
| C14 `$case` with no default inside `$concat` | No | The runtime error is `$case`'s own, not a missing `$concat` part. No claim; generic words |
| **C1** `$if` on an unrelated field, the use in `then` | Yes (correct: it may be drawn without a value) | **No**: the example whose condition is false draws, yet is named as unable to be drawn |
| **C2** an optional top-level field joined inside `$each` | Yes (correct) | **No**: the example with zero items draws, yet is named as unable to be drawn |

So the analysis of which uses can meet no value agrees with the runtime in every construct. Guards and conditions
suppress guidance only where they protect the expression (C4, C6, C8, C12, C15 against C3, C5, C7, C16). The Sample
gives none: 8 compositions and 26 examples produce no use and no claim (`S2.sample`). The disagreement is confined to
the per-example claim, section 6.6.

### 6.2 The editor workflow, both systems and both versions (reproduced)

I converted a screen, declared “Subtitle” as optional and bound it, through the real editor operations (E.*). This ran
for Astryx and shadcn/ui at A2UI 0.9.1 and 1.0.

**Before Apply** (`optionalNote`):
- Joined with fixed text: “… this text joins it with other text, so it needs a value to be drawn. An example or a use
  that gives none cannot be shown.”
- A lone number, stored as `{"$concat":[{"$prop":"seats"}]}`: “… shows it as a number …”.
- Bare text: “… Where a use gives no value, this shows nothing, and a part that needs its text cannot be drawn then.”
- An existing `$prop` default, kept by the editor: no note.

**Absent value, joined:**
- `expandInstance` fails at `…$concat.1`, and the governed check fails at stage `expand`.
- The canvas names the field and the text: “the text of the text “title””, or for shadcn/ui “the text of a badge”.
- The list names the example “As kept from Build”.

**Value supplied:** “Welcome Ada” draws, the checks pass, and the list line becomes authoring guidance.

**Number:** absent is traced; zero draws “0” and passes.

**Bare and absent:** Astryx draws an empty text. shadcn/ui's badge is refused by its own design rule
(`rule.badge-carries-text`). The note's “a part that needs its text cannot be drawn then” is accurate for that case.

**What stays the same:**
- The stored field keeps no `required` and no `default`.
- The agent description says `"required":false`.
- No words anywhere offer “required” or a fallback control.

### 6.3 In the browser (reproduced)

At both versions (CQ1, CQ1b, CQ1c; shots `cq1-01`, `cq1b-01` to `-04`, `cq1c-01`):

- **The declaration hint.** For text: “It may be left out. Text that shows it alone then shows nothing; text that joins
  it with other text cannot be drawn without it.” For a number: “… Text that shows a number cannot be drawn without its
  value.” For true/false: “It may be left out.” The checkbox's `aria-describedby` points at it.
- **The note before Apply,** and nothing written to the draft before Apply (draft-only comparison).
- **The canvas:** “Not shown: this text needs a value the example does not give”, then the field, the text and “This
  example gives none.” Its “What you can do” lists supply a value or change “What it shows”, and **Edit this example**
  exists. shadcn/ui gives “the text of a card title”.
- **Checks:** “This example gives no value for “Subtitle”, so it cannot be drawn. …”
- **The remaining-authoring list:** under “Checks and approval”, naming the example.
- **Recovery,** both offered actions:
  - **Edit this example** opens the example editor. Filling the value draws “Welcome Ada” and the checks pass.
  - **“What it shows”** is the content editor.

### 6.4 Semantics and gates unchanged (reproduced)

- **Implementation scope.** The expander, `$concat`, the schema, the loader and `governance.ts` are untouched
  (section 4).
- **No gate from guidance.** With a guidance line present, the checks pass and `approveVersion` approves (G2). In the
  browser, Approve is offered beside the line (CQ6).
- **The governed host.** It shows a value when one is given (“Welcome Grace”). It refuses schema-valid data without one
  at stage `expand`, with the expander's own reason (G2).
- **The agent description** still says `"required":false`.
- **Nothing silently required, no default invented** (`spec-not-required-no-default`).

### 6.5 The A5 consideration is preserved

A4.md section 12, item 6, and ROADMAP section 7.20 both state it:
- a field optional in its declaration may still be needed by a template expression;
- validated input is not proof of expansion;
- A5 must keep the governed host's refusal behaviour.

Both say it is a consideration, not an authorization. `PROJECT-AGENTS.md` is unchanged.

### 6.6 SF1 (should-fix): the remaining-authoring list names an example as unable to be drawn when it draws

**Location.** `apps/composer/experimental/workspace/conversion.ts:325`, in `optionalStanding`:

```ts
for (const u of uses) if (u.state === choice.state.id && !u.item && absent(data, u.path)) add(id(u), title);
```

This names every example in which the field's path is absent, whether or not the use is drawn. The line that follows
traces the expander's actual failure correctly, but this shortcut runs whatever the expansion's outcome. The core turns
any non-empty `missingIn` into a “Checks and approval” line (`packages/composer-core/src/compositions/conversion.ts:543-552`).

**Smallest reproduction, with ordinary controls only.** Reproduced at A2UI 0.9.1 and 1.0: CQ6 and CQ6b, function-level
C2e, shot `cq6b-01`.
1. Convert the Astryx “Open slots” screen.
2. Add a List field “Slots” (item “Time”) and an optional text field “Venue”.
3. Repeat the first row card for each slot. Set its text to the slot's time, “ at ”, and Venue.
4. The example is refused, correctly: no Venue.
5. **Edit this example** and remove the one slot. The data is now `{"slots":[]}`.

**Expected.** The repeat draws nothing, so the example draws. The header says “Draft · checks pass” and “Passes the
design rules”, Approve is offered, and the list should not name the example.

**Actual.** Beside that canvas, under “Checks and approval”, the list says: “The example “As kept from Build” gives no
value for “Venue”, so it cannot be drawn. … Supply a value in that example, or change how the text uses this field under
“What it shows”.” This is a specific claim about a specific example, and it is false.

The same occurs, at function level, for a use in an untaken `$if` branch (C1). The editor cannot author `$if`, so that
case is reached only by an inherited or hand-written definition.

**Consequence.**
- The section headed “Checks and approval” contradicts the checks and the canvas.
- It sends the designer to supply data the example does not need, which could also mask the empty state they were
  testing.
- It is exactly the inconsistent second reading of template semantics the authorization asked me to rule out.

There is no runtime, gate, data or governance consequence. Approval is still offered, and the line adds no condition.
Hence should-fix, not blocking.

**Introduced by** the S2 correction (`7832875`). The reviewed head had no such line.

**Smallest correction.** Read the absence only where the example's expansion actually fails:
- Compute `x` first.
- Guard the shortcut with `if (!x.ok && x.stage === "expand")`.
- Add a test for the empty-list example.

I tried exactly this in a scratch worktree, not in the candidate (`evidence/probes/sf1-trial-correction.diff`).
- My probe: 116 PASS / 3 FAIL becomes 119 PASS / 0 FAIL.
- C9's true multi-field claims are kept.
- The workspace `data-fields` and `conversion` tests pass, 83 of 83.
- The whole Composer unit suite passes, 1,455 of 1,455.

Evidence: `evidence/results/sf1-trial-*.txt`.

One narrower residue remains after that change. An example that fails for another field's absence could still name an
undrawn use as well. The exact alternative traces repeatedly: supply a placeholder at each traced path and expand again.
Either is acceptable. The guard alone removes every case I could reach with the editor.

## 7. O1: repeat-item identity (accepted)

Reproduced at function level (O1e and the first review's `G.item-name-collision`) and in the core tests:

- **Different aliases.** Lists “slot” and “slotItems” now get `slotItem` and `slotItemsItem` (before: `slotItem` twice).
- **All loop aliases considered.** `loopNames` (`data-fields.ts:94`) gathers `$each.as`, repeated-action `repeat.as`
  and `$map.as` across all states. With a `$map` alias “plan”, a repeat of “plans” is named `plansItem`.
- **Deterministic.** Singular, then `<list>Item`, then `<list>Item2`, …
- **Reserved names.** Declared data and parameter names stay taken.
- **Nothing else moves.** Data, inputs, actions and examples are byte-identical across both repeats.
- **The original move is now refused.** Moving the element bound to `slotItem.label` into the other list's repeat is
  refused through the Structure-equivalent dry run and directly through `editDraft`, with the existing guard's words:
  “slotItem.label” is not a data field of this composition, or an item's field that can be read from there…. Storage is
  byte-identical.
- **The editor-side restriction.** Declaring a field named after a `$map` alias is refused: “plan” is the name a repeat
  here gives each of its items; choose another. The loader still accepts a planted definition with that name, so this
  is an editor precaution, not a change to what the loader accepts.
- **Inherited collisions are not renamed.** A planted definition keeps its colliding alias, and its move is still
  allowed and still re-targets (unresolved 0). This is acknowledged and deferred, as the authorization says.

**Behaviour note (N5).** Two repeats of the same list now get `slot` and `slotsItem`, so moving between them is refused.
It fails closed, and each can be bound separately. No defect.

The first review's whole probe-2 re-run at the candidate is otherwise unchanged. `G.item-name-collision` moves from OBS
(silent re-targeting) to PASS (refused): `evidence/results/rerun-first-review-probes-summary.txt`.

## 8. O3: recovering from a repeat (accepted)

Reproduced in the browser at both versions (CQ3; shots `cq3-01` to `cq3-03`) and at function level (O3e):

1. After a reload, Undo is disabled.
2. The Inspector (`element-stop-repeating`) says how to stop. The removal refusal gives the same path. The words name
   real controls: “Move to another container”, “Move up”, and remove in Structure.
3. Moving the row out early is refused with the guard's words.
4. After choosing fixed text for its item-bound text, the move is allowed.
5. **Move up** (two presses in the browser, three in the probe's fixture) and removing the empty “Each slot” leave the
   template **byte-identical** to the one before the repeat.
6. “Slots” can then be removed.

No new control was added, as expected.

## 9. O4: approval with an unfinished form (accepted)

Reproduced in the browser (CQ4 and CQ4b, 0.9.1; shots `cq4-01`, `cq4-02`):

| Form state when Approve is opened | `approve-unfinished-field` |
|---|---|
| Open and empty | Absent |
| Name and example typed, not added | “Only applied changes are included in this version. An unfinished data field has not been added and will not be included.” |
| Closed with its own Cancel | Absent |
| Typed, then closed with Escape | Absent |
| The field added, and the checks run again | Absent |

- **Cancel and Escape** keep the typed name and value and return focus to **Approve**. Project records are unchanged.
- **Approving with an unfinished form:**
  - The approved definition differs from the stored draft **only in `status`**.
  - One approval record is written, with its pins.
  - The unapplied name and value are nowhere in storage.
  - The form closes.
- **The signal cannot go stale.** It is computed from the form's state on every change, and set to false when the form
  unmounts (`data-fields-panel.tsx:253-254`). It is read only for a draft (`library.tsx:3713`). The clarification is a
  list item in the dialog and adds no condition.

## 10. The screenshot observation and the Inspector wording (inherited)

- **“Text changed. The canvas shows it, and the checks need to run again.”** This is `EditResult`'s default suffix in
  `content-editor.tsx`. It is on `main` and was introduced by `b5d94c8` (V5-1, 2026-12-08), so it predates A4. The page's
  own status line says only “Text changed. The checks need to run again.” A4 and S2 make a refusal easier to reach right
  after an edit, so the contradiction is seen more often. **Inherited, optional (I1).** A conditional suffix would fix it.
- **“Not on the canvas with this example: it appears in the Data collection state.”** This shows while that state is
  the one selected and the example is refused. The words are on `main` and were introduced by `9b8ec08` (D1.3a); the
  implementer disclosed them. **Inherited, optional (I2).**

Neither is made a condition of acceptance.

## 11. Regression and evidence integrity

### 11.1 Failing-first (reproduced at `2b0f14d`)

`evidence/results/failing-first-{core,ws}-at-2b0f14d.txt`:

| Suite | Failed | Behavioural (old behaviour or old words) | Absence (stubs return `[]` or `null`) | Passing at the stubs |
|---|---|---|---|---|
| core `data-fields.test.ts` | 10 of 31 | 6: the amended refusal test, S1, O1 four times (`room`, `hotel`, `slotsItem3`, a missing `as`) | 4: S2 | Sample S2 (a guard against false warnings) |
| workspace `data-fields.test.ts` | 7 of 33 | 3: S1 (“it holds “submit”…”), O1's move, O3's words | 4: S2 (`optionalNote` returns `null`) | Fallback, required or guarding state; Sample |

This matches the implementer's counts and attribution (A4.md section 20.9). The S2 failing-first tests show only that
the code was absent. The S2 behaviour is established by the constructs and the browser here, not by them.

### 11.2 Amended assertions

Three amended assertions each now hold the corrected words in full, plus a negative for the old ones. None was removed,
weakened or skipped:
- the core repeat-refusal test;
- the workspace declared-action test;
- browser journey D.

The e2e screenshot-helper change takes effect only when `A4_SHOTS_DIR` is set.

### 11.3 Continued integrity

I re-ran the first review's six probes against the candidate: 6 files, 34 tests passed. Every check keeps its verdict
except `G.item-name-collision` (section 7). The remaining FAIL lines are the same ids, each accounted for in the first
review's section 18. This covers:
- reference integrity and the guard on every path;
- guarded removal;
- approved-version immutability;
- provenance separation;
- C1.

C1 still holds: a typed input carried by an action two buttons send is reported as unsent (`C1.two-dispatchers`).
Evidence: `evidence/results/rerun-first-review-*`.

### 11.4 Suites, typecheck and builds (reproduced at `53ac540`)

| Check | Result |
|---|---|
| `composer-core` | 54 files, 1,104 passed |
| Composer | 90 files, 1,455 passed (my probes excluded) |
| `pnpm -r typecheck` | Exit 0, after setting my untracked probe files aside (section 14) |
| `pnpm build` | Exit 0; “check-default-artifact: 30 files clean of 112 markers” |
| `pnpm build:experimental` | Exit 0 |

**Default artifact isolation** (`evidence/results/artifact-isolation.txt`). My 17 markers are absent from `out/` and
present in `out-experimental/`: the corrections' sentences and the test ids `approve-unfinished-field`,
`element-stop-repeating`, `refusal-missing-value`, `refusal-edit-example` and `new-field-required-hint`. Against
`main`'s default artifact:
- 30 files each, 22 byte-identical.
- The three differing chunks are the same size and equal once numbers are masked.
- The manifests are equal once the build id is masked.
- `index.html` and `index.txt` are equal once the build id, chunk hashes and per-build key are masked.
- `404.html` differs only in the chunk name, the build id and its own per-build key.

### 11.5 Browser runs (reproduced)

`evidence/qa/`: the three specs, their configs, runner output and `corr-qa-results.txt`. They ran against
`out-experimental` built from `53ac540`, Chromium only, `--trace off`.

| Run | Result |
|---|---|
| Run 1 | 6 passed, 2 skipped, 2 failed. The failures are my CQ1, at both versions, for a harness reason; re-done as CQ1b (section 14) |
| Run 2 | 5 passed, 2 skipped, 1 failed. The failure is 1.0 CQ1b, for the same harness reason, after its words were recorded |
| Runs 2b, 3, 3b, 3c | All passed (2b re-ran CQ4b to count the approval records) |

### 11.6 CI (read from the exact-head logs)

`evidence/ci/`; log sha256: test `bac70223…`, protocol-p0 `e84f8d13…`.

| Suite | Result |
|---|---|
| Unit: core | 1,104 |
| Unit: authority | 421 passed, 3 skipped |
| Unit: web | 6 |
| Unit: agent | 66 |
| Unit: Composer | 1,455 |
| Install | “Lockfile is up to date” |
| Playwright: web | 109 passed, 4 skipped |
| Playwright: smoke | 120 |
| Playwright: agent | 90 |
| Playwright: experimental | 881 passed, 5 skipped (886) |
| Playwright: local | 59 |
| Playwright: agent-experimental | 10 |
| Default artifact | 30 files clean of 112 markers |
| V5 budget ratios | strip 1.09, overview 1.66, against limits 1.35 and 2.1, which are unchanged |

**protocol-p0, read from the log, not just its status.**
- Every adapter's controls are ok.
- It ends “baseline unchanged”.
- Its whole baseline section is identical, ignoring indentation, to the first review's run `49161982038`.
- The “since the historical baseline … rows changed” lines compare against historical files and are the same as before.

I used the full browser regression from CI rather than repeating it. I found no material reason to re-run the 886-test
suite.

## 12. Findings

**Blocking.** None.

**Should-fix.**
- **SF1.** Section 6.6.

**Optional.** None of these is needed for acceptance.
- **N1.** The note before Apply (`content-editor.tsx:123`) is not tied to the field's select and is not live. It also
  follows Apply in reading order, so a screen-reader user who chooses the field is not told until after Apply. The same
  words then reach them on the canvas and under Checks. Retain for the O6 accessibility pass.
- **N2.** A button whose words are in `text` is refused without its label (section 5).
- **N3.** The authoring line “A use that gives none is refused” (`composer-core conversion.ts:548`) over-states uses
  that are not always drawn: inside a repeat over an empty list, or in an untaken branch. It is generic, not attributed
  to an example. It can be addressed with SF1 or left.
- **N4.** Copy: “the items of a metadata list joins it” (`$map`, C11).
- **N5.** Moving between two repeats of the same list is now refused (section 7). It fails closed; noted only.

**Inherited.** These are not conditions of A4 acceptance.
- **I1.** The `EditResult` suffix (section 10).
- **I2.** The Inspector's “appears in the … state” (section 10).
- **I3.** Expansion failures that are not a traced `$concat` part keep the generic canvas title “Not shown: it breaks a
  design rule”, with the raw reason: a node id `$concat`, or `$case` with no default (C13, C14). The editor cannot
  author either. This is the honest generic path, though the title's “design rule” is an inherited mislabel.
- **I4.** At 390 and 360 px, a keyboard user who tabs to “Always supplied” and presses Space finds the checkbox entirely
  under the bottom approval bar. Every sampled point is `cl-bar`. The new hint beneath it is also covered or off screen.
  No focus-into-view adjustment is made (CQ5b; shots `cq5b-360`, `cq5b-390`). The bar dates from `9b8ec08`; the
  corrections changed no CSS. This concerns WCAG 2.2 SC 2.4.11 and is recorded for the retained O6 designer-experience
  and accessibility pass. I did not catch it in the first review.
- **I5.** Inherited item-name collisions still re-target (acknowledged and deferred, section 7).
- **I6.** The conversion report's general suggestion to repeat a row, which a row with a declared action will refuse
  (implementer's recorded limitation).

## 13. Discrepancies between the implementer's claims and what I reproduced

| Implementer's claim (A4.md section 20) | Reproduced |
|---|---|
| S2: “Only then is an example named as giving none” (section 20.4) | Not always. The absence shortcut names examples whose use is not drawn (SF1) |
| ROADMAP section 7.20: the canvas is “no longer called a design rule” | True for the traced `$concat` failure. Other expand failures keep the inherited title (I3) |
| Phone: “The hint is whole in the window” (section 20.10, `phone-01`) | True after `scrollIntoViewIfNeeded`, which the implementer's test performs. At the moment of keyboard interaction, without scrolling, the checkbox and hint are under the bottom bar (I4). A difference of conditions, not an error in their claim |
| Default artifact: 25 files byte-identical to `main`'s (their build at one path) | I found 22 identical, plus three chunks that are equal once numbers are masked, built at two different worktree paths. Consistent; the difference is build conditions |
| Failing-first: 10 of 31 and 7 of 33 | Same, with the same attribution |
| Unit counts: 1,104 and 1,455; A4 spec 26 of 26; A3 specs 36 of 36 | The unit counts are reproduced and CI-confirmed. The spec counts are the implementer's own; CI's experimental run, 881 passed and 5 skipped, includes them |

## 14. My own errors and limitations

- **Storage comparisons that also caught the `view` and `library` UI records.** CQ1 and CQ2 compared all of
  localStorage, so selecting an element made them read “changed”. Re-done with draft-only (CQ1b) and per-record (CQ2b,
  CQ2c) comparisons. The false readings remain in `corr-qa-results.txt`, labelled by test id.
- **The Inspector vanished after element screenshots.** In CQ1 (both versions) and in 1.0 CQ1b, the Inspector was no
  longer visible after an element screenshot, and the next click timed out. The implementer reports the same harness
  effect (A4.md section 20.10). I re-did the steps with window screenshots. The 1.0 words were recorded before the
  failure, and the value-given path at 1.0 is covered at function level (E.*). Not attributed to the candidate.
- **A truncated fixture.** My first copy of the second spec cut a fixture in half (a syntax error, so no tests ran).
  Fixed and re-run.
- **Function-probe mistakes, fixed before conclusions.**
  - A first Sample enumeration with a project context found 0 compositions.
  - A missing helper caused a ReferenceError.
  - A wrong “Move up” loop.
- **Typecheck.** `pnpm -r typecheck` first failed only because of my untracked probe files. I set them aside, it
  passed, and I restored them.
- **The generator version.** I first read it from the pnpm store's directory name (3.25.76, the zod suffix). Corrected
  in `locks-and-toolchain.txt`.
- **An uninformative observation.** The probe's `other-texts-untouched` line measures only a byte-length change. It is
  not evidence and is not relied on.
- **The first identity check** was transcribed from my session record. The second was saved verbatim and matches it.
- **Environment.**
  - Chromium only: Safari, iOS and VoiceOver are not validated.
  - The disclosed V6d focus and authority-under-load attributions from the first pass were not re-examined.
  - The proxy refused one Chromium component-update host during a browser run (`redirector.gvt1.com`). This is
    unrelated to the app.
  - Screenshot timestamps from the container clock are not meaningful.

## 15. Evidence

68 files: this REVIEW.md, `evidence/SHA256SUMS`, and the 66 evidence files it lists (`sha256sum -c` from `evidence/`: 66 OK). All under `evidence/`:

- `probes/a4-corr-probe-1.test.ts`: constructs C1 to C17, the Sample, the editor workflow, O1e, S1e, S1f, O3e, G2.
- `probes/sf1-trial-correction.diff`: the trial, not applied to the candidate.
- `results/`:
  - Probe output: `corr-probe-1.txt`; `sf1-trial-*.txt`.
  - Failing-first: `failing-first-*-at-2b0f14d.txt`.
  - Unit suites, typecheck and builds: `unit-*`, `typecheck-*`, `build-*`.
  - Artifacts: `artifact-isolation.txt`; `default-artifact-*.sha256.txt`.
  - `locks-and-toolchain.txt`.
  - `preserved-review-check.txt`.
  - `rerun-first-review-*`.
  - `identities-*`.
- `qa/`: three browser specs and configs, runner output, and `corr-qa-results.txt` (every recorded observation).
- `ci/`: the extract, and both cleaned job logs.
- `shots/`: 23 screenshots at device scale 2. The SF1 contradiction is `cq6b-01-*`.
