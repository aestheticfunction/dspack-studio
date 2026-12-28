# Independent acceptance review: Pilot A readiness corrections (PR #206)

**Disposition: ACCEPT.**

No defect was confirmed in the candidate. The one verification gap the implementation disclosed for RR-N1 (a real pointer on the shadcn/ui rule field) is closed here. What remains open is inherited, accepted by the product owner, or an observation that belongs to A8. RO-2 is none of the things this increment claims to correct, and stays unresolved.

Made on 28 December 2026, in one session, within the 90-minute timebox. `[run]`: done here, output kept under [outputs/](outputs/) or [ci/](ci/). `[read]`: from the code or a record. Nothing in the candidate was changed; GitHub CI was not rerun; nothing was merged, deployed or activated; A7, A8, CSA-4 and Pilot A were not begun.

## 1. What was reviewed, and its identities

| | Stated | Found `[run]` |
|---|---|---|
| Candidate | `50241c054f9b3752d9bcbfc434ee2ade2aa553f3` | `refs/pull/206/head` is that commit. Draft, open, not merged, auto-merge off |
| Baseline `main` | `e6f30935deb5c6f1ae29f87bdfb0a55168fcc1dd` | `origin/main`, and the merge base |
| Tested merge | `3cf6cfd8` | `refs/pull/206/merge` is `3cf6cfd83c70765bba91bce23322494dc40b567b`, parents `e6f30935` and `50241c05`. **Its tree is the candidate's tree** (`1eb2e78e`), so what CI tested is the candidate, byte for byte |
| CI | Run 52216685161; attempt 1 failed on RO-2, attempt 2 passed | Both attempts fetched and checked out `3cf6cfd8`. Section 4 |
| Production | Deployment `24bcf385`, version `1a5a2e0c` | Still that deployment, that version at 100%. Section 7 |

[outputs/identities.txt](outputs/identities.txt), [ci/runs.txt](ci/runs.txt).

**Read:** the readiness assessment (`pilot-a-readiness-assessment/PILOT-A-READINESS-ASSESSMENT.md`), the implementation record (`functional/PILOT-A-READINESS-CORRECTIONS.md`) and its evidence, `functional/A6-DECISIONS.md` sections 47 and 48, `pilot-a/ONE-TAB.md`, and the pull request's description, all at the candidate.

**`DECISIONS-AFTER-CI.md` was not among the files this session was given.** The owner's post-CI decisions were taken from the review request itself, which states them, and they agree with what the owner decided on 28 December after the first CI attempt: RO-2 recorded as its sixth occurrence and investigated first in A8 without weakening its test; the one-tab history exception accepted with the reload requirement; SW-1 deferred. They are treated as authoritative. If the file says more than the request does, that part was not reviewed.

## 2. RR-N1: the example's State and rule fields

**The correction** `[read]`: two handlers in `workspace/editors.tsx`. Each now reads the field's value at the event and gives that value to the queued edit. Nothing else in the file changes. No other handler in the experimental sources reads its event inside a queued edit ([outputs/diff-scope.txt](outputs/diff-scope.txt); the two other matches of the pattern read the value at once, or inside a React state update for a journey's outline name, which is not a queued edit and is unchanged from `main`).

**Verified** `[run]`, on artifacts built here from the candidate and from `main`, served as files:

| Asked | How it was checked here | Result |
|---|---|---|
| **Mouse, a real pointer** | A headed browser under a virtual display; every press on a field and on a row of its list made by the X server (XTEST), not by browser automation. The list's place is found from the screen; the browser's own change event says which row was chosen. [probes/rp.cjs](probes/rp.cjs) | Candidate: **38 of 38 choices shown and stored**, and still so a second later. `main`: 17 of 17 not kept. [outputs/pointer/summary.txt](outputs/pointer/summary.txt) |
| **Keyboard** | The candidate's EF1 and EF2 (list opened and chosen by key; arrows with the list closed). Here also: a letter, Home, End, PageUp, and the list opened with Alt+ArrowDown (RV2) | All shown and stored. On `main` RV2 fails at its first key |
| **Sample and own-project authoring; Astryx and shadcn/ui** | The Sample (Astryx), a new Astryx project, a new shadcn/ui project: by real pointer, and in EF1, EF2 | All three |
| **Both A2UI versions** | Every row of this table at 0.9.1 and at 1.0 | Both |
| **Changes and clearing** | Chosen, changed, cleared, by pointer and key. Cleared, the example has no `state` key at all; the rule is cleared by "It is shown", as before | Shown and stored each time |
| **Edits applied late** (the cause itself) | The browser's digest slowed by 300 and 900 ms, so each choice waits in the queue while the page has already put the field back; four choices made before any is applied (RV1) | The last one made is what is shown and stored, in both fields, at both versions. On `main` RV1 fails |
| **Persistence and reload** | EF1 and EF2 reload the page and read the field and the stored draft | There after a reload; cleared after one too |
| **Checks and approval** | EF3: the rule a check names makes it pass and the approval is offered; a state the data does not reach is still refused, in the same words; an own-project example held to a state is checked and approved, and the approved version holds it | Pass at both versions |
| **Failing first** | EF and TF against `main`'s artifact | 22 of 24 fail; the two that pass are the Astryx control (TF2). The record's "11 of 12 at each version" |

