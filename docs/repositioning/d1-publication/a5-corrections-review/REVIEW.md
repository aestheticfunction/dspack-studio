# A5 corrections: targeted independent acceptance

**Verdict: TARGETED REVISIONS REQUIRED.** One should-fix finding remains, **N1**. It is a residual of S1, and the fix is
two lines in one method plus a test. Nothing is blocking. The architecture, governance and scope hold, and no product
decision is needed.

| | |
|---|---|
| Repository | `aestheticfunction/dspack-studio` |
| Draft PR | #191 (open, draft, not merged, `mergeable_state` clean), head `claude/zealous-newton-5ctvpm` |
| Revised candidate | `f89ab9e803169cb0d743a0f7a3bf406a63109391` |
| Previously reviewed candidate | `69b5c1885c88b0f4abb3588cd827c07508cb78b6` (an ancestor of the revised candidate) |
| Expected main | `caae8dee134c3c8217b68485177b2aeeeb6dcba2` (the PR's base and the merge base) |
| Original independent review | `be412f1` on `claude/zealous-cori-db01w0`, [../a5-review/REVIEW.md](../a5-review/REVIEW.md) |
| Original review, preserved on the candidate | `539ffb6` (documentation only) |
| Exact-head CI | run `49341844031` (pull_request, attempt 1, success): `test` success, `protocol-p0` success, `production-hosted-ai-off` **skipped** |
| Emitter, generator | 0.10.0 and 0.7.1, declared and resolved; declarations, lockfile and `packages/` unchanged since `caae8de`. An inherited alias in `apps/composer`, `dspack-gen-theme` (generator 0.6.0, emitter 0.7.0), is also unchanged (`identity/identities-second-check.txt`) |
| Reviewer's stance | Independent and read-only. I did not modify the candidate or PR #191. I did not merge, deploy, activate anything, release packages, enable hosted AI, call a paid model or begin A6 |

This is a targeted pass. The owner authorized **B1, B2, S1 to S7 and O1** only. I re-examined those ten, the lifecycle
module that carries most of them, and the advisor's four hypotheses (A to D). I did not reopen accepted design decisions.

## 0. Dispositions

| Finding | Disposition | Basis |
|---|---|---|
| **B1** An earlier showing or evaluation applied to a newer choice | **Accepted** | §4. CR1 and CR2 at both versions, with every painted frame recorded: no frame ever shows another composition's surface |
| **B2** A showing begun before a withdrawal drawn after it | **Accepted** | §4. CR3 (hold verified past the authorization read) and three withdraw/restore cycles: nothing drawn, announced or explained |
| **S1** A stale evaluation replacing a newer refusal's reason | **Accepted for evaluations against evaluations; one residual across operation types: N1** | §4, §5.2. The latest-request rule is kept per kind. An older successful evaluation can still replace a newer refusal (or failure) that came from a showing's own authorization |
| **S2** A failed showing left busy for good, with an unhandled rejection | **Accepted** | §6. Busy always ends; no unhandled rejection in any probe; the wording separates failure from withdrawal; Check again recovers; stale rejections and completions change nothing. The CRB2 interplay is part of N1 |
| **S3** "commits something: asks for confirmation" | **Accepted** | §7.1 |
| **S4** An untrue recovery sentence for private values | **Accepted** | §7.1, §7.2 |
| **S5** J1's vacuous authority assertion | **Accepted** | §7.3. The helper reads the project's real authority store; a changed record is detected |
| **S6** The form knows more than an agent is told | **Accepted** (in words, as authorized) | §7.4. Discovery and its contract are unchanged |
| **S7** A 60 ms arrival timer taking focus back | **Accepted** | §7.5. No timer; no focus theft at 1×, 4× or 8× CPU; J6 10 of 10 per version |
| **O1** Evaluations on every parent render | **Accepted** | §7.6. Idle and resizing: 0 reads and 0 digests; cross-tab revisions still evaluate |

**Blocking:** none.
**Should-fix:** **N1** (§5.2), a residual of S1.
**Optional:** OA (§5.1), OB (§5.2), OC (§5.3), OD and N2 (§5.4 and §6), OT (§8.1). The DiscoveryPanel concern is not demonstrated (§10).
**Deferred and inherited, unchanged:** O2 to O7, I1 to I4, D1 to D3, R9's prerequisites for P4 and external consumption,
O6/A8, and the native shadcn/ui typed-input and table-text decisions (§11).

How evidence is labelled:
- **Reproduced:** I ran it myself, against the revised candidate's build unless stated otherwise.
- **CI:** read from the exact-head run's logs, not re-run.
- **Reported:** the implementer's claim, checked against code or artifacts but not re-run by me.

## 1. Identities and preservation

**Reproduced**, twice: before starting (`identity/identities-first-check.txt`) and before this verdict
(`identity/identities-second-check.txt`). Every identity in the brief matched both times. The ten values checked:
1. PR #191 head `f89ab9e…`, base `caae8de…`, draft and open.
2. The implementation branch at `f89ab9e…`.
3. `69b5c18` an ancestor of the candidate.
4. Main at `caae8de…`, and it is the merge base.
5. The review branch at `be412f1…` before this commit.
6. CI 49341844031 on `f89ab9e…`, conclusion success, attempt 1.
7. The `test` job succeeded.
8. The `protocol-p0` job succeeded.
9. `production-hosted-ai-off` was skipped.
10. Emitter `^0.10.0` / generator `0.7.1` declarations unchanged, with zero lockfile and `packages/` diff since `caae8de`.

**Original review preserved (reproduced):** `identity/preserved-reviews-check.txt`.
- `539ffb6` changes only `a5-review/`.
- The folder's tree is `a37cd109…` at `be412f1`, `539ffb6` and `f89ab9e`, with no diff between `539ffb6` and `f89ab9e`.
- `REVIEW.md` sha256 is `61ec556a…` at both ends.
- 126 files, all tracked; none untracked or ignored.
- From clean extracts of `539ffb6` and of `f89ab9e`, `sha256sum -c` passes all 125 entries.
- The earlier review trees are unchanged, and their checksums pass from a clean extract of `f89ab9e`: a3 32/32,
  a3-corrections 16/16, a4 44/44, a4-corrections 66/66, a4-sf1 47/47. a4-sf1 entered with the candidate's ancestry (`4c40bdd`), not with main.

**Records read:**
- the preserved `a5-review/REVIEW.md`;
- `functional/A5.md` §13;
- `functional/ROADMAP.md` §7.24;
- `functional/PROJECT-AGENTS.md`;
- the PR description (`identity/pr-191-body.md`, as fetched);
- the full diff `69b5c18..f89ab9e`;
- `functional/a5-evidence/corrections/`.

## 2. The lifecycle architecture

I read `apps/composer/experimental/workspace/simulation-lifecycle.ts` in full, along with its tests and its integration
in `agent-simulation.tsx` and `library.tsx`.

**It manages lifecycle only.** `REAL_OPS` (line 44) calls `discover(ctx)`, `authorizeReference` and `resolve` exactly as
the reviewed candidate called them. `discovery.ts`, `eligibility.ts`, `authority.ts`, `withdrawal.ts` and `runtime.ts`
are untouched by the corrections (`scope/scope-check.txt`).

Nothing in the module reconstructs eligibility:
- `standing` comes only from `authorizeReference`'s answer, from the showing's own authorization inside `resolve`, or
  from a failure;
- the description comes from `discover`'s `eligible` list;
- `visibleShown` combines that standing with the chosen reference and nothing else.

**How the relationships the brief lists are kept:**

| Relationship | How it is kept | Holds? |
|---|---|---|
| Exact reference | `chosen`. A showing keeps its own `reference`. `visibleShown` requires `sameRef(shown.reference, chosen)` | Yes (CR1, CR2) |
| Selection identity | `selection` rises on each choice. Every token carries it. `select()` also invalidates pending showings | Yes |
| Authority epoch | `revised()`, driven by `useEffect(() => life.revised(), [revision, life])` (`agent-simulation.tsx:100`), raises `epoch` and invalidates pending showings | Yes, once the revision reaches the simulation (§5.1) |
| Request identity | Separate `evaluations` and `showings` counters. `current(t, latest)` requires the latest request **of the same kind** | Per kind, yes. **Across kinds, no: N1** |
| Protocol | An A2UI switch remounts the workspace. `detach()` invalidates both counters, and the next mount builds a new lifecycle | Yes (L7, CRD leaving) |
| Input snapshot | `structuredClone(s.data)` and `keyFor` when a showing starts. The drawn surface keeps its own input | Yes (CK-EARLIER) |
| Rendered definition and surface | `shown.definition` and `resolution.surfaceId`. `ProtocolCanvas` is keyed by `surfaceId` and data key. Technical details read `visible.reference` | Yes (CR1: technical details always match the drawn surface) |
| Action explanations | `explain()` checks `surfaceId` against the visible surface. `noteNone` and `noteShown` check only that a surface is visible | `explain` yes; the other two: OC (§5.3) |
| Announcements and busy state | `said` and `showing` change only when a current result applies, or on `select`/`revised` | Yes for stale results (CRD). One gap in the announcement after recovery (N2) |

The design is sound and proportionate: one small class outside React, with the operations injected so the unit tests
hold real results. The one structural gap is the per-kind counter, which N1 exposes.

## 3. Method

My harness is independent of the candidate's (`probes/cr-gate.ts`). It does four things:
- **Holds the application's own work** by holding `crypto.subtle.digest`. That delays the app's promises without
  answering for them.
- **Counts every authority read** (IndexedDB `get` on the `authority` store), with that read's generation, approvals and
  withdrawals.
- **Holds cross-tab delivery** by wrapping the `BroadcastChannel` `onmessage` setter.
- **Can make a project database's transactions throw**, as a closing connection does.

**Transient detection.** The recorder logs every added and removed test-id node from mutation records, every painted
frame (one sample per `requestAnimationFrame`, with chosen reference, surface id, technical details, refusal, notes and
busy state), and every live-region text. A wrong surface that appears and is then removed is visible in the log even
though the settled DOM would not show it.

**Hold verification.** Where a hold must sit after the authorization read, I calibrate the read count in the build under
test and then confirm **0 reads during the drain**. Since `resolve` reads the authority once before drawing, that proves
the held work had already been authorized from the pre-change record.

| Item | Location |
|---|---|
| Probes | `probes/cr-async.spec.ts` (CR1 to CR4, CRA to CRD); `probes/cr-checks.spec.ts` (CK-S5, CK-O1, CK-L12, CK-EARLIER, CK-S7, CK-PANEL); `probes/cr-shots.spec.ts` (screenshots); `probes/cr-lifecycle-probe.test.ts` (unit, real fixture, own held operations) |
| Configs | `probes/playwright.cr.config.ts`; `probes/playwright.cr-cand.config.ts` (a wrapper of the candidate's config: this container's Chromium, its own port, a fresh server, and the artifact chosen by `CR_OUT_DIR`) |
| Re-run from the first review | `a5r-common.ts`, `a5r-functional.spec.ts`, `a5r-focus.spec.ts`, byte-identical to `../a5-review/probes/` (same sha256) and not copied again |

All runs were Chromium only, in this container, against artifacts I built at `f89ab9e`. Testing was against
`out-experimental` unless stated; `out-base` is the experimental build of `69b5c18`, built by me for failing-first.

## 4. B1, B2 and S1 under controlled delays

**Reproduced**, A2UI 0.9.1 and 1.0: `results/probes/run3-both.txt` (18 of 18 ran) and the per-test records in
`results/probes/cr-0.9.1/` and `cr-1.0/`. A probe that "passed" only means its sequence ran to the end; the findings below
come from its recorded frames and its assertions.

| Case | Sequence | Observed (both versions) | Result |
|---|---|---|---|
| CR1a: A completes after B chosen and drawn | Hold A's Show it; choose B; B drawn; release A | No surface added, no announcement, no frame with A's surface while B is chosen; technical details B's; busy ended | **Pass** |
| CR1b: A completes after B chosen, before B drawn, out of order | B's evaluation held; A's older showing released first; then B | Nothing drawn while B is pending; then B drawn with B's description and technical details; no A frames | **Pass** |
| CR1c: A → B → A | Choose A, B, A with answers held, released in any order | A drawn once for its new choosing (auto-show once per selection) with A's description, reference and technical details | **Pass** |
| CR2: rapid keyboard | Five arrow presses with every answer held; released newest first | Exactly one surface added in the whole run: the final choice. Never an intermediate one, never transiently | **Pass** |
| CR3: withdrawal after authorization, before drawing (B2) | Show it held after its single authorization read; withdraw in a second tab; release | 0 reads during the drain; no surface or note added; no "Shown:" announcement; the refusal reads "withdrawn" throughout | **Pass** |
| CR3b: withdraw and restore repeatedly during pending work | Three withdraw/restore cycles, each with a showing pending | No surface and no Show it while refused; after restoration "withdrawn and restored… Run its checks here", as before (I3, inherited) | **Pass** |
| CR4: out-of-order evaluations (S1) | Two revisions; the older evaluation released after the newer, in both orders | The newer reason stands in every frame; 0 reads during the drain | **Pass** |
| Leaving during pending work | Hold a showing; Back; release | Nothing delivered to the closed simulation; Try it again starts clean | **Pass** (CRD-5) |
| A2UI remount boundary | The switch is on Agents' toolbar, not in the simulation; switching remounts the workspace | L7 (both versions) and code: `detach()` invalidates both counters | **Pass** |

**Obsolete results change nothing.** For each case above I checked the transient log and the settled DOM. An obsolete
result never changed the surface, technical details, refusal, announcement, action note or busy state.

**Technical details and action notes follow the displayed surface.** Technical details are rendered from
`visible.reference`. Presses are explained from `visible.definition`, and only for the visible surface's id
(`simulation-lifecycle.ts:258-261`). CR1 confirms technical details always matched the surface in the same frame.

**B1 and B2 are accepted.** S1 is accepted for evaluations against evaluations. Across operation types see N1.

## 5. The advisor's hypotheses

### 5.1 A. Authorization while re-evaluation is pending: observation OA, not a defect

**Reproduced**, `results/probes/*/CRA (advisor A).json`.

1. **A change this tab has not received.** The broadcast is held. The earlier surface stays, and presses are explained.
   That is expected: nothing in the tab knows yet.
2. **A revision received but not yet evaluated.** `revised()` has run, shown by the set-aside marker on a pending
   showing, and the evaluation is held. In this interval:
   - the earlier surface stays visible;
   - a press is explained ("would send submit… Nothing was sent, and nothing ran");
   - Show it starts a new showing.

   That showing reads the authority itself, so it can only be authorized by the current record. Here it is overtaken:
   the evaluation's refusal raises `showings`. When the held evaluation completes with the refusal, the surface,
   technical details and note go at once, and nothing is announced as shown.

This matches the candidate's stated rule: a surface is drawn "only while … the latest evaluation allows it" (A5 §13.3),
and in this interval the latest completed evaluation does allow it. No newer authorization decision exists yet for an
earlier result to overwrite.

Naturally the interval lasts for one evaluation. A change elsewhere costs 5 authority reads and 30 digests
(CK-O1), a few milliseconds here.

**The React effect interval.** `ready` is committed first; `life.revised()` runs later, in the passive effect. In
between, a showing authorized before the change could still be current and be drawn, and then be cleared by the
re-evaluation's refusal.
- **Category.** That is the same as a showing that completes just before the broadcast arrives: authorized from the
  earlier record, completed before this simulation is told. Only a re-check after `show` inside `resolve` closes that
  window, which is **D2, deferred by the owner**.
- **Basis.** I established this by reading the code. I did not construct a probe that releases exactly between commit
  and effect.

Making the earlier surface inert while a revision is being evaluated would be an improvement. It is not required by the
authorized invariants, and I do not propose it as a requirement.

### 5.2 B. Cross-operation ordering: **N1, should-fix**

**N1. An older successful evaluation replaces a newer refusal, or failure, from a showing's own authorization.**

*Reproduction* (browser, **reproduced** at 0.9.1 and 1.0: `probes/cr-async.spec.ts` CRB and CRB2; records
`results/probes/*/CRB (advisor B).json` and `CRB2 (advisor B).json`):
1. Two approved compositions, A and B. Try A; A is drawn.
2. In a second tab, withdraw B. This is a revision here; A stays usable. Hold this tab's re-evaluation E after its
   reads; its read predates step 3.
3. Hold this tab's cross-tab delivery. In the second tab, open A and withdraw it.
4. In this tab, press Show it. The showing reads the authority and is refused by its own authorization: "Refused: Sign
   up v1 is no longer usable by agents on this device. Its approval is withdrawn on this device." The surface, technical
   details and Show it are removed. Correct so far.
5. Release E. It is the latest evaluation, of the same selection and epoch, so it applies `standing: ok`.

*Observed* (both versions, `forward.afterOlderEvaluation`):
- the refusal box disappears;
- step 3 offers the examples again;
- step 4 says "Not shown yet." with **Show it** offered;
- nothing is drawn, and nothing new is announced: the live region still holds the refusal sentence.

When cross-tab delivery is released, the revision re-evaluates and the refusal returns (`forward.afterDelivered`). That a
second Show it in the interval is refused again comes from the unit probe below; the browser probe did not press it.

CRB2 is the same sequence with the showing's transaction made to throw. "Couldn't show it just now… unknown until it is
checked again" is replaced by a usable standing, although nothing was checked again.

The unit probe (`probes/cr-lifecycle-probe.test.ts`, 6 of 6 ran; values in its assertions) shows the same:
- **B-forward-refusal:** after the showing's refusal → `refused`; after the older evaluation → `ok`, with nothing drawn;
  a second Show it is refused again.
- **B-forward-failure:** `unreadable` → `ok`.
- **B-reverse:** guarded (below).

*Location:* `apps/composer/experimental/workspace/simulation-lifecycle.ts`. `show()`'s rejection branch (lines 237-242)
and its own-authorization refusal branch (lines 244-248) set a new standing but do not invalidate pending evaluations.
`evaluate()` (line 189) checks only `this.evaluations`, so an evaluation started before the showing still applies at
lines 196-203. By contrast, `evaluate()`'s own refusal and failure branches raise `this.showings` (lines 185 and 192).

*Impact:*
- The simulation tells the designer a withdrawn version is usable again, until the next press or the delayed broadcast.
- It contradicts A5 §13.3 ("A refusal … from a showing's own authorization … ends what is pending") and §13.3's failure
  rule ("unknown until it is checked again").
- It contradicts the brief's check: "a later-arriving result cannot restore authorization merely because it belongs to a
  different operation type".
- It is the same kind of defect as the review's S1 (a stale evaluation replacing a newer refusal). Here the newer refusal
  came from a showing.

*What it does not do:*
- nothing withdrawn is drawn, announced as shown or explained;
- the governed host is never reached with a withdrawn reference, because `resolve` re-authorizes;
- no record changes.

*Reachability:* two approval changes in another tab within one evaluation window (milliseconds), with a Show it press
between them, before this tab processes the second broadcast. It is rare naturally but nothing prevents it. CRB2's trigger
is environmental. I did not measure a natural-timing frequency.

*Smallest correction:*
- In `show()`, add `this.evaluations++` in the rejection branch and in the own-authorization refusal branch, just as
  `evaluate()` raises `this.showings` in its own.
- Add a failing-first unit test: hold an evaluation, deliver a showing refusal (and separately a rejection), release the
  evaluation, and assert the standing stays refused (or unknown).
- The browser analogue is CRB's sequence.

No discovery, authorization or wording change is needed.

**OB (optional), seen in the same sequence.** Between the showing's own refusal and the broadcast's revision, step 1
still says "An agent on this device would find 1 composition it could use now", with the refused version's description.
That is the last discovery answer: the showing's refusal does not refresh `found`. The refusal box above it is correct
(`screenshots/n1-1a-refusal-box-0.9.1.png`). Naturally this lasts until this tab processes the broadcast, milliseconds.
The fix for N1 does not change it. Starting a fresh evaluation from the refusal branch would fix both, since `evaluate()`
raises `evaluations` itself; that is an option, not a requirement. The rejection branch should not re-evaluate by itself
("unknown until it is checked again").

**Reverse orderings are guarded.**
- **A showing completing after a newer evaluation's refusal** is discarded. The refusal raises `showings` (CR3; unit
  B-reverse).
