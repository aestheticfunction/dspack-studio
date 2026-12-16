# Skill packs consulted, as text only

Shallow clones were read as text on 15 December 2026. **Nothing was installed or executed**: no script, binary, hook,
telemetry or "outside voice", and no other model was invoked. Each hash is the first 16 hex digits of the file's
SHA-256 at the revision read.

| Pack | Source | Revision |
|---|---|---|
| gstack | `github.com/garrytan/gstack` | `00a8d7d38b7b38b0d54641c7dbe82b0bff66e5fd` (VERSION 1.111.7.0) |
| pstack | `github.com/cursor/plugins`, `pstack/` | `f99500fad55ea7f3fd1e54fc392364c0762321bc` (plugin.json 0.15.51) |
| tstack | `github.com/t3dotgg/tstack` | `b4260d887cf22bd26617cdf86847138577d46414` |

## Files read, and what each contributed

| File | SHA-256 (16) | Contribution to the A6 record |
|---|---|---|
| gstack `plan-eng-review/SKILL.md` | `4b417e5c7afc2cc2` | "What already exists" and the scope challenge before adding: the approval path for a finalized version exists (`approveProtocolNow`); one realistic failure per new path (section 6.G's table) |
| gstack `review/checklist.md` | `4ccf67e9a78d7ad3` | Enum and value completeness: trace a new value through every consumer. Found the fail-open `origin` ternary |
| gstack `review/gate-integrity.md` | `9813e8e007796492` | Data loss and fail-open paths past a gate are always blocking: W1 and the origin rule are treated as blocking, not as notes |
| gstack `review/references/blocker-gate.md` | `7fe362dbf9a25e0d` | The same, for what may not be waived |
| gstack `review/specialists/data-migration.md` | `b6fd9eb229002ea5` | Old reader on new data, new reader on old data, interruption, rollback: section 6.C's situations and section 9 |
| gstack `review/specialists/api-contract.md` | `b18076fbf9b7eaba` | Additive, versioned contracts and strict readers: the section's strict schema; unknown keys as "unsupported future structure" |
| gstack `review/specialists/state-machines.md` | `7ebce51ab1a981f0` | A kind-by-action matrix: the states of a version (draft, finalized, approved here, withdrawn) against restore, check, approve |
| gstack `review/specialists/reliability.md` | `f6201fd8f631639c` | Externally observable invariants and restart recovery: the journal, read-back before commit |
| gstack `qa-only/SKILL.md` | `6745e6689c72b093` | Report-only discipline for an investigation that changes nothing |
| pstack `blast-radius/SKILL.md` | `4248d03e22365207` | Section 3.3's map of what each possible change touches |
| pstack `architect/SKILL.md` | `aea83d7aa109eb73` | Alternatives with trade-offs before a recommendation |
| pstack `tdd/SKILL.md` | `eeb868e2dfebee52` | Failing-first tests in the acceptance matrix |
| pstack `principle-prove-it-works` | `3d6c482e341974cf` | Probes with real modules instead of reasoning from the code alone |
| pstack `principle-boundary-discipline` | `c02c26cca3906bfd` | The saver as an allow-list reader; validation at the file boundary |
| pstack `principle-subtract-before-you-add` | `8c93bb9d1a7f38e2` | No new stored representation; no stored reports |
| pstack `principle-test-behavior-not-implementation` | `42afc1a2c7176363` | Structural exclusion by keys read and sentinels, not by field name |
| pstack `principle-experience-first` | `58903529d733b1c1` | Section 10 starts from what the designer reads |
| pstack `principle-attack-the-premise` | `831e916c540f4b6b` | Questioned "a model change is required" (A6a.md section 12, row 1) with a probe |
| pstack `principle-separate-before-serializing-shared-state` | `2e5625d686b657e0` | The travelling form is not the stored form |
| pstack `principle-make-operations-idempotent` | `76ad0a99b6ff2a05` | "What if the previous run crashed at every point": a new id per attempt, the journal |
| pstack `principle-sequence-verifiable-units` | `ab0cc331cf317c07` | Section 11's three increments |
| pstack `principle-model-the-domain` | `97c6214dc6a18b93` | Finality, check standing, approval and eligibility as four separate things |
| tstack `full-stop/SKILL.md` | `47845d55b7fadc34` | The evidence ladder. Its "complete until a pull request is ready" is overridden by the owner's stop |
| tstack `full-send/SKILL.md` | `c5881d9f60e16119` | Read; not applied (it is for shipping) |
| tstack `council/SKILL.md` | `44c72131c024e50e` | Comparison of alternatives per decision. No other model was consulted |
| tstack `modernize/SKILL.md` | `7b721c6c4b73ea12` | Read; not applied: the legacy public interface is not modernized |

## Where a pack conflicts with the owner's instruction

| Pack guidance | The owner's instruction, which governs |
|---|---|
| tstack `full-stop`: work end to end until a pull request is ready | Stop at the architecture decision checkpoint; no implementation pull request |
| pstack: never block on the human | Nineteen decisions are returned to the owner; nothing proceeds without them |
| gstack plan reviews: run binaries, telemetry, an outside voice | Text only; nothing run; no additional model |
