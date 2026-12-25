# Production Journey Deletion Safety (PJS-1): independent acceptance review

Pull request #202 of `aestheticfunction/dspack-studio`, draft, at its exact head
`82f94527aee3e33c93b717945f9f7325594f479e` (branch `claude/friendly-ptolemy-grxcvv`), against `main` at
`2cbb1718e8a2eaead6282da9544ed6231d932cda`. Reviewed on 25 December 2026, from 11:13 UTC, inside a two-hour timebox.

Read for this review: `functional/JOURNEY-DELETION-SAFETY.md` ("the record") and its evidence;
`functional/CONFIRMATION-SAFETY.md`, sections 4 to 6 and 11; `functional/A6-DECISIONS.md`, section 36 (the
authorization); the diff of `preview-view.tsx`, of the two specs and of the smoke config; the exact-head CI run. Those
paths are the pull request's. This review is published on its own branch from `main`, where they do not exist yet.

**[run]** marks what I executed; **[read]** what I read in the repository, on GitHub or from Cloudflare. Outputs are
under `outputs/`, the scripts that produced them under `probes/`. What I did not establish is in
[LIMITATIONS.md](LIMITATIONS.md).

Words used below. "delete" is the control in Preview's row of journeys; "Keep it" and "Delete it" are the two buttons of
the question it opens; "asking" is the first activation of "delete". "The candidate" is `82f9452`; "main" is `2cbb171`.
The three builds are the **default** build (the one production serves), the **experimental** build and the
**local-only** build. **PJS-1 concerns the legacy Preview view all three share. Nothing here speaks for Pilot A's
candidate interface, its capabilities or its maturity**, and every picture in `outputs/` carries its build variant and
commit in a caption.

## 1. Verdict

**ACCEPT.**

The defect is real at main and gone at the candidate, on all three builds:

- At main, one activation of "delete" removed the journey in **230 of 230** cases that reached it (mouse, tap, Enter,
  Space; three builds), and closed its editor with what was typed in it.
- At the candidate, no journey was removed by anything but a deliberate "Delete it" in any sequence of this review:
  **0 of 827** sequences pressed again and again at the place of "delete", **0 of 298** with "Keep it" aimed at and
  pressed on, **0 of 224** on a page pinched larger by a real pinch, and none by keyboard repetition.
- A deliberate deletion removed exactly the journey named, **144 of 144**, changed one stored record, and left what is
  stored byte-identical to what main stores for the same deletion, **144 of 144**. Further presses at the place of
  "Delete it" reached no control: 0 of 648 presses.
- No question acted on a journey other than the one it named, with an editor open, a rename saved under it, another
  journey or a surface chosen, or a save refused.

I found **no material defect within PJS-1** and no substantive failure of the authorized criteria. Six findings go to
the owner for disposition (section 4). None requires a revision before acceptance. The two the owner should read first:

- **O-1.** On a pinched page, one Tab from "Keep it" always gives "Delete it" the focus, but does not always bring it
  wholly into view when part of it already shows. This departs from one row of CONFIRMATION-SAFETY.md, section 5. It
  fails toward not deleting, and the words that say where "Delete it" is were there in every case.
- **O-2.** The record's one uncaught negative control is reachable in a browser project, contrary to what the record
  says, and the line it removes is needed. The application is right; the record's sentence is not, and a test is
  missing.

## 2. Identities, verified

| What | Stated | Found |
|---|---|---|
| Pull request | #202, draft | **[read]** open, draft, not merged; head `82f94527…479e`, base `2cbb1718…2cda`; 16 commits ([identity/scope.txt](outputs/identity/scope.txt)) |
| Candidate | `82f94527aee3e33c93b717945f9f7325594f479e` | **[run]** fetched by that id; merge base with main is `2cbb1718…`; `main` on GitHub is still `2cbb1718…` |
| Scope of the change | `preview-view.tsx` only | **[run]** outside `docs/`: `preview-view.tsx` (+178, −7), `e2e/composer-journey-deletion.spec.ts` (new), `e2e/composer-agent.spec.ts` (+56, −0), `playwright.composer-smoke.config.ts` (one spec name added). Nothing under `.github/` or `packages/`. `projects-view.tsx`, `state.tsx`, `flows.ts`, `af-ui.css`, the project deletion spec and `ci.yml` are the same blobs as at main |
| Exact-head CI | run 51730966631, attempt 1, passed | **[read]** run 51730966631, `run_attempt` 1, `head_sha` `82f94527…`, event `pull_request`, conclusion **success**. Jobs `test` and `protocol-p0` succeeded; `production-hosted-ai-off` is skipped on pull requests ([ci/](outputs/ci/)) |
| Production | deployment `579347bf`, version `caa33ea7` | **[read]** twice, GET only: deployment `579347bf-…` is the newest, version `caa33ea7-…` at 100%. The head's upload (`25f59538`, alias of the branch) is a preview version and is not deployed. The chunk that holds Preview, fetched from the production host, is **byte-identical to my build of main** and holds none of the candidate's markers ([production/](outputs/production/)) |
| Checksum manifests | 75, 74 in full | **[run]** from a clean extract of the candidate: 75 manifests, 74 verify in full; the other is the inherited `a6-2-evidence/main-ci-failure`, 27 of 28. The PJS-1 evidence: 133 of 133, no file unlisted ([identity/manifests.txt](outputs/identity/manifests.txt)) |

