# Independent designer-first review: D1.2 agent and task inspection

**Decision: ACCEPT.** No material merge blocker was found. Eighteen nonblocking refinements are listed in section 12; three of them are documentation corrections that should be made before Part C of the walkthrough is used or the roadmap is relied on. None is a condition of integration.

| | |
|---|---|
| Repository | `aestheticfunction/dspack-studio`, PR #165 |
| Reviewed head | `32489d9fc0f0c7b5cce152eb5ca4e1c8fe6b3c4f` |
| Base | `3667e86635ba805a16138d20d648c5adff347a40` |
| Exact-head CI | run 47538398137, `pull_request`, attempt 1, success |
| Review branch | `claude/af-composer-d1-critique-kt764z` (this report and its screenshots only) |

**How this was done.** The three artifacts were built at the exact head and the local-only one was run with the documented runner (`pnpm --filter composer-runner start`), in fresh browser contexts, after a demonstration reset each time. Every claim marked *observed* below was produced in that browser against the real local authority, and each answer on the page was compared with the runner's raw response and with the authority's publication records read separately. Faults were injected at the browser's network edge (delayed, aborted or refused responses) and, for two display checks, by altering one response in transit; those two are marked *injected*. Negative controls on source were temporary and restored; the tree at the head was clean before and after. Methods: gstack design-review (report only); pstack experience-first, model-the-domain, subtract-before-you-add, prove-it-works. Nothing was installed; no additional model call, subagent, helper, council or paid inference was used. No person was recruited or contacted, and **nothing here is a usability finding**: statements about what a designer would understand are design judgment and are labelled so.

---

## 1. Executive product assessment

D1.2 does what it set out to do. From the Agents segment a designer can ask one group's agents, with one test credential, in one A2UI version, and read back four things without leaving the page: whether the screens a task needs are discoverable, whether that credential may start it, what stops it, and which exact version to open.

What is strong:

- **The answer is the authority's, not Composer's.** Every task's readiness, eligibility, stop code and selected version is copied from the task check. In one exercise the page showed v4 selected while its own copy of the records still said v5 was live (section 5, case F6): the selection is not derived from the records. An unknown stop code gets one generic sentence and no invented reason.
- **Readiness and eligibility stay apart.** Two marks per task, worded differently, with the credential named in the second. "Eligible to run" is always followed by "A run can still be refused."
- **Uncertainty stays visible where the page knows about it.** A failed or refused refresh inside Ask now, a lost answer, a changed record and a changed demonstration each produce their own sentence, and none is drawn as a plain answer. This was the brief's main concern and it holds.
- **Navigation is exact or absent.** A link opens only the composition, number and content hash the authority named. Where the device holds other content under that number, the page says so and opens nothing.
- **It remains a design tool.** There is nothing to create, edit or delete: three selectors, one primary action, two closed disclosures.

What is weak, none of it blocking:

- The page learns of a change only when it reads. There is no re-read when the segment is reopened, so an answer can sit without a caution after another tab changes the records, until the next ask or write (R1).
- The "old" sentence asserts an order ("Asked before the latest change") that the page does not always know (R2).
- In the demonstration, the task a designer most likely came for is second on the page, below a task with three missing screens, and on a phone the answer starts more than a screen down (R9, R10).
- Part C's goal C5 cannot succeed as written from the documented starting state (R16), and two roadmap figures overstate renderer coverage (R17).

## 2. Exact reviewed head

- `git rev-parse HEAD` = `32489d9fc0f0c7b5cce152eb5ca4e1c8fe6b3c4f`; CI run 47538398137 reports the same `head_sha`.
- 92 files changed against the base (+5133 −35). Application changes are confined to `apps/composer/experimental/workspace/connected-off.ts`, `connected/{agents.tsx, agents.test.ts, codes.ts, connection.ts, connection.test.ts, index.ts, model.ts, model.test.ts, panel.tsx}`, `workspace/library.tsx`, `e2e/composer-local-agents.spec.ts` and `playwright.composer-local.config.ts` (13 files, +1739 −26). The rest is documentation, evidence and screenshots.
- `git diff base..head` is empty for `apps/authority`, `apps/composer-runner`, `packages`, `pnpm-lock.yaml`, `.github`, `apps/composer/next.config.mjs` and `apps/composer/scripts`.

## 3. Independent Agents walkthrough

### 3.1 Uncoached, before reading the prescribed sequence

