# A6a: the reader says when a file has compositions this build does not keep

**Authorized** by the owner after A5's closure, as the first step of A6 and nothing more: the compatibility notice for
builds that cannot retain a project's compositions (PORTABILITY.md decision P4). The authorization covers
pre-implementation reconciliation, implementation and tests, local verification, a draft pull request, exact-head CI,
and documentation and evidence. It stops for independent acceptance.

**Not authorized:** a merge, a manual deployment, experimental activation, hosted AI, paid inference, a package release,
authority provisioning, or any part of A6 proper (the composition saver and restorer).

**Status: closed** (section 17). The independent review (`e85a527`, preserved unedited in
[../a6a-review/](../a6a-review/REVIEW.md)) found TARGETED REVISIONS REQUIRED; the owner authorized S1's correction
alone (sections 15 and 16). The final targeted review (`e73be0a`, preserved unedited in
[../a6a-corrections-review/](../a6a-corrections-review/REVIEW.md)) returned ACCEPT. #192 merged as `1f44d45`, pinned to
the accepted head `88f686e`, and is verified on `main` and in production (version `ce724afc`), where the default
artifact changes only as A6a intends. **The notice shipped before A6's writer (PA-4).** The reconciliation (section 4)
found that a truthful disclosure needs no material change to the import interaction or to the format. A6 proper has not
begun; it starts with a separate, read-only architectural reconciliation under its own authorization.

Sections 1 to 14 record the candidate the first review read (`3195e62`), with pointers to section 15 where S1 changed
what they describe; sections 15 and 16 record the S1 round. Both are left as they were.

## 1. Baseline

| | |
|---|---|
| `main` | `4e634939c8ece0b92caf88f51d32eb8d93fca369`, #191's merge, as expected. The remote's `main` is the same |
| Branch | `claude/gallant-archimedes-shjhtg`, started from `4e63493` |
| A5's closure records | Carried in first, as two documentation-only commits cherry-picked in order: `accd4b3` → `b4edc43` (the final review, preserved) and `58eb2ef` → `cabc9df` (A5 accepted, integrated and closed). Every changed path is under `docs/` (63 files). The resulting tree (`35de52b8`) is byte-identical to `58eb2ef`'s; `git diff 58eb2ef cabc9df` is empty |
| The final A5 review (`e5a93de`) | `d1-publication/a5-n1-review/`: 53 files; 52 of 52 checksums. Its tree (`4aebe45c`) equals `e5a93de`'s |
| Every earlier review | All 30 earlier review folders are tree-identical to `main`'s. Each of the 21 that has a checksum file verifies in full (from 16/16 to 129/129). [a6a-evidence/baseline/preserved-reviews.txt](a6a-evidence/baseline/preserved-reviews.txt) |
| Toolchain | Emitter `^0.10.0` and generator `0.7.1` / `^0.7.1`, as declared at `main` and resolved in the lockfile. Not touched |
| Protocol baselines, locks, runtime | `prepared-gates.lock.json` `192d8a82…`; P0 `baseline.json` `f9d40244…`, `baseline.p1a.json` `ec0499f9…`, `baseline.p1b.json` `5e85ef72…`, `baseline.p2b.json` `08247d37…`; `pnpm-lock.yaml` `6ceae105…`. `COMPOSITIONS_RUNTIME_VERSION` is `"r1a-3"`. All are the same at the candidate head as at `main` ([a6a-evidence/baseline/identities.txt](a6a-evidence/baseline/identities.txt)) |
| Install | `pnpm install --frozen-lockfile`: exit 0; lockfile unchanged |
| Unit baseline | Composer 1,506 and `composer-core` 1,104, as at A5's closure |

## 2. The owner's decisions

Taken on SAVE-AND-RESTORE.md section 7's recommendations:

| # | Decision | As taken |
|---|---|---|
| **PA-1** | The plan | **Adopted.** The bounded Pilot A save-and-restore plan, distinct from DSPack portability and design-system repository import |
| **PA-2** | PORTABILITY.md's decisions | **P1, P2, P4 and P6 accepted.** All versions travel as content. The section is additive on 0.1. The reader's notice comes first. Finalized is separated from approved in the model before any restore. **P3 and P5 stay deferred** |
| **PA-3** | The words | **Adopted.** "Save a copy…" in the project chip; "Restore a copy…" on Projects. Export catalog stays a Design system action |
| **PA-4** | Sequencing | **The roadmap's.** A6a's notice ships one release before A6's exporter writes compositions |

These decisions set A6's direction. They authorize A6a only. PA-3's words belong to A6; A6a keeps today's "Import" and
"Export" (section 5).

## 3. What was read, and what was used

**The governing records**, read in full:

- [ROADMAP.md](ROADMAP.md), including section 7.26;
- [../pilot-a/SAVE-AND-RESTORE.md](../pilot-a/SAVE-AND-RESTORE.md);
- [../d13a/PORTABILITY.md](../d13a/PORTABILITY.md);
- [A5.md](A5.md), sections 1, 2 and 15;
- V6's project-management and import records ([../v6/V6.0.md](../v6/V6.0.md), section 9: the project chip, its actions and the notices).

**The code**, read against them:

- `apps/composer/app/project-portability.ts` (the reader and the writer);
- `apps/composer/app/state.tsx` (`importProject`, `openProject`, the notices);
- the two import pages: `app/views/projects-view.tsx` for the default build, `experimental/shell/projects-home.tsx` for the experimental build;
- `app/composer.tsx` (where each build shows a notice);
- `experimental/shell/notices.tsx` (V6a's notices and A1's standing warning);
- `experimental/workspace/project-compositions.tsx` (an imported project's Compositions);
- the workspace's record validators (`experimental/workspace/storage.ts`);
- `composer-core`'s composition hashes (`compositions/instantiate.ts`, `compositions/conversion.ts`);
- the default-artifact scan (`scripts/check-default-artifact.mjs`) and CI (`.github/workflows/ci.yml`).

Where an older description and the merged code differ, the code is recorded (sections 4 and 11).

**External skills, read as text only.** Nothing was installed, no script of theirs was run, and no other model was
invoked through them.

| Source and revision | Skills read | What they changed in practice |
|---|---|---|
| gstack `a95ff956a7d9a0f9f997173087eaaf3e942e334c` (VERSION 1.111.7.0) | `plan-eng-review`, `plan-design-review`, `qa-only`, `review` | **"What already exists" first:** the reconciliation lists the one reader, both import pages and both notice channels before anything new (section 4). **Each failure mode named and tested:** a silent drop, an over-claim, a refusal or cancel that writes, a disclosure off screen. **The design checklist:** empty states are the absent and empty sections; edge cases are unreadable sections, repeat imports and a reload; responsive is 320, 390 and 1440 px; accessibility is specified as role, live region, focus, target size and axe. **Subtraction:** no dialog, no confirmation, no new step (section 5) |
| pstack, `cursor/plugins` `7ec19946f5c1ff5b82155f0b52f60f3c57781abe` | `blast-radius`, `tdd`, `principle-prove-it-works`, `principle-experience-first`, `principle-test-behavior-not-implementation`, `principle-boundary-discipline`, `principle-subtract-before-you-add` | **Blast radius:** every reader path, writer and store the change could reach was listed before code. **Failing first:** tests were committed against the baseline code before any implementation (`140e6b7`, `d84bac9`). **Behaviour, not internals:** tests assert what a designer sees and what is stored, through the browser's own file chooser. **Negative controls:** these show the byte-identity assertions can fail. **Experience first:** the phone-width journey is tested as a person meets it, which is how the off-screen notice was found (section 6, D4). **Boundaries:** the writer, format, refusals and records are untouched |
| tstack `b4260d887cf22bd26617cdf86847138577d46414` | `full-stop`, `file-pr` | **`full-stop`:** stop at the review-ready checkpoint and never merge. **`file-pr`:** the pull request leads with the problem and has a Verification section. Two `file-pr` defaults are overridden: its non-draft advice by the owner's instruction (draft), and its attribution line by this session's rule that no model identifier appears in a commit or pull request |

## 4. Reconciliation, and the section's three readings

### 4.1 What exists, and what A6a adds

| What P4 needs | What exists, reused unchanged | What A6a adds |
|---|---|---|
| **R1.** The reader | `parseProjectImport` (`project-portability.ts`) is the only reader, for both builds, through `importProject` (`state.tsx`). It reads the fields it knows and passes over any other. **So a `compositions` section is dropped in silence today, in both builds.** Shown at baseline by the failing-first browser tests (section 8.2) | It also reports whether the file's `compositions` section holds anything, as `absent`, `empty` or `present`. It reads no definition, and only after every existing refusal |
| **R2.** The import interaction | The default build: Projects, Import, the browser's file chooser, then either a refusal in `import-error` or the project opened in Build. The experimental build is the same through its own Projects home | Nothing. No step, dialog or confirmation is added |
| **R3.** What a person is told after an import | The default build shows one notice paragraph (`role="status"`, `aria-live="polite"`) above the page, kept until the next notice: "Opened “X”. This project was imported; it works in this browser. Export again to move it on." The experimental build (V6a) shows a fact as a toast for six seconds, with its first sentence only, "Opened “X”.", once per project per session | Default build: in the compositions case, the notice's own words change (section 5). Experimental build: a standing warning (section 5) |
| **R4.** Whether a build can keep an imported project's compositions | The default build has no compositions at all. In the experimental build an imported project's Compositions is unavailable (`compositions-unavailable`, `data-reason="source"`): PORTABILITY.md section 2's binding does not exist yet | Nothing. **Neither reader can restore compositions, so both say so**, as PORTABILITY.md section 3 specifies ("the experimental and default builds' readers") |
| **R5.** The writer | `buildProjectExport` writes `composerProjectExport` 0.1, `exportedAt`, name, description, preview registry, contract and profile, and `flows` and `blockProvenance` when they hold something. It never writes `compositions` | Nothing. Tested unchanged (section 8) |
| **R6.** Refusals | A file that is not JSON, not an object, another format version, without a contract or a profile, with a profile that does not load, or with malformed `flows`, is refused with its own words. Nothing is written | Nothing. The section is read after them, so a refused file is refused with the same words, whatever its section holds |
| **R7.** A precedent for a disclosure that stays | A1's C-A1-2: the experimental build's `sourceWarning` channel and `SourceWarning` component (a status that stays until dismissed); the default build said the same thing in its notice | The same pattern, in its own state slot (`importWarning`) and component, because its text and lifecycle differ |
| **R8.** Isolation | The default-artifact scan (123 markers in 30 files); experimental code behind the literal `NEXT_PUBLIC_COMPOSER_EXPERIMENTAL` check, which a default build folds away; the experimental and local-only checks | Nothing changed in any check. The experimental warning's words and component fold away from the default artifact (section 9) |
| **R9.** Does a truthful disclosure need a material change to the interaction or the format? | | **No.** The disclosure is said in the import's existing notice (default) and beside it (experimental). No format field, version, step or stored record is added. **So no stop** |
| **R10.** "The export screen states that older builds drop compositions" (PORTABILITY.md section 3) | | **Not built: it belongs to A6's exporter.** Today's writer writes no compositions, so the sentence would describe something the export does not do |

### 4.2 Absent, empty and present

| The file's `compositions` | Reading | What the person is told | Tested |
|---|---|---|---|
| No such key (every 0.1 file written so far) | `absent` | The import's ordinary notice, unchanged | Unit; both browser specs |
| `null`, `[]`, `{}`, or the specified shape with `items: []` | `empty` | The ordinary notice, unchanged | Unit; both browser specs (all four) |
| The specified shape with at least one item | `present` | The disclosure (section 5) | Unit; both browser specs |
| Something this build cannot read as empty: a string, a number, a non-empty list, an object whose `items` is not a list, or an object with other content and no `items` | `present` | The disclosure | Unit |

**Its relation to the specification.** P4's sentence is "This file has compositions; this build does not keep them."
The plans do not mention empty sections. A section that lists nothing has no compositions, so saying it has some
would be false; it gets the ordinary notice. A section this build cannot read is treated as present, because silence
is the loss P4 exists to prevent. Its contents are unknown, and the conservative reading is that something may be
lost (section 6, D1).

A6's reader validates the section. It refuses a malformed section by name and still imports the project
(PORTABILITY.md section 3). A6a does not refuse anything new, because the same file imported before.

## 5. Where the notice appears, and its words

**The default build.** The notice that follows a successful import, in place of its ordinary "Opened …" text:

> Opened “Checkout copy”. **This file has compositions; this build does not keep them.** This version of Composer
> imported the project without them; it works in this browser. The file you imported still has them; an export from
> this project will not include them.

**The experimental build.** Its "Opened “Checkout copy”." toast is unchanged. Under the bar, a warning in the
workspace's warning style stays until it is dismissed:

> **This file has compositions; this build does not keep them.** This version of Composer imported “Checkout copy”
> without them. The file you imported still has them; an export from this project will not include them. [Dismiss]

Why each part is there:

| Words | Why |
|---|---|
| "This file has compositions; this build does not keep them." | P4's sentence, verbatim, first in both builds |
| "This version of Composer imported the project without them" | Says what happened: a partial import. It never says "restored", "kept", "retained" or "with its compositions". "Build" in P4's sentence is kept. The next sentence says "this version of Composer" because the notice appears in the Build place, where "this build" could be misread |
| "it works in this browser" | Kept from the ordinary notice: the project's local-only standing is unchanged |
| "The file you imported still has them" | The loss is in this browser's copy, not in the designer's file, so keeping the file keeps the compositions |
| "an export from this project will not include them" | **Replaces "Export again to move it on."** In this case that advice would carry the project on without its compositions. This is the one wording change, made because the old text would no longer be true |

**Terminology.** "Import" and "Export" are kept. PA-3's "Save a copy…" and "Restore a copy…" arrive with A6.

**Accessibility.** Both are a status (`role="status"`, `aria-live="polite"`). Neither takes focus; focus stays where the
page can go on from. The experimental warning's Dismiss is a real button. It is named for the sentence it dismisses,
and it returns focus to the main content, as A1's warning does. Its target is at least 24 px on both axes (32 px
measured). axe (WCAG 2.2 AA tags) finds nothing in either.

