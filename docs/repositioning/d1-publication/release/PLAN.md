# Release preparation: the public launch and the hosted pilot launch

31 December 2026 (UTC). **A plan and three prompts. Nothing is implemented, merged, deployed, switched on or paid.**

Checkpoint, read back today: `main` and pull request 208's merge `725d84a6`; CI run 53030651338, passed on attempt 1; closure records `f223ae80` (branch `claude/charming-euler-ccsvyi`, **not on `main`**); public Composer `584f59cc`, hosted AI off; the pilot `f64d0099`, behind its sign-in.

Labels: `[run]` made to happen today, `[read]` in the source at `725d84a6`, `[cloudflare]` read there today by GET, `[records]` a decision or measurement already on record.

## 1. Answer

**The three assignments can run in parallel**, each on its own branch from `725d84a6`. They share one source file, in different places, and no logic (section 4). They merge one at a time.

| | Needed by | Not needed by | Prompt |
|---|---|---|---|
| **SW-1**, stale-write protection | **Public launch** | The pilot: one supervised tab stays accepted | [PROMPT-SW-1.md](PROMPT-SW-1.md) |
| **H3**, disclosures | **Both** | – | [PROMPT-H3.md](PROMPT-H3.md) |
| **H4**, request count and pause | **Hosted pilot launch** | Public: hosted AI is off there | [PROMPT-H4.md](PROMPT-H4.md) |

So the pilot waits for H3 and H4 and never for SW-1. The public launch waits for SW-1 and H3 and never for H4.

## 2. What is left for each launch

**Public launch** (`composer.aesthetic-function.com`, the redesigned interface, hosted AI off)

1. SW-1 and H3 accepted and merged.
2. The essential real-device check of that exact artifact: Safari on macOS, an iPhone, VoiceOver. It includes SW-1 with two tabs and the Back button in Safari, and the two observations already assigned to it (scrolling just after an outline opens; whether "Checking…" can be noticed).
3. **The promotion change itself, which nobody has prepared.** `wrangler.jsonc` serves `apps/composer/out`; the redesign is in `out-experimental`. It is small, but it changes the public deployment's configuration, build command and guards, so it needs its own review and your authorization naming it.
4. Deployment, then verification: the redesign served, hosted AI off, no local-only code served, and the version to go back to written down.

**Hosted pilot launch** (`pilot.aesthetic-function.com`, the same interface, hosted AI for authorized participants)

1. H3 and H4 accepted and merged, and `main`'s CI passed on the two together.
2. One authorized pilot deployment, hosted AI off, with the before-and-after comparison (N-5). It also closes H1's live verification. The deployment secret is present only while it runs.
3. The paid smoke test, separately authorized: one call.
4. The benchmark: its harness corrections (H6), a custodian for the key who is not a rater, then your authorization by stage. Then the model (D-6) and the final limits (D-8).
5. Before participants: your new disposition of the shared build credential (P-5); the exhibit's deployment protected (P-4); the real-device check to the extent you require; the protocol and onboarding, with the one-tab words.
6. Your activation.

**Unchanged and untouched:** `regular-superhero`; N-1 to N-4 and the Copilot finding, which stay documented and nonblocking. **Deferred:** the retired workflow's cleanup, catalog expansion, further agent capabilities, architecture.

## 3. The assignments

