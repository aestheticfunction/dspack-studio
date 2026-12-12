# F2-G1 generator release candidate: independent acceptance review

**Verdict: ready for generator release authorization.**

No blocking finding and no revision to the candidate is needed. Three items need attention outside the candidate:
one at the release step, and two in Composer's later integration (the block-bench Spinner record, and the twelve
browser failures that belong to F2's unfinished renderer work).

This is a read-only review. Nothing was merged, tagged, published, deployed or activated, the candidate was not
modified, no committed Composer dependency was changed, and no F2 renderer fix was made.

---

## 1. Identities and environment

| Item | Value | How verified |
|---|---|---|
| Candidate | `aestheticfunction/dspack-gen` PR #62, head `b0df6bba16a5e19cbb750f2acbc86ecf5e8bc2d3` | `git ls-remote` of `refs/pull/62/head`, at the start and again at the end of the review |
| Base | `3cf66d5` = `main` = tag `v0.7.0` | `git ls-remote` |
| Proposed release | 0.7.1; no `v0.7.1` tag; npm lists versions up to 0.7.0 | `git ls-remote`, `npm view` |
| Published emitter | `@aestheticfunction/dspack-emit@0.10.0`, tarball sha256 `8d2fcb208aedb9c77144311f2829e45cb028657b42ec2d98a4e2b61c0ac43826`, 131 files | Downloaded from the registry. Byte-identical to the candidate reviewed in `../f2-emitter-rc-review/`; its sha512 equals the integrity in the generator's lockfile |
| Packed generator | sha256 `8bc0b160453f4a4229818d74eb8adc4cc15744caa85f347669deb6b27968b2a6`, 98 files | Packed twice here; both equal the expected value |
| Studio `main` | `07b6cdf` | `git ls-remote`; its CI run 48918516011 succeeded |
| F2 baseline | `c1723ae` on `claude/vibrant-shannon-v2fuf0` (tip `fbf9831`) | Local history |
| G1 evidence | Studio `e7eaf73`, `f2/evidence/g1/` | Read after my own runs |
| Exact-head CI | Run 48985917752 | **Not readable by me.** This session has no API access to `dspack-gen`. I rely on the architecture advisor's reading (test and demo-e2e succeeded) and on my own run of every CI step except `demo:e2e` |

Environment: Linux, Node v22.23.5, npm 10.9.9, pnpm 10.25.0. The generator's CI uses Node 20 and its release
workflow Node 24. Browser runs used Playwright 1.61.1 with the pre-installed Chromium (build 1243) through
`executablePath`; the project's pinned Playwright expects build 1228.

## 2. External skills applied

Read as text from fresh shallow clones. No script from any of them was run, nothing was installed, and no instruction
in them was followed beyond the review's boundary.

| Source | Revision | Used |
|---|---|---|
| gstack | `aca69b8f54cc81613ada0328e1886aaa49623fdd` | `review` checklist; `gate-integrity` (a test removed or weakened; a weaker proof passed off as a stronger one) |
| pstack (`cursor/plugins`) | `c6a1d764ee9eb0308ee099e17c04e566c76128b9` | `blast-radius`: list every consumer, then exercise each; prove it works; explain each number |
| tstack | `1b7c50ecfdd85154180fa0282a75a7f635ea451e` | `full-send` proof rules (what counts as evidence), `full-stop` |

Not used: councils, arenas, swarms, outside-voice or any step that calls another model.

How they shaped the work: the consumer audit in section 8 goes beyond the packages the implementation report names;
every claim of "unchanged" is a comparison I ran rather than a reading of the record; and section 9 separates what I
ran from what I read.

## 3. Candidate scope and release integrity

Diff `v0.7.0..b0df6bb`: 8 files, two commits (`c15135a` tests and fixtures, `b0df6bb` version, dependency, lockfile,
changelog, pack test).

