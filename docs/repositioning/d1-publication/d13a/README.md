# D1.3a: one workspace, project-scoped compositions

**Status: reviewed, accepted with conditions; the six conditions are remediated, for review. Not authorized for
merge.** Authorized by the owner's decision "Final D1.2 acceptance and D1.3a creative workspace", conditionally on
D1.2's post-merge verification, which passed ([../d12/ACCEPTANCE.md](../d12/ACCEPTANCE.md)). The independent review
([../d13a-review/](../d13a-review/)) accepted D1.3a with six conditions; the owner's decision "Product-owner decision —
D1.3a remediation and visual-experience reassessment" authorized their remediation and a visual reassessment
(planning and prototyping only). **Remediation: [REMEDIATION.md](REMEDIATION.md). Visual reassessment:
[../d13a-visual/](../d13a-visual/).**

> "The next objective is creative capability, not additional governance administration."

One thin increment, device-local, in the experimental build only. **"Can I make my own screen in my own design
system, and keep it?"** Yes, in a shadcn/ui or Astryx project:

- **Compositions** is one of the project's destinations, beside Build, in the one header it already had.
- **New composition** starts a draft from the project's own design system: a name and a purpose from that contract's
  own intents.
- The insert list is that design system's own. Each component says whether shadcn/ui draws it or a wireframe does.
- **From a block** turns the project's own accepted Build surfaces into editable drafts, with their provenance.
- Everything is kept in this browser under the project's stable id. It survives renames and reloads, and nothing
  crosses to another project or to the Sample.

The synthetic Astryx sample is **Sample**, unchanged, and is still the only context with Playground, Agents and the
connected demonstration.

| Document | What it holds |
|---|---|
| [DESIGN.md](DESIGN.md) | The design and domain model, the navigation comparison and AC47 to AC60, written before implementation |
| [DESIGN-REVIEW.md](DESIGN-REVIEW.md) | The design review (report only): what it found and D1.3a fixed, and the open findings |
| [CATALOG.md](CATALOG.md) | Plan only: shadcn/ui's 14 wireframe-only names (native drawing and input collection kept apart, corrected after review), and Astryx in two tranches |
| [PORTABILITY.md](PORTABILITY.md) | Plan only: compositions in the project export, with no approval ever transferred (eight points decided after review) |
| [REMEDIATION.md](REMEDIATION.md) | The six review conditions: what changed, tests, failing-first record, limitations |
| [screens/](screens/) | Seventeen screens from the experimental build, at the reviewed head |
| [remediation-screens/](remediation-screens/) | Eight screens of the corrected behaviour |

## 1. Acceptance criteria

