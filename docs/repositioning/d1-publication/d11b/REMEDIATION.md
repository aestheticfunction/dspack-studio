# D1.1b remediation: B1 to B4, and the authorized refinements

**Status: ready for a diff-only review confined to B1 to B4 and the authorized refinements.** The independent review ([../d11b-review/REVIEW.md](../d11b-review/REVIEW.md), preserved unedited with its [provenance](../d11b-review/PROVENANCE.md)) concluded CHANGES REQUIRED. The product owner accepted it, with the decision "D1.1b targeted correctness remediation". Every criterion the review accepted stays closed and was not reopened.

**What was not done:** nothing was merged or deployed. No authority source, confirmation registry, shared package, Cloudflare resource or credential was touched. The runner's allowlist and authentication are unchanged. No participant was recruited or contacted.

| | |
|---|---|
| Reviewed head | `edc731dd176b3c2f9a5005b307a5b60c8a9174ce` (CI run 47483152763) |
| Base | `main` at `5bc4effff6858cde163fa9b6ff53efe43a3713ea` |
| Review | Branch `claude/af-composer-d1-critique-kt764z`, commit `6b545f79b52507d4b00ba5105430cfa36c9d8744`, preserved here by `c7d1d2c` |
| Corrected head | The pull request's head; its CI run is named there |
| Evidence | [remediation/](remediation/): the failing-first runs, the passing runs and the mutation controls. [screens/](screens/), with [measurements.json](screens/measurements.json), recaptured at the corrected code |

The diff is in four files of the connected client:
- `connection.ts`
- `model.ts`
- `index.ts`
- `panel.tsx`

It also touches:
- in the Library, `library.tsx`;
- two runner files, `server.ts` (N12) and `harness-page.ts` (N1);
- tests and these documents.

## 1. B1: exact publication reconciliation

**Defect (review, section 7.2):**
- A Publish or Stop publishing whose answer was lost was settled against any live record of the version in that A2UI version, whichever group it belonged to.
- With v4 live to two groups, the status sentence and its Stop publishing action could name different groups.
- A second write could replace an unresolved marker.

**Correction.**
- **What a marker names.** A lost write leaves a marker (`Uncertain` in `model.ts`) that names exactly what it was sent for:
  - the version's composition, number and content hash;
  - its A2UI version;
  - for Publish, the group's id and name;
  - for Stop publishing, also the exact publication id;
  - the demonstration and person generation it was sent under.
- **Publish.** Check now settles a Publish from that group's records, in that A2UI version, only.
- **Stop publishing.** It settles a Stop from the targeted publication's own record. When another live publication of the version to the same group exists, it says so apart: "A different publication of v4 to concierge-staging for A2UI 0.9.1 is live now".
- **The sentence and its action.**
  - The status sentence is about the group asked most recently among those the version is published to. It names that group whenever more than one is live: "Published to concierge-test and concierge-staging · in concierge-staging, agents are told they can't run Reserve a hotel".
  - Its Stop publishing action carries that group's one publication record and names it: "Stop publishing v4 to concierge-staging…". The dialog it opens names the same group.
  - With no answer for any group yet, the primary action asks a named group ("See what agents get in concierge-test").
  - When the asked group does not have exactly one live record, no Stop is offered beside the sentence, and the Publish panel lists each record with its own Stop. Nothing is picked silently.
- **One unresolved write per version.**
  - While a version has a write whose outcome is not known, no other write for that version is sent. This holds for every write: Send, the authority's checks, Approve, Withdraw, Restore, Publish and Stop publishing.
  - It is enforced twice:
    - in the controls, which are disabled in the Publish panel; the bar's one primary action is Check now;
    - in the handlers. `Connection.unresolved` refuses before anything is sent, and Send refuses before a draft is made final.
  - The refusal says: "Not sent: publishing v4 to concierge-staging for A2UI 0.9.1 was sent at 13:02 and no answer came. Check now reads the authority first."
  - Reading is not a write: "See what agents get" and refreshing still work. There is no queue and no new server idempotency.

**Tests.**

