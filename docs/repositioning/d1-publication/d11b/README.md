# D1.1b: one real loop on the local test authority

**Status: accepted and integrated.** The final independent diff-only review of the remediation (ACCEPT) is preserved in [../d11b-review/remediation-review/](../d11b-review/remediation-review/); the owner accepted it, and PR #164 was merged at the accepted head `63c5874` (merge commit `3667e86`) and verified on `main` and in production ([ACCEPTANCE.md](ACCEPTANCE.md)). Nothing is deployed or connected to anything outside the computer it runs on. The first independent review is preserved in [../d11b-review/](../d11b-review/REVIEW.md) (CHANGES REQUIRED); its blockers and the authorized refinements are corrected as recorded in [REMEDIATION.md](REMEDIATION.md). The sections below describe D1.1b as reviewed, before integration.
- **Where it runs:** only in a separate local-only artifact (`apps/composer/out-local`), served by a local demonstration runner (`apps/composer-runner`) on 127.0.0.1, against the local test authority with synthetic people, agent groups and keys.
- **What did not change:** the public Composer, its default build and the deployable experimental build contain no authority client. `apps/authority/src`, the confirmation registry and the shared packages are unchanged.
- **People:** no participant has been recruited or contacted.

| | |
|---|---|
| Base | `main` at `5bc4eff` (D1.1a, merged), plus `de3d6cf`, the final D1.1a review, kept as its own docs commit |
| Head | `63c5874`, accepted and merged as `3667e86` ([ACCEPTANCE.md](ACCEPTANCE.md)) |
| Plan | [../PLAN.md](../PLAN.md), section 3.2, and section 4 (AC2 to AC13, AC16, AC19 to AC23, AC25, AC26) |
| Boundaries | [../PUBLICATION.md](../PUBLICATION.md), section 6, boundaries 1 to 10 |
| Walkthrough | [WALKTHROUGH.md](WALKTHROUGH.md): goals G1 to G6 for human sessions, which have not taken place |
| Screens | [screens/](screens/): the demonstration and the trust states at 1440, 1280, 1024, 820 and 390 px, with [measurements.json](screens/measurements.json) |

## 1. What was built, by plan item