The candidate's specs on this review's build: **166 of 166** (the two new specs and the receipts spec, both versions). [outputs/candidate-new-specs-and-receipts.txt](outputs/candidate-new-specs-and-receipts.txt), [outputs/main-failing-first.txt](outputs/main-failing-first.txt), [outputs/rv-readiness-candidate.txt](outputs/rv-readiness-candidate.txt), [outputs/rv-readiness-main.txt](outputs/rv-readiness-main.txt).

### The real-pointer gap, closed

The implementation's script did not reach the rows of the rule list in a shadcn/ui project. **Here it was reached, at both A2UI versions**: rows 11, 4, 51 (the last) and 1 of 51 were pressed with a real pointer, and each was shown and stored. The capture shows why the earlier script missed: with 51 rules the list **opens above the field and scrolls**, and that script aimed at the last two rows by an assumed row height ([outputs/pointer/shadcn-rule-list-open.png](outputs/pointer/shadcn-rule-list-open.png)). The same probe also covers what the record listed as not tried with a real pointer: an own Astryx project, and A2UI 1.0.

### Eligibility, validation semantics and stored formats: unchanged

- `[read]` **No file under `packages/` changes**, so nothing that loads, checks, decides eligibility or approves is touched. Outside `docs/`, the diff is 17 files, all under `apps/composer/experimental/`, `e2e/`, the experimental Playwright config and `ci.yml`.
- `[run]` RV3: the drafts record (schema, version, every key and its type) is the same on `main` and on the candidate for the same steps; the checks of a draft whose fields were never touched give the same result and the same rows on both. A choice adds the one key `state` to the one example and nothing else in the draft differs; clearing it leaves the draft equal to what it was before. [outputs/rv3-stored-form-compared.txt](outputs/rv3-stored-form-compared.txt)
- `[run]` Unit tests on this build: composer 2,508 of 2,508, composer-core 1,104 of 1,104; type check passes. [outputs/guards-and-units.txt](outputs/guards-and-units.txt)

## 3. PA-3: the shadcn/ui text field's words

`[read]` The words are in one new file, `workspace/uncollected-field.ts`, and seven places show them. Words only: `takesTypedInput` and `UNCOLLECTED_FIELD` choose which sentence is shown and decide nothing that is declared, checked, approved or sent.

`[run]` The candidate's TF1 goes to all seven surfaces in a shadcn/ui project and passes on this build at both versions; on `main` it fails at its first words.

| Surface | Says, at the candidate | True? |
|---|---|---|
| The insert list | "A one-line field, labelled. A person can type into it in the preview. What is typed is not sent." | Yes. Also read here by RV4 |
| The element's heading in the inspector | "A person can type into it in the preview. What is typed is not collected or sent: a text field from this design system cannot take typed input in a composition yet." | Yes. RV4 typed into the drawn field: it takes the typing; nothing is declared (`inputs: []`) and the typed text is in nothing the browser keeps |
| A button's "Also sends what was typed in" | "Nothing: …cannot take typed input in a composition yet." | Yes (TF1) |
| Data fields | That what is typed is not a data field and is not sent | Yes (TF1) |
| The line under Structure | No longer offers "what a person types into it" | Yes (TF1) |
| The design system's page for the component | "Can be typed into where it is drawn. What is typed is not collected or sent: …" | Yes (TF1; unit test) |
| "Try it as an agent would" | "What a person types into a text field here is not collected or sent, so no agent receives it." Only where the composition has one | Yes (TF1 types, presses the button, and finds the text in nothing sent) |

**The distinction is drawn correctly**: typing into the preview is said to be possible, and collecting or sending is said not to happen. That is the accepted limitation I1 (A3-I), described, not changed.

