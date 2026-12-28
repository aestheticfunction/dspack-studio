# Outside sources, and how far each was checked

Read on 28 December 2026. Four research threads gathered these; the assessment's author then checked the lines it relies on. The label says
how a fact reached this record.

| Label | Meaning |
|---|---|
| **fetched** | The page was opened today and the line read on it |
| **repository** | Read in the vendor's own public source repository (the docs or the product are built from it). The rendered site was not reachable from this environment |
| **relayed** | A web search's summary of a page that could not be opened. Treat as a lead, not as a fact |

The environment's network policy reaches `platform.claude.com`, `github.com`, `raw.githubusercontent.com` and `pypi.org`. It does not reach
`developers.cloudflare.com`, the OpenAI, Google, Ollama or SGLang documentation sites, `ollama.com` or `huggingface.co`. Nothing was done to
get round that.

## Anthropic (fetched)

- Prices: `https://platform.claude.com/docs/en/about-claude/pricing`. Input, 5-minute cache write, 1-hour cache write, cache read, output, in
  USD for a million tokens: Claude Haiku 4.5 1 / 1.25 / 2 / 0.10 / 5. Claude Haiku 5.5 0.10 / 0.125 / 0.20 / 0.01 / 0.50 for prompts up to
  100,000 tokens, and 0.50 / 0.625 / 1 / 0.05 / 2.50 above. Claude Sonnet 5.6 2 / 2.50 / 4 / 0.10 / 10. Claude Opus 5.6 4 / 5 / 8 / 0.20 / 20.
- "Claude Haiku 5.5 is priced by prompt length: a request whose prompt is over 100,000 tokens pays higher prices. A request's prompt length
  counts all of its input tokens, including cache reads and cache writes."
- "Claude 4.7 and later models … use a newer tokenizer … This tokenizer produces approximately 30% more tokens for the same text."
- Structured outputs on models numbered 5.5 or lower (this includes Haiku 4.5 and Haiku 5.5):
  `https://platform.claude.com/docs/en/build-with-claude/structured-outputs/earlier-models`. "Optional parameters | 24 | Total optional
  parameters across all strict tool schemas and JSON output schemas." "Parameters with union types | 16". Over the limits the API answers
  `Schema is too complex for compilation.`
- Read by a research thread on the same site, not re-opened by the author: Haiku 4.5 is marked "Legacy", with no retirement date announced and
  at least 60 days' notice promised (`…/about-claude/model-deprecations`); the minimum cacheable prompt is 4,096 tokens on Haiku 4.5 and 512 on
  Haiku 5.5, Sonnet 5.6 and Opus 5.6 (`…/build-with-claude/prompt-caching`); on Haiku 5.5 thinking is on by default, counts toward
  `max_tokens`, sampling parameters are rejected and a response can begin with thinking blocks (`…/models/haiku-5-5/migration-guide`); on
  Sonnet 5.6 and Opus 5.6 thinking cannot be turned off.

## Cloudflare (repository)

`github.com/cloudflare/cloudflare-docs`, branch `production`, commit `e48d5f155d93dea4f03a8877590c42ab9f836fd2` (2026-12-28 14:54 UTC).
`github.com/cloudflare/api-schemas` at `af8642a1` and `github.com/cloudflare/workers-sdk` at `caea5dc4` were read by the research threads
only. Lines marked **checked** were found again by the author in the first clone.

AI Gateway and billing:

- **checked** `ai-gateway/features/unified-billing.mdx`: "A 5% fee is applied to all credits purchased through Unified Billing … Inference
  pricing from providers is passed through with no markup". "In rare instances, your credit balance may go negative. If this happens,
  Cloudflare will charge the payment method on file for the outstanding amount." "Turn on **Require provider credentials** to prevent Unified
  Billing fallback for third-party providers … Requests without applicable credentials return an HTTP `400` response".
- **checked** `ai-gateway/features/spend-limits.mdx`: "Spend limits are deprecated. Policies replace spend limits, and existing spend limit
  rules continue to work until you migrate." Research thread, same file: "Spend limits are eventually consistent. The current request's cost is
  recorded after completion, so a burst of concurrent requests can briefly exceed the limit before enforcement catches up."