- **An older evaluation's refusal arriving after a newer successful showing** clears the surface. That is the
  fail-closed direction. Within one epoch it needs a restoration elsewhere not yet delivered here, and that restoration
  is still refused here until re-checked (I3, inherited).
- **A successful evaluation followed by a successful showing** is consistent.

### 5.3 C. Delayed action explanations: observation OC

- `explain()` (renderer actions) checks the visible surface's id. A press on an obsolete surface cannot be explained
  against another surface. CRC (browser, both versions): a press on an earlier-data surface is explained and correctly
  marked as earlier data, and the note is cleared when the replacement lands.
- The zero-delay no-action callback (`agent-simulation.tsx:128-137`, `setTimeout(… life.noteNone …, 0)`) and
  `noteShown` check only that a surface is visible, not which one.
  - After unmount they do nothing (`attached`).
  - After a selection change or a refusal there is no visible surface, so they do nothing.
  - **Remaining case:** a replacement for the same selection lands within the zero-delay gap. Then the note applies to
    the replacement, with "earlier" computed against it. The unit probe C shows this: `earlier: false` for a press made
    on an earlier-data surface.
  - **Browser:** not reached. CRC's button sends an action, so the no-action path did not run there.
  - **Consequence if reached:** "*label* sends no action." without the earlier-data sentence. No wrong action, payload
    or authorization is stated.
