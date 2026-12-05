# Final independent diff-only review: D1.1b remediation

| | |
|---|---|
| Pull request | #164 |
| Previously reviewed head | `edc731dd176b3c2f9a5005b307a5b60c8a9174ce` |
| Corrected head (reviewed here) | `63c58745d91c0d0150bc6124351aa6a8f1a90982` |
| Base | `5bc4effff6858cde163fa9b6ff53efe43a3713ea` |
| CI | run 47523344248, attempt 1, on the corrected head: success |
| Decision | **ACCEPT** |

Scope: only the change between the two heads. The local-only artifact was built at the corrected head and run with the documented runner. Every authority state below was read through the runner's read routes separately from what the interface showed. One reviewer, one session, no subagent or other model, nothing installed. This is not usability research.

## 1. Disposition

| Blocker | Disposition |
|---|---|
| B1 Exact publication reconciliation | **Closed** |
| B2 Truthful reconciliation and session continuity | **Closed** |
| B3 Private-input submission | **Closed** |
| B4 Protocol-specific offered versions | **Closed** |
| N1, N3, N4, N8, N12, N15 | **Done as authorized** |

No material merge blocker was demonstrated.

## 2. B1: multi-group reconciliation, reproduced

Hotel results v4, A2UI 0.9.1, concierge-test live throughout.

| Case | After "Check now" | Authority |
|---|---|---|
| Publish to concierge-staging, lost before forwarding | "No live publication of v4 to concierge-staging for A2UI 0.9.1 is currently recorded." | staging: no record |
| Publish to concierge-staging, lost after forwarding | "The records now show v4 published to concierge-staging for A2UI 0.9.1." | staging: live |
| Stop concierge-staging, lost before forwarding | "The targeted publication of v4 to concierge-staging for A2UI 0.9.1 is still live." | staging: live |
| Stop concierge-staging, lost after forwarding | "The targeted publication … is now ended (ended by a person)." | staging: revoked |
| Stop lost after forwarding, then a new publication to staging from another tab | "The targeted publication … is now ended (ended by a person). A different publication of v4 to concierge-staging for A2UI 0.9.1 is live now." | staging: one revoked, one live |

Each case sent exactly one write. In the code, a lost Publish records the audience id and is settled by `audienceId`, protocol, composition, number and hash; a lost Stop records the publication id and is settled from that record alone. Another group's record no longer enters either decision.

**One group in the sentence, the action and the dialog.** With v4 live to both groups and concierge-staging asked: "Published to concierge-test and concierge-staging · in concierge-staging, agents are told they can't run Reserve a hotel", primary "Stop publishing v4 to concierge-staging…", dialog "Stop publishing v4 to concierge-staging for A2UI 0.9.1?". After asking concierge-test, the sentence moves to concierge-test. Before any answer, the primary names the group it will ask. Where the asked group does not have exactly one live record, no Stop is offered beside the sentence. [Screen](screens/01-two-groups-named.png)

**One unresolved write per version.** With a Publish unresolved: Approve, Withdraw, Stop and Publish are disabled; "Ask now", "Check now" and the copy action stay enabled; a forced click on a disabled control opened nothing; v3 was unaffected; no second write was sent. Every write method on `Connection` returns the "Not sent: …" refusal before sending, and Send refuses before the draft is made final; the unit suite drives all of them directly (14 attempts, one write received). [Screen](screens/02-unresolved-write-guard.png)

**In flight.** With the Publish request held for four seconds, the modal dialog stayed open and every write control was disabled by the busy state; one `POST publications` was sent.

## 3. B2: session continuity, reproduced

| Case | Observed |
|---|---|
| Approval for 1.0 lost before forwarding, then approved from another tab | "v4 is now approved for A2UI 1.0 on the authority." |
| Publish lost after forwarding, then reset, then "Check now" | No request made. "The demonstration was reset, or the test person changed, after publishing v4 to concierge-staging for A2UI 0.9.1 was sent. Its outcome stays unknown: Composer doesn't read it from another demonstration or as another person." |
| The same, after a reload | Listed under "Sent before the demonstration or the test person changed · outcome not known"; never settled; a new Publish to staging went through ([screen](screens/03-new-publish-after-reset.png): the state after that new Publish; the earlier-write list is above the visible part of the panel) |
| Person switch while an approval is unresolved | Same "stays unknown" sentence; no request; listed as earlier after reload, for Ben and for Ana's next generation |
| A2UI switch while an approval for 1.0 is unresolved | In 0.9.1 the status still reads "Approval for A2UI 1.0 sent · outcome not known"; "Check now" reads 1.0 |
| Another version and back | The marker is kept; the other version is unaffected |
| Reload, same demonstration and person | "Before this page reloaded: Publishing v4 to concierge-staging … the outcome is not known."; no write on reload; "Check now" settles it from staging's records |