| Level | Test | Covers |
|---|---|---|
| Browser (`composer-local`), against the real runner and authority | "B1: Publish v4 to concierge-staging while concierge-test is live, its answer lost {before, after} forwarding" | The authority read back on its own; exactly one `POST publications` sent |
| | "B1: Stop publishing concierge-staging while concierge-test is live, its answer lost {before, after} forwarding" | The targeted record's state; exactly one `DELETE` of that id |
| | "B1: the targeted publication ended, and another tab published v4 to the same group since" | Both records said apart |
| | "B1: v4 live to both groups and concierge-staging asked" | The sentence, the action and its dialog all name concierge-staging |
| | "B1: while a write's outcome is not known, no other write for the version can be sent" | Four controls disabled; reading enabled; only the one write sent |
| Unit, on the real `Connection` over an in-memory authority (`connection.test.ts`) | The same cases | Every write method refused while a marker stands (14 attempts, 1 write received), and the marker unchanged |
| Model (`model.test.ts`) | "B1: the status sentence and its Stop publishing action name the same group" | 5 tests |

## 2. B2: truthful reconciliation and session continuity

**Defect (review, section 7.3):**
- Check now settled with sentences about the request's fate: "the publication happened", "stopping did not happen. Stopping again is safe".
- After a reset or a person switch, it settled from the new demonstration.
- A marker was lost on an A2UI switch, because the workspace remounts with a new connection, and on a reload.

**Correction.**
- **Current-state sentences.** Every settlement says what the authority's records show now, about exactly what was sent. It never says which request caused it, or that sending again is safe. "happened", "did not happen" and "safe" appear nowhere in the connected client's sentences; every browser settlement asserts that.

  | Write | What Check now reads | What it says (examples) |
  |---|---|---|
  | Send | The stored definitions: this number, this content hash | "The authority now stores v5 with exactly this content. Its checks for A2UI 0.9.1 haven't run in this session." · "The authority doesn't store a v5 now." · "The authority now stores a different v5, not this content." |
  | The authority's checks (Validate) | Nothing: a validation can't be read back | No marker is left. The page says "Their result can't be read back: run them again", and "Run the authority's checks" stays available. A Send whose checks got no answer reads "On the authority · no result of its checks here", no longer "its checks did not run" |
  | Approve | The approval of this content, in this A2UI version | "v4 is now approved for A2UI 1.0 on the authority." · "v4 isn't approved for A2UI 1.0 on the authority now." |
  | Withdraw | Open withdrawals of the version; its live publications | "v2's approval is now withdrawn on the authority. No live publication of v2 is recorded now." · "v2's approval isn't withdrawn on the authority now." |
  | Restore | The approval in this A2UI version; open withdrawals | "v4 is now approved for A2UI 0.9.1 on the authority." · "v4's approval is still withdrawn on the authority." |
  | Publish | That group's live records, in this A2UI version | "The records now show v4 published to concierge-staging for A2UI 0.9.1." · "No live publication of v4 to concierge-staging for A2UI 0.9.1 is currently recorded." |
  | Stop publishing | That publication's record, by id | "The targeted publication of v4 to concierge-staging for A2UI 0.9.1 is now ended (ended by a person)." · "… is still live." |

- **Never across a session.**
  - A marker records the demonstration instance and person generation it was sent under. After a reset or a person switch, Check now reads nothing. It says: "The demonstration was reset, or the test person changed, after publishing v4 to concierge-staging for A2UI 0.9.1 was sent. Its outcome stays unknown: Composer doesn't read it from another demonstration or as another person". The marker is kept.
  - A refresh reads the session last. When the session answered differently from the one the page loaded under, the definitions, approvals and publications read alongside it are not applied: the page keeps what it last read under its own session and says the demonstration changed. On the first read, before the page has a session, the session is read both before and after, and the answers are used only when both agree.
  - Writes already carried the session and are refused across it (unchanged).
- **Across an A2UI switch.** The connection is one per page (`createConnection` in `index.ts`), not one per workspace mount. A marker keeps its own A2UI version and target, so "Approval for A2UI 1.0 sent · outcome not known" still reads so in 0.9.1, and Check now reads 1.0.
- **Across a reload.**
  - **What is kept.** The markers are kept in this tab's `sessionStorage`: the same metadata as in memory, no values, no keys, and nothing outside the tab. There is no journal, no endpoint and no credential.
  - **The same session.** After a reload in the same demonstration, as the same person, the marker is pending again, "Before this page reloaded: …", and Check now settles it.
  - **Another session.** A marker from another demonstration or person is listed under "Sent before the demonstration or the test person changed · outcome not known". It is never settled, and it holds nothing back.
  - **No storage.** Where the browser keeps no session storage, the notice says it won't survive a reload.
