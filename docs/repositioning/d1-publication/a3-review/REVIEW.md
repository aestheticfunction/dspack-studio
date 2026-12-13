# A3, screen-to-composition conversion: independent acceptance

**Verdict: TARGETED REVISIONS REQUIRED on `7699d702c82b58c13d6e5472c9d4f6db59d5b9c2`.**

No blocking finding. The conversion, its refusals, I1, D1, governance, storage, provenance and artifact isolation
all held under independent test, and no architectural or product-owner decision is needed. Two defects in the
Inspector's "Left for you to author" list fail checks this review was asked to make (section 9): a line clears
when its condition is not resolved (S1), and one aggregate line clears when only part of it is done (S2). Both are
in one function added by A3 and are a few lines each. Two wording findings (S3, S4) are worth taking in the same
pass. Nothing else needs to change, and only the revised lines need re-verification.

Classes used here: **blocking** = must not merge, and the correction would need the capability re-accepted;
**should-fix** = correct by a targeted revision before merge, re-verified narrowly; **nit** = the owner's discretion.

This was a read-only review. Nothing in the candidate was changed; nothing was merged or deployed; no model was
called. Scratch worktrees and reviewer probes were used and are preserved under `evidence/`.

## 1. Identities, verified before anything else

| Identity | Stated | Found |
| --- | --- | --- |
| Repository | aestheticfunction/dspack-studio | same |
| PR | #189, draft | open, draft, mergeable; 11 commits, 92 files |
| Candidate | `7699d702c82b58c13d6e5472c9d4f6db59d5b9c2` | PR head, same |
| Main baseline | `afe90c16ce7262050c32153957435e099c4978ca` | PR base and merge-base, same |
| Branch | `claude/loving-euler-nacx4l` | same |
| Exact-head CI | 49083282909 | pull_request event, head sha the candidate, attempt 1, success |
| Emitter / generator | 0.10.0 / 0.7.1 | installed in the Composer at those versions; no manifest or lockfile change |

CI jobs: `test` success, `protocol-p0` success, `production-hosted-ai-off` **skipped** (it runs only on a push to
main). `protocol-p0` is `continue-on-error`, so its log was read rather than its colour: it ends "baseline unchanged"
with every control ok (`evidence/results/ci-extract.txt`).

## 2. External skills and methods

Read as text only, from fresh clones. Nothing from them was installed or executed; no telemetry, no binaries, and
none of their multi-model steps (outside voice, council, arena and the like) was used.

| Pack | Revision read | Used for |
| --- | --- | --- |
| gstack | `83f77630a43f4c6cf9e89632433fa755d603914b` | `review` with `review/gate-integrity.md`: every changed assertion in the four older journeys and in the failing-first tests was asked "does this relaxation silence the failure it was added for, or is it justified by a decision visible in the diff?". `review/specialists/security.md` and `testing.md`: the sentinel and storage-failure probes. `qa-only`: findings stated as observed / expected / evidence, no fixing. `design-review` and `plan-design-review`: the designer walk in section 8. `ship`: "no completion claims without fresh verification evidence"; a pass is the summary line, not exit 0 |
| pstack (cursor/plugins) | `67f6abcbeaa4b549c30f7fd7074424b3f747dcab` | `blast-radius` ("look where grep stops"): the default-artifact dependency path, and the remaining-needs function read past its own tests. `principle-prove-it-works` and `principle-test-behavior-not-implementation`: every outcome here comes from the real emitter, loader and governed check, not from the candidate's helpers. `tdd`: the failing-first reproduction |
| tstack | `1b7c50ecfdd85154180fa0282a75a7f635ea451e` | `full-stop`: the stop conditions for this review (read-only; stop at the report) |

The implementer's record cites gstack at `f1f2864…`; the pack's head has since moved. Immaterial.

## 3. Architecture and scope: holds

- **Deterministic, no model.** `convertScreen(screen, facts)` in `packages/composer-core/src/compositions/conversion.ts`
  is a pure function; two plans of one screen are JSON-equal. Nothing on the path calls a model or the network.
- **Separation.** Core function; workspace side (`planConversion`, `storeConversion`, `conversionNeeds`) in
  `apps/composer/experimental/workspace/conversion.ts`; the dialog and panels are thin callers.
- **Reuse.** A converted draft goes through the existing loader, the existing governed check and the existing
  approval. `load.ts`, `schema.ts` and every file under `apps/authority/src` are unchanged. No second composition
  language and no validation bypass: a plan that does not load is not offered.
