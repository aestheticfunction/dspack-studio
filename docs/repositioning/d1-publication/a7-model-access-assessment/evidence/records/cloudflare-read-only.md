# Cloudflare, read only: what the account showed on 28 December 2026

Every line here comes from an HTTP `GET` to `api.cloudflare.com/client/v4/accounts/{account}/…`, made between 17:20 and 17:50 UTC with the
session's read credential. **Nothing was created, changed or deleted, and no model was called.** The account id, the payment card's digits and
every email address are left out on purpose; counts stand in for them.

## The Worker `dspack-studio-composer`

| Read | Result |
|---|---|
| `workers/scripts/dspack-studio-composer/settings` | Bindings: `AI` (ai), `ASSETS` (assets), `HOSTED_AI` = `off`, `BETA_OPERATOR_LOG` = `off`, `PROPOSE_RATE_LIMIT` (rate limit, 10 in 60 s, namespace 1001). No `BLOCKS_BETA`. Logs: on |
| `…/deployments` | Active: deployment `3d098044`, made 2026-12-28 12:06:23 UTC, version `4c56ce41-e7f6-4c38-9a1a-39f5af27a162` (number 816) at 100%. One version only |
| `…/versions` and four `…/versions/{id}` | Newest upload `9f97e642-09c0-445e-85ce-7e331e5c6786` (number 818, 14:49 UTC, a branch build, not deployed). The four newest versions all carry `HOSTED_AI` `off` and the same script |
| `…/subdomain` | `workers.dev`: `enabled: false`, `previews_enabled: false` |
| `workers/domains` | `composer.aesthetic-function.com`, the Worker's one custom domain, `previews_enabled: false` |
| `workers/scripts` | Four Workers on the account: this one, `af-site`, `dspack-studio`, `regular-superhero` |

## AI Gateway

| Read | Result |
|---|---|
| `ai-gateway/gateways` | Two gateways: `ds-ai-gateway` (the one the Worker names) and `default` (four log rows, all 2026-07-28) |
| `ai-gateway/gateways/ds-ai-gateway` | `rate_limiting_limit` 5, `rate_limiting_interval` 60, `rate_limiting_technique` `fixed`. `spend_limits`: `enabled: true`, one rule, `limitType` `cost`, `limit` 10, `window` 86400, `technique` `sliding`. `collect_logs` false. `authentication` true. `wholesale` true (Unified Billing). `byok_only` false. `zdr` true. `cache_ttl` 0. Retries: none. `workers_ai_billing_mode` `postpaid`. Created 2026-07-28, last modified 2026-10-16 09:33:19 UTC |
| `ai-gateway/gateways/ds-ai-gateway/policies` | None (`total_count` 0) |
| `ai-gateway/gateways/ds-ai-gateway/logs` (metadata, all pages) | 2,344 rows, 2026-07-28 01:59 to 2026-11-25 22:42 UTC. Every row: model `anthropic/claude-haiku-4.5`, request and response bodies empty, `metadata` null, `cached` false. 2,315 succeeded, 22 were refused with 429 (2026-10-13 to 10-16, no tokens, no cost), 7 failed otherwise. Logged cost in total 64.2453 USD. For every row that succeeded, cost = input tokens x 1 USD/MTok + output tokens x 5 USD/MTok, to the last digit. By day: [../outputs/gateway-usage-by-day.csv](../outputs/gateway-usage-by-day.csv) |
| `ai-gateway/billing/credit-balance` | `balance` 4275.17 cents (42.75 USD). A default payment method is on file. `topup_config`: `threshold` 0, `amount` 0 |
| `ai-gateway/billing/topup/eligibility` | `auto_topup.state` `not_configured`. Manual top-up: available, 10 to 50 USD at a time |
| `ai-gateway/billing/spending-limit` (the account-level limit, a deprecated endpoint) | `enabled: false`; stored `config`: `amount` 10, `duration` `monthly`, `strategy` `fixed` |
| `ai-gateway/billing/usage-history`, 2026-11-01 to 2026-12-28, by day | Two days with usage: 2026-11-22, 0.00303 USD; 2026-11-25, 0.714928 USD. They equal the gateway log's sums for those days |

Not readable with this credential, or no such route: `ai-gateway/credits`, `ai-gateway/billing`, `…/gateways/ds-ai-gateway/spend-limits`,
`…/rate-limits`, and the Workers Builds trigger settings (401).

### What follows from the log rows

- Largest spend in any rolling 24 hours since the gateway's spend rule was last modified (2026-10-16 09:33 UTC): 0.7149 USD (25 November).
  The rule has therefore never had anything to refuse, and its refusal has not been seen.
- The two days before that: 18.27 USD on 15 October and 15.84 USD on 16 October (all of it before 09:33). No 10 USD daily limit acted then.
- Most requests in one clock minute: 7 (16 October). The rate limit's 429s are in the log, so that limit has been seen to act.
- 25 November (the live pilot, Astryx): 80 calls. 41 generation or repair calls: median 11,512 input and 462 output tokens, mean 0.0157 USD,
  median 3.1 s, 90th percentile 8.0 s. 39 planning calls: median 1,010 input and 138 output tokens, mean 0.0018 USD.
- 15 and 16 October (requests the size of the shadcn/ui contract): 458 calls above 30,000 input tokens, median about 66,000 input tokens, mean
  0.072 to 0.074 USD, largest 0.1024 USD. The largest call in the whole log is 87,647 input tokens, 0.1204 USD (10 August).
- A third pattern, about 2,325 input and 135 output tokens a call (28 July to 7 August, and once on 22 November), is not the size of any
  Composer request. `docs/deployment.md` says the gateway is shared with the af-site theme generator; these rows fit that and nothing here
  proves it.

## Cloudflare Access (Zero Trust)

| Read | Result |
|---|---|
| `access/organizations` | Created 2024-10-31. `deny_unmatched_requests` false. `strict_service_token_auth` false |
| `access/identity_providers` | One: one-time PIN |
| `access/apps` | One application, "AF Composer": self-hosted, the whole hostname `composer.aesthetic-function.com`, session 24 h, `auto_redirect_to_identity` true, `http_only_cookie_attribute` false, no path cookie, no public path overrides. Created 2026-10-18, updated 2026-11-24 |
| the application's policies | 1. `composer`: Allow, one email address, session 24 h. 2. `Public Demo Access`: **Bypass, everyone**. Both are reusable policies |
| `access/service_tokens` | None |
| `access/users` | One user, one seat, last sign-in 2026-11-24 |
| subscriptions | Zero Trust: the free plan. The zone: the free plan. No paid Workers subscription listed |

The `Public Demo Access` policy is why the hostname is served to anyone today although an Access application covers it.

## The public host, from outside (no credential)

| Request | Answer |
|---|---|
| `GET /` | 200, 8,258 bytes, no redirect |
| `GET /api/models` | 200 `{"models":["scripted"]}` |
| `POST /api/propose` with an empty body | 503 `{"error":"unavailable",…,"calls":[],"capabilities":["per-call-model"]}` |
| `GET /api/propose` | 405 `method-not-allowed`, `calls: []` |
| `GET /cdn-cgi/access/get-identity` | 400 `{"err":"no app token set"}` |

The Worker's `workers.dev` addresses could not be requested from this environment (its network policy does not allow that host). The API
read above says they are off.
