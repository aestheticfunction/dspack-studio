# SW-1: a tab never overwrites what another tab saved

1 January 2027. From the owner's assignment of 31 December 2026, and two decisions of 1 January 2027 (sections 5 and 7). **CI's first run on it failed, on
two defects of this increment; both are corrected, and so is a third that checking them found, as the owner authorized the same day (section 11). Integrated on 2 January 2027 with H3 and H4; the exact candidate is in section 12.** Base: `main` at `725d84a6`, then `9b24f67d`. Evidence: [stale-writes-evidence/](stale-writes-evidence/). What it ends: [../pilot-a/ONE-TAB.md](../pilot-a/ONE-TAB.md), whose
correction is proposed in section 10.

> **The rule.** A page writes a stored record only if that record is still what this page last read or last successfully wrote. Otherwise it writes
> nothing, says that another tab or window changed it and that this change was not saved, and asks for a reload.

It is a refusal, not synchronization: no merging, no automatic reload, no new stored format, no revision field, no new storage. **Only the
experimental interface has it. The public site's artifact runs the same code as before** (section 8).

**Accepted, merged as `ad63f44a` and closed as an implementation on 2 January 2027 (section 13).** The interface that has it is not public. **Two things are mandatory before it is: F-1, and tabs still showing the old interface (section 14).**

## 1. What a designer sees

| In a tab that is out of date | Before | Now |
|---|---|---|
| Editing a composition, or making, discarding or approving one | The other tab's work put back, without a word | "This project’s compositions changed in another tab or window after this page loaded. Reload the page to see what is saved. This change was not saved." Nothing is written |
| Changing a journey | The same | The same words, for journeys. The selection stays where it was |
| Keeping a screen | "Kept “…”", and the other tab's screen gone | The same words, for screens. Never "Kept" |
| Anything in a project another tab removed | "Kept", or a record of a project that no longer exists | "This project was removed in another tab or window after this page loaded…" |
| Two tabs changing the list of projects | One tab's project could go missing | Each waits its turn, and both survive |
| A list that could not be written | Nothing, or "That project could not be found." | "“…” was not created: this browser’s storage is full…", and the same for a rename, a copy, a removal and an opening |

What was typed stays on screen, and its field's label says "· not saved".

## 2. How it compares

- **Stored text with stored text.** The page keeps the text it last read, and after each successful write the text it wrote. It compares that with
  what is stored. It never compares with what it *holds*: after a failed write of its own it holds more than is stored, and no other tab did that.
- **Immediately before the write, with nothing awaited in between.** A project's own records take no lock.
- **The Back button needs nothing of its own.** A page the browser had kept still has the text *it* read, and that is no longer what is stored.

| Writer | What is compared | Where |
|---|---|---|
| Create, edit, discard or approve a draft; a draft from a block; a new composition; a converted screen | Both authoring records, drafts and approved versions; and that the project is still listed | `authoring.ts` (`changedSince`), `new-composition.ts`, `conversion.ts` |
| Approving | The drafts. The approved versions are read as stored now and another tab's are kept, as before; they are looked at once more just before the write | `authoring.ts`, `approveVersion` |
| Journeys, screens | The record, and that the project is still listed | `app/page-writes.ts`, called by `app/state.tsx` |

Both authoring records count, and not the drafts alone, because a packaged draft of the Sample can be approved without its drafts record
changing. An edit in the other tab would then be stored beside the approved version and count for nothing.

**Callers that ignored the answer now use it:** `acceptBuildTurn`, `edits.ts`, the inspector's step and journey fields, the stage's screen picker.
Two more were found. Keeping a draft into a *new last step* went on to say "Kept" when the step could not be added; now it stops. Removing a screen
said only "it could not be saved"; now it says why.

## 3. One tab is never refused

An edit is validated before it is stored (25 to 42 ms), and another action can begin meanwhile. Each would then start from a library that the
page's own edit had already moved on from, and be told that *another tab* did it. So a page's changes to one project's compositions now run one
after another, each from what the one before it stored: edits, drafts, approvals, discards, the loading of the workspace, and a screen converted in
Build (`afterOwn`, `page-writes.ts`). Before this, such an overlap lost the earlier change without a word.

