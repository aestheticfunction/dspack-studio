# A5: final independent acceptance of N1

**Verdict: ACCEPT. Ready for product-owner merge authorization.**

N1 is corrected at `4c1f2d9541c63a98a0b780dd565058ab17ab14d8`. All eight required points hold, both from the source and
from observed behaviour, at A2UI 0.9.1 and 1.0. The immediate lifecycle regression boundary is intact. The
correction stays inside its authorized boundary, and every retained deferral is still recorded. I found no new defect
introduced by N1 and no regression in an accepted lifecycle invariant. Two optional observations about test coverage
(§8) do not affect acceptance.

This is a narrowly scoped review of N1 and its immediate lifecycle regression boundary. It does not reopen the A5
review or its architecture. I implemented no correction, did not modify PR #191 or its branch, and did not merge,
deploy, activate, release, enable hosted AI or begin A6.

How each claim is marked in this review:

- **observed**: I executed or watched it.
- **source**: I read it in the code but did not observe it running.
- **reported**: the implementer or CI says so. Where I read it from the CI logs myself, it is marked **CI (read)**.

---

## 1. Identities

Checked before the review (`identity/identities-first-check.txt`, 2026-12-14T23:30:54Z) and again before the verdict
(`identity/identities-second-check.txt`, 2026-12-14T23:49:07Z). Every value matched both times; the two records are identical apart from the time.

| Item | Value | Verified |
|---|---|---|
| Repository | aestheticfunction/dspack-studio | yes |
| Draft PR | #191: open, draft, not merged; head `4c1f2d9`, base `caae8de` | yes |
| Revised candidate | `4c1f2d9541c63a98a0b780dd565058ab17ab14d8` (head of `claude/zealous-newton-5ctvpm`) | yes |
| Previously reviewed candidate | `f89ab9e803169cb0d743a0f7a3bf406a63109391`, an ancestor of `4c1f2d9` | yes |
| Expected main | `caae8dee134c3c8217b68485177b2aeeeb6dcba2`; the merge base with `4c1f2d9` is the same commit | yes |
| Review branch | `claude/zealous-cori-db01w0`, at `2fcc96d` before this review | yes |
| Previous corrections review | `2fcc96dfba0963bd51bdf3fe2e36b04a5cc37443` | yes |
| Preserved review commit | `1339869358b4b741206b5569800a1e669a9008b5` | yes |
| Failing-first commit | `af7e781623f11bc0c29cc3350b0799a2cbe78b7e` | yes |
| Correction commit | `7461c16a906e988e07818b6627e3844410105237` | yes |
| Commits `f89ab9e..4c1f2d9` | `1339869` (preservation), `af7e781` (failing first), `7461c16` (fix), `e73a543` (records), `4c1f2d9` (CI record, `A5.md` only) | yes |
| Exact-head CI | run 49403288757: `4c1f2d9`, pull_request, attempt 1, success. `test` success; `protocol-p0` success; `production-hosted-ai-off` **skipped** | yes |
| Emitter / generator | `^0.10.0` / `0.7.1` (declared), resolved 0.10.0 / 0.7.1. The inherited `dspack-gen-theme` alias (gen 0.6.0, emit 0.7.0) is unchanged | yes |
| Lockfile and `packages/` since `caae8de` | 0 lines of diff | yes |

## 2. Preserved reviews

Recorded in `identity/preserved-reviews-check.txt` (observed).

- `1339869` changes only `a5-corrections-review/`: 105 paths, and 0 paths outside it.
- The tree of `a5-corrections-review/` is `198273687d79…` at `2fcc96d`, `1339869` and `4c1f2d9`, so it is preserved
  byte for byte. It has 105 files. `REVIEW.md` has sha256 `d9d6928a…` at both ends.
- Clean `git archive` extracts of `1339869` and of `4c1f2d9` each give 105 files and 104 checksum entries, and
  `sha256sum -c` returns 0.
- The earlier reviews have identical trees at `2fcc96d` and `4c1f2d9`, and their checksums pass at `4c1f2d9`:
  a5-review 125/125, a3 32/32, a3-corrections 16/16, a4 44/44, a4-corrections 66/66.
