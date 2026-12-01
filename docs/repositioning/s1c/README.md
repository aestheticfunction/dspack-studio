# S1c: publication and scoped agent credentials

Authorized by the product owner on 2026-12-01, after the S1a and S1b integration and the acceptance record ([aestheticfunction/dspack-studio#157](https://github.com/aestheticfunction/dspack-studio/pull/157)). It implements S0's S1c ([s0/README.md](../s0/README.md), section 9) with the owner's O5 and O13 decisions, the follow-up review's residual findings, and N4. Decisions 151 to 159 ([DECISIONS.md](../DECISIONS.md)).

**Accepted** by the independent security review at `8deafbf` and by the product owner (decisions 160 to 165), and merged as `b547831`. Acceptance, integration and production verification: section 13.

**Local only.** Nothing is deployed, provisioned or connected to a Cloudflare account:
- no Worker, Durable Object namespace, D1 database, route, Access application or credential exists for the authority;
- every credential here is synthetic, made in the local test harness;
- the public Composer is unchanged.

**Stops at:** credentials that authenticate and can do nothing, and publications that bind an approval and an audience and are used by nothing yet. The only agent route is `GET /agent/v1/whoami`. Discovery, sessions, surfaces, actions, tools and MCP are not implemented (S2, S3).

## 1. Result

- **Publication (O5, AUTH-11).** A publisher's separate, explicit request. It binds:
  - one exact immutable definition: composition, version and hash;
  - one A2UI version;
  - the approval that stands, by id and generation;
  - the current toolchain epoch and build;
  - one audience of the project.

  Every one of these is checked inside the commit that writes it. A publication never approves anything. A withdrawal ends it in the same transaction, and a toolchain transition ends it when the object learns the new epoch. A restoration, a reapproval or a rollback never brings it back: a fresh publication is a new, explicit request.
- **Agent credentials (O13, ID-4, ID-7).** Issued, rotated and revoked by a publisher, and held by the project's object alone; the directory only routes. Each credential:
  - is `afc_<id>.<secret>`, with a 256-bit secret from the runtime's cryptographic random source;
  - is stored only as the secret's SHA-256;
  - is returned in plaintext once, on issuance or rotation;
  - is compared in constant time;
  - expires within 90 days;
  - has closed, explicit scopes;
  - is scoped to one tenant, project and audience.

  Rotation overlaps by at most seven days and never extends the expiry. Revocation stops every secret at the next request. Every failure, whether unknown, malformed, wrong, expired, revoked or rotated out, is one byte-identical `unauthenticated` answer. No credential reaches an administration route, and no person's token reaches the agent route.
- **Transition safeguards (the follow-up review's residual findings):**
  - **Build identity** is derived by the bundler from everything the Worker bundles; nothing is raised by hand.
  - **The drain** has a floor, enforced in code and in the directory's own schema, computed from the outgoing and incoming epochs' recorded bounds.
  - **The barrier** now also stops publication, credential issuance and rotation.
  - **Tenant-level writes** that raise standing need the active build. Stopping is never barred.
- **N4 (decision 144),** required before S1c acceptance, is resolved:
  - index writes are sequence-aware, and a revocation is a tombstone;
  - retries are bounded and back off;
  - an exhausted delivery is recorded.

  An index can delay access, never grant it.
- **Tests.** 181 in 18 files: 120 S1b tests, kept and updated where S1c changed an interface, and 61 new. All but the unit and core-interleaving files run in the local Worker runtime.
- **Failing-first.** All 92 recorded mutations are caught: the S1b catalogue rerun, plus 43 for S1c ([failing-first.txt](failing-first.txt)).

## 2. What was built

| File | What it is |
|---|---|
| `apps/authority/src/credential.ts` | The credential format: strict bearer parsing, secret generation, the secret's digest, constant-time comparison |
| `apps/authority/src/project.ts` | Audiences, publications and credentials in the project's object; the agent operation; publication endings on withdrawal and epoch; the bounded, sequence-aware index outbox |
| `apps/authority/src/project-schema.ts` | Object migration 3: `audiences`, `publications`, `credentials`, `credential_secrets`, `index_outbox`, with their guards |
| `apps/authority/src/index.ts` | The S1c admin routes, secret generation for issuance and rotation, and the one agent route |
| `apps/authority/src/directory.ts` | Sequence-aware role index and credential locators, the agent's routing read, the epoch bounds check, the tenant-level build policy |
| `apps/authority/src/toolchain.ts` | Epoch bounds and the drain floor |
| `apps/authority/src/build.ts`, `scripts/bundle.mjs` | The derived build identity |
| `apps/authority/migrations/d1/0003_s1c.sql` | Epoch bounds and the drain floor in the directory's schema; the role index's tombstones; credential locators |
| `apps/authority/test/` | `publication`, `credentials`, `s1c-transactions`, `s1c-transition`, `s1c-index`, `s1c-privacy`, `s1c-units`, and shared steps in `s1c.ts` and `core.ts` |

No new dependency. No change outside `apps/authority` and `docs`. Composer, its fixtures, pins and protocol outputs, dspack-emit and dspack-gen are untouched.

## 3. The publication contract

All under `/admin/v1/t/{tenant}/p/{project}/`, with the API's envelope, schema version and closed refusal codes (S0 section 5).

| Request | Role | Body | Answer |
|---|---|---|---|
| `POST audiences` | Publisher | `{slug}` | `{audienceId, slug}`. The same slug again: `conflict` |
| `POST publications` | Publisher | `{composition, version, definitionSha256, protocolVersion, approvalId, approvalGeneration, audienceId}` | `{publicationId, approvalId, toolchainEpoch, changed}`. The same publication again: `changed: false` |
| `DELETE publications/{publicationId}` | Publisher or tenant admin | none | `{changed, revokedSeq}`. A repeat changes nothing |
| `GET publications` | Any role | none | The audiences, and every publication with its state: `live`, `revoked` (with its reason) or `void` |

**What the commit decides, with nothing awaited between the check and the write:**
1. The principal is fresh and observed this build at this object's epoch.
2. No transition barrier is up.
3. The person holds `publisher` here.
4. The audience is this project's (`unknown` otherwise).
5. The definition is not withdrawn (`withdrawn`).
6. Its approval in this A2UI version stands under the current pins and epoch (`needs-recheck` otherwise).
7. The approval named is exactly the one that stands (`ineligible` otherwise), at the generation named (`conflict` otherwise).

Before the commit, the preparation:
- recomputes the stored definition's hash and compares it with the restated one (`altered`);
- refuses an unsafe definition (`unsafe`);
- computes the current pins.

**How a publication ends, and why it never comes back.**
- **Withdrawal.** Every publication of the definition, in every A2UI version, is revoked in the withdrawal's own transaction, with reason `withdrawn`.
- **Toolchain transition.** When the object first learns a newer epoch, every publication made under an older one is revoked, reason `toolchain`, before anything else is decided.
- **The publisher's revocation:** reason `revoked`.

Each revocation is durable: the schema allows one update per row, its revocation, once. As defence in depth, the state a read reports is derived as well: `live` only if unrevoked and its approval is still the one that stands. An approval that stops standing never stands again:
- a withdrawal's generation only rises;
- an epoch only rises;
- an approval's pins never change.

A restoration creates a new approval with a new id, so the old publication's approval never stands again. Publishing it needs a fresh, explicit request naming the new approval.

**Storage.** At most one live publication per definition, A2UI version and audience, enforced by a unique partial index. Nothing is ever deleted. A replacement, an approval rebound, an epoch moved or a revival are each refused by the schema (`immutability.test.ts`).

## 4. The credential contract

| Request | Who | Body | Answer |
|---|---|---|---|
| `POST credentials` | Publisher | `{label, audienceId, scopes, expiresAt}` | `{credentialId, credential, audienceId, scopes, expiresAt, label}`. `credential` is the full `afc_<id>.<secret>`, shown this once |
| `POST credentials/{credentialId}/rotation` | Publisher | `{overlapSeconds}` | `{credential, previousSecretNotAfter, expiresAt}`. The new secret is shown this once |
| `DELETE credentials/{credentialId}` | Publisher or tenant admin | none | `{changed, revokedSeq}` |
| `GET credentials` | Publisher or tenant admin | none | Each credential's id, label, audience, scopes, expiry, state, and its secrets' slots and deadlines. Never a secret or a hash |
| `GET /agent/v1/whoami` | The credential | `Authorization: Bearer afc_<id>.<secret>` | `{kind: "agent", credentialId, tenantId, projectId, audienceId, scopes, expiresAt}` |

**Limits (O13, decision 152).**
- **Expiry:** after now, and at most 90 days ahead.
- **Scopes:** one or more distinct names from `discover`, `session` and `act`. No wildcard.
- **Audience:** one, of this project.
- **Rotation:**
  - overlaps by at most seven days;
  - the old secret's deadline is the earlier of the overlap's end and the credential's expiry, so rotation never extends it;
  - at most two secrets are ever live, so a rotation during another's overlap is refused with `conflict`;
  - an expired or revoked credential is not rotated (`ineligible`).

**How a secret is handled (decision 153).**
1. The Worker generates the secret: 32 bytes from `crypto.getRandomValues`, written as 43 base64url characters.
2. It sends only the secret's SHA-256 to the object.
3. It returns the plaintext once, in the issuing or rotating response.
4. The object stores the hash in `credential_secrets`, where hashes are unique and never deleted, and a deadline is set once.

On an agent's request:
1. The Worker parses `Authorization` exactly: one scheme, one space, one credential, nothing more.
2. It hashes the secret, and reads the toolchain state and the credential's locator in one directory batch.
3. The object decides in one commit. The principal must be fresh, at this build and epoch. The credential must exist here, unrevoked and unexpired. The hash must equal one of its live secrets: every stored secret is compared in constant time (the runtime's `timingSafeEqual`), whichever matches.

**One answer.** Each of these gets the same status, headers and bytes (`credentials.test.ts`):
- a malformed header in any shape;
- an unknown id, or a wrong secret;
- a revoked locator, or a credential the object refuses;
- an expired, revoked or rotated-out credential.

The toolchain is checked before the locator, so an unavailable authority answers the same whatever credential is presented. A credential's id is public by design (S0 4.1): it routes and names the credential. That a known id reaches the object, and so takes slightly longer, is not hidden.

**ID-7.** An administration route reads only `Cf-Access-Jwt-Assertion`, and an agent route reads only `Authorization`. The object holds the same line on its own: an agent's principal reaches only `agent-whoami`, and a person's never does. Every administration route refuses a request carrying only a credential.

**Scopes.** A credential's scopes are recorded and returned. The one S1c agent operation needs none: it proves authentication and grants nothing. The operations that use scopes arrive in S2 and S3.

## 5. Transactions and ordering

**ID-4: the check and the change it authorizes are one synchronous commit.** Every S1c write goes through the same `decide` as S1b: standing, then the operation's own checks, then the change and its audit row, in one `transactionSync`. `s1c-transactions.test.ts` holds a publication open between its preparation and its commit, and decides another change in the gap. The commit must see it:
- a withdrawal in the gap → `withdrawn`;
- the publisher's role revoked in the gap → `forbidden`;
- a newer toolchain epoch in the gap → `authority-unavailable`;
- the other order of each → the publication stands, and the later withdrawal ends it, with the audit in that order.

**Revocation and authentication.** Both are single synchronous steps in one object, so every request lands in one of two orders. Decided before the revocation, it succeeds, and its answer carries a sequence lower than the revocation's. Decided after it, it is refused. `credentials.test.ts` sends bursts of authentications around a revocation and asserts that ordering for every answer. On a controlled clock, `s1c-transactions.test.ts` places expiry and rotation deadlines exactly: valid until the millisecond before, refused at it.

**Ordering across the two stores (S0 4.7, unchanged in principle).** The object decides first; the directory follows through the outbox.

| Change | If the directory write is late or fails |
|---|---|
| Issuing a credential | The credential cannot be routed yet: `unauthenticated` until the locator is written |
| Revoking a credential | Refused at once by the object; the locator follows |
| Granting or revoking a role | As S1b: the object decides |

A revoked publisher's credentials stay valid. Credentials are the project's, not the publisher's, and any publisher or tenant admin can revoke them (decision 158).

## 6. Toolchain transition safeguards

**Build identity (decision 154).**
- `scripts/bundle.mjs` builds every bundle twice. The first pass lists what goes in. The source digest is the SHA-256 of:
  - every bundled file's path and SHA-256: this code, composer-core's rules, the contract, the profile, the gate preparation and its lock, every dependency;
  - the directory's migrations;
  - the bundler's version and options;
  - the runtime's compatibility settings.
- The second pass writes the digest into the bundle. `build.ts` combines it with the lock into the identity a toolchain epoch names.
- A build with no source identity does not start.
- The same tree gives the same bytes and identity (tested). A one-line authorization change gives a different identity, and so does a one-byte comment (tested).
- A deployment preflight computes the identity from the bundle it deploys, with the same functions.

**The compatibility and transition policy (decision 154).** Every change to anything the Worker bundles is a new build, as is every change to the directory's migrations or to how the Worker is built. It needs a drained transition, and every approval and publication is decided again under the new epoch. There is no "compatible build" exemption.
- **The cost:** a non-semantic change, such as a log line, also needs a transition and reapproval.
- **Why it is accepted:** classifying a change as harmless is exactly the judgment the review found unenforced.

A narrower identity would need a reviewed manifest proving that the excluded code cannot affect any decision. That is not in S1c.

**The drain floor (decision 155).** Each epoch records its principal bounds: the longest lifetime, and the widest future tolerance, that any Worker of its build may be configured with. Every Worker and object refuses to serve when its own configuration exceeds its active epoch's bounds. The floor is:

    floor = max(lifetime_out, lifetime_in) + 2 × max(tolerance_out, tolerance_in) + 1 s

Why twice the tolerance:
- A principal read before `begin` carries a stamp from a Worker clock that may run up to the tolerance ahead.
- It may be decided up to a lifetime later on an object clock that may run up to the tolerance behind.
- The 1 s margin covers the directory commit and the operator's own timing.

How the floor is enforced:
- `beginTransition` takes the floor from both epochs, never from the incoming configuration alone.
- It refuses zero, negative, non-integer and insufficient drains.
- The directory's schema refuses the same, without the operator's code:
  - a pending epoch whose drain is below the floor;
  - any epoch inserted active after the first;
  - an activation before `not_before`;
  - missing or out-of-range bounds;
  - a change to an epoch's bounds.

**Clock assumptions:**
- every Worker's and object's clock is within the tolerance of true time;
- `begin` and `activate` are timed on one operator clock, so their difference is a true duration.

**What is verified.** The bound is verified locally, on one clock. It is not a production guarantee until clock skew is measured where the authority runs (section 11).

**The barrier (decision 156).**
- **Stopped while a transition is pending:** submission, validation, approval, restoration, publication, credential issuance and credential rotation. These create authority.
- **Continuing:**
  - stopping: withdrawals, publication and credential revocations, role revocations;
  - reads, including the agent's `whoami`;
  - creating an audience, which grants nothing;
  - granting a role, which binds no epoch (as in S1b).
- **A build the active epoch does not name** serves no project operation, as in S1b.

**Tenant-level operations (decision 156).** Creating a project, inviting a person and re-enabling a person are applied only by the build the active epoch names, checked inside their own D1 transaction (a guard). A Worker of any other build, older or not yet activated, is refused, and the refusal is audited. These writes bind no toolchain epoch, so a pending barrier does not stop them. Reductions (disabling a person, removing a tenant admin) are never stopped by build or barrier.

## 7. N4: the directory index (decision 157)

- **Sequence-aware.** Each write carries the sequence of the object's change, and applies only if newer than what the index holds. A revocation is a tombstone (`live = 0`), never a deletion. The schema refuses any update that does not move forward. A locator's tenant and project never change, and a locator is never deleted.
- **Bounded retries.** A failed write is retried when due, backing off 1 s, 4 s, 16 s, and so on, at most an hour apart: 8 attempts, about 83 minutes in all. A request before the retry is due does not attempt it. The alarm brings the earliest due attempt forward.
- **Recorded when exhausted.** The row is marked `exhausted`, and one audit row names only the server's own id, with the code `exhausted`. `GET authority` reports `directoryIndex: {pending, exhausted}`, and the log line carries only closed fields.
  - For a role, the person's list in `whoami` is incomplete; the object still decides.
  - For a credential's issuance, the credential cannot be routed; the publisher revokes it and issues another.
  - For a revocation, the object already refuses.
- **Exercised:**
  - a late older grant after a revocation;
  - duplicates;
  - every order of three writes;
  - a failed delivery followed by a newer one;
  - a write naming another project;
  - exhaustion on a controlled clock.

## 8. Security and privacy evidence

| Test file | Tests | What it shows |
|---|---|---|
| `publication.test.ts` | 11 | AUTH-11 end to end: no approval, the other A2UI version, another project's approval or audience, a wrong hash, generation or audience, and an unsafe definition are each refused; role separation; endings by withdrawal and revocation; no revival by restoration; restart persistence; racing a withdrawal |
| `credentials.test.ts` | 15 | O13 limits; one answer for every failure; rotation overlap and expiry; revocation, including racing authentication; ID-7 on every administration route and at the object; a delayed, failed or inconsistent locator; restart persistence |
| `s1c-transactions.test.ts` | 9 | ID-4 interleavings for publication, in both orders; exact expiry and overlap boundaries; bounded index retries |
| `s1c-transition.test.ts` | 10 | Build identity: determinism and sensitivity; the drain floor in code and schema; epoch bounds at the Worker and object; the barrier; the tenant-level build policy; publications ended by a transition and not revived by a rollback |
| `s1c-index.test.ts` | 4 | N4 orderings against the local D1, and end to end |
| `s1c-privacy.test.ts` | 5 | Each secret appears once, in its issuing or rotating response, and nowhere else: no later response, log line or persisted byte of either store. The hash is only in the object's storage. Canaries in every S1c client-controlled position are refused and appear nowhere |
| `s1c-units.test.ts` | 7 | The format, random secrets, constant-time comparison, closed scopes and lists, and the floor's formula |
| `immutability.test.ts` | 3 (extended) | The S1c tables' replacement, rewrite, deletion and revival attempts are refused, in workerd's SQLite and Node's |

**Failing-first ([failing-first.txt](failing-first.txt)).** All 92 mutations are caught: the named test file fails, and every source file is restored.

The first full run caught 91. The survivor showed a gap. The digest test replaced a source file with a copy stored outside `src/`, so a digest that silently left out the authority's own `src/` files still changed. A direct check was added: each bundled file, the authority's own sources included, changes the digest when left out. The record was then taken again.

Each S1c guarantee is covered:
- AUTH-11: the approval that stands, its generation, the audience, ending on withdrawal and on transition, publisher only, and revocation once;
- ID-4;
- O13: revocation, expiry and its boundary, the overlap and its boundary, every secret compared, no extension, two live secrets at most, 90 days, seven days, closed scopes, random secrets, constant-time comparison, strict parsing, one answer, and no plaintext anywhere;
- ID-7, in both directions;
- build identity, the digest's coverage, and no start without one;
- the drain floor in code and in the schema; the floor across epochs; drained activation;
- epoch bounds at the object, and at the Worker and object together;
- the barrier; the tenant-level build policy;
- N4: newer-only writes, tombstones, live-only listing, the locator's project, bounded retries and backoff.

Two of the code's checks are backstopped by the schema, so they are mutated together with it:
- the code's drain floor (the schema's floor would otherwise mask its removal);
- the Worker's epoch-bounds check (the object's check would otherwise mask it).

The schema's half and the object's half are also each mutated on their own.

**This is local evidence.** It says nothing about a production deployment's infrastructure logs, Cloudflare's request handling, or real clocks.

## 9. Startup

S1c adds no startup dependency and no startup work. At startup it computes the same one SHA-256 for the build identity, over a record one field larger. The source digest is computed by the bundler, not at startup.
- **Bundle:** 1,328,717 → 1,365,267 bytes (+2.8%); 227,008 → 235,275 gzipped (+3.6%).
- **Startup code:** unchanged. The new code runs only when a request reaches it: the publication and credential operations, and the agent route.

The recorded startup measurement is reused (decision 140), as the authorization allows when startup cost does not change materially. The benchmark script (`pnpm --filter authority startup`) was updated for the derived identity and the epoch bounds.

## 10. Boundaries kept

- Nothing provisioned or deployed. No Access application, service token, real credential, external agent, paid inference or real customer data.
- No discovery, sessions, surfaces, actions, tool calls or MCP. No Composer publication interface. No S2a, S2b or S3.
- Decision 132 unchanged: no execution or duplicate-guard mechanism is implemented. A credential's identity is not, and must never become, the identity of a consequential business operation.
- No change outside `apps/authority` and `docs`. No dependency added or upgraded. No sibling-package release.
- The public Composer and its production safeguards are unchanged. No app imports the authority (a test), and no workflow names it.

## 11. Deferred requirements

**Before any authority deployment.** Decision 149 stands:
- raw prepared-artifact byte verification;
- wider import-boundary verification;
- authoritative D1 read verification;
- tested point-in-time recovery and epoch reconciliation;
- object metadata replacement protection;
- production timing, privacy and revocation-delivery verification.

S1c adds:
- **Clock skew** measured where the authority runs, with each epoch's tolerance bound set at or above it. The drain floor and the principal lifetime depend on it.
- **The directory's triggers** (bounds, floor, forward-only index) verified in production D1, not only in the local runtime.
- **Credential abuse limits:**
  - rate limiting of failed authentications by credential id and by client;
  - `usage_counters` (S0 4.3), not implemented here;
  - deciding whether refused authentications are audited. They are now logged, by closed fields only, not audited.
- **An operator procedure** for exhausted index rows: re-drive, or revoke and reissue.

**For S2 and later:**
- each agent operation's required scope;
- publication-based discovery;
- whether a toolchain transition should also end credentials (it does not now: credentials bind no build);
- decision 132's business-operation uniqueness;
- the private-input rules (O7).

## 12. Deviations from S0, for review

- **One audience per credential,** as the owner decided (O13), instead of S0's `credential_audiences` table.
- **The secret is generated in the Worker, not the object.** The plaintext never enters the object's memory, storage or response.
- **Tenant admins may revoke publications and credentials** (stopping), but not publish, issue or rotate. S0 lists those operations under publishers only. Decision 158 records the extension, made on the principle that stopping is never blocked.
- **`usage_counters` are not implemented** (section 11).
- **`approvalGeneration` is restated** in a publication request, beside `approvalId`, as the owner asked ("confirm the approval identity and generation").

## 13. Acceptance and integration (2026-12-01)

The independent security review accepted S1c at its exact head `8deafbf` with no blocking finding ([review/REVIEW.md](review/REVIEW.md)). The product owner then accepted S1c (decisions 160 to 165). That decision authorized merging S1c and the normal automatic deployment of the public Composer, and **not** deployment of the authority.

**The review's evidence.**
- The review is preserved verbatim, with the head it reviewed.
- Its four probe files are rebuilt from the review session's transcript, unmodified ([review/probes/](review/probes/)).
- The review's own recorded outputs are in [review/probe-results.txt](review/probe-results.txt).
- The probes were rerun here at the reviewed head: 25 of 25 pass, and the build-identity gap reproduces ([review/rerun-results.txt](review/rerun-results.txt)).
- Provenance and the rebuild method: [review/PROBES.md](review/PROBES.md).

**Integration.** No squash, no rebase, no change to the reviewed tree.

| Step | Commit | Parents | Tree |
|---|---|---|---|
| S1c merged ([aestheticfunction/dspack-studio#158](https://github.com/aestheticfunction/dspack-studio/pull/158)), pinned to its accepted head | `b547831` | `871f01b` (`main`), `8deafbf` | `350eb04`, identical to `8deafbf` |

Before the merge, the PR's head, base, files and checks were confirmed unchanged from what was reviewed:
- head `8deafbf`, base `871f01b`;
- only `apps/authority/` and `docs/` in the diff;
- run 46669119394 passed `test` and `protocol-p0`, and the Workers Builds preview succeeded.

**CI.**

| Commit | `test` | `protocol-p0` | `production-hosted-ai-off` | Cloudflare Workers Builds |
|---|---|---|---|---|
| `8deafbf` on the PR (run 46669119394) | passed | passed | skipped (runs on `main` only) | preview uploaded, not deployed |
| `b547831` on `main` (run 46754766239) | passed | passed | passed | deployed, version `ec2b4d25` |

**The public Composer, after the merge.**

| Check | Result |
|---|---|
| Active deployment | `f97ec48f`: version `ec2b4d25`, 100% |
| Latest uploaded version | `ec2b4d25`, the active one |
| `HOSTED_AI` | `"off"` on the active and the latest version |
| Hosted generation | `/api/models` offers only `scripted`; `POST /api/propose` is refused with 503 before any provider call |
| What is served | Compared with a local default build of `b547831`: 7 of the 9 referenced assets are byte-identical. `main-app` and the page chunk are identical once the entry module id, which Next.js derives from the absolute build path, is normalised. The served chunk names are unchanged from S1b: S1c changed nothing in the public Composer |
| Default artifact check | 30 files clean of 76 markers |
| Production smoke and the P2b default-build check | 32 of 33 |
| Protocol baselines | `protocol-p0` passed on `main` |
| Failed browser requests | The analytics beacon (blocked by the verification container's proxy), `/favicon.ico` (404), and Composer's own probe of the optional local agent at `localhost:8787` (refused) |

**Reading the smoke and browser results.**
- **The one smoke failure** is the clean-load test. It fails only on the analytics beacon and the favicon 404: the accepted exceptions, exactly as in the baseline.
- **The passing checks include:**
  - the default build's A2UI 0.9.1 default, with no version choice;
  - the experimental-isolation checks.
- **The local-agent probe** is the expected, long-standing behaviour.

**The authority is not deployed.** Checked read-only through the Cloudflare API after the merge:
- No Worker for the authority and no D1 database exist in the account.
- The only Durable Object namespace is af-site's.
- No route or custom domain points to the authority.
- The Composer Worker's bindings are unchanged: `AI`, `ASSETS`, `BETA_OPERATOR_LOG`, `HOSTED_AI` and `PROPOSE_RATE_LIMIT`.
- No workflow names the authority.

**The review's observations.** The review reported no blocking finding and six observations. The product owner accepted its nonblocking disposition: the observations are **deferred, not waived**. Each is now a mandatory requirement before the first authority deployment (decision 162), beside decisions 149 and 159. None is implemented in S2a.

**One clarification of section 6 (decision 163).** "Stopping is never barred" describes the barrier:
- While a transition is pending, withdrawals, publication and credential revocations, and role revocations continue.
- A Worker or object running a build the active epoch does not name (incompatible or superseded) refuses every project operation, stopping included. Stopping then needs the active build.
- Tenant-level reductions (disabling a person, removing an admin) work from any build.

**N4** is accepted as resolved (decision 164).
