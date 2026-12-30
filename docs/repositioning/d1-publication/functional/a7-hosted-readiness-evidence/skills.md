# Skill packs: revisions, and what was applied (A7 hosted readiness)

Read as text on 28 December 2026 from shallow, read-only clones outside the repository. **Nothing was installed, and no script, hook or tool of
any pack was run.** Where a pack's text and the owner's instruction differ, the instruction decided.

| Pack | Source | Revision |
|---|---|---|
| gstack | `github.com/garrytan/gstack` | `873793246861dca23ce1a1e15a1f7d559e89553b` (`VERSION` 1.116.1.0) |
| pstack | `github.com/cursor/plugins`, `pstack/` | `515153c48278e228906827ef27ff4b20584603b8` |
| tstack | `github.com/t3dotgg/tstack` | `b4260d887cf22bd26617cdf86847138577d46414` |

```
83b147a9d2cdde2717f7cca3e6ff96af557b4cc53fb813e947b3452e40ae4957  gstack/review/gate-integrity.md
eeb868e2dfebee528d730a67d7b17498fac4bb85dec2e38bc5c5176aca4d5d2f  pstack/skills/tdd/SKILL.md
c02c26cca3906bfd57829535f8fa7ee9e00df037b4dbb24e5f85ec9e12710b48  pstack/skills/principle-boundary-discipline/SKILL.md
76ad0a99b6ff2a05a159accfeee48412d62f62774eb8d05bbff26a1f3aa3eab5  pstack/skills/principle-make-operations-idempotent/SKILL.md
2e5625d686b657e0b607c329fd8043bf50261b808239308fe4c6776e2817e95a  pstack/skills/principle-separate-before-serializing-shared-state/SKILL.md
4248d03e22365207d2e5f90c9542720f80a88a6b42fd542ef88dde3cf9f9223f  pstack/skills/blast-radius/SKILL.md
8c93bb9d1a7f38e2ef37655d93f0e790fa59903105af3d500cc8a663ebe45f3f  pstack/skills/principle-subtract-before-you-add/SKILL.md
3d6c482e341974cfcb8d19ebf66fb1d4274d8673af35e36d3c231a6aa9e03f25  pstack/skills/principle-prove-it-works/SKILL.md
42afc1a2c7176363b6410cfde06a9fd3e96f5022ba86bdb8de4838ad65c2442d  pstack/skills/principle-test-behavior-not-implementation/SKILL.md
47845d55b7fadc34205e7f58ed79188b14bd2110bf057cd48c65fd458d0cdb04  tstack/skills/full-stop/SKILL.md
```

## What was applied, and where it shows

| Text | Applied | Where |
|---|---|---|
| pstack `tdd` | **In part.** The harness, the page and the later ledger correction were written test first. The pilot Worker's first draft was not; its tests were then run against a Worker without the controls, and all failed | `outputs/h5-failing-first.txt`, `h7-failing-first.txt`, `pilot-failing-first.txt` |
| gstack `gate-integrity` | No assertion, threshold, exclusion or gate was weakened, and no existing test file was edited except to add the new page test to a list. A control that made a test fail for another reason than its assertion was counted as missed until the test was corrected | `outputs/pilot-controls.txt`; the pull request's diff |
| pstack `principle-separate-before-serializing-shared-state` | One owner of the shared state: every limit, session and hold is decided in one Durable Object's transactions, not coordinated between requests | `worker/pilot/ledger.mjs` |
| pstack `principle-make-operations-idempotent` | Settling, holding, revoking and reconciling twice change nothing the second time. **Checking this found a defect:** a call the gateway logged twice was raised again at the next reconciliation after it had been explained. Corrected, with a test and a control | `ledger.mjs`, `reconcile` |
| pstack `principle-boundary-discipline` | Tokens, configuration, request bodies, the provider's reports and the gateway's log rows are checked where they enter; inside, they are trusted | `access.mjs`, `config.mjs`, `operator.mjs`, `cost.mjs` |
| pstack `principle-subtract-before-you-add` | One generation path and one price table, not two. No account system, dashboard or model manager | `worker.mjs`; `live/benchmark/pricing.ts` |
| pstack `blast-radius` | The public Worker, its configuration, its artifact, its checks and its rollbacks were each listed and shown to be unchanged | `lib/pilot-deploy.test.mjs`; `outputs/default-artifact-same.txt` |
| pstack `principle-prove-it-works` | The shipped Worker runs in Cloudflare's own runtime with signed tokens and storage on disk, not as mocked functions | `worker/pilot/test/harness.mjs` |
| pstack `principle-test-behavior-not-implementation` | The pilot's tests speak HTTP to the Worker and count what reached the provider | `worker/pilot/test/pilot.test.mjs` |
| tstack `full-stop` | Work ends at one draft pull request and one CI run | The brief, section 5 |