- **Optional:** carry the surface id into `noteNone` and `noteShown`.

### 5.4 D. Retry and reattachment: observation OD

**Reproduced**, `results/probes/*/CRD (advisor D and S2).json`.
- **Failure during checking:** the auto-show is not consumed. Check again recovers and draws.
- **Failure during the automatic showing:** the auto-show is consumed for that selection. After Check again the standing
  is usable, step 4 says "Not shown yet." and **Show it** draws on press. The manual path is present and correct;
  choosing the composition again restores automatic showing.

  This is consistent with the adopted "once per selection" rule, so I record it as optional observation OD rather than a
  defect.
- **Attachment:** `attach()` only sets `attached`; it does not restore old tokens. `detach()` raises both counters, so a
  remount can never make an earlier request current (L7, CRD-5, unit D).

## 6. S2: failure recovery

**Reproduced** with `IDBDatabase.transaction` made to throw for the project database (CRD, both versions; L4 and L5 in
the candidate's spec):

| Check | Result |
|---|---|
| Busy ends | Yes, in both checking and showing failures. A stale completion does not end a newer "Showing…" (CRD-4) |
| No unhandled rejection | None in any probe or check. Each spec's `afterEach` asserts the page's error list is empty |
| Earlier content cleared when standing becomes unknown | Yes: surface, technical details and notes removed |
| Wording separates failure from withdrawal | "Couldn't show it just now… This is not a withdrawal or a refusal: whether agents can use it is unknown until it is checked again." No unavailable box |
| Check again recovers | Yes (§5.4) |
| A stale rejection cannot overwrite a newer result | Yes (CRD-3) |
| A stale completion cannot clear a newer busy state | Yes (CRD-4) |

**The conservative choice for a rejected showing is sound.** The candidate treats it as unknown standing, because the
rejection can come from the showing's own authority read. Clearing the earlier surface stops it standing as if its
authorization were known, at the cost of one Check again. The interplay with an older evaluation is N1.

**N2 (optional, accessibility).** After a failed showing and a successful Check again, the live region still holds the
failure sentence. Nothing announces that the standing is known again, while the page visibly offers Show it (CRD
`1.afterCheckAgain.said`, both versions). N1's sequence likewise leaves the refusal sentence in the live region. This
belongs with the O6/A8 obligations.

## 7. The remaining authorized findings

### 7.1 S3 and S4: wording

**Reproduced** in the built artifacts (`scope/wording-in-artifacts.txt`) and in the browser.

**S3.**
- "commits something: asks for confirmation" is gone from the simulation.
- The description says **"Consequential: an agent cannot commit this from a composition alone."**
  (`project-agents.ts:123`).
- The press note keeps **"An agent can't commit this from a composition alone. A task decides it, after a confirmation
  step."** (`project-agents.ts:24`). That is the governing wording of PROJECT-AGENTS §3.3, step 4, and it sits alongside
  "This project has no task".
- Neither says the action is authorized to commit, that a reviewed confirmation contract exists, that the composition is
  a task, or that pressing executes anything. Every explained action ends "Nothing was sent, and nothing ran.", and a
  button with no action says it "sends no action."
- The remaining "commits something" and "asks for confirmation" strings in the editor, approval and connected surfaces
  are inherited from main, with identical counts at `caae8de` and `f89ab9e`. They are I2, unchanged.

**S4.** The private-value reason now says "Nothing in this project makes this version available to an authority's
agents. The authority does not offer compositions that request private values." (`project-agents.ts:85`). That is
consistent with R22 (`../d11a/README.md` §7): no masking advice, and no claim of a screen "never offered". The old
sentence is absent from every artifact.

### 7.2 Private values (repeated)

**Reproduced**, `a5r-functional.spec.ts` P1 re-run at `f89ab9e` (`results/earlier-probes/fn-P1-*.log`; screenshot
`screenshots/fn-P1-press-note-*.png`).

The typed secret appears only in the password input's own value. It is absent from:
- visible text, technical details and the machine-readable disclosure;
- live regions and the console;
- every network request;
- localStorage and IndexedDB (byte-identical before and after).

The press note says "(private, not shown)". No commitment, session or task keys were written, and `host.act` is never
called. The editor's consequential checkbox did not stay checked in this run either (I4, inherited; screenshot
`fn-P1-0-consequential-not-marked-*`).

