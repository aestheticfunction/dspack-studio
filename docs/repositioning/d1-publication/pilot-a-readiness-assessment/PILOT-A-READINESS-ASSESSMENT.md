# Pilot A reliability and catalog readiness assessment

An assessment only, authorized by the product owner on acceptance of the CSA-3 closure, made on 27 and 28 December 2026 inside a four-hour
timebox. **Nothing in the product, the committed tests, the CI workflows, the shared packages or the deployment was changed.** Two corrections
are proposed as patches that exist only in a scratch worktree and as `.diff` files here. No pull request was opened and no CI run was started.
Every disposition below is a proposal: the decisions are the owner's.

## 1. The readiness decision

**A finite set of targeted pre-Pilot corrections is required.**

| | Correction | Why before Pilot A | Standing |
|---|---|---|---|
| C-1 | **RR-N1.** The example editor's State field and its "It is refused by the rule" field keep the choice a person makes | A confirmed defect on the authoring path, in both design systems and both A2UI versions. The check's own words send a person to a field that does not work, and the approval is then not offered | **Must fix.** Proposed and shown working in a scratch build |
| C-2 | **SW-1.** A write from a tab whose stored compositions were changed by another tab is refused, in words, with reload guidance | Confirmed silent loss of saved work with two tabs on one project. Journey 6 is "save and restore their work" | **Recommended; the owner's decision**, because it replaces an accepted limitation and changes four pinned controls. The alternative is a documented limitation and a one-tab instruction in the Pilot protocol |
| C-3 | **PA-3.** The shadcn/ui text field says the same thing wherever it is described: it can be typed into here, and what is typed is not sent | The insert list, the inspector and the canvas disagree today. A wording change | **Recommended, small.** Otherwise a documented limitation checked at A8 |

One thing outside the product is recommended before A8's own runs, and needs its own authorization because it changes a CI workflow: **I-1**, CI
keeps what a failing page test wrote (section 6, item 1).

No finding lacks the evidence a decision needs. Six intermittent observations stay **unresolved**: none was reproduced here, none shows a
defect a participant would meet, and each is given to A8 verification with what to look for (section 10). No C1 to C6 catalog item is needed
before Pilot A (section 7).

Estimated implementation and verification: C-1 half a day; C-2 one and a half to two days; C-3 one to two hours; I-1 one to two hours and one
deliberately failing run.

## 2. The checkpoint, and what was tested

| | |
|---|---|
| Main baseline | `e6f30935deb5c6f1ae29f87bdfb0a55168fcc1dd` (the full SHA of `e6f30935`), tree `e1b4a940cc846e0c5ed9679e6e5cb4c2598096e7`. Read here from `origin/main` |
| Main CI | Run 52168374643, attempt 1: completed, success, a push to `main` at `e6f30935…`. Read from GitHub, read-only |
| CSA-3 closure branch | `claude/peaceful-heisenberg-31bnnv` at `0e343c52ae90f58d92c0c9c5f776070d550148c8`. It differs from `main` only under `docs/` (`git diff --stat e6f30935 0e343c52 -- . ':!docs'` is empty) |
| Production | Deployment `24bcf385`, version `1a5a2e0c`, as the closure records them (`functional/ROADMAP.md` 7.69). **Not read again from production by this assessment** |
| This record's branch | `claude/zen-hypatia-oop8l9`, on top of the closure branch. Documents only |

**Builds tested, and their labels.** The experimental artifact is the Pilot A product and the only artifact the page probes ran against. Every
row of evidence carries its build's label.

| Label in the evidence | What it is |
|---|---|
| `experimental, unmodified, at 0e343c52 (code tree of main e6f30935)` | `pnpm --filter composer build:experimental` at the closure commit, served as files. The product as it is |
| `experimental, 0e343c52 plus rr-n1-proposed.diff (scratch, not committed)` | The same, with [proposed/rr-n1-proposed.diff](evidence/proposed/rr-n1-proposed.diff), built in a scratch worktree |
| `experimental, 0e343c52 plus rr-n1-proposed.diff and sw-1-proposed.diff (scratch, not committed)` | The same, with [proposed/sw-1-proposed.diff](evidence/proposed/sw-1-proposed.diff) as well |

The default (production) artifact and the local-only artifact were not built or tested. Production was not visited.

**Timebox.** Started 2026-12-27T23:59:15Z. Probing ended at about 00:50Z on the 28th by this machine's clock; the record was written after
that. The four hours were not reached, and nothing was cut short for time. What was nonetheless not verified is in section 10.

**How to read the evidence.** `[run]` was observed here in a browser or a test run, against a labelled build. `[read]` is from the code or the
records, not run. `[records]` is what an earlier document says, not re-observed. A probe that "passed" proves nothing by passing: the probes
record what the page did, and the claims below are read from those rows.

