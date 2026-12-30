# A7: model access for Pilot A, local and hosted

**An assessment, at the product owner's decision checkpoint. 28 December 2026.** Documentation only. No application code, Cloudflare setting,
deployment or model provider was changed; hosted AI was not switched on; **no model was called, hosted or local, and nothing was spent.**
Every decision this assessment leads to is listed in section 12 for the owner's explicit authorization.

How to read the labels:

| Label | Meaning |
|---|---|
| `[run]` | Run here today, with the output kept in [evidence/outputs/](evidence/outputs/) |
| `[read]` | Read today in the code or configuration at the baseline |
| `[api]` | Read today from the Cloudflare account by `GET`, nothing written ([evidence/records/cloudflare-read-only.md](evidence/records/cloudflare-read-only.md)) |
| `[records]` | From this repository's earlier records, not re-established today |
| `[fetched]`, `[repository]`, `[relayed]` | An outside source: the page opened today; the vendor's own source repository read today; or a search's summary of a page that could not be opened. Which lines the author re-checked: [evidence/records/sources.md](evidence/records/sources.md) |
| `[owner]` | The owner's statement in the brief; it could not be checked from here |
| `[assumed]` | An assumption, named so it can be replaced by a measurement |

## 1. The decision checkpoint

### 1.1 Three dispositions

| Path | Disposition | Why |
|---|---|---|
| **DGX Spark, Qwen4 through SGLang** | **Compatible as read. Not verified in operation.** No new provider adapter is needed | SGLang speaks the protocol Composer's existing `openai` provider kind speaks `[read]` `[repository]`. Both generation schemas compile in the grammar engine SGLang uses, in under three seconds `[run]`. Whether the Spark's present configuration is enough turns on four facts only the Spark can show (section 4.1). No machine was attached to this session, so nothing was run on it |
| **Mac, Ollama** | **An existing, supported path. Ready for the owner's own use once re-verified on the Mac.** Not a path for participants | The integration exists and is tested `[read]`. The only quality evidence is from July, on Astryx, with an older toolchain `[records]`. The right model depends on the Mac's memory, which is not known here |
| **Restricted hosted generation** | **Not ready to activate. Feasible, with a small, bounded increment** | Today hosted generation is one switch for everyone who can reach the host `[read]`. There is no identity check in the Worker, no end date, no budget for a participant or a session, and the gateway and its limits are shared with another product `[read]` `[api]`. Section 11 lists what is indispensable: about nine and a half working days of implementation `[assumed]`, then independent review |

### 1.2 The recommended arrangement, in five lines

1. **The public Composer stays exactly as it is**: the default build, hosted AI off, checked after every deploy. Visitors explore examples,
   journey starters and replays with no model, and the page says so before they type `[read]`.
2. **Invited participants use a separate, restricted Pilot A deployment**: the experimental build on its own hostname and Worker, the whole
   hostname behind Cloudflare Access. **This reverses the single-host decision of 17 October 2026 and needs the owner's decision** (D-1).
3. **The Worker enforces access itself, at `/api/propose`**: a verified Access identity, a switch that is only on until a stated time, and a
   spending ledger. Any one missing means a refusal before any provider call. Access at the edge is the first line, not the only one.
4. **The pilot gets its own AI Gateway**, so its rate limit, budget and logs are not shared with the af-site theme generator.
5. **Local inference is the owner's**: Ollama on the Mac and SGLang on the Spark, through the local agent, for development, benchmarks and
   demonstrations given in person. Participants install nothing and do not depend on the owner's hardware.

If the owner keeps the single-host decision, the fallback is section 6.4's: the experimental build on the one host behind Access for the
pilot's duration, with the public site closed for that time.

### 1.3 The smallest viable hosted pilot

| | Recommended |
|---|---|
| Audience | Up to **5 invited designers**, each named by the owner, and the owner as facilitator. Nobody else |
| Form | **Remote moderated sessions** on the participant's own device and browser. One authoring tab; a reload after any return through browser history ([../pilot-a/ONE-TAB.md](../pilot-a/ONE-TAB.md)). **No unsupervised use** |
| Scope | Screens, refinement and journeys with a hosted model; compositions, data, actions and approval on the device; **the existing P1 Agents simulation**. No P4, no authority, no publication, no live execution |
| Access period | **21 days** from the first activation. Hosted generation is switched on **only for a scheduled session**, each time with an end time the Worker enforces (at most 3 hours) |
| Budget, on the present model | **4 USD a session** (one participant, one day); **8 USD a participant** over the pilot; **8 USD a day** for everyone; **30 USD in total**. Expected spend for 10 sessions: about 19 USD `[assumed]` (section 5.5) |
| Enforced by | The Worker's ledger (all four); the pilot gateway's own budget and rate limit; the prepaid credit with automatic top-up off, 42.75 USD today `[api]` |
| Shutdown | At the end time of each session, and for good at day 21 or 30 USD, whichever comes first; at once on any condition in section 11.4 |

### 1.4 The model shortlist

| | Model | Cost for each build that passes the gates, Astryx / shadcn/ui |
|---|---|---|
| Baseline | `anthropic/claude-haiku-4.5`, as configured today | **0.021 USD measured** / about 0.09 USD (0.072 a call measured; the repair rate `[assumed]`) |
| Cost-oriented | `anthropic/claude-haiku-5.5` | 0.004 to 0.005 / 0.013 to 0.015 USD `[assumed]`; up to 0.075 if a request passes its 100,000-token price step |
| Quality-oriented | `anthropic/claude-sonnet-5.6` | 0.07 to 0.10 / 0.26 to 0.30 USD `[assumed]` |

Only the baseline's figures are measurements. Whether either alternative produces *valid, useful* screens at these costs is exactly what the
benchmark in [EVALUATION-PLAN.md](EVALUATION-PLAN.md) would establish, for about 15 USD (ceiling 19 USD). It is not authorized, and not run.

## 2. The checkpoint, and what was checked

| | |
|---|---|
| Main | `92c73fa24ad71c8b0edda37e137b8698c1d3bcd3`, tree `1eb2e78e` `[run]`. Main CI 52290969524, attempt 1, passed `[records]` |
| Closure | `15ce32acc1d984808c3a3fc97ec3e55f693dc48d` (`claude/dazzling-babbage-43gylp`). This assessment's branch starts from it, so it sits on the closed record |
| Production | Deployment `3d098044`, version `4c56ce41`, at 100% `[api]`. Hosted AI off in the active version and in the newest upload; anonymous `GET /api/models` answers `["scripted"]`; `POST /api/propose` answers 503 before any provider call `[run]` |
| Governing records read | [../functional/ROADMAP.md](../functional/ROADMAP.md) (sections 2.1, 2.4, 5, 7.3, 7.70, 7.71, 8); [../functional/A6-DECISIONS.md](../functional/A6-DECISIONS.md) (sections 48 and 49); the readiness closure; [../pilot-a/ONE-TAB.md](../pilot-a/ONE-TAB.md); `docs/deployment.md`; `docs/repositioning/HOSTED-AI-AVAILABILITY.md`; `docs/repositioning/LIVE-PILOT-RUNBOOK.md` and `LIVE-PILOT-REPORT.md`; `docs/incidents/2026-11-26-hosted-ai-inherited.md`; `docs/blocks/PHASE-2-DECISION-RECORD.md` |
| Safety tests | `hosted-ai-safety`, `propose` and `experimental-deploy`: 205 of 205 pass `[run]` |
| Skill packs | gstack, pstack and tstack, read as text: [skills.md](skills.md) |

