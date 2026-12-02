<!-- Preserved verbatim from the independent S1c security review session (2026-12-01): its final report, as delivered. It reviewed the exact S1c head 8deafbfa01d280bec2715fcecaac763a10fbe23d. Its four probe files are kept in probes/, rebuilt from that session's own transcript and unmodified (PROBES.md). They were written to run from apps/authority/probes/ at the reviewed head. The probe path in its last line is the review session's scratch container, which no longer exists. The acceptance and the dispositions of its observations are in ../README.md, section 13, and decisions 160 to 166 (../../DECISIONS.md). -->

# Independent security review: S1c publication and scoped agent credentials

## Reviewed head

- **S1c:** `8deafbfa01d280bec2715fcecaac763a10fbe23d` ([aestheticfunction/dspack-studio#158](https://github.com/aestheticfunction/dspack-studio/pull/158)), three commits on `871f01b`, which is current `main`. Draft, unmerged.
- The diff touches only `apps/authority/` and `docs/`. No dependency, lockfile, workflow, Worker configuration or log-vocabulary change.
- Nothing was modified, merged or deployed. My probes are untracked files in a scratch worktree.

## Executive verdict

S1c enforces what the record and decisions 151 to 159 say, with one low-severity exception in build-identity coverage. No material defect was demonstrated. The five accepted product decisions are implemented as decided.

## Reproduced blocking findings

None.

## Publication lifecycle (AUTH-11)

- **Separate and explicit.** Only a publisher publishes. An approver, a viewer and a tenant admin without the role each get `forbidden`.
- **Every binding is checked.** Twelve wrong or missing bindings were each refused with their own code, and none wrote a publication:
  - `ineligible`: no approval, the other A2UI version, that version's approval id, a random approval, another project's approval;
  - `altered`: wrong hash;
  - `unknown`: unknown definition, random audience, another project's audience;
  - `conflict`: wrong generation;
  - `unsafe`: an unsafe definition.
- **Checked in the commit.** With a publication held between preparation and commit, each of these in the gap refused it and nothing was written: a withdrawal; a withdrawal plus restoration; the publisher's role revoked; a newer toolchain epoch.
- **No revival.**
  - Withdrawal ends every publication of the definition in the same transaction.
  - After a restoration, naming the old approval is `ineligible`. Only a new request naming the new approval and generation publishes, with a new id.
  - After a transition to B and a rollback to A, the publication stays `revoked: toolchain` and the old approval is `needs-recheck`.
- **Idempotent and durable.** The same request again returns the same id with `changed: false`. A revocation repeats as unchanged. All rows survive a restart.
- **Defence in depth.** With the explicit ending on an epoch change removed, the publication still read `void`, never `live`.

## Credential security (O13, ID-4, ID-7)

- **Secrets.** 2,000 generated secrets were distinct, 43 base64url characters, 32 bytes. Only the SHA-256 reaches the object. Digests are compared with the runtime's constant-time function, and every stored secret is compared.
- **Plaintext once.** Each secret appeared only in its issuing or rotating response, and in no persisted byte. Hashes appeared in no response or log, and only in the object's storage. Credential-bearing responses are `no-store`.
- **One answer.** Seventeen unauthenticated variations returned identical status, headers and bytes: malformed in nine shapes, unknown id, wrong secret, another credential's secret, another project's id, revoked, rotated out, expired, and a person's token in either header.
- **Timing.** The record does not claim timing indistinguishability; it states that a known id reaches the object and takes longer.
- **Expiry.** On a controlled clock: now + 1 ms is accepted, exactly 90 days is accepted, 90 days + 1 ms is refused. A credential is valid until the millisecond before expiry.
- **Rotation.**
  - Seven days is accepted; seven days plus one second is refused by the object itself.
  - An overlap longer than the remaining life ends with the credential, and the expiry never moves.
  - The old secret works until the millisecond before its deadline.
  - A rotation during an overlap is `conflict`, including twenty at once; there were never three live secrets.
- **Revocation.** Every secret stops at the next request. Accepted authentications all carried a sequence below the revocation's. Revoked and expired credentials stay refused after a restart.
- **ID-7.** At the object, an agent's principal is refused for nine human operations, and a person's for the agent operation. Through the Worker, a credential on administration routes is 401. Agent paths other than `GET /agent/v1/whoami` are refused.
- **Lost responses.** Nothing can show a secret again. Recovery is revoke and reissue.
- **Accepted decisions hold.** A tenant admin can revoke and list but not issue or rotate. An ex-publisher's credential still authenticates until someone revokes it.

## Toolchain transitions

- **Derived identity.**
  - The digest covers 233 files: 14 authority sources, 25 composer-core, 3 contracts, 188 dependency files, the prepared artifact and its lock. It also covers the migrations, the bundler version and options, build defines and the runtime settings.
  - The same tree gives the same bytes and identity.
  - The identity moved for a one-line authorization change, a comment, a shared-rule file, a migration and a define.
  - The hashed runtime settings equal the proposed configuration's.
- **One reproduced gap (low).** Changing `apps/authority/tsconfig.json` (`useDefineForClassFields`) changed the bundle's bytes but not its identity. The bundler reads that file, yet it is not among the bundled inputs. Decision 154 says any change to how the Worker is built is a new build, so the record is stronger than the code here. Deriving the identity from the produced bundle's bytes would close this class.
- **Drain floor.**
  - The formula holds in both directions: 15,000 ms between a (2 s, 0.5 s) epoch and a (10 s, 2 s) one.
  - Code refuses short, zero, negative and fractional drains.
  - The schema alone refuses six hand-written inserts, an early activation, and rewrites of bounds or `not_before`.
- **Bounds.** A Worker configured 1 ms beyond its epoch's lifetime or tolerance serves no project operation and no agent. The object refuses the same on its own.
- **Barrier.** While pending: publication, issuance and rotation are refused. Revoking a credential, unpublishing, withdrawing, role revocation, reads, audiences, role grants and agent `whoami` continue. Abandoning restores everything and ends nothing.
- **A build the active epoch does not name** performs no project operation at all, revocation included, and authenticates no agent. So "stopping is never barred" is true of the barrier, not of a superseded build. Tenant-level reductions still work from any build.
- **Tenant-level increases.** Enable, invite and project creation are refused by a non-active build and audited as refused. Disable and admin removal succeed.
- **Credentials across transitions.** The credential authenticated under B and after rollback, while its publication stayed ended.

## N4 disposition

**Resolved.**

- **Sequence-aware.** Every order of grant, revoke and grant ended as the newest write. Duplicates and late older writes changed nothing. Backward updates and deletes are refused.
- **Never grants.** A locator forced live after revocation still gets 401. A locator moved to another project gets 401. A role listed live in the index with no role in the object reads nothing.
- **Delays only.** With delivery failing, issuance and revocation still decide at the object. A failing row does not block a later one.
- **Bounded.** Attempts ran at 0, 1, 5, 21, 85, 341, 1,365 and 4,965 seconds, none before its due time, including across a restart. The row was then `exhausted` with eight attempts.
- **Final.** Over the next 30 days of alarms and requests there was no further attempt and no new alarm. The authority read reports one exhausted row, with one audit row.

## Independent probe results

| Evidence | Result |
|---|---|
| Authority suite, run locally | 181 of 181 |
| CI run 46669119394 on the exact head | Success: `test`, `protocol-p0`; Workers Build success |
| Recorded mutations | 92 of 92 caught |
| My probes | 25 tests in 4 files, all passing |
| My mutation controls | 7 of 7 fail the intended assertion |

- **The corrected digest test works.** Making the digest silently omit the authority's own `src/` files fails it on `src/project.ts`.
- **My other six mutations** each failed one of my probes:
  - approval identity not required;
  - revocation ignored;
  - rotation during overlap;
  - no exhaustion;
  - withdrawal not ending publications;
  - an epoch change not ending publications.
- **Privacy canaries.** Twenty refused inputs across the new routes appeared in no response, log line or persisted byte. Log lines carried only the existing closed keys. A legitimate credential label was stored only in the object. Local evidence only.
- **Isolation.** Another tenant's person was refused on all eight new routes, identically to ids that do not exist. Another project's credential id selects nothing.
- **Storage.** Fifteen replacement, revival, rebinding, widening and deletion attempts on the new tables were refused in Node's SQLite. I did not repeat these in workerd; the PR's own immutability test covers that runtime.
- **Unchanged.** No fixture, baseline, browser or Composer file is in the diff, and no startup dependency was added. I did not repeat the startup benchmark.

## Accepted limitations and deferred requirements

All previously deferred deployment requirements stand, including the ten you listed. New observations, none blocking, for the same pre-deployment list:

- **Build identity coverage** (reproduced, above).
- **Activation time is the operator's statement.** The schema compares recorded times. An activation with a claimed later time succeeded 203 ms after begin. The record states the one-operator-clock assumption; preflight tooling should never take the time as a parameter.
- **Directory index tables accept `INSERT OR REPLACE`.** A locator was moved to another project that way. No code path does this and the credential then authenticated nowhere. It belongs with production trigger verification.
- **First sign-in is bound by any build.** An invitation became active through a build the active epoch did not name. It is a standing increase outside decision 156's list.
- **Agent authentication logs carry no credential id.** Per-credential rate limiting and monitoring will need one closed field.
- **Limits held in code only.** Two live secrets and the 90-day maximum are enforced in the commit, not in the schema.

## Readiness for S2a and S2b

- **S2a:** ready to begin. N8 stands: runtime approval objects must never become server authority.
- **S2b:** ready to design on this base, with these carried in:
  - every use of a publication is decided in the commit from its derived state, after the epoch is observed, never from the stored row alone;
  - sessions and surfaces bind publication, approval, credential and epoch, and their creation joins the barrier;
  - each agent operation enforces its scope;
  - credential abuse limits and usage counters exist before any deployment.
- **Decision 132 is unchanged.** A credential's identity must not become the identity of a consequential business operation.

**Conclusion: ACCEPT.**

My probes are in `/tmp/claude-0/-home-user/28770dab-54ea-5a39-8a72-13428763122b/scratchpad/c1/apps/authority/probes/`.