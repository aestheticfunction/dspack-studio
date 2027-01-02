# Independent acceptance review: SW-1, a tab never overwrites what another tab saved (draft PR #211)

2 January 2027. Candidate `dd6ce2c6` (code `953cbe94`, tree `136a660b`), against `main` at `9b24f67d`. CI run 53235381566, attempt 1.
Nothing of the candidate was changed, no CI was rerun, and nothing was merged, deployed, activated or paid for.

## 1. Verdicts

| | |
|---|---|
| **Implementation acceptance** | **ACCEPT.** The candidate does what the assignment and the three later authorizations ask, and every claim of its record that was checked here held, with one exception: the stated size of the same-moment limitation (finding F-1) |
| **Public release readiness** | **Not ready.** Four things are open, none of them a defect of this implementation's code: section 12 |

**One finding needs the owner's own disposition, F-1.** The same-moment limitation was accepted as "two saves within about 35 ms", with the
loss "never silent while the tab is open" (the words of the option the owner chose). Neither holds at its edge:

- The moment is as long as the second tab is busy. When a tab's main thread is in one long task, a key or mouse press made during it is handled
  *before* the other tab's write is taken in. A save asked for that way overwrote the other tab's saved change after 141 to 2,952 ms, 20 times of 20.
- **Up to about one second, the tab whose change was replaced says so, as accepted. Beyond one second neither tab says anything**, 10 times of 10, with
  both tabs open.

It is not a regression (on `main` every such change is lost without a word) and it is hard to meet by hand: the interface's own longest task
measured here is 0.4 s, and 1.8 s only with the processor slowed six times. I recommend accepting the implementation and settling F-1 with the
old-version tabs, because one small change answers both (section 11). The record's figure should be corrected whatever is decided (section 13).

Everything else is as the record says: what follows is the evidence, in the order of the review's nine priorities.

## 2. What was reviewed, and how