**That covers every change of a project. It did not cover Save a copy, which compares too**, and CI found it: a page that had just made a project was told that
another tab had changed it. The same could happen just after an existing project was opened. Both are corrected: section 11.

## 4. The list of projects

Create, rename, open, duplicate and remove each take the list's existing lock, `REGISTRY_LOCK`, and read the list afresh inside it
(`app/project-list.ts`). An entry this build does not recognize is written back as it was.

- **Opening never waits for the lock.** It writes the time of opening when the lock is free, and tries again a little later if it is not. A project this page
  has just made is opened without being written again: its entry already says when (section 11). A restore
  opens its project while it *holds* the lock, and then writes in that same hold (`whileHolding`). So no page can wait for itself.
- **A rename compares names.** If another tab renamed the project since, this page's rename is refused.
- **Content before the list.** A copy's content is stored first, so a listed project never lacks it, and a copy that does not fit leaves nothing.
- **No Web Locks, or a browser that refuses them:** projects are made and opened as before, without a turn. Nothing then keeps two tabs apart, so
  the page looks again for a second after each change and says so if it was lost.
- **A lock that is never given:** after ten seconds the page says that nothing was made, and nothing is made later.
- The lock moved from the restore's folder to `app/web-locks.ts`, which the restore's `locks.ts` gives on. An existing test fixes which
  modules may reach that folder.

## 5. Two tabs at the same moment

**The assignment asked whether the existing Web Locks can make the comparison and the write one step. By themselves, no.**

A lock makes tabs take turns. It does not make a tab *see* what the last holder wrote. `localStorage` reaches another tab's process a little
later, and the lock can arrive first. Three tabs, each in its own process, each adding one to a counter while holding the lock
([locks/](stale-writes-evidence/locks/)):

| | Record | Chromium | Headless shell, which CI's page tests use |
|---|---|---|---|
| **The lock alone** | 200 characters | **148 of 2,100 lost (7%)** | 0 of 2,100 |
| | 20,000 | **487 of 2,100 lost (23%)** | 0 |
| | 200,000 | **1,398 of 2,100 lost (67%)** | 0 |
| The lock, kept a while after writing | 2,000 and 20,000 | On a busy machine, 2 ms: 63 of 6,067 lost; 5 ms: 1 of 3,015. Otherwise none. **15 ms or more: 0 of 3,741** | not asked |
| The lock, and the write announced through a second one | 200 to 200,000 | 0 of 6,300 | 0 of 6,300 |

A first round gave the same picture (6%, 22% and 67%; [first-round.txt](stale-writes-evidence/locks/first-round.txt)). Its figures are the ones the owner was given.

- **Same browser version (159.0.8154.112), opposite answers.** The review of A7 measured 0 lost of 20,500 and called it an observation of one build.
  It was the headless shell. In Chromium it does not hold, so the page tests of the list and of the same moment ask for Chromium itself, and no other evidence of ours
  about locks in the headless shell should be read as evidence about people's browsers.
- **How late a write arrives in another tab:** half of them within about 1 ms; at most 21 ms up to 100,000 characters, and at most 36 ms at
  500,000, on a busy machine.

**What was built.**

1. **The list** keeps its lock for 125 ms after each write, while the page goes on at once. That is six times the longest delay measured at a
   list's size. **It is a margin, not a guarantee**: no specification promises what a tab reads then.
2. **A project's own records** take no lock, as the assignment says. Two tabs that save within those milliseconds can both pass the comparison.
   **One change is kept and the other is replaced, and the tab whose change was replaced says so**: "Another tab or window saved this project’s
   journeys at the same moment, so your last change may not be kept. Reload the page to see what is saved." Its next edit is refused.

The tests arrange the moment: one tab is stopped between its decision to write and the write, and the other saves meanwhile. Nothing is won by
chance ("L2", "M1", "M2").

**This protection is not complete, and it does not pretend to be.**