## 3. What was checked, by the eight priorities

All on artifacts I built myself from the two commits, served on loopback, with disposable journeys of a disposable
project in a fresh browser profile. The journeys, sizes, states and scripts are my own, not the candidate's.

### 3.1 The defect at main, reproduced **[run]**

| Build at `2cbb171` | One activation that reached "delete" | Journey deleted |
|---|---|---|
| Default, 390 × 844, 1440 × 900, 320 × 568 | 110 | **110** |
| Experimental, 390 × 844, 1440 × 900 | 80 | **80** |
| Local-only, 1440 × 900 | 40 | **40** |

One stored record changed each time, the project's journeys. The focus fell to the page's body, 230 of 230. With the
journey's editor open and something typed, the editor was closed and the text lost, 110 of 110. Ten further presses
(320 × 568, the editor open) did not reach "delete", which stood outside the window; the probe does not scroll.
[baseline/summary.txt](outputs/baseline/summary.txt). The candidate's own spec, run against my build of main: **60 of 60
fail** ([candidate-spec/summary.txt](outputs/candidate-spec/summary.txt)).

### 3.2 Accidental deletion at the candidate **[run]**

"Asked" counts the sequences whose first press reached the button; the rest fell outside it. "Wrong" is anything stored
changed, or a press that reached a control other than "delete" and "Keep it".

| Probe | Build | Tried | Asked | Wrong |
|---|---|---|---|---|
| Pressed again at the place of "delete": 2, 3, 6, 10 presses; 0 to 1,000 ms apart; held 0, 40, 80 ms; mouse, tap, 16 px contact; the middle, 2 px inside each edge, 6, 12 and 15 px outside each edge; "delete" where it stands, near the top, near the foot; plain, another journey's editor open, its own editor open, fourteen journeys | Default, 7 sizes | 1,122 | 561 | **0** |
| The same, reduced motion | Default, 2 sizes | 153 | 70 | **0** |
| The same | Experimental, 2 sizes | 204 | 98 | **0** |
| The same | Local-only, 2 sizes | 204 | 98 | **0** |
| "Keep it" aimed at after one press, and pressed on | Default, 5 sizes | 586 | 298 | **0** |
| A real two-finger pinch to about 1.5, 2 and 3; "delete" at the left, middle, right, upper and lower in what is seen; taps 20 to 350 ms apart, and all sent at once | Default 158, experimental 34, local-only 32 | 224 | 224 | **0** |

The pinch counts are of pages that stood pinched when pressed, at 1.5 to 3.4. In 57 further cases the pinch had not
held and the page stood at its own size; nothing went wrong in them either, and they are left out of every pinch
figure here. A gap of 0 sends every press before any has been answered, which is tighter than waiting for the browser
to take each. "Keep it" stood within 0.5 px of the box first pressed in every measured case; "Delete it" was never nearer than
52.1 px to the side of it (280 px wide), 92.1 px in the sweeps. Asking never moved what is seen sideways: 0 of 181
measured on a pinched page. Enter twice, Space twice, the two mixed, Enter six times, and Enter held down for a
second: nothing deleted, on each build. [repeat/summary.txt](outputs/repeat/summary.txt), [keep/summary.txt](outputs/keep/summary.txt),
[pinch/](outputs/pinch/), [states/summary.txt](outputs/states/summary.txt).

### 3.3 Deliberate deletion **[run]**

