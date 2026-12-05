# Independent review: D1.1b local authority publication workflow

| | |
|---|---|
| Repository | `aestheticfunction/dspack-studio` |
| Pull request | #164 (draft) |
| Reviewed head | `edc731dd176b3c2f9a5005b307a5b60c8a9174ce` |
| Base | `5bc4effff6858cde163fa9b6ff53efe43a3713ea` |
| CI | run 47483152763, attempt 1, on the reviewed head: success |
| Decision | **CHANGES REQUIRED** (four bounded client defects; section 11) |

This is a review by one reviewer in one session, using a scripted real browser against the real local runner. It is not usability research: no person other than the reviewer used the product, and nothing here says how designers will behave. Where a statement is a design judgment and not an observed behavior, it is marked *Judgment*.

No tracked application file was modified. Nothing was merged, deployed, provisioned or connected. No subagent, helper model, council or paid inference was used, and nothing was installed.

---

## 1. Executive product assessment

D1.1b delivers the loop it set out to deliver. On a fresh browser, without reading the prescribed sequence, I created a draft of Hotel results, edited its summary, ran the device checks, sent it, approved it for A2UI 0.9.1, published it to concierge-test, saw the authority select it and refuse the task for the missing confirmation review, stopped publishing it, and saw the authority select v4 again and report the task eligible. Each step was reachable by following the one primary action beside the status sentence. Every server state I saw was read back from the authority, and I confirmed each one independently through the runner's read routes.

The parts that carry the most risk are well made:

- **The runner boundary holds.** Every negative control I sent was refused where it should be (section 8).
- **Artifact isolation holds.** The connected client exists only in the local-only artifact, and no deploy path can name it.
- **Version identity holds.** Nothing I tried overwrote, merged, renumbered or substituted a version (section 4).
- **The synthetic scope is unmistakable.** One scope label, "Astryx sample · Local test authority (synthetic) · signed in as Ana", repeated in every confirmation dialog.

The defects are concentrated in one place: what the client says once the simple, single-group, single-protocol path is left. Four of them make the interface state something false about the authority, or let through a write the plan says must be refused:

| # | Defect | Where |
|---|---|---|
| B1 | "Check now" reconciles a lost Publish or Stop publishing against *any* group's record, so it reports the wrong outcome when a version is live to more than one group. Both directions reproduced. | `connected/connection.ts`, `checkNow` |
| B2 | Reconciliation asserts causal history and safety it cannot establish ("it did not happen. Publishing again is safe."), including against a *different demonstration* after a reset. | `connected/connection.ts`, `checkNow` |
| B3 | A version that asks for a private value, once masked, is offered "Send for approval", and can then be approved and published. | `workspace/library.tsx`, `asksPrivate` |
| B4 | "Offered to concierge-test: v4, exactly this version" is shown in A2UI 1.0, where the authority offers v4 in 0.9.1 only. | `connected/model.ts`, `levelsOf` |

B1 is the defect the review brief asked me to look for, and it reproduces exactly as suspected. All four are client-side, small, and need no authority, runner-architecture or idempotency change. None is a security defect: in every case the authority's own record stayed correct.

*Judgment:* the workflow feels like a design tool for the principal path. The canvas stays the largest thing on screen, the Publish panel is one of three inspector tabs and does not open by itself, and the status sentence plus one button tells a coherent story. Past the principal path (two groups, a second A2UI version, an uncertain write) the single per-version status and single primary action stop being able to say which group or which operation they mean.

---

## 2. What was reviewed, and how

**Read.** `PLAN.md`, `PUBLICATION.md` (section 6), the accepted D1 critique, `d11b/README.md`, `d11b/WALKTHROUGH.md`, the committed measurements and screens, the implementation diff (89 files, +9351 −57), in full: `connected/client.ts`, `connection.ts`, `model.ts`, `index.ts`; `apps/composer-runner/src/server.ts`, `allowlist.ts`, `demo.ts`; the `next.config.mjs` and `boundaries.test.ts` diffs; and the relevant parts of `panel.tsx`, `library.tsx`, `harness-page.ts`, `check-experimental-deploy.mjs`, `ci.yml` and `e2e/composer-local.spec.ts`.

**Built and run.** All three artifacts were built at the reviewed head (`build`, `build:experimental`, `build:local`). The runner was started with the documented command (`pnpm --filter composer-runner start`): product on `127.0.0.1:4317`, harness on `127.0.0.1:4318`, the authority in workerd on a loopback port. Each experiment used a fresh browser context and began with "Reset demonstration".

**Method.** The pinned gstack `design-review` (report only) and `plan-design-review` definitions, and the pstack principles experience-first, model-the-domain, boundary-discipline, blast-radius and prove-it-works, applied directly. The principal workflow was attempted before the walkthrough was read in detail.

