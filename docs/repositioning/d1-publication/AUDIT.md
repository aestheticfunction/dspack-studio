# D1 audit: Composer after S3, as a designer meets it

Read-only. Nothing was changed or fixed. **Two details were corrected after the independent critique** (R24; [REVISION.md](REVISION.md)): N1 and A2 below, each marked. The findings otherwise stand; the critique re-observed them in a fresh profile. Done on 2026-12-04 on the tree at `cdbbdec`: the S3 merge (`34872aa`) plus one docs-only commit, so the application is S3's.

## How it was done

- **Builds.** The default build (`apps/composer/out`, what production serves) and the experimental build (`NEXT_PUBLIC_COMPOSER_EXPERIMENTAL=1`, `out-experimental`), each served locally with `e2e/serve-composer.mjs`.
- **Browser.** Chromium through Playwright, at 1440 × 900 (desktop), 820 × 1180 (tablet) and 390 × 844 (phone), pointer and keyboard.
- **Data.** Only the packaged synthetic examples: the Astryx example project and the Astryx sample library (hotel and estimate compositions). No server, credential or network service was used. No authority was running. Approval dialogs were opened and closed without approving, each in a fresh browser profile.
- **Method.** gstack's design-review audit (first impression, trunk test, goodwill reservoir, checklist categories), report-only, and its plan-design-review dimensions as the baseline ratings. See [METHODOLOGY.md](METHODOLOGY.md).
- **Screens.** Eight curated screenshots at 2× are in [screens/](screens/). The rest are in the session's scratch directory and are not kept.

| File | What it shows |
|---|---|
| `screens/01-default-build-1440.jpg` | Default build, Astryx example open, Build |
| `screens/02-default-checks-1440.jpg` | Default build, Checks |
| `screens/03-library-approved-1440.jpg` | Experimental Library, Hotel results v1 approved, inspector open |
| `screens/04-library-draft-approve-1440.jpg` | Hotel results v2 draft, the "Approve v2 on this device?" dialog (closed without approving) |
| `screens/05-library-agents-1440.jpg` | The Agents tab: what a local agent can discover |
| `screens/06-playground-1440.jpg` | The Playground's task chooser: both tasks "Cannot run yet" |
| `screens/07-library-390.jpg` | The Library at 390 × 844 |
| `screens/08-default-build-820.jpg` | Default build at 820 × 1180: navigation on three rows, the repeated banner |

Each finding is tagged:
- **[UI]** available in the interface today;
- **[UI-exp]** available only in the experimental build;
- **[API]** exists in the local authority's routes and tests, with no interface;
- **[docs]** described in records only.

## 1. What exists, and where

| Capability | Default build | Experimental build | Local authority (never deployed) |
|---|---|---|---|
| Projects, open an example, duplicate it | **[UI]** Projects | **[UI]** Projects | none |
| Generate a surface from words | **[UI]** Build, but AI generation is unavailable in production; it replays scripted surfaces | same | none |
| See surfaces, flows, catalog, governance rules, checks | **[UI]** Preview, Surfaces, Flows, Catalog, Governance, Checks | same | none |
| Reusable compositions with versions | none | **[UI-exp]** Library | **[API]** candidates (`submit`, `definitions`) |
| Edit a draft: details, examples, states, inputs, actions, structure | none | **[UI-exp]** Library inspector, Structure, canvas selection | none (the server stores what is submitted) |
| Check a version against the design rules | Checks (surfaces only) | **[UI-exp]** Checks tab, "Run checks again" | **[API]** `validate` |
| Approve an exact version for one A2UI version | none | **[UI-exp]** "Approve… on this device" (browser storage only) | **[API]** `approve`, with roles |
| Withdraw and restore an approval | none | **[UI-exp]** "Withdraw approval…" (browser) | **[API]** `withdraw`, `restore` (a restoration is a new approval) |
| Agent groups (audiences) | none | none | **[API]** `audience-create` |
| Publish a version to one audience | none | none: "Publishing is not available yet", never offered as a control | **[API]** `publish`, `unpublish`, `publications` |
| Agent credentials | none | none | **[API]** `credential-issue`, `-rotate`, `-revoke` |
| What an agent can discover | none | **[UI-exp]** Agents tab: "What a local agent can discover", evaluated from this device's approvals | **[API]** discovery routes and the read-only MCP tools, per credential and audience |
| Is a task ready, can it complete | none | **[UI-exp]** Playground task cards ("Cannot run yet", with reasons) | **[API]** `check_task`: `ready` and `executable` with closed codes |
| Confirmation review for consequential actions | none | none | **[API]** source-controlled registry (`confirmation-contracts.ts`): four reviewed definitions |
| Try a task end to end | none | **[UI-exp]** Playground (simulated agent and tools) | **[API]** sessions, actions, commitments (synthetic adapter) |
| Outcomes: what happened in a run | none | **[UI-exp]** Playground Inspect and trace (simulated) | **[API]** `commitments`, completeness |
| Roles (viewer, author, approver, publisher) | none | none: one person does everything on the device | **[API]** `grant-role`, `revoke-role` |

