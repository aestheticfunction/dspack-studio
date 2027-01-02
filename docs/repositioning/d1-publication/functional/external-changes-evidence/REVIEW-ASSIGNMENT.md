# Independent review of F-1: a bounded assignment

**For a reviewer who has not seen the implementation being made.** Review the draft pull request that carries this file, at its head, against `main` at `ad63f44a`. Record: [../EXTERNAL-CHANGES.md](../EXTERNAL-CHANGES.md). Give one verdict: **ACCEPT**, **REVISE** with the smallest corrections, or **REJECT**.

**Read only.** No change to the branch, no CI rerun, no merge, deployment, activation or paid call. Aim for two hours of work; say what was left out rather than widen the scope.

## Read first

- F-1 and section 11 in the review of SW-1 (`4ac83f12`, `docs/repositioning/d1-publication/stale-writes-review/REVIEW.md`).
- The closure of SW-1 (`f6b86508`, on `claude/gifted-einstein-xidy2a`): `STALE-WRITES.md` sections 5, 9, 13 and 14; `A6-DECISIONS.md` section 61.
- `apps/composer/app/external-changes.ts`, whole; then the rest of `git diff ad63f44a -- apps e2e playwright.composer-experimental.config.ts`.

## Decide these, by running and not only by reading

1. **Is every overwrite said?** With your own probe, in Chromium itself (`channel: "chromium"`; the headless shell hides the fault): a tab busy for more than a second, and a tab on the present public artifact from the same origin. Journeys at least, and compositions or screens.
2. **Is anything said that is not so?** One tab, every kind of edit; another tab that only opens the project; another project; a change taken back. Try to make a page call its own work another tab's, or call kept work lost.
3. **Is "changed" kept apart from "not kept"?** Attack `standing()` and `replaced()`: the same item changed in both tabs; an item removed in one; an approval beside an edit; the record as the old interface writes it.
4. **Late and missing events:** a suspended tab, a busy one, a page kept for the Back button. Is any promise made that a suspended page can't keep?
5. **Is the advice safe at the moment it is given?** In each state, could following it lose something the page still had? Is anything reloaded, written or discarded for the designer?
6. **Do SW-1's refusals, H3's words, the confirmations and the public artifact stand?** Compare the public artifact in one folder.
7. **Are the three changed page tests and the changed unit tests justified,** and do the new ones fail when what they hold is taken out? Pick your own controls.
8. **Is section 4 of the record complete and plainly said?** It is what the owner will decide on. Look for an overwrite that neither it nor the page mentions.

## Not in scope

Preventing the overwrite; another storage, service or lock; SW-1's accepted design; Copilot's other three findings; browsers other than Chromium and real devices, which have their own check; the promotion.

## Give back

The verdict; each finding with how to reproduce it and how likely it is; what you ran, with counts; and **one sentence the owner can decide on: what can still be lost, and when nobody is told.**