## 6. Decisions made without explicit guidance

| # | Decision | Why, and the alternative |
|---|---|---|
| D1 | An empty section is no compositions; a section this build cannot read is present | Section 4.2. The alternative, giving the notice for any `compositions` key, would tell a designer that a file with none "has compositions" |
| D2 | The default build changes the import notice's own words in the compositions case, rather than adding a second notice | The default build has one notice slot, and the next notice replaces it. A second message would have had to be a new UI element. The words are the import's own outcome, so they belong in its notice. "Export again to move it on" is dropped only in this case |
| D3 | The experimental build uses a separate standing warning, not its toast | The toast shows only its first sentence and leaves after six seconds, once per project per session, so it would hide the disclosure. A1's C-A1-2 set the precedent for a disclosure that must not leave on its own. The warning is keyed to each import, so importing the same file again announces it again |
| D4 | **The default build brings this notice into view** when Build opens | On a phone the Projects page's Import button is below the fold: 1,303 px down at 390 × 844 and 1,448 px at 320 × 640. Build opens where the page was scrolled to, so the notice at the top of the page was clipped at 390 px and entirely above the screen at 320 px ([a6a-evidence/measure/before-scroll-fix.txt](a6a-evidence/measure/before-scroll-fix.txt)). A disclosure the designer cannot see has not been made. The notice's wrapper is scrolled into view with `block: "nearest"`, so nothing moves when it is already visible, and focus is not moved. **Only this notice does it.** An import without compositions lands exactly where it did (scroll 190 and 588 px, as at baseline), so the ordinary import is unchanged. The experimental build needed nothing: its Import is near the top, and the page never scrolls (section 8.5). **Revised for S1** (section 15.4): the step now follows each such import, not the notice's text |
| D5 | Said on import only; nothing is stored | Storing a disclosure would be a new record, and an import report that survives a reload is A6's (SAVE-AND-RESTORE.md section 3.2). After a reload the project opens with its ordinary notice. The designer's file still has the compositions |
| D6 | Nothing of the section is validated, read into the result, or stored | "Do not attempt to restore composition definitions." The reader inspects only whether the section holds anything |

## 7. Implementation map and commits

