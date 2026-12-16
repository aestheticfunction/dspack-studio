# A6a, S1: final targeted independent acceptance

**Verdict: ACCEPT — ready for product-owner merge authorization.**

S1 is corrected. On the previously reviewed candidate a second import under the same project name left the default
build's disclosure off screen at a phone's width; on the revised candidate every import whose compositions are not
kept brings its disclosure wholly on screen, and nothing else is scrolled. No new defect was found in the correction
or in its immediate regression boundary. There are no blocking or should-fix findings.

This review covers S1 and its regression boundary only. Every other area of A6a stands as accepted in the original
review ([a6a-review/REVIEW.md](../a6a-review/REVIEW.md)). Nothing was implemented, merged, deployed, activated or
released, and the candidate was not modified.

How each statement below is known is marked:

- **observed**: I ran it or measured it myself in this review.
- **source**: read from the code or the diff.
- **CI (read)**: read from the logs of the exact-head CI run.
- **reported**: the candidate's records say so and I did not check it.

## Summary of what was verified

| Question | Result | How known |
|---|---|---|
| The defect exists on `3195e62` | Yes: second same-name import, disclosure 0% on screen at 320 and 390 px | observed |
| The defect is absent on `88f686e` | Yes: 100% on screen for every such import, by pointer and by keyboard | observed |
| Scrolling follows the import, not the words | Yes: the compiled step reads no notice text | source, observed |
| Ordinary, refused and cancelled imports, and opening a project, raise no event | Yes: no scroll call in any of them | observed |
| An event is consumed once and not replayed | Yes, through waiting, scrolling, navigating and reloading | observed |
| The event is never stored | Yes | source, observed |
| Focus is not moved | Yes: never inside the notice | observed |
| Experimental warning unchanged | Yes: records equal field for field on both builds | observed |
| Identities and unrelated records | New identity per import; every other record byte-identical | observed |
| Three intended failing-first cases fail on the old code, guards pass | Yes: 3 failed, 8 passed; experimental 7 passed | observed |
| No accepted assertion removed or weakened | Yes: the test diff has no removed line | source |
| Local regression runs | All pass (section 7) | observed |
| Exact-head CI | Every expected figure matches (section 8) | CI (read) |
| Scope | Four files outside documentation, as expected | observed |
| Default artifact | One application chunk carries the change; no string literal added; 123 of 123 markers effective | observed |
| Production | Still deployment `3b60f0df` serving `a38036ec` at 100% | observed |

## 1. Identities

Checked before the review and again immediately before this verdict; the two records are equal apart from the time
line ([identity/identities-first-check.txt](identity/identities-first-check.txt),
[identity/identities-second-check.txt](identity/identities-second-check.txt)). All **observed**.

| Item | Value |
|---|---|
| Repository | `aestheticfunction/dspack-studio` |
| Pull request | #192: open, draft, not merged; 13 commits |
| Revised candidate | `88f686e9fb2671806a1230b793448ee8de67fa46` (the PR's head and the head of `claude/gallant-archimedes-shjhtg`) |
| Previously reviewed candidate | `3195e62f5a4ccbb76986e812800407579756cca3`, an ancestor of the revised one |
| Main | `4e634939c8ece0b92caf88f51d32eb8d93fca369` (the PR's base and the merge base) |
| Original independent review | `e85a5273a0324c667041961d7a1a1da8cccb8747` on `claude/peaceful-gates-jjh9v8` |
| Preserved review commit | `fdfaaa944eb69d0635a89bbb0db210e66ede7694` |
| Failing-first commit | `c1285e9d62b206397f88de9f82541f038ec50c9e` (the two spec files only) |
| Correction commit | `0caeb3bbbb5e5a3b6b3c93274bb69c826697b5a3` (`composer.tsx` and `state.tsx` only) |
| Later commits | `6749298`, `8ac7ddd`, `88f686e`: documentation only (0 paths outside `docs/`) |
| Exact-head CI | Run 49539439323, `pull_request`, attempt 1, head `88f686e`, success |
| Emitter, generator, runtime | 0.10.0, 0.7.1, r1a-3; lockfile and `packages/` unchanged since main |

## 2. The preserved review and the earlier reviews

All **observed** ([identity/preserved-reviews-check.txt](identity/preserved-reviews-check.txt)).

- The tree of `a6a-review/` is `81affcbc…` at `e85a527`, at `fdfaaa9` and at `88f686e`: identical.
- `fdfaaa9` adds 103 paths, none outside `a6a-review/`. Its patch-id equals `e85a527`'s.
- From a clean extract of the candidate: 103 files, 102 checksum entries, 102 pass, no file unlisted.
- The other 31 review folders are tree-identical to their state at `3195e62`. All 22 checksum files verify in full,
  including the final A5 review (53 files, 52 of 52). Ten older folders carry no checksum file, as before.

## 3. Records read

A6a.md sections 12.1, 15 and 16; roadmap section 7.28; the evidence under `functional/a6a-evidence/s1/`; the pull
request's description. Since `3195e62` the governing records change only in their status lines, the D4 row (the
step now follows the import) and the added sections; section 13's deferrals have no removed line (**observed**, by
diff).

