# A6a: independent acceptance review

**Verdict: TARGETED REVISIONS REQUIRED.**

One concrete defect remains, in the only behaviour A6a adds to the public default build at a phone's width:

- **S1.** At 320 and 390 px, a file with compositions imported while the disclosure for a same-named import is still
  the page's notice opens Build with the disclosure entirely above the screen. This happens for the same file
  imported again and for a different file saved under the same project name. The step that brings the notice into
  view is keyed on the notice's text, and the text has not changed. Reproduced on the candidate's built default
  artifact (§8.3, §14).

Everything else I was asked to verify holds. The reader's classification is correct and changes nothing else about
an import. Nothing from a compositions section is stored, restored or exported. Every import creates a new identity
and leaves every other record byte-identical. The wording is truthful in both builds. The default artifact differs
from main's only by the disclosure and its scroll step. Isolation, scope and the preserved reviews are intact. The
candidate's failing-first evidence and negative controls reproduce. Exact-head CI matches what was reported.

The correction for S1 is small (§14), and a re-review can be limited to it and its test. I implemented no correction,
did not modify PR #192 or its branch, and did not merge, deploy, activate experimental functionality, enable hosted
AI, release packages or begin A6 proper.

How each claim is marked in this review:

- **observed**: I executed or watched it.
- **source**: I read it in the code but did not observe it running.
- **reported**: the implementer or CI says so. Where I read it from the CI logs myself, it is marked **CI (read)**.

---

## 1. Identities

Checked before the review (`identity/identities-first-check.txt`, 2026-12-15T10:20:34Z) and again before the verdict
(`identity/identities-second-check.txt`, 2026-12-15T10:51:46Z). Every value matched both times; the two records are
identical apart from the time (observed).

