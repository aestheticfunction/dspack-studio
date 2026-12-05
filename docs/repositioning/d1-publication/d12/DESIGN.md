# D1.2 design: one group's agents, their tasks, and the exact versions behind them

This note records the design decisions behind D1.2 and the methods applied to reach them. What was built and how it
was verified is in [README.md](README.md). The "publish what you tested" concept is in [CONCEPT.md](CONCEPT.md).

## 1. The question (experience-first)

The owner's objective, restated in the designer's words: **"Can concierge-test reserve a hotel now? If not, which
screen stops it, and where do I go to fix it?"**

Everything on the view must help answer that question, for one agent group, one test key and one A2UI version, at the
moment it was asked. Nothing is on it for administration: there are no groups, keys or roles to manage, and no
history.

What the existing contracts already give, with nothing added to the runner or the authority:

| Need | Where it comes from | Added in D1.2? |
|---|---|---|
| What the group's agents are offered, per composition and exact version, in the A2UI version asked | Discovery, asked by the runner with the test key it keeps (D1.1b's `POST /runner/v1/observations`) | No |
| For every task: screens in place, eligible to run for this key, the authority's stop code, and the version selected for each step | The authority's task check, in the same observation, one per task | No |
| What was published to the group, and why a publication ended | The publication records (D1.1b's `GET /runner/v1/publications`) | No |
| Which credential asked, and what it may do | The runner's session read: each group's two synthetic keys, their labels and scopes (never the key) | No |

D1.1b already asked all of this for the version in view and drew only the tasks that version can fill. D1.2 draws the
whole answer, per group, key and A2UI version.

## 2. The domain (model-the-domain)

### Identity

An answer's identity is **(agent group, test key, A2UI version)**. The page holds at most one answer per identity, the
latest, in memory only. It is drawn only for its own identity: choosing another group, key or A2UI version shows that
identity's answer, or "Not asked", and never another's. Every answer carries the time it was asked, the key's label,
the A2UI version and the source ("local test authority").

An answer is assembled from separate requests, one after another (discovery, one task check per task, the publication
records). It is not an atomic snapshot, and the view says so beside every answer.

### Freshness

Eight states, decided in this order (`freshnessOf` in `connected/model.ts`):

| # | State | When | What the view says |
|---|---|---|---|
| 1 | Session changed | The demonstration was reset, or the test person changed, since the page loaded | Nothing asked before is shown; reload to continue. Ask now is disabled |
| 2 | Loading | An ask for this identity is in flight | "Asking…" on the button |
| 3 | Disconnected, at a time | The ask's answer never arrived | No answer arrived at HH:MM; whether the runner asked the authority is not known; the answer shown is from HH:MM |
| 4 | Refused or unavailable | The runner or authority refused the ask, or is unavailable | The closed-code sentence; the code under Technical details |
| 5 | Not asked | No answer held for this identity | "Not asked for G with K in A2UI P in this page." |
| 6 | Disconnected | The runner stopped answering reads | Can't reach the runner, with Try again |
| 7 | Discovery refused | The authority refused this key discovery | The refusal, as true of this key |
| 8 | Current or old | An answer is held; it is current only if the publication records have not changed since it was asked | Old: "Asked before the latest change to the publication records. Ask again…" |

A ninth condition is not a state of the identity on screen: **an ask for another identity is in flight**. One ask runs
at a time, so Ask now is disabled, and the view names the ask in flight ("Asking concierge-test with
concierge-test-full in A2UI 0.9.1 now…"). Its answer lands on its own identity only.

### Five levels, kept apart

| Level | Question it answers | Source | Generalized? |
|---|---|---|---|
| 1. Publication record | Was this exact version published to the group, for this A2UI version, and is the record live? | Publication records, labelled RECORD | It is a record, not an offer: a live record of a withdrawn version, or of a version for another A2UI version, offers nothing |
| 2. Offered | Which exact versions does discovery offer this group's agents in the A2UI version asked? | This key's discovery answer | Said as "this key's answer" |
| 3. Selected | Which version does the authority select for each step? | This key's task check | The highest-numbered matching version offered (S3's rule, unchanged) |
| 4. Screens in place | Does every step have a usable screen? | This key's task check | True of what the group is offered; never merged with eligibility |
| 5. Eligible to run, for this key | Would the authority let this key start the task now? | This key's task check | Only for the key that asked; "A run can still be refused" |

Only the authority's own closed codes become sentences (one translation table, `connected/codes.ts`, unchanged in
shape). A key's scopes are shown as a fact of the key, never as a reason the authority did not give. An unknown code
becomes the generic sentence.

