<!-- Preserved verbatim from the same review session: its answer at 16:36:58 UTC on 2026-12-03, when the same request was sent again for the same head. It restates the decision in REVIEW.md and adds nothing new except the closing sentence. Nothing below this comment is changed. -->

This is the same request, on the same head, that I answered in my previous message. The PR head is still `c8a0186bc8de5beef54fac7f436cbf776ba52ef7` (last updated 2026-12-02), so the review stands unchanged and I have not re-run it.

**Decision: CHANGES REQUIRED**, for one narrow item in B2. Everything else is closed.

| Area | Disposition |
|---|---|
| B1 settlement authorization and recovery | Closed |
| B2 confirmed business parameters | Closed |
| B2 presentation | **Not closed** for definitions other than the two candidates |
| B3 alarm resilience and autonomous recovery | Closed (local evidence only) |
| Capacity limits and mutation controls | Closed; M10 confirmed equivalent |
| Scope audit, tool authority, SSE corrections | Confirmed |
| CI on the exact head | Green; totals match the report |

**The one remaining merge blocker.** The confirmation contract holds on hotel-results v3 and conversion-review v2 in both A2UI versions. It does not hold for other definitions that the project's own governance accepts:

- **Agent-controlled dialog:** a variant whose dialog reads the agent's other declared data was approved, published, issued and executed. The rendered dialog said "Reserve Casa do Rio? 1 nights in Porto for USD 1." while the server booked Hotel Miradouro, 3 nights, USD 564.
- **Definition-level cases:** swapped price labels, contradictory statements, prices only in a cancel-button label, tokens only in an input placeholder, and an estimate with no client row all passed the same check.
- **Cause:** issuance compares only the snapshot's own data keys, and `shows()` tests token presence in any string property.

**Smallest safe correction (not implemented):** pin the approved confirmation template for the two synthetic tasks and refuse issuance when a definition's confirm state differs. The six variants are ready as failing-first targets. The README and DESIGN section 10 wording ("must equal that data exactly", "shown as visible text") should be corrected to match the code.

**Readiness for S3:** not yet. Once the correction lands, a diff-only check of that change is enough; nothing else needs re-review.

Two limits on the evidence, as before:
- The crash window between settlement authorization and finalization is evidenced only on the Node core; my hard kills in workerd all landed after finalization.
- Production atomicity of a commit and its same-turn alarm remains a platform assumption.

All previously documented pre-deployment requirements stand. No tracked files were modified.

The full write-up with the per-section evidence is in my previous message. Evidence is in `/tmp/claude-0/-home-user/28770dab-54ea-5a39-8a72-13428763122b/scratchpad`:
- `/tmp/claude-0/-home-user/28770dab-54ea-5a39-8a72-13428763122b/scratchpad/b3/apps/authority/probes/` (probe sources, including `variants.ts`)
- `/tmp/claude-0/-home-user/28770dab-54ea-5a39-8a72-13428763122b/scratchpad/render/` (emitted surfaces, rendered HTML, screenshots)
- `/tmp/claude-0/-home-user/28770dab-54ea-5a39-8a72-13428763122b/scratchpad/q1.log`
- `/tmp/claude-0/-home-user/28770dab-54ea-5a39-8a72-13428763122b/scratchpad/q2.log`
- `/tmp/claude-0/-home-user/28770dab-54ea-5a39-8a72-13428763122b/scratchpad/q4.log`
- `/tmp/claude-0/-home-user/28770dab-54ea-5a39-8a72-13428763122b/scratchpad/b3-mutations.log`

If you meant to send a new corrected head for the B2 presentation fix, send the SHA and I will review that diff only.
