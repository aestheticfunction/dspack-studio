**Draft: for independent acceptance. Not to be merged, and nothing is deployed or activated.** Integrated with `main` at `9b24f67d` (H3, #210, and H4, #209). Code: `953cbe94`; only the record comes after it. Record: [STALE-WRITES.md](https://github.com/aestheticfunction/dspack-studio/blob/claude/gifted-einstein-xidy2a/docs/repositioning/d1-publication/functional/STALE-WRITES.md).

## The problem

With a project open in two tabs, an edit in one silently put back what the other had saved: compositions, journeys and screens. In the Sample, discarding a packaged draft erased a version approved in the other tab. A project could drop off the list. The out-of-date tab even said "Kept".

## The change, in the redesigned interface only

- **A page writes a stored record only if it is still what this page last read or last successfully wrote.** Otherwise it writes nothing, says that another tab or window changed it and that this was not saved, and asks for a reload. No merging, no automatic reload, no new stored format.
- Callers that ignored the answer now use it. No refusal reads as success, and the selection does not move.
- A project removed in another tab is refused too, and no record is left behind.
- Creating, renaming, opening, duplicating and removing a project take the list's existing lock, with a fresh read inside it. Entries this build does not recognize survive. A list that could not be written is said.
- **For H3:** with a local model chosen and the agent not running, the notice says the model "is reached through the local agent", not that it "runs on your machine". H3's words; no provider behaves differently.

**The public site's application code is byte for byte `main`'s.** Only generated ids, names and the loader's own variable names differ ([comparison](`` https://github.com/aestheticfunction/dspack-studio/blob/claude/gifted-einstein-xidy2a/docs/repositioning/d1-publication/functional/stale-writes-evidence/integration/default-build.txt)). ``

## What a reviewer should know first

**1. CI's first run failed on two defects of this change.** Both are corrected, with a third that checking them found. Each has a test that fails without its correction and passes with it, at both A2UI versions.

| Defect | Correction |
|---|---|
| Just after a project was made, Save a copy said another tab had changed it, with one tab open | A project just made is not written to the list again when it opens |
| After a removal by keyboard, focus could be lost instead of going to New project | The dialog's closing is drawn before the focus moves. 0 of 192 removals lose it, slowed processor included; before, 52 of 192 |
| The first one again, just after an existing project was opened | `save-copy.ts` no longer compares when a project was last opened, which is not in the copy. A journey, screen or composition changed in another tab still stops it |

**2. Web Locks alone do not make the comparison and the write one step.** In Chromium a tab that is given a lock can still read what was stored before the last holder wrote: 7% to 67% of back-to-back writes were lost. The headless shell that most of our page tests use shows none of this.

- The list keeps its lock 125 ms after each write. That is a margin over what was measured, not a guarantee.
- A project's own records take no lock, as assigned. Two tabs that save within about 35 ms can still overwrite one another. One change is kept, and the other tab says at once that its own may not be. **The owner accepted this as built for the public launch, 1 January 2027** (section 5).

**3. A clean merge with H3 hid a clash.** Six of H3's unit tests failed on the first trial, because `state.tsx` took two modules by `require` as it loaded. Corrected here; H3's tests are unchanged.

**4. Eight existing tests outside the assignment's list had to change**, by the owner's decision of 1 January 2027. They required an out-of-date tab to succeed. Each is named in section 7.

## Verification

| | |
|---|---|
| Failing first, on `main` before this | 25 of 31 page tests, at both A2UI versions; 16 of 20 at the writers' own level. The controls pass |
| Negative controls | 23 in the modules, taken out again on the integrated code: all caught. 9 in the page, before the integration: all caught |
| **The integrated code, run locally** | The whole redesigned page suite: **2,445 passed, 5 skipped**. Smoke 294, agent 91, local demonstration 97, real local agent 18, exhibit 111 (4 skipped). All unit tests and type checks |
| `main` first | Its own CI on `9b24f67d` passed |
| **CI** | Run [53235381566](https://github.com/aestheticfunction/dspack-studio/actions/runs/53235381566) on `dd6ce2c6`, merged with `main` at `9b24f67d`: **passed, first attempt.** Redesigned 2,445 passed and 5 skipped; smoke 294, agent 91, local demonstration 97, real local agent 18, exhibit 111 and 4 skipped; all unit tests and type checks; `protocol-p0`. The first, [53082826924](https://github.com/aestheticfunction/dspack-studio/actions/runs/53082826924) on `9459ea2a`, failed: 2,378 passed, 2 failed. Its log and diagnosis are kept with the record |

## Not covered

- **A tab still showing the old public interface when the new one goes live. It writes without this check, and has to be settled for the public promotion.**
- Browsers other than Chromium: the real-device check follows.
- Repository projects, and view settings.

ONE-TAB.md says that approved versions are not affected. In the Sample they were. The record proposes the correction and does not make it.

## Reviewing

```bash
git diff 9b24f67d -- . ':!docs'
```

https://claude.ai/code/session_013DBMAcFVBo6eoKW4CBB9jZ

---
_Generated by [Claude Code](https://claude.ai/code)_
