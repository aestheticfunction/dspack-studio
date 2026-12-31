# Item 9: the owner's decisions, in the candidate (fd2e5dc7) and in the archive's DISPOSITIONS.md, in the order they were taken

Read: `functional/A6-DECISIONS.md` sections 49 to 54, `functional/ROADMAP.md` section 7.72, `functional/A7-CORRECTIONS.md`, `functional/A7-HOSTED-READINESS.md` section 11,
`functional/PILOT-A-OPERATIONS.md` section 7, `functional/PILOT-A-READINESS-CORRECTIONS.md`, the pull request's description, and the archive's `DISPOSITIONS.md`
(SHA-256 dfa6385b…7102, written from before the one rerun of run 52505885283 to after run 52601665076 passed). A later entry supersedes an earlier one.

| # | When (29 Dec unless said) | Decision | In the candidate | Only in the archive | Current or superseded |
|---|---|---|---|---|---|
| 1 | 28 Dec | RO-2: sixth occurrence, cause unresolved, first in A8, test not weakened; the one-tab exception accepted; SW-1 deferred | A6-DECISIONS 49 | | RO-2's part superseded by 7 and 9; the rest current |
| 2 | 28 Dec | A7 accepted, D-1 to D-11; H-1 to H-7 authorized; no provisioning, activation, paid inference | A6-DECISIONS 50; ROADMAP 7.72 | | Current |
| 3 | after run 52419476652 | Ledger-based revocation accepted, subject to independent verification; the rollback gap not accepted; the accounting pause and reserved headroom acceptable; the benchmark's discrepancies reconciled before any paid run | A6-DECISIONS 51 | | Current |
| 4 | the same | Three corrections (the restore's opening under the list's lock; the durable shutdown, with the dashboard-only exception on six conditions; B-1 to B-5); the rehearsal on Cloudflare mandatory and free before any paid inference | A6-DECISIONS 52; A7-CORRECTIONS 1 to 7; PILOT-A-OPERATIONS 7 and 9 | | Current, with 6 below |
| 5 | after run 52505885283 attempt 1 | Exactly one rerun on the unchanged head; RO-2 its seventh occurrence, the fourth in CI, "cause remains unresolved", first in A8 | A6-DECISIONS 54 (first sentence: the seventh occurrence and the one rerun) | The words "its cause remains unresolved … a passing rerun does not resolve it" (DISPOSITIONS, first table) | **Superseded by 9** for the cause. The candidate does not state the superseded position as current |
| 6 | the same | **The dashboard-only rollback limitation "as expanded": accepted solely as an unsupported shutdown procedure; the authoritative shutdown is recorded durably in the ledger, including when no session is open** | The candidate reports the widening as a fact and says it is "documented and not changed" (A7-CORRECTIONS 5, "The accepted exception is wider than it was described when the owner accepted it"; rows 95 and 96 of its table; PILOT-A-OPERATIONS 7) | **The owner's acceptance of the wider exception** (DISPOSITIONS, first table), and the trial of `close` with no session open (`no-session-probe.mjs` and the paragraph "A shutdown with no session open") | **Current, and not yet in the repository.** A reader of the candidate alone finds a wider exception than section 52 accepted and no decision on it |
| 7 | after attempt 2 failed | Q2 "a known, unexplained failure … assigned to A8"; then its investigation, read-only; cause established: a race in the test's set-up, inherited from main | A6-DECISIONS 53; A7-CORRECTIONS 8; a7-corrections-evidence/q2/ | The first reading ("a likely reading, not established") | The first reading superseded by the investigation, which the candidate records |
| 8 | later | Q2's two waits as one local commit, 70b9ed31, not pushed | A6-DECISIONS 53 ("neither a push nor a CI run is authorized with it") | | **Superseded by 9** for the push; section 54 says so ("one consolidated push") |
| 9 | later still | RO-2's cause accepted as established; its one test corrected (fd2e5dc7); semantic state accepted, not a rendered frame; the feedback observation to A8; one consolidated push and exactly one new CI run; Q2 and RO-2 pending formal closure | A6-DECISIONS 54; A7-CORRECTIONS 9; ROADMAP 7.72; a7-corrections-evidence/ro2/ | | Current |
| 10 | 22:14:53 UTC | The new run, 52601665076, passed on its first attempt; stopped at independent acceptance | (the candidate was committed before it) | DISPOSITIONS, last section; `run-52601665076-attempt-1/` | Current, not yet in the repository |

## Places in the candidate that still read as the earlier position

Each was checked for a dated note beside it. All but the last have one.

| Place | What it says | Note beside it |
|---|---|---|
| PILOT-A-READINESS-CORRECTIONS.md 112, 12.4 ("RO-2: unresolved"), 272 | RO-2 unresolved, first in A8 | "Added 29 December 2026 … its cause is established" (114, 185, 272) |
| ROADMAP.md 1443, 1462 | RO-2 and Q2 to A8, cause unresolved | "(cause established on 29 December 2026: A7-CORRECTIONS.md, section 9)" |
| A7-HOSTED-READINESS.md 47 | A8 complete, RO-2's investigation first in it | "(29 December 2026: RO-2 has been investigated ahead of A8 …)" |
| A7-CORRECTIONS.md 309 | "RO-2 is not part of this section. Its cause was not established when this was written" | "(Later the same day: section 9.)" |
| A7-HOSTED-READINESS.md 11.3 | One gap in rollback remains | "Not accepted by the owner, and corrected on 29 December … What is left is the accepted exception" |
| A7-CORRECTIONS.md 5 and PILOT-A-OPERATIONS.md 7 | The exception is wider than what was accepted; "the four points that were authorized say 'while a session is open'" | **None: the acceptance of the wider exception is only in the archive (row 6).** Also: `close` with no session open is the documented, supported way and is tested in the candidate ("it needs no other version") |
| A6-DECISIONS.md 53 | "Neither a push nor a CI run is authorized with it" | Section 54 follows it and authorizes the one push; 53 itself carries no forward note |
| A7-CORRECTIONS.md 1 (line 15) and 7 (line 218) | The public artifact is "the same as main's, but for names that change with every build" | See 06-default-artifact-main-vs-candidate.txt: the same code and strings, confirmed; three file names change with this increment, not with every build |

## Not contradicted anywhere

No record in the candidate states that anything was merged, deployed, provisioned, activated or paid for; A6-DECISIONS 50, 52 and 54 each end with what is not authorized, and the
pull request's description repeats it and says the Cloudflare rehearsal "has not been tried there".
