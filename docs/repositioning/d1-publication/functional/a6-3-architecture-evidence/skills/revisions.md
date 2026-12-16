# Skill packs consulted, as text only

The same shallow clones and revisions as the two earlier architecture records, read as text on 16 December 2026 by a
delegated reader of this session (same model; no other model was invoked). **Nothing was installed or executed**: no
script, binary, hook, telemetry or "outside voice". Only listing, searching, reading and hashing commands were run over
the folders. Each hash is the first 16 hex digits of the file's SHA-256 at the revision read. "(part)" marks a file of
which only the relevant sections were read.

| Pack | Source | Revision |
|---|---|---|
| gstack | `github.com/garrytan/gstack` | `00a8d7d38b7b38b0d54641c7dbe82b0bff66e5fd` |
| pstack | `github.com/cursor/plugins`, `pstack/` | `f99500fad55ea7f3fd1e54fc392364c0762321bc` |
| tstack | `github.com/t3dotgg/tstack` | `b4260d887cf22bd26617cdf86847138577d46414` |

Topics: **a** concurrency, **b** data-loss prevention, **c** failure recovery, **d** UX hierarchy and states,
**e** accessibility, **f** acceptance integrity.

## Files read, and what each contributed

| File | SHA-256 (16) | Topics | Guidance taken, and where it is used in the A6.3 record |
|---|---|---|---|
| gstack `review/checklist.md` | `4ccf67e9a78d7ad3` | a, b, f | Check-then-set must be atomic or be called what it is; data loss is never downgraded; a repair is explicit, previewed and unreachable from start-up. Used: the registry write is described as read-modify-write, never as a transaction; cleanup is never run silently at start-up on anything that cannot be proved abandoned |
| gstack `review/specialists/state-machines.md` | `7ebce51ab1a981f0` | a, b, f | A kind-by-action matrix written from the owner's expectation, each cell with its own test. Used: the restore state machine and the failure and recovery matrix; one acceptance row per cell |
| gstack `review/specialists/reliability.md` | `f6201fd8f631639c` | b, c | Partial completion, inconsistent state on failure, the first run ever, rapid repeats. Used: the per-stage quota runs and the repeated-retry rows |
| gstack `review/gate-integrity.md` | `9813e8e007796492` | f | Proof-class inflation; a bare exit 0 is not evidence. Used: every finding is marked observed, simulated or unverified; the promotion gate's fail-open path is treated as blocking |
| gstack `review/specialists/testing.md` (part) | `a4aff81071d6b0b3` | c, f | Real storage effects, retries, duplicates, interrupted recovery; a smoke test closes no gap. Used: the acceptance matrix's evidence classes |
| gstack `plan-eng-review/sections/review-sections.md` (part) | `c28b84f7b6447869` | a, c, d, f | Double activation, navigating away mid-operation, a page left open with stale data, two tabs. Used: the multi-tab experiments and their acceptance rows |
| gstack `plan-design-review/sections/review-sections.md` (part) | `25a17ab61c62a361` | d, e | What the person sees first, second, third; a feature by loading, empty, error, success and partial table. Used: the interaction specifications are written as such tables |
| gstack `design-review/SKILL.md` (part) | `31abd19b4f511528` | d, e | An error says what happened and the next step; a button names its outcome; check at 375, 768, 1024 and 1440. Used: outcome wording; the widths inspected |
| gstack `qa/references/issue-taxonomy.md` | `4fb9f82c98007bf3` | b, d, e | Deletion without confirmation is critical; transient messages stay long enough to read. Used: outcomes of a restore are persistent, never a toast alone |
| gstack `qa/sections/worst-case.md` | `a3c9c7c3305e82ae` | b, d, e | Empty, one and many at the narrowest width; never inject test data into a live-backed page. Used: only disposable browser profiles and synthetic data were used |
| gstack `qa/sections/browser-verify.md` | `055edf61b7a835a6` | f | A requirement without an observed value stays unverified. Used: section "unverified behaviour" |
| gstack `references/preamble-full.md` (part) | `73470ca358296fa9` | f | Name the kind of evidence; a mock is not a live check. Used: the evidence marks |
| gstack `ETHOS.md` (part) | `75157f74896ec2de` | a, c, f | Prefer one key per writer; for each line, suppose the previous run died right after it; the done marker last. Used: staged content under its own id; the registry last; the crash-point walk |
| pstack `principle-make-operations-idempotent` | `76ad0a99b6ff2a05` | c | Derive each step from the state that exists; leftovers must be recognizable. Used: recovery reads storage, not the journal's intentions; the journal's phase is advisory |
| pstack `principle-separate-before-serializing-shared-state` | `2e5625d686b657e0` | a | "Instructions are not concurrency control"; serialize structurally. Used: the comparison of coordination mechanisms |
| pstack `principle-test-behavior-not-implementation` | `42afc1a2c7176363` | f | Break the behaviour and the test must fail. Used: negative controls in the acceptance matrix |
| pstack `blast-radius/SKILL.md` | `4248d03e22365207` | f | The evidence ladder: said, pointed at, walked, ran, reproduced in the running app. Used: the evidence marks distinguish real modules in Chromium from the running application |
| pstack `create-verification-skill/SKILL.md` | `d353973547bf8ad8` | b, f | Proof drives the real user path; what is proven on a stand-in stays unverified for the real target. Used: the disposable prototype's results are not acceptance evidence |
| pstack `poteto-mode/playbooks/worktree-cleanup.md` | `2d4d3dcc9e4ddff4` | b | An automated safe-to-delete classification "is advice, not permission". Used: cleanup of staged content |
| tstack `skills/catch-up/SKILL.md` | `da480666b63dcb37` | b | Clean up only by a recorded handle, never by pattern. Used: cleanup acts only on an id a journal names |

**What the packs do not cover.** None treats live regions, dialog focus management or screen-reader announcements in
depth, and their concurrency guidance is written for databases and files. The mapping to `localStorage` and several
tabs is this record's inference, tested in the browser.

## Where a pack conflicts with the owner's instruction

| Pack guidance | The owner's instruction, which governs |
|---|---|
| tstack `full-send`, `full-stop`, `babysit-pr`; pstack `principle-never-block-on-the-human`, `poteto-mode`: implement, open a pull request, do not wait for a person | Design and documentation only; stop at the owner's decision checkpoint; no pull request |
| gstack `review/checklist.md`: apply mechanical fixes at once | Nothing is fixed; findings are returned |
| gstack preamble telemetry, `careful` hooks, default-on "outside voice", pack binaries; pstack `arena`, `interrogate`, `statechart` (installs tools); tstack `council`, `sol-loop` | Text only; nothing installed or run; no telemetry; no second model |
| gstack gate disposition "keep, justified"; pstack `tdd`: weaken an assertion when behaviour "has genuinely changed"; tstack: delete low-value tests | No threshold, timeout, test or workflow is changed or weakened |

## Looked at and not applied

gstack `review/specialists/data-migration.md` (`b6fd9eb229002ea5`; only "does the rollback undo, or do nothing" carries
over), `design-review/sections/craft-audit.md`, `review/design-checklist.md`, `careful/SKILL.md`, `ci-audit/SKILL.md`;
pstack `principle-prove-it-works`, `principle-model-the-domain`, `principle-boundary-discipline`,
`principle-experience-first`, `principle-sequence-verifiable-units`, `statechart`, `tdd`; tstack `full-send`,
`full-stop`, `council`, `sol-loop`, `babysit-pr`.