- **checked** `ai-gateway/features/policies.mdx` (Beta, since 2026-12-04): "After you publish the first policy, AI Gateway rejects any request
  that does not match at least one policy." "Budgets can be exceeded slightly." "Failures allow traffic. If AI Gateway cannot evaluate
  policies or read current spend, it allows the request." Research thread, same file: cost is estimated; a change "can take up to 15 minutes to
  apply everywhere"; periods are hourly, daily, weekly and monthly (no period for a whole pilot); a caller's own metadata is not verified.
- **checked** `ai-gateway/features/rate-limiting.mdx`: "This rate limiting behavior will be uniformly applied to all requests for that gateway."
- **checked** `ai-gateway/reference/limits.mdx`: "Unified Billing request rate | 200 requests per 60 seconds per account".
- **checked** `ai-gateway/observability/logging/index.mdx`: "Requests paid through Unified Billing … are always logged, even when logs are
  turned off for the gateway or the request. The log entry includes metadata and billing details, but not the request and response bodies."
- Research thread: the account-level Unified Billing spending limit was removed from the docs on 2026-06-18, and its API "always responds 403"
  to changes. Dynamic routing accepts the chat-completions request shape only and needs stored provider keys, so it does not fit the
  Worker's call.
- **checked** `src/content/catalog-models/*.json`, the model catalog (prices in USD for a million tokens, input / output): `anthropic/claude-haiku-4.5`
  context 200,000, maximum output 8,192; `anthropic/claude-haiku-5.5` 0.10 / 0.50 up to 100,000 prompt tokens and 0.50 / 2.50 above, context
  1,000,000; `anthropic/claude-sonnet-5.6` listed 2026-12-21; `anthropic/claude-opus-5.6` marked `zdr: false`; `openai/gpt-6-luna`
  0.10 / 0.50; `openai/gpt-6.1-terra` 1 / 5; `openai/gpt-6.2-sol` 2 / 10; `google/gemini-3.5-flash-lite`, `google/gemini-3.8-flash`,
  `google/gemini-4-neon` and `deepseek/deepseek-v4.1-flash-1214` present. Each has a provider entry that is not `byok_only`.
  `google/gemini-3.5-flash-lite` is priced 0.30 / 2.50 there. `zdr` is true for `anthropic/claude-haiku-4.5`, `anthropic/claude-haiku-5.5`,
  `anthropic/claude-sonnet-5.6`, `openai/gpt-6-luna`, `openai/gpt-6.2-sol` and `google/gemini-3.5-flash-lite`.
- **checked**, same files, the request and response each entry declares. The Anthropic entries take `system`, `messages`, `max_tokens` and
  return `content` blocks with `stop_reason`. The Haiku 5.5 entry's worked example also sends `thinking: {"type": "adaptive"}` and
  `output_config: {"effort": "medium"}`, which its declared input does not list. The OpenAI entries accept the chat-completions shape
  (`messages`, `max_tokens`, `response_format`) and return `choices`; they also accept the Responses shape. The Sonnet 5.6 and Haiku 5.5
  examples' responses begin with a `thinking` block.
- Research thread, Workers AI's own models (`workers-ai/platform/pricing`): 10,000 Neurons a day free, 0.011 USD for 1,000 Neurons above that on
  a paid plan; on the free plan "further operations will fail with an error". `@cf/openai/gpt-oss-120b` 0.35 / 0.75,
  `@cf/qwen/qwen3.8-27b` 0.45 / 3.20, `@cf/google/gemma-4-26b-a4b-it` 0.10 / 0.30. "Workers AI can't guarantee that the model responds
  according to the requested JSON Schema".

Workers:

- **checked** `workers/runtime-apis/bindings/rate-limit.mdx`: "Rate limits are approximate and apply separately in each Cloudflare location.
  Requests can exceed your configured limit while counts update in the background. For a strict limit across locations, refer to Strict
  limits" (which points to Durable Objects).
- **checked** `workers/configuration/cloudflare-access.mdx`: "Workers with Static Assets execute behind an internal router Worker. Access still
  protects the application and its assets. However, the router does not pass `ctx.access` to the user Worker."
