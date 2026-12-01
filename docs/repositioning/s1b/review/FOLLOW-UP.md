<!-- Preserved verbatim from the independent security review session ("S1a/S1b security review", 2026-12-01): its follow-up review of the S1b remediation, as delivered. Reviewed heads: S1b c0a9dcee61b42e7ee025e53317f7e46e57c39288, S1a 884a9d325867e221a337227a59a3944eec199768. The follow-up probes it mentions, and the final privacy probe it names, were recovered from that session and are kept in probes/; see PROBES.md. The scratch paths below are the reviewer's and no longer exist. The product owner's acceptance is recorded in ../../DECISIONS.md, decisions 145 to 150. -->

# Follow-up review: S1b security remediation

## Reviewed head

- **S1b:** `c0a9dcee61b42e7ee025e53317f7e46e57c39288` ([aestheticfunction/dspack-studio#156](https://github.com/aestheticfunction/dspack-studio/pull/156)), four commits on the previously reviewed `19d7f70`.
- **S1a:** unchanged at `884a9d3`, and still the exact base of S1b. `main` is still `88660e7`. Both PRs are draft and unmerged.
- The remediation touches only `apps/authority/` and `docs/`. There is no new route, dependency, workflow or Worker configuration.
- Nothing was modified, merged or deployed. My probes are untracked files in a scratch worktree.

## Disposition

| # | Disposition | What I verified |
|---|---|---|
| B1 | **Resolved** | The required A → B → A sequence, below. |
| B2 | **Resolved**; limitation accurately stated | Stamp before the read, separate limits, both enforced at the commit. |
| B3 | **Resolved** | The loser of a mutual removal is refused and leaves no trace of success. |
| B4 | **Resolved** | Actor standing is checked inside the transaction for all five mutations. |
| N1 | **Resolved** | A configured `ACCESS_JWKS` is ignored; only the issuer's keys count. |
| N2 | **Resolved** | 25 replacement and collision attempts refused in the Worker runtime's SQLite. |

## Independently reproduced

**B1, toolchain epochs**
- **The required sequence.** Approve under A at epoch 1. Under B at epoch 2 the approval is `needs-recheck` and its validation is `stale-validation`. Back under A at epoch 3 both are still refused, and only a fresh validation and approval stands.
- **Around it.** A reapproval under B stands under B and stops counting at epoch 3. A project inactive through both transitions reads `needs-recheck` on its first request. Every state survives a restart.
- **Build identity.** A build the active epoch does not name is refused for every project operation, before activation and after it. At the object, an observation naming another build, an older epoch, epoch 0 or an empty build is refused.
- **Barrier.** A request read after begin carries the flag and is refused at the Worker and the object, and stays refused after an abandon.
- **Drain.** A request read before begin is decided only within its lifetime. Activation before the drain is refused. With the stamp forced fresh (a clock outside the assumption), the old object still decides it, but nothing it writes counts under the new epoch.
- **Monotonicity.** Two concurrent begins give one pending. An abandoned epoch is never reused. Nine direct attempts to replace, lower, reactivate, rename or delete an epoch or audit row were refused.
- **Fail closed.** No epoch, or a malformed one, refuses every project operation.
- **Epoch at the commit.** A newer epoch observed during an approval's preparation refuses the older request at its commit.

**B2, cross-store revocation**
- A principal whose directory read took 10.5 s is refused. The same observation with only its stamp refreshed is decided, so age alone was the reason.
- A stamp 0.6 s ahead is accepted; 1.6 s ahead is refused. The old behaviour (9.5 s ahead) is refused.
- A principal that outlives its lifetime during preparation is refused at the commit.
- With delivery incomplete, seven in-flight requests still commit, which the record now states as "any number". A repeated reduction answers `unchanged` and completes delivery.
- The record's bound (lifetime plus Worker-ahead skew, not a hard real-time guarantee) is accurate. The five production prerequisites are retained.

**B3 and B4, directory transactions**
- **Mutual removal.** The loser gets `forbidden`. The target stays an admin with an unchanged epoch, no fence is written, and the only audit row is a refusal with no target.
- **Removal first.** All five in-flight operations by the removed admin are refused, change nothing, and are audited as refused.
- **Operation first.** All five commit and are audited `ok` with their target.
- **Rollback.** A failed guard rolls back statements before and after it in the same batch and leaves no guard row.
- **Truthful outcomes.** A target that moved mid-operation is re-read and answered `unchanged`, with one epoch step. Duplicates are `conflict`.

**N1 and N2**
- A token signed by a configured key is refused, even when it reuses the issuer's key id. The bundle no longer mentions `ACCESS_JWKS`.
- Issuer path: one successful fetch serves three requests; unreachable keys give 401; a rotation is followed after the 30 s cooldown, and the old key is served from cache until then, as documented.
- Historical records were byte-for-byte unchanged after the 25 attempts. Legitimate inserts, one restoration, one revocation and a rising fence still work.

**Regression**
- The authority suite passes locally, 120 of 120. CI run 46559057251 succeeded on the exact head (`test`, `protocol-p0`), and its Workers Build succeeded.
- All 49 recorded mutations are caught. Three of my own mutations (epoch dropped from standing, standing guard removed, stamp moved after the read) each fail my follow-up probes for the intended assertion.
- My original probes re-run on this head: artifact 19 of 19, interleaving 6 of 6 (with the principal's new field), token shapes 8 of 8, and 28 canary positions with no echo in responses, logs or persisted bytes. This is local evidence only.

## Remaining merge blockers

None.

## Accepted limitations and deferred requirements

Unchanged: N3, N4, N5, N6, N7, N8, and the B2 production prerequisites.

New observations, all low severity and none blocking; I recommend recording them as gates before the authority's first deployment:

- **Build identity is manual.** It is the lock plus a hand-raised `AUTHORITY_VERSION`; no test ties it to the source. A decision-logic change shipped without raising it serves under the existing epoch and existing approvals keep standing.
- **The drain has no floor in code.** `beginTransition` takes it from the caller; zero and negative values were accepted and activated immediately. The record says it is "set at least" the lifetime plus tolerance plus margin, and the preflight computes it from the configuration to be deployed rather than the longest of the builds running. The effect is contained, as shown above.
- **Tenant-level operations are not gated by build.** An invitation succeeded under a build the active epoch did not name. The record says "serves projects" throughout, so it is consistent, but the scope should be stated.
- **Directory point-in-time recovery.** Implemented: objects refuse an older toolchain epoch and fenced principals. Not implemented, so the account owner's job: record the highest epoch before restoring, re-apply reductions made after the restore point, and raise person epochs above existing fences. The record's instruction to read each object's epoch from its authority read does not work in that state, because the object refuses that read too.
- **Object `meta` rows.** The epoch mark and project binding are guarded only against a lowering update. No code path replaces them, a missing or rewritten row refuses everything, and a lowered mark is raised again from the directory before any decision.
- **Preserved privacy probe.** `review/probes/auth-privacy.probe.test.ts` is an intermediate copy and its canary block errors in setup. My final version is at `/tmp/claude-0/-home-user/28770dab-54ea-5a39-8a72-13428763122b/scratchpad/s1b/apps/authority/probes/auth-privacy.probe.test.ts`.

## S1a preview failure

On the log you retrieved, I classify it as a successful application build followed by a failed Cloudflare version upload (HTTP 503 from the Worker versions API), consistent with a transient infrastructure or connectivity failure. The underlying cause is not established. I could not read the log myself; nothing I found contradicts it, and the same head builds the deploy artifact locally. Decision 139 and section 14 still say the cause is unresolved and can be updated at your discretion.

## Integration sequence

Subject to your explicit authorization:

1. **Merge S1a** with a merge commit, not squash. This deploys the public Composer, so it is a deployment authorization.
2. **Retarget S1b** to `main`. Retargeting does not start CI, so merge `main` into the S1b branch, confirm the new head's tree is identical to `c0a9dce`, and require green CI on that head.
3. **Merge S1b** with a merge commit. The authority stays undeployed.

## Readiness for S1c

Ready to begin once integrated. S1c should:

- bind each publication to one approval id and its toolchain epoch;
- add its authority-creating operations to the barrier and raise `AUTHORITY_VERSION`;
- keep credential issuance, rotation and revocation as single-object transactions;
- close N4 before S1c acceptance;
- leave decision 132 unchanged.

**Conclusion: ACCEPT.**

My follow-up probes are in `/tmp/claude-0/-home-user/28770dab-54ea-5a39-8a72-13428763122b/scratchpad/r2/apps/authority/probes/`.