No sentence in the connected client says "happened", "did not happen" or "safe" (searched in the source, and none seen in any run). No retry occurred in any case. A refresh that finds a different session keeps what the page last read under its own and applies nothing from the other.

**Tab-scoped persistence.** One `sessionStorage` key, `composer.experimental.workspace.connected.unresolved`. Inspected live, a marker holds: the action, the time, the composition id, number and content hash, the demonstration instance and person generation, the A2UI version, and for Publish or Stop the group's id and name and the publication id. It holds no credential, signing material, private value or response payload. At most 20 markers are kept, the most recent. It is cleared when the last marker settles. Another tab does not see it. Where session storage is unavailable or a write to it fails, the marker is held for the page only and the notice says it will not survive a reload. It is not an operation journal.

**Settlement coverage.** Send, Approve, Withdraw, Restore, Publish and Stop each settle from one existing read, in current-state words. A lost validation leaves no marker: "The authority's checks for A2UI 1.0 were asked for, and no answer came. Their result can't be read back: run them again.", status "On the authority · no result of its checks here", and "Run the authority's checks" then succeeded.

## 4. B3: private input, reproduced

From Hotel search v1 ("In the sample · asks for a private value", no Send): create draft, "Mask the field", run device checks.

| | A2UI 0.9.1 | A2UI 1.0 |
|---|---|---|
| Status | "Draft on this device · asks for a private value" | same |
| Send / "Send as vN…" | absent | absent |
| Writes made | none | none |
| Authority stores | Hotel search v2 only | Hotel search v2 only |

Approved on the device, the same derivative reads "Final on this device · asks for a private value", with no Send, no write, and nothing stored. The device approval and simulation themselves still work, as accepted in D1.1a. [Screen](screens/04-masked-draft-no-send.png)

The classification is `declarationsOf(v).inputs.some(i => i.private)`, independent of masking. The Send handler refuses on it first, before the draft is made final, and the conflict status offers no "Send as vN…" for such a definition. The device-only rules still use the unmasked finding.

The wording separates the two things: on the device, "A masked private input may be approved and simulated on this device, but this definition cannot be sent for publication to agents"; for one already stored, "It declares a private input. The authority stores v*N* as shown above; agents aren't offered a definition that asks for a private value", with the records as they are and "Not offered for publishing" in place of the publish button. It does not claim the authority's candidate route rejects such a definition. The already-stored presentation was read in the code and its model tests; it cannot be produced through the interface any more, which is the point.

The publish dialog's Rule voice is conditional: "For each task step, the authority selects the highest-numbered matching version among those it actually offers the group." It no longer says a version replaces another. The confirmation registry and the authority are untouched.

## 5. B4: offered per A2UI version, reproduced

v4 approved and published for 0.9.1 to concierge-test only. The raw discovery answer is shown beside what the panel said:

| Asked | Panel | Raw discovery for Hotel results |
|---|---|---|
| concierge-test, full key, 0.9.1 | "Offered to concierge-test: v4, exactly this version." | v4 @ 0.9.1 |
| concierge-test, find-only key, 0.9.1 | same, labelled as that key's answer | v4 @ 0.9.1 |
| concierge-staging, 0.9.1 | "Not offered to concierge-staging: v4." | none |
| concierge-test, 1.0 | "Not offered to concierge-test: v4." | v4 @ 0.9.1 |
| concierge-staging, 1.0 | "Not offered to concierge-staging: v4." | none |

[Screen](screens/05-not-offered-in-1.0.png). The offered list is filtered by the protocol asked. "Exactly this version" and "selected, this version" now both require the stored content hash; without it neither is claimed. Observations stay per key, and the authority's selection policy is unchanged.

## 6. Authorized refinements