**Runtime capabilities and Astryx are unchanged.** `[read]` No renderer, catalog, loader or emitter is in the diff. `[run]` TF2 passes on `main` and on the candidate: Astryx's text field is described as before, is declared as typed input, and what is typed is sent. The Astryx contract has no `input` component and the shadcn/ui contracts have no `text-input`, so neither wording can reach the other system.

**Checked beyond what was asked** `[run]` (RV4): whether the same contradiction remains for the Long text field. It does not: its heading still says "Content only: a person can't type into it or press it", and on the canvas it does not take typing. Its words are true and are rightly left alone.

**One unit expectation is changed on purpose** `[read]`: `design-system/model.test.ts` asserted that the shadcn/ui text field "collects", which is the statement PA-3 corrects. The new test asserts more than the old one: the new words, that Astryx's still collects, and that no other drawn shadcn/ui component is said to.

## 4. CI diagnostics

`[run]` Both attempts were read through GitHub's API and both `test` job logs are kept in [ci/](ci/).

| | Attempt 1 | Attempt 2 |
|---|---|---|
| Checked out | `3cf6cfd8`, "Merge 50241c05… into e6f30935…" | The same commit |
| Unit tests | Composer 2,508; composer-core 1,104; all pass | The same counts |
| Earlier browser suites | 109 passed, 4 skipped; 294; 91 | The same counts |
| Experimental suite | 2,304 run: **1 failed**, 5 skipped, 2,298 passed | 2,304 run: 5 skipped, **2,299 passed** |
| Local-only build, the isolation check, the local demonstration (97), the real-agent suite (10) | **Not reached**: the job stops at the first failing step | **All passed**: isolation "out-local carries all 4 runner markers; out-experimental carries none"; 97 of 97; 10 of 10 |
| The upload step | **Ran**: "With the provided path, there will be 1 file uploaded" | Skipped, as it should be when nothing fails |

- **The corrected artifact collection worked during the real failure.** The step uploaded `playwright-test-results` (7,638 bytes). Its digest in the job log, in GitHub's record and of the zip downloaded here are the same: `3f1aa5d0…9998`. It holds one file, `error-context.md` of the failed test: the test's name and location, the error, the page as it was, and the test's source. A copy is in [ci/artifact/](ci/artifact/). This is the step's first run on GitHub, which the implementation could not show.
- **The same candidate and merge tree** in both attempts, and the same test totals.
- **Attempt 2 was a rerun of the failed job only**: `protocol-p0` shows its first-attempt times and was not run again. It completed the four steps attempt 1 never reached.
- The experimental total, 2,304, is `main`'s 2,268 plus 36: the two new specs' 12 tests and R8's 6, in two projects. Nothing was dropped.

**RO-2.** The one failure is `e2e/composer-v6d.spec.ts:102`, "Ask again keeps keyboard focus while it asks, and says so", in the A2UI 1.0 project: `expect(seen.words).toContain("Checking… (unavailable)")`, received `["Ask again"]`. The focus assertion two lines above it passed. The test is unchanged by this pull request `[read]`. The artifact shows the page after the sampling window, with "Ask again" focused; it holds no timing, so it does not say whether the busy words never appeared or were too brief to sample.

**The successful rerun is not treated as an explanation or a resolution.** The same tree failed once and passed once: that is the definition of an intermittent result, and it is all the rerun shows. RO-2 stands as the owner recorded it: six documented occurrences, three in CI, one at A2UI 1.0, cause unknown, to be investigated first in A8 without weakening the test.

**The two deployment workflows** (`deploy-composer.yml`, `deploy-exhibit.yml`) still upload `playwright-report/`, which nothing writes `[read]`. They were outside the authorization and are unchanged. Not a finding against this candidate.

## 5. The two CSA-3 regression tests (R8)

`[read]` Six tests in `composer-receipts.spec.ts`, section R8, at both versions.

| Probe | What its assertions hold | Judged |
|---|---|---|
| **Identity at the press** | With the edit delayed 1,500 ms, Remove pressed 2, 3, 6 and 2 times, 0 to 250 ms apart. It first asserts that every press came before the removal was applied (so the test cannot pass by being slow), then that exactly the pressed example went, that its receipt stood from the first press, and that nothing could be put back until the removal was applied. A fifth test presses two different Removes before either is applied and asserts those two go, by what they are | Sound. The fifth test is the one that tells identity from position on its own; the four repeated-press tests hold the receipt-at-the-press half |
| **The project guard** | A receipt in one project; the workspace left for Projects; another project opened there; back in the first: no receipt, and what was removed stays removed. It first asserts the receipt survives being looked away from within the project, so the loss is the other project's doing | Sound |