| What remains | How likely |
|---|---|
| Of two such saves, one is not kept. Its tab says so after the event, not before | Two saves within about 35 ms. One person working by hand in two windows is not that fast: leaving a field in one and pressing a button in the other are some 60 to 100 ms apart (an estimate, not measured) |
| A tab closed or left in that same second says nothing | The same, and then closed at once |
| For that second the page can have said "Kept" | The notice then takes its place |

**The smallest correction that would close it** is the third row of the table. Each write is announced by holding a second lock whose *name* says what
was written. The next tab reads the names, which the browser keeps in one place for all tabs, and refuses if its own copy is older. It needs no new
storage and no stored format. It costs a lock on a project's own records; journeys and screens saved a moment after the edit, and no longer with it,
so that an edit made just as the page is left needs care; and a protocol to maintain. It still proves nothing once the writing tab has closed. What a specification does promise is a database
transaction (IndexedDB), which is a change of storage.

> **The owner's decision, 1 January 2027: accepted as built for the public launch.** One change is kept, the other tab says at once that its own may not be
> kept, and a project's own records take no lock. Given on the measurements above, with the announced lock and a later decision as the
> alternatives. **Superseded on 2 January 2027, below.**

### Corrected on 2 January 2027: the moment is as long as the other tab is busy (F-1)

**"Within about 35 ms" is withdrawn.** It is how long a write takes to arrive in a tab that is *idle*. The independent review found that a busy tab takes the write in only when it is free, and that a key or mouse press made meanwhile is handled
first, on what was stored before ([the review](../stale-writes-review/REVIEW.md), section 5; [its measurements](../stale-writes-review/outputs/app/n2.jsonl)). Tab A saves a change; tab B is busy, and a save is asked for in it meanwhile:

| Tab B was busy for | It handled the press after | Tab A's saved change | What is said |
|---|---|---|---|
| 300 or 700 ms | 141 to 653 ms | Replaced, 10 of 10 | **Tab A says at once** that its change may not be kept |
| 1,500 or 3,000 ms | 1,414 to 2,952 ms | Replaced, 10 of 10 | **Nothing, in either tab, with both open.** Tab A's next edit is refused, in words about that edit |

**So the measured range is 141 to 2,952 ms, and the notice is absent when the other tab's write comes more than one second after this tab's own.** A page looks again at what it wrote for one second only (`MOMENT_MS`, `app/page-writes.ts`).
It is also absent, as section 5 said before, in a tab that was closed or left in that second.

- **How likely.** The interface's own longest task measured was 0.38 s, and 1.8 s with the processor slowed six times. The reviewer could not make the silent case happen without holding the tab busy. With idle tabs, 180 unarranged trials lost
  nothing in silence: up to 4 ms apart the replaced tab said so, 80 of 80, and from 8 ms apart the later tab was refused, 100 of 100.
- **It is not the list of projects**, whose lock lost nothing with busy tabs; and it is no regression: before this increment every such change was lost without a word.

> **The owner's decision, 2 January 2027.** The description as about 35 ms is superseded by the figures above. **Silent loss while both tabs remain open is not accepted as a limitation of a public release.** F-1 is mandatory before the
> promotion (section 14).

**No guarantee rests on Web Locks without saying so.** A project's own records never use them. The list does, and where they are missing, refused or
never given, the page either says that nothing was changed or looks again and says what was lost.

## 6. What failed first, and the controls

Against unchanged `main`, with the same tests ([fail-first/](stale-writes-evidence/fail-first/)): **25 of 31 page tests fail, at both A2UI versions, each on what it is about.**
The five controls pass. So does "L2, over and over", where two tabs rename as fast as they can: on `main` that is chance, and it failed there in an earlier run. At the
writers' own level 16 of 20 fail, and the four controls pass.

| The assignment's list | Tests |
|---|---|
| 1, 2: compositions | S1, S2 |
| 3: journeys, the selection | S3 |
| 4: screens, never "Kept" | S4, and S4 into a journey |
| 5: every writer, one by one | S5, S5 a block, and `stale-writes.test.ts` for all seven |
| 6: the Sample | S6, and the packaged draft in `stale-writes.test.ts` |
| 7: a project removed | S7, and all seven writers in `stale-writes.test.ts` |
| 8: the Back button | S8 |
| 9: the list | L1 (five), L2, L3, L4, L5 |
| The same moment; no locks; a lock never given | L2, M1, M2; L6 (two); L7 |
| Controls, which passed before too | C1 to C5, and four in `stale-writes.test.ts`. Restoring a copy and "Finish restoring": the existing `composer-a6-3b-*` tests, unchanged |