- **Never a silent retry.** Nothing is ever re-sent by itself, and no outcome is inferred from a newly seeded demonstration.

**Tests.**

| Level | Covers |
|---|---|
| Browser, against the real runner | Approve lost, then approved in another tab · a Publish lost, then a reset, before and after a reload · a person switch · an A2UI switch · a reload and another composition and back · Withdraw lost {before, after} forwarding · Send lost {before, after} forwarding. The existing AC21 and "partial" tests now assert the current-state sentences |
| Unit (`connection.test.ts`) | The same, plus Restore {before, after} forwarding; Validate (no marker, a new check allowed); a reload in the same session (the marker is back and settles); a reload after a reset (disclosed, never settled, nothing held back; a new Publish sends exactly its two calls) |

## 3. B3: private-input submission

**Defect (review, section 6):**
- The connected client refused Send only for an *unmasked* private input (`safetyIssues(v)` code `private-unmasked`).
- "Mask the field" cleared that finding, so a masked derivative of Hotel search v1 was offered Send, and was stored, approved and published.

**Correction.**
- **The authoritative classification.** The connected client classifies with `declarationsOf(v).inputs.some(i => i.private)`, from `@dspack-studio/composer-core/discovery`: the definition declares a private input, masked or not.
- **No Send.**
  - Such a definition is never offered Send, or "Send as v*N*…" after a conflict. Its status sentence says "asks for a private value".
  - The Send handler refuses it first, before a draft is made final, so refusing makes nothing final.
  - The Publish panel says: "A masked private input may be approved and simulated on this device, but this definition cannot be sent for publication to agents."
- **D1.1a's behaviour is unchanged.** On this device, a masked private input may still be approved and simulated. The device-only rules still use the unmasked finding.
- **A definition already stored with a private input.**
  - The page reports what the authority's records say: approved, published to which group. It never says agents get it: "Published to concierge-test · agents aren't offered it: it asks for a private value". The publish button becomes "Not offered for publishing: it asks for a private value".
  - Nothing is mutated or revoked on the server.
  - The page does not claim the candidate endpoint rejects every such definition.
- **The publish dialog's Rule voice is conditional.** "For each task step, the authority selects the highest-numbered matching version among those it actually offers the group." It adds one of the following:
  - where a newer version is also published: "where the authority offers v6 for a step, it selects v6, not v5";
  - where an older one is: "where the authority offers v5 for a step, it selects v5 over v4; where it doesn't, publishing v5 changes nothing there".

  It no longer says publishing replaces the older version. Rule, Not known and Last observed stay three separate voices. The confirmation registry is unchanged.

**Tests.**
- **Browser:**
  - "B3: in A2UI {0.9.1, 1.0}, a draft of Hotel search v1 with its private field masked and its checks passing is never offered Send; nothing is submitted";
  - "B3: a final, masked version of Hotel search approved on this device is never offered Send; nothing is submitted".

  Each asserts that the draft stays a draft, that no `POST candidates` is made, and that the authority stores only Hotel search v2.
- **Model:** "a version that asks for a private value is never offered Send".
- **The Rule voice:** asserted in the demonstration, with `replaces` absent.

## 4. B4: "Offered" per A2UI version, for the exact version

**Defect (review, section 5).** `levelsOf` matched discovery entries by composition only. v4, offered to concierge-test for A2UI 0.9.1 only, read "Offered" when asked in A2UI 1.0.

**Correction.**
- **Which entries count.** An entry counts only when it meets both conditions:
  - its `protocolVersion` is the A2UI version the observation was asked in;
  - its reference names this composition, number and content hash.
- **The offered versions list.** It is filtered the same way.
- **No hash, no match.** Without the stored content hash, nothing is called this exact version, and nothing is selected as it.

**Tests.**
- **Browser:** "B4: v4 offered only for 0.9.1: asked in 1.0 it is never offered, in either group; asked in 0.9.1 it is, exactly".
- **Model:** "B4: …", 4 tests.

## 5. Pending-operation behaviour, in one place

