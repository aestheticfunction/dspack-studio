# "Publish what you tested": a UX concept, not a release system

**Scope, as the owner bounded it:** a small user-experience concept. No release object, certificate, test history or
authority contract. It distinguishes what was **observed** from what was **executed** or **confirmed**. What D1.2
implements of it is one sentence in the publish dialog; everything else here is a proposal, not built.

## 1. The designer's situation

A designer publishes a version to concierge-staging, asks what staging's agents are told, likes the answer, and then
publishes the same version to concierge-test. At that moment the question in their head is: "Is this the version I
just looked at in staging, and what did staging's agents get?"

Without help, they have to remember it. The two publications are separate on purpose (no automatic promotion, no
atomic multi-group publish), so nothing in the authority ties them together.

## 2. What D1.2 shows: "Observed elsewhere"

In the publish dialog, beside D1.1b's three voices (Rule, Not known, Last observed), a fourth voice appears **only
when this page holds an answer from another group, in the same A2UI version, in which a task's step selected exactly
this version** (same composition, number and content hash):

> **Observed elsewhere.** In concierge-staging at 15:31, with concierge-staging-full: Reserve a hotel selected exactly
> v4, eligible to run for that key. Observed only: nothing was run or confirmed. concierge-test is a separate group,
> and may be told something different; ask it after publishing.

The rules it follows:

| Rule | Why |
|---|---|
| Exact match only: composition, number and content hash | "The version you tested" means those bytes, not a number |
| Another group only, same A2UI version only | The same group is what "Last observed" already covers; another A2UI version is another offer |
| Per key, named | An answer is true of the key that asked, not of the group |
| Old answers say so ("Asked before the latest change to the publications") | An answer from before a publication change may no longer hold |
| "Observed only: nothing was run or confirmed" | Asking is not running. Eligibility never promises that a run succeeds, and no confirmation step was exercised |
| "May be told something different; ask it after publishing" | Each group is offered only what is published to it. The next step is to ask the target group, in Agents |
| In this page only | Answers live in memory; nothing is stored, so nothing outlives the page or claims to be history |

It never blocks publishing, never suggests a version, and never says "tested", "verified", "certified" or "safe".

## 3. Three words kept apart

| Word | Means | Who can say it | In D1.2 |
|---|---|---|---|
| **Observed** | A key was told this by the authority, at this time, in this A2UI version | The page, from an answer it holds | Yes: Agents, "Last observed", "Observed elsewhere" |
| **Executed** | An agent ran the task: a session started, actions were taken, a settlement happened | The authority's run records | No: no session, action or settlement starts from the browser; run history is D1.3 or later |
| **Confirmed** | A person confirmed a consequential step in a run, under a reviewed confirmation contract | The authority, within a run | No: confirmation review and certification stay outside Composer (PD12) |

The interface uses only the first word, and says so where it could be mistaken for the others.

## 4. Where this could go later (not built, not proposed for D1.2)

Each of these needs a decision the owner has not made, and most need authority work:

| Idea | What it would need | Status |
|---|---|---|
| Keep "observed elsewhere" across reloads | Storing observations: either the browser (and then saying it is this device's memory) or the authority (a new read) | Deferred; D1.2 persists nothing |
| "Run it in staging" before publishing to the intended group | Playground against the authority, sessions and settlement from the browser | D1.3 at the earliest; not authorized |
| A release: several versions published together, tested together | A release object and atomic multi-group publication | Would need new authority architecture; not proposed |
| A certificate that a version was tested | A certification workflow with its own security design | Not D1 (PUBLICATION.md, section 5) |

## 5. Open questions for designers (for the walkthrough, Part C)

- Is "Observed elsewhere" read before publishing, or skipped like other dialog text?
- Does "Observed only: nothing was run or confirmed" prevent the belief that staging "passed"?
- After publishing to concierge-test, do designers ask concierge-test, or assume staging's answer carries over?