### Holding, for navigation

Each version the answer names is compared with this device's copy of the same number:

| Holding | Condition | What the view offers |
|---|---|---|
| Exact | The device holds that number, final, with the same content hash | A link that opens exactly that version, in the A2UI version asked, on its Publish panel |
| Other content | The device holds that number with different content, or not final | "(this device holds a different vN, so it isn't opened)" and no link |
| Absent | The device has no such number | "(this device doesn't hold vN)" and no link |

The latest version is never opened in place of the one named.

## 3. Where it lives, and what it looks like (plan-design-review)

**Placement.** The existing Agents segment, beside Compositions and Playground (D1.1a, PD3). No new primary
navigation, destination, theme or admin area. In the connected local build the segment shows the authority's answer
first; the device's own evaluation (D1.1a) stays, under a closed disclosure "What the Playground on this device can
use", labelled as not the authority's answer. In the deployable experimental build, which has no authority client, the
segment is unchanged.

**Hierarchy, top to bottom:**

1. Title and one scope sentence: what an answer is (one group, one key, one A2UI version), that the page never sees a
   key, and that publishing happens in a version's Publish panel.
2. The ask row: Agent group, Test key (with what it may do), the workspace's own A2UI control (moved here, so the page
   still has exactly one), and **Ask now**, the only primary action.
3. The key's fact: label, what it may do, its scopes, and "What it is told holds for this key only, not for every
   agent in G."
4. Answers in this page: one chip per identity asked, with its time; "from before a change" when old; disabled for
   another A2UI version.
5. The freshness sentence, when the answer is not current.
6. The answer: the source line; **Tasks** (one card per task, steps in order, the blocking steps each with its own
   sentence, the stop reason, the confirmation status); **Offered** (per composition, exact versions as links);
   **Publication records**.
7. Two closed disclosures: "Trying a version in staging first" (the five steps) and the device evaluation.

**Why tasks first.** They answer the question. Offers and records are the evidence behind a task's answer and come
after it. No table: a task is a card, its steps an ordered list, one line each, so nothing needs to scroll sideways at
390 px.

**The relationship with the Publish panel.** Agents reads; the Publish panel writes. Each leads to the other:

