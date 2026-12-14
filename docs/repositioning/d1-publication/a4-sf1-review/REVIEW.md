# A4: final targeted independent acceptance of SF1

**Verdict: ACCEPT. Ready for product-owner merge authorization.**

| | |
|---|---|
| Candidate | `73a5b8f1db46fa167f44c6aef9f8bf75aa6e0cde` (PR #190, draft, branch `claude/confident-babbage-5so4qr`) |
| Previously reviewed head | `53ac540138005a8c097f0c2e805dbdeeef74b45c` |
| Main | `3f1bc85a5bfbb8a41fb76ad647c36c780fa6ad18` |
| My corrections review | `0262839` ([../a4-corrections-review/REVIEW.md](../a4-corrections-review/REVIEW.md)) |
| Exact-head CI | Run `49193867886`: test and protocol-p0 succeeded; production-hosted-ai-off skipped |
| Scope | SF1 and its immediate regression boundary only. S1, O1, O3 and O4 were accepted by the product owner and are not reopened. This is not a repeat of the A4 architecture audit |

| Finding | Disposition |
|---|---|
| **SF1** | **Corrected.** An example is named as unable to be drawn only where the expander actually refused it, and the refusal traces to that use. Independently verified at function level, through editor operations on both design systems at both A2UI versions, and in the browser at both A2UI versions |
| Blocking | None |
| Should-fix | None |
| Optional | One observation on inherited S2 wording (section 10). It needs no further implementation or CI cycle |
| Inherited and deferred | Retained in the records as required (section 9) |

Evidence is labelled throughout as one of:
- **reproduced**: I ran it independently;
- **CI**: read from the exact-head logs;
- **inspection**: I read the code;
- **agent-reported**: the implementer's claim, not reproduced by me.

## 1. Identities

The identities were checked twice through the REST API, before any work and again before the verdict. They were the
same both times ([identities-first-check.txt](evidence/identities-first-check.txt),
[identities-second-check.txt](evidence/identities-second-check.txt)).

| | First (02:44Z) and second (03:10Z) |
|---|---|
| PR #190 | open, draft, not merged, mergeable, `clean` |
| PR head / implementation branch | `73a5b8f1db46fa167f44c6aef9f8bf75aa6e0cde` |
| PR base / main | `3f1bc85a5bfbb8a41fb76ad647c36c780fa6ad18` |
| Review branch (before this commit) | `02628394f557e0e2355e6a73bb5d2293cf6d3cae` |
| Run `49193867886` | `pull_request`, attempt 1, success, head `73a5b8f`. It is the only run for this head |
| Jobs | test `151335117327` success; protocol-p0 `151335117633` success; production-hosted-ai-off `151335119220` **skipped** (it runs on push to main only; not claimed as run) |

**My previous review was preserved unedited in `a5276b5`** (reproduced,
[preserved-corrections-review-check.txt](evidence/preserved-corrections-review-check.txt)):
- The `a4-corrections-review/` tree is `765e98ac04c79ceb87e8cbfd888b5b7168aa54ac` at `0262839`, at `a5276b5` and at
  `73a5b8f`.
- The folder has 68 tracked files, and its `ls-tree -r` listing is identical at all three commits.
- `a5276b5`'s parent is `53ac540`. It touches nothing outside that folder.
- `SHA256SUMS` has 66 entries, and `sha256sum -c` gives 66 OK at `73a5b8f`.
- The first review's tree (`a4-review/`) is unchanged.

**Read:**
- A4.md section 21, in full;
- ROADMAP.md section 7.21;
- the amended CONVERSION.md row;
- the diff `53ac540..73a5b8f`: commits `a5276b5`, `9c7ea0e`, `665279a` and `73a5b8f`.

## 2. Method and skills applied

The three external skill packs were read as text only, at the revisions recorded in the earlier reviews. Nothing was
installed or executed, and no other model was invoked.

| Pack (revision) | Methods used here |
|---|---|
| gstack `a3f7389b675ded2cd8de088c7cf67f5f03cdb193` | `review/checklist` gate integrity (no new gate; approval unchanged); `blocker-gate` (blocking needs a gate, data or governance consequence); `edge-case-audit` (the strict sweep's constructs); `qa-only` (browser journey with ordinary controls); `worst-case` (unrelated refusal, untraced refusal) |
| pstack (cursor/plugins) `67f6abcbeaa4b549c30f7fd7074424b3f747dcab` | `blast-radius` (scope diff against protected surfaces); `tdd` (failing-first at `9c7ea0e`, and running the rejected trial correction against the new tests); `prove-it-works` (browser at both versions, and the governed host); `test-behavior-not-implementation` (classifying each failing-first test and the six wording assertions); `attack-the-premise` (whether the trace and the runtime can disagree) |
| tstack `1b7c50ecfdd85154180fa0282a75a7f635ea451e` | `full-stop` (stop after the verdict); `full-send` proof section (sections 5 to 8) |

## 3. The correction, by inspection

**Before.** `optionalStanding` (`apps/composer/experimental/workspace/conversion.ts`) added every example whose data
lacked the path in the use's selected state. It did so whatever the expansion's outcome, then also added the traced
use.

**Now.** For each example the function:
1. skips examples meant to be refused, examples whose data does not validate, and examples whose state cannot be
   selected;
2. calls `expandInstance` with the example's data and requested state, which is what the governed checks run;
3. if the expander refused at the expand stage, asks `missingValueOf` to trace the refusal;
4. adds a claim keyed by `state key slot path` only when the trace succeeds.

The absence shortcut and its `absent` helper are gone.

**The trace is the expander's own refusal.** `missingValueOf` (`apps/composer/experimental/workspace/data-fields.ts:194`)
works as follows:
- It parses the template path from the expander's message `… a $concat part evaluated to nothing`.
- It selects the state with the same `selectState(c, data, requested)` that `expandInstance` uses.
- It calls core `missingValueAt`. That walks the path from the selected state's template, tracking the element, its
  slot, enclosing `$each` loops and `$map` loops. It requires the refused part to be a bare `$prop`, and resolves the
  field through the item scope in effect there.
- It returns null unless a declared field is found.

`expandInstance` stops at its first refusal, so at most one use per example can be claimed. That use is the one the
runtime refused.

**Untraced refusals produce no claim.** These include:
- `$case` with no default;
- an id built with `$concat`;
- a part that is not a bare `$prop`;
- a reference naming nothing declared;
- emit-stage and other non-expand refusals.

Only optional, non-bare use ids are read back into `missingIn`, so nothing else can be named. Where exact attribution is
unavailable, the existing generic wording stands (I3). That is the honest outcome the authorization preferred.

**Agreement between the surfaces.** The same function decides all three:
- The **Checks** tab (`library.tsx:3292`) and the **remaining-authoring list** use the example's own data and state,
  which is what `checkVersion` expands.
- The **canvas** (`library.tsx:801`, `:3866`) traces with the state the designer has selected (`prefs.state`). That is
  the same state it draws with.

Each surface therefore explains what that surface drew. This state handling predates SF1.

**Wording (N3, tied to SF1).**
- `dataWords` in core `conversion.ts` now says “A use that draws that text without a value is refused.”
- `optionalNote` in `template-editing.ts` now says “An example or a use that draws this text without a value cannot be
  shown.”
- Both are true beside an example that draws without the value. Neither creates a condition.

**No new gate (inspection, then reproduced in sections 5 and 7).**
- `conversionNeeds` remains informational.
- `approveVersion` still requires a current passing check and no interaction issues, as before.
- Nothing reads `optional[].missingIn` for approval or eligibility.

## 4. The eight properties asked for, with their evidence

All rows are reproduced.

| Property | Evidence | Result |
|---|---|---|
| A successfully expanded example is never described as unable to draw | Strict sweep: 35 variants that draw, across C1–C17 and U1–U9, each with **no claim**. Editor flow, steps B and D, on both systems at both versions. Browser steps B and D at both versions | Holds |
| An inactive branch causes no example-specific claim | C1 `none`; U4 `no-promo` claims the second element only, not the use in the untaken branch; C12 | Holds |
| An empty repeated list causes no example-specific claim | C2 `no-items-no-venue`; C10 `empty`; C11 `empty`; U1 `empty-list-subtitle-no-venue`; editor step B ×4; browser step B ×2 | Holds |
| A populated repeat that evaluates the missing value is attributed correctly | C2 `items-no-venue`, C10 `unnoted` and `second-unnoted`, C11 (`$map`), U8, U2. The editor flows name “Venue” and the example. Browser steps A and C name the example and Venue on the canvas, under Checks and in the list | Holds |
| An unrelated refusal does not blame an inactive or unevaluated field | U1 (Subtitle refused before an empty repeat): **Subtitle only**. U3 (`$case` refusal): **no claim**, and no Venue. My rejected trial rule would have added Venue in both (section 6.4) | Holds |
| Several missing values: the first refusal, then the next once resolved | C9: Subtitle, then Note, then Seats. U1: Subtitle, then Venue. U2 (repeat first): Venue, then Subtitle | Holds |
| Zero and other supplied values behave as before | C4, C5, C9 `all-zero`, U7 `zero`: drawn, no claim. The corrections probe's `E.*.number-zero` passes on both systems at both versions | Holds |
| General guidance remains without implying a failure | Editor steps B and D, and browser steps B and D. The guidance is under “Left for you to author” and nothing is under “Checks and approval”. When the example is refused, the claim is under “Checks and approval” instead | Holds |

**Selected state and template path identify the right field and element.** For every traced claim, the strict sweep
checks five things:
- the element at the refused template path, walked independently, has the traced `component` and `id`;
- the traced state is the state `selectState` chose;
- the claim's `path @ where` is exactly the one claim listed;
- the field is genuinely absent where it was evaluated (top-level, or in some list item);
- the Checks words name the same field.

The construct cases:
- **U5:** two states hold the same template path but different fields. The guard picks the state, and the trace follows
  it: Note in the base state, Subtitle in `promo-state`. A pinned request to the base state names Note.
- **C17:** a pinned state is traced.
- **C16:** the item alias shadows a top-level field, and the claim names the item field.

All 30 traced variants pass.

## 5. Independent function-level and editor-level probe

[`probes/a4-sf1-probe.test.ts`](evidence/probes/a4-sf1-probe.test.ts) produced
[`results/sf1-probe.txt`](evidence/results/sf1-probe.txt): **103 PASS, 0 FAIL, 9 OBS**. The 9 OBS lines are comparisons
with my rejected trial rule.

**The strict sweep has 71 lines.**
- C1–C17 are the preserved constructs from my corrections probe. U1–U9 are new.
- Each variant is drawn by `expandInstance` and must land in one of three outcomes:
  - drawn, with no claim (35);
  - refused and traced, with exactly that use claimed (30);
  - refused and untraced, with no claim and no specific words (4: C13 id join, C14 `$case`, U3 ×2).
- U6, a join on an undeclared field: refused, with no claim. It is built on a copy, because `editDraft`'s guard refuses
  to introduce a dangling reference.
- U9, an example marked `expect: "refused"`: not read.

**The editor flow is 32 lines.**
- It runs for Astryx `ex.signup-basic` and shadcn/ui `ex.support-ticket-queue`, at 0.9.1 and 1.0.
- It uses `declareDataField` and `repeatElement` through `editDraft` with its guard, then `applyContent`.
- It binds `<item>.label + " at " + venue` and steps through:
  - A: one item, no venue;
  - B: an empty list;
  - C: an item again, then two examples;
  - D: a venue supplied;
  - E: approval at the B data.
- At every step the remaining-authoring list matches the governed checks (`checkVersion`) and `instantiate`.

**Approval and immutability at the guidance-only state (step E).**
- Approval goes through the existing `approveVersion`, at the B data where guidance is shown and nothing is named.
- The approved definition equals the draft except for `status`.
- `editDraft` on the approved version is refused: “only a draft can be edited; create a draft first”.
- Through the governed host, `{slots:[]}` is shown, and `{slots:[{label}]}` is refused at `expand`. That is
  schema-valid data that cannot expand, as the A5 consideration says.
- With a venue, the host draws “x at Hall”.
- `describeComposition` still lists `venue` as `required:false`.
- The same holds on both design systems at both versions.

## 6. Regression evidence

### 6.1 My three original SF1 failing probes, re-run unchanged

The original `a4-corr-probe-1.test.ts` (sha256 `84ad12d5…`, byte-identical to the preserved copy) was run against
`73a5b8f` ([results/corr-probe-1-at-73a5b8f.txt](evidence/results/corr-probe-1-at-73a5b8f.txt)). Reproduced: **115
PASS, 4 FAIL**.

| Check | At `53ac540` | At `73a5b8f` |
|---|---|---|
| `C1.if-unrelated-condition.none` | FAIL (claim “note”, runtime drawn) | PASS (no claim) |
| `C2.top-level-optional-inside-repeat.no-items-no-venue` | FAIL (claim “venue”, runtime drawn) | PASS (no claim) |
| `C2e.no-items-no-venue` (through the editor) | FAIL (approval line beside passing checks) | PASS (`approvalLine: null`, checks pass) |
| `E.{astryx,shadcn}.{0.9.1,1.0}.joined-given` (4) | PASS | FAIL, wording only (below) |

Normalizing only the old guidance phrases, no other line's detail changes except one. C9's claims were all absent
values (`["subtitle","note","seats"]`, then `["note","seats"]`). They are now only the actual first refusal (`["subtitle"]`,
then `["note"]`), as section 4 requires.

### 6.2 The four wording failures, individually

Each `joined-given` assertion is a conjunction of five checks:
- the example draws “Welcome Ada”;
- the checks pass;
- no approval line names Subtitle;
- an authoring line names Subtitle as optional;
- that line contains the literal old phrase “A use that gives none is refused”.

The recorded detail of all four shows `approval: []` and an authoring line with the new words: “A use that draws that
text without a value is refused.”

I made a copy that changes **only that phrase**
([probes/corr-probe-1-adapted.diff.txt](evidence/probes/corr-probe-1-adapted.diff.txt); word diff
`[-gives none-]{+draws that text without a value+}`, one line, sha256 `4e3b6056…`). With it, all four pass, so the
other four conjuncts hold in each. Result: **119 PASS, 0 FAIL**
([results/corr-probe-1-adapted-at-73a5b8f.txt](evidence/results/corr-probe-1-adapted-at-73a5b8f.txt)).

The two runs have the same set of check ids, and only those four lines differ. The implementer's 119 is confirmed. The
original probe is preserved unchanged; the adapted copy is stored beside it.

### 6.3 Failing-first at `9c7ea0e`

`9c7ea0e` adds tests and evidence only; its diff contains no product code.

Reproduced in the workspace's `data-fields.test.ts`: **6 failed, 34 passed (40)**
([results/failing-first-9c7ea0e-workspace.txt](evidence/results/failing-first-9c7ea0e-workspace.txt)).

| Test (line) | Failure | Kind |
|---|---|---|
| Repeat over no items, 0.9.1 and 1.0 (858) | Named although it draws | Behavioural |
| Two examples (878) | Both named | Behavioural |
| Branch not taken (900) | Named | Behavioural |
| Another field's refusal (920) | Two claims (Venue too) | Behavioural |
| Guidance words (953) | Old wording | Wording (N3) |
| Zero for an optional number | Passes | Control |

**Browser failing-first** is agent-reported ([`a4-evidence/sf1/failing-first-browser.txt`](../functional/a4-evidence/sf1/failing-first-browser.txt)).
It shows 2 failed, at both versions. I did not re-run the browser spec at `9c7ea0e`.

### 6.4 The unrelated-refusal case, and my own previous recommendation

The implementer says my scratch correction would be defeated by this case. I applied my preserved trial diff
([../a4-corrections-review/evidence/probes/sf1-trial-correction.diff](../a4-corrections-review/evidence/probes/sf1-trial-correction.diff))
to `53ac540`, and ran `9c7ea0e`'s SF1 tests against it.

Reproduced: **2 failed, 5 passed** ([results/trial-correction-at-53ac540-vs-9c7ea0e-tests.txt](evidence/results/trial-correction-at-53ac540-vs-9c7ea0e-tests.txt)):
- line 920 fails with two claims instead of one (behavioural);
- line 953 fails on the old wording.

My strict-sweep comparison shows the same effect in 9 variants (the OBS lines):
- U1 and U2: an empty repeat plus an unrelated Subtitle refusal names Venue too;
- U3: a `$case` refusal names Venue;
- U4: the untaken branch's use is named;
- U8: an unrelated top-level Venue is named beside the traced item field.

**The correction I recommended in section 6.6 of my corrections review was insufficient**, and the implementer was
right not to use it. The candidate's rule (trace only) is the semantically correct one.

### 6.5 The six amended assertions (inspection)

In `665279a`, three are in the workspace `data-fields.test.ts` and three in `e2e/composer-a4-data-fields.spec.ts`:
- two notes before Apply;
- one authoring line;
- the browser note, authoring line and number note.

Each keeps its matcher (`toBe`, `toContain`, `toHaveText`, `toContainText`) and its full sentence. Only the clause
changes, from “gives none” to “draws this/that text without a value”. None was removed, loosened or skipped. The SF1
wording test also asserts that the old phrases are absent. **Not weakened.**

### 6.6 Suites and other probes

All reproduced at `73a5b8f`, with my probes moved aside.

| | Result |
|---|---|
| `composer-core` | **1,104 passed (1,104)**, 54 files ([results/unit-composer-core.txt](evidence/results/unit-composer-core.txt)) |
| Composer (`pnpm test`) | **1,462 passed (1,462)**, 90 files. That is 1,455 plus the 7 SF1 tests ([results/unit-composer.txt](evidence/results/unit-composer.txt)) |
| `pnpm -r typecheck` | Clean, 18 projects ([results/typecheck.txt](evidence/results/typecheck.txt)) |
| First review's six probes | 34 tests pass. **Output byte-identical** to the corrections review's re-run at `53ac540`, probe by probe ([results/rerun-first-review-probe-*-at-73a5b8f.txt](evidence/results/)). They cover reference integrity and the guard, guarded removal, approved-version immutability and provenance separation. Their FAIL lines are the ones recorded and explained in the first review, unchanged |
| **C1** | `PASS C1.two-dispatchers`: a typed field carried by an action that two buttons send is still reported as unsent |

## 7. Browser acceptance

Reproduced at A2UI 0.9.1 and 1.0, in Chromium, on the experimental build I made at `73a5b8f`. The spec is
[qa/a4-sf1-qa.spec.ts](evidence/qa/a4-sf1-qa.spec.ts) and its observations are in
[qa/qa-results.txt](evidence/qa/qa-results.txt). Both passed (2 passed).

The journey uses ordinary designer controls only:
- convert the kept “Open slots” screen;
- add “Slots” (item “Time”) and an optional “Venue”;
- select the first slot card and **Repeat for each item**;
- set the text to slot time, “ at ”, Venue;
- use **Edit this example**, the example editor's remove and add, the Venue box, **Run checks** and **Approve**.

| Step | Canvas | Checks | Left for you to author | Checks and approval | Approve |
|---|---|---|---|---|---|
| A: one slot, no venue | Refused at `expand`: “… This example gives none.” | fail; the Checks row names Venue | Only the inherited row note (I6) | “The example “As kept from Build” gives no value for “Venue”, so it cannot be drawn. …” | Not offered |
| B: no slots (`{"slots":[]}`) | Drawn; no “ at ” | pass | The Venue guidance (“… A use that draws that text without a value is refused. …”) | **Absent** | Offered. Dialog opened and cancelled; draft, version and conversion records unchanged |
| B at 390 px | Not inspected (Inspector panel open) | – | Guidance present | Absent | Offered; no sideways scroll |
| C: a slot again, no venue | Refused, names Venue | fail; the Checks row names Venue | Row note only | Names the example and Venue | Not offered |
| D: venue “Room 2” | “Friday 09:30 at Room 2” | pass | Guidance present | Absent | Offered |
| E: approve | – | – | – | – | Approved. The approved record equals the stored draft except for `status` (both versions); approved example data `{"slots":[{"time":"Friday 09:30"}],"venue":"Room 2"}` |

Notes:
- In every step the remaining-authoring list agrees with the canvas and the Checks tab.
- The general guidance appears under “Left for you to author” exactly when the example draws.
- The specific failure appears under “Checks and approval” exactly when it is refused for that value.
- The canvas refusal is traced to the same field and example.

**Screenshots** are in [shots/](evidence/shots/), at device scale 2, one per step per version, all **window**
screenshots. Nothing resized the viewport for a screenshot, and the Inspector stayed open; the only resize is the
deliberate 390 px step.

**Comparison with the implementer's screenshots.** I viewed `a4-evidence/sf1/before/sf1-02` and `after/sf1-02` and
`after/sf1-03`:
- Before: “Draft · checks pass” and a drawn canvas beside “Checks and approval: … cannot be drawn”.
- After: the same canvas, with the guidance under “Left for you to author” and no “Checks and approval” group.
- After, with a slot: refused, and named in all three places.

They match the behaviour I reproduced. Mine (`sf1qa-B-no-slots-drawn-*`, `sf1qa-C-slot-again-named-*`) show the same.

## 8. Scope, governance, CI and isolation

**Protected surfaces unchanged** (reproduced, [results/scope-check.txt](evidence/results/scope-check.txt)). Compared
both from `53ac540` and from main (`3f1bc85`), nothing changed in:
- the loader, schema, expander, host, governance or versions modules;
- `blocks/` or `discovery/`;
- `apps/authority` or `apps/agent`;
- Composer's API routes;
- any `package.json`, `pnpm-lock.yaml`, either `prepared-gates.lock.json`, `.github` or `protocol-check`;
- any baseline file.

Also unchanged:
- `COMPOSITIONS_RUNTIME_VERSION` is `r1a-3`.
- The resolved emitter is 0.10.0 (both Composer's and composer-core's resolution) and the generator 0.7.1.

The SF1 product change is exactly three source files, +11 / −17:
- workspace `conversion.ts`: the standing, +6 / −13;
- workspace `template-editing.ts`: the note's clause, +1 / −1;
- core `conversion.ts`: the guidance's clause and a comment, +4 / −3.

With the workspace test file the total is +159 / −20, matching A4.md section 21.5.

**Runtime, expansion, `$concat`, schema, loader, checks, approval criteria, authority, confirmation review, agent
descriptions and dispatch:** unchanged by diff. They are also exercised unchanged by the governed host and
`describeComposition` in section 5. No default value is invented, and no optional field becomes required: `venue` stays
`required:false` and the host still refuses without it.

**Default-artifact isolation** (reproduced, [results/artifact-isolation.txt](evidence/results/artifact-isolation.txt)):
- `pnpm build` prints `check-default-artifact: 30 files clean of 112 markers`.
- “draws that text without a value”, “draws this text without a value”, “gives no value for”, `refusal-missing-value`,
  “Left for you to author” and `approve-unfinished-field` are absent from `out/` and present in `out-experimental/`.
- The old phrase “A use that gives none” is in neither.

**Exact-head CI** (CI, [ci/ci-extract-run-49193867886.txt](evidence/ci/ci-extract-run-49193867886.txt); stripped logs
in [ci/](evidence/ci/)).

| Suite | Result |
|---|---|
| composer-core | 1,104 |
| authority | 421 passed, 3 skipped |
| web unit | 6 |
| agent | 66 |
| Composer | 1,462 |
| Playwright, web | 109 passed, 4 skipped |
| Playwright, smoke | 120 |
| Playwright, agent | 90 |
| Playwright, **experimental** | **883 passed, 5 skipped of 888**. That is 886 plus the SF1 journey at two versions |
| Playwright, local-only | 59 |
| Playwright, agent-experimental | 10 |

Further:
- No failed or flaky counts.
- `check-default-artifact`: 30 files clean of 112 markers.
- The V5 budget ratio is strip 1.11 and overview 1.74. Both are within the limits (1.35 and 2.1), which are unchanged
  from main. SF1 touches no drawing code. The earlier 1.62 and 1.66 runs differ as expected for a timing measurement.
- **protocol-p0, from its log:** every control is ok, and the A2UI P0 section reads as at the previous head. The
  baseline section is line-for-line identical to run `49180658314`'s, and it ends **“baseline unchanged”**. Its
  `fail` counts (for example spec-runner 33 conformance and 32 diagnostic) are upstream conformance rows recorded in
  the baseline, not regressions.
- production-hosted-ai-off was **skipped** and is not claimed.

## 9. Deferred findings and A5 considerations, retained

Reproduced by reading at `73a5b8f`:

| Record | Where |
|---|---|
| I1, the canvas-success wording (“Text changed. The canvas shows it…” beside a refusal). Seen again in my browser run (`applied-feedback`) | A4.md section 21.7 (line 960); ROADMAP section 7.21 |
| I2, the Inspector's “appears in the … state” | A4.md line 961; ROADMAP section 7.21 |
| N1, the note before Apply is not announced | A4.md line 962, “Retained under O6 and A8”; ROADMAP section 7.21 |
| I4, the sticky approval bar over keyboard focus at 390 and 360 px | A4.md line 963 and ROADMAP section 7.21: retained under O6 and A8, “**to be verified and resolved before Pilot A readiness**” |
| Safari, real iOS and VoiceOver under A8 | A4.md line 967; ROADMAP line 113 (A8) and section 7.21 |
| N2, N4, N5, I5, I6, I3 | A4.md section 21.7 |
| Schema-valid data does not guarantee expansion | A4.md section 12 item 6 (line 356); section 21.6; ROADMAP section 7.21 |
| Missing optional data does not by itself imply expansion failure | A4.md section 21.6 (the SF1 converse) |
| Native shadcn/ui typed input, and table-text binding, are separate decisions | A4.md line 492; ROADMAP line 600 |

None of these was implemented or reopened here.

## 10. Findings

**Blocking:** none. **Should-fix:** none.

**Optional observation (no action needed).** This is inherited S2 wording, not introduced by SF1. When a repeat's item
field is refused because one item lacks it (U8 `first-noted-second-not`, C10 `second-unnoted`), the claim reads “gives
no value for “Note” of each item of “Rooms””. The field and the text are located correctly. “Of each item” names the
field, not how many items lack it, and some readers may take it as “every item”. The wording was present at `53ac540`
and was accepted with S2. Per the authorization, it must not create another implementation or CI cycle.

**Inherited and recorded, unchanged:** I1, I2, I3, I4, I5, I6, N1, N2, N4 and N5 (section 9).

## 11. Agent-reported claims and discrepancies

| A4.md section 21 claim | Status |
|---|---|
| Workspace failing-first 6 of 40, zero control passing | Reproduced exactly |
| Trial correction fails the unrelated-refusal test | Reproduced (and section 6.4) |
| Corrections probe 115 / 4, then 119 with the phrase updated | Reproduced exactly |
| First-review probes keep every verdict | Reproduced; outputs byte-identical |
| core 1,104; Composer 1,462; typecheck clean | Reproduced |
| Affected-file counts (102 workspace, 79 core) | Not reproduced separately; covered by the full suites |
| The A4 spec 28 of 28 | Not reproduced locally; covered by CI's experimental 883 passed, 5 skipped |
| Browser failing-first at both versions | Agent-reported only |
| 25 default files byte-identical to main's build | Not reproduced in this pass (no main build). The marker check and protected-path diff were reproduced |
| Scope +159 / −20 | Reproduced exactly |

No claim was found to be inaccurate. The implementer's own harness discrepancy (section 21.4) concerns their test, not
the product.

## 12. Limitations and my own errors

- **Chromium only.** Safari, real iOS and VoiceOver were not used; they remain A8.
- **The browser spec's first attempt failed in my harness.** After resizing to 390 px, my helper clicked the Details
  tab, which at that width sits in the Inspector panel that the phone layout had hidden. Attempt 1 timed out at 0.9.1,
  and I stopped it during the 1.0 run. Its output is kept
  ([qa/qa-results-attempt1.txt](evidence/qa/qa-results-attempt1.txt),
  [qa/qa-runner-output-attempt1.txt](evidence/qa/qa-runner-output-attempt1.txt)). I fixed the step to open the
  Inspector with its own toggle (marked in the spec), and the re-run passed at both versions. Attempt 1's observations
  for steps A and B match the re-run.
- **The SF1 probe's first run reported 14 FAIL, all from a probe error, on shadcn/ui only.** After the repeat, my lookup
  re-found the element by its old key, which now names the repeat node itself. It then bound nothing, because the
  fallback matched a table cell. I fixed the lookup to match elements only (`n.kind === "element"`), and the re-run gives
  0 FAIL. The first run's output was overwritten; this paragraph is its record.
- **My corrections review's recommended SF1 correction was insufficient** (section 6.4).
- U6 (dangling join) is built on a copy of the definition, not through `editDraft`, because the guard refuses to
  introduce it. Everything else in the sweep went through `editDraft` and the loader.
- I did not re-run the full local Playwright suite. Broad browser regression rests on the exact-head CI, as authorized.
- The canvas traces the state the designer selected, while Checks and the list use the example's own state. This
  predates SF1. I verified that each surface traces what it drew, not that they always show the same state.

## 13. Evidence

The evidence is under [evidence/](evidence/); `evidence/SHA256SUMS` covers every file there.

| Folder | Contents |
|---|---|
| top level | identity checks, the preservation check |
| `probes/` | the new SF1 probe; the adapted copy of my corrections probe and its one-line diff. The unchanged original is in `../a4-corrections-review/evidence/probes/` |
| `results/` | probe outputs; failing-first and trial-correction runs; the six first-review probe re-runs; unit, typecheck and build logs; the scope check; artifact isolation |
| `qa/` | the browser spec, its config (port 3395, `out-experimental`), observations and runner output, both attempts |
| `shots/` | 14 window screenshots: steps A to E and 390 px, at 0.9.1 and 1.0 |
| `ci/` | the two exact-head job logs (ANSI stripped; raw sha256 in the extract), and the extract |

Nothing in the candidate was modified. Nothing was merged, deployed, activated or released, no paid model was called,
and A5 was not begun.