- a4-sf1-review passes 47/47 at `4c1f2d9`, with the same tree as at `f89ab9e`. It does not exist on the review branch
  and never did, because it is a candidate-side record.

## 3. Records read

- `a5-corrections-review/REVIEW.md` (the N1 finding and the recommended correction).
- `A5.md` §14: disposition, evidence, regression, the retained list in §14.5, and CI at `e73a543` in §14.7.
- Functional `ROADMAP.md` §7.25.
- `functional/a5-evidence/n1/`: `unit-failing-first.txt`, `browser-failing-first.txt`,
  `n1-controls-sensitivity.txt` and `preserved-review-check.txt`.
- The PR description, including its "Exact-head CI at `4c1f2d9` (run 49403288757)" table.

## 4. The production diff, and the eight points

### 4.1 What changed

`git diff f89ab9e 4c1f2d9` touches one production file, `apps/composer/experimental/workspace/simulation-lifecycle.ts`
(+7 −1: a header comment and two `this.evaluations++` lines with their comments). Both lines are in `show()`:

```ts
} catch {
  if (!this.current(t, this.showings)) return;      // own token first
  this.evaluations++;                                // N1: a pending evaluation is set aside
  this.set({ standing: { kind: "unreadable", during: "showing" }, shown: null, showing: false, note: null, said: … });
  return;
}
if (!this.current(t, this.showings)) return;        // own token first
if (!resolution.ok && resolution.code !== "refused") {
  this.evaluations++;                                // N1: a pending evaluation is set aside
  this.set({ standing: { kind: "refused", refusal: refusalOf(resolution) }, shown: null, showing: false, note: null, said: … });
  return;
}
```

**source:**

- In both branches, the counter is raised only after `current(t, this.showings)` has confirmed this showing's own
  token: it is the latest showing, attached, and in the same selection and epoch.
- The code `"refused"` means the governed host's ordinary refusal (data, expand and rules stages). It skips the new
  branch and reaches `shown` with `ok:false`, as before.
- The success path is unchanged.
- `evaluate()`, `select()`, `revised()`, `detach()`, `explain()`, `noteNone()` and `noteShown()` are unchanged.
- Evaluations have no busy flag. A pending evaluation is visible only as the `asking` standing, and `show()` cannot
  start in that standing. So setting an evaluation aside cannot leave the page busy.

### 4.2 The eight points

