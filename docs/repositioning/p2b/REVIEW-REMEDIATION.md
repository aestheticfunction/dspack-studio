# P2b: remediation of the independent review

**Status:** accepted after the follow-up review (ACCEPT), merged in #152 (merge commit `f223ac8`, at the reviewed head `00c908d`) and verified in production. See [ACCEPTANCE.md](ACCEPTANCE.md), which also records the follow-up review's accepted residual findings.
- **Reviewed head:** `ec44df42b7d5e2b72de6be245d5b65a8c0666638`.
- **Verdict accepted:** ACCEPT WITH CONDITIONS.
- **Scope:** only the findings below. No server-side authorization, infrastructure, Cloudflare permission, hosted AI, real external tool or other protocol was added.

## The product decisions applied

- **Native Spinner and Skeleton are kept, but only an experimental build activates them,** until a manual screen-reader evaluation is done. The public default draws them through the wireframe fallback, as before P2b.
- **Human approval is protocol-specific.**
  - A composition's definition, version and hash stay protocol-neutral.
  - A person approves what it is in one A2UI version.
  - A check is evidence. It never approves, and never moves an approval from one version to another.
- **Withdrawal is composition-wide.** It applies in every A2UI version.
- **A restoration needs a current check and a person's decision, and approves only the version it is made in.** A surface shown before the withdrawal is never actionable again.

## Findings, dispositions and evidence

Each finding was first written as a regression test. The test was run against the reviewed head and failed there, then passed after the fix (see Failing first, below).