| Item | Value | Verified |
|---|---|---|
| Repository | aestheticfunction/dspack-studio | yes |
| Draft PR | #192: open, draft, not merged; 7 commits, 121 changed files | yes |
| Candidate | `3195e62f5a4ccbb76986e812800407579756cca3`, head of `claude/gallant-archimedes-shjhtg` | yes |
| Expected main | `4e634939c8ece0b92caf88f51d32eb8d93fca369`; the merge base with the candidate is the same commit | yes |
| Implementation commit | `4cda6bac61263649228626b92ba3169331280415` | yes |
| Failing-first commits | `140e6b73cf7fb4fee140be3e994701d3dfef2384`, `d84bac99b9e7c654f404a338ae096e660c2500ad` | yes |
| Earlier verified head | `286e442a75ad7e9b63d4b74f2380e505cc620e96`, an ancestor of the candidate. `286e442..3195e62` changes four files, all under `docs/` | yes |
| A5 carry-forward commits | `b4edc434da23679dd022a1a7e2f8037f56b7fde3` (the final A5 review), `cabc9dfe0ee2b54cfa64568de182f428c62ede7e` (A5's closure records) | yes |
| Exact-head CI | run 49459583717: head `3195e62`, pull_request, attempt 1, success. `test` success; `protocol-p0` success; `production-hosted-ai-off` **skipped** | yes |
| Emitter / generator | declared `^0.10.0` / `0.7.1` and `^0.7.1`; the lockfile resolves 0.10.0 / 0.7.1. The inherited alias (gen 0.6.0, emit 0.7.0) is unchanged | yes |
| Composition runtime | `r1a-3` (`packages/composer-core/src/compositions/governance.ts:56`), the same at main | yes |
| Lockfile and `packages/` since main | 0 lines of diff | yes |
| Review branch | `claude/peaceful-gates-jjh9v8`, created from main `4e63493` for this review; it did not exist on the remote before | yes |

The work was done in two detached scratch worktrees (`probes/README.md`). The implementation session's checkout and
branch were not touched.

## 2. A5's closure and the preserved reviews

Recorded in `identity/preserved-reviews-check.txt` (observed).

- `b4edc43` has main as its parent and changes 53 paths, all under `a5-n1-review/`. `cabc9df` changes 10 paths, all
  under `docs/`. From main to `cabc9df` there are 63 changed paths and none outside `docs/`. A5's closure is
  carried forward as documentation only.
- The tree at `cabc9df` equals the tree at `58eb2ef` (the commit it carries forward), and the patch-ids of the two
  pairs are equal (`accd4b3` and `b4edc43`; `58eb2ef` and `cabc9df`).
- `a5-n1-review/` has the same tree (`4aebe45c…`) at `e5a93de`, `accd4b3`, `b4edc43` and the candidate: 53 files.
  From a clean `git archive` extract of the candidate, its 52 checksum entries all pass.
- The candidate holds 31 review folders. The 30 that exist on main have identical trees there. All 21 checksum
  files verify from the clean extract, every entry in each (a5-review 125 of 125, a5-corrections-review 104 of
  104, a5-n1-review 52 of 52, and the eighteen earlier ones). Ten folders carry no checksum file, as before.

## 3. Records read, and PA-1 to PA-4

Read in full: `functional/A6a.md`; functional `ROADMAP.md` §2.1, §7.26, §7.27 and §8; `pilot-a/SAVE-AND-RESTORE.md`;
`d13a/PORTABILITY.md`; the project-import records in `v6/ACCEPTANCE.md` and its A5 closure section; the PR
description; and `functional/a6a-evidence/` (failing-first, negative controls, measurements, screenshots, isolation,
CI).

The product-owner decisions are recorded consistently in A6a.md §2, ROADMAP §7.27 and SAVE-AND-RESTORE.md's status
note (source):

| Decision | As recorded | Correct |
|---|---|---|
| PA-1 | The save-and-restore plan is adopted | yes |
| PA-2 | P1, P2, P4 and P6 are accepted; P3 and P5 are deferred | yes |
| PA-3 | The controls are "Save a copy…" and "Restore a copy…", and belong to A6 | yes |
| PA-4 | A6a ships one release before A6's exporter | yes |

A6a implements P4's reader notice only. P1, P2 and P6 set A6's direction; nothing of them is implemented in the
candidate (§10, §11).

One note on the records, not a defect: A6a.md §10.2 and `a6a-evidence/ci/` record CI run 49453374772 at `286e442`.
The exact-head run 49459583717 at `3195e62` is recorded in the PR description. Both are pull_request runs with the
same results (§9.4).

## 4. Skills read

Read as text from their repositories. Nothing was installed, no script of theirs was run, and no model was invoked
through them. Revisions and the files read are in `identity/skill-revisions.txt`.

| Source | Revision | What it contributed in practice |
|---|---|---|
| gstack | `c2a5f2ad63c39aa79cffdbd7cf749d244db57a16` (1.111.7.0) | **Gate integrity:** the checks in §9.3 for weakened assertions, skips, widened matchers and added timeouts, and the rule that a negative control must be seen to fail. **Evidence gates:** every claim here is marked observed, source, reported or CI (read). **Interaction states:** the list of states walked in §7 and §8 (first, repeated, replaced, dismissed, reloaded, refused, cancelled). **QA rules:** fresh browser context per width, and recording rather than asserting so the same probe runs on the baseline |
| pstack (cursor plugins) | `f99500fad55ea7f3fd1e54fc392364c0762321bc` | **Blast radius:** the default-artifact comparison by string literals and property names in §10. **Test behaviour, not implementation:** S1 was found by asking what the phone test's assertion means for the second import, not by reading the effect. **Attack the premise:** D1's "empty" reading was probed with sibling content (§5.2). **Boundary discipline:** §11 is kept apart from the acceptance conditions |
| tstack | `b4260d887cf22bd26617cdf86847138577d46414` | **Full stop:** the review ends at the verdict; no correction, no second PR, no start on A6 |

The implementer's records name older revisions of gstack and pstack. That is a difference of date, not of method.

## 5. Reader and writer

### 5.1 The production diff (source)

Four production files change:

- `apps/composer/app/project-portability.ts`: `compositionsInFile`, the result's new `compositions` field, the P4
  sentence and the two notice texts. `buildProjectExport` is untouched.
- `apps/composer/app/state.tsx`: after a successful import opens the project, a `present` result replaces the
  default build's notice or raises the experimental build's standing warning (lines 778 to 784). Two new context
  slots, `importWarning` and `dismissImportWarning`.
- `apps/composer/app/composer.tsx`: the default build's bring-into-view effect (lines 147 to 151) and a `ref` on the
  notice's wrapper.
- `apps/composer/experimental/shell/notices.tsx`: the `ImportWarning` component.

`compositionsInFile` is called once, after every existing refusal has had its turn, and reads only the section's
shape. Nothing of the section is returned, so nothing of it can reach storage.

### 5.2 Section shapes (observed)

`probes/reader-probe.test.ts` ran 37 section shapes through `parseProjectImport` on the candidate and on main
(`results/reader/`).

| File's `compositions` | Reading | Notice |
|---|---|---|
| no key (an ordinary 0.1 file) | absent | ordinary |
| `null`, `[]`, `{}`, `{items: []}`, the intended shape with `items: []` | empty | ordinary |
| the intended shape with one or more items; a bare list of items | present | disclosure |
| a string (also an empty one), a number (also 0), `true`, `false` | present | disclosure |
| `[null]`, `[[]]`, `{items: "all"}`, `{items: null}`, `{items: {}}`, `{items: [null]}`, `{items: [{}]}` | present | disclosure |
| `{reference, baseSha256}` with no `items`; `{Items: […]}`; `{definitions: []}`; `{version: 2}` | present | disclosure |
| **`{items: []}` beside other properties**: `drafts: [item]`, `definitions: {…}`, `conversions: […]`, a nested `compositions: [item]`, `reference: "material"`, `note: "x"` | **empty** | **ordinary** |

For all 37 shapes the rest of the result (name, description, vocabulary, flows) is byte-identical, and identical to
main's result for the same file.

**Is D1's empty reading truthful and consistent with the intended format?** Yes, with one limit to record.

- It is consistent. PORTABILITY.md §2's section always has siblings beside `items` (`reference`, `baseSha256`), so
  "an `items` list with nothing in it is no compositions, whatever sits beside it" is the only reading that does
  not warn about an empty section written by A6's own exporter.
- It is truthful about compositions. The notice says "This file has compositions", and by the intended format a
  section with no items has none.
- **It can suppress the warning for content that is not understood.** The six cases in the last row import with the
  ordinary notice, through the page as well (the "items: [] beside drafts" case in
  `results/probes/candidate/default-journey-candidate.json`). The reader is conservative when `items` is missing
  (`{version: 2}` warns) and not when `items` is an empty list beside unknown keys. No unit test pins this case
  either way, and A6a.md §11 records the over-statement for unreadable sections but not this under-statement.

This is not a defect in A6a: no writer produces such a file, and D1 is a recorded decision. It is a constraint on
A6, because this reader ships a release ahead and cannot be changed afterwards for anyone who stays on it: **A6's
format must never carry composition content outside `items`, or beside an empty `items`, without a format-version
change.** Recorded as O1 (§14) and as an input to A6 (§11). I introduced no validator and proposed no change to the
format.

### 5.3 Existing behaviour (observed)

- **Refusals.** 42 refusal cases (unsupported versions, a missing or invalid contract, a missing or unloadable
  profile, invalid journeys, a missing name, and others, each with no section, an empty one and a populated one)
  return the same refusal with the same words on main and on the candidate. The section never changes a refusal.
  Five not-JSON inputs are refused identically.
- **Writer.** `buildProjectExport` returns identical output on main and on the candidate for 8 inputs. It writes
  `composerProjectExport: "0.1"` and never a `compositions` key, including when it is handed one.
- **Round trip.** Importing a file with a section and exporting the result gives the same file as importing it
  without the section.
- **New exports** of the module are only `COMPOSITIONS_NOT_KEPT`, `compositionsInFile`,
  `compositionsNotKeptWarning` and `importedWithoutCompositionsNotice`.
- **No inference.** Nothing reads `finalized`, `contentHash`, `status` or any item field. No approval, finalized
  version, eligibility or authority record is created or implied (source, and observed in §6).

The probe files on disk are not modified by an import: the browser reads the chosen file and the candidate has no
code path that writes one (source). The designer's original file therefore still holds its compositions, as the
notice says.

## 6. Storage and identity

Exercised through the page's own Import button and the browser's file chooser, in both builds
(`probes/default-probe.spec.ts`, `probes/experimental-probe.spec.ts`; records in `results/probes/`). The storage
snapshot is my own (`probes/lib.ts`): every localStorage key and value, and every IndexedDB database, store and
record, with keys exported where the browser allows.

All observed:

- **A successful import** adds exactly `composer.project.flows.<new>` and `composer.project.vocab.<new>`, and changes
  only `composer.projects.v1` (one entry added, every earlier entry byte-identical) and `composer.lastProject.v1`.
  IndexedDB does not change.
- **The same file twice** creates two projects with distinct identifiers and the same name.
- **A file with a section and the same file without it** store identical vocabulary and flows.
- **Nothing from the section is stored.** Four tokens that exist only inside the probe's section (a composition id,
  a content hash, a marker in a definition, an unreadable-section marker) appear in no localStorage value and no
  IndexedDB record after any import, in either build.