**Independent truth.** For every claim below about the authority's state, the state was read through the runner's own read routes (`definitions`, `authority`, `publications`) separately from what the interface showed.

**Not done.** I did not re-run the Playwright suites locally; I verified them from the exact-head CI job log (section 9.3). I did not re-run the historical mutation catalogue. I did not re-walk D1.1a's scrolling examples by hand in the connected artifact.

---

## 3. Independent publication walkthrough

### 3.1 Unprompted attempt

Opening the harness address on a fresh profile shows a yellow bar, "Demonstration harness · outside the product · a local test authority with synthetic people and agents. Nothing here is live.", above the framed product. In the Library, Hotel results opens on v4 with the status "Published to concierge-test" and one primary action, "See what agents get".

Following only the primary action at each step:

| Step | Status sentence | Primary action |
|---|---|---|
| v4 selected | Published to concierge-test | See what agents get |
| after asking | Published to concierge-test · agents get this version | none |
| draft created from the "…" menu | Draft on this device · not checked | Run checks |
| checks pass | Draft on this device · checks pass here | Send for approval… |
| sent | On the authority · not approved | Approve for A2UI 0.9.1… |
| approved | Approved for A2UI 0.9.1 · not published | Publish… |
| published | Published · agents are told they can't run Reserve a hotel | Stop publishing v5 |
| stopped | Approved for A2UI 0.9.1 · not published | Publish… |

*Observed:* the only step not reachable from the primary action is creating the draft, which is in the "…" menu beside it. *Judgment:* that is the right trade for v4, whose honest next action is to look at what agents get, but it is the one discoverability risk in the loop and belongs in the human sessions (section 10).

### 3.2 The twelve-step demonstration

Reproduced end to end, each step read back from the authority:

| # | Step | Interface | Authority, read independently |
|---|---|---|---|
| 1 | Seed | Hotel search v2 and Hotel results v4 "Published" | both approved for 0.9.1, live to concierge-test |
| 2 | Full key | "Selected for Reserve a hotel: v4", "Eligible to run, for this key" | n/a (an observation) |
| 3–4 | Draft v5, edit the summary | "Draft on this device · not checked" | nothing stored |
| 5 | Device checks | "Draft on this device · checks pass here" | nothing stored |
| 6 | Send | "Sent: v5 is stored on the authority and can't change. Its checks for A2UI 0.9.1 pass there. It is not approved yet." | v5 stored, with the edited summary and the hash the panel shows |
| 7 | Server validation | "the authority's checks pass (this session, hh:mm)" | validation answered by the authority |
| 8 | Approve for 0.9.1 | "Approved for A2UI 0.9.1 on the authority: v5, exactly this content. A2UI 1.0 is approved separately. Nothing is published." | v5: 0.9.1 approved, 1.0 none |
| 9 | Publish to concierge-test | "Published v5 to concierge-test for A2UI 0.9.1." | v5 → concierge-test @ 0.9.1 live |
| 10 | Observation | "Selected … v5", "Not eligible to run", "not on engineering's reviewed list" | the task check's own answer |
| 11 | Stop publishing v5 | "Approved for A2UI 0.9.1 · not published" | v5 publication revoked; approval kept |
| 12 | Next observation | "Selected … v4", "Eligible to run, for this key" | v4 still live |

During the whole demonstration the page made requests only to `/runner/v1/` (`session`, `definitions`, `authority`, `publications`, `observations`, `candidates`, `validations`, `approvals`, `publications`). It made no session, act or settlement request, and the runner has no route for one (section 8). **Nothing performed a reservation or a payment.** No success state was mocked: with the runner's fault switch set, the same controls produced "outcome not known" and never a success.

Screens: [v4 published](screens/01-v4-published-1280.jpg), [publish dialog](screens/02-publish-dialog-1280.jpg), [v5 published, not eligible](screens/03-v5-published-not-eligible-1280.jpg), [v4 eligible again](screens/04-v4-eligible-again-1280.jpg).

---

## 4. Version identity and immutable submission (PD14, PD18)