| Finding | Disposition | What changed | Evidence |
|---|---|---|---|
| **B1:** Spinner and Skeleton ignore reduced motion; no default-build check; screen reader not evaluated | Fixed, and gated | Removed from `shadcnRegistry`. Activated only through `@dspack-studio/shadcn-renderers/native-loading`, which only the experimental workspace imports (`experimental/workspace/registries.ts`). `motion-reduce:animate-none` on both. | `spinner-skeleton.test.tsx`; `registry-parity` and `shadcn-v3-surface` back to their pre-P2b expectations (Spinner falls back). Browser: computed `animationName` is `spin`/`pulse` without reduced motion and `none` with it, both visible, at 0.9.1 and 1.0 (`composer-p2b-review.spec.ts`). Default build: `composer-p2b-default.spec.ts` (wireframe Spinner and Skeleton, no native slot). |
| **N1:** check evidence keyed by composition and version only; each load overwrote the other version's | Fixed | `withApproval` keys records by composition, version and A2UI version. `checkVersion` reads only its own version's record and names the others. | `p2b-review.test.ts` (workspace): both records coexist and each reads as current. Browser: both stored after switching. |
| **N1b:** `approvalStatus` ignored the A2UI version; pre-P2b records read as current; "the same as the checks recorded earlier" | Fixed | `approvalStatus` reports `protocol` as changed for another version, or for a record that names none. The check-record line names its version, and says when the earlier record counts for none. | Workspace and core tests; browser: the line names A2UI 1.0. |
| **N1b, eligibility:** a 0.9.1 approval counted at 1.0 once the 1.0 check passed | Fixed | Agent eligibility requires a person's approval for the version in use. These approvals are recorded in the authority (`authority.ts`, `approvals`): exact definition, version, `messageVersion`, generation and an id. Packaged approved definitions carry their 0.9.1 approval (`PACKAGED_APPROVAL_PROTOCOL`, generation 0). The Library offers **Approve v{n} for A2UI {version}** once everything else holds, and the labels say which version it is approved for. | Workspace tests (packaged, device, historical, repeated). Browser: approve at 1.0, then 0.9.1 unchanged. |
| **N4:** `host.approve` took another version's check and replaced the working approval | Fixed | `approve` and `restore` refuse an approval whose pins do not match the host's governor before anything is replaced, and the reason names what differs. | `p2b-review.test.ts` (core), both directions; `versions.test.ts` (revised, below). |
| **Revival:** after a withdraw and restore, a surface shown before the withdrawal accepted again | Fixed | The host counts withdrawals per composition and records the count each surface was shown under; `act` refuses a surface shown before the latest withdrawal. Settling is unaffected. | Core: both versions, and settle-only. Workspace: through `withdrawApproval` and `restoreApproval`. |
| **Duplicate prevention across versions** | Confirmed, kept version-agnostic | The duplicate guard and the journal match on composition, version, hash and action, never the A2UI version. A commitment also records `messageVersion`, as a fact only. | Workspace: pending at 0.9.1, refused at 1.0 in another tab and after a reload, and settled once. It passed before the fix too, which is the point. |
| **N2:** header clipped; Corpus, and at 320 px Playground, unreachable by pointer | Fixed | At 720 px and narrower, the destinations keep their own row and the selector stacks on the next (44 px). From 721 to 899 px the selector has a 44 px target and may wrap below. Fixed with it: the Corpus surface selector overflowing at 320 px. | Browser at 320, 390, 768 and 1280 px: each destination whole and inside its group, the element under its own centre, clicked with `page.mouse` and no scrolling; no horizontal page scroll; desktop on one row. |
| **N3:** focus fell to `body`; no announcement; `title` only | Fixed | A switch keeps the destination and returns focus to the selector. A visible notice and a polite live region (present before its text changes) say what was reset and that agents need approval per version. The selector has an `aria-describedby` explanation. | Browser: keyboard only (ArrowDown, ArrowUp, Tab, Enter). Focus is on the selector after each switch; notice, live region and dismissal all checked. |
| **N5:** four version definitions; a `v0.9.1` stream rendered but its action refused | Fixed | One definition, `packages/a2ui-versions`, used by the canvas, the AG-UI adapter, replay, composer-core's gate, the contracts bake and the governed host. **Alias policy:** `v0.9` and `v0.9.1` are both the 0.9.1 line (the 0.9.1 schemas: `enum ["v0.9","v0.9.1"]`); Composer still writes `v0.9`. | `version-boundaries.test.ts`: 10 stream cases through all five boundaries, with identical reasons, plus 12 host cases. `a2ui-versions-consistency.test.ts`: the emitter agrees. `p2b-isolation.test.ts`: the build script's map. Every fixture is unchanged. |
| **N6:** only `context` redacted; `userMessage`, `metadata` and `catalogId` accepted and dropped; raw actions spread into diagnostics | Fixed | The host accepts `name`, `surfaceId`, `sourceComponentId`, `timestamp`, `context`, and `catalogId` only as the surface's own (`ACTION_FIELDS`). Anything else is refused as `malformed`, naming the field, never its value. Diagnostics keep an allowlist (`action-diagnostic.ts`). The Corpus shows context keys only. | Core: refusals, no echo, typed values. Workspace: a synthetic private value in each field through a Playground session, absent from trace, records and storage; the allowlist. |
| **N7:** docs said Spinner and Skeleton were the only default change | Corrected | [README.md](README.md) now states every default-build effect: the stricter version boundaries (below), and none from Spinner and Skeleton. | — |
| **N8:** no P2b artifact markers | Fixed | 17 P2b markers in `check-default-artifact.mjs`, each confirmed present in the experimental artifact, plus a static test that no default source wires a P2b path. | Default artifact: 30 files clean of 73 markers. |

Also from N5: replay's `a2uiVersionAt` still has no caller in the applications. It is the check a replay consumer runs before handing a canvas a stream, and it now reads the shared definition.

## Method

- **Blast radius (pstack):**
  - every unit suite in the workspace;
  - the typecheck;
  - both builds and the default-artifact check;
  - the full experimental browser suite at 0.9.1 and 1.0;
  - the default-build browser suites;
  - the P0 conformance harness.
