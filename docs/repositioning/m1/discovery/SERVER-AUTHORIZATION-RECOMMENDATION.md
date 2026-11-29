# Recommendation: implementing the server-side authorization boundary

**Status:** recommendation for decision, 2026-11-29. It implements the accepted [SERVER-AUTHORIZATION-PROPOSAL.md](SERVER-AUTHORIZATION-PROPOSAL.md) (decision 90).

Nothing is provisioned, no account or credential is created, and Cloudflare is unchanged. Prices are Cloudflare's published prices as of 2026-11-29 (developers.cloudflare.com pricing pages); re-check them when deciding.

## Shape: the smallest arrangement that fits the ecosystem

Composer already deploys to Cloudflare Workers. The recommendation stays there and adds **one Worker and one Durable Object class**, with no new provider.

| Piece | Recommendation | Why |
|---|---|---|
| **Project authority** | One SQLite-backed Durable Object per project. It holds composition versions, approvals, withdrawals, the generation counter, publication, commitments and run records | A Durable Object is single-threaded with transactional SQLite storage. That gives exactly the proposal's ordering: read, apply one change, write; compare-and-set restore; a per-project counter; no wall clock |
| **Directory** | A small D1 database: tenants, projects, people's roles, hashed agent credentials, and the project-to-object mapping | Cross-project lookups that no single object owns |
| **API** | One Worker, routes `/v1/...`: an admin API for people and an agent API. The agent API is MCP-shaped (as in the local proof), plus `resolve` and `act` | The same composer-core pipeline the browser uses (`instantiate`, `agentEligibility`, the host lifecycle) runs server-side unchanged |
| **People's identity** | Cloudflare Access in front of the admin routes. The Worker reads `ctx.access.getIdentity()` | No passwords stored. Approving, withdrawing and publishing require a named person |
| **Agent identity** | Per-project agent credentials, stored hashed (SHA-256) in D1, scoped to discover, resolve and act on *published* versions only. Later, Access managed OAuth for MCP clients | Agents can never reach approval, withdrawal or publication |

## How each requirement is met

| Requirement | Mechanism |
|---|---|
| Authenticated user, project, tenant and agent identity | Access identity, or a credential lookup, on every request. Every record is keyed by `(tenant, project)`. The object is addressed by project id, so one project's object cannot answer for another |
| Immutable server-owned versions | `INSERT` only on `(composition, version)`. The server normalizes and hashes the definition itself; a different definition under an existing key is refused |
| Server-run checks and authoritative approvals | The object runs the checks under the server's pinned contract, profile and toolchain. An approval row records version key, hash, approver, check evidence and generation. Client check results are stored only as information |
| Transactional withdrawal, restoration and ordering | One transaction per change; the generation increments with each. Restore is compare-and-set against the withdrawals it read. Eligibility requires the approval generation to be at least the latest withdrawal generation |
| Request-time eligibility | Computed in the object on every discover, resolve and act: the same rule set as `agentEligibility`. Never cached (`ttlMs: 0`, as the local proof already answers) |
| Publication separate from approval | A publication row per `(version, credential or audience)`, created by a person. Discovery returns published ∩ eligible |
| Durable commitments and idempotency | The commitment row (key, version, hash, approval generation, outcome, history) is written in the same transaction that accepts a consequential action. The key is unique; terminal outcomes are final; concurrent acceptance for the same subject is refused |
| Authoritative completeness | The object records the run: surfaces it issued, actions it accepted, tool outcomes reported by **server-side tool adapters** and commitments. `evaluateCompletion` runs on those records. Clients never submit traces or claims, mirroring the local proof's `get_task_completeness` |
| Pending and unknown reconciliation | A Durable Object alarm re-queries the tool by idempotency key and settles under the existing lifecycle. After withdrawal, settling stays allowed and new actions are refused |
| Migrating local definitions | Upload as a *candidate*: the server normalizes, hashes, checks, and a person approves there. Local approvals and withdrawals are shown as information only, never imported as authority. Packaged samples are seeded the same way |

## Security boundaries

1. **Admin and agent are separate.** They use separate routes and separate authentication. No agent credential can reach approval, withdrawal or publication.
2. **The browser is never trusted for authorization.** It is a client of the admin API like any other.
3. **Private input values are never stored server-side.** They are redacted at record time (the host's existing `redact`). Commitments and traces hold names and redactions only.
4. **Credentials are never stored in plaintext.** They are hashed, revocable per credential, and every use is recorded in an append-only audit table in the object.
5. **Hosted AI stays a separate concern.** `HOSTED_AI` remains off. This service needs no model.

## Operating cost (published prices; small pilot scale)

- **Workers Paid plan: $5/month minimum.** It includes, for Durable Objects:
  - 1 million requests per month, then $0.15 per million;
  - 400,000 GB-s of duration, then $12.50 per million GB-s;
  - 25 billion SQLite rows read and 50 million rows written, with 5 GB-month of storage, then $0.20 per GB-month.

  D1 uses the same row allowances, with 5 GB included.
- **Cloudflare Access:** free for a small team, so cost depends on seats. This needs confirming for the account.
- **Expected:** a pilot with a handful of projects and agents stays within the included usage, so about $5/month. Hibernation keeps idle objects from accruing duration.

## Decisions required before implementation

1. **Account and plan.** Whether the account runs Workers Paid; Durable Objects with SQLite are also available on Free, with daily limits.
2. **Identity.** Cloudflare Access for people (recommended), and who may approve and publish per project.
3. **Data residency.** Whether Durable Objects need a jurisdiction restriction, such as the EU.
4. **Agent credentials.** Who may issue them, their lifetime, and whether MCP clients use Access managed OAuth from the start.
5. **Tool adapters.** Which real tools, if any, would ever be connected. Real external execution stays out of scope until separately authorized.
6. **Sequencing.** Recommended: build this service against synthetic tools first, behind Access, with no public agent credentials. Then turn on publication for a single internal agent.