| # | Point | Source | Observed |
|---|---|---|---|
| 1 | An older ok evaluation cannot overwrite a newer authorization refusal | `evaluations++` makes the pending evaluation's token non-current, so it returns before `set` | Unit R1 and candidate N1-1 pass; on the old code R1 fails ("ok"). Browser CRB and L13 pass at 0.9.1 and 1.0; on `f89ab9e` both show `-sim-unavailable, +sim-show` (§5) |
| 2 | Nor a newer operational failure | Same, in the catch branch | Unit R2 and N1-2 pass; on the old code R2 fails. Browser CRB2 and L14 pass at both versions; on `f89ab9e` both show `-sim-unreadable, +sim-show` |
| 3 | An obsolete showing's refusal or failure cannot invalidate a current evaluation | The token check returns before the counter is raised | Unit R3 (an obsolete showing's own *refusal*, made stale by `revised()`) and candidate N1-3 (a stale showing's *failure*) pass. Negative control (a) breaks both (§6.3) |
| 4 | A fresh evaluation afterwards can recover standing | `evaluate()` takes `++this.evaluations`, a new and current number | Unit R4 and N1-4 pass. Browser L14: Check again, then Show it draws "Create account" at both versions |
| 5 | An expansion or design-rule refusal does not invalidate evaluations | `code === "refused"` skips the branch | Unit R5 (data-stage refusal, `code` "refused", `stage` "data") and candidate N1-5 (expand stage) pass. Negative control (b) breaks both |
| 6 | Successful showings keep their behaviour | Success path unchanged | Unit R6: a successful show with an evaluation pending draws, and the evaluation still applies. L1–L14 and J1–J7 42/42; CR1–CR4 (§7) |
| 7 | Refused or unknown standing is never replaced by outdated usable standing | Points 1 and 2. Also, no evaluation can *start* after a current show in the same selection and epoch: evaluations start only from `select`, `revised` and Check again, and the first two raise `showings`, while Check again appears only when standing is unknown | CRB and CRB2 `afterOlderEvaluation` and `afterDelivered` stay refused or unknown, with no Show it (§5) |
| 8 | Obsolete results cannot change the surface, technical details, action note, announcement or busy state | Early return before any `set` | CRB/CRB2 at both versions, after the release: `since.adds` [] (mutation records), one painted frame equal to the pre-release state, `since.said` [], busy false. L13/L14 assert `gate.nodes` = [] over seven test ids (surface, technical details, action note, unavailable, unreadable, Show it, set-aside), no announcement, `drawnSince` 0 |

## 5. Browser evidence: N1 on `f89ab9e`, absent on `4c1f2d9`

These are my CRB and CRB2 probes, reused unchanged from `a5-corrections-review/probes/cr-async.spec.ts`, with
`cr-gate.ts`. They are observing probes: they record the states and do not assert the defect, which is why they
"pass" on both builds. The verdict comes from what they record. Each was built from its own commit's worktree and run
at `cr-0.9.1` and `cr-1.0` (`results/probes/`).

| Build | Version | After the showing's refusal or failure | After the older evaluation is released | Since the release |
|---|---|---|---|---|
| `f89ab9e` | 0.9.1 | CRB unavailable box, no Show it; CRB2 unknown notice, no Show it | **CRB: unavailable null, Show it offered. CRB2: unreadable null, Show it offered** | CRB `remove sim-unavailable`; CRB2 `remove sim-unreadable`; the painted frame shows Show it with no notice |
| `f89ab9e` | 1.0 | as above | **the same defect** | the same removals |
| `4c1f2d9` | 0.9.1 | the same as `f89ab9e` | CRB: the unavailable box stays ("withdrawn on this device"), no Show it. CRB2: the unknown notice stays, no Show it | adds and removes []; one painted frame equal to the state before the release; no announcement; busy false |
| `4c1f2d9` | 1.0 | as above | as above | as above |

On `4c1f2d9`, CRB's `afterDelivered` (once this tab finally receives the withdrawal broadcast) is still refused, with
no surface and no Show it.

The announcement log on `f89ab9e` shows no new announcement after the release. The defect there is visual and
operational: the refusal or failure notice disappears and Show it is offered again, although nothing was checked
again. That matches the corrections review's N1 record.

## 6. Test integrity

### 6.1 Unit, failing first (observed)

| Run | Result | Classification |
|---|---|---|
| Candidate `simulation-lifecycle.test.ts` at `af7e781` (failing first) | 3 failed, 18 passed (21) | All 3 are **real behavioural** failures: N1-1 gives `{kind:'ok'}` where refused is expected; N1-2 gives ok where unreadable is expected; N1-4 gives 'ok' at its first step. N1-3 and N1-5 are controls and pass. No stub, wording or harness failure. Matches the implementer's `unit-failing-first.txt` |
| My probe (`probes/n1-probe.test.ts`) on the uncorrected lifecycle code (at `af7e781`) | R1, R2 and R4 fail ("ok"); R3, R5 and R6 pass | Real behavioural failures of the same defect |
| My probe at `4c1f2d9` | 6/6 pass | — |

### 6.2 Browser, failing first (observed)

I copied the candidate's `e2e/composer-a5-lifecycle.spec.ts` and `e2e/a5-gate.ts` from `4c1f2d9` into a `f89ab9e`
worktree and ran L13 and L14 against `f89ab9e`'s experimental build (`results/browser/l13-l14-against-f89ab9e.txt`).
Result: **4 of 4 failed at both versions**, all real behavioural failures at the transient-state assertion:

- L13: `["-sim-unavailable", "+sim-show"]`
- L14: `["-sim-unreadable", "+sim-show"]`

This matches the implementer's `browser-failing-first.txt`.

### 6.3 Negative controls (observed)

On a scratch copy of `4c1f2d9`'s lifecycle, I ran the candidate's unit file and my probe together (27 tests)
(`results/unit/controls-reproduced.txt`):

| Variant | Result | Detected by |
|---|---|---|
| (a) counter raised **before** the showing's token check, in both branches | 25/27; 2 fail | candidate N1-3 and my R3: a stale showing's failure or refusal sets the current evaluation aside, and its answer never applies |
| (b) counter raised on **every** `!resolution.ok`, the host's ordinary refusals included | 25/27; 2 fail | candidate N1-5 (expand stage) and my R5 (data stage): the pending evaluation's new answer never applies |
| Restored (file diff 0 lines) | 27/27 | — |

So both controls detect the incorrect implementations. The implementer reports 1 of 21 failing for each variant; my
2 of 27 adds my own matching probe test, so the counts agree.

### 6.4 The hold points and the transient detection (source, then observed)

- L13 and L14 measure the read count of a revision-only evaluation in the build under test (`readsWhileRestoring`).
  They arm the gate after that many reads, so the held operation is the re-evaluation's result *after* its authority
  read (A still approved), not an earlier stage. `gate.waitQueued` asserts the hold took effect before Show it is
  pressed.
- In L13 the cross-tab broadcast is held, so the showing's own authorization is what discovers the withdrawal. That
  is the N1 sequence.
- The transient detection (`gate.watchNodes`, from the mutation records themselves) sees a node that is added and
  removed within one batch. It is the technique the corrections review recommended (OT).
- The failing-first runs (§6.2) show the hold and the detector catch the defect. L2 and L9 are unchanged (OT
  retained).

### 6.5 Adequacy of the five new unit tests

They cover:

- the refusal (N1-1) and the failure (N1-2);
- the stale-showing control (N1-3), using a failure;
- legitimate recovery after both a failure and a refusal (N1-4);
- the host-refusal control (N1-5), at the expand stage.

The browser tests L13 and L14 add transient-state coverage at both versions. I judge this adequate for the correction.
The coverage notes are in §8 (optional): my R3, R5 and R6 cover what the five tests leave out, and all pass.

## 7. Immediate regression boundary

| Check | Result | Basis |
|---|---|---|
| Lifecycle + project-agents units | **44/44** (2 files) | observed |
| Composer units | **1,506/1,506** (92 files). My probe file was removed from the worktree first, so the count is the candidate's own | observed |
| Repository typecheck (`pnpm -r typecheck`) | **exit 0** | observed |
| L1–L14 + J1–J7, both A2UI versions (candidate wrapper config, `4c1f2d9` experimental build) | **42/42 passed**: each of L1–L14 and J1–J7 twice (21 tests per version) | observed (`results/browser/l1-l14-j1-j7-at-4c1f2d9.txt`) |
| B1 (CR1, CR2), B2 (CR3), S1 (CR4), S2 (CRD), O1 (CK-O1): my original targeted async probes on `4c1f2d9`, both versions | **12/12**: CR1, CR2, CR3, CR4 and CRD 10/10; CK-O1 2/2. These probes assert the promises of the accepted correction | observed (`results/probes/regress/`) |
| CRB and CRB2 | §5 | observed |
| Exact-head CI: experimental browser suite | **925 passed, 5 skipped**, none failed or flaky | CI (read) |
| Exact-head CI: units | composer 1,506; composer-core 1,104; authority 421 (3 skipped); every other package passing; independent agent 190/190 checks | CI (read) |
| Exact-head CI: other browser | web 109 (4 skipped); smoke and product 120; agent mode 90; local-only 59; real agent 10 | CI (read) |
| `protocol-p0` | Success, **"baseline unchanged"**. Its known upstream failure rows remain and are not passing tests: spec-runner conformance 66 pass / 33 fail (diagnostic 14/32); python-a2ui-core 35 pass / 17 fail / 8 n/a. catalog-schema 2 pass / 2 n/a; web-core 59; dart-a2ui-lint 6; mcp-transport 48; S3 transcripts all pass | CI (read) |
| `production-hosted-ai-off` | **Skipped** on the pull request. Not passed | CI (read) |
| V5 performance | Overview ratio **1.770** (limit 2.1). Strip 1.156 (limit 1.35). Limits are unchanged (`e2e/composer-v5-drawing.spec.ts:153`, 0 lines of diff since `caae8de`). The Overview ratio is above its watch range and below the limit, so **the watch is preserved**. N1 changes no Overview code, so I attribute nothing to it; I did not re-run CI | CI (read) |

The CI extract is in `ci/ci-extract.txt`.

## 8. Findings

**Blocking: none. Should-fix: none.**

**Optional (do not affect acceptance):**

- **NO1, coverage.** None of the five new unit tests directly covers point 6: a *successful* showing completing while
  an evaluation is pending, where the evaluation must still apply. My probe R6 covers it and passes. The success path
  is unchanged in the source.
- **NO2, coverage.** Control N1-3 uses a stale showing's *failure*. The equivalent stale *refusal* is guarded by the
  same token check, but no candidate test exercises it. My probe R3 does, and it passes; negative control (a) breaks
  it.

**Retained observations, unchanged:** OB, the source-level consequence of N1's minimal correction. When a showing's
own refusal sets aside a pending evaluation, step 1's discovery answer stays the earlier one until the next revision.
This is OB exactly as the corrections review classified it and A5.md §14.5 retains it. It is not a regression. The
standing shown is the newer, correct one.

## 9. Scope and isolation

All observed (`scope/scope.txt`, `isolation/`).

### 9.1 Scope

- `f89ab9e..4c1f2d9` changes **4 non-documentation files**, all inside the correction boundary:
  - `simulation-lifecycle.ts`: the fix;
  - `simulation-lifecycle.test.ts`: tests;
  - `e2e/a5-gate.ts`: test harness;
  - `e2e/composer-a5-lifecycle.spec.ts`: tests.
- The remaining 111 paths are under `docs/`. Two of them match a `*.config.*` pattern; both are my own preserved probe
  configs in `a5-corrections-review/probes/`.
- 0 lines of diff over `f89ab9e..4c1f2d9` in:
  - `packages/` (foundational packages, runtime, schemas, loader);
  - `pnpm-lock.yaml`, the root and composer `package.json` (dependencies and manifests);
  - `apps/authority` (authority and confirmation registry);
  - `.github` (workflows) and the wrangler configs;
  - `tools/`, `protocol/` and `conformance/` (the protocol baselines' locations);
  - `apps/composer/scripts` (including the artifact checks);
  - `discovery.ts`, `eligibility.ts`, `authority.ts`, `withdrawal.ts` and `runtime.ts` (discovery, authorization and
    resolution);
  - `agent-simulation.tsx` and `library.tsx`;
  - `e2e/composer-v5-drawing.spec.ts` (performance thresholds).
- Under `apps/` and `packages/`, no file changed other than the two lifecycle files. No changed path names a
  baseline, prepared lock, wrangler, schema, loader, registry, confirmation, authority, discovery, eligibility,
  runtime, manifest or workflow file.
- Since `caae8de`, there are 0 lines of diff in the lockfile, `packages/`, `.github` and the manifests.

### 9.2 Isolation (`4c1f2d9` builds)

- Default artifact: `check-default-artifact: 30 files clean of 123 markers`, exit 0.
- Each of the 11 A5 markers is in 0 files of `out`, 1 file of `out-experimental` and 1 file of `out-local`.
- **Negative control:** I put the experimental artifact in the default artifact's place, and the check exits 1. Its
  report names **each of the 11 A5 markers**, so they are effective, not merely listed. Restored afterwards: exit 0.
- `check-experimental-deploy --local-artifact`: "out-local carries all 4 runner markers; out-experimental carries
  none", exit 0.

## 10. Retained deferrals: still recorded

`A5.md` §14.5 and `ROADMAP.md` §7.25 both record, unchanged and not reopened:

- OA (with D2), OB, OC, OD, N2 (under O6/A8) and OT;
- the shared `DiscoveryPanel` refresh;
- O2–O7, I1–I4 and D1–D3;
- R9's complete agent-facing data contract, as a prerequisite for P4 and external consumption;
- the native shadcn/ui typed-input and table-text decisions;
- every accessibility and real-device obligation under O6/A8, including the sticky approval bar over keyboard focus
  at 360 and 390 px.

Safari, real iOS and VoiceOver remain unvalidated. Accepted wording and designer-experience observations are
untouched: the diff changes no wording outside code comments.

## 11. Reported versus independently verified

| Claim | Status |
|---|---|
| Unit failing first: 3 real failures, 2 controls passing | **verified** (§6.1) |
| L13/L14 failing first: 4/4 real at both versions | **verified** (§6.2) |
| Controls sensitive to both wrong variants | **verified** (§6.3) |
| L1–L14 + J1–J7 42/42 | **verified** (§7) |
| Composer 1,506; composer-core 1,104; typecheck | Composer 1,506 and typecheck **verified**; composer-core 1,104 is CI (read), not re-run here |
| L13/L14 12/12 over three repeats | reported; not repeated (they ran once per version here: 4/4) |
| Local-only 59; experimental 925 (5 skipped) | CI (read); not re-run locally |
| Exact-head CI recorded in the PR description | agrees with the logs (§7) |
| Preserved review: 105 files, 104/104 | **verified** (§2) |

## 12. Discrepancies, limitations, decisions and my own harness errors

**Discrepancies:**

- Negative-control counts: the implementer reports 1/21 per variant and I got 2/27. The difference is my extra probe
  test, so the results are consistent.
- The brief lists the candidate as 4 non-documentation files; I confirmed exactly 4.
- No other discrepancy.

**Limitations:**

- Chromium only, with emulated widths. No Safari, iOS or VoiceOver.
- I did not measure how often N1 happens under natural timing. The probes use controlled holds of real operations.
- The React commit-to-effect interval (OA) was not probed, since it is retained and outside this scope.
- I did not repeat L13/L14 three times, and did not run the full experimental suite locally; its result is CI (read).
- No screenshots: N1's observable change is the persistence of an existing notice, and the mutation and frame records
  establish it more precisely than an image would.

**Decisions:**

- I ran the CRB/CRB2 probes unchanged from the preserved corrections review, to keep the comparison exact.
- I did not run `cr-shots.spec.ts` SH1. Its assertion that `sim-unavailable` is gone after the release encodes the
  old N1 behaviour, so it is expected to fail on `4c1f2d9` and is superseded.
- I did not rebuild intermediate commits `af7e781` or `7461c16` for the browser; `f89ab9e` and `4c1f2d9` bound the
  production change.

**My harness errors:**

1. My first unit-probe draft omitted the `afterAll` import and the `observed` declaration. Fixed before any run.
2. An initial line-range copy from the earlier probe dropped the `observed` declaration. Added back before any run.
3. My first attempt to read the probe records globbed file names containing spaces, and the reader failed. I re-read
   them with quoted paths. No result was affected.

## 13. Evidence index

| Path | Content |
|---|---|
| `identity/` | first and second identity checks, the preserved-reviews check, and the script that produced them |
| `probes/n1-probe.test.ts` | my unit probe R1–R6 (it builds on the fixture and gate of `a5-corrections-review/probes/cr-lifecycle-probe.test.ts`) |
| `probes/README.md` | which browser probes were reused unchanged from `a5-corrections-review/probes` and `a5-review/probes`, and how they were run |
| `results/unit/` | failing first at `af7e781`, my probe at both codes, controls reproduced, lifecycle + project-agents, composer units and typecheck at `4c1f2d9` |
| `results/browser/` | L13/L14 against `f89ab9e`; L1–L14 + J1–J7 at `4c1f2d9` |
| `results/probes/old`, `results/probes/new` | CRB/CRB2 records at both versions on each build |
| `results/probes/regress/` | CR1–CR4, CRD and CK-O1 on `4c1f2d9` |
| `results/build/` | install and build logs for both worktrees |
| `ci/ci-extract.txt` | the exact-head CI, read from the job logs |
| `scope/scope.txt`, `isolation/` | scope boundary; isolation markers and the negative control |
| `SHA256SUMS` | checksums of every other file in this folder |

**Verdict: ACCEPT. Ready for product-owner merge authorization.** Stopped here: no correction implemented, PR #191
unmodified, nothing merged or deployed, and A6 not begun.
