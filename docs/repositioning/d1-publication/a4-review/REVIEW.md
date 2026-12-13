# A4, designer-authored data fields and bindings: independent acceptance

**Verdict: TARGETED REVISIONS REQUIRED on `c9d4073f910fb13a3299f77beac3c3428a368535`.**

No blocking finding, and no architectural or product-owner decision is needed. A4 exposes what the composition
runtime already had: data specs written through the existing loader, text bound with the existing template language,
repeats wrapped with the existing `$each`, every write through the existing `editDraft`, every outcome through the
existing governed check, approval and host. Schema, loader, runtime version, emitter, generator, authority, manifests
and prepared-gates lock are untouched; the default artifact is clean; declarations are atomic; the editor-side
reference guard held against every real editing path this review could build; C1 is fixed and reproduced.

Two findings are should-fix. Both are words, not capabilities, and both are where a designer following A4's own
guidance reaches a dead end:

- **S1.** Repeat refuses a row whose button has a declared action and tells the designer to "remove that action's
  declaration first, repeat the element, then declare the action again". No control removes an action's declaration
  while keeping its element (an action can only be declared or updated). A4.md presents this as "the existing way
  through with the existing controls". A path does exist, but it is a different one.
- **S2.** An optional field joined with other text, or an optional number shown alone, cannot be drawn without its
  value (`$concat` refuses a missing part). The editor offers it with no word, the checks then fail with a template
  path, the remaining-authoring list says nothing about it, and the field is still described to agents as optional.

Seven optional findings follow (section 15); none needs to be taken before merge. Only the revised lines need
re-verification.

Classes: **blocking** = must not merge, and the correction would need the capability re-accepted; **should-fix** =
correct by a targeted revision before merge, re-verified narrowly; **optional** = the owner's discretion.

This was a read-only review. Nothing in the candidate was changed; nothing was merged, deployed or activated; no model
was called and no paid inference was incurred. Scratch worktrees and reviewer probes were used and are preserved
under `evidence/`. Where this document says **claimed**, it reports the implementer's record; **CI** reports the
exact-head run's logs as read by the reviewer; **reproduced** reports what the reviewer ran.

## 1. Identities

Verified before anything else and again before this verdict (section 17).

| Identity | Stated | Found |
| --- | --- | --- |
| Repository | aestheticfunction/dspack-studio | same |
| PR | #190, draft | open, draft, mergeable, `mergeable_state` clean |
| Candidate | `c9d4073f910fb13a3299f77beac3c3428a368535` | PR head and `origin/claude/confident-babbage-5so4qr`, same |
| Expected main | `3f1bc85a5bfbb8a41fb76ad647c36c780fa6ad18` | PR base and `origin/main`, same |
| Branch | `claude/confident-babbage-5so4qr` | same |
| Exact-head CI | 49161982038 | `pull_request`, head sha the candidate, attempt 1, success |
| Emitter / generator | published 0.10.0 / 0.7.1 | `apps/composer/package.json` `^0.10.0` / `^0.7.1`, installed at 0.10.0 / 0.7.1; no manifest or lockfile change |

CI jobs: `protocol-p0` success, `test` success, `production-hosted-ai-off` **skipped**: it runs on a push to main
only, so it did not run for this candidate, and this review does not claim it did.

Diff `3f1bc85..c9d4073`: 82 files, +5,974/−84. Outside `docs/`, 21 files, +3,743/−78: composer-core
`compositions/{data-fields,conversion}.ts` (+ tests, index), the workspace's `authoring.ts`, `content-editor.tsx`,
`conversion-panel.tsx`, `conversion.ts` (+ test), `data-fields-panel.tsx`, `data-fields.ts` (+ test), `editors.tsx`,
`element-inspector.tsx`, `library.tsx`, `template-editing.ts`, `scripts/check-default-artifact.mjs`, two e2e specs
and the experimental Playwright config (one spec name added to two lists).

## 2. External skills and methods

Read as text from fresh shallow clones. Nothing from them was installed or executed; none of their multi-model steps
(Codex outside voice, council, arena, cross-model review) was used.