## 3. Pilot A, as the anchor

Pilot A asks whether a designer or a design-system team can: (1) explore screens and journeys in their own project; (2) convert a screen into a
reusable composition; (3) author data, examples, states and actions; (4) run checks and approve a valid composition on their device; (5)
understand what an agent would use and why; (6) save and restore their work. It does not need live agent execution, external publication, a
deployed authority, general DSPack interchange, repository import or complete catalog coverage.

A finding is called blocking only where it stops or silently spoils one of those six journeys for a person using the product as intended.

## 4. The backlog, reconciled before anything new was run

Two read-only reconciliations were made first, one of the reliability records and one of the catalog and typed-input records, each with file and
line citations. They are kept whole in [evidence/records/](evidence/records/). What they changed about the backlog:

- **RO-4 has a second, unlabelled occurrence.** `functional/CONFIRMATION-FOUNDATION.md:276` records the same test failing once under overload
  and is not linked to RO-4.
- **The block-bench timeout (item 6) recurred locally at least twice** under load, in evidence that is not linked to item 6.
- **Items 2, RO-1 and IS-RL-15 share one symptom**: an approval or a card for A2UI 1.0 that is not there when a test first reads the page.
  That they share a cause is an inference, not a finding.
- **RO-2 has five recorded occurrences**, two of them in CI, always in the A2UI 0.9.1 project and always the "says so" half of the test.
- **CF-N3's record says three trials of four; its raw output shows the untrue wording in two.**
- **"Typed-input assessment"** is recorded as owed before Pilot A readiness (`functional/ROADMAP.md:730`). "Catalog assessment" has no recorded
  scope. No C1 to C6 item is recorded as a Pilot A prerequisite.
- **Some catalog records are stale** against the code (for example the count of natively drawn shadcn/ui components).

## 5. Priority one: authoring and data integrity

### 5.1 RR-N1: the State and rule fields do not keep a choice