### 7.3 S5: the authority snapshot

**Reproduced** (CK-S5, both versions; the candidate's `storeDump` and `authorityOf` copied verbatim into the probe).

- The helper opens `composer.experimental.workspace.project.<id>`, the actual project's database, and its `authority`
  store. Its dump equals my own full IndexedDB read.
- The record is version 2, generation 0, `withdrawn: []`. Each composition has an approval with `messageVersion` equal to
  the A2UI version in use and a 64-hex `compositionSha256`.
- After a whole simulation, the helper's dump, every IndexedDB store and the project's localStorage records are
  unchanged.
- A real change is detected: B withdrawn in another tab gives "not equal", generation 0 → 1, and `withdrawn` naming
  open-slots v1.
- The snapshot is neither empty nor irrelevant.
- At 1.0 the device also has a workspace-level authority database. The helper correctly reads the project's.

### 7.4 S6: what an agent is told

**Reproduced** in code and in the browser.

- Step 3 says "This form uses your full composition definition, including item fields and value limits. An agent
  currently receives a more limited description, shown in step 1." It also says the examples are the designer's own and
  "not part of what an agent receives".
- Parameters are listed apart, as "set by the composition, not supplied by an agent". The note says the
  machine-readable description lists them with the data, and that supplying one is refused.
- The machine-readable disclosure is discovery's own entry, unmodified (`described` in `agent-simulation.tsx:112`).
- `discovery.ts` and the description contract are untouched by the corrections.
- The words are accurate to what discovery actually returns, including the parameter it lists with the data (R9, which
  remains a prerequisite, §11).

### 7.5 S7: arrival and return focus

**Reproduced.**

**CK-S7, 4 rounds per version, all the same:**
- Arrival focus is on the Agents heading.
- Tab moves to Back, and Back still has focus 1.2 s later.
- Six Tabs reach Try; Enter opens the simulation with its heading focused.
- Tab reaches Back to Agents; Enter returns focus to the originating Try button, still focused 1.5 s later.
- After that version is withdrawn, the fallback focuses the heading; there is no Try button.

**Earlier probes re-run at 1× and 4× CPU, and J6 at 1×, 4× and 8× CPU:** pass at both versions
(`results/earlier-probes/focus-*.log`).

**J6 alone, `--repeat-each=10`, both versions:** **20 of 20** (10 per version) (`results/regression/J6-repeat-10.txt`).
The first review saw 1 failure in 10 repeats and 1 in its full run; the race is gone with the timer.

### 7.6 O1: authority reads

**Reproduced** (CK-O1, both versions):

| Condition | Authority reads | Digests |
|---|---|---|
| Idle 5 s | 0 | 0 |
| Five resizes | 0 | 0 |
| Show it | 1 | 12 |
| An approval change in another tab | 5 | 30 |

When the chosen composition is withdrawn elsewhere, the simulation says it is withdrawn. Cross-tab revisions therefore
still evaluate. The candidate's L11 against the reviewed build measured 24 reads and 216 digests for four resizes
(`results/failing-first/`), matching A5 §13.2.

## 8. Stale data and interrupted showings

**Reproduced** (CK-EARLIER, CK-L12, both versions; L8 and L12).

- **A still-eligible surface showing earlier data is kept and marked.** "This shows the data from before your change.
  Show it again to see the change." A press on it adds **"This was pressed on the surface drawn with the earlier data, not
  the data in the form now."** The form keeps the designer's new value ("Changed in the form"). After Show it, the note
  has no earlier-data sentence. A designer cannot mistake an earlier-data press for one on the current form data.
- **Interrupted showings are set aside, not repeated.** "This device's approvals or compositions changed while it was
  being shown, so that result was set aside. Show it again to draw it as things are now." This appears **both with an
  earlier surface still drawn and with none**. After the drain the set-aside result is not drawn (no surface is added),
  and Show it draws again. That is the
  silent interruption defect ae8f7c4 fixed: the condition no longer requires `!visible` (`agent-simulation.tsx:418`).
- **Assessment.** The three decisions (keep, explain against the earlier data, set aside without repeating) are coherent
  with D4 and with B2. Automatically repeating would draw under conditions the designer did not ask for. Accepted.

### 8.1 OT: the candidate's transient detection

**Optional.** L2 and L9's "drawn since" detector queries the live DOM when the mutation callback runs, so an add and a
remove in the same batch could be missed. My detector reads the mutation records themselves and also found no transient
surface, so the conclusion stands; only the test's sensitivity is limited.

## 9. Test integrity

### 9.1 Failing first

**Reproduced.**

**Units at `3395b5b`:** 21 failed, 18 passed (`results/failing-first/units-at-3395b5b.txt`).
- `simulation-lifecycle.test.ts` 16 of 16 failed, every one a stub throw ("A5 corrections stub: subscribe") after the
  real fixture loaded.
- `project-agents.test.ts` 5 failed:
  - real behaviour: S4's sentence and S6's parameter split (`['title','headline']` against `['headline']`);
  - placeholder constants: S3, S6's step-3 words, S2's words.
- This matches A5 §13.4.

**Browser, against `69b5c18`:** the candidate's lifecycle spec at `f89ab9e`, run against `out-base` (the reviewed
candidate's experimental build, made by me in a separate worktree): **22 failed, 2 passed** (L7 at both versions).
`results/failing-first/lifecycle-spec-against-69b5c18.txt`.

| Kind | Tests (both versions) | Failure |
|---|---|---|
| Real behaviour | L1 (B1), L2 (B2), L3 (S1), L6 (B1 case 11), L9 (B2 revival), L10 (S7), L11 (O1) | A's surface drawn for B; a surface drawn after refusal (0.9.1: transiently, `drawnSince` 1); the "withdrawn and restored" reason; A not drawn on return; focus taken from Back; 24 reads and 216 digests on resize |
| Real behaviour plus a missing control | L4, L5 (S2) | The failure wording is absent, **and** `afterEach` records "unhandled rejection: The database connection is closing." |
| New wording | L8 | No earlier-data sentence on the press note |
| Missing control | L12 | No set-aside notice in that build |

A5 §13.4 reports 20 failed and 2 passed for L1 to L11. L12 was added later, so 22 and 2 is consistent.

**L12 at `7e7a603` is reported, not reproduced.** I did not build `7e7a603`. The one-line diff confirms the reported
cause: the notice required `!visible`.

### 9.2 The correction commits

- **`7feec00`** (harness) adds `result.catch(() => undefined)` to a held operation's promise while it waits. The same
  promise, rejection included, is still returned to the code under test, and nothing is swallowed for the application.
  No assertion is removed.
- **`7e7a603`** changes tests only by adding assertions, apart from one replacement:
  - S6's two step-3 assertions in J1 (line 438);
  - in J2, the only line removed after `3395b5b` (`toContainText("commits something")`) is replaced by S3's new sentence
    plus a not-contains check for "asks for confirmation" (line 521).

  `project-agents.test.ts` is unchanged after `3395b5b`.
- **`ae8f7c4`** adds L12 and one screenshot line.

No meaningful assertion was weakened (`git diff 3395b5b..f89ab9e -- '*.test.ts' e2e/`).

### 9.3 Hold points

The candidate's spec measures where to hold in the build under test (`a5-gate.ts`: `digestsAfterShowRead`,
`readsWhileRestoring`). It does not use fixed counts.
- **L2:** `armed(1, after-1)` holds after the first authority read, inside the showing, so authorization was already
  decided from the earlier record. My CR3 confirms with 0 reads during the drain.
