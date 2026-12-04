# The request that started the final S3 review

One human message started the final review turn. It is the only turn in the session between the first S3 review and this one (see PROVENANCE.md).

- **Session:** `session_013DBMAe1e45qadxQ3KRpA62`
- **Sent:** 2026-12-04T00:33:12.117526Z (user event `ca2d9ddf-09b3-4d30-be90-ed9bf1fb3091`, from the iOS app)
- **Text:** everything between the two marker comments below is the message, verbatim: 5077 bytes, SHA-256 `9c6f6206bf651f63fc17b363a7ece8de607b963d2540fabfbbb73fffbc4d6ba6`. It ends without a newline; the newline before the closing marker was added here.

<!-- BEGIN VERBATIM REQUEST -->
Final independent diff-only review — S3 readiness correction

Your independent S3 review and ACCEPT WITH CONDITIONS verdict were accepted.

The remaining readiness condition and the closely related credential-scope inconsistency have been corrected.

All previously accepted S3 findings remain closed.

Repository:
https://github.com/aestheticfunction/dspack-studio

PR:
https://github.com/aestheticfunction/dspack-studio/pull/161

Previously reviewed head:
f7ef2c3b4ded81652ef19fc5683c225dbf74431f

Corrected head:
cdaf31c429b1c4e1599cc4b695d1b71c5ae1ba2b

Base:
f3c1f2a048d078fe5b630d792e25fae8fa463619

Successful exact-head CI:
https://github.com/aestheticfunction/dspack-studio/actions/runs/47222004895

1. Scope

Review only the correction between the previously reviewed and corrected heads.

Read the correction record, preserved independent review, decisions 210–212 and the relevant implementation and test changes.

Do not repeat the complete S3 review or reopen S2b.

2. Readiness condition

Independently verify that an otherwise ready task during a pending toolchain transition returns:

* ready: true
* executable: false
* code: "authority-unavailable"
* session: null

Confirm authorized read-only discovery remains available.

Verify that session creation retains its existing transition barrier.

Check that abandoning a transition restores execution eligibility only where the applicable publications and approvals still stand.

A completed epoch change must not revive earlier publications.

3. Credential scopes

Verify the new scopesFor(task) helper against the actual session, tool and action authorization requirements.

Exercise:

* Discover-only credentials.
* Credentials with session scope but no act scope.
* Fully scoped credentials.

A structurally ready task must not be advertised as executable if the requesting credential lacks the required scopes.

The correction must not prevent authorized discovery or inspection of task declarations.

Verify that current credential standing is evaluated within the existing authoritative decision boundary.

4. Response consistency

Verify deterministic precedence:

* Structural step failures.
* no-confirmation-contract.
* forbidden.
* authority-unavailable.

Verify HTTP and MCP return equivalent parsed readiness results.

Confirm that non-executable responses do not contain an executable session body.

A fully eligible response must still provide a valid session-opening body.

Readiness remains advisory and evaluated at the request, not a reservation or guarantee against subsequent state changes or capacity restrictions.

5. Damaged-publication regression

Verify the two new storage-damage tests:

* A publication carrying an incorrect toolchain epoch.
* A publication pointing at an approval that no longer stands.

Confirm neither publication is offered, its reference check is refused and the task cannot become ready from it.

Verify that replacing derived standing with row existence causes the new tests to fail.

Do not broaden this into general storage-hardening work.

6. Focused verification

Review the five new mutation controls and the updated M4 control.

Reproduce targeted controls where necessary.

Verify exact-head CI.

Reported results:

* Authority: 417 tests passed, with three gated interop tests skipped in the standard suite.
* Independent agent: eight journeys and 190/190 checks passed.
* Composer-core: 937 tests.
* Composer: 859 tests.
* MCP: 146 passing results and one documented not-applicable result.
* A2UI: 166 passing results.
* AG-UI: 128 passing results.

Do not rerun the complete historical mutation catalogue, startup benchmark or independent renderer audit.

Inspect sufficient regression evidence to establish that the correction does not disturb the accepted interoperability results.

7. Deferred requirements

Accept the documented scope of the correction.

The following remain separate deployment-hardening or maintenance requirements:

* MCP authentication and validation ordering.
* Potential cross-audience timing differences.
* Existing session-route definition-existence disclosure.
* Rate limits and usage counters.
* External MCP authorization and OAuth decision.
* Earlier S2b and S3 deployment prerequisites.
* The isolated EPIPE test-harness race.

Verify that PINS.md records the unsupported-revision error deviation.

Do not remediate these deferred items during this review.

8. Deliverable

Return a concise report containing:

* Exact reviewed head.
* Disposition of the pending-transition condition.
* Credential-scope readiness assessment.
* HTTP and MCP consistency.
* Damaged-publication regression results.
* Focused mutation evidence.
* Any demonstrated material merge blocker.
* Readiness for final S3 integration.

Conclude with ACCEPT or CHANGES REQUIRED.

If the targeted correction holds, recommend final S3 acceptance without expanding the scope.

No tracked-file modifications, merge, deployment, provisioning, paid inference or subsequent milestone implementation.

Stop at the independent acceptance decision.
<!-- END VERBATIM REQUEST -->
