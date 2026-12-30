# Local models: setup and verification on the Mac and the DGX Spark

**Instructions for the owner, on the owner's own machines. Nothing here has been run.** No Mac and no Spark was attached to the session that
wrote this, so every expected result below is what the code and the vendors' documentation say, not what was seen
([A7-MODEL-ACCESS-ASSESSMENT.md](A7-MODEL-ACCESS-ASSESSMENT.md), sections 4 and 13).

**The rule for both parts: read first, change nothing.** No step installs or pulls a model, restarts or reconfigures Ollama, SGLang or the
Spark Orchestrator, or opens a port to the network. Where a result would call for such a change, the step says **stop**, and the change is
a separate decision. All prompts are synthetic. Do not paste company, client or personal material into any of them.

Each part takes about an hour. Record results in the table at the end of the part.

## Before either part: Composer and the local agent

On the machine with the browser (the Mac):

```sh
git clone https://github.com/aestheticfunction/dspack-studio && cd dspack-studio   # or an existing checkout at main
corepack enable && pnpm install --frozen-lockfile
pnpm --filter composer dev                                      # Composer at http://localhost:3001
AGENT_ALLOWED_ORIGINS=http://localhost:3001,https://composer.aesthetic-function.com \
  pnpm --filter agent dev                                       # the local agent at http://localhost:8787, second terminal
```

- `AGENT_ALLOWED_ORIGINS` limits which pages may call the agent. Without it, any page open in the browser may.
- Use Chrome, Edge or Firefox. With Composer at `http://localhost:3001` no permission is asked. From the public HTTPS site, Chrome and
  Firefox ask for local-network permission, and Safari blocks the request.
- Check: `curl -s http://localhost:8787/` answers, and Composer's Settings shows the agent as connected.

## Part A. Mac, Ollama

### A1. Record what is there (read only)

```sh
system_profiler SPHardwareDataType | grep -E "Model Name|Chip|Memory"
sw_vers -productVersion
ollama --version
ollama list            # the models already installed, with sizes
ollama ps              # what is loaded now, and whether on GPU
curl -s http://localhost:11434/api/tags | head -c 400
```

Choose the model from `ollama list`, by the table in the assessment's section 4.2. **If nothing suitable is installed, stop**: pulling one
is an installation.

### A2. Does this model obey a schema? (a toy request, no Composer content)

```sh
MODEL=<a tag from ollama list>
curl -s http://localhost:11434/api/chat -d '{
  "model": "'"$MODEL"'", "stream": false, "think": false,
  "format": {"type":"object","additionalProperties":false,"required":["colour","count"],
             "properties":{"colour":{"enum":["red","green"]},"count":{"type":"integer"}}},
  "messages": [{"role":"user","content":"Reply with any colour and a count."}]
}' | python3 -c 'import json,sys; d=json.load(sys.stdin); print(d["message"]["content"]); print("eval tokens/s:", round(d["eval_count"]/d["eval_duration"]*1e9,1))'
```

Expected: one JSON object with exactly `colour` (`red` or `green`) and an integer `count`, and a speed. Run it three times.

- An answer with other keys, prose, or a code fence means the schema is **not** enforced for this model on this Ollama version. **Stop**
  and record the Ollama version and the model's format (`ollama show $MODEL`): this is the MLX question of section 4.2.
- An empty `content` means the model spent its answer thinking in spite of `think: false`. Record it and try another installed model.

### A3. Connect it in Composer

Settings → Local AI & your own provider → **Ollama** → endpoint `http://localhost:11434` → **Test connection** → pick the model.
Expected: the model appears in the list; the provider reads "Local · \<model\>".

### A4. Three builds, a refinement and a journey (Astryx)

Create a project on **Astryx**. In Build, one at a time, the prompts of [EVALUATION-PLAN.md](EVALUATION-PLAN.md), section 3: S1, S3, S4;
then refinement R1 on the result of S1; then journey J1. For each, record: passed the checks at the first attempt, after a repair, or not
at all; the seconds it took; and whether the screen is what was asked for.

What to expect, from the code:

- The journey's outline is the fixed, deterministic one. With a local model, the model fills each step and does not choose the steps.
- A failed build says which check refused it. An answer that is not JSON fails the run plainly; it is never patched up.

### A5. The same on shadcn/ui

A second project on **shadcn/ui**, prompts S1 and S3 only. This is the open question of section 4.2: the request may not fit the
16,384-token context the agent asks for. Record what happens, including an empty or cut-off answer. **Do not change Ollama's settings to
make it fit**; the size is set in the agent's code, and changing it is a code change.

### A6. Unavailable, and no model

1. Stop the agent (Ctrl-C). Reload Composer. Expected: before anything is typed, Build says that AI generation is not available here, and
   a build replays a saved surface.
2. Start the agent, stop Ollama's model (`ollama stop $MODEL`), build once. Expected: the model loads again and the build runs, more slowly.
3. In Settings, enter a model name that does not exist, and build. Expected: a plain failure naming the provider's answer.

### A7. Optional: the harness, two cells

```sh
pnpm --filter @dspack-studio/block-bench eval:live -- --provider ollama:$MODEL --limit 2
```

Expected: a run directory under `packages/block-bench/live/runs/` with `REPORT.md`. This is the repository's own measured path.

### Record, part A

| | Result |
|---|---|
| Mac model, chip, memory; macOS; Ollama version | |
| Model tag, size, format (GGUF or MLX) | |
| A2: schema obeyed, three of three? tokens a second | |
| A4, Astryx: S1, S3, S4, R1, J1: pass, repairs, seconds, fits the request | |
| A5, shadcn/ui: S1, S3 | |
| A6: the three messages as shown | |

**Acceptance** (assessment, section 4.2): A2 passes; on Astryx at least 80% of builds pass the checks over the full evaluation set, with a
median of at most 60 s for a passing build; the shadcn/ui result is recorded whatever it is; A6's first message appears before typing.

## Part B. DGX Spark, Qwen4 through SGLang

SGLang is reached as an **OpenAI-compatible** server. Do not use Composer's Ollama provider for it: SGLang's Ollama-shaped routes ignore
the schema.

### B1. Record what is there (read only, on the Spark)

```sh
curl -s http://127.0.0.1:30000/health; echo
curl -s http://127.0.0.1:30000/v1/models | python3 -m json.tool          # the served model's id
ps -eo args | grep -m1 "[s]glang"                                         # the launch arguments, as they are
```

Use the port your Orchestrator configuration gives if it is not 30000; if an API key is set, add `-H "Authorization: Bearer $KEY"` to
every `curl`. From the launch arguments, note and **do not change**:

| Argument | Why it matters |
|---|---|
| `--host`, `--port` | Where it listens. `127.0.0.1` means only the Spark itself can reach it |
| `--served-model-name` | The name Composer must send |
| `--api-key` | Whether a key is needed |
| `--reasoning-parser` | Whether thinking is separated from the answer |
| `--default-chat-template-kwargs` | Whether thinking is already off by default |
| `--grammar-backend` | Absent means xgrammar; `none` means schemas are refused |

### B2. Reach it from the Mac without changing or exposing anything

If SGLang listens on `127.0.0.1`, forward the port over SSH from the Mac. This opens a port on the Mac's own loopback only, and changes
nothing on the Spark:

```sh
ssh -N -L 30000:127.0.0.1:30000 <the Spark's SSH name>          # leave running; then http://127.0.0.1:30000 on the Mac is the Spark's
```

The alternative is to run the agent (and Composer) on the Spark and browse there. **Do not rebind SGLang to a network address for this.**

### B3. Does it obey a schema, and what does thinking do? (a toy request)