- **The kept screen and the journey arrive** and are usable in the imported project.
- **Existing records are byte-identical** after each import: another project's examples, an earlier import's
  vocabulary and flows, appearance, and in the experimental build the Sample's drafts, library and approvals,
  another project's drafts and library, and both IndexedDB authority stores.
- **Refused imports** (10 cases in the default build, 7 in the experimental build) and a **cancelled chooser** leave
  storage byte-identical, show the existing refusal words, and never show the P4 sentence.
- **Experimental Compositions stay unavailable** for the imported project: `compositions-unavailable` with
  `data-reason="source"`, and no composition from the file is named anywhere on the page.
- **Exporting the imported project** writes format 0.1 with the keys `composerProjectExport`, `exportedAt`, `name`,
  `description`, `previewRegistry`, `contract`, `profile`, `flows`. There is no `compositions` key at any depth, no
  token from the section, and no notice that claims anything about compositions.

Storage behaviour and the refusal rows are the same on the baseline (main's default build, and the experimental
build at `d84bac9`).

### 6.1 The candidate's snapshot helper is not vacuous (observed)

`probes/snapshot-probe.spec.ts` compared `e2e/a6a.ts`'s `snapshot` with mine and then tampered behind its back
(`results/probes/candidate/snapshot-*.json`).

- **Coverage.** It holds the same records mine finds. Default build: 7 localStorage keys, among them another
  project's examples and an earlier import's vocabulary and flows. Experimental build: 11 to 13 keys, among them the
  Sample's drafts, library and approvals and another project's drafts and library, and 2 IndexedDB stores with one
  record each, none opaque.
- **Sensitivity.** After a real import the assertion passes. It then fails for each tamper: a space appended to a
  record, a record removed, a project-list entry renamed or removed, a stray key added, appearance changed, a
  Sample record changed, another project's record changed, and each IndexedDB authority record changed.
  `expectUnchanged` fails likewise.
- **By design**, it allows the two navigation keys to change (which view and which project are open).
- **One limit, inherent:** the default build has no IndexedDB databases, so the IndexedDB half of the assertion has
  nothing to hold there. It holds real records in the experimental build.

### 6.2 The candidate's negative controls reproduce (observed)

In the scratch worktree I made the product itself misbehave (`results/negative-controls/scratch-faults.diff`),
rebuilt, and ran the candidate's own specs unmodified (`results/negative-controls/`):

- With other projects' records altered during an import, the default spec's populated-import test fails and names
  the three altered keys.
- With the Sample's drafts record altered during an import, the experimental spec's test fails and names
  `composer.experimental.workspace.drafts`.
- With the bring-into-view step switched off, the default spec's phone test fails at `toBeInViewport` ("viewport
  ratio 0").

Every scratch change was reverted and each artifact restored to its clean digest (`probes/README.md`).

## 7. Disclosure

### 7.1 Words (observed)

Default build, in the import's own notice, replacing the ordinary one:

> Opened “Checkout copy”. This file has compositions; this build does not keep them. This version of Composer
> imported the project without them; it works in this browser. The file you imported still has them; an export from
> this project will not include them.

Experimental build, in a standing warning above the workspace, beside the unchanged "Opened “Checkout copy”" toast:

> This file has compositions; this build does not keep them. This version of Composer imported “Checkout copy”
> without them. The file you imported still has them; an export from this project will not include them.

Each tells the designer the four things required: the file has compositions this build cannot keep; the project was
imported without them; the original file still has them; an export of this project will not carry them on. Each
statement is true of what the build does (§5, §6).