| | |
|---|---|
| Candidate | `dd6ce2c6b3af97f4d49f9a6e45cd78f3446998b5`, the head of PR #211 (open, draft, base `main` at `9b24f67d`). Its parent `953cbe94` has tree `136a660b`; only `docs/` differs after it |
| Read | `STALE-WRITES.md` and its evidence; the owner's assignment and the later messages (below); A6-DECISIONS sections 48 to 50 and 60, ROADMAP, DISCLOSURES section 14 and the H3 closure at `1369a959`; ONE-TAB.md; every changed line of application code and of every existing test that changed. The new test files (three page-test files and one unit file) were read in part, and run |
| The assignment and authorizations | Not in the repository. Read from the implementing session's own transcript: the assignment (1 January 00:17 UTC, the evening of 31 December), the two answers of 01:25 (eight more tests may change; the same-moment limitation "Accept as built for launch"), the authorization of the two corrections (07:25) and of the third with the H3 integration (12:30). They are not copied here: by the owner's practice decisions enter the repository at closure |
| Built here | Five artifacts: the candidate's redesigned and public builds, `main`'s redesigned and public builds, and the redesigned build of `9459ea2a`, the candidate CI refused (before the three corrections) |
| Browser | **Chromium 159.0.8154.112 itself** (Playwright's `channel: "chromium"`, the new headless mode) for every page probe and every page test run here, and its headless shell of the same version only where the two are compared |
| Mine, and theirs | My own probes are in [probes/](probes/) and share no code with the candidate's evidence scripts. The candidate's page specs were also run here, unchanged, in Chromium itself, against three builds |

Where a statement below rests on reading the code and not on a run, it says `[read]`.

## 3. Priority 1: stale-write protection, area by area

The candidate's two page specs, run here in Chromium itself against the candidate: **78 of 78 pass** (39 at each A2UI version). Against unchanged
`main`: **27 of 39 fail**, each on what it is about. The 12 that pass are the five controls, L11, "L2, over and over" (by chance there, as the record
says), and L8 and L9, which test defects `main` never had ([outputs/app/](outputs/app/)). That is the record's "25 of 31" with the eight tests added since.

| Area | On the candidate | On `main` | Also |
|---|---|---|---|
| Compositions: edit, draft, new, from a block, discard, approve, convert | Refused in words, nothing written (S1, S2, S5, S5 a block) | All fail | My negative controls 1 to 5 |
| Approved versions | In the Sample, tab B's discard of a packaged draft is refused and tab A's approval stays. **On `main` the approval is erased, and tab B says "The approved versions are unchanged."** (my own probe, both A2UI versions: [sample-approved-versions.jsonl](outputs/app/sample-approved-versions.jsonl)) | S6 fails | Control 2 |
| Journeys | Every change refused, the selection does not move, what was typed stays and its label says "· not saved" (S3) | Fails | Controls 6 and 8 |
| Screens | A kept draft, a copied example and a removal are each refused, and "Kept" is never said (S4, twice) | Fail | Control 6 |
| A project removed in another tab | Refused as removed, and no record is left behind (S7) | Fails | Controls 4 and 7 |
| The list: create, rename, open, duplicate, remove | Each waits its turn; both tabs' projects survive; an unrecognized entry survives; a failed write is said; a stale rename is refused; no Web Locks, refused locks and a lock never given are each said or survived (L1 to L7) | L1 to L7 fail; "L2, over and over" passes there by chance, as the record says | Controls 12 to 17 |
| The Back button | A page restored from the browser's own back/forward cache (`pageshow` with `persisted` true) is refused (S8) | Fails | |
| One tab | Never refused (C1 to C5), on both builds | Pass | |

**Every writer of the two authoring records is one of the seven the tests exercise** `[read]`: a search for `writeRecord("drafts"` and
`writeRecord("versions"` finds only `authoring.ts`, `new-composition.ts` and `conversion.ts`. Journeys and screens each have one funnel, in
`state.tsx`, and the comparison is in it, so no caller can store around it; the callers listed in the assignment now use the answer `[read]`. The old
hub's import, which writes the list without a turn, is not drawn by the redesigned interface (`app/composer.tsx:469`) `[read]`.

## 4. Priority 2: Web Locks and what another tab can read, reproduced

My own script ([probes/locks/turns.mjs](probes/locks/turns.mjs)): three tabs, each in its own renderer process, each adding one to a stored counter
while holding one lock.

| | Record | Chromium 159 itself | Its headless shell |
|---|---|---|---|
| The lock alone, idle machine | 200 characters | **149 of 2,100 lost (7.1%)** | 0 of 2,100 |
| | 20,000 | **527 of 2,100 (25.1%)** | 0 |
| | 200,000 | **1,399 of 2,100 (66.6%)** | 0 |
| The lock alone, while this review's builds ran | 200 / 20,000 / 200,000 | 17.0% / 24.2% / 66.7% of 900 | 0 of 900 each |
| The lock kept 2, 5, 15 or 125 ms after the write | 2,000 to 200,000 | **0 of 3,600** (eight settings, 450 turns each) | not asked |
| The same, with every tab busy for up to 0.2 s or 0.6 s when its turn comes | 2,000 | Lock alone: 9 of 120 lost. **Kept 125 ms: 0 of 240** | not asked |

**The record's finding is confirmed**: the candidate's 7%, 23% and 67% are reproduced to within two points, and the headless shell shows none of
it. So the page tests of the list and of the same moment are right to ask for Chromium itself, and CI's other page tests say nothing about this.

How late a write can be read in another, idle tab ([probes/locks/lag.mjs](probes/locks/lag.mjs)): median 0.6 to 1.3 ms up to 100,000 characters, 5.3 ms
at 500,000; the longest seen, 6.6 ms idle and 21.1 ms while builds ran. The record's "at most 36 ms" is in keeping with that.

**The list's 125 ms margin held in everything tried here, busy tabs included.** It stays what the record calls it, a margin and not a guarantee.

## 5. Priority 3: the same moment, challenged (finding F-1)

### What holds

- **Nothing arranged, 180 trials** ([n1-summary.txt](outputs/app/n1-summary.txt)). Two fresh tabs rename a different journey 0 to 100 ms apart, with no
  storage call replaced and nothing stopped. Up to 4 ms apart both wrote, one change was kept, and **the tab whose change was not kept said so, 80
  of 80**. From 8 ms apart the later tab was **refused, 100 of 100**. No trial ended with a change gone and nothing said.
- **The candidate's arranged tests** (M1 journeys, M1 compositions, M2) pass in Chromium itself at both versions.
- **An approval replaced at the same moment, in the Sample** ([approve-moment.jsonl](outputs/app/approve-moment.jsonl)). I expected the later
  "Approved on this device…" to take the warning's place. It did not: the approving tab ends up saying that its change may not be kept, 6 of 6.
- **A tab the browser had frozen in the background** returns out of date and is refused, 10 of 10, even when a key is pressed in it at once (N4).
- **No refusal reads as success** anywhere these probes and tests looked.

### F-1: the moment is as long as the second tab is busy, and after one second it is silent

**The cause.** A tab takes in another tab's write as an ordinary task of its main thread. A key or mouse press is handled ahead of ordinary tasks.
So when a tab comes out of a long task, a press made during it runs first, and whatever it reads of `localStorage` is from before.

| | Result | Where |
|---|---|---|
| Bare page: the reader is busy 50, 200, 1,000 or 2,500 ms; the writer writes 20 ms into that; a mouse press is made meanwhile | **The press read the old value 12 of 12, at every length**, in both runs. Timers and messages queued before it read the old value 3 to 10 times of 12 | [lag-chromium-idle.txt](outputs/locks/lag-chromium-idle.txt) |
| **The candidate**: tab B has a journey name typed and is busy 300 or 700 ms; tab A saves a rename; Enter is pressed in B meanwhile | **A's saved rename is replaced, 10 of 10** (B handled its press 141 to 653 ms after it was made). **A says at once that its change may not be kept.** As accepted, but not within 35 ms | [n2.jsonl](outputs/app/n2.jsonl) |
| The same, B busy 1,500 or 3,000 ms | **A's saved rename is replaced, 10 of 10, and neither tab says anything.** A's next edit is refused, in words about that edit | the same |

The one-second limit is `MOMENT_MS` in `page-writes.ts`: a page looks again for that long after its own write.

**How likely.** The interface's own long tasks, measured while it was used ([n3-n4.jsonl](outputs/app/n3-n4.jsonl)): the longest is 0.38 s (loading the
page) and 0.16 s (opening Compositions the first time) at this machine's speed, and 1.5 s and 1.8 s with the processor slowed six times; nothing
else exceeded 0.4 s even slowed. A person would have to save in one window and have a press waiting in the other inside one such task. **So on an
ordinary computer the case that can happen is the one that is said, and the silent one needs a tab frozen for more than a second with a press
already made in it.** I could not make it happen without holding the tab busy myself.

