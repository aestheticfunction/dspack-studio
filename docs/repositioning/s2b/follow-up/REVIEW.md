<!-- Preserved verbatim from the independent review session ("S1a/S1b security review", session_013DBMAe1e45qadxQ3KRpA62), 2026-12-03: its targeted follow-up report on the S2b remediation, as delivered at 12:06:53 UTC. It reviewed the exact head c8a0186bc8de5beef54fac7f436cbf776ba52ef7. Its probe files are kept in probes/, rebuilt from that session's own transcript (PROBES.md). The paths at the end are the review session's scratch directory, which this repository cannot reach. Nothing below this comment is changed. -->

# Targeted follow-up review: S2b execution remediation (PR #160)

**Decision: CHANGES REQUIRED**, for one narrow item in B2. B1, B3, the capacity and mutation gaps, and the related corrections are closed and need no further work.

**Reviewed head:** `c8a0186bc8de5beef54fac7f436cbf776ba52ef7` (base `57bd911`). The PR is open, draft and unmerged. CI run 46983982846 completed successfully on this exact head.

## Disposition of the blockers

| Finding | Disposition |
|---|---|
| B1 settlement | **Closed** |
| B2 confirmation: business parameters | **Closed** |
| B2 confirmation: presentation | **Not closed** for definitions other than the two candidates |
| B3 alarm resilience | **Closed** (local evidence) |

## B1: settlement

- **Refused requests:** my original p1 probe, unchanged, now shows all five refused requests leave the adapter untouched, and the commitment later succeeds.
- **Revocation, both orders:** revoked first gives `forbidden`, no adapter call and no intent. Authorized first gives a fenced key and a failure attributed to the approver.
- **Requested `succeeded`:** one read-only status query and no fence row, checked on the Node core and in workerd.
- **Racing dispatch, both orders:** one outcome each. Fence first gives a failure attributed to the person. Effect first gives `no-evidence` for the intent and an adapter success.
- **Exhaustion:** the intent closes `no-evidence`, the commitment stays `unknown`, and the same booking is still refused as a duplicate. Repeating a closed request makes no adapter call.
- **Crash between authorization and finalization:** evidenced only on the Node core. My seven hard-kill attempts in workerd all landed after finalization, so they prove nothing about that window.
- **One non-blocking inconsistency:** if an intent's fence reaches the adapter but its answer is lost eight times, the intent closes `no-evidence/exhausted`. A later dispatch then meets that fence and fails the commitment, correctly attributed to the person, but the intent record and audit trail still say `no-evidence`.

## B2: confirmation integrity

**The contract holds on the two candidates** (hotel-results v3, conversion-review v2), in both A2UI versions:
- Every material field altered alone is refused at issuance, as are the original misleading hotel and estimate confirmations.
- A hold for a hotel the person did not choose is refused.
- A new hold or a new check after issuance refuses the earlier confirmation when pressed.
- The adapter records exactly the confirmed parameters.

**Presentation is not bound.** I uploaded variant definitions, and governance validated, approved and published them. All were issued, accepted and executed in both versions; the booking was always the server's (Hotel Miradouro, 3 nights, USD 564). I rendered the emitted surfaces through the composer's Astryx renderers and read the visible text in Chromium (no Astryx stylesheet):

| Variant | What the person sees |
|---|---|
| Dialog reads the agent's other data | "Reserve Casa do Rio? 1 nights in Porto for USD 1." |
| Swapped values | "Price per night USD 564, Total USD 188 … for USD 188 in total." |
| Contradictory statements | "Nothing is booked. No payment is taken." |
| Tokens in an unrelated property | "Free of charge."; prices only in the cancel button label |
| Tokens in a placeholder | No dates, stay or price in visible text |
| Estimate with no client row | No client shown under any label; passes because E-1042's title contains the client's name |

The first row is the material one: after approval, the untrusted agent controls the dialog. Two causes:
- `issueSurface` compares only the snapshot's own data keys, so other declared data (`selection`, `destination`, `nights`) stays agent-controlled.
- `shows()` tests token presence in any string property, not what is displayed under which label.

Governance refused only bindings in non-text properties (`orientation`, `type`).

Against your four levels:
1. Confirmed business parameters: established.
2. Correctly emitted bindings: established only for the two candidates.
3. Actual visible presentation: not established by the contract.
4. Real human consent: outside the synthetic guarantee.

