# A3 corrections on PR #189: targeted independent acceptance

**Verdict: ACCEPT `b6c665216ebfd2697826f60bd61492f2e624ba0d`. PR #189 is ready for product-owner merge authorization.**

S1 to S4, N1, N2 and N5 are resolved on the revised head. I found no blocking and no should-fix finding. One
optional nit is new (C1, below); it does not affect what can be checked, approved or run. This review covers only the
corrections. The earlier acceptance of architecture, governance, mapping, I1, D1 and artifact isolation stands, and I
re-verified only what the corrections could have touched.

This was a read-only review. The candidate was not modified, merged or deployed. No experimental feature or hosted AI
was activated, no model was called, and A4 was not begun.

## Identities

| Identity | Stated | Found |
| --- | --- | --- |
| PR | #189 | open, draft, mergeable; head `b6c6652…`, branch `claude/loving-euler-nacx4l`; 19 commits |
| Previously reviewed head | `7699d702…` | an ancestor of the revised head; the corrections are the 8 commits `a3c5df6..b6c6652` |
| Main baseline | `afe90c16…` | PR base and merge-base |
| Exact revised-head CI | 49121746858 | pull_request, head `b6c6652`, attempt 1, success: `test` success, `protocol-p0` success, `production-hosted-ai-off` skipped (it runs only on a push to main) |
| Original review | `docs/repositioning/d1-publication/a3-review/` | byte-identical at `b6c6652` to my pushed record (`bb07ca9`, `git diff` empty); carried in unedited by `9d4351f` |

`protocol-p0` is `continue-on-error`, so I read its log. It ends "baseline unchanged", with every control ok and the S3
interop rows unchanged (`evidence/results/ci-extract.txt`).

## Method

I reused the methods recorded in the original review and did no new discovery:

- gstack `review/gate-integrity.md` for every changed or narrowed assertion;
- gstack `qa-only` (observed / expected / evidence);
- pstack `principle-prove-it-works` and `principle-test-behavior-not-implementation`. Every claim below comes from
  the real emitter, loader, governed attachment and check, and storage, never from the candidate's helpers;
- tstack `full-stop`.

Nothing was installed, and no external script ran.

## S1: action authoring. Resolved

**Code.** `conversionNeeds` now reads the draft's own declarations for its state. A part that sends an action
without a declaration of that name stays listed, and a declaration that nothing sends is named. The checks line is
composer-core's governed `attach` verdict.

**Independent probe** (`evidence/results/probe-3.txt`, S1.1 to S1.14). In every case below, the list's checks line
was present exactly when the governed re-check failed:

| Case | Governed check | List |
| --- | --- | --- |
| Order detail: both buttons given ids, neither declared | fails | names both ("have ids, but no action is declared for them"); checks line |
| One declared | fails | names the other only; checks line |
| Both declared | passes | no action line; no checks line |
| One declaration removed again | fails | its line returns; checks line |
| Delete project: button and confirmation given ids, neither declared | fails | both named; "When agents use it": nothing can run the confirmation until it is declared |
| Button declared, confirmation not | fails | the confirmation is still named |
| Both declared | passes | "Agents cannot run … until its confirmation step is reviewed" |
| The confirmation's declaration removed | fails | its line and the agents line return |
| A part given the same id another part sends (two dispatchers), declared | fails | "Two buttons send the same action"; checks line |

**Mismatched node or state.** The governed `attach` matches dispatchers by action name and does not read
`action.node`. The loader is what binds name, node and state:

- "the action on 'b1' is emitted as 'b1', not 'renamed'";
- "two actions are declared on node 'b0'";
- "unknown state 'elsewhere'".

Every draft edit goes through `editDraft`, which runs the loader and refuses an invalid result, so a draft with a
mismatched node, a renamed action or a foreign state never reaches the Inspector. In those loader-refused fixtures,
the list still shows the checks line for every case except one: with a node pointed at the wrong part (S1.5), it
shows nothing. That case is unreachable for the reason above. For any draft the loader accepts, matching by action
name is the governed semantics, and the reporting layer adds no stricter rule.

## S2: individual unsent fields. Resolved

Signup draft, through the real check (probe 3, S2.1 to S2.11):

| Case | List | Check |
| --- | --- | --- |
| Neither connected | "No action sends what is typed in “Your name” and “Email address”. … or leave them if they are not meant to be sent." | passes |
| Only Your name connected | names "Email address" only | passes |
| Only Email address connected | names "Your name" only | passes |
| Both connected | no line | passes |
| One connection removed again | that field is named again | passes |
| Email's typed-field declaration removed, field still drawn | "“Email address” is drawn as a text field, but no typed field is declared on it, so what is typed in it is not sent." Its 120-character line goes | passes |
| Your name's declaration renamed to `fullName`, carried under the new name | names Email only | passes |
| Email intentionally unsent | still named | **approval succeeds**, as before |

Carries on an invalid action cannot clear a notice in any draft the loader accepts:

- a declaration that nothing dispatches does not clear either field;
- an action moved to another state does not clear either field;
- carrying a stale (pre-rename) name does not clear either field;
- the loader refuses each of these three in any case.