The criteria are in [DESIGN.md, section 12](DESIGN.md#12-acceptance-criteria).

- **Browser tests:** `e2e/composer-d13a.spec.ts`, experimental build, 12 tests at review, 18 with the six remediation tests; `e2e/composer-local-d13a.spec.ts`,
  local-only artifact.
- **Unit tests:** in `apps/composer/experimental/workspace/`: `context.test.ts`, `project-binding.test.ts`,
  `project-records.test.ts`, `new-composition.test.ts` and `build-blocks.test.ts`.

| # | Criterion | Verified by | Screens |
|---|---|---|---|
| AC47 | One workspace, one navigation | Browser: "AC47, AC51 to AC53, AC56" (Compositions beside Build, chip and Export stay, Sample, no Playground or Agents segments). `composer-library.spec.ts`, D0.1 (the Projects entry names the Astryx sample). D1.1a's AC24 at three widths (one scope label, one navigation) | 01, 17 |
| AC48 | Stable project identity | Browser: "AC48, AC49, AC55" (rename, reload, every draft, version and approval record byte-identical). Unit: `context.test.ts`, "names the sample and a project by identity" and "a project writes only under its own UUID" | 03 |
| AC49 | Isolation | Browser: "AC48, AC49, AC55" (two shadcn/ui projects and the Sample, on screen and in storage). Unit: `context.test.ts`, "the sample, two projects and a second project on the same design system never see one another" and "commitments are listed per context"; `project-binding.test.ts`, "a project's stored draft is loaded by that project only" | 10 |
| AC50 | Legacy preserved by rule | Browser: "AC50, AC58" (the Sample's records byte-identical through a project's whole life, delete included). Unit: `context.test.ts`, "legacy records are byte-identical after a project reads, writes, recovers a malformed record and lists commitments" and "an interrupted project write leaves the legacy records"; `project-records.test.ts`, "removes only that project's records" | 17 |
| AC51 | New composition | Browser: shadcn/ui and Astryx tests (draft v1, checks, honest incompleteness in the rule's words, reload). Unit: `new-composition.test.ts`, "has a unique id from its name…", "is kept in its own project…", "can be honestly incomplete…" and "a blank shadcn preference screen passes" | 02, 03, 06 |
| AC52 | Catalog truth | Unit: `new-composition.test.ts`, "holds only its own contract's components", "every shadcn/ui insertable… passes shadcn's checks", "draws each shadcn/ui control with the label the designer gave it", "offers a shadcn/ui component's choices by their values" and "says how each is drawn". Browser: native and wireframe standing; no Astryx component in shadcn/ui, and none of shadcn/ui's in Astryx | 04 |
| AC53 | A composition that works | Browser: a shadcn/ui preference form (Select chosen, labelled wireframe Switch, "Send a test email" shown and not run). An Astryx form (an email typed, "Subscribe" shown and not run). Both pass their checks and survive a reload | 05, 07, 13, 14 |
| AC54 | Build to composition | Unit: `build-blocks.test.ts`, five tests (offered only when exactly the block's expansion from the project's own reference; never edited, inert, forged or another reference's; promotion records source and digest, keeps the report, approves nothing, writes nothing elsewhere; a second promotion gets its own id). Browser: "AC54" (offered in its project, not in another) and "390 px: From a block" | 08, 09, 10 |
| AC55 | Exact version identity | Browser: "AC55: withdraw and restore" (two shadcn/ui projects each approve a composition with the same id and version. Withdrawing in one leaves the other approved; restoring runs the checks now and survives a reload; nothing reaches the Sample's records). "AC48, AC49, AC55" (the versions record names exactly the approved id) | — |
| AC56 | Device approval stays on the device | Browser: the approval confirmation says "this device"; "Where this approval goes: Nowhere…"; no Send for review or Publish; the list says the project's Export does not include compositions or their approvals | 01, 02 |
| AC57 | Synthetic authority isolation | Browser: "AC57" (after a project's Compositions is opened, a composition made and the page reloaded: no request leaves the page's origin, no API request but the model list, no connected scope and no runner, connected or authority record. The shell's existing probe for a local repository agent, made on every load in every build, is named and excluded). Local: `composer-local-d13a.spec.ts` (no `/runner/` request and no connected record in a project; the Sample still connects). The full local suite: D1.1b's and D1.2's journeys | 17 |
| AC58 | Lifecycle | Browser: "AC50, AC58" (switching carries nothing; Delete states the count and removes after the project; Duplicate copies none and says so; an Example says why it has none). Unit: `project-records.test.ts`, "counts each composition once…", "an unreadable record is counted as unknown, never as none" and "refuses an id that could leave its scope" | 11, 12 |
| AC59 | The default and local-only artifacts | Section 4 | — |
| AC60 | Responsive and accessible | Browser: AC60 at 1440, 1280, 1024 and 390 px (no overflow, focus into and back from New composition, axe-clean, 44 px on a phone, the canvas at least 60% at 1280); "390 px: From a block" (44 px, no overflow, axe-clean, the empty project's list button and its focus return) | 13 to 16 |

## 2. The demonstrations

Each is a browser test that drives the real experimental build, with screens from the same build
(`screens/`, captured at 1440 px unless named otherwise).

| Demonstration | Where |
|---|---|
| An original **shadcn/ui** composition: a preference form, saved, reloaded | AC47 and AC51 to AC53 test; screens 02 to 05, 13, 14 |
| An original **Astryx** composition: refused until it has a field and a button, then working, reloaded | AC51 and AC53 Astryx test; screens 06, 07 |
| **Switching** between two projects and the Sample, with nothing carried over | AC48, AC49 and AC55 test; screens 10, 17 |
| **Rename** without loss | AC48, AC49 and AC55 test |
| **Promoting the active project's block**, and nothing offered in another project | AC54 test; screens 08, 09, 10 |
| **Legacy preserved**: the Sample's records byte-identical | AC50 and AC58 test; unit tests |
| **Identity conflicts**: two compositions with one name (`-2`); two projects with one name (distinct UUIDs); a second promotion of one surface (its own id); an import (always a new project) | AC48, AC49 and AC55 test; `build-blocks.test.ts`; `context.test.ts` |
| **Native versus wireframe**, truthfully | AC52; screen 04 |
| **The synthetic authority demonstration preserved** | AC57, local; the full local suite; screen 17 |

**Screens:**

- 01 a project's empty Compositions;
- 02 New composition;
- 03 the new draft passes its checks;
- 04 the insert list with native and wireframe standing;
- 05 the shadcn/ui preference form after an interaction;
- 06 a blank Astryx draft refused by its rule;
- 07 the Astryx form working;
- 08 the From a block confirmation;
- 09 the promoted draft, as accepted in Build;
- 10 another project offers nothing;
- 11 Delete states the compositions;
- 12 an Example says why it has none;
- 13 and 14 the shadcn/ui form at 1280 and 1024 px;
- 15 and 16 a phone at 390 px, empty and New composition;
- 17 the Sample, unchanged.

## 3. Measurements

These are fresh loads of the shadcn/ui preference form. D1.1a requires at least 60% for the canvas at 1280 px with
one panel open.

| Width | Panels | Canvas |
|---|---|---|
| 1280 | Inspector open | **73.4%** |
| 1024 | Inspector open | **66.8%** |
| 390 | Empty project | header 219 px; scrollWidth 390, no horizontal overflow |

## 4. Verification

Run locally on the final code. The commits after the code (this README) change documentation only. CI's run on the
exact head is in the pull request.

| Check | Result |
|---|---|
| Workspace unit tests (`apps/composer/experimental/workspace`, vitest) | **419 passed** in 37 files |
| Repository tests (`pnpm test`, every package) | **Pass.** The Composer app 1015 in 64 files; `composer-core` 937; the authority 418 and 3 skipped (unchanged); the runner 35; every other package passes |
| Typecheck (`pnpm -r typecheck`, every package) | **Passes.** The authority's prepared gates artifact matches its lock |
| Experimental browser suite, both projects (A2UI 0.9.1 and 1.0) | **418 passed, 3 skipped.** The three skips are D1.1a's existing A2UI 1.0 conditions (`test.skip(a2uiVersion !== "0.9.1", …)`); D1.3a adds none |
| D1.3a's browser spec, run again after AC55's test was added | **12 passed** |
| Local-only artifact, rebuilt from the final code: the isolation check | **Passes:** "out-local carries all 4 runner markers; out-experimental carries none" |
| Local-only browser suite (D1.1b, D1.2 and D1.3a) | **56 passed:** D1.1b's 43, D1.2's 12 and D1.3a's isolation test |
| Default build: the artifact check | **30 files clean of 89 markers** |
| Default build: D1.3a in `out/` | **None of its strings.** Searched for `empty-open-list`, "Show the Compositions list", `new-composition`, `project-scope-note`, `project-approval-note`, "From a block", `nav-compositions`, "Kept in this browser for this project", `composer.experimental.workspace.project` and "Astryx sample": none found. The navigation compiles to `{id:"inventory",label:"Catalog"}`, with no divider and no Compositions entry. The one trace is the shared stylesheet's `.af-nav__link--group` rule, with a class conditional that is never true in this build |
| Default build: the smoke and product suites | **50 passed** |
| Default build: the agent-mode suite | **82 passed** |
| Scope | `git diff c8039f6 -- apps/authority apps/composer-runner packages pnpm-lock.yaml .github` is empty. No protocol baseline, contract, profile, renderer, emitter or registry file is in the diff |

## 5. Deviations from DESIGN.md

| Section | As designed | As built, and why |
|---|---|---|
| 7 | shadcn/ui insert list: "card with its header, title, description, content and footer; field with label; input; textarea; checkbox; switch; select; button; badge; separator; alert" | The list is whatever passes its checks when placed in a blank composition, as section 7 said it would be. The blank card already has its header, title and content. Insertable: Description, Text field, Long text field, Checkbox, Switch, Select, Button, Badge, Separator, Alert, and Footer with a button. **Long text field, Checkbox, Switch and Select are each a field with its label**: the emitter drops those controls' own text, and a field's label is the only way their label reaches the drawing (DESIGN-REVIEW D1) |
| 6 | "The experimental export says so beside its button" | Export's button says so in its title (a tooltip). Visible text says so in the Compositions list, and in "Where this approval goes" beside Approve |
| 3, 10 | — | On a phone, an empty project's canvas offers "Show the Compositions list" (DESIGN-REVIEW D5). Without it, New composition could not be reached at 390 px |
| — | — | A rule's refusal now says "it breaks a design rule" and offers Structure first, in the Sample too (DESIGN-REVIEW D4). It is wording only; no rule or result changed |

## 6. Limitations

Carried forward, and stated in the workspace where they matter:

- **Two tabs, one project:** the last whole-record write wins for drafts and approved versions (pre-existing in the
  Sample).
- **Deleting a project** removes its device-authority database. If another Composer tab holds that database open, the
  browser finishes the deletion when the tab closes.
- **Compositions bind to the packaged reference.** Vocabulary edits in Catalog or Governance do not reach them, and the
  list says so.
- **Duplicate** copies no compositions or approvals, and says so. An **Example** keeps none and offers Duplicate.
  **Imported and repository projects** have none: compositions need a packaged design system.
- **shadcn/ui on the canvas:**
  - canvas selection is unavailable, because the emitter folds a card's parts (Structure selection works);
  - a control's value is kept only until the next check or edit;
  - Long text field, Checkbox, Switch and Separator are drawn as labelled wireframes, legible on the light canvas
    since condition 6, and printing implementation words ("SWITCH", "defaultChecked") from the shared wireframe
    renderer;
  - text is editable in place since condition 5, except a select's placeholder, which the emitter does not draw;
  - only a text field's value can be bound and sent.

  See [CATALOG.md](CATALOG.md), groups A1, A2 and A2c, and [REMEDIATION.md](REMEDIATION.md).
- **Insert-list icons** are aliased to the nearest existing icon for some shadcn/ui components.
- **Playground and Agents** remain the Sample's. A project has no tasks to run.
- **No research with designers** was done. The demonstrations are scripted.

## 7. Boundaries kept

- **The experimental build only.** Every change to shared shell code is behind the literal
  `NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1"` flag.
- **No change** to the contracts, profiles, emitter, renderers, protocol baselines, the authority's pinned gates,
  confirmation registry or approved definitions, or the runner and its routes.
- **No server persistence, deployment, credential, Cloudflare change or live inference.** Build in the tests is the
  scripted model.
- **The local runner** stays synthetic and loopback-only, and only the Sample talks to it.

## 8. How to run

```bash
cd apps/composer && pnpm build:experimental
```

```bash
pnpm exec playwright test --config playwright.composer-experimental.config.ts composer-d13a --trace off
```

```bash
cd apps/composer && pnpm build:local
```

```bash
pnpm exec playwright test --config playwright.composer-local.config.ts composer-local-d13a --trace off
```

```bash
cd apps/composer && pnpm exec vitest run experimental/workspace
```
