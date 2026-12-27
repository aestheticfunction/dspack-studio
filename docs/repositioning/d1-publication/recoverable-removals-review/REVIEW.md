# Independent acceptance review: CSA-3, Recoverable Removals (PR #205)

27 December 2026. A bounded acceptance review against the recovery contract that exists
(`functional/CONFIRMATION-SAFETY.md`, section 7), not a new audit of the architecture.

## Verdict: ACCEPT

**The candidate meets CSA-AC6, AC7, AC9, AC10, AC11 and AC13 for the two interactions it was authorized for, and every row of section 7's tables
held in this review's own tests at both A2UI versions.** No finding is a defect of what is kept, restored, stored or approved. Nothing here asks for
a change to the candidate before acceptance.

What the owner should know before accepting:

1. **The two negative controls that failed no test are not defects.** Both protections are real, and this review shows each through the page: with
   the protection, its probe passes; without it (at `main`, and in a build with the one guard taken out), the same probe fails. The candidate's own
   suite has no test for either. Carrying one test for each into the suite is recommended, not required (section 5).
2. **One new low finding, RA-1: a receipt is sometimes not drawn where its item will return.** After removals mixed with additions, copies or
   moves, a receipt can stand on the other side of a live item from the place Put back gives its item. What is stored always followed section 7,
   and a repeated press there still took one item. Presentation only (section 6).
3. **RR-N1 is confirmed as inherited, and is wider than the candidate recorded: neither the State field nor the "by the rule" field of an example
   keeps a choice,** at `main` as here. It touches authoring that Pilot A asks of a participant, so it is recommended for a **bounded readiness
   assessment**, not for a change within CSA-3 (section 7).

The verdict stops at the product owner's acceptance checkpoint. Nothing was merged, deployed, activated or re-run, the candidate was not changed,
and the reliability checkpoint was not begun.

---

## 1. The candidate, verified

| | Found | How |
|---|---|---|
| Candidate | **`d4f62f6386a759093b003a84886cc2fd8b77cc40`**, the head of `claude/peaceful-heisenberg-31bnnv`; PR #205, open, draft, 12 commits, 233 files, +33,888/−26 | GitHub, read only, at the start and again at 20:12Z ([outputs/github-read-only.txt](outputs/github-read-only.txt)) |
| Baseline | `main` at `efa45d91c8317f1caf9c13e8b0f6db7d4d33ed7e` (27 December, 09:44:14Z), unchanged at the end | The same |
| The tree CI tested | Merge ref `4894dbd6c157eaa4edba99e0da68e522ac80748e`, tree `e1b4a940cc846e0c5ed9679e6e5cb4c2598096e7`, parents `efa45d91` and `d4f62f63`. The `test` job's log: `HEAD is now at 4894dbd Merge d4f62f63… into efa45d91…` | [outputs/ci-counts.txt](outputs/ci-counts.txt), [ci/](ci/) |
| CI | Run **52132138020, attempt 1**, `pull_request`, head `d4f62f63`, **success**. Checks on the head: `test` success, `protocol-p0` success, Workers Builds success, `production-hosted-ai-off` skipped | GitHub; the two job logs are kept |
| Application commits | `263fb55d` and `6c474312` (the scroll-anchoring correction); `d0e8459c` merges CSA-2's closure records (`d59c6c42`) | `git log`, `git diff` |

**CI's counts.** Default browser suite 113 (109 passed, 4 skipped); smoke 294; agent 91; **experimental 2,268: 2,263 passed, 5 skipped**; local 97;
agent-experimental 10; the composer's units 2,502 in 125 files. `main`'s run had 2,138 experimental tests with the same 5 skipped: the difference
of 130 is the new spec's 65 tests in each of the two projects, which `playwright --list` on the candidate confirms (2,268 tests in 68 files; no
`skip`, `only` or `fixme` in the new spec).

**Skipped.** The job `production-hosted-ai-off` is skipped by design on a pull request (it runs on a push to `main`). The only skipped step is
"Upload Playwright report on failure". The 4 and 5 skipped tests are the same numbers as at `main`; the log uses the dot reporter and **does not
name them**, as CSA-2's closure already records. The same reporter means the receipts spec is not named in the log either: that it ran is
established by the count.

