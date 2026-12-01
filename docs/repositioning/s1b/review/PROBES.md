# The reviewers' probes: provenance

These files are evidence from the two independent security reviews of S1a and S1b. They are not part of the authority's test suite. Each was written to be copied into `apps/authority/probes/` and run there with `pnpm vitest run`; none runs in CI.

## First review ([REVIEW.md](REVIEW.md)), at S1b `19d7f70`

| File | State |
|---|---|
| `artifact.probe.test.ts` | As delivered with the first review |
| `lifecycle.probe.test.ts` | As delivered with the first review |
| `o2.probe.test.ts` | As delivered with the first review |
| `auth-privacy.probe.test.ts` | **The reviewer's final version, recovered** (below). It replaces the intermediate copy preserved earlier, whose canary block failed during setup |

## Follow-up review ([FOLLOW-UP.md](FOLLOW-UP.md)), at S1b `c0a9dce`

| File | What it probes |
|---|---|
| `r-directory.probe.test.ts` | B2 (stamp, age and in-flight requests) and B3/B4 (directory transactions), 12 tests |
| `r-toolchain.probe.test.ts` | B1: the A → B → A sequence, build identity, barrier, drain, abandon and the record's guards, 6 tests |
| `r-n1n2-core.probe.test.ts` | N1 (trust root and key cache), N2 (replacement attempts in workerd's SQLite and Node's), and the object's commit-time checks, 7 tests |

## How the files were recovered

The reviewers' files lived only in the review session's scratch container. They were rebuilt from that session's own transcript, which is still accessible:

- **`auth-privacy.probe.test.ts`.** During the follow-up review, the reviewer diffed their final version against the copy then preserved in this directory. The diff names three lines (206, 212 and 229). The preserved copy matched the diff's right-hand side exactly. Applying the left-hand side produced the final version.
- **The three follow-up probes.** Each was written whole in one shell command (a heredoc) and then changed by plain string replacements, also in the transcript. The rebuild extracts each heredoc and applies the same replacements in order, with the reviewer's own uniqueness checks. A separate transcript command that temporarily mutated `src/` for a mutation check (and restored it) does not affect the probes.

## Verification of the recovery

Rerun on 2026-12-01 at `c0a9dce`, the accepted S1b head, by copying each file into `apps/authority/probes/`, then removing it:

- **`auth-privacy.probe.test.ts`**, with the reviewer's filter (`-t "AUTH: token|PRIV-1"`): 9 passed and 2 skipped, exactly as in the review transcript.
  - All 28 canary positions appear with the same status codes, and the log keys are identical.
  - These are the "28 canary positions with no echo" that FOLLOW-UP.md reports.
  - One line can differ between runs: which of two concurrent first sign-ins sees the tenant. It was `[0, 1]` in the review and `[1, 0]` here. In both runs, exactly one subject sees it.
- **The follow-up probes:** 25 of 25 pass (12, 6 and 7), consistent with the follow-up review's findings. Output: [followup-probe-results.txt](followup-probe-results.txt).

## A limitation in the follow-up probes

One case in `r-n1n2-core.probe.test.ts` does not exercise what its label says.
- **The case:** "toolchain epoch lowered by UPDATE OR REPLACE of the key", in the `META` list.
- **What it runs:** only `INSERT INTO meta (key, value) VALUES ('scratch', '1')`. That adds an unrelated row; it never runs `UPDATE OR REPLACE` and never lowers the epoch.
- **What its result means:** its "accepted" in `followup-probe-results.txt` shows only that the unrelated insert succeeded.
- **The recovery is faithful:** the reviewer's own command in the transcript has the identical line, so it is kept unchanged.
- **The finding still stands.** The follow-up review's observation that object `meta` rows are guarded only against a lowering `UPDATE` rests on the other three `META` cases, which do run their operations and were each accepted:
  - lowering by `INSERT OR REPLACE`;
  - `DELETE` of the epoch row;
  - rewriting the project binding.
- **Where it is carried:** object metadata replacement protection is a pre-deployment requirement (decision 149).

The three probes the reviewer adapted for their own rerun (`o-artifact`, `o-auth-privacy` and `o-lifecycle`) are not kept: they were shimmed copies of the files above.
