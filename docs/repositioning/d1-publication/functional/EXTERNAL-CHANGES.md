# F-1: a page says when another tab changes the project it has open

2 January 2027. A bounded correction, authorized by the owner before the public promotion. Base: `main` at `ad63f44a`. It follows from [SW-1](STALE-WRITES.md), its independent review (`4ac83f12`, finding F-1 and section 11) and its
closure records (`f6b86508`, which are not on `main`). Evidence: [external-changes-evidence/](external-changes-evidence/README.md). For the reviewer: [REVIEW-ASSIGNMENT.md](external-changes-evidence/REVIEW-ASSIGNMENT.md).

> **It detects. It does not prevent.** A tab that was busy, and a tab still showing the interface from before SW-1, can still replace work that another tab saved. What is new is that the page says so, by itself, for as long as it is open.

Only the redesigned interface has it. The public site's present code is byte for byte `main`'s (section 8). Nothing is merged, deployed or activated.

## 1. What was wrong

SW-1 refuses a write from a page that is out of date. But a page learned of another tab's write in two ways only: at its own next edit, or in the one second after its own last write. So a saved change could be replaced, **with both tabs open and neither saying anything**:

- by a tab that was busy for more than a second when the save was asked for in it (F-1);
- by a tab still showing the old interface, which compares nothing, at any time.

## 2. What a designer sees

One notice under the application bar. It stays across every place of the application, until it is no longer so.

| What is known | What it says | Can be put away |
|---|---|---|
| **Changed.** Another tab changed the project. Nothing of this page's work is known to be missing | "Another tab or window changed “Pilot”: its journeys and compositions." | No: this page is out of date until it is reloaded |
| **Not kept.** This page's own saved change is not in what is stored | "Another tab or window saved over your work in “Pilot”. Not kept: the journey “Welcome”, as you saved it here." | Only once the page has read the project again |
| **Replaced here.** This page's save came over a change that another tab had just saved | "This page saved over a change that another tab or window had just made to “Pilot”. Not kept: the journey “Welcome”, as that tab saved it." | Yes |
| **Removed**, or renamed, in another tab | "“Pilot” was removed in another tab or window. What this page shows of it is no longer saved." | No |

**"What to do"** is part of it, open on a large window and folded on a small one. Copying comes before reloading, because a page that still shows the lost version may be the only place that does. It asks for the other Composer tabs to be closed or reloaded,
and says why: "One that was opened before Composer was updated saves over newer work without checking, and this page can’t stop it."

**It does nothing for the designer.** No reload, no write, no merge. What is typed or drafted stays. It takes no focus. SW-1's refusals are as they were.

## 3. How it knows

- **By comparing what is stored with what this page last read or wrote**, as SW-1 does. So the page's own writes are never taken for another tab's.
- **The browser's `storage` event only says when to look.** It can come late, in a busy tab, or never, in a tab that was suspended or kept for the Back button. So the page looks again whenever it is returned to: at `focus`, `visibilitychange`, `pageshow` and `resume`.
- **Changed, or not kept, is decided item by item and field by field.** For each journey, screen and composition it changed, the page remembers which fields it changed and what they had been.

| What is stored of it now | What is said |
|---|---|
| As this page left it | Nothing is missing |
| A field this page changed is again what it was before, or the item this page added is gone | **Not kept**, by name |
| The same field is different from both | Neither. "It also changed …, which you changed here. After you reload, check that your change is there." |

- **The tab that replaced the change says so too.** When the other tab's write reaches it after its own, it knows what it wrote over. That matters when the first tab is closed or suspended: this is the one in front of the designer.

`app/external-changes.ts` holds all of it and writes nothing. SW-1's one-second look stays for the list of projects only. No new storage, stored format, lock, timer that runs on, or service.

## 4. What remains possible

**An overwrite is still possible in each of these. None is prevented.**

| | What happens | What is said |
|---|---|---|
| **A tab still showing the old interface saves** | It stores every journey, or every kept screen, as *it* holds them. Whatever another tab saved of them since is replaced. **It can do so again and again, until it is closed or reloaded.** No deployment can make it reload | Said in the redesigned tab, if one is open with the project. The old tab says nothing |
| **The same, with no redesigned tab open on the project** | The same | **Nobody says anything.** A tab opened later reads what is stored, and can't know that it was once otherwise |
| **A tab that was busy saves** | One of two changes is replaced | Said in both tabs |
| **The tab whose work was replaced is closed or reloaded before it says so** | Its version is gone from the screen too | Said in the tab that replaced it, if that was a redesigned one and is open |

An old tab does not write compositions or approved versions. It can write an imported project's design system, which is watched too.

**What was replaced is not recovered by Composer.** If a page still shows it, it can be copied from there. Nothing else has it, unless a copy was saved.

**Once the promotion is made**, the risk is a person with a tab opened before it, who never reloads that tab and edits the same project in a new one. This makes that loss visible where it can be. The owner's explicit decision on it is still to be made.

## 5. When it can't say anything

**No notice is promised at once.**

- **While a browser has suspended a tab, nothing of the page runs.** It is said when the tab runs again.
- **A busy tab says it when it is free.** The delays measured are in section 9.
- **A page the browser kept for its Back button** says it when it returns. A page that the browser did not keep loads anew, and is not out of date.
- **A tab the browser discarded** loads anew, and has lost what it knew of its own changes. Nothing is said of them.
- **If storage can't be read**, nothing is concluded.

## 6. What is not said

Nothing is said of: this page's own edits, approvals, renames and removals; when a project was last opened; another project; what a page shows (selection, panels, the last view); or a change that the other tab took back. E5 holds the page to this, with
the page made to look about sixty times a second while every kind of edit is made in it.