## 4. The correction

### 4.1 What changed (source)

`apps/composer/app/state.tsx` gains a number held in React state, `importDisclosure`, starting at 0. `importProject`
adds one to it in the default build's branch, on the line after it sets the disclosure notice. It is exposed on the
context and is in the context value's dependency list.

`apps/composer/app/composer.tsx` keeps a ref initialised to the current number when the shell mounts. An effect that
depends only on the number returns at once in the experimental build, returns if the number equals the ref, and
otherwise records the number in the ref and calls `scrollIntoView({ block: "nearest" })` on the notice's wrapper. The
import of the disclosure's sentence and the line that matched it are removed.

The compiled step in each default artifact (**observed**, [isolation/isolation.txt](isolation/isolation.txt)):

- `3195e62`: `(null==(e=l.notice)?void 0:e.includes(tT))&&(…scrollIntoView({block:"nearest"}))},[l.notice]`
- `88f686e`: `l.importDisclosure!==f.current&&(f.current=l.importDisclosure,…scrollIntoView({block:"nearest"}))},[l.importDisclosure]`

### 4.2 Each point of the brief

| Point | Finding | How known |
|---|---|---|
| Each successful default import whose compositions are not kept raises a new event | One scroll call on the notice per such import: first, second and third; two files under one name; after a refusal and a cancellation; by keyboard | observed |
| Repeated identical notice text does not suppress scrolling | Second and third same-name imports are 100% on screen at 320 and 390 px | observed |
| The effect no longer matches human-readable text | No text is read in the source or in the compiled chunk; a project name containing the sentence causes no scroll | source, observed |
| Each new event is consumed once | The call count rises by exactly one per populated import | observed |
| Consumed events are not replayed when navigating or remounting | Count unchanged after 1.5 s, after scrolling down in Build, and after visiting Surfaces, Flows and Build. After a reload the count is 0 and the next ordinary import causes no call. The ref starts at the current number on mount | observed; remount by source |
| Ordinary, refused and cancelled imports do not raise the event | No call in any; the page stays where it was | observed |
| The event is transient and never persisted | `useState(0)`; named only in the two files; no stored key or value names it; `sessionStorage` empty | source, observed |
| Experimental warning behaviour unchanged | 0 files changed under `apps/composer/experimental`; the effect returns first in that build; probe records equal on both builds | source, observed |
| No reader, writer, format, wording or governance change | `project-portability.ts` and its test unchanged; no string literal added to the artifact; format still 0.1 | observed |

### 4.3 The event and its notice through the project-opening lifecycle (assessment)

The notice element is shared by every notice; the event belongs to one import. They stay correctly related because
of where each is set:

- `importProject` runs synchronously: it opens the new project (which sets the ordinary "Opened …" notice), then
  replaces that with the disclosure, then raises the event. Nothing follows. React commits these together, so when
  the step runs the wrapper holds the disclosure. **Observed:** at each recorded scroll call the notice read the
  disclosure and Build was open, and the call count rose at populated imports only.
- Anything that later replaces the notice (an ordinary import, opening another project) does not raise the event, so
  the step cannot bring an unrelated notice into view. **Observed:** opening "Earlier work" after a populated import
  shows its ordinary notice, left where it falls, with no call.
- A refused or cancelled import changes neither the notice nor the number. **Observed.**
- The number resets with the page. A reload shows the ordinary notice for the reopened project and causes no call.
  That the disclosure does not survive a reload is D5, accepted for A6a; the persistent report is A6's.

One property worth knowing, not a defect: the step scrolls whatever the wrapper holds at that commit, and does
nothing if the wrapper is not rendered then. Today an import always opens Build, where it is rendered. A future
change that lets an import finish on a view without the notice would consume the event silently; the candidate's
tests 7 and 8 would catch that.

## 5. Independent behavioural evidence

