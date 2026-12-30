# PR #207: the owner's dispositions after CI run 52505885283 (29 December 2026)

Kept outside the repository until committing them is separately authorized.

| | |
|---|---|
| Rerun | **Exactly one**, of the failed `test` job of run 52505885283, on the unchanged head `eeebc8e1`. If it passes: report both attempts and stop at independent acceptance. If it fails: preserve everything and stop. No further rerun or correction |
| **RO-2** | Recorded as its **seventh documented occurrence, the fourth in CI** (the second at A2UI 1.0). **Its cause remains unresolved.** It remains the first reliability investigation in A8. A passing rerun does not resolve it |
| The dashboard-only rollback limitation, as expanded | **Accepted solely as an unsupported shutdown procedure.** The authoritative shutdown is recorded durably in the ledger, including when no participant session is open |
| The rollback rehearsal on Cloudflare itself | **Mandatory before any paid model call**; no cost |
| Not to be changed | The application, tests, assertions, thresholds, retries, workflows, the branch |
| Not authorized | A merge, a deployment, provisioning, activation, model costs, A8, promotion of the experimental UI to public production |

## Confirmed before the rerun

| | |
|---|---|
| Candidate | `eeebc8e1e4545e32be9bad49c81217a2c3b06c9a`, tree `0c51244573bdd58158da604f53283b120032d6eb`; draft, open |
| Baseline | `main` `92c73fa24ad71c8b0edda37e137b8698c1d3bcd3`, tree `1eb2e78e3f0032b0d55a209dac51b60045bdc150` |
| Merge tested in attempt 1, and still current | `18443c16a52bcd4939af1f96ad8ab14c6246b695`, of those two; its tree is the candidate's |
| The owner's artifact, 18145304666 | 7,638 bytes, SHA-256 `9520c6455687dbe053e9472a2d1b29297b51a00a6f0744e402665631e65c111e`: GitHub's digest |
| What it shows | The page after the failure: "Ask again" has the focus, "Could use now · 4" is listed. As at the sixth occurrence. It cannot tell words that never appeared from words too brief to be sampled |

## A shutdown with no session open

`close` without a code records the shutdown whether or not a session is open (`ledger.mjs`, `close`; its test: "it needs no other version"). Tried once more on
29 December in the local runtime, with the unchanged code (`no-session-probe.mjs`): closed with nobody's session open, then the version that was on restored inside
its window. The ledger kept the shutdown, hosted AI stayed off, three attempts to open a session were refused as `shut-down`, and no provider was called.
On Cloudflare itself this is still to be shown by the rehearsal.

## The rerun

Requested once, 29 December 2026, 14:14:29 UTC. Attempt 2, job `test` 162551287309. **Result: failed**, at 16:23:03 UTC, on another test. Nothing was rerun or changed after it.

| | Attempt 1 (162439276401) | Attempt 2 (162551287309) |
|---|---|---|
| Merge tested | `18443c16` | the same |
| Unit tests; interoperability | passed | 4,942; 4 of 4 |
| Page tests: main site; public Composer; agent | 111 (4 skipped); 294; 91 | the same |
| Experimental page tests | **1 failed**, 2,317 passed, 5 skipped | **1 failed**, 2,317 passed, 5 skipped |
| The test that failed | **RO-2**, `composer-v6d.spec.ts:102`, A2UI 1.0 | **Q2**, `composer-confirmations.spec.ts:142`, "Discard the outline" pinched to 3, A2UI 1.0 |
| The other of the two | passed | passed |
| Local-only build and isolation; local-only and real-agent page tests | not run | not run |
| Playwright artifact | 18145304666, kept here, digest verified | 18161319856, `sha256:2be89bb3d7aa70594133b475af933a4975d9b986e9556a23ed5a1bab4da1ae66`. supplied by the owner on 29 December, kept here, digest verified |

`protocol-p0` passed in attempt 1 and was not run again.

## Q2 in attempt 2

**A known, unexplained failure, seen before in run 52037814039** (27 December, both A2UI versions; CONFIRMATION-DIALOGS.md, section 18.2), and assigned to A8. The
test pressed none of its six places. Nothing acted wrongly. The test, its helpers and the outline's page are the same as `main`'s.

The diagnosis added after that failure spoke for the first time (`q2-diagnosis.txt`), the same six times:

- The outline's panel (`bw-stage`) is scrolled to 0, of 1,479 px in 695. "Discard" is at 1,500 px, below what is seen.
- The focus is on the outline's heading. The test's set-up had scrolled the panel to the button and taken the focus from everything.

**A likely reading, not established:** the application gave the outline's heading the focus late, after the test's scroll, and that returned the panel to its top. The test moves
only the page after that, never the panel, so it cannot reach the button. Nothing was run to test this. It says nothing of whether a person
could meet it.

## The Q2 investigation

Authorized by the owner on 29 December 2026, read-only, on `eeebc8e1` and `92c73fa2`. Report and evidence: `q2-investigation/`. The cause is established: a race in the
test's set-up, inherited from `main`. The "likely reading" above is confirmed. No correction is made. RO-2 is untouched: unresolved, and first in A8.

## Q2 corrected locally, and RO-2 investigated (29 December 2026, later)

The owner accepted Q2's cause and authorized the two test waits as one local commit, not pushed: `70b9ed31`, kept in `q2-commit/` as a patch and a bundle. The owner also
brought RO-2's investigation forward, ahead of A8, read-only. Report and evidence: `ro2-investigation/`. Its cause is established: the test does not wait for its own sampler, and the
state it looks for lasts 5 to 22 ms. Inherited from `main`. **A correction was tried in scratch only and needs the owner's separate approval.**

`run-52505885283-attempt-1/SHA256SUMS` was made again: its README had been added to after the first list. GitHub's own files there are unchanged.

## RO-2 corrected, and one push authorized (29 December 2026, later still)

The owner accepted RO-2's findings and authorized the correction of its one test, its records and **one consolidated push of both corrections, starting exactly one new CI run**. Commits: `70b9ed31` (Q2) and
`fd2e5dc7` (RO-2), kept in `ro2-commit/` as a patch and a bundle, with the runs that verify the correction. If the run passes: stop at independent acceptance. If it fails: preserve everything and stop.
Q2 and RO-2 stay open until accepted, merged and verified.

## The new run passed (29 December 2026, 22:14:53 UTC)

Run 52601665076, attempt 1, head `fd2e5dc7`, tested merge `4080684e` onto `main` `92c73fa2`: **every step passed**, with no retry. Records and full logs: `run-52601665076-attempt-1/`. Stopped at independent acceptance.