**What this assessment did:** read the code and records; read the Cloudflare account by `GET`; made a handful of anonymous requests to the
public host; ran five probes on this machine with no model in them; read outside documentation.

**What it did not do:** call any model; install, pull or load a model; touch the Mac, the Spark, SGLang, Ollama or the Spark Orchestrator
(none was reachable, and none was asked for a connection it would have needed to approve); write to Cloudflare; change code; merge, deploy,
open a pull request, or begin A8 or A9.

## 3. What exists today

### 3.1 Two paths to a model, and one path with none

| | Hosted | Local | No model |
|---|---|---|---|
| Route `[read]` | Browser → `POST /api/propose` on the Worker → Workers AI binding → AI Gateway `ds-ai-gateway` → Anthropic | Browser → the local agent at `http://localhost:8787` → Ollama or an OpenAI-compatible server on the owner's machine or network | Browser only: examples, journey starters, replays ("scripted") |
| Who pays | Prepaid Cloudflare credits (Unified Billing). There is no provider key anywhere | Nobody | Nobody |
| Where the schema goes | Into the prompt, as text. The provider is not asked to constrain its output | Into the server's constrained decoding (`format` for Ollama, `response_format` for OpenAI-compatible) | Not applicable |
| Who validates | The browser: gates S1, S2, S3, at most two repairs, then emission to A2UI 0.9.1 and 1.0. **The same for every path** | The same | The same |
| Plans and journey outlines | **A model infers them** (`plan`, `flow-plan` calls) | **Deterministic**: a keyword classifier and a fixed outline. The local model only generates each screen `[read]` | Deterministic |

The last row matters for any comparison: with a local model, a journey's steps are not chosen by the model. Only the hosted path
tests "the model plans the journey".

The A2UI version is not part of what a model is asked for. A model proposes one surface; the browser emits it to both A2UI versions and
checks each `[read]`. "Both A2UI versions" therefore applies to what Composer does with an answer, the same on every path.

### 3.2 The hosted path, as built `[read]`

| | |
|---|---|
| Model | `anthropic/claude-haiku-4.5`, **fixed in the Worker's code**, as is the gateway's name. The page's label for it is fixed too |
| Limits in code | 8,192 output tokens a call; 512 KB a request; at most 2 provider calls a request; 45 s a call |
| The switch | `HOSTED_AI`, on only for the exact value `on`. Both deploy configurations declare `off`. Checked first, before the request is read |
| Who may call | **Anyone who can reach the host, when the switch is on.** The Worker has no notion of a person |
| Rate limiting in the Worker | A binding keyed by client address, 10 in 60 s. Recorded on 9 August as not enforcing on this account `[records]` |
| Privacy | Every call sets `collectLog: false`; the Worker writes a log line only when `BETA_OPERATOR_LOG` is on, and then only counts and codes, never text |
| Routes | `GET /api/models` and `POST /api/propose`. Nothing else. No database, no authority, no publication |

### 3.3 What one request weighs

| | Astryx | shadcn/ui |
|---|---|---|
| Generation schema `[run]` | 32 KB; 145 object types, 575 properties | 195 KB; 859 object types, 3,614 properties |
| System text `[run]` | 6 to 8 KB | 25 to 43 KB |
| Input tokens for a generation call, hosted, as billed `[api]` | median 11,512 | median about 66,000; largest 87,647 |
| Output tokens `[api]` | median 462; largest 2,529 | median 660 to 1,070; largest 5,246 |

Two things follow. A shadcn/ui call costs about five times an Astryx call on any hosted model, because the schema is paid for as input on
every call. And the schema is too large for the providers' own constrained decoding: it has 445 (Astryx) and 2,860 (shadcn/ui) optional
properties against Anthropic's limit of 24, and OpenAI's strict mode requires every property `[run]` `[fetched]` `[relayed]`. **Sending the schema
as text and judging the answer at the gates is not a shortcut; it is the design that works on every provider.** The Worker's comment that the
schema is "recursive" and "about 230 KB" is out of date: it is not recursive, and it is 32 or 195 KB `[run]`. The conclusion it draws holds.

## 4. Track D: local models

### 4.1 NVIDIA DGX Spark, Qwen4 through SGLang

**Disposition: compatible as read; not verified in operation; no new adapter needed.**

**Verified**

- Composer's `openai` provider kind posts to `{base}/chat/completions` with `response_format: json_schema` and lists models from
  `{base}/models` `[read]`. SGLang serves both routes and accepts that `response_format` `[repository]`.
- **SGLang and Ollama are not interchangeable here.** SGLang also offers Ollama-shaped routes, but they ignore `format` (the schema) and
  `num_ctx` `[repository]`. Pointing Composer's Ollama provider at SGLang would run unconstrained. The Spark must be configured in Composer as
  **OpenAI-compatible**, with the base address ending in `/v1`.
- SGLang's default grammar engine is xgrammar, version 0.2.9 `[repository]`. In that version both generation schemas convert and compile:
  Astryx in 0.2 s, shadcn/ui in 2.5 s, under 1 GB of memory `[run]`. Neither schema uses a keyword SGLang refuses `[run]` `[repository]`.
  The test used a stand-in vocabulary of 199,998 tokens, not Qwen's own.

**Unknown, and only the Spark can show it**

| # | Fact | Why it decides |
|---|---|---|
| 1 | Where SGLang listens, and whether the machine running the local agent can reach it | SGLang's default is `127.0.0.1:30000` `[repository]`. If the agent runs on the Mac, either the agent runs on the Spark instead, or an SSH tunnel carries the port. Neither changes SGLang or exposes anything |
| 2 | The served model's name, and whether an API key is set | Both go into Composer's Settings; the key is held by the agent, in memory `[read]` |
| 3 | **How thinking is handled.** Qwen4 thinks by default `[repository]` | Composer's adapter cannot turn thinking off for a request, and reads only `message.content` `[read]`. If the server has no reasoning parser, the thinking text arrives where JSON is expected. If it has one, thinking is separated but still spends time and tokens, and an answer cut off inside it comes back empty |
| 4 | Speed, on real requests | The adapter gives each attempt 120 s and sets no output limit `[read]`. A slow answer is a failure, not a wait |

"Qwen4" and the Spark Orchestrator's configuration are `[owner]`. Nothing here read them.

**Known weaknesses of the adapter, each harmless or decisive depending on rows 3 and 4 `[read]`**

- If SGLang refuses the schema with HTTP 400 (it does for a schema it cannot compile, or when its grammar engine is off `[repository]`), the
  adapter retries **without the schema**. The model then has never seen it: it is not in the prompt on this path. The gates will refuse the
  result, and the run looks like a poor model when it is a configuration fault.
- It sends `temperature: 0`. Qwen's own guidance is higher `[repository]`. Acceptable for a first check; worth one comparison.

**Required setup:** none on the Spark. On the machine with the browser: the local agent, and Settings → Local AI → OpenAI-compatible.
Steps and the read-only checks: [LOCAL-SETUP.md](LOCAL-SETUP.md), part B.

**Indispensable implementation work: none known.** Two bounded changes become necessary only if the checks show it:

| If | Then | Effort `[assumed]` |
|---|---|---|
| Thinking cannot be handled by the server's present configuration (row 3), and that configuration is to be preserved | The adapter gains optional per-provider request fields (to send `chat_template_kwargs`), an output limit and a longer time limit, each off by default | 1 day, with tests |
| The Spark is to be benchmarked through the repository's harness | The harness gains an OpenAI-compatible provider beside its Ollama one | 1 day, with tests |

Both are application code and need authorization (D-7).

**Acceptance criteria**

1. `Test connection` lists the served model.
2. One synthetic Astryx build passes the gates with the schema enforced by the server (the SGLang log shows no 400, and the agent's run shows one attempt at the provider, not three).
3. The set in [EVALUATION-PLAN.md](EVALUATION-PLAN.md), section 3, run five times: no attempt reaches 120 s; at least 80% of builds pass the gates on Astryx; the shadcn/ui result is recorded whatever it is.
4. SGLang's and the Orchestrator's configuration are byte-for-byte what they were before.

### 4.2 Mac, Ollama

**Disposition: an existing, supported path; ready for the owner's own use once re-verified on the Mac.**

**Verified**

- The integration `[read]`: the agent posts to Ollama's `/api/chat` with the generation schema as `format`, thinking off, temperature 0.2, a
  16,384-token context and at most 4,096 output tokens. There is no fallback to unconstrained output: an answer that is not JSON fails the run.
- Quality, in July `[records]`: 216 runs on Astryx with three models through Ollama. **192 passed (89%)**; 141 on the first attempt (65%);
  51 of 67 repairs succeeded. By model, of 72: `gpt-oss` 69, `gemma4:e4b` 64, `qwen3.6:35b` 59 with 8 transport failures. That toolchain
  is several releases old, and it covered neither shadcn/ui nor journeys.

**Unknown**

- The Mac's chip and memory, the installed Ollama version and the models already on it.
- Whether the installed model runs on Ollama's GGUF engine or its MLX engine. They enforce a schema through different code `[repository]`,
  and an earlier note in the generation package says MLX models once ignored `format` altogether `[read]`. The setup instructions test this
  first, with a toy schema, before any Composer request.
- **shadcn/ui.** Its system text alone is 25 to 43 KB, roughly 7,000 to 12,000 tokens `[assumed]` (3.5 bytes a token), beside 4,096 for the
  answer, in a 16,384-token context. The largest intents may not fit. Nothing has measured it. The context size is set in the agent's code, not in Ollama.

**Model, by memory.** Sizes are `[relayed]`; the fit is `[assumed]`. Start with what is already installed (`ollama list`); pulling a model
is an installation and needs the owner's own decision.

| Mac memory | Reasonable choice | Note |
|---|---|---|
| 16 GB | `gemma4:e4b` (7 to 10 GB) | 64 of 72 on Astryx in July. Expect shadcn/ui to be poor |
| 32 to 48 GB | `gpt-oss:20b` (14 GB) or `qwen3.6:27b` (17 to 19 GB) | `gpt-oss` was July's best, 69 of 72; which size that tag was is not recorded |
| 64 GB or more | `qwen3.6:35b` (23 GB) or `qwen4:35b-a3b` (37 GB) | July's `qwen3.6:35b`: 59 of 64 when it answered, and slow enough to lose 8 runs to timeouts |

**Required setup:** [LOCAL-SETUP.md](LOCAL-SETUP.md), part A. Nothing is reconfigured: Ollama keeps listening on `127.0.0.1:11434`.

**Indispensable implementation work: none** for Astryx. If shadcn/ui must work locally, the context size becomes a setting (half a day `[assumed]`).

**Acceptance criteria**

1. The toy-schema check returns an object that obeys the schema, with the model the owner will use.
2. The evaluation set, five times, on Astryx: at least 80% of builds pass the gates; median time for a passing build at most 60 s.
3. The shadcn/ui result is recorded, pass or fail, with the reason.
4. With the agent stopped, Composer says that generation is unavailable before anything is typed, and replay still works.

### 4.3 A public page and a local model

The public page is HTTPS; the local agent is `http://localhost:8787`. Browsers now treat that as a request into the local network.

| Browser | From the public HTTPS page | From Composer run locally (`http://localhost:3001`) |
|---|---|---|
| Chrome, Edge | A permission prompt; refused if denied `[repository]` | Works |
| Firefox | A permission prompt `[relayed]` | Works |
| Safari | Blocked as mixed content `[repository]` | Works |

So the local path suits the owner at their own desk, in Chrome or Firefox, or with Composer run locally. **It is not a route for
participants**: it needs a model, the agent and a permission on their machine, and it fails in Safari. This confirms roadmap option (b)'s
"setup is heavy for designers" with a second, harder reason.

One setting to use for any demonstration: start the agent with `AGENT_ALLOWED_ORIGINS` naming the two Composer addresses. Its default
allows any web page the browser has open to call it `[read]`. This is a launch setting, not a code change.

## 5. Track C: the hosted path, its costs and its limits

### 5.1 Provider, gateway, billing `[api]`

| | |
|---|---|
| Provider and model | Anthropic, `anthropic/claude-haiku-4.5`, for all 2,344 calls the gateway has logged. Billed at exactly 1 USD and 5 USD for a million input and output tokens, the provider's list price `[fetched]` |
| Integration | The Workers AI binding with Unified Billing: Cloudflare pays the provider from prepaid credits. A 5% fee is charged when credits are bought, none on use `[repository]` |
| Gateway `ds-ai-gateway` | Authenticated; logs of request and response text off; zero-data-retention flag on; caching off; retries off; no policies |
| Credit | **42.75 USD.** Automatic top-up: not configured. Manual top-up: 10 to 50 USD at a time. A payment method is on file |
| Spent so far | 64.25 USD since 28 July. Since 16 October: 0.72 USD, all of it the live pilot of 25 November |
| The model's standing | Anthropic lists Haiku 4.5 as a legacy model, with no retirement date announced and at least 60 days' notice promised `[fetched]` |

### 5.2 What limits spending today: enforced, configured, or only written down

The records disagree with each other, and with the account. `docs/deployment.md` names the gateway's rate limit as the enforced cap in one
place and "the $10 hard limit" in another; the availability record calls the daily limit "the real cap"; the live pilot's report says the
credit balance and top-up setting were never read. Read today:

| Limit | Value | Status |
|---|---|---|
| The switch | `off` | **Enforced.** Refuses before reading the request `[run]` |
| Output for a call; request size; calls for a request | 8,192 tokens; 512 KB; 2 | **Enforced** in the Worker's code `[read]`, tested `[run]` |
| Gateway rate limit | **5 requests in 60 s, for every caller of the gateway together** | **Enforced, and seen to act**: 22 refusals between 13 and 16 October, no tokens, no cost `[api]` |
| Gateway spend rule | **10 USD in any rolling 24 hours**, for the gateway as a whole | **Configured. Never seen to act.** Since the gateway was last modified (16 October, 09:33 UTC) the most spent in any 24 hours is 0.72 USD. The two days before it: 18.27 and 15.84 USD. Cloudflare has deprecated the feature and says existing rules still apply; it also says a burst can pass the limit before it catches up `[repository]` |
| Prepaid credit, top-up off | 42.75 USD | **A ceiling by construction**, not seen to act. Cloudflare says a balance "may go negative" in rare cases and is then charged to the card `[repository]` |
| Unified Billing's own rate | 200 requests in 60 s for the account | Documented `[repository]` |
| The Worker's per-client limiter | 10 in 60 s for an address | **Not a limit.** Recorded as passing every request on 9 August `[records]`; approximate and per location by Cloudflare's own description `[repository]`. It could not be measured again: it runs only after the switch, which is off |
| Account-level spending limit | 10 USD monthly | **Disabled**, and a removed feature `[api]` `[repository]` |
| A limit for a participant, or for a session | none | **Does not exist** |

**The reconciliation.** There is a 10 USD daily limit, and it is real configuration: a rule on the shared gateway. Calling it a "hard limit"
goes beyond the evidence. Its refusal has never been observed, it is on a deprecated feature, and it is not the pilot's alone. The per-client
limiter should stop being counted as protection at all. What has been seen to stop spending is the switch and the gateway's rate limit. In
the worst case the rate limit alone allows about 0.95 USD a minute on the present model, so 10 USD in about ten minutes `[run]`
([evidence/outputs/cost-model.txt](evidence/outputs/cost-model.txt)).

### 5.3 The shared gateway

`ds-ai-gateway` serves Composer and, by the deployment record, the af-site theme generator `[records]`. A third request pattern in its log,
too small to be Composer's, fits that `[api]`. Sharing means:

- **One rate limit for both.** At 5 requests a minute, a five-step journey (about 12 calls) takes over two minutes at best, and two
  participants halve each other's speed. The live pilot paced itself to one request every 31 s to stay under it `[records]`.
- **One budget for both.** A pilot that reached 10 USD in a day would stop the theme generator too, and the reverse.
- **One set of rules.** Cloudflare's replacement for spend limits, Policies, refuses every request that matches no policy once the first
  policy is published `[repository]`. Publishing one for the pilot on this gateway would cut off the theme generator.
- **One log.** The pilot's usage cannot be told from the other product's by gateway alone.

A gateway for the pilot alone removes all four. It does not separate the money: credits and the account's 200-a-minute rate stay shared.
The Worker names its gateway in code, so using another one is a code change (H-3).

### 5.4 Budgets

Recommended, on the present model. A "session" is one participant on one day, so one allowance serves both.

| Budget | Value | How it is derived | Enforced by | Without the ledger |
|---|---|---|---|---|
| A call | about 0.19 USD at most | 512 KB in, 8,192 tokens out, list price `[run]` | The Worker, today | The same |
| A session (a participant, a day) | **4 USD** | A session of 35 passing builds costs 0.74 USD on Astryx and 3.15 on shadcn/ui `[assumed]`; 4 leaves a quarter spare | The Worker's ledger (H-4) | Advisory: the facilitator watches the gateway's totals |
| A participant, whole pilot | **8 USD** | Two sessions | The ledger | Advisory |
| A day, everyone | **8 USD** | Two sessions in a day; the figure the deployment record already uses as its pause point | The ledger; the pilot gateway's daily budget behind it | The gateway's budget only: approximate, and it lets requests through if it cannot be evaluated `[repository]` |
| The pilot | **30 USD** | Ten sessions expected at 19 USD `[assumed]`, with half again spare. The participants' allowances add up to more on purpose: the total binds first | The ledger; the credit balance behind it | The credit balance only |
| An end time | 3 hours a session; day 21 | | The Worker (H-2) | The owner's memory. This is how 26 November happened |

The ledger reserves the most a call can cost before it is made, and refuses when the reservation does not fit; after the call it keeps the
cost the provider reported. That is the pattern the repository's evaluation harness already uses `[read]`, moved into the Worker. A
Durable Object holds it: strongly consistent, available on the free plan, and outside the Worker's versions, so a deploy or a rollback
cannot reset it `[repository]`. One consequence decides where it can live: **once a Worker gains a Durable Object, Cloudflare refuses a
rollback to any version from before it** `[repository]`. On a new pilot Worker that costs nothing. On the existing Worker it would put
every earlier version, the recorded rollback anchor included, out of reach.

**The credit balance is the last line, and it is shared.** Before the pilot: a balance of at least the pilot's total plus 5 USD, and
automatic top-up still off. If the benchmark runs first, a single manual top-up of 10 to 20 USD may be needed (D-9).

### 5.5 What a small cohort would cost

Measured, on the present model `[api]`: the live pilot's 34 builds, all of which passed the gates, cost 0.7149 USD: **0.021 USD a build**,
counting planning, the 7 repairs and every call. That was Astryx. For shadcn/ui only the cost of a call is measured (0.072 to 0.074 USD
mean over 458 calls); how many calls a passing build needs there is `[assumed]` equal to Astryx's.

| For 5 designers, 2 sessions each, half the sessions on each design system | Present model | Haiku 5.5 | Sonnet 5.6 |
|---|---|---|---|
| A session on Astryx / on shadcn/ui | 0.74 / 3.15 USD | 0.17 / 0.52 | 3.49 / 10.49 |
| **All ten sessions** | **19.43 USD** | **3.49** | **69.86** |

Every figure rests on 35 passing builds a session (20 single builds and 3 five-step journeys) `[assumed]`; the alternatives' columns also on
section 9's token and thinking assumptions, at their upper end. A session of half that size costs half. The script and its assumptions:
[evidence/probes/cost-model.py](evidence/probes/cost-model.py).

## 6. Deployment and access: three arrangements

Pilot A's own features (compositions, data, actions, approval, the Agents simulation) are only in the experimental build. Production serves
the default build, and one Worker serves one build `[read]`. So the question "where can a participant sign in?" cannot be separated from
"which build do they get?". The roadmap leaves that to the owner, as activation.

### 6.1 The three

| | **S. Single host, invite only** | **P. API-level restriction on the public host** | **D. A separate restricted deployment** |
|---|---|---|---|
| What it is | The experimental build replaces the public Composer on `composer.aesthetic-function.com`, with the whole hostname behind Access. The arrangement decided on 17 October | The public pages stay open. Access covers `/api/propose` only, and the Worker checks the caller | A second Worker on a second hostname serves the experimental build, wholly behind Access. The public Worker is untouched |
| The public Composer | **Closed** for the pilot's duration. Anonymous checks of production meet a sign-in page `[records]` | Open | Open, **unchanged** |
| What a participant gets | Pilot A, complete | **The default build only**: hosted screens and journeys, none of Pilot A's own features. Serving the experimental build publicly instead would be a public activation | Pilot A, complete |
| Hosted AI in public production | On, behind Access | **On**, with only the API check between an anonymous visitor and paid generation | **Off, always** |
| Existing gates | The experimental workflow already demands Access on the host `[read]` | The main-branch job that proves hosted AI is off would have to assert something weaker | **All unchanged** for the public Worker; the experimental deploy guard is pointed at the new Worker, by decision |
| Signing in | Open the site, enter a one-time code | A public page must send the visitor to a protected address and back before its requests carry a session. Plausible; **not tested** | Open the pilot site, enter a one-time code |
| New infrastructure | None | One Access application | One Worker, one hostname, one Access application, one gateway |
| Owner's earlier decision | Follows it | Follows it | **Reverses it** |
| Implementation `[assumed]` | H-1 to H-5. **The ledger would end rollbacks to every earlier version of the production Worker** (section 5.4) | H-1 to H-5 with the same cost, a sign-in flow, a changed production check | H-1 to H-6. The ledger is on a new Worker with no earlier versions to lose |
| If the access check has a fault | Paid generation behind Access only | **Paid generation on the public site** | Paid generation on a host nobody was told about, behind Access |

### 6.2 Against the requirements

| Requirement | S | P | D |
|---|---|---|---|
| Public visitors explore without a model | **No** | Yes | **Yes** |
| Hosted AI stays off in public production | **No** | **No** | **Yes** |
| Invited designers get Pilot A on their own devices, with a hosted model | Yes | **No** | **Yes** |
| Anonymous visitors cannot reach paid generation | Yes | Yes, by one layer | **Yes, by two** |
| Grant, revoke, time-limit | Yes | Yes | Yes |
| Ordinary deploys, previews and rollbacks cannot enable paid generation | Yes, with H-2 | Yes, with H-2 | Yes, with H-2; and the public Worker cannot at all |
| Does not disturb the public Composer | **No** | Somewhat | **Yes** |
| No new Worker or hostname | Yes | Yes | **No** |

### 6.3 Access, in the terms the brief asks for

| | Today `[api]` | Recommended for the pilot host |
|---|---|---|
| Authentication | An Access application covers the whole public hostname, with one-time PIN as the only sign-in method. **A second policy, "Public Demo Access", bypasses it for everyone**, which is why the site is public | A separate Access application for the pilot hostname: one-time PIN to the participant's email. The cookie marked HTTP-only (it is not on today's application) |
| Allowlisting | One Allow policy, one address | One Allow policy naming each participant's address. No domain rule, no "everyone", **and never the reusable bypass policy**. Access is the list of record: it lives outside the Worker's versions, so no deploy or rollback can restore a removed person |
| The Worker's own check | None | Every request to `/api/propose` must carry Access's signed token; the Worker checks its signature against Access's published keys, its audience, its issuer and its expiry `[repository]`. **No token, no generation.** A bypass policy issues no token, so the mistake that makes today's host public would leave paid generation closed |
| Removal | Not applicable | Remove the address from the policy **and** revoke the person's session. An address is checked at sign-in only, not at each request `[repository]`, so removal alone leaves a live session until it expires |
| Session expiry | 24 hours | **4 hours**: one session with room to spare. A participant signs in again each time |
| Time limits | None; an Access policy has no end date `[repository]` | For everyone: the Worker's end time (H-2). For one person: removal on the day, by the owner. A per-person end date in the Worker is possible later and not needed for five people |
| Endpoint protection | `GET /api/models` and `POST /api/propose` are public; the switch is the only guard | Both behind Access; `/api/models` lists hosted generation only to a verified caller while the window is open |
| Preview routes | `workers.dev` off, preview URLs off, the route's previews off `[read]` `[api]`. Each branch push uploads a version that is not deployed and has no address | The same three settings on the pilot Worker. **Do not connect Workers Builds to it**: it deploys only by the dispatched workflow, so there are no branch uploads to reason about |
| Seats | 1 of the free plan's 50 `[api]` `[repository]` | 6 |

