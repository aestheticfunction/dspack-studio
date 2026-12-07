# V4: acceptance, K1, integration and production verification

**Accepted with conditions.** The product owner accepted the independent V4 checkpoint review with conditions. They
directed K1 to be resolved before pull request #169 merges, and K2 to K5 to be closed in a separately identifiable
V4.1 increment before V5. The review is preserved unedited, with its 32 screenshots and its provenance, in
[../v4-review/](../v4-review/), in its own commit (`f99ca48`).

## 1. The owner's decisions

| Decision | |
|---|---|
| V4's design direction | **Accepted.** The landing experience only partly addresses the original concerns, as the review found |
| K1 | Resolved **before #169 merges**: the Select's insert wording says its uncollected value is not sent, the Long text field's and comparable controls' wording is verified, and the implementation is reconciled with `C5.md`. Targeted verification and green exact-head CI come before the merge |
| Integration | #169 merges after K1, at a verified head with green exact-head CI. Then main CI, the existing automatic production deployment, default-artifact isolation, hosted AI remaining off and the authority's absence are verified |
| K2 to K5 | Closed in **V4.1**, a separately identifiable increment before V5. Projects says what Composer is and why, and shows what can be made; Build leads with what works when no model is connected; Build and Compositions are connected; new results come into view, with focus and announcements kept. The owner asked for "an inviting and inspiring introduction to Composer, not merely a collection of technically accurate instructions" |
| C5a and C5b | **Authorized together**, as a separate catalog increment and pull request, in the review's sequence: correct the contract (input collection versus canvas-local interaction), establish the presentation mode through the existing Select renderer, then draw catalog groups A1 and A2 natively with it. Experimental-only activation and default-artifact isolation are preferred. A shared renderer or stylesheet change is brought back with its production impact before it is made |
| C5c | Collecting boolean, choice and long-text values stays a separate architectural decision. **Not authorized** |
| V5 | **Authorized after the preceding increments are accepted and integrated.** It fundamentally rethinks Build and Flows; the complete flow creation, editing and preview experience is an explicit visual acceptance criterion. Its design exploration may be prepared earlier; its implementation may not begin earlier |
| V6 | Remains responsible for application-wide cohesion: Design system, the Sample, Playground, Agents and the connected Publish experience. Not begun |
| Roadmap | The six programmes (component coverage, input semantics, repository import, DSPack import and export, live agent consumption and publication, external human evaluation) are given concrete sequencing and dependencies, not left as a wishlist |
| Human evaluation | Still deferred to the live pilot |

Not authorized, and not done: paid inference, other models' review, participants, public activation of the
experimental workspace, authority deployment, automatic merging of later feature pull requests.

## 2. What the review established

**Verdict: accept with conditions. No merge blockers** ([REVIEW.md](../v4-review/REVIEW.md), section 8.1). The change is
confined to the experimental build, the default build is unchanged, CI is green, and 48 axe scans found no violation.

### 2.1 The five conditions

| # | Condition | Disposition |
|---|---|---|
| K1 | `C5.md` matches the build: the Select's and the Long text field's insert entries say their value is not sent | **Closed before the merge** (section 3) |
| K2 | Projects says what Composer is and why, and shows something made | V4.1 |
| K3 | With no model connected, Build's first screen leads with what works | V4.1 |
| K4 | A bridge from Build to Compositions | V4.1 (the true "make this a composition" action is V5's) |
| K5 | Results arrive in view; pressing Build never leaves focus on the body | V4.1 |

### 2.2 Bounded refinements

Recorded here, not conditions ([REVIEW.md](../v4-review/REVIEW.md), section 8.3). Where an increment takes one, its
record says so.

| Refinement | Proposed placement |
|---|---|
| Reduce Explore to the Sample and at most one example; drop the read-only example's uppercase banner and duplicate notice | V4.1, with K2 |
| A project card's truthful thumbnail of its most recent screen or composition | V4.1, with K2, if the gallery's drawing can be reused without new storage; otherwise V5 |
| Constructive first starter; plain subtitles instead of the intent taxonomy | V4.1, with K3 |
| "Walk this journey" after a journey's steps are accepted; journey results in journey order | V5 (Flow as a mode of the stage) |
| Build's phone targets at 44 px | V4.1, with K3 and K5 |
| "Asks for a private value" drawn as a caution, not in the approved green | V4.1 |
| Dismiss the "Opened …" notice after first view, aligned to the page grid | V4.1 |
| Build's and Design system's toolbars as named navigation landmarks | V4.1 |
| From a block: hidden in a project with no blocks, or say how blocks come to exist | V4.1, with K4 |
| `C5.md` rule 6 and `V4.md` say the same about unchecked drafts | **Done with K1** (section 3) |

### 2.3 The catalog decision

Its section 7: authorize C5a and C5b together, with two corrections to the contract first (a third category,
"locally meaningful interaction", and where the presentation mode comes from outside Compositions), and nineteen
safeguards. The owner authorized them in that sequence. The C5 pull request carries the corrected contract and its
own record.

## 3. K1

**What was wrong.** `C5.md` said three times that V4 had changed the Select's insert entry to "… Which one is chosen is
not sent." The build had not: at the reviewed head the entry read "One value from a list of options." (review,
[screen 31](../v4-review/screens/31-insert-panel-select-entry-1440.jpg)).

