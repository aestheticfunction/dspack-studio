# Production Journey Deletion Safety · PJS-1

**Plan. Sections 1 to 9 are written before any code or test of the increment.** The authorization is [A6-DECISIONS.md](A6-DECISIONS.md), section 36; the standard it follows is [CONFIRMATION-SAFETY.md](CONFIRMATION-SAFETY.md), sections 4 to 6 and 11.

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