| Plan item (section 3.2) | What a designer sees | Where |
|---|---|---|
| **Connect** | Each request is a same-origin relative request to `/runner/v1/…`. The client has no address setting. The scope label says "Astryx sample · Local test authority (synthetic) · signed in as Ana". The roles, as the runner last reported them, are at the top of the Publish panel. | `connected/client.ts`, `connected/panel.tsx` (`PersonLabel`), `library.tsx` |
| **The Library from the authority, joined with the device** (PD14) | A version is its composition id, its number and the hash of its final form. A stored version the device lacks is added and drawn like any other. The same number with other content is a conflict, offered as the next number and never merged. A draft's hash is never compared. | `connected/index.ts` (`adoptStored`), `connected/model.ts` (`placeOf`) |
| **Send for approval** (PD18) | One dialog: "v5 becomes final on this device … Sending doesn't approve it." It finalizes on the device, stores on the authority, then runs the authority's checks. Each step's outcome is its own: a stored version whose checks got no answer reads "On the authority · no result of its checks here", with "Run the authority's checks" (their result can't be read back). A definition that declares a private input, masked or not, is never offered Send, and nothing is made final by refusing it (B3). | `library.tsx` (`finalizeHere`), `connected/connection.ts` |
| **Approve, publish, stop publishing, withdraw, restore** | **Approve:** the button, the dialog and the notice name the A2UI version. **Publish:** the dialog has three labelled voices, Rule, Not known and Last observed, and says nothing about the version's review status. **Stop publishing:** keeps the approval. **Withdraw:** asks for a reason and ends every publication. **Restore:** works per A2UI version; the other version's publications stay voided. | `connected/panel.tsx` (`ConnectedDialog`), `library.tsx` (`connectedPrimary`) |
| **Copy approval request** (PD8) | An author-only person's primary action. It copies a request naming the composition, the number, the content hash and the A2UI version, and says it is synthetic. It is clipboard only: nothing is sent anywhere. | `connected/model.ts` (`approvalRequest`) |
| **What agents get** (PD19) | Asked with a test key the runner holds: full, or find-only. Each answer shows its source, the time asked and the key's label. It holds for that moment and that key. The five levels are each drawn from the answer: published record, offered, selected, screens in place, eligible to run. An answer from before a publication change is marked old and never drives the status sentence. | `connected/panel.tsx` (`WhatAgentsGet`, `ObservationView`), `connected/model.ts` (`levelsOf`) |
| **The six trust states** (PD20) | Section 4. A write whose answer was lost is reconciled from the authority's state ("Check now") before anything is sent again. | `connected/model.ts` (`statusOf`), `connected/connection.ts` (`checkNow`) |
| **The codes, translated** | One table, matched exactly. Every authority refusal, runner refusal, step, task and confirmation code has its own sentence. `forbidden` names the roles as last reported and asserts no single cause. An unknown code gets a generic sentence that names no cause and repeats nothing sent. | `connected/codes.ts` |
| **The local demonstration runner** (PD4) | Section 2. The person is switched, the demonstration reset and faults set in a harness bar outside the product frame: "Demonstration harness · outside the product". | `apps/composer-runner/` |

**The D1.1a review's requirements** (PLAN.md section 3.2, items 1 to 5):
1. **Private values:** a definition that declares a private input, masked or not, is never offered Send or "Send as vN", and the Send handler refuses it before anything is made final or sent. On this device a masked one may still be approved and simulated (D1.1a, unchanged); the panel says "A masked private input may be approved and simulated on this device, but this definition cannot be sent for publication to agents." **Corrected evidence:** at the reviewed head this was evidenced only by a model test given `asksPrivate: true`, and a masked derivative of Hotel search v1 could be sent (review B3, E2). It is now driven in the browser: a masked, checked draft in A2UI 0.9.1 and 1.0, and a final masked version approved on this device, are never offered Send and store nothing (`composer-local`, "B3: …", three tests; [REMEDIATION.md](REMEDIATION.md), section 3).
2. **Send step:** "How a version reaches agents" now has the send step in six steps, and keeps "Passing here is not passing there".
3. **Real states:** the status sentence draws the authority's real states. "On this device" and "in the sample" stay distinct. A device approval is never shown while connected: such a version reads "Final on this device · not sent" (AC10).
4. **Confirmation answer:** the confirmation-step section shows the authority's actual answer for the selected version (`confirmation-answer`, `data-confirmation`). Before anyone asks, it says only where that answer comes from.
5. **Real 1.0 approval:** A2UI 1.0 is approved through the interface against the authority, not by a fixture (`composer-local`: "AC4, AC26 and AC23").

## 2. The runner's boundaries (PUBLICATION.md section 6)

| # | Boundary | How it holds | Evidence |
|---|---|---|---|
| 1 | Loopback, Host and Origin checked | Two servers, product and harness, each listening on `127.0.0.1` explicitly. Every request's Host must name the server it reached. Writes need the product's own Origin; a missing Origin is refused. | `runner.test.ts`: "listens on 127.0.0.1 and refuses a request whose Host names anything else"; "refuses the API without its header, from another origin, or from another site"; "a write needs the product's own origin, sent". `boundaries.test.ts`: the server listens on `127.0.0.1`, and nothing binds every interface |
| 2 | Allowlisted routes, no prefixes | 12 entries, each an exact path and method. Ten map to one admin route each in the demonstration's project; `session` and `observe` are the runner's own. Each body must match exactly its entry's fields, in the authority's formats. Credential issue and rotation are unreachable. | `allowlist.test.ts` (4 tests); `runner.test.ts`: "never reaches a credential, agent or tenant route, under any spelling"; "answers the product's own server routes (/api/*) with a JSON refusal" |
| 3 | No agent route forwarded | A single runner operation, `observe`, asks discovery and `check_task` with a key it holds, and returns the answers with the key's label. Session and acting routes are unreachable. | `runner.test.ts`: "an observation is the runner's: the source, the time asked, and the key it was asked with, by label" |
| 4 | Keys stay in the runner | Two keys per group, full and find-only, issued at seeding. Every response from the product server is scanned for every key and the signing key, and refused whole if one appears. | `runner.test.ts`: "no answer the page or the harness can get holds key material (AC12)", and its negative control. `composer-local`: responses, storage, the page, the console and every file of the artifact (section 3, AC12) |
| 5 | Reseed on every start, no state kept | Each start and each reset seeds a new demonstration in a new temporary directory. Ctrl-C and SIGTERM remove it synchronously. | `runner.test.ts`: "reset seeds a new demonstration: new instance, the seeded versions only, Ana, no faults, the old state removed". `signals.test.ts` (2 tests) |
| 6 | No address setting | The client is created, never configured. The page's CSP allows `connect-src 'self'` only. | `runner.test.ts`: "serves the page with a policy that lets it frame only in the harness and connect only to itself". `composer-local`: every request is same-origin |
| 7 | No authority client in the deployable build | `next.config.mjs` replaces `./connected` with `connected-off.ts` in every build except `build:local`. That build requires both flags and writes only to `out-local`. The deploy check refuses a deployable artifact that carries any runner marker. | `next-config.test.mjs` (3 tests); `experimental-deploy.test.mjs` (4 tests); `check-experimental-deploy.mjs --local-artifact`: "out-local carries all 4 runner markers; out-experimental carries none"; `check-default-artifact`: 30 files clean of 89 markers |
| 8 | Person switching is harness chrome | Ana and Ben are switched in the harness bar, never in the product. Writes carry the demonstration's instance and the person generation. A page left open across a switch or a reset is refused, and told to reload. | `runner.test.ts`: "a write naming another demonstration, or an earlier person, is refused"; "the harness is chrome only". `composer-local`: "the harness: …" and "a page left open across a reset …" |
| 9 | Default person and an author-only person | Ana (viewer, author, approver, publisher) and Ben (viewer, author). Cara, an author, exists only for the harness's "another person stores a different v5". | `composer-local`: AC5, AC20 |
| 10 | Its own location; an authorized boundary-test change | `apps/composer-runner`, private, with no deploy script and no Wrangler. The single change to the authority is the reviewed allowlist in `apps/authority/test/boundaries.test.ts` (section 9). | `boundaries.test.ts`: "the local demonstration runner is the one allowlisted importer, and nothing imports it" |

## 3. Acceptance criteria

| AC | Result | Evidence |
|---|---|---|
| AC2 | **Met** | Boundary 7. Isolation markers survive minification: the check reads the built chunks. |
| AC3 | **Met** | Boundaries 1 and 6. `composer-local`'s demonstration records every request the page makes: none leaves the product's origin. |
| AC4 | **Met** | `composer-local`, the demonstration: after approving v5 for 0.9.1 and reloading, the panel reads approved for 0.9.1 and not for 1.0, from the authority. No person or time is shown for an approval. Model: "AC4 and AC26". |
| AC5 | **Met** | `composer-local`, "AC5: an author-only person …": Ben is refused with the roles as last reported and no single cause, and is offered "Copy approval request". The authority's state is read back unchanged. Model: "AC5"; codes: "forbidden names the roles as last reported". |
| AC6 | **Met** | The demonstration: "Record Published to concierge-test for A2UI 0.9.1", "Record Not published to concierge-staging …" and "Record Not published to concierge-test for A2UI 1.0", each drawn from the publication records. |
| AC7 | **Met** | `composer-local`, "AC7: withdrawal needs a reason and ends every publication; restoring one A2UI version leaves the other voided". Model: "AC7". |
| AC8 | **Met** | The demonstration: v5 is published, and the observation reads selected v5, eligible to run false, "is not on engineering's reviewed list". After stop publishing, the next observation reads selected v4, eligible to run true. The confirmation registry is unchanged. |
| AC9 | **Met** | The demonstration: no control's text, label or title offers to review, certify or mark a step reviewed, and no panel sentence says approval covers it. Model: "AC9 and AC25: no primary action reviews or certifies anything". |
| AC10 | **Met** | The demonstration: Hotel results v3, in the sample and not on the authority, reads "In the sample · not sent", says nothing of approval, and is offered Send. Model: "AC10". |
| AC11 | **Met** | `composer-local`, three tests:<br>- the runner stops answering after an answer: the last answer stays, dated and marked old;<br>- asking what agents get while it does not answer marks every earlier answer old (fixed during review, section 6);<br>- a runner that has not answered since the page opened: nothing from the authority is drawn (fixed during review).<br>Model: "AC11". |
| AC12 | **Met** | No key or signing-key text appears in any runner response, `localStorage`, `sessionStorage`, IndexedDB store, the page's HTML, the browser console or a page error (the demonstration), or in any file of the local-only artifact ("AC12: no file of the local-only artifact holds key material"). The runner refuses whole a response that would carry one. Credential and agent routes are unreachable (boundary 2). The committed screens show key labels only, and `measurements.json` was scanned. |
| AC13 | **Met** | Section 9. |
| AC16 | **Met** | `codes.test.ts`, 6 tests, held against the authority's own closed sets read from its source: every code has its own sentence, `forbidden` asserts no single cause, and an unknown code gets the generic sentence and repeats nothing. |
| AC19 | **Met** | The demonstration: after Send, the authority lists v5 with the edited summary and its hash, which the panel shows under Technical details. The device copy has no editor, and the number cannot take other content (model: "AC19 and AC20"). |
| AC20 | **Met** | `composer-local`, "AC20: a different v5 already on the authority is a conflict, offered as v6; nothing is overwritten". |
| AC21 | **Met after remediation** (the review found it not met beyond one group: B1, B2) | **Corrected evidence.** At the reviewed head, lost-write reconciliation was tested for Approve only, in one group, and `connection.ts` had no unit test (review E1); Check now settled a Publish or a Stop against any group's record, named a request's fate ("happened", "is safe"), and settled from a reset demonstration. Now each write whose answer is lost names exactly what it was sent for, holds every other write for that version until Check now, and is settled in words about what is true now, never across a reset or a person switch. Evidence: `composer-local`, "AC21: …" (two tests) and the 16 "B1: …" and "B2: …" tests (Send, Approve, Withdraw, Publish and Stop publishing, before and after forwarding; two groups; another tab; a reset, a person switch, an A2UI switch and a reload); `connection.test.ts` (20 tests on the real `Connection`, including Restore and Validate); [REMEDIATION.md](REMEDIATION.md), sections 1, 2 and 5. |
| AC22 | **Met after remediation** (the review found it met in part: B4) | `composer-local`, "AC22: an observation names its source, time and key; the find-only key's answer is that key's". Model: "AC22". **Corrected evidence:** at the reviewed head "Offered" ignored the A2UI version, so v4, offered for 0.9.1 only, read offered when asked in 1.0 (review B4, E4). "Offered" and the list of offered versions now count a discovery entry only for the A2UI version asked and the exact composition, number and content hash: `composer-local`, "B4: …"; model, "B4: …" (4 tests); [REMEDIATION.md](REMEDIATION.md), section 4. |
| AC23 | **Met** | `composer-local`, "AC4, AC26 and AC23": in A2UI 1.0, before 1.0 is approved, the step reads missing, never "screens in place" or "eligible to run". Model: "AC23". |
| AC25 | **Met** | The demonstration asserts the publish dialog's whole text against review-status wording. Negative control P2 (section 5) catches a dialog that asserts one. |
| AC26 | **Met** | The demonstration and "AC4, AC26 and AC23": Approve's button, dialog and notice each name the A2UI version, at 0.9.1 and at 1.0. Model: "AC26: a live publication in the other A2UI version does not make this one published". |

**Test counts at the head (after remediation):**
- `composer-local`: 43 browser tests (22 before; 20 for B1 to B4 and 1 for N1 added);
- `composer-runner`: 35 tests (1 for N12 added);
- composer's unit suite: 936 tests, including 56 for the connected client: 36 for the model and 20 for the connection (`connection.test.ts`, new);
- authority boundaries: 17;
- D1.1a's library and workspace browser suites: 68.

## 4. The six trust states (PD20)

| State | What the page says | What it offers | Evidence |
|---|---|---|---|
| **Loading** | "Asking the authority…". Nothing the authority decides is drawn; a draft's device facts are. | Nothing | `statusOf` (`loading`) |
| **Disconnected** (no answer since the page opened) | "Can't reach the authority · nothing to show yet". The panel says "Not known until the authority answers" and draws no authority state. | Try again | `composer-local`, "a runner that has not answered since the page opened"; model "AC11" |
| **Stale** (an earlier answer, then none) | "Can't reach the authority · showing what it said at 09:41". Records and observations stay readable, marked old. | Try again; nothing can be sent | `composer-local`, AC11 (two tests); [14-stale-1280.jpg](screens/14-stale-1280.jpg) |
| **Partial** | "On the authority · no result of its checks here": v5 is stored; its checks were asked for and no answer came, so their result can't be read back. | Run the authority's checks | `composer-local`, "partial: …" |
| **Refused** | The code's sentence. A role refusal names the roles as last reported, with no single cause. A page left open across a reset reads "The demonstration changed · reload to continue". | Copy approval request; Reload | `composer-local`, AC5 and "a page left open across a reset …" |
| **Uncertain** | What was sent, with its A2UI version and group: "Approval for A2UI 1.0 sent · outcome not known", "Publication to concierge-staging for A2UI 0.9.1 sent · outcome not known". Every other write for that version waits; reading does not. Kept across an A2UI switch and a reload (this tab only); after a reset or a person switch it stays unknown, and is never settled from the new demonstration. | Check now, which reads exactly what was sent and says what is true now; never "Send again" (PD20) | `composer-local`, AC21 and "B1: …", "B2: …"; `connection.test.ts`; [12-uncertain-1280.jpg](screens/12-uncertain-1280.jpg), [13-uncertain-settled-1280.jpg](screens/13-uncertain-settled-1280.jpg), [20](screens/20-unresolved-guard-1280.jpg) to [23](screens/23-reloaded-earlier-write-1280.jpg) |

## 5. Negative controls

Each control mutates the code, runs the tests, and is undone. A control is caught when at least one test fails.

**Runner (N1 to N11), all caught, rerun at the head:**

| # | Mutation | Caught by |
|---|---|---|
| N1 | No synchronous state removal on exit | `signals.test.ts` (2 failing) |
| N2 | Host not checked | `runner.test.ts` |
| N3 | A write without the product's Origin accepted | `runner.test.ts` |
| N4 | The key-material guard removed | `runner.test.ts` |
| N5 | The demonstration instance and person generation not checked | `runner.test.ts` (4 failing) |
| N6 | `/api/*` answered with the page | `runner.test.ts` |
| N7 | A code's sentence removed | `codes.test.ts` |
| N8 | The credentials route allowlisted | `runner.test.ts` (2 failing) |
| N9 | Listening on every interface | `boundaries.test.ts` |
| N10 | The harness accepts the product's origin | `runner.test.ts` |
| N11 | Reset keeps the old state | `runner.test.ts` |

**Model (M1 to M12), all caught, rerun at the head:**

| # | Mutation | Caught by |
|---|---|---|
| M1 | A non-approver is offered Approve | "AC5" |
| M2 | "Offered" ignores the exact content | "offered means this exact content" |
| M3 | A non-publisher is offered Publish | "AC5" |
| M4 | A live record in the other A2UI version counts | "AC26: a live publication in the other A2UI version …" |
| M5 | A lost answer is drawn as the outcome | "AC21" |
| M6 | Withdrawn drawn as approved | "AC7" |
| M7 | A stale answer drawn as current | "AC11" |
| M8 | An old observation drawn as current | "an observation from before a publication change …" |
| M9 | The approval request drops the exact content | "the approval request (AC5)" |
| M10 | An unknown confirmation state drawn as a status | "a confirmation state the page does not know …" |
| M11 | A refused discovery read as "not offered" | "discovery refused for the key" |
| M12 | A conflict drawn as stored | "AC19 and AC20" |

**Remediation (R1 to R5), all caught:** the five controls the decision named, each run against the unit tests and the real runner. They are in [REMEDIATION.md](REMEDIATION.md), section 9.

**Browser:** E1 to E4 and P1 to P2 ran at the earlier work-in-progress head. The code they mutate has not changed since. K1, K2, A1 and W1 ran at the head.

| # | Mutation | Caught by |
|---|---|---|
| E1 | The runner forwards the answer the fault switch says was lost | AC21, after forwarding |
| E2 | The find-only observation uses the full key | AC22 |
| E3 | Key material reaches the browser (guard removed, a key added to every answer) | The demonstration's scan |
| E4 | The offline switch is ignored | AC11 |
| P1 | The page takes a lost Approve answer as approved | AC21 (2 failing) |
| P2 | The publish dialog asserts a review status | The demonstration (AC25) |
| K1 | A key-shaped string in a file of the local-only artifact | "AC12: no file …" |
| K2 | A key-shaped console message from the page | The demonstration's diagnostics scan |
| A1 | An unnamed button inside the open send dialog | The axe test (`button-name: dialog > button`), so the dialog is inside the scanned region |
| W1 | The page's own faces never load (every `.woff2` request refused) | "AC15 and AC24 at 390": "IBM Plex Sans is loaded before the header is measured", so a fallback layout is never measured as the designed one |

**Failing first:** every test added in this increment was written before its fix and seen failing, including the four fixed during review (section 6). For example, the header test failed with "Expected: 'signed in as Ana' / element(s) not found" and a frame at 214 px. The never-answered test failed with "Received: 'Asking the authority…'".

## 6. Measurements and design review (report-only)

### Measurements

These are measured with the Publish panel closed and the first-visit guide dismissed, unless noted, and were recaptured at the corrected code. Raw values are in [measurements.json](screens/measurements.json). The 1024 states and the first visit are measured separately in [REMEDIATION.md](REMEDIATION.md), section 10. On a first visit, with the guide showing, the frame starts at 340 at 820 and 401 at 390 (176, 176 and 214 at the wider widths).

| Width | Canvas frame top | D1.1a | Horizontal overflow | Canvas share, Publish panel open | Targets under 44 px |
|---|---|---|---|---|---|
| 1440 × 900 | 176 | 176 | 0 | 76.4% | Desktop targets are 32 px by design |
| 1280 × 800 | 176 (bound 200) | 176 | 0 | 73.4% (floor 60%) | Desktop targets are 32 px by design |
| 1024 × 768 | 214 with both side panels closed; **252** with the Compositions or Publish panel open (O1, E3) | 176 | 0 | 66.8% | Desktop targets are 32 px by design |
| 820 × 1180 | 290 (bound 300) | 290 | 0 | The panel is a drawer | 0 |
| 390 × 844 | 355 (bound 360) | 340, with the guide hidden | 0 | The panel is a drawer | 0 |

**Other measurements:**
- **Scope label:** exactly one at every width (`[data-scope]`).
- **Tab stops:** with a primary action present (v5 sent; primary "Approve for A2UI 0.9.1…"), 10 stops from the skip link at 1280 and at 390. In order: brand, Projects, Library, Compositions, Playground, Agents, Settings, version picker, status sentence, primary.
- **Dialogs:** send, approve, publish and stop publishing, at 1280 and 390. Each opens on Cancel. Twelve Tabs never reach a page element outside the dialog. Each returns focus to the next primary (Approve, Publish, Stop publishing, Publish).
- **axe:** no finding at 1440, 820 or 390 (WCAG 2.0, 2.1 and 2.2, A and AA). Checked states: the Publish panel with an observation, the stale state and the send dialog. The test is `composer-local`, "no axe finding at …".
- **The type's metrics:** the faces are self-hosted with `font-display: swap`, so the first paint uses the fallback, which is wider than IBM Plex Sans.
  - At 1440, 1280 and 1024 the frame starts within a pixel of the same place with either. At 390 it is 355 either way, and 401 either way on a first visit, with the guide.
  - At 820 the label takes one more line with the fallback: 308, then 290 when the face arrives. D1.1a's shorter label gives 290 either way (O8).
  - The header tests measure once the face is loaded (control W1). A separate test measures 390 with the fallback, so the label's breaks cannot hang on a pixel there (F6).

### Design review

The method is gstack design-review and plan-design-review. The review is report-only: each gap is recorded, not resolved with the owner one question at a time.

**Trunk test.** Taken on the main screen at 1280 and 390 ([01](screens/01-v4-published-1280.jpg), [02](screens/02-v4-publish-panel-390.jpg)), in the published, sent, stale and uncertain states.

| Question | Answer at 1280 and 390 |
|---|---|
| Where am I? | Library, Compositions, "Hotel results v4", and the scope label "Local test authority (synthetic) · signed in as Ana". **Passes.** |
| What is here? | The composition on the canvas, and one status sentence. **Passes.** |
| What can I do? | One primary action beside the sentence. **Passes.** |
| How do I get back? | The version picker. Dialogs open on Cancel. The drawer has Close and Escape. **Passes.** |

**Goodwill reservoir** (heuristic, starting at 70), over G1's path, from the published v4 to the published v5:

```
Goodwill: 70 ████████████████████░░░░░░░░░░
  Open the Library               70 → 80  (+10 one sentence, one action: the top task is obvious)
  Make a v5 draft                80 → 75  (−5 Create draft is in the version menu; the primary asks what agents get)
  Send for approval              75 → 80  (+5 the dialog is upfront: final here, not approved)
  Approve for A2UI 0.9.1         80 → 85  (+5 names the A2UI version; says approval doesn't cover the confirmation step)
  Publish                        85 → 90  (+5 Rule, Not known, Last observed: upfront about limits)
                                 90 → 85  (−5 "Last observed: Nothing asked…" and no way to ask from the dialog)
  Published, not eligible        85 → 90  (+5 the reason, who acts on it, and a copyable request for engineering)
  FINAL: 90/100
```

**Off the happy path:**
- Fills:
  - "outcome not known" with "Check now": +10;
  - a dated stale state with "Try again": +5;
  - Ben's "Copy approval request": +10.
- Drain: Ben still sees "Approve for A2UI 1.0…" in the panel: −5 (finding O4).

**Plan-design-review, the seven passes** (ratings are the reviewer's, report-only):

| Pass | Rating | What a 10 needs |
|---|---|---|
| 1. Information architecture | 8 | The Publish panel has six sections and a roles line; at 390 it is a long drawer. A 10 would make G1's next step after "published" (a new draft) as visible as the primary action (O3). |
| 2. Interaction state coverage | 9 | All six trust states, each with one sentence and one action, plus conflict, withdrawn, superseded and session changed. A 10 would read the authority's validations and the observations back after a reload (O7). Existing contracts don't allow that yet. |
| 3. User journey and emotional arc | 7 | Publishing v5 ends in "agents are told they can't run Reserve a hotel", and the fix is outside Composer. The page cannot say whether a version's step is reviewed before publishing: the authority only answers that for a version it selects (O6). |
| 4. AI slop risk | 9 | No card grids or decoration. Sentences are long in places (the publish dialog, the confirmation section). |
| 5. Design system alignment | 8 | D1.1a's tokens, notices, status dots and pills. The local scope label's dashed border and two lines at desktop widths are new. |
| 6. Responsive and accessibility | 8 | No overflow at five widths, 44 px targets at 820 and 390, dialogs that hold and return focus, 10 Tab stops and no axe finding. Three measured deviations remain (O1, O2, O8). |
| 7. Unresolved design decisions | — | O3 to O6 below, for the owner. |

**Fixed during the review.** Each fix has a failing-first test:

| # | Finding | Before | After |
|---|---|---|---|
| F1 | The person label in the header added a header row, and at 390 it sat between the navigation and Settings | Frame top 214 at 1280 (bound 200), 314 at 820, 382 at 390 | 176, 290 and 355. The person ("signed in as Ana") is inside the one scope label, on two short lines at desktop widths. The roles are at the top of the Publish panel, beside the actions they govern. |
| F2 | Asking what agents get while the runner did not answer left every earlier answer drawn as current | The status still read "Published to concierge-test" | The lost question triggers a re-read, and the page marks every earlier answer old |
| F3 | A runner that never answered left the panel claiming "Not on the authority, so nothing is approved there", and "Asking the authority…" when nothing was asked | An authority state inferred from no answer | "Not known until the authority answers", and "Whether the authority stores v4 isn't known" |
| F4 | The key-material scan covered responses, storage and the page, but not the console or the artifact's files | — | Both are scanned, with controls K1 and K2 |
| F5 | No accessibility check covered the connected states | — | axe at three widths, with control A1 |
| F6 | At 390 the local scope label wrapped wherever the text happened to break in D1.1a's 60% pill: its first line had 2.5 px to spare. CI measured the frame at 371 twice; the second time the test had first confirmed IBM Plex Sans was loaded | 371 in CI; 371 locally with the fallback faces; 417 on a first visit with them | The label takes the row's width and the same two lines as at desktop widths, "Astryx sample · Local test authority (synthetic)" and "signed in as Ana": 355 with either face, 401 on a first visit. Test: "AC15 and AC24 at 390 with the fallback faces", failing first at 53 px for the label (three lines) |

**Open findings, reported and not changed:**

| # | Finding | Why it stands |
|---|---|---|
| O1 | At 1024 px the header takes a second row, so the frame starts at 214 with the bar compact, 38 px lower than D1.1a's 176. With either side panel open, the Compositions panel (as it is when a person has just chosen a version) or the Publish panel, the narrower canvas column wraps the bar onto a second row and the frame starts at 252. The review measured 252 with a primary action beside the status; at the corrected code the condition is the open side panel ([REMEDIATION.md](REMEDIATION.md), section 10; review E3). This README said 214 only until the remediation | "Local test authority (synthetic)" alone is wider than the room D1.1a's one row has at 1024. It matches D1.1a at 960 and 1100. Shortening the label would drop "synthetic", which G5 relies on. Both values are accepted O1 deviations under the remediation decision; the layout is not redesigned for them. |
| O2 | At 390 the frame starts at 355, 15 px below D1.1a's 340 with the guide hidden | The local scope label is two lines (F6) where D1.1a's is one. The bound set for this increment, 360, holds. |
| O3 | On a published version, "Create draft" is in the version menu. The primary is "See what agents get" until asked, then none | That is the plan's primary for a published version. G1 will show whether designers find the draft. |
| O4 | Ben (viewer and author) still sees "Approve for A2UI 1.0…" in the panel. His primary is "Copy approval request" | Deliberate: roles as last reported can lag, so the authority decides and its refusal is worded without a single cause (AC5). G6 will show whether it reads as an invitation to fail. |
| O5 | The publish dialog's "Last observed" can be "Nothing asked …", with no way to ask from the dialog | Asking is in the panel. Adding it to the dialog would add a fourth action to a confirmation. |
| O6 | The page cannot say before publishing whether a version's confirmation step is reviewed | The authority gives that answer only for a version it selects for an agent's key. Saying more would need a new authority read: new authority architecture, which this increment stops before. |
| O7 | After a reload, the authority's validations and the observations are gone. A sent version that is not approved reads "On the authority · not approved", without saying its checks failed or did not run, and "Last observed" reads "Nothing asked" | The authority's state lists approvals, not validation runs, and observations are the runner's answers to one question. Keeping either would need a new authority read or storage that the authorization does not include (section 7). |
| O8 | At 820, until the page's own faces load, the local scope label takes a second line, so the canvas moves up 18 px when they arrive | With the face, the one-line label has about 11 px to spare in its row. Fitting the fallback would mean a smaller type size, a shorter label or a taller header; "synthetic" stays, for G5. On loopback the faces arrive almost at once. |

## 7. Limitations

- **Validations and observations are session-only.** The authority's validations cannot be read back after a reload: the authority's state lists approvals, not validation runs. Observations are kept in the page too: after a reload, "Last observed" reads "Nothing asked".
- **"Not known" in the publish dialog says only that the review status is unknown.** The existing contracts give no read of it before publishing (O6).
- **Playground and Agents segments are unchanged.** They stay D1.1a's device-side evaluation, labelled as such. In the local artifact, the Agents segment's probe of a local agent on `localhost:8787` is blocked by the runner's CSP (`connect-src 'self'`).
- **"Send as v6…" first makes the conflicting draft final on this device,** then sends it under the next number. The device copy of v5 stays, unchanged.
- **Device drafts persist in the browser's storage across runner restarts.** The walkthrough asks for a fresh profile per participant.
- **The fault switch's "lose" writes the start of a response and then drops the connection.** A browser may silently resend a POST whose reused connection closed before any byte arrived, so a bare reset would test the browser, not the page.
- **Uncertain offers "Check now", never "Send again".** This is a deliberate reading of PD20: reconcile from the authority before any deliberate retry.
- **The roles are as the runner last reported them,** and can lag. The authority decides, and the page says so.
- **The demonstration seeds Hotel search v2 and Hotel results v4,** the authority's own test candidates; v4's confirmation step is on the reviewed list. Every other version is reached through the Library and Send.

## 8. Explicitly not done

As authorized:
- **Not built:** any deployment; any connection from the public Composer; any authority, registry, protocol or shared-package change; any Cloudflare resource, setting, token or permission change.
- **Not used:** real credentials, tools, customer data or external agents.
- **Deferred:** review-request infrastructure (Copy approval request only), the Agents view per group and key in full, and the staging pattern (D1.2); project-scoped persistence and the Playground against the authority (D1.3); draft execution (PD16); the default-build cleanup (PD9).

The EPIPE oversized-request race remains a separate maintenance task.

No installation, hook, telemetry, additional model, subagent, delegated reader, council or paid inference was used. pstack's multi-model arena step was not run, because it was not authorized (section 10).

No participant was recruited or contacted, and no walkthrough session has taken place.

## 9. AC13: the diff against the base, and the boundary-test change

Against `de3d6cf`:
- `git diff de3d6cf -- apps/authority/src packages` is empty. The confirmation registry is unchanged, since it is in `apps/authority/src`.
- The single change under `apps/authority` is `apps/authority/test/boundaries.test.ts`, the allowlist change the owner authorized:
  - **Walker:** the file walker skips `out-local`, as it skips `out` and `out-experimental`.
  - **New test:** "the local demonstration runner is the one allowlisted importer, and nothing imports it".
    - Only `apps/composer-runner` may import the authority's test harness.
    - No app, package or the authority imports the runner.
    - The runner is private, with no deploy script and no Wrangler.
    - It listens on `127.0.0.1`, and nothing in it binds every interface.
- `pnpm-lock.yaml` changes only by the new `apps/composer-runner` importer entry. No external package is added: the runner's development dependencies were already in the workspace.

## 10. Methods

**Applied:**
- **Composition-centric:** the work starts from the version a designer is looking at.
- **gstack:** plan-design-review and design-review, both report-only (section 6).
- **pstack:**
  - experience-first: the walkthrough's goals and the status sentence came before the routes;
  - model-the-domain: the five state machines and PD14 identity in `model.ts`;
  - subtract-before-you-add: one sentence, one action, no new authority surface;
  - boundary-discipline: section 2;
  - blast-radius: section 9, and the three-artifact isolation;
  - prove-it-works: failing-first tests and sections 3 and 5.

**Not run:** pstack's multi-model arena step. It needs additional models, which the authorization excludes.

## 11. How to run it

From the repository root, with dependencies installed:

```bash
pnpm install --frozen-lockfile
```

```bash
pnpm --filter composer build:local
```

```bash
pnpm --filter composer-runner start
```

1. **Open the harness:** go to `http://127.0.0.1:4318/`. The product is framed inside it, under a bar headed "Demonstration harness · outside the product". Only the bar switches the person, resets the demonstration and sets faults.
2. **Optional ports:** pass `-- --product-port 4317 --harness-port 4318` to choose them.
3. **Stop:** press Ctrl-C. The demonstration's state is removed, and the next start seeds a new one.

The checks:

```bash
pnpm --filter composer-runner test
```

```bash
node apps/composer/scripts/check-experimental-deploy.mjs --local-artifact
```

```bash
pnpm exec playwright test --config playwright.composer-local.config.ts
```

The Playwright configuration starts its own runner on ports 4517 and 4518 and needs `out-local` built first. CI runs the same three steps after the experimental suite (`.github/workflows/ci.yml`).

## 12. Screens

All are in [screens/](screens/), captured against the runner at the head (JPEG from 2× captures):

| File | What it shows |
|---|---|
| `01-v4-published-{1440,1280,1024,820,390}` | v4 published to concierge-test, panels closed |
| `02-v4-publish-panel-{…}` | The same, with the Publish panel |
| `03`–`10` (1280 and 390) | The demonstration: the send dialog, v5 sent, the approve dialog, the publish dialog, v5 published and not eligible, the observation, the stop-publishing dialog, v4 eligible again |
| `11-a2ui-1.0-missing-screen-1280` | A2UI 1.0: the task is missing a screen |
| `12`, `13` | Uncertain, then settled by Check now |
| `14-stale-1280` | Stale, dated |
| `15-conflict-1280` | A different v5 on the authority, offered as v6 |
| `16-ben-copy-approval-request-1280` | Ben, author only |
| `17-harness-1440` | The harness bar outside the product frame |
| `18-first-visit-{820,390}` | A first visit, with the guide (measured separately: section 6) |
| `19-two-groups-staging-asked-1280` | v4 live to concierge-test and concierge-staging, concierge-staging asked: the sentence, its Stop publishing and the panel name the same group (B1) |
| `20-unresolved-guard-1280` | Stop publishing v4 to concierge-staging, its answer lost before it was sent: Check now is the one primary, and every write for v4 is disabled while reading stays enabled (B1, B2) |
| `21-unresolved-settled-1280` | The same, settled by Check now from that publication's own record (B2) |
| `22-reset-outcome-unknown-1280` | A Publish to concierge-staging, its answer lost after the authority applied it, then a reset: Check now reads nothing, and the outcome stays unknown (B2) |
| `23-reloaded-earlier-write-1280` | After a reset and a reload: the write is listed as earlier, outcome unknown, and holds nothing back (B2) |
| `24-private-masked-draft-1280` | A draft (v3) made from Hotel search v1, its private field masked, checks passing: "asks for a private value", no Send, and the B3 sentence in the Publish panel |
| `25-a2ui-1.0-not-offered-1280` | v4 offered for A2UI 0.9.1 only, asked in 1.0: not offered (B4) |
| `26-harness-ben-copied-1440` | Inside the harness, Ben's Copy approval request reaches the clipboard (N1) |