- **L3:** its count includes the evaluation's reads.
- **L9:** holds after the restoration's measured reads.

I found no hold that accidentally tests an earlier authorization stage.

## 10. Regression, scope, isolation and CI

**Independently run**, at `f89ab9e`:

| Suite | Result |
|---|---|
| `simulation-lifecycle.test.ts` + `project-agents.test.ts` | 39 of 39 (`scope/unit-lifecycle-project-agents.txt`) |
| Composer units | **1,501 passed** in 92 files (`results/unit/unit-composer.txt`; my probe test was kept out of the tree for this count) |
| composer-core units | **1,104 passed** in 54 files |
| `pnpm -r typecheck` | exit 0 |
| Lifecycle spec and J1 to J7, both versions | **38 of 38** (24 + 14) (`results/regression/a5-lifecycle-and-J1-J7.txt`) |
| J6 `--repeat-each=10`, both versions | **20 of 20** (`results/regression/J6-repeat-10.txt`) |
| V6d, discovery, withdrawal, authority, Playground (the Sample), tasks, A3 conversion, A3 corrections, A4 data fields, both versions | **194 of 194** passed, none skipped or failed, 8.2 min (`results/regression/targeted-regressions.txt`) |
| The reviewer's probes and checks | Probes 18 of 18 (`results/probes/run3-both.txt`). Checks: `results/checks/run1.txt` 20 passed and 2 failed (CK-S7 at both versions, a harness error in its fallback, §13), then CK-S7 and CK-PANEL 4 of 4 (`run2.txt`) and CK-PANEL at its second hold point 2 of 2 (`run3-panel.txt`, inconclusive, §10). P1 and the focus probes are in `run1.txt` and pass |

