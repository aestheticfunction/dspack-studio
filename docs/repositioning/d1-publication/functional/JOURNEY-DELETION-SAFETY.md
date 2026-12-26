# Production Journey Deletion Safety · PJS-1

**Sections 1 to 9 are the plan, written before any code or test of the increment and left as they were written; sections 10 to 16 say what was done and measured, and section 10 where that departs from the plan. Accepted with a qualification to PJS-AC4, merged as `73948438`, in production and formally closed (section 17), which also corrects this record.** The authorization is [A6-DECISIONS.md](A6-DECISIONS.md), section 36; the standard it follows is [CONFIRMATION-SAFETY.md](CONFIRMATION-SAFETY.md), sections 4 to 6 and 11.

| | |
|---|---|
| Code baseline | `main` at `2cbb1718e8a2eaead6282da9544ed6231d932cda` (#201) |
| Records it starts on | CSA-0, `claude/happy-cori-3s891s` at `b7f4a6ba77a4c644fbb564b765036ebc6814a397`, which holds the closure of Project Deletion Safety (`1f90bba`) |
| Branch | `claude/friendly-ptolemy-grxcvv` |
| Finding | **CS-5**, Class 1: in Preview, "delete" removes a journey on one press. **All three builds, production among them** |
| Scope in the application | `apps/composer/app/views/preview-view.tsx`, and no other file |

## 1. Baseline, verified first

| What | Found |
|---|---|
| `main` and CSA-0's head | As the authorization names them. CSA-0 adds five commits to `main`, **under `docs/` only**; this branch was fast-forwarded to it, the established procedure |
| Checksums, from a clean extract of `b7f4a6b` ([identity/manifests-at-the-start.txt](journey-deletion-safety-evidence/identity/manifests-at-the-start.txt)) | 74 manifests, 73 in full; the other is the inherited `a6-2-evidence/main-ci-failure`, 27 of 28 |
| Production, GET only ([production/before.txt](journey-deletion-safety-evidence/production/before.txt)) | Deployment `579347bf`, version `caa33ea7` at 100%; hosted generation off, `/api/models` scripted only; no authority |
| `main`'s three artifacts, built here | Guards pass ([isolation/builds-main.txt](journey-deletion-safety-evidence/isolation/builds-main.txt)) |

## 2. The defect, reproduced

On loopback, on `main`'s three artifacts, with one disposable project of four journeys in a fresh browser profile ([baseline/](journey-deletion-safety-evidence/baseline/)):

| | Found |
|---|---|
| Pressed **once**, by mouse, tap, Enter or Space | **Deleted, 48 of 48**: 20 of 20 on the default build (5 sizes), 20 of 20 on the experimental one, 8 of 8 on the local-only one (2 sizes) |
| What is stored | One record changes, the project's journeys. Nothing else |
| Its editor, open with something typed and not saved | Closed, and what was typed is lost, with no warning |
| The focus | Falls to the page's body |
| Four further presses at the same place | Reached nothing here, as the assessment says |
| Where it stands | In a wrapping row after every journey's button, 8 px from "edit". Its place along the row depends on the names before it: at the left edge at 280 px wide, in the middle at 1440 |

**What deleting a journey does**, read in the source (`deleteFlow`, `saveFlows`, `flows.ts`) and seen above: the journey's entry goes, with its name, description and steps (each step's title, sentence, order and "advance on" names). A step only refers to its
surface, so **every surface stays**. In a repository project the local agent writes the project's file, and may refuse.

## 3. What governs the design

A repeated press must not confirm at any interval, so a delay cannot be the answer, and the owner excludes one. What is left is placement, and it has two parts here:

- **The place first pressed.** The row wraps, and the page may have to scroll to show a question. A question that opens below can so be drawn under the finger. Only sideways distance does not depend on scrolling: the page is moved up and down.
- **What comes up when the question goes.** Below the row stand the surfaces and, when one is open, **the editor of another journey**, with "save flow", "cancel" and each step's "remove". A question that closes lets them up, by its whole height, under a finger that has just
  pressed "Delete it" or a "Keep it" that stood in the question.

## 4. Decisions