Three things in this table are documented and untested here: that a revoked session is refused at the next request; that a bypass policy
sends no token (consistent with today's public host, which reports no token `[run]`); and what a browser's background request receives when
its session has expired (Cloudflare documents a redirect to the sign-in page `[repository]`). The runbook tests each at no cost before any
activation.

The live pilot of 25 November already put a path-scoped Access application in front of `/api` and saw every variant of the address refused
by Access, with the pages still public `[records]`. That is evidence for P's edge behaviour, with a service token, not with people.

### 6.4 Recommendation

**D, with the enforcement of P.** The checks belong at the one place every paid request passes, `/api/propose`, and they are written once,
in the Worker both hosts share. They are switched on first where a fault costs least: on a separate host that the public never visits.
The public Composer keeps its strongest property, that hosted AI is simply off, and every check that proves it stays as it is.

D asks for one decision the owner has taken the other way before. The decision record of 17 October chose one host because a second one
meant a second thing to secure and keep in step. What has changed since: the incident of 26 November showed what a shared switch on a
public host costs; the owner now wants the public site to stay open during the pilot; and the experimental build cannot be served beside
the default one from a single Worker.

**If the owner keeps one host: S**, as decided then, with H-1 to H-5, accepting that the public site closes for the pilot. **P alone is not
recommended now**: it cannot deliver Pilot A, and it turns the public host's switch on. It is the natural arrangement later, if the
experimental workspace becomes the default build and hosted generation is offered to signed-in people on the public site; the Worker's
checks built now are the ones it would need.

Not recommended at all: serving the experimental build under a path of the public Worker. It mixes the two builds' assets on one host and
puts experimental code within reach of the public page's storage.

## 7. Safety and isolation

### 7.1 The incident of 26 November, reconciled

Production served hosted generation to anyone for 1 minute 44 seconds; nothing was requested and nothing spent `[records]`. Three causes,
and where each stands:

| Cause | Correction | Standing today |
|---|---|---|
| A new upload inherited `on` from the newest upload, which was not the deployed one | Both configurations declare `HOSTED_AI: "off"` (P2) | In place `[read]`. The four newest versions all carry `off` `[api]`. One thing was left undemonstrated then: an ordinary deploy *overriding* an inherited `on`. It still is; nothing has carried `on` since |
| The switch failed open (absent meant on) | On only for the exact value `on` (P1) | In place `[read]`, 28 tests `[run]` |
| Cleanup checked the active version only, and removed Access first | A script checks the active version and the newest upload, and the public API (P3); turning on is a deliberate act on one version (P4) | In place; run today, exit 0 `[run]` |

Two limits the incident record names remain, and the recommendation is built around them:

- **A rollback restores the variables of the version it returns to.** Rolling back to a version that carried `on` turns hosted generation
  on. Today that is prevented by a rule in a document. With H-2, `on` is honoured only until a time stored beside it, so an old `on` is
  an expired one.
- **A dashboard edit can turn it on.** That is the deliberate path. On the public Worker it stays possible, and nothing watches for it
  between deploys. D makes it pointless there: nobody should ever need it.

The incident's deeper lesson is that **one variable was the only thing between the public and paid generation**. Every arrangement in
section 6 that keeps that true on a public host repeats the exposure. The recommendation makes three independent things necessary: an
identity, an open window and remaining budget.

### 7.2 The eight assurances

| The brief asks that | Today | Under the recommendation | How it is shown |
|---|---|---|---|
| Hosted AI remains off in public production | Off; checked after every deploy and watched on `main` | **Unchanged, and never turned on again.** The pilot is another Worker | The existing script and CI job, untouched |
| Anonymous users cannot reach paid generation | True only while the switch is off | Access at the edge; the Worker's own token check; a host with no `workers.dev`, preview or version address | Tests with no token, a wrong audience, a wrong issuer, an expired token, a bad signature. An anonymous request from outside before each activation |
| Participant access can be revoked | No participants | Remove from the Access policy and revoke the session; 4-hour sessions; everything ends at the window's end | Rehearsed with a second address of the owner's, at no cost |
| An explicit spending limit and a kill switch exist | A configured 10 USD rule never seen to act; the switch | The ledger's four budgets; the pilot gateway's budget; the credit balance; the switch with an end time. **Three independent stops**: the switch, Access, the gateway | Ledger tests, including concurrent requests at the limit; a zero-budget rehearsal: every request refused, none sent |
| Ordinary deploys, preview uploads and rollbacks cannot enable paid generation | Deploys: yes. Previews: yes. Rollbacks: by a written rule only | Deploys declare `off`. Previews are off and Workers Builds is not connected to the pilot Worker. A rolled-back `on` has expired. The check reads both Workers, active version and newest upload | The check extended to both Workers; a rollback rehearsed onto an expired window, at no cost |
| Hosted inference does not activate authority, publication or live agent execution | The Worker has two routes and no binding to anything else `[read]` `[api]`. No authority is deployed `[records]` | **Nothing added.** The answer to a request is a proposal the browser validates. The Agents simulation runs on the device. No governance rule changes | The Worker's bindings read after each deploy: AI, assets, the ledger, and nothing else |
| Credentials remain server-side | There is no provider key: the binding is the credential. The gateway is authenticated. A local provider's key stays in the agent's memory `[read]` | The same. Access's token travels in an HTTP-only cookie; the Worker's settings for checking it are not secrets | The built artifact scanned for anything that looks like a credential or a token |
| Participant information and proprietary design material are protected | Request and response text is not logged by the gateway or the Worker. Billing data (time, model, token counts, cost) always is `[repository]` | The same, on the pilot's own gateway. Only models Cloudflare marks eligible for zero retention. The ledger keys a participant by a hash, never an address. Addresses live only in Access, which keeps its log 24 hours on this plan `[repository]` | Section 7.3 |

### 7.3 What leaves a participant's device

A hosted request carries the goal the participant typed, the conversation of that build, and context derived from their project's
design-system contract `[read]`. It goes to Cloudflare and on to the model's provider. Their projects, drafts and approvals stay in their
browser `[records]`.

- Pilot A uses the two packaged design systems. If a participant imports their own, its component vocabulary is in every request.
- The onboarding must say, in plain words: what you type and your design system's vocabulary are sent to a model provider through
  Cloudflare; do not enter confidential company, client or personal information; the text is not kept in our logs.
- This assessment, and any benchmark that follows it, uses the repository's synthetic prompts only.
- `anthropic/claude-opus-5.6` is marked not eligible for zero retention in Cloudflare's catalog `[repository]`. It is left off the shortlist for that reason.

### 7.4 The runbook

[RUNBOOK.md](RUNBOOK.md): one-time setup, the checks that cost nothing, activation for one session, what to watch, shutdown, removing a
participant, the emergency stop and the end of the pilot. **Prepared, not executed.** Most of it cannot be executed until the
implementation in section 11 exists.

## 8. Public access, restricted AI: the product model

| Who | Where | What they can do | What they are told |
|---|---|---|---|
| Anyone | The public Composer | Explore examples, journey starters and replays; see how the checks work; use their own local model if they have one | Before typing: "AI generation is not available here right now. Builds replay surfaces your project already has…" `[read]`. This exists and is true |
| An invited participant | The pilot host, signed in, in a session | Everything in Pilot A, with a hosted model | Which model answers; that access is for this pilot and until when; the one-tab rule; what is sent to the provider |
| The same, outside a session or over budget | The pilot host | Everything except generation; replays still work | **Why**, in words: no session is open; your pilot access has ended; today's allowance is used; the service is busy. Never a bare error |
| The owner | Either, with the local agent | Development, benchmarks, demonstrations | The model's own name, as the receipt already records for each call `[read]` |

**Public demonstration is not self-service authoring.** A visitor can build and keep projects on the public site today; that is the default
build and unchanged. What must not follow from "public" is hosted generation, the experimental workspace, or a claim that work is protected.
The stale-write limitation stands: one authoring tab for each project, a reload after returning through browser history, and coherent
stale-write protection before any unsupervised use. Hosting a model changes none of that. The pilot stays moderated for that reason, not
for cost.

**Honest wording needs four new refusals** (H-5). Today the Worker has one answer for "off" and the page one sentence. A participant who is
signed in but outside a session, past their date or over budget must be told which, and the page must offer hosted generation only when
`/api/models` says this caller may use it now. Each refusal is made before any provider call and says so (`calls: []`), as today's do.

## 9. Hosted model selection

### 9.1 Candidates

Prices in USD for a million tokens, input / output.

| | Model | Price | Availability through the existing binding | Standing |
|---|---|---|---|---|
| **Baseline** | `anthropic/claude-haiku-4.5` | 1 / 5 `[fetched]` `[api]` | In use | Measured here. A legacy model |
| **Cost-oriented** | `anthropic/claude-haiku-5.5` | 0.10 / 0.50 up to 100,000 prompt tokens; 0.50 / 2.50 above `[fetched]` `[repository]` | In Cloudflare's catalog with Unified Billing, zero-retention eligible `[repository]` | Not tried |
| **Quality-oriented** | `anthropic/claude-sonnet-5.6` | 2 / 10 `[fetched]` | In the catalog since 21 December, zero-retention eligible `[repository]` | Not tried |
| Cost, other provider | `openai/gpt-6-luna` | 0.10 / 0.50 `[repository]` | In the catalog; accepts the request shape the Worker's second branch already builds `[repository]` `[read]` | Not tried; that branch has never served a request |
| Quality, other provider | `openai/gpt-6.2-sol` | 2 / 10 `[repository]` | The same | Not tried |
| Noted, not shortlisted | Google's and DeepSeek's small models; Cloudflare's own open models | 0.30 / 2.50 and lower `[repository]` | Present | Cloudflare says its own models cannot guarantee the requested JSON `[repository]`; a 195 KB schema as prompt text is a hard test for a small open model |
| Excluded | `anthropic/claude-opus-5.6` | 4 / 20 `[fetched]` | Present | Not eligible for zero retention `[repository]` |

The other providers' own price pages were not opened; their prices are as Cloudflare's catalog gives them.

### 9.2 Cost for each build that passes, not for each token

| Model | Astryx | shadcn/ui | What the figure rests on |
|---|---|---|---|
| `anthropic/claude-haiku-4.5` | **0.0210** | 0.090 | Astryx: measured, 34 builds. shadcn/ui: the measured call, with Astryx's 1.21 calls a build `[assumed]` |
| `anthropic/claude-haiku-5.5` | 0.0035 to 0.0050 | 0.013 to 0.015; **0.064 to 0.075 above the price step** | 30% more tokens for the same text `[fetched]`; thinking of 1 to 3 times the visible answer, billed as output `[assumed]`; the baseline's repair rate `[assumed]` |
| `anthropic/claude-sonnet-5.6` | 0.070 to 0.100 | 0.256 to 0.300 | The same; thinking cannot be turned off `[fetched]` |
| `openai/gpt-6-luna` | 0.002 to 0.003 | 0.008 to 0.010 | 15% fewer tokens `[assumed]`; reasoning of 0 to 3 times the answer `[assumed]` |
| `openai/gpt-6.2-sol` | 0.036 to 0.065 | 0.153 to 0.196 | The same |

Read this table as the size of the question, not its answer. Three things could move a row by more than its range:

- **The repair rate.** A cheaper model that needs two repairs where the baseline needs none costs three calls, and a build that exhausts
  its repairs costs three calls and yields nothing. Cost for each *passing* build divides by the passes. This is why token price alone misleads.
- **Haiku 5.5's price step.** A typical shadcn/ui call is about 87,000 tokens on its tokenizer, under the step. The largest call in the
  log would be about 114,000, over it, at five times the price `[run]`. Refinements and repairs are the long ones.
- **Thinking.** On Haiku 5.5 and Sonnet 5.6 it is on unless turned down, and billed as output `[fetched]`. Whether the binding passes the
  setting that controls it is shown in a catalog example and not in the declared request `[repository]`; untested.

A saving that needs no new model: **prompt caching on the baseline.** The schema and system text are the same for every call of an intent,
and a cached read costs a tenth of the input price `[fetched]`. A repair or a refinement of the same build would then cost about a quarter
of what it does now on shadcn/ui; the first call of a build costs a quarter more on its input. Journey steps change intent, and with it the
start of the prompt, so they gain nothing unless the prompt is reordered. Whether the binding passes the cache marker is untested; a
proposed future test, not part of the benchmark.

### 9.3 Compatibility with generation, validation and repair

| | Anthropic 5.x models | OpenAI models |
|---|---|---|
| The pipeline (gates, repair, emission) | Unchanged: it runs in the browser and judges whatever comes back `[read]` | Unchanged |
| The schema as prompt text | Works as now. The provider's own structured output is not available to any of them at this schema's size `[run]` `[fetched]` | The same `[run]` `[relayed]` |
| The request the Worker builds | Compatible: it sends only `system`, `messages` and `max_tokens`, and no sampling setting the newer models reject `[read]` | Compatible on paper: `messages` with a system message `[read]` `[repository]` |
| Reading the answer | Compatible: the Worker already takes only `text` blocks, so thinking blocks are skipped `[read]` | Compatible on paper: `choices[0].message.content` `[read]` |

**Required changes**, all in H-3 unless marked:

1. The model's name comes from configuration, checked against a closed list in code. The page's fixed label follows the model that served the call.
2. The output limit leaves room for thinking. 8,192 tokens covers answer and thinking together; a long think would cut the answer off `[fetched]`.
3. A provider's refusal (`stop_reason: "refusal"`) is reported as a refusal, not retried as unusable output at the cost of a second call.
4. The harness's price table and the ledger's worst case take the model's prices, including Haiku 5.5's step.
5. Optional, after a test: the effort setting, and the cache marker.

Changing the model is a change of provider behaviour and needs the owner's authorization (D-6), after the benchmark, not before.

### 9.4 The benchmark

[EVALUATION-PLAN.md](EVALUATION-PLAN.md) defines it: 13 synthetic builds a repetition for each design system (5 screens, 3 refinements, a
five-step journey), five repetitions, with the decision rule written before any run.

| Stage | What | Estimate, upper `[assumed]` | Ceiling to authorize |
|---|---|---|---|
| A | Astryx: baseline, Haiku 5.5, Sonnet 5.6 | 8.16 USD | 10 USD |
| B | shadcn/ui: baseline, Haiku 5.5 | 6.83 USD | 9 USD |
| C, optional | shadcn/ui: Sonnet 5.6, three repetitions | 11.69 USD | 14 USD |
| Optional arm | `openai/gpt-6-luna`, both systems | 0.85 USD | 2 USD |
| Local | The same set on the Mac and the Spark | none | none |

**A and B: 15 USD estimated, 19 USD ceiling.** It cannot run today: it needs the model to be selectable (H-3), a restricted place to run
(H-1, H-2, H-6), and the evidence writer to record why a first attempt failed, which the live pilot's report made a condition of any
further paid evaluation `[records]` (H-7).

## 10. Pilot A's operating model

| | Local | Hosted |
|---|---|---|
| For | The owner: development, benchmarking, demonstrations given in person or by screen share | Invited designers, in remote moderated sessions on their own devices |
| Where | The Mac (Ollama) and the Spark (SGLang), through the local agent | The pilot host, signed in |
| Cost | None | Within section 5.4's budgets |
| Depends on the owner's hardware | Yes, by design | **No** |
| Participants install | Nothing; they do not use it | Nothing |
| Journeys | The outline is deterministic; the model fills each screen | The model plans and fills |
| If the model is unavailable | The page says so; replay works | The page says why; replay works |

The roadmap's four options, with this assessment's reading: **(a) no model** stays the fallback the product already handles, and what the
public sees. **(b) the participant's own model** is ruled out for participants by section 4.3. **(c) hosted, for the pilot's deployment
only**, is the recommendation for participants. **(d) the facilitator's machine** is the recommendation for the owner's demonstrations, and
the pilot's fallback if hosted generation is not authorized: fewer participants, the owner's hardware in every session, and only in
person or by remote control of the owner's screen.

What does not change:

- **One authoring tab for each project; a reload before authoring resumes after a return through browser history.** In every session, on
  every path. The protocol and onboarding text are in [../pilot-a/ONE-TAB.md](../pilot-a/ONE-TAB.md), sections 4 and 5.
- **Coherent stale-write protection before any unsupervised use.** Hosting does not remove it. Nothing here proposes hosted access outside a moderated session.
- **P1, the Agents simulation, is the pilot's scope.** P4 is not authorized; this assessment's model-access decision is one of its two
  stated preconditions, not its authorization.
- No recruitment and no public activation follow from anything here. A8 comes first; A9 needs its own decisions.

## 11. Restricted hosted generation: what it takes

### 11.1 Verified, unknown

**Verified:** the hosted path works end to end and has served 2,315 calls `[api]`; its costs on Astryx are measured; the switch fails closed
and is checked on both the active version and the newest upload `[run]`; request and response text is not logged `[read]` `[api]`; a
path-scoped Access application in front of the API has worked once `[records]`; the credit balance and top-up setting are now known `[api]`.

**Unknown:** whether the gateway's spend rule refuses anything; how Access behaves for people on a second host (section 6.3's three
points); what any model other than the baseline does with Composer's requests; how many repairs shadcn/ui needs; whether the binding
passes the effort and cache settings; real Safari and iOS (A8).