**What it is not.** It is not the list: the list's lock, kept 125 ms, lost nothing with busy tabs (section 4). It is not a return from the
background or from the Back button. It does not make a refusal read as success.

**Why it is the owner's.** The owner accepted this limitation on two statements: about 35 ms, and never silent while the tab is open. Independent
evidence contradicts both at their edges, which is the condition the review was given for raising an accepted limitation. Two ways to settle it:

1. **Accept it as it is now described**: a save can be replaced when the other tab was busy; within a second it is said, beyond it not.
2. **A bounded correction**, which is also the mitigation for old-version tabs (section 11): a page says at once, for as long as it is open, when
   another tab's write to the open project arrives. Not built or tried here.

## 6. Priority 4: the three corrections

All three were re-run here in Chromium itself, at both A2UI versions, against the build before them (`9459ea2a`) and the candidate
([pre-correction-L8-L11-full-chromium.txt](outputs/app/pre-correction-L8-L11-full-chromium.txt)).

| Correction | Its tests | Before the corrections | Candidate | `main` |
|---|---|---|---|---|
| Save a copy just after a project is made | L8 | **Fails**, both versions | Passes | Passes |
| Save a copy just after an existing project is opened, here or in another tab | L10, twice | **Fail**, both versions | Pass | Fail: `main` says the false words when another tab only opened the project |
| The focus after a removal by keyboard | L9: Enter and Space, the only project and one of three | **Fail**, all eight | Pass | Pass |