- **Prove it works (pstack):**
  - each finding was a failing test first, run against the reviewed head;
  - each artifact marker was confirmed present in the experimental artifact before its absence from the default one was taken as evidence;
  - reduced motion was measured from computed styles, not screenshots.
- **Boundary discipline (pstack):**
  - one supported-version definition for every boundary;
  - one allowlist for action fields, checked where the message enters;
  - one allowlist for what is kept for diagnostics;
  - the native renders behind their own entry point.
- **Responsive and interaction, report-only (gstack):**
  - 320, 390, 768 and 1280 px;
  - each control's own geometry, and the element under its centre;
  - pointer clicks at that point with no scrolling;
  - keyboard-only switching, with focus checked after each step.

## What a default build changes, exactly (N7)

- **Rendering:** nothing changes. Spinner and Skeleton draw through the wireframe fallback, as before P2b.
- **The canvas and the AG-UI adapter now check every message's declared version, in every build.**
  - A stream with no version, an unsupported one (`v0.8`, `0.9.1`, a number) or two lines is refused with the reason, and nothing of it is rendered or delivered.
  - Before P2b, such a stream reached `@a2ui/web_core`, which processed or rejected it on its own terms.
  - Everything Composer emits declares `v0.9`, so no shipped surface, fixture or corpus entry is affected (every suite and byte-identical fixture is unchanged).
  - It is still a behaviour change at a boundary: a third-party stream that relied on web_core's leniency is now refused.
- **The governed host is experimental-only.** Its changes reach no default build.

## Messages validated, and what is kept

- **Validated transiently:** the renderer's raw action message. It is read field by field by `actionOfMessage` and never stored, logged or passed on.
- **Kept:** the action event with exactly five fields; its recordable form (sensitive values replaced); and, in the experimental diagnostics only, `actionDiagnostic` (the allowlist, with other field names listed without values).
- **Upstream validator limitations:**
  - The pinned schemas accept `userMessage`, `metadata` and `catalogId`, so schema validation cannot reject a private value placed there. Composer's refusal is its own boundary, above the specification.
  - web_core writes those fields only when a surface's action names them, which no Composer surface does.
  - The schemas cannot express "`catalogId` equals the surface's catalog".

## Failing first

The regression tests were run against the reviewed head (`ec44df4`, in a separate worktree), then against the fix:

| Suite | At `ec44df4` | After |
|---|---|---|
| composer-core `p2b-review.test.ts` (N4, revival, N5, N6) | 7 fail, 3 pass | 10 pass |
| workspace targets, through the APIs that existed there (N1, N1b, revival, N5, N6) | 7 fail, 1 pass | 8 pass |

Every test that passed at `ec44df4` asserts preserved behaviour: settle-only recovery, a private context value reaching the caller once, typed payloads, and cross-version duplicate refusal.

## Revised expectations, and why