**Scope (reproduced, `scope/scope-check.txt`).** `69b5c18..f89ab9e` changes 12 non-documentation files:
- the simulation; the discovery panel and the library, whose only changes are S7's return and arrival focus effects;
- `project-agents` and its test;
- the new lifecycle and its test;
- `check-default-artifact.mjs` (the four new markers);
- the candidate's gate, the A5 specs and the experimental config (the new spec).

Nothing changed under any of these:
- `packages/`, `apps/authority`, `apps/agent`, `composer-runner` or `web`;
- the lockfile, manifests, workflows or Wrangler configuration;
- schemas, protocol baselines or prepared-gates locks;
- composer `lib/`, `authority.ts`, `discovery.ts`, `runtime.ts`, `eligibility.ts`, `withdrawal.ts` or `authoring.ts`.

Approval criteria are therefore unchanged.

**Isolation (reproduced, `scope/isolation-markers.txt`, `scope/check-default-artifact-negative-control.txt`).**
- **Default build:** `check-default-artifact` reports "30 files clean of 123 markers".
- **Each of the eleven A5 markers** (the seven original and the four new): absent from `out`, present in
  `out-experimental` and `out-local`.
- **Negative control.** The markers are effective, not merely listed: with the experimental build placed as `out`, the
  check exits 1 and reports all eleven. The default build was then restored and is clean.
