# A6.3a review: limitations

What this review did not verify, what it verified only in part, and the limitations of the candidate that it records
without asking for a correction in A6.3a.

## 1. Limits of this review

| | |
|---|---|
| Browsers | Chromium only (headless, the pre-installed Playwright build). **No real Safari, no iOS, no screen reader** was exercised. Announcements were checked as text in the page's live regions and roles, not as speech. All remain A8 obligations |
| Full browser regression | Not rerun locally. The 964 experimental, 131 smoke and product, 59 local-only and 10 real-local-agent results are **CI evidence** from the two exact-head runs, whose logs were read. Locally this review ran the 18 focused browser tests and its own page probes |
| CI | Read, not rerun. `production-hosted-ai-off` is **skipped** on the pull request; it is not counted as passed |
| Production | Read-only: the deployment and version identities through the provider's API, and the files the public address serves. No experimental address was probed, and nothing is inferred from uploaded, undeployed versions |
| The connected workflow | Exercised against the real local runner started from the candidate's and the checkpoint's own sources, with the outgoing calls recorded in the page. The runner's own policy was not reviewed beyond observing what it stored and recorded; it is unchanged by A6.3a |
| Timing injections | Changes were placed at named reads, writes and IndexedDB transactions with hooks. They show what happens when a change lands at that boundary; they do not measure how likely it is in ordinary use |
| The mutation campaign | Sixteen mutants chosen for the seven risks the brief names. It is bounded and makes no claim of a mutation score |
| `main-ci-failure` manifest | 27 of 28 entries verified; the 28th file does not exist in the repository |
| Designer simulation session, simulation lifecycle, local agent interface, discovery panel | Consumers 11 to 14 of the inventory were traced by reading and rest on the implementer's suite and CI; this review's probes drive `discover`, `authorizeReference`, `resolve` and `simulatedAgent` directly, and the Agents view in the page |
| Unverified assumptions | That the two CI runs' logs are the runs' true output; that the provider's API reports the deployment truthfully; that the pinned skill-pack revisions are the ones the architecture record read (the revisions match; file hashes match where the record lists the same file) |

## 2. Limitations of the candidate, recorded without a correction in A6.3a

| # | Limitation | Evidence | Why no correction here |
|---|---|---|---|
| L-1 | A writer that lands after `approveVersion`'s late gate (at its versions write, or at its authority update) is not seen by that approval | probe C, D2 and D3 | Not closable without a transaction across `localStorage` and IndexedDB; the late gate and the write are in one synchronous task, so another tab cannot interleave there; eligibility reads the record again at every use |
| L-2 | `authorizeReference` and `resolve` decide once per call: a change after their gate read is not seen by that call, and `resolve` does not authorize again after `host.show` | probe C, D5 and D6 | `discovery.ts` is unchanged by A6.3a and outside its three files; the window is the length of one call; the designer's session (session.ts:281, :285) does authorize before and after. A candidate for the pre-Pilot reliability checkpoint |
| L-3 | Between a promotion writer's own read and `writeRecord`'s read, a record that turns malformed is replaced (its bytes kept in `.preserved`), and one whose reads start to throw is replaced with no copy | probe B7 | Both reads are in one synchronous task; reproducing it needed a hook inside the read. `writeRecord` (storage.ts, unchanged) treating an unavailable read as writable is inherited; no storage redesign is authorized |
| L-4 | An **edit** in a tab that still holds a block-made draft another tab discarded stores the draft again without its promotions entry; after a reload it can be approved | probe B8, S3; the same at the checkpoint | Inherited last-writer-wins on the drafts record. It is not a promotion writer, and F-1's correction does not close it. It is gate-relevant and should be carried to A6.3b's multi-tab coordination, or authorized sooner if the owner prefers |
| L-5 | In the connected Sample, a version taken from the runner's authority by `adoptStored` has no origin entry, counts as packaged, and is exempt from the unknown state | probe E7 | The A6.1 deferred observation; local-only; a known unresolved entry still gates it |
| L-6 | The unreadable-record notice has no role and is outside every live region; after a successful Try again focus falls to the document body | probes U1, U2 | Accessibility polish for A8; refusals and Try again are announced |
| L-7 | Connected Send while the record changes during the exchange with the runner | probe K6 | A client cannot close it; F-2's correction places the check as late as a client can |
| L-8 | Versions already stored or approved on a connected authority before the correction | probe K3, K4 | Historical; no repair or migration is authorized |

## 3. What remains owed to later increments, unchanged by this review

- A6.3b: every restoration behaviour; the explicit empty promotions record for restored projects and the meaning of
  its later disappearance; multi-tab coordination (Web Locks); the seven reconciliation checkpoints, of which
  promotion-record safety stays **pending** until A6.3a is formally closed.
- The six-item pre-Pilot reliability checkpoint; the performance watches; A6.2's integrity limitations; the
  unsigned-file limitation; every earlier exclusion and accessibility obligation.
- No repair or migration of historical promotion records.
