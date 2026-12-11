# V6 close, condition C-1: targeted independent acceptance

**Verdict: ACCEPT** for pull request #185 at `c61a24bd4f0c4397cb123decaf7ff253fe858a75`.

C-1 is corrected, and there is no blocking finding. This is a bounded review of one correction. The V6 design, the
product direction and the documented limitations were accepted before it and are not reopened here.

| | |
|---|---|
| Repository | `aestheticfunction/dspack-studio` |
| Pull request | #185, draft, open, mergeable |
| Head reviewed | `c61a24bd4f0c4397cb123decaf7ff253fe858a75` |
| Base | `ed8c481930110d7276941330a884d2a3412465d4`, which is `main` |
| CI on the head | run 48767502400: success, first attempt |
| Previous review | `2efce6c` on this branch (`../v6-final-review/REVIEW.md`), of head `69183f4`: ACCEPT WITH CONDITIONS, one condition, C-1 |
| Compared against | my own build of `69183f4`, the head that review covered |
| Date | 2026-12-11 |

## 1. What changed since the reviewed head

Six commits. Three change something other than documents:

| Commit | Change |
|---|---|
| `a0a795e` | Four C-1 tests added to `e2e/composer-v6-close.spec.ts` (+85 lines) |
| `c5221b4` | The correction, in `apps/composer/experimental/shell/notices.tsx` (+17, -2) |
| `236db0d` | One line added to a test in `e2e/composer-v6c.spec.ts` (section 4) |

The other three are records: my previous review preserved with a provenance note, the close record's new section, and
the two manual scripts.

No line was removed from any test file. No test is skipped, marked to fix, or run alone.

## 2. The correction

The defect: a confirmation notice ("Kept …", "Opened …") is meant to leave after six seconds unless a person is using
it. At `69183f4` it could stay for good. The notice counted the pointer as "on it" whenever the notice was drawn
beneath a pointer that had not moved, and it never withdrew that when it was moved to another place on the page.

The correction is in the confirmation notice only, in two parts:

1. The pointer holds the notice only once it **moves** over it. A notice drawn under a resting pointer is not held.
2. When the notice changes place (joins or leaves the Keep bar), the pointer hold is dropped, and the focus hold is
   kept only if focus is really still inside the notice.

Failure and refusal notices, which stay until dismissed, are a separate component and were not touched.

## 3. C-1 verified

I served my builds of both heads side by side and ran the same script against each, with a real mouse pointer in
Chromium at 1440 × 900 unless stated. Times are from when the notice appeared. The notice's lifetime is 6 s.

### Reproduced at `69183f4`, corrected at `c61a24b`

| Case | `69183f4` | `c61a24b` |
|---|---|---|
| A. Keep a short draft, pointer left where Keep was | still shown at 16 s | gone at 6.1 s |
| B. Two drafts: keep the short one, then show the tall one | joins the bar at 1.5 s, still shown at 16 s | joins the bar at 1.5 s, gone at 6.0 s |
| D. Open a project and describe a screen at once; the first draft is refused | joins the bar at 0.5 s, still shown at 20 s | joins the bar at 0.5 s, gone at 6.0 s |
| L. Pointer on a notice in the bar; a kept screen is then chosen by keyboard, so the bar goes and the notice floats | still shown at 18 s | gone at 5.9 s |
| M. Pointer on a notice in the bar; another draft is then chosen by keyboard, so the notice moves to that bar, under the resting pointer | still shown at 18 s | gone at 5.5 s |
| I. Keyboard focus inside the floating notice while the first draft is being made; the draft arrives and the notice joins the bar | still shown at 20 s | gone at 5.7 s |

A, B and D are the three situations named in the request. L and M test a stale pointer hold across a change of place
in both directions. I tests a stale focus hold. The close record says no way to reach a stale focus hold was found;
case I is one, and the correction's second part covers it.

### Behaviour that had to stay, and did

| Case | `69183f4` | `c61a24b` |
|---|---|---|
| E. Pointer moved onto the notice and kept there 9 s | still shown 15 s after it came | the same |
| E. Pointer then moved off | gone 5.0 s later | gone 4.9 s later |
| G. Tab to the notice's button, wait 8 s | still shown | the same |
| G. Escape | gone; focus back on the project title, where it was | the same |
| H. Focus in the notice 7 s, then moved away | gone 5.9 s later | the same |
| J. 390 px, touch: keep a short draft by tap | gone at 6.1 s | the same |
| K. How it is announced | `role=status`, `aria-live=polite`, same words, focus not taken | the same |

