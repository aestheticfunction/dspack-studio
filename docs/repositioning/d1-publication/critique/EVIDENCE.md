# Evidence for the D1 critique

This file holds what the critique's findings rest on: what was inspected, what was measured, and each plan statement checked against the code at the base commit `34872aa`. File and line references are to that commit. Plan references are to the planning head `aff1cdb` (draft PR #162, whose CI run 47251144079 completed successfully).

Each fact is marked:

- **Verified**: read in the cited source or test.
- **Observed**: seen in the running interface during this review.
- **Inferred**: follows from the cited source, with no test that covers the exact case.
- **Not found**: searched for and absent.

## 1. What was inspected, and how

| Item | Detail |
|---|---|
| Planning documents | All eight under `docs/repositioning/d1-publication/` at `aff1cdb`, read in full |
| Interface | Built locally from `34872aa`: the default build and the experimental build (`NEXT_PUBLIC_COMPOSER_EXPERIMENTAL=1`), each served as a static export on a loopback port |
| Browser state | A new browser profile for every run. No stored state was reused. |
| Sizes | 1440 × 900, 820 × 1180, 390 × 844 |
| Keyboard | Tab order from the top of the page, the skip link, focus visibility |
| Authority | Read as source and tests only. It was not run, and no route was called. |
| Application code | Not modified. The builds are untracked output. |

## 2. Measurements of the current interface

All **observed**, experimental build unless stated.

| Measure | 1440 | 820 | 390 |
|---|---|---|---|
| Header height, Library, no project open | 58 px | 121 px | 209 px |
| Canvas heading position, Library, no project open | about y = 255 | y = 344 | y = 488 |
| Canvas top, Library, with the Astryx example project open | about y = 360 | not measured | not measured |
| Navigation items in the header, Library, project open | 13, on three rows | | |
| Scope labels in the Library header | 2 with a project open ("Astryx sample", "Astryx example"); 1 without | 0 | 0 |
| Visible targets under 44 px high | not measured | 14 of 28 | 10 of 24 |
| Horizontal scroll | none | none | none |
| Header height, default build, Astryx example open | 97 px | 135 px | 185 px |

| At the record's reference (top of the canvas frame; decisions 26 and 30), fresh profile, v1 open | 1280 × 800 | 390 × 844 |
|---|---|---|
| Top of the canvas frame, px from the top of the page | 172 | 460 |
| The same, as recorded when the layout was last accepted (`docs/repositioning/m1/d0/d01/README.md:30-42`) | 172 | 306 (first run) |
| Target on record (`docs/repositioning/DECISIONS.md:90`) | 200 | about 300, provisional |
| Canvas share of the width, Compositions panel open | 78.1% | n/a |

The plan's audit, and the first table above, measure the rendered heading inside the frame at 1440, 820 and 390. That is a different reference from the record's, and the two should not be compared.

| Keyboard measure (1440, draft open, inspector open) | Value |
|---|---|
| Tab stops in the page | 87 |
| Tab stop of the first version control | 27 |
| Tab stop of the first canvas control | 41 |
| Tab stop of "Approve version…" | 85 |
| Focus indicator | Visible on every stop |
| Skip link | Works: focus moves to the main region |

| First-run measure (fresh profile) | Value |
|---|---|
| Playground tasks that can start | 0 of 2 |
| Clicks to make "Reserve a hotel" run | 8: open Hotel search v1, create draft, mask the field, run checks, approve version, confirm, test in Playground, start |
| Ending text of the simulated run | "Reserved (simulated) … Nothing was booked or paid." |

Screenshots: [Library with a project open](screens/now-library-project-open-1440.png), [Library, first open](screens/now-library-first-open-1440.png), [draft with inspector](screens/now-library-draft-1440.png), [Playground, first visit](screens/now-playground-first-run-1440.png), [run completed](screens/now-playground-run-done-1440.png), [Agents tab](screens/now-agents-tab-1440.png), [Library at 820](screens/now-library-820.png), [Library at 390](screens/now-library-390.png), [default build, example open](screens/now-default-example-1440.png).

## 3. Measurements of the prototype

These describe the prototype's illustrative layout, not the product. Both treatments are drawn in the same frame with the same header.