| Check | Result |
|---|---|
| Emitter dependency | `^0.9.0` → `^0.10.0`, in `package.json` and the lockfile |
| Other dependency changes | None. The lockfile changes only the version, the declared range and the emitter entry |
| Production source | None changed. The only file under `src/` is the new test `src/run/emit-0.10-f2.test.ts` |
| Grammar, lint rules, prompts, repair, adapters, theme compiler, public exports | Unchanged. Packed against published 0.7.0, only `CHANGELOG.md` and `package.json` differ |
| Fixtures | `fixtures/f2/shadcn-v3.dspack.json` and `shadcn-v3.profile.json` are byte copies of Studio's `packages/contracts/` files at `c1723ae`, and of `apps/composer/shadcn-v3-project/` |
| Patch version | Follows precedent: 0.3.1 was "dspack-emit peer range admits `^0.6.0`" |
| Pack test | Verifies the resolved emitter. Run against a tree with emitter 0.9.0 it exits 1: "packed install resolved dspack-emit 0.9.0; expected 0.10.x" |

**Verification suite at `b0df6bb`.** `npm ci` installs emitter 0.10.0. `npm test`: 22 files, 198 tests pass. Every
other CI step passes: `test:pack` (four smokes, including the F2 profile end to end from the packed install), build,
the lint CLI golden, the CLI smoke, `check:sync`, the eval harness golden and both eval assertions. `demo:e2e` was
not run here.

**Package.** Packed twice: both `8bc0b160…68b2a6`. My per-file hashes of the 98 files equal the PR's list.