**What happens** `[run]`. In an example's editor, choosing a state, changing it or clearing it leaves the field showing what it showed before,
and nothing is stored. The same holds for the rule under "It is refused by the rule". There is no refusal and no message. The fields beside
them that go through the same queue (the example's name, the expectation itself) are kept.

| Where | A2UI | State: select, change, clear | State by arrow key | Rule by mouse (last, middle) | Rule by arrow keys |
|---|---|---|---|---|---|
| The Sample (Astryx) | 0.9.1 and 1.0 | not kept | not kept | not kept | not kept |
| A new Astryx project | 0.9.1 and 1.0 | not kept | not kept | not kept | not kept |
| A new shadcn/ui project | 0.9.1 and 1.0 | not kept | not kept | not kept | not kept |

Eighteen rows on the unmodified build; all eighteen kept on the build with the proposed correction. [outputs/n1-summary.txt](evidence/outputs/n1-summary.txt).

**Why** `[read]`, confirmed by the run. An edit is queued (`library.tsx`, `applyEdit`), so the function that makes it runs a moment after the
event. The two handlers read the field's value inside that function (`editors.tsx:429` and `:443`). By then the page has drawn the field again
with its old value, as a controlled field is, and the old value is what is read. The states' own editor already avoids this, with a comment
that says so (`state-editor.tsx:155-164`: "The value is read when the choice is made, never after the edit has run").

**Related controls.** These two handlers are the only writers of an example's `state` and `refusedBy`. Every other handler in the experimental
workspace that reads a field's value does so at the event, with one exception that is not defective: a design-system page's text area reads its
value late on leaving it, but it is not a controlled field, so its value is still there (`experimental/design-system/component-page.tsx:355`).

**Through checks and approval** `[run]`.

- *The rule.* When "It is refused by a rule" is chosen, the rule is set for the person: the one refusing the example now, or else the first in
  the list. If the data is made refused after that, the stored rule is the wrong one, and the check says so: "It is refused by “review offers
  alternatives”, not by “destructive requires alertdialog”. Choose that rule, or change its data." Choosing that rule does nothing. The draft
  stays "Draft · 1 example fails" and the approval is not offered. The only way through is to press "It is shown" and then "It is refused by a
  rule" again, which sets the rule afresh. Nothing on the page suggests it.
- *The state.* An example cannot be held to a named state: the conditions go on choosing. In a new project, a second state added without a
  condition is placed first and is always shown; the page warns of that and offers its own remedy (move it, or give it a condition), which
  works and does not need the State field.
- The committed tests do not see the defect. The test of an expected refusal makes the data refused first, where the rule set for the person is
  already right. The states' test chooses a state in this field and never reads it back (`e2e/composer-states.spec.ts:82`).

**Does it block a credible Pilot A workflow?** Yes, journeys 3 and 4. Authoring an example that a rule should refuse is ordinary work, and the
order "say what I expect, then make the data" is as natural as the other. A person who follows the check's words reaches a field that ignores
them, with the approval withheld. Nothing is corrupted and no rule is weakened: the draft simply cannot be made to pass in the way the page
says.

**The smallest correction.** Read the field's value at the event, in those two handlers: one file, ten lines added and two removed
([proposed/rr-n1-proposed.diff](evidence/proposed/rr-n1-proposed.diff)). It changes no rule, no check and nothing stored: an example that names
a state its data does not reach is still refused by the check, as before. With it `[run]`: the choice, its change and its clearing are shown and
stored in all six contexts; the Sample's draft passes once the rule the check names is chosen, and the approval is offered; a shadcn/ui project's
example held to its starting state is drawn there, passes, and can be approved.

### 5.2 Concurrent saves and stale writes (RA-4, O-4, and the accepted multi-tab limit)

**How a save works** `[read]`. A project's drafts are one stored record, and every writer stores every draft *that page holds*
(`authoring.ts`, `conversion.ts`, `new-composition.ts`). A page does not take in another tab's saved drafts after it loads. Journeys and
screens are written the same way, from what the page holds. Two things are read before they are written, and so do not lose entries: the list
of projects, and the approved versions (an approval keeps the versions another tab approved, and refuses a different definition under one
number; `authoring.ts`, at the approval). The existing stale check (`staleDrafts`) compares block information only.

**What was run** `[run]`, on disposable projects, at both A2UI versions, with realistic turns between two tabs.
[outputs/cs-summary.txt](evidence/outputs/cs-summary.txt).

| Probe | Interleaving | Unmodified build | Standing |
|---|---|---|---|
| CS5 | One tab, two compositions, edits to each | Nothing lost | Control |
| CS1 | Two tabs on one project, **each editing a different composition** | Tab B's edit put tab A's saved edit back as it was. Tab A's next edit restored its own and put tab B's back. Neither tab said anything; tab B still showed its text. After a reload tab B's work was gone | **Confirmed silent data loss** |
| CS2 | Two tabs on **one draft**; tab A approves; tab B edits late | Tab B's edit replaced tab A's rename in storage. Tab A approved what it showed, and that is what was approved. Tab B's late edit was accepted without a word and stored a draft v1 beside the approved v1. After a reload tab B showed the approved version, its late edits silently superseded | **Confirmed silent data loss** in the tab that was out of date. The approval is sound |
| CS3 | Two tabs, a different journey renamed in each | The second rename put the first journey's name back. The first tab still showed its name | **Confirmed silent data loss**, of a journey's name |
| CS4 | One tab, five actions in about 160 ms, with the edit's hashing slowed by 400 ms | Every typed value and the added example were stored, in order. Unslowed, an edit reaches storage in 25 to 42 ms. One press of "It is shown" made while the edit before it was pending did nothing | **Theoretical** at ordinary speed. Not a loss |

**Against the records.**

- This is the **accepted limitation** "last-writer-wins multi-tab limits" (`functional/A6-DECISIONS.md:111`), and RA-4 is one case of it. The
  new evidence is its reach: RA-4 was recorded as two tabs on one draft, and CS1 shows that two tabs on one *project* are enough, editing
  different compositions. A committed control pins the present behaviour: "a tab that only missed another tab's new entry edits as before"
  (`a6-3a-corrections.test.ts:350`), which asserts that the stale tab's edit succeeds and does not ask what became of the other tab's draft.
- **O-4** `[read]`. Its window, a save still on its way when a journey is deleted, exists only for repository projects saved through the
  local agent, where a save is asynchronous. A browser project's save is synchronous. Pilot A does not use repository projects, so O-4 is not
  on its path. Not run here.
- **Not a test-fixture failure.** Each probe drove two real tabs of one browser context through the page, and read storage and the screen.

**Which Pilot A workflows can lose work.** One tab: none found. Two tabs or windows on one project, both used for editing: every edit in one
puts back whatever the other saved since the first loaded, for compositions and for journeys, without a word (journeys 3 and 6). A second tab
that is only looked at loses nothing, and shows what it loaded until it is reloaded.

**The proposed correction, SW-1.** Extend the one function every drafts writer already calls before it writes (`staleDrafts`): if the stored
drafts are no longer the ones this page read or last wrote, refuse the write, in words, with reload guidance, and write nothing. It follows the
L-4 precedent, "truthful stale-state refusal with reload guidance, not a synchronization mechanism"
([proposed/sw-1-proposed.diff](evidence/proposed/sw-1-proposed.diff): one file, sixteen lines added and one removed).

With it `[run]`: in CS1 and CS2 the out-of-date tab is refused, "Not applied: This project’s compositions changed in another tab or window
after this page loaded. Reload the page to see what is saved. This change was not saved"; the other tab's saved work stays; the late edit
after an approval stores no draft; the one-tab control, the fast single-tab edits and all eighteen RR-N1 rows are as before.

**What the scratch patch does not settle, and the implementation must** `[run]` and `[read]`.

1. **It changes four pinned controls** and one test that reuses an older page state: 989 of 994 workspace unit tests pass with it, and the five
   that fail are those ([outputs/sw1-unit-summary.txt](evidence/outputs/sw1-unit-summary.txt)). The four assert today's accepted behaviour.
   Changing them is a decision about an accepted limitation, which is why SW-1 is the owner's to authorize and not a defect fix.
2. Two writers do not call the function (discarding a draft, and making a draft from a block). They need the same check.
3. A page whose own last write failed (storage full: "kept for this session only") would then be told that another tab changed the project.
   The implementation should compare against what the page last read or successfully wrote, not against what it holds. Not exercised here.
4. It covers compositions. Journeys and screens are written by code the default production build shares (`apps/composer/app/state.tsx`),
   which the frozen scope should not touch before the Pilot. CS3 stays as it is.
5. After a refusal the tab stays out of date until it is reloaded, and what was typed in it is not kept. That is the intended, truthful result.

**If SW-1 is not authorized:** record the limit in the Pilot's own words (one tab or window for each project while editing; reload a second tab
before using it), put it in the participant protocol, and have A8 confirm the wording is where a participant will see it.