| Case | Observed | Result |
|---|---|---|
| Sample version, approved in the sample (Hotel results v3) | "In the sample · not sent". Sent, it reads "On the authority · not approved". | Sample approval confers no server authority |
| Final on the device, not sent | "Final on this device · not sent"; "An approval on this device isn't shown while connected; it is not the authority's." | Correct |
| Stored on the authority, absent from the device (fresh browser) | v5 appears and renders; "this device didn't make it; it came from the authority". It is not written to browser storage. | Correct |
| Same number, same hash | The authority answers `changed: false`; one stored version. | Correct (wording nit, N9) |
| Same number, different content (Cara's v5) | 409 `version-conflict`; "Different on the authority"; nothing overwritten; "Send as v6…" stores v6. | Correct. [Screen](screens/11-version-conflict-1440.png) |
| Draft colliding with a newly stored version | The draft stays editable and is offered the next number. | Correct |
| Recovery with the next number | v6 stored; Cara's v5 untouched. | Correct |

Sending made the version immutable on the device and on the authority without approving it. Device checks, the authority's checks, a device approval and the authority's approval are drawn as four different things and never stand in for one another.

**The exception is B3** (section 6): the same Send path accepts a masked private-input version.

Nonblocking: after "Send as v6…", the device's old v5 still offers "Send as v7…" (N10); a device that holds its own v5 cannot view the content of the authority's different v5 (N11).

---

## 5. Agent observations (PD19)

**What holds.** Each observation names its group, A2UI version, test key label and reach ("may find, start and act" or "may only find"), its source ("local test authority") and the time asked. The five levels are drawn separately. Both groups, both A2UI versions and both keys were exercised:

- the find-only key reads "Not eligible to run, for this key: This key may not start or act on this task", for that key only;
- in A2UI 1.0 the task reads "Missing a screen … Not eligible to run: a screen is missing", never "screens in place";
- a missing confirmation review reads "Not eligible to run", attributed to engineering's reviewed list;
- an older listed version is described as still usable by an agent that names it exactly;
- changing the group, key or A2UI version never showed another selection's answer as this one's: each answer carries `data-group`, `data-key` and `data-a2ui`, and the panel says "Not asked for concierge-test with this key in A2UI 0.9.1 in this session" where it has none;
- a request that got no answer added no negative result: earlier answers stayed, dated, and marked "From before the authority stopped answering."

**B4: "Offered" ignores the A2UI version.** With v4 approved and published for 0.9.1 only, asking in A2UI 1.0 shows, in one panel ([screen](screens/08-B4-offered-in-a2ui-1.0.jpg)):

> RECORD v4 is not published to concierge-test for A2UI 1.0.
> **Offered to concierge-test: v4, exactly this version.** Versions of this composition listed to the group: v4.
> Nothing selected for "Hotel results". Missing a screen: no version of Hotel search is offered to this group in A2UI 1.0.

The authority's discovery answer lists v4 with `protocolVersion` 0.9.1 only. `levelsOf` matches the reference's composition, number and hash and never compares the entry's `protocolVersion` with the one asked. The brief requires that the offered result "matches exact immutable references and applicable protocol". It does not.

**Atomicity.** The runner's observation is several sequential requests with the group's key (discovery, the task list, one check per task) stamped with a single `askedAt`. Nothing in the runner calls it a snapshot. The panel's "Each answer holds for the moment it was asked" reads as one moment; it should say the answer was gathered in a few requests around that time (N4).

Nonblocking: Hotel results' observation also lists "Convert an estimate to a project", a task that only shares a capability step (N5); "See what agents get" asks and updates the sentence but leaves the panel closed, so the dated answer is not on screen unless the panel is opened (N6).

---

## 6. Private-input and confirmation boundaries

**Unmasked: refused, correctly.** Hotel search v1 asks for a loyalty number without masking. It reads "In the sample · asks for a private value", has no Send action, and the Publish panel says why.

**B3: masked, not refused.** From v1, "Create draft", then "Mask the field" in Checks:

1. the draft's checks pass and the primary action becomes **"Send for approval…"**;
2. the authority stores it (v3) and its checks pass there;
3. "Approve for A2UI 0.9.1…" succeeds;
4. "Publish…" succeeds: the record is live;
5. the status then reads "Published to concierge-test · agents aren't offered it", with no reason and no next action ([screen](screens/07-B3-masked-private-published.jpg)).

Read independently: v3 stored, approved for 0.9.1, publication live. Only the authority's discovery keeps it from agents. The client's own rule is `safetyIssues(v).some(i => i.code === "private-unmasked")`: it tests for the *unmasked* finding, so masking clears it. The README's requirement 1 ("Send refuses a version that asks for a private value, before anything is sent") is evidenced by a model test that passes `asksPrivate: true` directly; no test drives a masked version.

Two further consequences in the same flow:

- the Checks fix followed by an enabled "Send for approval…" is exactly the suggestion the brief rules out: that masking permits publication;
- the publish dialog's Rule voice said "v2 is published … so v3 replaces it in the authority's answer". It did not. The rule is stated as an outcome.

**Confirmation review: holds.** No control anywhere offers to review, certify or mark a step reviewed. The registry was unchanged throughout. The publish dialog separates the rule, "Not known" before publication, and "Last observed". For a version the authority has not selected for an agent, the panel says "Composer can't see the reviewed list. The authority says whether this version's confirmation step is reviewed only in its answer to an agent's key, for a version it selects for a task." It invents nothing.

*Judgment:* the Rule voice should be conditional for every version, not only masked ones ("if the authority offers v5 to this group, it selects the highest matching version"), so the dialog never reads as predicting the result (part of B3's fix; otherwise N7).

---

## 7. Uncertain writes and reconciliation (PD20)

This was the review's stated priority.

### 7.1 One target per version: correct

With the runner's fault switch, each write was lost before and after forwarding, then "Check now" pressed:

| Write | Lost before forwarding | Lost after forwarding |
|---|---|---|
| Send | not stored: reported so | stored: reported so |
| The authority's checks after Send | "On the authority", checks "not run in this session" | same; the checks can be run again |
| Approve | not approved (also CI's AC21 test) | approved (also CI's AC21 test) |
| Withdraw approval | not withdrawn | withdrawn |
| Restore | not restored | restored |

In every case the status read "… sent · outcome not known" with "Check now" as the one primary action, nothing was retried automatically, and no sentence said nothing had changed.

Publish and Stop publishing were exercised with two groups (7.2), not in isolation with one. Reading `checkNow`, its filter is correct when a version can be live to at most one group for the A2UI version, which is the only case the committed tests and demonstration reach.

### 7.2 B1: more than one group: wrong, both directions

`checkNow` settles `publish` and `stop-publishing` by filtering the version's records by `state === "live"` and A2UI version only. The pending marker (`{ kind, action, protocol, at }`) carries neither the group nor the publication id, so the check cannot tell which publication the lost request was about.

**(a) Publish to concierge-staging, lost before forwarding, while concierge-test is live.**
After "Check now": **"The publication records show v4 published for A2UI 0.9.1: the publication happened."**
Authority: v4 is live to concierge-test only. Nothing was published to concierge-staging. [Screen](screens/05-B1a-publish-to-staging-lost-check-now.jpg): the notice and, below it, the panel's own "Not published to concierge-staging for A2UI 0.9.1".

**(b) Stop publishing concierge-staging, lost after forwarding, with both groups live.**
After "Check now": **"The publication records still show v4 published for A2UI 0.9.1: stopping did not happen. Stopping again is safe."**
Authority: the concierge-staging publication is `revoked`. [Screen](screens/06-B1b-stop-staging-lost-check-now.jpg): the notice and, below it, "concierge-staging · A2UI 0.9.1 · ended by a person".

**(c) The same stop, lost before forwarding** reads "stopping did not happen", which is right only because the other group is still live. **Publish to staging lost after forwarding** reads "the publication happened", right for the same reason. The answer is the same whatever happened.

This is a material correctness defect: an authoritative-sounding sentence, produced by the control whose only job is to establish the truth, contradicts the authority, and in (b) is followed by "Stopping again is safe."

Related, same root (one status and one action per *version*, not per publication):

- **(d)** With v4 live to both groups and only concierge-staging asked, the status reads "Published · agents are told they can't run Reserve a hotel" with no group named, and the primary action "Stop publishing v4" opens "Stop publishing v4 to concierge-test": the first live record, not the group the sentence is about. The dialog does name the group, which is the only protection.
- **(e)** While one write is uncertain, the panel's other write controls stay enabled. A second lost write replaces the single per-version marker, and the first uncertain operation is forgotten without a word.

### 7.3 B2: causal history and "safe"

`checkNow` reads the current record and reports it as the fate of the earlier request.

- **An intervening change.** An approval that was never forwarded, followed by the same approval made from another tab, then "Check now": "the approval happened". The current record is approved; *that request* did nothing.
- **Another demonstration.** A Publish of v5 lost after forwarding (it was applied), then "Reset demonstration" in the harness, then "Check now" in the stale page. The page correctly turns to "The demonstration changed · reload to continue" and sends nothing more, but it also shows: **"The publication records show no live publication of v5 for A2UI 0.9.1: it did not happen. Publishing again is safe."** ([screen](screens/15-B2-check-now-after-reset.png)). It happened, in a demonstration that no longer exists. `checkNow` calls `refresh()`, which sets `sessionChanged`, and then reconciles anyway. The brief's requirement is that "an uncertain operation is not silently reconciled against another demonstration".
- **Every settle sentence** uses "happened", "did not happen" or "is safe". The record can establish what is true now. It cannot establish which request caused it, and "safe" is a promise about a retry the client cannot make.

### 7.4 Protection across reload, switching, reset and version changes

| Event while a write is uncertain | Observed | Assessment |
|---|---|---|
| Reload | The marker is gone; the page shows a fresh authoritative read. | Adequate: current state is true and no causal claim is made. The person is not told an outcome was pending (N2). |
| Switching the A2UI version | Same as reload: the marker and the session's observations and validations are dropped. | Acceptable, but it is not a reload and nothing says so (N2). |
| Selecting another version and returning | The marker is kept (it is keyed by version). | Correct |
| Person switched in the harness | Stale page: 409 `runner-session-changed`, "Nothing was sent". | Correct for new writes |
| Demonstration reset | New writes refused; "Check now" still reconciles (B2). | Defect |

No automatic retry occurred anywhere. No duplicate write was produced by the client by itself. A duplicate *unintended* write is possible by hand through (d) and (e).

### 7.5 What a fix needs (no new architecture)

Within the client only: record the group on a pending Publish and the publication id on a pending Stop; reconcile against that record alone; skip reconciliation when the session changed; and word every result as the current record ("The records now show v4 published to concierge-staging for A2UI 0.9.1") with neither "happened" nor "safe". No authority change, no idempotency key, no new endpoint.

---

## 8. Disconnected and partial states

| State | Observed |
|---|---|
| The runner has not answered since the page opened | "Can't reach the authority · nothing to show yet"; picker entries "Not known yet"; "Whether the authority stores v4 isn't known: it hasn't answered since this page opened."; approvals and publications "Not known until the authority answers."; every write disabled; "Try again" recovers. |
| An earlier read, then disconnection | "Can't reach the authority · showing what it said at hh:mm. Records and observations below are from then, not now. Nothing can be sent until it answers."; the earlier observation is `data-current="false"` with "From before the authority stopped answering."; writes disabled; device drafts can still be made and checked. [Screen](screens/09-stale-1280.jpg) |
| An observation request with no answer | "The runner didn't answer, so nothing was asked. Earlier answers stay as they were, dated." No negative result. |
| A candidate stored, then the authority's checks lost | "On the authority · not approved"; checks "not run in this session"; approving runs them. |
| Reload after validation | "the authority's checks: not run in this session" |
| Reload after an observation | "Not asked for concierge-test with this key in A2UI 0.9.1 in this session."; the confirmation answer returns to "Composer can't see the reviewed list." |

Old observations are dated and never drawn as current. Session-only validation and observation state is accepted as designed.

Of the four distinctions the brief names, three have their own wording: not checked ("not run in this session"), check failed ("On the authority · its checks fail"; read in the code and its model test, since I did not produce a failing authority check), and outcome unknown ("… sent · outcome not known", observed). "Not checked" and "result not retained in this session" share one sentence, "not run in this session", which after a reload is not strictly true: the check was run, and the page no longer holds the result. A wording change is enough; no endpoint is needed (N3). Similarly "so nothing was asked" is more than the page can know when no answer arrives; "no answer arrived" is what it knows (N3).

After "Try again" succeeds, the old notice "The runner didn't answer, so nothing was asked" stays on screen beside the recovered state (N8).

---

## 9. Runner, person switching and artifact isolation

### 9.1 Runner boundary (PUBLICATION.md section 6)

Sent directly to the running runner; every one refused as intended:

| Control | Result |
|---|---|
| Wrong `Host`, and `localhost` as Host | 421 |
| API without `X-Composer-Runner`; a foreign Origin; the harness's Origin; cross-site fetch metadata; a write with no Origin | 403 |
| `OPTIONS` preflight | 403, no CORS headers |
| Credentials, audiences, whoami, tenants, sessions, acts, settlements, agent routes | 404 |
| Wrong method on a listed path (`PUT`, `DELETE`) | 405 |
| A query string | 400 |
| Extra body fields, identity fields, wrong content type, an array, `__proto__` | 400 |
| A forged `Authorization` header | ignored; the runner signs as the harness's person |
| A stale instance or person generation | 409 `runner-session-changed` |
| Harness person switch from the product's origin, or with no Origin | 403 |

Also confirmed: both servers listen on `127.0.0.1` only (the runner's process tree is `pnpm` → `tsx src/main.ts` → `workerd`); the authority's own loopback port answers 401 `unauthenticated` without credentials, so its real authentication is active; the product's CSP is `frame-ancestors http://127.0.0.1:4318; connect-src 'self'`; twelve route entries, matched exactly; no key or signing material in any response, in storage or in the built files. Person switching, reset and faults exist only in the harness, outside the product frame.

The `boundaries.test.ts` change is exactly two things: `out-local` joins the ignored build directories, and one new test asserts that the runner is the only importer of the authority's harness, that nothing imports the runner, that it is private with no deploy script or Wrangler file, and that it listens on `127.0.0.1`. No existing assertion was weakened. `git diff base..head -- apps/authority packages` touches that one file only: **no authority source or shared-package change**.

The harness is trusted local synthetic tooling, as stated. It is not production authentication and is not presented as such.

### 9.2 Person switching and asynchronous safety

- **Ben (viewer, author).** The panel says who is signed in and with which roles "as last reported". Approve is refused with the roles named and no single cause. The primary action is "Copy approval request". [Screen](screens/10-ben-author-only-1280.jpg)
- **Direct requests as Ben.** Approve, publish, stop and withdraw sent straight to the runner: the authority answers 403 `forbidden`; state unchanged on read-back.
- **Clipboard only.** The request is copied, with the composition, number, hash and A2UI version; no network request is made.
- **Stale pages.** A page left open across a person switch or a reset is refused on its next write and told to reload; nothing is sent as the person it no longer shows.
- **No cross-demonstration joins** in what is drawn after reload. The exception is B2: "Check now" in a stale page.

Two findings:

- **"Copy approval request" fails inside the harness frame.** There it shows "The clipboard refused." with a hand-copy fallback; in a top-level tab it copies correctly. The harness's `<iframe>` has no `allow="clipboard-write"`, and the product is a different origin (another port). The walkthrough's G6 is run inside the harness, so every participant would meet the refusal (N1; one attribute in `harness-page.ts`).
- **A narrow race in the runner's `session()`,** read from the code and not reproduced: the person and generation are read after an `await`, so a switch at that instant could pair one person's roles with another's label for one answer (N12).

### 9.3 Artifact isolation

| Check | Result |
|---|---|
| `check-default-artifact` (local and CI) | "30 files clean of 89 markers" |
| `check-experimental-deploy --local-artifact` (local and CI) | "out-local carries all 4 runner markers; out-experimental carries none" |
| My own search of the three outputs | `/runner/v1/`, `X-Composer-Runner`, `X-Runner-Instance`, `runner-session-changed`, the local scope label and "Send for approval" appear only in `out-local` |
| Replacement mechanism | `NormalModuleReplacementPlugin` swaps `./connected` for `connected-off.ts` unless the local flag is set; the config refuses the flag without the experimental flag or with a deployable output directory |
| Deploy configuration | The Wrangler configurations name `out` and `out-experimental` only; nothing names `out-local`; the runner has no deploy script |
| CI | builds the local artifact, runs the isolation check, then the local browser suite |

One inert string, the test id `connected-check-now`, appears in a deployable experimental chunk. It comes from `library.tsx`, not from the client, and carries no behavior.

No production deploy path can select the local-only artifact.

---

## 10. Responsive and accessibility evidence

Measured in the product alone, IBM Plex Sans loaded, first-visit guide dismissed (as the committed measurements are), Hotel results v4.

| Viewport | Canvas frame top | Scope labels | Primary actions | Horizontal overflow | Canvas share, Publish panel open |
|---|---|---|---|---|---|
| 1440 × 900 | 176 | 1 | 0 or 1 | 0 | 78.7% |
| 1280 × 800 | 176 (bound 200) | 1 | 0 or 1 | 0 | 76.0% (floor 60%) |
| 1024 × 768 | **214 or 252** (see below) | 1 | 0 or 1 | 0 | 70.0% |
| 820 × 1180 | 290 (bound 300) | 1 | 0 or 1 | 0 | drawer |
| 390 × 844 | 355 (bound 360) | 1, two lines | 0 or 1 | 0 | drawer |

In every state measured (published, asked, panel open, "outcome not known") there was one scope label, at most one primary action, no horizontal overflow of the page or inside the panel, and a status sentence that was never clipped. The status with the longest text, "Publication sent · outcome not known", fits on one line at 390 beside "Check now".

**1024 px is state-dependent.** The committed figure, 214, holds when there is no primary action (after "See what agents get") and for the uncertain state. With a primary action beside the status (the first thing a person sees for v4), or with the Publish panel open, the toolbar takes another row and the frame starts at **252**. O1 records 214 only. It is inside what the owner provisionally accepted, but the record should say 252 (E3).

**First visit.** With the guide showing, the frame starts at 340 at 820 and 401 at 390. The README states the 401. [Phone](screens/12-phone-390.jpg), [phone, Publish panel](screens/13-phone-390-publish-panel.jpg), [phone, publish dialog](screens/14-phone-390-publish-dialog.jpg).

**Fallback faces.** At 390 the scope label stays on two lines and the frame at 355. At 820 the label wraps and the frame starts at 308 until the face loads: the accepted O8.

**Keyboard and dialogs.** From the version picker the order is picker, status, primary action. Confirmations are native modal dialogs: focus starts on Cancel, Tab cycles the group selector, Confirm and Cancel (and the browser's own stop), the page behind is inert, Escape closes, and at desktop widths focus returns to the control that opened it. The dialog fits at every viewport without scrolling; its buttons are 44 px high on narrow layouts and 32 px on desktop, as elsewhere. No interactive target in the connected surface is under 24 px. The two that are, the brand link (23 px high) and a text link in the first-visit guide (21 px high), are inline links outside it.

Two small findings: on narrow layouts Escape in a dialog also closes the Publish drawer behind it, and focus lands on the status (N13); after "See what agents get" the primary action is removed and focus falls to the document body (N14).

CI's axe runs report no finding at 1440, 820 and 390 over the stale state, the asked state and the send dialog.

The owner's provisional acceptance of O1 to O8 was respected: none is reopened here.

---

## 11. Regression and evidence

**Exact-head CI.** Run 47483152763, `head_sha` equal to the reviewed head, concluded success. From the `test` job's own log:

| Reported | In the log |
|---|---|
| 22 local-runner browser tests | "22 passed (1.4m)" |
| 34 runner tests | "Tests 34 passed (34)" |
| 907 Composer unit tests | "Tests 907 passed (907)" |
| 17 authority boundary tests | "test/boundaries.test.ts (17 tests)", within 418 passed, 3 skipped |
| 407 experimental browser tests | "407 passed (12.0m)", 3 skipped |
| Independent-agent interoperability | step 14, success |
| Default and experimental isolation | the two lines quoted in 9.3 |
| Other browser suites | 106 passed (4 skipped), 50 passed, 82 passed |
| Historical protocol conformance | `protocol-p0` job: success |

D1.1a's behavior is covered at this head by the 407 experimental browser tests, which include its remediation suite, against an artifact that carries no connected client.

**Negative controls (N, M, E, P, K, A, W).** Read and found sound for what they cover. None covers the four defects:

- **E1.** Lost-write reconciliation is tested for Approve only, in one group. There is no test for Send, Publish, Stop, Withdraw or Restore, none with two groups, and `connection.ts` has no unit test at all. AC21 is recorded "Met" on that evidence.
- **E2.** Requirement 1 (private values) is evidenced by a model test given `asksPrivate: true`; nothing drives a masked version.
- **E3.** The 1024 px figure (above).
- **E4.** No test asks in A2UI 1.0 with a version offered in 0.9.1 only and asserts the "Offered" line.

My independent controls: the runner requests in 9.1, the two-group cases in 7.2, the intervening-change and reset cases in 7.3, the masked derivative in 6, and the cross-protocol observation in 5.

---

## 12. Acceptance-criteria disposition

| Criterion | README | This review |
|---|---|---|
| AC2, AC3, AC13 (isolation, same-origin, diff scope) | Met | **Met** |
| AC4, AC26 (approval per A2UI version, from the authority) | Met | **Met** |
| AC5 (author-only refusal, copy approval request) | Met | **Met**; the copy fails inside the harness frame (N1) |
| AC6 (records per group and A2UI version) | Met | **Met** |
| AC7 (withdraw and restore) | Met | **Met** |
| AC8, AC9, AC25 (confirmation review is engineering's) | Met | **Met** |
| AC10 (sample approval is not the authority's) | Met | **Met** |
| AC11 (stale and unreachable states) | Met | **Met** |
| AC12 (no key material) | Met | **Met** |
| AC16 (codes translated) | Met | **Met** (tests read; not re-derived) |
| AC19, AC20 (immutable submission, conflicts) | Met | **Met** |
| **AC21** (lost answers reconciled from the authority) | Met | **Not met** beyond one group: B1, B2 |
| **AC22** (observations: source, time, key; levels) | Met | **Met in part**: "Offered" ignores the A2UI version: B4 |
| AC23 (missing screen prevents readiness) | Met | **Met** |
| AC15, AC24 (header rows, canvas position) | Met | **Met** at the tested widths; 1024 recorded low (E3) |
| **Requirement 1** (private values refused before Send) | Met | **Not met** for a masked version: B3 |
| Requirements 2 to 5 | Met | **Met** |

---

## 13. Material merge blockers

Each is a client change with tests. None needs an authority, shared-package or runner-architecture change.

**B1. Reconcile a lost Publish or Stop publishing against its own publication.** Record the group on a pending Publish and the publication id on a pending Stop; settle against that record only. With it: the status sentence and "Stop publishing" must refer to the same, named group (7.2 d), and a second write must not silently replace an unresolved one (7.2 e): either block further writes to that version until "Check now", or keep one marker per operation. Tests: both two-group cases in 7.2, before and after forwarding.

**B2. Report the current record, not the fate of the request.** Remove "happened", "did not happen" and "is safe" from every settle sentence. Do not reconcile when the session changed: say the demonstration changed and that the outcome in the earlier demonstration is not known. Tests: the reset case and the intervening-approval case in 7.3.

**B3. Refuse Send for any version that asks for a private value, masked or not.** Decide from the presence of the private input, not from the unmasked finding. The masked draft's status must say it cannot be sent and why, and "Mask the field" must not lead to an enabled Send. Make the publish dialog's Rule voice conditional. Tests: a browser test that masks Hotel search v1's derivative and asserts no Send, and that nothing is stored.

**B4. Match the A2UI version in "Offered".** A discovery entry counts only when its `protocolVersion` is the one asked. Test: v4 in A2UI 1.0 reads "not offered".

**With the fixes:** correct AC21's and requirement 1's evidence in the README, and add the tests in E1, E2 and E4.

---

## 14. Nonblocking refinements and deferred requirements

| # | Refinement |
|---|---|
| N1 | Add `allow="clipboard-write"` to the harness frame, before any human session: G6 depends on it |
| N2 | When a reload or an A2UI switch discards an unresolved "outcome not known", say so once |
| N3 | "not run in this session" after a reload → "not held in this session"; "so nothing was asked" → "no answer arrived" |
| N4 | Say an observation is gathered in several requests around the time shown, not at one moment |
| N5 | Do not list a task that only shares a capability step ("Convert an estimate to a project") under Hotel results |
| N6 | After "See what agents get", bring the dated answer into view or say where it is |
| N7 | If not done under B3: make the Rule voice conditional for every version |
| N8 | Clear "The runner didn't answer…" once "Try again" succeeds |
| N9 | A re-send of identical content says "Sent"; say it was already stored |
| N10 | After "Send as v6…", the device's old v5 still offers "Send as v7…" |
| N11 | Let a device that holds its own v5 view the authority's different v5 |
| N12 | Read the person and generation together in the runner's `session()` |
| N13 | On narrow layouts, Escape in a dialog should close only the dialog |
| N14 | Keep focus on the status when the primary action is removed |
| N15 | "Sending sent · outcome not known" reads badly; "1 publication ended … themselves" is ungrammatical; a connected draft's notice says "v4 stays approved in the sample" where the authority is the source |
| E3 | Record 252 px at 1024 with a primary action or the Publish panel open |

**Deferred, unchanged:** the Agents view per group and key, the staging pattern and "publish what you tested" (D1.2); navigation, project-scoped persistence and the Playground against an authority (D1.3); authority-side idempotency; a retained validation or observation history. None is asked for here. The multi-group defects in B1 are not a request for D1.2: publishing to a second group is already possible in this panel, so what the panel says about it has to be true.

### Assumptions that need actual designers

The updated walkthrough is sound as a script: goals as outcomes, no step lists, the three zero-tolerance beliefs kept, and it says plainly that no session has taken place and no one has been contacted. These are the assumptions this review could not test, and no automated run can:

1. That "Create draft" is found in the "…" menu when the visible primary action is "See what agents get" (G1).
2. That "Send for approval" is read as locking the version, and not as approving it (G1, question 6).
3. That the publish dialog's three voices are read at all, and that "Not known" is not taken for a fault (G1).
4. That "Published" and "Eligible to run" are understood as different, and that nobody concludes they can review the confirmation step (G2; zero tolerance).
5. That stopping a publication and withdrawing an approval are told apart (G3).
6. That the A2UI selector is found and "missing a screen" understood (G4).
7. That "Local test authority (synthetic)" means something, and whether the answer to "is anything live?" comes from the product's label or from the harness bar (G5).
8. That an author-only refusal is not read as a fault (G6), which first needs N1.
9. That "outcome not known" and "Check now" are understood without explanation. The walkthrough has no goal for it; consider one facilitator-triggered lost answer.

Participant recruitment is not a condition of integration, and none is requested.

---

## 15. Readiness for D1.1b integration

**Not ready at this head. Ready after B1 to B4.**

The architecture this increment introduced is sound and should not be reopened: the runner's boundary, the artifact isolation, the identity rules, the trust states for one group, and the product loop all hold under independent test. The four blockers are confined to `connected/connection.ts`, `connected/model.ts` and `workspace/library.tsx` and their tests. A diff-only review of that change, with the two-group, reset, masked-input and cross-protocol cases re-run in the browser, would be sufficient; a second full review is not needed.

## Decision

**CHANGES REQUIRED.**

The principal workflow is coherent and truthful, and its boundaries are well defended. But the control that exists to establish the truth after a lost answer states the opposite of the authority's record when a version is published to two groups, a private-input version can be sent, approved and published once masked, and an observation reports a version as offered in an A2UI version where it is not. The brief names the first as a material correctness defect if reproduced; it reproduced in both directions.