- From a step or an offered version, the exact version opens on its Publish panel, with a notice saying why it was
  opened ("Opened Hotel results v5 from Agents: exactly the version selected for "Hotel results" in Reserve a hotel,
  for concierge-test in A2UI 0.9.1.").
- From the Publish panel's "What agents get", which shows only the tasks the version in view can fill, "See every task
  for G in Agents" opens Agents on the group and key asked there, with that answer.

**Interaction states** (the plan-design-review state table):

| State | Ask row | Body |
|---|---|---|
| No session yet (loading) | Ask now disabled | Nothing drawn as an answer |
| Not asked | Ask now | "Not asked for …"; earlier answers as chips |
| Asking this identity | "Asking…", disabled | The earlier answer for this identity, if any |
| Asking another identity | Ask now disabled | "Asking G with K in A2UI P now. Ask now waits until that answer arrives." |
| Current | Ask now | The answer |
| Old | Ask now | The answer, with "Asked before the latest change…" |
| Lost answer | Ask now | The earlier answer, dated, with "No answer arrived …" |
| Runner unreachable | Ask now | "Can't reach…", Try again |
| Refused or unavailable | Ask now | The closed-code sentence |
| Session changed | Ask now disabled | Nothing asked before; reload to continue |
| Nothing offered | Ask now | "Nothing is offered to G in A2UI P", and, when the group's live records are for another A2UI version, that a version published for one A2UI version is offered only in that one |
| A task refused for this key | Ask now | "The authority would not answer this task for this key. That is true of this key, not of the group." No step is invented |

## 4. The staging pattern

Five steps, written in the view's disclosure and walked through in [README.md](README.md), section 4:

1. Publish the version to concierge-staging (its Publish panel).
2. Ask Agents for concierge-staging.
3. Open the exact version the answer names, from its step.
4. Publish that same version to concierge-test, as a separate publication.
5. Ask Agents for concierge-test.

Nothing is promoted automatically, nothing is published to two groups at once, and staging keeps its own
publication. The publish dialog's "Observed elsewhere" voice ([CONCEPT.md](CONCEPT.md)) says what another group's
agents were told about exactly this version, in this page, as observed only.

## 5. What was subtracted (subtract-before-you-add)

- **No new surface.** No navigation item, admin area, dashboard, table, history or group and key management.
- **One A2UI control.** The workspace's control moves into the ask row in the connected Agents view; the device
  disclosure does not render a second one.
- **The device evaluation steps back.** In the connected build it is a closed disclosure, so the page has one answer
  in view, the authority's.
- **No invented attribution.** D1.1b's version-specific observation drew a task the authority refused for the key as
  if it concerned the version in view. A refused task carries no steps, so nothing says which composition it involves:
  the version-specific view now counts such tasks as "not answered for this key", and the Agents view lists them by
  task, saying so.
- **Said once.** When a task's stop reason is the missing confirmation review, the card does not repeat it as a
  separate confirmation line.

## 6. Boundary discipline

- Reads only, through the runner's existing allowlisted routes. No new runner route, authority route, registry entry,
  shared-package change or authentication change.
- No agent session, action, adapter or settlement is started from the browser. The Playground stays device-local.
- The page never receives a key: the runner asks with the keys it keeps and returns their labels and scopes only. The
  tests scan every runner response and the page for key material.
- Loopback, Host and Origin checks, person and generation boundaries, uncertain-write protection, private-input
  restrictions and exact publication identity are D1.1b's, unchanged: the Agents view adds no write.
- Nothing asked is persisted: answers live in the page's memory and are gone on reload.
- The deployable experimental build contains none of it (`connected-off.ts` exports empty stand-ins; the isolation
  check and an ad hoc string scan confirm it, [README.md](README.md), section 6).

## 7. Prove it works

- Failing first: the unit tests for identity, freshness, levels, blocking steps, navigation and observed elsewhere
  failed before the code existed (38 of 93, then 4 more); the browser spec failed 12 of 12 against D1.1b's workspace
  code; the three polish changes after the design review each failed first (README, section 5).
- Against the real local test authority, through the real runner: every demonstration in README section 4 is the
  authority's answer, not a fixture.
- D1.1a and D1.1b behaviour preserved: the D1.1b local-runner suite (43 tests, the twelve-step journey among them)
  passes unchanged beside D1.2's.

## 8. Methods

The same collections as D1, read for D1 at the commits recorded in [../METHODOLOGY.md](../METHODOLOGY.md). Nothing was
installed; no hook, telemetry, model call, subagent or council was used.

| Method | How it was applied here |
|---|---|
| gstack `plan-design-review` | Its principles (empty states are features, edge cases are experiences, subtraction default) and the state table above; the seven passes as ratings, before building and after (README, section 5) |
| gstack `design-review`, report-only | Trunk test and goodwill reservoir over the staging journey, at 1280 and 390 (README, section 5). Three findings were fixed with failing-first tests; the rest are reported |
| pstack experience-first | One question, one primary action (Ask now), tasks first |
| pstack subtract-before-you-add | Section 5 |
| pstack model-the-domain | Identity, freshness, five levels and holding as small explicit types in `model.ts`, tested as pure functions |
| pstack boundary-discipline | Section 6 |
| Prove it works (the owner's principle) | Section 7 |

## 9. Ratings (plan-design-review), before building

| Pass | Rating of the plan | What a 10 needed, and what was done |
|---|---|---|
| 1. Information architecture | 7 | The plan's W4 put every task, step, offer and record in one block. Tasks first, offers and records after, each labelled with its source |
| 2. Interaction states | 6 | W4 had no in-flight, lost, old or session-changed states for an answer. The eight states and the in-flight ninth above |
| 3. Journey | 6 | No route from a blocked step to the version to fix. Exact-version links, and back from the Publish panel |
| 4. AI slop risk | 9 | No cards for decoration; a card is a task |
| 5. Design system | 8 | D1.1a and D1.1b components and tokens only: pills, notices, disclosures, the primary button |
| 6. Responsive and accessibility | 6 | W4 was a wide row. The ask row stacks under 900 px; every control is at least 24 px, and 44 px on a phone |
| 7. Unresolved decisions | — | README, section 9 |