Chromium, reduced motion, each viewport sized from the start in a fresh context. Visibility is the share of the
notice's box inside the viewport, not DOM presence. Scroll calls are counted by wrapping `scrollIntoView` before the
page loads ([probes/README.md](probes/README.md)). Records: [results/probes/](results/probes/). All **observed**.

### 5.1 The original reproduction, reused unchanged

`a6a-review/probes/s1-repro.spec.ts`, run on both builds.

| Viewport | `3195e62`, second same-name import | `88f686e`, second same-name import |
|---|---|---|
| 320 × 640 | Notice at −466.5 to −312: 0% on screen | 11.5 to 166: 100% on screen |
| 390 × 844 | −119.5 to −4: 0% | 11.5 to 127: 100% |

On `3195e62` the records equal the original review's field for field. Screenshots:
[screenshots/](screenshots/) (`s1-previous-*` and `s1-revised-*`, at 320 and 390).

### 5.2 The seven cases, default build, 320 × 640

| # | Case | `3195e62` | `88f686e` |
|---|---|---|---|
| 1 | Same populated file again, same name | Second and third: 0% on screen; 1 scroll call in total | Second and third: 100%; one call each (2, then 3) |
| 2 | A different populated file, same name | 0% | 100% |
| 3 | Ordinary file after a populated one | Ordinary notice, above the screen, no call | The same, to the pixel |
| 4 | Opening another project after a populated import | That project's ordinary notice, no call | The same |
| 5 | Ordinary file whose name contains the sentence | Scrolled into view (a call) | Treated as ordinary: no call |
| 6 | Refused, then cancelled, then populated | Refusal and cancellation: nothing moves. Next populated: 0% | Refusal and cancellation: nothing moves. Next populated: 100% |
| 7 | Populated twice in the experimental workspace | Warning 100% on screen both times | The same; records equal |

At **390 × 844** every row reads the same, with the disclosure at 11.5 to 127 when on screen. At **1440 × 900** (the
control) the disclosure is on screen in both builds for every import and the page does not scroll (0 of 0).

In rows 3 and 4 the ordinary notice sits above the screen on a phone in both builds, exactly as it does for an
ordinary import alone. That is the inherited O6/A8 item, unchanged, and is what "ordinary imports preserve their
previous scroll behaviour" requires here.

### 5.3 Keyboard

With the page's Import button focused and Enter pressed, twelve fresh contexts at each width, two imports each
(`s1-keyboard-repeat-*-listening.json`):

| Build | Width | Choosers opened | Second import's disclosure 100% on screen |
|---|---|---|---|
| `3195e62` | 390, 320 | 24 of 24, 24 of 24 | 0 of 12, 0 of 12 |
| `88f686e` | 390, 320 | 24 of 24, 24 of 24 | 12 of 12, 12 of 12 |

### 5.4 Focus, replay and unrelated notices

- **Focus.** In the default build, after every import focus is on the document body, and after a refusal or
  cancellation it stays on the Import button. It is never inside the notice, on either candidate. In the
  experimental workspace focus goes to Build's heading as before and is never inside the warning.
- **Replay.** Section 4.2, fifth row. After the second import the designer can scroll the disclosure away and it
  stays away.
- **Unrelated notices.** No scroll call was made on any element other than the notice's wrapper (0 across all 24
  measurements at each width, on each candidate). On `88f686e` the count rose only at populated imports; where each
  call's detail was recorded (case 1) the wrapper held the disclosure and Build was open every time.

### 5.5 Identities and records

- Each import adds exactly two records (the new project's flows and vocabulary) and changes exactly two (the project
  list and the last-opened pointer). Earlier entries in the list are byte-identical.
- Three imports of one file under one name give three distinct identities.
- An earlier project's records are byte-identical throughout. A refused or cancelled import leaves storage
  identical.
- Nothing from the compositions section is stored (no probe token found in storage).
- Experimental workspace, with a Sample draft, an Astryx project holding a composition, an earlier import and two
  IndexedDB authority stores: two populated imports leave the nine other local records and both IndexedDB stores
  unchanged.

### 5.6 Experimental workspace

At 320 and 390 px the standing warning is 100% on screen on the first and second same-name import, each time as a
new element, one at a time, with role `status` and polite live setting, and a Dismiss button of 68 × 32 px on
screen. Dismiss by keyboard removes it; a third import raises it again. The three records compare equal between the
two builds apart from the build label and generated identifiers.

## 6. Test integrity and failing first

