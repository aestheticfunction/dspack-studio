# A6a: the reader says when a file has compositions this build does not keep

**Authorized** by the owner after A5's closure, as the first step of A6 and nothing more: the compatibility notice for
builds that cannot retain a project's compositions (PORTABILITY.md decision P4). The authorization covers
pre-implementation reconciliation, implementation and tests, local verification, a draft pull request, exact-head CI,
and documentation and evidence. It stops for independent acceptance.

**Not authorized:** a merge, a manual deployment, experimental activation, hosted AI, paid inference, a package release,
authority provisioning, or any part of A6 proper (the composition saver and restorer).

**Status: built, verified locally, and at the review-ready checkpoint** (section 14). Not merged or deployed. The
reconciliation (section 4) found that a truthful disclosure needs no material change to the import interaction or to
the format, so the work did not stop. A6 proper has not begun. It needs its own authorization after A6a is
independently accepted, merged and verified in production.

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
| D4 | **The default build brings this notice into view** when Build opens | On a phone the Projects page's Import button is below the fold: 1,303 px down at 390 × 844 and 1,448 px at 320 × 640. Build opens where the page was scrolled to, so the notice at the top of the page was clipped at 390 px and entirely above the screen at 320 px ([a6a-evidence/measure/before-scroll-fix.txt](a6a-evidence/measure/before-scroll-fix.txt)). A disclosure the designer cannot see has not been made. The notice's wrapper is scrolled into view with `block: "nearest"`, so nothing moves when it is already visible, and focus is not moved. **Only this notice does it.** An import without compositions lands exactly where it did (scroll 190 and 588 px, as at baseline), so the ordinary import is unchanged. The experimental build needed nothing: its Import is near the top, and the page never scrolls (section 8.5) |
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

A6a is built, verified locally and green in exact-head CI, as draft pull request #192 from
`claude/gallant-archimedes-shjhtg`. It waits for independent acceptance. It is not self-accepted, merged or deployed,
and A6 proper has not begun.

The reviewer may want to look first at:

- the wording (section 5), and D2's replacement of "Export again to move it on";
- the empty and unreadable readings (section 4.2, D1);
- D4, bringing the default notice into view on a phone, which is the one behaviour beyond words;
- the default-artifact comparison (section 9);
- the material gaps recorded for A6 (section 12, items 1, 6 and 12).
