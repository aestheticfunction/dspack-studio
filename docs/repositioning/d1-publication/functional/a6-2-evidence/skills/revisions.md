# Skill packs consulted, as text only

The same revisions as the architecture records
([../../a6-2-architecture-evidence/skills/revisions.md](../../a6-2-architecture-evidence/skills/revisions.md)), fetched
as shallow clones into a scratch directory on 16 December 2026 and **read as text**. **Nothing was installed or
executed**: no script, binary, hook, telemetry or "outside voice", and no other model was invoked. Each hash is the
first 16 hex digits of the file's SHA-256 at the revision read; the three files the architecture record also read have
the hashes it recorded (`b18076fbf9b7eaba`, `9813e8e007796492`, `b6fd9eb229002ea5`).

| Pack | Source | Revision |
|---|---|---|
| gstack | `github.com/garrytan/gstack` | `00a8d7d38b7b38b0d54641c7dbe82b0bff66e5fd` |
| pstack | `github.com/cursor/plugins`, `pstack/` | `f99500fad55ea7f3fd1e54fc392364c0762321bc` |
| tstack | `github.com/t3dotgg/tstack` | `b4260d887cf22bd26617cdf86847138577d46414` |

**When they were read.** The packs were read once the implementation and its failing-first record existed, and used
as a review checklist over them, over the isolation evidence and over the pull request. Before that, the work
followed the contributions the architecture records had already taken from the same files (strict readers, a
versioned hash form, the gate-integrity rule, boundary discipline, failing-first tests and a second implementation);
those are recorded there and not repeated here as if new.

## Files read, and what each contributed to A6.2

| File | SHA-256 (16) | Contribution |
|---|---|---|
| pstack `principle-test-behavior-not-implementation` | `42afc1a2c7176363` | The two imagined edits (break the behavior; change the internals) applied to the suite. Expected values come from the requirement or from committed evidence the code under test did not write: the architecture's vectors and fixtures, the refusal codes of the disposition matrix, and an independent serializer inside `a6-2-hash.test.ts` that parses the file text itself. Hashes computed by `hash.ts` are used only to build inputs (a file whose hashes were recomputed), never as the expected answer |
| gstack `review/specialists/testing.md` | `a4aff81071d6b0b3` | Negative assertions need a cited authority and a guard against passing forever. Each "absent" assertion cites its owner instruction (no sentinel, no `status`, no `compositions` from the exporters) and has a control that finds the thing when it is present: F16's and F17's negative controls, and the marker scan's positive control. Its isolation rule matched a fault actually found during implementation: a test helper that shared the packaged contract object between tests (A6.2.md, section 11) |
| gstack `review/specialists/security.md` | `8e42b47bc01b1731` | "Deserialization without schema validation": the section is untrusted JSON and is validated strictly at every level, by own keys only, so an own `__proto__` member is data and never a prototype. "Non-constant-time comparison of digests" was considered and does not apply: the hashes are integrity checks over public content, not secrets or authentication (A6.2-D1) |
| gstack `review/gate-integrity.md` | `9813e8e007796492` | Re-read for the planner: a malformed promotion entry refuses the whole composition, so no finalized version arrives outside its gate (F15); the file can make a gate applicable and never satisfy it (F19, F34) |
| gstack `review/specialists/api-contract.md` | `b18076fbf9b7eaba` | Unknown keys refused at the level they appear, in the new section only; the shared parser's leniency over the outer file is stated, not overstated (A6.2.md, section 6) |
| gstack `review/specialists/data-migration.md` | `b6fd9eb229002ea5` | Old reader, new data: the released A6a reader's answer is asserted for every shape the saver writes (F12) |
| pstack `principle-boundary-discipline` | `c02c26cca3906bfd` | The saver takes a reader of four kinds and imports nothing from storage but types; the validator and planner are pure functions of their inputs; `env.ts` is the only module that reaches the workspace runtime |
| pstack `principle-prove-it-works` | `3d6c482e341974cf` | The real thing, by a script that reruns: the vectors in Chromium, the architecture's Python implementation over this implementation's fixtures, and the same-directory artifact comparison, each with its script committed beside its output |
| pstack `tdd/SKILL.md` | `eeb868e2dfebee52` | Confirm each test fails before the fix, for a reason that is the test's own. The first failing-first run skipped whole files (179 tests) because a setup hook called a stub, so most tests never ran; the setup was made lazy, and the run recorded is the one in which every test runs and either fails on the unimplemented function it calls or, for the 18 controls and characterizations, passes (A6.2.md, section 9) |
| tstack `skills/file-pr/SKILL.md` | `0d4e9394e0002494` | The pull request opens with the problem and how it was proved, and the diff is reviewed against `main` before filing |
| tstack `skills/full-stop/SKILL.md` | `47845d55b7fadc34` | Never merge; report the head, the CI state and what remains |

## Where a pack conflicts with the owner's instruction or this session's rules

| Pack guidance | What governs |
|---|---|
| tstack `file-pr` and `full-stop`: open a real pull request, not a draft | The owner: **a draft pull request** for A6.2 only |
| tstack `full-stop`: babysit to ready and stop when mergeable | The owner: stop at the independent acceptance checkpoint; no self-acceptance |
| tstack `file-pr`: end the description with the model's name | This session's rules: no model identifier in a pull request or anything pushed; the description ends with the harness's required lines |
| gstack reviews: run binaries, telemetry, an outside voice | Text only; nothing run; no additional model |