- **Unchanged:** every `package.json`, `pnpm-lock.yaml`, workspace file, tsconfig, workflow and wrangler file;
  `COMPOSITIONS_RUNTIME_VERSION` (`r1a-3`); the prepared-gates lock (`038449ff…` "matches its lock" locally and in CI);
  the confirmation registry (file hash equal to main's).
- **A1 structured provenance intact.** `example-source.ts`, `provenance.ts`, `screens.ts`, `example.tsx` and
  `state.tsx` are untouched; A3 only reads `exampleSourceOf`.
- **F2 carry-forward is documentation only** (`4519419`, `2b8fee8` touch `docs/` alone). F2 was not reopened.
- **Block promotion intact**; a block-built screen gets the block refusal and "From a block…".
- **No A4.** No data-field, list or repeat authoring was added.
- Non-document changes are 25 files, all under `apps/composer/experimental`, the conversion files in composer-core
  (plus one export line), `e2e`, the experimental Playwright config, the default-artifact marker list and one
  authority test.

## 4. Tests run independently

| What | Result |
| --- | --- |
| `pnpm build:contracts` | exit 0 |
| composer-core | 1,066 passed (53 files) |
| Composer | 1,397 passed (88 files) |
| authority | 421 passed, 3 skipped (41 files); prepared-gates artifact matches its lock |
| `pnpm -r typecheck` | exit 0 |
| Default build at the candidate and at main | both exit 0; "30 files clean of 104 markers" / "of 98 markers" |
| Experimental build at the candidate | exit 0 |
| Reviewer probes (two vitest files through the real emitter, loader, governed check, approval, eligibility and storage) | ran to completion; results in sections 5 to 9 |
| Browser, the candidate's own specs on the experimental artifact: A3 at A2UI 0.9.1 and 1.0, the four updated journeys (`v41`, `v5-journeys`, `v6b`, `v6-close`), block promotion, A1, F2 at both versions | **183 passed, 2 skipped, 0 failed** of 185 (A3: 12 at each version; the two skips are F2's own phone-width tests, which that spec skips at A2UI 1.0); `evidence/results/browser-regression.txt` |
| Browser, seven exploratory reviewer sessions (A to G), Chromium | completed; notes in `evidence/qa/` |
| Failing-first | reproduced, below |

All counts match the implementer's record. Broad regression beyond this rests on the exact-head CI, whose log shows
843 passed and 5 skipped on the experimental suite with nothing flaky or retried, 120 on the default smoke, 90 agent,
59 local, the S3 interop and the V5 budget lines.

**Failing-first** (`evidence/results/failing-first.txt`). The tests at `0c2a5e9` over its stub: 37 of 37 fail. With
`4b54755`: 37 pass. The candidate's 41 tests over the stub: 41 fail. When the implementation landed, the tests were
edited in five places; each edit asserts the same or more (a result shape, one sentence's wording, two richer
objects, one added assertion). Nothing was loosened or skipped. The later rules (unique name, the draft-later words)
share a commit with their implementation, so their order cannot be read from history; laid over the prior
implementation they fail (5 observed, against "1 and 3" in the record: the fifth is an existing test that the
commit extended).

**The workspace, authority and browser tests** were written with their implementation. Their strength is good: the
workspace tests go through the real pipeline and assert stored bytes; the browser tests assert storage as well as
text. The authority test works at the registry (`contractFor`), not through execution, which is proportionate
because execution is unchanged. One test enshrines the behaviour in S2.

**The four older journeys.** Each lost only its assertions about the former bridge (the prefilled New composition
form and the "nothing about conversion" negatives) and gained the dialog path. Their other coverage (Used-in links,
axe, the tour text, the inert artboard) is still there and still passes. The removals follow CONVERSION.md section 6,
which replaces the bridge's link, so they are authorized by a decision visible in the diff.

## 5. The conversion matrix, reproduced

Through the real pipeline, with the packaged examples, at A2UI 0.9.1 and at 1.0. The two versions gave identical
outcomes.

| Design system | Draft, checks pass at once | Draft, authoring needed first | Refused |
| --- | --- | --- | --- |
| Astryx (6) | 5: book-consultation, recipe-creator, support-ticket-triage, signup-basic, plan-comparison | 1: delete-project-confirmation | 0 |
| shadcn/ui (14) | 2: support-ticket-queue, orders-table-loading | 6: delete-account-confirmation, delete-project-confirmation, order-detail-summary, invite-teammates-dialog, customer-context-sheet, import-run-status | 6: three by the rules, two for radio-group, one for shared ids (Tabs) |