## 6. Priority two: reliability

Nothing was relaxed to get a pass: no assertion, timeout, retry, safety guarantee or threshold was changed, here or in any proposal. Where a
proposal would touch what a test expects, it says so and is left to the owner.

| Item | What was done here | Classification |
|---|---|---|
| **1. CI failure artifacts** (and "missing Playwright failure-report artifacts") | `[read]` No Playwright configuration sets a reporter that writes `playwright-report/`, and none sets screenshots, video or an output directory; `ci.yml:100-106` and both deploy workflows upload that path, which is never made. `[run]` Failing probe runs here wrote `test-results/<test>/error-context.md` and no report directory. [reliability/item1-ci-artifacts.txt](evidence/outputs/reliability/item1-ci-artifacts.txt) | **Confirmed infrastructure defect**, cause established |
| **2. Intermittent Sample Agents presentation at A2UI 1.0** | Not reproduced. RL1 `[run]`: an approval made through the page was read back after each of 40 reloads at each version, 80 of 80, on a path with no saved browser state restored. The Agents page branch of that probe did not run (the gallery was not showing), so it says nothing about the Agents card itself | **Unresolved observation** |
| **3. Inherited disclosure-test race** | `[read]` The shared helper `showOlderPages` (`e2e/workspace.ts:97-105`) reads whether the disclosure is open and then clicks, without waiting between. Not demonstrated by a run | **Test defect, by reading**; mechanism not demonstrated |
| **4. Stage-height failure** | Not run. One CI occurrence, none since, no page evidence kept | **Unresolved observation** |
| **5. Two A6.1 F-1 coverage gaps (T-1, T-2)** | Not run. Unit gaps on correct code, with the review's probes ready to port | **Optional test hardening** |
| **6. Block-bench dry-run timeout** | `[run]` The test that ran out of time in CI took 751 to 785 ms alone and 1,604 to 2,276 ms with eight busy loops on four cores; six of six passed. It is the only test in its file with no time budget of its own, so it has the default five seconds. [reliability/item6-block-bench-timing.txt](evidence/outputs/reliability/item6-block-bench-timing.txt) | **Unresolved** for the CI run (not reproduced). Sensitive to load, by measurement |
| **RO-1. Inspector failure** | Not reproduced; see item 2 (same symptom; RL1 bounds the page's own path, not the fixture's) | **Unresolved observation** |
| **RO-2. Keyboard-focus failure** | The bounded investigation, below | **Unresolved observation**, narrowed |
| **RO-3. Withdrawal-test ordering** | Not run. `[records]` Explained by reading: each withdrawal hashes before it is queued, so the order the test expects is usual and not guaranteed; the property (both kept) held 900 of 900 in the review's probe, the order 888 of 900 | **Confirmed test defect** (an expectation the code does not promise) |
| **RO-4. V6a R3** | Not run. Two local occurrences, the second under overload and unlabelled until now | **Unresolved observation** |
| **IS-RL-15. Fixture and storage timing** | Not reproduced; see item 2 | **Unresolved observation** |
| **Mutation-script false positive** | `[read]` The evidence script prints "caught: yes" when the runner fails to start. No recorded result was affected | **Confirmed defect in evidence tooling**, not in the product or the suite |
| **CF-N3. Restore-failure message** | Not run. `[records]` With the processor slowed twenty times, a second restoration confirmed while the first runs can say "it changed in another tab", which is untrue; the approval is restored once and rightly. None without the slowdown | **Confirmed application defect**, only under extreme slowdown |
| **Q2 outline failure** | Not run. One CI run (52037814039), both versions, no page evidence kept | **Unresolved observation** |
| **CSA-3 page test: removal identity at the press, with the edit applied late** | `[run]` The review's own G1a (four timings) and G1b, unmodified, at both versions: ten of ten pass on the unmodified build | **Optional test hardening**: the protection is in the product, the test is not in the suite |
| **CSA-3 page test: a receipt expires when another project is opened** | `[run]` The review's own G2: "another project" passes at both versions, and the outline's receipt passes for both destinations. "The Sample" fails as before, which is RA-2, accepted. [csa3/g1-g2-summary.txt](evidence/outputs/csa3/g1-g2-summary.txt) | **Optional test hardening**: port the "another project" variant only |

