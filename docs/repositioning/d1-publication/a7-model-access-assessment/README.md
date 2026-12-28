# A7: model access for Pilot A (assessment)

The product owner's bounded assessment of two ways for Pilot A to reach a model: restricted hosted generation for invited designers
(roadmap option c), and local inference on the owner's own machines (option d), with Composer itself staying public. Made on
28 December 2026 at main `92c73fa2`, on the closed readiness record `15ce32ac`. **Documentation only. No model was called, nothing was
spent, and nothing in the application, in Cloudflare or on any machine was changed.** It stops at the owner's decisions.

Start with [A7-MODEL-ACCESS-ASSESSMENT.md](A7-MODEL-ACCESS-ASSESSMENT.md), section 1.

| File | What it is |
|---|---|
| [A7-MODEL-ACCESS-ASSESSMENT.md](A7-MODEL-ACCESS-ASSESSMENT.md) | The assessment: three readiness dispositions, costs and limits, the three hosting arrangements, safety and isolation, the model shortlist, the hybrid operating model, and the decisions for the owner |
| [RUNBOOK.md](RUNBOOK.md) | Activation and shutdown of restricted hosted generation. **Prepared, not executed** |
| [EVALUATION-PLAN.md](EVALUATION-PLAN.md) | One synthetic task set for every path, and the hosted model benchmark with its budget and its decision rules. **Not run** |
| [LOCAL-SETUP.md](LOCAL-SETUP.md) | Setup and read-only verification on the Mac (Ollama) and the DGX Spark (SGLang). **For the owner to run; not run here** |
| [skills.md](skills.md) | gstack, pstack and tstack: revisions, file hashes, and how each was applied |
| [evidence/records/cloudflare-read-only.md](evidence/records/cloudflare-read-only.md) | What the Cloudflare account showed, by `GET` only. No account identifier, address or card detail |
| [evidence/records/sources.md](evidence/records/sources.md) | Outside documentation, and how far each line was checked |
| [evidence/probes/](evidence/probes/), [evidence/outputs/](evidence/outputs/) | The probes below and what they printed |
| `SHA256SUMS` | Every file here but itself. Check with `sha256sum -c SHA256SUMS` in this folder |

## The probes

None calls a model or sends anything anywhere. Each takes the repository's root as its argument.

| Probe | Output | One line |
|---|---|---|
| `request-shape.mjs` | `request-shape.txt` | The request the real pipeline builds, caught by a recording adapter: schema 32 KB (Astryx) and 195 KB (shadcn/ui), not recursive |
| `schema-limits.mjs` | `schema-limits.txt` | The generation schemas against the limits providers publish for constrained output: 445 and 2,860 optional properties against a limit of 24 |
| `dump-schemas.mjs` | (writes the two schemas and a vocabulary for the next probe) | A helper |
| `grammar-compile.py` | `grammar-compile.txt` | xgrammar 0.2.9, the engine SGLang uses: both schemas convert and compile, in 0.2 s and 2.5 s, against a stand-in vocabulary |
| `cost-model.py` | `cost-model.txt` | The measured token volumes repriced for each candidate model; every assumption is a marked constant |
| (the repository's own) | `safety-tests.txt` | The three hosted-AI safety test files: 205 of 205 |
| (the repository's own) | `verify-hosted-ai-off-before.txt` | Hosted generation off in the active version, in the newest upload, and from outside |
| (an aggregation of the gateway's log metadata) | `gateway-usage-by-day.csv` | Requests, refusals, tokens and cost for each day since 28 July; no request or response text exists in that log |

Two notes for reading the outputs. In `request-shape.txt`, `maxLength: 6` for shadcn/ui counts a property that is *named* `maxLength`,
not a schema keyword; the schemas have no length limits. Its "maxNesting" counts `properties` levels inside one definition, and
`schema-limits.txt`'s "structuralNesting" counts objects and arrays through references, which is how the providers count; that is why the
two differ.

To repeat them, from the repository's root after `pnpm install --frozen-lockfile`:

```sh
D=docs/repositioning/d1-publication/a7-model-access-assessment/evidence/probes
node $D/request-shape.mjs "$PWD"
node $D/schema-limits.mjs "$PWD"
mkdir -p /tmp/a7 && node $D/dump-schemas.mjs "$PWD" /tmp/a7
python3 -m venv /tmp/a7/venv && /tmp/a7/venv/bin/pip install xgrammar==0.2.9
/tmp/a7/venv/bin/python $D/grammar-compile.py /tmp/a7 && /tmp/a7/venv/bin/python $D/grammar-compile.py /tmp/a7 false
python3 $D/cost-model.py
(cd apps/composer && npx vitest run lib/hosted-ai-safety.test.mjs worker/propose.test.mjs lib/experimental-deploy.test.mjs)
node apps/composer/scripts/verify-hosted-ai-off.mjs      # needs a read credential in CLOUDFLARE_API_TOKEN; --public-only needs none
```

Where Node reaches the network through a proxy, the last line needs `NODE_USE_ENV_PROXY=1`.

## What is not here

Anything measured on the Mac or the Spark; any model's answer; any paid call. The assessment's section 13 lists each gap and what it is worth.