**Unreadable sections** (a string; `items` that is not a list) get the same words. "This file has compositions" can
over-state a section that is merely broken, and A6a.md §11 says so. I judge the wording acceptable: the reader
cannot tell a broken section from one written by a later format, the cost of over-stating is a warning about a file
that lost nothing, and the cost of under-stating is silent loss. The remaining sentences stay true in both cases.

**The ordinary notice is unchanged** when there are no compositions: "Opened “…”. This project was imported; it
works in this browser. Export again to move it on." is identical on main and on the candidate, and the experimental
toast is identical to the baseline's.

### 7.2 Life of the notice, default build (observed)

| Step | What the page shows |
|---|---|
| After the import, across Surfaces, Preview, Flows, Inventory and Create | The disclosure stays |
| Another project is opened | Replaced by that project's "Opened “Other work”…" notice |
| An ordinary file is imported, also one with the same project name | The ordinary notice, naming that import |
| A second file with compositions is imported under another name | The disclosure, naming the second project |
| The project is exported | No export notice; the disclosure still stands |
| The page is reloaded | The ordinary "Opened …" notice. The disclosure is gone (D5, intended) |

The default disclosure never names the wrong import: it is the import's own notice and any later notice replaces
it. Its one failure is S1 (§8.3): when the next import is a populated file under the same name, the text is the
same and the page does not move.

### 7.3 Life of the warning, experimental build (observed)

| Step | What the page shows |
|---|---|
| After the import, across Build, Compositions and Design system, and on Projects | The warning stays |
| Another project is opened | The warning stays, still naming “Checkout copy” |
| An ordinary file under another name is imported | The warning stays, naming “Checkout copy”; the toast names the new project |
| **An ordinary file with the same project name is imported** | **The warning stays and names “Checkout copy”; the open project is the ordinary “Checkout copy”** |
| A second file with compositions is imported | Replaced by a warning naming the second project (one slot) |
| Dismiss, by keyboard or pointer | The warning goes; focus moves to `main#main-content` |
| The same populated file again after dismissal | The warning is raised again |
| The page is reloaded | The warning is gone (D5, intended) |

**Does a warning ever misidentify an import?** It never states anything false: a project named “Checkout copy” was
imported without its compositions in this session. In the one case in bold it cannot be told apart from the open
project, which has the same name and never had compositions. That is recorded as O3 (§14), optional, in the
experimental build only. Persistent, per-project reporting is A6's (D5) and I do not require it here.

**Does it disappear before the designer can reasonably encounter it?** No, apart from S1. In the experimental build
it stands until dismissed, replaced or reloaded. In the default build it is on screen when Build opens for a first
import at every width tested, and stays until another notice replaces it.

## 8. Responsive and accessibility

Each width was opened in a fresh browser context at that width from the start; nothing was resized after an import.
Records: `results/probes/*/default-phone-*.json`, `experimental-phone-*.json`, `results/probes/shots/`. Screenshots
at device scale factor 2 in `screenshots/`.

### 8.1 Default build, first populated import (observed)

| Viewport | Baseline (main) | Candidate |
|---|---|---|
| 320 × 640 | notice at −388.5 to −312, wholly above the screen | 11.5 to 166, wholly on screen |
| 390 × 844 | −61.5 to −4.5, wholly above the screen | 11.5 to 127, wholly on screen |
| 768 × 1024 | on screen, no scroll | on screen, no scroll |
| 1440 × 900 | on screen, no scroll | on screen, no scroll |

The baseline rows reproduce the off-screen default-build notice that D4 addresses, and my figures match the
implementer's `a6a-evidence/measure/` for the candidate (11.5 to 166 at 320; 11.5 to 127 at 390). Their before and
after screenshots show the same thing as mine.

- **Scrolling happens only where needed.** At 768 and 1440 the notice is already in view and the page does not move.
- **Ordinary imports keep their previous scroll.** At 320 and 390 an ordinary import ends at the same scroll
  position, with the ordinary notice above the screen, on the baseline and on the candidate. That off-screen
  ordinary notice is inherited, not introduced, and belongs with O6/A8.
- **Focus is not moved.** It is on `body` after the import, as on the baseline. By keyboard alone the import can be
  reached and made, and the notice is in view afterwards.
- **Scrolling within Build afterwards** does not make the page jump again.
- **No horizontal overflow** at any width.

### 8.2 Experimental build (observed)

The warning is wholly on screen when Build opens at all four widths, with no scroll, on a first and on a repeated
import. Dismiss is 68 × 32 px, wholly on screen, the topmost element at its centre, reachable by keyboard with a
visible focus ring (`solid 2px`), and labelled "Dismiss: This file has compositions; this build does not keep
them." After Dismiss, focus is on `main#main-content`, which is a sensible place: the control that held focus is
gone and the main region is where work continues. After the import itself, focus is on the workspace's title, exactly
as on the baseline; the warning does not take it.

### 8.3 S1: a repeated same-name import leaves the disclosure off screen (observed)

`probes/s1-repro.spec.ts`; records `results/probes/candidate/s1-candidate-320.json` and `-390.json`.

| Second import, while the first disclosure is still the notice | 320 × 640 | 390 × 844 |
|---|---|---|
| The same file again | −466.5 to −312, ratio 0 | −119.5 to −4, ratio 0 |
| A different file (a newer save, more compositions) under the same project name | −466.5 to −312, ratio 0 | −119.5 to −4, ratio 0 |
| A populated file under another name | 11.5 to 166, ratio 1 | 11.5 to 127, ratio 1 |
| The same file again after an ordinary import came between | 11.5 to 166, ratio 1 | 11.5 to 127, ratio 1 |