**RO-2, the bounded investigation** `[run]`. The review's instrumented probe was run unmodified (it is byte-identical to
`l-2-corrections-review/probes/zz-review-v6d.spec.ts`): 40 runs alone and 60 with eight busy loops on four cores and four workers. All 100
passed. The busy words appeared in every run, by a mutation observer and by the per-frame sampler; they stood for 6.9 to 22.6 ms alone and
6.0 to 35.9 ms under load. One or two frames fell inside the busy time in every run, and the busy time ended 4.4 to 6.8 ms after the last
frame alone and 1.2 to 16.6 ms under load: the margin a per-frame reader has shrinks under load, and nothing in the page or the test
guarantees it ([ro2/frame-phase.txt](evidence/outputs/ro2/frame-phase.txt)). `[read]` No path in the page starts a request from a press
without first showing the busy state. **It was not reproduced, so its cause is not established**; a hundred passes do not establish one either.
What a short busy state is worth to a person is a separate question, and A8's.

## 7. Priority three: catalog and typed-input readiness

**What a participant can author today.**

| | Astryx | shadcn/ui |
|---|---|---|
| Text typed by a person and received by the agent | **Yes.** A text field is declared as typed input when it is added: a name, a kind (text, date, whole number), required or not, shortest and longest `[run]` | **No.** The accepted limitation I1 (A3-I). A text field is drawn by shadcn/ui and can be typed into on the canvas, and nothing typed is declared or sent `[run]` |
| True or false, a choice, longer text | No such control `[read]` | Checkbox, Switch, Select and Long text field are drawn by shadcn/ui and each says in the insert list that its value is not sent `[run]` |
| Data an agent supplies | Text, number, true or false, and a list, in both systems `[read]` | |
| A blank composition's purposes | Destructive action, Scheduling, Structured editing, Data collection. "Record collection — needs a table" and "Transactional review — needs a list" are listed and cannot be chosen `[run]` | Nine purposes. "Destructive action — needs an alert dialog" and "Record collection — needs a table" are listed and cannot be chosen `[run]` |
| Converting the packaged screens `[read]`, not run here | Five of six pass; one needs authoring | Two of fourteen pass; six need authoring; six are refused (two for a radio group, three by rules, one for shared ids) |
| Drawing `[read]`, not run here | Drawn by Astryx | Nineteen components drawn by shadcn/ui, eight as wireframes, four not drawn |

**The journey, end to end** `[run]`, CT1, at both A2UI versions, in a new project of each design system: a blank composition, a text field
added, checks pass, the approval offered and made on this device, the Agents page says "Could use now · 1", and "Try it as an agent would"
shows what an agent finds. For Astryx it lists "Typed on screen by a person: Email · Text · optional". For shadcn/ui it lists no typed field,
which is accurate. [outputs/ct-unmodified.jsonl](evidence/outputs/ct-unmodified.jsonl).

**Is what cannot be done disclosed accurately?** Mostly `[run]`: purposes that cannot be completed say what they need; elements that cannot go
somewhere say where they go; four of the five shadcn/ui form controls say their value is not sent; the approval says it is on this device, for
one A2UI version, and that nothing is published. **One place is not accurate: PA-3, the shadcn/ui text field.**

- The insert list says "A one-line field, labelled." It is the one form control of the five without "is not sent" (`template-editing.ts:296`).
- The inspector says "Content only: a person can’t type into it or press it" (`element-inspector.tsx:145`), and on the canvas a person can
  type into it: the probe did.
