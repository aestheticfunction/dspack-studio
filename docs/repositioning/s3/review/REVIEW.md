<!-- Preserved verbatim from the independent review session ("S1a/S1b security review", session_013DBMAe1e45qadxQ3KRpA62), 2026-12-03: its review of S3 (PR #161), as delivered at 21:53:39 UTC; the turn ended at 21:53:41 (result event 22f0c34c-b9ba-41ae-b59b-d8cfd58ad1b9). It reviewed the exact head f7ef2c3b4ded81652ef19fc5683c225dbf74431f (base f3c1f2a048d078fe5b630d792e25fae8fa463619). The request that started it is REQUEST.md; its probe files are in probes/, rebuilt from that session's own transcript (PROVENANCE.md). The paths at the end are the review session's scratch directory, which this repository cannot reach. Nothing below this comment is changed: the report is the rest of this file, 10053 bytes without a final newline, sha256 feaba298e22f2617045ce56a04056ee896d6bfadcf172d9a62e449e07287a6d2. -->

# Independent review: S3 authenticated discovery and independent-agent interoperability (PR #161)

**Decision: ACCEPT WITH CONDITIONS.** S3 meets its four S0 acceptance items and I found no security defect. One narrow readiness inaccuracy, which you asked me to check specifically, should be fixed or explicitly accepted before integration.

**Reviewed head:** `f7ef2c3b4ded81652ef19fc5683c225dbf74431f` (base `f3c1f2a`), unchanged when I finished. The PR is open, draft and unmerged. CI run 47200684026 is complete and successful on this head at attempt 2.

## The condition

During a pending toolchain transition, `check_task` (HTTP and MCP) answers `executable: true` and returns a `session` body, with no word of the transition. Opening that session is refused `authority-unavailable` until the transition ends. So readiness implies a session can be opened when the server already knows it cannot.

- **Not a security issue:** the session route fails closed, and the PR's own test asserts this behaviour as intended.
- **Smallest fix:** while a transition is pending, answer `executable: false` with a closed code and `session: null`.
- **Alternative:** record it as an accepted limitation in the README and the tool description.

## Authenticated discovery

- **Isolation:** each credential is offered only its own audience's live publications, per A2UI version. The second project in another tenant saw only its own.
- **One answer for everything not offered:** nine cases returned byte-identical `422 ineligible`:
  - an unknown composition, and an unknown version of a known one;
  - another audience's publication, with its true hash and with a wrong one;
  - a version stored and approved but never published, and one stored but never approved;
  - a version published in 0.9.1 only, asked for in 1.0;
  - a cross-audience request, and a cross-tenant request.
- **No substitution:** `altered` appears only for the caller's own live version under another hash.
- **Scope and input handling:** a credential without `discover` gets 403 on all four routes. A missing or unsupported A2UI version, an unknown task, a query string and extra fields are refused with closed codes and counts.
- **Lifecycle at the next request:** I exercised withdrawal, publication revocation for one audience only, and credential revocation.
  - A restoration alone does not revive the old publication; a new publication under the new approval does.
  - A session body discovered before a withdrawal is refused `not-published`.
- **Revocation overtaking preparation (Node core):** the changed state applied to the in-flight answer for all three prepared operations.
  - Withdrawal and publication revocation removed the version from that answer.
  - Credential revocation gave `unauthenticated`.
  - A superseded epoch gave `authority-unavailable` and offers nothing afterwards.
  - The final check is in the commit.
- **Caching and disclosure:** every answer is `no-store` with no ETag. Discovery does not add to the deferred session-route disclosure.
- **Shared rules:** the composer-core description and step check are byte-identical to the code they replaced (12 of 12 descriptions, 30 of 30 step checks). The browser discovery tests pass unchanged, and server discovery reads no browser state.

## Task readiness

- **No contract, not executable:** an unreviewed v6 published alone, or beside the reviewed v3, gives `ready: true`, `executable: false`, `no-confirmation-contract`, `session: null`. The highest version is chosen with no fallback, as you accepted.
- **Other codes:** a task published in one A2UI version only is `none` in the other. I did not write my own private-input or ambiguous-step cases; a mutation that lists private-input versions is killed by the PR's test.
- **Session body:** the returned body opens a session as given, for both tasks.
- **Registry:** `confirmation-contracts.ts` is unchanged.

## MCP transport and authorization

I checked the endpoint against the official 2026-07-28 Streamable HTTP page and schema at the pinned commit. It matches them on:
- Origin handling (403);
- POST only (405 for GET, DELETE, PUT);
- the three required headers (`-32020` when missing or mismatched);
- an unsupported revision (`-32022` with the supported list);
- an unknown method (404 `-32601`);
- refused notifications.

Authorization and privacy:
- **Five read-only tools, nothing else:** fourteen acting names such as `open_session` and `settle_commitment` are all "Unknown tool".
- **Same operations as HTTP:** a failed credential on a valid request gets 401 with `WWW-Authenticate`. No `discover` scope gets 403. Completeness also needs `session` and ownership. Another credential's, a nonexistent and another tenant's session give one identical answer.
- **Privacy:** across 102 responses, 318 log lines and persisted storage I found no canary, no credential secret, and no audience, publication or approval id.
- **Deviations:** the OAuth deviation is documented accurately. The empty `requested` in the unsupported-revision error is described in the README but not listed among the deviations in `PINS.md`.

## Independent-client boundary

- **Imports:** only Node, Playwright, esbuild, React and upstream `@a2ui/web_core` and `@a2ui/react`. The boundary check passes with its four negative controls and one positive control.
- **Process and inputs:** a separate process whose environment holds only `PATH`, `HOME` and a browser path. It is given a URL and credential files.
- **What it obtains from the authority:** exact references and the session body come from discovery; the catalog is the served one.
- **What it does not do:** it relays the renderer's own message unaltered and never calls the consequential tool.
- **What it hardcodes:** the two task ids, the tool and action names, the step order and the expected confirmation labels. It is a deterministic script that uses public contracts, not a planner. That is genuine interoperability for one scripted client.

## Reproduced journeys and rendering

- **My own run:** 8 journeys, 190 of 190 checks, every commitment succeeded and every task completed. The operator's adapter-effect and sanitization checks passed.
- **Rendering with my own driver** on the agent's renderer page, for all four confirmations:
  - each label was paired with its server value;
  - the dialog text was correct;
  - pressing confirm emitted one action with the right entity and envelope version.
- **Negative controls:** the four faults fail for their intended reasons: swapped values, an altered value, a hidden item, and a confirm label that sends nothing.
- **Tampered relay:** refused `payload-mismatch` in every journey, then the legitimate message was accepted.

This covers one renderer in one local browser. It is not consent.

## Protocol validation

- **CI, protocol-p0 step output:** MCP 146 pass and 1 documented not-applicable, A2UI 166, AG-UI 128, all controls caught.
- **Locally:** I ran the same pinned validators (set up in scratch, without Dart) on the committed transcripts and on my own run's transcripts, with identical counts.
- **Hashes:** all ten transcript hashes match `validation.json`.

This is schema conformance, separate from the observed interoperability above.

## Security mutations

I ran twelve targeted controls of my own; nine were killed. Three survived, and none shows a defect:
- **Publication standing check:** replacing it with "a row exists" passes the PR's tests. The routes end publications eagerly, so the two agree in every reachable state. On a damaged row the source withholds the version and the mutant offers it. A Node-core test for this would close the gap.
- **Two redundant guards:** the early scope check, and the protocol match inside the reference check.

## CI

- **Attempt 1:** failed once in the unchanged `lifecycle.test.ts` oversized-candidate case with EPIPE. That test and the harness are not in the S3 diff, and it passed 8 of 8 locally.
- **Attempt 2:** authority 405 passed with 3 gated skipped; the interop step passed 4 tests; default artifact clean.
- **Local:** the authority suite gave the same result.

## Non-blocking observations

- **MCP validates before it authenticates.** A well-formed but unknown or revoked credential gets static answers instead of 401: a 200 tool error for invalid arguments, 400 for an unknown tool, 404 for `initialize`. Nothing project-specific is disclosed. The HTTP routes authenticate before body validation, so this is worth aligning.
- **Readiness ignores the caller's own scopes.** A discover-only credential is told `executable: true` and then gets 403 on the session.
- **Possible timing difference on reference checks.** Preparation reads publications to any audience before the commit narrows to the caller's, so timing could differ for another audience's version. From reading, not measured.

## Accepted limitations and deferred requirements

All earlier deployment requirements and your accepted limitations stand, including the S3 additions (allowed origins, abuse limits, the MCP authorization decision). No authority deployment is authorized.

## Readiness

S3 is ready for integration once the transition condition is fixed or explicitly accepted. A diff-only check of that change is enough.

No tracked files were modified; every mutation was restored.

Evidence is in `/tmp/claude-0/-home-user/28770dab-54ea-5a39-8a72-13428763122b/scratchpad`:
- `/tmp/claude-0/-home-user/28770dab-54ea-5a39-8a72-13428763122b/scratchpad/c3/apps/authority/review5/` (probe sources)
- `/tmp/claude-0/-home-user/28770dab-54ea-5a39-8a72-13428763122b/scratchpad/d1.log`
- `/tmp/claude-0/-home-user/28770dab-54ea-5a39-8a72-13428763122b/scratchpad/m1.log`
- `/tmp/claude-0/-home-user/28770dab-54ea-5a39-8a72-13428763122b/scratchpad/c3-mutations.log`
- `/tmp/claude-0/-home-user/28770dab-54ea-5a39-8a72-13428763122b/scratchpad/interop-out/` (my run's result and transcripts)
- `/tmp/claude-0/-home-user/28770dab-54ea-5a39-8a72-13428763122b/scratchpad/agent-renderer/` (my driver and screenshots)