| While a write for a version is unresolved | Behaviour |
|---|---|
| Status sentence | What was sent, with its A2UI version and group: "Publication to concierge-staging for A2UI 0.9.1 sent · outcome not known" |
| Primary action | Check now, only |
| Publish panel | The notice "Publishing v4 to concierge-staging for A2UI 0.9.1 was sent at 13:02, and no answer came: the outcome is not known. Nothing else is sent for v4 until Check now has read the authority. Check now". Every write control for v4 is disabled |
| Any write handler for v4 | Refused before it is sent: "Not sent: … Check now reads the authority first." |
| Reads (See what agents get, Try again, switching versions or compositions) | Allowed |
| Other versions | Unaffected |
| A2UI switch | The marker stays, with its own A2UI version |
| Reload, same demonstration and person | The marker is back ("Before this page reloaded: …") |
| Reset or person switch | Check now reads nothing; the outcome stays unknown. After a reload, the write is listed as earlier and unknown, and holds nothing back |
| Check now | One refresh, then a current-state sentence. Clears the marker, except after a Send whose content is stored: the checks then show "no result here" |

## 6. Refinements

| # | Change |
|---|---|
| N1 | The harness frame has `allow="clipboard-write http://127.0.0.1:<product port>"`, for the product's own origin only. No other permission, and origin separation is unchanged. The hand-copy fallback stays. Test: "N1: inside the harness, Ben's Copy approval request reaches the clipboard, and sends nothing" |
| N3 | "the authority's checks: not held in this session"; a lost observation reads "No answer arrived from the runner. Earlier answers stay as they were, dated." (it no longer claims nothing was asked) |
| N4 | The panel says an observation is gathered through several requests in turn, not as one snapshot, and holds only for when it was asked |
| N8 | The "no answer arrived" notice clears once the authority answers again (asserted in the AC11 test) |
| N12 | The runner's `session()` takes the demonstration, person and generation together before asking the authority, and uses the answer only if none changed meanwhile. Otherwise it asks again, three times at most, then answers `runner-unavailable`. Test: "N12: a session answer read while the person switches is never another person's" |
| N15 | "Sending sent · outcome not known" is now "Sent for approval · outcome not known". The withdrawal count reads "1 publication ended with it; it doesn't come back by itself" or "N publications ended with it; they don't come back by themselves". A connected draft's notice reads "v4 is unchanged", not "v4 stays approved in the sample" |

## 7. Failing first

Every new test was written before its fix and run against the reviewed code: `edc731d`'s client, and `out-local` built from it.

| Suite | At the reviewed head | Log |
|---|---|---|
| Unit: `connection.test.ts` and the new `model.test.ts` cases | 27 failed. Received, for example: "The publication records show v4 published for A2UI 0.9.1: the publication happened." · "…stopping did not happen. Stopping again is safe." · "Sending sent · outcome not known" · "offered" true in 1.0 · 14 writes received instead of 1 | [failfirst-unit.log.txt](remediation/failfirst-unit.log.txt) |
| Runner: N12 | Failed: generation 3 reported person `ben` with Ana's roles (approver, publisher) | [failfirst-n12.log.txt](remediation/failfirst-n12.log.txt) |
| Browser: B1 to B4 | **20 of 20 failed** | [failfirst-browser.log.txt](remediation/failfirst-browser.log.txt) |
| Browser: N1 | Failed: the frame had no `allow`; with that assertion set aside, the page said "The clipboard refused. Ask an approver to approve hotel-results v4 for A2UI 1.0, content 1fb2f07f…" | [failfirst-n1.log.txt](remediation/failfirst-n1.log.txt), [failfirst-n1-behaviour.log.txt](remediation/failfirst-n1-behaviour.log.txt) |

The 20 browser failures, as received at the reviewed head:

| Test | Received |
|---|---|
| B1 Publish, before / after forwarding | "The publication records show v4 published for A2UI 0.9.1: the publication happened." (both ways: concierge-test's record) |
| B1 Stop, before / after; another tab | "…still show v4 published for A2UI 0.9.1: stopping did not happen. Stopping again is safe." (all three) |
| B1 two groups | "Published · agents are told they can't run Reserve a hotel" |
| B1 guard | `authority-publish` enabled |
| B2 another tab | "…the approval happened." |
| B2 reset; person switch | "…the publication happened." · "…the approval happened." |
| B2 A2UI switch; reload | "Published to concierge-test" (the marker was gone) |
| B2 Withdraw, before / after | "…the withdrawal did not happen. Withdrawing again is safe." · "…the withdrawal happened, and its publications ended." |
| B2 Send, before / after | "Sending sent · outcome not known" |
| B3 (0.9.1, 1.0, final masked) | "Draft on this device · checks pass here" (twice) · "Final on this device · not sent" |
| B4 | "Offered" `true` in A2UI 1.0 |

## 8. After the correction

All at the corrected code (`7e93c54`, with `out-local` rebuilt from it), on this machine:

| Suite | Result | Log |
|---|---|---|
| `composer-local`, against the real runner | **43 passed** (the 22 accepted tests, the 20 for B1 to B4, and N1) | [after-browser.log.txt](remediation/after-browser.log.txt) |
| Composer unit tests | **936 passed**, including the 56 of the connected client (36 model, 20 connection) | [after-composer-unit.log.txt](remediation/after-composer-unit.log.txt) |
| `composer-runner` | **35 passed**, including N12 | [after-runner.log.txt](remediation/after-runner.log.txt) |
| Typecheck (`composer`, `composer-runner`) | Clean | |
| `check-experimental-deploy.mjs --local-artifact` | `out-local` carries all four runner markers; `out-experimental` carries none | |

The exact head's CI run is named in the pull request. It runs the test, protocol-p0, interoperability and isolation jobs.

**A pre-existing flaky unit test.** `withdrawal.test.ts`, "through the authority, the same interleaving keeps both…", failed once in an earlier run of the unit suite here (about one run in six in repeated runs) and passed on rerun. It was not changed and it imports nothing this remediation changed. It is reported, not skipped or weakened.

## 9. Mutation controls

Each mutation was applied to the corrected code. The unit tests were run, then `out-local` was rebuilt and the targeted browser tests were run against the real runner. The code was restored from the commit afterwards, and the corrected build was rebuilt.

| # | Mutation (the decision's wording) | Applied to | Unit tests | Browser tests, real runner | Log |
|---|---|---|---|---|---|
| R1 | Remove the audience constraint | A lost Publish settled from any group's live record in that A2UI version (`connection.ts`) | 2 failed: "B1: a lost Publish …, lost before forwarding while concierge-test is live: no live publication to concierge-staging is recorded"; "B2: … a reload in the same demonstration …" | 1 failed: "B1: Publish v4 to concierge-staging … lost before-forwarding". Expected "No live publication of v4 to concierge-staging for A2UI 0.9.1 is currently recorded.", received "The records now show v4 published to concierge-staging for A2UI 0.9.1." | [mutation-audience](remediation/mutation-audience.log.txt) |
| R2 | Remove the publication-id constraint | A lost Stop settled from the version's first record to that group, live first, not by its id (`connection.ts`) | 1 failed: "B1: … the targeted publication ended, and another publication to the same group was made since: both are said, apart" | 1 failed: "B1: the targeted publication ended, and another tab published v4 to the same group since". Received "… is still live. A different publication … is live now." | [mutation-publication-id](remediation/mutation-publication-id.log.txt) |
| R3 | Allow reconciliation after a session change | Both session checks removed from Check now, and a refresh adopts a new session's answers (`connection.ts`) | 2 failed: "B2: … after a demonstration reset …" and "… after a person switch, Check now keeps the marker and says the outcome stays unknown" | 2 failed: "B2: a publication lost after forwarding, then the demonstration is reset" (received "No live publication of v4 … is currently recorded."); "B2: the test person changed …" (received "v4 is now approved for A2UI 1.0 on the authority.") | [mutation-session](remediation/mutation-session.log.txt) |
| R4 | Restore the unmasked-only predicate | `declaresPrivate` replaced by D1.1a's unmasked finding, `safetyIssues` code `private-unmasked` (`library.tsx`) | All 56 pass: the classification lives in the Library, which the unit tests do not load. The browser tests catch it | 3 failed: both "B3: in A2UI {0.9.1, 1.0}, a draft …" (received "Draft on this device · checks pass here"), and "B3: a final, masked version …" (received "Final on this device · not sent") | [mutation-unmasked](remediation/mutation-unmasked.log.txt) |
| R5 | Remove the protocol filter | `levelsOf` matches discovery entries by composition only (`model.ts`) | 2 failed: "B4: … asked in 1.0: v4 is not offered …"; "… the same holds for concierge-staging" | 1 failed: "B4: v4 offered only for 0.9.1 …": `data-offered` expected "false", received "true" | [mutation-protocol](remediation/mutation-protocol.log.txt) |

Every control was caught by at least one browser test against the real runner, and R1, R2, R3 and R5 also by the unit tests. After the last control, `git status` showed no change under `apps/`, and `out-local` was rebuilt from the corrected code before the runs in section 8.

## 10. Measurements and screens

Recaptured at the corrected code against the runner: 43 screens in [screens/](screens/), JPEG from 2× captures, with [measurements.json](screens/measurements.json). Screens 01 to 17 replace the earlier captures of the same states; 18 to 26 are new (README section 12). The committed screens show key labels only, and the screens' directory and every log here were scanned with the AC12 patterns: nothing found.

**1024 px (E3, O1).** Measured as a position in the document, with the page at its top:

| State at 1024 × 768 | Canvas frame top |
|---|---|
| Both side panels closed, with "See what agents get", "Approve for A2UI 1.0…" or no primary beside the status | **214** |
| The Compositions panel open, as it is when a person has just chosen v4 | **252** |
| The Publish panel open, with or without a primary action | **252** |

The review attributed 252 to a primary action beside the status. At the corrected code the condition is a side panel being open: the narrower canvas column wraps the bar. The first thing a person sees for v4, the Compositions panel open with "See what agents get" beside the status, is 252, as the review measured. Both values are recorded as accepted O1 deviations; the layout is not redesigned for them. (The capture's own "panel open" reading, 8 to 14, is from a page scrolled by the panel's focus, so it is not a layout position; the probe above scrolls to the top first.)

**Measured separately:**

| | 1440 | 1280 | 1024 | 820 | 390 |
|---|---|---|---|---|---|
| Frame top, guide dismissed, panels closed | 176 | 176 | 214 | 290 | 355 |
| Frame top, first visit (the guide showing, panels closed) | 176 | 176 | 214 | **340** | **401** |
| Horizontal overflow | 0 | 0 | 0 | 0 | 0 |
| Canvas share, Publish panel open | 76.4% | 73.4% | 66.8% | drawer | drawer |

Tab stops to the primary action are unchanged (10 at 1280 and 390, v5 sent). The four dialogs open on Cancel, hold focus, and return it to the next primary action. With a Stop publishing unresolved (screen 20), Publish, Withdraw and both Stop publishing controls are disabled, and "Ask now" stays enabled.

## 11. Corrected acceptance evidence

**The README is corrected in place** ([README.md](README.md), sections 1 and 3):
- **AC21:** "Met after remediation". Its evidence was Approve in one group only (review E1).
- **AC22:** "Met after remediation". "Offered" ignored the A2UI version (B4, E4).
- **Requirement 1:** now driven with a masked version in the browser. It was a model test given `asksPrivate: true` (B3, E2).

**The trust-state rows** for Partial and Uncertain describe the corrected behaviour.

**The 1024 px record** says 214 and 252 (E3; section 10).

## 12. Accepted behaviour preserved

- **The demonstration.** The 12-step demonstration still completes, with its assertions updated only where the corrected sentences differ:
  - "Published to concierge-test · agents there are told they can't run";
  - "Stop publishing v5 to concierge-test…";
  - the conditional Rule voice.
- **Untouched.** `git diff c7d1d2c -- apps/authority packages` is empty: no authority source, confirmation registry or shared-package change.
- **The runner is unchanged in kind:**
  - synthetic, loopback-only and undeployable;
  - the same 12 allowlisted operations;
  - the same authentication;
  - keys only in the runner.

  The deploy check still finds all four runner markers in `out-local` and none in `out-experimental`.

## 13. Deferred, unchanged

As the decision lists them, not addressed here:
- the Agents view per group and key, the staging pattern and "publish what you tested" (D1.2);
- navigation, project-scoped persistence and the Playground against an authority (D1.3);
- authority-side idempotency;
- a retained validation or observation history;
- the review's other refinements: N5, N6, N9, N10, N11, N13, N14.

N2 (say once when a switch or reload discards a marker) is superseded by B2: markers are no longer discarded. N7 is covered by B3.