**Negative controls** ([negative-controls/](stale-writes-evidence/negative-controls/)): each comparison, and each other guard, taken out one at a time: **22 in the modules and 9 in the
page, 31 caught.** The first runs found two tests that proved less than they said, and both were corrected. Without the comparison of the approved versions nothing failed, because the
test let the drafts record change too. Without the journeys' comparison S7 still passed, because it read the refusal before it, still on screen.

**Everything else, run here on the candidate** ([regression/](stale-writes-evidence/regression/)). Every package's unit tests, 2,722 of them Composer's, and the type checks.
The experimental page specs nearest the change, 556 at 0.9.1 and 148 at 1.0; the local demonstration, 97; both builds against the real local agent, 10. All passed. Every other
experimental page spec passed on earlier builds of this branch. CI runs the whole suite on the candidate.

**One of these new tests failed once on the way**, in the last local pass (L1, create, at 1.0). Its stand-in for the other tab let go of the lock in the same moment as it
wrote, which no tab of this build does, and the page read the list from before: section 5's table, met by accident. The stand-in now keeps the lock as Composer does. After that, 80
of 80, and both files three times over at both versions, 186 of 186.

## 7. Tests changed

**Named in the assignment.** `a6-3a-corrections.test.ts`, "a tab that only missed another tab's new entry…" (both design systems), and
`a6-3a-r1.test.ts`, "a workspace that only missed another tab's new entry…" (both): they pinned the loss; each now expects a refusal, nothing written, and
the other tab's draft still there after a reload. `interaction.test.ts`, "private means masked…": its set-up only.

**Eight more, by the owner's decision of 1 January 2027.** They were not in the assignment's list, so the work stopped and asked. Each had a discard, a
promotion or an edit from an out-of-date tab *succeed*.

| File | Test | What it still guards |
|---|---|---|
| `a6-3a-corrections.test.ts` | S1, S2, S2 an ordinary draft, both directions at once | The gate still holds the block-made draft in this tab; it is not stored again; after a reload the same writer goes through and keeps every entry |
| | Discard of a draft another tab finalized | The version and its block information are kept |
| `a6-3a-promotion-safety.test.ts` | "keeps what another tab promoted…", promote and discard | After a reload, every entry is kept |
| `safeguards-findings.test.ts` | "two tabs approving different definitions as the same version…" | Its own assertion, unchanged: the second approval is refused as "another tab approved a different v2". The second tab now approves the draft as it loaded it, because its edit is refused |

The first five run for both design systems, so they are thirteen results. **No other test was changed, skipped, retried or given more time.** One page test
(`composer-a6-3a-r1.spec.ts`) failed on the way and was right: where the block information is what changed, that is the reason to give. So was the source
audit (`experimental-guard.test.mjs`), which lets application code reach the experimental folder by a guarded `import()` only: the three new modules, which the page needs at once, are in
`app/`. Both times the code was corrected and not the test. The audit does not look at `app/` itself, so `stale-writes.test.ts` checks that these three stay behind the flag.

## 8. The public site's artifact

`main` and this branch, built in one folder ([default-build/](stale-writes-evidence/default-build/)): **all of the application's code is byte for byte the same.**

| 30 files | |
|---|---|
| 24 | Identical, name and content, every application chunk among them |
| 2 | The build's two manifests: the same content, in a folder named for the build |
| 3 | The pages: the same but for the build's id, a key made at each build, and the loader's file name |
| 1 | webpack's loader: the same but for the one-letter names of its own variables |

`check-default-artifact.mjs` passes: 30 files clean of 138 markers.

## 9. Not covered