- **`versions.test.ts`:** a draft's check given to a host of the approved definition is now refused when it is given (N4), not accepted and then refused at `show`.
- **composer-core `protocol.test.ts` and `instantiate.test.ts`:** the refusal reasons are the shared definition's. A `v0.9.1` stream, or one mixing both 0.9.1 spellings, is one line (N5).
- **`registry-parity` and `shadcn-v3-surface`:** restored to their pre-P2b expectations. The default registry has no Spinner or Skeleton (B1).
- **Phone layout, experimental workspace:** the composition starts lower by exactly the height of the stacked A2UI selector row, the arrangement the owner preferred (N2). The D0 targets are unchanged otherwise; the spec measures the row.
- **The 1.0 browser project:** it starts from a person's approval of the packaged Hotel results v1 for 1.0, recorded once per worker through the real Library (`e2e/a2ui-version.ts`). At 0.9.1 the packaged approval already exists. Drafts a journey approves at 1.0 are approved for 1.0 by that journey.
- **Workspace unit tests that approve drafts:** they now share one authority per device store, as a browser has one per origin, so the approval a person records is the one later contexts read.
- **The legacy-migration browser tests at 1.0:** they test a device that has never kept an authorization record, so they opt out of the packaged 1.0 approval (`packagedApproval: false`), whose record would contradict that premise.
- **The 0.9.1 and 1.0 rendering comparison (`composer-p2b.spec.ts`):**
  - At 1.0, a person first approves Hotel results v1 for 1.0. That makes the Library around each surface the same in both versions; otherwise its longer "Approved for 0.9.1 only" label moves the surface by a fraction of a pixel at 390 px.
  - The window is 1,400 px tall. Every surface then fits, and Chromium never captures one by briefly changing the viewport. That brief change could trip the workspace's first-time-narrow rule mid-capture: it was timing-dependent, and present at the reviewed head too.
  - The widths and fixtures are unchanged.
  - **The pixel measurement is tighter in method, and bounded in tolerance.**
    - Screenshots are decoded in Node (`node:zlib`, checked against PIL byte for byte), not in the browser.
    - Each capture is a settled raster: no pointer over it, no scroll left behind, no transition running, and two consecutive captures byte-identical.
    - React's `useId` values are normalized in the DOM, as surface ids already were.
    - Pixels must be identical, or differ by at most two colour levels (of 255) on at most 0.1% of the surface.
    - Why the tolerance: under parallel load, with identical geometry, DOM, device pixel ratio and scroll, two browser contexts occasionally rasterize about 100 antialiased edge pixels of a rounded card one or two levels apart.
    - A control proves it hides nothing real. One character more on the live surface is detected, differing by far more than two levels.
    - The DOM must still be identical.
  - The recorded comparison (`evidence/visual-comparison.json`) is unchanged.
- **Reason order:** the protocol-approval reason is listed last, because a person can approve a version for an A2UI version only once everything else is resolved. The Playground's preflight therefore still leads with the fix that is actually needed (for Hotel search v1, its unmasked private field).

The P0, P1a, P1b and P2b evidence is unchanged: the 0.9.1 replay corpus, the 1.0 fixtures, the conformance baselines and the P2b visual comparison are as recorded. The rendering comparison was made in the experimental build, where native Spinner and Skeleton remain active.

## Outstanding: manual screen-reader evaluation

**Not done, and not claimed.** Before the default build may activate native Spinner and Skeleton, a person must confirm with NVDA, JAWS or VoiceOver that:
- each Spinner is announced once, with "Loading" or its given label;
- a hidden Spinner or Skeleton is not announced;
- a still (reduced-motion) Spinner still reads as loading.

The automated evidence (accessibility tree, attributes, axe, computed animation) is not a substitute.

## Durable server-side requirements for the next milestone

Recorded only; nothing of this is built.
1. **Approvals per protocol.**
   - An authorization record keys a person's approval by the exact definition (composition, version, hash) and the A2UI version.
   - It has an approval identity and a generation, and is written only by an authenticated person's explicit action, never by a check.
2. **Withdrawal and restoration.**
   - A withdrawal applies to the definition in every protocol version and is ordered by a server-side generation.
   - A restoration records an approval for one protocol version only, at a generation after the withdrawal.
3. **Issued surfaces.**
   - Each surface is bound to the approval identity, its generation and the A2UI version it was issued under.
   - The server refuses an action from a surface issued before the latest withdrawal, even after restoration.
4. **Commitments.**
   - A commitment records its protocol version and approval identity durably.
   - The duplicate guard stays protocol-agnostic: composition, version, hash and action.
   - Acceptance is one transaction, closing the local journal's two-tab window.
5. **One supported-version definition, served.** Both the server and the clients read it, with the same alias policy.
6. **The action boundary.** The server accepts only the five fields plus a matching `catalogId`, refuses anything else without echoing values, and never logs a raw message.
7. **Tenant scope.** Approvals, withdrawals, surfaces and commitments are scoped per tenant.