**The headline.** Half of the publication journey (audiences, publication, credentials, server discovery, readiness, confirmation review, roles and outcomes) exists only as authority routes and tests. The other half (drafts, checks, approval, local discovery, the Playground) exists only in the experimental build and only on one device. Production shows neither.

## 2. First impressions

**Default build, an example open (screens/01, 08).**
- The product communicates **a capable but engineering-first tool**.
- I notice that the first thing under the header is a second notice saying what the banner above it already said, and then an orange warning that AI generation is unavailable.
- The first three things my eye goes to: the orange warning, the "Duplicate into your projects" button, and the eight-item navigation.
- One word: **workbench**.

**Experimental Library (screens/03).**
- It communicates **a design tool**: a canvas with a real screen, a list of compositions, an inspector.
- I notice that the canvas dominates, that versions are explicit ("v1 Approved", "v2 Draft"), and that honest limits are stated in plain words ("Published for agents: no").
- The first three things my eye goes to: the rendered "Hotels in Lisbon", the composition title with its version controls, and the example-data chips.
- One word: **promising**.

## 3. Findings

### Information architecture and navigation

- **N1. Two products in one header. [UI][UI-exp]** In the experimental build the header holds "Projects | Library" and, beside it, "Library | Playground | Corpus", the sample's name and an A2UI selector. Opening a project adds the project's own items (Build, Preview, Surfaces, Flows, Catalog, Governance, Checks), its chip and Export. *Corrected (R24):* the first version said the project's items replace the Library's; in the experimental build both sets show together, with a second scope label ("Astryx example" beside "Astryx sample"), thirteen items on three rows at 1440, which is the worse and truer finding. Nothing in the interface closes a project, so once one is opened they persist in the Library. A designer meets two unrelated navigation systems and cannot tell how a project relates to the Library.
- **N2. Up to four tiers of navigation on one Library screen. [UI-exp]** Header, Library/Playground/Corpus, Compositions/Structure/Agents, and the inspector's Design/Checks (or Details/Examples/Checks for a draft). "Library" appears twice, as a header item and a segment.
- **N3. The Library is not scoped to the open project. [UI-exp]** It always shows the "Astryx sample", whatever project is open. Recorded before as an owner decision (M1 review, decision 3) and still open.
- **N4. Preview and Flows show the same view. [UI]** At 1440 both rendered the same content for the Astryx example.
- **N5. The primary navigation wraps. [UI]** With a project open, eight items take two rows at 1440 and three at 820 (screens/08).

### Authoring, versions and checks