| | Decision |
|---|---|
| **PJS-D1** | **The safe choice takes delete's own place.** Asked, "Keep it" stands exactly where "delete" stood, the same box, and nothing in the row moves. A second press there keeps the journey; a third asks again. This holds for a press on "Keep it" made on purpose and repeated, too |
| **PJS-D2** | **"delete" stands at the end of its row, and "Delete it" at the start of the question's**, in a line of its own under the row. Its far edge is kept at least 36 px before the near edge of the pressed box, at every width and text size. So nothing that moves the page up or down can bring it there |
| **PJS-D3** | **The focus goes to "Keep it"**, so a repeated or held key cancels. "Delete it" is the next Tab stop. Escape cancels the question and nothing around it. A cancel gives the focus back to "delete" |
| **PJS-D4** | No timer, no press ignored, no pointer tracked. "Delete it" acts at once |
| **PJS-D5** | The page is moved only if the question is not in view: up or down only, by the least that shows it, and never so far that "Keep it" leaves. A cancel puts it back, unless the person has moved it since, **sideways included** (the exception left in PDS-AC15 is not repeated here) |
| **PJS-D6** | **After "Delete it" the question goes at once, and its place holds words only**: what was deleted, and that the surfaces stay. Its foot stays where it was on the page, so nothing below comes up. It has no control and brings nothing back: **it is not CSA-3's receipt.** It takes the focus, which today falls to the page, and so is also the announcement. It goes when the person next uses the row of journeys, or leaves the page |
| **PJS-D7** | One question at a time, about one journey, held by its id. If the person chooses a surface instead, the question goes, the journey stays, and its place again holds words, for the reason in PJS-D6 |
| **PJS-D8** | When "Delete it" is outside what is seen (a page pinched larger), the question says where it is, beside "Keep it" (CONFIRMATION-SAFETY.md, section 5) |
| **PJS-D9** | **`deleteFlow` is called as today**, with the same id. `state.tsx`, `flows.ts` and `af-ui.css` are not touched. A refused save leaves the journey, and the reason is said where the question was as well as in the existing notice |
| **PJS-D10** | The question says **"flow"**, as this page does for a journey everywhere ("Your flows", "+ new flow") |

**What it says**, for a journey of five steps whose editor holds something unsaved: *"Delete “Return a damaged order”? Its 5 steps go with it: Choose the order, Say what is wrong, Choose a refund and 2 more. Every surface stays in the project. Its editor is open, and
what you have not saved there goes too. This cannot be undone."*

