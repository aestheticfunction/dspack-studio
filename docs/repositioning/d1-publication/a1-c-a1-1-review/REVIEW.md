# A1 corrected head: targeted independent acceptance

**Verdict: ACCEPT WITH CONDITIONS** for pull request #186 at `0256a79f91d29c214df69d549f8afb7f739d41a2`.

C-A1-1 is closed. The mixed-version save now settles correctly and nothing false is said about it. One condition
remains: the new warning is in the page but not where the designer is looking, and in the experimental build it is
never shown. It is not a regression and it does not make the merge unsafe.

| | |
|---|---|
| Repository | `aestheticfunction/dspack-studio` |
| Pull request | #186, draft, open, mergeable |
| Head reviewed | `0256a79f91d29c214df69d549f8afb7f739d41a2` |
| Previously reviewed head | `14af99f`, in my review at `10de1f1` |
| Base | `e3160cfba05e0be3b3447b697389dc8dcfeed7ca`, which is `main` |
| CI on the head | run 48857924596: success, first attempt |
| Read | `functional/A1.md` section 14, `functional/a1-evidence/c-a1-1/`, and every implementation and test change since `14af99f` |
| Compared against | My own builds of `0256a79`, `14af99f` and `e3160cf`; the real agents of `0256a79` and `e3160cf` |
| Date | 2026-12-11 |

This is a bounded review of one correction batch. The ambiguity at the exact place scripted refinement writes its
marker is an accepted limitation and is not reopened. V6 remains closed.

## 1. Summary of findings

| Class | Finding |
|---|---|
| Blockers | None |
| Closed | **C-A1-1.** The replay comparison ignores the marker only where scripted refinement writes it. All 15 false attributions are corrected and the other 38 cases are unchanged (section 2) |
| Holds | A compatible agent keeps the exact record and gets the ordinary confirmation. An older agent's save is reported as a save, including when its answer is lost. No retry, no second screen, no reconstructed record. Conflict and settlement outcomes are unchanged (section 3) |
| **Condition** | **C-A1-2.** The warning does not reach a sighted designer. In the default build it is more than 1,100 px above the window when Keep is pressed. In the experimental build it is never shown. After "Check what was saved" it is not shown (section 4) |
| Nonblocking observations | Five (section 6) |
| Holds | Failing-first evidence, test integrity, CI, the preserved review's checksums, artifact boundaries, `r1a-3`, no change to catalog, emitter, protocol, authority, approval, eligibility, discovery or publication (section 5) |

## 2. C-A1-1: closed

| Check | Result | Evidence |
|---|---|---|
| One walk, used by all three | `scripted-marker.ts` holds `firstTextNode`, `markScriptedRefinement` and `withoutScriptedMarker`. The browser adapter and the agent adapter call `markScriptedRefinement`; `scriptedReplaySource` and `findProbableReplays` call `withoutScriptedMarker`. Neither adapter keeps a walk of its own | `boundaries-static.txt` |
| Confined to the authorized place | The marker is removed from the end of the first text node only. A top-level `id` of the marker's form is removed only when the surface has no text node. A later text, a label, a variant, a component id, a component name, a nested id and a top-level id beside text are all left as they are | `p10-marker.txt`, part b |
| The 15 false attributions | My 53 cases, unchanged, against the head's own function: 15 changed, each to the answer my reference rule gave; 38 unchanged; none still flagged. The next Keep's record is unchanged in all 38 | `p1-compare-14af99f-0256a79.txt` |
| The seven interface cases | Default build, real interface: a sample, b kept screen, c kept screen, d kept screen, e kept screen, f sample, g sample. Cases c and d were the defect | `p2-replay-ui-0256a79.txt`, `screens/06` |
| Genuine generations | Three generations through the interface: each replay is named after the sample, each kept entry is "Plan comparison (demo replay)" with a record of the sample. First texts are "(refined)", "(refined 2)", "(refined 3)" | `p2-replay-ui-0256a79.txt`, case a |
| Content already in the example | A sample whose second text is "Olive oil (refined)" keeps that text. A designer who removes or renumbers it gets a screen named as itself | `p1-attribution-0256a79.txt`, group R |
| Nothing is written while comparing | `withoutScriptedMarker` works on a copy. The replay walk, `findProbableReplays` and `contractForModel` all ran on deep-frozen data without error and left it unchanged | `p10-marker.txt`, parts b, c, d |
| Model context stays exact | `example-source.ts` is unchanged since `14af99f`. A copy whose first text gained the scripted marker is still sent to the model. My 26 model-context cases give output identical to `14af99f` | `p10-marker.txt`, part d; `p3-core-boundaries-0256a79.txt` |
| The adapters still refine as before | Identical for every input but one kind, below. The agent's route handler gives output identical to `14af99f` on my earlier probe of it | `p10-marker.txt`, part a; `p5-agent-0256a79.txt` |