Before the corrections 14 of 16 fail and the two that pass are L11, the control. My negative controls 11 and 12 take the first and third
corrections out again at the modules' level, and each is caught. The second is two lines in `projects-home.tsx`: the dialog's closing is drawn
before the focus moves (`flushSync`), as the record says `[read]`.

## 7. Priority 5: genuine changes stay refused, and a project that was only opened has not changed

- **L11 passes on all three builds**: a journey, a screen and a composition changed in another tab while Save a copy is ready: nothing is handed
  over, it is said, and the next press has the change.
- **L10 passes on the candidate only.** The one line in `save-copy.ts` leaves out `lastOpenedAt` and nothing else: the unit test goes through the
  name, description, source, time of change, identity and each of the nine records, and my control 11 shows that it fails without the line.
- **Ordinary edits never compared the time of opening** `[read]`: journeys and screens compare their own record and whether the project is listed;
  compositions compare their two records; a rename compares names. C1, where a second tab opens the project and only looks, passes.

## 8. Priority 6: H3 and H4

| | |
|---|---|
| The merge | `b5a8d3a3` has parents `3a8f74cd` and `9b24f67d`. After it: `953cbe94` (two tests) and `dd6ce2c6` (`docs/` only) |
| H4 (#209) | **No file in common**: none of its 26 files is among the candidate's 80 ([outputs/integration/](outputs/integration/)). `worker/pilot/`, the request count and the deploy tool are byte for byte `main`'s, so routing and the financial safeguards are unchanged by construction. CI ran their tests |
| H3 (#210) | Four files in common: `projects-home.tsx` (handlers only; H3's sentence untouched), `journeys/workspace.tsx` (+6 lines), `journeys/workspace-css.ts` (+1), and `e2e/composer-a7-hosted.spec.ts` (two tests and one string added). The record counts three and names the tests separately |
| The notice in `state.tsx` | One string, chosen by the build flag; `return "not-run"` and everything around it unchanged. The redesigned artifact holds "This model is reached through the local agent" and no longer "runs on your machine through the local agent"; **the public artifact keeps its own words**, as DISCLOSURES section 14 asks. Read from the built files |
| The two notice tests | Pass here in Chromium itself; they also hold that no other provider is asked and the chosen one stays chosen. H3's whole page spec: **61 of 61** ([h3-hosted-spec-full-chromium.txt](outputs/app/h3-hosted-spec-full-chromium.txt)) |
| The clash a clean merge hid | `state.tsx` takes the new modules where it uses them, not as it loads. Composer's unit tests here: **2,789 passed, 4 skipped**, H3's among them, the same count as CI |

## 9. Priority 7: tests, controls, isolation, evidence, CI

**Existing tests changed.** Read line by line. The four named in the assignment and the eight the owner allowed on 1 January are changed as the
record says: each now expects a refusal and nothing written, and keeps its original check after a reload. `interaction.test.ts` changes its set-up
only. Nothing is skipped, focused, retried or given more time; no suppression was added; the workflow files are unchanged.

**Negative controls, my own** ([probes/negative-controls/unit.py](probes/negative-controls/unit.py)): 18 protections taken out of a scratch
checkout one at a time, chosen from the source without the candidate's scripts. **18 of 18 are caught, each by a test about it**, and the 59 tests
pass again once the last is put back ([unit.txt](outputs/negative-controls/unit.txt)). At the page, the builds of `main` and of `9459ea2a` are the
controls: everything absent, and the three corrections absent.

**The public artifact** ([one-folder-comparison.txt](outputs/default-build/one-folder-comparison.txt)). `main` and the candidate, built one after the
other in one folder:

| 30 files | |
|---|---|
| 24 | Identical, name and content, **every application chunk among them** |
| 2 | The build's manifests: identical content, in a folder named for the build |
| 3 | The pages: identical but for the build's id, the loader's file name and one key made at each build |
| 1 | webpack's loader: 8 characters, two of its own one-letter names exchanged |

`check-default-artifact.mjs` passes on both (30 files clean of 138 markers), and no sentence of SW-1 is in the public artifact. **Built in two
different folders, five more files differ** in their generated numbers, at identical sizes: a comparison of this artifact has to be made in one folder,
as the candidate's was.

**Evidence integrity.** From a clean `git archive` of `dd6ce2c6`: 43 of 43 files match `SHA256SUMS`, and no file is outside it.

**CI, exactly** ([ci/](ci/)).

| | |
|---|---|
| Run | 53235381566, `ci`, event `pull_request`, **attempt 1, and there is no other** (attempt 2: not found) |
| Head | `dd6ce2c6b3af97f4d49f9a6e45cd78f3446998b5`; what was tested is `e924d41`, GitHub's merge of it into `9b24f67d` |
| Jobs | `test` success, `protocol-p0` success, `production-hosted-ai-off` skipped (it runs on pushes to `main` only) |
| Counts, from the log's own lines | Redesigned 2,445 passed and 5 skipped of 2,450; smoke 294; agent 91; local demonstration 97; real local agent 18; exhibit 111 and 4 skipped; Composer's unit tests 2,789 and 4 skipped; no failed, flaky or retried line |
| Its browser | Playwright 1.61.1 pins Chromium 149.0.7827.55. The lock measurements, the candidate's and mine, are of 159 |

The pull request's description gives these same figures. The candidate's evidence folder cannot hold this run, which came after its last commit;
its record is kept here.

## 10. Priority 8: the proposed correction to ONE-TAB.md

**Items 1 and 2 are right, and should be made.** ONE-TAB.md says approved versions are not lost or affected. On `main`, in the Sample, a version
approved in one tab was erased by a packaged draft discarded in the other, at both A2UI versions, while that tab said "The approved versions are
unchanged." "Not lost in a project" stands: a project has no packaged compositions, so a discard there never writes the approved versions `[read]`.

Two additions to the proposal:

1. **Sections 4 and 5 are not only history.** ONE-TAB.md says they go into Pilot A's protocol and onboarding "as they stand". Once the pilot serves a
   build with SW-1, "Composer will not tell you" and "Do not tell a participant that Composer will warn them" are untrue, and condition 3 forbids
   the opposite claim. A line under the title (item 3) does not change what A9 would copy. The owner should decide the Pilot's words before A9
   writes them.
2. **Item 4** should name F-1 beside what sections 5 and 9 of the record leave.

## 11. Priority 9: a tab still showing the old interface

**Shown with the real thing** ([old-tab.jsonl](outputs/app/old-tab.jsonl)): one browser and one origin, one tab on the candidate's redesigned
interface and one served `main`'s present public artifact.

| | Result |
|---|---|
| The new tab saves a journey; the old tab, loaded before that, saves another | **The new tab's saved change is gone. The old tab says nothing. The new tab says nothing** and still shows its name |
| The new tab's next edit | Refused, in the candidate's words. That is when the person first learns |
| The old tab saves; the new tab, out of date, edits | Refused; the old tab's work is kept |
| The old tab makes a project | Both projects stay in the list. It reads the list afresh and keeps the new build's entries, which have the same shape `[read]` |

**How large it is.**

- **Who:** only someone with a Composer tab opened before the promotion and never reloaded, who then opens the same project in another tab and
  edits in both.
- **What:** journeys and screens (and an imported project's vocabulary). An old tab does not write compositions or approved versions `[read]`.
- **Against today:** it is the loss the public site has now between any two tabs, in one direction only, and the new tab finds out at its next edit.
  The promotion makes nothing worse; it leaves this part not yet better.
- **Nothing reaches an old tab.** The present public code has no update check, service worker or storage listener `[read]`, so no deployment can
  make it reload or stop. A fix has to be on the new side, or in how the promotion is made.

**The minimum effective mitigation, in my judgement. Not implemented and not tried here.**

1. **The redesigned interface says at once when another tab's write to the open project's journeys, screens or compositions arrives**, for as long as
   the page is open and not only in the second after its own write: that the project changed in another tab, to reload, and that a Composer tab left
   open from before should be reloaded too. It cannot stop an old tab. It ends the silence in the first row above, and the same change ends the silent
   case of F-1. It needs no new storage and no stored format: the page already listens for these writes for one second.
2. **The owner's explicit acceptance of what remains**: until an old tab is reloaded, its saves still replace newer ones, and what the new tab had
   saved in between is lost.

Not needed for this, in my judgement: a first release of a guard into the present interface with a waiting period, which changes the public
artifact and still misses older tabs; and separate storage for the new interface, which is the architecture change the owner excluded. A release
note alone is not effective: it does not reach the tab that matters.

**The same holds at the pilot's address**, with more at stake per tab: a tab of the redesigned build from before SW-1 writes compositions and
approved versions unchecked. The Pilot is supervised and its one-tab rule already asks for a reload; "reload every Composer tab after the pilot is
redeployed" belongs in that deployment's steps.

## 12. Public release readiness: not ready

| Open | Whose |
|---|---|
| **Old-version tabs** (section 11): the mitigation, or the owner's acceptance without it | Owner, then a bounded implementation |
| **F-1** (section 5): accepted as re-described, or closed by the same change | Owner |
| **Browsers other than Chromium.** Nothing here or in the candidate ran in Safari or Firefox; how late a write arrives there, and whether their Web Locks behave as Chromium's, is not known | The real-device check |
| What was open before this review and is not SW-1's: H3's comprehension check by a designer, A8's verification, and the promotion's own authorization | As already recorded |

## 13. Corrections to the record, for the closure

None needs a change to the candidate's code.

1. **`STALE-WRITES.md` section 5 and the pull request's description**: "within about 35 ms" is the time a write takes to arrive in an idle tab. Add
   that a tab which is busy does not take the write in until it is free, that a press made meanwhile is handled first, and that the page says so
   only within one second of its own write (F-1, with its measurements).
2. **Section 9, the old interface**: "Within a second of its own write a new tab says so" is right; add that otherwise nothing is said until its
   next edit, as shown here with the present public artifact.
3. **Section 12**: H3 has four files in common, the fourth being the spec that gained two tests.
4. **ONE-TAB.md**: the proposal's items 1 and 2 as they are; items 3 and 4 with section 10's two additions.

## 14. Smaller observations

None affects the verdict.

- **The tab whose write is kept can say more than it knows.** At the same moment, the discarding tab said "Draft v1 discarded. The approved versions
  are unchanged." after its write had replaced the other tab's approval. The other tab says so, which is what was accepted; the sentence is
  `main`'s and older than SW-1.
- **A removal that is refused** sends the focus to New project although the card is still there (`projects-home.tsx`) `[read]`.
- **A tab returning from a refusal** holds what was typed, and says it is not saved; after the reload that the notice asks for it is gone. That is
  the assignment's rule 7, and the words do not suggest otherwise.

## 15. What this review did not do

- It did not rerun CI or the whole redesigned page suite (2,450 tests). CI's run is relied on for that, with the targeted runs above.
- My own page probes (N1 to N4, the old tab) ran at A2UI 0.9.1; journeys and the list do not depend on the version `[read]`. The candidate's specs
  and the Sample probes ran at both.
- Compositions were not raced unarranged; the candidate's arranged M1 and M2 pass.
- No browser other than Chromium, and no real device.
- The candidate's nine page-level negative controls were not repeated; two whole builds stand in for them (section 9).

## 16. Faults of my own probes, found and corrected

Each was a fault of the observation, not of the candidate.

- **The first busy-tab run proved nothing.** It pressed the key through the field's locator, which first asks the page a question and so waited for
  the long task to end; the tab was then refused, 20 of 20. Pressed as raw input while the tab is busy, the result is section 5's. The first run is
  kept ([n2-first-run-press-after-the-task.jsonl](outputs/app/n2-first-run-press-after-the-task.jsonl)).
- **The first negative-control run misread the runner's output** and printed "not caught" 18 times although every one had failures. Kept
  ([unit-first-run-misread.txt](outputs/negative-controls/unit-first-run-misread.txt)); the corrected script reads the failed tests' names.
- **The old-tab probe first looked for a control the old interface shows only after a journey is chosen**, and timed out. Corrected; nothing of its
  first run is evidence.
- **The long-task measurement first failed at six times slower**: the fixture's own five-second wait ran out. The project is now made at full speed
  and slowed afterwards.