Leaving the pointer or focus restarts the time that was left, as before; it does not dismiss at once.

Failure notices: the six V6a criterion-17 tests pass on my build of the head (section 4). They include "a failure is
not a toast: it stays where it was raised, as an alert" and "a later confirmation never hides an unresolved failure".
The component they cover is unchanged in the diff.

### One observation, not a condition

In case I, when the notice joins the bar while focus is inside it, focus falls to the page body. This is the same at
`69183f4`, so the correction did not cause it. It needs a person to Tab into a notice in the second or two before a
draft arrives. I record it for the existing list of nonblocking observations.

## 4. Test integrity

### The four C-1 tests

| Test | Against my build of `69183f4` | At `c61a24b` |
|---|---|---|
| Keeping a short draft with the pointer | fails: expected 0 notices, found 1 | passes |
| Keeping a short draft with another left, then showing that one | fails: expected 0, found 1 | passes |
| A refused first draft | fails: expected 0, found 1 | passes |
| A pointer moved onto the notice holds it (control) | passes | passes |

This matches the failing-first table in the close record. The three failures are the defect itself, not a timeout or
a missing element. The control passing at both heads is correct: holding under a moved pointer is behaviour to keep.

The tests use a real pointer and wait past the notice's lifetime. They do not shorten the lifetime or reach into the
component.

### The change at `composer-v6c.spec.ts:430`

The first CI run on this branch after the correction (48761902150, on `deafe80`) failed one experimental test of 807.
The fix adds one line to that test and removes none:

```ts
await expect(page.getByTestId(open)).toBeFocused();
```

It is placed after "Back" from an older page. It is an added assertion, the same one the neighbouring 1440 px test
already makes, and it also makes the test wait until the rail has settled.

Why the test failed: after Back, the rail is drawn with its Technical details section closed, and the application
opens it and focuses the link a moment later. The test read "closed", then pressed the section's heading to open it.
If the application opened it between the read and the press, the press closed it again and the link was not visible.

I traced this at 390 px on both builds:

| | `69183f4` | `c61a24b` |
|---|---|---|
| Section closed after Back for | about 27 ms | about 27 ms |
| Then | opens, focus on the link | the same |
| A press on the heading inside that gap | opens it; the deferred focus yields; it ends open with the link shown | the same |

So the window is identical before and after the correction, and has nothing to do with notices. A person cannot read
and then act inside 27 ms; a person pressing during it still gets the section open. The test's race was its own
read-then-press. No application defect is concealed, and the test now checks more than it did.

### Tests I ran

On my build of the exact head, 12 passed: the four C-1 tests, the six V6a criterion-17 notice tests, and the two V6c
tests around line 430. I did not rerun the full suites; CI did, on the same commit.

## 5. CI on the exact head

Run 48767502400, on `c61a24b`, completed with success on its first attempt.

| Suite | Result |
|---|---|
| Composer unit | 1,302 passed |
| composer-core | 949 passed |
| Authority | 418 passed, 3 skipped |
| Web | 109 passed, 4 skipped |
| Default smoke | 81 passed |
| Agent mode | 82 passed |
| Experimental | 807 passed, 3 skipped |
| Local-only | 59 passed |
| `check-default-artifact` | 30 files clean of 98 markers |
| `check-experimental-deploy` | `out-local` carries all 4 runner markers; `out-experimental` carries none |

Experimental was 803 at `69183f4`; the four more are the C-1 tests. The skip counts are unchanged.

## 6. Boundaries

| Check | Result |
|---|---|
| Default artifact, head against `main` | 30 files, same total size; 27 byte-identical; the other three differ only by build identifiers |
| Default artifact, head against `69183f4` | the same: only build identifiers |
| Experimental and local-only artifacts, head against `69183f4` | +178 bytes each, all in the one chunk that holds the notice code; two other chunks differ by a build timestamp only |
| Marker checks on my build of the head | default clean of 98 markers; `out-local` carries all 4 runner markers, `out-experimental` none |
| Paths changed outside documents | `notices.tsx` and the two test files; nothing under authority, runner, agent, packages, catalogs, renderers, emitters or pins |

The correction reaches only the experimental workspace's notice. The default build and the local-only boundary are as
they were.

## 7. The preserved review