- **The tests at `c1285e9` (source).** Purely additive: +183 lines in the default spec (five tests under "A6a, S1")
  and +36 in the experimental spec (one guard). No line is removed from any test or Playwright config, and no
  `.skip`, `.only`, `.fixme` or `test.fail` is added. Four per-test timeouts of 90 s are added, each on a new test.
- **Method (observed).** The spec files at `c1285e9` are byte-identical to `88f686e`'s, and the production code at
  `c1285e9` is byte-identical to `3195e62`'s. So the revised specs were run unmodified against `3195e62`'s clean
  artifacts.
- **Result on the old code (observed).** Default: **3 failed, 8 passed**. Experimental: **7 passed**.

| Failing test | Failure | Kind |
|---|---|---|
| 7: the same file imported twice | `toBeInViewport({ ratio: 1 })` received ratio 0 | Behaviour |
| 8: two different files under one name | `toBeInViewport({ ratio: 1 })` received ratio 0 | Behaviour |
| 10: a name containing the P4 sentence is ordinary | Scroll position 218 where 310 was expected | Behaviour |

  No failure is a missing helper or a harness error. The guards pass on the old code: tests 9 (ordinary import and
  opening a project) and 11 (refused or cancelled), and the experimental guard.
- **O4, now better covered.** The original keyboard test still resizes after its import and so cannot detect the
  step. Tests 6, 7 and 8 do.

## 7. Local regression at `88f686e`

All **observed**, the candidate's own tests unmodified with the repository's configs
([results/logs/](results/logs/)).

| Suite | Result |
|---|---|
| Project portability units | 21 of 21 |
| Composer units | 1,517 of 1,517 (92 files). See section 12 for a first run of mine with one failure caused by my own harness |
| Typecheck | Composer clean; every package clean |
| Default A6a browser spec | 11 of 11 |
| Experimental A6a browser spec | 7 of 7 |
| Composer smoke and product (whole suite) | 131 passed, none failed or flaky |
| Experimental specs that import or export projects | 110 passed: A6a 7, blocks provenance 7, blocks 9, beta 16, v4 16, v5 journeys 36, v6a 19 |

Not run locally: the full experimental suite, the local-only suite, the web and agent suites, S3 interop, protocol
P0 and the S3 validators. Those are CI's.

## 8. Exact-head CI, run 49539439323

**CI (read)** from the job logs ([ci/ci-extract.txt](ci/ci-extract.txt)). The job tested the merge of `88f686e` into
`4e63493`; main is the merge base, so that tree is the candidate's.

| Expected | Read from the logs |
|---|---|
| Composer 1,517 | 1,517 passed, 92 files |
| Smoke and product 131 | 131 passed |
| Experimental 932 passed, 5 skipped | 932 passed, 5 skipped |
| Local-only 59 | 59 passed |
| Protocol P0 baseline unchanged | "baseline unchanged" |
| S3 validators passing | MCP 146 (1 n/a), A2UI 166, AG-UI 128, controls ok |
| Hosted-AI-off skipped, not passed | Job `production-hosted-ai-off`: **skipped** |
| Workers Builds passing | Check run "Workers Builds: dspack-studio-composer": success |

Also read: composer-core 1,104; authority 421 with 3 skipped; web 109 with 4 skipped; agent mode 90; no failed,
flaky or did-not-run line; "30 files clean of 123 markers"; "out-local carries all 4 runner markers;
out-experimental carries none".

**Known upstream P0 rows, not regressions:** spec-runner conformance 66 pass and 33 fail (diagnostic 14 and 32);
python-a2ui-core 35 pass, 17 fail, 8 n/a. The baselines' digests are identical at main, `3195e62` and `88f686e`.

**Performance.** Strip 1.09 (limit 1.35). **Overview 1.73** (limit 2.1): above the 1.40 to 1.70 watch range and
below its limit. The watch is preserved as it stands. I did not recalibrate any threshold and did not re-run CI. The
correction adds one effect to the default shell and nothing to the Overview.

## 9. Scope, default artifact and isolation

All **observed** ([isolation/scope.txt](isolation/scope.txt), [isolation/isolation.txt](isolation/isolation.txt)).

**Scope.** 153 paths change between the two candidates: 149 under `docs/` and four outside it.

| File | Lines |
|---|---|
| `apps/composer/app/composer.tsx` | +9, −3 |
| `apps/composer/app/state.tsx` | +13, −1 |
| `e2e/composer-a6a-default.spec.ts` | +183, −0 |
| `e2e/composer-a6a-experimental.spec.ts` | +36, −0 |