In the two failing rows the notice's live region records no DOM change at all. `screenshots/s1-candidate-320-2-same-name-again.png`
shows what the designer sees: Build, with no notice on screen. The candidate's own phone assertion
(`toBeInViewport({ ratio: 1 })`) would fail there; its test covers the first import only.

This also answers the question about identifying the warning by its text. The text is used both to recognize the
disclosure and, through the effect's dependency, to decide when to act. The first use can fire for an unrelated
notice (O2, benign). The second fails to fire for a new import that says the same words (S1).

### 8.4 Semantics and automated checks (observed)

- The default notice is a `p` with `role="status"` and `aria-live="polite"`, as every notice in that build is.
- The experimental warning has `role="status"`, `aria-live="polite"` and `data-kind="warning"`.
- axe, with the WCAG 2.2 AA rule sets, reports no violation for the notice, the warning, or either page with them
  shown.

**Not claimed.** These are DOM semantics and Chromium at emulated sizes. Whether a screen reader announces the
disclosure, and how it behaves in Safari and on a real iOS device, are not validated here and remain A8's. One fact
for A8, from the DOM only: when a notice is set to the text it already has, the live region does not change, on the
baseline and on the candidate alike, so there is nothing new for assistive technology to announce. That is
inherited behaviour of every notice in the default build.

## 9. Failing-first evidence and regression

### 9.1 Failing first (observed)

Run at `d84bac9`, which holds the candidate's tests on main's production code (`results/failing-first/`). `d84bac9`
adds only the phone journey to each browser spec over `140e6b7`, so it covers both commits; I did not run `140e6b7`
separately.

| Suite | Result | Kind of failure |
|---|---|---|
| Portability unit tests | 7 failed, 14 passed, of 21 | 4 assertion failures on behaviour (`expected undefined to be 'absent'`, `'empty'`, `'present'`). 3 `TypeError: … is not a function`, where the notice-text helpers do not exist yet |
| Default A6a spec | 3 failed, 3 passed, of 6 | Each failure is the notice-text assertion receiving the old "Export again to move it on" notice. The three that pass are the controls (ordinary, empty, refused and cancelled) |
| Experimental A6a spec | 3 failed, 3 passed, of 6 | Each failure is the missing `notice-import-warning` element. The three that pass are the controls (no section or an empty one, the export writer, refused and cancelled) |

There are no harness errors. Two things to read correctly:

- The three `TypeError` unit failures are missing helpers, not behaviour. The four others are behaviour.
- On the baseline the default phone test fails at the text assertion, before it reaches `toBeInViewport`. That the
  viewport assertion itself is live is shown by the negative control in §6.2, not by the failing-first run.

This matches what was reported (7 of 21; 3 of 6 in each build with the phone journeys).

### 9.2 At the candidate (observed)

| Check | Result |
|---|---|
| Portability unit tests | 21 passed of 21 |
| Composer unit tests | 1,517 passed, 92 files |
| Typecheck, Composer and the whole workspace | clean |
| Default A6a spec | 6 passed |
| Experimental A6a spec | 6 passed |
| Smoke and product suite (`playwright.composer-smoke.config.ts`), whole | 126 passed |

The existing default import and export journeys are part of that suite and pass unchanged, among them "a project
exports to a portable file and imports back", the flows round trip, and "a default build ignores and drops block
provenance". I did not run the full experimental suite or the local-only suite locally; those are CI's (§9.4).

### 9.3 Test integrity (source)

- The two config changes each replace one `testMatch` line with a superset that adds the A6a spec.
- No assertion was removed from an existing test. The only removed lines in test and config files are one import
  line and the two `testMatch` lines.
- No `.skip`, `.only` or `fixme` was added. The added timeouts are per-test `setTimeout` calls on long journeys.
- No commit message carries a CI skip.

Two gaps in the new tests, neither a weakening:

- The default spec's keyboard test visits a phone width by resizing after the import, so it does not detect the
  bring-into-view step being switched off; only the phone test does (§6.2). Recorded as O4.
- No test imports a populated file a second time at a phone's width, which is how S1 escaped.

### 9.4 Exact-head CI (CI, read)

Run 49459583717, read from the job logs (`ci/ci-extract.txt`). The job tested the merge of `3195e62` into
`4e63493`; main is the merge base, so that tree is the candidate's.

| Item | Reported | In the logs |
|---|---|---|
| Composer units | 1,517 passed | 1,517 passed, 92 files |
| composer-core units | 1,104 passed | 1,104 passed, 54 files |
| Smoke and product | 126 passed | 126 passed |
| Experimental | 931 passed, 5 skipped | 931 passed, 5 skipped, of 936 |
| Local-only | 59 passed | 59 passed |
| Protocol P0 | baseline unchanged | "baseline unchanged" |
| S3 validators | passing | MCP 146 pass (1 n/a); A2UI 166 pass; AG-UI 128 pass; controls ok |
| Performance | strip 1.04, Overview 1.65 | ratio strip 1.0364, Overview 1.6496 |

Also in the logs: authority 421 passed and 3 skipped; every other package passes; typecheck clean; S3 interop 190 of
190 checks; web 109 passed and 4 skipped; agent mode 90; agent experimental 10; the default scan "30 files clean of
123 markers"; "out-local carries all 4 runner markers; out-experimental carries none". No failed, flaky or
did-not-run line appears anywhere in the test job's log.

- **Against A5's closure:** Composer units went from 1,506 to 1,517 (the 11 new unit tests), smoke and product from
  120 to 126, experimental from 925 to 931 (6 new browser tests in each). Nothing else moved.
- **Protocol P0's failing rows are upstream and known**, not regressions: spec-runner conformance 66 pass and 33
  fail; python-a2ui-core 35 pass, 17 fail, 8 n/a. The job's verdict is "baseline unchanged".
