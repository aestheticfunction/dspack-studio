# D4: the step's sentence

A journey step may now carry one optional sentence saying what it is for: `description`, a string. This is decision D4
of V5.0 (`V5.0.md`, section 5, on the `claude/v5-journeys` branch that V5 builds on). V5 shows the sentence in the
journey Inspector. This change only lets the sentence exist, survive every save and load, and be seeded by the
experimental Build.

Because it changes the flow shape that the default build parses, it is **its own pull request**. It is reviewed,
accepted and verified in production on its own, before V5's.

## 1. What changes

| Where | Change | Without it |
|---|---|---|
| `packages/composer-core/src/flows.ts`, `flowStepSchema` | `description: z.string().optional()` | The repository manifest and the agent's save-flow route drop the sentence: zod strips unknown keys |
| `apps/composer/app/flows.ts`, `parseStep` | The same rule, by hand: kept when it is a string; the whole flow is refused when it is not | Every load in the browser drops the sentence. This parser is **shared with the default build** |
| `apps/composer/app/views/preview-view.tsx`, `DraftStep`, `draftFrom` and the save | Carried through the draft and the save, as `on` and `terminal` are. Not shown | The legacy flow editor rebuilds each step from a fixed list of fields, so any save drops the sentence |
| `apps/composer/experimental/shell/build-studio.tsx`, `acceptPlan` | Each step's outline goal becomes its sentence: trimmed, at most 240 characters, absent when empty | The outline's goals are thrown away when the journey is saved, as they are today |
| `packages/composer-core/src/flow-fixtures.ts` (new; exported as `./flow-fixtures` only, not from the index) | Accepted and refused flow shapes, read by both parsers' suites | The two gates could drift apart unnoticed |

**What does not change:**
- The rules: unknown keys are still dropped, wrong types still refuse.
- Length: like the flow's own description, the schema sets no limit. Only Build writes at most 240 characters.
- The default build's Build: its outline (`build-view.tsx`) still writes steps without a sentence.
- What is shown: no default page shows the sentence, and no experimental one does yet (V5-3 will).

## 2. The default artifact

The default build's scripts change, as stated in advance in V5.0. Measured by building `main` (90bb018) and this
branch with `pnpm --filter composer build`, then comparing the two `out` directories file by file:

| File | Difference |
|---|---|
| Chunk `451` (681,449 → 681,682 bytes, +233) | Exactly four changes, nothing else: the schema's new field, the parser's new check, and the legacy editor's read and save. The statement-by-statement diff is in `evidence/d4-default-chunk.diff` |
| The webpack runtime | Chunk 451's new hash, and the minifier swapping two local variable names (`l` and `c`) |
| `index.html`, `404.html`, `index.txt` | The build id, the two renamed files and a per-build id in each page's payload; identical once those are normalized |
| Everything else | Identical |

`check-default-artifact`: **30 files clean of 98 markers**, before and after.

**Re-measured after `main` was merged in** (`bc507da`, with the stylesheet's layer order, #173), the same way:
`main`'s default build against this branch's. Chunk 451 is the same pair of files (the same content hashes in their
names, 681,449 and 681,682 bytes), and its statement-by-statement diff is identical to `evidence/d4-default-chunk.diff`.
The webpack runtime again differs only in chunk 451's hash and the two swapped local names. Three more chunks take new
names in this pair of builds, each differing only in a build-dependent module id: the layout chunk (the empty module
#173's `layers.css` leaves, 91605 or 33674), the page chunk and `main-app` (the build-dependent ids recorded since
D1.1b). The pages differ only by the build id, the renamed files and a per-build id. `check-default-artifact`: 30 files clean of 98
markers.

## 3. Compatibility, and the release note on older versions

**Release note.** A journey step may carry a sentence. Versions of Composer and its local agent from before this
change do not know the field. They read journeys that carry it, and they can lose the sentence in three ways:

| | Path | What is lost | What is kept |
|---|---|---|---|
| 1 | **An older browser build saves a journey.** A tab still running a build from before this change, or production until this change is deployed, loads a journey with step sentences and the person saves it from the journey editor | Every step's sentence | Every other field: the journey's name and description, each step's title, screen, events, moves and end |
| 2 | **An older local agent writes its manifest.** An agent from before this change reads a repository manifest with step sentences and then saves journeys | Every step's sentence, in what it writes | Every other field |
| 3 | **An older build opens an export.** A project file exported by this build, carrying step sentences, is imported into an older build | Every step's sentence, on import | The project and every journey, every other field kept. The export version stays `0.1` |

These may discard the sentence and nothing else. **No older version refuses or rewrites a journey because it carries a
sentence**, and loading alone changes nothing that is stored: only a save, or an import, writes without it. Recovering
a lost sentence means writing it again, in this or a later build.

In the other direction this change is stricter in one case: a step whose `description` is present but not a string
(a number, a list or `null`) is refused by this build, as every wrongly typed field already is, where an older build
silently dropped it. Nothing in Composer or its agent has ever written such a value; it can only come from a file
edited by hand.

**How this was verified.** Each path was run against the code of `main` before this change (`bc507da`, which is
also what production served), with D4's own shared shape cases ([flow-fixtures.ts](../../../../packages/composer-core/src/flow-fixtures.ts),
copied unchanged). The probes are in [evidence/d4-older-versions/](evidence/d4-older-versions/); each was a temporary
file, removed afterwards.