Zero files change under `packages/`, the lockfile, any manifest, `.github`, the authority, agent, web and runner
apps, Composer's scripts, library, worker, build config and experimental directory, the reader and its test, the
Playwright configs and the shared test helper. The prepared-gates locks and the protocol baselines are identical at
main and at both candidates.

**Default artifact, `3195e62` against `88f686e`.** 30 files each; 22 byte-identical.

- One application chunk differs: 693,332 to 693,442 bytes (+110). It holds the step shown in section 4.1.
- No string literal is added or removed. The one literal that differs is a stretch of minified code in which a
  variable is named `nz` where it was `nL`.
- Property names that change in count: `importDisclosure` 0 to 5, `useRef` and `useState` +1 each, `current` +2,
  `notice` −2, `includes` −1. Nothing else.
- The seven other differing files (three pages and four small chunks) differ only in the build id, content hashes,
  per-build identifiers, numeric module ids, names chosen by the minifier, and the order of two unchanged modules in
  one chunk ([isolation/small-files.py](isolation/small-files.py) compares them token by token). The two artifacts
  were built in different folders; I did not establish why module ids differ and do not need to: no token of
  application behaviour is among the differences.

**Isolation.**

- The scan script is unchanged. The revised default artifact is clean of all 123 markers.
- Negative control: with every marker written into one scratch file, the scan names 123 of 123. With the
  experimental artifact put in the default's place, the scan fails on 117 markers; the six it does not carry are
  shown effective by the first control. The default artifact was restored and its digest checked.
- The experimental warning's test identifiers, its "Dismiss:" label and its wording are in the experimental and
  local artifacts and absent from the default one.
- The experimental-deploy check passes. The local artifact carries all four runner markers; the experimental one
  carries none.

**Production (read-only).** The Worker's newest deployment is still `3b60f0df`, serving version `a38036ec` at 100%,
read before the review's runs and again before this verdict ([isolation/production.txt](isolation/production.txt)).
Versions uploaded since are previews under branch aliases, including ones for this review branch; none is deployed.

## 10. Finding dispositions

### Blocking

None.

### Should fix

None.

**S1 — resolved.** Reproduced on `3195e62`, absent on `88f686e`, at 320 and 390 px, by pointer and keyboard, with a
desktop control (section 5). The correction is the first of the two the original review proposed.

### Optional (from the original review; none prevents acceptance)

| Item | Disposition now | How known |
|---|---|---|
| O1: `items: []` beside unknown content reads as empty | Recorded in A6a.md section 11 and as Q4 in section 12.1. Reader unchanged, no unit case added. Stands as optional | source |
| O2: the disclosure recognized by its text | **Resolved** by the correction; test 10 pins it | observed |
| O3: experimental warning beside a later same-named ordinary project | Not implemented, by the owner's direction. Left to A6's per-project report | source |
| O4: the keyboard test does not detect the step being off | Unchanged; the step is now covered by tests 6, 7 and 8 | observed |
| O5: records cited the earlier CI run | Addressed. A6a.md records the run at `6749298`; the pull request records the head's run (section 11) | source |

### Inherited (unchanged, not introduced by A6a)

- An ordinary import's notice is above the screen on a phone when Build opens. O6/A8.
- **A notice set to the text it already has does not change the live region.** The second identical disclosure is
  now on screen, but whether a screen reader announces it is not established. This stays under A8. Nothing here is
  assistive-technology validation.
- The default build has no IndexedDB. Two scan markers are no longer carried by the experimental artifact. The
  default build drops block provenance silently (Q5).

### Deferred (unchanged)

Persistent restoration reporting (D5, to A6); A6 proper; P3 and P5; R9; the native shadcn/ui typed input and
table-text binding decisions; the broader portability programme; O6 and A8 with Safari, real iOS and screen-reader
validation; the Overview performance watch; hosted-AI-off, skipped on this pull request. None is authorized here.

### A6 qualifications

A6a.md section 12.1 records all five (**source**): Q1, `status` is inside the content hash; Q2, the hash is over the
parser's output; Q3, a new field on a version-1 record is not backward-compatible; Q4, portable composition content
must stay in `compositions.items`; Q5, the default reader's block-provenance loss. The original review's
qualifications of rows 8 and 11 are recorded in prose beside them. None is implemented or resolved, and none is an
acceptance condition.

## 11. Discrepancies