The exception is C1. No new approval requirement was added: S2.11 approves with one field unsent.

## S3, S4, N1, N2: wording. Resolved

**S3: Parameters.** The sentence is now:

- "This composition declares no parameters.";
- and, only when the composition also has no data fields: "It declares no data fields either, so the text it shows
  is fixed in its template."

This is accurate for a converted fixed-text draft, which the browser shows. For a composition with declared data, the
condition in `editors.tsx` and the updated authoring spec (`no-parameters` has exactly the first sentence for the
Sample's draft with data) both give only the first sentence, which is also accurate.

**S4: refusals.**
- "Open this screen" is gone from the core words, the dialog and the Inspector wiring. The refused dialog's only
  button is Close.
- The Tabs refusal ends "shadcn/ui’s Tabs give each tab and its panel the same id by design, so Composer cannot make a
  composition from this screen as it stands." Nothing suggests renaming.
- `tabs: true` is set only when every shared id is inside a Tabs and no id is merely slug-alike. A non-Tabs duplicate
  says only "Composer cannot make a composition from this screen as it stands."
- The radio refusal no longer contains "C5c".
- "From a block" is still offered for a block-built screen and leads to the existing promotion path (the candidate's
  test 4b passes at both versions in my run below).

**N1: approval.** The approve dialog of a converted draft with remaining items adds: "Passing checks does not mean
every intended interaction is complete. Approval does not resolve the remaining authoring items or establish
suitability for an agent task."
- The approve button's `disabled` condition is unchanged (only `busy`), so this is not a gate.
- As the record says, the sentence shows for every converted draft until A4, because the fixed-text line remains.

**N2: one heading per group.** The dialog and the Inspector use the same headings: "Checks and approval" and "When
agents use it". Consequential actions, undeclared confirmations and the private-field sentence moved to the agents
group.

**Password wording.** "…what a person types in it while the composition is in use is private: it is never recorded.
Text already written into the screen is carried as it is." This separates typed interaction values from literals in
the source, which is the distinction my sentinel test drew.

**In the browser** (session H, Chromium; `evidence/qa/`, `evidence/shots/`): the sign-up dialog shows "What carries over", "Left for you to author" and "Checks and
  approval", with the per-field line for both fields. A password screen adds "When agents use it" with the new
  password sentence; a sentinel literal in its placeholder is carried with the template, as that sentence now says.
  The draft's Inspector shows the per-field line and the fixed-text Parameters sentence. The approve dialog shows the
  N1 sentence beside "Approve for A2UI 0.9.1 on this device". I cancelled it with Escape. My session's storage check
  only looked for the `approvals` key, which holds check evidence (Slice B), so it cannot show that nothing was
  approved; the candidate's corrections spec asserts that `versions.approved` stays empty.

  The Tabs and radio refusals each have one button, Close; no "Open this screen" and no "C5c". Opened by Enter,
  focus starts on Close. Tab alternates between Close and the browser's own chrome and never reaches the page behind.
  Escape closes the dialog, focus returns to "Make a composition from this screen…", and storage is unchanged. At
  390 px the Tabs refusal is 356 px wide, Close is 322 × 44 px and in view, there is no sideways scroll, and Enter on
  Close closes the dialog and returns focus to the entry. The A2UI 1.0 path and the made-dialog on a phone are
  covered by the candidate's specs, run below

## N5: project-specific provenance. Resolved

`scopedStore` now carries `project`. `readRecord("conversions")` treats a record with any entry naming another
project as malformed, and `writeRecord` refuses such a record before writing. Results (probe 3, N5.1 to N5.4):

| Case | Observed |
| --- | --- |
| Valid records | read `ok`; shown by `conversionOf` |
| Same screen and composition id converted in two projects | each record names its own project; each project reads only its own |
| `writeRecord` of a record naming another project | refused: "conversions: a conversion names another project" |
| A record with one valid entry and one foreign entry | whole record `malformed` with that reason; nothing shown; the draft still loads |
| Approval while that record is present | succeeds (provenance remains informational) |
| Reload, then a valid conversion | succeeds; the original bad bytes are kept once under `.conversions.preserved`, byte-identical; the new record holds only the new entry |
| The other project's keys | byte-identical throughout |

Treating the whole record as malformed follows the existing malformed-record convention and keeps the bytes. Schema,
version, digest form, layout and export are unchanged. Nothing in check, approval or eligibility reads the record.

## Regression and scope

| What | Result |
| --- | --- |
| Corrections diff (`7699d70..b6c6652`, outside docs) | 18 files, all under `apps/composer/experimental`, `packages/composer-core/src/compositions/conversion*`, `e2e` and the experimental Playwright config |
| Unchanged since the reviewed head | authority, loader, schema, `bindings.ts` (`attach`), governance, authority record and eligibility, authoring, safety |
| Unchanged since main | every `package.json`, the lockfile, workflows, `apps/composer/app`, `src`, `next.config`, `COMPOSITIONS_RUNTIME_VERSION` (`r1a-3`); the prepared-gates artifact still "matches its lock" |
| Failing first (`evidence/results/failing-first.txt`) | At `a3c5df6` (tests only, code as at `7699d70`): core **7 failed** of the 7 new (41 older pass); workspace **18 failed**, 6 passed of 24. At `b6c6652`: 48 / 48 and 25 / 25 |
| Unit suites at the revised head | composer-core 1,073 passed; Composer 1,422 passed (1,439 counted, of which 17 are my own probes; the one failure is my probe 1's known PROBE 7 defect, as in the original review); `pnpm -r typecheck` clean (with my untracked probes moved out; with probe 3 present it failed on the probe's own typing only) |
| Original probes 1 and 2 rerun (`evidence/results/original-probes-rerun.txt`) | the 20-row matrix is identical at both versions and both heads; D1 refusals unchanged apart from the `tabs` flag; I1 unchanged; every other difference is a corrected sentence or N5's new reading |
| Browser, candidate specs at the revised head (both A2UI versions where configured) | **94 passed, 0 failed, 0 skipped**: `composer-a3-conversion` and `composer-a3-corrections` at A2UI 0.9.1 and 1.0 (36), `composer-authoring` (17), `composer-promotion` (5), `composer-v5-journeys` (36) (`evidence/results/browser-and-unit.txt`) |
| Default artifact | built at `b6c6652`: "30 files clean of 104 markers"; 22 of 30 files byte-identical to main's build. The three small entry chunks carry the same content-hashed names as my reviewed-head build in the same directory, so the corrections change nothing in the default artifact. Eighteen A3 and corrections strings, including "Checks and approval", "When agents use it", `approve-authoring-left`, "names another project" and "Tabs give each tab", are absent (`evidence/results/artifact-isolation.txt`). Nothing under `apps/composer/app`, `src` or `next.config` changed |
| Exact-head CI | experimental 855 passed, 5 skipped (860), none flaky (`retries: 0`); default smoke 120; agent 90; local 59; agent-experimental 10; core 1,073; Composer 1,422; authority 421 + 3 skipped; "30 files clean of 104 markers"; "out-local carries all 4 runner markers; out-experimental carries none" |

**Gate integrity of the test changes.**

- *The narrowed password assertion.* The original failing-first test forbade "password" anywhere outside the agents
  group. With S2, the field's own label, "Password", correctly appears in the per-field lines. The narrowed regex
  (`drawn as a password|is private|never recorded`) still forbids the privacy sentence anywhere but its own group,
  and the positive assertion pins its exact wording. The narrowing follows a change visible in the diff and still
  protects the requirement.
- *The test added after implementation (`18d5ba5`).* It drives `attach` to refuse for a payload reason and asserts
  both the "its Checks tab says why" line and that the governed check fails. It is behavioural and pins the fallback
  branch.
- *Changes to older tests.* Each changes only to the new words, the move from "approval" to "agents", the `tabs`
  flag, or `way: null`. The test that enshrined S2's all-or-nothing line now asserts the per-field line. No assertion
  was removed without a replacement, and nothing was skipped.
- *Two older specs.* `composer-authoring` adds one assertion; `composer-v5-journeys` follows the radio wording.

## Findings

**Blocking:** none. **Should-fix:** none.

**Optional nit**

- **C1. A carried field reads as sent while its action has two dispatchers.**
  - Observed: probe 3, S1.14d. A button given the id another part already sends, declared, and carrying "Name". The
    list drops "No action sends what is typed in “Name”" because the carry is counted when at least one part sends
    the action.
  - Why it is a nit: the same list keeps "Two buttons send the same action" and the checks-fail line, the governed
    check fails, and approval is impossible. Once the duplicate is resolved, the carry is correct.
  - Cause: `attached` in `conversionNeeds` counts a declaration as sent when one or more parts send it. Counting it
    only when exactly one part does would align it fully with `attach`.
  - This is a reading nuance, not a policy gap.

Deferred nits N3 and N7 to N9 stay deferred, as the owner directed. I add no work from them.

## Discrepancies

- A3.md section 19.8 says the default artifact is byte-identical to main's build in every script chunk. In my
  original review, three small entry chunks differed in webpack module ids between builds made in two directories.
  At the revised head, those three chunks carry the same content-hashed names as the reviewed head's build made in the same directory, which supports the build-directory explanation. Not material.
- None of the other corrections-record claims I checked differs from what I observed: the 7 and 18 failing first, the
  unit counts, the CI counts, the dispositions, and the N5 whole-record behaviour.

## Limits

- Chromium only. No Safari, iOS, VoiceOver or other assistive-technology validation is claimed.
- The full 860-test experimental browser suite was not re-run locally; its result comes from the exact-head CI log.
- The S3 sentence for a composition with data rests on the code and the candidate's authoring spec, not on my own
  browser session.
- The loader-refused S1 and S2 fixtures were exercised at the function level only; they cannot reach the Inspector.

## Evidence

- `evidence/probes/`: probe 3 and browser session H, as text.
- `evidence/results/`: probe 3 output, the original probes rerun, failing-first, the CI extract and the browser
  regression.
- `evidence/qa/` and `evidence/shots/`: session H.
- `evidence/SHA256SUMS`: lists every file.