- **`production-hosted-ai-off` was skipped** on this pull request. Skipped is not passed.
- **Performance:** I recalibrated nothing. Overview at 1.65 stays on the watch list.

## 10. Default artifact and isolation

A6a changes the public default artifact on purpose. Records: `isolation/isolation.txt`,
`isolation/negative-control-full.txt`, `isolation/production.txt`. All observed unless marked.

### 10.1 What changed in the default artifact

Main's default build and the candidate's were both built here from clean worktrees.

- Both have 30 files with the same names once content hashes and the build id are normalized.
- 20 of the 23 files whose names do not carry a hash are byte-identical. The other three (`404.html`, `index.html`,
  `index.txt`) have the same sizes and differ only in the build id and chunk hashes.
- The one chunk that grew is the application chunk: 692,377 to 693,332 bytes.
- String literals present only in the candidate: the P4 sentence; the two sentences that complete the default
  notice; `"present"`; `"nearest"`; one piece of punctuation; and one identifier the minifier renamed. New property names:
  `compositions` and `scrollIntoView`. The compiled effect matches the source with the experimental branch folded away.

That is the compatibility disclosure, the reader's classification and the scroll step, and nothing else.

### 10.2 Isolation

- **The scan is unchanged** (`check-default-artifact.mjs` has the same digest at main and at the candidate) and
  reports "30 files clean of 123 markers".
- **All 123 markers are effective.** With every marker written into a scratch file in the artifact, the unmodified
  scan fails and names 123 of 123. With the experimental artifact put in the default artifact's place, it fails
  with 134 offending lines covering 117 distinct markers; the six it does not find there are the four local-runner
  markers and two inherited ones the experimental artifact does not carry. The artifact was restored to its clean
  digest afterwards.
- **No experimental functionality in the default artifact.** No file contains `notice-import-warning`,
  `notice-import-warning-dismiss`, the experimental warning's wording ("imported “"), `Dismiss: `,
  `compositions-unavailable`, `composition-gallery`, `new-composition-open`, `sim-show`, `agents-view`, the
  workspace storage namespace or any runner marker.
- **One thing it does carry:** the two context slot names `importWarning` and `dismissImportWarning`, in one file.
  They are property names on the shared state object. In the default build the first is always null and nothing
  renders it. They are not markers and are no functionality.
- **Experimental and local-only:** `check-experimental-deploy` passes for configs and artifact; `out-local` carries
  all four runner markers and `out-experimental` none.

### 10.3 Scope (observed)

Ten files change outside `docs/`: the four production files, the unit test, the two browser specs and their shared
helper, and one line in each of two Playwright configs. Nothing changes under `packages/`, the lockfile, any
manifest, `.github/`, the authority, agent or web apps, Composer's scripts, lib or worker, the Next and Wrangler
configs, the composer runner, or `experimental/workspace` and `experimental/blocks`. The prepared-gates lock and the
four protocol baselines have the same digests at main and at the candidate. So there is no authority, runtime,
schema, loader, registry or approval-policy change, and no dependency, manifest, lockfile, workflow or baseline
change.

### 10.4 Production (observed, read-only)

Read from the Worker's deployments before the review and again before the verdict: deployment `3b60f0df`
(2026-12-15T00:48:05Z) serves version `a38036ec` at 100%, which is A5's. Versions `06e28a05` and `a275a9f5` were
uploaded from the candidate's branch as previews and were never deployed. Pushing this review branch may upload
another preview version, as earlier review branches did; that is not a deployment either.

## 11. A6 proper: inputs to its architectural reconciliation

A6a.md §12 was checked row by row against the code at the candidate. Nothing here is an acceptance condition for
A6a, and I designed and implemented none of it. All twelve rows are accurate as far as they go. Six need a
qualification that could otherwise misdirect A6.

| Row | A6a.md §12 says | Confirmed in the code | Qualification for A6 |
|---|---|---|---|
| 1 | A definition carries `status: "draft" \| "approved"`; approved versions are kept as definitions | Yes. `compositions/schema.ts` (the definition and its schema); `experimental/workspace/storage.ts` keeps `versions.approved` as definitions and refuses any there whose status is not `approved` | **`status` is inside the content hash** (observed: flipping it changes `compositionSha256` and not `interactionSha256`; `versions.ts` says so in its own comment). Rows 1 and 6 are therefore one decision, not two. If the travelling form drops or rewrites `status`, its hash is no longer the hash existing approvals pin, and "recomputed and compared on import" must say which form is hashed |
| 6 | `compositionSha256` is the SHA-256 of `JSON.stringify(definition)` as held; there is no canonical form; reordered keys read as tampered | Yes for the function (`compositions/instantiate.ts`), and there is no defined scheme | **The text hashed is the parser's output, not the file's text** (observed, `results/a6-inputs/`). The parser rebuilds each declared object in its schema's key order and fills defaults. For 5 of the 6 packaged definitions the held value differs from the file's text. Reordering a definition's top-level keys in a file does **not** change its hash; reordering keys inside the free-form parts (parameters, data and below) does. So "reordered keys read as tampered" is true only in part, and the hash depends on the schema's shape and the parsing library: a new defaulted field or a reordered schema changes the hash of an unchanged definition. `sha256:loader-json/1` names exactly this form |
| 3 | Records are version 1; validators accept only known keys, so an older build reads a new field as malformed | Yes (`VERSIONS`, `onlyKeys`) | Two consequences the row leaves out. **Malformed is not harmless:** the next write copies the record once to `<key>.preserved` and then overwrites it, so a new field under version 1 is lost from the live record when an older build writes. **A changed envelope version is a different path:** the record reads as "incompatible", is never overwritten, and that kind cannot be saved at all in the older build. A6 chooses between these per record kind |
| 8 | The conversion record holds the composition, the screen, the project's id, the date, the surface digest and A1's source; a conversion naming another project is refused | Yes. Keys `composition`, `screen {id, name}`, `project`, `at`, `surface {form, sha256}`, optional `source` | The check is over the whole record: **one entry naming another project makes every conversion in that project read as malformed**, and a write holding one is refused before writing. A restore must rewrite `project` on every entry before its first write |
| 11 | `importProject` rolls a failed vocabulary or flows write back; block provenance is imported asynchronously with errors swallowed | Yes (`state.tsx` lines 745 to 772) | The provenance import is not awaited and is not part of the rollback, so a project can be listed, opened and announced before its provenance has landed or failed. A6a's notice is raised in that same synchronous step. A restore report must not be composed there |
| 12 | The conversion record carries no report; the plan expects one | Yes. No report field exists and the validator would refuse one | None beyond the row. The discrepancy with SAVE-AND-RESTORE.md §3.1 is real and stated correctly |