Times are for a coding agent, not a person. They are estimates; the CI time is measured (2 h 25 min for run 53030651338, about 1 h 50 min of it the redesigned interface's page tests).

| | SW-1 | H3 | H4 |
|---|---|---|---|
| **Scope** | Every writer of a project's compositions, journeys and screens refuses to overwrite what another tab saved. The list of projects takes turns | What is saved, sent, to whom and what is measured, said where it matters | Two counts for each session in the existing ledger; a pause at 10% over 20; the operator resumes |
| **Files** | `experimental/workspace/{authoring,new-composition,conversion,runtime}.ts`; `app/state.tsx`; `experimental/shell/journeys/*` where a save's answer is ignored; the project-list handlers in `experimental/shell/projects-home.tsx` | `experimental/shell/journeys/new-dialog.tsx`; one line of `projects-home.tsx`; `app/views/settings-view.tsx`; `providerCopy` in `app/views/build-view.tsx` | `worker/pilot/{ledger,worker,refusals,config}.mjs`; `scripts/pilot-operator.mjs` |
| **Decided already** | A6-DECISIONS 48, 49, 50, 56; ONE-TAB.md 6; A7 review L-3, O-8 | Pre-activation assessment 4; P-6 | The same, 5; P-7, P-8 |
| **Depends on** | Nothing | Nothing in code. Its words must stay true once H4 counts requests | Nothing |
| **Implementation and local checks** | 3 to 4 h | 1 to 1.5 h | 1 to 1.5 h |
| **Independent review** | 1.5 to 2 h | 45 min, **and one designer reading the page** | 1 h |
| **CI** | 2 h 25 min on the pull request, and again on `main` | The same | The same |

A review is always a new session that has not seen the implementer's work. The recommended models are in the reply that delivers this plan, not here.

Failing-first tests and acceptance criteria are in each prompt.

## 4. Conflicts, and how they are kept apart

| Shared | Between | Rule |
|---|---|---|
| `experimental/shell/projects-home.tsx` | SW-1, H3 | H3 changes the sentence at line 380 only. SW-1 changes handlers only |
| `playwright.composer-experimental.config.ts` (every test file is named on one line) | All | Only SW-1 edits it. H3 extends `composer-a7-hosted.spec.ts`, which is already named; H4 needs no page test |
| The `paused` sentence, `worker/pilot/refusals.mjs` | H3, H4 | H4 owns it |
| `A6-DECISIONS.md`, `ROADMAP.md` | All | None edits them. Each writes one record of its own; the closure updates the shared ones |
| The public artifact | SW-1, H3 | Each proves it unchanged, because every merge to `main` redeploys public Composer |

**Merge order: H4, then H3, then SW-1.** H4 and H3 may run CI at the same time. SW-1 brings in `main` before its one CI run. If SW-1 is ready first it may go first; the pilot then carries it, which is harmless once it is accepted. The pilot does not wait for it.

**Elapsed, if nothing fails:** H3 and H4 on `main` with CI passed in about 7 to 8 hours; SW-1 in about 10. Your own steps come on top.

## 5. Found while preparing, and now in the prompts

| | Finding | Where it goes |
|---|---|---|
| 1 | **Approved versions are not always safe with two tabs.** In the Sample, a tab that discards a packaged draft writes back the approved versions *it* holds, and erases one that another tab approved, without a word `[run]` ([evidence](evidence/stale-writers.txt)). `ONE-TAB.md` tells participants that approved versions are not affected | SW-1. The disclosure needs a correction before it is used for the pilot |
| 2 | **A project removed in another tab.** The stale tab still says its edit was saved. A composition's edit leaves a record that belongs to no project `[run]`; for a journey or a screen nothing is stored `[read]` | SW-1 |
| 3 | The tried SW-1 patch covers compositions only. The records require journeys, screens, the Back-button case and the project list too | SW-1 |
| 4 | **The hosted-AI line is inside a closed "Options"**, and the New journey form has no such line at all, though its first press already sends words to the model `[read]` | H3 |
| 5 | Cloudflare Web Analytics is on for the whole zone with no exclusion `[cloudflare]`, and the public page carries its tag. So "Everything stays in this browser" would be untrue in public as well | H3 |
| 6 | At a 10% pause the page would say that "the cost of an earlier request is checked". That would be false | H4 |
| 7 | The assessment does not say whether the 10% pause applies to benchmark sessions. If it did, it could stop a paid stage halfway | H4; your decision 1 |

## 6. For you to decide

Each has a default that the prompts already use. Dispatching a prompt unchanged accepts it.

1. **The 10% pause acts on pilot sessions only.** Benchmark sessions are counted and shown, never paused by it. *Otherwise a paid stage could be left incomplete.*
2. **Cloudflare's page-visit measurement is disclosed on both sites,** in one sentence that is true for both. *The alternative is to exclude the pilot's hostname in Cloudflare.*
3. **SW-1 includes the list of projects.** The records assign it there, and it adds roughly an hour. *Without it, two tabs can still lose a project from the list.*

**One thing only you can do, before H3 is accepted:** sign in at the pilot (hosted AI is off), view the page source, and look for `cloudflareinsights`.

**What dispatching a prompt authorizes:** implementation on its branch, one draft pull request and one CI run. Nothing else.

## 7. How gstack, pstack and tstack were applied

From the revisions and files the repository's reviews recorded. The packs were not fetched again, because this session may read only this repository, and nothing of theirs was run.

| | Where it shows |
|---|---|
| pstack `blast-radius`, `principle-prove-it-works` | Findings 1 and 2 were run before they became requirements |
| pstack `principle-separate-before-serializing-shared-state` | One owner for each shared file; one record for each assignment |
| pstack `principle-subtract-before-you-add` | SW-1 extends the check that exists; H4 uses the pause that exists; neither adds a storage format |
| pstack `tdd`; gstack `review/gate-integrity` | Each prompt names what fails first, its controls, and which tests may change and why |
| tstack `full-stop` | Each prompt, and this plan, ends at your decision |