- **A1. Two ways to make a screen, unconnected. [UI][UI-exp]** Build (generate from words) makes surfaces in a project. The Library makes compositions from versions or blocks. Nothing turns a built surface into a composition, and Build's output never reaches the Library.
- **A2. Engineering vocabulary in the default build. [UI]** Build shows `PROVIDER`, `CONTEXT`, "scripted: deterministic, zero model calls" and `pnpm --filter agent dev`. Surfaces show ids such as `ex.delete-account-confirmation`. Checks shows gate ids (A1–A3, S1–S3) and JSON paths (screens/02). *Corrected (R24):* the phrase "5 emit warnings" is rendered by Preview and Flows, not by Checks.
- **A3. The experimental Library speaks designer language well. [UI-exp]** "Data it needs", "States", "What actions do", "What a person can type", example names such as "One hotel · should be refused", and "Checks pass: all 5 examples behave as expected" are clear. Technical details sit behind a disclosure.
- **A4. Drafts explain themselves. [UI-exp]** "Not approved · What changed" lists the differences from v1 in sentences ("The 'New search' button reads 'Change search'").
- **A5. The example banner repeats. [UI]** "Astryx example — a read-only reference…" is followed by "Astryx example opened — a read-only reference…" (screens/08). Governance still offers edit and remove on the read-only example.
- **A6. AI unavailability is stated twice.** On Projects and again on Build, in orange. It is honest, but it is the most prominent thing on Build.

### Approval, publication and agents

- **P1. Approval is honest about its limits. [UI-exp]** The dialog (screens/04) says: "v2 becomes approved and can no longer change… The approval is recorded on this device only. It is not published: no external agent can use it." This is the right wording to keep.
- **P2. "Eligible for agents" next to "Published: no". [UI-exp]** On an approved version the inspector says "Agents: Eligible for agents on this device. Not published: no agent can find it yet", then "Published for agents: no. Publishing is not available yet" (screens/03). Two statements about agents, three concepts (eligible, on this device, published), one of which cannot happen.
- **P3. Approval is per A2UI version, which is easy to miss. [UI-exp]** "Approved for A2UI 0.9.1" is in the inspector; switching the header's A2UI selector to 1.0 changes what counts as approved, from a control in the header that looks global.
- **P4. Publishing has no interface anywhere. [API]** Audiences, publication, withdrawal of a publication and credentials are routes only. The "Coming next" note says so.
- **P5. The Agents tab is the best existing seed for agent-facing inspection. [UI-exp]** It lists what is eligible and why each other version is not, with a link to open it (screens/05). It evaluates this device's approvals only, and says so.
- **P6. Consequential confirmation review is invisible. [API]** A designer can edit Hotel results and approve the new version on the device, and nothing says that the server would not let an agent complete the reservation with it, because its exact definition is not in the reviewed registry.
- **P7. Roles are invisible. [API]** One person creates, checks, approves and would publish. The authority already separates author, approver and publisher.

### Testing and outcomes

- **T1. Out of the box, no Playground task can run. [UI-exp]** "Reserve a hotel: Cannot run yet. Hotel search has no version agents can use. v1: Member number is private, but its field shows what is typed." "Convert an estimate: Cannot run yet", because its compositions are drafts (screens/06). "Start anyway" starts and stops at once with "I cannot continue". The reasons are true and specific, but the first experience of the most important test is a refusal. *After the critique (M5, R5):* the first version proposed fixing this by masking the member number. That works on the device and fails on any authority, which never offers a screen that asks for a private value, masked or not. The revised plan ships the authority's own non-private Hotel search v2 and reviewed Hotel results v3 and v4 in the sample instead, keeps v1 as the visible example of the private-input protection, and removes "Start anyway" (PLAN.md section 3.1, item 10).
- **T2. The Playground separates real from simulated clearly. [UI-exp]** "Real: the screens are the approved compositions… Simulated: the agent and its tools. Nothing is booked, created, paid or sent."
- **T3. No outcomes view for real runs. [API]** Commitments and completeness exist on the server; the Playground's Inspect shows only simulated runs.

### Responsive and keyboard

