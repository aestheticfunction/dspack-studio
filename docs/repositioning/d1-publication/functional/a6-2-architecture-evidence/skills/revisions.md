# Skill packs consulted, as text only

The same shallow clones and revisions as the architecture record
([../../a6-architecture-evidence/skills/revisions.md](../../a6-architecture-evidence/skills/revisions.md)), read as
text on 16 December 2026. **Nothing was installed or executed**: no script, binary, hook, telemetry or "outside
voice", and no other model was invoked. Each hash is the first 16 hex digits of the file's SHA-256 at the revision
read; each equals the hash recorded for the architecture record.

| Pack | Source | Revision |
|---|---|---|
| gstack | `github.com/garrytan/gstack` | `00a8d7d38b7b38b0d54641c7dbe82b0bff66e5fd` |
| pstack | `github.com/cursor/plugins`, `pstack/` | `f99500fad55ea7f3fd1e54fc392364c0762321bc` |
| tstack | `github.com/t3dotgg/tstack` | `b4260d887cf22bd26617cdf86847138577d46414` |

## Files read again for this checkpoint, and what each contributed

| File | SHA-256 (16) | Contribution to the A6.2 record |
|---|---|---|
| gstack `review/specialists/api-contract.md` | `b18076fbf9b7eaba` | A changed representation is a changed contract and needs a new identifier: the hash form is named and versioned, and any other form is `hash-form-unknown` (A6.2-D2). Strict readers: every unknown key is a named refusal, never ignored (section 8) |
| gstack `review/gate-integrity.md` | `9813e8e007796492` | A path that lets a gate be skipped is blocking, and a claim must say what class of proof it has. Applied to the promotion gate (a malformed or removed entry must not open it: A6.2-D1, D4, D5) and to this record's own evidence marks: what the probes prove and what they do not |
| gstack `review/specialists/data-migration.md` | `b6fd9eb229002ea5` | Old reader on new data and mixed old and new code: the A6a reader's answer for every proposed shape is a column of the disposition probe, and the default reader is left unchanged (A6.2-D4) |
| pstack `principle-boundary-discipline` | `c02c26cca3906bfd` | Validate where data crosses a boundary, keep the logic pure: the saver reads four record kinds through the existing reader and nothing else; the validator and planner are pure functions of the file's text (section 9) |
| pstack `tdd/SKILL.md` | `eeb868e2dfebee52` | Failing-first tests named before any implementation (section 10.3) |
| pstack `principle-prove-it-works` | `3d6c482e341974cf` | Check the real thing, with a script that can be rerun: probes against the repository's real modules, and a second implementation of the hash written from the specification alone (`vectors/verify.py`) |

No tstack file was read again: its guidance is for shipping, and this checkpoint ships nothing.

## Where a pack conflicts with the owner's instruction

| Pack guidance | The owner's instruction, which governs |
|---|---|
| tstack `full-stop`: work end to end until a pull request is ready | Stop at the decision checkpoint; no implementation, no pull request |
| pstack `tdd`: write the failing test, then fix | No test is written in this checkpoint; the tests are listed for a later authorization |
| gstack reviews: run binaries, telemetry, an outside voice | Text only; nothing run; no additional model |
