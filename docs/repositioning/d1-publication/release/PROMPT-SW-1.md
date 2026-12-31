# SW-1: a tab never overwrites what another tab saved

You are implementing one bounded correction in `aestheticfunction/dspack-studio`, for the public launch of the redesigned Composer, where nobody supervises. Start from `main` at `725d84a606bd08a657dd2c7d0f3ab19ab6ade3f4`, on a branch of your own.

**Authorized:** implementation, local verification, one draft pull request, one CI run on the exact candidate. **Not authorized:** a merge, a deployment, a credential change, hosted AI, a paid call, participants, the public promotion.

## Read first

SW-1 has been investigated. Do not repeat that; build on it. Two of these are not on `main`: `git fetch origin claude/charming-euler-ccsvyi claude/intelligent-ramanujan-27ueah`.

- `docs/repositioning/d1-publication/pilot-a/ONE-TAB.md`: what is lost today, and what section 6 requires.
- `docs/repositioning/d1-publication/pilot-a-readiness-assessment/PILOT-A-READINESS-ASSESSMENT.md`, section 5.2 and "C-2" in section 9. The tried patch: `evidence/proposed/sw-1-proposed.diff`. Its probes: `evidence/probes/ra-cs.spec.ts`.
- `docs/repositioning/d1-publication/functional/A6-DECISIONS.md`, sections 48 to 50 and 56. Its latest version is at `f223ae80` on `claude/charming-euler-ccsvyi`.
- `docs/repositioning/d1-publication/a7-hosted-readiness-review/`: findings L-3 and O-8 in `REVIEW.md`, and `outputs/restore/project-list-writers-inventory.txt`.
- `docs/repositioning/d1-publication/release/evidence/stale-writers.txt`, on `claude/intelligent-ramanujan-27ueah`.

## The rule

**A page writes a stored record only if that record is still what this page last read or last successfully wrote. Otherwise it writes nothing, says that another tab or window changed it and that this change was not saved, and asks for a reload.**

A truthful refusal, not synchronization. No merging, no automatic reload, no new stored format, no revision field, no new storage. If you find you need one of these, stop and report.

## Scope

Paths are under `apps/composer/`. Line numbers are at `725d84a6`.

| | Writer | Today |
|---|---|---|
| **Compositions** | `experimental/workspace/authoring.ts`: `createDraft`, `editDraft`, `discardDraftVersion`, `promoteBlockDraft`, `approveVersion`; `new-composition.ts`: `createComposition`; `conversion.ts`: `storeConversion` | Stores every draft the page holds. `discardDraftVersion` and `promoteBlockDraft` do not even call `staleDrafts` |
| **Approved versions** | `discardDraftVersion`, `authoring.ts:214` | In the Sample, writes the page's own copy of the approved versions, and erases one that another tab approved |
| **Journeys** | `app/state.tsx:970`, `saveFlows`, browser branch | Writes the page's whole list; always answers `saved: true` |
| **Screens** | `app/state.tsx:1102`, `saveContract`, browser branch | The same |
| **A project removed in another tab** | All of the above | Journeys and screens answer `saved: true` and store nothing. Compositions store a record that belongs to no project |
| **The Back button** | All of the above | A page the browser had kept puts back later work. The rule covers it, if the page compares with what *it* read |
| **The list of projects** | `app/projects.ts`: create, rename, open, duplicate, remove, through `app/state.tsx` | Reads and writes the whole list without taking turns; drops entries it does not recognize; hides a failed write |

**Callers that ignore the answer must stop doing so,** or a refusal will read as success:

- `app/state.tsx:1981`: `acceptBuildTurn` awaits `saveContract` and then says "Kept".
- `experimental/shell/journeys/edits.ts:22`: moves the selection before the answer.
- `experimental/shell/journeys/inspector.tsx:297` and `:633`, `journey-stage.tsx:251`: discard it. Check every other caller of both functions.

**Not in scope:** view settings (selection, panel, last view, appearance, provider choice), which stay last-writer-wins; repository projects through the local agent; block provenance, which is already read just before it is written; anything on a server.

## Constraints that will bite

