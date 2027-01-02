# Pilot A: one tab for each project

**A condition of the controlled, supervised Pilot A, and the words that disclose it.** The product owner deferred the correction of concurrent edits (SW-1) on 28 December 2026 and accepted the limitation temporarily, on the conditions in section 1 ([../functional/A6-DECISIONS.md](../functional/A6-DECISIONS.md), section 48), and then the exception in section 3, with a fifth condition (section 49). Pilot A's protocol and onboarding are not written; they belong to A9, which has not begun. **When they are, sections 4 and 5 go into them as they stand** if the pilot then serves a build from before SW-1. **If it serves one with SW-1, section 7 applies.**

> **Which Composer this describes** *(added 2 January 2027)*. Sections 2 to 5 describe Composer **before SW-1**. The pilot serves such a build today (`f64d0099`). SW-1 is on `main` since `ad63f44a`, in the redesigned interface only, and reaches the pilot at its
> next deployment, which is not authorized ([../functional/STALE-WRITES.md](../functional/STALE-WRITES.md)). **Until then sections 4 and 5 hold as they stand. From then on some of their sentences are untrue: section 7.**

## 1. The conditions

1. **One authoring tab for each project.**
2. The limitation is disclosed in the protocol (section 4) and in each participant's onboarding (section 5).
3. **Nobody says or implies that Composer protects a project that is edited in two places at once.** It does not.
4. Coherent protection against stale writes is **assessed before any unsupervised use**. This acceptance does not carry over to it.
5. **After a return to Composer through browser history, Composer is reloaded before authoring resumes.** Mandatory; added with the acceptance of section 3's exception.

## 2. What happens without it

A page of Composer reads a project's drafts when it opens, and at each edit stores every draft **as that page holds it**. It does not take in what another page saved since. So an edit in one puts back what the other had changed. Nothing is said, in either.

| Where | Demonstrated `[run]` | What is lost |
|---|---|---|
| **Compositions**, two tabs, a *different* composition edited in each (CS1) | Tab B's edit put tab A's saved edit back as it was; tab A's next edit did the same to tab B's. Each tab went on showing its own text. After a reload, tab B's work was gone | Saved edits to drafts, silently |
| **Compositions**, two tabs on *one* draft (CS2; RA-4) | Tab B's edit replaced tab A's rename. Tab A approved what it showed. Tab B's later edit was accepted, and stored a draft beside the approved version; after a reload it was superseded | The out-of-date tab's edits, silently. **The approval is sound**: what was approved is what the approving tab showed |
| **Journeys**, two tabs, a different journey renamed in each (CS3) | The second rename put the first journey's name back. The first tab still showed the new one | A journey's name; its steps are written the same way `[read]` |
| **Screens** | Not run. Written the same way as journeys `[read]` | A kept screen, by the same means |

At both A2UI versions, on disposable projects. Records: [../pilot-a-readiness-assessment/PILOT-A-READINESS-ASSESSMENT.md](../pilot-a-readiness-assessment/PILOT-A-READINESS-ASSESSMENT.md), section 5.2.

**Not lost in a project:** approved versions (an approval keeps those another tab made). **In the Sample they could be**: discarding a packaged draft in one tab erased a version approved in another, and that tab said "The approved versions are unchanged." *(Corrected 2 January 2027: this said that approved versions are not lost, without the Sample.)* A second tab that is only looked at changes no draft, and shows what it read when it opened.

**The list of projects can be lost from, too.** *(Corrected 29 December 2026: this section said that it could not.)* Creating, opening, renaming,
duplicating or removing a project writes the whole list, and takes no turn with another tab. So does loading or reloading Composer, which reopens
the last project. When two tabs do it within the same few
milliseconds, a project one of them created or restored can be missing from the list, and one it removed can come back. **The content stays in
the browser.** For a restored project, Composer usually says that the restore did not finish, and "Finish restoring" lists it. For a project
that was *created*, nothing is said and nothing offers it again. Two restores at once no longer do this to each other
([../functional/A7-CORRECTIONS.md](../functional/A7-CORRECTIONS.md), section 2).

## 3. Is one tab enough?

**For Pilot A's workflow, yes, on the evidence. One way round it was found, and the words below close it.**

- One tab, two compositions, edits to each: nothing lost (CS5). Edits made faster than they are stored: all stored, in order (CS4).
- No step of Composer opens a second tab or page. It is one page, with no address of its own for a project `[read]`.
- Reloading, going to another page and coming Back, and entering Composer's address again: each followed by an edit, nothing lost `[run]`.
- **The exception `[run]`.** In one tab: edit in Composer; go to another page; open Composer *again* from there and edit; press the browser's Back until the *first* Composer page returns, and edit there. The browser had kept that first page as it was, so its edit put the later work back. It is the same loss as two tabs, in one. **Reloading that page before editing avoids it** `[run]`.