**Negative controls, reproduced here** `[run]`. The implementation's two control diffs were applied to a scratch copy of the candidate, each built, and the receipt tests run against each ([outputs/negative-control-f.applied.diff](outputs/negative-control-f.applied.diff), [outputs/negative-control-i.applied.diff](outputs/negative-control-i.applied.diff)):

| | R8 | The four older R5 tests nearest to them |
|---|---|---|
| Control f (what is pressed is decided when the edit is applied) | **The five identity tests fail**, at both versions, each at its own assertion ("one example went, the one pressed", "the two pressed went") | All pass |
| Control i (the project guard taken out) | **The project test fails**, at both versions ("another project was opened: no receipt") | All pass |
| The candidate | All six pass, at both versions | All pass |

So each test fails when its protection is gone and for that reason, and no older test did. [outputs/negative-control-f.txt](outputs/negative-control-f.txt), [outputs/negative-control-i.txt](outputs/negative-control-i.txt).

## 6. The accepted stale-write limitations

Verified as documentation `[read]`; their disposition is the owner's and is not reopened.

| The owner's decision | Where the candidate records it | |
|---|---|---|
| SW-1 deferred for the supervised Pilot A | `A6-DECISIONS.md` section 48; the record's section 6; `pilot-a/ONE-TAB.md` | Present, and not implemented: no storage file is in the diff |
| One authoring tab per project | `ONE-TAB.md` sections 1, 4 and 5 | Present, as a condition and as words for the protocol and the participant |
| Reload Composer before resuming after returning through browser history | `ONE-TAB.md` section 3 (the exception and that a reload avoids it), section 4 ("reload before editing"), section 5 ("reload the page before you change anything") | Present |
| Broader stale-write protection before unsupervised use | Section 48; `ONE-TAB.md` sections 1 and 6 | Present. Section 6 says it must cover compositions, journeys and screens, and the history exception |

The implementation's own evidence for the exception (`one-tab/results.txt`) shows the five rows the record reports, including that the reload avoids the loss. Nothing found in this review suggests the supervised workflow cannot operate under these conditions.

**For the closure, not a defect.** The record and `ONE-TAB.md` were written before the owner's post-CI decisions, so three statements in them are now behind events: that the history exception is "the owner's to confirm" (it is accepted, with the reload requirement); that the upload "has not run on GitHub" (it has, section 4); and RO-2's count (now six). The owner has said these decisions enter the repository at closure, after section 48.

## 7. Integrity and isolation

| | Found `[run]` |
|---|---|
| **Scope of the diff** | 280 files; **17 outside `docs/`**, +677 −24. None under `packages/`, none in an app other than `apps/composer/experimental`, no lockfile, `package.json`, wrangler or TypeScript configuration, no workflow but `ci.yml`, no Playwright configuration but the experimental one, whose only change is the two new specs' names in both projects. [outputs/diff-scope.txt](outputs/diff-scope.txt) |
| **Tests, thresholds, exclusions** | One line removed under `e2e/`: a comment. No `skip`, `only`, `fixme`, retry, `slow`, `continue-on-error` or exclusion added. The timeouts added are the new tests' own waits. No suppression pragma in application code. The one changed unit expectation is section 3's |
| **The merged records** | The merge `015425a9` adds nothing outside `docs/` and matches `c5d08d8e` under `docs/` exactly. The increment's own commits then change two earlier records: `A6-DECISIONS.md` (section 48 added) and `ROADMAP.md` |
| **Evidence checksums** | Every manifest the candidate adds or changes verifies: 50 of 50 (this increment's evidence), 59 of 59 (the assessment), 72 of 72 (CSA-3's closure), 72 of 72 (the CSA-3 review). Each manifest lists every file in its folder. [outputs/manifests.txt](outputs/manifests.txt) |
| **Default-artifact equivalence** | `main` and the candidate built here in one folder: 30 files each. All 25 hashed chunks, stylesheets and fonts are **byte-identical under the same names**; the two manifests are identical. The three pages differ only in the build identifier and in one generated 21-character key each. [outputs/default-artifact.txt](outputs/default-artifact.txt) |
| **Build isolation and guards** | `check-default-artifact`: 30 files clean of 138 markers. `check-experimental-deploy`: passes, and with the local artifact: "out-local carries all 4 runner markers; out-experimental carries none". The same two lines are in CI's logs |
| **Production, read-only** | By GET at 11:33 and 11:40 UTC: deployment `24bcf385`, version `1a5a2e0c` at 100%; `HOSTED_AI` "off"; `/api/models` lists the scripted model only; `/api/authority` 404; **29 of 29 served files byte-identical** to the record of that deployment; none holds a word of the experimental build. **Unchanged.** [outputs/production/](outputs/production/) |
| **Domain handlers, shared packages** | Not touched (first row) |

