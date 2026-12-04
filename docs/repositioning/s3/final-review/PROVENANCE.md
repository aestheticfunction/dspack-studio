# The final S3 review: provenance

These files preserve the final independent review of S3, [aestheticfunction/dspack-studio#161](https://github.com/aestheticfunction/dspack-studio/pull/161). It was a diff-only check of the readiness correction, at head `cdaf31c429b1c4e1599cc4b695d1b71c5ae1ba2b` (base `f3c1f2a048d078fe5b630d792e25fae8fa463619`). The review's decision was **ACCEPT** ([REVIEW.md](REVIEW.md)). The product owner accepted it, and PR #161 was merged at that head (decision 213).

Nothing here is part of any test suite, and no CI runs it. Everything was rebuilt from the review session's transcript. The reviewer's scratch directory is not reachable from here.

## Where it comes from

- **Session:** `session_013DBMAe1e45qadxQ3KRpA62`, titled "S1a/S1b security review". The same session wrote the S2b reviews and the first S3 review ([../review/](../review/)).
- **The turn:** one turn.
  - **Start:** the human message at **2026-12-04T00:33:12.117526Z** (user event `ca2d9ddf-09b3-4d30-be90-ed9bf1fb3091`), kept verbatim in [REQUEST.md](REQUEST.md).
  - **Final report:** assistant text at 00:40:54.381932Z (event `0b4a0c6e-c920-416e-a39a-372aa498177c`).
  - **End:** result event `3f28765b-60fa-48cd-bc75-c8372db8ab00` at **2026-12-04T00:40:56.410365Z**.
- **What happened in the turn:**
  - 15 tool calls, all Bash. No subagents.
  - No progress messages: the final report is the turn's only assistant text.
- **No other turn between the two S3 reviews.** Reading the session's result events backwards from this turn, the previous one is the first S3 review's (`22f0c34c-b9ba-41ae-b59b-d8cfd58ad1b9`, 2026-12-03T21:53:41.208488Z), within the hundred events before this turn's first recorded event. No other turn ended between them. The events recorded from 00:26:07 up to this turn's request are system, control and environment events, with no human message.

## The report

- **[REVIEW.md](REVIEW.md)** is the final assistant text, byte for byte: 5,736 bytes, with no trailing newline. In the repository it follows a one-line provenance comment and a blank line; the hash below is of the report after them.
- **The result event's `result` text is identical to it,** so only one copy is kept.
- **SHA-256:** `37809553b0639b07efa1edfa35d319ace768930ea4097ae7ff215cb2032d2e6a`.

## The request

- **[REQUEST.md](REQUEST.md)** holds the human message verbatim, between two marker comments: 5,077 bytes.
- **SHA-256 of the message text:** `9c6f6206bf651f63fc17b363a7ece8de607b963d2540fabfbbb73fffbc4d6ba6`.

## How the probes were rebuilt

`$S` below is the review session's scratch directory, `/tmp/claude-0/-home-user/28770dab-54ea-5a39-8a72-13428763122b/scratchpad`. `$S/c4` is its detached worktree of the reviewed head. The method is the one used for the first S3 review:

- **Heredoc files.** Each is the exact body of the quoted heredoc (`cat > file <<'EOF'`) that created it: the lines between the heredoc line and the first line that is exactly `EOF`, each ending in a newline, as bash writes them. No file was written twice.
- **The one recorded edit.** At 00:35:07 (call #8), a `python3 - <<'EOF'` string replacement on `q1-readiness`. It was applied here by running the recorded Python unchanged against the rebuilt file:
  - the first replacement asserts `old in s`, and the assertion held;
  - the second, the import line, has no assert. The original line was checked to occur exactly once before the edit.
- **Versions.** The version that ran before the edit is kept in `probes/superseded/`, named by the time it was written (HHMMSS, UTC).

### Files

| File | Created (UTC) and where | Method | Later edits | SHA-256 |
|---|---|---|---|---|
| `q1-readiness.probe.test.ts` | 00:34:50, `$S/c4/apps/authority/review6/` | Heredoc | 00:35:07 (below) | `c86b1803f2ad34a278de16cd9becbb1cb812f082b7fab173f22b30b239b1c4ec` |
| `q2-http-mcp.probe.test.ts` | 00:35:34, `review6/` | Heredoc | None | `5555af35055c2858c866e8d2a85d1fc667e87c34c036e1725a549759a89ceb45` |
| `c4-mutations.py` | 00:36:05, `$S/` | Heredoc | None | `1838ce3613b7cd38f426eed13f971cec5e24b733bd0dab96bf6f72a1037cc4bb` |
| `superseded/003450-q1-readiness.probe.test.ts` | 00:34:50 | Heredoc, as created; ran at 00:34:50 (call #7) | — | `bde7f88f3dd375fa65c1530d988629c71d0231fc5110d4d881e26cfea6028f8d` |

Sizes: 10,021, 6,112, 2,623 and 9,265 bytes.

### The edit

`q1-readiness`, 00:35:07. The first run (call #7) failed one of the reviewer's own assertions, in test S: the probe tried the consequential reservation for any credential with `session`, so the `discover + session` credential could not reach the path it was meant to show. The edit:
- limits the reservation to credentials with both `session` and `act`;
- adds a branch for `session` without `act`: the session's first surface is issued, and its first, non-consequential action is relayed;
- adds `future` and `press` from `../test/s2b` to the imports.

The rerun of test S passed (call #8). The report's scope table is that rerun's output.

### Where each probe ran and what it needs

All of them need the tree at `cdaf31c`, or `main` from `34872aa`, which has the same `apps/authority`. Each imported helper was checked to exist at `34872aa`.

| File | Ran from, and how | Runtime | Needs |
|---|---|---|---|
| `q1-readiness` | `apps/authority/review6/`. Run from `apps/authority` with `npx vitest run review6/q1-readiness.probe.test.ts` (and `-t "S:"` for the rerun) | Node core (`realEngine`) | `../src/engine`, `../src/execution` (`scopesFor`), `../src/tasks`, `../test/core`, `../test/s2b`, `../test/s2b-core` |
| `q2-http-mcp` | Same place, `npx vitest run review6/q2-http-mcp.probe.test.ts` | Local Worker runtime (`execWorld`), with a real transition in the directory | `../src/toolchain` (`beginTransition`, `abandonTransition`, `activateTransition`, `toolchainState`), `../test/harness`, `../test/s2b`, `../test/s3`, `../test/world` |
| `c4-mutations.py` | `python3 $S/c4-mutations.py $S/c4/apps/authority [Y1 …]`, in the background, writing `$S/c4-mutations.log` | Python driving vitest | It runs `test/s3-core.test.ts test/s3-mcp.test.ts test/s3-discovery.test.ts` (79 tests) for each mutant |

## What the probes showed

This summarizes outputs that [evidence.txt](evidence.txt) holds in full. The report is the reviewer's own reading of them.

### The pending transition (Node core, call #7; Worker runtime, call #9)

- **Before, pending, abandoned:** a fully scoped credential's hotel task is executable with a session body before the transition; `ready: true`, `executable: false`, `code: "authority-unavailable"`, `session: null` while it is pending; executable again once it is abandoned, with the same session body, which opens.
- **Reads while pending (Worker runtime):** the MCP list (5 entries), the HTTP list (10), `GET tasks` for a discover-only credential (200) and MCP `server/discover` (200) all answered. Opening the session discovered before the transition: 503 `authority-unavailable`.
- **A publication revoked while pending** stays gone after abandoning: `ready: false`, code `none`, and the list holds only `hotel-search@2`.
- **A completed epoch change (Node core):** after activation, the list is empty, the task is `none`, and a session with the earlier references is refused `not-published`.
- **A completed epoch change (Worker runtime):** not exercised. The probe recorded `D1_TYPE_ERROR: Type 'undefined' not supported for value 'undefined'`, with directory state keys `["observed","history"]`. So that evidence is Node core only, as the report says.

### Credential scopes (call #8)

| Credential | Readiness | Opening a session | What it could then do |
|---|---|---|---|
| `discover` | `forbidden`, no session | `forbidden` | — |
| `discover` + `session` | `forbidden`, no session | Opened | Surface issued; first action `forbidden` |
| `discover` + `act` | `forbidden`, no session | `forbidden` | — |
| all three | Executable, session body | Opened | Reservation accepted |

Every credential still read the full list and the task declarations. `scopesFor` returned `session` and `act` for both tasks. A credential revoked while the check was being prepared got `unauthenticated`.

### Precedence and HTTP/MCP equivalence (calls #7 and #9)

- **Sixteen combinations** of step failure, missing contract, scope and transition gave the expected code each time, and no non-executable answer carried a session body.
- **HTTP = MCP** in workerd for five credentials, both A2UI versions, in steady, pending and abandoned states.

### Mutation controls (`c4-mutations.py`, calls #11, #13 and #14)

For each mutant the script checks that the original text occurs exactly once (none was reported `NOT APPLIED`), copies the file to `<file>.orig`, writes the mutant, runs the 79 tests, and moves the original back in a `finally`. The log ends `exit 0` and `?? apps/authority/review6/`: only the untracked probes, no tracked file left changed.

| Id | File | Change | Outcome |
|---|---|---|---|
| Y1 | `src/agent/discovery.ts` | The transition is never read | KILLED: 4 failed, 75 passed |
| Y2 | `src/agent/discovery.ts` | Every credential treated as fully scoped | KILLED: 6 failed, 73 passed |
| Y3 | `src/execution.ts` | The session scope is not required (act alone suffices) | **SURVIVED**: 79 passed |
| Y4 | `src/agent/discovery.ts` | A missing scope named before a missing contract | KILLED: 2 failed, 77 passed |
| Y5 | `src/agent/discovery.ts` | A pending transition named before a missing scope | KILLED: 2 failed, 77 passed |
| Y6 | `src/agent/discovery.ts` | Publication standing replaced by row existence | KILLED: 2 failed, 77 passed: exactly the two damaged-publication tests |
| Y7 | `src/agent/discovery.ts` | The stopping code is not reported | KILLED: 11 failed, 68 passed |
| Y8 | `src/agent/discovery.ts` | A pending transition makes the task not ready | KILLED: 6 failed, 73 passed |

**The Y3 recheck by hand (call #14).** The reviewer copied `src/execution.ts` aside, applied Y3 under an assertion of exactly one match, and ran test S of `q1-readiness`. Under the mutant the `discover + act` assertion failed (`expected true to be false`), so the probe kills Y3. The file was restored and `git status --short` showed only the untracked probes.

### Regression (calls #9, #12 and #14)

- **Local authority suite** at the reviewed head: 40 files, 417 passed and 3 skipped.
- **Exact-head CI** (run 47222004895, jobs read through the API): the per-package totals, including authority 417 + 3 skipped, composer-core 937 and Composer 859; the independent agent's 8 journeys and 190/190 checks; the default artifact clean of 76 markers; the validators (MCP 146 and 1 not-applicable, A2UI 166, AG-UI 128, all controls caught).
- **The reviewer's own run at the head:** the independent agent's 8 journeys and 190/190 checks, and the same validator counts on the fresh transcripts.

## Not recoverable

These existed only in the review session's scratch directory. None is reconstructed or substituted.

- **Logs.** Only the filtered output each command printed is in [evidence.txt](evidence.txt):
  - `q1c4.log` (#7), `q2c4.log` (#9), `c4-mutations.log` (#13) and `authority-test-c4.log` (started in #4; its totals were read in #8 and #9);
  - the CI job logs the reviewer downloaded, `ci-c4-test.log` and `ci-c4-p0.log` (#12). GitHub may still serve them for job ids 144666406623 and 144666405867, but they are not in the transcript.
- **The reviewer's own interop run:** `$S/interop-out-c4/`, its result and transcripts. Only the summary lines are recorded (#14).
- **`$S/execution.c4.orig`,** the Y3 recheck's backup of a repository file.
- **Output the commands filtered out,** for example passing lines hidden by `grep`. Only what was printed is recorded.

## Credentials and personal details

- No bearer token or other credential value appears in the turn. Nothing was redacted.
- The probes create synthetic credentials through the project's own test helpers.
- Names in the output are the project's synthetic fixtures.

## Ambiguities

- **The first `q1-readiness` run's failure** (call #7) was the reviewer's own test-S expectation, before the 00:35:07 edit. It is not a failure of the PR's tests. Tests T, P and R passed in that first run and were not rerun after the edit, which touches only test S and the imports.
- **The completed epoch change in workerd** did not run (above). The report states the limitation itself.
- **Exit code 1 in call #1.** The first command's output begins `Exit code 1`. The rest of that output shows the fetch, the worktree at `cdaf31c` and the diff listing as expected. The transcript does not show which part of the compound command returned 1.
