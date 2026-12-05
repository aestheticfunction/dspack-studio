# D1.2: agents and tasks, against the local test authority

**Status: accepted and merged** (#165, merge commit `c8039f6`, at the accepted head `32489d9`). The independent review, the owner's decision and the post-merge verification are in [ACCEPTANCE.md](ACCEPTANCE.md); the review itself is preserved in [../d12-review/](../d12-review/). This record was corrected after the review (R16 to R18, and section 7's limitations) without changing D1.2's code. D1.2 extends D1.1b's connected workspace. In the existing Agents segment, a designer can now answer three questions:
- whether one agent group has the experiences a task needs;
- what prevents a task from running;
- which composition, at which exact version, needs attention.

Nothing is deployed or connected to anything outside the computer it runs on. No participant has been recruited or contacted, and no walkthrough session has taken place.

- **Where it runs:** only in the local-only artifact (`apps/composer/out-local`), served by D1.1b's local demonstration runner on 127.0.0.1, against the local test authority with synthetic people, agent groups and keys.
- **What did not change:** none of these differ from the base:
  - the runner;
  - the authority (`apps/authority`, its confirmation registry and its boundary tests);
  - the shared packages, the lockfile and CI.

  The public Composer, its default build and the deployable experimental build contain none of D1.2 (section 6).

| | |
|---|---|
| Base | `main` at `3667e86`, the merge of D1.1b (#164) at its accepted head `63c5874` |
| Before D1.2, on this branch | `1923cf2`: the final D1.1b review, preserved byte-identical. `af1a184`: D1.1b's acceptance, integration and production verification ([../d11b/ACCEPTANCE.md](../d11b/ACCEPTANCE.md)) |
| Head | The pull request's head commit; exact-head CI is recorded in the pull request |
| Plan | [../PLAN.md](../PLAN.md): section 3.3 (the narrowed scope), section 4 (AC37 to AC46), section 5 (Part C) |
| Design | [DESIGN.md](DESIGN.md): the question, the domain, placement, the staging pattern, what was subtracted, boundaries, methods |
| Concept | [CONCEPT.md](CONCEPT.md): "publish what you tested", observed and not executed or confirmed |
| Walkthrough | [WALKTHROUGH.md](WALKTHROUGH.md): Part C, goals C1 to C7, for human sessions that have not taken place |
| Roadmap | [ROADMAP.md](ROADMAP.md): a planning-only assessment of nine capabilities, and the D1.3 sequence challenged |
| Screens | [screens/](screens/), with [measurements.json](screens/measurements.json) |
| Logs | [evidence/](evidence/): the failing-first runs and the runs after, with local paths replaced by `<repo>` and `<scratch>` |

## 1. What was built

| Item | What a designer sees | Where |
|---|---|---|
| **The connected Agents view** | In the Agents segment, beside Compositions and Playground, there is no new navigation, destination or theme. The ask row has: Agent group, Test key (with what it may do), the workspace's own A2UI control (moved here, so the page still has exactly one), and **Ask now**, the only primary action. | `connected/agents.tsx` (`ConnectedAgents`), `library.tsx` |
| **An answer's identity** | An answer is for one agent group, one test key and one A2UI version, and it is drawn only for that identity. Answers asked in this page are kept as chips, each with its time. One for another A2UI version is disabled. | `connected/model.ts` (`identityOf`), `connected/connection.ts` |
| **Source, time and assembly** | Every answer says where it came from and when: "Asked at 15:31:04 with the test key concierge-test-full, in A2UI 0.9.1 · local test authority. Publication records as read at 15:31:04." It also says how it was made: "Put together from separate requests, one after another: not one snapshot" (discovery, one task check per task, the publication records). | `agents.tsx` (`agents-source`) |
| **Freshness** | Each state is decided in one function: not asked, asking, current, old ("Asked before the latest change to the publication records"), no answer arrived (with the earlier answer dated), runner unreachable, refused, unavailable, and the demonstration changed. When an ask for another identity is in flight, Ask now is disabled, and the ask in flight is named. | `model.ts` (`freshnessOf`); DESIGN.md, section 2 |
| **Five levels, kept apart** | The group's view has three parts:<br>- **Tasks:** each task is a card listing its steps in order. Each step shows the exact version selected, or its own blocking sentence. The card has "Screens in place" and "Eligible to run, for *key*" as separate pills, the stop reason and the confirmation step.<br>- **Offered:** per composition, the exact versions this key's discovery answer offers in the A2UI version asked.<br>- **Publication records:** labelled RECORD, live or ended, and why an ended one ended.<br>The highest-matching-offered rule (S3) is unchanged. | `model.ts` (`groupViewOf`) |
| **Task inspection** | Every blocking step is listed, each with the authority's closed code translated into a sentence (one table, `connected/codes.ts`). An unknown code gets the generic sentence. A task the authority would not answer for this key is listed as "not answered for this key", with no invented step. In the version's Publish panel, "What agents get" lists only the tasks whose steps involve that version: an unrelated task, and a refused check (which carries no steps), are counted, never listed as its tasks. | `model.ts` (`levelsOf`, `groupViewOf`), `panel.tsx` |
| **Exact-version navigation** | A selected step or an offered version is a link only when this device holds exactly that version (the same composition, number and content hash). It opens on its Publish panel, in the A2UI version asked, with a notice saying why it was opened. Otherwise the view says "(this device holds a different v5, so it isn't opened)" or "(this device doesn't hold v6)". The latest version is never opened in its place. | `model.ts` (`holdingOf`), `agents.tsx`, `library.tsx` (`chooseAgents`) |
| **Agents and the Publish panel** | Agents reads; the Publish panel writes. Each leads to the other: from a step to the exact version's panel, and from the panel's "What agents get" to "See every task for *group* in Agents". | `panel.tsx` (`open-agents`), `agents.tsx` |
| **The staging pattern** | A closed disclosure, "Trying a version in staging first", gives the five steps (DESIGN.md, section 4). Nothing is promoted automatically, and nothing is published to two groups at once. | `agents.tsx` (`agents-staging`) |
| **"Observed elsewhere"** | A fourth voice in the publish dialog, beside Rule, Not known and Last observed. It appears only when this page holds an answer from another group, in the same A2UI version, in which a step selected exactly this version. It says "Observed only: nothing was run or confirmed", and that the target group may be told something different. | `model.ts` (`observedElsewhere`), `panel.tsx`; [CONCEPT.md](CONCEPT.md) |
| **The device's own evaluation** | In the connected build it stays, as D1.1a built it, under a closed disclosure: "What the Playground on this device can use". The deployable experimental build's Agents segment is unchanged. | `library.tsx`, `connected-off.ts` |

## 2. Acceptance criteria

AC37 to AC46 are this increment's (PLAN.md, section 4). Every answer in the browser tests is the real authority's, asked by the real runner with a key it keeps.

Some preconditions are made through the runner's allowlisted routes, with the product's origin, exactly as the page sends them: sending v5, publishing it, and ending a publication to set up a group. The journeys a designer takes are driven in the page: ask, open the exact version, stop publishing, publish to the intended group, ask again.

| AC | Result | Evidence |
|---|---|---|
| AC37 Identity | **Met** | Browser: "ready and eligible with the full key; screens in place but not eligible with the find-only key; each answer is its own key's"; "published for A2UI 0.9.1 and not offered in 1.0; the 0.9.1 answer is kept for 0.9.1". Unit: "identity: …" (2 tests) |
| AC38 Freshness | **Met**, with the review's R1 and R2 (section 7) | Browser: "a lost observation keeps the earlier answer, dated, as not current; Ask now recovers; a changed publication makes an answer old"; "the demonstration changes: nothing asked before is drawn as this session's". Unit: "freshness: …" (11 tests) |
| AC39 Records, offers and selection kept apart | **Met** | Browser: the v5 test (records, offers and selection per step), the A2UI 1.0 test (a live record, nothing offered). Unit: "records and offers: …" (4 tests) |
| AC40 Screens in place and eligible to run, for the key that asked | **Met** | Browser: the find-only test: "Screens in place" and "Not eligible to run, for concierge-test-find-only", with the key's fact "may only find" and "holds for this key only, not for every agent in concierge-test". Unit: "the group's tasks: …" (7 tests) |
| AC41 Every blocking step; no invented reason; only the version's own tasks | **Met**, with the review's R8: a task listed because the authority weighed this version for a capability step reads as unrelated | Browser: "several blocked steps are all listed; …" (Convert an estimate to a project: all three steps). Unit: "multiple blocked steps …", "an unknown step code is never given a reason Composer made up", and D1.2's four `model.test.ts` tests for the version in view |
| AC42 Exact-version navigation | **Met**; the absent case by unit test only | Browser: "navigation opens only the exact version: a different v5 on this device is said, and nothing else is opened"; the v5 and staging tests open exactly v5 and v4. Unit: "navigation: …" (3 tests). A selected version absent from the device was unit-tested, not reproduced in the running product: each read adopts the authority's stored definitions, so it cannot be reached there (review R7) |
| AC43 Staging, then the intended group, as two separate publications | **Met** | Browser: "staging first: a composition missing in one group; open the exact version; publish it to the intended group separately; observe that group". Staging's record stays live after the second publication |
| AC44 Observed, not executed or confirmed | **Met**, with the review's R4 to R6: a later lost ask of the source group is not said; the time has no date; two keys of one group share a React key | Browser: the staging test reads "Observed elsewhere" in the dialog, including "Observed only: nothing was run or confirmed." Unit: "publish what you tested: …" (4 tests). No user-facing string in the connected workspace says "tested", "verified", "certified" or "safe" (a source search, not a test) |
| AC45 One ask at a time; an answer lands on its own identity | **Met** | Browser: "switching group, key or A2UI version while an ask is in flight: the answer lands on its own identity only". Unit: `connection.test.ts`, "D1.2: each ask is held for its own agent group, A2UI version and test key" (6 tests, "one ask at a time: a second Ask now while one is in flight sends nothing" among them) |
| AC46 Responsive and accessible | **Met for every control D1.2 adds** | Browser: "the Agents view at {1440, 820, 390} px: no axe finding, no overflow, keyboard to Ask now, targets of 24 px, and 44 px on a phone". Section 5: five widths measured. The older D1.1a device-evaluation controls ("What the Playground on this device can use") are excluded from that target-size assertion by selector; opened, they are 21 px high at every width (review R11) |

**D1.1b's criteria stay met.** The D1.1b local suite (43 tests, the twelve-step journey among them) passes unchanged beside D1.2's 12 (section 6). One D1.1b unit expectation was deliberately changed (section 6).

## 3. Boundaries

| Boundary | How it holds |
|---|---|
| Reads only, through existing routes | The Agents view uses D1.1b's `GET /runner/v1/session`, `GET /runner/v1/publications` and `POST /runner/v1/observations`. Its only writes are D1.1b's existing Publish panel actions, reached by navigation. No runner route, allowlist entry, authority route, registry entry, shared-package or authentication change: `git diff 3667e86 -- apps/authority apps/composer-runner packages pnpm-lock.yaml .github` is empty |
| No agent execution from the browser | No session, action, adapter or settlement starts from the page. The Playground stays device-local |
| Keys stay in the runner | The page receives key labels and scopes only. Unchanged from D1.1b, the runner refuses whole any response that would carry key material. Two further checks found no key text: the measurement scenes scanned every runner response and the page (`measurements.json`, `keyMaterialInResponses` and `keyMaterialInPage`), and D1.1b's AC12 tests (responses, storage, the page, the console and every file of `out-local`) pass. The committed screens show key labels only |
| Loopback, Host, Origin, person and generation, uncertain writes, private inputs, exact publication identity | D1.1b's, unchanged; the Agents view adds no write |
| Nothing asked is persisted | Answers live in the page's memory and are gone on reload. No observation history is kept anywhere |
| The deployable build contains none of it | `connected-off.ts` exports empty stand-ins (`AGENTS_CSS`, `ConnectedAgents`, `chooseAgents`); section 6 |
| Iframe and origin separation | Unchanged: the harness frames the product, and the product's CSP allows `connect-src 'self'` only |

## 4. Demonstrations

Each was run against the runner and the local test authority at the code under review, and captured at 1280 (and at 390 where noted). The local suite asserts the same states.

**1. Ready and eligible** ([02](screens/02-ready-eligible-1280.jpg), at five widths; [02 whole](screens/02-ready-eligible-1280-whole.jpg)). The answer for concierge-test, concierge-test-full and A2UI 0.9.1 is:
- **Reserve a hotel:** screens in place, eligible to run for concierge-test-full; Hotel search v2 and Hotel results v4 selected, each a link; the confirmation step reviewed.
- **Convert an estimate to a project:** all three steps missing a screen ([06](screens/06-three-blocking-steps-card.jpg)).
- **Offered:** Hotel search v2 and Hotel results v4.
- **Records:** both live.

**2. Screens in place, not eligible, for one key** ([03a](screens/03a-find-only-not-asked-1280.jpg), [03b](screens/03b-find-only-not-eligible-1280.jpg), [03c](screens/03c-find-only-reserve-hotel-card.jpg); 390 too). With the find-only key the view first says "Not asked …", and the full key's answer stays a chip. Then the same task reads "Screens in place" and "Not eligible to run, for concierge-test-find-only", with the authority's reason. The key's fact says it "may only find", and that what it is told holds for this key only.

**3. Not offered in another A2UI version** ([04](screens/04-a2ui-1.0-not-offered-1280.jpg)). Asked in A2UI 1.0, nothing is offered. The records are live but for A2UI 0.9.1, and the view says a version published for one A2UI version is offered only in that one. The 0.9.1 answer stays as a chip, disabled while 1.0 is chosen.

**4. A selected version without a reviewed confirmation step** ([05](screens/05-v5-not-eligible-1280.jpg), [05b](screens/05b-v5-reserve-hotel-card.jpg); 390 too). After v5 is sent, approved for 0.9.1 and published to concierge-test, Reserve a hotel reads:
- screens in place; Hotel results **v5** selected (the highest matching offered);
- not eligible to run, for concierge-test-full;
- "The confirmation step of Hotel results v5 is not on engineering's reviewed list." It is said once.

v4 stays offered beside v5 ([07](screens/07-v4-and-v5-offered.jpg)), and both records are live ([07b](screens/07b-records-v4-and-v5-live.jpg)).

**5. From the step to the version, and back** ([08](screens/08-opened-exactly-v5-1280.jpg) to [11](screens/11-v4-selected-again-1280.jpg)):
- The step's "v5" opens exactly Hotel results v5, on its Publish panel, with "Opened Hotel results v5 from Agents: exactly the version selected …".
- Stop publishing v5 to concierge-test ([09](screens/09-stop-publishing-v5-dialog-1280.jpg)).
- The panel's "See every task for concierge-test in Agents" ([10](screens/10-publish-panel-see-every-task-1280.jpg)) returns to Agents, which asks again: v4 is selected, eligible to run ([11](screens/11-v4-selected-again-1280.jpg)).

**6. Staging first, then the intended group** ([12](screens/12-staging-ready-eligible-1280.jpg) to [16](screens/16-intended-group-observed-after-publishing-1280.jpg); 390 for 15 and 16). The setup: Hotel search v2 and Hotel results v4 published to concierge-staging, and Hotel results v4's publication to concierge-test ended. Then:
1. concierge-staging is asked: Reserve a hotel is ready and eligible with v4 ([12](screens/12-staging-ready-eligible-1280.jpg)).
2. concierge-test is asked: Reserve a hotel's Hotel results step reads "Missing a screen: no version of Hotel results is offered to this group in A2UI 0.9.1." The record reads "Hotel results v4 · A2UI 0.9.1 · ended by a person" ([13](screens/13-intended-group-missing-hotel-results-1280.jpg), [13b](screens/13b-intended-group-records.jpg)).
3. Back on staging's answer (its chip), the step's "v4" opens exactly v4 ([14](screens/14-opened-exactly-v4-from-staging-1280.jpg)).
4. The publish dialog for concierge-test shows the fourth voice ([15b](screens/15b-publish-dialog-whole.jpg)): "In concierge-staging at 15:37, with concierge-staging-full: Reserve a hotel selected exactly v4, eligible to run for that key. Observed only: nothing was run or confirmed. concierge-test is a separate group, and may be told something different; ask it after publishing."
5. After a second, separate publication, concierge-test is asked: v4 is selected and eligible ([16](screens/16-intended-group-observed-after-publishing-1280.jpg)). Staging's publication stays.

**7. Only the exact version opens** ([17](screens/17-cannot-open-a-different-v5.jpg), [17b](screens/17b-cannot-open-a-different-v5-1280.jpg)). Another person stores a different v5, which is published. This device holds its own v5 draft, so the step reads "v5 (this device holds a different v5, so it isn't opened)", with no link. Nothing else is opened.

**8. Freshness:**
- **No answer arrived** ([18](screens/18-lost-answer-earlier-kept-1280.jpg)). With "Runner stops answering", Ask now gets no answer. The view says no answer arrived, that whether the runner asked the authority is not known, and that the answer shown is from the earlier time. Asking again after the fault recovers.
- **Old** ([19](screens/19-old-after-a-change-1280.jpg)). After a publication changes, the earlier answer reads "Asked before the latest change to the publication records."
- **The demonstration changed** ([20](screens/20-demonstration-reset-1280.jpg)). After a reset, nothing asked before is drawn, and Ask now is disabled until a reload.

**9. One ask at a time** ([21](screens/21-asking-1280.jpg) to [23](screens/23-answer-kept-for-its-own-identity-1280.jpg)):
- While concierge-test is being asked, switching to concierge-staging with the find-only key shows "Not asked …". Ask now is disabled, with "Asking concierge-test with concierge-test-full in A2UI 0.9.1 now. Ask now waits until that answer arrives."
- When the answer arrives, it lands on concierge-test's chip, not on the identity in view.

**10. The device's own evaluation, and the harness** ([24](screens/24-device-evaluation-disclosure-1280.jpg), [25](screens/25-harness-agents-1440.jpg)). The disclosure opens on D1.1a's device evaluation, labelled as not the authority's answer. The harness bar stays outside the product frame.

**11. The device-only build is unchanged** ([26](screens/26-device-only-agents-1280.jpg), 390 too). The deployable experimental build's Agents segment is D1.1a's, with "This device only", and it made no runner request.

## 5. Measurements and design review (report-only)

### Measurements

Captured with a fresh profile, the guide dismissed, on the Agents segment. The raw values are in [measurements.json](screens/measurements.json).

| Width | Ask row top | Answer top | First task top | Overflow | Controls under 44 px | axe |
|---|---|---|---|---|---|---|
| 1440 × 900 | 230 | 405 | 484 | 0 | Desktop: selects 42, A2UI select and Ask now 40, chips 32, version links 24, the staging disclosure 32 | none |
| 1280 × 800 | 230 | 405 | 484 | 0 | As at 1440 | none |
| 1024 × 768 | 268 | 443 | 522 | 0 | As at 1440 | none |
| 820 × 1180 | 473 | 664 | 743 | 0 | none | none |
| 390 × 844 | 554 | 764 | 882 | 0 | none | none |

**Other measurements:**
- **No control under 24 × 24 px** at any width.
- **Tab stops:** 5 from the Agents segment to Ask now, at every width.
- **Ask to answer:** 105 to 126 ms on loopback, over the five widths.
- **Horizontal scrolling:** none on the page or in the view. The one inner scroller is D1.1a's discovery JSON, inside the closed device disclosure.
- **Key material:** none in any runner response or in the page.

### Design review

The methods are gstack design-review and plan-design-review, applied report-only.

**Trunk test,** on the Agents view at 1280 and 390, asked and not asked:

| Question | Answer |
|---|---|
| Where am I? | Library, the Agents segment, and the scope label "Astryx sample · Local test authority (synthetic) · signed in as Ana". **Passes** |
| What is here? | "Agents on the local test authority", one sentence of scope, and the answer, with its source and time. **Passes** |
| What can I do? | Ask now, the one primary action; links to exact versions. **Passes** |
| How do I get back? | The segment control; from a version, "See every task … in Agents". **Passes** |

**Goodwill reservoir** (heuristic, starting at 70), over C5's path: staging first, then the intended group.

```
Goodwill: 70 ████████████████████░░░░░░░░░░
  Open Agents                    70 → 75  (+5 one question, one action, the scope said once)
  Ask concierge-staging          75 → 85  (+10 the answer, its source and time; the task first)
  Ask concierge-test             85 → 90  (+5 the missing screen named, with the record that ended)
  Find staging's answer again    90 → 85  (−5 the earlier answer is a chip; easy to miss)
  Open v4 from the step          85 → 90  (+5 exactly v4, and a notice saying why it opened)
  Publish to concierge-test      90 → 95  (+5 "Observed elsewhere": what staging was told, observed only)
                                 95 → 90  (−5 the dialog is long: four voices before the button)
  Ask concierge-test again       90 → 95  (+5 "See every task … in Agents" returns with the group chosen)
  FINAL: 95/100
```

**Plan-design-review, the seven passes, after building** (ratings are the reviewer's, report-only; before building, see DESIGN.md, section 9):

| Pass | Before | After | What a 10 needs |
|---|---|---|---|
| 1. Information architecture | 7 | 9 | Tasks first, then offers and records, each with its source. A 10 would show at a glance which task changed since the last answer (needs history, which is excluded) |
| 2. Interaction states | 6 | 9 | Nine states, each with one sentence. A 10 would survive a reload (needs persisted observations, excluded) |
| 3. Journey | 6 | 8 | Step to version, and back. The way back to staging's answer is a chip (O2) |
| 4. AI slop risk | 9 | 9 | A card is a task; nothing decorative |
| 5. Design system | 8 | 9 | D1.1a and D1.1b components and tokens only; the disclosure markers were added to match |
| 6. Responsive and accessibility | 6 | 9 | No overflow, no axe finding, 24 px and 44 px targets, keyboard order. The 760 px column at desktop widths (O1) |
| 7. Unresolved decisions | — | — | Section 9 |

**Fixed during the review.** Each fix has a failing-first test ([evidence/failfirst-targets.log.txt](evidence/failfirst-targets.log.txt), [evidence/failfirst-polish.log.txt](evidence/failfirst-polish.log.txt)):

| # | Finding | Before | After |
|---|---|---|---|
| F1 | The version links ("v4") were narrower than the 24 px minimum target | 15 × 24 px; 15 × 44 on a phone. 3 of 3 width tests failed | At least 24 × 24, and 44 × 44 under 900 px |
| F2 | The v5 card said the confirmation step was not reviewed twice: once as the stop reason, once as the confirmation line | The line present (the v5 test failed) | The line is omitted when the stop reason already says it |
| F3 | While another identity was being asked, Ask now was disabled with no reason given | No sentence (the in-flight test failed) | "Asking G with K in A2UI P now. Ask now waits until that answer arrives." |

Two smaller corrections, checked in the screens: the staging and device disclosures had lost their markers, because the shared `.cl-tech summary` style hides the native one, so they now have their own ▸/▾ markers. The A2UI select in the ask row was aligned with the other controls.

**Open findings, reported and not changed:**

| # | Finding | Why it stands |
|---|---|---|
| O1 | At 1440 and 1280 the view is a 760 px column, left-aligned, with the rest of the width empty | It is the workspace's reading column. A wider layout (tasks beside offers) would mean a second layout to maintain for a view that is read top to bottom |
| O2 | An earlier answer is reached by its chip; the chips are easy to pass over | A history view is excluded. C5 will show whether designers find staging's answer again |
| O3 | At 1280, with a long key label (concierge-staging-find-only), Ask now wraps under the row | It stays the last control in reading and tab order, and the row has no overflow |
| O4 | The ask row's controls are 40 to 42 px high at desktop widths | Desktop targets follow D1.1b's (32 px and up); 44 px applies under 900 px |
| O5 | The browser console shows CSP errors from the device evaluation's probe of `localhost:8787` | Pre-existing, documented in D1.1b (section 7 there). The runner's CSP allows `connect-src 'self'` only. The review found the same probe in the deployable experimental build (R18); it is now a separate maintenance item ([../PLAN.md](../PLAN.md), section 7), not D1.2's work |
| O6 | The publish dialog now has four voices before its button | Each says something the others don't, and "Observed elsewhere" appears only when this page holds such an answer. The walkthrough asks whether it is read |

## 6. Tests, regressions and isolation

**Failing first.** The tests were written before the code they test and were seen failing:
- **Unit:** 38 of 93 failed before the model and connection code existed ([evidence/failfirst-unit.log.txt](evidence/failfirst-unit.log.txt)). Then 4 of 31 for "observed elsewhere" ([evidence/failfirst-unit-observed-elsewhere.log.txt](evidence/failfirst-unit-observed-elsewhere.log.txt)).
- **Browser:** the 12 browser tests failed 12 of 12 against D1.1b's workspace code ([evidence/failfirst-browser.log.txt](evidence/failfirst-browser.log.txt)).
- **Design review:** F1 to F3 failed first as listed in section 5.

**After, at the code under review:**

| Suite | Result | Log |
|---|---|---|
| Composer unit | 977 passed (D1.1b: 936) | [evidence/after-composer-unit.log.txt](evidence/after-composer-unit.log.txt) |
| `composer-runner` | 35 passed, unchanged | [evidence/after-runner.log.txt](evidence/after-runner.log.txt) |
| Local browser suite | 55 passed: D1.1b's 43, unchanged, and D1.2's 12 | [evidence/after-local-suite.log.txt](evidence/after-local-suite.log.txt) |
| Typecheck | Passed | — |
| Builds | Local-only, deployable experimental and default builds succeed | — |
| Isolation | "out-local carries all 4 runner markers; out-experimental carries none" | [evidence/after-isolation.log.txt](evidence/after-isolation.log.txt) |
| Default artifact | "30 files clean of 89 markers" | — |

CI runs the same checks at the pull request's exact head (recorded in the pull request). The historical mutation catalogue (D1.1b's N, M and other controls) was not rerun, as directed. No runner or model code those controls mutate was changed; D1.2's own regressions are the failing-first runs above.

**Isolation, beyond the check.** An ad hoc scan of the three built artifacts for eight D1.2 strings found each in `out-local` only, and none in `out-experimental` or the default `out` ([evidence/after-string-scan.log.txt](evidence/after-string-scan.log.txt)). The deployable experimental build's Agents segment was driven at 1280 and 390, with every request recorded: it made no runner request, and it is D1.1a's view ([26](screens/26-device-only-agents-1280.jpg)).

**One D1.1b expectation, deliberately changed.** D1.1b's unit test "AC22: a find-only key's refusal is held as that key's answer" expected a refused task to be listed among the version's tasks, with no step. A refused check carries no steps, so nothing says whether the task involves the version in view, and listing it there could show an unrelated task. It is now counted as "not answered for this key" and not listed (`levelsOf`'s `unanswered`). The Agents view lists it by task, saying so. The test was changed in the same commit as the code, and its name says so. AC22 itself is unchanged: the outcome is still worded as true of that key.

## 7. Limitations

- **Answers are page-only.** They are gone on reload, by design: no observation history is persisted. So "Observed elsewhere" covers only answers asked in this page.
- **Publication changes are detected only after a relevant read.** An answer is marked old only once this page has read publication records that differ from those it held when the answer arrived. A change made elsewhere (another tab, another person) is not noticed while the page reads nothing: idle, switching key, or leaving Agents and coming back. The next Ask now, or another read of the records, shows it. (Corrected after the review's R1 and F7: this section used to say that a later change marks an answer old.)
- **Separately gathered records and answers can disagree.** Discovery, each task check and the records are separate requests, one after another, not one snapshot. A publication changed between them can leave the records and the answer disagreeing within one ask, with nothing on the page to say so beyond the standing "not one snapshot" sentence beside every answer. The next ask reconciles them (review F6, R3).
- **An in-flight answer across a reset may remain visible until the next read.** If the demonstration is reset, or the test person changes, while an answer is on its way back, that answer is drawn as a plain answer for the old demonstration until the page next reads; that read then shows "The demonstration was reset…". The observation carries no demonstration identity (review F8, R3).
- **The absent-version case was unit-tested rather than reproduced in the running product.** A selected version that the device does not hold is named and not opened (`holdingOf` returns "absent"), but in the running product every read adopts the authority's stored definitions, so the case could not be reached (review R7).
- **Older device-evaluation controls are excluded from D1.2's new target-size assertion.** The D1.1a controls under "What the Playground on this device can use" are 21 px high when opened, in the deployable build as well; D1.2's spec excludes that disclosure by selector (review R11).
- **Eligibility never promises success.** "Eligible to run" is the authority's answer for that key at that time, and a run can still be refused. Nothing ran.
- **Only the exact version opens.** A version the device does not hold, or holds with other content, is named and not opened. There is no way, from Agents, to fetch it onto this device.
- **Two synthetic keys per group** (full and find-only), as seeded by D1.1b's runner. There is no key, group or role administration.

These are accepted local-demonstration limitations, not production-readiness guarantees.

## 8. Not done

As directed:
- **Not built:**
  - any deployment or public Composer connection;
  - any new infrastructure, credentials, real tools or customer data;
  - any agent execution from the browser, or run history;
  - any release object, certificate, test history or confirmation certification;
  - any server-side idempotency or project-scoped persistence;
  - any group, key or role administration, or admin dashboard;
  - any D1.3 work;
  - any component expansion, design-system import or DSPack import and export.
- **No changes to:** the runner, the authority, the registry, the shared packages or authentication. No allowlist expansion.
- **Nothing installed or run beyond the code:** no installation, hook, telemetry, additional model call, subagent, delegated reader, council or paid inference.
- **Not touched:** no Cloudflare resource, setting, token or permission. The production checks of D1.1b's integration were read-only.
- **Not run:** the historical mutation catalogue.
- **No research with people:** no participant was recruited or contacted. Automated browser tests and AI walkthroughs are not human evidence, and none is reported as such.

## 9. Deferred items and open decisions

**Deferred:**
- Persisting observations, on the device or on the authority (CONCEPT.md, section 4).
- "Run it in staging": the Playground against the authority, with sessions and settlement (D1.3 at the earliest; ROADMAP.md argues for moving it later).
- A person-facing read of whether a version's confirmation step is reviewed before it is selected (D1.1b O6; new authority work).
- Fetching a version the device does not hold, from the authority's stored definitions, when navigating.

**Decisions for the owner, as the owner decided them** (ACCEPTANCE.md, section 1):

| # | Decision | Recommendation | Decided |
|---|---|---|---|
| D1 | Accept "Observed elsewhere" as the extent of "publish what you tested" for D1 | Accept; test it in Part C (C5) before adding anything | Accepted as the full extent for D1 |
| D2 | The 760 px column at desktop widths (O1) | Keep; revisit with unified navigation (D1.3a) | Accepted as provisional |
| D3 | Whether an earlier answer deserves more than a chip (O2) | Wait for C5's evidence | Chips accepted; persistent observation history deferred |
| D4 | The D1.3 sequence (ROADMAP.md, section 3): human sessions first, then one navigation and project-scoped compositions, with the Playground against the authority moved later | The owner decides; the assessment gives the reasons | The independent review's revised creative-authoring sequence is accepted: D1.3a joins one navigation, project identity, New composition and promotion of a project's own blocks. The authority-connected Playground, runner execution and authoritative run history move outside the immediate D1.3 scope |
| D5 | Permission to recruit three to five designers for Parts A to C | Grant, when the owner is ready; no evidence from people exists | Not granted: no recruitment |

## 10. How to run it

From the repository root, with dependencies installed:

```bash
pnpm install --frozen-lockfile
```

```bash
pnpm --filter composer build:local
```

```bash
pnpm --filter composer-runner start
```

1. Open the harness at `http://127.0.0.1:4318/`. In the product, open Library, then the **Agents** segment, and press **Ask now**.
2. The harness bar resets the demonstration, switches the person and sets faults ("Runner stops answering").
3. Press Ctrl-C to stop; the demonstration's state is removed.

The checks:

```bash
pnpm exec playwright test --config playwright.composer-local.config.ts --trace off
```

```bash
node apps/composer/scripts/check-experimental-deploy.mjs --local-artifact
```

The Playwright configuration starts its own runner on ports 4517 and 4518, and runs D1.1b's `composer-local.spec.ts` and D1.2's `composer-local-agents.spec.ts`.

## 11. Screens

All are in [screens/](screens/), captured against the runner at the code under review (JPEG from 2× captures, except the element captures):

| File | What it shows |
|---|---|
| `01-not-asked-{1440,1280,1024,820,390}` | The Agents view before asking |
| `02-ready-eligible-{…}`, `-1280-whole`, `-390-whole` | concierge-test, full key, A2UI 0.9.1: ready and eligible |
| `03a`, `03b` (1280, 390), `03c` | The find-only key: not asked, then not eligible; its Reserve a hotel card |
| `04-a2ui-1.0-not-offered-1280`, `-whole` | Asked in A2UI 1.0: nothing offered; records for 0.9.1 |
| `05-v5-not-eligible-{1280,390}`, `-1280-whole`, `05b` | v5 selected, without a reviewed confirmation step |
| `06-three-blocking-steps-card` | Convert an estimate to a project: three steps, each with its sentence |
| `07`, `07b` | v4 and v5 offered; both records live |
| `08` to `11` | v5 opened exactly from its step; stop publishing; the panel's link to Agents; v4 selected again |
| `12` to `16` (15 and 16 at 390 too), `13b`, `15b` | The staging journey, with "Observed elsewhere" in the publish dialog |
| `17`, `17b` | A different v5 on this device: named, not opened |
| `18`, `19`, `20` | No answer arrived; old after a change; the demonstration changed |
| `21`, `22`, `23` | Asking; switched while asking; the answer kept for its own identity |
| `24-device-evaluation-disclosure-1280` | The device's own evaluation, under its disclosure |
| `25-harness-agents-1440` | The harness bar outside the product frame |
| `26-device-only-agents-{1280,390}` | The deployable experimental build's Agents segment, unchanged |