As reported. Three different things, kept apart:

1. **A draft can be made**: 14 of 20.
2. **Its checks pass as made**: 7 of 20.
3. **It is fit for an agent task**: none of the 7, as made. Every text is fixed and the data is empty; no action
   carries a typed value; three of the seven (support-ticket-triage, support-ticket-queue, orders-table-loading)
   declare no input and no action at all. The dialog and the Inspector say the first two of these facts in words.

Mapping rules, each observed on every draft made: a unique id and name (a collision gives "Name 3" / `name-3`; a
name is cut at 80 on a word, an id at 40; a name with no letters gives `composition`); version 1, draft; empty
parameters and data; one always-state whose template is the screen's root, JSON-identical, with the intent as its
purpose; typed inputs only on an Astryx `text-input` with an id, limit 120 unless the contract gives one, `sensitive`
when drawn as a password; actions on a button or alert-dialog with an id that is seen to send, named by its id, with
no `carries`; an alert-dialog's action `consequential`; one example, "As kept from Build", data `{}`, expected to be
shown. The contract-limit and date-fixture rules can only be exercised with fixture contracts, as the record says
(the packaged contracts declare no limit, and their rules refuse a date field before conversion sees it).

Refusals, each exercised, each leaving storage untouched: a block-built screen; a screen that fails the rules now;
radio-group; shared or slug-alike ids; an undrawn action-bearing part (a button inside a shadcn/ui Tabs panel).

Repeated conversion gives separate drafts with their own ids (`x`, `x-2`, `x-3`); opening the dialog writes nothing;
two dialogs planned before either makes: the second is refused, not overwritten. An example must be copied first
("Make it my screen"), and the copy's structured source travels into the record. A journey offers no conversion; a
screen in a journey converts and its journeys do not change.

## 6. I1 and D1: accepted

**I1.** For shadcn/ui the `input` nodes are carried as drawn, no typed input is declared, and each is listed under
"Drawn, but not sent" with "what is typed in it is not sent. A text field from this design system cannot take typed
input in a composition yet." Eligible actions are still declared. No text anywhere says a value is validated or
transmitted. **Delete project** specifically: the field labelled "Type the project name to confirm" is listed as not
sent; inputs and actions are both empty; nothing in the dialog, the draft or the Inspector states or implies that
typing the name is an enforced prerequisite. The label itself is the screen's own fixed text, carried unchanged, and
the "not sent" line names that field by that label. Native shadcn/ui typed input was not added.

**D1.** The packaged Tabs example is refused, naming "overview", "activity" and "access". Fixtures: two buttons with
one id, a duplicate on non-action parts, an input and a button sharing an id, and ids that slug alike are all
refused. In each case nothing is renamed, removed or namespaced; no draft and no record is written; the screen and
the journeys are byte-identical before and after; and a refused plan cannot be made by calling the make step
directly.

## 7. Governance and sensitive data: holds

- Conversion writes a draft and a provenance record. It writes no approval, no version, no publication status and
  no authorization record.
- Approval without the draft's own passing check is refused; a check of another definition is refused; a passing
  check allows approval of that exact identity only. Approved definitions stay immutable.
- Nothing in check, approval or eligibility reads the conversion record. Removing or corrupting it changes none of
  them.
- The confirmation registry is byte-identical to main's and gains no entry.
- **Consequential actions.** An alert-dialog with an id becomes a `consequential` action; the editor refuses to
  remove that flag. A converted draft is not eligible. After an explicit approval with its own passing check it is
  still not agent-runnable: the authority issues a surface with a consequential action only under a reviewed
  confirmation contract matching task, composition, version, hash, state and action, and there is none. Approval
  does not bypass that. The approve dialog says so: "This screen commits something. This approval does not cover a
  review of its confirmation step."