| # | Result |
|---|---|
| N1 | Inside the harness frame, as Ben: "Copied an approval request for Hotel results v3, A2UI 0.9.1, with its exact content hash. Composer sends it nowhere." The text was read back from the clipboard at the harness's top level. No request was made. The frame's `allow` is `clipboard-write http://127.0.0.1:4317`: write only, the product's origin only; reading the clipboard from the frame is still blocked. The hand-copy fallback remains in the code. |
| N3 | "the authority's checks: not held in this session"; "No answer arrived from the runner. Earlier answers stay as they were, dated." |
| N4 | "Each answer is gathered through several requests in turn, not as one snapshot, and holds only for when it was asked." |
| N8 | After "Try again" succeeded, the "No answer arrived" notice was gone. |
| N12 | Against the live runner: 160 session reads raced against 40 person switches, 0 answers pairing one person's roles with another's name or generation, 0 `runner-unavailable`. The runner's own N12 test passes. |
| N15 | "Sent for approval · outcome not known"; the withdrawal count's grammar; a connected draft's "v4 is unchanged". |

The runner diff is the `session()` snapshot-and-compare and the one `allow` attribute. `allowlist.ts` and `demo.ts` are unchanged. Spot checks still refuse: no header 403, credentials route 404, write without Origin 403, harness call from the product's origin 403.

## 7. Mutation, regression and CI

**Failing first.** The committed logs show the new tests failing at the reviewed head with the sentences my first review recorded (27 unit, 20 of 20 browser, N1, N12).

**Mutation controls.** The five committed logs each show the mutation caught by a browser test against the real runner. I applied four of them myself to the connected client, ran its unit tests, and restored the files:

| Mutation | Unit tests failing (mine) |
|---|---|
| Audience constraint removed | 2 |
| Publication-id constraint removed | 1 |
| Session checks removed | 2 |
| Protocol filter removed | 2 |

The fifth, the unmasked-only predicate, passes the unit tests and is caught by three browser tests, as the record says: the classification lives in the Library. That is acceptable.

**Run here at the corrected head.** Runner tests 35 passed; the connected client's unit tests 56 passed (36 model, 20 connection); the isolation check: "out-local carries all 4 runner markers; out-experimental carries none". The working tree was clean afterwards.

**Exact-head CI, from the job log.** 43 local-runner browser tests passed; 936 Composer unit tests; 35 runner tests; authority 418 passed, 3 skipped; experimental browser suite 407 passed; default artifact "30 files clean of 89 markers"; the isolation line above. The interoperability step, both protocol-validator steps and the conformance report all succeeded.

**The twelve-step journey** completed against the corrected build with every step read back from the authority. The only differences are the corrected sentences ("Published to concierge-test · agents there are told they can't run Reserve a hotel", "Stop publishing v5 to concierge-test…", the conditional Rule voice). The page's requests were the same routes as before; no session, act or settlement request.

I did not rebuild the artifact under each mutation, and did not re-run the full browser suite locally; CI's run on the exact head stands for both.

## 8. Documentation and scope

- The README now records AC21 and AC22 as "Met after remediation", each with what the review found and the corrected evidence, and requirement 1 as driven with a masked version in the browser. All three match what I reproduced.
- The 1024 px record (214 with both panels closed, 252 with Compositions or Publish open) is accepted as described. The responsive review was not reopened.
- The original review is preserved byte-identical to its commit, with a provenance note.
- The walkthrough's G6 notes the clipboard correction; G7 is optional and facilitator-triggered. Nobody was recruited or contacted.
- `apps/authority` and `packages` are unchanged between the two heads. No allowlist, authentication, governance, registry, build-configuration or deploy change. No connected client in either deployable artifact.

## 9. Remaining nonblocking limitations

1. **Earlier-session markers stay listed for the life of the tab.** There is no way to dismiss one, and they are shown to whoever is signed in next in that tab. Bounded at 20 and truthful; a dismiss control is a later refinement.
2. **A restored marker's group is not shape-checked.** A hand-edited storage entry for a Publish with no group would fail in "Check now". Not reachable through the product.
3. **Tab scope is the limit of protection.** A second tab does not know about the first tab's unresolved write and can send the same one. This is the stated design; anything stronger is server-side idempotency, which is out of scope.
4. **Withdraw's settlement** counts the version's live publications across groups. That is correct for a withdrawal, which covers every group.
5. **The intermittent `withdrawal.test.ts` failure** is recorded as pre-existing; it did not occur in CI's run, and the test was not changed.
6. The first review's other refinements (N5, N6, N9, N10, N11, N13, N14) remain deferred, as decided.

None of these warrants widening this change.

## 10. Readiness

D1.1b is ready for integration. The four blockers are closed by narrow client changes that I could reproduce against the real runner, the tests that guard them fail when the corrections are removed, and nothing outside the authorized scope moved.

## Decision

**ACCEPT.** I recommend final acceptance of D1.1b at `63c58745d91c0d0150bc6124351aa6a8f1a90982` without expanding the maintenance scope.