- **checked** `workers/configuration/multipart-upload-metadata.mdx`: `keep_bindings` is the "List of binding types to preserve from the most
  recently uploaded Worker version".
- **checked** `workers/versions-and-deployments/version-urls.mdx`: "A Version URL runs one uploaded version against your production resources".
- **checked** `workers/versions-and-deployments/index.mdx`: "State changes for associated storage resources such as KV, R2, Durable Objects,
  and D1 are not tracked with versions." `…/rollbacks.mdx`: a rollback is not possible when "A Durable Object class lifecycle change … has
  occurred between the version in the active deployment and the version selected to roll back to." `…/version-urls.mdx`: "Version URLs are
  not generated for Workers that implement a Durable Object".
- Research thread: a rollback "creates a new deployment set to 100% of traffic for the selected version", and a version holds its bindings, so
  the variables come back with it; `workers_dev` defaults to off when the config has a route; a free-plan Durable Object must use the SQLite
  backend; Workers KV is eventually consistent and so unfit for a strict counter.

Access:

- **checked** `cloudflare-one/access-controls/policies/app-paths.mdx`: "When multiple rules are set for a common root path, the more specific
  rule takes precedence."
- **checked** `cloudflare-one/access-controls/policies/index.mdx`: emails are "Checked at login" and not "Checked continuously".
- **checked** `cloudflare-one/access-controls/service-credentials/service-tokens.mdx`: "Zero Trust organizations created on or after
  `2026-10-05` have strict service token authentication turned on by default". (This account's organization is older, and the setting reads
  off.)
- **checked** `changelog/billing/2026-11-25-…`: "Sign up for Zero Trust (with up to 50 users included on the Free plan) to put a Worker behind
  Cloudflare Access."
- Research thread: validate the `Cf-Access-Jwt-Assertion` header against `https://<team>.cloudflareaccess.com/cdn-cgi/access/certs`, with
  issuer, audience and expiry; keys rotate every 6 weeks. An application's session can be set from immediate timeout to one month; "Revoke
  existing tokens" ends an application's sessions; a revoked user "can generate a new session" if a policy still admits them. A policy has no
  end date. A one-time PIN lasts 10 minutes and is sent only to an address a policy admits. The free plan keeps Access logs for 24 hours.
  What an unauthenticated `fetch` receives is a 302 to the sign-in address by default; the documented 401 option is for an expired session.

## SGLang, xgrammar, Qwen (repository)

`github.com/sgl-project/sglang`, branch `main`, read on the day; latest release on PyPI `sglang 1.0.1` (2026-12-19).

- Server: `--host` default `127.0.0.1`, `--port` default `30000`, `--api-key`, `--served-model-name`
  (`docs/docs/advanced_features/server_arguments.mdx`). Routes include `/v1/chat/completions`, `/v1/models`, `/health`.
- `response_format` accepts `text`, `json_object` and `json_schema` (`python/sglang/srt/entrypoints/openai/protocol.py`). Default grammar
  backend: XGrammar; `--grammar-backend` takes `xgrammar`, `outlines`, `llguidance`, `none`. Main pins `xgrammar==0.2.9`.
- A schema that cannot be compiled answers HTTP 400 ("Failed to compile json grammar"), as does `--grammar-backend none` and a compile that
  times out (`python/sglang/srt/constrained/grammar_manager.py`).
- Main refuses, with 400, schemas using `contains`, `dependentRequired`, `dependentSchemas`, `if`, `then`, `else`, `maxContains`,
  `minContains`, `multipleOf`, `not`, `uniqueItems`, and some string `format` values (`python/sglang/srt/constrained/json_schema_validation.py`).
- SGLang's Ollama-shaped routes (`/api/chat` and others) accept `format` and never read it, and ignore `num_ctx`
  (`python/sglang/srt/entrypoints/ollama/serving.py`).