- **Two saves at the same moment**, which lasts as long as the other tab is busy: section 5, F-1. **Mandatory before the public promotion** (section 14). *(Corrected 2 January 2027: this said "in the same few milliseconds".)*
- **Browsers other than Chromium.** Nothing was run in Safari or Firefox. The real-device check follows. Both keep `localStorage` in their own way, so
  how late a write arrives there is not known.
- **A tab still showing the old public interface when the new one goes live. This is open, and has to be settled for the public promotion.** It compares
  nothing and takes no lock, so it can overwrite what a new tab saved, and drop a project from the list. Within a second of its own write a new tab says so.
  Later it finds out at its next edit, which is refused. Nothing in this increment, its corrections included, changes that. *(2 January 2027: shown by the review with the present public artifact beside this one. The new tab's saved
  journey was replaced, and **neither tab said anything** until the new tab's next edit. An old tab writes journeys, screens and an imported project's vocabulary, not compositions or approved versions, and no deployment can make it
  reload. [The review](../stale-writes-review/REVIEW.md), section 11.)*
- **Repository projects** through the local agent, and **view settings** (selection, panel, last view, appearance, provider), which stay
  last-writer-wins: outside the assignment. In a project another tab removed, choosing what to
  view, running checks, or approving an already final version for the other A2UI version can still leave a small record behind. None of it is shown anywhere.