Not watched: block information and the other records beside compositions, which no writer stores from a page's copy; view settings; repository projects through the local agent.

## 7. Copilot's findings on pull request 211

**Taken, because they make a page blame another tab wrongly.** Both were confirmed on `main` first.

| Finding | Now |
|---|---|
| A late look says "at the same moment" of a change made later | A project's own records no longer use that look. For the list of projects, a look that comes late names no moment |
| Storage that can't be read is taken for another tab's change | Still refused, as nothing can be compared, in words that name no other tab. **Journeys and screens did this too**, when storage could not be read as the project was opened. The closure record says that they do not: that is wrong |

**Left, and only recorded:** duplicating a project can fail without a word; a finished wait keeps what it returned in memory; SW-1's own Back button test, S8, runs at A2UI 0.9.1 in both suites. (The Back button test here, E4, runs at both.)

## 8. What stays as it was

- **The public site's present artifact.** `main` and this, built in one folder: 24 of 30 files byte for byte, every application chunk among them; the rest differ only in what each build generates. 30 files clean of 138 markers, and no word of this is in it ([default-build.txt](external-changes-evidence/default-build.txt)).
- **H3's words and where they stand, and its routing.** No file of H3's is changed, and its page tests pass. **H4:** nothing of `worker/pilot/` or its tools is changed.
- **Confirmations,** what they ask, their focus and their keys: unchanged, and their tests pass.
- **SW-1's refusals, its comparison, and the list's lock.**

## 9. Verification

**Failing first, on unchanged `main`** ([fail-first/](external-changes-evidence/fail-first/)). 24 of the 26 page tests fail, at both A2UI versions, each on the notice that is not there; in E1 the overwrite itself happened first. The two that pass are the controls that nothing false is said. Here, all 26 pass at both versions.

**How reliable it is** ([reliability/](external-changes-evidence/reliability/)). In Chromium 159 itself, with nothing of the application stopped or replaced. Each pair of saves changes two different journeys:

| | Changes replaced | This build: said by the tab that lost it | By the tab that replaced it | `main`: said by anyone |
|---|---|---|---|---|
| Both tabs idle, 0 to 30 ms apart, 120 trials | 81 | **81**, within 41 ms where it was timed | **81** | 41 of 41, of 60 trials: for one second only, and without naming the work |
| The second tab busy for 0.3 s | 20 | **20**, within 26 ms of the write | **20**, within 343 ms | 10 of 10 |
| **Busy for 1.5 s or 3 s (F-1)** | 40 | **40**, within 25 ms | **40**, within 348 ms | **0 of 20** |
| **An old tab, more than two seconds later** | 20 | **20**, within 28 ms | – | **0 of 10** |

No change was called lost that was not. From 8 ms apart the second tab was refused, as before, and nothing was replaced, but for one trial of 20.

**Negative controls** ([controls/](external-changes-evidence/controls/)): 39 guards in the modules and 10 connections to the page, taken out one at a time. **All 49 are caught, and the first rounds were not clean.** Two guards proved redundant and were removed. One exposed a fault: a page that looked between another tab's change and its being taken back could say that it had saved over it. That conclusion now waits a third of a second. Two page tests could not fail as first written, and were corrected: the focus test looked where the page does not scroll, and in the Back button's test Chromium had told the page what it missed.

**Everything else, here** ([results.txt](external-changes-evidence/results.txt)): every package's unit tests, 2,827 of them Composer's; the type checks; the local demonstration, 97; the real local agent, 18. The whole redesigned page suite, **2,497 passed, none failed and the usual 5 skipped**, ran on the build before the fault above was corrected. After it, these page tests and SW-1's ran again, 65 at each version. With the processor overloaded, 100 more passed at each, and none failed. CI runs all of it on the candidate.

## 10. Existing tests changed

Only tests that SW-1 added, and only because the persistent notice takes the place of the one-second message:

- `composer-stale-writes-list.spec.ts`, M1 (journeys; compositions) and M2: they expected "at the same moment…". They now expect the notice, **naming the work**, and that the other tab says what it replaced. Everything else in them stands.
- `stale-writes.test.ts`: two tests of the one-second look pass its words in, as its arguments changed; the check that these modules stay behind the flag now covers four; and its stand-in for the browser's events no longer calls a listener that reads them.

Nothing was removed, skipped, retried or given more time.

## 11. Not covered

- **Browsers other than Chromium.** When Safari and Firefox send a `storage` event, and what they do to a hidden tab, was not run. The page also looks when it is returned to, which does not depend on it. The real-device check follows.
- **A screen reader.** The live regions, roles and axe were checked. What is spoken was not heard.
- **A discarded tab's own changes** (section 5), and an overwrite made while no redesigned tab has the project open (section 4).
- **When the notice appears it moves the page down,** by about 110 to 170 px where it stands open, as the existing notices do.
- **Each save is compared item by item.** With 200 kept screens (0.7 MB) that took about 20 ms a save here.

## 12. For the closure, if this is accepted

Not edited here, because their newest versions are the closure's (`f6b86508`):

1. `STALE-WRITES.md`, section 14: F-1 is built, and is to be independently verified. **The owner's explicit decision on the overwrite that remains (section 4 here) comes after that, and before the promotion.** Section 13: journeys and screens did take unreadable storage for another tab's change, if it could not be read as the project was opened.
2. `ONE-TAB.md`, section 7: the row "Composer will always tell you" stays **untrue**. An overwrite with no redesigned tab open, and a tab the browser discarded, are still not said.
3. `A6-DECISIONS.md` and `ROADMAP.md` 7.80: step 1 of the public launch.
