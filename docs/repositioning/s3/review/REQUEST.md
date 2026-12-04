# The request that started the S3 review

One human message started the S3 review turn. There is no other S3 turn in the session (see PROVENANCE.md).

- **Session:** `session_013DBMAe1e45qadxQ3KRpA62`
- **Sent:** 2026-12-03T21:33:18.940262Z (user event `f27b77d6-9da6-41b5-ba8a-9309a18539e8`, from the desktop app)
- **Text:** everything between the two marker comments below is the message, verbatim: 12901 bytes, SHA-256 `7121af6ac5f5eba5d79113eff3f2dd2e0924d4f2039836c9df94a24e8deed02d`. It ends without a newline; the newline before the closing marker was added here.

<!-- BEGIN VERBATIM REQUEST -->
## CI status update

All CI checks have now completed successfully on the exact S3 head:

`f7ef2c3b4ded81652ef19fc5683c225dbf74431f`

GitHub Actions run:
https://github.com/aestheticfunction/dspack-studio/actions/runs/47200684026

The unchanged test suite passed on attempt 2, including the independent-agent interoperability step and all Playwright suites. The official S3 protocol-validator step also passed.

The initial oversized-candidate EPIPE failure is documented and will be addressed through a separate, nonblocking test-harness maintenance PR after S3 integration.

Do not remediate that issue within this review unless independent evidence establishes a material S3 regression or security defect.

Proceed with the complete S3 independent review below.

Independent review — S3 authenticated discovery and independent-agent interoperability
S2b has been independently accepted, merged and verified.
S3 has been implemented locally and is ready for independent review, subject to completion of the remaining CI check.
Repository:
https://github.com/aestheticfunction/dspack-studio
PR:
https://github.com/aestheticfunction/dspack-studio/pull/161
Exact review head:
`f7ef2c3b4ded81652ef19fc5683c225dbf74431f`
Base:
`f3c1f2a048d078fe5b630d792e25fae8fa463619`
CI:
https://github.com/aestheticfunction/dspack-studio/actions/runs/47200684026
Confirm that the exact head remains unchanged and the CI rerun has completed successfully before issuing final acceptance.
The initial test-job failure was an EPIPE on an existing oversized-request test. The unchanged test passed in six local repetitions and the CI rerun's unit stage. Preserve this history; no test weakening or omission is authorized.
1. Objective
Independently determine whether S3 establishes authenticated discovery, read-only MCP interoperability and a genuinely independent agent consuming governed Composer experiences.
Read:

* `docs/repositioning/s3/README.md`
* `docs/repositioning/s3/PINS.md`
* The S3 decision entries.
* The actual S3 implementation diff.
* `e2e/authority-agent/`
* The committed transcripts and validator results.
* The relevant S0 acceptance requirements.

Reuse your previous security-review context.
Do not reopen the accepted S1 and S2 implementation or undertake another comprehensive execution audit.
2. Shared discovery and browser compatibility
Verify the extraction of descriptor construction, declared requirements and task matching into composer-core.
Confirm:

* The shared functions own no authorization state.
* The browser-local discovery behavior remains unchanged.
* Server discovery imports no browser approval store, Playground trace or runtime authority registry.
* Existing local MCP-shaped outputs remain unchanged.
* Task matching uses explicit declarations rather than semantic inference.

Independently verify representative compatibility cases.
3. Authenticated discovery
Review the four new HTTP discovery routes.
Independently verify that offered exact references are restricted to:

* The authenticated tenant and project.
* The credential's audience.
* The requested supported A2UI version.
* Currently standing approvals and publications.
* Current governance pins and toolchain epoch.
* Eligible, safe, non-private definitions.

Verify that discover scope is enforced.
A publication flag alone must not grant eligibility.
Exercise:

* Another audience's publication.
* Unknown and altered references.
* Unpublished and unapproved versions.
* Withdrawal and republication.
* Credential and publication revocation.
* Toolchain supersession.
* Missing and unsupported protocol versions.
* A previously discovered reference used after authority ends.

