# S0: server-side authorization, architecture and implementation plan

**Status:** **accepted** by the product owner on 2026-11-30, subject to the refinements in [the owner's decisions](#the-owners-decisions-2026-11-30) (decisions 122 to 137 in [DECISIONS.md](../DECISIONS.md)). Where a refinement differs from the text below, the refinement governs; the places it changes are marked. Nothing here is implemented, provisioned or deployed. No credential was created and Cloudflare is unchanged.

- **Starting point:** `f223ac88340bb4badf6aabc635f8f0ca0ca698ec` (P2b merged; production Worker version `49664371`). P2b is closed and is not reopened here.
- **Starting architecture:** decisions 90 and 121, [SERVER-AUTHORIZATION-PROPOSAL.md](../m1/discovery/SERVER-AUTHORIZATION-PROPOSAL.md), [SERVER-AUTHORIZATION-RECOMMENDATION.md](../m1/discovery/SERVER-AUTHORIZATION-RECOMMENDATION.md), and the durable requirements at the end of [p2b/REVIEW-REMEDIATION.md](../p2b/REVIEW-REMEDIATION.md).
- **What this plan rests on:**
  - the code at `f223ac8`, read directly;
  - Cloudflare's documentation as retrieved on 2026-11-30 ([sources](#sources-and-what-was-not-verified));
  - one local measurement, [runtime-probe/README.md](runtime-probe/README.md).
- **Words used:** *the authority* is the new server (Worker, Durable Object and directory together). *The engine* is the existing governed pipeline and rules in composer-core and the experimental workspace. A *reference* is `{composition, version, definitionSha256}`.

## 1. Executive recommendation

**Build the accepted architecture.** It is feasible on Cloudflare at the cost of the Workers Paid subscription, and nothing found calls for another provider, transport or authorization framework.

**Five findings change how it is built.** Each is a limitation of the accepted text against the actual code or platform, with the smallest change that resolves it.

| # | Finding | Evidence | Change |
|---|---|---|---|
| 1 | **The engine does not run in a Worker unchanged.** Ajv compiles validators with `new Function`, which Workers allow only during startup. | [Probe](runtime-probe/README.md): unchanged, 0 of 12 checks pass. With validators compiled when the governor is created, 12 of 12 pass with verdicts and hashes identical to Node. | One option on `createGovernor`. Governors are built at startup from a contract **bundled with the server**. A project cannot bring its own contract in the pilot. |
| 2 | **Most of the governance rules are not in composer-core.** Protocol approvals, generations, eligibility, discovery, task contracts, completeness and the MCP-shaped interface live in `apps/composer/experimental/workspace/`. | That directory is aliased to nothing in a default build and is app code. | Move the pure modules into composer-core behind new subpath exports, leaving re-export shims. No behaviour changes. |
| 3 | **The host cannot be the durable authority.** An approval is valid only as an object in a module-level `WeakSet`; the current surface, open commitment and withdrawal counts are closure state. | `packages/composer-core/src/compositions/host.ts` lines 124 to 130 and 367 to 430. A Durable Object loses all of it when evicted. | The authority keeps these facts in SQLite and applies the host's rules through pure functions extracted from `host.ts`, which the host then calls too. One rule set, two places to keep state. |
| 4 | **No transaction spans D1 and a Durable Object, and an `await` inside an object lets other requests in.** | Cloudflare documents no transaction across the two, and says that awaiting anything other than storage lets other requests interleave. | The project's object is the authority for its own roles and credentials. D1 is a directory used to find them. A grant needs both stores; either one can deny. |
| 5 | **Workers logs record request metadata and headers by default.** A credential travels in a header. | Workers Logs documentation. | Invocation logs off for this Worker. A closed set of log events written by the authority itself. |

**Two consequences the owner should see before approving:**

- **An approval binds the server's toolchain pins, as required.** Any deployment that changes the contract, profile, lint, emitter or runtime version therefore suspends every approval until a person approves again. That is correct, and it makes such deployments deliberate events.
- **Cloudflare's spending limits are account-wide.** A limit low enough to bound the pilot can also stop the public Composer and the website ([section 8](#8-cloudflare-feasibility-and-cost)).

**Recommended first authorization:** S1a and S1b only ([section 12](#12-recommended-first-implementation-authorization)). Both stop at code that runs and is tested locally. No infrastructure is needed to review them.

## 2. Component architecture and trust boundaries

```
 Designers (browser)                       Independent agent and its renderer
 Composer, experimental build              (holds one project credential)
        |                                               |
        |  Access login                                 |  Access service token (pilot only)
        v                                               v
 +----------------------------- Cloudflare Access ------------------------------+
 |  human application: /admin/*              service application: /agent/*      |
 +-------------------------------------------------------------------------------+
        |  Cf-Access-Jwt-Assertion                      |  Authorization: Bearer afc_…
        v                                               v
 +------------------------- Authority Worker (stateless) -----------------------+
 |  size and media limits · verify Access JWT · parse credential ·              |
 |  resolve principal in the directory · route by resolved ids ·                |
 |  closed log vocabulary                                                        |
 +-------------------------------------------------------------------------------+
        |  directory lookups (who, which project)       |  typed calls, principal attached
        v                                               v
 +--------------------+            +----------------------------------------------+
 | Directory (D1)     |            | ProjectAuthority (one SQLite Durable Object  |
 | tenants, projects, |            | per project)                                 |
 | people, tenant     |  index     | definitions · validations · approvals ·      |
 | admins, membership |<-----------| withdrawals · publications · roles ·         |
 | index, credential  |  updates   | credentials · sessions · surfaces ·          |
 | locators           |            | commitments · outbox · audit                 |
 +--------------------+            | runs the engine: governors built at startup  |
                                   +----------------------------------------------+
                                                    |  alarm: dispatch and reconcile
                                                    v
                                   +----------------------------------------------+
                                   | Synthetic tool adapters (in the same Worker) |
                                   +----------------------------------------------+
```

| Component | Role | Trusted for | Never trusted for |
|---|---|---|---|
| **Composer** (existing static Worker, unchanged) | Authoring, local checks, the Playground. Later, a client of the admin API | Nothing | Any authorization fact. It submits and asks; it never asserts |
| **Cloudflare Access** | Signs in people; gates the pilot's agent path with a service token | Who a person is, as a signed token | Roles, projects, approval or publication |
| **Authority Worker** (new, `apps/authority`) | Authenticates, resolves the principal, routes | Authentication | Project-level authorization, which the object decides |
| **Directory** (new D1 database) | Who exists, which project a credential or person belongs to | Tenant-level facts: tenants, people, tenant admins | Being the last word on a project role or credential |
| **ProjectAuthority** (new Durable Object class) | The authority for one project | Everything in [section 4](#4-data-model-and-authorization-invariants) | Another project's data. It refuses a call that names another project |
| **Tool adapters** | Perform the consequential step, synthetic only | Reporting an outcome for a key | Deciding whether an action was authorized |
| **Agent and renderer** | Discover, render, relay the person's actions | Nothing | Completion, outcomes, or which version it was given |

**Trust boundaries, in the order a request crosses them:**

1. **Internet to Access.** In the pilot every path is behind Access, so an unauthenticated request never runs the Worker.
2. **Access to Worker.** The Worker verifies the token's signature, issuer, audience and expiry itself. It reads no identity header. The `workers.dev` hostname and preview URLs stay disabled, as on the existing Workers.
3. **Worker to object.** The Worker passes a principal it built from verified facts. The object is reachable only through the Worker's binding. It re-decides project authorization from its own tables inside the transaction that makes the change.
4. **Object to adapter.** Only a key and a literal payload the server itself issued cross it.
5. **Admin and agent never meet.** Separate route families, separate principal types, and object methods that accept only one kind of principal.

**Feasibility of each accepted element:**

| Accepted element | Verdict | Limitation or necessary change |
|---|---|---|
| Separate Worker | Feasible | It needs its own config file and deploy path. Workers Builds owns the root `wrangler.jsonc` and redeploys Composer on every merge. The repository has no Worker test tooling today |
| SQLite Durable Object per project | Feasible | Atomic only inside one synchronous transaction. One alarm per object. A jurisdiction is fixed when the object's id is created. af-site's `P5Accounting` is the precedent on this account |
| D1 directory | Feasible | No transaction with a Durable Object. No D1 exists in any of the four repositories. Used as a directory, not an authority (finding 4) |
| Access for people | Feasible | `ctx.access` is not passed to Workers with static assets or across service bindings, so the Worker verifies the token itself, which decision 121 already requires. A person's `sub` changes if they are removed and re-added. A session lasts up to 24 hours by default, so revoking a role cannot depend on Access. Access cannot run locally |
| Scoped, revocable credentials | Feasible | The secret's hash lives only in the project's object |
| Reuse of the engine | Feasible with the three changes in findings 1 to 3 | See [runtime-probe](runtime-probe/README.md) |
| MCP-shaped discovery | Feasible | The local interface is already a function from one JSON message to one. Cloudflare's documentation calls MCP 2026-07-28 a release candidate; the pin is re-verified in S3 |
| A2UI delivery | Feasible | The server emits through `instantiate`. Rendering stays with the client |
| AG-UI events | Feasible, unproven in a Worker | `agui-bridge` has not been loaded in the Worker runtime. S2 begins with that check. Plain JSON stays the baseline |
| Synthetic tools first | Feasible | The tools are pure functions in the app directory. One echoes a typed value into its summary, which must not carry over |

## 3. Threat model

**Assets:** approvals, withdrawals and publications; role grants and credentials; commitments and their outcomes; the audit record; in a later phase, people's private inputs.

| # | Threat | Mitigation | Residual |
|---|---|---|---|
| T1 | Forged identity header, or a request that bypasses Access | Only a verified signature counts. Key location, issuer and audience come from configuration, never from the token. Algorithm fixed to RS256. `workers.dev` and previews off | Compromise of the Cloudflare account or the identity provider |
| T2 | A person with no role, or the wrong role, approves or publishes | Role checked in the object, in the transaction that makes the change | An insider with the role. Recorded in the audit; an optional second person (O9) |
| T3 | Cross-tenant or cross-project access by changing an id | Ids in a request select and never grant. The object is addressed by ids resolved from the principal, and refuses a principal resolved for another project. Each project has its own database | None known. Proven by sending every route another project's ids |
| T4 | An agent credential reaches approval, withdrawal or publication | Separate routes, principal types and object methods | None known |
| T5 | A revoked role or credential is used once more | Revocation and use are ordered by one object's transactions. No cache anywhere | One request already past its commit |
| T6 | A leaked credential | 256-bit secret, shown once, stored as a hash, 90 days at most, scoped to one project and audience. Never in a URL. Invocation logs off | Use until someone revokes it |
| T7 | The server substitutes or is tricked into another version | Every request names the full reference. No "latest". The hash is recomputed by the server | None known |
| T8 | A local approval, check or hash is passed off as server authority | The API has no field for a local approval or check. A client hash is only compared | None known |
| T9 | A check grants approval | Validations and approvals are separate tables. Only an approver's explicit request, restating hash, version and validation, writes an approval | None known |
| T10 | A surface issued before a withdrawal becomes usable after restoration | A surface is bound to an approval id, publication id and credential id. Restoration creates new ones | None known |
| T11 | An action is accepted at the instant of a withdrawal | Acceptance reads authorization and writes the commitment in one synchronous transaction. A withdrawal is another. One commits first | None. Both orders are recorded |
| T12 | A consequential action runs twice | Unique key; a guard on open commitments; adapters keyed by the same key | An external tool that is not idempotent. Not eligible ([section 6](#6-transaction-and-recovery-model)) |
| T13 | An agent claims a task is complete, or reports an outcome | No request carries a trace, a claim or an outcome. Outcomes come from adapters; completeness from server records | None known |
| T14 | Client values in refusals, logs or traces | Refusals are codes plus identifiers the server already holds. The engine's free-text reasons are dropped at one boundary. A canary test in every client-controlled position | A code path that logs an exception message. Guarded by one catch-all that logs the error class only |
| T15 | A private value is stored or shown to a model | S2 refuses sessions on compositions with private inputs. Consequential actions carry no input, so no commitment holds one | Private inputs are unsupported, not protected. No end-to-end claim |
| T16 | A submitted definition makes the server generate or run code | Impossible after startup: the runtime refuses it. Validators come only from the bundled contract | None |
| T17 | A large or pathological definition exhausts CPU | 64 KB limit, strict parsing, a per-invocation CPU limit, validation limited to authors and rate-bounded | A slow validation inside the limit |
| T18 | A flood runs up the bill | Access before the Worker; per-credential quotas in the object; bounded alarms; bounded refusal records | An authorized pilot agent in a loop: at most about $120 a month before someone revokes it ([section 8](#8-cloudflare-feasibility-and-cost)) |
| T19 | Cross-site request from a page the approver has open | JSON only, a required custom header, an origin allowlist, and Access's own cookie rules | Script injection in Composer itself, acting as the signed-in person |
| T20 | A restore of the object's storage to before a withdrawal | Point-in-time recovery needs the Cloudflare account. The recovery procedure quarantines the project until a person re-validates | Operator error. Not testable locally |
| T21 | A dependency changes what "valid" means | The toolchain is pinned and hashed into every approval. A change suspends approvals | A malicious release adopted on purpose |

## 4. Data model and authorization invariants

### 4.1 Identity

| Thing | Identity | Assigned by |
|---|---|---|
| Tenant, project, person, audience | An opaque random id. Slugs are labels and can change | Server |
| Durable Object | `idFromName(tenantId + ":" + projectId)`, in the project's jurisdiction if it has one | Worker, from directory rows |
| Definition | `(composition, version)`, with `definitionSha256` | Author names it; server hashes it |
| Validation, approval, withdrawal, publication | An opaque random id each | Server |
| Credential | `afc_<credentialId>.<secret>`. The id is public and used for lookup and logs; the secret is 256 random bits | Server |
| Session, surface | `createSessionId()` and `surfaceIdFor()`, as today | Server |
| Commitment | `idempotencyKey(surfaceId, action, componentId)`, as today | Server |

### 4.2 The directory (D1)

```sql
tenants(tenant_id PK, slug UNIQUE, status, created_at)
projects(project_id PK, tenant_id, slug, status, jurisdiction, created_at, UNIQUE(tenant_id, slug))
people(person_id PK, tenant_id, email_lower, access_iss, access_sub, status,   -- invited | active | disabled
       UNIQUE(tenant_id, email_lower), UNIQUE(tenant_id, access_iss, access_sub))
tenant_admins(tenant_id, person_id, granted_at, revoked_at)
membership_index(project_id, person_id, role, authz_seq)      -- index only
credential_locators(credential_id PK, tenant_id, project_id, authz_seq)   -- no secret, no hash
directory_audit(id PK AUTOINCREMENT, at, actor_person_id, op, target, outcome)
```

- A person is a row per tenant. The same human in two tenants is two people.
- A person is invited by email and bound to their Access subject at their first verified sign-in. After that only the subject is used. If Access gives them a new subject, they have no roles until an admin binds it.
- Reads use the default session, which D1 serves from the primary.

### 4.3 The project authority (Durable Object, SQLite)

Every table belongs to one project, because the database does. Tables marked *insert-only* have triggers that abort `UPDATE` and `DELETE`.

**S1b: definitions and the approval lifecycle**

```sql
meta(key PK, value)            -- tenant_id, project_id, schema_version, generation, sequence
definitions(composition, version, definition_sha256, hash_alg, definition_json,
            interaction_sha256, base_sha256, origin, submitted_by, submitted_seq,
            PRIMARY KEY(composition, version))                                    -- insert-only
validations(validation_id PK, composition, version, definition_sha256, message_version,
            pins_json, ok, scenarios_json, issue_codes_json, run_generation,
            requested_by, seq)                                                    -- insert-only
approvals(approval_id PK, composition, version, definition_sha256, message_version,
          pins_json, validation_id, kind, generation, approved_by, seq)           -- insert-only
withdrawals(withdrawal_id PK, composition, version, definition_sha256, generation,
            withdrawn_by, reason_code, seq, restored_generation, restored_by)     -- one update, once
members(person_id, role, granted_by, granted_seq, revoked_seq)
audit(seq PK AUTOINCREMENT, at, actor_kind, actor_id, op, composition, version,
      definition_sha256, message_version, outcome_code, generation)               -- insert-only
directory_outbox(id PK, op, payload_json, attempts, done)
```

**S1c: publication and credentials**

```sql
audiences(audience_id PK, slug UNIQUE, created_by, seq)
publications(publication_id PK, composition, version, definition_sha256, message_version,
             approval_id, audience_id, published_by, seq, revoked_seq, revoked_by)
credentials(credential_id PK, label_slug, scopes_json, created_by, created_seq, expires_at, revoked_seq)
credential_audiences(credential_id, audience_id)
credential_secrets(credential_id, slot, secret_sha256, not_after, created_seq)    -- at most two live
usage_counters(credential_id, day, kind, count)
```

**S2: sessions, surfaces and commitments**

```sql
sessions(session_id PK, credential_id, message_version, task_id, task_version,
         created_seq, created_at, expires_at, ended_seq, end_code)
session_references(session_id, composition, version, definition_sha256)
surfaces(surface_id PK, session_id, ordinal, composition, version, definition_sha256,
         message_version, approval_id, approval_generation, authority_generation,
         publication_id, pins_json, state_id, catalog_id, actions_json, inputs_json,
         emitted_sha256, issued_seq, issued_at, expires_at, status)   -- current | replaced | ended
action_records(id PK, session_id, surface_id, action, component_id, accepted, code,
               field_codes_json, commitment_key, seq)                 -- capped per session
commitments(key PK, session_id, surface_id, credential_id, composition, version,
            definition_sha256, approval_id, approval_generation, accepted_generation,
            message_version, action, component_id, payload_json, tool, status, accepted_seq)
commitment_history(key, status, source, seq)                          -- insert-only
outbox(key PK, tool, state, attempts, next_attempt_at, lease_until, last_code)
tool_records(id PK, session_id, commitment_key, tool, ok, entity_key, output_sha256, seq)
```

- `actions_json` is the surface's bound actions as `instantiate` produced them: name, component, literal payload, carried input names, consequential or not. It is the "expected actions and payload contracts".
- The emitted messages are not kept, only their hash. A lost response is repaired by issuing a new surface.
- `commitments.payload_json` is the literal payload from the server's own bound action, never the client's copy.
- A unique partial index on `(credential_id, composition, version, definition_sha256, action) WHERE status IN ('pending','unknown')` is the duplicate guard. It does not include the A2UI version.
  - **Not the final production guarantee (decision 132).** A new or rotated credential would pass this index. O8 is revisited before S2, where the guard must identify the consequential business operation itself, independently of protocol, session, surface and credential.

### 4.4 Hashes and pins

- **The definition hash is the existing one, computed by the server.** The candidate is parsed by `loadCompositions` against the server's contract, exactly as `validated()` does in `runtime.ts`. The stored text is `JSON.stringify` of what the loader returns, and `definitionSha256` is the SHA-256 of that text: the same value `compositionPins` gives today. A definition identical to a local one therefore shows the same hash in Composer and on the server, though the server never takes the client's word for it.
- **`hash_alg` names the method** (`sha256:loader-json/1`), so a later canonical form would be a new algorithm, not a silent change. The historical hashes stay valid.
- **The hash covers `status`.** A candidate must therefore be in its final form, `status: "approved"`. That field is data. It grants nothing on the server (O4).
- **A packaged draft is submitted in its final form too.** The packaged-sample path sets the status as `approveDraft` does, so the server's hash is the one a device computes after approving that draft locally.
- **The server's pins** are the eight `Pins` fields. Contract, profile and toolchain hashes are fixed when the Worker starts. The toolchain names the lint, emitter and runtime versions as today, plus the validator and the authority engine version, written into the bundle at build time. They differ from a browser's toolchain hash by design.
- **One supported-version definition:** `@dspack-studio/a2ui-versions`, served to clients as it is.

### 4.5 The lifecycle

```
 candidate ──validate──> validated (evidence, per A2UI version; repeatable)
                             │
                             └──approve (a person, explicit)──> approved for one A2UI version
                                                                    │           │
                                                 publish (a person) │           │ withdraw (a person)
                                                                    v           v
                                                               published    withdrawn, in every A2UI version
                                                                                │
                                              restore (a person, with a validation begun after the withdrawal)
                                                                                v
                                                          approved again, for the one version restored;
                                                          earlier surfaces and publications stay dead
```

### 4.6 Invariants

Each is a test in the increment named.

**Authority**

| # | Invariant | Increment |
|---|---|---|
| AUTH-1 | Nothing a client sends is an authorization fact. The API has no field for a local approval, withdrawal or check result | S1b |
| AUTH-2 | `(composition, version)` names one definition for ever. The same definition again is a no-op; a different one is refused. Storage rejects any update or delete | S1b |
| AUTH-3 | The hash is computed by the server from the text it stores, and recomputed before a validation or an approval | S1b |
| AUTH-4 | A validation is evidence. No code path writes an approval except an approver's explicit request that restates the hash, the A2UI version and the validation id | S1b |
| AUTH-5 | An approval binds the exact definition, one A2UI version, all eight pins, its validation, its approver, an id and a generation | S1b |
| AUTH-6 | An approval stands only if the definition is not withdrawn, its generation is later than every withdrawal of that definition (current or restored), its pins equal the server's current pins, and it was made under the current toolchain epoch. A toolchain transition, including a return to a previously used build, is a new epoch: an approval suspended by a transition is never revived; a person approves again (decision 138) | S1b |
| AUTH-7 | A withdrawal applies to the exact definition in every A2UI version. Stopping is never blocked by state | S1b |
| AUTH-8 | A restoration needs a person's decision, a validation begun at or after the withdrawal, and a compare-and-set on the withdrawals it saw. It approves one A2UI version | S1b |
| AUTH-9 | Ordering uses the project's generation and sequence. The clock is read only for expiry and for timestamps people read | S1b |
| AUTH-10 | A packaged sample enters as a candidate through the same path. No approval exists at generation 0, and none is implied | S1b |
| AUTH-11 | Publication is a separate request by a publisher. It binds an approval id and an audience, and stands only while that approval stands. A restoration does not bring it back | S1c |

**Identity**

| # | Invariant | Increment |
|---|---|---|
| ID-1 | Identity is a verified signature. No header, cookie value or body field is believed | S1b |
| ID-2 | Ids in a request select; they never grant. Tenant and project come from the principal | S1b |
| ID-3 | A human operation needs the directory to say the person is active and the project's object to hold the role. Either alone can deny | S1b |
| ID-4 | The role or credential check and the change it authorizes are one synchronous transaction | S1b, S1c |
| ID-5 | An object answers only for the project it was created for | S1b |
| ID-6 | Missing configuration, an unreadable record or an unknown schema version refuses everything | S1b |
| ID-7 | No agent credential reaches an admin operation | S1c |

**Sessions and commitments**

| # | Invariant | Increment |
|---|---|---|
| SES-1 | A session has one A2UI version. A surface or action in another is refused | S2 |
| SES-2 | A surface records its reference, A2UI version, approval id and generation, publication id, credential and expected actions | S2 |
| SES-3 | A surface whose approval was withdrawn, publication revoked or credential revoked is never actionable again, whatever is restored or reissued | S2 |
| SES-4 | Discovery, resolution and acceptance use the exact reference. Nothing is substituted | S2, S3 |
| COM-1 | A consequential action is accepted at most once: the commitment's key is unique and is written in the transaction that read the authorization | S2 |
| COM-2 | No second commitment of the same action for the same definition and credential while one is pending or unknown, in any A2UI version | S2 |
| COM-3 | An accepted commitment always has an outbox row, written in the same transaction | S2 |
| COM-4 | A terminal outcome never changes | S2 |
| COM-5 | Only an adapter or an authorized person settles a commitment. An agent never reports an outcome | S2 |
| COM-6 | After a withdrawal, new actions are refused and existing commitments still settle | S2 |

**Privacy**

| # | Invariant | Increment |
|---|---|---|
| PRIV-1 | No client-controlled value or field name appears in a refusal, a stored record, a log line or an event | S1b onward |
| PRIV-2 | No private input value reaches storage, a log, an event, an MCP response or a tool record | S2 |
| PRIV-3 | Completeness is computed only from server records | S2 |

### 4.7 Authentication and authorization

**People**

1. The Worker reads `Cf-Access-Jwt-Assertion` and verifies it: RS256 signature against the team's published keys, exact issuer, the admin application's audience, expiry, `type: "app"`, a non-empty `sub`, and no `common_name` (which marks a service token).
2. The directory gives the person for `(tenant, issuer, subject)`, their status and whether they are a tenant admin.
3. The Worker calls the project's object with `{personId, tenantId, projectId, tenantAdmin}`.
4. The object checks its own `members` table for the role the operation needs, inside the commit.

| Role | Held in | May |
|---|---|---|
| `tenant_admin` | Directory | Create projects, invite people, grant and revoke project roles, withdraw |
| `viewer` | Object | Read |
| `author` | Object | Submit candidates, run validations |
| `approver` | Object | Run validations, approve, withdraw, restore |
| `publisher` | Object | Audiences, publications, credentials |

**Agents**

1. The Worker parses the bearer credential, rejects anything not in the exact format, and hashes the secret.
2. The directory's locator gives the project. An unknown id gets the same `unauthenticated` as a wrong secret.
3. The object, inside the commit, requires: the credential is not revoked and not expired; the hash equals a live secret, compared with `crypto.subtle.timingSafeEqual`; the scope covers the operation.

- **Issuance:** by a publisher; expiry required, 90 days at most; the secret is returned once.
- **Rotation:** adds a second secret with an overlap deadline. Two are live until the first passes its deadline.
- **Revocation:** one transaction in the object. Every later request fails, and so does every session and surface issued to that credential.

**How a change is ordered across the two stores**

The object's transaction is the moment a project-level change happens. The directory follows it.

| Change | First | Second | If the second write is late or fails |
|---|---|---|---|
| Grant a role, issue a credential | Object | Directory index | Not yet usable: the request cannot be routed. Retried from `directory_outbox` |
| Revoke a role or credential | Object | Directory index | Still refused: the object decides |
| Disable a person across the tenant | Directory | Each project's object | Refused at once: the Worker reads the directory on every request |
| Delete a project | Directory, marked `deleting` | Object storage deleted; directory marked `deleted` | Refused at once |

So access needs both stores to agree, and one is enough to refuse. A lagging directory can only delay a grant.

**Races**

- **A role or credential revoked while a request is in flight.** Both are transactions in one object. If the revocation commits first, the request is refused. If the request commits first, it stands, and the audit shows it earlier in the sequence.
- **A tenant admin removed while granting a role.** The directory is the authority for tenant admins, and the object cannot check it atomically. One grant already in flight may complete. It is audited and can be revoked. This is the one accepted window.
  - **Withdrawn by decision 124.** This window is not accepted unexamined. S1b defines the effective ordering of tenant-admin revocation, person disablement and in-flight project grants, tests both orders of each race, and states plainly any limitation that remains across the two stores, with the smallest safe alternative.
- **A token still valid after the person leaves.** An Access token lasts until its session ends. That is why step 2 reads the directory on every request and nothing is cached.

**Recovery and audit**

- **Bootstrap:** the first tenant, project and tenant admin are created by the Cloudflare account owner with a documented directory migration. That account is the root of trust.
- **Lock-out:** the same account owner can add a tenant admin. Nothing in the application can.
- **Audit:** every change, and every refused human operation, writes one audit row in the same transaction: actor, operation, reference, A2UI version, outcome code, generation. The table rejects updates and deletes. Direct access to storage through the Cloudflare account bypasses it, and is recorded only in Cloudflare's own account audit log.
- **Storage restore:** point-in-time recovery could put a project back before a withdrawal. The procedure sets a quarantine flag that refuses agents until a person re-validates and re-approves.

## 5. API contracts

- **Versioning:** the path carries the major version. Every body carries `"schema": "composer.authority/1"`.
- **Envelope:** `{schema, ok: true, result, authority: {generation, sequence}}` or `{schema, ok: false, refusal: {code, fields?}}`.
- **Refusals** are a code from a closed set, plus `fields`, a list of `{field, code}` in which `field` is a name from the server's own request schema or one declared in the stored definition. Unknown client fields are counted, never named.
- **Limits:** JSON only; 64 KB for a candidate, 16 KB elsewhere; one custom header required on every admin write.
- **Human writes** that depend on what the person saw carry `expectedGeneration` and are refused with `conflict` if it has moved.

**Refusal codes (closed set)**

| Group | Codes |
|---|---|
| Request | `invalid-request`, `too-large`, `unsupported-media-type`, `unsupported-version`, `rate-limited` |
| Principal | `unauthenticated`, `forbidden`, `authority-unavailable` |
| Definition | `unknown`, `altered`, `version-conflict`, `not-final`, `unsupported-contract`, `invalid-definition` |
| Lifecycle | `conflict`, `not-validated`, `stale-validation`, `withdrawn`, `not-withdrawn`, `needs-recheck`, `unsafe`, `ineligible`, `not-published` |
| Session and surface | `expired`, `mixed-version`, `outcome-pending`, `private-input-unsupported`, `no-adapter`, `capacity`, and the pipeline's stages: `data`, `state`, `expand`, `lint`, `emit`, `attach`, `layout`, `gates` |
| Action | The host's twelve, unchanged: `stale`, `duplicate`, `locked`, `withdrawn`, `needs-recheck`, `needs-confirmation`, `unauthorized`, `payload-mismatch`, `invalid-input`, `unrecorded`, `wrong-version`, `malformed` |
| Settlement | `unknown-key`, `conflict`, `invalid-outcome` |

**Admin API, for people** (`/admin/v1/t/{tenant}/p/{project}/…`)

| Purpose | Request | Role | Increment |
|---|---|---|---|
| Who am I | `GET /admin/v1/whoami` | Any person | S1b |
| Human administration | `POST /admin/v1/t/{tenant}/projects` · `POST …/people` · `PUT …/members/{person}` · `DELETE …/members/{person}/{role}` | Tenant admin | S1b |
| Candidate upload | `POST …/candidates` `{sidecarVersion, reference, baseSha256, definition, expectedSha256?, promotedFrom?}` | Author | S1b |
| Packaged samples | `POST …/candidates/packaged` `{composition, version}`: the server submits its own packaged definition as a candidate | Author | S1b |
| Server validation | `POST …/definitions/{composition}/{version}/validations` `{definitionSha256, protocolVersion}` | Author, approver | S1b |
| Approval | `POST …/definitions/{composition}/{version}/approvals` `{definitionSha256, protocolVersion, validationId, expectedGeneration}` | Approver | S1b |
| Withdrawal | `POST …/definitions/{composition}/{version}/withdrawals` `{definitionSha256, reasonCode}` | Approver, tenant admin | S1b |
| Restoration | `POST …/definitions/{composition}/{version}/restorations` `{definitionSha256, protocolVersion, validationId, withdrawalIds}` | Approver | S1b |
| Standing and audit | `GET …/definitions` · `GET …/authority` · `GET …/audit?after=` | Viewer | S1b |
| Publication | `POST …/audiences` · `POST …/publications` `{reference, protocolVersion, approvalId, audienceId}` · `DELETE …/publications/{id}` | Publisher | S1c |
| Credentials | `POST …/credentials` · `POST …/credentials/{id}/rotation` · `DELETE …/credentials/{id}` | Publisher | S1c |
| Unknown outcomes | `GET …/commitments?status=unknown` · `POST …/commitments/{key}/settlement` | Approver | S2 |

**Agent API, for one credential** (`/agent/v1/…`; the project comes from the credential, so no path names it)

| Purpose | Request | Scope | Increment |
|---|---|---|---|
| Versions and catalog | `GET /agent/v1/versions` · `GET /agent/v1/catalogs/{protocolVersion}` | Any | S2 |
| Governed session | `POST /agent/v1/sessions` `{protocolVersion, references, task?}` · `DELETE /agent/v1/sessions/{session}` | `session` | S2 |
| Exact-version resolution | `POST /agent/v1/sessions/{session}/surfaces` `{reference, data, state?, parameters?}` returns the A2UI batch, the surface's identity and expiry, and its expected actions | `session` | S2 |
| Tool call | `POST /agent/v1/sessions/{session}/tools/{tool}` for the task's declared, non-consequential tools | `session` | S2 |
| Action acceptance | `POST /agent/v1/sessions/{session}/actions` with the renderer's own message, `{version, action}`, unmodified | `act` | S2 |
| Commitment reconciliation | `GET /agent/v1/sessions/{session}/commitments/{key}` | `session` | S2 |
| Task completeness | `GET /agent/v1/sessions/{session}/completeness` | `session` | S2 |
| Discovery | `GET /agent/v1/compositions` · `POST /agent/v1/references/check` · `GET /agent/v1/tasks` · `POST /agent/v1/tasks/{task}/check` | `discover` | S3 |
| MCP | `POST /agent/v1/mcp`: the same five read-only tools as the local interface, over MCP's HTTP transport | `discover` | S3 |

- **The consequential tool is never called by the agent.** It is run by the server after the commitment is accepted.
- **AG-UI:** with `Accept: text/event-stream`, the surface and action requests answer as one short AG-UI run built by `agui-bridge`: the A2UI batch as a `generate_a2ui` tool result, then `studio.action.*` and outcome events carrying names and codes, never values. JSON is the default.
- **Local interface and real endpoint:** `composer.local-agent-interface/1` stays what it is, a function over the browser's local authority that says so in every answer. The server answers as `composer.agent-interface/1` with `authority: "server"`. Same tools and shapes; different schema name, authority and transport. Neither accepts a trace.

**What an independent agent will need**

1. The base URL, a project credential, and for the private pilot an Access service token.
2. An MCP client for the stateless 2026-07-28 revision, or plain HTTP for the same answers.
3. An A2UI renderer for 0.9.1 or 1.0, loaded with the catalog the server serves for that version.
4. To relay the renderer's action message exactly as the renderer wrote it.
5. To hold exact references and expect refusals where it asks for anything else.
6. To handle the closed set of refusal codes, and to poll a commitment by its key.
7. An AG-UI client, optionally.

## 6. Transaction and recovery model

### 6.1 Three phases, one rule

A Durable Object is single-threaded, but it is not atomic across an `await`. Cloudflare's own guidance: awaiting anything other than storage lets other requests run. The engine awaits (hashing), and adapters will await the network. So every operation has three phases:

1. **Prepare.** Async is allowed. Read, parse, run the engine. Remember the generation that was read. Write nothing that authorizes.
2. **Commit.** One `ctx.storage.transactionSync` with no `await` inside. Re-read the generation and the principal's standing; check that what was prepared still holds; apply exactly one change; raise the generation or sequence; write the audit row. If something moved, refuse with `conflict`.
3. **Respond.** The runtime holds the response until the writes are durable.

Every write goes through one `commit` helper. Storage writes outside it throw.

### 6.2 Issuing a surface

A session is created for one credential and one A2UI version, with the exact references it may use. Each reference must be published to the credential's audience and eligible at that moment.

1. **Prepare.** Read the generation. Run `instantiate` under the governor for the session's A2UI version, with a surface id the server generates.
2. **Commit.** Re-check, as of now: the credential, the publication, the approval's standing and the generation. Mark the previous surface `replaced`. Insert the new one with its approval id and generation, publication id and expected actions.

- **Replacement** is refused with `outcome-pending` while the current surface has a commitment that is pending or unknown, as the host refuses it today.
- **Expiry.** A surface and a session each carry an expiry, checked when a request arrives, with no timer. Proposed: 15 minutes for a surface, 24 hours for a session.
- **A surface that is replaced, expired or ended accepts nothing.** Neither does one whose approval, publication or credential has ended (SES-3). Fresh authority means a fresh surface: the agent asks for one, and it is judged as of that request.
- **Nothing is substituted.** The request names the reference; a version that is not usable is refused, and no other is offered.

### 6.3 Accepting an action

The host's `act` is already synchronous. S2 extracts its checks into a pure function (S2a), and the object calls it inside the commit:

1. Parse the message with `actionOfMessage`. Take its code and discard its text.
2. In one transaction: load the surface, session, credential, publication, the approval's standing, the definition's withdrawals and open commitments. Run the host's checks in the host's order.
3. If refused: write a code-only action record. Done.
4. If accepted and consequential: insert the commitment (`pending`), its first history row and its outbox row (`queued`), and set the alarm, with no `await` between them.

**Withdrawal ordering.** A withdrawal is another transaction of the same object. If it commits first, step 2 refuses with `withdrawn`. If the acceptance commits first, the commitment exists and is settled normally. Each records the generation it saw.

**Duplicates and concurrency.** The key is derived from the surface the server issued, so a retry of the same message has the same key. The second of two concurrent submissions finds the first's row and is answered `duplicate` with that key and its status. The partial unique index refuses a second open commitment of the same action from another surface, session or A2UI version.

### 6.4 From accepted to settled

| State | Meaning | Left by |
|---|---|---|
| Commitment `pending`, outbox `queued` | Accepted, not yet invoked | The alarm |
| Outbox `invoking`, with a lease | An attempt started | The adapter's answer, or the lease running out |
| Commitment `succeeded` or `failed` | Terminal. Never changes | Nothing |
| Commitment `unknown`, outbox scheduled | The adapter could not say | A later reconciliation, or a person |
| Outbox `dead`, commitment `unknown` | Attempts exhausted | A person, through the admin API |

**The alarm** takes a bounded batch of due rows. For each row:

1. One transaction marks it `invoking`, counts the attempt and sets a lease.
2. If this is not the first attempt, the adapter is first **asked by key** what it knows. A known outcome is recorded. "Never seen" allows the call. Anything else is `unknown`.
3. The adapter is invoked with the key and the literal payload.
4. One transaction records the tool result, moves the commitment along the existing lifecycle (`NEXT` in `host.ts`) and closes the outbox row.

**Crash and restart**

| Crash point | State left | What happens next |
|---|---|---|
| Before the acceptance commits | Nothing | The agent retries; the same key |
| After it commits, before any attempt | `pending` and `queued` | The alarm runs it. The alarm was set in the same atomic write, and is checked again whenever the object wakes |
| During the adapter call | `invoking` with a lease | After the lease, step 2: ask by key before calling again |
| After the adapter acted, before the result is recorded | The same | The same. Asking by key finds the outcome, so nothing runs twice |
| While recording | Rolled back to `invoking` | The same |

**Bounds.** Alarms are at-least-once, and Cloudflare retries a failing handler only six times. So the handler catches everything, never relies on that retry, and always sets the next alarm itself. Attempts are capped at eight, with a delay doubling from 2 seconds to 1 hour. At most five rows are handled per alarm, and at most 100 commitments may be open per project, beyond which acceptance refuses with `capacity`. One alarm serves the outbox and the directory index.

**After a withdrawal.** New surfaces and actions are refused. Commitments accepted before it are still dispatched, reconciled and settled, and can still be read by their key. Completeness already reached stays valid, with a note, as decision 109 says.

### 6.5 What is guaranteed, and what is not

- **Guaranteed by the authority:** a consequential action is *accepted* exactly once, under the authorization that held at that instant.
- **Not guaranteed by the authority:** that the external effect happens exactly once. The authority calls at least once, always with the same key. Exactly-once execution holds only if the tool treats the key as an idempotency key. The synthetic adapters do.

### 6.6 What a real tool must satisfy to become an adapter

Out of scope now, and recorded so that "synthetic first" has a defined end:

1. It accepts the caller's idempotency key, and the same key never produces a second effect, for longer than the reconciliation horizon.
2. It can be asked by key and answers one of: never seen, in progress, succeeded, failed. Its staleness is documented.
3. A terminal answer never changes.
4. Its errors separate "refused before any effect" from "outcome not known".
5. It has a timeout, and a call is safe to repeat after it.
6. Its result has a fixed, allowlisted shape and repeats none of its inputs.
7. It needs no private input, or takes one only as a handle from a vault the authority never reads.
8. Its own credential is a Worker secret, never in the object's storage.
9. It has a synthetic twin that passes the same conformance suite: duplicate key, effect-then-crash, timeout, late success.

The synthetic adapters keep their own record of keys, apart from the commitments table, so that they behave like a separate system and the suite means something.

### 6.7 Authoritative task completeness

- **The same evaluator.** `evaluateCompletion` runs unchanged over the same record shapes. The server builds those records from its own tables: surfaces it issued, actions it accepted, tool results its adapters reported and commitments it holds.
- **Correlation.** A session names its task and task version when it is created. A record counts only if it belongs to that session, was made on the composition the step selected, and concerns the entity the consequential action was confirmed for. The entity comes from a server tool record or the literal payload, never from text the agent sent.
- **What never counts.** A trace, a claim or an outcome from the agent: no request has a field for one. A refused, stale or duplicate action. A commitment from another session.
- **Independent of authorization,** as decision 108 says: a completed run stays completed after a later withdrawal, with a note.
- **A consequential action needs a task.** It is accepted only in a session whose task maps that action to a registered adapter. Otherwise it is refused with `no-adapter`, so no commitment is accepted that nothing can carry out.

## 7. Privacy model

**The residual echo, closed.** P2b's acceptance record notes that a refusal can contain a client-supplied value. On the server:

- The engine's results cross one function, which keeps the code and maps field names through the names the stored definition declares. The engine's `reason` text is never read past that function. `host.ts` line 650, which quotes a value, cannot reach a record, a log or a response.
- A message with unknown fields is refused as `malformed` with a count. Local behaviour and local wording do not change: P2b stays closed.
- The proof is a canary test: a unique marker is placed in every client-controlled position (unknown keys, key names, the version, ids, context values, headers, the path), and the marker must be absent from the whole database, every captured log line and every response.

| Boundary | Rule | Mechanism |
|---|---|---|
| Renderer action message | Validated field by field, then dropped | `actionOfMessage` and the extracted checks. Only the action's declared name, the component id the surface issued, and codes are kept |
| Agent API request | Bodies are never stored whole. Free text is not accepted: labels are slugs and reasons are codes | Strict schemas |
| AG-UI events | Names and codes only. No context values, private or not | Built from server records, not from the request |
| MCP responses | Declarations only: names, kinds, whether private. Examples only on request, and only packaged synthetic ones | The existing discovery descriptors |
| Model context | The authority uses no model. What an agent gives its own model is the agent's | Stated, not claimed |
| Worker and infrastructure logs | No invocation logs. A closed union of log events: an event name, ids the server generated, codes | `observability` configuration; one `log()`; one catch-all that logs the error class only |
| Diagnostic records | The same closed shapes. Refusal detail is capped per session. Beyond the cap, refusals are counted in memory and written at most once a minute | `action_records`, `usage_counters` |
| Durable commitments | Key, reference, approval id, literal payload from the server's own surface, status | Schema |
| Tool adapters | Receive the key and the literal payload. Results are kept as `ok`, an entity key and a hash | Schema; adapter contract |
| Completeness evidence | Built from the records above | `evaluateCompletion` over a projection |

**Private inputs and durable recovery**

- **A consequential action carries no input** (R1A-REVIEW M6, enforced by the loader). So a commitment, its outbox row and every retry hold only a literal payload the server issued. The outbox never needs a private value, and none is stored to make a retry possible.
- **A private input can only ride a non-consequential action.** Handling one would mean keeping it in memory for one request, or handing the agent a short-lived handle. Neither protects it if the action first passes through the agent, which is where the renderer sends it today.
- **So S2 refuses.** A session or surface on a composition that declares a private input is refused with `private-input-unsupported`, before anything is recorded. Of the six packaged compositions only Hotel search v1 declares one, and it is already ineligible (decision 53). Both reference tasks run without it.
- **What a later phase would need:** the renderer posting the action straight to the authority under a surface-scoped token, a handle held in memory only, used once and expiring in seconds, and an adapter that resolves it. If the object restarts, the handle is gone and the person types again. That is a separate authorization.

**No end-to-end privacy is claimed.** Redacted records are not proof of it, and decision 119's path-by-path verification is only possible once a private value is allowed in at all.

**Synthetic data only.** The one real personal datum in the pilot is each person's email address, in the directory, for the invitation. The object and the logs hold person ids.

## 8. Cloudflare feasibility and cost

### 8.1 Prices and limits (retrieved 2026-11-30)

| Item | Workers Paid includes | Then |
|---|---|---|
| Subscription | $5 a month minimum, for the account | |
| Worker requests | 10 million a month | $0.30 per million |
| Worker CPU | 30 million ms a month | $0.02 per million ms |
| Durable Object requests (calls and alarms) | 1 million a month | $0.15 per million |
| Durable Object duration | 400,000 GB-s a month | $12.50 per million GB-s |
| SQLite rows read, object and D1 each | 25 billion a month | $0.001 per million |
| SQLite rows written, object and D1 each | 50 million a month | $1.00 per million |
| Stored data | 5 GB each | $0.20 per GB-month (object), $0.75 (D1) |
| Workers Logs, through 2026-11-30 | 20 million events a month, kept 7 days | $0.60 per million |
| Workers Logs, from 2026-12-01 | 50 GB ingested and 10 GB-month stored | $0.25 per GB and $0.10 per GB-month |

- **Limits that shape the design:** startup 1 second; CPU 30 seconds per request by default on Paid and 10 ms on Free; 10 GB per object; one alarm per object; an alarm handler has 15 minutes.
- **Plan requirement: Workers Paid.** On Free, the 10 ms of CPU per request must cover signature verification, SQL and the engine. Measured in Node, one instantiation is about 1 ms and one validation about 5 ms, so Free might hold, with no margin and no proof. Whether the account is already on Paid is not recorded in the repository.
- **Access:** already in use for `composer.aesthetic-function.com`. The Zero Trust Free plan exists; its seat limit and whether service tokens are included could not be confirmed from the documentation retrieved.

### 8.2 A conservative estimate for the synthetic pilot

Assume far more than a private pilot will do: 100,000 API requests a month, each one Worker request and one object call, with up to 20,000 alarm runs.

| Dimension | Estimated use | Share of what is included |
|---|---|---|
| Worker requests | 100,000 | 1% |
| Worker CPU | 1 million ms (10 ms each) | 3% |
| Object requests | 120,000 | 12% |
| Object duration | 15,400 GB-s (1 s each at 128 MB) | 4% |
| Rows written | 2 million (20 each) | 4% |
| Rows read | 20 million (200 each) | under 0.1% |
| Storage | under 0.1 GB | 2% |
| D1 | 0.5 million rows read, a few thousand written | under 0.1% |
| Logs | under 0.1 GB | under 1% |

**Expected cost: the $5 subscription if the account is not already on Paid, and nothing more if it is.** No paid model inference is used anywhere.

### 8.3 What actually limits spending, and what only reports it

| Kind | What | Effect |
|---|---|---|
| **Control** | Access in front of every path | An unauthenticated request never runs the Worker and is never billed as one |
| **Control** | Quotas in the object, per credential: sessions and actions per minute and per day | Refused with `rate-limited`. Exact, because the counter is in the same database |
| **Control** | Request size limits, a per-invocation CPU limit (`limits.cpu_ms`), capped alarms, capped refusal records | Bounds the cost of any one request |
| **Control, with a cost** | Cloudflare's Workers and Durable Objects spending limits (available since 2026-11-13) | New invocations are blocked at a threshold. **Account-wide:** a Workers limit stops every Worker on the account, the public Composer and the website included; a Durable Objects limit also stops af-site's object. Not exact. They exclude D1, stored data and logs |
| **Not a control** | The estimate above | A forecast |
| **Not a control** | Billing and budget alerts | An email at 80% and 100%. "Products keep running" |
| **Unreliable here** | The Workers rate-limiting binding | Approximate and per location by design, and the repository records that it does not enforce on this account |

**The worst realistic case** is an authorized pilot agent in a loop. A request refused by quota still costs a Worker request and an object call, though it writes nothing: at 100 a second for a month, about $120. It ends when the credential or the service token is revoked.

**Two ways to host the pilot** (O10):

- **The existing account.** No new subscription if it is on Paid. The same zone, so a normal hostname. Spending limits cannot be used without risking the public sites, so the bound is Access plus quotas plus alerts.
- **A dedicated account.** $5 a month more. Its own spending limits, set low, with nothing else to break; its own tokens and logs. A `workers.dev` hostname behind Access, and a second Access organization to maintain.

The recommendation is the existing account: usage is a few percent of what is included, and everything is behind Access. A dedicated account is the answer if the owner wants a cap that cannot touch the public sites.

### 8.4 Deployment constraints found

- The root `wrangler.jsonc` is deployed by Workers Builds on every merge, and every branch push uploads a version of the Composer Worker. The authority needs its own config under `apps/authority/` and its own manually dispatched deploy workflow, like the exhibit's.
- The repository's deploy token is described in the workflows as scoped to Workers scripts. A new Worker with D1 and a route needs its own narrowly scoped token and GitHub environment, as the experimental deploy has.
- A browser panel in Composer would call the authority from another origin. Access answers a preflight request with 403 unless it is configured to allow it, so that configuration belongs to the pilot's provisioning, not to S1.
- A project's jurisdiction is part of its object's id and cannot be changed later (O11).
- Local tests run in the Worker runtime through Cloudflare's Vitest integration, now published as `@cloudflare/vitest-plugin`, which needs Vitest 4. The rest of the repository is on Vitest 3. Only `apps/authority` takes the newer one.

## 9. Phased implementation sequence

The three requested increments stand, with S1 split in three and S2 led by a refactor, so that each is one reviewable pull request. Provisioning is not among them: it is a later, separate authorization.

| Increment | What | Depends on |
|---|---|---|
| **S1a** | The engine runs in the Worker runtime; the authority rules move into composer-core | Nothing |
| **S1b** | The authority Worker: human identity, storage, the immutable approval lifecycle | S1a |
| **S1c** | Publication, audiences and agent credentials | S1b |
| **S2a** | The host's acceptance rules as pure functions; tasks, tools and completeness into composer-core | S1a |
| **S2b** | Governed sessions, issued surfaces, commitments, the outbox and synthetic recovery | S1c, S2a |
| **S3** | Authenticated discovery, the MCP endpoint, and an independent agent run locally | S2b |
| Composer admin panel (optional, O12) | Submit, validate, approve, withdraw, restore and publish from the experimental Library | S1c |
| Private pilot (not authorized here) | Provisioning, deployment, Access, the log canary on real infrastructure | S3 and a separate decision |

### S1a: engine portability and extraction

- **Files:**
  - `packages/composer-core/src/compositions/governance.ts`: a `compile: "eager"` option on `createGovernor` that compiles every catalog component's validator at creation. The default stays lazy.
  - New `packages/composer-core/src/authority/`: `record.ts` (the record's types, validation, queries and change builders from `authority.ts`), `eligibility.ts`, `safety.ts` (`interactionIssues` and `isMasked` from `interaction.ts`). Exported as `@dspack-studio/composer-core/authority`.
  - `apps/composer/experimental/workspace/{authority,eligibility,interaction,withdrawal}.ts` re-export what moved. `browserAuthority` and the editing helpers stay.
  - `protocolApproval` takes the packaged approval as an explicit option, on by default for the browser.
  - A test that runs the packaged checks inside the Worker runtime and compares them with Node: the probe, made permanent.
- **Schema, API:** none.
- **Invariants:** no behaviour change. Every existing hash, verdict, reason string and fixture is identical.
- **Failure cases:** startup time over budget; an import cycle between the app and the package; a default build that picks up an experimental marker.
- **Verification:** every existing unit suite, the typecheck, both builds, the default-artifact check and the experimental browser suites at 0.9.1 and 1.0, all with no test edited. The new runtime test: 12 of 12 identical. Startup time measured with Wrangler's startup profiling and recorded.
- **Dependencies:** dev-only: `miniflare` or Cloudflare's Vitest integration, in one package.
- **Stops at:** a pull request. Nothing server-side exists yet.
- **Owner decisions:** O1.

### S1b: authority, identity, storage and the approval lifecycle

- **Files (new, `apps/authority/`):**
  - `wrangler.jsonc` (own name; Durable Object binding with a `new_sqlite_classes` migration; D1 binding; invocation logs off; `workers_dev` and previews off; a CPU limit; Access settings empty by default, which refuses everything);
  - `migrations/d1/0001_directory.sql`;
  - `src/index.ts`, `src/http/`, `src/auth/access-jwt.ts`, `src/directory/`;
  - `src/project/` (the Durable Object, its numbered schema migrations, the `commit` helper, lifecycle operations, the audit);
  - `src/engine/` (bundled contract, profile and packaged samples; generated toolchain pins; governors built at startup; validation);
  - `src/refusals.ts`, `src/log.ts`, `test/`.
  - The contract, profile and packaged sidecar are reached through `packages/contracts`, so that neither app imports the other. A test pins their digests.
- **Schema and migrations:** [section 4.2](#42-the-directory-d1) and the S1b tables of [4.3](#43-the-project-authority-durable-object-sqlite). Object migrations are numbered, forward-only and applied at construction before any request. An unknown schema version refuses everything.
- **API:** the S1b rows of the admin table.
- **Invariants:** AUTH-1 to AUTH-10, ID-1 to ID-6, PRIV-1.
- **Failure cases:**
  - a token that is expired, for another audience, from another issuer, unsigned, signed by an unknown key, or a service token;
  - a person with no role, a revoked role, or a role in another project;
  - the same version submitted twice, identical and different; a draft; another contract; an oversized or malformed definition;
  - a validation under old pins; one begun before a withdrawal; approving without one; approving for the other A2UI version;
  - two approvals at once; an approval racing a withdrawal; a restoration against a newer withdrawal;
  - a directory write that fails after the object's; a missing binding or setting.
- **Verification:**
  - Tests run in the Worker runtime, with a locally generated signing key served to the same verification code production uses. There is no bypass flag.
  - Each invariant has a test, and each test has a recorded mutation that makes it fail, kept as `failing-first.txt` as in earlier milestones.
  - The isolation suite sends every route with another tenant's and another project's ids.
  - The canary test for PRIV-1.
  - The packaged samples go through the full path: Hotel results v1 can be approved for 0.9.1 and, separately, for 1.0; Hotel search v1 is stored and can never be approved.
  - One run in plain `workerd`, because the test integration may be more permissive about code generation than production.
- **Dependencies:** S1a. New packages, all confined to `apps/authority`: `wrangler` (pinned, metrics off), `@cloudflare/vitest-plugin`, Vitest 4, `@cloudflare/workers-types`, `jose` for token verification, and dspack-gen as a runtime dependency pinned to the lint version.
- **Stops at:** a Worker that runs under `wrangler dev` and in tests, on local simulations. No deploy workflow, no database, no Access application, no secret.
- **Owner decisions:** O2 to O6, O9, O14.

### S1c: publication and agent credentials

- **Files:** `apps/authority/src/project/{publication,credentials}.ts`, `src/auth/credential.ts`, an object migration.
- **Schema:** the S1c tables.
- **API:** the S1c rows, and `GET /agent/v1/whoami`, the only agent route, which exists to prove authentication.
- **Invariants:** AUTH-11, ID-4, ID-7.
- **Failure cases:** an expired, revoked, malformed or unknown credential, each answered identically; a rotated-out secret after its deadline; revocation racing a request; publishing something unapproved, withdrawn or approved under old pins; a publication after its approval is withdrawn and restored; a credential outside the audience.
- **Verification:** as S1b, plus revocation races run as concurrent calls with both orders asserted, and a test that the secret appears in no table, log or later response.
- **Dependencies:** S1b. No new package.
- **Stops at:** credentials that authenticate and can do nothing.
- **Owner decisions:** O5, O13.

### S2a: acceptance rules as pure functions

- **Files:**
  - New `packages/composer-core/src/compositions/acceptance.ts`: `judgeAction(surface, state, event)` and `judgeSettle`, holding the checks now inside `actNow` and `settle`, over plain data, and returning a code with structured detail (declared field names and issue codes). `inputValueIssue` gains a code-returning form.
  - `host.ts` calls them and builds its existing reason strings from the detail.
  - New `packages/composer-core/src/tasks/`: `task-contract.ts`, the validation half of `planner.ts`, `completeness.ts`, the record types from `session.ts`, the two reference tasks and their synthetic tools. The workspace files re-export.
- **Invariants:** no behaviour change locally. The host's ordered checks and every reason string are identical.
- **Schema, API:** none.
- **Failure cases:** a reason string that changes by one character; a check that moves in the order; a task module that still reaches into the app.
- **Verification:** every existing host, session, task and browser test unchanged. A new table-driven suite runs the same cases against the host and against `judgeAction` with state supplied as data.
- **Dependencies:** S1a. No new package.
- **Stops at:** a pull request with no server change.
- **Owner decisions:** none.

### S2b: sessions, commitments and synthetic recovery

- **Files:** `apps/authority/src/project/{sessions,surfaces,actions,commitments,outbox}.ts`, `src/adapters/`, `src/agui.ts`, an object migration.
- **Schema:** the S2 tables.
- **API:** the S2 rows of both tables.
- **Invariants:** SES-1 to SES-4, COM-1 to COM-6, PRIV-2, PRIV-3.
- **Failure cases:**
  - every host refusal, reached through the API;
  - a surface that is replaced, expired, of another session or of another credential; a mixed-version request;
  - a duplicate submitted in sequence, concurrently, at the other A2UI version and from another session;
  - acceptance racing a withdrawal, a publication revocation and a credential revocation;
  - a crash at each point in [6.4](#64-from-accepted-to-settled); an adapter that times out, answers late, succeeds twice or never answers; attempts exhausted; manual settlement and its conflicts;
  - a composition with a private input; a consequential action with no adapter.
- **Verification:** the Worker runtime tests, with alarms run on demand and crashes forced by aborting the object. Each interleaving is asserted in both orders. The adapter conformance suite of [6.6](#66-what-a-real-tool-must-satisfy-to-become-an-adapter). The server's completeness for a run equals what `evaluateCompletion` gives locally for the same run. The first step is loading `agui-bridge` in the runtime; if it does not load, JSON ships and AG-UI is reported as blocked.
- **Dependencies:** S1c and S2a. `agui-bridge` as a workspace dependency, if it loads.
- **Stops at:** local. The two reference tasks run end to end against the local authority from a test client.
- **Owner decisions:** O6 to O8.

### S3: authenticated discovery and the independent-agent proof

- **Files:** new `packages/composer-core/src/discovery/` (from `discovery.ts` and `agent-interface.ts`, with re-export shims); `apps/authority/src/agent/{discovery,mcp}.ts`; `e2e/authority-agent/`, an agent that imports nothing from Composer.
- **API:** the S3 rows.
- **Invariants:** SES-4 across discovery; every answer is published ∩ eligible, evaluated in the request, and marked not to be cached.
- **Failure cases:** an unpublished, withdrawn or unapproved version; an altered hash; an unknown version; a task that nothing published satisfies; a submitted trace; a missing protocol version; discovery immediately after a withdrawal.
- **Verification:**
  - The independent agent runs against the local authority: it authenticates, discovers, opens a session, renders with `@a2ui/web_core`, relays the renderer's own message, reconciles a commitment and reads completeness, at 0.9.1 and at 1.0.
  - Its transcript passes the P0 harness's MCP and A2UI validators, with their controls.
  - The upstream pins are re-verified first.
  - The isolation and canary suites are extended to every agent route.
- **Schema:** none new.
- **Dependencies:** S2b. A dev-only MCP client for the independent agent, if the owner wants interoperability with a named client shown and not only schema conformance.
- **Stops at:** a local proof and its record. No external agent, no deployment, no publication to anyone.
- **Owner decisions:** whether the proof must include a named MCP client.

### Method

- **Blast radius (pstack).** Stated per increment above. S1a and S2a touch shared code and are proven by the whole existing suite passing unedited. S1b, S1c, S2b and S3 add a package that nothing else imports.
- **Prove it works (pstack).** Every invariant is a test with a recorded failing mutation. Runtime claims were measured, not assumed: this plan's own probe overturned both the accepted text and the repository's comments.
- **Boundary discipline (pstack).** One principal resolver. One `commit` through which every write passes. One function where the engine's text is dropped. One closed set of refusal codes and one of log events. One supported-version definition.
- **gstack** applies only to the optional Composer panel: 320, 390, 768 and 1280 px, pointer and keyboard, report-only, as in P2b.
- **tstack** is not defined in any of the four repositories, and pstack and gstack appear only as the method notes in P2b's remediation record. Nothing was taken from a definition that could not be read.

## 10. Acceptance criteria

**S1a**

1. Every existing suite passes with no test file changed.
2. In the Worker runtime, the 12 packaged checks give the same verdicts and the same eight pins as in Node.
3. Startup time is measured and recorded, and is under the limit with a stated margin.
4. The default build's artifact check is clean.

**S1b**

1. Each of AUTH-1 to AUTH-10, ID-1 to ID-6 and PRIV-1 has a passing test and a recorded failing mutation.
2. A valid token with no role can do nothing. A header alone can do nothing.
3. No request with another tenant's or project's ids succeeds or reveals that the target exists.
4. A validation never creates an approval. An approval names its hash, A2UI version, pins, validation and approver.
5. A 0.9.1 approval does not authorize 1.0. A withdrawal ends both. A restoration brings back one.
6. Changing any pin makes every approval `needs-recheck` until a person approves again.
7. A packaged sample has no standing until a person approves it on the server.
8. The canary appears in no table, log line or response.
9. Nothing was provisioned, and the Worker refuses everything when unconfigured.

**S1c**

1. AUTH-11, ID-4 and ID-7 have tests and mutations.
2. A revoked or expired credential fails at the next request, in both orders of the race.
3. A publication does not survive the withdrawal of its approval, and is not restored with it.
4. No secret is stored or logged.

**S2a**

1. Every existing host, session, task and browser test passes unchanged.
2. The host and `judgeAction` agree on every case in the shared table.

**S2b**

1. SES-1 to SES-4, COM-1 to COM-6, PRIV-2 and PRIV-3 have tests and mutations.
2. For every crash point, the commitment reaches a terminal outcome or `unknown`, and the adapter's effect happens once.
3. An action and a withdrawal submitted together always produce one of the two recorded orders, never a third state.
4. After a withdrawal and a restoration, no earlier surface is accepted.
5. Completeness from server records equals the local evaluation of the same run, and no request can supply evidence.
6. A composition with a private input is refused before anything is stored.

**S3**

1. An agent that imports nothing from Composer completes both reference tasks against the local authority, at both A2UI versions.
2. Its transcript passes the pinned MCP and A2UI validators, controls included.
3. Discovery never returns an unpublished or ineligible version, and reflects a withdrawal at the next request.
4. The isolation and canary suites pass on every route.

## 11. Risks and unresolved decisions

### Risks

| Risk | Likelihood | Effect | Response |
|---|---|---|---|
| Startup compilation exceeds the 1 second limit in production | Medium | The Worker cannot deploy | Measured in S1a. One contract only. Fallback: validators precompiled at build time, which needs a small release of dspack-emit (`validateCatalog`, `loadProfile`) |
| The test integration allows code generation that production refuses | Medium | A false pass | One run in plain `workerd` in every increment |
| Moving modules changes a hash or a string | Low | A local regression | Shims and unedited suites; fixtures are byte-compared already |
| `agui-bridge` does not load in a Worker | Medium | No AG-UI stream in S2 | JSON is the baseline; checked first |
| Pin-changing deployments suspend all approvals | Certain, by design | Agents stop until a person re-approves | A pre-deploy check that lists the approvals a build would suspend |
| The directory lags the object | Low | A grant is briefly unusable | Fail-closed by construction; retried |
| Storage restored to before a withdrawal | Low | A withdrawn approval returns | Quarantine procedure; cannot be tested locally |
| Logs capture a header despite configuration | Unknown | A credential in a log | A canary on real infrastructure before any pilot credential is issued. Not verifiable locally |
| MCP 2026-07-28 changes before it is final | Medium | Rework of the endpoint | Re-pin in S3; the endpoint is a thin wrapper |
| A promotion's source block is not declared by the client | Low | One designer-assist check is skipped | The safety gates are intrinsic to the definition and always run |

### Decisions for the product owner

| # | Decision | Recommendation |
|---|---|---|
| O1 | Run the engine in the Worker with validators compiled at startup, and bind every project to a contract bundled with the server | Approve. A tenant's own contract is a later decision needing another mechanism |
| O2 | Make the project's object the authority for its roles and credentials, with D1 as the directory | Approve. It is what makes "checked in the object on every write" free of races |
| O3 | Accept that a pin-changing deployment suspends approvals until a person approves again | Approve; it follows from the requirement |
| O4 | Accept only final definitions (`status: "approved"`), and transmit no local approval or check result | Approve |
| O5 | Bind a publication to its approval, so that a restoration needs a new publication | Approve. The alternative, publication surviving restoration, is less explicit |
| O6 | After a withdrawal, still dispatch commitments accepted before it | Keep, as decision 121 refined. Revisit before any real tool: "withdraw and hold" may be wanted |
| O7 | Refuse private inputs in server sessions in S2 | Approve. Handles and the direct renderer path are a later authorization |
| O8 | Scope the duplicate guard to credential, definition and action | Approve for the pilot. Needs an end-user identity before real use |
| O9 | Whether the approver must differ from the author; who settles an unknown outcome by hand | Not enforced in a one-person pilot; approver settles |
| O10 | Account, hostname, Access session length, and a service token on the agent path | Existing account; a separate hostname; a short admin session; service token on for the pilot |
| O11 | Retention (90 days for actions and commitments, 1 year for audit) and jurisdiction | Keep the defaults. Jurisdiction must be chosen before the first real project, because it cannot change |
| O12 | Whether and when to build the Composer admin panel | After S1c, experimental build only |
| O13 | Credential lifetime, scopes and rotation overlap | 90 days at most; `discover`, `session`, `act`; 7 days of overlap |
| O14 | New dependencies in `apps/authority` only: `wrangler`, `@cloudflare/vitest-plugin`, Vitest 4, `@cloudflare/workers-types`, `jose` | Approve |

### The owner's decisions (2026-11-30)

Recorded in full as decisions 122 to 137 in [DECISIONS.md](../DECISIONS.md).

| # | Outcome |
|---|---|
| O1 | **Approved** for the initial synthetic pilot: startup compilation and one server-bundled contract. A pilot constraint, not a permanent one: the direction of customer-provided design systems is kept. No dynamic customer-contract compilation now |
| O2 | **Approved:** the project's object is the authoritative project store; D1 is the directory, including explicitly defined tenant-level identity facts. Either authority unavailable or refusing refuses. **Refined:** the cross-storage race in [4.7](#47-authentication-and-authorization) is not accepted unexamined (above) |
| O3 | **Approved:** a pin change suspends eligibility until a person re-approves. Historical approvals and validation evidence are kept, never mutated or carried forward. A future deployment preflight lists the approvals affected. **Refined by decision 138:** a durable, directory-recorded toolchain epoch; returning to earlier pins never revives a suspended approval |
| O4 | **Approved:** final-form, immutable candidates; `status` is data only; no local approval or check record is imported; packaged samples take the same lifecycle |
| O5 | Direction accepted (a publication binds one approval identity; a restoration does not revive it). **Approved and implemented in S1c** (decision 151) |
| O6 | Direction accepted (accepted commitments keep their recovery). Dispatch after a withdrawal is revisited before any real external tool |
| O7 | Direction accepted (private inputs refused in the initial server execution pilot). S2 |
| O8 | **To be revisited before S2** (decision 132 and [4.3](#43-the-project-authority-durable-object-sqlite)) |
| O9 | **For the one-person synthetic pilot,** one person may hold author, approver and publisher, with the operations and permissions kept distinct, so that separation can be enforced later without an identity redesign. Manual settlement is an S2 decision |
| O10 to O13 | Not decided. No account, hostname, retention, real credential or infrastructure decision is authorized. **O13 approved for local synthetic implementation only** (decision 152): no production credential |
| O14 | **Approved:** the pinned Cloudflare runtime and testing dependencies, confined to the runtime-test or authority package where practical; `jose`; the existing pinned governance dependencies. No unrelated upgrade, methodology-framework installation, telemetry or model call |

**The startup gate, as refined.** S1a's startup measurement uses a realistic bundled entry point and its startup profile, repeated cold starts, and reports the CPU profile and wall-clock time separately. The engineering target is **700 ms** for the representative authority startup profile, against the documented 1 s limit. Work stops, recommending build-time validator compilation, if startup approaches the limit without reasonable margin, not only if it exceeds it. A local measurement is not proof that a production deployment is eligible.

## 12. Recommended first implementation authorization

**Authorize S1a and S1b together, as two pull requests, local only.**

- **S1a first.** It is small, it changes no behaviour, and it settles the one question the rest depends on: whether the engine runs in the Worker runtime inside the startup budget. The probe says yes for verdicts and hashes; S1a measures the budget properly.
- **Then S1b.** It establishes the authority itself: verified human identity, tenant and project isolation, immutable definitions, server validation, explicit protocol-specific approval, composition-wide withdrawal and checked restoration, with an audit.
- **Decisions needed first:** O1 to O4, O9 and O14. The rest can wait for the increment that needs them.
- **Still not authorized by that:** any Cloudflare resource, credential, Access change, deploy workflow, hosted AI, real tool, real data or external agent. S1c, S2 and S3 each need their own review.
- **Stop condition.** If S1a cannot keep startup under the limit, work stops and returns to the owner with the build-time alternative costed, before S1b begins.

## Sources and what was not verified

Cloudflare facts were read on 2026-11-30 through Cloudflare's documentation search, which returns pages of developers.cloudflare.com. Direct fetching of that site was not available in the planning environment, and `cloudflare.com/plans` could not be read.

| Topic | Page |
|---|---|
| Prices | `/workers/platform/pricing/`, `/durable-objects/platform/pricing/`, `/d1/platform/pricing/`, `/observability/pricing/` |
| Limits | `/workers/platform/limits/`, `/durable-objects/platform/limits/`, `/d1/platform/limits/` |
| Spending limits | `/workers/platform/spend-management/`, `/durable-objects/platform/spend-management/`, `/billing/manage/spend-management/` |
| Code generation at startup | `/workers/configuration/compatibility-flags/` (`allow_eval_during_startup`) |
| Transactions, gates, alarms | `/durable-objects/best-practices/rules-of-durable-objects/`, `/durable-objects/api/sqlite-storage-api/`, `/durable-objects/api/alarms/` |
| Access tokens and `ctx.access` | `/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/`, `…/application-token/`, `/workers/configuration/cloudflare-access/` |
| Access sessions and CORS | `/cloudflare-one/access-controls/access-settings/session-management/`, `…/authorization-cookie/cors/` |
| Data location | `/durable-objects/reference/data-location/`, `/d1/configuration/data-location/` |
| Logs | `/workers/observability/logs/workers-logs/` |
| Testing | `/workers/testing/vitest-integration/`, its known issues, and the 2026-08-19 changelog entry |
| MCP on Workers | `/agents/model-context-protocol/`, `/cloudflare-one/access-controls/ai-controls/` |
| Routes | `/workers/configuration/routing/routes/` |

**Not verified, and to be checked before the step that depends on it:**

- whether the account is on Workers Paid, and the Zero Trust Free plan's seat limit and service tokens;
- whether Workers Logs can be stopped from capturing request headers other than by turning invocation logs off;
- startup time and per-request CPU in production; the probe measured wall-clock time locally;
- `agui-bridge` in the Worker runtime;
- point-in-time recovery, which Cloudflare says cannot be exercised locally;
- the price of the rate-limiting binding, and whether it enforces on this account;
- the maximum size of a call to a Durable Object;
- the Worker runtime newer than the one the registry served (`workerd` 1.20260730.1).