- **Local-only:** `check-experimental-deploy --local-artifact` reports "out-local carries all 4 runner markers;
  out-experimental carries none".

**Exact-head CI 49341844031**, read from the logs (`ci/job-151838994085.log`, `ci/job-151838994465.log`; ANSI-stripped
copies `ci/test-clean.log`, `ci/p0-clean.log`):

| Item | Expected (reported) | From the log |
|---|---|---|
| Composer units | 1,501 | 1,501 (`test-clean.log:1822`) |
| composer-core | 1,104 | 1,104 (`:596`) |
| Experimental browser | 921 passed, 5 skipped | 921 passed, 5 skipped, none flaky (`:2457-2458`) |
| Other browser runs | | default config 109 (4 skipped), composer smoke 120, composer agent 90, local-only 59, agent experimental 10 |
| Default artifact | | "30 files clean of 123 markers" (`:2359`); local deploy check passes (`:2513`) |
| Hosted-AI-off | skipped | **skipped, not passed** (job 151838997110) |
| Protocol P0 | baseline unchanged | "baseline unchanged" (`p0-clean.log:364`). Its known upstream failure rows are baselines, not passing tests: spec-runner conformance pass 66, fail 33 (diagnostic 14 and 32); python-a2ui-core pass 35, fail 17, n/a 8; catalog-schema pass 2, n/a 2 |
| Overview ratio | 1.75 | 1.7476; strip 1.1026; element counts unchanged (531/831/598/1368); limits 1.35 and 2.1 unchanged |

**Overview 1.75, attributed honestly.**
- It is above the 1.40-1.70 watch range recorded in the A3 and A4 reviews and below the 2.1 limit.
- No Build strip, Overview or stage code changed in the corrections. Outside the simulation, the only changes are S7's
  focus effects in the discovery panel and `library.tsx`, which run only on Agents.
- The ratio was 1.64 at `69b5c18`, and the implementer reports 1.65 at `f8b6038`. A4's exact head had 1.74 with no
  overview change.
- On this evidence it is runner variance, not a regression of A5's.
- I did not re-run to obtain a better number, and no threshold changed.

**The shared DiscoveryPanel's unguarded refresh.** `refresh` is `setResult(await discover(ctx))` on each revision, with
no request guard.
- My CK-PANEL tried to make an older refresh land after a newer one, holding after the 4th and then the 2nd read. Six
  reads still occurred during the drain each time, so the hold was not established, and the Try control was not visible
  in that state.
- I therefore **did not demonstrate** any failure of A5's acceptance criteria. Recorded as inconclusive
  (`results/checks/*/CK-PANEL.json`, `run3-panel.txt`).
- It remains a separate future concern for V6d and the Sample, not an A5 finding.

## 11. Scope discipline: what is preserved

- **O2 to O7:** deferred, as classified.
- **I1 to I4:** inherited, unchanged. I2's inherited wording and I4's checkbox were observed again.
- **D1 to D3:** separate future decisions. D2 (re-check after `show` in `resolve`) is the only remedy for OA's residual
  window.
- **R9:** A5 §13.5 records seven prerequisites. A complete agent-facing input contract is a **prerequisite for P4** and
  for external consumption, as the first review recommended. S6 corrected the words, not the contract, and was not
  meant to.
