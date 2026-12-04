# S2b follow-up: the reviewed confirmation contract

**Status:** accepted. The final diff-only review accepted the exact head `59af64f` ([../final-review/REVIEW.md](../final-review/REVIEW.md)); merged as `f3c1f2a` and verified in production ([../README.md](../README.md), section 15). The authority is not deployed.

The independent follow-up review ([../follow-up/REVIEW.md](../follow-up/REVIEW.md)) checked the remediated head `c8a0186bc8de5beef54fac7f436cbf776ba52ef7` of [aestheticfunction/dspack-studio#160](https://github.com/aestheticfunction/dspack-studio/pull/160).

- **Accepted and closed:** B1, B2's business parameters and adapter-effect integrity, B3, capacity, operation uniqueness, scope auditing, tool authority, SSE reconciliation, and M10's equivalence.
- **Left open:** one narrow B2 issue, how a confirmation is presented. This correction addresses it.

**Local and synthetic only.** Nothing is deployed, provisioned or connected to a Cloudflare account. No real credential, real tool, customer data, external agent or paid inference is used, and S3 is not started.

## 1. The finding, and the correction

**The finding.** The remediation required each material detail to appear somewhere in the emitted messages' strings (`shows` over `visibleText`, in `src/confirmation.ts`). Presence anywhere is not presentation. The reviewer uploaded variant definitions that governance validated, approved and published. Each passed that check and was executed, while the person was shown:
- a dialog driven by other data;
- the same values under the wrong labels;
- a dialog that contradicted the transaction;
- the values only in a button label or a placeholder;
- an estimate with no client row.

**The correction.** A consequential surface is issued, and accepted, only under a **reviewed confirmation contract**: an exact immutable definition whose rendered confirmation a person reviewed and entered in source.
- No general check of interface semantics is attempted.
- The token check stays only as a consistency check. It is no longer evidence of presentation.

## 2. What is established, and what is not

| | Established by | Status |
|---|---|---|
| **Server-derived business parameters** | The remediation's snapshot. What is executed is derived from server records, stored with its digest, derived again at acceptance, executed exactly, and checked in the adapter's answer | Established; accepted by the follow-up |
| **Reviewed definitions and bindings** | This correction's registry. Only an exact immutable definition reviewed for its task, state and action can confirm. Its template reads only the server-owned data, and the agent cannot add to or override it | Established for the two candidates (and the two further versions the cross-version tests need) |
| **Observed rendering of the supported candidates** | Renderer evidence (section 8): Composer's own canvas in Chromium. Each label holds its own value, the dialog states the transaction, and the action sends the server's identifier | Observed for these definitions, in this renderer, in both A2UI versions |
| **Real-human consent** | Nothing here | **Not established.** No test shows that a real person saw, read or understood a confirmation, or meant to confirm it (decision 183) |

Token presence proves none of the last three. A value appearing in some emitted string does not show that it is visible, that it sits under its own label, or that the dialog states the transaction.

## 3. The contract

`apps/authority/src/confirmation-contracts.ts`. Each entry names the following, and all of it must match:

| Field | What it pins |
|---|---|
| `task` | The task id and version (`reserve-hotel/1`, `convert-estimate/1`) |
| `composition`, `version`, `definitionSha256` | The exact immutable definition: the server's own SHA-256 of the stored definition (AUTH-3), never a client's |
| `state` | The state whose template is the reviewed confirmation (`confirm`) |
| `action` | The one consequential action's declaration, exactly as the reviewed definition states it: name, node, states, payload binding, `consequential`. It must be the task's operation |
| `material` | The server-owned confirmation data. The task's snapshot supplies each value, and the agent's data must equal it |
| `context` | Other declared data the agent may send. The reviewed template, its guard and the action's payload read none of it |

**The registry**: four entries, frozen.

| Id | Definition SHA-256 | Why |
|---|---|---|
| `reserve-hotel/1:hotel-results/3` | `f58f9c98aa9de8a2a908515dfe10ed6c71999d1132ecf23e30454fae62dfd38e` | A supported candidate |
| `reserve-hotel/1:hotel-results/4` | `1fb2f07fc2a420552e9b40b5fe5a1cde97b7df8d0ac1c4b47b23cbca51350a26` | v3's reviewed content under version 4, for the cross-version uniqueness tests (`s2b-identity`) |
| `convert-estimate/1:conversion-review/2` | `2986550f2a958a3c82ad3b28a67808fc96c6d6e581cad0e65b8d0f52f39b87b1` | A supported candidate |
| `convert-estimate/1:conversion-review/3` | `c2e82b18882da420b7f1625017683ace926d2511123eef8210641070b54e355a` | v2's reviewed content under version 3, for the cross-version tests |

- **Hotel:** material `confirmation`; context `destination`, `nights`, `hotels`. **Estimate:** material `estimate`, `project`; no context.

**The rules.**
- **Nothing is enrolled automatically.** A definition does not enter the registry because an agent submitted it, because governance validated, approved or published it, or because its composition id or version matches. Another version, even with identical content, needs its own review and its own entry.
- **An additional requirement.** A contract never replaces validation, approval, publication or current authorization. Each is still checked where it was before.
- **The source of each entry.** `test/candidates.ts` builds the definition. `test/s2b-contract-registry.test.ts` recomputes each hash from that builder through the server's own parser. It also checks that the template, the guard and the payload read only `material`, and that `context` is declared and never read. A binding form other than `$prop` and `$concat` fails that test, so a new one needs review.

## 4. Where it is enforced

There is one issuance path and one acceptance path. The routes are `surface-issue` and `action-submit`; the latter delivers as JSON or SSE. A commitment exists only through acceptance. Dispatch, recovery and settlement act only on commitments.

**Issuance** (`src/execution.ts`, `issueSurface`; lines are at this correction's head):

| Line | Check |
|---|---|
| 572 | A surface carrying any consequential action is a confirmation surface. This is stricter than before, when only the task's own action counted |
| 573–574 | It needs a contract for exactly this task, definition hash, state and action declaration, or it is refused: `ineligible`, `reference`/`unknown`, `contract` |
| 576 | No parameters (`parameters`/`unexpected`) |
| 578 | No data outside the contract's `material` and `context` (`data`/`unexpected`) |
| 582–584 | The task's snapshot supplies exactly `material`, and the agent's data must equal it (`data`/`mismatch`, `confirmation`) |
| 587 | The surface is built again from the server's values, in the contract's state |
| 588 | The rebuilt instance must still match the same contract |
| 591 | The token check, kept as a consistency check only |
| 592, 618 | The canonical form, now `composer.confirmation/2`, binds the contract by value (`contractIdentity`, `src/confirmation.ts` line 53) with the surface's identity and the snapshot. It is stored with its SHA-256 and checked again inside the issuing commit |

**Acceptance** (`accept`):

| Line | Check |
|---|---|
| 874–875 | The contract is found again in the registry, for the stored surface's definition hash and state and the stored definition's action declaration. It is never taken from the copy stored on the surface. Without it: `ineligible`, `contract`, and nothing is committed |
| 883 | The canonical form is recomputed with that contract and must equal the stored one |

**Unchanged:**
- the snapshot, its digest, the operation identity and the adapter-effect checks;
- the epoch, publication, approval and withdrawal checks;
- authoring, validation, approval, publication and non-consequential rendering, which never consult the registry.

There is no browser authority and no second execution engine.

**The new refusal detail.** `contract` joins the closed vocabulary in `src/refusals.ts`. The SSE path reads the same list through `allowedDetail`.

## 5. The six adversarial variants

The reviewer's own definitions, unchanged: `apps/authority/probes/variants.ts`, a byte-identical copy of [../follow-up/probes/variants.ts](../follow-up/probes/variants.ts), SHA-256 `e7e45b69…9bc9ad2`, checked by the registry test. Each is governed, approved and published in both A2UI versions.

| # | Variant | At `c8a0186` ([failing-first.txt](failing-first.txt)) | Now ([after.txt](after.txt)) |
|---|---|---|---|
| 1 | `agentDialog`: dialog driven by other agent data | Issued, reserved, booked h-102, 3 nights, USD 564, in 0.9.1 and 1.0 | Refused at issuance (`ineligible`, `reference`/`unknown`, `contract`); 0 commitments; both versions |
| 2 | `swap`: price per night and total swapped | Same | Same refusal |
| 3 | `contradict`: contradictory transaction statements | Same | Same refusal |
| 4 | `unrelated`: required tokens only in unrelated properties | Same | Same refusal |
| 5 | `placeholder`: required values only in a placeholder | Same | Same refusal |
| 6 | `noClient`: no client row, masked by a coincidental token | Issued, converted, in 0.9.1 and 1.0 | Same refusal |

After the correction, no booking is made in either project. The 1.0 run of variant 6 uses its own project, so that its estimate was not already converted by the 0.9.1 run.

The follow-up review's own run agrees: variants 1 to 5 executed in both versions, and variant 6 in 0.9.1. Its 1.0 run of variant 6 was refused for prerequisites, because of the probe's order of operations ([../follow-up/PROBES.md](../follow-up/PROBES.md), "The six adversarial variants").

## 6. The other required cases

| Case | At `c8a0186` | Now |
|---|---|---|
| A changed definition under the same composition id and version (another project's hotel-results v3, one word changed) | Issued and executed | Refused: `contract` |
| An unreviewed immutable version of the reviewed content (hotel-results v6, conversion-review v6) | Issued, and the hotel booking executed | Refused: `contract` |
| A changed consequential action declaration (v16, reserve bound to `selection.id`) | Issued and executed | Refused: `contract`. The registry test also refuses four other changed declarations under a hash it names, and a doctored registry entry |
| Extra agent data: a `selection` naming another hotel beside the server's confirmation | Issued and executed | Refused: `data`/`unexpected`, `contract` |
| Extra agent data: a confirmation with an added property; parameters | Refused at `data` (the engine) | Still refused |
| Altered context (Porto, 1 night) beside the server's confirmation | — | Issued. The emitted messages are byte-identical to the honest ones, with no "Porto" |
| No recognised contract: a session opened without a task | Issued; reserve refused `no-adapter` | Refused at issuance: `contract`; 0 commitments |
| A contract withdrawn after issuance (Node core; `contractFor` wrapped in the test) | — | Pressing the action is refused (`contract`): no commitment, no outbox row; re-issuance refused; with the contract restored, the same surface is accepted |
| A stored surface's state changed (its storage guard removed) | — | No contract found; refused |

## 7. The legitimate journeys

[after.txt](after.txt), and `s2b-contract`'s last test:

| Journey | A2UI | Result |
|---|---|---|
| hotel-results v3, Lumen Chiado, 2 nights | 0.9.1, 1.0 | Reserved; the booking matches the confirmation (hotel, dates, nights, guests, total, currency); completeness `completed` |
| conversion-review v2, E-1042 and E-1043 | 0.9.1, 1.0 | Converted with the reviewed project's name, owner and start date; completeness `completed` |

In both, the emitted `MetadataList` items and the `AlertDialog` props equal, pair for pair, what the reviewed template gives for the server's snapshot.

The cross-version and cross-credential duplicate tests (`s2b-identity`, hotel-results v4 and conversion-review v3 under their own contracts) pass unchanged.

## 8. Renderer evidence

[render/](render/). One command from the repository root: `bash docs/repositioning/s2b/confirmation-contract/render/run.sh`.

1. **Capture.** The legitimate journeys above write each emitted confirmation, unchanged, with the server's snapshot and the expectation worked out from the reviewed template: [render/emitted/](render/emitted/).
2. **Render.** Each is rendered by **Composer's own canvas**, `ProtocolCanvas` from `apps/composer/experimental/workspace/protocol-canvas.tsx`. That is `A2uiCanvas` on `@a2ui/react`, with the Astryx registry, the packaged catalog of the surface's version and, for 1.0, its companion types. It is bundled with the workspace's existing esbuild, the same way as the R1a host ([render/build.mjs](render/build.mjs)). Nothing is installed.
3. **Check.** Chromium, through the preinstalled Playwright 1.63.0, checks each page ([render/check.cjs](render/check.cjs)):
   - each label is a `<dt>` whose own `<dd>` holds its value;
   - both are visible: rendered, opaque, on screen, and not hidden from assistive technology;
   - each value is laid out after its own label and before the next one;
   - the accessibility tree has the same term and definition pairs;
   - the dialog shows exactly its title, its description and its two buttons;
   - no text is carried only in a placeholder or hidden element;
   - pressing the dialog's action sends the reviewed action with the server's identifier, and a 1.0 surface sends a `1.0` message.

| Confirmation | Result | What the person is shown ([render/shots/](render/shots/), [render/aria/](render/aria/)) |
|---|---|---|
| hotel-results v3, 0.9.1 and 1.0 | Pass | Hotel: Lumen Chiado · Area: Chiado · Destination: Lisbon · Check-in · Check-out · Stay: 2 nights, 2 guests · Price per night: USD 231 · Total: USD 462. Dialog: "Reserve Lumen Chiado?", "2 nights in Lisbon, {in} to {out}, for USD 462. Payment is taken when you reserve.", Not now / Reserve Lumen Chiado. Pressed: `reserve`, `{hotelId: "h-103"}` |
| conversion-review v2, 0.9.1 | Pass | Estimate: E-1042, Harbor Clinic fit-out · Client: Harbor Clinic · Total: €48,200 · Project name · Project owner · Start date. Dialog: "Convert E-1042 to a project?", "“Reviewed 0.9.1” is created for Harbor Clinic, …". Pressed: `convert`, `{estimateId: "E-1042"}` |
| conversion-review v2, 1.0 | Pass | The same for E-1043, Riverside Partners, €12,900 |

**Negative controls.** An honest emitted confirmation is doctored after emission, the way the reviewer's variants presented theirs, and checked against the same expectation. The checks must fail on each, and they do:

| Control | Failed on |
|---|---|
| `swap`: Price per night and Total values exchanged | Pairs; accessibility tree |
| `contradict`: dialog says "Free of charge." | Dialog description and text |
| `missing-row`: the Total row removed | Pairs; accessibility tree |
| `action-label`: action reads "Save this search" | Buttons; dialog text; no reviewed action to press |

`run.sh` exits non-zero unless all four confirmations pass and all four controls fail. [render/results.json](render/results.json) records each check.

**The limits of this evidence.**
- It observes these two definitions in Composer's canvas with the Astryx renderers. It does not cover another client's renderer, or a definition outside the registry; the latter cannot confirm at all.
- The canvas shows the alert dialog inline (`AlertDialogRender`, `isInline`), as Composer always has. A client that opens it as a modal is not covered.
- The pages use Astryx's CSS without the product's web fonts, so the screenshots use fallback fonts.
- Not consent (section 2).

## 9. Mutation controls

[mutations.py](mutations.py), run against the final source and tests. Output: [mutations.txt](mutations.txt). Each control was run against the three contract test files (14 tests).

| Id | Mutation | Result | Killed by |
|---|---|---|---|
| C-1 | **The new check removed at issuance:** a consequential surface with no contract is issued as an ordinary one | Killed (4 failed) | The six variants; unreviewed definitions; no task; withdrawn contract |
| C-2 | **The new check removed at issuance and acceptance:** any definition of the task's composition matches | Killed (6 failed) | The six variants; unreviewed definitions; extra data; no task; registry |
| C-3 | The definition hash not compared | Killed (2) | Another project's changed v3; registry |
| C-4 | The action declaration not compared | Killed (1) | Registry: changed declarations under a named hash |
| C-5 | The state not compared | Killed (1) | Registry: near misses |
| C-6 | Acceptance trusts the contract stored on the surface instead of the registry | Killed (1) | The withdrawn contract |
| C-7 | Data outside the contract allowed | Killed (2) | The selection override; no task |
| C-8 | The surface not rebuilt from the server's values | **Equivalent** | See below |

**C-8 is equivalent.** By the time of the rebuild, the earlier checks have already made the first instance's inputs equal to the rebuild's:
- the data's keys are within `material` and `context` (C-7's check);
- the snapshot supplies exactly `material`, and every material value must equal the agent's (lines 582–584);
- the context is passed through unchanged;
- the state is the contract's, because the contract was matched against the first instance's state.

The engine is deterministic, so both instances are the same. The rebuild stays as defence in depth: what a person sees is built from the server's values by construction, not only by comparison.

The historical catalogue (B1-1 to K-6, M1 to M10) was not rerun, as the owner directed; none of its subjects changed.

## 10. What this means for custom compositions

This is a temporary restriction of synthetic execution.
- **What it blocks.** No designer-authored composition, and no new version of a supported one, can carry a consequential action to execution until a person has reviewed its rendered confirmation and an entry is added in source. That includes cosmetic changes and identical content under a new version number.
- **What it does not affect.** Authoring, validation, approval, publication, and the rendering of non-consequential surfaces.
- **What is still needed.** A designer-facing confirmation-certification workflow for arbitrary custom compositions remains future work. It would need to establish, per definition, what this registry establishes by hand:
  - the material bindings;
  - the label each value sits under;
  - the dialog's statement of the transaction;
  - the action's declaration;
  - the renderer evidence;
  - who certified it, and how it is withdrawn.

## 11. Carried forward, unchanged

- **A deferred audit-reconciliation requirement (B1, not reopened).** An intent closed as `no-evidence`/`exhausted` keeps that outcome even when later adapter evidence establishes an attributed fence. In that case, a later dispatch meets the fence and fails the commitment, correctly attributed to the person, but the intent record and audit trail still say `no-evidence` ([../follow-up/REVIEW.md](../follow-up/REVIEW.md)). Reconciling a closed intent's historical outcome with later evidence is deferred. Alerting on `exhausted` intents is already required.
- **A limitation.** The settlement hard-kill window, between authorization and finalization, was not independently reproduced in workerd. It is evidenced on the Node core only; the reviewer's seven hard kills all landed after finalization.
- **Deployment requirements.** All of them still apply: decisions 149, 159 and 162, S2b's list ([../README.md](../README.md), section 11) and the remediation's ([../remediation/README.md](../remediation/README.md), section 11). This correction adds:
  - registry entries change only by a reviewed source change and deployment, never at run time;
  - each real tool needs its own reviewed confirmation contract before it can execute.
  - **mandatory change control (decision 198):** a contract pins the definition, not the toolchain, catalog profile or renderer. Any change to those requires a re-review of the registered confirmations' rendering before deployment, repeating at least the renderer evidence in section 8.

## 12. Checks

`pnpm test` and `pnpm -r typecheck` at the correction's head, as CI runs them:

| Check | Result |
|---|---|
| Authority | 36 files, 337 tests (the remediation's 323, plus the 14 contract tests). The 22 tests in `s2b-confirmation` and the 6 in `s2b-identity` (cross-version and cross-credential duplicates) pass |
| composer-core (shared rules) | 48 files, 937 tests |
| Composer (renderers) | 54 files, 859 tests |
| a2ui-ingest, agui-bridge | 4 files, 24 tests; 3 files, 10 tests |
| Every other package | Passed (block-bench 292, replay 25, shadcn-renderers 32, worker-runtime 19, wireframe-renderers 11, scenarios 5, contracts 2, a2ui-versions 2, web 6, agent 59) |
| Typecheck | Every package |
| Failing first | 4 of the 5 route tests fail at `c8a0186`. The fifth, the legitimate journeys, passes there and after |
| Contract controls | C-1 to C-7 killed, C-8 equivalent |
| Renderer evidence | 4 of 4 confirmations pass; 4 of 4 negative controls fail |
| Startup | Not repeated, as the owner directed. Module load adds one frozen four-entry list. A confirmation's issuance builds its instance twice, which is request-time work, not startup |
| Unchanged | No fixture, golden, baseline, corpus, browser pin, protocol output, packaged definition or Composer file |

PR CI on the exact head is reported on the pull request.

## 13. Files

| File | What |
|---|---|
| `apps/authority/src/confirmation-contracts.ts` | New: the registry, `contractFor`, `contractIdentity` |
| `apps/authority/src/execution.ts` | Issuance requires the contract, admits only its data, rebuilds from the server's values and binds the contract; acceptance finds it again |
| `apps/authority/src/confirmation.ts` | The canonical form binds the contract (`composer.confirmation/2`); the header no longer claims the token check establishes presentation |
| `apps/authority/src/refusals.ts` | The detail reason `contract` |
| `apps/authority/test/s2b-contract.test.ts` | New, 5 tests (local Worker runtime, both A2UI versions): the six variants, the other cases, the legitimate journeys with their emitted label-value pairs |
| `apps/authority/test/s2b-contract-registry.test.ts` | New, 6 tests: the registry as source |
| `apps/authority/test/s2b-contract-core.test.ts` | New, 3 tests (Node core): the stored binding, a withdrawn contract, a changed state |
| `apps/authority/test/s2b-confirmation.test.ts` | Updated expectations: v1 and the doctored v5 are now refused for want of a contract; scheme `/2` |
| `apps/authority/probes/variants.ts` | The reviewer's variants, byte-identical |