```sh
BASE=http://127.0.0.1:30000/v1; MODEL=<id from /v1/models>
curl -s $BASE/chat/completions -H 'content-type: application/json' -d '{
  "model": "'"$MODEL"'", "temperature": 0,
  "response_format": {"type":"json_schema","json_schema":{"name":"toy","strict":false,"schema":
    {"type":"object","additionalProperties":false,"required":["colour","count"],
     "properties":{"colour":{"enum":["red","green"]},"count":{"type":"integer"}}}}},
  "messages": [{"role":"user","content":"Reply with any colour and a count."}]
}' | python3 -c 'import json,sys; d=json.load(sys.stdin); m=d["choices"][0]["message"]; print("content:", repr(m.get("content"))); print("reasoning_content:", repr((m.get("reasoning_content") or "")[:120])); print("finish:", d["choices"][0]["finish_reason"], "| usage:", d["usage"])'
```

This is exactly the shape Composer's adapter sends. Read the result against this table:

| `content` | `reasoning_content` | Meaning | Next |
|---|---|---|---|
| The JSON object | empty | Thinking is off, or folded away. **The present configuration is sufficient** | B4 |
| The JSON object | text | Thinking is on and separated. It works; it costs time. Note `usage.completion_tokens` against the size of the answer | B4, and watch the 120 s limit in B5 |
| Thinking text, then perhaps JSON | absent | No reasoning parser. Composer will read the thinking as the answer and fail | **Stop.** The remedy is the adapter option of section 4.1, or a server setting; both are separate decisions |
| empty | text | The answer was cut off inside the thinking | **Stop**, the same |
| HTTP 400 | | The schema was refused: the grammar engine is off or could not compile | **Stop** and record the message. Composer would silently go on without the schema |

### B4. Connect it in Composer

Settings → Local AI → **OpenAI-compatible** → base URL `http://127.0.0.1:30000/v1` → the key if there is one → **Test connection** →
pick the model. The key is held by the agent in memory and is not stored by the browser.

### B5. Builds, and the clock

As A4 and A5: Astryx S1, S3, S4, R1, J1; then shadcn/ui S1 and S3. Time each build with a watch as well as the page. Composer's adapter
gives each attempt **120 s**, sets no output limit, and on a 400 retries without the schema.

In a third terminal on the Spark, watch SGLang's own log while building. For each build, record whether a request was answered 400 (the
schema refused), and how long generation took. The shadcn/ui schema is 195 KB; its first compile may take seconds, later ones are cached.

**To tell a model that is not good enough from a setup that is wrong**: if the agent's run shows three requests for one attempt, the first
two were refused and the third ran without the schema. That is a configuration result, not a quality result.

### B6. Unavailable

Close the SSH tunnel and build. Expected: a plain failure that the endpoint could not be reached, and Composer still offers replay.

### B7. Afterwards

```sh
ps -eo args | grep -m1 "[s]glang"        # the same arguments as in B1
```

Close the tunnel. Nothing on the Spark was changed, so there is nothing to restore.

### Record, part B

| | Result |
|---|---|
| SGLang version; launch arguments (B1's six); model id | |
| How the Mac reached it (tunnel, or the agent on the Spark) | |
| B3: which row of the table; completion tokens against answer size | |
| B5, Astryx: S1, S3, S4, R1, J1: pass, repairs, seconds, any 400 | |
| B5, shadcn/ui: S1, S3: pass, repairs, seconds, first-compile time, any 400 | |
| B6: the message as shown | |
| B7: arguments unchanged | |

**Acceptance** (assessment, section 4.1): the model is listed; an Astryx build passes with the schema enforced (no 400, one request for
the attempt); over the full set no attempt reaches 120 s and at least 80% of Astryx builds pass; the shadcn/ui result is recorded;
SGLang's and the Orchestrator's configuration are unchanged.

## What these results decide

| Result | Consequence |
|---|---|
| Part A passes on Astryx | The Mac is ready for the owner's demonstrations and development on Astryx |
| A5 fails for size | Local shadcn/ui needs the agent's context size to become a setting (half a day; a separate authorization) |
| B3 lands on a "stop" row | The Spark needs either the bounded adapter option (one day; a separate authorization) or a server setting the owner chooses to make. The existing configuration is preserved until the owner decides |
| B5 passes | The Spark is ready for benchmarks by hand; through the harness it needs an OpenAI-compatible harness provider (one day; a separate authorization) |