## 8. Findings

### Confirmed defects

**None in the candidate.**

### Verification gaps

| | |
|---|---|
| **Closed here** | A real pointer on the shadcn/ui rule field; a real pointer in an own Astryx project and at A2UI 1.0; the upload step's first real run on GitHub |
| G-1 | Chromium on Linux only, as the record says. A real Safari, an iPhone, touch on a native list and a screen reader are A8's |
| G-2 | This review did not rerun the whole experimental suite, the web app's suite or the protocol validators. CI's second attempt ran all of them on the same tree; here, the composer's and composer-core's unit tests, the type check, the guards and 166 page tests were run |
| G-3 | `DECISIONS-AFTER-CI.md` itself was not read (section 1) |
| G-4 | The upload was seen with one failed test and one file. A run with several failures, or with none to describe, was not seen on GitHub; the step's comment says what to expect of the second |

None of these lowers confidence in the three corrections.

### Inherited limitations (accepted; not reopened)

- SW-1 and its four conditions; one tab; the reload after returning through history (section 6).
- I1: a shadcn/ui text field cannot take typed input in a composition. PA-3 describes it and does not change it.
- The dead upload path in the two deployment workflows (section 4).
- RA-1, RA-2, RR-N3 and the rest of the record's section 10, as recorded.

### Unresolved observations

| | | Goes to |
|---|---|---|
| **RO-2** | Sixth documented occurrence, third in CI, first at A2UI 1.0. Not reproduced, not explained, not resolved by the rerun | A8, first, without weakening the test (the owner's decision) |
| O-1 | The failure artifact holds the error, the final page and the source, and no timing. For a failure that turns on a few milliseconds, as RO-2 may, it preserves that the failure happened and where, not why. Nothing here was to change a reporter or a trace, and nothing did | A8, with RO-2 |
| O-2 | While an edit waits to be applied the field shows its previous value, then the chosen one (RV1). With no delay this is not perceptible; on a slow device it could read as a choice that did not take for a moment. It is how every queued edit in the workspace behaves, not something this change introduced | A8, as an observation |
| O-3 | What is typed into the drawn shadcn/ui text field is gone at the next edit that redraws the canvas (RV4). Consistent with "not collected", and now said; a participant may still be surprised | A8's wording check |
| O-4 | PA-3's words are chosen by component name (`input`, `text-input`). True of the two packaged design systems. For a design system a repository brings, they could be wrong; the record says it makes no claim there | Before such a design system is in scope |
| O-5 | Pushing a branch makes Cloudflare upload a preview version of the default build (`a3204ecb` for the candidate's branch; not deployed, `HOSTED_AI` "off"). This was so before this increment. Pushing this review's branch will do the same | For the record |
| O-6 | Cloudflare adds its Web Analytics tag to HTML served to a browser-like client, so whether `/` matches a recorded checksum depends on the request's User-Agent. It cost this review one false alarm (section 9) | For whoever next compares production by checksum |

## 9. Where this review's own looking was at fault

Each failure met here was first examined as a possible fault of the probe (pstack, prove-it-works). Four were:

- The pointer probe pressed "Create a draft" in the Sample at A2UI 1.0 before the page had worked out the version's standing. A wait was added; that case then ran and passed.
- RV4 expected an inserted Long text field to be selected under its own label; what is selected is the field that wraps it. The probe now reads both headings.
- RV4 read the text field's value after later inserts and found it empty. That is O-3, not a fault of the page; the assertion now uses what was read when the field was inserted.
- Production's `/` and `/404` did not match the record when fetched with a plain client (27 of 29). Fetched as the record was made, 29 of 29 (O-6).

## 10. Not done

The candidate was not modified and nothing was pushed to its branch. GitHub CI was not rerun. Nothing was merged, deployed or activated. Production was read by GET only. A7, A8, CSA-4 and Pilot A were not begun, and RO-2 was not investigated beyond reading what the failed attempt left.

**The review stops here, at the product owner's acceptance checkpoint.**