| Measure | Compact treatment | Five-stage strip |
|---|---|---|
| Canvas top below the frame top, desktop frame, scene 2 | 182 px | 265 px |
| Canvas top, tablet frame (820), scene 2 | 182 px | 265 px |
| Canvas top, phone frame (390), scene 2 | 286 px | 332 px |

Checks run on the prototype: all 12 scenes × 2 treatments × 3 widths render with no script error, no request to anything but the file itself, and no horizontal overflow; scenes 2 to 9 can be walked by keyboard with focus landing on the next action; no visible control is under 44 px high in the phone frame.

## 4. Plan statements checked against the authority

| # | The plan says | The code says | Mark | Source |
|---|---|---|---|---|
| 1 | PUBLICATION.md §4: the Draft stage may come from "the server's stored candidate" | The authority refuses any definition whose status is not final (`not-final`). It stores no drafts. A stored definition has no approval until it is validated and approved. | Verified | `apps/authority/src/project.ts:882`; `apps/authority/test/lifecycle.test.ts:54-59` |
| 2 | PLAN.md U3: server actions are approve, share, end, withdraw, restore | Before approval a definition must be sent (author role) and validated (author or approver). Approval must quote the validation id and the project's current generation. | Verified | `project.ts:874-887, 940-976, 993-1017`; `apps/authority/test/s2b.ts:46-53` |
| 3 | WIREFRAMES.md: the browser sample's numbering "is not meant to match" the authority's | The client chooses the composition id and version number. The pair is permanent. A different definition under an existing pair is refused (`version-conflict`). | Verified | `project.ts:902-915` |
| 4 | W2, W5, AC4: "by Rae (approver), 4 Dec 10:12", "shared … by Sam (publisher)", "the server's person and time" | Approve returns the approval id, generation and A2UI version only. The state reads return no person and no time. Both exist only in the audit read, as an opaque person id and a timestamp, 100 rows a page. No route resolves a person id to a name. | Verified | `project.ts:768-780, 787-812, 1031, 1235-1264`; `apps/authority/src/index.ts:61-91` |
| 5 | W3, W5: "Concierge agents (test)" | An agent group has an id, a slug and a sequence number. There is no display name. | Verified | `project.ts:1244-1247` |
| 6 | W5, O11: "2 keys (synthetic)"; "everyone in the project reads it"; "a project administrator" | Reading keys needs the publisher role or tenant admin. Creating a group and issuing or rotating a key are publisher-only. A tenant admin can list and revoke keys, end publications and grant roles. There is no project administrator role. | Verified | `project.ts:113-154`; `apps/authority/test/credentials.test.ts:61-73` |
| 7 | W3: the Share dialog warns when this exact version's confirmation is not reviewed. W2: "v3 and v4 are reviewed". | The reviewed list is a source constant. No route lists or queries it. A person cannot ask discovery or readiness at all. Review status reaches a client only in an agent's `check_task` answer, for the version the authority selected. | Verified | `apps/authority/src/confirmation-contracts.ts:20-23, 91-96`; `index.ts:61-114`; `apps/authority/src/agent/discovery.ts:272-285` |
| 8 | W4: "Reserve a hotel: Ready · cannot complete" with step 1 "Not shared with this group" | A step with no usable screen makes the task not ready, with code `none`, and the answer carries no version for that step. | Verified | `packages/composer-core/src/tasks/contract.ts:280-293`; `agent/discovery.ts:274-286` |
| 9 | W2 note 4: sharing v5 "makes the task not completable even though v4 is reviewed and shared" | True of the authority's task answer, which selects the newest matching version with no fallback. The session route has no newest-version check: a committed test completes a task on Conversion review v2 while v3 is published to the same group. | Verified (the unreviewed-newer case itself: inferred) | `docs/repositioning/s3/README.md:431-433`; `apps/authority/src/execution.ts:461-522`; `apps/authority/test/s2b-identity.test.ts:20, 34-36` |
| 10 | AC6: different sentences for "not shared with this group" and "not shared in A2UI 1.0", checked by asking discovery | The agent-side reference check gives one answer, `ineligible`, for every reason. | Verified | `agent/discovery.ts:156-160` |
| 11 | AC8: a new version shows "cannot complete" and a reviewed version shows "Can complete" | Both cannot hold for one group and A2UI version at once: the newest published version is the one selected. A new unreviewed Hotel results version reads ready, not executable, `no-confirmation-contract`. | Verified | `apps/authority/test/s3-discovery.test.ts:208-214` |
| 12 | O10: "Hotel search hides the member number" makes a task runnable | In the browser, yes. On the authority, any definition with a private input is left out of discovery and refused at session open, hidden or not. The authority's own non-private Hotel search v2 removes the input. | Verified | `agent/discovery.ts:113, 150`; `execution.ts:486`; `apps/authority/test/s3-discovery.test.ts:230-248`; `apps/authority/test/candidates.ts:9-18` |
| 13 | PUBLICATION.md §3: "The authority did not answer. Nothing has changed." | Writes carry no idempotency key. A lost response may follow an applied write. Approve, publish, withdraw and unpublish repeat as "unchanged"; creating a group repeats as `conflict`; restore as `not-withdrawn`; a validation is a new record each time and cannot be read back; a key's secret is returned once. | Verified | `project.ts:1011-1012, 1047-1048, 1078, 1119, 1173-1177, 1214-1217`; `index.ts:295-307` |
| 14 | PUBLICATION.md §3: "Composer's rules are being updated" | A pending rules change is not exposed by any person read. A person sees it only as `authority-unavailable`, the code also used for a missing configuration and a build mismatch. | Verified | `project.ts:787-807`; `index.ts:286, 362, 416-417`; `agent/discovery.ts:275` |
| 15 | PUBLICATION.md §3: `forbidden` means "this group's keys may look, but not start or act"; refusal "translated" to a missing role | For an agent, the readiness answer depends on the asking key's own scopes. For a person, `forbidden` is one bare code for a missing header, a disallowed origin, a malformed id, an unknown or inactive person, an inactive project, not being a tenant admin, a fence, and a missing role. | Verified | `agent/discovery.ts:216, 274-277`; `index.ts:182, 290, 442, 445` |
| 16 | PUBLICATION.md §3: "This group's keys can't be used right now" | A revoked key gets the same answer as an unknown or expired one. Other keys of the group are unaffected. | Verified | `apps/authority/test/credentials.test.ts:103-116` |
| 17 | PUBLICATION.md §6: the runner forwards `/admin/v1/` and `/agent/v1/` | Issuing or rotating a key returns the key in the response. Agent routes check only the bearer key, with no header or origin check. | Verified | `index.ts:295-307, 433-438` |
| 18 | PUBLICATION.md §6: the authority "runs locally only inside its tests" | It already listens on a loopback HTTP address in every test, and one test passes that address to a separate process. No long-lived runner, proxy, person switcher or lasting seed exists. | Verified | `apps/authority/test/harness.ts:92-109`; `apps/authority/test/s3-interop.test.ts:56`; `apps/authority/package.json:8-14` |
| 19 | PLAN.md capability 12: "no change to the authority's verification" | True of the source. The issuer must be an https hostname, so the only local trust root is the runtime's outbound interception, which exists as test code. The runner would hold the issuer's signing key. | Verified | `apps/authority/src/auth.ts:42`; `harness.ts:80-88` |
| 20 | AC2: the isolation check passes unchanged, plus a scan for module names | The check is a fixed list of marker strings over the built output. Its own comment says a marker that minification removes proves nothing. | Verified | `apps/composer/scripts/check-default-artifact.mjs:22-121` |
| 21 | PUBLICATION.md rule 6: "the public Composer stays disconnected" | The experimental build is deployable to a host behind Access by a dispatched workflow. | Verified | `apps/composer/scripts/check-experimental-deploy.mjs:43-45` |
| 22 | PLAN.md O2: compositions belong to the open project, as "experimental UI integration" | The Library takes no project and prints a fixed "Astryx sample". Its storage keys carry no project id. A browser project has no authority identifier. Both sides bind a composition to the Astryx contract; another contract is refused (`unsupported-contract`). | Verified | `apps/composer/experimental/workspace/library.tsx:279-285, 1191`; `storage.ts:33-44`; `apps/composer/app/projects.ts:30-38`; `project.ts:880` |
| 23 | PUBLICATION.md: the A2UI selector becomes "a preview control" | It also selects the A2UI version a device approval and a restoration are recorded for. The approval dialog and success notice never name that version. | Verified | `apps/composer/experimental/workspace/authoring.ts:208-214`; `library.tsx:885, 2748-2770` |
| 24 | PUBLICATION.md §4: one Checks stage from "browser checks; server validate when connected" | The browser and the authority pin different toolchains. | Verified | `apps/composer/experimental/workspace/runtime.ts:41-45`; `apps/authority/src/engine.ts:27, 65` |
| 25 | DIRECTION.md: toolbar becomes "version picker + lifecycle strip + Test; nothing else" | The toolbar also holds create draft, run checks or resolve, undo, redo, select, fit width and panel toggles. | Verified | `library.tsx:1704-1777` |