**The one behaviour difference in scripted refinement.** I ran the code each adapter held at `14af99f` (extracted
unchanged from git) beside `markScriptedRefinement`, four refinements each.

- 44 hand-picked surfaces: 38 the same, 6 different.
- 4,000 generated surfaces: 3,759 the same, 241 different.
- Every difference has a line break in the first text. Before, a marker after a line break was not recognised, so a
  second refinement gave "… (refined) (refined)". Now it gives "… (refined 2)".
- None of the 50 examples in the ten packaged and demo contracts has a line break in its first text
  (`p10b-line-breaks.txt`).

The new behaviour is the intended one and agrees with what the comparison removes. It is a change all the same, and
`A1.md` does not mention it. It is observation N-1, not a condition.

**The accepted limitation is as recorded.** A marker written, removed or renumbered on the first text cannot be told
from scripted refinement (cases f and g). I propose nothing further.

## 3. The mixed-version save: what holds

Each case is a fresh copy of the demo project and a fresh browser, in the head's default build, against a real agent.
Interception is limited to what the case names. The last column is the same case on my build of `14af99f`.

| Case | On disk afterwards | Composer says at `0256a79` | At `14af99f` |
|---|---|---|---|
| Current agent | The entry with the record exactly as sent; the answer carries the same record | Saved, no warning | Same |
| Current agent, answer lost | Same | Saved, no warning, after settling and reading back | Same |
| **Agent of `e3160cf`** | The entry with no record and no description | **Saved, with the warning** | Saved, no warning |
| **Agent of `e3160cf`, answer lost** | Same | **Saved, with the warning** | The turn is not marked as kept (the PR's third test, failing first); `A1.md` records the notice as "Accept refused … nothing was written" |
| The agent stores a different record | The entry with that other record | Saved, with the warning; Composer shows what the agent returned | Saved, no warning |
| … and the answer is lost | Same | "Accept refused: … already holds a different surface" | Same |
| Another entry already holds the identity | That other entry only | "Accept refused …" (the agent answers 409); the same with the agent of `e3160cf` | Not run |
| … and the request never arrives | That other entry only | "Accept refused …" | Not run |
| Record absent and the surface differs, answer lost | The altered entry | "Accept refused …" | Same |
| Record absent and the name differs, answer lost | The altered entry | "Accept refused …" | Not run |
| Record absent and a sentence written instead, answer lost | The altered entry | "Accept refused …" | Not run |
| The request never arrives | Nothing | "Not saved … you can try again"; a second Keep saves one entry | Same |
| Answer lost and the agent unreachable; then "Check what was saved" | The entry with its record | Saves paused; then "Checked: … was saved" | Same |

Evidence: `p11-connected-agent-0256a79.txt`, `p11-connected-agent-e3160cf.txt`,
`p11-connected-14af99f-build-agent-0256a79.txt`.

What this shows:

- **A compatible agent keeps the exact record.** The record sent, the record in the answer and the record on disk are
  equal, and the confirmation is the ordinary one.
- **An older agent's save is a save.** One `save-example` request, one new entry, no record, no description. The
  notice begins "Saved" and contains no failure wording.
- **The displayed state agrees with the file.** With the current agent the next replay is named after the sample, as
  the record says. With the agent of `e3160cf` it is named after the kept screen, which has no record.
- **The lost-answer path is corrected.** With the real agent of `e3160cf` and its answer lost, Composer settles, reads
  the project back and reports a save. Before, it said nothing was written and invited a second save under a new id.
- **Nothing is retried, duplicated, rewritten or reconstructed.** One request in every saved case; two only where the
  designer pressed Keep twice after a save that was confirmed not applied.
- **The other guarantees are unchanged.** The change to the read-back judgement adds one case only: "the same screen,
  without the record" moved from "changed" to "saved". The cases I ran on both builds agree.
  A different surface, a different name, an added sentence, a different record and an unrelated entry are all still
  refused, and an absent entry is still "not saved".

## 4. Condition C-A1-2: the warning does not reach the designer

The sentence exists and is correct. Where it is put, a sighted designer does not see it.

**Default build, the production build.** The notice is at the top of the page. Keep is at the bottom of the second
turn, because a replay must be refined before it can be kept.

| Window | Page scrolled | Notice top | Notice inside the window | What is in view and focused |
|---|---|---|---|---|
| 1440 × 900 | 1,279 px | −1,170 px | No | "Saved as “Basic deployment status (demo replay)” ex.chat-1 — it is one of your project's surfaces …" |
| 1280 × 720 | 1,459 px | −1,350 px | No | The same line |
| 390 × 844 | 2,061 px | −1,793 px | No | The same line |

The line in view says saved and nothing more. Scrolling to the top shows the warning (`screens/01`, `02`, `03`;
`p13-notice-in-view.txt`). The notice is a polite live region, so a screen reader should announce it; I did not test
one. The notice's placement is the same at `14af99f`, so this is not new. It is why the warning is not seen.

**Experimental and local-only builds.** The warning is passed as a notice of kind "fact". In that shell a fact is a
six-second toast that shows its first sentence only.

- With the real agent of `e3160cf`: the toast reads "Kept “Deployment status screen”" with a "Project details" button,
  for six seconds. The warning never appears, in any status or alert region, in ten seconds of watching.
- Pressing "Project details" does not show it either.
- With the current agent the toast reads "Kept “Deployment status screen”. It is one of your screens now, in your
  repository."
- I read, and did not run, that the shell says a given fact once per session, so keeping the same name again would
  show nothing.

Evidence: `p12-experimental-connected.txt`, `screens/04`, `05`. Reaching this needs a scripted replay draft in the
experimental workspace, which I got by turning on the blocks beta. From the code, choosing "Example replay" while a
model is available should give one too; I did not run that. The local-only build is the same code; I did not run it.

**After "Check what was saved".** When the answer is lost and the agent cannot be reached to settle, saves pause. On
checking later, with the real agent of `e3160cf`, Composer says "Checked: accepting 'ex.chat-1' was saved." and
nothing about the record. The confirmation runs first and the "Checked" notice replaces it.

**Why a condition and not an observation.**

- The warning is half of this batch, and its purpose is that the loss is not silent. For a sighted designer in the
  production build it still is.
- `A1.md` section 14.2 calls it "a standing notice of the existing kind for facts … not a transient confirmation". In
  the experimental build it is transient and cut short.
- The three new tests check the notice's text. They pass with the notice outside the window.

**Why not a blocker.**

- Nothing false is said. The save is a save, and the file and the display agree.
- Every outcome is the same as or better than `14af99f`.
- The correction is small.

**The smallest correction I would accept.**

1. Default build: say the sentence on the turn's own "Saved as …" line, which is in view and takes focus.
2. Experimental and local-only builds: do not pass it as a fact. Use a notice that stays and shows the whole sentence.
3. Carry the sentence into the "Checked: … was saved" notice when the save is found without its record.
4. Tests: assert the sentence is inside the window, in the default build and in an experimental build, and after a
   later check.
5. Correct the "standing notice" sentence in `A1.md`.

My recommendation is to correct it before the merge, since the pull request is still a draft. If the owner prefers to
merge now, production behaviour is sound, and the condition should close before the experimental workspace is used
with a connected repository.

## 5. Verification and boundaries

| Check | Result | Evidence |
|---|---|---|
| Exact-head CI | Success, first attempt. composer-core 1,018 (was 998). Agent mode 85 (was 82). Every other count is unchanged: Composer 1,320, agent 66, authority 418 and 3 skipped, smoke 83, experimental 810 and 3 skipped, local 59 | `ci-48857924596-extract.txt` |
| Failing first, unit | The head's two new test files against the code of `14af99f`: 9 attribution tests fail on behaviour, 6 pass, and the shared module does not exist. This matches the record | `failing-first-core-at-14af99f.txt` |
| Failing first, browser | The three new agent-mode tests: all pass against my build of `0256a79`. Against my build of `14af99f` the control passes, the second fails on the missing sentence, and the third fails because the turn is not marked as kept | `a1-agent-tests-head-and-14af99f.txt` |
| Test integrity | 23 test titles added, none removed. No line removed from an existing test file. No skip, fixme, only or retries added. No Playwright config changed | `boundaries-static.txt` |
| The PR's own evidence | Its 53-case output is identical to my rerun. Its seven interface results match mine. Its two connected runs match mine | `pr-evidence-compared.txt` |
| Preserved review | The PR's copy of my review is identical to `10de1f1` plus one `PROVENANCE.md`. All 41 hashes verify in the PR's copy | `preserved-review-check.txt` |
| Paths changed since `14af99f` | Six source files and three test files, all in composer-core, the agent's `project.ts`, and Composer's `hosted-build.ts` and `state.tsx` | `boundaries-static.txt` |
| Governance runtime | `r1a-3` at `e3160cf`, `14af99f` and `0256a79` | `boundaries-static.txt` |
| No governance reader | Nothing under compositions, authority, discovery, eligibility, publication, the runner or tasks reads the record or the marker module. Nothing changed under contracts, authority, the runner, renderers, emit, protocol versions, the lockfile, any `package.json` or the workflows | `boundaries-static.txt` |
| Default build | 30 files. +404 bytes against `14af99f`, +3,979 bytes against `main`. 24 of 30 files identical to each; the others are the application chunk and build identifiers. `check-default-artifact`: 30 files clean of 98 markers | `artifact-compare.txt` |
| Experimental and local-only | Each +456 bytes against `14af99f`, in the chunk that holds the changed code. The four runner markers are in the local-only build and in neither other build. "Made from the" is not in the default build | `artifact-compare.txt` |
| `findProbableReplays` | Uses the narrowed comparison. It has no caller outside tests, and its existing tests are unchanged and pass in CI | `boundaries-static.txt` |

## 6. Nonblocking observations

- **N-1. Scripted refinement differs for a first text with a line break** (section 2). Add one test for it and one
  line in the record.
- **N-2. "Did not retain" is also said when the agent stores a different record.** No agent does this today. If the
  answer is then lost, Composer says "nothing was written" although this operation wrote the entry. That wording is
  the existing one for a project found changed, and is the same at `14af99f`.
- **N-3. A matching entry already on disk.** If the same screen without a record already holds the identity, and the
  request never reaches the agent, Composer reports a save with the warning. This follows the existing rule for an
  entry equal to the one intended. At `14af99f` the designer was told to save again under a new id.
- **N-4. Composer shows what the agent answered.** When I altered only the answer, the display disagreed with the
  file until a reload. A real agent's answer describes what it wrote.
- **N-5. A surface with no text and a top-level `id` of its own** is still named as itself after scripted refinement,
  because the refinement overwrites that `id`. This errs toward honesty, and was future refinement 2 in my last
  review. No packaged example is of this kind.

The seven future refinements of my previous review stand as listed there.

## 7. Limits and slips

- Chromium on Linux only. No screen reader. Every draft was a scripted replay; no model was called and no paid
  inference was used.
- I did not rerun the full suites. CI ran them on the exact head.
- I did not run the local-only build in a browser.
- The older-agent runs used the real agent of `e3160cf`, started from that commit. Cases that alter a request or an
  answer are marked as such; they are not what a real agent does.
- Slips in my own work, corrected before I relied on them:
  - My first run of the three agent-mode tests used the repository's config and failed on a browser binary that is
    not installed here. The committed output is from a temporary config that names the installed browser. The
    temporary config is removed.
  - My first CI extract missed the unit-test counts through a wrong pattern. The committed extract is the corrected
    one.
  - My first experimental probe waited on a control that does not exist there and timed out without a result.
  - One screenshot of the experimental toast with the current agent was overwritten by a later run. The text output
    records what it said.
- No implementation code was changed. Nothing was merged, deployed or activated. Badge and F2 were not begun.

## 8. Evidence

In `evidence/`, with hashes of every file in `evidence/SHA256SUMS`:

| File | What it holds |
|---|---|
| `out/p1-attribution-0256a79.txt`, `out/p1-compare-14af99f-0256a79.txt` | The 53 cases at the head, and the comparison with `14af99f` |
| `out/p2-replay-ui-0256a79.txt` | The seven interface cases, and a third generation |
| `out/p3-core-boundaries-0256a79.txt`, `out/p5-agent-0256a79.txt` | Reruns of two earlier probes; identical to `14af99f` |
| `out/p10-marker.txt`, `out/p10b-line-breaks.txt` | The shared marker: differential, where it removes, frozen data, model context; line breaks in packaged examples |
| `out/p11-connected-agent-0256a79.txt`, `out/p11-connected-agent-e3160cf.txt` | Connected Keep, one case per settlement outcome, with each real agent |
| `out/p11-connected-14af99f-build-agent-0256a79.txt` | The same cases on the previous head's build |
| `out/p12-experimental-connected.txt` | The experimental build, connected: what is shown |
| `out/p13-notice-in-view.txt` | Where the notice is when Keep is pressed, at three window sizes, both builds |
| `out/a1-agent-tests-head-and-14af99f.txt`, `out/failing-first-core-at-14af99f.txt` | Failing-first runs |
| `out/boundaries-static.txt`, `out/artifact-compare.txt` | Changed paths, readers, test integrity, artifacts and markers |
| `out/ci-48857924596-extract.txt` | Counts from CI on the exact head |
| `out/pr-evidence-compared.txt`, `out/preserved-review-check.txt` | The PR's correction evidence beside my runs; my previous review as preserved in the PR |
| `scripts/*.txt` | The build script, every probe, and the two adapter extracts from `14af99f`, as text |
| `../screens/` | Six captures: the warning out of view, the same page at its top, a phone, the experimental toast, its details, and the corrected marker case |