| | Default | Experimental | Local-only |
|---|---|---|---|
| Deletions made on purpose (mouse, tap, Enter, Space; another journey's editor open or not) | 72 | 36 | 36 |
| Exactly that journey gone; one stored record changed; the surfaces listed the same; the other editor kept what was typed | **72** | **36** | **36** |
| Stored journeys byte-identical to what main stores for the same deletion | **72 of 72** | **36 of 36** | **36 of 36** |
| Asking alone changed anything stored | 0 | 0 | 0 |
| Nine more presses at the place of "Delete it": presses that reached a control or changed anything | 0 of 324 | 0 of 162 | 0 of 162 |
| The focus afterwards | on the words, 72 | 36 | 36 |

By keyboard the deletion was made as a person would: one Tab from "Keep it" reached "Delete it", 72 of 72.
[deliberate/summary.txt](outputs/deliberate/summary.txt). "Surfaces preserved" is shown here by every stored record
but the journeys being byte-identical and by the same surfaces being listed; a journey made by hand over a kept screen
is the candidate's J11, which passes on my build and in CI.

### 3.4 Cancelling, focus, names, words, reachability **[run]**

135 questions asked and cancelled (75 default at 280, 390, 720, 721 and 1440 px wide; 30 experimental; 30 local-only),
by "Keep it" with mouse and tap, by Escape, and by Enter and Space on "Keep it": **0 with anything not as required**
([cancel/summary.txt](outputs/cancel/summary.txt)). In each:

- nothing stored changed, by asking or by cancelling; the open editor kept what was typed; the step shown was the same;
- the focus went to "Keep it" on asking and back to "delete" on cancelling; Tab from "Keep it" reached "Delete it";
- the button did not move under the pointer on cancel (0.5 px at most), and the page was where it was;
- in the accessibility tree the question is a `group` named *Delete “…”?* and described by its consequence; "delete" is
  named *delete* and the journey's name; "Keep it" is described by the question's name and words; the hidden "delete"
  is not exposed while the question is open;
- the warning about unsaved edits was there exactly when there were some, and went when the text was typed back
  ([states/](outputs/states/));
- both buttons are 44 px high at 720 px wide and less, 32 px at 721 and more; the question adds no sideways overflow.

Outside what is seen, on a pinched page: "Delete it" was outside in 165 of the measured cases, the words said where in
**165 of 165**, and never wrongly. The page drawn the way the words say brought it into view and one tap deleted that
journey, **37 of 37**. One Tab from "Keep it" gave it the focus in every case (82 of 82), and Enter
then deleted exactly that journey whether or not all of it showed, 39 of 39. It was not always brought wholly into
view: **O-1**.

### 3.5 Editor, rename, switching, refused saves **[run]**

Eleven scenarios on each build (twice on the default, at two sizes): **44 of 44 hold**
([states/summary.txt](outputs/states/summary.txt)).

| While a question is open | Found |
|---|---|
| Its editor open, something typed | Warned; "Keep it" leaves the editor and the text; "Delete it" closes the editor and deletes that journey only |
| Renamed and saved in its editor | The question names it as it is now; "Delete it" deletes that journey, and the words afterwards give the new name |
| Another journey chosen, by mouse or key | The question goes. No button for the first journey remains in the document. A new question names the second and deletes it alone |
| A surface chosen | "… is kept." in the question's place; presses where "Delete it" was reach nothing. **Its editor's save then shows the journey again and the question does not come back** |
| Another journey's editor saved | The question goes; nothing deleted; the rename is stored |
| "+ new flow" | The question goes; nothing deleted |
| Escape with the focus on "Delete it" | Cancels, focus back on "delete". Escape in the editor's field deletes nothing |
| One journey deleted, then another asked about | The second question names the second and deletes it alone |

In a repository project, against the real local agent ([refused/](outputs/refused/)): the candidate's test for PJS-AC9
passes here. My own five tests pass too: a save refused with status 500, with 409, and by a lost connection each
leaves the journey in the file and the list and says so where the question was and in the notice; "Delete it" pressed
five times sent one request and reached no other control; a question asked about another journey afterwards named that
one, and no refused question acted later; with a slow save, a second journey chosen and asked about during the first's
deletion was still there, still only asked about, when the first had gone. One inherited behaviour was seen: **O-4**.

### 3.6 The placement revision and deliberate scrolling **[run]**

The correction as first made (`8289b1a1`) is reproduced: I built `preview-view.tsx` as it was there and aimed at "Keep
it" after one press. **22 of 88** sequences reached another control, **"export catalog" in 12** and another journey's
button in 10 ([controls/at-8289b1a-summary.txt](outputs/controls/at-8289b1a-summary.txt)). The same probe at the
candidate: **0 of 298**. So the probe sees the defect, and the revision removed it.

The revision keeps the pressed button where it stands on the screen. It does not work against a scroll the person
makes ([scroll/candidate-default.txt](outputs/scroll/candidate-default.txt)): in **16 of 16** cases (four sizes;
"delete" near the foot, question above, and near the top, question below; scrolled down first and up first)

- the wheel, the arrow keys with the focus on "Keep it", and a finger drawn over a touch screen each moved the page,
  and it stayed where it was put 500 ms later; nothing moved it sideways;
- both ends of the page were reached with the question open, and the question stayed open;
- "Keep it", pressed where it then stood, cancelled; the button stayed under the pointer (0.5 px at most); five more
  presses there reached only "delete" and "Keep it"; nothing stored changed.

Where the question stood above its button, the cancel moved the page by the height the question had taken (174 to
206 px), as section 10 of the record says it would: the page moves, the button does not.

### 3.7 Failing first, the negative controls, the untested line

| | Found |
|---|---|
| Failing first | **[run]** the final spec against my build of main: 60 of 60 fail. Against my build of the candidate: 60 of 60 pass |
| Controls rebuilt here, the candidate's diffs unedited, and its spec run in full against each | **[run]** `d1-keep-elsewhere`: 20 of 60 fail (J2, J3, J5, J6). `d5-always-below`: 17 of 60 fail (J3, J5, J6, J8). `d6-page-not-held`: 2 of 60 fail (J8). `d7-comes-back`: **60 of 60 pass**, not caught, as the record says |
| The other 18 controls | **[read]** their diffs and results in the candidate's evidence; not rebuilt |
| The untested line | **[run]** It is needed, and it is reachable: **O-2** |

The record's 22 controls, 21 caught, is consistent with what I rebuilt. The record ran each control against 24 to 39
of the tests and I ran all 60, so my counts of failing tests are higher than its table's; the groups that fail are
exactly the ones it names.

### 3.8 Artifacts, manifests, CI, earlier corrections, thresholds, production

| | Found |
|---|---|
| Artifacts | **[run]** candidate and main, both built in one directory: default 30 files, **25 byte-identical**; experimental and local-only 58, **51 byte-identical**. In each, the chunk that holds Preview differs in **one module**, the one that holds Preview. The rest are per-build values: the build identifier in three HTML and text files, the loader's minified letters, and in the experimental and local-only builds a build timestamp in two chunks. Nothing unexplained. `check-default-artifact` passes on my build ([artifacts/](outputs/artifacts/)) |
| Exact-head CI as regression evidence | **[read]** the job's log: smoke suite **294 passed** (234 at main: the 60 new tests), agent suite **91** (90 at main: the one new test), experimental suite **1,587 passed**, 5 skipped, the whole of it, which the record ran only in part; web 109; local-only 69; the two builds against the real agent 10; unit tests 4,602 passed ([ci/totals.txt](outputs/ci/totals.txt)) |
| Earlier corrections | **[read]** their files are unchanged blobs (section 2), and the project deletion spec ran in the smoke suite in CI. I did not run their probes again |
| Performance thresholds, workflows | **[read]** no file that holds one is changed; `ci.yml` is the same blob |
| Production | **[read]** unchanged (section 2). It still deletes a journey on one press |

## 4. Findings for the owner's disposition

None is a required revision. Each is classed as asked: within PJS-1 but not material; inherited; a test improvement; a
correction to the record; or cosmetic.

**O-1. On a pinched page, Tab does not always bring "Delete it" wholly into view. Within PJS-1; not material.**
One Tab from "Keep it" on a pinched page: in the default build "Delete it" was not
wholly shown after the Tab in 4 of 28 cases, and in a second run that measured how much showed, in **5 of 39**, with
14% to 94% of the button showing; in the experimental build 0 of 7; in the local-only build 1 of 8. All but one are
at 844 × 390, pinched to between 1.5 and 1.7; the other at 1024 × 768, about 1.9. An earlier run of the second
measurement, whose files I replaced when I took its pictures again, had 7 such cases, one of them with 3% showing
(LIMITATIONS.md, section 3). In every case the focus was on
"Delete it", and where Enter was then pressed it deleted exactly that journey, 39 of 39 **[run]**
([pinch/summary.txt](outputs/pinch/summary.txt), pictures in `pinch/shots-tab/`).
CONFIRMATION-SAFETY.md, section 5, says of the keyboard: "Moving to it by key brings it into view", and PJS-AC4 takes
that section in. The candidate's J5 tests one case, 390 × 844 pinched to 3, where the button is
wholly outside and does come into view. I do not hold this material:
nothing is deleted by it; the focus is on the right button and Enter acts at once; the words say where the button is
in every such case; a pan shows it; and it is this browser's own handling of a focused element that already partly
shows, where the design deliberately leaves scrolling to the browser. It needs a keyboard and a pinched page together.
*Recommended:* record it as a retained limitation beside PJS-RL-6 and carry it to A8, where other browsers will differ
anyway.

**O-2. The uncaught control is reachable, and the line is needed. A correction to the record, and a test improvement.**
Section 13 of the record says that in a browser project no way was found to choose the journey again except through
the row, so that the line "guards only against the project's journeys being changed from outside". There is a way:
with the journey's editor open, ask, choose a surface, then press the editor's "save flow". The save shows the journey
again. At the candidate the question does not come back, on all three builds. With the candidate's own control
`d7-comes-back` applied, **the question comes back unasked** after the save, and my scenario fails on exactly that
check while the candidate's 60 tests pass ([controls/d7-comes-back-states.txt](outputs/controls/d7-comes-back-states.txt))
**[run]**. So PJS-AC11 stands as the record states it, "met but for one line", but the reason given for leaving the
line untested is wrong. *Recommended:* correct section 13 by addition, and add one test for this path; both can ride
with the next increment that touches this spec.

**O-3. After a second pointer press on "Delete it", the focus leaves the words. Within PJS-1; cosmetic.** After one
press (24 of 24), and after Enter or Space pressed again (36 of 36), the focus is on the words that say what was done.
After a second mouse press or tap at the same place, which then lands on the blank kept under the words, it moves to the
page's main region: 36 of 36. It is never on the body, so PJS-AC7's last sentence holds as written; J8 does not assert
where the focus is after repetition ([after-focus/](outputs/after-focus/)) **[run]**. *Recommended:* none needed.

**O-4. Two deletions confirmed while the first save is still on its way: the first is undone. Inherited; outside
PJS-1.** In a repository project with a save held for 900 ms, I confirmed the deletion of a first journey and then of
a third before the first save returned. The file ended with the first journey back and the third gone. `deleteFlow`
writes the list it saw when pressed, and that line is main's, unchanged **[read]**; at main the same takes two single
presses. The journey nobody asked about was untouched, so nothing is lost that was not confirmed
([refused/review-refused.txt](outputs/refused/review-refused.txt)) **[run]**. JD-1 keeps storage out of PJS-1.
*Recommended:* note it for whichever increment next touches how journeys are saved.

**O-5. With a journey's editor open on a narrow screen the page already overflows sideways. Inherited.** Up to 428 px
at 280 px wide, before any question is asked; the question adds 0 **[run]**. The editor is not in scope.

**O-6. Section 2 of the record: "four further presses at the same place reached nothing here". A small correction to
the record.** At main the four further presses reached a surface's button or another journey's button in 12
of 110 sequences here. Neither removes anything, and it
is main's behaviour, which the candidate ends **[run]**.

## 5. Recommended owner decisions

1. **Accept PJS-1 at `82f9452`.** Merge and deployment remain the owner's to authorize; neither is done or implied
   here.
2. Decide whether O-1 is recorded as a retained limitation carried to A8 (recommended), or corrected in a later
   increment.
3. Decide when O-2's test and the correction to section 13 are made: with the next increment that touches the spec
   (recommended), or before merge.
4. O-3, O-5 and O-6 need no decision. O-4 is for the backlog of whatever next changes how journeys are saved.
5. Section 9 of the record proposes where two further controls (the outline's and an unkept draft's Discard) are
   placed in the inventory. That is the owner's to decide and outside PJS-1; I did not review it.

## 6. What stays deferred

Real devices, other browsers and screen readers stay under **A8**: everything here is one Chromium with emulated
sizes, touch, pinch and keys. CSA-1 to CSA-4 were not begun or reviewed. The consolidated assessment was not
reopened. No correction was implemented, nothing was pushed to the pull request's branch, nothing was posted on the
pull request, and nothing was merged, deployed or activated. Production was read by GET requests only.

**The review stops here, at the product owner's acceptance checkpoint.**