The remaining rows are confirmed without qualification:

- **Row 2** (pins): `PIN_FIELDS` is exactly the eight fields listed, and a host accepts only matching pins.
- **Row 4** (binding): an imported project has `source.kind: "imported"`, and `projectContext` gives a context only
  to `source.kind: "reference"` with a reference of `astryx` or `shadcn`. Observed: `data-reason="source"`.
- **Row 5** (writer): it reads the project list, vocabulary, flows and block provenance. Approvals, withdrawals and
  the IndexedDB authority are separate stores.
- **Row 7** (base digests): as stated.
- **Row 9** (promotions): the record keeps `composition`, `block`, `version`, `reference` and `source {surface,
  expansionDigest}`. The row omits `composition` from its list; that is cosmetic.
- **Row 10** (no per-part report): as stated.

**The block-provenance discrepancy** (A6a.md §11) is confirmed. SAVE-AND-RESTORE.md §2 lists block provenance as in
today's file. In the code only the experimental build writes it (`blockProvenanceFor` returns nothing in the default
build) and only the experimental build reads it (the import branch is compiled out of the default build). The
default build's own smoke test asserts that it ignores and drops it. A file that passes through a default build
loses its block provenance silently, with no notice. A6 should decide whether that loss deserves the same
disclosure A6a gives compositions.

**From this review, for A6:**

- The released A6a reader stays silent for `items: []` beside any other content (§5.2). A6's format must keep all
  composition content in `items`, or change the format version.
- The released A6a default build tells a designer once per distinct notice text (S1), and not at all after a
  reload (D5). A6's persistent restoration report should not depend on the notice having been seen.

## 12. Deferrals preserved

Still recorded and unchanged by the candidate (A6a.md §13, ROADMAP §8; source): R9; the shadcn/ui decisions; O6 and
A8, including Safari, real iOS and screen-reader validation; the Overview performance watch (1.65 at this head); P3
and P5; and the A5 review's O2 to O7, I1 to I4 and D1 to D3. A6 proper, A7 and later milestones remain
unauthorized. Nothing in the candidate starts them.

## 13. Reported versus independently verified

| Claim | Status |
|---|---|
| Identities, the A5 carry-forward, the preserved reviews and their checksums | observed |
| The reader's classification, unchanged refusals, unchanged writer, format 0.1 | observed, on main and on the candidate |
| Nothing of the section stored or exported; new identity per import; other records byte-identical | observed, both builds, with my own snapshot |
| The candidate's snapshot helper and negative controls | observed: reproduced at helper level and at product level |
| Notice and warning wording; ordinary notice unchanged | observed, against the baseline |
| Phone-width visibility of a first import; desktop unchanged | observed at 320, 390, 768 and 1440 |
| S1 | observed; the cause is from source |
| axe; roles and live-region attributes | observed (DOM and Chromium only) |
| Screen-reader announcement, Safari, real iOS | **not verified; A8** |
| Failing-first at `d84bac9` | observed. `140e6b7` not run separately |
| Units, typecheck, A6a specs, smoke and product | observed |
| Full experimental suite (931, 5 skipped), local-only (59), web, agent mode, P0, S3 validators, performance | CI (read) |
| Hosted-AI-off | **skipped in CI; not verified by anyone on this PR** |
| Default artifact difference; 123 markers effective; experimental and local-only isolation | observed |
| Production still on A5's version | observed, read-only |
| That an import never modifies the file on disk | source |
| A6a.md §12 against the code | source, with the hash form observed |

## 14. Findings

### Blocking

None. No invariant is violated: no data is lost beyond what is disclosed, nothing is stored or inferred from the
section, and isolation holds.

### Should fix

**S1. A repeated same-name populated import leaves the default disclosure off screen at a phone's width.**

- **Reproduction.** Default build, viewport 320 × 640 or 390 × 844 from the start. Projects, Import, choose a 0.1
  file whose `compositions.items` has an entry. Build opens with the disclosure on screen. Go back to Projects
  without doing anything that changes the notice. Import the same file again, or another file with compositions
  whose project name is the same. Build opens with no notice on screen: the disclosure is at −466.5 to −312 (320)
  or −119.5 to −4 (390). `probes/s1-repro.spec.ts` does this; the candidate's own
  `toBeInViewport({ ratio: 1 })` assertion fails at that point.
- **Source.** `apps/composer/app/composer.tsx` lines 148 to 151: the effect depends on `[state.notice]`.
  `apps/composer/app/state.tsx` line 783 sets the notice to the same string as before, so the dependency does not
  change and the effect does not run. The experimental build avoids this by giving each warning a new `id` (lines
  780 and 781).
