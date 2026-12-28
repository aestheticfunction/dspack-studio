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
| The upload itself was not run | It needs GitHub. What was run is the action's own choice of files |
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

**This was judged not to meet the stop condition**: no step of the Pilot leads there, Composer never opens a second page of itself, a facilitator is present, and reloading avoids it. But "one tab" alone does not cover it, so the disclosure says to reload after coming back. **The owner may judge otherwise.** Chromium only.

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
- The upload was not run on GitHub (section 5.1). The first failing run will show it.

## 10. Deferred, and where each goes

| Goes to | What |
|---|---|
| **The owner, now** | The one-tab exception (section 6). The dead upload path in the two deploy workflows (section 5.1) |
| **Before unsupervised use** | Coherent stale-write protection, for compositions, journeys and screens, with the exception |
| **A9's protocol and onboarding** | The words in [../pilot-a/ONE-TAB.md](../pilot-a/ONE-TAB.md) |
| **A8, unchanged** | Items 2 and 4; RO-1, RO-2, RO-4; IS-RL-15; Q2; conversion outcomes; wireframe and undrawn components' wording; RR-N2; SD-N3, SD-N4; RA-6. And, as the assessment asked if SW-1 was not authorized: that the disclosure is where a participant meets it |
| **With A7's documents, unchanged** | PA-5, the catalog counts |
| **After the Pilot, unchanged** | Items 3, 5 and 6; RO-3; CF-N3; O-4; PA-4; PA-6; the mutation script |

## 11. Not done

A7, A8, A9, CSA-4, C1 to C6 and connected-execution readiness were not begun. Nothing was merged or deployed. Hosted AI and the authority were not touched. No storage change was made and the scratch stale-write patch was not used. No retry, timeout, threshold, exclusion or assertion was relaxed.

The increment stops at its one CI run and, if that passes, at independent acceptance. What CI found is for that acceptance's record: nothing is pushed after the run starts.