**Smallest safe correction (not implemented):** pin the approved confirmation template for the two synthetic tasks. Hash the confirm state's template together with the consequential action's declaration, and refuse issuance when a definition's confirm state differs. This closes all six cases. Requiring that the confirm template read only snapshot data would close the agent-controlled case alone and leave the rest to approvers. The README and DESIGN section 10 claims "must equal that data exactly" and "shown as visible text" should be corrected to match.

## B3: alarm resilience

- **Original cases, unchanged probes:** an injected storage error no longer rejects the alarm, a damaged row goes `dead/corrupt` with its commitment `unknown`, and later rows complete. An invalid setting arms 60 s ahead and used 0 CPU ticks in 3 s.
- **Scheduling (Node instrumentation):** of 30 queue-changing commits, 28 set an alarm in the same synchronous turn. The other two were settlement finalizations that add no due work.
- **Stale lease holder:** a late failure from attempt 1, arriving while attempt 2 was still in flight, changed nothing; one booking resulted.
- **Hard kill after a recorded failed attempt (workerd):** after restart with nothing sent to the project, the retry ran at 5.05 s and produced one booking.
- **Invalid then corrected configuration (workerd):** with nothing sent to the project, work resumed after 54.9 s.
- **Mutation checks:** the new tests fail when the acceptance alarm is removed or delayed one turn, when the post-run re-arm is removed, and when the claim/outcome arming is removed.

That a commit and its same-turn alarm are written atomically in production remains a platform assumption; I tested nothing beyond local workerd.

## Capacity and mutation controls

- My original capacity probe passes unchanged: 20/21 sessions, 100/101 commitments, contention for the last place, release, 200 records and surfaces, and an accepted outcome still recorded at the limit.
- I ran 27 focused controls of my own: 26 killed, including M1–M7 and M9. M8 was killed in the original review and not re-run.
- M10 is equivalent. No issued surface carries an epoch different from its session's, and storage refuses the update. Only with the trigger dropped and the row damaged does the check matter (the source refuses, the mutant accepts). No extra coverage needed.

## Related corrections

All confirmed:
- A refused scope leaves a `forbidden` audit row.
- A failed tool is audited with its own code (`no-search`), not `ok`.
- Tools return `not-published` after revocation; reads and completeness continue.
- A lost SSE answer retried returns the caller's own key and status. Another credential's duplicate carries no key.
- All AG-UI events were schema-valid in both versions.

## Regression and CI

- CI totals match the report: authority 323, composer-core 937, composer 859, AG-UI bridge 10, default artifact clean. I also ran the authority suite locally: 323 passed.
- Outside `apps/authority` and docs, the diff touches only `completeness.ts` and one composer test.
- The p6 and p7 adaptations are legitimate contract changes. The p2 adaptation only shows the legacy v1 definitions cannot be issued, so I replaced it with the probes above.
- Startup benchmark not repeated.

## Limitations and deferred requirements

All previously documented pre-deployment requirements stand. Two additions:
- Estimate project details are now persisted in action records, tool records, the confirmation, the commitment and the adapter. This is synthetic today and a retention matter for real tools.
- Alerting should also cover an intent closed `no-evidence/exhausted`.

## Readiness for S3

Not yet. One merge blocker remains: the B2 presentation correction above, with the six variants as failing-first targets. Once it lands, a diff-only check of that change is sufficient; nothing else needs re-review.

No tracked files were modified; every mutation was restored.

Probes and evidence are in `/tmp/claude-0/-home-user/28770dab-54ea-5a39-8a72-13428763122b/scratchpad`:
- `/tmp/claude-0/-home-user/28770dab-54ea-5a39-8a72-13428763122b/scratchpad/b3/apps/authority/probes/` (probe sources, including `variants.ts`)
- `/tmp/claude-0/-home-user/28770dab-54ea-5a39-8a72-13428763122b/scratchpad/render/` (emitted surfaces, rendered HTML, three screenshots)
- `/tmp/claude-0/-home-user/28770dab-54ea-5a39-8a72-13428763122b/scratchpad/q1.log`
- `/tmp/claude-0/-home-user/28770dab-54ea-5a39-8a72-13428763122b/scratchpad/q2.log`
- `/tmp/claude-0/-home-user/28770dab-54ea-5a39-8a72-13428763122b/scratchpad/q4.log`
- `/tmp/claude-0/-home-user/28770dab-54ea-5a39-8a72-13428763122b/scratchpad/b3-mutations.log`