**Considered, not chosen:** the project question's form as it is, over the row's buttons (the row holds every journey, on any number of lines); "Keep it" inside the question (pressed twice, its second press can reach an editor's "cancel" or "save flow"); placing the question by
measurement, left or right of "delete" (in a narrow row neither side has the room); a dialog (CSA-2's pattern, and IS-RL-12's hazard); letting the question close without holding its place (above).

## 5. Acceptance criteria

On each of the three artifacts. "Unchanged" means every stored record, byte for byte. PJS-AC1 to AC6 are CONFIRMATION-SAFETY.md's, section 11, made exact; the others are added.

| | Criterion |
|---|---|
| **PJS-AC1** The first activation | One press, tap, Enter or Space on "delete" asks. No journey is removed and the data is unchanged |
| **PJS-AC2** Repeated there | Two, three, six and ten activations at the place first pressed, **0** to 3,000 ms apart, held 0, 40 or 80 ms; by mouse, a narrow tap and a 16 px contact; inside every edge and up to 15 px outside it; Enter twice, Space twice, Enter held: **nothing removed, data unchanged, and no control reached but "delete", "Keep it" or the question's words.** The same with "delete" near the top and the foot of the window, with several journeys, with names that wrap, with another journey's or its own editor open, and with motion on and reduced |
| **PJS-AC3** Clearance | From the moment it is in the document, "Delete it" is 36 CSS px or more **to the side** of the pressed box, or outside what is seen: from 280 to 2560 px wide, with text at 130 to 200%, on a page shown at half and at twice its size |
| **PJS-AC4** Pinched | PJS-AC2 and AC3 at 1.5, 2, 2.5 and 3 times, "delete" at the left, middle and right and near the top and foot of what is seen. Asking never moves what is seen sideways. Where "Delete it" is outside what is seen, CONFIRMATION-SAFETY.md, section 5, holds |
| **PJS-AC5** Cancelling | "Keep it" and Escape: the data, the journey, its place in the row, the step shown and an open editor with what is typed in it are as they were; the focus is on "delete"; the page is where it was, unless the person moved it in either direction. **"Keep it" pressed again and again reaches nothing else** |
| **PJS-AC6** Confirming | "Delete it" aimed at, by mouse, tap, Enter or Space, removes that journey at once. The stored result is byte-identical to what `main` stores for the same deletion; every other journey, every surface and every other record is unchanged; an editor open on another journey keeps what is typed in it |
| **PJS-AC7** After confirming | "Delete it" pressed up to ten times, at the same gaps, removes one journey, and the later presses reach **no control**. The focus is on the words that say what was done, never on the body |
| **PJS-AC8** What is said | The question is named for the journey, says how many steps go and names the first three, says every surface stays, and warns of unsaved edits **exactly when there are some**. It has a role, a name and a description; both buttons are at least 44 px high on narrow screens; axe is clean; nothing overflows from 280 px |
| **PJS-AC9** Refused | In a repository project whose save is refused, the journey stays and is still listed, and the reason is said |
| **PJS-AC10** Artifacts | In each build, one chunk's content changes, the one that holds Preview, in that module only, beside per-build values |
| **PJS-AC11** Evidence | The tests fail at `main` for the defect. Each part of PJS-D1 to D9, taken away again, is caught |
| **PJS-AC12** Regression | No line of an existing test changes. Every suite, `pnpm test` and typecheck pass, the project deletion spec among them; thresholds untouched |

## 6. Limitations known at the start

| | |
|---|---|
| **PJS-RL-1** | Chromium with emulated sizes, touch, pinch and keys. Nothing is claimed for a real device, another browser or a screen reader. **A8** |
| **PJS-RL-2** | A window turned or resized between two presses moves the columns, and a page the person draws sideways between two presses brings another part of it under the finger. Neither is a repeated press at one place |
| **PJS-RL-3** | With Enter held, the question opens and closes until the key is let go (as PDS-RL-6). Nothing is removed |
| **PJS-RL-4** | In the experimental build Preview is reached through Build's older pages. The same component; no separate design for it |

## 7. Affected files

| File | Change |
|---|---|
| `apps/composer/app/views/preview-view.tsx` | PJS-D1 to D10 |
| `e2e/composer-journey-deletion.spec.ts` (new), `playwright.composer-smoke.config.ts` | The tests, in the project that runs on the local default artifact and never on a deployed one. The experimental and local-only builds are run as evidence |
| `docs/` | This record and its evidence, A6-DECISIONS section 36, the roadmap |

**If it needs a second application file, a change to storage or a wider scope, it stops.** Not touched: CSA-1 to CSA-4, "remove" on a step in an editor, "edit".

## 8. Sequence

| Step | What |
|---|---|
| 1 | This plan |
| 2 | The tests, committed at application code identical to `main`, seen to fail there |
| 3 | The correction |
| 4 | Passing, repeated; the sweeps, with every gap; the negative controls |
| 5 | Regression, isolation, checksums, production (GET only), push, a draft pull request, exact-head CI. Stop at independent acceptance |

**Timebox:** three hours for implementation and local verification, from 02:53 UTC on 25 December, CI waiting apart. What is not done by then is reported. **If CI fails, it is preserved and the work stops, RO-2 included.**

## 9. Two controls added to the pre-Pilot inventory: proposed placement

The owner added these on 25 December. **Read in the source, not pressed here, and nothing about them is implemented.**

| | Discard the outline | Discard an unkept draft screen |
|---|---|---|
| Control | `flow-plan-discard`, `experimental/shell/journeys/outline.tsx` | `bw-draft-discard`, `experimental/shell/journeys/draft.tsx` |
| What is lost, on one press | The whole outline with every title, sentence and choice typed into it. Held in memory only, so it is gone | One generated draft, taken off the "Not kept" list. The draft itself stays in memory until the project is left: only a mark is set (`unkept.ts`) |
| What a repeated press can reach | The start of Build comes up | **The next unkept draft is selected, with the same Discard**: each further press can discard one more. CS-2's defect, on drafts |
| Class | 1 | 1 |
| Builds | Experimental, local-only | Experimental, local-only |

**Against CSA-2's scope.** Neither is in it. CSA-2 is the shared *dialog*: publishing and approving versions, `library`'s Approve and "Discard draft v…", `projects-home`, then `connected/panel`. `library`'s Discard is a version of the design system, a different control from the draft screen's. Neither of the two opens a dialog.

**Proposed**, for the owner to decide:

| Control | Place | Why |
|---|---|---|
| Discard the outline | **CSA-1**, a question in place | One whole object, authored, with no next one behind it. It adds `journeys/outline` to CSA-1's files; CSA-3 changes that file later, for its steps |
| Discard an unkept draft | **CSA-3**, a receipt with Put back | It is the pattern CSA-3 exists for: one of a list goes and the next comes up under the finger. The draft is still in memory, so Put back can be exact. **This extends OD-3, which names examples and outline steps only** |

If the owner prefers not to extend OD-3, the draft goes with the outline to CSA-1. Either way both stay mandatory before Pilot A, and CSA-2 does not grow.

---

## 10. What was built, and where it departs from the plan

"delete" now asks. "Keep it" takes its place, at the end of the row; the question opens on a line of its own, right-aligned, up to 560 px wide, with "Delete it" at its start. `deleteFlow` is called with the same id and stores the same thing; it gained one line, which passes a refused save's reason to the question's place.

| Plan | Built instead | Why |
|---|---|---|
| **PJS-D5**: the page is scrolled to show a question near the foot of the window, and scrolled back on a cancel | **The pressed place does not move on the screen, ever.** The question opens below its button, or above when it does not fit below and there is more room above, and the page is moved only by what keeps that button where it stands | Found by the sweep of the first correction (`8289b1a1`): the scroll back took "Keep it" away from the finger, and "Keep it" pressed again and again reached **"export catalog" in 21 of 128 sequences**, a download, nothing lost ([passing/at-8289b1a/](journey-deletion-safety-evidence/passing/at-8289b1a/)). It broke PJS-AC5's last sentence. At `4fb5f069`: 0 |
| **PJS-D5**: a page the person has moved is left where it is on a cancel | Moved up or down, it is still "Keep it" that stays under the finger, so the page shifts by the question's height if that stood above. Sideways nothing moves it | The same rule |
| **PJS-D8** says where "Delete it" is on a pinched page | It says so wherever "Delete it" is outside what is seen: a very low window too, where the question fits neither above nor below | The question no longer scrolls into view |
| **PJS-D1**, "nothing in the row moves" | With the question above, the row's other buttons move up by its height, away from the pressed place | As above |
| The name in the question | Read from the journey, not kept from the press: a journey can be renamed and saved in its editor while it is asked about | Found on rereading; test first (`23a1b3b7`), then the fix (`4fb5f069`) |
| **Section 7**: one new spec | Also **one new test in `e2e/composer-agent.spec.ts`** (56 lines added, none changed), for PJS-AC9: only that suite has an agent that can refuse a save | |

**The tests, after they were seen to fail at `main`.** The spec was amended in `6f8a0dfe`, `23a1b3b7`, `d56e9ce0` and `a455bd30`. Added: "Keep it" stands exactly where "delete" was pressed; "Keep it" pressed again and again (three sizes); the rename; the page at its foot (section 13). Corrected in the tests themselves: the order of a seeded
journey's fields, "delete" placed clear of the application bar and of the page's edge, the hint measured on a pinched page. Fewer combinations per test, for CI's time: the sweeps hold all of them. **The final spec was run at `main` again: 60 of 60 fail, each because the journey pressed once is gone** ([failing-first/final-default.txt](journey-deletion-safety-evidence/failing-first/final-default.txt)).

## 11. Results against the criteria

At `4fb5f069`, on built artifacts on loopback, in Chromium. "Spec" is `e2e/composer-journey-deletion.spec.ts`, 60 tests.

| | Result |
|---|---|
| **PJS-AC1** | **Met.** One activation, by mouse, tap, Enter or Space, asks; nothing stored changes (J1). At `main` it deleted, 48 of 48 |
| **PJS-AC2** | **Met.** 2,353 sequences reached "delete" and were pressed on at the same place: **0** removed anything, changed anything stored, or reached a control other than "delete" and "Keep it" (section 12). Enter twice, Space twice, Enter held (J4). **The sweeps go to six presses. Ten were pressed in the spec only, 60 ms apart**, at each of its seven sizes |
| **PJS-AC3** | **Met.** Every 40 px from 280 to 2560 px, text at 130, 150 and 200%, the page at half and twice its size (J2). The least found in the sweeps is 52.1 px, at 280 px wide. The plan's "every width" is every 40th |
| **PJS-AC4** | **Met** at 1.5, 2, 2.5 and 3 times (J5 and the sweeps). What is seen never moved sideways: 0 px in every sequence |
| **PJS-AC5** | **Met**, by "Keep it", Escape and Enter (J6), the page moved by the person included. "Keep it" pressed again and again reaches only itself and "delete": 0 other controls in 384 sequences, and in 78 cases, of either button, where the page was first scrolled by hand |
| **PJS-AC6** | **Met.** Mouse, tap, Enter, Space (J7). **What is stored is byte-identical to what `main` stores**, for each of four journeys on each of the three artifacts ([passing/bytes.txt](journey-deletion-safety-evidence/passing/bytes.txt)) |
| **PJS-AC7** | **Met.** "Delete it" pressed two, three and six times in place: exactly one journey gone and no other control reached, in 512 sequences; ten times, 40 ms apart, in J8. At the foot of a page that the deletion makes shorter, nothing moves under the pointer |
| **PJS-AC8** | **Met** (J9): steps, surfaces, the warning exactly when there is something unsaved, the present name after a rename, role, name and description, 44 px, axe, no overflow from 280 px |
| **PJS-AC9** | **Met**, in the agent suite: refused, the journey stays and the reason is said at the question's place; saved, the file loses it once |
| **PJS-AC10** | **Met.** Section 14 |
| **PJS-AC11** | **Met but for one line.** The tests fail at `main` for the defect (section 10); 22 controls, **21 caught, one not** (section 13) |
| **PJS-AC12** | **Met here but for the experimental suite, which was run in part** (section 14). No line of an existing test changed; thresholds and workflows untouched. The project deletion spec passes as it was, in the smoke suite |

**The authorization's list.** Its nine points are PJS-AC1; AC2; AC3 and AC4; AC5; AC6; AC7; AC3 with J1, J4 and J9; AC2 and AC4; and AC12, in that order.

## 12. The sweeps

Every gap of CONFIRMATION-SAFETY.md, section 6 (0, 10, 20, 30, 40, 60, 90, 150, 250, 350, 1,000 and 3,000 ms), with holds of 0, 40 and 80 ms; mouse, tap and a 16 px contact (touch only on a pinched page); two, three and six presses; inside every edge and up to 15 px outside; "delete" near the top, the middle and the foot; another journey's editor open with something typed, or its own where the table says so. **"Asked" counts the sequences that reached "delete"**; the rest fell outside it. Normal motion unless it says otherwise. Files: [passing/sweep/](journey-deletion-safety-evidence/passing/sweep/).

| At the place first pressed | Asked, of tried | Wrong | Least to the side |
|---|---|---|---|
| Default, 280 × 653, 1440 × 900 | 353 of 594 | 0 | 52.1 px |
| Default, 390 × 844, 844 × 390 | 331 of 594 | 0 | 162.1 px |
| Default, 320 × 568, 1920 × 1080 | 361 of 594 | 0 | 92.1 px |
| Default, 390 × 844, 1440 × 900, its own editor open | 344 of 594 | 0 | 162.1 px |
| Default, 390 × 844, reduced motion | 160 of 297 | 0 | 162.1 px |
| Default, 390 × 844, the processor slowed 4 times | 160 of 297 | 0 | 162.1 px |
| Default, 844 × 390, pinched 1.5 times | 91 of 198 | 0 | 372.1 px |
| Default, 390 × 844, 1024 × 768, pinched 2 times | 134 of 396 | 0 | 162.1 px |
| Default, 390 × 844, pinched 3 times | 67 of 198 | 0 | 162.1 px |
| Experimental, 390 × 844 | 168 of 297 | 0 | 162.1 px |
| Local-only, 1440 × 900 | 184 of 297 | 0 | 372.1 px |

| Pressed again and again, on purpose | Sequences | Wrong |
|---|---|---|
| "Delete it": default, 390 × 844, 1440 × 900 | 128 | 0 |
| "Delete it": default, 280 × 653, 844 × 390 | 128 | 0 |
| "Delete it": default, 1024 × 768, 390 × 844, pinched 1.5 times | 64 | 0 |
| "Delete it": default, 390 × 844, the processor slowed 4 times | 64 | 0 |
| "Delete it": experimental, 390 × 844 | 64 | 0 |
| "Delete it": local-only, 1440 × 900 | 64 | 0 |
| "Keep it": default, 390 × 844, 1440 × 900 | 128 | 0 |
| "Keep it": default, 280 × 653, 844 × 390 | 128 | 0 |
| "Keep it": default, 390 × 844, pinched 2 times | 64 | 0 |
| "Keep it": local-only, 390 × 844 | 64 | 0 |

"Wrong" for "Delete it" is anything but exactly that journey gone and no other control reached; for "Keep it", anything stored changed. **"Zero gap" is the next press sent as soon as the browser has taken the one before**, which is the shortest this tooling can do; it is not a claim about a finger or a mouse. The same runs at `8289b1a1` are what found section 10's first row.

## 13. Negative controls

Each is one change to the corrected file, built and run ([controls/](journey-deletion-safety-evidence/controls/)). To save time not every test was run for each: 39 for the first two, then 24 that stand for every criterion at one size (26 with the two added last).

| | Changed | Caught by |
|---|---|---|
| PJS-AC1 | "delete" deletes at once, as at `main` | 24 of 24: J1, J2, J3, J4, J5, J6, J7, J8, J9, J10, J11 |
| PJS-D1 | "Keep it" beside the pressed place, not on it | 8 of 39: J2, J3, J5, J6 |
| PJS-D1 | The button at the pressed place deletes | 15 of 39: J2, J3, J4, J5, J6, J11 |
| PJS-D2 | "Delete it" at the question's end | 5 of 24: J2, J5 |
| PJS-D2 | "delete" after "edit", wherever the row puts it | 6 of 24: J2, J3, J5, J6 |
| PJS-D3 | The focus on "Delete it" | 4 of 24: J1, J4, J5, J6 |
| PJS-D3 | Escape does nothing | 12 of 24: J2, J3, J4, J5, J6, J9 |
| PJS-D3 | A cancel does not give the focus back | 7 of 24: J4, J6 |
| PJS-D5 | The page is not moved to keep the pressed place still | 9 of 24: J3, J5, J6, J8 |
| PJS-D5 | Parts of a pixel are left to add up | 3 of 24: J6 |
| PJS-D5 | The browser brings the question into view | 2 of 24: J5 |
| PJS-D5 | The question always opens below | 7 of 24: J3, J5, J6, J8 |
| PJS-D6 | The question's place is not held after "Delete it" | 1 of 24: J8 |
| PJS-D6 | The page's height is not held | 2 of 26: J8 |
| PJS-D6 | No focus on what was done | 1 of 24: J7 |
| PJS-D7 | A surface chosen, and the place not held | 1 of 24: J10 |
| PJS-D7 | The question comes back when its journey is chosen again | **not caught** |
| PJS-D8 | Not said where "Delete it" is | 2 of 24: J5 |
| PJS-D9 | Another journey is removed | 5 of 24: J5, J7, J8, J9, J11 |
| PJS-AC8 | The name as it was when asked | 1 of 24: J9 |
| PJS-AC8 | Never warns of unsaved edits | 1 of 24: J9 |
| PJS-AC8 | Warns whenever an editor is open | 1 of 24: J9 |

**The one not caught** is the line that closes the question for good when a surface is chosen instead. The row's own buttons already close it, and in a project kept in the browser no way was found, by reading the code, to choose the journey again except through the row. The line then guards only against the project's journeys being changed from outside while the page is open. It is kept, and no test shows that it is needed.

**One control was first made wrongly.** "The page's height is not held" had its condition the wrong way round and was caught by nothing. Made right, it moved the row by up to 325 px under the pointer, and still no test caught it. Two tests were added (`d56e9ce0`, J8 "the page at its foot"), and both fail for it. The application did not change.

## 14. Regression and artifacts

| | Result |
|---|---|
| `pnpm test`, then `pnpm -r typecheck`, alone on the machine | **4,598 passed**, 3 skipped (they run in CI's own step); typecheck clean |
| The new spec, default build, `a455bd30` | **60 of 60, twice** (134 and 129 s), and once more inside the smoke suite at `4fb5f069` with the 58 it then had |
| The new spec, experimental and local-only builds | **57 of 59 each**, then 3 of 3 after two tests were made to hold there (`a455bd30`): their page was too short for one, and their Projects page has no button named "Open" for the other. The application was not at fault. J11 is left out: it makes a journey through the default build's Build page |
| The new spec at `main` | **60 of 60 fail, each because the journey pressed once is gone** |
| Smoke suite, the project deletion spec in it | **292 of 292** |
| Agent suite, the new test for PJS-AC9 in it | **91 of 91** |
| Local-only suite | **69 of 69** |
| Agent suite on the experimental and local-only builds | **10 of 10** |
| Web suite | **109 passed**, 4 skipped, as before |
| **Experimental suite, in part** | **137 of 137** in the seven specs whose source names Preview's way in. The whole suite, 1,592 tests, did not fit in the timebox: a first run was stopped by hand after 82 tests, none failing, to free the machine. **CI runs all of it on the exact head** |

Several suites ran side by side with the sweeps, on a loaded machine; none needed a second run.

**The three artifacts against `main`'s** ([isolation/](journey-deletion-safety-evidence/isolation/)), all built here:

| Artifact | Files | Byte-identical | Differs |
|---|---|---|---|
| Default (production's) | 30 and 30 | 25 | One chunk, one module of its 2: Preview's |
| Experimental | 58 and 58 | 51 | One chunk, one module of its 38: Preview's |
| Local-only | 58 and 58 | 51 | One chunk, one module of its 38: Preview's |

The remaining files differ in per-build values only: the build's identifier, that chunk's name where it is referred to, and the letters the minifier gives out in the loader. Nothing is unexplained. `check-default-artifact` finds none of its 138 markers in the default artifact, and both deploy guards pass.

## 15. Limitations

| | |
|---|---|
| **PJS-RL-1 to RL-4** | As in section 6. **Nothing here is a claim about a real device, another browser or a screen reader**; those are A8's |
| **PJS-RL-5** | Where the question stands above its button, the eye meets it first and Tab reaches it second: "Keep it", then "Delete it", in both places |
| **PJS-RL-6** | In a very low window, or one pinched larger, the question may fit neither above nor below. It is then partly outside what is seen, and says where "Delete it" is |
| **PJS-RL-7** | With the question above, the row's other buttons move up when it opens. A person who presses "delete" once and then aims at one of them may have to look again. None of them is under the finger |
| **PJS-RL-8** | After a deletion the question's place stays blank under the words until the row is next used, and the page may keep some empty height at its foot until the view is left. That is what keeps anything from coming up under the finger |
| **PJS-RL-9** | "“X” is kept.", said when a surface is chosen instead, is a status that appears with its words already in it. Some screen readers may not announce it. The focus is on what the person pressed |

## 16. State

| | |
|---|---|
| Timebox | Began 02:53 UTC. Implementation and local verification ended at 05:19 UTC, inside the three hours |
| Not complete | The experimental suite was run in part here (section 14). One line of PJS-D7 has no test that shows it is needed (section 13). Ten presses were tried at 40 and 60 ms apart only (PJS-AC2, AC7) |
| Not implemented | CSA-1 to CSA-4. JD-3 (Put back refuses; receipts for the session) stands for CSA-3. **The placement of the two discards, section 9, awaits the owner's decision** |
| Production | Deployment `579347bf`, version `caa33ea7`, read before and after, GET only ([production/](journey-deletion-safety-evidence/production/)). **It still deletes a journey on one press until this is merged and deployed, and neither is authorized** |
| Next | Exact-head CI on the draft pull request; its result is on the pull request, not here, since a commit that recorded it would change the head. If it fails it is preserved and the work stops. **Then independent acceptance** |

## 17. Accepted with a qualification, integrated and closed

Sections 1 to 16 stand as written; where they are wrong or too narrow, this section says so (17.3). Evidence: [journey-deletion-safety-closure-evidence/](journey-deletion-safety-closure-evidence/). The evidence directory before it is sealed and unchanged.

### 17.1 Acceptance

The owner accepted the independent review ([../journey-deletion-safety-review/REVIEW.md](../journey-deletion-safety-review/REVIEW.md), `e639ab5cc186cbc14eb00e6ef2b83d82c4ac72af` on `claude/funny-davinci-7y55ju`, **ACCEPT**, no material defect, six findings) and PJS-1 at `82f94527aee3e33c93b717945f9f7325594f479e`, and authorized the merge pinned to that head, the production deployment that follows from it, their verification and this closure. **No further correction to the application or the tests was authorized, and none was made.**

### 17.2 The six dispositions

| Finding | The owner's disposition |
|---|---|
| **O-1** | **Accepted as a retained limitation, under A8** (PJS-RL-10). It qualifies PJS-AC4, below |
| **O-2** | **The record is corrected** (17.3). **The missing test is retained** for the next authorized change to `e2e/composer-journey-deletion.spec.ts` |
| **O-3** | **Accepted.** After a second mouse press or tap on "Delete it", which lands on the blank kept under the words, the focus moves from the words to the page's main region, never to the body |
| **O-4** | **Recorded as an inherited data-integrity concern about concurrent saves, outside PJS-1** (PJS-RL-11). Its relevance to the workflows intended for Pilot A is to be assessed at the reliability checkpoint. No correction |
| **O-5** | **Carried under A8** (PJS-RL-12) |
| **O-6** | **The baseline figures are corrected** (17.3) |

**PJS-AC4 is accepted with one retained exception; it is not unconditionally met.** This replaces "Met" in section 11. Its last sentence takes in CONFIRMATION-SAFETY.md, section 5, whose keyboard row says that moving to the acting button by key brings it into view.

- **Everything else in PJS-AC4 is met**, in the review's own runs too: nothing was deleted by repetition on a page pinched larger, 0 of 224, and asking never moved what is seen sideways.
- **The exception, O-1.** On a pinched page, one Tab from "Keep it" always gives "Delete it" the focus, but does not always bring it wholly into view when part of it already shows. Not wholly shown: default build 4 of 28, and 5 of 39 in a second run, with 14% to 94% of it showing; experimental 0 of 7; local-only 1 of 8. In every such case the words said where the button is. Enter then deleted exactly the journey named, 39 of 39.
- The same exception qualifies CSA-AC12 as far as PJS-1 answers it.

**Three limitations added** to section 15:

| | |
|---|---|
| **PJS-RL-10** | O-1. **A8**, where other browsers will differ |
| **PJS-RL-11** | O-4. In a repository project, a second journey's deletion confirmed while the first one's save is still on its way undoes the first: `deleteFlow` writes the list it saw when it was pressed. Seen with a save held for 900 ms: the first journey was back in the file, the third was gone, and the one nobody asked about was untouched. The line is `main`'s from before PJS-1, where two single presses do the same. **Nothing that was not confirmed is lost; a confirmed deletion can be undone without a word.** Whether other saves made at once behave alike was not examined |
| **PJS-RL-12** | O-5. With a journey's editor open on a narrow screen the page already overflows sideways, up to 428 px at 280 px wide, before any question. The question adds 0. Inherited. **A8** |

### 17.3 What the review corrects in this record

| Where | Corrected |
|---|---|
| **Section 13**, "The one not caught"; section 11, PJS-AC11; section 16 | **The reason given was wrong.** The line can be reached in a project kept in the browser, and it is needed. With the journey's editor open: press "delete", choose a surface, then press the editor's "save flow". The save shows the journey again. As built, the question does not come back, on all three builds; with the line taken away (`d7-comes-back`) **it comes back unasked**. The application is right. PJS-AC11 stays "met but for one line", now for want of a test and not of a way to reach it |
| **The test to add**, with the next authorized change to the spec | That path, on the default build: after "save flow" the journey is shown and no question is. It must fail with `d7-comes-back` applied |
| **Section 2**, "Four further presses at the same place: reached nothing here" | **True of this record's own cases only.** In the review's, after the journey was gone, further presses reached another control in **12 of 110** mouse and tap sequences, all at 390 × 844: a surface's button in 4, another journey's in 6 and, by the review's raw observations, "+ new flow" in 2. None removes anything |
| **Section 2**, "Deleted, 48 of 48" | Stands, and the review found the same with journeys and sizes of its own: **230 of 230**, on all three builds |
| **Section 9**, the proposed placement | **Decided otherwise: both in CSA-1** (17.7) |

### 17.4 The merge and main CI

Before merging ([merge/](journey-deletion-safety-closure-evidence/merge/)): #202 at the accepted head, base `main` at `2cbb1718e8a2eaead6282da9544ed6231d932cda`, unmoved; mergeable and `clean`; exact-head CI (run 51730966631, attempt 1) passed; no review or review comment; nothing outside `docs/` changed after `a455bd30`; the records changed by addition only; the 51 review directories unchanged. The review changes nothing outside its own directory, and its checksums verify, 202 of 202.

| | |
|---|---|
| **Merge commit** | **`73948438710dce589c1d00f275f2b4b67181beb1`**, 2026-12-25T13:34:18Z, the call pinned to the accepted head |
| Parents | `2cbb1718e8a2eaead6282da9544ed6231d932cda` and `82f94527aee3e33c93b717945f9f7325594f479e` |
| **Tree** | `dfa7f198c2482c27317db50fbbdbd5e5ab13512c`, **the accepted head's**; the diff between the two is empty |
| The review | Preserved unedited at `7b76483a`: tree `f8c2cd64`, as at `e639ab5c`; **202 of 202** |
| **Main CI** | Run **51793136043**, `push`, **attempt 1: every job passed**, 13:34:21Z to 15:25:54Z. Nothing was rerun |
| Counts | The same as at the accepted head: Composer's units 2,419; web 109, 4 skipped; smoke 294; agent 91; experimental 1,587, 5 skipped; local-only 69; agent on the experimental build 10. No failure |
| Performance | Strip 1.0788, Overview 1.6421; at the accepted head 0.9793 and 1.6155 (limits 1.35 and 2.1; Overview's watch 1.40 to 1.70). Nothing recalibrated |
| Hosted AI off | That job ran on `main` and passed, across the deployment. It sends its own refused POST to `/api/propose`, as at every merge |

**CI on this pull request** ([ci/ci-history.txt](journey-deletion-safety-closure-evidence/ci/ci-history.txt)): one run, 51730966631 at the accepted head, attempt 1, passed. RO-2 did not occur in either run, which explains nothing about it.

### 17.5 Artifacts and production

| Check | Result |
|---|---|
| **The three artifacts**, built at the merge, against `main`'s before it | **The authorized change and no other.** Default 30 files, 25 byte-identical; experimental and local-only 58 each, 51 byte-identical. In each, one chunk differs, in one module, Preview's; the rest in per-build values only; unexplained 0 |
| Against the accepted code's | Per-build values only; unexplained 0 |
| Guards | 30 files clean of 138 markers; both deployment guards pass |
| **Deployment** | The existing integration deployed the merge: version **`7b69fae6-7d5b-4998-aa1c-dc5fc7151b61`**, deployment **`c4537a62-b78e-410a-881b-e0a72a1dde1a`**, 100% since 13:36:34Z. Its settings are identical to `caa33ea7`'s. Nothing was deployed by hand |
| **Served** | Preview's chunk (`414`) is byte-identical to the merge's local build and holds the new question. The three pages equal the local ones once per-build values are masked. **The 29 served files are clean of the 138 markers of experimental and local-only code.** Read again after main CI, 15:26Z: the same deployment, the same 29 files byte for byte |
| Hosted AI; authority | **Off**, `/api/models` scripted only; **absent**, `/api/authority` 404, no D1 database |

**GET requests only. The production page was not opened in a browser**, which earlier closures did, so that nothing could be written to a browser's storage there. The correction was therefore **not exercised in production**; the bytes served are those that the local and CI suites and the review exercised.

### 17.6 Found after the merge, not corrected

GitHub's automatic Copilot reviewer, unrequested, posted two findings at 13:43:08Z, after the merge and after the owner's acceptance, which did not consider them. Both were tried on a local build of the merge ([post-merge/](journey-deletion-safety-closure-evidence/post-merge/)). **Both happen. Neither deletes a journey that was not confirmed, or loses an edit. Neither is corrected: no correction is authorized.** No reply was posted.

| | |
|---|---|
| **PJS-RL-13** | **With the question open, Escape does nothing while the focus is in the journey's editor**, whose fields are outside the row that listens for it. Seen in the journey's name and in a step's title. The question stays open, the edit and all four journeys stay, Enter there deletes nothing, and "Keep it" closes the question. From "Keep it" and "Delete it" Escape works. This narrows "Met" for Escape in PJS-AC5 to a focus within the row |
| **PJS-RL-14** | **On a page drawn at half size by the style `html { zoom: 0.5 }`, "Delete it" pressed six times in place reached a surface's button** in 27 of 36 mouse and 36 of 36 tap sequences, after exactly the named journey was gone: the height held is half what it should be. That press only chooses the surface to show. The application sets no such style. **A browser's own zoom, reproduced as it changes the page (the window twice the size at half the density, and the reverse), reached no other control: 0 of 72 at 50%, 0 of 72 at 200%**; nor did 100%, 0 of 72. A real browser's zoom control was not used. J2 uses that style as "the page at half its size" and never presses "Delete it" repeatedly there, so PJS-AC7 was not shown at that size |

### 17.7 Decided for later increments, not implemented

| | |
|---|---|
| **Both discards in CSA-1** | "Discard the outline" and "Discard an unkept draft screen" (section 9). OD-3 is not extended: **the recovery receipt for CSA-3 stays limited to examples and outline steps** |
| **CSA-4** | **Deferred until after Pilot A** |

[A6-DECISIONS.md](A6-DECISIONS.md), section 37; [CONFIRMATION-SAFETY.md](CONFIRMATION-SAFETY.md), section 14.

### 17.8 Closed

| | |
|---|---|
| **CS-5** | **Corrected, accepted and in production**: one press on "delete" no longer deletes a journey |
| For the owner to place | PJS-RL-13 and PJS-RL-14 |
| Carried unchanged | PJS-RL-1 to RL-9; RO-2, unresolved; IS-RL-11 to IS-RL-14, IS-RL-16, N-9 and CS-1 to CS-4, none implemented; the thresholds; `a6-2-evidence/main-ci-failure`, 27 of 28; **A8 in full, mandatory before Pilot, not begun** |

**PJS-1 is merged and formally closed, with PJS-AC4 qualified as in 17.2, and two findings after the merge recorded in 17.6.** Hosted AI is off and no authority is deployed. **CSA-1 and every later increment need their own authorization**; nothing in them has started.

The status paragraph above section 1 is edited in place, as at the earlier closures. The records are documentation-only commits on the implementation branch after the merge, with no new pull request: `7b76483a` the review, then the closure.
