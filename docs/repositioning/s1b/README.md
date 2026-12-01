# S1b: the local server authority

Authorized by the product owner's S0 acceptance (decisions 122 to 137), the S1a build-time preparation decision, and the S1b security remediation decision (decisions 138 to 144). Local only: nothing here is deployed, provisioned or connected to a Cloudflare account, and the public Composer is unchanged.

**Stacked on S1a** at `884a9d3` (`claude/s1a-engine-portability`, [aestheticfunction/dspack-studio#155](https://github.com/aestheticfunction/dspack-studio/pull/155)). The engine, its build-time gate preparation and the shared authority rules come from S1a, unchanged.

**Remediated** after the independent security review of `19d7f70` ([review/REVIEW.md](review/REVIEW.md), preserved with its probes). All four blocking findings (B1 to B4) and the two nonblocking findings the owner required (N1, N2) are resolved here; N3 to N8 are recorded with their dispositions (section 14).

**Accepted and integrated** (2026-12-01). The follow-up review accepted the remediation at `c0a9dce` ([review/FOLLOW-UP.md](review/FOLLOW-UP.md)), and the product owner accepted S1a and S1b (decisions 145 to 150). Both are merged into `main`: S1a as `f8355cd`, then S1b as `21fb2a2`, whose tree is identical to `c0a9dce`. The authority itself is still not deployed or provisioned (section 17).

## 1. Result

- **What it is.** A Cloudflare Worker and one SQLite-backed Durable Object per project, in `apps/authority/`.
  - The Worker is stateless. It verifies a person's Access token, resolves them in a D1 directory, and routes by resolved ids.
  - Each project's object is the authority for that project: roles, definitions, validations, approvals, withdrawals and audit.
  - The directory is also the authority for which build may authorize: a durable, monotonically increasing toolchain epoch (section 5).
- **Lifecycle.** Candidate, server validation, explicit protocol-specific approval, composition-wide withdrawal, and checked restoration, with a closed audit. An approval binds its toolchain epoch; a toolchain transition, including a return to an earlier build, suspends it until a person approves again.
- **Tests.** 120, in 11 files. All but two files run in the local Worker runtime (workerd, through miniflare), with locally generated signing keys served from the issuer's own key address and the real verification code.
- **Failing-first evidence.** 49 recorded mutations, each caught by its test ([failing-first.txt](failing-first.txt)). The review's own probes, rerun at the reviewed head and at this head, are in section 13.
- **Startup.** The recorded measurement of the complete S1b bundle meets the 700 ms target with wide headroom (section 10). The remediation adds 10 KB to the bundle and no startup dependency; that evidence is reused (decision 140).
- **Revocation across the two stores (O2).** Defined, implemented and tested in both orders of each race. Effective for every new request at the directory commit; immediate for in-flight requests when delivery completes; otherwise any number of in-flight requests can still be decided at an unreached object, within a bound that depends on clock agreement (section 4).
- **Accepted** after the independent follow-up review, and integrated into `main` without any change to the reviewed tree (section 17).

## 2. What was built

| File | What it is |
|---|---|
| `src/index.ts` | The Worker. Closed route table; configuration, header, origin, token, ids, body, directory, toolchain, object, in that order; the fan-out of a reduction's fences |
| `src/auth.ts` | Access token verification with `jose` (RS256, exact issuer and audience, expiry, `type: "app"`, a subject and email, no `common_name`). The only trust root is the issuer's published keys (N1) |
| `src/directory.ts` | The D1 directory: tenants, projects, people, tenant admins, the role index, the fence outbox. One consistent read per request. Every tenant-level write guarded inside its own transaction (B3, B4) |
| `src/toolchain.ts` | The account owner's toolchain transitions: bootstrap, begin, activate, abandon (B1) |
| `src/build.ts` | A build's identity: the gate-preparation lock and the authority's decision code version (B1) |
| `src/project.ts` | The project's authority (the object's core): migrations, identity, toolchain observation, fences, standing, the three-phase operations, the audit, the directory outbox |
| `src/project-object.ts` | The Durable Object: the runtime wrapper that hands the core its context |
| `src/store.ts` | The storage discipline: reads anywhere, writes only inside one synchronous `commit` |
| `src/project-schema.ts` | The object's numbered, forward-only migrations, with the guards that make tables insert-only, including against replacement (N2) |
| `src/engine.ts` | The engine from S1a: the built gate preparation verified against the authority's own lock, both governors under the server toolchain, the build identity, the server's definition hash, validation evidence without reason text |
| `src/internal.ts` | The Worker's call to an object; the principal's lifetime and future tolerance; the transition barrier's operations |
| `src/schema.ts`, `src/refusals.ts`, `src/log.ts` | Strict request schemas; the closed refusal codes; the closed log |
| `migrations/d1/0001_directory.sql`, `0002_guards_and_toolchain.sql` | The directory's schema; its transaction guards and toolchain epochs |
| `wrangler.jsonc` | The **proposed** configuration, never deployed (section 9) |
| `prepared-gates.lock.json` | The authority's trusted lock for its build-time gate preparation (identical to S1a's: the same inputs) |
| `scripts/` | Bundling, gate preparation, the startup measurement, the mutation runner |
| `test/` | The suites (section 11); `test/fixtures/sql-probe.ts` is a test-only object for the storage tests |
| `packages/contracts/astryx.compositions.json` and two exports | The packaged samples reached through `packages/contracts`, so that no app imports another (S0 S1b). Byte-identical to Composer's own; a test pins all three digests |

## 3. Data model

### The directory (D1)