### 11.2 Indispensable implementation work

Estimates are working days of implementation `[assumed]`. Each item would be built test-first and independently reviewed, as every
increment before it.

| # | Item | Why it is indispensable | Days |
|---|---|---|---|
| H-1 | **The Worker verifies Access's token** on `/api/propose` and for the hosted entry of `/api/models`. No valid token: refuse, before any provider call | Without it, one Access policy edit opens paid generation. Today's public host shows that edit exists | 1.5 |
| H-2 | **`on` only until a time.** Hosted generation needs the switch and an unexpired end time; absent, malformed or past means off | The 26 November class of fault: an `on` that outlives its purpose, by forgetting or by rollback | 0.5 |
| H-3 | **Gateway and model from configuration**, each checked against a closed list in code; the points of section 9.3 | The pilot must not share the theme generator's limit and budget; and no model can be compared or chosen while the name is fixed in code | 1 |
| H-4 | **The spending ledger**: a session, a participant, a day, the pilot; reserve, then settle | The only strict limit that is the pilot's own. Without it the first three budgets are advisory | 2.5 |
| H-5 | **Refusals a participant can read**, and `/api/models` answering for the caller | Honest communication of availability; otherwise every refusal reads as "unavailable" | 1 |
| H-6 | **The second deployment**: configuration, a dispatched workflow in a protected environment, the hosted-AI check covering both Workers | Arrangement D only. Under S the existing experimental workflow serves | 1.5 |
| H-7 | **Evidence of first failures; a harness that can choose model, design system and ceiling** | A condition already set for any further paid evaluation `[records]`. Needed for the benchmark, not for the pilot | 1.5 |

