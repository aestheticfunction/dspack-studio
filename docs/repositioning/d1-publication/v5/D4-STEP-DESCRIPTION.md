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

## 3. Compatibility

- **Older builds, including production before this merges.** Data with a step sentence still loads. The older parser
  drops the sentence silently and refuses nothing. A later save from an older build therefore loses it. The same is
  true of a project file exported by this build and imported into an older one.
- **An older agent** reading a repository manifest with a step sentence parses it and drops the sentence. If it then
  saves flows, the sentence is lost.
- **Nothing becomes unreadable.** The change only adds an optional field. The project export version stays `0.1`.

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