| Check | Result |
|---|---|
| `v6-final-review/` on the pull request against my commit `2efce6c` | identical, plus one added file, `PROVENANCE.md` |
| `sha256sum -c evidence/SHA256SUMS` on the pull request's copy | all 91 listed files match |
| The 30 files under `evidence/out/` (a directory the repository ignores) | all present |
| Recovered `evidence/out/` of the three earlier reviews (V5 final, V6b, V6b M1) | 19, 24 and 10 files; none differs from this branch |

`PROVENANCE.md` states the reviewed head, the review commit and how the folder was copied. Its statements agree with
what I found.

## 8. Closure

**Manual scripts.** All seven additions I recommended are in the two scripts:

| Addition | Where |
|---|---|
| C-1 with a real pointer in Safari: short draft, refused first draft, hover control | `V6-SAFARI.md` 6.4 to 6.6 |
| iOS on a real iPhone: toolbar, Move to step, notice with a tap, reload and app switch with an unkept draft, on-screen keyboard against the Keep bar and Inspector sheet, phone on its side | `V6-SAFARI.md` section 9 |
| Storage over days, including a week unused and Private Browsing | `V6-SAFARI.md` section 10 |
| Storyboard strip as a list with an active item | `V6-VOICEOVER.md` 5.7 |
| The walk's step heading as read aloud | `V6-VOICEOVER.md` 6.5 |
| Headings and landmarks in Compositions, Design system, Playground and Agents | `V6-VOICEOVER.md` section 8 |

Both documents still open with "This is a script, not a result", and neither claims to have been run. The iOS section
says the Simulator does not count and the server is not opened to the network. Safari, VoiceOver and a real device
remain Pilot A readiness requirements, unverified by anyone.

**Unchanged by this review:**

- The compact Keep bar (K) stays an accepted limitation.
- N-1 to N-9 stay nonblocking observations. The focus observation in section 3 can join them.
- Project-level Playground and Agents is recorded for functional planning alongside conversion. It is not part of
  this review.

**Optional addition to the Safari script**, not a condition: case I above (Tab into the notice while the first draft
is being made), since it is the one path that exercises the focus half of the correction.

## 9. Findings

| Class | Findings |
|---|---|
| Merge blockers | None |
| Conditions | None. C-1 is closed |
| Nonblocking observations | Focus falls to the page body when a notice joins the bar while focus is inside it (same at `69183f4`) |

## 10. Limits and slips

- Chromium on Linux only. No Safari, no screen reader, no real device. Touch at 390 px is emulated.
- Every model answer came from my own stub on the loopback address. No paid inference.
- I did not rerun the full suites, the visual audit or the architectural review.
- Three of my probe cases did not test what I meant them to, and I do not rely on them:
  - **C** (pointer resting where the bar will be): the notice left on time at both heads, so the pointer was not over
    the notice's row. It distinguishes nothing.
  - **F** (hover, then Keep by keyboard): this raised a new notice rather than moving the hovered one. L and M replace
    it.
  - **N** (my own way of raising a failure notice): it raised no notice at either head. I relied on the V6a
    criterion-17 tests instead.
- The case letters skip some letters because of these replacements. The raw output keeps all of them.
- No implementation code was changed. Nothing was merged or deployed, and the experimental workspace was not
  activated.

## 11. Evidence

In `evidence/`, with hashes in `evidence/SHA256SUMS`:

| File | What it holds |
|---|---|
| `out/p1-abc.txt`, `p1-def.txt`, `p1-gh.txt`, `p1-ijk.txt`, `p1-lm.txt`, `p1-n.txt` | Notice timings, cases A to N, at both heads |
| `out/tests-at-head.txt` | The 12 tests on my build of `c61a24b` |
| `out/c1-tests-against-69183f4.txt` | The four C-1 tests against my build of `69183f4`: 3 fail, 1 passes |
| `out/p2-v6c-gap.txt` | The trace of the rail after Back, at both heads |
| `out/default-and-local-artifact-compare.txt` | Artifact comparisons and marker checks |
| `out/ci-48767502400-extract.txt` | Counts from CI on the exact head |
| `out/ci-48761902150-deafe80-extract.txt` | The one failure in the earlier run |
| `out/provenance-spot-check.txt` | The preserved review and recovered evidence compared |
| `scripts/*.txt` | The build, serving and probe scripts, as text |

Builds: `c61a24b` built for this review; `69183f4` and `main` reused from the previous review's builds. No screenshots
were taken; this round's evidence is timings and test output.