**What changed** (`apps/composer/experimental/workspace/template-editing.ts`, the insert lists):

| Entry | Before | After |
|---|---|---|
| shadcn/ui Select | One value from a list of options. | One value from a list of options. **Which one is chosen is not sent.** |
| shadcn/ui Long text field | A field for a few lines of text, labelled. | A field for a few lines of text, labelled. **Its text is not sent.** |
| Astryx selectable card | One option in a list a person chooses from. | One option in a list. **Which one is selected comes from the data, and is not sent.** |

**The comparable controls, checked.**

- **Checkbox and Switch** already said "Whether it is ticked is not sent." and "Whether it is on is not sent.";
  unchanged.
- **Astryx's selectable card** was found while checking. Its renderer draws `isSelected` as delivered state, its
  `onChange` does nothing, and no action carries its selection
  (`packages/astryx-renderers/src/components/SelectableCardRender.tsx`). "A person chooses from" implied otherwise.
- **The two text fields** (Astryx and shadcn/ui) are collected when bound to a declared input, and inserting Astryx's
  declares one. An unbound text field is operable and not collected; the review asks for that to be decided with
  C5c, and it is left as it is.
- **Everything else** in both insert lists either holds no value (text, badge, card, description, separator, alert,
  footer) or is a button or dialog whose entry already says it sends an action, previewed only.

**`C5.md`, reconciled.** Section 3's table now gives each entry's wording as built. Section 4 lists the three
entries and records the correction: the document had claimed a change V4 had not made. Rule 6 now says what the
gallery does and what `V4.md` says: an approved version whose checks no longer pass gets no picture; a draft is drawn
as its canvas previews it, checked or not. The Select still does not conform to rule 2, as before; that is C5b.

**Tests.**

- A unit test of both insert lists (`template-editing.test.ts`, "insert entries say what is not sent") failed first
  on the reviewed head's wording for all three entries, and passes now. A second test checks that no entry says a
  value is saved, submitted, kept, stored or takes effect.
- The browser test of the insert list ("V2.8: the Checkbox and Switch insert hints") now also checks the Select and
  the Long text field where a designer reads them.
- Output: [evidence/k1-failing-first.txt](evidence/k1-failing-first.txt).

**Targeted verification on the K1 head.**

| Check | Result |
|---|---|
| Composer unit tests | 69 files, 1071 passed (the two new among them) |
| Typecheck | Passes in all 17 workspace packages |
| Browser: `composer-v2-stage`, `composer-v4`, `composer-v40` on the experimental build | 35 passed |
| Default build | `check-default-artifact`: 30 files clean of 89 markers. Against V3's default: the same webpack-runtime name, build id and render-key differences recorded in `V4.md`, section 9, and nothing else |
| Exact-head CI | Section 4 |

## 4. Integration