**About 9.5 days** for D with the benchmark; 8 without H-7; 6.5 for S without H-7. The owner's own actions in the Cloudflare dashboard
(hostname, Access application, gateway) are listed in the runbook and are not in these figures.

If the owner wants less: H-1, H-2 and H-3 are the floor. Without H-4 the budgets for a session and a participant are watched, not
enforced; with a facilitator present and the switch on only during sessions, that is defensible for five people, and it should be chosen
knowingly (D-4).

Nothing here touches the gates, the repair loop, the contract, the emitter, the authority or the confirmation registry.

### 11.3 Acceptance criteria

1. No token, a token for another audience or issuer, an expired token, a bad signature: each refused with `calls: []`. Proven by tests that fail first.
2. The switch `on` with no end time, a malformed one or a past one: off. A version rolled back after its end time: off, shown on Cloudflare at no cost.
3. A budget reached: refused before the provider call, with its own code. Under concurrent requests the ledger never passes a limit by more than nothing: the reservation is the check.
4. A deploy or a rollback does not reset the ledger.
5. The public Worker: the default build identical to `main`'s apart from per-build values; the existing check and CI job pass unmodified; hosted AI off.
6. The pilot Worker: `workers.dev`, preview URLs and route previews off; its bindings are the AI binding, the assets and the ledger, and nothing else.
7. No request or response text in any log; no address in the ledger.
8. Every refusal a participant can meet has words on the page that say which it is.
9. The runbook's no-cost checks all pass before the first activation.
10. One paid check, the owner's own, when authorized: one Astryx build, and the ledger's figure equals the gateway's for that call.

