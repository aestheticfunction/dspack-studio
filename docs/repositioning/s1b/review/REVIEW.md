<!-- Preserved verbatim from the independent security review session ("S1a/S1b security review", 2026-12-01), as delivered. Its four probe files are kept in probes/: three as delivered, and auth-privacy.probe.test.ts as the reviewer's final version, recovered from the review session, which replaces the intermediate copy first kept here (PROBES.md). They were written to run from apps/authority/probes/ at the reviewed head (19d7f70). The dispositions of its findings are in ../README.md, section 14. -->

# Independent security review: S1a and S1b

## 1. Reviewed commits

- **S1a:** `884a9d325867e221a337227a59a3944eec199768` ([aestheticfunction/dspack-studio#155](https://github.com/aestheticfunction/dspack-studio/pull/155)), 12 commits on `main` at `88660e7`.
- **S1b:** `19d7f70aa9cceece9c37a1e5082012ad8705bcc8` ([aestheticfunction/dspack-studio#156](https://github.com/aestheticfunction/dspack-studio/pull/156)), 7 commits on the exact S1a head.
- `main` is still `88660e7`. Both PRs are draft and unmerged.
- Nothing was modified, merged or deployed. Probes are untracked files in scratch worktrees.
- pstack is not defined in any repository I can read (S0 says the same). I applied boundary-discipline, blast-radius and prove-it-works by their plain meaning and installed nothing.

## 2. Executive verdict

- **S1a: accept.** The build-time gate preparation is reproducible and verified before evaluation. Every tampering case I tried was refused, and nothing historical changed.
- **S1b: sound design, four findings to resolve first.** The core invariants held under my own probes: signature-only identity, isolation, check-and-write in one commit, immutability, and no client echo. The four findings sit in the O2 record, the directory's own transactions and AUTH-6.
- The cross-store mechanism is acceptable for a private synthetic pilot once its limitation is restated accurately. It is not "one request" and not a hard 10 seconds.

## 3. Release-blocking findings (all S1b, all reproduced)

| # | Severity | Finding |
|---|---|---|
| B1 | High (policy) | **A suspended approval revives on rollback.** Build A approval, then build B (`needs-recheck`, nobody re-approves), then back to A: `approved` again with the original approval id and no new audit row. Standing is pin equality alone (`apps/authority/src/project.ts:402`), and `test/pins.test.ts:63` pins this as intended. |
| B2 | Medium | **The O2 record understates the window.** The README (line 134) and `directory.ts:16` say "one request". With delivery incomplete, 8 grants by a removed admin committed: 6 separate in-flight requests, plus one principal reused twice. The 10 s is not a hard bound either (section 7). Decision 124 requires the documented guarantee to match the implementation. |
| B3 | Medium | **A reduction that did not happen is reported and audited as done.** Two admins remove each other. The loser's conditional updates change nothing, but it still writes a fence and an `admin.revoke … ok` row into the insert-only directory audit, and answers `changed: true` (`directory.ts:186-196`). The target was still an admin. |
| B4 | Medium | **Directory operations are not ordered against the actor's own removal.** After admin B was removed (`complete: true`), B's in-flight operations still committed: removing another admin, enabling a disabled person, inviting, creating a project. Standing is checked once (`index.ts:165`) and not again in the write. This is a same-store race with no fence and no age bound, so the 10-second acceptance does not cover it. |

## 4. Nonblocking findings and deferred requirements

| # | Severity | Kind | Finding |
|---|---|---|---|
| N1 | Low–Medium | Limitation | `ACCESS_JWKS` is honoured wherever it is set (`auth.ts:44`). It is not a verification bypass, but it replaces the trust root by configuration alone. Remove or build-gate it before any deployment. |
| N2 | Low | Reproduced on SQLite, not in workerd | `INSERT OR REPLACE` silently replaces a definition and an audit row; the insert-only triggers do not fire. No code path uses it, but AUTH-2's "storage rejects any update or delete" is weaker than stated. |
| N3 | Low | Reproduced, in-process only | The artifact hash is over `JSON.stringify` of the parsed object, not the file's bytes. An object with a `toJSON` passed and its code ran. Not reachable from a JSON file or the bundler; hash the raw text. |
| N4 | Low | Limitation | The role index can be written out of order, and its alarm retries without a cap. It authorizes nothing. |
| N5 | Info | Limitation | A tenant admin can grant themselves any project role (two audited steps, by design). First sign-in trusts the token's email once, so the Access policy and identity providers are part of the trust base. |
| N6 | Info | Hypothesis | "Effective at the directory commit" assumes D1 reads come from the primary. Verify in production. |
| N7 | Info | Limitation | The import-boundary tests skip `apps/agent` and transitive package imports. My repository-wide search found no violation. |
| N8 | Info | For S2 | `recheck` adds an approval object to an isolate-wide set shared by every project and tenant. S1b never reads it; it must never become server authority. |

## 5. Artifact integrity

- **Reproducible.** Rebuilt here from the pinned inputs: artifact `038449ff…aea6`, matching the committed lock. The worker-runtime and authority locks are identical.
- **Verified before evaluation.** Thirteen alterations were each refused, and a planted side effect never ran. They covered weakened validator code, one added byte, remapped exports, a dropped component, a fabricated compile error, loosened catalog, altered companion, removed version, extra part, reordered keys and an own `__proto__` key.
- **Compatibility.** Another contract, profile, toolchain or version set is refused, as is a toolchain that does not name the artifact. A governor accepts a preparation by identity, not shape.
- **No fallback.** A refusal throws at module scope, so the Worker does not start. No request input reaches artifact loading or code evaluation.
- **No shared authorization state** in the preparation. Catalogs are frozen, and validator errors are read synchronously, so nothing leaks between governors.
- **Integrity is not provenance.** The lock ships in the same bundle as the artifact, and a forged pair loads. The only effects are a changed toolchain pin (every approval reads `needs-recheck`) and a failed CI rebuild. Trust rests on review of the lock and on CI.
- **Historical pins untouched.** Only the server's toolchain names the artifact; browser pins and definition hashes are unchanged, and no fixture or baseline file is in either diff.

## 6. Authentication and isolation

- **Token verification holds.** RS256 only, exact issuer and audience, `exp`, `iat` and `sub` required, application tokens only, service tokens refused. My additions were all refused: future `nbf`, token only in the cookie or `Authorization`, an embedded `jwk`, PS256, missing `exp` or `iat`, empty `common_name`, non-JSON payload.
- **Deployment key path** (not covered in the PR). With a mocked issuer: one fetch for three requests, 401 when the keys cannot be fetched, rotation followed after jose's 30 s cooldown. Until that refetch the withdrawn key was still accepted from cache.
- **Invitations.** Two subjects racing for one invitation: exactly one binds. A disabled invitee cannot bind. A changed email claim changes nothing after binding.
- **Isolation.** The object checks its own id against the principal and binds at first use. The fence operation is not in the route table, and a forged internal body through public routes was refused. Role checks run before anything is read, so non-members cannot learn what exists.

## 7. O2 ordering and the 10-second bound

- **New requests:** a reduction is effective at its directory commit.
- **`complete: true`:** every fenced object refuses the old epoch. A never-used project's object is fenced by the fan-out. Disable, enable, disable keeps order.
- **Fences:** monotone, acknowledged only after the object's commit, and never overwritten by an older one. Repeated or failed fan-out is safe. No way to lose a fence was found.
- **`complete: false`:** any number of requests that read the directory before the reduction can each commit at an unfenced object. The window closes at the next routed request, a repeated reduction, or the age bound.
- **The bound is not a hard 10 s.** `readAt` is stamped after the directory reads (`directory.ts:91`), and a principal dated up to 10 s ahead is accepted (`project.ts:236`). A request was decided 10.5 s after the reduction committed. The real bound is 10 s, plus directory response latency, plus up to 10 s of Worker-ahead skew.
- **Recommendation:** acceptable locally and for the private synthetic pilot once restated in those terms and B3 and B4 are fixed.
- **Before real external execution:**
  - stamp `readAt` before the first read;
  - narrow the future tolerance;
  - set the bound from measured latency;
  - have a reduction answer the time by which it is guaranteed effective;
  - retry fence delivery without relying on traffic;
  - confirm D1 primary reads.

## 8. Approval rollback and reauthorization

- The implementation matches S0's AUTH-6 as written, but not decision 125 ("suspended until a person approves again… never silently carried forward") or your stated preference. S0's wording should be amended.
- **A mechanism is needed.** Pin equality cannot tell "never left A" from "left and came back".
- **Direction, not implemented:** a durable, monotone toolchain epoch recorded as an explicit transition event. Approvals and restorations bind it, and standing requires both equal pins and the current epoch.
- **Open design question:** an epoch kept only in each object misses a transition the object slept through. A directory-recorded epoch, carried like the authorization epoch and tied to decision 125's deployment preflight, closes that.

## 9. Independently reproduced evidence

| Area | Result |
|---|---|
| Authority suite at `19d7f70` | 93 of 93 pass locally |
| S1a at `884a9d3` | worker-runtime 19 of 19; composer-core prepared, shared-gates, compile and authority 40 of 40 |
| O2 probes (workerd) | 8 tests: B2, B3, B4 and the bound reproduced; three ordering controls hold |
| Lifecycle probes | B1 in workerd; six real interleavings in the object core over Node SQLite all refuse correctly |
| Mutation control | Removing the approval's commit-time checks fails 3 of my 6 interleaving tests |
| Artifact probes | 19 tests, as in section 5 |
| Privacy canary | 28 further positions; the marker is in no response, log line or persisted byte |

- **Node versus workerd.** The interleaving evidence comes from the same object core over Node SQLite, not from workerd, where a preparation does not yield. The test adapters and engine injection are not reachable from requests.
- **Logging.** Only closed keys appeared in log lines. Invocation logs and traces are off in the proposed configuration. This is local evidence only, not production privacy.
- **Environment note.** `pnpm install`'s `prepare` step failed in my worktrees because the scratch path is too long for tsx's socket. The same catalog build, run directly, is clean.

## 10. Startup and CI

- **Startup.** The method is sound for a local claim: whole-process CPU from `/proc`, fresh process per run, control subtracted, on the complete bundle. I did not repeat the benchmark.
- **Code generation.** 23 at startup (11 lint, 11 profile loading, one verified validator source), all from fixed bundled inputs, and 0 while serving. I see no platform or security reason for B2. Production startup is unverified.
- **CI.** `ci` passed on both exact heads (`test`, `protocol-p0`; `production-hosted-ai-off` skipped off `main`, as designed).
- **S1a preview failure.** Workers Builds failed on `884a9d3`; the cause is not established. The available token cannot read build logs (two GETs, refused). The same head builds the deploy artifact locally and passes the default-artifact check, and the builds on S1b's commits, which contain all of S1a, succeeded.
- **S1b boundary corrections.** Three intermediate S1b heads failed `test`; the two corrections fix it and keep the restrictions. The authority is the only app allowed to import the preparation, with its two importers named, and the other check now matches imports rather than mentions.
- **Isolation.** No workflow, deployed Worker configuration or other package references the authority, and the built Composer output at the S1b head contains none of its strings.

## 11. Integration sequence

1. **S1a first.** Have the Workers Build re-run on `884a9d3` from the dashboard (no empty commit) or knowingly accept the gap. Merge with a merge commit, not squash. Merging to `main` deploys the public Composer, so this is a deployment authorization.
2. **S1b conditions.** Land the B2 to B4 corrections on the S1b branch, and record B1 as open and not accepted.
3. **Retarget.** S1b retargets to `main`. That alone does not start CI, so merge `main` into S1b to produce a new head. Check its tree equals the reviewed tree plus the condition commits, and require green CI on that head.
4. **Merge S1b** with a merge commit. The authority stays undeployed.

## 12. Readiness for S1c

Not ready until:

- **B1 is implemented.** A publication binds an approval id, so it must not come back when an approval revives.
- **B3 and B4 are fixed.** Publisher standing will depend on the same directory facts.
- **Publication** binds one exact approval, protocol and audience, and is checked in the same commit as each use.
- **Credentials:** issuance, expiry, rotation and revocation are single-object transactions, with a stated ordering against tenant-level reductions.
- **N1 and N2** are closed before any deployment.
- **Unchanged from decision 132:** later business-operation uniqueness stays independent of protocol, surface, session and credential.

**Conclusion: ACCEPT WITH CONDITIONS.** S1a may integrate as it stands. S1b integrates once B2, B3 and B4 are corrected and B1 is recorded as an open decision that blocks S1c.

The four probe files are in `/tmp/claude-0/-home-user/28770dab-54ea-5a39-8a72-13428763122b/scratchpad/s1b/apps/authority/probes/`.