- `[read]`, not seen in a browser: the design system's page describes the component as collecting a value (`experimental/design-system/model.ts:390`).

A participant on shadcn/ui who adds a text field, types in it, and then finds no typed field in what an agent would use has no words on the way
that say why. Nothing wrong is sent.

**Can a representative participant complete meaningful journeys?** On Astryx, yes, including typed input, for cards, dialogs, confirmations,
text, badges and buttons; tables and lists cannot be started blank and say so. On shadcn/ui, yes for compositions an agent fills and a person
reads or acts on with buttons; no for anything a person types or chooses, by the accepted I1. Whether a participant's *own* screens convert is
not knowable before the Pilot: it is what the Pilot measures.

**The smallest set of improvements.** One: C-3, the wording of the shadcn/ui text field. **No C1 to C6 item, no catalog expansion, no runtime
change, no schema change, no renderer work, no emitter release and no repository import is needed or proposed.** The stale catalog counts are a
documentation correction that can ride with A7.

RR-N3 and RA-1 are accepted by the owner as low-priority presentation limitations. RA-2 is accepted and was seen again, as expected, in G2.

## 8. Every finding

Estimates are for implementation with its verification, by one person. "—" means none is proposed.

| Finding | Evidence | Pilot A relevance | Severity (consequence) | Disposition | Proposed correction | Estimate |
|---|---|---|---|---|---|---|
| **RR-N1.** The example editor's State field and rule field do not keep a choice, change or clearing; no message | `[run]` 18 of 18 rows not kept, both systems and the Sample, both versions, mouse and keyboard; 18 of 18 kept with the proposed patch. `[read]` `editors.tsx:429`, `:443` | 3 examples and states; 4 checks and approval | An expected refusal whose rule must be chosen cannot be made to pass as the page says; approval withheld. Nothing corrupted | **Must fix** | C-1: read the value at the event; a page test that reads what is stored | 0.5 day |
| **PA-1** (the accepted multi-tab limit, `A6-DECISIONS.md:111`; wider than RA-4). Two tabs on one project: an edit in one puts back the other's saved edits to *other* compositions, silently | `[run]` CS1, both versions; CS5 control clean. `[read]` every drafts writer stores what the page holds; pinned by `a6-3a-corrections.test.ts:350` | 6 save and restore; 3 | Saved authoring lost without a word, found after a reload. Approved versions untouched | **Must fix, recommended; the owner's decision** (replaces an accepted limitation). Otherwise **documented limitation** and a one-tab instruction, checked at A8 | C-2 (SW-1) | 1.5 to 2 days |
| **RA-4.** Two tabs on one draft: a stale tab overwrites the other's edit; after the other approves, its late edit is accepted silently and stores a draft beside the approved version | `[run]` CS2, both versions. With SW-1: refused in words, no stray draft | 6; 4 | The out-of-date tab's work is silently superseded. What is approved is what the approving tab showed | As PA-1 | C-2 covers it | with C-2 |
| **PA-2.** Two tabs: a journey renamed in one is put back by a rename in the other. Screens are written the same way `[read]` | `[run]` CS3, both versions | 1 journeys | A journey's name or steps lost silently. Lesser than a composition's content | **Documented limitation** (the same one-tab instruction); correction **post-Pilot** (the writer is shared with the default build) | — | — |
| **O-4** (PJS-1). A journey deleted while a save is on its way writes the list it saw | `[read]` only repository projects through the local agent save asynchronously; not run | None: Pilot A does not use repository projects | — | **Post-Pilot**, as accepted | — | — |
| **PA-6.** One tab, edits faster than they are applied | `[run]` CS4: all stored in order; one press during a pending edit did nothing, with hashing slowed 400 ms | 3 | Theoretical at ordinary speed | **Post-Pilot**; no action | — | — |
| **Item 1 / missing failure artifacts.** CI uploads a report directory that nothing writes; what a failing test does write is not uploaded | `[read]` workflows and configurations; `[run]` local failures | None for a participant. It is why items 2, 4, RO-1 and Q2 have no page evidence | Every intermittent CI failure stays unexplained | **Recommended before A8's runs**; a CI change, needing its own authorization. Otherwise **post-Pilot** | I-1: upload `test-results/` on failure. No reporter, trace or screenshot change, so no timing changes | 1 to 2 h, and one deliberately failing run |
| **Item 2, RO-1, IS-RL-15.** An approval or Sample card for A2UI 1.0 absent when a test first reads | Not reproduced. `[run]` RL1: 80 of 80 reloads read the approval back, on the page's own path | 4 and 6, only if it is the page's doing | If real, an approved composition would read "not approved" after a reload. Not seen | **A8 verification**: approve, reload repeatedly at 1.0, on a real device | — | — |
| **Item 3.** Disclosure-test race | `[read]` `e2e/workspace.ts:97-105`; not demonstrated | None | A test fails for its own timing | **Post-Pilot**, optional test hardening | Wait on the disclosure's own state; no retry | 0.5 h |
| **Item 4.** Stage height at 390 px, once in CI | Not run; no evidence kept | 1, at a narrow width, only if real | Unknown | **A8 verification** at narrow widths | — | — |
| **Item 5.** T-1, T-2 unit coverage gaps | `[records]`; probes exist | None | None: correct code | **Post-Pilot**, optional | Port the two probes | 1 to 2 h |
| **Item 6.** Block-bench dry-run timeout | `[run]` 6 of 6 pass; 0.8 s alone, 1.6 to 2.3 s under load; five-second default budget | None: not a Pilot A path | A unit test can fail on a loaded runner | **Post-Pilot**. No timeout change is proposed | — | — |
| **RO-2.** "Ask again" by keyboard: the busy words not seen by the test | Not reproduced, 100 of 100, alone and under load; busy for 6 to 36 ms; `[read]` no path omits it | 5, a keyboard user on the Agents page | If real, no "Checking…" for a moment; the answer still arrives | **A8 verification** (and whether so short a state is perceivable). Optional test hardening **post-Pilot** | Observe the words with a mutation observer in place of per-frame sampling. It asserts the same thing and tells "too brief to sample" from "never appeared". The owner's call, as it touches a test | 1 to 2 h |
| **RO-3.** Withdrawal test expects an order | `[records]` property 900 of 900, order 888 of 900 | None | A unit test can fail though the product is right | **Post-Pilot** | Assert that both are kept with distinct generations, not which is first. The owner's call, as it touches an expectation | 0.5 h |
| **RO-4.** V6a R3, twice locally | Not run | 1, at 320 px, only if real | Unknown | **A8 verification** at 320 px; link the two records | — | — |
| **Mutation script.** "caught: yes" when the runner did not start | `[read]` | None | A past evidence script could overstate; no result was affected | **Post-Pilot** | Report "unknown" on a missing report, as the reviews' scripts do | 0.5 h |
| **CF-N3.** Untrue "changed in another tab" after a correct restoration | `[records]` only with the processor slowed twenty times | 6-adjacent | An untrue message; the restoration is right | **Post-Pilot** | Refuse a second restoration while one runs | 2 to 3 h |
| **Q2.** Outline failure, one CI run | Not run; no evidence kept | 1 and 3 outlines, only if real | Unknown | **A8 verification** of the outline journey | — | — |
| **CSA-3 page test, removal identity** | `[run]` review's G1a, G1b: 10 of 10 | None | None: the protection holds | **Post-Pilot**, optional; could ride with C-1 | Port G1a and G1b without the baseline switch | 1 to 2 h |
| **CSA-3 page test, receipt expiry** | `[run]` review's G2 "another project": passes; "the Sample": RA-2 | None | None | **Post-Pilot**, optional | Port the "another project" variant only | 1 h |
| **I1 (A3-I).** shadcn/ui collects no typed input | `[run]` CT1; `[records]` | 3 and 5 on shadcn/ui | A shadcn/ui participant cannot author what a person types or chooses | **Documented limitation**, accepted | — | — |
| **PA-3.** The shadcn/ui text field is described three ways: no "is not sent" in the insert list; "a person can’t type into it" in the inspector; typing works on the canvas | `[run]` CT1, both versions. `[read]` the design system's page says it collects a value | 3 and 5 on shadcn/ui | Misleading at the moment of choosing. Nothing wrong is sent | **Recommended before the Pilot, small.** Otherwise **documented limitation**, checked at A8 | C-3: one truthful sentence in the insert list and the inspector | 1 to 2 h |
| **Astryx coverage.** No true-or-false, choice or longer-text control; tables and lists cannot be started blank | `[read]`; `[run]` the purposes say so | 3 | Narrower authoring; disclosed | **Documented limitation** | — | — |
| **Conversion outcomes** | `[read]`, not run here | 2 | On shadcn/ui most packaged screens need authoring or are refused | **A8 verification**: walk a conversion in each system and read each refusal's words | — | — |
| **Wireframe and undrawn shadcn/ui components** | `[read]`, not run here | 1, 3 | Whether each says how it is drawn | **A8 verification** | — | — |
| **PA-4.** A check row names the refusing rule "lint" | `[run]` N1c, shadcn/ui | 4 | Cosmetic | **Post-Pilot** | — | — |
| **PA-5.** Stale catalog counts in the records | `[read]` | None | Documentation | With A7's documents | — | — |
| **RR-N3, RA-1, RA-2** | Accepted | — | Presentation | **Documented limitation**, accepted by the owner | — | — |
| **C1 to C6** | `[records]` none is a Pilot A prerequisite | — | — | **Not required** | — | — |