### 11.4 Shutdown conditions

Stop hosted generation at once, and do not resume without the owner's decision, on:

- a provider call for a caller with no verified identity, or outside the window, or past a budget;
- a call the ledger did not record, or a difference between the ledger and the gateway's totals beyond rounding;
- a model serving a call other than the one configured;
- any route, binding or behaviour that reaches an authority, publishes, or executes;
- request or response text found in any log.

Pause the session, and resume the same day only if the cause is understood, on: two provider errors in a row that are not "busy"; busy
or refused answers reaching 10% over at least 20 requests; the day's spend reaching 80% of its budget. These three are the deployment
record's own stop conditions `[records]`, kept.

End for good at day 21 or at 30 USD.

## 12. Decisions for the owner

Nothing below is done, started or implied by this assessment.

| # | Decision | Recommendation | Kind |
|---|---|---|---|
| D-1 | **Where the pilot is hosted**: a separate restricted deployment (a new Worker and hostname), reversing the single-host decision of 17 October; or the single host behind Access, closing the public site for the pilot | The separate deployment | Infrastructure |
| D-2 | Authorize the implementation increment H-1, H-2, H-3, H-5, and H-6 if D-1 is the separate deployment | Yes, as one increment, test-first, independently reviewed | Implementation |
| D-3 | A dedicated AI Gateway for the pilot | Yes | Infrastructure |
| D-4 | The spending ledger (H-4): enforced budgets for a session and a participant, or advisory ones watched by the facilitator | Enforced | Implementation |
| D-5 | The paid benchmark: stages A and B, ceiling 19 USD; stage C and the optional arm, ceilings 14 and 2 USD; with H-7 first | A and B. C only if Sonnet 5.6 is still a candidate after A | Spending, implementation |
| D-6 | The hosted model for the pilot | Decide after D-5. Until then, the baseline | Provider |
| D-7 | The two conditional local changes of section 4.1 (adapter options for SGLang; a harness provider) | Only if the owner's checks on the Spark show the need | Implementation |
| D-8 | The pilot's budget, audience, period and shutdown conditions (sections 1.3, 5.4, 11.4) | As stated | Spending |
| D-9 | One manual credit top-up of 10 to 20 USD, if the balance at activation is under the pilot's total plus 5 USD. Automatic top-up stays off | Only if needed | Spending |
| D-10 | Activation itself: executing the runbook for a first session | Not before D-1 to D-8, the implementation's acceptance, and A8 | Activation |
| D-11 | Whether section 5.2's reconciliation should correct `docs/deployment.md` ("the $10 hard limit", the per-client limiter) | Yes, in the implementation increment's documentation | Record |