| Table | Holds | Notes |
|---|---|---|
| `tenants` | id, slug, status | |
| `projects` | id, tenant, slug, status, jurisdiction | A request reaches a project only if it is `active` and in the path's tenant |
| `people` | id, tenant, email, Access issuer and subject, status, `authz_epoch` | Invited by email; bound to the subject at the first verified sign-in, then only the subject is used. `authz_epoch` rises with every change of standing |
| `tenant_admins` | tenant, person, granted, revoked | No application route adds one (S0 4.7: the account owner does, with a directory statement) |
| `membership_index` | project, person, role, sequence | An index only, written after the object's change. Nothing authorizes from it |
| `fence_outbox` | project, person, epoch | Written in the same transaction as a reduction of a person's standing; removed once the project's object has recorded it |
| `toolchain_epochs` | epoch, build identity, state (`pending`, `active`, `retired`, `abandoned`), recorded, earliest activation, activated, closed | Epochs only rise; at most one active and one pending; states only move forward; never deleted (B1) |
| `directory_guard` | a write's preconditions, inside its batch | Always empty between transactions: a guard row whose condition is false violates its named constraint and aborts the whole batch (B3, B4) |
| `directory_audit` | at, actor, op, target, outcome (`ok`, `unchanged`, or a refusal code) | Insert-only (guards abort update, delete and replacement) |

### The project's object (SQLite, one per project)

| Table | Holds | Guard |
|---|---|---|
| `meta` | schema version, tenant and project bound at first use, generation, sequence, the highest toolchain epoch seen | The toolchain epoch only rises |
| `definitions` | `(composition, version)` once, the server's hash and method (`sha256:loader-json/1`), the stored text, interaction hash, base, origin (`upload` or `packaged`), submitter, sequence | Insert-only |
| `validations` | id, exact definition, A2UI version, all eight pins, ok, scenario evidence (declared ids and codes; no reason text), issue codes, the generation it began at, requester, **toolchain epoch and build** | Insert-only |
| `approvals` | id, exact definition, A2UI version, all eight pins, validation, kind (`approval` or `restoration`), generation, approver, **toolchain epoch and build** | Insert-only |
| `withdrawals` | id, exact definition, generation, who, reason code; its restoration's generation and who | One update, once (the restoration); never deleted. At most one current withdrawal per definition |
| `members` | person, role, granted by and at, revoked by and at | One update, once (the revocation); never deleted. At most one live row per person and role |
| `principal_fences` | person, epoch | Only rises; never deleted |
| `audit` | sequence, time, actor, op, subject, role, the stored definition's own reference, A2UI version, outcome code, generation, **toolchain epoch** | Insert-only |
| `directory_outbox` | role index changes the directory has not taken yet | Operational |

"Insert-only" covers replacement too: every guarded table refuses an insert that would collide with an existing row, whatever its conflict clause (section 8).

## 4. Revocation across the two stores (O2, review B2)

### The ordering

The directory holds tenant-level facts: who is a person in a tenant, their status, and who is a tenant admin. Each project's object holds the project's roles and everything else. Either store can refuse, and a request needs both.

1. **Every request reads the directory once**, in one batch (one consistent view, nothing cached). The time is stamped **before** that read. The principal handed to the object carries:
   - the person's `authz_epoch`;
   - whether they are a tenant admin;
   - the fences still outstanding for that project;
   - the time stamp;
   - the toolchain observation (section 5).
2. **A reduction of a person's tenant-level standing** is disabling them, or removing them as a tenant admin. It is one directory transaction (section 6) that:
   - re-checks the actor and the target;
   - lowers the standing;
   - raises the person's epoch;
   - writes a fence (person, new epoch) into the outbox for every active project of the tenant;
   - writes the audit.

   From that commit, every new request is decided on the new standing.
3. **The Worker then delivers the fences to each project's object directly.** Each object records a fence in its own transaction, before it decides anything else, and only then may the fence leave the outbox. The reduction answers `{outcome, changed, epoch, fenced, of, complete}`.
4. **An object refuses any principal whose epoch is below its fence for that person**, inside the commit that would apply the change. That covers a grant's target too: a grant decided against a person as they were before a reduction is refused (`conflict`).
5. **Undelivered fences travel with every later request to that project.** Whoever makes the request, the object records them first.
6. **An object refuses a principal outside its lifetime**, inside the commit:
   - older than `PRINCIPAL_TTL_MS` (default and maximum 10 s, minimum 1 s);
   - or stamped more than `PRINCIPAL_FUTURE_TOLERANCE_MS` in the future (default 1 s, maximum 2 s).

   Values outside those limits refuse every request.

### The guarantee, as implemented

- **New requests.** A reduction is effective for every new request at its directory commit. This assumes D1 serves the read from the primary (N6, to verify in infrastructure validation).
- **In-flight requests, `complete: true`.** Every project's object holds the fence, so no request that read the directory before the reduction can change anything afterwards. A request that reached an object before its fence is ordered before the reduction there, and the audit shows that order, as a role revocation inside one object would.
- **In-flight requests, `complete: false`.** Some objects could not be reached. At each of those, **any number** of requests that read the directory before the reduction can still be decided, including one principal used more than once. The tests show eight decisions from six principals, one of them replayed twice. That lasts until one of three things happens:
  - the next request routed to that project arrives, carrying the fence;
  - a person repeats the reduction, which changes nothing in the directory (`unchanged`) and delivers again;
  - each such request's principal outlives its lifetime.
- **The time bound, and its assumptions.**
  - The stamp is taken on the Worker's clock before the directory read. The age is checked on the object's clock at the authorizing commit.
  - Let σ be how far the Worker's clock runs ahead of the object's. A request can be decided at most `PRINCIPAL_TTL_MS + σ` after it began reading the directory, so less than that after the reduction committed.
  - A request stamped more than the tolerance ahead is refused while fresh, so a Worker clock far ahead shows up as refusals rather than silently extending the window. A request that has aged by at least σ minus the tolerance is no longer caught by that check, so the bound itself is still `PRINCIPAL_TTL_MS + σ`, however large σ is.
  - **This is not a hard real-time guarantee.** It holds as far as the two clocks agree. With agreement within the 1 s tolerance, the window after a reduction is under 11 s.
- **Disablement suspends; it does not revoke.** A disabled person's project roles stay in the objects. They are unusable while the directory refuses the person, and usable again if the person is enabled.
- **No lock-out.** The last live tenant admin cannot be removed, checked inside the transaction. A tenant admin cannot be disabled until removed as an admin.
- **Not covered.** A token still valid after its person leaves the identity provider is refused only once the directory says so.