Reproduce representative cases where revocation overtakes asynchronous discovery preparation.
Confirm the final authorization check occurs at the appropriate transaction boundary.
Do not allow silent version, hash, protocol or audience substitution.
Verify HTTP no-store behavior and absence of persistent discovery caches.
The documented pre-existing session-route disclosure of definition existence is deferred to deployment hardening. Verify that S3 discovery does not introduce or broaden that disclosure.
4. Task readiness and confirmation contracts
Verify the distinction between:

* General published composition availability.
* Task readiness.
* Consequential execution eligibility.

A task must not be advertised as executable if its required consequential definition lacks a recognized S2b confirmation contract.
Exercise:

* A valid published composition with no confirmation contract.
* An unreviewed newer version of a supported composition.
* A private-input composition.
* Missing and ambiguous task requirements.
* A composition published in only one protocol.
* A ready task whose authority changes before session opening.
* A pending toolchain transition.

The owner accepts the existing highest-matching-version selection policy and does not require fallback to an older certified definition.
Check that readiness accurately communicates restrictions and does not falsely imply that a session can be opened during a transition.
Verify that the session body returned by a legitimate executable task can actually be used without undocumented internal references.
The confirmation registry must remain unchanged and cannot enroll definitions automatically.
5. MCP transport and authorization
Review `apps/authority/src/agent/mcp.ts` against the verified official MCP revision.
Independently check the applicable 2026-07-28 protocol and transport requirements.
Verify the five read-only tools:

* `list_compositions`
* `get_composition`
* `list_tasks`
* `check_task`
* `get_task_completeness`

Confirm that each delegates to the same authoritative operation as the corresponding HTTP route.
MCP must not provide a separate authorization system or execution path.
Exercise:

* Missing, malformed, expired and revoked credentials.
* Insufficient discover scope.
* Insufficient session scope for completeness.
* Another credential's session.
* Cross-tenant, project and audience access.
* Unsupported protocol revisions.
* Missing or inconsistent transport headers.
* Malformed JSON-RPC and tool arguments.
* Invalid Origin.
* Unsupported methods.
* Untrusted request identifiers and refusal values.

Confirm that no tool can create sessions, accept actions, dispatch effects, settle commitments, issue credentials or publish authority.
Validate the documented use of project bearer credentials.
OAuth is not required for local S3. Its absence remains an explicit authorization decision before admitting external agents.
Assess the protocol-deviation documentation accurately without expanding the milestone into commercial-client compatibility.
6. Privacy and isolation
Independently verify the new canary coverage.
Inspect responses, logs, audits and persisted storage.
Require that arbitrary client values and field names are not echoed in refusals.
Check that descriptors and tool results do not expose unpublished definitions, private values, secrets, hashes or another audience's information.
Review transcript sanitization and the independent client's credential handling.
Confirm that committed evidence contains no usable bearer credential or privileged operator state.
The local synthetic credential is not a production credential.
7. Independent-client boundary
This is the central S3 product requirement.
Verify that the standalone client:

* Imports no Composer or authority implementation.
* Runs as a separate process.
* Communicates with the authority through documented HTTP and MCP routes.
* Obtains exact composition references from discovery.
* Does not receive hidden definition hashes or privileged task state from the operator.
* Uses the official upstream A2UI renderer and the served catalog.
* Uses independently implemented minimal catalog adapters.
* Relays the renderer's emitted action message without reconstructing its business payload.
* Cannot directly call the consequential adapter.
* Reads authoritative completeness rather than submitting its own trace.

Inspect the import-boundary check and its five negative controls.
Distinguish permitted synthetic operator setup from the agent's own independently obtained information.
Assess whether the demonstration is genuinely interoperable while acknowledging that its workflow is deterministic, not LLM-driven.
8. End-to-end journeys and rendering
Reproduce the independent-agent demonstration using the existing environment.
The reported evidence covers eight journeys:

* Hotel reservation and estimate conversion.
* A2UI 0.9.1 and 1.0.
* JSON and AG-UI delivery.

Verify representative or complete execution of that matrix as practical.
Confirm:

* Discovery and readiness.
* Exact-reference session creation.
* Served catalog and message delivery.
* Actual rendering.
* Renderer-generated actions.
* Governed commitment acceptance.
* Reconciliation.
* Correct synthetic adapter effects.
* Authoritative task completeness.

Review the independent renderer's confirmation integrity checks.
Verify correct label-value associations, material details, dialog text and action behavior.
Confirm the four renderer negative controls fail for their intended reasons.
Reproduce the tampered-relay refusal followed by the legitimate renderer message.
Do not reopen S2b's confirmation registry unless a genuine regression is demonstrated.
Do not claim arbitrary-renderer compatibility or real-human consent.
9. Protocol conformance evidence
Verify the committed transcript hashes and validator coverage.
The reported results are:

* MCP: 146 passing, one documented not-applicable result.
* A2UI: 166 passing.
* AG-UI: 128 passing.
* All applicable negative controls caught.

Review the MCP upstream schema limitation and the additional result-type validation.
Confirm that the validators check the actual committed transcripts rather than unrelated fixture messages.
Distinguish official schema conformance from actual interoperability.
Inspect the real protocol-p0 validator step and its output, not merely the successful workflow conclusion, because the protocol job is non-blocking.
Confirm that the S3 interoperability step in the main test job completed successfully.
No unsupported commercial-client compatibility claims are authorized.
10. Security mutations and CI
Review the 13 recorded S3 mutation controls.
Use targeted independent mutations where they materially improve confidence, especially:

* Audience and publication isolation.
* Revocation during preparation.
* Discover and session scope.
* Confirmation-contract readiness.
* Exact-reference resolution.
* MCP transport validation.
* Privacy-safe refusals.

Do not rerun the entire historical mutation catalogue.
Verify exact-head CI and relevant affected suites.
The reported local startup measurement is accepted:

* Median: 365.6 ms.
* P90: 449.4 ms.
* Maximum: 473.5 ms.
* Zero request-time code generation.

Do not repeat the benchmark unless a material methodological flaw or dependency change is demonstrated.
Preserve historical browser behavior, protocol baselines and default-artifact isolation.
11. Accepted limitations and deployment requirements
The owner accepts:

* Deterministic independent client, without live model inference.
* No named commercial MCP client at this stage.
* Local project-credential authentication.
* One independently implemented renderer.
* Highest matching version selection without silent fallback.
* Readiness evaluated at the request, not a reservation.

Retain all earlier deployment requirements, including:

* Authority build identity and recovery hardening.
* Production alarm and storage verification.
* Registry change control and renderer re-review.
* Rate limits and usage counters.
* Retention and durable duplicate protection.
* Operational monitoring.
* Allowed origins.
* External MCP authorization and OAuth decision.
* Session-route disclosure hardening.
* Real-tool idempotency, confirmation and consent requirements.

No authority deployment is authorized.
12. Deliverable
Return:

* Exact reviewed head.
* Executive verdict.
* Authenticated discovery assessment.
* Task-readiness assessment.
* MCP transport and authorization assessment.
* Independent-client boundary assessment.
* Reproduced journeys and rendering evidence.
* Protocol-validation results.
* Independently reproduced security evidence.
* Genuine merge blockers, if any.
* Accepted limitations and deferred requirements.
* Readiness for S3 integration.

Conclude with ACCEPT, ACCEPT WITH CONDITIONS or CHANGES REQUIRED.
If the milestone meets its intended requirements and no material defect is demonstrated, recommend acceptance without expanding the maintenance scope.
Do not modify tracked files, merge, deploy, provision infrastructure, use paid inference or begin the designer-facing milestone.
Stop at the independent review decision.
<!-- END VERBATIM REQUEST -->