| Commit | What |
|---|---|
| `b4edc43`, `cabc9df` | A5's closure records, carried in (section 1). Documentation only |
| `140e6b7` | **Tests, failing first** against the baseline code: 11 unit tests in `project-portability.test.ts`; `e2e/a6a.ts` (shared helpers: a 0.1 file with or without a section, upload through the browser's file chooser, a whole-browser snapshot of `localStorage` and every IndexedDB store, the byte-identity assertion); `e2e/composer-a6a-default.spec.ts` (5 tests); `e2e/composer-a6a-experimental.spec.ts` (5 tests); one line in each Playwright config to include them |
| `d84bac9` | **Tests, failing first**: a phone-width import journey in each spec, from a phone width at the start (section 6, D4) |
| `4cda6ba` | **The implementation** (four source files, +111/−6) |

| File | Change |
|---|---|
| `apps/composer/app/project-portability.ts` | `compositionsInFile(raw)` → `"absent" \| "empty" \| "present"`; the P4 sentence as `COMPOSITIONS_NOT_KEPT`; the two texts (`importedWithoutCompositionsNotice`, `compositionsNotKeptWarning`); `ImportResult` carries the reading. `buildProjectExport` unchanged |
| `apps/composer/app/state.tsx` | After the project is opened, if the reading is `present`: the experimental build raises `importWarning`; the default build sets the import's notice to the disclosure. A new, inert `importWarning` slot in the context. Nothing else in `importProject` changes |
| `apps/composer/experimental/shell/notices.tsx` | `ImportWarning`: a standing warning with Dismiss, above A1's source warning |
| `apps/composer/app/composer.tsx` | The default notice's wrapper is brought into view when it holds the P4 sentence (D4) |

## 8. Evidence: failing first, then passing

### 8.1 Unit tests

| | Result | Record |
|---|---|---|
| Against the baseline code (`140e6b7`) | **7 failed, 14 passed** (21). The 7 failures are all A6a's. Four are real assertion failures: the reading is `undefined` where `absent`, `empty` or `present` was expected. Three fail because the texts they test did not exist yet. The 14 that pass are the file's 10 earlier tests and 4 of A6a's that must hold at baseline: nothing else the import keeps changes, no definition is read, refusals keep their words, and the writer writes no `compositions` | [a6a-evidence/failing-first/unit-against-baseline.txt](a6a-evidence/failing-first/unit-against-baseline.txt) |
| At the candidate | 21 of 21. Composer 1,517 (1,506 + 11), `composer-core` 1,104, every other package as before; typecheck clean | [a6a-evidence/after/unit-all.txt](a6a-evidence/after/unit-all.txt), [typecheck.txt](a6a-evidence/after/typecheck.txt) |

The unit tests cover:

- the four readings;
- that nothing else the import keeps changes (name, description, vocabulary, flows);
- that no definition reaches the result;
- that every malformed file is refused with the same words, whatever its section;
- both texts exactly;
- that neither text says restored, kept, verified or approved;
- that the writer writes exactly its 0.1 fields and never `compositions`, even when handed one.

### 8.2 The browser specs

Both run on the built artifacts, agent-free, through ordinary browser controls. The imports go through the Import
button and the browser's own file chooser, by pointer and by keyboard.

| Test | Baseline | Candidate |
|---|---|---|
| **Default build** (`composer-product`) | | |
| A 0.1 file with no compositions imports as before, through the file chooser: the ordinary notice, a new identity, its kept screen and journey, and every other record byte-identical | passed (the control) | passed |
| An empty section (`null`, `[]`, `{}`, `items: []`) gives the ordinary notice | passed (the control) | passed |
| A file with compositions gives the disclosure, as a polite status, with no over-claim. Also checked: a new identity; nothing of the section stored; kept screen and journey arrive; other projects byte-identical; the project's export has no `compositions`; the same file again is another project; after a reload the disclosure is not repeated | **failed**: the old "Export again to move it on" notice | passed |
| Refused imports (not JSON, format 0.2, malformed journeys, no contract; each with a populated section) show their own words, and a cancelled file chooser imports nothing. None writes anything or says anything about compositions | passed (the control) | passed |
| By keyboard alone at 1440, 390 and 320 px: Tab to Import, Enter, choose; the notice is a status, takes no focus, fits, axe clean | **failed**: the old notice | passed |
| At a phone's width from the start, the notice is fully on screen once Build opens | **failed**: the old notice. Against the candidate before D4: **failed**, viewport ratio 0 | passed |
| **Experimental build** (`composer-experimental`) | | |
| No section, or an empty one: the toast as before, and no warning | passed (the control) | passed |
| A file with compositions: the standing warning. Also checked: a new identity; kept work arrives; nothing of the section stored; the Sample's records, every IndexedDB store and other projects byte-identical; Compositions unavailable for the imported project (`data-reason="source"`); the warning stays across destinations; dismissed by keyboard, focus goes to the main content; after a reload it is not repeated | **failed**: no warning | passed |
| The export writer writes no compositions, from a reference project that has one (checked over every key of the file) | passed (the control) | passed |
| Refused and cancelled imports write nothing and raise no warning | passed (the control) | passed |
| By keyboard at 1440, 390 and 320 px: the warning fits; Dismiss is at least 24 px; axe clean | **failed**: no warning | passed |
| At a phone's width from the start, the warning is fully on screen once Build opens | **failed**: no warning | passed |

Records:

- [failing-first/](a6a-evidence/failing-first/): the baseline runs, the phone tests against the baseline, and the phone test against the candidate before D4;
- [after/browser-default.txt](a6a-evidence/after/browser-default.txt) (6 of 6);
- [after/browser-experimental.txt](a6a-evidence/after/browser-experimental.txt) (6 of 6).

The keyboard tests were flaky in their first form: 1 run in 3 timed out. File-chooser interception is switched on
asynchronously, and a key press can win the race. They now listen from the start. After that fix, five baseline runs
in a row failed on the intended assertion and never on the timeout.

### 8.3 Negative controls

The byte-identity assertions were shown to fail. An uncommitted, temporary change appended one space to other records
during an import:

- default: other projects' records;
- experimental: the workspace's drafts record, which holds the Sample's drafts.

Each was rebuilt and run:

- **default:** the composition test failed, naming three changed keys (another project's vocabulary, flows and examples);
- **experimental:** the composition test failed, naming `composer.experimental.workspace.drafts`.

The change was then removed, with `state.tsx` restored byte for byte, and both artifacts rebuilt.
[a6a-evidence/negative-controls/](a6a-evidence/negative-controls/).

The first form of the default-build tamper named the experimental namespace in a string. The default artifact's own
scan refused that build: the isolation scan works as intended.

### 8.4 Screenshots

All taken at deviceScaleFactor 2 by [a6a-evidence/screenshots/shoot.cjs](a6a-evidence/screenshots/shoot.cjs), on the
built artifacts. Each imports one 0.1 file whose section lists one composition, through the Import button and the
browser's file chooser, at 1440 × 900 and 390 × 844. "Before" is `main`'s code (`4e63493`); "after" is the candidate
(`4cda6ba`).

| Build | Width | Before | After |
|---|---|---|---|
| Default | 1440 | [before-default-desktop-after-import.png](a6a-evidence/screenshots/before-default-desktop-after-import.png): "Opened “Checkout copy”. This project was imported; it works in this browser. Export again to move it on." Nothing says the compositions were dropped | [after-default-desktop-after-import.png](a6a-evidence/screenshots/after-default-desktop-after-import.png): the disclosure in the notice |
| Default | 390 | [before-default-phone-after-import.png](a6a-evidence/screenshots/before-default-phone-after-import.png) | [after-default-phone-after-import.png](a6a-evidence/screenshots/after-default-phone-after-import.png): the disclosure at the top of the screen (D4) |
| Experimental | 1440 | [before-experimental-desktop-after-import.png](a6a-evidence/screenshots/before-experimental-desktop-after-import.png): only the "Opened “Checkout copy”." toast | [after-experimental-desktop-after-import.png](a6a-evidence/screenshots/after-experimental-desktop-after-import.png): the standing warning with Dismiss, and the toast |
| Experimental | 390 | [before-experimental-phone-after-import.png](a6a-evidence/screenshots/before-experimental-phone-after-import.png) | [after-experimental-phone-after-import.png](a6a-evidence/screenshots/after-experimental-phone-after-import.png): the warning wraps within the width |

The Projects page before each import is also kept (`*-projects.png`). It is unchanged: A6a adds nothing to it.

### 8.5 Where the disclosure lands

[a6a-evidence/measure/measure.cjs](a6a-evidence/measure/measure.cjs) imports through a click at 390 × 844, 320 × 640 and 1440 × 900. It records three things: the scroll at the click, the scroll once Build opens, and the notice's edges.

| | 390 × 844 | 320 × 640 | 1440 × 900 |
|---|---|---|---|
| Default, no compositions (unchanged by A6a) | scroll 190; notice top 6.5 | scroll 588; notice above the screen | scroll 0; notice at 109 |
| Default, compositions, before D4 | notice from −52.5 to 63: clipped | notice from −398.5 to −244: **not on screen** | notice at 109 |
| Default, compositions, with D4 | notice from 11.5 to 127 | notice from 11.5 to 166 | notice at 109 (nothing moved) |
| Experimental, compositions | warning from 108 to 251 | warning from 108 to 270 | warning from 69 to 137 |

Records: [before-scroll-fix.txt](a6a-evidence/measure/before-scroll-fix.txt) and [after-scroll-fix.txt](a6a-evidence/measure/after-scroll-fix.txt).

## 9. Scope, governance and isolation

| Check | Result |
|---|---|
| Paths changed since `main`, outside `docs/` | 10 files. Four source files (`project-portability.ts`, `state.tsx`, `composer.tsx`, `notices.tsx`); the unit test file; three new e2e files; one line in each of two Playwright configs |
| Nothing foundational changed | **0 files changed** under `packages/`, the lockfile, every manifest, `.github`, `apps/authority`, `apps/agent`, `apps/web`, the protocol-check baselines, the Wrangler configs, `apps/composer/lib` and `apps/composer/scripts`. No schema, loader, runtime (`r1a-3`), toolchain, lock, approval criterion, discovery, eligibility, governed host or authority change. The isolation scan is unchanged |
| **The default artifact, against `main`'s** | The same 30 files. One application chunk changed (`414.*.js`, 692,377 → 693,332 bytes). The webpack runtime, `index.html`, `404.html` and `index.txt` differ only in the build id, the chunk hashes and Next's per-build keys. The string literals added to that chunk are exactly A6a's: the P4 sentence; " This version of Composer imported the project without them; it works in this browser. "; "The file you imported still has them; an export from this project will not include them."; "Opened “" and "”. "; "absent", "empty", "present" and "compositions" (the reading); "fact"; "nearest" (D4). The one other difference is a minifier's renamed identifier. [a6a-evidence/isolation/default-artifact-string-diff.txt](a6a-evidence/isolation/default-artifact-string-diff.txt) |
| What the default artifact does not carry | The experimental warning's words ("imported “"), its component and test ids (`notice-import-warning`), and its Dismiss label: 0 files. The `importWarning` context slot's name is present, as A1's `sourceWarning` is; it is never set in a default build. No experimental composition authoring, A5 simulation, authority capability or local-runner code: the scan is clean of all 123 markers in 30 files. The counts for `runner` (1) and "local agent" (25) equal `main`'s |
| Experimental and local-only | `check-experimental-deploy.mjs`: configs and artifact pass. `--local-artifact`: out-local carries all four runner markers; out-experimental carries none ([a6a-evidence/isolation/checks.txt](a6a-evidence/isolation/checks.txt)) |
| Approval and records | Neither text claims restoration, retention, verification or approval (unit and browser). Nothing of a section is stored. Every other project's, the Sample's and the device authority's records are byte-identical across an import (browser, with negative controls). Refused and cancelled imports write nothing |

## 10. Regression suites and exact-head CI

### 10.1 Locally

| Suite | Result |
|---|---|
| Unit, every package (`pnpm test`) | Exit 0. Composer 1,517; `composer-core` 1,104; authority 421 (3 skipped); block-bench 305; shadcn renderers 107; agent 66; the rest as before |
| Type checks (`pnpm -r typecheck`) | Exit 0 |
| Builds | Default: 30 files clean of 123 markers. Experimental and local-only: exit 0 |
| Isolation | The three checks pass (section 9) |
| Composer smoke and product (`playwright.composer-smoke.config.ts`) | **126 passed** (smoke 32, product 94), none failed or flaky. At A5's closure: 120, plus A6a's 6. The existing default import and export journeys pass unchanged: "a project exports to a portable file and imports back", "a built surface … reload → export", "flows … round-trip through export/import", and "a default build ignores and drops block provenance" ([a6a-evidence/after/suite-composer-smoke.txt](a6a-evidence/after/suite-composer-smoke.txt)) |
| Composer experimental, A2UI 0.9.1 and 1.0 (`playwright.composer-experimental.config.ts`) | **931 passed, 5 skipped**, none failed or flaky. At A5's closure: 925 and 5, plus A6a's 6. The local V5 budget: strip 1.07, Overview 1.46. That is information only, on this machine; CI's numbers are in section 10.2 ([a6a-evidence/after/suite-composer-experimental.txt](a6a-evidence/after/suite-composer-experimental.txt)) |
| Local-only demonstration (`playwright.composer-local.config.ts`) | **59 passed**, as at A5's closure ([a6a-evidence/after/suite-composer-local.txt](a6a-evidence/after/suite-composer-local.txt)) |

The web suite, the agent-mode suites, S3 interop, protocol P0 and the S3 validators were not run locally. They are
CI's (section 10.2), and A6a changes nothing they exercise outside Composer's import.

### 10.2 Exact-head CI

Draft pull request #192, head `286e442` (the candidate: the implementation `4cda6ba` and its records). CI run
**49453374772**, read from the job logs ([a6a-evidence/ci/](a6a-evidence/ci/)):

| Job | Outcome |
|---|---|
| `test` | **Success**, every step; none failed, none flaky. **Units:** composer-core 1,104; Composer 1,517; authority 421 (3 skipped); block-bench 305; every other package passes; typecheck clean. **S3 interop:** the independent agent, 2 A2UI versions, 8 journeys, 190 of 190 checks. **Browser:** web 109 (4 skipped); smoke and product 126; agent mode 90; **experimental 931 (5 skipped)**, A6a's spec included; local-only 59; against the real agent 10. **Isolation:** the default artifact is clean of 123 markers in 30 files; out-local carries all 4 runner markers and out-experimental none. **V5 budget:** strip 0.99 (limit 1.35); Overview 1.65 (limit 2.1), inside its 1.40–1.70 watch range. Nothing was recalibrated, and CI was not re-run for a better number |
| `protocol-p0` | **Success, "baseline unchanged".** Its known upstream rows remain and are not regressions: spec-runner conformance 66 pass and 33 fail (diagnostic 14 pass, 32 fail); python-a2ui-core 35 pass, 17 fail, 8 n/a. **The S3 validators**, controls ok: MCP 146 pass (1 n/a); A2UI 166 pass; AG-UI 128 pass |
| `production-hosted-ai-off` | **Skipped**, by design on a pull request. Skipped is not passed |
| Workers Builds | **Success**: build `e6058851`, which uploaded version `06e28a05` and did not deploy it. Production still serves A5's version `a38036ec` at 100% (deployment `3b60f0df`), read from the Worker's deployments. Nothing was deployed |

Each commit after `286e442` changes only `docs/`. Its own exact-head CI is reported on the pull request.

## 11. Limitations, discrepancies and observations

**Limitations**

- **Said on import, not kept.** After a reload the project opens with its ordinary notice, and the experimental warning
  is gone. A6's import report survives a reload; A6a's notice does not (D5).
- **The default build's notice is replaced by the next notice**, as every default notice is. The experimental warning
  stays until it is dismissed or the page is reloaded, also when the designer moves to another project. It names its
  project, so it stays true.
- **Announcement.** Both disclosures inherit the existing live-region behaviour. Safari, VoiceOver and real iOS are
  unverified, as for everything before A8.
- **The ordinary "Opened …" notice is still above the screen** after a phone-width import without compositions. That is
  existing behaviour and is unchanged (D4 brings only the disclosure into view). It is recorded for O6/A8.
- An unreadable section is said to be compositions (D1). That can be an over-statement for a file that is broken in
  that one place. It is never a silent loss.
- *Added after the independent review (its O1, section 5.2 there):* a section whose `items` is an empty list reads as
  empty even when other keys beside it hold content, so the reader says nothing for such a file. A6a's own files and
  PORTABILITY.md's format keep composition content in `items`; the constraint this puts on A6 is in section 12.1.

**Discrepancies found and how they were treated** (none is material to A6a):

- The roadmap's A6 row called A6a "the default build's notice". PORTABILITY.md section 3 says the experimental and
  default readers both say it, and the experimental reader cannot keep an imported project's compositions either. Both
  are built; the roadmap row now says so (section 7.27 there).
- SAVE-AND-RESTORE.md section 2 lists block provenance as "In today's file: Yes". Only the experimental build writes and
  reads `blockProvenance`. The default build does neither, and its own smoke test says so: "a default build ignores and
  drops block provenance". This is recorded for A6, not changed.
- SAVE-AND-RESTORE.md's facts are from `f0d1754`. A1's `x-source`, A3's conversion record, A4's data fields and A5 have
  merged since. Their bearing on A6 is in section 12.

**Harness, not repository**

- The installed `@playwright/test` (1.61.1) expects a browser revision this container does not have. Local runs used
  symlinks to the pre-installed browser in a scratch directory. Nothing in the repository was changed for it, and CI
  installs its own.

## 12. Carried into A6 proper (recorded, not implemented)

Read in the code at the candidate head. Nothing below is implemented, and where a specification and the code disagree,
the disagreement is recorded, not resolved.

| # | Consideration | What the code says today | What A6 must decide |
|---|---|---|---|
| 1 | **Finalized content separated from device approval** (P6) | A definition carries `status: "draft" \| "approved"` (`composer-core` `compositions/schema.ts`). The device keeps approved versions as definitions (`versions.approved: CompositionDefinition[]`). Approval records (pins, scenarios) are separate | Exporting a definition "as stored" would put `"status": "approved"` in the file. That contradicts "no approval travels". **A model change is required before restore** (P6, accepted). It touches the definition's schema or its loader's reading of `status`, which A6a's authorization excludes. A6 must name it |
| 2 | **Reapproval and exact-version identity after restoration** | An approval's pins are contract, profile, toolchain (with runtime `r1a-3`), interaction and composition hashes, the composition id, its version and the message version (`PIN_FIELDS`). A host accepts only an approval whose pins match | A restored version arrives unapproved with its number. Any approval is made here, bound to hashes computed here. A different toolchain or runtime on the receiving device means a re-check, as F2 showed |
| 3 | **Existing stored-version compatibility** | Every workspace record is version 1. Validators accept only known keys (`onlyKeys`), so an older build reads a record with a new field as malformed | A binding, a finalized list or an import report is new stored state. Each needs a record kind or version and a stated behaviour in an older build |
| 4 | **Explicit composition binding for imported projects** | An imported project's Compositions is unavailable (`data-reason="source"`) | PORTABILITY.md section 2's `{reference, baseSha256}` binding, set only for `astryx` and `shadcn`, is new state, and the place where Compositions opens for an imported project |
| 5 | **Definition-only export; no authority records** | The writer today reads the project list, vocabulary, flows and block provenance. Approvals, withdrawals, evidence and the per-project IndexedDB authority are separate stores | The saver reads definitions only. It needs a structural assertion over every key, and the case where a composition id equals a connected Sample composition's (PORTABILITY.md section 6) |
| 6 | **Content hashes and their actual canonicalization** | `compositionSha256` is the hex SHA-256 of `JSON.stringify(definition)` as held (`compositions/instantiate.ts`). The conversion digest's form, `sha256:loader-json/1`, says so explicitly: "The same values in another key order are another text, and so another digest." There is no canonical form | "Recomputed and compared on import" must name this form or introduce a canonicalization. Otherwise a file re-serialized by another tool, with keys reordered, reads as tampered. **A material gap in the specification**, for A6 to decide, not resolved here |
| 7 | **Design-system release differences** | Each packaged reference has a base digest. F2 changed shadcn/ui's | Mark every version from a different base, keep Approve unavailable until a check passes here, and never refuse or pass silently (PORTABILITY.md section 3) |
| 8 | **A1 and A3 provenance as non-authorizing metadata** | A1's `x-source` already travels inside the contract's examples. A3's `conversions` record holds the composition, the screen (id and name), the **project's id**, the date, the surface digest and A1's source. Nothing that checks or approves reads it | It travels as provenance and reads "not verified here". The record's `project` field must name the new project: the validator refuses a conversion that names another project |
| 9 | **Unresolved block-promotion gates stay closed** | The `promotions` record keeps block, version, reference and source (surface, expansion digest). The report is re-derived from the block and never stored | A travelling report can only keep a gate closed. Where it cannot be re-derived here, the gate stays closed with its reason |
| 10 | **Partial refusal reporting and persistence** | Today's import either refuses the whole file or imports it; it has no per-part report | A report kept on the project, surviving a reload, naming each refusal (SAVE-AND-RESTORE.md section 3.2). A6a's notice is not it (D5) |
| 11 | **Failure recovery and new-project storage consistency** | `importProject` rolls a failed vocabulary or flows write back (`rmStoredProject`). Block provenance is imported asynchronously, with errors swallowed. A project's compositions live in scoped workspace records and a per-project IndexedDB database; delete removes the project entry first, so an interruption leaves only unreachable records | A restore writes to several stores. It needs a stated order and rollback, so that a listed project is never missing compositions the report says arrived. The block-provenance pattern should not be copied |
| 12 | **Whether the conversion record can supply what the older plan expects** | SAVE-AND-RESTORE.md section 3.1 expects the conversion record to carry "the source screen, its digest and the conversion report". The record carries the screen's identity and digest, but **no report**: A3 re-derives it and never stores it | Either the report travels as a re-derived copy (only an opinion, like `unresolved`), or it is re-derived on the receiving device from the kept screen, which travels in the contract's examples, or it is omitted. **The record as it stands does not meet the plan's expectation.** A6 decides |

### 12.1 Qualifications from the independent review (recorded, not implemented)

The independent review checked the table above against the code (its section 11). It found all twelve rows accurate as
far as they go and qualified several. The owner directed that these be recorded for A6. None is implemented, and
nothing here reconciles one specification with another.

| # | Qualification | Bears on |
|---|---|---|
| Q1 | **`status` is part of the current composition content hash.** Changing a definition's `status` changes its `compositionSha256` (and not its `interactionSha256`). Separating finalized content from device approval and deciding what content identity is are therefore one decision, to be reconciled together: if the travelling form drops or rewrites `status`, its hash is not the hash existing approvals pin | Rows 1 and 6 |
| Q2 | **The hash is taken over the parser's output, not the file's text.** The parser rebuilds each declared object in its schema's key order and fills defaults. Reordering a definition's top-level keys in a file does not change its hash; reordering keys inside the free-form parts (parameters, data and below) can. The hash therefore depends on the schema's shape and the parsing library: a new defaulted field or a reordered schema changes the hash of an unchanged definition. Row 6's "reordered keys read as tampered" is true only in part | Row 6 |
| Q3 | **Adding a field to a version-1 stored record is not necessarily backward-compatible.** An older build classifies the record as malformed, and on its next write copies it once to `<key>.preserved` and then overwrites it, so the new field is lost from the live record. A changed envelope version takes another path: the record reads as incompatible, is never overwritten, and that kind cannot be saved in the older build. A6 chooses per record kind | Row 3 |
| Q4 | **All portable composition content must stay inside `compositions.items`** under the adopted format. The released A6a reader says nothing for a section whose `items` is empty, whatever else the section holds (section 11). A different structure needs a compatibility decision, such as a format version | The format; D1 |
| Q5 | **The default reader's inherited block-provenance loss remains to be addressed separately.** A file that passes through a default build loses its block provenance with no notice (section 11). A6 decides whether that loss deserves a disclosure like A6a's | Section 11's discrepancy |

The review also qualified rows 8 and 11. A single conversion entry naming another project makes every conversion in that
project read as malformed, so a restore must rewrite `project` on every entry before its first write. The block
provenance import is not awaited and is not part of the rollback, so a restore report must not be composed in the step
that raises A6a's notice. Its section 11 and its findings say so in full; they are carried here unchanged.

## 13. Deferrals carried unchanged

- R9's agent-facing input contract, before P4 and external consumption.
- The native shadcn/ui typed-input and shadcn/ui table-text decisions.
- The shared `DiscoveryPanel` refresh.
- OA (with D2), OB, OC, OD, N2, OT, NO1 and NO2.
- O2 to O7; I1 to I4; D1 to D3 (the A5 review's).
- O6/A8: the sticky approval bar over keyboard focus at 360 and 390 px, to be resolved and verified before Pilot A readiness; unannounced guidance and the live region after recovery; Safari, real iOS and VoiceOver.
- The Overview performance watch.
- P3 and P5.
- Every other recorded deferral.

## 14. The review-ready checkpoint

*The checkpoint the independent review read. The current one is section 16.*

A6a is built, verified locally and green in exact-head CI, as draft pull request #192 from
`claude/gallant-archimedes-shjhtg`. It waits for independent acceptance. It is not self-accepted, merged or deployed,
and A6 proper has not begun.

The reviewer may want to look first at:

- the wording (section 5), and D2's replacement of "Export again to move it on";
- the empty and unreadable readings (section 4.2, D1);
- D4, bringing the default notice into view on a phone, which is the one behaviour beyond words;
- the default-artifact comparison (section 9);
- the material gaps recorded for A6 (section 12, items 1, 6 and 12).

## 15. The independent review, and the S1 correction

### 15.1 Authorization and identities

The independent review returned **TARGETED REVISIONS REQUIRED**, with one "should fix" finding, S1, and nothing
blocking. The owner accepted that verdict and every reviewed area other than S1. The owner authorized **S1's minimal
correction, focused regression evidence and documentation only**. Not authorized: reopening A6a's architecture,
redesigning the legacy interface, A6 proper, a merge, a manual deployment, experimental activation, hosted AI, a package
release or self-acceptance. The optional observation O3 (the experimental warning beside a later ordinary import) was
named as not to be implemented.

Verified before any change ([a6a-evidence/s1/isolation/scope.txt](a6a-evidence/s1/isolation/scope.txt) for the head):

| | |
|---|---|
| Draft pull request | #192, from `claude/gallant-archimedes-shjhtg`; working tree clean |
| Reviewed candidate | `3195e62f5a4ccbb76986e812800407579756cca3`, the branch's head on the remote and locally |
| `main` | `4e634939c8ece0b92caf88f51d32eb8d93fca369`, as expected |
| Independent review | `e85a5273a0324c667041961d7a1a1da8cccb8747` on `claude/peaceful-gates-jjh9v8`; its parent is `main`; 103 files, all under `d1-publication/a6a-review/` |
| Reviewed-head CI | Run 49459583717 (the review read it; its section 9.4) |
| Toolchain and runtime | Emitter `^0.10.0`, generator `^0.7.1`, runtime `r1a-3`; unchanged at the corrected head |

### 15.2 The review, preserved

`e85a527` was cherry-picked onto the branch as **`fdfaaa9`**, documentation only, its message saying where it came from.

- **103 files tracked** under `a6a-review/`, none untracked, no path outside the folder.
- **102 of 102 checksums pass** (`sha256sum -c SHA256SUMS`, run on an extract of the commit).
- **The folder's tree equals `e85a527`'s** (`81affcbc…`).
- **Every earlier review is unchanged:** the 31 earlier review folders are tree-identical to `3195e62`'s. All 21 earlier
  checksum files verify in full, each from the folder its paths are written against, as at A6a's baseline (16/16 to
  129/129). [a6a-evidence/s1/isolation/preserved-reviews.txt](a6a-evidence/s1/isolation/preserved-reviews.txt)

### 15.3 S1 reproduced

The review's own probe, `probes/s1-repro.spec.ts`, was run with its `lib.ts` and `review.config.ts` as its README
says, against the default artifact built from `3195e62`'s code. The copies were placed in `e2e/` and the root for the
run and removed afterwards; none was committed. Its records equal the review's (the 390 px record is identical
field for field). [a6a-evidence/s1/reproduction/](a6a-evidence/s1/reproduction/)

| Second import, while the first disclosure is still the notice | 320 × 640 | 390 × 844 |
|---|---|---|
| The same file again | −466.5 to −312, ratio 0 | −119.5 to −4, ratio 0 |
| A different file under the same project name | −466.5 to −312, ratio 0 | −119.5 to −4, ratio 0 |
| A populated file under another name | 11.5 to 166, ratio 1 | 11.5 to 127, ratio 1 |
| The same file after an ordinary import came between | 11.5 to 166, ratio 1 | 11.5 to 127, ratio 1 |

The cause is as the review states. The step that brought the disclosure into view depended on `state.notice`. A
second populated import under the same name sets the notice to the same string, so the dependency does not change
and the step does not run. Build opens where Projects was scrolled to, with the disclosure above the screen.

### 15.4 The correction

The review's proposed approach, as the owner directed: an explicit identity for each disclosure, and the step keyed
on it.

| File | Change |
|---|---|
| `apps/composer/app/state.tsx` | `importDisclosure: number` in the context. It is a count of the default build's imports whose compositions were not kept, raised by one in the same step that sets the disclosure notice (`setImportDisclosure((n) => n + 1)`). It is React state only: never stored, back to 0 on a reload. The experimental build never raises it |
| `apps/composer/app/composer.tsx` | The step runs once for each new value of `importDisclosure`: `useEffect(…, [state.importDisclosure])`, acting only when the value differs from the last one acted on. A ref starts at the value the view mounts with, so an earlier disclosure is never acted on by a later view. The step no longer reads the notice's text, and `COMPOSITIONS_NOT_KEPT` is no longer imported here. `scrollIntoView({ block: "nearest" })` on the same wrapper, focus untouched, as before |

Commits: **`c1285e9`** (tests, failing first), **`0caeb3b`** (the correction: 2 files, +22/−4).

What it does not change:
- the wording, the styling, the notice's role and live region;
- which notice the default build shows, and when it is replaced;
- the experimental warning and its own `importWarnings` id;
- the reader, the writer, the format (0.1);
- every refusal, the project's new identity, and every stored record.

Nothing is persisted: A6a still has no import report.

**Decisions made without explicit guidance**

| # | Decision | Why, and the alternative |
|---|---|---|
| S1-a | A count in the context, not the open project's id | The review offered both. The project's id also changes when an existing project is opened, which is not an import; the count changes only for a disclosure. Raising it where the notice is set ties the identity to the import that caused the notice, not to its words |
| S1-b | Not shared with the experimental build's `importWarnings` | The owner allowed sharing only if it left the experimental behaviour as accepted. Sharing would mean the experimental branch raising, or the default build reading, an identity it does not today. `importWarning`'s own contract says the default build never sets it. Kept apart, the experimental source is unchanged (`apps/composer/experimental/` and the experimental branch of `importProject` are byte-identical to `3195e62`'s) |
| S1-c | The step's ref starts at the value the view mounts with | A view that mounts after a disclosure (a remount, in any future layout) must not scroll for it. This is the owner's "an earlier disclosure event must not scroll a later unrelated page or notice", made structural rather than left to timing |
| S1-d | The live region is not made to re-announce identical words | The review records that a notice set to the text it already has does not change the live region. This is inherited by every default notice (its section 8.4), and it is for A8. S1 concerns what is on screen, and the authorization is S1's minimal correction. Re-announcing would mean remounting or altering the notice element, a change to the notice mechanism. Recorded as a limitation (section 15.10) |
| S1-e | "Left where an ordinary import leaves it" is measured, not assumed | On a phone, Build opens at the smaller of the scroll at the click and Build's own maximum scroll (an ordinary import: 258 of 258 at 390, 623 of 623 at 320, before and after). The tests assert exactly that for every case that must not move |

### 15.5 Failing first, then passing

New tests, in the existing specs, using A6a's helpers and the browser's own file chooser throughout.
**Default build**, a new describe block, at 390 × 844 and 320 × 640, with Projects scrolled to Import first, as a
person reaches it (the test asserts it is below the fold):

| # | Test | On `3195e62`'s code | Corrected |
|---|---|---|---|
| 7 | The same file imported twice (and at 1440 × 900): each a new project, each opening Build with its disclosure wholly on screen, focus not taken; at the desktop width nothing moves | **Fails**: second import, viewport ratio 0 | Passes |
| 8 | Two different files with compositions under one project name (a newer save, with more compositions): each says so, on screen, as its own project; nothing of either section is stored | **Fails**: second import, viewport ratio 0 | Passes |
| 9 | An ordinary import, and then opening an existing project, after a populated import: the page is left where an ordinary import leaves it | Passes (a guard) | Passes |
| 10 | An ordinary file whose project name contains the P4 sentence: nothing is brought into view (review O2) | **Fails**: page at 218 of 310 | Passes |
| 11 | A refused import (format 0.2, with a populated section) and a cancelled chooser, after a populated import: the page does not move, the standing disclosure stays above the screen, nothing is written | Passes (a guard) | Passes |

**Experimental build**, one guard: a second same-name populated import, while the first warning still stands, raises
a new warning (a different element), on screen at both phone widths. Focus is not taken, and only a new project is
written. Passes on `3195e62`'s code and after.

Runs: [failing-first/](a6a-evidence/s1/failing-first/) (default: 3 failed, 8 passed; experimental: 7 passed),
[after/default-spec.txt](a6a-evidence/s1/after/default-spec.txt) (11 of 11) and
[after/experimental-spec.txt](a6a-evidence/s1/after/experimental-spec.txt) (7 of 7). No earlier assertion was
changed or weakened; the six earlier default tests and six earlier experimental tests are untouched. The review's
probe on the corrected build: every row of section 15.3 at ratio 1, focus on the page body
([after/probe/](a6a-evidence/s1/after/probe/)).

**The owner's twelve behaviours, and where each is shown**

| # | Behaviour | Evidence |
|---|---|---|
| 1 | The first populated import shows its disclosure | Tests 6, 7, 8; measurements below |
| 2 | The same file again shows it again | Test 7; the probe's `sameFileAgain` |
| 3 | A different file under the same name shows it | Test 8; the probe's `newerSaveSameName` |
| 4 | Separate project identities | Tests 7 and 8 (`expectOnlyANewProject`, and the two ids differ) |
| 5 | Fully visible at 320 × 640 and 390 × 844 | Tests 7 and 8 (`toBeInViewport({ ratio: 1 })`, and it fits the width); measurements |
| 6 | Desktop appropriate | Test 7 at 1440 × 900: on screen, and the page does not move; measurements (page at 0 of 0) |
| 7 | Focus not stolen | Tests 7 and 8; measurements (focus never in the notice); the probe (focus on the body) |
| 8 | Ordinary imports keep their scroll | Test 9; measurements (an ordinary import lands at 258 of 258 and 623 of 623, before and after) |
| 9 | A name containing the sentence does not scroll | Test 10; measurements (before: 218 of 310 and 255 of 675; after: 310 of 310 and 675 of 675) |
| 10 | Cancel and refusal do not trigger it | Test 11 |
| 11 | The experimental warning unchanged | Its source is byte-identical to `3195e62`'s; its spec 7 of 7 before and after, the new guard included; the experimental import and export specs (section 15.8) |
| 12 | Other projects, the Sample and authority records unchanged | Tests 7, 8 (every earlier entry and every other record byte-identical) and 11 (nothing written); the experimental guard (IndexedDB included); the earlier tests 3 (default) and 2 (experimental: the Sample and another project) |

The event is transient (S1-c, and a reload resets it: the earlier test 3 reloads and sees the ordinary notice). An
earlier event moves no later page: tests 9 and 11.

### 15.6 Measurements and screenshots

[a6a-evidence/s1/shoot-s1.cjs](a6a-evidence/s1/shoot-s1.cjs) imports through the page's own Import button and the
browser's file chooser. It runs at 1440 × 900, 390 × 844 and 320 × 640, each case in a fresh browser context at device
scale factor 2. Records: [before/before.txt](a6a-evidence/s1/before/before.txt) (built from `3195e62`'s code) and
[after/after.txt](a6a-evidence/s1/after/after.txt) (corrected). Notice positions are its top and bottom in the viewport; "page at" is the scroll
once Build opens, of Build's maximum.

| Second import | 390 × 844, before | 390 × 844, after | 320 × 640, before | 320 × 640, after |
|---|---|---|---|---|
| The same file again | page 316 of 316; notice −119.5 to −4, **0 on screen** | page 185 of 316; notice 11.5 to 127, **wholly on screen** | page 734 of 734; notice −466.5 to −312, **0** | page 256 of 734; notice 11.5 to 166, **whole** |
| A newer save, same name | as above, **0** | as above, **whole** | as above, **0** | as above, **whole** |
| An ordinary file after a populated one | page 258 of 258; notice above the screen | **the same** | page 623 of 623; notice above the screen | **the same** |
| *First import only:* an ordinary file named with the sentence | page **218** of 310 (moved) | page 310 of 310 (not moved) | page **255** of 675 (moved) | page 675 of 675 (not moved) |

At 1440 × 900 every case is unchanged: Build cannot scroll (0 of 0) and the notice is at 109, wholly on screen. Focus is
never in the notice, before or after.

Screenshots, first import and then the same file again, at each width:
[before/](a6a-evidence/s1/before/) (`before-390-2-same-file-again.png` and `before-320-…` show Build with no notice
on screen) and [after/](a6a-evidence/s1/after/) (the disclosure at the top of the screen both times). The review's
probe also saved its own pair at each phone width: [reproduction/](a6a-evidence/s1/reproduction/) and
[after/probe/](a6a-evidence/s1/after/probe/).

### 15.7 Scope and isolation

| Check | Result |
|---|---|
| Paths changed since `3195e62`, outside `docs/` | 4: `state.tsx`, `composer.tsx` and the two A6a specs ([scope.txt](a6a-evidence/s1/isolation/scope.txt)) |
| Nothing foundational | 0 files under `packages/`, the lockfile, every manifest, `.github`, `apps/authority`, `apps/agent`, `apps/web`, `apps/composer/lib` and `scripts`, the Wrangler configs and the prepared-gates locks, since `3195e62` and since `main`. The protocol baselines are unchanged since `main`. No schema, loader, runtime, toolchain, dependency, workflow, approval, discovery, eligibility, governed-host or authority change |
| The reader and the writer | `project-portability.ts` is byte-identical to `3195e62`'s: format `0.1`, the writer writes no compositions, nothing of a section is read into the result. The export assertion in test 3 passes |
| The default artifact, against `3195e62`'s | A rebuild of `3195e62` reproduced its recorded chunks byte for byte. Against it, the corrected artifact is the same 30 files, and one application chunk changed (`414.*.js`, +110 bytes). The webpack runtime differs only in that chunk's name; the pages differ only in per-build identifiers and the two chunk names. **No string literal is added or removed.** The property names added are `importDisclosure`, `useState`, `useRef` and `current`; those removed are the step's `notice` and `includes`. The P4 sentence is carried once, as before ([default-artifact-diff.md](a6a-evidence/s1/isolation/default-artifact-diff.md)) |
| The scan | 30 files clean of all 123 markers, unchanged and unweakened |
| The experimental warning stays out of the default artifact | Its words, its test ids and its Dismiss label: 0 files. The shared `importWarning` context key is carried once, as in the reviewed candidate |
| Experimental and local-only | `check-experimental-deploy.mjs`: configs and artifact pass. `--local-artifact`: out-local carries all 4 runner markers; out-experimental carries none ([checks.txt](a6a-evidence/s1/isolation/checks.txt)) |

### 15.8 Regression suites and exact-head CI

**Locally**, on the corrected head's code:

| Suite | Result |
|---|---|
| Portability units (`project-portability.test.ts`) | 21 of 21 |
| Composer units | 1,517 of 1,517 (see section 15.10 for a first run with one failure under load) |
| Composer typecheck | Exit 0 |
| Builds | Default (scan clean), experimental and local-only: exit 0 |
| A6a specs | Default 11 of 11; experimental 7 of 7 |
| Composer smoke and product | **131 passed** (smoke 32, product 99), none failed or flaky: the reviewed 126 and the 5 new tests. The default import and export journeys pass unchanged: "a project exports to a portable file and imports back", "a built surface … reload → export", "flows … round-trip through export/import", "a default build ignores and drops block provenance" ([after/suite-composer-smoke.txt](a6a-evidence/s1/after/suite-composer-smoke.txt)) |
| Composer experimental, the specs that import or export projects | **110 passed**, none failed or flaky. They are `composer-a6a-experimental`, `composer-blocks-provenance`, `composer-blocks`, `composer-beta`, `composer-v4`, `composer-v5-journeys` and `composer-v6a` ([after/suite-composer-experimental-import-export.txt](a6a-evidence/s1/after/suite-composer-experimental-import-export.txt)). The whole experimental suite is CI's |
| Local-only demonstration (`playwright.composer-local.config.ts`) | **59 passed**, as at the reviewed candidate, none failed or flaky. Finished after `6749298` was made, on the same code ([after/suite-composer-local.txt](a6a-evidence/s1/after/suite-composer-local.txt)) |

**Exact-head CI.** Draft pull request #192 at **`6749298`**, the corrected candidate: the correction `0caeb3b` and its
records. Run **49532327810**, read from the job logs
([a6a-evidence/s1/ci/](a6a-evidence/s1/ci/)):

| Job | Outcome |
|---|---|
| `test` | **Success**, every step; no failed, flaky or did-not-run line in the log. **Units:** composer-core 1,104; Composer 1,517 (92 files); authority 421 (3 skipped); block-bench 305; shadcn renderers 107; agent 66; every other package passes; typecheck clean. **S3 interop:** the independent agent, 2 A2UI versions, 8 journeys, 190 of 190 checks. **Browser:** web 109 (4 skipped); **smoke and product 131** (the reviewed 126 and the 5 new); agent mode 90; **experimental 932 (5 skipped)** (the reviewed 931 and the 1 new guard), at A2UI 0.9.1 and 1.0; local-only 59; against the real agent 10. **Isolation:** "check-default-artifact: 30 files clean of 123 markers"; "out-local carries all 4 runner markers; out-experimental carries none". **V5 budget:** strip 1.02 (limit 1.35); **Overview 1.73** (limit 2.1), its counts exactly as recorded. That is above the 1.40 to 1.70 watch range and below its limit. The figure moves between runners: 1.65 at the reviewed head, and 1.59 to 1.77 across A5's runs. A6a's correction touches the default build's import notice, which this measure does not exercise. The watch is kept, nothing recalibrated, and the run was not repeated for a better figure |
| `protocol-p0` | **Success, "baseline unchanged".** Its known upstream rows remain and are not regressions: spec-runner conformance 66 pass and 33 fail (diagnostic 14 pass, 32 fail); python-a2ui-core 35 pass, 17 fail, 8 n/a; the other suites pass with controls ok. **The S3 validators**, controls ok: MCP 146 pass (1 n/a); A2UI 166 pass; AG-UI 128 pass |
| `production-hosted-ai-off` | **Skipped**, by design on a pull request. Skipped is not passed |
| Workers Builds | **Success**: build `ccb4ea04` uploaded version `c96ca80d` under the branch's alias, and did not deploy it. Production still serves A5's version `a38036ec` at 100% (deployment `3b60f0df`), read from the Worker's deployments after the run |

Each commit after `6749298` changes only `docs/`. Its own exact-head CI is reported on the pull request.

### 15.9 The review's observations and qualifications, retained

| Item | Treatment in this round |
|---|---|
| D1 to D6 | Retained, as accepted and qualified by the review. D4 is revised for S1 only: its step now follows the import (section 15.4) |
| O1 (`items: []` beside unknown content reads as empty) | Recorded: section 11 (the limit) and section 12.1, Q4 (the constraint on A6). No unit case was added and the reader is unchanged; neither is in S1's authorization |
| O2 (the disclosure recognized by its text) | Resolved by S1's correction, as the review anticipated: the step reads no text. Test 10 |
| O3 (the experimental warning beside a later same-named ordinary project) | **Not implemented**, as the owner directed. Left for A6's per-project report |
| O4 (the keyboard test does not detect the step being off) | Unchanged; that test is not edited. The step is covered by test 6 and by tests 7 and 8, which fail when it does not run (section 15.5) |
| O5 (records cited the earlier CI run) | This section records the corrected head's own CI, in A6a.md itself |
| Inherited: an ordinary import's notice above the screen on a phone | Unchanged (test 9 pins it as it is). O6/A8 |
| Inherited: a notice set to the text it already has does not change the live region | Unchanged. A8 (S1-d) |
| Inherited: no IndexedDB in the default build; two scan markers the experimental artifact no longer carries; block provenance dropped silently by the default build | Unchanged. Block provenance is Q5 |
| A6 qualifications | Section 12.1, Q1 to Q5, and the review's qualifications of rows 8 and 11. None implemented: no canonical hashing, storage migration, finalized-version separation, composition binding or provenance restoration |

**Carried forward unchanged:** R9; the native shadcn/ui decisions; P3 and P5; O6/A8; real-device validation (Safari,
real iOS, VoiceOver); the Overview performance watch; and every deferral in section 13.

### 15.10 Errors, discrepancies, limitations

- **A screen reader may not announce the second identical disclosure.** It is on screen now, but its live region does
  not change when the words are the same (S1-d). This is inherited, unverified with assistive technology, and A8's.
  A different file under another name changes the words, and so the region.
- **My first full Composer unit run had one failure** while the local-only build ran beside it on the same machine. I
  cut that run's output to its last lines, so the failing test is not recorded. Re-run alone, with nothing beside it:
  1,517 of 1,517. CI's run is the record (section 15.8). I do not claim to know which test failed or why.
- **The preservation commit's message was reworded before it was pushed** (`f15e88f` → `fdfaaa9`), to say where it came
  from. Its tree is unchanged, and nothing had been pushed.
- **My first re-check of the earlier reviews' checksums looked only for a `SHA256SUMS` at each folder's top** and so
  verified 4 files. The full check, of all 22 checksum files from the base each is written against, is the record
  (section 15.2).
- **Harness, not repository:** my first measurement run used the scratch browser path made for the repository's
  Playwright and could not launch the session's own browser. It was re-run with the system browser, with no change to
  the script. My first comparison of the default pages masked identifiers in the wrong order and reported a false
  difference. With the masks in order, the pages match.
- **Not run locally:** the full experimental suite, the web and agent-mode suites, S3 interop, protocol P0 and the S3
  validators. They are CI's.
- Chromium only, at emulated sizes, with reduced motion, as for all of A6a.

## 16. The targeted review-ready checkpoint

S1 is corrected, verified locally and green in exact-head CI at `6749298` (run 49532327810), on draft pull request #192 from `claude/gallant-archimedes-shjhtg`. The next independent review is to
accept S1 and its immediate regression boundary only:
- the counter and the step (section 15.4);
- the five default tests and the experimental guard (section 15.5);
- the measurements (section 15.6);
- the default-artifact comparison against `3195e62` (section 15.7);
- the corrected head's CI (section 15.8).

It is not self-accepted, merged or deployed, the pull request remains a draft, and A6 proper has not begun.

## 17. A6a accepted, integrated and closed

### 17.1 Acceptance

The owner accepted the final targeted independent review and, with it, A6a, and authorized the merge of #192 at its
exact accepted head, its verification on `main` and in production, and A6a's closure. The authorization does not
extend to A6 proper, experimental activation, hosted AI, paid inference, authority provisioning or package publication.

| Review | Commit (branch `claude/peaceful-gates-jjh9v8`) | Verdict |
|---|---|---|
| The independent review | `e85a527` | TARGETED REVISIONS REQUIRED: one should-fix, S1; optional O1 to O5; qualifications of the A6 inputs |
| The final targeted review of S1 | `e73be0a` | **ACCEPT**, ready for product-owner merge authorization: S1 resolved; no blocking or should-fix finding |

### 17.2 Before merging

| Check | Result (directly verified unless marked) |
|---|---|
| The pull request | #192 at `88f686e9fb2671806a1230b793448ee8de67fa46`, the accepted head; base `main` at `4e634939c8ece0b92caf88f51d32eb8d93fca369`, the expected baseline; open, draft, mergeable and `clean`; no reviews and no review threads; one comment, the Cloudflare bot's preview notice |
| Exact-head CI | Run 49539439323, completed with success. Its `protocol-p0` log, read again: "baseline unchanged" (spec-runner conformance 66 and 33, diagnostic 14 and 32; python-a2ui-core 35, 17, 8 n/a; the S3 validators MCP 146 with 1 n/a, A2UI 166, AG-UI 128). `production-hosted-ai-off` skipped there, as on every pull request |
| The final review | `e73be0a` adds only `d1-publication/a6a-corrections-review/`: 87 files, all tracked; 86 of 86 checksums |
| The original review | `a6a-review/`'s tree is `81affcbc` at `e85a527`, at `e73be0a` and at the accepted head: byte-identical |
| Every earlier review | Each of the 31 earlier review folders has one tree wherever it exists: at `main`, at the accepted head and at `e73be0a`. The 30 on `main` are in all three; `a5-n1-review`, carried in with A5's closure records, is at the accepted head and not on the review branch ([a6a-evidence/closure/preserved-reviews.txt](a6a-evidence/closure/preserved-reviews.txt)) |
| Scope | `4e63493..88f686e` changes nothing under `packages/`, the lockfile, any `package.json`, `.github`, Wrangler configuration, the authority, the runner, the protocol baselines or the performance thresholds. Emitter 0.10.0, generator 0.7.1, runtime `r1a-3` |
| Production | Immediately before the merge (14:32:01Z), deployment `3b60f0df` served A5's version `a38036ec` at 100% |

The final review was not added to the candidate before merging, and no commit was made to the candidate after its
acceptance, so the merged tree is the tree the review accepted.

### 17.3 The merge

#192 was marked ready and merged by merge commit **`1f44d45da86ffbfd03ed718382764ec550b4c27b`**
(2026-12-15T14:32:09Z), pinned to the accepted head (`sha` given to the merge call).

| | |
|---|---|
| Parents | `4e634939c8ece0b92caf88f51d32eb8d93fca369` (`main`) and `88f686e9fb2671806a1230b793448ee8de67fa46` (the accepted head) |
| Tree | `4e29e97131522d938a888d5057f44e101ce11e19`, the accepted head's tree. No change entered with the merge |

### 17.4 Main CI

Run 49564063998 on the merge passed every check, each read from its log
([a6a-evidence/closure/main-ci.txt](a6a-evidence/closure/main-ci.txt)).

| Check | Result |
|---|---|
| Contracts | Catalogs built; the sync check in sync for Astryx, with the pinned shadcn/ui contract's inherited note (#48), as before; the drift check report-only |
| Unit tests | composer-core 1,104; Composer 1,517 (92 files); authority 421 (3 skipped); block-bench 305; shadcn-renderers 107; agent 66; every other package passing. S3 interop 4 of 4; the independent agent 190 of 190 checks |
| Types | `pnpm -r typecheck` passed; the prepared gates artifact matches its lock |
| Browser suites | web 109 (4 skipped); **smoke and product 131**, A6a's default spec (11 tests) among them; agent mode 90; **experimental 932 passed, 5 skipped (937)**, A6a's experimental spec (7 tests) among them; local-only 59; against the real agent 10. None failed or flaky. The same totals as the exact head. The reporter gives counts, so the A6a specs are attributed from the configurations and the counts |
| Default artifact | 30 files clean of 123 markers |
| Local-only isolation | Only `out-local` carries the 4 runner markers; `out-experimental` carries none |
| Protocol P0 | Every control ok; spec-runner conformance 66 pass and 33 fail (diagnostic 14 and 32), python-a2ui-core 35 pass, 17 fail, 8 n/a: the recorded upstream rows, identical to the exact head's, not regressions; "baseline unchanged". S3 validators: MCP 146 (1 n/a), A2UI 166, AG-UI 128 |
| Hosted AI off | **Ran on `main` and passed:** 20 rounds from 14:32:32Z to 14:42:07Z, spanning the deployment at 14:35:12Z; `/api/models` offered only `scripted` and `/api/propose` was refused before any provider call every time |
| Workers Builds | Passed: build `d874ae9a`, version `ce724afc` |
| Performance watch | Strip 1.13 (limit 1.35), **Overview 1.66** (limit 2.1); counts exactly as at the exact head. Inside the 1.40 to 1.70 watch range on this run; the accepted head's run measured 1.73, above it and below the limit. The figure moves between runners; the watch is kept, nothing recalibrated, no run repeated |
| Other | The `copilot-pull-request-reviewer` check ran on the merge and passed, as on A5's; it is not a job of the repository's workflow |

### 17.5 Production

Unlike A3 to A5, A6a changes the public default artifact on purpose: the reader's disclosure and the step that brings
it into view. Production is therefore compared with a default build of the merged tree, not with A5's artifact.

| Check | Result (directly verified, read-only) |
|---|---|
| Deployment | The Workers Builds check on `1f44d45` (build `d874ae9a`) names version **`ce724afc-43b9-4232-aea2-70d40c3381de`**. Deployment `00a28c84` (14:35:12Z, three minutes after the merge) serves it at 100%, made by the existing integration; nothing was deployed by hand and no setting changed. Its bindings (`HOSTED_AI` and `BETA_OPERATOR_LOG` "off", `AI`, `ASSETS`, `PROPOSE_RATE_LIMIT`), compatibility date and flags and handlers are identical to `a38036ec`'s |
| The served artifact | A default build of the merged tree: 30 files clean of 123 markers; every chunk byte-identical to the corrected candidate's build (section 15.6). Production serves 22 of them byte for byte, among them chunk 414 (`414.d6a2a8d6f591cf58.js`, the reader and the disclosure) and the webpack runtime that names it (`webpack-b009adc2ee9eca3e.js`), and its build manifests byte for byte under its own build id. Its entry chunks are the names recorded at F2's, A3's, A4's and A5's closures; a build here names them differently, as before. `index.txt` equals the local build once the build id, the entry-chunk names and the head's per-build key are masked; `index.html` and `/404` equal it once the edge's analytics beacon is also removed. Against A5's production, only chunk 414 and the webpack runtime change name: **the deployed default artifact is the merged default build, and changes from A5's only where A6a intends** |
| A6a's change, present | The P4 sentence and the disclosure counter (`importDisclosure`) are served in chunk 414 and nowhere else |
| Isolation | The repository's marker scan, unmodified, over production's 29 served files: clean of all 123 markers. Counted alone, the experimental import warning (`notice-import-warning`, its sentence, `importWarnings`), the experimental workspace namespace, A5's "Try it as an agent would" and the local runner's markers are in none of them. The experimental deploy workflow did not run (last run 2026-10-18) |
| Production smoke | 31 of 32. The one failure is the clean-load test, the recorded environmental exception: this session's proxy refuses Cloudflare's analytics beacon, logged as `net::ERR_TUNNEL_CONNECTION_FAILED` in both attempts and as the only unexpected entry. The import and export journeys pass: "a project exports to a portable file and imports back", "flows … round-trip through export/import", "a default build ignores and drops block provenance" |
| Production rendering | 54 of 54: F2's button spec, canvas containment, dialog rendering and Badge rendering |
| **A6a in production** | A6a's default spec against the live site: **11 of 11**, none retried. It walks the five journeys the authorization names, with synthetic files in fresh browser contexts: an ordinary 0.1 import (and an empty section), with no disclosure; a populated section, with the disclosure, a new project identity, nothing else changed, and no claim of restoring; the same file again, and a different file under the same name, at 390 × 844 and 320 × 640, each disclosure on screen; an ordinary import, a refusal and a cancellation after a populated one, which move nothing; and the export of the imported project, `composerProjectExport` 0.1 with no `compositions` section. Measured with the S1 probe at 1440, 390 and 320 px, every repeat and newer import's disclosure is wholly on screen, focus is never in the notice, and the ordinary and named cases land where an ordinary import does; with screenshots |
| Hosted AI | Off: `production-hosted-ai-off` ran and passed on `main`; the repository's verifier, run afterwards: `HOSTED_AI` is `off` on `ce724afc`, the latest upload is the active version, `/api/models` offers only `scripted`, `/api/propose` refuses before any provider call |
| Authority | Absent: no D1 database; the only Durable Object namespace is `af-site`'s; no Worker routes on the zone; `composer.aesthetic-function.com` is a custom domain of `dspack-studio-composer` alone, and no authority script exists |
| Previews | The branches' commits uploaded preview versions under their aliases (`claude-gallant-archimedes-shjhtg`, `claude-peaceful-gates-jjh9v8`) that are not deployed |

Evidence: [a6a-evidence/closure/](a6a-evidence/closure/) (`main-ci.txt`, `production-cloudflare.txt`,
`production-served.txt`, `production-smoke.txt`, `production-rendering.txt`, `production-a6a.txt`,
`production-shots/`, `preserved-reviews.txt`).

### 17.6 Final dispositions

| Finding | Disposition |
|---|---|
| **S1** A repeated same-name import's disclosure left off screen on a phone | **Corrected** (`0caeb3b`; section 15.4), accepted in `e73be0a`, and verified in production (section 17.5) |
| **O2** The disclosure recognized by its text | **Resolved by S1** |
| **O5** Records cited the earlier CI run | **Met** |
| **O1** `items: []` beside unknown content reads as empty | Optional; recorded (section 11; Q4) |
| **O3** The experimental warning beside a later same-named ordinary project | Optional; **not implemented**, by the owner's direction; left to A6's per-project report |
| **O4** The keyboard test does not detect the step being off | Optional; unchanged. The step is covered by tests 6, 7 and 8 |
| Inherited | Unchanged: an ordinary import's notice above the screen on a phone (O6/A8); a notice set to the text it already has does not change the live region; no IndexedDB in the default build; two scan markers no longer carried by the experimental artifact; block provenance dropped silently by the default build (Q5) |
| **Repeated identical disclosure announcement** | **Unverified.** The second identical disclosure is on screen; whether a screen reader announces it is not established. A8 |
| **The implementer's unidentified unit failure** (section 15.10) | **Remains disclosed and unidentified.** The final review identified a cause of its own unit failure (a copy of an experimental build placed inside `apps/composer`) and offered it as a lead only. It is not assumed to be the cause of mine |
| D1 to D6 | Retained, as accepted and qualified by the reviews |

No further correction cycle was started.

### 17.7 A6a is closed

A6a, the reader's compatibility notice (PORTABILITY.md P4), is complete and in production. A project file with a
populated `compositions` section, opened in the public default build, says "This file has compositions; this build does
not keep them.", says that the project was imported without them, that the file still has them and that an export will
not include them, and brings that disclosure into view for every such import. The experimental reader says the same in
its standing warning. Nothing of the section is read, stored or restored; the writer still writes no compositions and
the format is still 0.1; no approval or authority information travels.

**PA-4 is met: the notice shipped in production (version `ce724afc`) before A6's writer exists.** A6's exporter may
write the section only in a release after this one, under its own authorization.

### 17.8 Carried into A6 proper, and every deferral, unchanged

Nothing below was resolved, dropped or rescheduled by the closure.

- **A6 qualifications** (section 12.1), not implemented: **Q1**, `status` is inside the current composition content
  hash, so finalized-state separation and content identity are one decision; **Q2**, the hash is over the parser's
  output, so top-level key order in a file does not change it and nested key order can; **Q3**, a new field on a
  version-1 stored record is read as malformed by an older build, which preserves a copy once and then overwrites it;
  **Q4**, all portable composition content must stay inside `compositions.items` under the adopted format; **Q5**, the
  default reader's inherited block-provenance loss.
- **A3's conversion record as it is**: `composition`, `screen` (`id`, `name`), `project`, `at`, `surface` (`form`,
  `sha256`) and `source`. It holds no conversion report. Its `project` names the project it was made in, and the
  validator refuses an entry naming another project, so a restore must rewrite `project` on every entry before its
  first write (section 12, rows 8 and 12, and the review's qualification).
- Section 12's twelve considerations, with the material gaps in rows 1, 6 and 12.
- **R9:** a complete agent-facing input contract, a prerequisite for P4 (model-driven simulation) and any external
  consumption.
- **Native shadcn/ui typed input and table-text binding:** separate owner decisions.
- **P3 and P5:** deferred.
- **O6 and A8:** the sticky approval bar over keyboard focus at 360 and 390 px, to be resolved and verified before
  Pilot A readiness; unannounced guidance and the live region after recovery; the repeated identical disclosure's
  announcement; Safari, real iOS and VoiceOver, none of which was performed.
- **Every A5 and earlier optional, inherited and deferred finding:** the shared `DiscoveryPanel` refresh; OA (with D2),
  OB, OC, OD, N2, OT, NO1, NO2; O2 to O7, I1 to I4 and D1 to D3 of A5's review.
- **The Overview performance watch.**

**A6 proper begins with a separate, read-only architectural reconciliation, which is not authorized by this closure.**
Nothing in it has started.

### 17.9 Discrepancies, errors and decisions

- **Production's first S1 click position differs from the local run's, with the same outcome.** In the probe's first
  repeat import at 390 px, the page was at 775 when Import was pressed in production and at 901 in the local build
  (`a6a-evidence/s1/after/`); the newer-file case pressed at 901 in both. Every disclosure still landed wholly on
  screen at 11.5 to 127, and every other line of the two measurement records is identical. Not explained; recorded
  as observed.
- **The analytics beacon.** The clean-load smoke test fails, as at A3's, A4's and A5's closures, because this session's
  proxy refuses `static.cloudflareinsights.com`. The edge inserts the beacon; A6a changes no page head or asset.
  Environmental, not a new failure.
- **Harness errors of mine, each corrected before the results above.** The repository's hosted-AI verifier first
  stopped with "fetch failed" (exit 2): this session's Node does not route `fetch` through the proxy unless
  `NODE_USE_ENV_PROXY=1` is set. With it set, the verifier passed; the script was not changed. My first masked
  comparison of production's pages missed the per-build key in the page's head and matched the beacon tag in the
  wrong form, and so reported differences; with both masked, the pages match (`production-served.txt` records the
  final comparison and the masks).
- **The review branch does not carry `a5-n1-review`.** `e73be0a` and `e85a527` sit on a branch that does not include
  A5's closure records, so that folder is absent there; it is unchanged wherever it exists (section 17.2).
- **The implementer's unidentified unit failure** (section 15.10) stays as disclosed. It is not attributed to the cause
  the final review identified for its own failure.
- **Not verified:** a screen reader announcing a repeated identical disclosure; Safari, real iOS and VoiceOver; a real
  person's keyboard. Chromium only, at emulated sizes, with reduced motion.
- **The `copilot-pull-request-reviewer` check** ran on the merge and passed, as on A5's. It is not a job of the
  repository's workflow; recorded, not relied on.
- **Decision:** the closure records follow A3's to A5's pattern: documentation-only commits on the implementation
  branch after the merge, with no new pull request. The final review is preserved in the first of them (`e5f75dc`),
  unedited.

**Next: A6 proper**, which begins with a separate, read-only architectural reconciliation under its own authorization.
Nothing in it has started; no experimental activation, hosted AI, authority provisioning, package publication or paid
inference.
