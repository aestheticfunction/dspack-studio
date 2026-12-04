<!-- Preserved verbatim from the independent review session ("S1a/S1b security review", session_013DBMAe1e45qadxQ3KRpA62), 2026-12-04: its final diff-only review of the S3 readiness correction (PR #161), as delivered at 00:40:54 UTC; the turn ended at 00:40:56 (result event 3f28765b-60fa-48cd-bc75-c8372db8ab00). It reviewed the exact head cdaf31c429b1c4e1599cc4b695d1b71c5ae1ba2b (base f3c1f2a048d078fe5b630d792e25fae8fa463619). The request that started it is REQUEST.md; its probe files are in probes/, rebuilt from that session's own transcript (PROVENANCE.md). The paths at the end are the review session's scratch directory, which this repository cannot reach. Nothing below this comment is changed: the report is the rest of this file, 5736 bytes without a final newline, sha256 37809553b0639b07efa1edfa35d319ace768930ea4097ae7ff215cb2032d2e6a. -->

# Final diff-only review: S3 readiness correction (PR #161)

**Decision: ACCEPT.** The targeted correction holds, and I recommend final S3 acceptance.

**Reviewed head:** `cdaf31c429b1c4e1599cc4b695d1b71c5ae1ba2b` (base `f3c1f2a`), unchanged when I finished. The PR is open, draft and unmerged. CI run 47222004895 succeeded on this exact head at its first attempt.

## Pending-transition condition: closed

- **During a pending transition**, a fully scoped credential's otherwise executable task returns `ready: true`, `executable: false`, `code: "authority-unavailable"`, `session: null`. I reproduced this on the Node core and, with a real transition in the directory, in workerd.
- **Reads continue:** the composition list, reference check, task declarations and MCP `server/discover` all answer while the transition is pending.
- **The session barrier is unchanged:** opening the session discovered before the transition is refused `authority-unavailable` (503).
- **Abandoning restores eligibility only where authority still stands.** The same session body comes back and opens. A publication revoked during the transition stays gone afterwards (`none`).
- **A completed epoch change revives nothing:** the list is empty, the task is `none`, and the earlier references are `not-published`. This is Node-core evidence only; my workerd attempt at a completed change did not run.

## Credential scopes: correct

`scopesFor` returns `session` and `act` for both tasks. That matches the routes: opening, surfaces, tools and reads need `session`; every action, including the first non-consequential one, needs `act`.

| Credential | Readiness | What it can actually do |
|---|---|---|
| `discover` | `forbidden`, no session | Session open refused |
| `discover` + `session` | `forbidden`, no session | Opens a session; first action refused |
| `discover` + `act` | `forbidden`, no session | Session open refused |
| all three | executable, session body | Session opens; reservation accepted |

Every credential still reads the full list, the task declarations and each step's resolution. Scopes are read from the credential's row inside the commit; a credential revoked during preparation gets `unauthenticated`. The transition is read from the request's principal, the same state the session route uses.

## HTTP and MCP consistency

- **Precedence** held across all sixteen combinations of step failure, missing contract, missing scope and pending transition: structural code first, then `no-confirmation-contract`, `forbidden`, `authority-unavailable`.
- **No session body** appeared in any non-executable answer; the fully eligible answer's body opened a session for both tasks.
- **Equivalence in workerd:** MCP's structured result equalled the HTTP result for five credentials, both A2UI versions, in steady, pending and abandoned states. Four credentials were checked on both tasks; the fifth (no reviewed contract, discover only) on the hotel task only. The no-contract credentials reported `no-confirmation-contract` even during the transition.

## Damaged-publication regression

The two new tests are sound. Each leaves the record in place and unrevoked (one with another epoch, one citing another approval) and asserts the version is not listed, its reference check is `ineligible`, and the task is not ready. Replacing the standing check with row existence fails exactly those two tests.

## Focused mutation evidence

I ran eight controls of my own against the three S3 test files; seven were killed. That covers the transition read, the scope read, both precedence swaps, row existence, the stopping code, and misreporting `ready`.

The one survivor removes `session` from the required scopes. No test uses a credential with `act` but not `session`, so the tests cannot see it. The source is correct: my probe shows that credential answered `forbidden`, and the same probe fails under the mutant. This is a small test gap, not a defect.

The recorded R1–R5 and the updated M4 pattern are reasonable; I did not rerun them as written.

## Regression

- **Suite:** 417 passed, 3 gated skipped, in CI and locally. The other package totals are unchanged (composer-core 937, Composer 859).
- **Independent agent:** 8 journeys, 190 of 190 checks, in CI and in my own run at this head.
- **Validators:** MCP 146 and 1 not-applicable, A2UI 166, AG-UI 128, all controls caught, in the CI step output and on my fresh transcripts.
- **Untouched:** the committed interop evidence, the agent, the packages and Composer are not in the diff.
- **Edited existing tests:** I read the `s3-discovery` edits, which only switch credentials to full scope.
- **`PINS.md`** now records the empty `requested` value as a deviation.

## Merge blockers

None demonstrated.

## Deferred, unchanged

The items you listed stay as separate deployment-hardening or maintenance work, along with every earlier S2b and S3 prerequisite. Readiness remains advice at the request, not a reservation.

## Readiness

S3 is ready for final integration. I have not started any subsequent milestone.

No tracked files were modified; every mutation was restored.

Evidence is in `/tmp/claude-0/-home-user/28770dab-54ea-5a39-8a72-13428763122b/scratchpad`:
- `/tmp/claude-0/-home-user/28770dab-54ea-5a39-8a72-13428763122b/scratchpad/c4/apps/authority/review6/` (probe sources)
- `/tmp/claude-0/-home-user/28770dab-54ea-5a39-8a72-13428763122b/scratchpad/q1c4.log`
- `/tmp/claude-0/-home-user/28770dab-54ea-5a39-8a72-13428763122b/scratchpad/q2c4.log`
- `/tmp/claude-0/-home-user/28770dab-54ea-5a39-8a72-13428763122b/scratchpad/c4-mutations.log`
- `/tmp/claude-0/-home-user/28770dab-54ea-5a39-8a72-13428763122b/scratchpad/interop-out-c4/` (my run's result and transcripts)