| | |
|---|---|
| Merged head | `f6f676f` (the K1 record on top of K1, the review's preservation and V4), pinned with "only merge this head" |
| Exact-head CI on `f6f676f` | `test`, `protocol-p0` and Workers Builds succeeded; `production-hosted-ai-off` is skipped on pull requests by design. The `test` job's browser suites: the experimental build, the default build, the Composer smoke, agent mode and the local demonstration, none flaky |
| Merge | `f7abcea`, 2026-12-07 13:23 UTC, a merge commit |
| Also on `main` | #168 (merged 10:25 UTC), which changes five authority test files only (`apps/authority/test/`). The merge's diff against `f6f676f` is those five files |
| Automated review | Copilot's review of `f6f676f`, submitted after the merge, found "No actionable issues" |

## 5. Verification on `main` and in production

**Main CI on the merge commit** (run [47829990472](https://github.com/aestheticfunction/dspack-studio/actions/runs/47829990472)):

| Job | Result |
|---|---|
| `test` | Succeeded on the second attempt. The first failed one test of the experimental suite, `composer-v40` C2 at 1024 px ("Expected: 1, Received: 3"; 498 passed, 1 failed, 3 skipped). Every step before it passed; the three after it (the local-only export, the isolation check and the local demonstration) did not run. The fault is a timing race in the test, not in what it checks: it measured the draft's status before the page had applied the one-panel rule after a resize. Delaying the page's resize notice reproduces it ([evidence/v40-c2-resize-race.txt](evidence/v40-c2-resize-race.txt)). The rerun, on the same commit, passed every step: the experimental suite 499 passed and 3 skipped, and the isolation check and the local demonstration ran and passed. The test is corrected in V4.1's pull request, in its own first commit (`2242739`) |
| `protocol-p0` | Succeeded: the historical A2UI protocol baselines are unchanged |
| `production-hosted-ai-off` | Succeeded |
| Workers Builds (`dspack-studio-composer`) | Succeeded |

**Production.** This is the normal automatic deployment of the default Composer, the only deployment this
authorization covers. Every check was read-only.

| Check | Result |
|---|---|
| Deployment | One new deployment, `50be0708-d415-4876-a3af-d772ff07a13b` (2026-12-07 13:25 UTC), serving version `d73b7fa4-9336-4dcb-bd31-81cf458bd1cb` (number 503) at 100%. The previous, `1f4cf9df-a52b-4088-b832-5d0b5d860102` (10:26 UTC), was #168's |
| `HOSTED_AI` | `"off"` (plain text) on the active version. Version 502, `68f32c2e-9fe2-45f2-bab7-f3f4b86eed21`, is the preview upload the existing branch build made for `f6f676f`; it is not deployed, and `HOSTED_AI` is `"off"` there too |
| Hosted generation | Unavailable. `/api/models` answers `{"models":["scripted"]}`; `production-hosted-ai-off` succeeded on the merge commit; the smoke's hosted-generation checks passed |
| What production serves | The page, 10 scripts (4 of them loaded on demand, found in the webpack runtime), 3 stylesheets and 6 fonts, compared with a default build of the merged tree. 17 are byte-identical. The page chunk loads the same module (46145) under the id 39060 rather than 1833, and `main-app` differs only in one build-dependent module id (48682 rather than 41582); the page names those two files and otherwise differs only in the build id and the render key. This is the build-dependent difference recorded since D1.1b. V4's changes to the shell sit behind the experimental flag and fold away |
| Default artifact | A default build of the merged tree against V3's default: 30 files each, 26 byte-identical, every script and stylesheet among them; the webpack runtime has identical content under another name; the three page files differ only in that name, the build id and the render key. `check-default-artifact`: "30 files clean of 89 markers" |
| Markers in what production serves | The default-artifact check, run over those 20 files: "20 files clean of 89 markers", the four runner markers among them |
| A2UI 0.9.1 | Still the default. Production serves the default build of the merged tree, which renders A2UI 0.9.1 alone, and the smoke's default-build checks passed |
| Historical protocol baselines | Unchanged. No baseline, fixture or protocol file is in the merge's scope, and `protocol-p0` succeeded on the merge commit |
| Isolation | The default and deployable experimental artifacts carry no runner marker. The local-only artifact carries all four and nothing deployed serves it (CI's isolation step on the merge commit; the scan above) |
| Production smoke | 31 passed, 1 failed: the clean-load test. Loading production in a browser here fails exactly two requests: the Cloudflare Web Analytics beacon (`static.cloudflareinsights.com`), which this session's egress proxy refuses, and the default build's probe of a local agent at `localhost:8787`, which the test expects. The beacon is the accepted environmental exception ([../d11b/ACCEPTANCE.md](../d11b/ACCEPTANCE.md), section 3). Nothing was widened to hide it |
| No authority | No authority Worker (the account's scripts are `af-site`, `dspack-studio`, `dspack-studio-composer` and `regular-superhero`). No D1 database. No authority Durable Object namespace (the one namespace is `af-site`'s). No Workers route on any zone, and no custom domain for one: `composer.aesthetic-function.com` is the Composer Worker's, as before. The active version's bindings are `AI`, `ASSETS`, `BETA_OPERATOR_LOG`, `HOSTED_AI` and `PROPOSE_RATE_LIMIT` |

Nothing was changed in Cloudflare. The experimental build was not activated.

V4.1 began after this gate, on its own branch: [../v4.1/V4.1.md](../v4.1/V4.1.md).
