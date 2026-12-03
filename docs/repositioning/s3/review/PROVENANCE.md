# The independent S3 review: provenance

These files preserve the independent review of S3, [aestheticfunction/dspack-studio#161](https://github.com/aestheticfunction/dspack-studio/pull/161), at head `f7ef2c3b4ded81652ef19fc5683c225dbf74431f` (base `f3c1f2a048d078fe5b630d792e25fae8fa463619`). The review's decision was **ACCEPT WITH CONDITIONS** ([REVIEW.md](REVIEW.md)).

Nothing here is part of any test suite, and no CI runs it. Everything was rebuilt from the review session's transcript. The reviewer's scratch directory is not reachable from here.

## Where it comes from

- **Session:** `session_013DBMAe1e45qadxQ3KRpA62`, titled "S1a/S1b security review". It is the same session that wrote the S2b reviews.
- **The S3 turn:** one turn.
  - **Start:** the human message at **2026-12-03T21:33:18.940262Z** (user event `f27b77d6-9da6-41b5-ba8a-9309a18539e8`), kept verbatim in [REQUEST.md](REQUEST.md).
  - **Final report:** assistant text at 21:53:39.079560Z (event `f0b3aa34-f3ad-4fdc-a947-e7898cf6f8f1`).
  - **End:** result event `22f0c34c-b9ba-41ae-b59b-d8cfd58ad1b9` at **2026-12-03T21:53:41.208488Z**.
- **What happened in the turn:**
  - 60 tool calls: 59 Bash and 1 Read of an image. No subagents.
  - Three short progress messages, quoted at the end of this file.
  - The final report.
- **No other S3 turn:**
  - Before: the previous turn ended at 19:22:00 with the final S2b review (PR #160). The session recorded no conversation events between then and 21:33:18. Turn results read back to 12:06:56 that day are S2b reviews (12:06:56, 16:37:01, 19:22:00) or local settings commands. Turns before that were not read one by one; they come before the S2b acceptance, and S3 is built on that acceptance.
  - After: the result event `22f0c34c…` was the newest event in the session when it was read.
  - So there is no earlier S3 report, and no `REVIEW-earlier-*.md`.
- **The quoted summary:** the sentence "S3 is ready for integration once the transition condition is fixed or explicitly accepted; CI is green on f7ef2c3b." is not in the transcript. It is the session's own post-turn summary (`post_turn_summary.recent_action`, read with `get_session`). The report says the same thing in its "Readiness" and opening sections.

## The report

- **[REVIEW.md](REVIEW.md)** is the final assistant text, byte for byte: 10,053 bytes, with no trailing newline. In the
  repository it follows a one-line provenance comment and a blank line; the hash below is of the report after them.
- **The result event's `result` text is identical to it,** so only one copy is kept.
- **SHA-256:** `feaba298e22f2617045ce56a04056ee896d6bfadcf172d9a62e449e07287a6d2`.

## The request

- **[REQUEST.md](REQUEST.md)** holds the human message verbatim, between two marker comments: 12,901 bytes.
- **SHA-256 of the message text:** `7121af6ac5f5eba5d79113eff3f2dd2e0924d4f2039836c9df94a24e8deed02d`.

## How the probes were rebuilt

`$S` below is the review session's scratch directory, `/tmp/claude-0/-home-user/28770dab-54ea-5a39-8a72-13428763122b/scratchpad`. `$S/c3` is its detached worktree of the reviewed head.

- **Heredoc files.** Each is the exact body of the quoted heredoc (`cat > file <<'EOF'`) that created it: the lines between the heredoc line and the first line that is exactly `EOF`, each ending in a newline, as bash writes them.
- **Recorded edits.** Edits were made only through `python3 - <<'EOF'` string replacements. They were applied here by running the recorded Python unchanged, in order, against the rebuilt file. Every edit applied exactly:
  - each `assert old in s` held;
  - for the one replacement without an assert (21:50:46, the import line), the original line was checked to occur exactly once.
- **Versions.** Each version that ran is kept, the earlier ones in `probes/superseded/`, named by the time they were written (HHMMSS, UTC).
- **The derived script** `p0-setup-trimmed.sh` was rebuilt by running the reviewer's three commands on `docs/repositioning/protocol-check/p0/setup.sh` at `f7ef2c3`:
  - `awk` to the line `# 4. Dart SDK`;
  - `echo >>` of one line;
  - `sed -i` of the `HERE=` line, with `$S` set to the reviewer's path.
  - Checks: that file is unchanged in the S3 diff (SHA-256 `161bde1d532e77260f51754ce270203e69ed2760820b94291edd3dc8d2699aac`). The review session printed the file in full at 21:35:30, and that output begins with exactly these bytes. The rebuilt line 11 equals the `grep -n "^HERE"` output the review recorded at 21:36:33.

### Files

| File | Created (UTC) and where | Method | Later edits | SHA-256 |
|---|---|---|---|---|
| `p0-setup-trimmed.sh` | 21:35:38, `$S/` | Derived (above) | None | `51bb386c2a1e7b455286c27da7dce399384f3cc677047dc8a9400d66dfb1fefb` |
| `d1-discovery.probe.test.ts` | 21:42:12, `$S/c3/apps/authority/review5/` | Heredoc | None | `7fe4eb324721137d1010da9f688137910ed303e3ef87c037dacd71f614100137` |
| `d2-lifecycle.probe.test.ts` | 21:42:43, `review5/` | Heredoc | None | `e0f45157153f333f3a4da026bc0a4852ed246e9360a0697679202ec2076bfa92` |
| `n1-races.probe.test.ts` | 21:43:18, `review5/` | Heredoc | 21:43:32 and 21:43:41 (below) | `e84fdfcc99bb6be54642a82020deff491e52b4276a20ff36fb29a4798be1f2c3` |
| `m1-mcp.probe.test.ts` | 21:44:47, `review5/` | Heredoc | None | `a726c1d39aa753ed633da1d2d58956f759b55b0a4ea3c1dbc278a0c53dadf284` |
| `zz-compat.probe.test.ts` | 21:46:30, `$S/`, copied into `$S/c3/packages/composer-core/src/discovery/` for the run and deleted there after it | Heredoc, the third write of this name | None; superseded versions below | `b55402f09d82c05ebcba924ebad8784113bb49f698daf098e3179a7dc2a8ae63` |
| `c3-mutations.py` | 21:46:55, `$S/` | Heredoc | None | `8aa26ee66ac0a11c8bece9a057d157e8d2f3ae844a481f7786a2c7ae51a5dccc` |
| `d3-void.probe.test.ts` | 21:50:21, `review5/` | Heredoc | 21:50:46 (below) | `6b83d127b7ccad92528eae299bdc1e941a2c4c6430901883ad4168ff0c86bd0e` |
| `n2-void.probe.test.ts` | 21:51:13, `review5/` | Heredoc | None | `ada3b9671854d55a12c9910326b5ef4e59835bb0cdf0595e9f592599b7322cce` |
| `h1-order.probe.test.ts` | 21:51:57, `review5/` | Heredoc | None | `8a77f6209e3a2aa488e3e65573914711635169e69f77565252d185b121cd7046` |
| `drive.cjs` | 21:52:51, `$S/agent-renderer/` | Heredoc | None | `e42e05bf8dd548e438c4f2e55d5b868238d1ab3533b7eacec53b33503875fb6e` |
| `superseded/214318-n1-races.probe.test.ts` | 21:43:18 | Heredoc, as created; ran at 21:43:20 | — | `20a9b17423494d837afd9f81ed461d1e2af151226671da6ddbfef4976475643c` |
| `superseded/214332-n1-races.probe.test.ts` | 21:43:32 | After the first edit; ran at 21:43:35 | — | `1398ab640436d54c90310f91704f3877d7680c55093a4c3a67af32c646a12a1c` |
| `superseded/214541-zz-compat.probe.test.ts` | 21:45:41, `src/discovery/` of composer-core | Heredoc; failed to load, then deleted by the reviewer | — | `1dee03cad160cb49e32cfd5d39db2b1d6bce9a729367f1c3393101803e60be2f` |
| `superseded/214605-zz-compat.probe.test.ts` | 21:46:05, same place | Heredoc; failed (`TypeError … 'steps'`), then deleted | — | `a7824d6e7a1c291fd83f13ba254eb74a071d91f44e09b690d19308e6570ba0ba` |
| `superseded/215021-d3-void.probe.test.ts` | 21:50:21 | Heredoc, as created; ran at 21:50:24 | — | `f650aedd0aaf222bb277ad0fad9a184019ca7d91cc16799a1e1d601d4e6d9d6f` |

### The edits

- **`n1-races`, 21:43:32.** The change `"toolchain epoch superseded": (s) => s.setEpoch(2),` became two lines:
  - a comment;
  - `"toolchain epoch superseded (and observed through another request)"`, which sets the epoch and then makes another credential's `discovery-tasks` read.
- **`n1-races`, 21:43:41.** `expect(overtaken, …).toBe(next);` became a conditional: for the toolchain change, the overtaken answer is expected to be `'{"code":"authority-unavailable"}'`.
- **`d3-void`, 21:50:46.** Two changes:
  - `hotelResultsV3` and `upload` were added to the `../test/s2b` import;
  - three lines were inserted before `let reapproved = "";`. They upload hotel-results v6 and approve it in 1.0, so the project's generation moves before the reapproval.

The changes between the three `zz-compat` versions:
- **First to second:** the sidecar import went from `@dspack-studio/contracts/astryx.compositions.json` to `../../../contracts/astryx.compositions.json`, and two doc comments were dropped.
- **Second to third:** `HOTEL_TASK.contract.steps` became `(HOTEL_TASK as Json).steps`, and the same for `ESTIMATE_TASK`.

### Where each probe ran and what it needs

All of them need the tree at `f7ef2c3`. Each imported helper was checked to exist there.

| File | Ran from, and how | Runtime | Needs |
|---|---|---|---|
| `d1-discovery`, `d2-lifecycle`, `m1-mcp`, `d3-void`, `h1-order` | `apps/authority/review5/`. Run from `apps/authority` with `npx vitest run review5/<file>` | Local Worker runtime (`execWorld`) | `../test/s1c`, `../test/s2b`, `../test/s3`, `../test/world`; `m1` also `../test/harness`. `d3-void` reads `TAG` (default `REVIEWED`) |
| `n1-races`, `n2-void` | Same place and command | Node core (`realEngine`) | `../src/engine`, `../test/core`, `../test/s2b-core`. `n2-void` reads `TAG`, and drops the `publications` table's triggers in its own temporary database |
| `zz-compat` | Copied into `packages/composer-core/src/discovery/`. Run there with `npx vitest run src/discovery/zz-compat.probe.test.ts`, then deleted | Node | `../../../contracts/astryx.compositions.json`, `../compositions/expand`, `../compositions/schema`, `../tasks`, `./index`. It holds copies of the base's description and step-check code |
| `c3-mutations.py` | `cd apps/authority && python3 $S/c3-mutations.py $S/c3/apps/authority [K1 …]`, in the background, writing `$S/c3-mutations.log` | Python driving vitest | It runs `test/s3-discovery.test.ts test/s3-mcp.test.ts test/s3-core.test.ts` (67 tests) for each mutant |
| `drive.cjs` | `$S/agent-renderer/`, after `node e2e/authority-agent/build.mjs $S/agent-renderer` built the agent's renderer page there. Run with `node drive.cjs $S/interop-out/transcripts` | Node, Playwright, Chromium | The built `index.html` and `bundle.js` beside it, whose page defines `window.__ready`, `renderSurface`, `inspect` and `outbound` (`e2e/authority-agent/renderer/page.js`). `playwright` resolvable by `require`. The transcripts from the reviewer's own interop run (21:38:05), which are not recoverable |
| `p0-setup-trimmed.sh` | `bash $S/p0-setup-trimmed.sh $S/p0work` (log `$S/p0-setup.log`, `exit 0`) | bash | `HERE` is the reviewer's worktree path, so it reads `pin.json` there. It needs git, python3, node, npm and network access to clone the pinned A2UI and MCP repositories and install the PyPI and npm packages. Step 4 (Dart) is removed |

## Mutation controls

### `c3-mutations.py`: twelve targeted mutants

Started at 21:46:55. The log was read complete at 21:49:42 (call #47 in [evidence.txt](evidence.txt)).

For each mutant, the script:
- checks that the original text occurs exactly once (none was reported `NOT APPLIED`);
- copies the file to `<file>.orig`;
- writes the mutant and runs the 67 S3 tests;
- moves the original back in a `finally`.

The log ends `exit 0`, followed by the `git status --short` the run appended: only `?? apps/authority/review5/`, the untracked probes. No tracked file was left changed.

| Id | File | Change | Restored | Outcome |
|---|---|---|---|---|
| K1 | `src/agent/discovery.ts` | The commit's publication query no longer filters on `audience_id` | Yes | KILLED: 1 failed, 66 passed (67) |
| K2 | `src/agent/discovery.ts` | `pubs.some((pub) => …publicationState(…) === "live")` became `pubs.length > 0` | Yes | **SURVIVED**: 67 passed |
| K3 | `src/agent/discovery.ts` | The commit returns what preparation read (`if (prepared.length >= 0) return prepared;`) | Yes | KILLED: 5 failed, 62 passed |
| K4 | `src/agent/discovery.ts` | The `altered` refusal for a hash mismatch was removed | Yes | KILLED: 3 failed, 64 passed |
| K5 | `src/agent/discovery.ts` | `executable = ready && confirmation === "reviewed"` became `executable = ready` | Yes | KILLED: 1 failed, 66 passed |
| K6 | `src/agent/discovery.ts` | The list's `!p.privateInput && !p.unsafe` filter was removed | Yes | KILLED: 1 failed, 66 passed |
| K7 | `src/agent/discovery.ts` | The reference check authenticates with scope `null` instead of `"discover"` | Yes | **SURVIVED**: 67 passed |
| K8 | `src/agent/discovery.ts` | The reference check no longer matches `p.protocol === b.protocolVersion` | Yes | **SURVIVED**: 67 passed |
| K9 | `src/agent/mcp.ts` | The unsupported-revision error repeats `requested` instead of `""` | Yes | KILLED: 1 failed, 66 passed |
| K10 | `src/execution.ts` | MCP completeness's `discover` scope check was removed | Yes | KILLED: 1 failed, 66 passed |
| K11 | `src/agent/mcp.ts` | The protocol header and body mismatch check was removed | Yes | KILLED: 1 failed, 66 passed |
| K12 | `src/agent/mcp.ts` | Refusals name the unknown argument fields | Yes | KILLED: 2 failed, 65 passed |

The report counts these as twelve controls: nine killed and three survived (K2, K7 and K8).

The command that read the log cut each line at 330 characters, so some of the recorded failing-test names are truncated (K4's, for example). The full log is not recoverable.

### The K2 recheck by hand

This was call #53, 21:51:13 to 21:51:17.

**Steps:**
1. The reviewer copied `src/agent/discovery.ts` to `$S/discovery.ts.orig`.
2. Python applied K2's change, asserting exactly one match.
3. `n2-void` ran with `TAG=MUTANT-K2`; it had run with `TAG=REVIEWED` first.
4. The file was restored with `cp $S/discovery.ts.orig src/agent/discovery.ts`.
5. `git status --short` afterwards showed only `?? apps/authority/review5/`.

**Outcome:**
- **Setting up the state:** storage refuses the change to the row ("a publication is revoked once, and nothing else changes"). The probe dropped the trigger to make a row that is unrevoked and of another epoch.
- **Reviewed source:** discovery offers only `hotel-search@2`, and the task is `executable: false`, code `none`.
- **Mutant:** discovery offers `hotel-results@3,hotel-search@2`, and the task is `executable: true`.
- **Both:** the session route refuses `not-published`.

### Other temporary changes to the worktree

These were not mutations:
- `zz-compat.probe.test.ts` was placed in `packages/composer-core/src/discovery/` for each of its three runs and deleted after each.
- `apps/authority/review5/` stayed as an untracked directory.

The final check (#60) shows that `confirmation-contracts.ts`, `lifecycle.test.ts` and `harness.ts` are unchanged between base and head.

## Rendering evidence

- **Rendered text (recoverable).** At 21:52:51 (#58), the reviewer built the agent's renderer page and drove it with `drive.cjs` on the four confirmation surfaces from their own interop run. That covers 1.0 and 0.9.1, for both reserve-hotel and convert-estimate, each with the four faults. The full textual output is in [evidence.txt](evidence.txt) under #58: the label-value pairs, dialog text, buttons, the emitted action message and each fault's result.
- **One screenshot (recoverable as displayed).** `drive.cjs` wrote `1.0-reserve-hotel.png` and `0.9.1-convert-estimate.png`. The reviewer viewed only the first, with the Read tool at 21:52:56 (#59).
  - The transcript holds the image as that tool returned it: a PNG of 138,367 bytes, 1332 × 1210.
  - It is saved as [render/1.0-reserve-hotel.png](render/1.0-reserve-hotel.png), SHA-256 `a2b8c255d7ca5d043aeaeff55f69ea6f23cc548a98ff52f7440cb0b2faf79e9f`.
  - It shows the "Review your reservation" confirmation for Casa do Rio, with the dialog and its two buttons.
  - The file itself was on the reviewer's disk. Whether that file is byte-identical to what the Read tool returned cannot be verified from here.
- **`0.9.1-convert-estimate.png`** was never viewed. It is not recoverable.

## Not recoverable

These existed only in the review session's scratch directory, or in output the transcript does not hold in full. None is reconstructed or substituted.

- **Logs.** Only the filtered output each command printed is in [evidence.txt](evidence.txt):
  - `c3-install.log` (#9), `authority-test-c3.log` (#14 and #15) and `p0-setup.log` (#15);
  - `interop.log` (#18), `d1.log` (#29), `m1.log` (#38) and `c3-mutations.log` (#47).
- **The CI job logs the reviewer downloaded:** `ci-s3-test-attempt1.log`, `ci-s3-test-attempt2.log` and `ci-s3-p0-attempt2.log`. Only the reviewer's filtered views are in #10 to #13. GitHub may still serve them for job ids 144591144188, 144595232224 and 144595236423, but they are not in the transcript.
- **The reviewer's own interop run:** `$S/interop-out/result.json` and its ten transcripts. Only the command summaries are recorded (#18, #19 and #58).
- **The built renderer page:** `$S/agent-renderer/index.html` and `bundle.js`, plus the unviewed screenshot `0.9.1-convert-estimate.png`.
- **The validator work directory** `$S/p0work`: the pinned upstream checkouts, the Python venv and the npm packages.
- **Unaltered copies, not included:**
  - `$S/mcp-streamable-http.mdx`, `mcp-discover.mdx`, `mcp-versioning.mdx` and `mcp-basic.mdx` copy pages of the upstream MCP specification at the pinned commit (only its prefix `1f91d4918d3a` is shown). They are not reproduced here.
  - `$S/discovery.ts.orig` is the K2 recheck's backup of a repository file.
- **Output the probes produced but their commands filtered out,** for example the passing lines of `n1-races` hidden by `grep -v` at 21:43:44. Only what was printed is recorded.

## Credentials and personal details

- No bearer token or other credential value appears in the turn. The transcript was scanned for bearer values, GitHub and Anthropic tokens, `afc_` credentials, JWTs and AWS keys. Nothing was redacted.
- The probes build `afc_` followed by 32 zeros, a dot and 43 `A`s as a deliberately unknown, synthetic credential. It is kept as written.
- Names such as "Avery Lindqvist" are the project's synthetic fixtures.

## Ambiguities

- **The summary sentence.** The sentence quoted in the request for this recovery comes from the session's post-turn summary, not from the transcript (see above).
- **The screenshot.** Byte identity with the reviewer's file cannot be verified (see above).
- **`n1-races` tests that did not run again.** Its "pending transition" and "audit" tests ran only once, at 21:43:20, against the as-created version. The two later edits do not touch them, and the later runs used `-t "each change"`. The evidence for those tests is the first run's output.
- **`m1-mcp`'s failing assertion.** `m1-mcp` finished with 1 failed and 3 passed: C1 expected one distinct answer for a failed credential and got 2. That is the reviewer's own assertion, and the report records the behaviour as the non-blocking observation "MCP validates before it authenticates". It is not a failure of the PR's tests.
- **The first two `n1-races` runs** failed on the reviewer's own expectations for the toolchain case, before the edits. The edits recorded the observed `authority-unavailable` as expected.

## The turn's progress messages

These are verbatim.

- 21:34:47: "Reading of the S3 implementation is done; now running the suite and the independent-agent demonstration, and pulling the CI logs for both attempts."
- 21:36:36: "Local suite passes (405, 3 gated skipped) and the pinned validators are ready. Running the validators on the committed transcripts, then the independent-agent demonstration itself."
- 21:40:50: "Checking the MCP endpoint against the official 2026-07-28 transport text at the pinned commit before writing my own discovery and MCP probes."