- **O6/A8:** retained (N2 joins them).
- **Native shadcn/ui typed input and table-text binding:** unchanged decisions.
- **Roadmap boundaries:** unchanged. No P3, P4, C5c, Playground, Publish, live execution, catalog expansion or A6 work
  entered.

## 12. Reported versus independently verified

| Claim (A5 §13 and the PR) | Status |
|---|---|
| The original review preserved unedited in `539ffb6` (126 files, 125/125) | **Reproduced** |
| Earlier reviews unchanged | **Reproduced** |
| B1, B2 and S1 corrected | B1 and B2 **reproduced**. S1 **reproduced for evaluations**; across operation types **not**: N1 |
| S2 corrected; no unhandled rejection | **Reproduced** |
| S3, S4 and S6 wording | **Reproduced** in artifacts and browser |
| S5's helper reads the project's database and detects a change | **Reproduced** |
| S7: no timer; J6 10/10 | **Reproduced** (20 of 20 repeats) |
| O1: 24 reads and 216 digests before, none after | **Reproduced**, both sides |
| Lifecycle spec failing first: 20 failed, 2 passed (L1 to L11) | **Reproduced** as 22 and 2 including L12 |
| Units failing first: 16/16 stub; project-agents 5 (2 real) | **Reproduced** |
| L12 failed first on `7e7a603` | **Reported**; cause confirmed by diff |
| Experimental 921 passed and 5 skipped; units; local-only; real agent; P0 | **CI** (read from logs); targeted subset **reproduced** |
| Overview 1.65 at `f8b6038` | **Reported** (not in the exact-head run) |
| No foundational, toolchain or lock change | **Reproduced** |

## 13. Harness errors, discrepancies, decisions and limitations

**My harness errors, all corrected and marked in the probes' comments:**
- CR1 assumed a stable surface id. Ids are fresh per showing, so I compare by composition prefix. Its frame mark was
  taken while B was still chosen, so frames are filtered to A chosen.
- CR3 used a strict-mode `.or()` locator; replaced.
- CRD's 120-character truncation hid "Create account"; the probe now matches "Create your account".
- CRB and the CK-S7 fallback: the second tab reopened the last composition (B), so the probes switch through All
  compositions. CRB first timed out at 7 minutes.
- CK-PANEL's two hold points were not established (§10).
- The screenshot spec first used a 1280 px viewport, where the Build screen list is not visible, so both tests timed
  out at the first step (`results/screenshots/run1-at-1280px.txt`). It now uses 1440 px, as the probes do. Refusal-box
  shots were then added (`run3.txt`). Each run also repeats N1's sequence and asserts that the refusal disappears.
- CRC's button sends an action, so the no-action path was covered only by the unit probe.
- In `scope/isolation-markers.txt`, an "exit 0" printed after a pipe is `tail`'s. The pass lines themselves are the
  evidence, and the negative control's exit 1 is genuine.
- I first looked for the earlier reviews' `SHA256SUMS` at the folder top level; they are in `evidence/` (noted in the
  file).

**Discrepancies:**
- A5 §13.4's 20/2 is before L12; mine is 22/2 with L12. Consistent.
- §13.3 says a showing's own refusal "ends what is pending". It ends pending showings, not pending evaluations (N1).

**Decisions:**
- N1 is should-fix, not blocking: nothing withdrawn is drawn and the governed path stays authoritative. It is not
  optional: it fails a check the brief names, and it is the authorized S1's defect by another route.
- OA is not a defect under the authorized invariants. I did not create a new requirement.
- The DiscoveryPanel concern stays out of A5.

**Limitations:**
- Chromium only; no Safari, iOS or VoiceOver testing.
- The React commit-to-effect interval (OA) was assessed by reading the code, not by probe.
- N1's natural frequency was not measured.
- I did not build `7e7a603`.
- CI's full regression is read from logs; I ran the targeted subset listed above.
- Screenshots are at A2UI 0.9.1 only.

## 14. Evidence

| Folder | Contents |
|---|---|
| `identity/` | first and second identity checks, preservation check, the PR body as fetched |
| `probes/` | the reviewer's gate, specs, unit probe and configs |
| `results/probes/`, `results/checks/` | run logs and per-test JSON records (frames, adds/removes, live-region text, read and digest events) |
| `results/earlier-probes/` | the first review's P1 and focus probes re-run at `f89ab9e` |
| `results/failing-first/` | units at `3395b5b`; the lifecycle spec against `69b5c18` |
| `results/unit/`, `results/regression/` | units, typecheck, browser regressions |
| `scope/` | scope diff check, builds, isolation markers and the negative control, wording in artifacts |
| `ci/` | run and job metadata, raw and ANSI-stripped logs |
| `screenshots/` | N1: the refusal box (`n1-1a`), steps 3 and 4 refused (`n1-1`), after the older evaluation (`n1-2`), the refusal again after the revision (`n1-3a`, `n1-3`). Set aside with and without a surface (`l12-1`, `l12-2`); the failure wording (`s2-1`); P1. A2UI 0.9.1, device scale factor 2. The run logs are in `results/screenshots/` |
| `SHA256SUMS` | every file in this folder except itself |

## 15. Verdict

**TARGETED REVISIONS REQUIRED.** The one remaining actionable finding is **N1** (should-fix): in
`simulation-lifecycle.ts`'s `show()`, a refusal or failure from the showing's own authorization must also invalidate
pending evaluations, with a failing-first test. Everything else authorized is accepted: B1, B2, S1 for evaluations, S2,
S3, S4, S5, S6, S7 and O1. The observations OA, OB, OC, OD, N2 and OT are optional and do not prevent acceptance.

I stop at this verdict. I did not implement corrections or modify PR #191, and I did not merge or begin A6.