The exception takes a sequence no step of the Pilot asks for, and a facilitator is present. It was found while checking the condition, in Chromium only; how long a browser keeps such a page differs between browsers and was not measured. Evidence: [../functional/pilot-a-readiness-corrections-evidence/one-tab/](../functional/pilot-a-readiness-corrections-evidence/one-tab/).

**Accepted by the owner, 28 December 2026, as a temporary Pilot A limitation**, on condition 5. (Until then this record left it for the owner to confirm.)

**If Pilot A's form changes so that a project is open twice** (a facilitator editing beside a participant in the same browser, two windows side by side, unsupervised use), this acceptance does not cover it.

## 4. For the protocol

> **One tab for each project.** Composer does not protect a project that is open for editing in two tabs or windows. An edit in one silently puts back what the other saved, in compositions, journeys and screens. In a project, approved versions are not affected. A project can also go missing from the list when two tabs change the list at the same moment.
>
> - Before a session: one Composer tab, and no other window with Composer open. Reload it once.
> - During it: work in that tab. If a second tab or window with Composer appears, close it and reload the first before anything else is changed.
> - If the participant returned to Composer with the browser's Back button, or is unsure which page is current: reload before editing.
> - Before a reload that follows such a mix-up, note what is on screen. What another tab put back is not recoverable from Composer.
> - Use "Save a copy…" at the end of each session.
> - If Composer says that a restore did not finish, choose "Finish restoring". Do not choose "Remove what was copied": it deletes that copy from the browser.
> - If work goes missing, write down which tabs were open and what was done in each. Do not record it as a defect of the step the participant was on.
> - Some messages mention another tab ("changed in another tab or window after this page loaded"). They are about approvals, block information, and saving or restoring a copy. **They do not mean that edits are protected.** Do not tell a participant that Composer will warn them.

## 5. For the participant

> **Please keep Composer open in one tab only.**
> If the same project is open in two tabs or windows, changes you make in one can undo changes you saved in the other, and Composer will not tell you.
> If you come back to Composer with your browser's Back button, reload the page before you change anything.

## 6. Before unsupervised use

**Coherent stale-write protection is a requirement before unsupervised use.** It begins with an assessment, which needs its own authorization. It should cover compositions, journeys and screens together, and section 3's exception as well as two tabs. The scratch patch of the readiness assessment covers compositions only, and is not implemented.

*(2 January 2027.)* **SW-1 is that protection, and covers all of these, except for two things that are mandatory before unsupervised public use:** F-1, a saved change replaced by a tab that was busy, without a word after one second while both tabs are open; and a tab
still showing an interface from before SW-1, which compares nothing. Both: [../functional/STALE-WRITES.md](../functional/STALE-WRITES.md), section 14.

## 7. Once a build with SW-1 is deployed

*Added 2 January 2027, as the independent review recommended ([its section 10](../stale-writes-review/REVIEW.md)).* **The conditions of section 1 stay.** What changes is what may be said.

| | Before SW-1 is deployed there | After |
|---|---|---|
| A change made in a tab that is out of date | Puts back what the other tab saved, silently | **Refused.** Nothing is written, and the page says that another tab changed the project and asks for a reload |
| "Composer will not tell you" (section 5), "silently" (section 4) | True | **Untrue as it stands** |
| "Composer will always tell you" | Untrue | **Still untrue**, until F-1 is corrected and verified. Condition 3 stands |
| "Do not tell a participant that Composer will warn them" (section 4) | As it stands | It may refuse a change and say so. Do not promise that it always will |
| One tab for each project; a reload after the Back button | Required | **Still required** |
| Approved versions in the Sample | Can be erased | No longer |
| What was typed in a tab that is refused | – | Stays on screen and is gone after the reload. Note it down first |
| **A Composer tab opened before the deployment** | – | **It still runs the old build, and writes without the check. Every Composer tab is reloaded after the pilot is redeployed** ([PILOT-A-OPERATIONS.md](../functional/PILOT-A-OPERATIONS.md), section 7) |

**Words for after it, proposed and not decided. The owner decides them before A9 writes the protocol and the onboarding.**

> *For the protocol.* **One tab for each project.** A change made in a tab that is out of date is refused, and Composer asks for a reload. Note what is on screen before reloading. In rare cases a saved change can still be replaced without a message: when one tab was busy while the other saved, or when a tab was opened before Composer was last updated. Reload every Composer tab before a session.

> *For the participant.* **Please keep Composer open in one tab only.** If the same project is open in two tabs or windows, Composer may refuse a change you make in one and ask you to reload; what you had just typed there is then gone. In rare cases a change you saved can still be lost without a message. If you come back to Composer with your browser's Back button, reload the page before you change anything.