| Pack | Revision read | Used for |
| --- | --- | --- |
| gstack | `a3f7389b675ded2cd8de088c7cf67f5f03cdb193` | `review/SKILL.md` and `review/checklist.md`: the gate-integrity questions (does an amended assertion silence what it was added for; sentinels, side effects, call order, guard broadening) applied to the twelve amended A3 assertions and to the edit guard. `review/references/blocker-gate.md`: a blocker needs path:line, a verbatim quote, a trigger trace and a checked caller; nothing here met it, so nothing is blocking. `review/sections/edge-case-audit.md`: the storage-failure, rapid-submission and malformed-inherited-draft probes. `qa-only`: findings as observed / expected / evidence, no fixing. `qa/sections/worst-case.md`: zero, one, several and maximum items. `design-review`: 44 px targets, focus after an action, forms at 360 and 390 px |
| pstack (cursor/plugins) | `67f6abcbeaa4b549c30f7fd7074424b3f747dcab` | `blast-radius`: prove the one fact by running the code (the default artifact, the guard's count, the repeated-action way through). `tdd`: the failing-first reproduction, each test sorted by why it failed. `principle-prove-it-works`, `principle-test-behavior-not-implementation`: every outcome here comes from the real loader, expander, emitter, governed check and host, not from the candidate's helpers. `interrogate`, `principle-attack-the-premise`: a finding survives only where a run shows it; three of my own first readings did not (section 16) |
| tstack | `1b7c50ecfdd85154180fa0282a75a7f635ea451e` | `full-stop`: read-only, never merge, re-check the live PR head, base and checks before the handoff. `full-send` (proof section only): evidence observed by the reviewer, and a running app rather than green mocked tests for the designer's experience |

The implementer read gstack at `2f2e799`; the pack's head has moved since. Immaterial to the methods used.

## 3. Architecture and scope: holds

- **No new foundational semantics.** `packages/composer-core/src/compositions/data-fields.ts` writes `data` specs in
  the existing block value language (`dataFieldSpec`), validates example values with the existing
  `validateInstanceInput` over a probe definition, reads references by walking the existing template language
  (`dataReferences`), and repeats with the existing `$each` (`repeatElement`). No new directive, binding language,
  value type or runtime behaviour.
- **Reuse, and one write path.** Every change to an existing draft goes through `editDraft`
  (`apps/composer/experimental/workspace/authoring.ts:81`), which runs `editComposition`, then the new guard, then the
  existing `validated` (the loader). The Library's data operations (`runData`) and template operations (`runTemplate`)
  both dry-run on a copy and then call it; undo and redo restore through it. Other writers create (`createDraft`,
  conversion, new composition), discard, promote or approve, and are unchanged.
- **Loader acceptance unchanged.** `compositions/load.ts`, `schema.ts`, `governance.ts`, `blocks/` and everything
  under `apps/authority/` are untouched. The guard (`introducedUnresolved`) is editor-side only; a draft that already
  holds a dangling reference still loads and still accepts unrelated edits (reproduced: `G.inherited-dangling-loads`,
  `G.inherited-unrelated-edit`, `K.*`).
- **Authority, governance, safety and eligibility unchanged.** No change to approval, checks, confirmation review,
  agent eligibility, discovery or the host. Remaining-authoring guidance is text; checks pass with unused fields
  declared and lines still listed (reproduced: `H.guidance-not-a-gate`).
- **Locks.** `COMPOSITIONS_RUNTIME_VERSION` is `r1a-3`, unchanged. `apps/authority/prepared-gates.lock.json`,
  every `package.json`, `pnpm-lock.yaml` and `.github/` are unchanged. CI's `pnpm install --frozen-lockfile`: "Lockfile
  is up to date".
- **Experimental only.** All UI is under `apps/composer/experimental/`; the default artifact carries none of it
  (section 13).
- **A3 closure carried accurately.** The tree of `2eb5a29` equals the tree of `99ce4dc` (A3's closure branch);
  `a3-corrections-review/` is byte-identical to `b1a0bc6`; `a3-review/`, `A3.md` and `a3-evidence/` are unchanged after
  `2eb5a29`; `a3-corrections-review/evidence/SHA256SUMS` verifies 16 of 16. `CONVERSION.md` gains a header line and a
  section 12 that matches the implementation's words.

Pre-existing limitations met on the way, not A4 defects: `$concat` refuses a missing part (`blocks/expand.ts:93`); a
repeated action's list element must hold exactly one `$each` and nothing else (`load.ts:192`); the content editor's
parts drop a non-string fallback (`toParts`); the storage warning repeats "kept for this session only"
(`storage.ts:470` with `authoring.ts:100`).

## 4. Declarations and examples: hold

All four kinds through real definitions and the real loader (`evidence/results/probe-1.txt`, 93 PASS, 0 FAIL; and
`probe-5.txt`):

- **Each kind** is written as the schema's own spec and read back by the loader: text
  `{type:"string", required, minLength:1, maxLength:80}`, number `integer` with `minimum`/`maximum`, boolean, list
  `array` with `maxItems` and `items.props`, always required. The example value goes to every example.
- **False and zero** are kept in all four Sample examples. A boolean given text, a number or null is refused
  (`probe-5.txt`).
- **Required ordering**: a required field is inserted after the last required one, an optional one goes last; the
  result loads.
- **Optional** without a value changes no example (byte-identical); with a value, every example gets it.
- **34 refusals, each with the draft byte-identical afterwards**: bad, empty, reserved (`block`, `v`), prototype
  (`constructor`, `toString`) and duplicate names; a parameter's name; a repeat item's name; zero or fractional
  bounds; too long; empty required text; a number for text; required without a value; min above max; fractions and
  out-of-bounds numbers; lists with no items, duplicate, invalid or prototype item names, a boolean item, zero or too
  many items, partial items, extra fields, empty item text, or a non-array value; an unknown kind.
- **A list at its maximum** loads; one more item is refused by the existing validation.
- **Names from a designer's words** (`fieldNameFrom`): "Customer name", "customer NAME", " customer   name " and
  "Customer-Name" all make `customerName`; a second label that makes an existing name is refused, and the first field
  and its values are kept. The stored name is shown before adding. (Accented letters: optional O5.)
- **Multiple examples, including refused ones**: on Hotel results (five examples, one intentionally refused by
  `rule.review-offers-alternatives`), a declaration writes the same value to all five; every other value and every
  expectation is unchanged; the checks still pass.
- **Atomicity**: a declaration either updates the definition and every applicable example together, or nothing
  changes (every refusal above, and the storage-failure case below).
- **Same value to every example**: the form says the value is the example value; the list and Details then show it in
  each example, and the A4 example-form hint says each example changes its own. Accurate.
- **Cancel, Escape, reload, failed write.** Cancel and Escape change nothing (CI, spec D). After a reload the declared
  field is there (`I.persist-after-reload`). A failed storage write keeps the edit for the session with the existing
  warning, and after a reload the field is absent, as for every other edit (`I.failed-write`). The Add button is
  disabled while a declaration is applied (`data-fields-panel.tsx`, `busy`), so a double submission cannot add twice;
  a second identical declaration is in any case refused as a duplicate name.

## 5. Reference integrity: holds, with one narrow re-targeting case (O1)

`dataReferences` agrees with the runtime. Every reference place was probed against expansion and payload evaluation
(`probe-1.txt` B.*): literal and bound text, nested props, ids, `$prop`, `$concat`, `$case` (path only; its `map` and
`default` are literal, as the runtime returns them unevaluated), `$map` with its item, `$each` and its item, both `$if`
branches and `$eq` conditions, guards, payload `{ $prop }` entries, a repeated action's list and witnesses, and
constraints. For each used field, changing its value changed the runtime's output or payload (the one exception,
`$if`'s `else` read while its condition held, is the conservative side); unused fields changed nothing. Across the
Sample, 87 single-field variations: no reference missed, and removal is refused exactly when a field is used.

The five questions, each with real editor operations:

1. **Kind-and-path counting.** A second place reading an old dangling path is refused; after the old one is fixed or
   its element removed, binding the path elsewhere is refused; moving the element that holds it is allowed and the
   path is still dangling (`probe-6.txt` K.*). No single editor operation removes one dangling reference and adds the
   same kind and path elsewhere: the content editor changes one slot (and writes the same value to every element of
   that id), and a move relocates without changing meaning. A hand-made swap is not reported (`K.function-level-swap`),
   which is function-level only.
2. **A move that changes meaning.** A top-level field keeps its meaning when moved into a repeat: an item name never
   equals a declared name, and a declaration may not take a loop's name. Moving an item-bound text out of its repeat is
   refused. One reachable exception: two repeats of **different** lists can share an item name, because `itemNameFor`
   avoids declared names but not item names already in use. Lists `slot` and `slotItems` both get `slotItem`; text
   reading `slotItem.label` moved from one repeated card into the other is accepted with nothing unresolved and now
   shows the other list's value (`G.item-name-collision`). Optional O1.
3. **Repeat capture.** Wrapping an element can only resolve an old dangling `<item>.x` path, which showed nothing
   before (`G.repeat-captures-dangling`); declaring a field resolves an old dangling path of its name
   (`G.declaration-captures-dangling`). Neither re-targets a reference that resolved. No shadowing of declared names.
4. **Undo and redo after a removal.** Both refused, with the guard's words, and the draft unchanged
   (`G.undo-after-removal`, `G.redo-after-removal`; in the browser, CI spec E).
5. **Every path through the guard.** Yes (section 3).

Inherited malformed drafts stay editable in the intended limited way: a draft with two dangling references accepts an
unrelated declaration, refuses a new dangling reference, and is not cleaned up or rewritten behind the designer's back.

## 6. Binding and rendering: holds

The central workflow, at A2UI 0.9.1 and 1.0, on Astryx (`ex.signup-basic`) and shadcn/ui (`ex.support-ticket-queue`),
through the real conversion, the real `editDraft` and `instantiate` (`probe-2.txt` D.*, `probe-3.txt` D2.*, D3.*):

- Declare text and a number (0), bind fixed text: only that slot changes (states identical apart from the bound
  value); component, identity, layout, styling, inputs and actions are byte-identical; the example's value is drawn;
  changing the example redraws through the same template; checks pass.
- Two fields bound independently; a number alone is written `{ $concat: [ { $prop } ] }` and draws its digits,
  including 0; joined with text it keeps its meaning ("Seats: 42").
- True-or-false is not offered as text and is refused if written; a planted `$case` (which the editor cannot author)
  is kept intact when another element is bound, and still counts as a use.
- An existing string fallback draws when the value is absent, alone and joined (`D3.*`).
- Optional fields: a lone optional text draws an element without its text on Astryx; on shadcn/ui the badge's own rule
  refuses an empty badge. An optional field joined with text, or an optional number alone, cannot be drawn without its
  value (S2).
- Literal and bound content are distinguishable: the content editor tags each part "Fixed text" or "Data field"
  (CI spec A1; screenshots in the implementer's record).
- shadcn/ui's table cells cannot be bound in the content editor (`contentProblem`: "A table caption has no “text” to set
  here"); the report says exactly that for table rows (section 8).

## 7. Field removal and recovery: holds

- Every use refuses removal: content in another state, a condition, a guard, a repeat, a payload, a repeated action
  (`probe-2.txt` E.*: every Sample field; `probe-1.txt` B.uses). The refusal names the field and each use, is an alert,
  and leaves every record unchanged (CI spec B; reproduced `E2.ui-path-refuses-before-write`). Its ways are shown only
  for the kinds of use present, and navigation is offered only where the place can be opened (an element with an id,
  or in a one-state draft); other uses are listed without a link. One inaccurate way for inherited `$map` content
  (optional O2).
- An unused field is removed with its value from each of five examples; the rest of the definition is byte-identical
  to before the declaration (`E.unused-removed-five-examples`). The confirmation names the field and the number of
  examples, and focus goes to "Keep it".
- Declarations and removals are not undo steps. The history stays coherent: its steps hold only states, inputs and
  actions, and restoring one that would read a removed field is refused (section 5). Recovery from a mistaken
  declaration is removal (unused) and from a mistaken removal is declaring again (the example values must be re-entered,
  which the confirmation's wording makes clear). Bounded, as A4.md records; no new history system is needed.

## 8. Lists and repeat: holds, except the declared-action guidance (S1)

- Representative row (`probe-2.txt` F.*, `probe-3.txt` F2.*): a badge repeated for a list keeps its props and id; its
  label reads `status.label (status.count)`; 0, 1, 3 and 20 items draw exactly that many at both A2UI versions, each
  with its own values; 21 is refused by the list's bound. The literal id is emitted once per item and the emitter's
  existing renaming keeps ids unique (`badge_urgent`, `badge_urgent_2`, …); checks pass.
- Item fields are offered inside the repeat only; outside, none. The item name avoids declared names (see O1 for
  item names in use).
- Refused, with nothing changed: the outermost element, an element already repeated, one holding a typed field, one
  holding a declared action. Undo of a repeat works in the session (tracked step).
- **Elements with a declared action (S1).** The refusal's way through cannot be followed (section 14, S1).
- **Sending controls without declarations.** A row whose button has an id but no declaration can be repeated; the
  draft then cannot be drawn (the governed check refuses an undeclared dispatch), and the report says it cannot be drawn
  and to see the Checks tab (`F3.undeclared-sending-control-repeated`). Fails closed; honest.
- **Actions, typed inputs and identities are never silently rewritten**: every repeat leaves `inputs` and `actions`
  byte-identical, and refuses where they would have to change.
- **Stop repeating.** There is no control (A4.md says so). After a reload, with no undo, a repeat can still be reversed
  without destroying the row (reproduced in the browser, QA3): set the item-bound text back to fixed text, move the row
  out of the repeat (Structure's Move, which puts it at the end of the container; Move up restores its place), then
  remove the now-empty "Each slot", whose confirmation says nothing else depends on it. The Inspector and the removal
  refusal mention only "Undo the repeat, or remove the repeated element". Optional O3.
- **shadcn/ui tables.** For converted tables the report says: "A row can be repeated for each item of a List data field,
  but the words of its table cells cannot be chosen from data in Compositions yet, so every repeated row would show the
  same words there" (`F.shadcn-rows-lines`), and does not promise the repeat as a resolution. Honest.

## 9. Designer experience and approval

Real browser runs on the candidate's experimental artifact, built by the reviewer (`evidence/qa/`,
`evidence/shots/`, deviceScaleFactor 2).

**Approval with an open declaration form (QA1).** With the checks passing, a declaration form open and filled but not
applied, "Approve for A2UI 0.9.1…" stays enabled, also while the form shows "Not added: “block” is a name the runtime
keeps for itself". The dialog reads "Approve v1 on this device for A2UI 0.9.1? v1 becomes final: it can’t change. A
further change needs a new draft. …" and says nothing about the form. Cancel keeps the form and its values and returns
focus to the Approve button. Approving approves exactly the stored, checked v1: its `data` is `[]`, no record holds
the unapplied name or value, one approval record is written, and the form is gone with its typed values. Nothing
unapplied is presented as approved; the version is named; the only loss is the typed, never-applied form. A
declaration that *is* applied after a check makes the checks "unchecked" and removes Approve until they run again
(QA1b). This is an interaction refinement, not a governance gap: optional O4.

**Removal refusal (QA2).** The refusal is an alert in view; focus stays on Remove. Its "Used by" link opens the element
(title "Text: Consultation for ‹customer name›"), but focus falls to the page body, so a keyboard user starts again from
the top. The Library's `selectElement` moves no focus for any entry point (pre-existing); A4 adds a new entry point to
it. Optional O6.

**Repeat recovery after reload (QA3)**, at both A2UI versions: Undo is disabled after the reload. Moving the
repeated row out while its text reads `slot.time` is refused ("Not done: “slot.time” is not a data field of this
composition, or an item’s field that can be read from there…"). After setting the text back to "Tuesday 10:00", the
move succeeds, "Each slot" is left empty, and its removal panel says "Nothing else depends on it". Afterwards the
template has no `$each` and the row is byte for byte its original design, at the end of the outer card.

**Narrow screens (QA4).** At 360 and 390 px, the list form (two item fields) sits inside the viewport (16–344 px and
16–374 px), the page does not scroll sideways, no button, field or menu in the form is under 44 px high, and axe
(WCAG 2.2 AA tags, the Design panel) finds nothing. The data-fields panel's screenshots show it fitting too.

**Optional field in a sentence (QA5)**, S2's designer view: the canvas says "Not shown: it breaks a design rule",
then "template.children.0.text.$concat.1: a $concat part evaluated to nothing", then "add what the rule asks for in
Structure, or change this example’s data so the rule holds, or expect the rule to refuse it". The Checks tab says "A
design rule refuses it: expand". No design rule is involved; the cause is the optional field's missing value
(`shots/qa5-01…`, `qa5-02…`).

**Row with a declared action (QA6)**, S1's designer view: "Not repeated: It holds “book”, which has a declared action…
remove that action’s declaration first…". The button's action form offers only "Add a value"; the only Remove is
Structure's, which removes the button (`shots/qa6-01…`, `qa6-02…`).

The candidate's own browser journeys (CI, both A2UI versions) cover first-field discovery, keyboard declaration with
focus returned to the button, field-usage navigation, removal confirmation, list authoring, item scope, undo and redo
of a binding, discard, a phone at 390 px with 44 px targets, and axe at WCAG 2.2 AA with no violation; the reviewer did
not repeat them. Data versus collected input is distinguished in words ("Data is what an agent or the page supplies…
What a person types is not data"), and the content editor tags fixed text and data fields. The Inspector and list form
are text-heavy; that is a refinement, not a defect.

## 10. Remaining-authoring report and C1: holds

From the draft as it stands (`probe-2.txt` H.*, C1.*):

- No fields: the one guidance line. Two declared, neither bound: two lines, every A3 line kept. One bound: only the
  other is named. A field used only by a payload is "used" (no line) and the panel says "what the action on “submit”
  sends". An unused boolean: "is true or false, and nothing uses it yet. Text cannot show it; an action can send it".
  A list not repeated, and a repeated list's unread item fields, each have their own line.
- An example that does not fit is under approval, not authoring; an example intentionally refused for its data is not
  named, and the checks pass with it.
- Dangling references are named with where they are read. Multi-state drafts get the data lines and the coverage
  sentence.
- Resolving one line never cleared another (each case compared the full line set before and after).
- Words: "not shown anywhere yet" is said only when nothing reads the field; a field read only by a guard or a payload
  is not called "shown"; "sends" is used for payloads.
- **C1, reproduced.** A typed field carried by an action that two buttons send: "No action sends what is typed in
  “Name”" stays, with the duplicate-dispatcher line and the approval line. With one button left, the carried field is
  no longer named as unsent. At the failing-first commit the same test fails for the A3 reason (the line was missing).
- Guidance is not a gate: checks pass with unused fields declared and their lines listed.

## 11. Governance, persistence and A5: holds

Real approved and draft definitions (`probe-2.txt` I.*):

- The approved Hotel search is byte-identical after a new draft takes a declaration; the versions record is unchanged.
  The draft's composition hash differs from the approved version's; its status is draft. The existing checks and
  explicit approval approve the A4-authored draft; the next draft from it starts unapproved.
- Confirmation review: unchanged code; the candidate's tests cover it (CI). Provenance is informational and the
  conversion record is unchanged by data edits (`I.provenance-untouched`). Another project on the same device sees
  nothing of it (`I.project-isolation`).
- **A5 interoperability.** `describeComposition` describes the declared field with its type and requiredness. Through
  `hostFor` and `show`: the same data gives the same `expansionSha256`; different data in a *used* field gives different
  content (candidate's test, re-run); a different value in an *unused* field gives the same expansion; a value that does
  not fit is refused at the data stage; a missing required field is refused at the data stage, so example values are not
  used as defaults. Nothing implies an agent action or tool execution: a shown surface is only a surface. (The one
  description mismatch is S2.)

## 12. Tests and evidence integrity

- **Failing-first at `2cc8df3`, reproduced** (`evidence/results/failing-first-2cc8df3.txt`): composer-core 21 of 21
  fail, every one because the stub throws "A4: not implemented" (absence). Workspace 25 of 25 fail: 19 by absence; 4
  binding journeys on the guidance line's new words (behaviour, wording); 1 on the rows line (behaviour); **C1** on the
  missing "No action sends what is typed in …" line, the A3 defect itself (behaviour). The claim "21/21, 25/25, C1 for the
  documented reason" is accurate; most of those failures prove only absence.
- At the candidate: composer-core `data-fields.test.ts` 21 of 21 and workspace `data-fields.test.ts` 25 of 25 pass.
- **Twelve amended A3 assertions.** Core `conversion.test.ts` (5): the rows record gains `texts`; the triage and queue
  rows lines and the guidance line take A4's words; the draft-standing helper replaces `hasData` with `fields`. Workspace
  `conversion.test.ts` (3): `coverage: []` added to the equality; the guidance line's words; a multi-state draft is no
  longer `null` but lists its data only, with the coverage sentence and every other group asserted empty. e2e A3 spec
  (3 text assertions, plus `not.toContainText("cannot be given data fields yet")`). Each now asserts more precisely
  than before; the approved-version `toBeNull` is kept. None was weakened.
- **`80dc92f`**: the A3 journey now changes a `structuredClone` of the shared signup example instead of the example
  itself; no assertion changed. The attribution (a later test in the same worker read the altered heading) matches the
  code: `SIGNUP()` returns the packaged object that `stubModel` also reads.
- **Disclosed initial failures.** The shared-fixture mutation is explained by `80dc92f` and is gone in CI. The V6d
  transient focus test and the authority test under concurrent build load were not reproduced here; the exact-head CI
  passes both suites (authority 421 passed, 3 skipped; experimental 871 passed, 5 skipped), and nothing in the diff
  touches either. The attribution is plausible and unrefuted, not independently proven.
- **Reviewer's runs**: six probe files (`evidence/probes/`, outputs in `evidence/results/`), seven browser scenarios
  (QA1, QA1b, QA2, QA4 to QA6 at A2UI 0.9.1; QA3 at 0.9.1 and 1.0; `evidence/qa/`), two default builds (candidate and
  main) and one experimental build. Full CI suites were
  not repeated: the exact-head run is green and nothing found here warranted re-running the 876-test browser suite.

## 13. CI and artifact isolation

From the exact-head logs (`evidence/ci/ci-extract.txt`), not from job colours:

| Suite | Claimed | CI log |
| --- | --- | --- |
| composer-core | 1,094 | 1,094 passed |
| composer | 1,447 | 1,447 passed |
| authority | 421 passed, 3 skipped | 421 passed, 3 skipped (424) |
| Experimental browser | 871 passed, 5 skipped | 871 passed, 5 skipped (22.2 min) |
| Web | 109 passed, 4 skipped | 109 passed, 4 skipped |
| Smoke / agent mode / local-only / real local agent | 120 / 90 / 59 / 10 | 120 / 90 / 59 / 10 passed |
| Protocol P0 | baseline unchanged | log ends "baseline unchanged", every control ok |
| Overview ratio | 1.62 | 1.6198 (limit 2.1, unchanged); strip 1.128 (limit 1.35) |

`check-default-artifact`: "30 files clean of 112 markers" (104 on main plus A4's eight).

**Default artifact, built by the reviewer** on the candidate and on main with the same lockfile and machine
(`evidence/results/artifact-isolation.txt`): 30 files each. The only differences are the build id, three small chunks
of identical size whose bytes differ only in webpack module ids (path-derived; the two worktrees have different paths),
and the HTML/RSC files that name them. Twenty A4 markers chosen by the reviewer (UI words, test ids and function names)
are absent from both default artifacts and present in the experimental one. Nothing was deployed or activated.

## 14. Should-fix findings

### S1. The repeat refusal for a row with a declared action sends the designer to a control that does not exist

- **Where.** `packages/composer-core/src/compositions/data-fields.ts:474`: "it holds “book”, which has a declared action.
  A repeated action is declared for its list: remove that action’s declaration first, repeat the element, then declare
  the action again". `apps/composer/experimental/workspace/interaction.ts:270`: `ActionChange` is `declare | update`;
  the Inspector's action form (`element-inspector.tsx`, `ActionForm`) offers no removal. A4.md, section 8 ("The
  message gives the way through with the existing controls: remove the action's declaration, repeat the element,
  declare the action again") and section 16 say the same.
- **Reproduction.** `probe-4.txt` W.*, `probe-3.txt` F3.*, browser QA6. Convert a screen whose row card holds a button
  with an id (A3 declares its action); declare a list; select the row; "Repeat for each item". The refusal above
  appears. The Inspector for the button lists "Add a value" and the payload controls, nothing that removes the
  declaration.
- **Expected.** A way through that the designer can follow, or a plain "not yet".
- **Actual.** The only way to remove an action's declaration is to remove its element. Even after removing a
  declaration by other means, declaring it again needs the repeat's container to have an id **and hold only the
  repeat** (`load.ts:192`); `actionProblem` does not check the second condition, so the attempt fails with the loader's
  "'slots-list' must hold exactly one $each and nothing else" (F3.after-edit). A path that does work (W.*): remove the
  other rows, remove the button (its action goes with it), repeat the row, then add a button inside the repeated row:
  its repeated action is declared on insert when the container has an id and holds only the repeat; checks pass and each
  item draws its own button.
- **Consequence.** Designer: a dead end in A4's main list workflow for any row with a button (common in converted
  screens). Runtime and governance: none; the refusal holds and nothing is rewritten.
- **Introduced by A4** (the message and the claim); the loader rule is inherited.
- **Smallest correction.** Words only: in the refusal (and A4.md sections 8, 16, 18) describe the path that works, or
  say that a row whose button already sends an action cannot be repeated yet. Do not add a capability.

### S2. An optional field joined with text cannot be drawn without its value, and nobody says so

- **Where.** `apps/composer/experimental/workspace/template-editing.ts:179-180` (a lone number and any joined parts are
  written as `$concat`); `content-editor.tsx:26` offers every text and number field, optional or not;
  `blocks/expand.ts:93` refuses a missing `$concat` part (inherited runtime semantics). The Sample uses optional fields
  in `$concat` only inside states whose guard requires them; a converted draft's one state is always shown.
- **Reproduction.** `probe-3.txt` D2.* (both systems, both versions) and browser QA5. Declare "Subtitle" with "Always
  supplied" unchecked and no example value; bind a text to "Welcome " + Subtitle. The example cannot be drawn
  ("template.children.1.text.$concat.1: a $concat part evaluated to nothing"); the canvas calls it "Not shown: it breaks
  a design rule" and the Checks tab "A design rule refuses it: expand", with advice to add what the rule asks for in
  Structure (that wording is the existing checks display, now reached by A4's own flow); the remaining-authoring list
  says only that the draft cannot be drawn as its first example gives it. A lone optional
  number fails the same way. Give every example a value and the checks pass; the field is still described to agents as
  `required: false`, and a call without it is refused at the expand stage.
- **Expected.** Behaviour as the runtime specifies (it is), said in the designer's words, so a field declared optional
  is not silently required by the text that shows it.
- **Consequence.** Designer: a technical failure with no guidance. A5: the description says optional, the template
  requires it; fails closed (no wrong surface), but an agent following the description is refused.
- **Introduced by A4** in reach (optional declarations without values, numbers written as `$concat`); the semantics are
  inherited.
- **Smallest correction.** Words, no runtime change: when an optional field is joined with other text or shown as a
  lone number, say so where it is chosen or in the remaining-authoring list ("“Subtitle” is not always supplied, but
  “…” cannot be drawn without it: give it a fixed fallback, make the text show it alone, or declare it always
  supplied"), and give the expand failure plain words under checks. Whether to offer a fallback control is a later
  decision.

## 15. Optional findings

- **O1. Item names in use are not avoided.** `data-fields.ts:425` (`itemNameFor`) checks declared names only; lists `X`
  and `XItems`, or a new list beside an inherited `$each` whose item name its singular matches, share an item name, and
  a move between the two repeats re-targets the reference with nothing unresolved (`G.item-name-collision`). Visible on
  the canvas at once; needs unusual naming. One line: add the definition's loop names to the taken set.
- **O2. A removal way that cannot be taken, for inherited `$map` content.** "Select each one and choose other text
  under “What it shows”" is given for "the items of a metadata list", which the content editor cannot edit
  (`E2.what-it-shows-reach`). Only inherited definitions hold `$map`; the repeat's own way also applies there.
- **O3. Stop repeating after a reload** works without destroying the row (section 8), but the Inspector and the
  refusal mention only Undo or removing the row. One sentence would tell the designer.
- **O4. Approval while a declaration form is open** (section 9): the dialog could say that an unfinished data field is
  not part of the version, or Approve could wait for the form to close.
- **O5. Accented letters in names**: "Été" makes `eTe` (combining marks treated as separators). Shown before adding;
  cosmetic.
- **O6. Focus after "Used by"** falls to the page body (pre-existing `selectElement` pattern, new entry point).
- **O7. The content editor's fixed-text hint** ("add a data field under Details") also shows when the draft has fields
  but none that text can show (only true-or-false, or only a list outside its repeat).

## 16. Limitations and deferred decisions, classified

| Item | Classification |
| --- | --- |
| No editing a declared field in place | Bounded A4 limitation, recorded (A4.md 17); recovery is remove-and-declare while unused |
| Declaration and removal not undo steps | Bounded; history stays coherent and refuses stale steps (section 7) |
| No Stop repeating control | Bounded; a non-destructive path exists (O3) |
| One-level repeat | Bounded; refused with words |
| shadcn/ui table-cell bindings | Future product decision (A4.md 17); the report is honest |
| Boolean-to-text | Bounded editor limitation; the runtime's `$case` can represent it and is kept intact |
| One-state coverage for actions and typed inputs | Bounded, inherited from A3, now said in a coverage sentence |
| Native shadcn/ui typed input | Future decision before A5's scenarios (A4.md 17) |
| A3's unknown-intent refusal dialog | Inherited (A3's code), recorded |
| Real Safari, iOS, VoiceOver | Not validated by the implementer or by this review (Chromium only) |
| Repeating a row with a declared action | Acceptance defect in words (S1); the capability gap itself is bounded |
| Optional field joined with text | Acceptance defect in words (S2) |

## 17. Second identity check

Repeated immediately before this verdict was written down (`evidence/results/identities.txt`). Nothing moved: PR #190
is open, draft, mergeable and clean, head `c9d4073f910fb13a3299f77beac3c3428a368535`, base
`3f1bc85a5bfbb8a41fb76ad647c36c780fa6ad18`; `origin/main` and the branch are at those commits; the only workflow run for
the head is 49161982038 (attempt 1, success: `protocol-p0` and `test` success, `production-hosted-ai-off` skipped).

## 18. Discrepancies, own errors and limits

- **Implementer's claims that did not hold**: A4.md's "the existing way through with the existing controls" (S1). Every
  count and result otherwise matched the logs and the reproductions.
- **Own probe errors, corrected before conclusions.** Every FAIL line in `results/` is accounted for here.
  Probe 1 tested a boolean's text value under the reserved name `b` (re-run as `flagB`, `probe-5.txt`). Probe 2's six
  `D.shadcn.*` FAIL lines picked shadcn/ui table text the editor cannot set (re-run on editable text in `probe-3.txt`
  D2.*, all PASS). Probe 2's six `F.astryx.*.items-*` FAIL lines looked for the wrong emitted id (re-run in F2.*, all
  PASS). Probe 3's four `D2.*.fallback` FAIL lines were contaminated by the same draft's earlier optional binding, which
  already made it undrawable (re-run alone, D3.*, PASS). Probe 2's `E.refused-writes-nothing` compared storage the Sample
  had not written yet (re-run on the UI's dry-run path, E2.*, PASS). Two FAIL lines are not errors but the findings'
  record: `F3.declared-again` is S1's re-declaration that the loader refuses, and `W.declared` failed only because
  inserting the button had already declared its repeated action ("This element already sends an action"); its checks
  pass and each item draws its own button, which is the working path S1 describes.
- **Own browser-run errors.** The first QA run waited for a "Run checks" control that a freshly converted draft does not
  show, and chose the placeholder option of the Move menu; I stopped that run during QA3 and re-ran QA3 to QA6
  (`qa/qa-run.txt`, `qa-run2.txt`). QA6's first run selected the page title instead of the button, so its
  `action-form-buttons` was `[]`; it was re-run (`qa-run3.txt`). `qa/qa-results.txt` keeps every line in run order, so
  QA3 at 0.9.1 and QA6 appear twice; the later lines are the ones reported. The `QA5.canvas` note is empty because the
  locator read the wrong element; the canvas wording in section 9 is read from `shots/qa5-01…`.
- **Environment.** The repository pins a different Playwright than the container's browser, so browser runs used
  `executablePath: /opt/pw-browsers/chromium`. Chromium only; no Safari, iOS or screen reader. No model, no network
  beyond GitHub's API for the PR, run and logs.

## 19. Evidence

`evidence/SHA256SUMS` covers every file below.

- `probes/a4-review-probe-{1..6}.test.ts`: the reviewer's vitest probes (run from the candidate's workspace; not part of
  the candidate).
- `results/probe-{1..6}.txt`: their PASS / FAIL / OBS lines. `failing-first-2cc8df3.txt`: every failing-first test and
  why it failed. `artifact-isolation.txt`: both default builds compared. `identities.txt`: the second check.
- `ci/ci-extract.txt`: the CI totals and the protocol-p0 tail, with the sha256 of the fetched logs.
- `qa/a4-review-qa.spec.ts`, `qa/playwright.a4-review.config.ts`, `qa/qa-results.txt`: the browser scenarios and what
  they recorded (`qa-results-run1.txt` is the first run's copy; `qa-run*.txt` are the runner's output). `shots/`: their
  21 screenshots. The spec's helpers are copied from the candidate's `e2e/composer-a4-data-fields.spec.ts`; to re-run
  it, place the config at the candidate's root and the spec under its `e2e/`. The probes run from the candidate's
  `apps/composer/experimental/workspace/`.