- **Impact.** The second import's compositions are dropped exactly as the first's were, and the designer is not
  shown the disclosure for it. Worse than silence, the visible difference between the two imports (a warning the
  first time, none the second) can be read as "this time they were kept". The realistic case is a newer save of
  the same project. It is confined to narrow screens, to a second populated import under the same name, and to the
  first notice still standing; the disclosure is still in the page above the fold. It is the one case where D4's
  own acceptance criterion does not hold, in the public build, in a reader that ships a release ahead of the files
  it warns about.
- **Smallest correction (proposed; I did not build or test it).** Key the bring-into-view step on the import, not
  on the words. In `state.tsx`, count default-build disclosures as `importWarnings` already counts experimental
  ones, expose the count, and add it to the effect's dependencies in `composer.tsx`, so that each populated import
  runs the step once. A one-line alternative is to add the open project's identifier to the dependencies, since
  every import opens a new project; it needs a check that opening an existing project does not scroll. Add one
  phone-width test that imports a populated file twice under the same name and asserts the notice is in the
  viewport the second time, failing first.

### Optional

- **O1. `items: []` beside unknown content reads as empty (§5.2).** Add the limit to A6a.md §11 and the constraint
  to §12 (A6's format keeps composition content in `items`), and one unit case that pins whichever behaviour is
  intended. No reader change is asked for.
- **O2. The disclosure is recognized by its text.** An ordinary file whose project *name* contains the P4 sentence
  triggers the scroll step at a phone's width (observed: the page ends at 255 px instead of 656). Harmless: it
  brings an ordinary notice into view. The event-keyed correction for S1 removes it if the step also stops
  matching on text.
- **O3. Experimental build: the standing warning can sit over a same-named ordinary project (§7.3).** Smallest
  change, if wanted: clear the standing warning when a later import succeeds without compositions, as a later
  populated import already replaces it. Otherwise leave it for A6's per-project report.
- **O4. The default spec's keyboard test does not detect the scroll step being off**, because it resizes after the
  import (§9.3). The phone test covers it; a comment saying so would prevent a false sense of double coverage.
- **O5. The records cite the earlier CI run** (A6a.md §10.2 and `a6a-evidence/ci/` are at `286e442`; §3). If the
  branch is revised for S1, record the new exact-head run in A6a.md itself.

### Inherited (not introduced by A6a)

- At 320 and 390 px an ordinary import's notice is above the screen when Build opens, on main as on the candidate
  (§8.1). O6/A8.
- A notice set to the text it already has does not change the live region (§8.4). A8.
- The default build has no IndexedDB, so byte-identity assertions over IndexedDB hold records only in the
  experimental build (§6.1).
- Two scan markers (`authoring-bar`, "approves each A2UI version separately") are no longer carried by the
  experimental artifact (§10.2). They remain effective if the strings return.
- Block provenance is dropped silently by the default build (§11).

### Deferred (unchanged)

Persistent restoration reporting (D5, to A6); P3 and P5; R9; the shadcn/ui decisions; O6 and A8 with Safari, real
iOS and screen-reader validation; the Overview performance watch; hosted-AI-off, which was skipped on this PR.

## 15. Limitations, discrepancies and my own harness errors

- **Browser.** Chromium only, at emulated sizes, with reduced motion. No Safari, no real device, no screen reader.
- **Not run locally.** The full experimental suite, the local-only suite, the web and agent suites, protocol P0 and
  the S3 validators. Their results are CI's, read from the logs.
- **`140e6b7`** was not run separately from `d84bac9` (§9.1).
- **The baseline's experimental journey** was not run end to end; it cannot proceed without the warning element.
- **The S1 corrections** in §14 are proposals. Neither was built or tested.
- **Harness errors of mine, corrected before the results here:** checksum paths resolved against the wrong base in
  my first preserved-reviews check; two false "leaks" from probe tokens that also occur in the shadcn contract
  (replaced with unique tokens); a toast record that included inline style text; an isolation script that lost its
  own path after `cd` and a hash pattern that missed one chunk name; and five markers that I wrote with escaped
  quotes in the first full negative control, which the scan correctly did not match (re-run with the markers
  written raw: 123 of 123).
- **Evidence paths.** Scratch paths in copied logs are replaced with `<scratch>`. The Cloudflare account identifier
  is not recorded.

## 16. Evidence index

| Folder | Contents |
|---|---|
| `identity/` | `check.sh` and the two identity checks; `preserved.sh` and the preserved-reviews check; skill revisions |
| `probes/` | The probes and their scratch config, with `README.md` on how each was run |
| `results/reader/` | The reader and writer probe, on the candidate and on main |
| `results/probes/candidate/`, `baseline/`, `shots/` | Browser probe records: journeys, refusals, per-width positions, S1, the snapshot comparison |
| `results/unit/`, `results/browser/` | The candidate's own unit tests, typechecks, A6a specs and the smoke and product suite, at `3195e62` |
| `results/failing-first/` | The candidate's tests at `d84bac9` |
| `results/negative-controls/` | The scratch faults and the candidate's specs failing on them |
| `results/a6-inputs/` | What text the content hash follows |
| `results/build/` | The candidate's default build log |
| `ci/` | The extract of run 49459583717, with the digests of the logs as downloaded |
| `isolation/` | Scope, the default-artifact comparison, the marker scan and its full negative control, production |
| `screenshots/` | First populated import in each build at four widths (baseline and candidate for the default build), and S1's first and repeated import, at device scale factor 2 |
| `SHA256SUMS` | sha256 of every other file in this folder |
