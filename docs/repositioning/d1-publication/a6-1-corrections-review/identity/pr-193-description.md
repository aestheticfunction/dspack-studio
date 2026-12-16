**A6.1 only: foundations — truthful and safe states that exist today.** Draft. The independent review (`4055ad9`) found **TARGETED REVISIONS REQUIRED**. This head corrects **F-1, S-1 and S-2 only**, as the owner authorized, and stops at the targeted review-ready checkpoint. Not to be merged by this session. A6.2 and A6.3 are not authorized and not begun.

Records: `docs/repositioning/d1-publication/functional/A6.1.md` (section 16 for the corrections), `A6-DECISIONS.md` (section 6), `ROADMAP.md` (7.32). The review, preserved unedited: `docs/repositioning/d1-publication/a6-1-review/`. Evidence: `a6-1-evidence/corrections/`.

## Targeted corrections (after the review of `0fe84d9`)

- **Review preserved** (`c13737a`, documentation only): 95 files, 94 of 94 checksums pass, tree equal to `4055ad9`'s. Earlier reviews, `A6-ARCHITECTURE.md` and its evidence are unchanged.
- **F-1, a kept version written twice** (`b882283` tests, `5cb1ddb` fix). In the Sample, an approval followed by a packaged-draft discard wrote a finalized version this build can't open a second time, and four times after a second session. A record that holds it twice is refused "given twice" once a build can open it.
  - Cause: `approveVersion` returns the re-read versions list, kept versions included, as the session's `stored.approved`. The discard's `approvedToStore` then prepended the kept versions again.
  - Fix: `approvedToStore` skips a kept definition when the list already holds an **identical** one.
  - Two **differing** definitions under one id and version are both kept, as stored; neither is dropped or chosen.
  - Copies already stored are not repaired.
  - No loader, schema, record, envelope or package change; `approveVersion` and `draftsToStore` are unchanged.
- **S-1, registry commit uncertainty.** `addProjectEntry`'s `not-listed` is now **`commit-unconfirmed`**. The store accepted the write, but the read-back threw or differed, so the project may be listed or not, and the result says neither.
  - The module documents three outcomes: nothing written, written and confirmed, written and not confirmed.
  - Still unused. No extra write, retry, rollback or removal. `projects.ts`, `createProject` and both import paths are unchanged.
  - **A6.3 prerequisite** (recorded, not implemented): an unconfirmed commit never directly authorizes deleting staged project content.
- **S-2, V6d attribution.** The earlier description said the `composer-v6d.spec.ts:232` failure at A2UI 1.0 happened because "the Sample's 1.0 approval seed was missing in one worker". That was an inference the log does not support, and it is withdrawn.
  - What was observed: the eligible Hotel results card's thumbnail locator found no element within 20 s. Its cause is **not established**.
  - Later results: 6 of 6 (focused, mine); 20 of 20 on two workers, 120 of 120 on three, and a full three-worker run with 946 passed and none failed (the review); and exact-head CI.
  - No V6d code or test changed.