- **Why the report has no "the confirmation needs its own state" line.** Under today's governed check a
  consequential action in the single always-state passes. The requirement that actually gates agents is the reviewed
  confirmation contract, and the report says that instead ("Agents cannot run … until its confirmation step is
  reviewed"). The omission is accurate for the current rules.
- **Password fields.** An Astryx password `text-input` with an id is declared `sensitive: true`. Without the flag,
  approval would be refused by the existing safeguard, and the authority refuses private inputs to agents entirely,
  so the decision is the conservative one. The record's phrase "as the editor does" is imprecise: the editor's own
  declare step does not set the flag and then raises the issue; conversion applies the fix in advance (N6).
- **Sentinels.** A synthetic sentinel placed in a source screen's field appears in the draft only where the screen
  already had it (the template copy of the screen's own props). It does not appear in the conversion record, the
  report, the example data (`{}`), any action payload (no action carries anything) or the approval record. No new
  path for a typed password value was found.
- **Inherited, not introduced:** a password field without an id is reported only as "a text field without an id"
  (the existing safeguard reads fields with ids); a shadcn/ui `input type="password"` is not seen by the safeguard at
  all, which reads `text-input` only. Under I1 it declares no input, so nothing typed is sent. Both belong to the
  work that gives shadcn/ui typed input.

## 8. Storage and provenance: holds

The record is `conversions`, version 1, per project: `{composition, screen: {id, name}, project, at, surface:
{form: "sha256:loader-json/1", sha256}, source?}`. The digest was recomputed independently with Node's `createHash`
over `JSON.stringify(surface)` and matched.

| Case | Observed |
| --- | --- |
| Success | one draft, one record; a double-click on "Make the draft" still gives exactly one of each |
| Cancel, Escape, refusal | storage byte-identical |
| Record write fails | nothing written |
| Draft write fails | record rolled back; storage byte-identical when a conversions record already existed; an empty `conversions` key remains when none did (N4) |
| Draft write and rollback both fail | an orphan record is stored but is invisible to every reader, unrelated records are intact, and the next successful write drops it |
| Storage unavailable | "this browser's storage cannot be used, so the draft could not be kept"; nothing shown as made |
| Malformed record (unknown field, other digest form, short digest, bad date, duplicate composition) | the whole record is ignored; drafts still load; converting again preserves the bad bytes once under `.preserved` |
| Future version | reported incompatible, not read |
| A record naming another project, inside this project's store | accepted and shown (N5) |
| Discard a draft | only its record goes |
| Source changed / removed | "The screen it was made from has changed since." / removed wording; the draft is untouched |
| Legacy source provenance | a screen with only the old description sentence gets no `source` in the record; a structured source is copied |
| Repeat | separate drafts and records |
| Project isolation | the other project's bytes are identical and it sees none of these records |

The two-write sequence (record, then draft, with rollback) leaves no visible inconsistent state in any interruption
I could construct, and never touches another project's records. Recovery handles the orphan case safely; no new
storage design is called for. Editing the composition leaves the screen and the record byte-identical; editing the
screen leaves the draft byte-identical and only changes the standing sentence. Journeys and their advance-on actions
are byte-identical through conversion and through later edits.

## 9. Designer experience

Walked in Chromium at 1440 px and at 390 and 360 px, first without reading the dialog's code. Not validated: Safari,
iOS, VoiceOver or any other screen reader.

**What works.** Conversion is found under Reuse on a kept screen, with one sentence saying what a composition is.
An example says to make it a screen first. The report's four groups read in a sensible order. After making, a status
notice names the draft and says the screen is unchanged; the composition's Inspector shows where it came from, when,
and that this "is a note of where it came from, not part of its approval"; the screen says a composition was made
from it and links to it. A second conversion is offered as "Make another draft" beside "Open …".

**Keyboard and layout.** A native modal dialog, labelled and described. Focus starts on Cancel; Tab stays between
the dialog's two controls and never reaches the page behind; Escape and Cancel close it without writing; focus
returns to the Reuse entry. At 390 and 360 px there is no sideways scroll, "Make the draft" stays in view at the top
and at the end of the scroll, both buttons are 44 px tall, and the last line is not covered by the footer.

**Checks, authoring, approval, fitness.** Mostly distinguishable, and each surface is individually true: the
header says "Draft · checks pass"; the Checks tab says "Passing checks does not approve it."; the approve dialog says
"It stays in this browser, for this project. Nothing is published, and no agent gets anything."; "Left for you to
author" carries the remaining work. On the supplied signup screenshot the wording is sufficient: the draft passes,
approval is offered, and the same panel says no action sends the typed values. I do not recommend any stricter
approval rule. Two things weaken the distinction: the list is the only place that speaks to fitness, it is hidden
while an element is selected, and it has the defects S1 and S2; and the approve dialog does not mention that items
are still listed (N1, wording only).

**The Parameters sentence** is inaccurate for a converted draft (S3).

**The refusal dialog** states its reason well and says nothing was made. Its next step is weak (S4).

**Text weight.** The report is long but ordered, and I found no comprehension problem that calls for a redesign.

## 10. Remaining needs and the A4 boundary

The Inspector's list is recomputed from the current draft on each render and is not stored. Giving a part an id,
declaring an action, connecting a typed field and changing a limit were each exercised, in probes and in the browser.
A limit line is per field and clears per field. The list is shown only for a draft with exactly one state, which is
accepted. The absence of data-field authoring is said plainly: "a draft cannot be given data fields yet."

Two cases are not truthful enough (S1, S2 below).

**For A4.** (a) Track "sent" per typed field and per action, not as one flag; S2 is the minimum of this. (b) The
"Every text is fixed" line depends only on `data.length`; once fields can be bound it should name what is still
fixed. (c) "Rows drawn one by one" is where list and repeat authoring attaches. (d) The list should survive a second
state, or say why it is gone. (e) A limit set back to 120 on purpose is still attributed to the conversion; a
"reviewed" mark would need a stored fact, which the record deliberately does not hold. (f) The record accepts an
entry naming another project; tighten if records ever travel between projects. (g) shadcn/ui typed input, and with
it the password safeguard for `input`. None of this was implemented or should be in A3.

## 11. Artifact isolation: holds

The default artifact was built independently at the candidate and at main (`evidence/results/artifact-isolation.txt`).

- 30 files each. Every application chunk, stylesheet and media file is byte-identical between the two. Three small
  entry chunks (530 to 3,559 bytes, no application code) differ only in webpack's numeric module ids, and the two
  HTML files and `index.txt` differ by build id and those names. I built in two directories, which is the likely
  cause; I did not isolate it further. The record's "byte-identical except the build id" is consistent with this.
- Sixteen A3 strings (UI text, test ids, the storage key, the digest form, the example title) were searched in the
  generated assets: none in the default artifact, all present in the experimental one.
- Dependency path: nothing under `apps/composer/app` or `src` changed. Every A3 module is under
  `apps/composer/experimental`, reached only through dynamic imports behind the literal
  `NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1"`. The core conversion module is imported only from there and from tests.
- Local-only isolation is from CI: "out-local carries all 4 runner markers; out-experimental carries none".

## 12. Findings

**Blocking:** none.

**Should-fix**

- **S1. A "left to author" line clears when its condition is not resolved.**
  *Observed:* give a button an id without declaring its action (or remove an action's declaration). The button's
  line leaves the list, and when no part without an id remains, "Its checks cannot pass…" leaves too. The governed
  check still fails ("component 'b0' dispatches 'b0', which state 'record-detail' does not declare"). On
  order-detail with both buttons given ids and neither declared, the list shows only the fixed-text, rows and
  wireframe lines. A dialog given an id but not declared is already listed as if declared.
  *Expected:* CONVERSION.md section 10: "a line goes when the designer has resolved it."
  *Cause:* `conversionNeeds` (`apps/composer/experimental/workspace/conversion.ts:258`) re-runs the conversion on the
  draft and filters the inputs by what the draft declares, but not the actions.
  *Mitigation seen:* the header says a check fails, no approval is offered, and the canvas names the fix ("select the
  button and declare what it sends"). So no wrong approval follows; the list alone is misleading.
  *Evidence:* `evidence/results/probe-2.txt`, `evidence/shots/C4-ids-given-not-declared.png`.
- **S2. "No action sends what is typed yet" is all-or-nothing.**
  *Observed:* on the signup draft, let "Create account" send the name only. The line disappears; nothing says the
  email is still unsent; the checks pass and approval is offered. The same happens when a field's declaration is
  removed while the field is still drawn.
  *Expected:* the line should not go until every typed field is sent by some action, or it should name the fields
  that are not. That stays an aggregate and does not anticipate A4.
  *Cause:* `sendsTyped` is `actions.some(a => a.carries.length > 0)` (same file, line 277). The candidate's own test
  asserts the current behaviour and would change with it.
  *Evidence:* `evidence/qa/G.txt`, `evidence/shots/G-one-of-two-carried-list.png`.
- **S3. The Parameters sentence contradicts the list above it.** For a converted draft the Inspector shows "Every
  text is fixed…" and, in the same panel, "This composition declares no parameters: everything it shows comes from
  its data." The data is empty and everything shown is fixed text. The sentence is older than A3
  (`apps/composer/experimental/workspace/editors.tsx:92`) and was true of the compositions that existed then; A3
  makes the false case routine. A wording change for a composition with no data is enough.
  *Evidence:* the same screenshot as S2; the committed `03-draft-in-compositions.png`.
- **S4. The refusal's next step is not a step.** "Open this screen" only closes the dialog, because the one way in
  is from that screen. For shared ids the words "Open this screen. Nothing is renamed for you." suggest the designer
  can rename the ids there; for the packaged Tabs example the ids come from how the design system draws Tabs, and
  nothing in Build changes them. The radio-group refusal names an internal code ("C5c"). These words follow the
  accepted specification, so this is a wording decision for the owner and carries less weight than S1 and S2: say
  plainly when a screen cannot be converted as the design system stands, and drop or rename the no-op button.
  *Evidence:* `evidence/qa/D.txt`, `evidence/shots/D-tabs.png`.

**Nits**

- N1. The approve dialog could say that items are still listed for authoring. Wording only; no rule change.
- N2. The same group is headed "Before it can be approved" in the dialog and "Before agents can use it" in the
  Inspector, and the "Agents cannot run…" line sits under the approval heading.
- N3. Converting a copied example twice names the second draft "… 2 2".
- N4. A failed first conversion leaves an empty `conversions` key; "put back as it was" is slightly more than is true.
- N5. A record that names another project is accepted inside this project's store.
- N6. Record inaccuracies: the hosted-AI-off check is said to have run on the PR head, and it was skipped there by
  design; "sensitive, as the editor does"; "1 and 3 failing" (5 observed).
- N7. A limit set back to 120 by the designer is still attributed to the conversion.
- N8. The blank-prefill branch of `startCompositionFrom` now has one caller ("From a block…"); worth a look for a
  dead path.
- N9. The Checks tab's generic sentence for a refused example ("attach Add what the rule asks for…") is older copy,
  now reached more often.

## 13. Reported against observed

| Reported | Observed |
| --- | --- |
| Matrix: Astryx 5 / 1; shadcn/ui 2 / 6 / 6, both versions | same |
| Unit counts 1,066 / 1,397 / 421 + 3 skipped | same |
| Experimental browser 843 passed, 5 skipped | same, from the CI log |
| Default artifact clean of 104 markers | same; also clean of UI strings the marker list does not hold |
| Default artifact byte-identical to main's except the build id | all application assets identical; three entry chunks differ by module ids across my two build directories |
| 37 failing first | same |
| "1 and 3 failing" for the later rules | 5 when laid over the prior implementation; order not recoverable from history |
| Hosted-AI-off check ran on the PR head | skipped on pull requests by the workflow's design |
| Passwords declared sensitive "as the editor does" | conversion sets the flag in advance; the editor does not |
| Rollback puts storage "back as it was" | true except an empty key on a first conversion |
| "A line goes when the designer has resolved it" | not for actions (S1); the typed-values line goes early (S2) |
| Heading "Before agents can use it" in both places | the dialog says "Before it can be approved" |

## 14. Limits

- Chromium only. No Safari, iOS, VoiceOver or other assistive-technology validation is claimed. Focus and Escape
  behaviour are those of the native dialog in Chromium.
- The contract-limit and date-fixture rules were verified with fixture contracts only; no packaged example reaches
  them.
- Consequential-action execution was verified by reading the unchanged authority code and by registry-level tests,
  not by issuing a surface through a running authority.
- The whole experimental browser suite was not re-run locally; its result is taken from the exact-head CI log.
- Every browser session logged one "Failed to load resource: net::ERR_CONNECTION_REFUSED" before any A3 control was
  used. It is not attributed to A3 and was not traced.
- My own slips, corrected during the review: two probe fixtures were first refused by the design system's rules
  before reaching the case under test; one browser script waited on a test id that does not exist; one probe built a
  legacy-source fixture that the reader did not recognise, so that row rests on the code path and the candidate's
  own test.

## Evidence

`evidence/probes/` holds the reviewer's probe and browser scripts as text. `evidence/results/` holds their output, the
unit-suite summaries, the failing-first record, the artifact comparison and the CI extract. `evidence/qa/` holds the
notes of browser sessions A to G; `evidence/shots/` holds twelve screenshots from them. `evidence/SHA256SUMS` lists
every file.