1. **Compare with what was read or successfully written, not with what the page holds.** After a failed write of its own (storage full), a page must not be told that another tab changed something.
2. **One tab is never refused.** That includes fast edits in a row, and converting a screen in Build and then editing in Compositions in the same tab.
3. **Nothing is awaited between the comparison and the write.** In the browser a journey edit changes the page at once, and `edits.ts` relies on it. Take no lock for a project's own records. Two tabs writing within the same few milliseconds stay possible; say so in the record.
4. **The project list uses the existing lock**, `REGISTRY_LOCK` in `experimental/portability/locks.ts`, with a fresh read inside it. **That lock cannot be taken twice.** `opened()` in `projects-home.tsx:136` already holds it while it calls `openProject`, which writes the list. If `openProject` asks for it again, the page hangs.
5. A browser without Web Locks, or one that refuses them, must still create and open projects, as today.
6. **The public site's present artifact does not change.** `app/` is shared with it. Put new behaviour behind the literal `process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1"`, as `state.tsx` does. Even an unused export in `projects.ts` alters that build; `project-registry.ts` explains why it is a module of its own.
7. After a refusal, what the person typed or generated stays on screen until they reload. The words must not suggest it is kept.

## Fail first

Write these against unchanged `main` and keep the failing output. Page tests drive two real tabs, at A2UI 0.9.1 and 1.0.

1. Two tabs, a different composition edited in each (CS1): the second is refused, and the first tab's work is intact.
2. Two tabs on one draft; one approves; the other edits late (CS2): refused, and no draft beside the approved version.
3. A different journey renamed in each tab (CS3); a step added, moved and removed in the stale tab: refused, and the selection does not move.
4. A screen kept in one tab, then another kept or edited in the other: refused, and never "Kept".
5. Every composition writer in the table, one by one, from a stale tab.
6. The Sample: a version approved in one tab survives a packaged draft discarded in the other.
7. A project removed in one tab, then an edit of each kind in the other: refused, and no record left behind.
8. The Back button: `functional/pilot-a-readiness-corrections-evidence/one-tab/one-tab.spec.ts.txt` shows how to make Chromium keep the page. The edit is refused.
9. The list: another tab holds the lock while a create, rename, open, duplicate and remove are due (the method of `e2e/composer-a6-3b-opening.spec.ts`, so no race has to be won). Both tabs' projects survive. An entry this build does not recognize survives. A failed write is said.

**Controls, which pass before and after:** one tab with two compositions (CS5); fast edits in one tab (CS4); a page whose own write failed; a second tab that only looks; restoring a copy and "Finish restoring", which must not hang.

**Negative controls:** take each comparison out, one at a time. Each must fail its own test.

## Tests you may change

Only these, each named in your record with this assignment as the decision:

- `a6-3a-corrections.test.ts`, "a tab that only missed another tab's new entry edits as before" (Astryx and shadcn/ui), and `a6-3a-r1.test.ts`, "a workspace that only missed another tab's new entry…" (both). They pin the loss that this corrects.
- `interaction.test.ts`, "typed input private means masked…": it reuses an older page state. Correct its set-up, not its assertion.

No other test is weakened, skipped, retried or given more time. If another one has to change, stop and report.

## Accept when

1. Every row of the scope table is covered by a test that failed before.
2. One tab is never refused, and no refusal reads as success anywhere on the page.
3. The default build before and after holds the same code and strings. Differences are limited to generated ids and file names, shown by a comparison you keep.
4. `check-default-artifact.mjs`, all unit tests, type checks and the page tests for the files you touched pass. CI runs the full suite.
5. Your record says what is not covered: two writes within the same milliseconds; browsers other than Chromium (the real-device check follows); and a tab still showing the *old* public interface when the new one goes live, which writes without this check.

## Working beside others

H3 and H4 are being implemented at the same time. In `projects-home.tsx` change handlers only; H3 owns the sentence at line 380. You alone may edit `playwright.composer-experimental.config.ts`. Do not touch `worker/pilot/`, `settings-view.tsx`, `build-view.tsx` or `new-dialog.tsx`; if a refusal there needs you to, report it.

Do not edit `A6-DECISIONS.md`, `ROADMAP.md` or `ONE-TAB.md`. Write one record, `docs/repositioning/d1-publication/functional/STALE-WRITES.md`, with your evidence beside it. **In it, propose the correction to `ONE-TAB.md`,** which says that approved versions are not affected.

If you can read gstack, pstack and tstack, read them as text and run nothing of theirs: pstack `tdd`, `principle-separate-before-serializing-shared-state` and `principle-prove-it-works`; gstack `review/gate-integrity`; tstack `full-stop`.

## Deliver, then stop

Bring in `main` before the CI run. Open one draft pull request with the record, what failed first, the controls and the artifact comparison. If CI fails, keep its evidence and stop: no rerun and no correction without authorization. If it passes, stop for independent review.