### Both orders of each race, tested (`test/races.test.ts`, `test/directory.test.ts`)

Each race is made deterministic. The test performs the Worker's own steps itself (`directory.ts` against the local D1, `internal.ts` to the object) and puts the other change between them, through the Worker's routes, fan-out included.

| Race | First order | Second order |
|---|---|---|
| Tenant-admin revocation and an in-flight role grant by that admin | Revocation first (`complete`): refused at the object (`forbidden`); the audit shows the fence, then the refusal | Grant first: it stands, audited before the fence; the same principal cannot be used again |
| Person disablement and an in-flight grant to that person | Disablement first: refused (`conflict`) | Grant first: the role stands, suspended while disabled, usable when enabled |
| Person disablement and an in-flight change by that person | Disablement first: refused, nothing withdrawn | Change first: it stands, audited before the fence |
| Many in-flight requests of a removed admin (the review's P1) | Delivery complete: all eight refused | Delivery incomplete: all eight decided; the next routed request closes the window, and all are refused after it |
| A slow directory read (the review's P2) | The stamp is taken before the read, so a principal whose read took longer than its lifetime is refused | Read promptly, the same request is decided |
| A stamp in the future (the review's P3) | Beyond the tolerance: refused | Within the tolerance: decided |
| Unreachable object, through the Worker (`test/storage.test.ts`) | `complete: false, fenced: 1, of: 2`; the undelivered fence stays in the outbox | A repeat of the reduction resumes delivery |

**Fences are monotone, acknowledged only after the object's commit, and repeatable.** An older fence delivered late changes nothing. Removing a fence from the outbox needs the object to have recorded it, and a repeated reduction redelivers safely.

### What must be verified before real external execution

1. **D1 read behaviour.** Measure the directory's read and write latency, and confirm that reads are served from the primary (N6).
2. **The lifetime.** Set `PRINCIPAL_TTL_MS` from the measured latency, not the pilot default.
3. **Clocks.** Bound clock skew between Worker and object placements, and confirm it stays within the tolerance.
4. **Answer the effective time.** Have a reduction answer the time by which it is guaranteed effective everywhere: its commit time plus the lifetime plus the tolerance.
5. **Deliver without relying on traffic.** Retry undelivered fences on a schedule (an alarm or a queue), not only with the next request or a repeated reduction.
6. **Rule out the alternatives again.** Each can stop a decision under the old standing, at a cost:
   - consulting the directory inside each object's commit is not possible (an object cannot read D1 synchronously);
   - withholding success until every object acknowledges only moves the window to the caller;
   - a shorter lifetime tightens the bound at the cost of refusing slow requests.

**Recommendation.** Keep 10 s for the private synthetic pilot (decision 141, provisionally accepted), and review it with measured latency and skew before any non-synthetic use.

## 5. Toolchain transitions (B1, decision 138)

### The decision

Explicit human reauthorization is required after a toolchain transition. Returning to a previously used set of pins never silently revives an approval suspended by an intervening transition. Pin equality alone cannot tell "never left build A" from "left A and came back", so the authority keeps a durable, monotone record of transitions.

### The design

- **A build's identity** (`src/build.ts`). The SHA-256 of the gate-preparation lock, canonically serialized, with the authority's own decision code version (`AUTHORITY_VERSION`). The lock binds the contract, profile, lint and emitter versions, runtime version, compiler and artifact, and the Worker verifies all of them before it starts. Two builds with one identity decide identically.
- **The authoritative record** is the directory's `toolchain_epochs`.
  - Each epoch names one build and moves only forward: `pending` → `active` → `retired`, or `pending` → `abandoned`.
  - Epochs only rise, at most one is active and at most one pending, and nothing is deleted (triggers and unique indexes).
  - Each transition is audited in `directory_audit` (`toolchain.bootstrap`, `.begin`, `.activate`, `.abandon`).
- **The operations** (`src/toolchain.ts`). They are the Cloudflare account owner's, like the first tenant admin (S0 4.7), and none is an application route. Each is one guarded D1 transaction.
  1. **Bootstrap** the first epoch, active, once.
  2. **Begin a transition** to a build: a new, higher epoch, `pending`. Its earliest activation is set at least `PRINCIPAL_TTL_MS + PRINCIPAL_FUTURE_TOLERANCE_MS + 1 s` later (the drain).
  3. **Activate** it once drained: in one transaction, the active epoch is retired and the pending one becomes active.
  4. Or **abandon** it: the barrier lifts, and the active epoch stays.
- **Enforcement.**
  - **Every project request** carries the toolchain observation from its one directory read: the active epoch, the build it names, and whether a transition is pending.
  - **The Worker** refuses any project operation (`authority-unavailable`) unless the active epoch names its own build. While a transition is pending (the **activation barrier**), it also refuses everything that can create authority: submissions, validations, approvals, restorations. Reads, withdrawals and role changes continue.
  - **The object** checks the same, again, in its own commit:
    - the observation names its own build;
    - the observation is not older than the highest epoch the object has seen (recorded in its own transaction, audited as `toolchain.observe`, and only ever raised);
    - it equals that epoch at the authorizing commit;
    - the barrier.
  - **Fail closed.** No active epoch, more than one, an unreadable one, or one naming another build: every project operation is refused.
- **Binding.** Validations, approvals and restorations record the epoch and build they were made under. An approval stands only if all of these hold (AUTH-6, amended):
  - it is not withdrawn;
  - it was recorded at or after every withdrawal;
  - its pins are the current pins;
  - its epoch is the current epoch.

  A validation supports an approval or restoration only under the current epoch and pins. Nothing is deleted or rewritten: earlier approvals and validations stay as evidence, and a later epoch only stops them counting.

### Ordering: directory, objects and concurrent builds

1. **The directory decides which epoch is current.** Objects do not decide it, so an object that slept through any number of transitions learns the current epoch from its first request after them. Its earlier approvals then fail the epoch test. It needs no per-object propagation step, and none can be left incomplete.
2. **Begin.** From the begin commit, the barrier is up for every new request, at every Worker and object.
3. **Drain.** A request that read the directory before begin can still be decided under the old epoch, but only within its lifetime. Activation is refused (`not-drained`) until that lifetime, the tolerance and a margin have passed. So nothing read before begin is decided after activation, within the clock assumptions of section 4.
4. **During rollout.** Only the build the active epoch names serves projects.
   - A new build deployed before activation refuses everything.
   - An old build still running after activation refuses everything.
   - Both may refuse at once around activation. That is the intended failure mode: unavailability, never authority under a superseded epoch.
5. **After activation, nothing that can create authority is decided under the superseded epoch.** Requests read during the barrier carry the old epoch with the transition flag, and the barrier refuses them.
   - **The residual case.** Toolchain-independent operations (reads, withdrawals, role changes) read during the barrier can still complete at an object running the old build, within their lifetime.
6. **An approval decided under the old epoch while the transition was pending** never counts after activation. It is kept as evidence.
7. **A transition is described as pending until its activation commits.** Then it is applied for every project at once, because standing reads the epoch from each request's directory read.

### Tested (`test/toolchain.test.ts`)

**The required regression**, in order:
1. Approve under build A, epoch 1.
2. Transition to build B, epoch 2. The approval is `needs-recheck`, and its validation is `stale-validation`.
3. Return to build A, epoch 3. With the same pins, the approval is still `needs-recheck`, and its validation is still `stale-validation`.
4. No approval row was written in between.
5. A fresh validation and approval, with a new approval id and epoch 3, stands.

Throughout, the transition history and its audit are whole.

**Around the regression:**
- A reapproval under B stands under B, and stops counting under epoch 3.
- A project inactive through two transitions observes epoch 3 on its next request (`toolchain.observe` 1, then 3), and its approval is `needs-recheck`.
- After a restart, an object refuses an observation older than its epoch, and one naming another build.
- **Concurrent transition and approval:**
  - An approval read before begin and decided during the barrier does not count after activation.
  - Requests read after begin are refused by the barrier at the Worker and at the object.
  - Activation before the drain is refused.
- A new build serving before activation refuses projects. An old build after activation refuses projects.
- A request read before a transition to the same build is refused after it, by its age and by its epoch.
- An abandoned transition lifts the barrier, changes no standing, and its epoch is never reused.
- The record refuses deletion and backward states.
- No toolchain epoch, or one naming another build, refuses every project operation.

### Deployment preflight and activation (recorded, not run)

1. **Compute the new build's identity** from the lock it will deploy (`buildIdentity`). Confirm it differs from the active one, or decide deliberately to re-record the same build.
2. **List the approvals the transition will suspend:** every approval standing under the current epoch (decision 125's preflight). Tell their approvers that they need to approve again.
3. **Confirm the lifetime and tolerance** in the configuration to be deployed. The drain is computed from them, and from no smaller values.
4. **Begin the transition** in the directory, as the account owner.
5. **Deploy the new build.** It refuses projects until activation. Confirm it starts (startup gate) and that it serves `whoami`.
6. **Wait for the drain,** then **activate**. Confirm the old version now refuses projects and the new one serves them.
7. **If the deployment is abandoned,** abandon the transition. The barrier lifts, and the old build continues under its epoch.
8. **Never delete or reuse an epoch.** After a directory point-in-time restore, objects that have seen a later epoch refuse everything until a new transition records an epoch above the highest they have seen. Each object reports its epoch in its authority read.
9. **Infrastructure validation** must also confirm D1 primary reads (N6) and the clock agreement section 4 assumes.

## 6. Directory transactions (review B3 and B4)

**The defects reproduced at the reviewed head.**
- **B3.** A removal that lost a race changed nothing, yet wrote a fence and an `ok` audit row and answered `changed: true`.
- **B4.** A removed admin's in-flight directory writes (removing another admin, enabling, inviting, creating a project) still committed, because standing was checked once before the write.

**What changed** (`src/directory.ts`).

- **One D1 batch per write.** Every tenant-level write is a single batch, which D1 runs as one transaction: a failing statement rolls the whole batch back, confirmed locally. The batch carries guard rows (`directory_guard`), each violating a named constraint when its condition is false:
  - `standing`: the actor is an active tenant admin of this tenant at the authorization epoch the request read, so any change of the actor's standing in between orders the write out;
  - `target`: the target person is exactly as read (status, epoch, admin standing);
  - `last_admin`: the tenant keeps an active admin.
- **Truthful outcomes.**
  - A reduction or enablement that has nothing to change is answered `unchanged`, with an `unchanged` audit row. It never writes a fence or raises an epoch, and it still resumes any outstanding fence delivery.
  - A failed guard aborts everything in the batch. The refusal is audited in its own row, with no target, because an id a request named is stored only if it resolved.
  - A target that moved between the read and the batch is read again and decided again, at most twice more.
- **Applied to every tenant-level write:** admin removal, disablement, enablement, invitation and project creation. Project roles stay the objects' (section 4).

**Tested** (`test/directory.test.ts`):
- **The review's exact B3 scenario,** interleaved inside the write between its read and its batch. The loser is refused, changes nothing (same epoch, no new fence) and leaves only a `forbidden` audit row.
- Both admins at once through the Worker: exactly one `changed`, one `forbidden`, and one admin left.
- The last admin is protected.
- Two admins disabling one person at once: one `changed`, one `unchanged`, one epoch raise, one `ok` row.
- A target that moved between the write's read and its transaction (interleaved deterministically): decided again, answered `unchanged`, with one epoch raise and one `ok` row in total.
- `unchanged` is distinct from a change and from a refusal.
- **B4 in both orders, for all five writes:**
  - Removal first: each write is refused and changes nothing.
  - Writes first: each is audited `ok`, then the removal.
  - Any change of the actor's standing in between (removed, then re-added) also orders the write out.

## 7. Identity and authorization

| # | Guarantee | Mechanism | Test |
|---|---|---|---|
| ID-1 | Identity is a verified signature; no header, cookie or body field is believed | `auth.ts`: `jwtVerify` with RS256 only, exact issuer and audience, `exp`, `iat`, `sub` required, `type: "app"`, an email, no `common_name` | Forged signature (same key id), payload edited after signing, expired, other audience, other issuer, unsigned, HS256 with the public key as the secret, service token, non-application token, no subject, no email, unknown key id, identity headers, the cookie alone |
| ID-2 | Ids select; tenant and project come from the principal | The path's ids must have the opaque format, the person must exist in that tenant, and the project must be active in it. The object is addressed by `idFromName(tenant:project)` | Every route with another tenant's ids is refused byte-for-byte as with ids that do not exist |
| ID-3 | A human operation needs the directory to say the person is active and the object to hold the role; either alone can refuse | The directory, then the object's `members` | The role matrix (viewer, author, approver, publisher, none, tenant admin); a revoked role stops at the next request |
| ID-4 | The role check and the change are one synchronous transaction, in the object and in the directory | The object's `decide()` re-checks age, toolchain, fence and role in its commit; the directory's guards (section 6) | `test/transactions.test.ts` and `test/directory.test.ts`, deterministic, both orders |
| ID-5 | An object answers only for its project | `ctx.id` must equal `idFromName` of the principal's tenant and project; the object binds to them at first use and compares after | A principal for another project or tenant is refused; anything but the exact internal request is refused |
| ID-6 | Missing configuration, an unreadable record or an unknown schema or toolchain state refuses everything | `accessConfig`; the principal's timing limits; missing bindings; the object's schema version; the toolchain epoch | Seven configurations (Access settings and the principal's timing), both missing bindings, a schema version of 99, no toolchain epoch, an epoch naming another build |

**The trust root (N1).**
- `ACCESS_JWKS` is gone. The only keys are the issuer's published keys, `<issuer>/cdn-cgi/access/certs`, fetched by jose. No setting can add or replace a key, and none skips verification.
- The local tests serve their generated keys from that same address through the local runtime's outbound handler (`test/harness.ts`). The code that verifies is the deployment code, unchanged.
- **Negative control:** a key set supplied through configuration is ignored. A token signed by it is refused, while the issuer's key verifies. The bundle contains no `ACCESS_JWKS`.

**Key rotation and caching** (the review's section 6, made explicit in `KEY_CACHE`).
- jose keeps the issuer's keys per isolate for up to 10 minutes (`cacheMaxAge`).
- A token whose key id it does not hold triggers a refetch, at most every 30 s (`cooldownDuration`). So a newly published key is accepted within one cooldown.
- A withdrawn key is still accepted from the cache until a refetch replaces it or the cache expires: up to 10 minutes. The review measured the refetch after the 30 s cooldown when a new key was presented.
- If the keys cannot be fetched or read, every token is refused (tested: unreachable, empty, not JSON). The keys are fetched once and reused (tested).

**Directory identities and roles.**
- **Directory identities cannot bypass project roles.** A tenant admin may create projects, invite people, disable and enable them, remove another admin, grant and revoke project roles, and withdraw. Reading, submitting, validating, approving and restoring each need the role in that project.
- **Roles (O9).** One person may hold author, approver and publisher. Each operation still checks its own role.

## 8. Transaction model and storage immutability

Every object operation has three phases (S0 6.1), and every write goes through `store.ts`.

1. **Prepare** (awaits allowed).
   - Record the request's toolchain observation if it is newer.
   - Check the principal's standing first, so that someone without it learns nothing.
   - Parse the body, read the stored definition, recompute its hash from the stored text (AUTH-3), and run the engine.
   - Nothing that authorizes is written.
2. **Commit** (`ctx.storage.transactionSync`, nothing awaited). Re-check, in order:
   - the principal's age and future tolerance;
   - its build and epoch against the object's, and the barrier;
   - its fence and its role;
   - for a grant, the target's fence;
   - that what was prepared still holds.

   Then apply exactly one change, raise the sequence (and the generation, for a withdrawal or restoration), and write the audit row.
3. **Respond.**

**Refusals.** A refusal in the commit writes its audit row in that same transaction, and nothing else. A refusal in the preparation writes its audit row in its own commit.

**What `store.ts` enforces.**
- A statement other than `SELECT` outside a commit throws.
- A commit inside a commit throws.
- A commit that returns a promise throws.
- A transaction handle used after its commit throws.
- Only `store.ts` executes SQL (a source test).

**A finding, unchanged since the review.** In the Worker runtime, an object's preparation awaits only work that does not yield to other requests. So the commit-time re-checks cannot be observed from outside today. `test/transactions.test.ts` runs the same core over Node's SQLite with the engine held open between preparation and commit, in both orders. The review independently confirmed six such interleavings.

**Immutability (N2).**
- SQLite's `INSERT OR REPLACE` and `REPLACE` delete a conflicting row without firing DELETE triggers, so guarding UPDATE and DELETE alone was not enough.
- Migration 2 gives every guarded table (definitions, validations, approvals, withdrawals, members, fences, audit) a `BEFORE INSERT` guard that refuses any insert colliding with an existing row, whatever its conflict clause. Every fence write is an explicit insert or update.
- **Tested in the Worker runtime's own SQLite** through a test-only object that applies the same migrations (`test/immutability.test.ts`):
  - `INSERT OR REPLACE`, `REPLACE`, an upsert and `INSERT OR IGNORE` against a definition, a validation, an approval, an audit row, a withdrawal (by id, and a second current one), a member (a second live grant) and a fence (lowered) are all refused, and every row is unchanged.
  - A lowered toolchain epoch is refused.
  - What the authority itself does still works: new rows, one restoration, one revocation, a rising fence and a rising epoch.
- **The same in Node's SQLite.** This is the review's L3, now refused there too.
- Legitimate idempotent submission is unchanged: the same definition again is answered `changed: false` without an insert.
- **The guarantee, as enforced.** No guarded row can be updated, deleted or replaced through SQL that the application or anyone with the same storage access runs, except the one restoration and one revocation allowed. Direct access to the storage files outside SQLite is outside this guarantee, as it was.

## 9. Privacy controls (PRIV-1), and what they prove

**What is stored and logged is closed.**
- Server-generated ids and names the stored definition declares.
- Codes from closed sets, and numbers.
- A refusal is a code with the server's own field names; unknown fields are counted, never named.
- Validation evidence keeps declared scenario ids and codes, never the engine's reason text.
- The audit records a composition and version only for a definition that exists. The directory audits a refused write without its target.

**The log.** `log.ts` has six events and thirteen fields and writes nothing else. An unexpected error is logged by its class name only. Only `log.ts` writes to the console (a source test).

**The proposed configuration** (`wrangler.jsonc`, never deployed):
- invocation logs and traces off;
- `workers_dev` and preview URLs off;
- no routes and no account;
- a CPU limit;
- no Access settings;
- the principal's timing at its defaults, and no other variable;
- a placeholder database id;
- no other binding.

A test holds each of these.

**The canary test** (`test/privacy.test.ts`).
- **Placement.** A marker goes in every client-controlled position:
  - unknown keys and values;
  - every refused field value;
  - the schema version;
  - path ids;
  - the query and audit cursor;
  - an unknown route;
  - headers;
  - the token header;
  - verified claims;
  - a stranger's verified subject and email;
  - refused definitions.
- **Result.** The marker appears in no response, log line or persisted byte.
- **Legitimate content.** It is stored only in the definition's own text and served back only by the definitions read.
- **Rerun on the remediated code.** It still holds.

**What this does not prove.** This is evidence about the authority's own code, locally. No production privacy is claimed.

## 10. Startup on the complete bundle

Recorded at the original S1b head on 2026-11-30: 20 cold starts, against a control with the same bindings ([startup-results.json](startup-results.json)).

| ms | S1b bundle | S1a B1 (same session) |
|---|---|---|
| Whole-process CPU minus control: median / p90 / max | **174 / 212 / 214** | 193 / 263 / 311 |
| Busiest thread minus control: median / p90 / max | 127 / 166 / 166 | 153 / 223 / 265 |
| Wall-clock minus control: median / p90 / max | 151 / 185 / 205 | 172 / 235 / 283 |
| Whole-process CPU, raw: median / max | 325 / 356 | 340 / 445 |

**The remediation** adds no startup dependency. At startup it computes one SHA-256 over the lock for the build identity.
- **Bundle.** 1,318,752 → 1,328,717 bytes, +0.8% (224,387 → 227,008 gzipped).
- **Code generation,** counted again across a full lifecycle on the remediated bundle: 23 at startup and 0 while serving, unchanged.
- **Decision.** The recorded measurement is reused (decision 140). The script (`pnpm --filter authority startup`) was updated for the new trust root and toolchain, and runs.
- **Scope.** This is a local measurement, not proof that a deployment is eligible.

## 11. Local runtime tests

`pnpm --filter authority test` builds the gate preparation, refusing unless it matches the lock, then runs:

| File | Tests | Runs in |
|---|---|---|
| `identity.test.ts` | 26 | workerd (ID-1, ID-6, request discipline, the trust root N1) |
| `lifecycle.test.ts` | 20 | workerd (AUTH-1 to AUTH-10, roles) |
| `races.test.ts` | 14 | workerd, with the directory and object steps driven from Node (O2, B2) |
| `toolchain.test.ts` | 10 | workerd, two builds over the same state, transitions as the account owner runs them (B1) |
| `directory.test.ts` | 9 | workerd, directory writes driven from Node (B3, B4) |
| `isolation.test.ts` | 7 | workerd |
| `privacy.test.ts` | 6 | workerd, then the persisted files |
| `storage.test.ts` | 7 | workerd, with the persisted databases opened between runs |
| `immutability.test.ts` | 3 | workerd's SQLite (a test-only object) and Node's SQLite (N2) |
| `transactions.test.ts` | 2 | Node (the object's core over SQLite) |
| `boundaries.test.ts` | 16 | Node (configuration, boundaries, digests, engine, storage discipline, closed vocabularies) |

The root `pnpm test` and `pnpm -r typecheck` include the package, so CI runs all of it.

## 12. Failing-first evidence

[failing-first.txt](failing-first.txt) is the runner's own output (`node apps/authority/scripts/mutations.mjs`).
- **Method.** The suites the mutations target pass unmutated first. Then each mutation makes one or more edits in `apps/authority/src`, and its named test file must fail.
- **Mutations** (49 in total), by guarantee:

  | Guarantee | Mutations | What they cover |
  |---|---|---|
  | AUTH-1 to AUTH-10 | 14 | |
  | ID-1 to ID-6 | 8 | |
  | O2 | 4 | |
  | B1 | 6 | Rollback revival by pin equality; epoch observation; the barrier; build enforcement; the drain; failing closed |
  | B2 | 4 | Stamp before the read; future tolerance; lifetime at the commit; lifetime configuration |
  | B3 and B4 | 5 | Standing in the transaction; target unchanged; last admin; refusal audit; distinct no-op |
  | N1 | 1 | A configured key set becomes the trust root |
  | N2 | 2 | Definition and audit replacement |
  | PRIV-1 | 3 | |
  | Storage discipline | 2 | |

- **Result.** All 49 were caught, and every file was restored. A first run caught 47 of them; the two survivors exposed tests that did not isolate their guarantee. B1's fail-closed reading was also refused by the build check. B3's concurrent disablement did not interleave deterministically. Both tests were added, and the record was taken again.

## 13. The review's probes, as regression targets

The first review's four probe files are preserved in [review/probes/](review/probes/): three as delivered, and the privacy probe as the reviewer's final version, recovered from the review session ([review/PROBES.md](review/PROBES.md)). The follow-up review's three probes are kept beside them; at `c0a9dce` all 25 of their tests pass ([review/followup-probe-results.txt](review/followup-probe-results.txt)). Each asserts the behaviour it found, so at the reviewed head the defect probes pass. Rerun locally on 2026-12-01:

Full output: [review/probe-results.txt](review/probe-results.txt).

| Probe | Asserts (the reviewed behaviour) | At `19d7f70` | At the remediated code | Meaning |
|---|---|---|---|---|
| L1 | A → B → A revives the approval with no person acting | passes | **fails**: B serves nothing until a transition activates it | B1 resolved. The full rollback, with recorded transitions, is `test/toolchain.test.ts` |
| P2 (stamp) | The age starts after the directory read | passes | **fails** | B2: stamped before the read |
| P2 (future) | A stamp up to the whole bound ahead is accepted | passes | **fails** | B2: the narrow tolerance |
| P4 (in flight) | A removed admin's in-flight directory writes commit | passes | **fails**: `forbidden` | B4 resolved |
| P4 (each other) | The loser of two mutual removals is answered and audited as done | passes | **fails**: `forbidden` | B3 resolved |
| L3 | `INSERT OR REPLACE` replaces a definition and an audit row | passes | passes as written; **fails** with every migration applied | N2 resolved. The probe builds the schema from migration 1 alone, and the guards are in migration 2 |
| P1 | Many in-flight requests commit at an unfenced object | passes | passes | B2: the documented window, now stated as "any number" (section 4) |
| L2 (6 probes), P6 (3 probes) | Controls: interleavings refused correctly; fences hold | pass | pass | Unchanged |

Two import shims were needed at the remediated code: the age constant became a configurable limit, and the internal principal now carries its toolchain observation. A third shim, applying every migration, was used for the L3 rerun.

## 14. Disposition of every finding

| # | Finding | Disposition | Implementation | Regression and failing-first evidence |
|---|---|---|---|---|
| B1 | A suspended approval revives on rollback | **Resolved** (decision 138) | `src/build.ts`, `src/toolchain.ts`, D1 `toolchain_epochs`, object migration 2, `observeToolchain`, `authorize`, `standing`, `usableValidation`, Worker build and barrier check | `test/toolchain.test.ts` (10); mutations "B1 …" (6) and "AUTH-6" (2) |
| B2 | The O2 record understated the window | **Resolved**: guarantee restated as implemented, and hardened | Stamp before the read; one consistent read; configurable lifetime with limits; separate future tolerance; both rechecked at the commit (`src/directory.ts`, `src/internal.ts`, `src/project.ts`); section 4 | `test/races.test.ts` (many in-flight requests in both orders, P2, P3); mutations "B2 …" (4) and "O2 …" (4) |
| B3 | A reduction that did not happen was reported and audited as done | **Resolved** | Guarded single-transaction writes, `unchanged` outcomes, refusal audit (`src/directory.ts`, D1 `directory_guard`) | `test/directory.test.ts` (the exact scenario and five more, one a deterministic interleaving of a moved target); mutations "B3 …" (4) and "B3/B4 …" (1) |
| B4 | Directory operations were not ordered against the actor's removal | **Resolved** | The actor's standing at the read epoch, guarded inside every tenant-level write | `test/directory.test.ts` (five writes, both orders, and a standing change); mutation "B3/B4 standing in the transaction" |
| N1 | `ACCESS_JWKS` replaced the trust root by configuration | **Resolved** | Removed; tests serve keys from the issuer's own address (`src/auth.ts`, `test/harness.ts`); key cache made explicit | `test/identity.test.ts` (negative control, fetch-once, fail closed); mutation "N1 trust root" |
| N2 | `INSERT OR REPLACE` bypassed insert-only guards | **Resolved** | `BEFORE INSERT` collision guards on every guarded table; explicit fence writes (object migration 2, D1 migration 0002) | `test/immutability.test.ts` in workerd and Node; mutations "N2 …" (2) |
| N3 | Artifact hash over `JSON.stringify`, not file bytes | **Deferred**: verify raw artifact bytes at the integrity boundary before authority deployment | Not changed in S1b | The review's artifact probe documents it (in-process only) |
| N4 | Role index can be written out of order; alarm retries without a cap | **Deferred**: sequence-aware index updates and bounded retries before S1c acceptance | Not changed; the index authorizes nothing | |
| N5 | A tenant admin can grant themselves roles; first sign-in trusts the email once | **Accepted** for the one-person pilot (decision 127): the Access policy and identity providers are part of the trust base | Unchanged | |
| N6 | "Effective at the directory commit" assumes D1 primary reads | **Deferred**: verify during infrastructure validation | Recorded in sections 4 and 5 | |
| N7 | Import-boundary tests skip `apps/agent` and transitive imports | **Deferred**: strengthen before authority deployment | Not changed | |
| N8 | `recheck` adds approval objects to an isolate-wide set | **Deferred**: they must never become server authority during S2 extraction | S1b never reads it | |

**Other review notes.** The S1a Cloudflare preview check failure on `884a9d3` was accepted as a documented upload-failure exception (decision 146, section 17). Its infrastructure cause is unverified.

**Follow-up review.** It independently verified B1 to B4, N1 and N2 as resolved, with no remaining merge blocker. N3 to N8 stand as recorded above: N5 accepted, and the others deferred to the increments named. Its new low-severity observations are accepted and carried into S1c or the authority's pre-deployment requirements (decisions 147 to 149).

## 15. Deviations from S0, for review

- **No Wrangler, no `@cloudflare/vitest-pool-workers`.** The tests run the bundle in workerd through miniflare.
- **Application routes.**
  - No application route adds a tenant admin (S0 4.7).
  - Removing an admin, and disabling and enabling a person, are application routes, because O2 needs them.
  - Toolchain transitions are the account owner's operations, not routes.
- **`promotedFrom` is not accepted on a candidate.**
- **Withdrawal carries no `expectedGeneration`** (AUTH-7).
- **`rate-limited` is not used.** The refusal codes S1b uses are a subset of S0's closed set (a test holds it).
- **Disabling a person suspends their project roles** rather than revoking them (section 4).
- **AUTH-6 is amended by decision 138.** Standing also requires the current toolchain epoch.

## 16. Boundaries kept

- No Worker, Durable Object namespace or D1 database was provisioned. No Access application or service token was created. No plan, spending limit or permission was changed. No real toolchain transition was run.
- No deploy workflow names the authority, and the repository's deployed Workers' configurations do not bind or route to it (tests).
- No hosted AI, paid inference, real tool or real data. All people are synthetic (`@example.test`).
- No S1c, S2, S3, OpenUI or other protocol. No change to dspack-emit or dspack-gen.
- The public Composer and its production safeguards are unchanged. No app imports the authority, and it imports no app (a test).

## 17. Acceptance and integration (2026-12-01)

The independent follow-up review accepted the remediation at `c0a9dce`: every required finding resolved, and no remaining merge blocker ([review/FOLLOW-UP.md](review/FOLLOW-UP.md)). The product owner then accepted S1a and S1b (decisions 145 to 150). That decision authorized their sequential integration and the normal automatic deployment of the public Composer, and **not** deployment of the authority.

**Integration.** No squash, no rebase, no change to either reviewed tree.

| Step | Commit | Parents | Tree |
|---|---|---|---|
| S1a merged ([aestheticfunction/dspack-studio#155](https://github.com/aestheticfunction/dspack-studio/pull/155)), pinned to its accepted head | `f8355cd` | `88660e7` (`main`), `884a9d3` | `e1e5f58`, identical to `884a9d3` |
| `main` merged into the S1b branch, after retargeting the PR to `main` | `d010d0f` | `c0a9dce`, `f8355cd` | `5fa8573`, identical to `c0a9dce` |
| S1b merged ([aestheticfunction/dspack-studio#156](https://github.com/aestheticfunction/dspack-studio/pull/156)), pinned to `d010d0f` | `21fb2a2` | `f8355cd`, `d010d0f` | `5fa8573`, identical to `c0a9dce` |

**CI.**

| Commit | `test` | `protocol-p0` | `production-hosted-ai-off` | Cloudflare Workers Builds |
|---|---|---|---|---|
| `f8355cd` on `main` (run 46635824031) | passed | passed | passed | deployed, version `d67a6cbc` |
| `d010d0f` on the PR (run 46639397683) | passed | passed | skipped (runs on `main` only) | preview uploaded, version `57a282c1`, not deployed |
| `21fb2a2` on `main` (run 46643128616) | passed | passed | passed | deployed, version `17c89e99` |

**The public Composer, after each merge.**

| Check | After S1a (`f8355cd`) | After S1b (`21fb2a2`) |
|---|---|---|
| Active deployment | `f022aa43`: version `d67a6cbc`, 100% | `2627c44e`: version `17c89e99`, 100% |
| Latest uploaded version | `d67a6cbc`, the active one | `17c89e99`, the active one |
| `HOSTED_AI` | `"off"` on the active and the latest version | `"off"` on the active and the latest version, and on the undeployed S1b preview `57a282c1` |
| Hosted generation | `/api/models` offers only `scripted`; `POST /api/propose` is refused with 503 `unavailable` before any provider call | The same |
| What is served | A local default build of the merge commit: 7 of the 9 referenced assets are byte-identical. `main-app` and the page chunk are identical once the entry module id is normalised (Next.js derives it from the absolute build path). The index differs only in per-build ids and those two chunk names | The same, against a build of `21fb2a2`. The served chunk names are unchanged from S1a: S1b changed nothing in the public Composer |
| Default artifact check | 30 files clean of 76 markers | The same |
| Production smoke and the P2b default-build check | 32 of 33 | 32 of 33 |
| Protocol baselines | `protocol-p0` passed on `main` | The same |
| Failed browser requests | The analytics beacon (blocked by the verification container's proxy); `/favicon.ico` (404); Composer's own probe of the optional local agent at `localhost:8787` (refused) | The same |

After these checks, each push of this record's documentation branch uploaded a Workers Builds preview, the first being version `df5b0ded`. Previews are not deployed, and that one has `HOSTED_AI` `"off"`. The active version is still `17c89e99`.

**Reading the smoke and browser results.**
- **The one smoke failure** is the clean-load test. It fails only on the analytics beacon and the favicon 404. These are the documented exceptions, exactly as in the 2026-11-30 baseline.
- **The passing checks include** the default build's A2UI 0.9.1 default with no version choice, and the experimental-isolation checks: a seeded preference, block provenance, the beta receipt and block code.
- **The local-agent probe** is long-standing behaviour, present in that baseline, and the smoke test expects it.

**The authority is not deployed.** Checked after each merge, read-only through the Cloudflare API:
- There is no Worker named `composer-authority` or anything like it, and no D1 database in the account.
- The only Durable Object namespace is af-site's. No Worker route on any zone and no custom domain points to the authority.
- The Composer Worker's bindings are unchanged: `AI`, `ASSETS`, `BETA_OPERATOR_LOG`, `HOSTED_AI` and `PROPOSE_RATE_LIMIT`.
- No workflow in `.github/workflows/` names the authority.
- Its own configuration keeps `workers_dev` and preview URLs off, declares no route, and carries a placeholder database id.

**The S1a preview check (decision 146).** The Workers Builds preview for `884a9d3` failed during upload, not during the build:
- The log shows the compile, typecheck, static export and artifact-isolation check passing.
- Then the Worker versions API answered HTTP 503, at 2026-11-30T23:19:36.648Z, Ray ID `a62d93d7ce63e911-LHR`.

The product owner accepted it as a documented upload-failure exception without a retry. Its infrastructure cause is unverified. The same commit, merged as `f8355cd`, built and deployed normally.

**Recovered evidence.** The follow-up review found that the privacy probe preserved here was an intermediate copy. The reviewer's final version was recovered from the review session's own transcript, together with the follow-up review's three probes, and verified by rerunning them ([review/PROBES.md](review/PROBES.md)).

**Carried forward.**
- Into S1c: authority build identity, the transition drain floor, a build and transition policy for tenant-level operations, and N4 (decision 148).
- Before any authority deployment: decision 149.

There is no further S1b implementation cycle. S1c is subject to separate authorization.