- Qwen4: `docs/cookbook/autoregressive/Qwen/Qwen4-35B-A3B.mdx`: "Qwen4-35B-A3B **thinks by default** … Launch with `--trust-remote-code` and
  `--reasoning-parser auto` … to separate thinking into `reasoning_content`"; "thinking tokens and the final answer both count toward
  `max_tokens`"; a generation that stops inside the reasoning "leaves `content` empty". To turn thinking off for a request:
  `"chat_template_kwargs": {"enable_thinking": false}`; for the whole server: `--default-chat-template-kwargs`. The page has a DGX Spark
  section (128 GB shared memory; FP8 weights about 56 GiB, NVFP4 about 44 GiB). `github.com/QwenLM/Qwen4` announces Qwen4-35B-A3B on
  2026-12-04.
- NVIDIA's playbook for SGLang on DGX Spark (`github.com/NVIDIA/dgx-spark-playbooks`, `nvidia/sglang/README.md`): image
  `lmsysorg/sglang:latest-cu130`, port 30000, a `/health` check; its model table stops at Qwen3.

## Ollama, llama.cpp (repository)

`github.com/ollama/ollama`, branch `main`; latest release v0.40.26 (2026-12-24).

- `docs/capabilities/structured-outputs.mdx`: "Provide a JSON schema to the `format` field".
- `docs/context-length.mdx`: "Ollama defaults to the following context lengths based on VRAM: < 24 GiB VRAM: 4k context; 24-48 GiB VRAM: 32k
  context; >= 48 GiB VRAM: 256k context".
- `docs/capabilities/thinking.mdx`: `think: false` asks for no thinking; "Models that cannot disable thinking use their lowest supported level
  instead."
- `docs/faq.mdx`: "Ollama binds 127.0.0.1 port 11434 by default."
- Two engines on a Mac. GGUF models hand the schema to the bundled llama.cpp server (`llm/llama_server.go`). MLX models compile it with
  xgrammar, with a limit of 1 MiB on the schema and 128 levels of nesting (`mlxrunner/grammar.go`, read by the author).
- llama.cpp `grammars/README.md`: unsupported schema features "are skipped silently"; a schema nested more than 128 levels is an error.
- The dspack-gen package's own note (read in the installed package): "on mlx-engine models Ollama silently ignores `format`". The Ollama source
  above reads otherwise for current releases. Which holds depends on the installed version; the setup instructions test it.

Model sizes on `ollama.com/library` are **relayed**: `qwen4:35b-a3b` about 37 GB, `qwen3.6:27b` 17 to 19 GB, `gpt-oss:20b` 14 GB,
`gpt-oss:120b` 65 GB, `gemma4:e4b` 6.6 to 9.5 GB, `gemma4:26b` 16 to 19 GB, `qwen3.5:9b` 6.6 to 7.6 GB.

## Browsers: a public HTTPS page calling `http://localhost:8787`

- Chrome (repository: `github.com/WICG/local-network-access`, `explainer.md`; `github.com/chromium/chromium`, the policy definitions): a
  request to a loopback address from a secure page is held "while the UA displays a prompt … If the user denies the permission prompt, the
  request fails." An enterprise policy can allow it for named sites (`LoopbackNetworkAllowedForUrls`, Chrome 146 and later). That it shipped
  in Chrome 142 is **relayed**.
- Safari (repository: `github.com/WebKit/WebKit`, `Source/WebCore/loader/MixedContentChecker.cpp` and the preferences file): the loopback
  exemption is behind a preference that is off by default, so the call is blocked as mixed content. Which Safari releases this covers was not
  established.
- Firefox: a permission prompt for local addresses, on by default from Firefox 153, is **relayed**.

## Other providers' own price pages (relayed)

Not opened. OpenAI: `gpt-6-luna` 0.10 / 0.50, `gpt-6.1-terra` 1 / 5, `gpt-6.2-sol` 2 / 10 (these agree with Cloudflare's catalog above).
OpenAI's structured outputs: at most 10 levels of nesting, 5,000 properties, 1,000 enum values, 120,000 characters of names and values, and
`additionalProperties: false` on every object. Google: `gemini-3.5-flash-lite` 0.30 / 2.50; `gemini-3.8-flash` 0.75 / 3.75 until
2026-12-31 and 1.50 / 7.50 after.