**Failing first** (against `0fe84d9`'s source): F-1, 6 of 11 fail, each on its intended assertion; the 5 that pass are the set-up, a direct discard, the loader's own refusal (the negative control) and two project controls. S-1, 5 of 16 fail, all on the result code.

**Passing at `5cb1ddb`:**
- Units: A6.1 unit files 94 of 94; Composer 1,611 of 1,611 (99 files); composer-core 1,104; `pnpm -r typecheck` exit 0.
- The review's probes R2, R3 and R4 show no duplicate and `commit-unconfirmed`. The ordinary chain's record digests equal `main`'s.
- Browser, on the configured two workers: **274 of 274**. That covers the A6.1 spec, the Sample's authoring, approval, withdrawal and discard specs, the project and earlier increments' specs, and the whole V6d file at both A2UI versions, `:232` included.

**Isolation:**
- Default artifact against `main`'s, built in the same directory: 27 of 30 files byte-identical, and the runtime keeps production's name. The three pages differ only in the build id and the per-build React key.
- `30 files clean of 123 markers`.
- `out-local carries all 4 runner markers; out-experimental carries none`; the config check passes.
- The registry helper is in no artifact.
- Production at 22:02Z and again at 23:51Z: deployment `00a28c84` still serves `ce724afc` at 100%; nothing was deployed.

**Exact-head CI**, read from the job logs:
- **Final head `33c870b`** (run 49664553880, merge `5a4caec` of `33c870b` into `1f44d45`):
  - **Attempt 1 failed.** The experimental step had 943 passed, 5 skipped and **3 failed**, all at A2UI 0.9.1: `composer-v1-bar.spec.ts:269` (V1.7 at 1440 px), `composer-v2-stage.spec.ts:265` (V2.1 at 390 px) and `composer-v4.spec.ts:63` (section A). Every other step passed.
  - The previous head's run also failed. That was `f01fb86a`, run 49658699687, docs only: 945 passed, 5 skipped and 1 failed, `composer-playground.spec.ts:561` at A2UI 1.0 (at 1280 px). That head was superseded and its run was not repeated.
  - No file outside `docs/` differs between `5cb1ddb`, `2be2ebce`, `f01fb86a` and `33c870b`. The runs at `5cb1ddb` (49655942649) and `2be2ebce` (49657394711) both passed, with 946 experimental tests.
  - Locally, the four failing tests passed 45 of 45 with `--repeat-each 3` on the configured two workers.
  - I kept attempt 1's log, then re-ran only the failed job, once. **The cause of these failures is not established.** I make no claim about it, and no test or code was changed.
  - **Attempt 2 passed:** `test` and `protocol-p0` passed, as did Workers Builds; **`production-hosted-ai-off` was skipped**, not passed.
  - Units: Composer 1,611, composer-core 1,104, authority 421 (3 skipped); typecheck: 18 packages Done; prepare-gates matches its lock; S3 interop 190/190.
  - Browser: web 109 (4 skipped), smoke 131, agent 90, experimental **946 passed, 5 skipped**, local 59, real agent 10. No failed or flaky lines.
  - `30 files clean of 123 markers`; `out-local carries all 4 runner markers; out-experimental carries none`.
  - `baseline unchanged`; S3 validators 146 (n/a 1) / 166 / 128.
  - Strip 1.08, Overview 1.58. Thresholds and the watch are unchanged.
- **`5cb1ddb`, the last commit to touch code or tests** (run 49655942649; logs in `a6-1-evidence/corrections/ci/`):
  - `test` and `protocol-p0` passed, as did Workers Builds; **`production-hosted-ai-off` was skipped**, not passed.
  - No line in the log is failed, flaky or did-not-run.
  - Units: Composer 1,611, composer-core 1,104, authority 421 (3 skipped); typecheck: 18 packages; S3 interop 190/190.
  - Browser: web 109 (4 skipped), smoke 131, agent 90, experimental **946 passed, 5 skipped** on two workers, local 59, real agent 10.
  - `30 files clean of 123 markers`; `out-local carries all 4 runner markers; out-experimental carries none`.
  - `baseline unchanged`; S3 validators 146 / 166 / 128.
  - Strip 1.05, Overview 1.60. Thresholds and the watch are unchanged.

**Retained, not implemented:** I-1 to I-7, O-1 to O-4, D-2 (multi-tab snapshot), the V6d cause, the six before-A6.2 and six before-A6.3 checkpoints, and every exclusion and watch.

## A6.1 as first submitted (unchanged by the corrections)

- **G1, finalized is not approved (A6-D1, A6-D2).** In an own project, a finalized version with no approval recorded on this device reads **"Finalized · not approved on this device"**. An authority that can't be read reads **"approvals on this device can't be read"**, never "not approved" or "withdrawn". Withdrawal is offered only for an approval this device has recorded. The Sample is unchanged.
- **Own-project origin safety.** `originOf` treats every own-project version as this device's, whatever its origin entry says. It never gets the packaged approval. This is enforced at the workspace boundary; composer-core is unchanged.
- **G2, unopenable drafts are kept (A6-D7).** Every drafts and versions writer keeps a stored definition the project's design system refuses. Its id counts as taken, numbering starts above it, and a draft that would replace it is refused.
- **G3, a registry write that reports failure.** `addProjectEntry` in `app/project-registry.ts`, imported by nothing until A6.3.

None of these change: the definition schema, the loader, runtime hashes or identity, gates locks, `packages/`, server authority policy, record schemas or envelope versions, dependencies, manifests, the lockfile or protocol baselines. Nothing is migrated.

`production-hosted-ai-off` is skipped on pull requests; it is reported as skipped, not passed.

Stopped at the targeted review-ready checkpoint: not self-accepted, not merged, A6.2 and A6.3 not begun. The next review is to verify F-1, S-1, S-2 and their immediate regression boundary only.

https://claude.ai/code/session_013DBMAevXzzKgrDptHGjMWJ

---
_Generated by [Claude Code](https://claude.ai/code)_