What the owner can do with no decision at all, and at no cost: run [LOCAL-SETUP.md](LOCAL-SETUP.md) on the Mac and the Spark. Its results
close most of section 4's unknowns.

## 13. Not verified, and what that is worth

| Not verified | Why | What it is worth |
|---|---|---|
| Anything on the Mac or the Spark | No machine was attached to this session | Both local dispositions are "as read". The instructions make the checks repeatable; they take about an hour each |
| Any model's behaviour, hosted or local | No inference was authorized for hosted, and no local environment was available | Every cost and quality figure for a model other than the baseline, and for the baseline on shadcn/ui builds, is an estimate |
| That the gateway's 10 USD rule refuses anything | It has never been reached since it was last changed | It must not be relied on as the limit. The ledger exists for this |
| The Worker's per-client limiter, again | It runs only when hosted AI is on | Recorded as not enforcing; treated as no limit |
| Access for people on a second host: revocation at the next request, no token under a bypass policy, an expired session's answer | Nothing was configured | The runbook tests all three at no cost before any activation |
| The Worker's `workers.dev` addresses, from outside | This environment's network policy does not reach them | The API reads say they are off; the deploy configurations say so too |
| Other providers' own price pages; Chrome's and Firefox's release numbers for the local-network prompt; model sizes in Ollama's library | Not reachable from here | Marked `[relayed]`. None decides a recommendation |
| Whether the binding passes the effort and cache settings | It would take a paid call | Affects cost estimates for the newer models, not feasibility |
| xgrammar with Qwen's own tokenizer; llama.cpp's handling of the shadcn/ui schema | The tokenizer could not be downloaded; llama.cpp was not run | The Spark check and the Mac check each settle one |
| Real Safari, iOS and VoiceOver | A8 | Unchanged; the hosted path has no local-network dependence, which removes one Safari risk |

## 14. Integrity and isolation

- The branch holds this folder and nothing else. No file outside `docs/repositioning/d1-publication/a7-model-access-assessment/` changed.
- Cloudflare: `GET` requests only. No setting, policy, token, gateway, Worker, version or deployment was created or changed.
- No account identifier, address, card detail or credential is in any file here. Participant addresses do not exist yet and none is invented.
- The probes send nothing to any model. Their inputs are the repository's own contracts and prompts.
- No test, threshold or check was changed, skipped or retried to obtain a result.
- Pushing this branch makes Workers Builds upload one more version that is not deployed. The hosted-AI check was run again after the push;
  its output is in the final report, since it cannot be inside the commit it follows.

## 15. Stop

A7's assessment ends here, at the product owner's decision checkpoint. Not begun, and each needing its own authorization: any
implementation; any Cloudflare configuration; the benchmark; activation; A8; A9; P4; R9; catalog expansion; CSA-4; connected-execution
readiness.