- **Which CI run the records cite.** A6a.md section 15.8 and roadmap section 7.28 record run 49532327810 at
  `6749298`. The exact-head run for `88f686e` is 49539439323, which the pull request's description records. A commit
  cannot record its own CI, and the three later commits change only documentation, so this is expected. I read
  49539439323 itself.
- **Strip ratio.** 1.02 in the recorded run, 1.09 at the head. Both are far below the 1.35 limit. Overview is 1.73
  in both.
- **The implementer's first local unit run with one unidentified failure** (A6a.md section 15.10) stays as
  disclosed. I did not establish its cause. A lead only, not a conclusion: in my own run one Composer unit test
  failed for a reason I could identify (section 12). That test,
  `experimental/workspace/storage.test.ts` › "no source outside the experimental directory names the workspace
  namespace", walks `apps/composer` and skips only `node_modules`, `.next`, `out`, `out-experimental`, `out-local`
  and `experimental`. Any other folder holding built experimental code makes it fail. Whether a build running beside
  the implementer's unit run created such a folder is not something I tested.

## 12. Harness errors of mine, and limitations

**Harness errors, each corrected before the results above.**

- **A Composer unit failure I caused.** My first unit run gave 1,516 of 1,517. I had placed a copy of `3195e62`'s
  experimental artifact inside `apps/composer` as `out-experimental-prev` for the failing-first run, and the test
  named in section 11 found the experimental namespace in it. With my copies removed: 1,517 of 1,517. Control: the
  one test file fails with the copy put back and passes with it removed
  (`results/logs/unit-storage-with-reviewer-copy.txt`, `…-without-reviewer-copy.txt`). Both logs are kept.
- **A keyboard probe that waited five minutes for a file chooser.** One run of my acceptance probe at 390 × 844 on
  the revised build timed out in the keyboard case and wrote no record. A repeat probe then found no chooser in
  roughly a third of keyboard presses **on both builds** (`s1-keyboard-repeat-*.json` without `-listening`). An
  instrumented run showed the page doing the same thing in hits and misses: a trusted keydown, a trusted click on
  the button, and the page calling `click()` on the file input while the browser considered the user active, 40 of
  40 times (`s1-keyboard-diagnose-revised.json`). The cause was mine: the probe registered its chooser listener in
  the same instant as it pressed the key, and Playwright intercepts a chooser only once a listener is registered.
  With the listener registered when the page is created, as the candidate's own keyboard test does, 96 of 96 presses
  opened the chooser (section 5.3). The 390 × 844 acceptance record is from three later runs that all passed and are
  byte-identical (`results/probes/revised-390-repeats/`); the timed-out log is kept as
  `results/logs/probe-revised-s1-default.txt`. The three repeat runs' own console logs were not saved.
- **Two wrong comparisons in my artifact script.** Its first page comparison missed the build id where pages write
  it inside escaped quotes and reported "DIFFERS (6 lines)"; that line remains in section 1 of
  `isolation/isolation.txt`, explained by section 5 of the same file. A first addendum of mine used masks that were
  too crude and was replaced before recording by the token-by-token comparison.

**Limitations.**

- Chromium only, at emulated sizes, with reduced motion. No Safari, no real iOS device, no screen reader. Those
  obligations stay under A8.
- A real person's keyboard was not used. The keyboard results are from automated key events.
- `3195e62` was not rebuilt; its artifacts are the original review's clean builds, digest-checked.
- The full experimental and local-only suites are CI evidence only.
- The remount case (section 4.2) rests on the source: nothing in ordinary use remounts the shell without reloading
  the page, and a reload was observed.
- Scratch paths in copied logs are replaced with `<scratch>`. The Cloudflare account identifier is not recorded.

## 13. State left behind

- The candidate branch, pull request #192 and production were read only.
- The scratch worktree, the probe copies and the artifact copies are removed.
- This review is committed only to `claude/peaceful-gates-jjh9v8`. No pull request was opened from it.
- A6 proper has not begun.

## 14. Evidence index

| Folder | Holds |
|---|---|
| `identity/` | The two identity checks, the preserved-review check, and their scripts |
| `ci/` | The extract of run 49539439323's logs, with the logs' checksums |
| `isolation/` | Scope by path; the artifact comparison, marker scan and negative controls; the token comparison; production |
| `probes/` | The probes and their README |
| `results/probes/` | Every probe record for both builds, the 390 repeats, and compact summaries |
| `results/logs/` | Failing-first, unit, typecheck and browser suite logs; probe logs, including the timed-out run |
| `screenshots/` | S1 before and after at 320 and 390 px |
| `SHA256SUMS` | Checksums of every other file here |