## 9. Acceptance criteria proposed for the corrections

**C-1, RR-N1.**

1. In an example's editor, choosing a state, changing it and clearing it are each shown in the field and stored in the draft; the same for the
   rule, by mouse and by keyboard.
2. This holds in the Sample, in an Astryx project and in a shadcn/ui project, at A2UI 0.9.1 and 1.0.
3. Following the check's words ("Choose that rule") makes that check pass, and the approval is then offered.
4. An example held to a state its data does not reach is still refused by the check: no rule, check, loader or stored shape changes.
5. A committed page test reads the stored value after each choice. It fails at `main` and passes with the correction.
6. The change is confined to the two handlers.

**C-2, SW-1, if authorized.**

1. With two tabs on one project, a write from a tab whose stored compositions changed since it read or last wrote them is refused, with words
   that say another tab or window changed them, that this change was not saved, and to reload. Nothing is written.
2. The other tab's saved work is as it left it, for the same composition and for others.
3. It holds for every writer of the drafts: an edit, a new draft, a new composition, a conversion, a discard, a draft made from a block, an
   approval.
4. One tab is never refused by it, including after its own write failed to store.
5. An approval made in a current tab is unchanged; a stale tab cannot approve and cannot leave a draft beside an approved version.
6. The four controls that pin today's behaviour are changed deliberately, each named in the record with the decision that replaces it. No other
   test is weakened.