| Path | Probe | Result |
|---|---|---|
| 1, below the interface | The older browser parser, `parseFlow`, over every accepted shape ([older-browser.test.ts.txt](evidence/d4-older-versions/older-browser.test.ts.txt)) | 5 of 5 shapes kept with only the step sentences removed ([2-older-browser.txt](evidence/d4-older-versions/2-older-browser.txt)) |
| 1, in the interface | The older default build: a journey with two step sentences is stored; a reload leaves it byte-for-byte as stored; a step's title is edited in the legacy editor and saved ([older-editor-save.spec.ts.txt](evidence/d4-older-versions/older-editor-save.spec.ts.txt)) | 1 passed. The save keeps the journey's name and description, the new title, the screens, `advanceOn`, `on` and `terminal`, and drops both sentences ([3-older-editor-save.txt](evidence/d4-older-versions/3-older-editor-save.txt)) |
| 2 | The older `flowSchema` in composer-core, which the agent's manifest reading and its save-flow route use, over every accepted shape ([older-agent.test.ts.txt](evidence/d4-older-versions/older-agent.test.ts.txt)) | 5 of 5 kept with only the step sentences removed ([1-older-agent.txt](evidence/d4-older-versions/1-older-agent.txt)) |
| 3 | `buildProjectExport` with sentences, then the older `parseProjectImport` (in the browser probe) | The file carries the sentences; the import succeeds with every journey, every field kept but the sentences |
| The stricter case | D4's five refused shapes through both older parsers | A sentence that is a number, a list or `null`: accepted by the older code, the sentence dropped. A step without a screen id, and a flow description that is a number: refused there as here |

Path 2 was checked at the schema, not through a running older agent process: the agent parses flows only through
`flowSchema`, which is what was run.

**Nothing becomes unreadable.** The change only adds an optional field. The project export version stays `0.1`.

## 4. Tests, failing first

Each test was committed before the fix and run against the unfixed code. The failure each one showed is listed below.

| Test | Failing first | After the fix |
|---|---|---|
| composer-core `flows.test.ts`: the shared cases through `flowSchema` and `parseFlows` | 7 failed, 10 passed: every description case | 17 passed |
| app `flows.test.ts`: the shared cases through `parseFlow`, and a sentence kept through the store and through binding a screen to its step (`bindStepSurface`) | 8 failed, 35 passed | 43 passed |
| agent `project.test.ts`: `/project/save-flow` writes the sentence and `connect` returns it; a sentence that is not a string is refused (422) and nothing is written | Failed: the route dropped the sentence | 60 of 60 agent tests pass |
| app `project-portability.test.ts`: a project file's flows round-trip keeps the sentence | Failed: import dropped it | 9 passed |
| Browser, default build (`composer-flows.spec.ts`): a stored sentence is read back through the default parser; the step's title is edited in the legacy editor and saved; the sentence survives | Failed: the saved step had no `description` | Smoke and product suites: 51 passed. Agent suite: 82 passed |
| Browser, experimental build (`composer-v4.spec.ts`, beside the journey test): accepting a journey's outline keeps each goal, trimmed, as the step's sentence while the step waits for its screen. An emptied goal gives no sentence, and a reload keeps them | Failed: no sentence written | `composer-v4.spec.ts`: 17 passed |

A scripted journey's steps replay screens the project already has. Nothing is kept, so in the browser test the steps
remain waiting for their screens. Binding a kept screen to a step keeps the sentence; the unit test above covers that.

## 5. After it merges

The production gate is the usual one, plus this change's own check:
- the default artifact's markers;
- hosted AI off;
- a legacy-editor save that keeps the field. The same scenario as the default-build browser test, run against the
  deployed site.
