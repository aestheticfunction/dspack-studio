# S1b: the local server authority

Authorized by the product owner's S0 acceptance (decisions 122 to 137) and the S1a build-time preparation decision. Local only: nothing here is deployed, provisioned or connected to a Cloudflare account, and the public Composer is unchanged.

**Stacked on S1a** at `884a9d3` (`claude/s1a-engine-portability`, [aestheticfunction/dspack-studio#155](https://github.com/aestheticfunction/dspack-studio/pull/155)). The engine, its build-time gate preparation and the shared authority rules come from S1a, unchanged.

## 1. Result

- **What it is.** A Cloudflare Worker and one SQLite-backed Durable Object per project, in `apps/authority/`.
  - The Worker is stateless. It verifies a person's Access token, resolves them in a D1 directory, and routes by resolved ids.
  - Each project's object is the authority for that project: roles, definitions, validations, approvals, withdrawals and audit.
- **Lifecycle.** Candidate, server validation, explicit protocol-specific approval, composition-wide withdrawal, and checked restoration, with a closed audit.
- **Tests.** 93, in 9 files. All but two files run in the local Worker runtime (workerd, through miniflare), with locally generated signing keys and the real verification code.
- **Failing-first evidence.** 32 recorded mutations, each caught by its test ([failing-first.txt](failing-first.txt)).
- **Startup.** The complete S1b bundle meets the 700 ms target with wide headroom. Whole-process CPU, minus a control with the same bindings, is median 174 ms and max 214 ms over 20 cold starts. Code generation: 23 at startup and 0 while serving ([section 9](#9-startup-on-the-complete-bundle)).
- **O2.**
  - The cross-store ordering is defined, implemented and tested in both orders of each race.
  - When delivery to every object completes, the remaining limitation closes immediately.
  - When it does not, the window is bounded in time, closed by the next request to that project, and closed when the reduction is repeated ([section 4](#4-o2-the-ordering-across-the-two-stores)).
- **Ready for** independent security review and product-owner acceptance.

## 2. What was built

| File | What it is |
|---|---|
| `src/index.ts` | The Worker. Closed route table; configuration, header, origin, token, ids, body, directory, object, in that order; the fan-out of a reduction's fences |
| `src/auth.ts` | Access token verification with `jose` (RS256, exact issuer and audience, expiry, `type: "app"`, a subject and email, no `common_name`). Local keys only where `ACCESS_JWKS` is configured, which only the tests do |
| `src/directory.ts` | The D1 directory: tenants, projects, people, tenant admins, the role index, the fence outbox; tenant-level operations and their ordering |
| `src/project.ts` | The project's authority (the object's core): migrations, identity, fences, standing, the three-phase operations, the audit, the directory outbox |
| `src/project-object.ts` | The Durable Object: the runtime wrapper that hands the core its context |
| `src/store.ts` | The storage discipline: reads anywhere, writes only inside one synchronous `commit` |
| `src/project-schema.ts` | The object's numbered, forward-only migrations, with the guards that make tables insert-only |
| `src/engine.ts` | The engine from S1a: the built gate preparation verified against the authority's own lock, both governors under the server toolchain, the server's definition hash, validation evidence without reason text |
| `src/internal.ts` | The Worker's call to an object, and the principal's age bound |
| `src/schema.ts`, `src/refusals.ts`, `src/log.ts` | Strict request schemas; the closed refusal codes; the closed log |
| `migrations/d1/0001_directory.sql` | The directory's schema |
| `wrangler.jsonc` | The **proposed** configuration, never deployed (section 8) |
| `prepared-gates.lock.json` | The authority's trusted lock for its build-time gate preparation (identical to S1a's: the same inputs) |
| `scripts/` | Bundling, gate preparation, the startup measurement, the mutation runner |
| `test/` | The suites (section 10) |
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
| `directory_audit` | at, actor, op, target, outcome | Insert-only (guards abort update and delete) |

### The project's object (SQLite, one per project)

| Table | Holds | Guard |
|---|---|---|
| `meta` | schema version, tenant and project bound at first use, generation, sequence | |
| `definitions` | `(composition, version)` once, the server's hash and method (`sha256:loader-json/1`), the stored text, interaction hash, base, origin (`upload` or `packaged`), submitter, sequence | Insert-only |
| `validations` | id, exact definition, A2UI version, all eight pins, ok, scenario evidence (declared ids and codes; no reason text), issue codes, the generation it began at, requester | Insert-only |
| `approvals` | id, exact definition, A2UI version, all eight pins, validation, kind (`approval` or `restoration`), generation, approver | Insert-only |
| `withdrawals` | id, exact definition, generation, who, reason code; its restoration's generation and who | One update, once (the restoration); never deleted. At most one current withdrawal per definition |
| `members` | person, role, granted by and at, revoked by and at | One update, once (the revocation); never deleted. At most one live row per person and role |
| `principal_fences` | person, epoch | Only rises; never deleted |
| `audit` | sequence, time, actor, op, subject, role, the stored definition's own reference, A2UI version, outcome code, generation | Insert-only |
| `directory_outbox` | role index changes the directory has not taken yet | Operational |

Differences from S0 4.3, all narrowing:
- `audit` adds `subject_id` and `role`, so that a grant or revocation records whom and what.
- `directory_outbox` has typed columns instead of a JSON payload.
- `principal_fences` is new, for O2.

## 4. O2: the ordering across the two stores

### The ordering

The directory holds tenant-level facts: who is a person in a tenant, their status, and who is a tenant admin. Each project's object holds the project's roles and everything else. Either store can refuse, and a request needs both.

1. **Every request reads the directory** (nothing is cached). The principal handed to the object carries:
   - the person's `authz_epoch`;
   - whether they are a tenant admin;
   - the fences still outstanding for that project;
   - the time it was read.
2. **A reduction of a person's tenant-level standing** is disabling them, or removing them as a tenant admin. It is one directory transaction that:
   - lowers the standing;
   - raises their epoch;
   - writes a fence (person, new epoch) into the outbox for every active project of the tenant;
   - writes the audit.

   From that commit, every new request is decided on the new standing: a disabled person is refused by the directory, and a former admin is no longer one.
3. **The Worker then delivers the fences to each project's object directly.** Each object records a fence in its own transaction, before it decides anything else. A recorded fence leaves the outbox. The reduction answers `{changed, epoch, fenced, of, complete}`.
4. **An object refuses any principal whose epoch is below its fence for that person.** The check is inside the commit that would apply the change. It covers a grant's target too: a grant decided against a person as the directory had them before a reduction is refused (`conflict`).
5. **Undelivered fences travel with every later request to that project.** Whoever makes the request, the object records them first.
6. **An object refuses a principal read more than `PRINCIPAL_TTL_MS` (10 s) ago**, or one dated in the future beyond the same bound. The check is inside the commit.

### The guarantee, as implemented

- **New requests.** A reduction is effective for every new request at its directory commit.
- **In-flight requests, `complete: true`.** Every project's object holds the fence, so no request decided under the old standing can change anything afterwards. A request that reached an object before its fence is ordered before the reduction there, and the audit shows that order. This is the same rule as a role revocation inside one object.
- **In-flight requests, `complete: false`.** Some objects could not be reached. There, a request that read the directory before the reduction can still be decided until one of three things happens:
  - the next request to that project arrives, carrying the fence;
  - a person repeats the reduction, which changes nothing in the directory and delivers again;
  - `PRINCIPAL_TTL_MS` passes after the request read the directory.

  The last is the hard bound, whatever happens to delivery. It assumes the Worker's and the object's clocks agree to well within the bound.
- **Disablement suspends; it does not revoke.** A disabled person's project roles stay in the objects. They are unusable while the directory refuses the person, and usable again if the person is enabled. Revoking a role is a separate, per-project operation.
- **No lock-out.**
  - The last live tenant admin cannot be removed; the check is repeated inside the directory transaction.
  - A tenant admin cannot be disabled until removed as an admin.
- **Not covered.** A token still valid after its person leaves the identity provider is refused only once the directory says so. That is a directory action, as in S0.

### Both orders of each race, tested (`test/races.test.ts`)

Each race is made deterministic. The test performs the Worker's two steps itself, with the Worker's own code:
1. it reads the directory with `directory.ts` against the local D1;
2. it calls the object with `internal.ts`;
3. the other change goes between the two, through the Worker's routes, fan-out included.

| Race | First order | Second order |
|---|---|---|
| Tenant-admin revocation and an in-flight role grant by that admin | Revocation first (`complete`): the grant is refused at the object (`forbidden`); the audit shows the fence, then the refusal | Grant first: it stands, audited before the fence; the same principal cannot be used again; the former admin's new requests are refused by the directory |
| Person disablement and an in-flight grant to that person | Disablement first: the grant is refused (`conflict`); enabled again, the person has no role from it | Grant first: the role stands, unusable while disabled, usable again when enabled |
| Person disablement and an in-flight change by that person | Disablement first: the withdrawal is refused (`forbidden`) and nothing is withdrawn | Change first: it stands, audited before the fence |
| Incomplete delivery | The directory step alone, as if every object were unreachable. A new request is refused at once. The in-flight request is decided (the window, shown). The same principal past the age bound is refused. The next request to the project closes the window. Repeating the reduction completes delivery | |
| Unreachable object, through the Worker (`test/storage.test.ts`) | `complete: false, fenced: 1, of: 2`; the undelivered fence stays in the outbox | |

### The smallest safe alternative, and what remains

- **Implemented.** Fences, carried fences, a repeatable reduction, and the age bound. Together they make the remaining window explicit and bounded. Each is a few lines, and each has a mutation that its test catches.
- **What remains.**
  - When delivery is incomplete, up to `PRINCIPAL_TTL_MS` (plus clock skew) after a request read the directory, that one request can still be decided at an object that has not received the fence.
  - The reduction's answer says so (`complete: false`) and names how many objects hold the fence.
- **To close it entirely**, three ways:
  - **(a)** Have every object consult the directory inside its commit. This is impossible: an object cannot read D1 synchronously.
  - **(b)** Have the reduction refuse to report success until every object acknowledges. This only moves the window to the caller.
  - **(c)** Lower `PRINCIPAL_TTL_MS`. That tightens the bound at the cost of refusing slow requests.
- **Recommendation.** Keep 10 s for the pilot. Review it with real latencies before any non-synthetic use.

## 5. Identity and authorization

| # | Guarantee | Mechanism | Test |
|---|---|---|---|
| ID-1 | Identity is a verified signature; no header, cookie or body field is believed | `auth.ts`: `jwtVerify` with RS256 only, exact issuer and audience, `exp`, `iat`, `sub` required, `type: "app"`, an email, no `common_name` | Forged signature (same key id), payload edited after signing, expired, other audience, other issuer, unsigned, HS256 with the public key as the secret, service token, non-application token, no subject, no email, unknown key id, identity headers, the cookie alone |
| ID-2 | Ids select; tenant and project come from the principal | The path's ids must have the opaque format, the person must exist in that tenant, and the project must be active in it. The object is addressed by `idFromName(tenant:project)` | Every route with another tenant's ids is refused byte-for-byte as with ids that do not exist |
| ID-3 | A human operation needs the directory to say the person is active and the object to hold the role; either alone can refuse | The directory, then the object's `members` | The role matrix (viewer, author, approver, publisher, none, tenant admin); a revoked role stops at the next request |
| ID-4 | The role check and the change are one synchronous transaction | `decide()`: the age, the fence and the role are checked inside `commit` | `test/transactions.test.ts`, deterministic, both orders (section 6) |
| ID-5 | An object answers only for its project | `ctx.id` must equal `idFromName` of the principal's tenant and project; the object binds to them at first use and compares after | A principal for another project or tenant, sent to an object, is refused; anything but the exact internal request is refused |
| ID-6 | Missing configuration, an unreadable record or an unknown schema version refuses everything | `accessConfig` (an https issuer, a 64-hex audience, a non-empty key set if any); missing bindings; the object's schema version | Eight configurations, both missing bindings; a schema version of 99 |

- **Directory identities cannot bypass project roles.** A tenant admin may create projects, invite people, disable and enable them, remove another admin, grant and revoke project roles, and withdraw. Reading, submitting, validating, approving and restoring each need the role in that project.
- **Roles (O9).** One person may hold author, approver and publisher. Each operation still checks its own role, so separation can be enforced later without redesign.

## 6. Transaction model

Every object operation has three phases (S0 6.1), and every write goes through `store.ts`.

1. **Prepare** (awaits allowed). Check the principal's standing first, so that someone without it learns nothing, not even what exists. Then parse the body, read the stored definition, recompute its hash from the stored text (AUTH-3), and run the engine. Nothing that authorizes is written.
2. **Commit** (`ctx.storage.transactionSync`, nothing awaited). Re-check, in order:
   - the principal's age;
   - its fence;
   - its role;
   - for a grant, the target's fence;
   - that what was prepared still holds (withdrawn, the validation, the expected generation, the compare-and-set).

   Then apply exactly one change, raise the sequence (and the generation, for a withdrawal or restoration), and write the audit row.
3. **Respond.** The runtime holds the response until the writes are durable.

**Refusals.**
- A refusal in the commit writes its audit row in that same transaction, and nothing else.
- A refusal in the preparation writes its audit row in its own commit.

**What `store.ts` enforces.**
- A statement other than `SELECT` outside a commit throws.
- A commit inside a commit throws.
- A commit callback that returns a promise throws.
- A transaction handle used after its commit throws.
- Only `store.ts` executes SQL (a source test).

**A finding.** In the Worker runtime, an object's preparation awaits only work that completes without yielding to other requests: hashing and the engine. Eight attempts to land a role revocation between a validation's preparation and its commit, at the object, all found the validation already committed. So in S1b the commit-time re-checks are not observable from outside. They exist for preparations that will await real I/O (S2's adapters).
- **The deterministic evidence.** `test/transactions.test.ts` runs the object's core (the same code) over Node's SQLite, with the real engine held open between preparation and commit.
  - A revocation decided in that gap refuses the validation at its commit.
  - In the other order, the validation stands and the audit shows it first.
- **The core's split.** The core was separated from the Durable Object wrapper (`project-object.ts`) for this. The runtime behaviour is unchanged.

## 7. The lifecycle (AUTH-1 to AUTH-10)

| # | Guarantee | Test (in `lifecycle`, `pins` or `storage`) |
|---|---|---|
| AUTH-1 | Nothing a client sends is an authorization fact; the API has no field for a local approval, check or withdrawal | Extra fields (`approved`, `approvals`, `checks`, `withdrawn`, `approvalId`) are refused and counted, never named. An uploaded definition's own `status: "approved"` has no standing |
| AUTH-2 | `(composition, version)` names one definition for ever | The same one again changes nothing; a different one is `version-conflict`; storage aborts update and delete |
| AUTH-3 | The hash is computed by the server from the text it stores, and recomputed before a validation or an approval | A client's `expectedSha256` and a restated hash that differ are refused (`altered`). A stored text altered underneath is neither validated nor approved (`authority-unavailable`, logged by class only). The server's hash equals Composer's `compositionPins` for the same final-form definition |
| AUTH-4 | A validation is evidence; only an approver's explicit request, restating the hash, the A2UI version, the validation id and the generation, writes an approval | A validation leaves standing at `none`; each of the four fields is required; a validation of another A2UI version or an unknown one is `not-validated` |
| AUTH-5 | An approval binds the exact definition, one A2UI version, all eight pins, its validation, its approver, an id and a generation | The stored row, read from the persisted database |
| AUTH-6 | An approval stands only while not withdrawn, at or after every withdrawal, under the server's current pins | Another build (a changed profile, with its own verified gate preparation) makes the approval `needs-recheck` and the old validation `stale-validation`. A person approves again. Back under the original build, the approval made under those pins stands again (it is exactly theirs) |
| AUTH-7 | A withdrawal applies to the exact definition in every A2UI version; stopping is never blocked | Both versions `withdrawn`; a repeat changes nothing; a tenant admin with no project role can withdraw; approving while withdrawn is refused |
| AUTH-8 | A restoration needs a person, a validation begun at or after the withdrawal, and a compare-and-set on the withdrawals they saw; it approves one A2UI version | Wrong ids are `conflict`; a validation begun before the withdrawal is `stale-validation`; a restoration against a newer withdrawal is refused; one version comes back and the other stays `voided`; an approval from before a later withdrawal never comes back |
| AUTH-9 | Ordering uses the project's generation and sequence; the clock is read only for the principal's age and for times people read | An approval decided on an older generation is `conflict`; two approvals at once record one; an approval racing a withdrawal ends in one of the two orders |
| AUTH-10 | A packaged sample enters as a candidate through the same path; no approval exists at generation 0, and none is implied | Hotel results v1, packaged as approved, has standing `none` in both versions until a person approves it. Hotel search v1 is stored, validates, and can never be approved (`unsafe`, codes only) |

**Acceptance criteria 4 to 7.**
- **Criterion 5.** A 0.9.1 approval does not authorize 1.0, a withdrawal ends both, and a restoration brings back one.
- **Criterion 6.** Changing a pin makes the approval need a person again.
- **Criteria 4 and 7.** Covered by the AUTH-4 and AUTH-10 tests above.

## 8. Privacy controls (PRIV-1), and what they prove

**What is stored and logged is closed.**
- Server-generated ids and names the stored definition declares.
- Codes from closed sets, and numbers.
- A refusal is a code with the server's own field names; unknown fields are counted, never named.
- Validation evidence keeps declared scenario ids and codes, never the engine's reason text. A reason can quote input.
- The audit records a composition and version only for a definition that exists.

**The log.**
- `log.ts` has six events and thirteen fields, and writes nothing else.
- An unexpected error is logged by its class name only.
- Only `log.ts` writes to the console (a source test).

**The proposed configuration** (`wrangler.jsonc`, never deployed):
- `invocation_logs: false` and traces off;
- `workers_dev` and preview URLs off;
- no routes and no account;
- a CPU limit;
- no Access settings, so a Worker built from it refuses every request until configured;
- a placeholder database id;
- no other binding.

A test holds each of these.

**The canary test** (`test/privacy.test.ts`).
- **Placement.** One marker goes in every client-controlled position of the S1b API:
  - unknown keys and their values;
  - every refused field value;
  - the schema version;
  - path ids, the composition, a person id;
  - the query and the audit cursor;
  - an unknown route;
  - `User-Agent`, `Referer`, an unknown header, `Origin`;
  - the token header;
  - claims of a verified token;
  - a stranger's verified subject and email;
  - refused definitions (draft, invalid, conflicting, another contract).
- **Result.** The marker appears in no response, in none of the 40+ log lines, and in no persisted byte. That covers both SQLite databases and their journals, and everything the runtime wrote under its state directory.
- **Legitimate content, told apart from echo.** A second marker goes in the summary of a definition that is accepted. It is stored only in `definitions.definition_json` and served back only by the definitions read.

**What this does not prove.** This is evidence about the authority's own code, in a local runtime. It says nothing about a production deployment's logs, analytics or storage. In particular, Cloudflare's own request handling, Access's logs and the account audit are outside it. No production privacy is claimed.

## 9. Startup on the complete bundle

Measured as S1a measured its representative startup.
- **Method.** CPU time of the whole workerd process and of its busiest thread, from `/proc`, once the runtime reports ready. Every run is a cold start in a fresh process, alternating with a control. The control exports an empty Durable Object class, under the same bindings and Access settings.
- **Run.** 20 cold starts on 2026-11-30, one session ([startup-results.json](startup-results.json)).
- **Comparison.** S1a's B1 startup was run in the same configuration and session for comparison.

| ms | S1b bundle | S1a B1 (same session) |
|---|---|---|
| Whole-process CPU minus control: median / p90 / max | **174 / 212 / 214** | 193 / 263 / 311 |
| Busiest thread minus control: median / p90 / max | 127 / 166 / 166 | 153 / 223 / 265 |
| Wall-clock minus control: median / p90 / max | 151 / 185 / 205 | 172 / 235 / 283 |
| Whole-process CPU, raw (runtime included): median / max | 325 / 356 | 340 / 445 |
| Control, raw: median / max | 150 / 176 | |

- **Bundle.** 1,318,752 bytes (224,387 gzipped). Its only external import is `cloudflare:workers`.
- **Code generation.** Counted from before the first module evaluates, across a full lifecycle (sign-in, three projects, roles, packaged samples, six validations, six approvals, withdrawals, restorations, every read, a disablement with its fan-out).
  - **At startup: 23.** These are the same 23 as S1a's B1: 11 lint, 11 profile, and the one verified validator source.
  - **While serving: 0.** The runtime would refuse it anyway.
- **Verdict.** The 700 ms target is met with headroom at every point of the distribution, raw or subtracted. Authentication, routing, the directory and the object add no measurable startup cost over S1a's B1: the difference is within run-to-run variation.
- **Local wall-clock per request** (informational): 5 to 21 ms. The first request to a new project's object (construction and migration) took 18 ms, and a disablement with fan-out to three objects 24 ms.
- **This is a local measurement, not proof that a deployment is eligible.**

## 10. Local runtime tests

`pnpm --filter authority test` builds the gate preparation, refusing unless it matches the lock, then runs:

| File | Tests | Runs in |
|---|---|---|
| `identity.test.ts` | 22 | workerd |
| `lifecycle.test.ts` | 20 | workerd |
| `races.test.ts` | 11 | workerd, with the directory and object steps driven from Node |
| `isolation.test.ts` | 7 | workerd |
| `privacy.test.ts` | 6 | workerd, then the persisted files |
| `storage.test.ts` | 7 | workerd, with the persisted databases opened between runs |
| `pins.test.ts` | 2 | workerd, two builds over the same state |
| `transactions.test.ts` | 2 | Node (the object's core over SQLite) |
| `boundaries.test.ts` | 16 | Node (configuration, boundaries, digests, engine, storage discipline, closed vocabularies) |

- **Harness.** miniflare runs the bundled Worker in workerd itself, the same runtime production uses, with no test pool between them. So S0's "one run in plain workerd" is every run here.
- **Persistence.** Each file has its own persisted state in a temporary directory, removed afterwards.
- **CI.** The root `pnpm test` and `pnpm -r typecheck` include the package, so CI runs all of it.

**Other commands.**
- `pnpm --filter authority startup` repeats the measurement.
- `node apps/authority/scripts/mutations.mjs` repeats the failing-first record.

## 11. Failing-first evidence

[failing-first.txt](failing-first.txt) is the runner's own output.
- **Method.** The nine suites the mutations target pass unmutated first. Then each of 32 mutations changes one place in `apps/authority/src`, and its named test file must fail.
- **Coverage.**
  - AUTH-1 to AUTH-10 (14 mutations);
  - ID-1 to ID-6 (8);
  - the O2 ordering (5: the principal's fence, the grantee's fence, the age bound, carried fences, the fan-out);
  - PRIV-1 (3: a refusal, the log, the audit);
  - the storage discipline (2).
- **Result.** All were caught, and every file was restored.

## 12. Deviations from S0, for review

- **No Wrangler, no `@cloudflare/vitest-pool-workers`.** The tests run the bundle in workerd through miniflare, as S1a's runtime test does: one runtime, no pool, nothing installed beyond S1a's pinned miniflare. Wrangler would only be needed to deploy, which is not authorized.
- **No application route adds a tenant admin** (S0 4.7: the account owner does). The tests bootstrap with that statement. Removing an admin, and disabling and enabling a person, are application routes, because O2 needs them:
  - `DELETE /admin/v1/t/{tenant}/admins/{person}`;
  - `POST …/people/{person}/disable` and `…/enable`.
- **`promotedFrom` is not accepted on a candidate.** Promotion provenance is not part of S1b, and an unknown field is refused.
- **Withdrawal carries no `expectedGeneration`.** Stopping is never blocked (AUTH-7). Approval carries it, as S0 says.
- **`rate-limited` is not used.** There is no rate limiting locally. The refusal codes S1b uses are a subset of S0's closed set (a test holds it).
- **Disabling a person suspends their project roles rather than revoking them** (section 4).

## 13. Boundaries kept

- No Worker, Durable Object namespace or D1 database was provisioned.
- No Access application or service token was created. No plan, spending limit or permission was changed.
- No deploy workflow names the authority, and the repository's deployed Workers' configurations do not bind or route to it (tests).
- No hosted AI, paid inference, real tool or real data. All people are synthetic (`@example.test`).
- No S1c, S2, S3, OpenUI or other protocol.
- No change to dspack-emit or dspack-gen.
- The public Composer and its production safeguards are unchanged. No app imports the authority, and it imports no app (a test).