**Failing first, and 11 against 10.** At `c15135a` (emitter 0.9.0, range `^0.9.0`) the F2 file gives **10 failed, 5
passed of 15**. Nine fail with `ProfileParseError` ("'sub(alert-dialog-trigger).label.props.variant' is not a
selector") and one on the declared range. The five that pass end before the profile is read: the S2 refusal, the
sub-component refusal and the three declared casualties. The whole suite there is 10 failed, 188 passed.

The PR's history holds exactly one version of these tests: there is no difference under `src/` between `c15135a` and
`b0df6bb`, and `c15135a`'s own message says "10 of 15 fail". So 10 is the correct figure for the committed tests. The
earlier "11" came from an uncommitted draft and cannot be reconstructed from history. The recorded correction
(`actionVariant: "primary"` is refused at lint, before the emitter) accounts for it. This is an explained test
correction, not a defect.

Evidence: `gen-npm-test-b0df6bb.txt`, `gen-ci-steps-b0df6bb.txt`, `gen-package-comparisons.txt`,
`packed-0.7.1-file-hashes-mine.txt`, `failfirst-c15135a-emit-0.9.0.txt`, `full-suite-c15135a.txt`,
`packtest-b0df6bb-script-on-emit-0.9.0.txt`, `small-checks.txt`.

## 4. Compatibility across 0.5.0, 0.6.0, 0.7.0 and the packed 0.7.1

My probe installs each version on its own, with the emitter it resolves, and runs the same deterministic script with
a recording scripted adapter. Three contract sets: Astryx (`main`), shadcn-v3 (`main`), shadcn-v3 (F2). Per set it
records the compiled context per intent, lint reports for every example and five perturbations, and eleven scenarios
per example. That is 374 scenario runs per install.

| Step | Lint | Compiled context, prompts, few-shot | Model requests, fresh and refinement | Repair, terminal refusals, exit codes, event sequences | Reports and messages |
|---|---|---|---|---|---|
| 0.5.0 → 0.6.0 | Identical | Identical | Identical | Identical | Identical |
| 0.6.0 → 0.7.0 | Identical | Identical | Identical | Identical | Changed, see below |
| 0.7.0 → 0.7.1, `main`'s contracts | Identical | Identical | Identical | Identical | Identical |
| 0.7.0 → 0.7.1, F2 contract | Identical | Identical | Identical | 66 of 66 emitting runs go from a thrown `ProfileParseError` to `passed` | Emitted where nothing was before |

**What 0.7.0 changed (already published, not this candidate).**
- For the A2UI version the messages are *not* written in, the validation lists A1 and A2 only. The A3 entry is gone.
- Each validation gains `instancesGated`.
- `a2uiMessageVersion: "1.0"` is honoured; 0.6.0 ignored it.

**What the candidate changes.** Only the emitter it resolves. For contracts valid under emitter 0.9.0, nothing at all
differs. The lint code (`dist/core`) is byte-identical from 0.5.0 to the candidate and imports neither the emitter
nor zod.

**Report consumers.**
- **`apps/web` receipt view.** I ran it in a browser against the real agent on the candidate. A live run prints
  `0.9.1: A1✓ A2✓ A3✓` and `1.0: A1✓ A2✓`. The gate that did not run is not shown as passed. It is shown by omission
  rather than stated.
- **composer-core's emit seam** agrees: `[0.9.1, gated], [1.0, not gated]`.
- **agui-bridge** passes validations through unchanged.
- **block-bench** is the one consumer that conflates the two states. See section 6.

Evidence: `compat-0.5.0-vs-0.6.0.txt`, `compat-0.6.0-vs-0.7.0.txt`, `compat-0.7.0-vs-0.7.1.txt`,
`s2-web-receipt-view.txt`.

## 5. Complete consumer pipeline

Scratch copy S2 = Studio `c1723ae` with the six generator consumers pointed at the packed candidate, both lint pins
moved to `0.7.1`, and both locks rebuilt. It was never committed and has been removed.

**Physical resolution.**

| | Baseline `c1723ae` as committed | With the candidate |
|---|---|---|
| Emitter copies in use | 0.10.0 (direct) and 0.7.0 (inside generator 0.5.0) | One: 0.10.0, direct and through the generator |
| Generator copies | Two 0.5.0 (zod 3 and zod 4 peers) | Two 0.7.1, same layout |
| Theme alias | Generator 0.6.0 with emitter 0.7.0 on disk | Unchanged. The theme code imports no emitter |
| Browser bundle | Two emitter parsers in the vendor chunk | One. The default artifact is 81,102 bytes smaller; no other chunk changes size |

**Baseline reproduced.** At `c1723ae` as committed, Composer's unit suite fails 11 of 1,332 and block-bench fails 8 tests
across seven files. Every failure traces to `ProfileLoadError` from an emitter older than 0.10.0.

**Unit suites with the candidate.** All pass: contracts 2, shadcn-renderers 105, shadcn-form-renderers 37,
composer-core 1,025, agui-bridge 10, a2ui-ingest 24, replay 25, worker-runtime 19, authority 418, agent 66, web 6.
Composer passes 1,330 of 1,332 until block-bench's records are regenerated; the two are the request goldens, which
is F2's contract. After the scratch block-bench move: block-bench 292 of 292, Composer 1,332 of 1,332, typecheck
clean in every package.

**My pipeline probe: 21 of 21.** It drives Composer's own modules over the shipped contracts.

| Coverage | Result |
|---|---|
| Both design systems, fresh | shadcn-v3: 11 pass and 3 declared casualties (`failed-gate`, exit 3, nothing emitted). Astryx: 6 pass |
| Default messages | `0.9.1: A1 A2 A3, gated`; `1.0: A1 A2, not gated`. Events `start, attempt, emitted, done` |
| Messages at 1.0 | shadcn 11 and Astryx 6 pass with `1.0: A1 A2 A3, gated` |
| Refinement | The conversation reaches the request; same system text |
| Repair | Refused then good passes on attempt 2. Three bad answers end `failed-lint-exhausted`, exit 2, nothing emitted |
| Both delete confirmations, both versions | Trigger and confirm are destructive, and the drawn confirm carries the destructive fill |
| Confirm emphasis | Six values map; undeclared gives primary |
| Six Button variants | Map one to one (`default` to primary) and draw six distinct treatments at both versions |
| Invalid values and bindings | `actionVariant` "fancy", "primary", a path binding in either spelling, 7 and "" are refused at lint with exit 2. So are the same on Button `variant`, and `variant` on the action sub-component |
| Spinner | 0.9 form `aria-label`; 1.0 form `@accessibility.label`, passing A3 at 1.0. Both draw |
| Rendering | All 22 non-casualty surfaces draw at both versions through the product registry, with nothing unimplemented |

**Builds and browser, with the candidate.**

| Run | Result |
|---|---|
| Default build | Exit 0; default-artifact check clean (30 files, 98 markers) |
| Experimental and local-only builds | Exit 0 |
| Default-build suites (smoke and product) | 98 passed, 10 failed |
| Agent mode | 90 of 90 |
| Experimental subset | 110 passed, 2 failed |
| Local-only suite | 59 of 59 |
| Isolation | The local-only artifact carries all four runner markers; the deployable experimental artifact carries none |
| Web studio (receipts, live, take-home, break, and my probe) | 19 of 19 |

**The twelve browser failures.** I ran the same specs on a baseline copy, S3 = `c1723ae` as committed with generator
0.5.0. The same twelve fail there, and each failure's detail is identical line for line to the run with the
candidate. **None is attributable to the generator candidate.**

| Tests | What fails | Class |
|---|---|---|
| 6 keyboard-focus tests in `composer-f2-buttons.spec.ts` (page, card, dialog; light and dark) | "the ring replaces the outline" | F2 renderer, unfinished. The spec is new on the F2 branch |
| 1 hover test, light | Destructive label contrast under the pointer | F2 renderer, unfinished |
| 2 dark-canvas fill tests | Shipped confirmations and triggers in dark | F2 renderer, unfinished |
| 1 in `composer-layer-order.spec.ts` | Waits for `button.bg-primary` in the delete-project example | A stale test. F2 makes that example's trigger and confirm destructive, so no primary button exists. The file is unchanged from `main`, where it passes |
| 2 axe scans in `composer-v6c.spec.ts`, light and dark | `scrollable-region-focusable` on the Button page's stage | F2-specific. The page now shows six treatments instead of three, so the stage scrolls and has no keyboard access. The test is unchanged from `main`, where it passes |

All twelve remain Composer F2 acceptance requirements. I did not assess or accept F2's visual work.

Evidence: `s2-baseline-c1723ae-failures.txt`, `s2-resolution-*.txt`, `s3-resolution-baseline.txt`,
`s2-unit-suites-candidate-blockbench-unmoved.txt`, `s2-suites-after-bb1.txt`, `s2-consumer-pipeline.txt`,
`s2-browser-*.txt`, `s2-local-only-and-isolation.txt`, `browser-failures-candidate-vs-baseline.txt`,
`twelve-failures-main-status.txt`, `artifacts-baseline-vs-candidate.txt`.

## 6. Block-bench (F2-BB1)

**The conflict, reproduced.** block-bench declares generator `^0.5.0` and emitter `^0.7.0`. At `c1723ae` its own
emitter 0.7.0 refuses the F2 profile.

**In scratch, moved to the candidate and regenerated with its own script.**

| Check | Result |
|---|---|
| Resolution | Generator 0.7.1 and emitter 0.10.0. Emitter 0.7.0 remains only under the theme alias |
| Regeneration | Succeeds. block-bench 292 of 292; Composer's request tests pass |
| shadcn/ui request records | 22 of 22 generation hashes change; planning 0 of 4 |
| Size | Request bodies 4,970,683 → 4,984,179 bytes: **+13,496** (0.27%). Per request +603 bytes for 20, +695 and +741 for the two destructive-action requests |
| Astryx | Nothing changes |
| Files touched | `package.json`, `results.json`, `RESULTS.md`. Nothing under `live/`, the corpora or the goldens |

**Attribution.** Two more regenerations separate the causes.
- **Toolchain alone** (`main`'s contracts on the candidate): requests change by 0 bytes. Exactly one value changes
  in the whole file, the Spinner A3 below.
- **Contract alone** (both on the candidate): all 22 requests and +13,496 bytes.

So the generator upgrade adds nothing to request size. The increase is F2's contract.

**The Spinner A3 value, `true` → `false`.**

What block-bench does: it emits each example once, in the 0.9 form, and checks those same messages against each
version's catalog itself.

| | Emitter 0.7.0 (before) | Emitter 0.10.0 (after) |
|---|---|---|
| The "1.0" catalog's Spinner | Equal to the 0.9.1 one | The real 1.0 definition |
| 0.9-form messages against the 1.0 catalog | Pass. The check compared a thing with itself | **The instance gate runs and fails**: `aria-label` is not a 1.0 property |
| 1.0-form messages against the 1.0 catalog | Not available | Pass |

- **Is `false` a failed validation or a gate that did not run?** It is a real failed validation, of a comparison
  that is not applicable: 0.9-form messages against the 1.0 catalog. It is not a failure of the Spinner at A2UI 1.0.
- **Reconciled with the pipeline.** The generator's pipeline, by default, reports 1.0 as A1 and A2 with
  `instancesGated: false`. With 1.0 messages it reports A1 to A3 passing. The product never makes block-bench's
  comparison.
- **Is the representation truthful?** The PR's written record explains it accurately. `results.json` does not: it
  stores `false` under `gates["1.0"].A3` with nothing to say what was compared, and `RESULTS.md` does not show the
  value at all. Read alone, the record says "the loading example fails A3 at A2UI 1.0", which is untrue of the
  product.
- **Why it matters beyond one value.** Two places in block-bench require every gate at both versions to be true:
  the draft-golden test (`src/bench.test.ts:66`) and the "structurally valid" count and "gate fail" column of the
  live-attempt table (`src/bench.ts:272`, `src/report.ts:71`). No draft or recorded attempt has a Spinner today, so
  neither moves. A future one would fail for a reason unrelated to it.

This is a should-fix for the BB1 commit in Composer (S-2 below). It is not a generator defect.

Evidence: `bb-committed-vs-f2-candidate.txt`, `bb-committed-vs-main-candidate-toolchain-alone.txt`,
`bb-main-candidate-vs-f2-candidate-contract-alone.txt`, `bb-RESULTS.md.diff`, `spinner-a3.txt`, `s1-scratch.diff`,
`s2-scratch.diff`.

## 7. Governance

| Check | Result |
|---|---|
| Pins moved, committed locks | `prepare-gates` exits 1 in both packages and names the field: `inputs.toolchain.lint: the lock says "0.5.0", these inputs give "0.7.1"` |
| Locks rebuilt | One line changes in each, `lint`. Artifact digest unchanged: `038449ff6372c0dff99a5ed419a311418f8e9ea87046f98568eb11fa2620aea6` |
| Pin guards | With the old pin put back, the authority's and the worker runtime's guard tests fail (`expected { lint: '0.7.1' … } to deeply equal { lint: '0.5.0' … }`). With the new pin they pass |
| Runtime version | `r1a-3`, unchanged |

Toolchain identities:

| Toolchain | Identity |
|---|---|
| `main`: lint 0.5.0, emit 0.9.0 | `42eae5b4…7766` |
| Emitter-only checkpoint: 0.5.0, 0.10.0 | `47e0106a…f502` |
| Candidate: 0.7.1, 0.10.0 | `0ae459ed78f7c6dd84b74d5d712490ecf3283fa915cb8f9451c2ae0889263a76` (the PR's value) |

My transition test, 7 of 7:
- An approval made under `main`, and one made under the emitter-only checkpoint, each read "current" before and
  `needs-recheck` (toolchain) under the candidate.
- The host refuses to show either until it is re-checked. The re-check passes and pins the new identity.
- An old approval object handed to a host on the new governor is not shown.
- Gates prepared under either earlier toolchain are rejected by a candidate governor, and the reverse.

So no approval transfers silently from either earlier toolchain, and explicit re-checking and re-approval remain
required. Generation-time and authority-time lint stay aligned: both read the same package version, the guards
enforce it, and the lint code is byte-identical across both physical copies. No artifact identity changes without
an explanation: the default artifact's size change is the second emitter leaving the bundle.

Evidence: `s2-governance-locks.txt`, `s2-governance-transition.txt`, `s2-lint-pin-guards.txt`.

## 8. Blast radius: every consumer

| Consumer | Uses | Exercised here |
|---|---|---|
| `apps/agent` | Generator (root, adapter types), emitter | Unit 66; agent-mode browser 90; web live run |
| `apps/authority` | Generator `/core` (lint), exact pin | Unit 418; pin guard; locks |
| `packages/worker-runtime` | Generator `/core`, exact pin | Unit 19; pin guard; locks |
| `apps/composer-runner` | The authority and worker runtime | Local-only suite 59 |
| `apps/composer` | Generator `/browser`, `/core`; emitter; theme alias | Unit 1,332; three builds; all browser suites |
| `apps/web` | Generator (take-home, receipts) | Unit 6; build; 19 browser tests |
| `packages/composer-core` | Emitter; generator in fixtures | Unit 1,025; transition test |
| `packages/contracts`, `shadcn-renderers`, `shadcn-form-renderers` | Emitter | Unit 2, 105, 37 |
| `packages/agui-bridge`, `a2ui-ingest`, `replay` | Report and event types; recorded fixtures | Unit 10, 24, 25 |
| `packages/block-bench` | Generator and emitter, own ranges | Section 6 |
| `acceptance/gateway-corpus/harness.mjs` | Generator and emitter by deep path from Composer's install | **Not run**: it makes live model calls. The two paths it imports exist unchanged in 0.7.1 |
| `dspack-gen-theme` alias | Generator 0.6.0 theme code | Unchanged; imports no emitter |

Recorded replay fixtures were made by older generators and still list A3 at both versions. They are historical
recordings and are not regenerated by this transition.

Evidence: `consumer-audit.txt`.

## 9. Discrepancies and limits

**Discrepancies with the implementation record.**
- **11 against 10 failing-first tests:** reconciled in section 3.
- **"`dist/audit` is byte-identical from 0.5.0":** not quite. `dist/audit/report.d.ts` differs, adding the optional
  `instancesGated`. Types only.
- **"158 of 320 values":** I count 158 of 275. We count leaves differently. The 22 records and the bytes agree.
- **Experimental subset:** mine ran 112 tests against the PR's 101 because my filter also matched
  `composer-v6b-b1.spec.ts`. All 11 extra pass.

**What I did not verify.**
- The CI run and draft state of PR #62 (no API access).
- `demo:e2e` in the generator.
- The live-model acceptance harness.
- The full experimental suite; I ran the subset the PR ran.
- Node 20 and Node 24. Everything here ran on Node 22.
- Any browser but Chromium on Linux.

**My own slips, each corrected and rerun.**
- My resolution script first listed two unrelated packages as emitter copies.
- Five of 21 pipeline probe cases first failed on probe mistakes: a one-answer script with a repair budget, a
  synthetic surface that fails lint, drawing through the wrong registry, and a button lookup by label.
- The first browser run failed 107 tests in 24 seconds: the scratch install's Playwright looked for a browser build
  that is not installed. Rerun through `executablePath`.
- My first comparison of failure details used an awk function this system lacks and compared nothing. Redone in
  Node.
- My first old-pin check of the authority guard used a name filter that matched no test. Rerun without it.

Evidence files have the scratch path shortened to `<scratch>` and the clone path to `<clones>`; nothing else in them
was edited.

## 10. Findings

### Blocking

None.

### Should-fix (none is a change to the candidate)

**S-1. At the release step: expect `CHANGELOG.md` to differ, and compare file by file.**
- `CHANGELOG.md` is in the package, and its heading reads "0.7.1 — unreleased".
- Published as is, every file should match `packed-0.7.1-file-hashes-mine.txt`. There is precedent: 0.6.0's entry
  still reads "unreleased".
- If the heading is dated first, exactly that one file changes, and so does the tarball's hash.
- The release workflow packs on Node 24, so compare the registry package file by file rather than by tarball hash.
- Confirm the head is still `b0df6bb` and its CI is green when it merges. I could not read either from GitHub.

**S-2. In Composer's BB1 commit: decide how the Spinner "1.0 A3" record is represented.** Three options:
1. Make block-bench's check version-correct, by emitting at each version and checking each form against its own
   catalog. The value then stays `true`, for a real reason, and the two all-gates-true checks stay sound.
   **Recommended**, but it changes a deterministic check, which BB1's authorization may not cover.
2. Keep `false` and state in `RESULTS.md` what the 1.0 column compares.
3. Record the comparison as not applicable.

Whichever is chosen, do not commit the bare `false` without one of these.

**S-3. In Composer's F2 PR: the twelve browser failures.** Nine are unfinished renderer work, one is a stale
selector, and two are a real keyboard-access gap on the Button page. None is the generator's.

### Optional nits

1. **Record wording:** correct "`dist/audit` byte-identical" to "runtime code identical; one type added".
2. **Receipt view:** it could say that A3 was not gated at the other version rather than omit it.
3. **Generator, already in 0.7.0:** `a2uiVersions: ["1.0"]` with default messages passes with no instance gate run
   at all. Composer never calls it that way.
4. **Patch semantics:** a consumer on `^0.7.0` moves to emitter 0.10.0 on a patch release. In my probes every output
   is identical for contracts valid under 0.9.0.
5. **Pinned expectations:** the range test pins `[0, 10]` and the pack test `0.10.x`. The next emitter move must
   change both. That is intended.
6. **Release workflow:** it does not run `test:pack`. The PR's CI does.
7. **A literal `dspack-emit@0.9.0`** remains in an example string in `e2e/authority-agent/check-imports.mjs`.
   Cosmetic.

## 11. Commands

Generator, at `b0df6bb` and at `c15135a`:

```
npm ci; npm test; npm run test:pack; npm run build; npm run check:sync
npm run eval / eval:assert (the CI steps as written in test.yml)
npm pack   (twice; sha256sum; tar listing; per-file sha256)
npx vitest run src/run/emit-0.10-f2.test.ts   (at c15135a)
bash scripts/pack-test.sh                     (b0df6bb's script on the c15135a tree)
```

Compatibility: `b1-compat-probe.mjs` in four clean installs (0.5.0, 0.6.0, 0.7.0, the packed 0.7.1), then
`b2-compat-compare.mjs`.

Studio scratch copies (S1 `main` + generator 0.7.0; S2 `c1723ae` + the candidate; S3 `c1723ae` as committed):

```
pnpm install (--frozen-lockfile in S3; --no-frozen-lockfile after scratch edits)
node c1-resolution.mjs <copy>
pnpm --filter <package> test        (each package)
pnpm -r typecheck
node scripts/prepare-gates.mjs [--update-lock]      (authority and worker-runtime)
pnpm --filter @dspack-studio/block-bench bench      (regeneration)
node d1-results-diff.mjs <a> <b>; node d2-spinner-a3.mjs
pnpm --filter composer build | build:experimental | build:local
node apps/composer/scripts/check-default-artifact.mjs
node apps/composer/scripts/check-experimental-deploy.mjs --local-artifact
npx playwright test --config <wrapper> --trace off  (smoke, agent, experimental subset, local, web)
node f1-failure-compare.mjs <candidate log> <baseline log>
node g1-artifact-compare.mjs <baseline out> <candidate out>
```

Scripts are in `evidence/scripts/` as `.txt`. Outputs are in `evidence/out/`. `evidence/SHA256SUMS` covers every
file under `evidence/` except itself.