## 5. Facts about the current product used in the critique

| Fact | Mark | Source |
|---|---|---|
| With a project open, the Library still renders the project's seven-item navigation, its chip and Export beside "Astryx sample" | Verified, observed | `apps/composer/app/composer.tsx:53-61, 170-241` |
| Approving on the device rewrites the draft as an immutable definition with final status, and records an approval for the A2UI version chosen in the header | Verified | `packages/composer-core/src/compositions/versions.ts:146-155`; `authoring.ts:172-224` |
| A device approval records no person, yet the Versions text says "a person approved this exact version"; a sample approval is implicit | Verified, observed | `packages/composer-core/src/authority/record.ts:44-53`; `library.tsx:1902-1922` |
| A draft and its final form hash differently, because status is part of the hashed content | Verified | `versions.ts:142-144` |
| A device version replaces a packaged version with the same id and number when the Library loads | Verified | `apps/composer/experimental/workspace/runtime.ts:144-151` |
| A composition can be created only by forking an approved version or promoting one of three packaged blocks | Verified | `authoring.ts:56-67, 122-152` |
| The two tasks are source constants; their steps name compositions by id, except one step chosen by capability | Verified | `packages/composer-core/src/tasks/hotel.ts:101-123`; `estimate.ts:45-63` |
| A task step uses only an approved version; a draft gives the finding "only an approved version can be used by agents" | Verified, observed | `packages/composer-core/src/authority/eligibility.ts:71` |
| "Start anyway" makes the same call as "Start" | Verified, observed | `apps/composer/experimental/workspace/playground.tsx:689-702` |
| Two Library sentences say structure editing is unavailable while Add, Move and Remove work on a draft | Verified | `library.tsx:1580, 2174-2176`; `template-tools.tsx:231-237` |
| The Agents tab badges a withdrawn version "Approved" | Verified | `apps/composer/experimental/workspace/discovery-panel.tsx:86` |
| The reviewed list holds four exact definitions: Hotel results v3 and v4, Conversion review v2 and v3 | Verified | `confirmation-contracts.ts:91-96` |
| The authority's test world completes both tasks with Hotel search v2 and Hotel results v3; and Estimate review v1, Project setup v1 and Conversion review v2 | Verified | `apps/authority/test/s2b.ts:89-94`; `s2b-journeys.test.ts:17-46` |
| Earlier decisions keep the fresh state: Hotel search v1 stays immutable and unmasked; the estimate drafts are approved by a person on each device; sample approvals are an accepted residual | Verified | `docs/repositioning/DECISIONS.md:143, 153, 154, 272, 413`; `docs/repositioning/p2b/ACCEPTANCE.md:53` |
| Boundary tests forbid workflows and application code from referring to the authority; the agent test client rejects extra files in its folder | Verified | `apps/authority/test/boundaries.test.ts:75-96`; `e2e/authority-agent/check-imports.mjs:71-76` |
| The static server for the experimental build listens with no host argument | Verified | `e2e/serve-composer.mjs:58` |
| The application makes no request to the authority today | Not found | Searched `apps/composer` for the admin and agent paths and their headers |
| The Library's switch (Library, Playground, Corpus), "Astryx sample", the A2UI select and "Coming next" are placed into a slot in the shell's header; nothing hides the project's items or chip while the Library is on screen | Verified, observed | `apps/composer/app/composer.tsx:179-228`; `library.tsx:1175-1235` |
| The example banner and the shell notice render above every view, including the Library; the notice is never cleared; no control closes a project | Verified (the last two: not found) | `composer.tsx:252-293`; `apps/composer/app/state.tsx:635` |
| "Astryx sample" and "Coming next" are hidden below 900 px | Verified, observed | `library.tsx:3385-3390` |
| Corpus sits under the "Astryx sample" label and shows reference surfaces of both design systems | Verified | `library.tsx:1187-1191`; `apps/composer/experimental/workspace/corpus.tsx:107` |
| An end-to-end test pins the Library header: "Astryx sample", and exactly Library, Playground, Corpus | Verified | `e2e/composer-library.spec.ts:70-77` |
| Recorded decisions that constrain navigation work: a canvas-first workspace (11), no new shell for D0 (19), the production application is not redesigned (27), Library and Playground as two destinations of one frame (91), a taller phone header for the switch (100) | Verified | `docs/repositioning/DECISIONS.md:58, 76, 91, 242, 258` |
| The M1 review approved the Library scope label as "label now, decide later" and left consolidation to an undefined "workspace cutover" | Verified | `docs/repositioning/M1-WORKSPACE-REVIEW.md:100-103, 229` |
| The owner adopted "Published" as the word for this capability, with "Checks pass", "Approved" and "Approved on this device"; the interface says "Published for agents: no" today | Verified | `docs/repositioning/M1-WORKSPACE-REVIEW.md:5, 227`; `library.tsx:2171` |
| An "Agent view" under Publish was recommended by the first workspace review and drawn in the approved prototype, with Check and Deliver | Verified | `docs/repositioning/R0-REVIEW.md:288`; `docs/repositioning/prototypes/composer-workspace.html:1147` |
| The earlier top-level destinations were Compose, Library, Playground and Publish, with Design system | Verified | `docs/repositioning/R0-REVIEW.md:282` |
| The earlier published object was a versioned package of several compositions and a flow | Verified | `docs/repositioning/PROPOSAL.md:393-396, 636-640` |
| No lifecycle strip, bar or stepper appears in the earlier records or prototypes | Not found | Searched `docs/repositioning` (Markdown and HTML, outside the D1 folder) for "lifecycle strip", "lifecycle bar", "stepper", "lifecycle rail", "progress strip" |
| Draft status is said separately from passing checks; the status pill reports checks only | Verified | `docs/repositioning/DECISIONS.md:91`; `docs/repositioning/m1/d0/d01/README.md:15` |
| Withdrawal is reached through version management, never the Structure toolbar (66); the draft's next step sits beside the draft chip when the inspector is closed (69) | Verified | `docs/repositioning/DECISIONS.md:181, 184` |
| Layout criteria and the measurement reference: 200 px at 1280 × 800, about 300 px on a phone, 60% canvas with one panel, "one consistent measurement reference" (26, 30) | Verified | `docs/repositioning/DECISIONS.md:90, 101` |
| Usability evaluation was approved as three to five designers and five tasks; no AI evaluation is presented as a human test; no participant is contacted without the owner (21). No session has taken place | Verified | `docs/repositioning/DECISIONS.md:78`; `docs/repositioning/m1/d0/USABILITY-OBSERVATIONS.md:3`; tasks at `docs/repositioning/DESIGNER-FIRST-PROPOSAL.md:50-58` |
| "eligible", "exact version" and "on this device" are listed as words not yet checked with designers | Verified | `docs/repositioning/m1/playground/README.md:233-234` |
| The canvas design system and the workspace appearance are separate by decision (23, 37, 39) | Verified | `docs/repositioning/DECISIONS.md:80, 115, 117` |
| The authority's roles are viewer, author, approver and publisher; there is no project administrator | Verified | `apps/authority/src/schema.ts:12` |
| `check_task` gives one of three confirmation statuses: unresolved, reviewed, missing | Verified | `apps/authority/src/agent/discovery.ts:273` |
| The authority planning used owner-decision labels O1 to O14; its O12, whether to build a Composer admin panel in the experimental Library, is listed as an open decision | Verified | `docs/repositioning/s0/README.md:633, 832` |

## 6. How the evidence was gathered

The interface findings are from direct inspection in a browser. The code facts were first gathered by read-only reader passes within the session, which returned quotations with file and line. Eight were started and seven reported; the eighth was stopped before it reported (see the disclosure in the critique). The reviewer then re-read the cited lines directly for the claims the critique's major findings rest on: rows 1, 3, 4, 5, 6, 7, 8, 9, 11, 12, 17, 19 and 21 of section 4, and the sample-approval wording, the fixed scope label, the "Start anyway" call, the header test, the recorded decisions and every row about the earlier record (from the adopted word "Published" to the end of the table) in section 5. The remaining rows carry the readers' citations as reported. Where a fact is inferred or was not found, it is marked so. Nothing here was produced by another model or provider, and no part of the design position was delegated.