*Observed.* From the workspace's landing view the header shows three segments, Compositions, Playground and Agents, beside the scope label "Astryx sample · Local test authority (synthetic) signed in as Ana". Agents opens on a title ("Agents on the local test authority"), one scope paragraph, a row of Agent group, Test key and A2UI with one green **Ask now**, a line saying what the chosen key may do, and "Not asked for concierge-test with concierge-test-full in A2UI 0.9.1 in this page." ([01](screens/01-agents-not-asked-1280.jpg)). Nothing is drawn as an answer before asking. Ask now is five tab stops from the top of the document at every width.

One press made four reads (`session`, `definitions`, `authority`, `publications`) and one `POST observations`, then drew: a chip for the identity asked with its time; a source line ("Asked at 17:02:… with the test key concierge-test-full, in A2UI 0.9.1 · local test authority. Publication records as read at … Put together from separate requests, one after another: not one snapshot."); one card per task; the versions offered; the publication records ([02](screens/02-answer-full-key-1280.jpg)).

*Observed, continuing without the documents.* Choosing the find-only key showed "Not asked…" and no answer until asked; the earlier answer stayed as a second chip. Choosing concierge-staging likewise. Switching A2UI to 1.0 disabled the 0.9.1 chips and showed "Not asked". A selected step's "v4" opened Hotel results v4 on its Publish panel with a notice naming why; "See every task for concierge-test in Agents" led back.

| Question from the brief | Observed | Judgment |
|---|---|---|
| Is the purpose understandable? | The scope paragraph says what an answer is, that the page never sees a key, and where publishing happens | Yes. The paragraph, the key line and the source line are three blocks of small grey prose before the first task; they are accurate and a little heavy |
| Do group, test key and A2UI form one model? | The three sit in one row and are repeated in the "Not asked for G with K in A2UI P" sentence, on every chip and in the source line. The key list changes with the group and says what each key may do | Yes: the row reads as one sentence. "Test key" needs the line beneath it to be understood as a credential, and that line is there |
| Is Ask now discoverable? | The only filled button on the page; last in the row and in tab order; "Not asked…" sits directly under it | Yes |
| Are readiness and eligibility distinct? | Two marks: "Screens in place" or "N steps missing a screen", then "Eligible / Not eligible to run, for <key label>". Solid outline for a yes, dashed for a no; the card's edge is green, amber or red, never the only signal ([03](screens/03-find-only-screens-in-place-not-eligible.jpg)) | Yes |
| Can a designer find and reach a problem? | Each blocked step has its own sentence; a task with screens in place and no eligibility gives its reason on one line; selected and offered versions are links | Yes, for a version that exists. A missing composition has nothing to link to, correctly |
| Design tool or administration? | No management of groups, keys or roles; no history; no table | A design-tool capability |

### 3.2 The five levels, against the authority

Each row was asked through the page; "authority" is the runner's raw observation and the publication records, read independently. All eight agree.