7. Page tests drive two real tabs, at both A2UI versions. They fail at `main`.
8. The record says plainly that journeys and screens are not covered.

**C-3, PA-3.**

1. The insert list says of the shadcn/ui text field what it says of the long text field: its text is not sent.
2. The inspector's line for it is true of what the canvas does: it does not say a person cannot type into it.
3. Nothing about what is declared, checked, approved or sent changes.

**I-1, if authorized.** A failing page test in CI leaves an artifact that holds what the test wrote (at least each failed test's error
context), shown once by a run made to fail on purpose and then discarded. No reporter, trace, retry or timeout is changed with it.

## 10. Not verified, and what that is worth

| Not verified | Its actual significance |
|---|---|
| Production's deployment and version, read again | None for this assessment: nothing here depends on production, and the closure verified them |
| Items 4, RO-4, Q2, CF-N3, RO-3, item 3, item 5: not run here | Each rests on its record. None is on a path a participant must take; items 4, RO-4 and Q2 are given to A8 because, if real, they would show at narrow widths or in outlines |
| Item 2, RO-1, IS-RL-15 through the test fixture (saved browser state) | The page's own path was run 80 times and held. The fixture's path was not, so the fixture is neither cleared nor blamed |
| The Agents card after a reload (RL1's second half did not run) | Small: the approval's standing was read back each time; the card was seen right after approval in CT1, not after a reload |
| The design system page's "collects a value" for the shadcn/ui field; wireframe and undrawn components' wording; conversion outcomes | Read from code, not seen in a browser. Given to A8 |
| SW-1 beyond the scratch patch: discard, a draft from a block, a failed own write, the Sample | The patch shows the approach works and what it costs. It is not an implementation |
| The details panel's pointer to "What a person types" on shadcn/ui | The probe's reading there was not informative (the composition's own name matched the search). Read from code only |
| A person's perception of anything | None of this replaces A8 |

## 11. Integrity and isolation

- No file of the product, the committed tests, the CI workflows, the shared packages or the deployment settings was changed. The only changes
  on this branch are under this directory.
- The probes ran from untracked copies in `e2e/`, removed afterwards. The review's probes that were reused were copied back unmodified, run and
  removed.
- The two proposed patches were applied only in a scratch worktree outside the repository's working tree, built there, and never committed.
- No pull request was opened. Pushing this branch starts no CI: the workflow runs on pushes to `main` and on pull requests only.
- Nothing was merged or deployed. Production was not visited. Hosted AI and the authority were not touched.
- First runs made with a probe that was then corrected or extended are kept in [outputs/superseded/](evidence/outputs/superseded/), sixteen
  files, each named for why it was set aside. They are evidence for nothing.
- gstack, pstack and tstack: [skills.md](skills.md).

## 12. Stop

The assessment ends here, at the product owner's decision. A7, A8, CSA-4, connected-execution readiness and Pilot A activation were not begun.