- **A restore's own wait for the list's lock** still has no limit (O-8 of A7's review). Everything else that takes the lock now lets it go within milliseconds.

## 10. Proposed correction to ONE-TAB.md

*(2 January 2027: made at the closure, with the review's two additions: what of ONE-TAB.md applies before and after a deployment, and F-1. This section is the proposal as it was.)*

This record does not edit it. ONE-TAB.md says, in sections 2 and 4, that approved versions are not lost or affected. **That was not so in the
Sample.** Discarding a packaged draft wrote the page's own copy of the approved versions, and erased one that another tab had approved
(`authoring.ts:214` at `725d84a6`; S6 shows it in the page). Proposed:

1. Section 2, "**Not lost:** approved versions (an approval keeps those another tab made)." becomes: "**Not lost in a project:** approved versions. **In the
   Sample they could be**: discarding a packaged draft in one tab erased a version approved in another."
2. Section 4, "Approved versions are not affected." becomes: "In a project, approved versions are not affected."
3. Once this is merged and the interface that has it is what people use, a line under the title: "Since SW-1 ([../functional/STALE-WRITES.md](../functional/STALE-WRITES.md)) the experimental
   interface refuses such a change, and says so. Sections 2 to 5 describe the time before. One tab for each project is still the simplest way to work; it is
   no longer what keeps the work."
4. Section 6's requirement is met by this record **except for** what sections 5 and 9 here leave, which the owner accepted or has still to check on real devices.

## 11. CI's first run failed, and the three corrections

CI run [53082826924](https://github.com/aestheticfunction/dspack-studio/actions/runs/53082826924) on `9459ea2a`: 2,378 experimental page tests passed, **2 failed**, 5 were skipped, and the four
steps after them did not run. It was not rerun. Both failures were defects of this increment, and neither happens on `main`. Nothing was lost in either. The log, GitHub's answers and the diagnosis:
[ci-53082826924/](stale-writes-evidence/ci-53082826924/). The corrections and everything below: [corrections/](stale-writes-evidence/corrections/).

| | What went wrong | Why | The correction |
|---|---|---|---|
| **1** | Just after a project was made, Save a copy said "This project changed in another tab", in the only tab there was, and handed over nothing until it was pressed again | Making a project wrote its entry. Opening it then wrote the time it was opened, and had to wait until this page's own turn on the list had ended, some 0.35 s later. Save a copy compares that entry | `app/project-list.ts`: a project this page has just made is not written again when it opens. Its entry already holds that time |
| **2** | After a removal by keyboard, the focus could be lost instead of going to **New project** | A removal now waits its turn, so the page closed the dialog after that, and asked for the focus one frame later. On a slow page the dialog was still open then, and kept it | `experimental/shell/projects-home.tsx`: the dialog's closing is drawn at once, as a restore's controls already are (`settleFocus`), and the focus is moved after it |

These two are nine lines added and two removed, in two files. Neither touches a comparison, the list's lock, what the confirmation asks, or a word on the page.

**Both new tests fail on the candidate that CI refused and pass on the corrected one, at both A2UI versions.** "L8" makes a project and presses Save a copy once. "L9" removes a
project by Enter and by Space, the only one and one of three, on a page whose drawing is held back 120 ms; that makes every run like the slow ones, so it does not depend on luck. A unit test
holds the first at the list's own level. The tests CI failed on are unchanged.

**The same interactions repeated, as they were when the defects were found**, four pages at once, with the processor as it is and slowed six times:

| Both A2UI versions together | The candidate CI refused | Corrected |
|---|---|---|
| The new project's entry written again | 8 of 8, after 0.45 to 0.51 s | 0 of 8 |
| Save a copy says another tab changed the project | 16 of 16 | **0 of 16** |
| The focus lost after Remove, by Enter | 1 of 96; slowed, 51 of 96 | **0 of 192** |

**Everything else, run here on the corrected candidate** ([results.txt](stale-writes-evidence/corrections/results.txt)): every package's unit tests, 2,723 of them Composer's; the type checks; **the whole experimental page
suite, 1,464 at 0.9.1 and 926 at 1.0, none failed**, with the 5 skipped that CI skips; and the four steps CI did not reach, the local demonstration (97) and the real local agent (10) among them. The
22 protections in the modules were taken out again one by one: each is still caught, and so is the first correction. The nine in the page were not, as nothing they take out has changed. The
public site's artifact is as section 8 has it: 24 files byte for byte, every application chunk among them, and the rest different only in what each build generates.

### The third: a project that was only opened has not changed

**Found while checking the first.** Opening an *existing* project also writes when it was opened. That takes a few milliseconds, or up to about 0.35 s just after this page made, renamed, duplicated or
removed a project, or longer while another tab holds the list. If Save a copy had read the project in between, it said "This project changed in another tab", and had to be pressed again. Driven by a
script as fast as a page goes, it happened every time; on `main`, never ([not-covered.txt](stale-writes-evidence/corrections/not-covered.txt)). By hand it was unlikely, and nothing was lost, but one tab was
told that another changed something. It needed a third file, so the work stopped and asked; the owner approved it on 1 January 2027.

**The correction**, in `experimental/portability/save-copy.ts`: when a project was last opened is not in the copy, so it is not compared. One line ([save-copy.diff](stale-writes-evidence/corrections/save-copy.diff)). It also ends
the same words when another tab only *opened* the project, which `main` says today.

| Before and after, at both A2UI versions ([opened-only.txt](stale-writes-evidence/corrections/opened-only.txt)) | Before | After |
|---|---|---|
| L10: an existing project opened right after this tab renamed another; the copy is prepared before the time of opening is recorded | The false words, and no copy | The copy, at the first press |
| L10: the project is opened in another tab while Save a copy is ready | The false words, and no copy | The copy, at the first press |
| **L11: a journey, a screen and a composition changed in another tab** while Save a copy is ready | Nothing is handed over, it is said, and the next press has the change | **The same** |

A unit test goes through the rest: the project's name, description, source, time of change and identity, and each of its nine records. A change of any one of them is still a change; the time of opening alone is not, and
the copy is the same byte for byte.

## 12. Integrated with H3 and H4

**The integrated candidate is `953cbe94`** (tree `136a660b`): this branch with `main` at `9b24f67d` merged into it, which has H3 (pull request 210) and H4 (209), and two tests for the notice below. Only this record and its
evidence come after it. `main` was verified first: [its own CI on `9b24f67d`](https://github.com/aestheticfunction/dspack-studio/actions/runs/53218592720) passed.

**The merge was clean.** H4 has no file in common with this increment. H3 has four: `projects-home.tsx`, `journeys/workspace.tsx`, `journeys/workspace-css.ts`, and the page spec
`composer-a7-hosted.spec.ts`, which gained the notice's two tests. *(Corrected 2 January 2027: this said three, and named the tests apart.)* In each of the first three, what this increment changes is line for line what it
was before the merge. Two things had to be done for H3:

- **A notice corrected for H3.** With a local model chosen and the agent not running, the page said "This model runs on your machine through the local agent". Where the agent runs is known, and where the model runs is
  not. H3 carried this forward as a release correction, to be made here because this increment changes that file (DISCLOSURES.md, section 14), and gave the words: "This model **is reached** through the local agent, which
  isn’t running." The rest of the notice is unchanged, the public site keeps its own, and no provider behaves differently. Two tests, for Ollama at another computer's address and for an OpenAI-compatible provider, fail without
  it and pass with it; they also hold that nothing is asked of any other provider ([notice.txt](stale-writes-evidence/corrections/notice.txt)).
- **A clash that a clean merge hid.** In a first trial merge with H3 at `657c911b`, six of H3's unit tests failed: they load `state.tsx` as the redesigned interface does, and it took this increment's modules by `require` as the file loaded,
  which finds no TypeScript in a unit test. H3's tests are right and unchanged. `state.tsx` now takes the modules where it uses them. An ordinary import was tried first and left some of these modules in the public site's artifact,
  so it was not kept.

**What was run on it, here, before the push** ([integrated.txt](stale-writes-evidence/integration/integrated.txt)). Nothing failed:

| | Result |
|---|---|
| **The whole redesigned page suite**, both A2UI versions | **2,445 passed, 5 skipped** (those CI always skips) |
| of these: what H3 says and where it sends, with the notice's two tests | `composer-a7-hosted.spec.ts`, all |
| of these: the list of projects, two tabs, the same moment, one tab, Save a copy | `composer-stale-writes*.spec.ts`, 39 at each version |
| of these: what a confirmation asks, its focus and its keys | `composer-confirm-dialogs`, `composer-confirmations` and `composer-receipts`, all |
| The public site's page suites: smoke, and with the local agent | 294 and 91 passed |
| The local demonstration, and the redesigned builds against the real local agent | 97 and 18 passed; the second has H3's tests of where an Ollama request goes |
| The exhibit's page suite; the deploy tool's rehearsal, which deploys nothing; S3 interoperability | 111 passed and 4 skipped; 4; 4 |
| Unit tests, every package; type checks | Passed; Composer's are 2,789 |
| This increment's protections in the modules, taken out one by one | 23 of 23 caught, each by its own test |
| **The public site's artifact**, `main` at `9b24f67d` against this, in one folder | As in section 8: 24 of 30 files byte for byte, every application chunk among them; the other six differ only in what each build generates ([default-build.txt](stale-writes-evidence/integration/default-build.txt)). 30 files clean of 138 markers |

**What stayed as it was at the push:** the limit of section 5, as the owner had accepted it on 1 January and since superseded; and the requirement of section 9, a tab still showing the old public interface.

## 13. Accepted, merged and closed (2 January 2027)

| | |
|---|---|
| Accepted | The implementation, as a substantial improvement over what was there; the three corrections (section 11); the changes to existing tests (section 7); the notice made for H3 (section 12); the review's findings and evidence ([A6-DECISIONS.md](A6-DECISIONS.md), section 61) |
| The review | `4ac83f12`: **ACCEPT for the implementation; not ready for public release** ([stale-writes-review/](../stale-writes-review/REVIEW.md)), brought in as the reviewer's commit, unmodified |
| Candidate | `dd6ce2c6`; its tree `df088744`, which is also what CI tested and what `main` now has |
| Merge | `ad63f44a`, pull request 211, 2 January 06:50 UTC |
| `main`'s CI | Run [53262434820](https://github.com/aestheticfunction/dspack-studio/actions/runs/53262434820), push, attempt 1: **passed**, all three jobs, `production-hosted-ai-off` among them; finished 2 January 09:37 UTC. Redesigned 2,445 passed and 5 skipped; smoke 294; agent 91; local demonstration 97; real local agent 18; exhibit 111 and 4 skipped; Composer's unit tests 2,789 and 4 skipped |
| Public Composer | Redeployed by Cloudflare's build of `main`: version `2f1ac2b3`, the Worker's code unchanged, the served files the same program (25 of 29 byte for byte, the rest generated ids and local names), nothing of this increment in them, hosted AI off |
| The pilot, Access, the gateways, and every other service, `regular-superhero` among them | **Unchanged:** every Worker's version and settings, the hostnames, gateways and their policies, both Access applications, the ledger's namespace and the credit read the same before the merge, after the deployment and after `main`'s CI, but for public Composer's version. The pilot's hosted AI is off. Nothing ran its Worker or its ledger from 06:49 to 09:37 UTC. What the ledger holds was not read |
| Evidence | [stale-writes-closure-evidence/](stale-writes-closure-evidence/README.md) |

**Every CI run of the change:**

| Run | On | Result |
|---|---|---|
| 53082826924 | `9459ea2a` | Failed on two defects of this increment, since corrected (section 11) |
| 53235381566 | `dd6ce2c6` | Passed, first attempt ([the log, kept by the review](../stale-writes-review/ci/)) |
| 53262434820 | `ad63f44a`, `main` | Passed, first attempt |

**Raised after the merge, by Copilot's review of pull request 211.** Five comments. Each was checked against the code, and each is right. None loses saved work, and none reaches the public site's present interface. **Documented, not corrected:** no code is authorized here. They are best taken with F-1's correction, which touches the same file.

| | What is so | How it was checked |
|---|---|---|
| **The Back button's test, S8, never ran at A2UI 1.0** | In the 1.0 suite its page misses the version's set-up and runs at 0.9.1. **So "at both A2UI versions" in sections 6 and 12 does not hold for S8.** Run at 1.0 in a scratch copy, it passes: the behaviour holds there, and the test's set-up is what is wrong | Run ([after-merge-s8-at-1.0.txt](stale-writes-closure-evidence/after-merge-s8-at-1.0.txt)) |
| A late look can say "at the same moment" of a change made later | The second after a write is ended by a timer. In a tab that was suspended or busy it runs late, and another tab's ordinary later save is then said to have been made at the same moment (`look`, `page-writes.ts`) | Read |
| Storage that stops being readable is taken for another tab's change | A composition's edit is then refused, which is right, in words that name another tab, which is not (`changedSince`, `authoring.ts`). Journeys and screens do not do this | Read |
| Duplicating a project can fail without a word | If the list can be read and the project's content then cannot, nothing is made and nothing says so (`duplicate`, `project-list.ts`) | Read |
| A finished wait keeps what it returned | For each project opened in a tab, its last loaded compositions stay in memory until the tab is closed (`afterOwn`, `page-writes.ts`) | Read |

**What the merge does not do.** The redesigned interface is on `main` and not public. The pilot still serves `f64d0099`, a build from before this increment.

## 14. F-1: a bounded correction to follow, before the public promotion

**Not implemented and not authorized here.** It is a correction of its own. It does not reopen this increment, and it is not a redesign of storage.

| | |
|---|---|
| **The two risks it is for** | **F-1:** a saved change replaced by a tab that was busy, in silence after one second, with both tabs open (section 5). **Old tabs:** a tab still showing the old public interface replaces newer work, in silence until the new tab's next edit (section 9) |
| **The correction, accepted in principle** | The review's ([section 11](../stale-writes-review/REVIEW.md)). **For as long as a page is open, and not only for a second after its own write, it says at once when another tab's write to the open project's journeys, screens or compositions arrives:** that the project changed in another tab, to reload, and that a Composer tab left open from before should be reloaded too |
| **To take with it, if the owner agrees** | Copilot's five points (section 13): two of them are about the same look, or about words that wrongly name another tab |
| **Its bounds** | No new storage or stored format, no lock on a project's own records, no merging, no automatic reload, no separate storage for the new interface, and the public site's present artifact unchanged. The page already listens for these writes for one second |
| **What it cannot do** | Stop an old tab, or give back what was replaced. It ends the silence, not the overwrite |
| **In this order** | 1. The owner authorizes it. 2. It is built. 3. It is independently verified: both silent cases are said, and one tab is still never told that another changed something. 4. **The owner decides explicitly on the overwrite that remains.** 5. Only then the promotion |