- **R1. No horizontal scroll** at 390, 820 or 1440 in either build.
- **R2. The phone layout pushes the canvas down. [UI-exp]** At 390 × 844 the header takes 209 px and the rendered screen's heading starts at y = 488 (screens/07). At 820 it starts at y = 344.
- **R3. Many Tab stops before the work. [UI-exp]** From the top of the Library at 1440: 27 stops to reach the version control and 39 to reach the canvas content (header 9, panel tabs 3, filter, 5 compositions, 3 block promotions, 5 guide items). A "Skip to content" link is present; I did not check where it lands.
- **R4. Focus is visible** on every stop I reached. Earlier reviews' drawer focus containment and announcements were not retested here.

## 4. Trunk test

The six questions: what site, what page, the major sections, my options, where am I, how do I search.

| Screen | Result | What fails |
|---|---|---|
| Projects (default) | PARTIAL, 5 of 6 | No search; fine for a few projects |
| Build, example open (default) | PARTIAL, 4 of 6 | The primary option is unclear while AI is unavailable (Build, Refine, Build a flow, Provider); no search |
| Library (experimental) | PARTIAL, 5 of 6 | "Where am I" is ambiguous: the Astryx sample, not the open project, and "Library" twice |
| Playground (experimental) | PARTIAL, 5 of 6 | The options offered ("Start anyway") lead to a stop |

## 5. Goodwill, for a first-time designer

One uncoached path: Projects → open the Astryx example → Build → Preview and Flows → Checks → the experimental Library → approve a draft → Agents → Playground. The rubric's own weights; the drains and fills matter more than the number.

```
Goodwill: 70
  Projects                        70 → 75  (+5 upfront about limits: AI unavailable is stated)
  Build                           75 → 65  (−5 ambiguous: Build, Refine, Build a flow with AI off;
                                            −5 ambiguous: Provider and Context selectors)
  Preview and Flows               65 → 60  (−5 ambiguous: two names for one view)
  Checks                          60 → 55  (−5 ambiguous: gate ids and JSON paths)
  Library, guide                  55 → 65  (+10 top tasks obvious: four guided examples)
  Library, header                 65 → 60  (−5 ambiguous: whose library, and Library twice)
  Approve dialog                  60 → 65  (+5 upfront about limits: this device only, not published)
  Agents tab                      65 → 70  (+5 a specific link to each blocked version)
  Playground                      70 → 65  (−5 ambiguous: "Start anyway" stops at once)
  FINAL: 65
```

The largest drains are in the default build's vocabulary and in the Playground's first run. The largest fills are the Library's guide and its honest statements of limits.

## 6. Baseline ratings (gstack plan-design-review dimensions)

Ratings of the **publication experience** as it stands, not of Composer overall.

| Dimension | Now | Why | What a 10 is |
|---|---|---|---|
| Information architecture | 3 | Two navigation systems; publication has no place in either | One place per object: the composition, its versions and where each is shared; a task view; project-level sharing |
| Interaction state coverage | 5 | Draft, checks, device approval, withdrawal are covered; publication states are absent | Every state of each of the five state machines (PUBLICATION.md section 4), including withdrawn, superseded, not eligible to run, uncertain and partial, has a designed screen |
| User journey | 4 | Steps 1 to 5 flow; 6 to 8 do not exist; the first Playground run refuses | The eight steps flow without leaving the workspace, and the first test succeeds |
| Specificity of language | 7 in the Library, 3 in the default build | The Library's sentences are exact; Build and Checks show engineering terms | The Library's standard everywhere |
| Design system alignment | 8 | Astryx and the shared themes are applied consistently | No change needed |
| Responsive and accessibility | 6 | No overflow, focus visible; the phone canvas starts low and the Tab path is long | Canvas within the first screen on a phone; work reachable in a few stops |
| Unresolved decisions | 3 | Scope of the Library, who publishes, what "eligible" means, how confirmation review appears | Each decided and written down (see PLAN.md, owner decisions) |

## 7. What to keep

- The Library's canvas-first layout and its inspector.
- The versioning language: "Approved: a person approved this exact version, and it cannot change."
- The plain statements of limits: "on this device only", "not published", "Nothing is booked, created, paid or sent."
- The Agents tab's per-version reasons with a link to fix.
- Astryx and the shared themes. No problem was found that a visual redesign would solve; the problems are structure and vocabulary.