**Evidence manifests**, from a clean `git archive` of the candidate: 90 manifests verify in full, among them CSA-3's own
(`confirmation-receipts-evidence/SHA256SUMS`, 100 of 100), CSA-2's closure (74 of 74) and CSA-2's review (36 of 36). **One is partial, and it is
the inherited exception:** `a6-2-evidence/main-ci-failure/SHA256SUMS`, 27 of 28. The other files that match a manifest's name are lists of files
that were never kept in the repository (artifact hash lists, trace lists), as before. My counts agree with all 89 entries of the candidate's own
listing. **No new integrity failure** ([outputs/manifests-from-a-clean-extract.txt](outputs/manifests-from-a-clean-extract.txt)).

**The plan was not rewritten after the fact.** Sections 1 to 8 of `CONFIRMATION-RECEIPTS.md` are unchanged since the plan's commit `9e887c77`;
results were appended.

## 2. Scope

| Asked | Found |
|---|---|
| Only an example within a draft and a step within an outline | **Yes.** Outside `docs/`, 15 files, +2,031/−24: five new modules with their unit tests (`confirm/receipts.ts`, `confirm/receipt-place.ts`, `confirm/receipt.tsx`, `workspace/example-receipts.ts`), the new spec, and edits to the Examples editor, the outline, the workspace (8 lines), the project chip (5 lines), the confirmation's rules, and CF-N1's panel. No receipt for a project, composition, kept screen, structure element, data field, discarded draft or discarded outline |
| Receipts in memory only | **Yes.** No added line outside tests writes to storage (searched the diff for every storage API and `writeRecord`). In the page: after removals, **no storage key holds a receipt's words**; a reload leaves none; the journey that an outline creates holds no key (its steps' keys are `description`, `id`, `surfaceId`, `title`) |
| No stored format changes | **Yes.** `packages/`, the loader and every record's shape are untouched |
| Eligibility, approval, persistence, authority | **Unchanged.** Remove and Put back go through the editor's existing edit, which the loader validates as before. The last example is still refused inside the edit. Putting back restores no check: the status is "unchecked" after it and Approve is not offered |
| CF-N1 | **Words only.** `data-fields-panel.tsx` clears "The checks need to run again." when the check counter changes, as the states' editor already does. When the checks run and what they decide are not touched. The candidate's test of it fails at `main` on exactly that sentence |
| No existing test, workflow, dependency or threshold changed | **Yes.** The one configuration edit is the new spec's name in two `testMatch` lists |

## 3. Acceptance criteria

| | Criterion | Result | This review's evidence |
|---|---|---|---|
| **CSA-AC6** | A repeated press on the acting button acts once and changes nothing after | **Met** | Remove and Put back pressed 2, 3 and 6 times at one place, gaps 0 to 250 ms, by tap and mouse: **296 sequences at 12 sizes, 64 pinched to 1.5, 2 and 3, 72 with the processor four times slower, 520 at and around 360 × 640, and 36 in RA-1's corner**, half at each A2UI version. In every one, one item went, later presses reached no control, one Put back returned it, and the list was byte-identical afterwards. Enter and Space, twice and held: the same |
| **CSA-AC7** | An example and an outline step lose one item at any gap; every row of section 7 holds | **Met** | The rows, one by one, in section 4. Two notes that do not change the result: the "changed in another tab" row holds where the existing check exists (RA-4), and one path outside the row's words keeps a receipt for under 300 ms of use (RA-2) |
| **CSA-AC9** | Aimed at, it acts at once by mouse, tap, Enter and Space, through the same handler | **Met** | The first press acted in every sequence above; Enter once and Space once on Remove and on Put back, for both lists at 360 × 640 and 1440 × 900. With the edit delayed by 1.5 s, the receipt is there from the first press |
| **CSA-AC10** | Role, name and description; axe clean; nothing overflows from 280 px | **Met for what CSA-3 added** | At 280, 320, 360, 844 and 1440 px, both lists, both versions: the words have `role="status"` and take the focus; the button is named "Put back *item*" and described by the words; one Tab reaches it; nothing is wider than the page; **axe reports nothing new with a receipt present**. One inherited finding is reported with and without a receipt alike (RR-N2, section 7) |
| **CSA-AC11** | The default artifact is byte-for-byte unchanged | **Met, as for CSA-1 and CSA-2** | Both default artifacts built here in one folder: **27 of 30 files byte-identical; `404.html`, `index.html` and `index.txt` differ in two generated per-build identifiers each and nothing else.** The guard passes (30 files, none of 138 markers). No file of it holds "Put back", `cf-rc` or `data-receipt` |
| **CSA-AC13** | No change to a handler's eligibility, authority, stored record or execution | **Met** | Section 2, and in the page: the draft's bytes are identical after Remove and Put back; the last example stays; approval with an example away approves what is shown and the next draft has no receipt; the outline's created journey is the steps that were there |