| Case | The page | The authority |
|---|---|---|
| Reserve a hotel, full key, reviewed versions | Screens in place; Eligible to run, for concierge-test-full; Hotel search selected v2, Hotel results selected v4; "Confirmation step reviewed by engineering for v4."; "The authority would let this key start it now. A run can still be refused." | `ready=true executable=true`; steps → hotel-search v2, hotel-results v4; confirmation `reviewed`, v4 |
| Same task, find-only key | Screens in place; **Not eligible to run, for concierge-test-find-only**; "This key may not start or act on this task." | `ready=true executable=false code=forbidden` |
| A group missing a composition (concierge-staging, nothing published; and concierge-test after Hotel results v4's publication ended) | "2 steps missing a screen" / "A step is missing a screen", each step with its own sentence; "Nothing is offered to concierge-staging in A2UI 0.9.1." | steps `✗ none`; discovery empty or without hotel-results |
| 0.9.1 publications asked in A2UI 1.0 | Both steps missing; "Nothing is offered to concierge-test in A2UI 1.0. Its live records are for another A2UI version…"; the two records still listed as RECORD, live, A2UI 0.9.1 ([05](screens/05-a2ui-1.0-nothing-offered-1280.jpg)) | discovery lists both versions at `protocolVersion 0.9.1` only; steps `✗ none` |
| Hotel results v5 selected, no reviewed confirmation contract | Screens in place; Not eligible; "The confirmation step of Hotel results v5 is not on engineering's reviewed list." No separate confirmation line ([04](screens/04-v5-selected-not-reviewed-v4-still-offered-1280.jpg)) | `ready=true executable=false code=no-confirmation-contract`, confirmation `missing`, v5 |
| v4 still offered beside v5 | "Hotel results: v4, v5", both links, with the selection rule in a sentence | discovery lists v4 and v5 |
| Stop publishing v5 | v4 selected again, eligible; v5's record "ended by a person" | `ready=true executable=true`, results → v4; v5 `revoked` |
| Three blocked estimate-conversion steps | "3 steps missing a screen"; Estimate review, Project setup and Conversion review each with its sentence | three steps `✗ none` |

Composer adds no readiness engine, fallback selection or confirmation claim: `groupViewOf` copies `ready`, `executable`, `code`, each step's reference and the confirmation state from the answer, and the only sentences come from the closed translation table. No wording promises a successful run.

## 4. AC37 to AC46

| Criterion | Disposition | Basis |
|---|---|---|
| AC37 Identity | **Met** | Section 5, F1; chips keep their own group, key and A2UI version |
| AC38 Source, time, key, freshness states | **Met**, with R1 and R2 | Every state in section 5 was observed with its own sentence; no earlier answer was drawn as a plain one where the page knew of a failure or change |
| AC39 Records, offers, selection as separate levels | **Met** | Section 3.2, rows 4, 6, 7 |
| AC40 Screens in place and eligible apart, per key, never a guarantee | **Met** | Section 3.2, rows 1, 2, 5 |
| AC41 Every blocking step; generic sentence; a version's own tasks only | **Met**, with R8 | Section 7 |
| AC42 Exact-version navigation | **Met** | Section 6. "Absent" is verified by unit test only (R7) |
| AC43 Staging, then the intended group, as two publications | **Met** | Section 8.1 |
| AC44 Observed elsewhere, observed only | **Met**, with R4 to R6 | Section 8.2 |
| AC45 One ask at a time | **Met** | Section 5, F1; mutation M1 |
| AC46 Responsive and accessible | **Met for every control D1.2 adds**; one qualification | Section 9. With the device-evaluation disclosure opened, its D1.1a controls are 21 px high (R11) |

## 5. Observation identity and freshness

`connected/connection.ts`, `connected/model.ts` and `connected/agents.tsx` were read, then each case was exercised.

| # | Exercise | Observed | Assessment |
|---|---|---|---|
| F1 | Answer held back 4 s; group, key and A2UI switched meanwhile; Ask now clicked again; double click | One `POST` only. Own identity: "Asking…", disabled. Other identities: "Not asked…", Ask now disabled, "Asking concierge-test with concierge-test-full in A2UI 0.9.1 now. Ask now waits until that answer arrives." ([06](screens/06-asking-another-identity-1280.jpg)). The answer landed under its own identity only, as a chip; under A2UI 1.0 that chip is disabled; back on its identity it is the answer shown | Correct |
| F2 | Observation answer lost | "No answer arrived from the runner at 17:09: whether it asked the authority is not known. The answer shown is from 17:09." The earlier answer stays, dated ([08](screens/08-lost-answer-earlier-one-dated-1280.jpg)). Another identity still reads "Not asked". Asking again recovers. With no earlier answer: "…Nothing has been answered for this group, key and A2UI version in this page." | Correct. The sentence stays for that identity until it is asked again, which is truthful |
| F3 | **`ask()`: the publication read fails, the observation succeeds** (aborted, and separately refused with 503) | The answer is drawn under "Can't reach the authority · showing what it said at 17:09. What is shown may not be current. Try again" ([07](screens/07-records-unreadable-answer-not-called-current-1280.jpg)). Same on the first ask for an identity. Try again restores a plain answer when the records are unchanged | **The concern in the brief does not materialize.** `ask()` ignores the refresh's result, but the failed read sets `stale`, and `freshnessOf` tests `stale` before it compares records |
| F4 | Records change elsewhere, **then** the refresh inside `ask()` fails and the observation succeeds | As F3 while unreachable: the new answer (v4 selected) beside the page's older records (v5 live), under "may not be current". After Try again: "Asked before the latest change to the publication records. Ask again…" | Safe. The sentence is wrong in letter: this answer was asked after the change (R2) |
| F5 | Changed session inside `ask()` (reset, or person switched, before asking; page not reloaded) | The refresh detects it; the observation is refused `runner-session-changed` (409); the view says "The demonstration was reset, or the test person changed, since this page loaded. Nothing asked before is shown. Reload to continue."; no answer, no chips, Ask now disabled ([09](screens/09-demonstration-changed-nothing-shown-1280.jpg)) | Correct |
| F6 | **Another tab ends a publication between the refresh and the observation** | Plain answer: v4 selected and only v4 offered, beside records that still say v5 live, both stamped the same second ([15](screens/15-records-and-answer-disagree-within-one-ask-1280.jpg)). The next ask reconciles them | Accepted under "not one snapshot", which is printed beside the answer. The page does not know of the inconsistency. Noted as R3 |
| F7 | Another tab changes records **after** an answer; the page reads nothing | The answer stays, with no caution, for as long as nothing reads: 4 s idle, switching key and back, leaving for Compositions and returning, opening a composition and returning. The next Ask now shows the new state | Within the documented limit, but the limit is worded more generously than the behaviour (R1) |
| F8 | Reset, or person switch, while the answer is on its way back | The answer lands and is drawn as a plain answer for the old demonstration until the next read, which then shows F5's state | The page cannot know: the observation carries no demonstration identity, and the runner is out of scope. Accepted; recorded so that it is a known limit (R3) |
| F9 | Runner unreachable, then recovery | Lost-answer sentence on the identity asked; "Not asked" elsewhere; a first ask of another identity while down says nothing was answered; after recovery a new ask is plain | Correct |
| F10 | Person switch, reload as Ben | Nothing carried over; Ben's first view is "Not asked" | Correct: answers are page memory only (storage scan: no observation persisted) |

**Conclusion.** At most one ask runs. An answer lands only under its own identity, and another identity is never shown as asked. Chips keep their identity and are disabled across A2UI versions. A failed refresh and every change the page has read remain visible. The two residual windows (F6, F8) are ones the page cannot detect without the runner's help, and the brief excludes atomic snapshots.

## 6. Exact-version navigation

| Case | Observed |
|---|---|
| Exact local final version, from a selected step | Hotel results **v4** opens on Compositions, Publish tab, A2UI 0.9.1, with "Opened Hotel results v4 from Agents: exactly the version selected for "Hotel results" in Reserve a hotel, for concierge-test in A2UI 0.9.1." |
| Older offered version, v4 beside v5 | The offered "v4" opens **v4** (status "Published · agents get v5 instead"), notice "…exactly the version offered to concierge-test in A2UI 0.9.1." The step's "v5" opens **v5** ([10](screens/10-opened-exactly-v5-from-agents-1440.jpg)) |
| A version made on another device after this page loaded | The page's next read adopts the authority's stored definition (D1.1b behaviour), so the link appears and opens exactly that content: the panel says "this device didn't make it; it came from the authority", and its description is the other device's |
| Local draft v5, other content | "v5 (this device holds a different v5, so it isn't opened)"; no link, in the step and in Offered ([11](screens/11-different-v5-on-this-device-not-opened.jpg)) |
| Final local v5 with a different hash (made final here, demonstration reset, another device publishes its own v5) | The same sentence; no link. Reloading does not replace the device's v5 |
| Selected version absent from the device | **Not reachable in the running product**: adoption brings every stored definition onto the device with each read. `holdingOf(…, null) → "absent"` is covered by a unit test only (R7) |
| Return route | "See every task for G in Agents" opens Agents on the group and key last asked in the panel, with that answer (checked for concierge-test/full and concierge-staging/find-only) |

Identity is compared on composition, number and content hash (`holdingOf`; mutations M6 and M7 are both caught). No case opened the latest version or another definition in place of the one named. After opening, keyboard focus is on the document body (R12). After publishing to concierge-test from a panel reached through staging's answer, the return link still names concierge-staging; concierge-test's fresh answer is one chip away (R13).

## 7. Version-specific inspection

- **The changed D1.1b expectation** ("AC22: a find-only key's refusal…"). Before, a refused check was listed as a task of the version in view. A refused check has no steps, so nothing says which compositions it involves. Now it is counted in `unanswered` with its code, and not listed. The original intent, that a refusal is a fact about the credential and not about the task or the version, is preserved and stated more carefully. Mutation M8, which restores the old behaviour, fails this test and one other.
- *Injected* (every task check replaced by a refusal): the version panel says "No task this group can be asked about has a step this composition can fill. This key's answer: 2 tasks were not answered for it. Whether they involve this composition is not known from a refusal, so they aren't listed here." Agents still lists both tasks by name: "The authority would not answer this task for this key (refused). That is true of this key, not of the group. Which compositions it involves is not known from a refusal."
- *Injected* (unknown task code and unknown step code): "The authority refused, with a reason Composer doesn't recognize." in both places; the other two blocked steps keep their own sentences; nothing is invented.
- *Observed, real authority:* every blocking step of a relevant task is listed in the panel ("3 steps are missing a screen:" with three sentences). The panel says "This shows only the tasks this version can fill."
- **Unrelated tasks.** A task none of whose steps mentions the composition is excluded (unit test). In the running demonstration, Hotel search v2's and Hotel results v4's panels both list "Convert an estimate to a project". That follows the authority: its "Project setup" step is chosen by capability, and the task check names both hotel versions as candidates that do not meet it. It is not a Composer inference, and it predates D1.2. To a designer it reads as an unrelated task (R8).

## 8. Staging and Observed elsewhere

### 8.1 The journey

*Observed*, with records read back at each step:

1. Hotel results v4 published to concierge-staging from its Publish panel. Before any staging answer, the dialog's LAST OBSERVED reads "Nothing asked for concierge-staging in A2UI 0.9.1 in this session." and there is no fourth voice.
2. Setup, by the runner's own routes: Hotel search v2 published to concierge-staging; v4's publication to concierge-test ended.
3. Agents, concierge-staging: Reserve a hotel has its screens in place and is eligible, with v2 and v4.
4. Agents, concierge-test: "A step is missing a screen" for Hotel results; v4's record "ended by a person".
5. Staging's chip, then the step's "v4": exactly v4 opens, "…for concierge-staging in A2UI 0.9.1."
6. The publish dialog, concierge-test preselected ([14](screens/14-publish-dialog-observed-elsewhere.jpg)).
7. Publish. Records: v4 → concierge-staging **live** and v4 → concierge-test **live**, two separate records; the earlier concierge-test record stays ended. Status: "Published to concierge-staging and concierge-test · in concierge-test, agents get this version". Staging's earlier answer then reads "Asked before the latest change to the publication records."

Nothing was promoted, and no action published to two groups.

### 8.2 "Observed elsewhere"

> OBSERVED ELSEWHERE In concierge-staging at 17:25, with concierge-staging-full: Reserve a hotel selected exactly v4, eligible to run for that key. Observed only: nothing was run or confirmed. concierge-test is a separate group, and may be told something different; ask it after publishing.

| Requirement | Result |
|---|---|
| Exact composition, version and hash | A step must be `ok` and match composition, number and `definitionSha256` (mutation M4 caught). The hash is matched, not shown |
| The applicable A2UI version | Answers in another A2UI version are skipped (mutation M5 caught); the dialog's title names the version |
| Names the source group and credential | Yes |
| Includes the observation time | Yes, as HH:MM without a date (R5) |
| Observation, not testing or execution | "Observed only: nothing was run or confirmed." A source search of the connected workspace finds tested, verified, certified and safe in code comments only, never in a user-facing string |
| Another group may differ | Yes, and it says to ask after publishing |
| Not shown for the target's own group | Confirmed: with concierge-staging chosen as the target, only LAST OBSERVED speaks |

Freshness, *observed*:

| Condition | The dialog |
|---|---|
| Both staging keys asked | Two sentences, one per key: "…screens in place, not eligible for that key" (find-only) and "…eligible to run for that key" (full) |
| v5 selected in staging without a reviewed confirmation | "…selected exactly v5, screens in place, not eligible for that key." |
| Records changed elsewhere, page has not read | Unchanged sentence, no caution (the same limit as F7) |
| After the page has read the change | Adds "Asked before the latest change to the publications." |
| Staging asked again after the change | The new answer: "…a step missing a screen." |
| A later ask of staging was lost | The earlier observation, with its time and no mention of the lost ask (R4). The records were re-read successfully after the loss and had not changed |
| Records unreadable (stale) | The dialog cannot be opened: "Nothing can be sent until it answers." |
| Demonstration reset, page not yet aware | The dialog still shows the earlier demonstration's observation. Confirm reads first, sends nothing ("Nothing was sent. Reload to continue."), and the authority's records are untouched. Afterwards the dialog cannot be opened |

`observedElsewhere()` itself considers only the group, the A2UI version, the exact reference and the publication fingerprint. It does not look at `stale`, a changed session or a later failed ask. Its one caller is safe all the same, because the surrounding UI withholds the dialog in the first two conditions and Publish re-reads before it writes. The fourth voice is as far as "publish what you tested" goes, as the owner decided: no release object, certificate, history or execution was found.

## 9. Responsive and accessibility

Measured in the running product with a v5 published and three answers held.

| Width | Page / view overflow | Ask row | Answer starts at | Tab stops to Ask now | D1.2's smallest targets |
|---|---|---|---|---|---|
| 1440 × 900 | 0 / 0 | One row; column 760 px | 443 px | 5 | Version links 24 × 24; chips 32 high; selects 42; A2UI and Ask now 40; disclosures 32 |
| 1280 × 800 | 0 / 0 | One row; 760 px | 443 px | 5 | As above |
| 1024 × 768 | 0 / 0 | One row; 760 px (header on two rows) | 481 px | 5 | As above |
| 820 × 1180 | 0 / 0 | Stacked, full width ([20](screens/20-agents-820.jpg)) | 714 px | 5 | Version links 44 × 44; everything else 44 high |
| 390 × 844 | 0 / 0 | Stacked, full width | 864 px ([21](screens/21-agents-390.jpg)) | 5 | Version links 44 × 44 ([21b](screens/21b-agents-390-task.jpg)); everything else 44 high |

- **The version-link correction reproduces.** At least 24 × 24 px at 1440, 1280 and 1024; 44 × 44 px at 820 and 390 (the rule switches under 900 px).
- **The new expectation catches the earlier defect.** With the link sizing removed in the page, the spec's own predicate reports all five links at 15 × 22 px at every width. The repository's failing-first log shows the same test failing at 15 × 24 before the fix. The spec runs at 1440, 820 and 390; 1280 and 1024 are covered by the README's measurements and by these.
- **axe** (WCAG 2.0 to 2.2 A and AA) reports no violation at 1280 and 390 in four states: not asked, answered with two chips, both disclosures open, and a lost answer.
- **Semantics.** One `h1`; `h2` for Tasks, Offered and Publication records; `h3` per task; steps in an ordered list; chips are buttons with `aria-pressed`; the freshness sentence has `role="status"`; version links carry "Open Hotel results v4" as their name.
- **Qualification to "no control under 24 × 24 px".** With "What the Playground on this device can use" opened, its D1.1a controls measure 34 × 21 ("Open") and full-width × 21 at every width, phone included. They are identical in the deployable build, sit in a closed disclosure, and axe does not flag them. The spec excludes that disclosure by selector (R11).
- **The 760 px column and the chips** behave as documented and are accepted as provisional. Material usability defects: none found. Reversible visual refinements: R9, R10.

Disclosures have their own markers and open by keyboard. The in-flight message is a `role="status"` sentence beside a disabled button.

## 10. Regression, CI and artifact isolation

**Boundary.** *Observed:* from the Agents view the browser makes `GET /runner/v1/{session, definitions, authority, publications}` and `POST /runner/v1/observations` with the body `{protocolVersion, group, key: "full" | "find-only"}` and nothing else. It starts no agent session, accepts no action, dispatches no adapter and settles nothing. Across about 100 kB of runner responses there was no bearer, secret, token or private-key field; the only long strings are SHA-256 content hashes; credentials appear as `kind`, `label` and `scopes`. The runner, its 12-route allowlist, the authority, the confirmation registry, the shared packages, the lockfile and CI configuration are byte-identical to the base.

**Three artifacts**, built at the head:

| Check | Result |
|---|---|
| `check-experimental-deploy --local-artifact` | "out-local carries all 4 runner markers; out-experimental carries none" |
| `check-default-artifact` | "30 files clean of 89 markers" |
| Seven D1.2 strings ("Agents on the local test authority", "Ask now", "Observed elsewhere", "Answers in this page", "Trying a version in staging first", "agents-held", "/runner/v1/") | Found in `out-local` only |
| Device-only Agents in `out-experimental`, served on its own | "Agents on this device", the D1.1a evaluation, no D1.2 text, no request to a runner |

**Exact-head CI**, read from the job log:

| Suite | Reported | In the log |
|---|---|---|
| Composer unit | 977 | 977 passed (59 files) |
| composer-core | 937 | 937 passed |
| Runner | 35 | 35 passed |
| Authority | 418, 3 skipped | 418 passed, 3 skipped |
| Default browser suite | 106, 4 skipped | 106 passed, 4 skipped |
| Composer smoke | 50 | 50 passed |
| Agent mode | 82 | 82 passed |
| Experimental browser | 407, 3 skipped | 407 passed, 3 skipped |
| Local-runner browser | 55 | 55 passed |
| S3 interoperability | passed | "2 A2UI versions, 8 journeys, 190/190 checks passed" |
| Official protocol validators (`protocol-p0`) | passed | step 9 success |

**Failing-first evidence.** The logs show 38 of 93 unit cases failing, then 4 of 31 for Observed elsewhere, 12 of 12 browser cases, 2 polish cases and 3 target-size cases. Many of the unit failures are "is not a function": they show the tests preceded the code, not that each assertion is sensitive. Nine targeted mutations were therefore run against the 97 connected unit tests:

| Mutation | Unit tests |
|---|---|
| M1 `ask()` without the one-at-a-time guard | caught |
| M2 `ask()` without the refresh | caught |
| M3 a new answer replaces every held answer for its group | **not caught** by unit tests; the browser spec asserts two chips after the second key is asked (read, not run under the mutation) |
| M4 `observedElsewhere` ignoring the hash | caught |
| M5 `observedElsewhere` ignoring the A2UI version | caught |
| M6 `holdingOf` accepting a non-final device version | caught |
| M7 `holdingOf` ignoring the hash | caught |
| M8 a refused check listed as the version's task again | caught (2 tests) |
| M9 a lost ask recorded as answered | caught |

No unit test fixes F3 (a failed refresh inside `ask()` followed by a successful observation), though the behaviour is right (R14).

D1.1a and D1.1b behaviour seen in passing was unchanged: publishing a version to a group where it is already live answers "(it already was)"; writes wait while the authority is unreachable; a changed session sends nothing.

## 11. Material merge blockers

**None.**

## 12. Nonblocking refinements

Freshness
- **R1** Re-read the publication records when the Agents segment is opened (one existing read), or say exactly when an answer is marked old. README section 7 says "a later change marks it old"; the page marks it old only after it next reads (F7).
- **R2** "Asked before the latest change to the publication records" is sometimes untrue in letter (F4). "The publication records this page holds have changed since this answer was held" would always be true.
- **R3** Record F6 and F8 among the limitations: within one ask the records and the answer can disagree, and an answer in flight across a reset is drawn until the next read.

Observed elsewhere
- **R4** After a lost ask of the source group, the dialog could say that a later ask got no answer.
- **R5** Show the date when the observation is not from today.
- **R6** The sentences are keyed by group; two keys of one group give two children the same React key. Rendering is correct today.

Navigation and inspection
- **R7** Either describe "absent" as unreachable while adoption runs, or cover it in the browser suite by withholding a definition.
- **R8** Where a task is listed only because the authority weighed this version for a capability step, say so ("considered for "Project setup"; it does not meet it").
- **R12** Move focus to the notice or the panel heading after opening a version from Agents.
- **R13** After publishing to a group, let the panel's return link follow that group.

Design (reversible)
- **R9** Consider listing tasks with a selected step before tasks with none, or a one-line summary above the cards. At 1280 × 800 only the second card's title and marks are above the fold.
- **R10** On a phone the answer starts at 864 px of an 844 px screen; scrolling to the answer after Ask now would help.
- **R11** Give the D1.1a device-evaluation controls the same minimum height, or qualify "no control under 24 × 24 px" and AC46's evidence.

Tests
- **R14** Unit tests for F3, and for two identities of one group both staying held (M3).
- **R15** Run the responsive spec at 1280 and 1024 as well, since AC46 names them.

Documentation
- **R16** WALKTHROUGH, goal C5 (section 14).
- **R17** ROADMAP, renderer coverage (section 13).
- **R18** README O5: the `localhost:8787` probe and its CSP console errors are also present in the deployable build; worth its own maintenance item.

## 13. Creative-authoring roadmap (planning only)

**Claims checked against the repository at the head.**

| Claim | Finding |
|---|---|
| Astryx: 12 contract components, each with a renderer; about 100 upstream modules | The contract has 12 entries. The emitted A2UI catalog has 12 names, and `astryx-renderers` draws all 12. They are not the same twelve: the contract's `dropdown-menu` is not emitted and has no renderer, and `Column` is a layout name outside the contract's list. `@astryxdesign/core` 0.1.4 has 103 top-level modules, a few of them hooks, theme and utilities. **Substantially correct; "each with a renderer" should except dropdown-menu** |
| shadcn: 34 contract components, 16 with renderers | 34 entries; the emitted production catalog has **27** names; 16 renderer files exist, of which **13** draw names in that catalog (Spinner and Skeleton only in an experimental build) and 3 (List, SelectableCard, MetadataList) serve the neutral catalog. **14 emitted names are wireframe-only**: DropdownMenu, Popover, Sheet, Separator, Avatar, AspectRatio, Tabs, Label, Textarea, Checkbox, Switch, RadioGroup, Progress, Sonner. **Overstated: native coverage is 13 of 27, not 16 of 34** |
| No blank start | Confirmed: every composition begins as a draft of a version or a promoted block; `editComposition` is the edit path |
| Block-to-composition promotion exists | Confirmed, and further along than the roadmap says: besides `composer-core`'s `promotion.ts`, the experimental Library already has a block list, a promotion confirmation and a "From a block" inspector section (`promotion-panel.tsx`) |
| Repository rediscovery and mapping exist | Confirmed: `repository-view`, `inventory-view`, `mapper-view`, `governance-view`, `validate-view`, with `dspack-export` ^0.5.0 |
| Export format `composerProjectExport` 0.1 without compositions | Confirmed. `flows` and `blockProvenance` are precedents for an additive section on 0.1 |
| Project scoping | Confirmed: one label ("Astryx sample · This device only"), device storage keys with no project in them |
| Package versions | Confirmed, except that `packages/block-bench` is on `dspack-emit` ^0.7.0 |

**Recommendation, briefly.** The owner's order is sound. Three adjustments:

1. **Join the first two steps into one thin increment.** Unified navigation with project-scoped storage delivers nothing a designer can see for their own project if that project's Library is empty. The smallest useful unit is: one identity rule that puts a project in the storage keys; **New composition** (blank: a name, one state, one Column, through the existing draft path); and promotion offered for the project's own accepted Build blocks, using the promotion UI that already exists. The header can be unified in the same pass or the next; the identity rule is the part everything else waits on.
2. **Start catalog work now, in parallel, where it needs no rewrite.** Closing shadcn's 14 wireframe-only names is renderer work in one package, device-local, with the contract, emission and gates already in place. It is the cheapest substantial expansion available.
3. **Three to five components would not make Composer compelling.** A designer starting from blank reaches at once for things neither native catalog draws: a heading, a row and grid, a divider, select, checkbox, switch, radio, text area, tabs, an empty state, a banner, a spinner. Scope the expansion by composition archetype (a form, a record list, a detail view, a confirmation, and the empty, loading and error states of each), which suggests about fifteen to twenty Astryx components in two tranches, each tranche justified by two or three reference compositions. That is purposeful and still far from "every upstream module".

Keep four standings apart on every surface, because the expansion will blur them: **native renderer** (drawn by the design system's own components); **wireframe-only** (presentation, labelled); **device-local authoring** (usable in drafts and device approvals); **authority-supported** (in the authority's pinned gates, and for a consequential step, under a reviewed confirmation contract, which exist for Astryx only). A new component reaches the first three without touching the authority; the fourth is a governed transition and should not ride along.

Then, as proposed: design-system repository integration once compositions belong to a project; composition portability as an additive export section; live AI evaluation and pilot decisions last. The Playground against the authority, run history and runner execution stay outside D1.3. Nothing here was implemented.

## 14. Human research

Part C is clear, outcome-based and correctly bounded. No session has taken place, and none of the following has been put to a person:

- that Agents is found from the canvas, and that "Ask now" is read as a question and not as a run;
- that "Test key" is understood as a synthetic credential the runner keeps;
- that the time, the key and "not one snapshot" are read at all;
- that "Screens in place" beside "Not eligible" is read as a partial result and not as success;
- that an answer for one key is not generalized to the group;
- that earlier answers are found again as chips (O2), and that the 760 px column reads as intended (O1);
- that a designer asks again after a change instead of assuming the page updated;
- that a staging group is noticed and used without the disclosure being opened;
- that "Observed elsewhere" is not read as "tested", and that nobody looks for a "promote" button and concludes one is missing;
- that an unrelated blocked task listed first is not taken for the designer's own problem.

**One correction to the script (R16).** From the documented starting state, after C4, Hotel results v4 is already live in concierge-test and Hotel search is not published to concierge-staging. *Observed:* following C5 as read aloud, staging answers "A step is missing a screen" for Hotel search, and publishing v4 to concierge-test answers "Published v4 to concierge-test for A2UI 0.9.1 (it already was)". C5's success condition ("a second publication") cannot be met, and its Observed-elsewhere sentence would read "a step missing a screen". The README's own demonstration uses a different setup (Hotel search v2 also in staging; v4's concierge-test publication ended). Either add that setup before C5 or reword the goal.

Human participation is not a condition of integration.

## 15. Readiness for D1.2 integration

D1.2 is ready to integrate. The observation model is truthful about what it knows, the five levels match the authority in every case exercised, navigation never substitutes a version, staging remains two independent publications, the browser's reach is unchanged, the three artifacts are isolated, and exact-head CI is green with the reported totals.

**ACCEPT.**

No tracked application file was modified, and nothing was merged, deployed, provisioned or connected. No participant was contacted. No later milestone was begun.
