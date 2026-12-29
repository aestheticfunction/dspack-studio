# Pilot A: targeted readiness corrections

**One bounded increment, authorized after the readiness assessment and before A7 and A8** ([A6-DECISIONS.md](A6-DECISIONS.md), section 48). It corrects RR-N1 and PA-3, makes CI keep what a failing page test wrote, puts two CSA-3 review probes in the suite, and records the owner's deferral of SW-1. Nothing else is changed.

`[run]`: done here, output kept. `[read]`: from code. `[records]`: from an earlier record. Evidence: [pilot-a-readiness-corrections-evidence/](pilot-a-readiness-corrections-evidence/).

| | |
|---|---|
| Code baseline | `main` at `e6f30935deb5c6f1ae29f87bdfb0a55168fcc1dd` (#205) |
| Records it starts on | The assessment, `claude/zen-hypatia-oop8l9` at `c5d08d8e` |
| Branch | `claude/dazzling-babbage-43gylp` |
| Builds changed | The experimental and local-only ones. **The default (production) artifact is not changed** (section 7) |
| Timebox | Three hours at most, begun 01:41 UTC, 28 December 2026. The CI run, about two and a half hours of waiting, is outside it |

## 1. Baseline, verified first

| What | Found |
|---|---|
| `main`; its CI | `e6f30935`; run 52168374643, attempt 1, passed `[run]` |
| The assessment's branch | `c5d08d8e`: the CSA-3 closure and the assessment, **under `docs/` only**. It does not hold `main`'s merge commit, so it was merged onto this branch (`015425a9`). Nothing in it is edited |
| Production, GET only | Deployment `24bcf385`, version `1a5a2e0c` at 100%. Hosted AI off; `/api/models` lists the scripted model only; no authority. **29 of 29 served files byte-identical to CSA-3's closure list** `[run]` |
| `main`'s three artifacts | Built here, in the folder the candidate's were later built in |

## 2. What changed

| | Where | What |
|---|---|---|
| **RR-N1** | `workspace/editors.tsx` | Two handlers |
| **PA-3** | `workspace/uncollected-field.ts` (new), and the seven places that show its words | Words, and which of two wordings is shown |
| **CI** | `.github/workflows/ci.yml` | The path and name of one upload, on failure |
| **Tests** | `composer-example-fields.spec.ts`, `composer-text-field-words.spec.ts` (new); `composer-receipts.spec.ts`, section R8; three unit files | Section 7 |

No shared package, rule, check, loader, schema, stored record, catalog, renderer, emitter, agent, authority or deployment setting is changed.

## 3. RR-N1: an example's State and rule fields keep what is chosen

**The cause** (established by the assessment, confirmed here). An edit is queued. Both handlers read the field's value *when the edit ran*, and by then the page had put the old value back. So the choice was stored as what was there before.

**The correction.** Each handler reads the value at the event and gives it to the edit. Nothing else. No other handler in the workspace reads its event inside a queued edit `[read]`.

**What was asked, and where it is shown.** Every test below reads the field, and the draft as stored, after every choice.

| Asked | Test | Result |
|---|---|---|
| Chosen, changed, cleared: State | EF1, in the Sample, an Astryx project and a shadcn/ui project | Shown and stored. Cleared, the draft has no `state` at all. **Nothing else in the draft differs** |
| Chosen, changed, cleared: the rule | EF2, the same three | The same. The rule field has no empty choice: "It is shown" clears it, as before |
| Persistence, reload | EF1, EF2 | There after a reload; cleared after one too |
| Checks | EF3 | The rule the check names is chosen, and that check passes. **An example held to a state its data does not reach is still refused**, in the same words; cleared, it passes |
| Approval | EF3, in the Sample, an Astryx project and a shadcn/ui project | Offered once the checks pass; the approved version holds the choice |
| Keyboard | EF1, EF2 | The list opened and chosen from by key, and changed by key while closed |
| Mouse | [mouse/](pilot-a-readiness-corrections-evidence/mouse/) | A real pointer in a visible browser, at 0.9.1: both fields in the Sample; State in a shadcn/ui project. **There the script did not reach the rule list's rows, in either build**, so that one rests on EF2 |
| A2UI 0.9.1 and 1.0 | All of EF | Both |

**Failing first** `[run]`. At `main`'s artifact all ten EF tests fail, at both versions, each at its first choice.

**Unchanged.** Eligibility, the checks and the stored form: no file that decides or stores them is touched, their own tests pass unedited, and EF3 shows a refusal that must stay.

**Fast keys** `[run]`. Two arrow presses, 0 to 250 ms apart, 42 pairs: every pair ended on the second state, shown and stored.

## 4. PA-3: the shadcn/ui text field, described one way

**What is true** `[run]`: a person can type into it in the preview; nothing typed is declared, stored or sent; and a composition cannot make it do so. That is the accepted limitation I1 (A3-I), unchanged. Astryx's text field can be declared as typed input.

The assessment named three places. **Seven were found and corrected.** The words are in one file.

| Place | Said before | Says now |
|---|---|---|
| The insert list | "A one-line field, labelled." | "… A person can type into it in the preview. What is typed is not sent." |
| The element's heading in the inspector | "Content only: a person can’t type into it or press it" | "A person can type into it in the preview. What is typed is not collected or sent: a text field from this design system cannot take typed input in a composition yet." |
| A button's "Also sends what was typed in" | "No typed field is shown everywhere this is sent from." | "Nothing: a text field from this design system cannot take typed input in a composition yet." |
| Data fields | "What a person types is separate: it is set on a text field, under “What a person types”." That section does not exist for shadcn/ui | That what is typed is not a data field and is not sent, and why |
| The line under Structure | Offers "what a person types into it" | Does not offer it |
| The design system's page for the component | "Collects a value: what is entered is bound to the screen’s data." | "Can be typed into where it is drawn. What is typed is not collected or sent: …" |
| "Try it as an agent would", beside the drawn surface | Nothing | "What a person types into a text field here is not collected or sent, so no agent receives it." Only where the composition has one |

- **Astryx's words are as they were**, and its typed input is still declared, checked and sent (TF2 passes at `main` and here).
- TF1 goes to all seven places in a shadcn/ui project. It types a marker into the preview and finds it in nothing declared, stored or sent. At `main` it fails, at both versions.
- **One unit expectation is changed on purpose.** `design-system/model.test.ts` asserted that shadcn/ui's text field "collects". That was the wrong statement PA-3 corrects. It now asserts the new words, that Astryx's still collects, and that no other drawn shadcn/ui component is said to.
- Older records say otherwise (`v4/C5.md`, `v6/V6c-COVERAGE.md`, `d13a/CATALOG.md`). They describe their time and are not edited.

## 5. Reliability

### 5.1 CI keeps what a failing page test wrote

The step uploaded `playwright-report/`, which no configuration writes. It now uploads `test-results/`, where Playwright leaves, for each failed test, `error-context.md`: the error, the page as it was, and the test's source. **No reporter, trace, screenshot, retry, timeout, worker count or test selection is changed.**

**Verified by a controlled failure, outside GitHub CI** `[run]` ([ci-artifact/](pilot-a-readiness-corrections-evidence/ci-artifact/)). In a scratch worktree, the step's own command and configuration ran against a build with one protection taken out, so a real test really failed. Then `actions/upload-artifact@v4`'s own search was run on both paths: the old finds nothing; the new finds the failed test's file, 31 KB. A file left by an earlier run was gone. The failing build and the worktree were discarded.

| Limit | |
|---|---|
| The upload itself was not run when this was written | It needs GitHub. What was run is the action's own choice of files. **Corrected 28 December 2026: it has since run on GitHub, in a real failure** (CI attempt 1), and kept the failed test's file: section 12.3 |
| Unit tests, builds, a browser that does not start | They write nothing there; their output is the step's log, as before |
| Two deploy workflows upload the same dead path | `deploy-composer.yml`, `deploy-exhibit.yml`. They deploy and are not CI, so they were outside this authorization. **Recorded, not changed** |

### 5.2 Two CSA-3 review probes, in the suite

`composer-receipts.spec.ts`, section R8: six tests, at both versions.

| Probe | What it holds | With its protection taken out `[run]` |
|---|---|---|
| **Identity at the press** (the review's G1a, G1b) | Remove pressed 2, 3, 6 and 2 times, 0, 40, 100 and 250 ms apart, before the first is applied: only the one pressed goes. Two different Removes: those two go | **Control f**: all five fail, both versions |
| **The project guard** (the review's G2, "another project") | The workspace left for Projects and another project opened from there: back in the first, no receipt | **Control i**: it fails, both versions |

The three older tests nearest to these pass under both controls `[run]`; the review found that no test in the suite failed under either `[records]`. That is why these were needed. "The Sample" variant of G2 is RA-2, accepted, and is not ported. [negative-controls/](pilot-a-readiness-corrections-evidence/negative-controls/).

### 5.3 Confirmed defects, and what is still only observed

**Confirmed, and corrected here:** RR-N1; PA-3; the CI upload path. **Not defects:** the two probes cover protections that were in place.

**The CI correction explains no earlier failure.** Items 2 and 4, RO-1, RO-2, RO-4, IS-RL-15 and Q2 stay **unresolved observations**: not reproduced, not explained, not closed. What changes is that the next page test to fail in CI will leave its evidence.

**Added 28 December 2026.** That next failure was RO-2, in this increment's own CI. **It now stands at six documented occurrences, the third in CI and the first at A2UI 1.0. Its cause is unresolved**, and it is investigated first in A8, without weakening the test: section 12.4.

**Added 29 December 2026.** Q2 came back in CI, and its page and log were kept. **Its cause is established: a race in the test's set-up.** It leaves this list: [A7-CORRECTIONS.md](A7-CORRECTIONS.md), section 8. **RO-2 came back too, its seventh occurrence, and its cause is established: its test did not wait for its own watcher.** [A7-CORRECTIONS.md](A7-CORRECTIONS.md), section 9.

## 6. SW-1: deferred by the owner

**Not implemented.** The limitation is accepted temporarily, for the controlled, supervised Pilot A, on four conditions: one authoring tab for each project; disclosure in the protocol and in onboarding; no representation that concurrent edits are protected; and an assessment of coherent stale-write protection before unsupervised use.

The conditions, the demonstrated effect on compositions and journeys, and the words for the protocol and for participants are in **[../pilot-a/ONE-TAB.md](../pilot-a/ONE-TAB.md)**. The protocol itself is A9's and is not written.

**The stop condition was checked: is one tab enough?** `[run]`

| In one tab | Work lost |
|---|---|
| Reloaded, then an edit | None |
| Another page and Back, then an edit | None |
| Composer's address entered again, then an edit | None |
| Another page, **Composer opened again** and an edit, then Back to the **first** Composer page and an edit | **The later edit, silently** |
| The same, the first page reloaded before the edit | None |

**This was judged not to meet the stop condition**: no step of the Pilot leads there, Composer never opens a second page of itself, a facilitator is present, and reloading avoids it. But "one tab" alone does not cover it, so the disclosure says to reload after coming back. Chromium only.

**Corrected 28 December 2026.** This said that the owner might judge otherwise. **The owner has decided: the exception is accepted as a temporary Pilot A limitation, provided Composer is reloaded before authoring resumes after a return through browser history** (A6-DECISIONS.md, section 49).

## 7. Verification

On the candidate, `8ccb4eb5`: the three artifacts were built from it in one folder, and the tests ran against those. Only documentation follows it. Results: [regression/](pilot-a-readiness-corrections-evidence/regression/).

| What | Result `[run]` |
|---|---|
| The new tests, A2UI 0.9.1 and 1.0 | 12 of 12 at each |
| The receipts' spec with R8 | 71 of 71 at each |
| The new tests and two older ones, twice over, with eight busy loops on four cores | 40 of 40 |
| Unit tests, every package | All pass; the composer's, 2,508. Three of the authority's are skipped, as at `main` |
| Type checks | Pass |
| The experimental suite | A2UI 0.9.1: **1,409 of 1,409**. A2UI 1.0: the specs around the change with those above, 378 of 895, all pass; the rest of 1.0's is CI's |
| The local-only, real-agent and agent-mode suites; the smoke suite | Local-only 97 of 97; real agent 10 of 10; agent mode 91 of 91; smoke 294 of 294 |
| **The default artifact against `main`'s** | **30 files, none differing**, once the build id, render key, build time and content hashes are set aside |
| Build guards | `check-default-artifact`: 30 files clean. `check-experimental-deploy`, with and without the local artifact: passes |
| Production, read again after the work | 03:06 UTC, 28 December: deployment `24bcf385`, version `1a5a2e0c` at 100%, hosted AI off, no authority, 29 of 29 served files byte-identical. **Unchanged** |

**Not run here:** the web app's suite and the protocol validators, which this change does not touch; CI runs them. A real Safari, iPhone or screen reader: A8's.

**No existing page test's steps or assertions are changed.** One comment in `composer-receipts.spec.ts` that described RR-N1 as present is reworded. The two new specs are added by name to both projects' lists.

## 8. The assessment's acceptance criteria

| | Met by |
|---|---|
| C-1, 1 and 2: each choice shown and stored, by mouse and key, in three places, at both versions | EF1, EF2; mouse/ (one combination not reached by a real pointer, section 3) |
| C-1, 3: following the check's words makes it pass, and the approval is offered | EF3 |
| C-1, 4: a state the data does not reach is still refused | EF3 |
| C-1, 5: a committed page test reads what is stored, and fails at `main` | EF; failing-first/ |
| C-1, 6: confined to the two handlers | The diff |
| C-3, 1 to 3: the insert list and the inspector are true; nothing declared, checked, approved or sent changes | TF1, TF2, unit tests |
| I-1: a failing page test leaves an artifact with its error context, shown once and discarded; nothing else changed with it | ci-artifact/ |

Every earlier acceptance criterion and accepted limitation stands: I1, RA-1, RA-2, RR-N3 as recorded, and the last-writer-wins limit under SW-1's conditions.

## 9. Limitations

- The rule list in a shadcn/ui project was not operated by a real pointer (section 3). A real pointer was not tried in an own Astryx project, nor at A2UI 1.0: the page tests cover those.
- The browser was Chromium on Linux throughout.
- PA-3 is about the shadcn/ui text field as Composer describes it. It makes no claim about other design systems a repository might bring.
- The upload had not run on GitHub when this was written. **Corrected 28 December 2026: it has** (section 12.3), with one failed test and one file. A run with several failures has not been seen.

## 10. Deferred, and where each goes

| Goes to | What |
|---|---|
| **Decided since** (corrected 28 December 2026) | The one-tab exception: **accepted, with the reload requirement** (section 6). The dead upload path in the two deploy workflows: **deferred infrastructure maintenance** (section 12.6) |
| **Before unsupervised use** | Coherent stale-write protection, for compositions, journeys and screens, with the exception |
| **A9's protocol and onboarding** | The words in [../pilot-a/ONE-TAB.md](../pilot-a/ONE-TAB.md) |
| **A8, unchanged** | Items 2 and 4; RO-1, RO-2 (cause established since, on 29 December 2026: [A7-CORRECTIONS.md](A7-CORRECTIONS.md), section 9; one observation of it stays for A8), RO-4; IS-RL-15; Q2 (cause established since, on 29 December 2026: [A7-CORRECTIONS.md](A7-CORRECTIONS.md), section 8; one observation of it stays for A8); conversion outcomes; wireframe and undrawn components' wording; RR-N2; SD-N3, SD-N4; RA-6. And, as the assessment asked if SW-1 was not authorized: that the disclosure is where a participant meets it |
| **With A7's documents, unchanged** | PA-5, the catalog counts |
| **After the Pilot, unchanged** | Items 3, 5 and 6; RO-3; CF-N3; O-4; PA-4; PA-6; the mutation script |

## 11. Not done

A7, A8, A9, CSA-4, C1 to C6 and connected-execution readiness were not begun. Nothing was merged or deployed. Hosted AI and the authority were not touched. No storage change was made and the scratch stale-write patch was not used. No retry, timeout, threshold, exclusion or assertion was relaxed.

The increment stops at its one CI run and, if that passes, at independent acceptance. What CI found is for that acceptance's record: nothing is pushed after the run starts.

## 12. Accepted, integrated and closed

Sections 1 to 11 stand, but for the three statements the independent review found outdated, each corrected where it stands and dated 28 December 2026: that the one-tab exception was the owner's to judge (sections 6 and 10, and ONE-TAB.md), that the upload had not run on GitHub (sections 5.1 and 9), and RO-2's count (section 5.3). Evidence: [pilot-a-readiness-corrections-closure-evidence/](pilot-a-readiness-corrections-closure-evidence/).

### 12.1 Acceptance

The owner accepted pull request 206 at `50241c054f9b3752d9bcbfc434ee2ade2aa553f3` on the independent review ([../pilot-a-readiness-corrections-review/REVIEW.md](../pilot-a-readiness-corrections-review/REVIEW.md), `12c5ca9e`, **ACCEPT**, no confirmed defect), and authorized the merge, its verification and this closure. The review is preserved unedited at `a56ca134`: its tree is the review branch's, 44 of 44 checksums.

| Formally accepted | |
|---|---|
| **RR-N1** | An example's State and rule fields keep what is chosen. **The gap in section 3 is closed by the review**: a real pointer on the rule list in a shadcn/ui project, in an own Astryx project and at A2UI 1.0; 38 of 38 choices shown and stored |
| **PA-3** | The shadcn/ui text field, described one way in seven places |
| **Both CSA-3 regression tests** | Identity at the press; the project guard. The review reproduced both negative controls |

**The review's disclosure.** The reviewer did not have `DECISIONS-AFTER-CI.md`. They received the substance of the owner's decisions through the review instructions, treated it as authoritative, and did not review anything the file says beyond it. The original is now preserved in [preserved/](pilot-a-readiness-corrections-closure-evidence/preserved/), unedited. It says of itself that it is not in the repository; that was true when it was written.

### 12.2 CI

The owner authorized **one rerun of the failed `test` job**, on the unchanged head, after attempt 1. Nothing else was rerun.

| | Pull request, attempt 1 | Pull request, attempt 2 (the authorized rerun) | Main |
|---|---|---|---|
| Run | 52216685161 | 52216685161 | **52290969524**, `push`, attempt 1 |
| Tested | Merge `3cf6cfd8`, tree `1eb2e78e` | The same | `92c73fa2`, the same tree |
| Result | **Failed: RO-2** | **Passed, every step** | **Passed, every job**, to 14:44:43Z. Nothing was rerun |
| Composer units; all units | 2,508; 4,691 | The same | The same |
| Web; smoke; agent | 109, 4 skipped; 294; 91 | The same | The same |
| Experimental, both A2UI versions | **1 failed**, 2,298 passed, 5 skipped | 2,299 passed, 5 skipped | 2,299 passed, 5 skipped |
| Local-only build and isolation check | Not reached | Passed | Passed |
| Local-only; real agent | Not reached | 97; 10 | 97; 10 |
| Performance (limits 1.35 and 2.1; nothing recalibrated) | Strip 1.0537, Overview 1.6470 | 1.0951, 1.6187 | 1.0307, 1.6297 |
| `protocol-p0` | Passed | Not run again | Passed |
| `production-hosted-ai-off` | Skipped: a push to `main` only | Skipped | Passed |

Both attempts' complete evidence is preserved as it was collected, in two archives. Their checksums, and those of every file in them, verify ([checked.txt](pilot-a-readiness-corrections-closure-evidence/preserved/checked.txt)).

| File | SHA-256 |
|---|---|
| `ci-52216685161-complete.tar.gz`, attempt 1, with the Playwright artifact | `d1042c91648ba96a7579deae04652cac2573aacbac2a8855744d3c787e75160b` |
| `ci-52216685161-attempt-2.tar.gz` | `a5ecbf5c4afe0babfbb7e34035094ac3da1d4bbe77ac430c19b0286f9ec6598c` |
| `DECISIONS-AFTER-CI.md` | `75f1f70ec4336482cc443e86123aaae053bbadc609c573fee3f2b5268dfa477e` |

### 12.3 GitHub kept what the failing test wrote

**The CI correction worked in its first real failure.** Attempt 1 uploaded `playwright-test-results`, artifact 18024538892, 7,638 bytes. Its digest is the same in the job's log, in GitHub's record and of the downloaded file (`3f1aa5d0…9998`). It holds the failed test's `error-context.md`: the error, the page and the test's source. It holds no timing (the review's O-1). GitHub deletes its own copy on 4 January 2027; the archive keeps it. Main's run had no failure, so it uploaded nothing.

### 12.4 RO-2: unresolved

**The sixth documented occurrence, the third in CI, the first at A2UI 1.0**: `e2e/composer-v6d.spec.ts:102`, attempt 1. The test expected to sample "Checking… (unavailable)" and sampled only "Ask again"; the focus assertion before it passed.

**Its cause remains unresolved.** The same tree has failed once and passed twice since, on the rerun and on `main`; neither pass explains or resolves it. Its investigation is **prioritized during A8, without weakening the test**.

**Added 29 December 2026.** It came back once more, the seventh occurrence, and the owner brought the investigation forward. **Its cause is established: the test did not wait for its own watcher, and the state it looks for is very short.** That this is what failed here is not proven, because nothing of the timing was kept. [A7-CORRECTIONS.md](A7-CORRECTIONS.md), section 9.

### 12.5 The merge, the artifacts and production

Before merging, the head, `main`, the tested merge, both CI attempts, the review and production were as accepted.

| | |
|---|---|
| **Merge commit** | **`92c73fa24ad71c8b0edda37e137b8698c1d3bcd3`**, 2026-12-28T12:03:43Z, the call pinned to the accepted head |
| Parents | `e6f30935deb5c6f1ae29f87bdfb0a55168fcc1dd` and `50241c054f9b3752d9bcbfc434ee2ade2aa553f3` |
| **Tree** | `1eb2e78e3f0032b0d55a209dac51b60045bdc150`, **the accepted head's** and the tested merge's |
| Default artifact, built at the merge | Against `main`'s before it and the accepted head's: 30 files, none differing once the build's own identifiers, times and hashes are set aside |
| Experimental and local-only | Against the accepted head's: as above, but for webpack's loader, whose one-letter local names were given out differently, one for one ([webpack-names.txt](pilot-a-readiness-corrections-closure-evidence/isolation/webpack-names.txt)). Every guard passes |
| **Deployment** | The existing integration deployed the merge: deployment **`3d098044`**, version **`4c56ce41`**, 100% since 12:06:23Z. Its settings are `1a5a2e0c`'s. Nothing was deployed by hand |
| **Served** | 29 files: the 24 scripts, style sheets and fonts are byte-identical to before; the pages differ in the build id and render key. Clean of the 138 markers; no word of this increment. The same 29, byte for byte, after main CI (14:45Z) |
| Hosted AI; authority | **Off**; **absent**, `/api/authority` 404 |

**Production's behavior does not change, and no connected execution is activated or authorized.**

### 12.6 What is carried

| | |
|---|---|
| **SW-1** | **Temporarily deferred, for the controlled, supervised Pilot A only.** One authoring tab for each project. **After a return through browser history, Composer must be reloaded before authoring resumes.** The words for the protocol and onboarding: [../pilot-a/ONE-TAB.md](../pilot-a/ONE-TAB.md) |
| **Before unsupervised use** | **Coherent stale-write protection is required**, for compositions, journeys and screens, with the history exception |
| **To A8, first** | **RO-2** (investigated since, on 29 December 2026: [A7-CORRECTIONS.md](A7-CORRECTIONS.md), section 9. What stays for A8 is an observation, not a cause) |
| To A8, as nonblocking observations | **The preview's redraw (O-3)**: what is typed into the drawn shadcn/ui text field is gone at the next edit that redraws the canvas. **The queued edit's display (O-2)**: while an edit waits to be applied, a field shows its previous value, then the chosen one. Not perceptible without delay; every queued edit in the workspace does it, and this increment did not introduce it |
| Also from the review | O-1, no timing in the failure artifact: A8, with RO-2. G-1, real devices and browsers: A8. O-4, PA-3's words are chosen by component name: before a repository's own design system is in scope. O-5 and O-6, preview uploads and Cloudflare's analytics tag: for the record |
| **Deferred infrastructure maintenance** | The upload path in `deploy-composer.yml` and `deploy-exhibit.yml`, which nothing writes to |
| Unchanged | Everything else in section 10; I1, RA-1, RA-2, RR-N3; the inherited exception `a6-2-evidence/main-ci-failure`, 27 of 28 |

**Two different things, kept apart.** *Typing into the visual preview* is possible with the shadcn/ui text field, and what is typed there lasts only until the canvas is redrawn. *Collecting or sending typed values through an authored composition* is not possible with it: nothing typed is declared, stored or sent (I1). O-3 is about the first. It is not a loss of collected data, and correcting it would not provide the second.

### 12.7 The automatic review, not corrected

GitHub's automatic Copilot reviewer posted one comment at 12:13Z, after the merge ([post-merge/](pilot-a-readiness-corrections-closure-evidence/post-merge/)). No reply was posted.

| | |
|---|---|
| On an evidence tool of CSA-3's closure, `mirror.py` | That files named only by production's own pages are fetched last and what they name is not followed, so the mirror could be incomplete. **True of the code; without effect on the result of either closure**; this one's tool is the same. Every static path that any of the 29 mirrored files names is mirrored, as are the four chunks webpack names by computation ([mirror-refs.txt](pilot-a-readiness-corrections-closure-evidence/post-merge/mirror-refs.txt)). The same holds for production as CSA-3's closure recorded it. The tool stays as it is |

### 12.8 Closed

**The targeted Pilot A readiness corrections are merged and formally closed.** A7, A8, A9, CSA-4, catalog expansion (C1 to C6) and connected-execution readiness have not begun, and each needs its own authorization. The records are documentation-only commits on the implementation branch after the merge, with no new pull request: `a56ca134` the review, then the closure. **Next: the product owner's checkpoint for A7.**