## 4. Recovery, tested independently

All of it on builds made here from `d4f62f63`, served as files, in emulated Chromium, at **A2UI 0.9.1 and 1.0** unless said. My probes are in
[probes/](probes/), every row they wrote in [outputs/](outputs/), and one line for each in [outputs/summary.txt](outputs/summary.txt).

### Section 7, row by row

| Row | Result | Evidence |
|---|---|---|
| What is kept: the whole item | **Holds.** Every return was compared with the item as it was, whole: id, title, data, state, expected result and rule; title, sentence, purpose and screen | P1, P3 (720 steps), G3 |
| Where: in memory, nothing stored | **Holds** | G5; section 2 |
| Identity: an example's own id; a step's key in memory only | **Holds.** In ten random sequences no two examples ever shared an id, and Add and Duplicate never took an id a receipt held. The created journey holds no key | P3, G5 |
| How long | **Holds**: gone after a reload, another version, a discard (and a new draft of the same number), an approval; the outline's after a reload, a discard and beginning again, and its creation. **Kept** while only looking away within the project. Another project opened: gone. See RA-2 for one path beside the row | G5, G2 |
| How many: one each, any order | **Holds**: up to five receipts at once, put back in orders the sequences chose at random | P3, G1c, G8 |
| What it is not: no check, approval or publication restored | **Holds**: "unchecked" after Remove and after Put back; Approve not offered | G5 |
| Position | **Holds for what is stored, at every one of 720 random steps**: after the nearest earlier item still there, else before the nearest later one, else at the end; no other item moved | P3, G8 |
| Since: nothing | The list is byte-identical | P1, P4, P6, G7 |
| Since: edited, removed, reordered, added | **Holds**: edits untouched, neighbours return in their first order, the new order stands, additions stay | P3 |
| The id is in use all the same | **Not reachable through the page without going round its safeguards** (section 5). At unit level it is refused, and the candidate's units pass here (34 of 34) | Units; P3 |
| The state was removed or renamed | **Holds, through the states' own editor**: renamed, Put back is refused naming the state, in `role="alert"`, the focus on the receipt's words, the draft byte-identical, the receipt kept; refused again the same; renamed back, the example returns whole; the state then removed, refused again | G3 |
| A data field was removed; the screen is gone | Not repeated here: the candidate's page tests cover both and passed in CI at both versions | CI |
| Changed in another tab | The existing check refuses where it exists (the candidate's page test, in CI). Where it does not, see RA-4 | G4; CI |
| Whole or not at all | **Holds**: no partial return and no silent adaptation in any probe | All |
| The receipt itself | **Holds**: nothing pressable at the pressed place; the receipt covers it; Put back at least 39 px from the control pressed (36 required); announced; focus on the words, then the item. In list order, see RA-1 | P1, P5, G9 |

### The priorities named in the request

| | Result |
|---|---|
| Rapid mouse, touch and keyboard, Remove and Put back | No wrong removal and no wrong return in any sequence (the numbers are under AC6) |
| Narrow, landscape, pinched | 320 × 568 to 1440 × 900, with 640 × 360 and 844 × 390; pinched to 1.5, 2 and 3 at 360 × 640 and 390 × 844: nothing wrong |
| A slowed processor on Put back, which the candidate had not tried | 72 sequences at three sizes, four times slower: nothing wrong |
| The last example | **Kept.** The last two examples' Removes clicked in one step, before the page could redraw: one example is left, its Remove disabled, four receipts beside it, and each returns |
| Stale drafts and refusals | G3, and RA-4 |
| Announcements and focus | AC10's row. One observation: a second Space, pressed after the item is back, is the browser's own page-down and scrolls the panel; nothing is changed (RA-6) |

### The scroll-anchoring correction at `6c474312`

**It works, and it is what makes the difference.** In the outline at 360 × 640 and at eleven sizes beside it (360 × 600, 620, 660, 680, 720;
350, 370 and 384 × 640; 375 × 667; 393 × 851; 344 × 882), every step's Remove was tapped six times at five heights: **260 sequences at each
version, none wrong.** As a control of my own, the browser's scroll anchoring was forced back on from outside the application at 360 × 640,
360 × 680 and 375 × 667: **17, 17 and 16 of 21 sequences then went wrong**, later taps landing on another control of the step. No second item was
removed even then; the correction is what keeps the place pressed free.

## 5. The disclosed verification gaps

### Control f: removal by identity at the press, against a removal applied later

**Not a material defect. The candidate's suite does not show the protection; other evidence, made here, does.**

`main` removes by the position the row was drawn at, when the queued edit is applied; control f puts that back. The candidate's tests could
not tell the two apart because the edit is applied within milliseconds. Here the edit was delayed by 1.5 s inside the page (the loader's digest
was slowed, nothing in the application bypassed), and Remove was pressed before it was applied:

| | The candidate | `main`, whose way of removing control f restores |
|---|---|---|
| Remove pressed 2 times, 0 ms apart | "two" removed | **two examples removed** |
| 3 times, 40 ms apart | "two" removed | **three removed** |
| 2 times, 250 ms apart | "two" removed | **two removed** |
| 6 times, 100 ms apart | "two" removed | **four removed; one left** |
| Two different Removes clicked in one step ("two" and "one") | "two" and "one" removed | "two" and **"none"** removed: a wrong example |

On the candidate the receipt is there from the first press, and Put back cannot be pressed until the removal is applied. Five of five probes pass
on the candidate and fail on `main`, at both versions for the candidate.

### Control i: the second guard against restoring across projects

**Not a material defect, and not redundant. Insufficient coverage in the candidate's suite; the protection is shown here.**

The candidate's test passes without `within` because, in its path, the workspace is on screen when the other project opens and clears the
receipts itself. There is a path where the workspace is not there to see it: leave the workspace for the Projects page, open another project
(which lands on its Build page), and come back to the first project's draft. On that path:

| | Receipt after coming back |
|---|---|
| The candidate | **Gone** (both versions) |
| The candidate with `within` taken out, built here ([probes/control-i-guard-out.diff](probes/control-i-guard-out.diff)) | **Still there** |

So `within` is the only thing that makes the receipt lapse on that path. Even without it, nothing could be restored into another project: the
holder is keyed by project, composition and version, and the receipt that survived belonged to the draft it was shown in.

**Recommendation for both:** carry one page test for each into the suite when the suite is next touched (the reliability checkpoint is a natural
place). They are in `probes/rv-contract.spec.ts` as G1a, G1b and G2. Without them a later change could remove either protection and CI would pass.
This does not condition acceptance.

### The contract cases tested mainly at unit level

| Case | Through the application | Disposition |
|---|---|---|
| **A state renamed** | **Done, through the states' own editor** (G3, above), at both versions. Only giving the example its state used a stored draft that the application's loader read, because of RR-N1 | Shown in the page |
| **An outline replaced** | The outline discarded and the same journey begun again: no receipt, the steps as first offered (G5). The keys live in a map from the outline object itself, so a replaced outline has none by construction | Shown for the path the page offers |
| **An occupied example id** | **No path was found that gives a live example an id a receipt holds:** Add and Duplicate count held ids as taken (ten random sequences, never a shared id), and ids cannot be edited. A second tab can store an example under that id, but this tab's draft does not hold it, so Put back is not refused; it is then an ordinary edit from an out-of-date tab (RA-4). Forcing the case would mean writing the draft from outside | Unit tests and the reading of `cannotReturn` stand for it. Adequate: the refusal is a second line behind a reservation that the page never let fail |

### The local-only example-receipt gap

**A limit of the fixture, not of the product.** The candidate's spec begins from the Sample's draft, which in the local-only artifact waits for the
local runner. A draft in a **project** does not. Against the candidate's local-only artifact, served as files without the runner, an example was
added to a project's draft and removed: the receipt appears, stays while looking away within the project, and lapses when another project is
opened, exactly as in the experimental artifact; the outline's lapses and RA-1's corner behave the same too
([outputs/local-only-artifact.jsonl](outputs/local-only-artifact.jsonl)). Not done there: the repeated-press sequences for an example, which
need the Sample.

### Was the implementation's baseline failure the right failure?

**Yes.** All 65 of the spec's tests fail at `main`, and each was sorted by the line it failed at
([outputs/failing-first-classified.txt](outputs/failing-first-classified.txt)):

| | Tests | What failed |
|---|---|---|
| The missing protection itself | 24 | More than one item removed by presses at one place, or a later press reaching another control. The run's rows say which: for example six taps removing four examples |
| The missing recovery | 40 | No receipt where the contract requires one, after the removal had been made. None fails in setting up |
| CF-N1 | 1 | The old sentence still shown after the checks have run |

No failure is a timeout in setup or an assertion that would fail for any reason. The 40 are failures of a feature that did not exist, which is
what "not strictly failing-first" amounts to here; the 24 show the defect CSA-3 exists to remove.

## 6. Findings of this review

| | Finding | Severity | Pilot A |
|---|---|---|---|
| **RA-1** | **A receipt is not always drawn where its item returns.** Receipts are placed one after another in the order taken, each using earlier receipts as neighbours. When a receipt's own neighbours are gone and a live item was added, copied or moved in between, it can be drawn on the other side of that item. Simplest case, in both lists: remove the first four items, add one, remove the fifth; its receipt is drawn below the added item, and Put back returns the item above it. In ten random sequences of 36 steps it showed in five, at 10 of 360 steps. **What is stored always followed section 7; in that corner 36 repeated-press sequences still took one item, the receipt covering the place pressed.** The source says a receipt "stands exactly where pressing Put back would put its item"; that is not always so, and the record lists no such limitation | **Low.** Presentation; no data effect | Not blocking. A participant may see an item come back a row or more from its receipt. Correct in a later small change, or record as a limitation at closure |
| **RA-2** | **A receipt survives the Sample opened and left at once.** From a project, opening the Sample and returning before its workspace has loaded leaves the project's receipt in place; `within` is told of projects only. Left after 300 ms or more, it lapses. It can only return into its own draft | **Low.** Beside section 7's words ("another project is opened"); not reachable at a human pace in these runs | Not relevant |
| **RA-3** | **Section 14 of `CONFIRMATION-RECEIPTS.md` has lost its table**: three blank lines stand where the negative controls' table should be. The table exists in the evidence (`controls/table.md`) | Record only | No |
| **RA-4** | **The "changed in another tab" row holds only where the existing check exists.** That check compares the block information a draft holds; a draft without it (the Sample's), or an ordinary edit made in another tab, is not refused, for Put back as for every edit at `main`: this tab's copy is written. Seen here: an example added in a second tab under the id this tab's receipt held was replaced when this tab put its own back. Inherited, and not for CSA-3 to change (section 8 of the standard); the record's row would be more exact with the qualification | Record only; the behaviour is inherited | Low: needs two tabs on one draft |
| **RA-5** | **A third preview upload exists** that the candidate's record could not list: `9216af7c`, number 808, at 15:45:50Z, made by the pull request's own build after the record was written. Not deployed | Information | No |
| **RA-6** | A doubled Space on Put back scrolls the panel after the item is back (the browser's page-down, the focus then being on the row). Nothing changes | Information | A8, with the keyboard findings already there |

## 7. The remaining findings

| | Assessment |
|---|---|
| **RR-N1** | **Confirmed, inherited, and wider than recorded.** In the Examples editor the **State** field and the **"by the rule"** field are both written `onChange={(e) => run(… e.target.value …)}`: the edit is queued and reads the field after the page has put the old value back. Chosen with the mouse or with the arrow keys, at the candidate and at `main` alike, at both versions: the State field shows and stores nothing; the rule stays the first in the list whatever is chosen. "Should be refused" itself is kept. No existing test would notice: the one that chooses a state (`composer-states.spec.ts`) never reads the example's stored state afterwards. **Pilot A: yes, it touches a core authoring step.** A participant who gives a composition states and examples cannot say which state an example shows or which rule should refuse it, and an example refused by any rule but the first would then fail its check before approval. **Recommended for a bounded readiness assessment before Pilot A; not a CSA-3 rewrite.** Class 3A at most: nothing is lost |
| **RR-N2** | **Does not affect the receipt or AC10 for what CSA-3 added.** axe reported nothing new with a receipt present at any size tried. Put back is 44 px high up to 844 px wide and 32 to 40 px at 1440 px. The one finding seen, `target-size` on a step's purpose list at 844 × 390, is there with and without a receipt. It stays an inherited observation, **for A8 with real devices**, as the candidate placed it |
| **SD-N3, SD-N4** | **Stay unconfirmed A8 observations.** Nothing in this review confirms or dismisses either |
| RR-L1 to RR-L8 | The candidate's stated limitations, read and not contradicted by anything seen here. RR-L7 was seen as described (another version looked at: the receipt is gone) |

**Carried, unchanged:** every limitation accepted for CSA-1 and CSA-2 and every obligation of the reliability checkpoint, as
`CONFIRMATION-DIALOGS.md` section 18.5 and `CONFIRMATION-FOUNDATION.md` section 41.5 have them: RV-3 to RV-5, CF-N5, CFR-4, CFR-5 and CF-RL-1 to
A8; the unexplained Q2 failure, CF-N3, the missing report of a failed CI run, O-4, the checkpoint's six items and RO-1 to RO-4 to the reliability
checkpoint; the connected dialogs' unverified cases to connected-execution readiness; SD-RL-3 as Class 3B within its conditions; the limitations
that stay. **CSA-4 remains deferred until after Pilot A.**

## 8. Integrity and isolation

| | Result |
|---|---|
| The default artifact | Unchanged but for generated build identifiers (AC11 above; [outputs/default-artifact-same-folder.txt](outputs/default-artifact-same-folder.txt)) |
| Experimental and local-only boundaries | All three builds succeed here from `d4f62f63`. `check-default-artifact`: 30 files clean of 138 markers. `check-experimental-deploy --local-artifact`: passes. The receipts' words are in the experimental and local-only chunks only |
| Storage and domain | No new stored key, record or format; no change under `packages/`; no authority, publication or execution path touched (section 2) |
| Gates | No test removed, skipped or relaxed; no workflow, lockfile, dependency or threshold changed ([skills.md](skills.md)) |
| Manifests | 90 verify in full; the one partial is the inherited exception; nothing new (section 1) |
| **Production, read only** | At 19:51:48Z the newest deployment is **`e26020f2`**, created 09:46:30Z, serving version **`a09b9a5d`** at 100%; hosted AI and the operator log off. `GET /` 200, 7,891 bytes, with no receipt marker; `/api/models` answers `scripted` only. The candidate branch's three preview uploads are not deployed ([outputs/production-read-only.txt](outputs/production-read-only.txt)) |
| No later increment | No pull request after #205, no review on it, no upload from another branch, `main` unmoved |

## 9. What this review did not do, and its own corrections

- **Emulated Chromium on Linux only**, build 1243 here, not CI's pinned build. No real phone, tablet, other browser, screen reader or browser
  zoom: A8.
- **CI's suites were not repeated**, by instruction. The candidate's spec was not run by me; its CI result and its own baseline run were read.
  The data-field and missing-screen rows and the stale check's refusal rest on the candidate's page tests in CI.
- Section 6's matrix is sampled here as it is in the candidate: not every count, gap and hold at every size.
- The local-only artifact was tried without its runner, in a project; the hosted, agent and local-runner suites were not run.
- Production was read once, at 19:51Z; GitHub again at 20:12Z.

**Corrections to my own probes**, each made before a result was relied on, the first outputs kept under `outputs/superseded/`: a reader that took
in the fields of a suggested screen's picture and reported changed content; a criterion on pointer-downs where only clicks act; an assumption
that the checks need running after a reload (the application checks a draft as it loads); a comparison that used my hand-written key order; and a
rule in the random sequences that every other receipt stays put at a removal, which is too strict, since a receipt that followed the removed item
rightly moves to its next neighbour.

**Skill packs:** gstack `0e908045`, pstack `3f7f415a`, tstack `b4260d88`, read as text; what was applied is in [skills.md](skills.md).

**Time:** about 50 minutes by the container's clock (19:31 to 20:20 UTC), inside the three hours allowed.

## 10. State

The candidate is unchanged at `d4f62f63`; PR #205 is still a draft; nothing was merged, deployed, activated or re-run; no comment was posted on
the pull request; the reliability checkpoint and every later increment are not begun. This review's evidence is on its own branch, apart from the
candidate. **It stops here, at the product owner's acceptance checkpoint.**
