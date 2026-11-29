# P2a: renderer upgrade to @a2ui 0.16.1

**Status:** implemented on `claude/renderer-p2a`, awaiting the product owner's merge decision (decisions 117, 118).

**Scope:**
- Composer renders with upstream `@a2ui/web_core` and `@a2ui/react` 0.16.1, where it used 0.10.1 (`react`) and 0.10.3 (`web_core`).
- It still consumes and emits A2UI 0.9.1 only. No 1.0 message is produced; that work is P1a and P1b.
- No emitter, definition, golden, corpus or catalog export changed.

## Versions

| Package | Before | After | License |
|---|---|---|---|
| `@a2ui/web_core` | 0.10.3 | **0.16.1** (exact pin) | Apache-2.0 |
| `@a2ui/react` | 0.10.1 | **0.16.1** (exact pin) | Apache-2.0 |
| `react`, `react-dom` | 19.2.7 | 19.2.7 (within `@a2ui/react`'s peer range `^17 \|\| ^18 \|\| ^19`) | MIT |

**Transitive changes in `pnpm-lock.yaml`:**
- **Added:** `lit` 3.3.3, `lit-element` 4.2.2, `lit-html` 3.3.3, `@lit/reactive-element` 2.1.2, `@lit/context` 1.1.6, `@lit-labs/ssr-dom-shim` 1.6.0 (BSD-3-Clause); `validate-color` 2.2.4 (MIT); `@a2ui/markdown-it` 0.2.4 (Apache-2.0).
- **Updated:** `dompurify` 3.4.11 → 3.5.0 (MPL-2.0 or Apache-2.0).
- **Removed:** `date-fns`, `@types/trusted-types`.

No install script was added. The packages whose builds pnpm ignores (`esbuild`, `sharp`, `@parcel/watcher`) were ignored before this change too.

Every `@a2ui/*` import in the repository is in `packages/a2ui-ingest` (the isolation rule also allows `astryx-renderers`, which has none), in three files: `A2uiCanvas.tsx`, `buildCatalog.tsx` and `buildComponentApi.ts`. That made the blast radius one package.

## What changed upstream between 0.10 and 0.16, and what it means here

| Upstream change | Version | Effect on Composer |
|---|---|---|
| `basicCatalog` removed from `@a2ui/react/v0_9`. The basic catalog became W3C custom elements in `@a2ui/web_core/v0_9/basic_catalog` | 0.13 | `buildCatalog` used it to delegate `reuseBasic` names. Every registry (Astryx, shadcn/ui, wireframe) has an empty `reuseBasic`, so nothing was drawn by it. The delegation is removed, and a non-empty set is now refused (below) |
| Each component renders inside an `<a2ui-react-<name>>` host element with `display: contents` | 0.13 | Layout unchanged (identical pixels, below). The DOM is about 4–12% larger |
| Host elements take `role="group"` and `aria-label` from a component's `accessibility` value, unless the component passes an `accessibilityRef` | 0.16 | No emitted message carries an `accessibility` value (0 occurrences), so no host gets a role or a name. Accessibility trees are unchanged (below) |
| `context` deprecated in component implementations; still passed | 0.16 | Composer's adapters read `props` and `buildChild`; nothing to change |
| A fresh custom element per component implementation, named `a2ui-react-<name>`, then `-2`, `-3`, ... for each further implementation of the same name. Custom elements can never be undefined | 0.13 | **A real regression, found and fixed here.** The canvas built its catalog per mount, and it remounts on every surface replacement and every return to a view. Each mount therefore defined a new set of elements for the page's lifetime. Measured on the uncached build: 7 → 17 → 34 → 51 → 68 → 85 elements over five rounds of replacements, 78 of them suffixed. The appearance-isolation test caught it through the tag names (computed styles were identical). The default app's surface editor had the same growth in production (17 → 34 → 51 over three rounds of opening surfaces), because it derives a new catalog per draft. Fixed by `catalogFor` and a content-keyed `registryFor` (below). Afterwards: 8, 8, 8 in the surface editor for Astryx and for shadcn/ui, and 7, 7, 7 across three Build refinements and Preview visits |
| `MessageProcessor.dispose` disposes its surfaces | 0.16 | `A2uiCanvas` creates a processor per surface and drops it on replacement; the immutable surface lifecycle is unchanged (the replacement and focus suites pass) |
| Debug placeholders removed; `allowedParents` and `allowedChildren` enforced | 0.15 | Composer's catalogs declare neither, and its "unimplemented" placeholder is its own |
| `SUPPORTED_PROTOCOL_VERSIONS` = `0.8, 0.9, 0.9.1, 1.0` | 0.16 | A capability for P1, not used here: Composer still sends 0.9.1 |

## The implementation

- `packages/a2ui-ingest/package.json`: the two pins.
- `packages/a2ui-ingest/src/buildCatalog.tsx`:
  - imports only `createComponentImplementation` from `@a2ui/react/v0_9`;
  - drops the basic-catalog branch;
  - refuses a non-empty `reuseBasic` with a stated reason, rather than rendering nothing. Every name must have a custom render. The `Registry` shape is kept, so no registry changed.
- `packages/a2ui-ingest/src/buildCatalog.tsx` also adds `catalogFor(catalog, registry)`: one build per registry and catalog content for the page. `A2uiCanvas` uses it in place of a per-mount build. Content, not object identity, is the key, because the default app's surface editor derives a new but equal catalog on every draft. This is safe because:
  - a `Catalog` is an immutable definition, whose only mutable fields are memoized schemas;
  - the registries' renders are module-level functions with no per-mount state.

  Surfaces, processors and their lifecycle are untouched: every surface still gets its own `MessageProcessor`, disposed on replacement.
- `apps/composer/app/registries.ts`: `registryFor` caches by catalog content too, where it cached by object. `apps/composer/app/views/scenario-view.tsx` gets its wireframe registry through `registryFor` instead of building one per draft. The registry returned is the same: `registryFor("wireframe", …)` is `wireframeRegistryFor(…)`, now cached.
- `packages/a2ui-ingest/src/build-catalog.test.ts` (new):
  - every catalog name enters the Catalog, as its custom visual or as the placeholder;
  - `reuseBasic` is refused;
  - `catalogFor` returns the same build for the same registry and an equal catalog, and a new one for new content or a new registry.
- `e2e/composer-renderer-fidelity.spec.ts` (new, in the experimental suite) renders every governed Library example and every Astryx and shadcn/ui reference surface through the real canvas. It holds on any renderer version:
  - a surface renders, or is refused as declared;
  - no placeholder, renderer error or console error appears;
  - there is an accessibility tree.

  With `FIDELITY_DIR` set, it records a screenshot, an ARIA snapshot and the DOM size per case.

  It also records every `a2ui-react-*` element defined:
  - **Library:** surfaces are replaced and the canvas is left and re-entered four times. The defined set must not change after the first round and must carry no suffix.
  - **Default app:** after every Astryx and shadcn/ui reference surface is opened in the surface editor, no name may carry a suffix.

Nothing else changed. `A2uiCanvas.tsx` changed only in which function builds the catalog. These are untouched: `buildComponentApi.ts`, every adapter, the governed pipeline, the emitter, the definitions, the goldens and the catalog exports.

## Evidence

### 1. Rendering, before and after, same data and viewport

**Method:**
- `e2e/composer-renderer-fidelity.spec.ts` ran at 1280 × 900 with the API answering 503.
- It was recorded on 0.10 twice, to prove the harness is deterministic (identical), then on 0.16.1.
- 26 cases:
  - 10 Library examples;
  - 6 Astryx reference surfaces;
  - 10 shadcn/ui reference surfaces.

| | Result |
|---|---|
| Screenshots | **26 of 26 byte-identical** (0.000% of pixels differ) |
| Accessibility snapshots | **26 of 26 identical** |
| Declared refusals | Unchanged: `hotel-results/one` and `estimate-review/one` refused by their rule. The same three shadcn/ui reference surfaces are refused by the emitter before and after (`ex.workspace-members-directory`, `ex.docs-article-trail`, `ex.usage-help-affordances`) |
| DOM size | Grew in every case, for example `hotel-results/three` 10 590 → 11 708 characters. A frame of it holds 15 `a2ui-react-*` hosts, each `display: contents`, none with a role or name |

The growing DOM shows that the after-recording really is 0.16. The identical pixels and trees show that the upgrade changed nothing anyone sees or hears.

Representative screenshots (0.16.1; the 0.10 files are byte-identical):

| Case | File |
|---|---|
| Hotel search, ready | `shots/library-hotel-search-ready.png` |
| Hotel results, three repeated cards | `shots/library-hotel-results-three.png` |
| Hotel results, confirmation | `shots/library-hotel-results-confirm.png` |
| Estimate review, repeated estimates | `shots/library-estimate-review-estimates.png` |
| Project setup, invalid input | `shots/library-project-setup-invalid.png` |
| Conversion review, confirmation | `shots/library-conversion-review-confirm.png` |
| Astryx, sign-up | `shots/astryx-ex.signup-basic.png` |
| shadcn/ui, expense report form | `shots/shadcn-ex.expense-report-form.png` |

To reproduce:

```bash
FIDELITY_DIR=/tmp/fidelity pnpm exec playwright test --config playwright.composer-experimental.config.ts e2e/composer-renderer-fidelity.spec.ts
```

Record once per renderer version, then compare the PNGs and `.aria.yml` files pairwise.

### 2. Interaction and behaviour

The existing suites cover what the owner listed, and they ran unchanged on 0.16.1.

| Behaviour | Where it is exercised | Result |
|---|---|---|
| The 7 P0 cases, typed bindings, repeated-item identity, private redaction | `apps/composer` `protocol-cases.test.ts`; the independent host (§3) | Pass |
| Typed input, private masking and clearing, confirmation dialogs, focus after replacement (including the fixed race), hotel and Convert Estimate journeys, governance refusals, stale and duplicate actions, pending, unknown and reconciled outcomes, withdrawal | `composer-playground.spec.ts`, `composer-tasks.spec.ts`, `composer-authority.spec.ts` | Pass (experimental suite) |
| Default-app samples | the smoke suite | 49 / 49 |
| Astryx and shadcn/ui, axe WCAG 2.2 AA in rendered surfaces | `composer-blocks-a11y.spec.ts`, the fidelity spec | Pass (experimental suite) |
| The six appearances, canvas isolation | `composer-appearance.spec.ts` | Pass, after the `catalogFor` fix. Before it, canvas isolation failed on tag names alone |
| Responsive and keyboard | the 390 px and keyboard cases in the Playground, Library and authoring suites | Pass (experimental suite) |
| Interaction screenshots | the Playground and task walkthroughs (`PLAYGROUND_SHOTS=1`), recorded the same day on 0.10 (a clean worktree of `main`) and on 0.16.1 | **43 of 43 identical** (0.000% of pixels). 22 of them differ from the images committed earlier, by up to 7%, in the same way on 0.10 and 0.16.1: content that changed after they were recorded, not the renderer. The committed images were left as they are |

### 3. An independent upstream rendering host

`independent-host/run.sh` renders the seven committed P0 cases with upstream's own `MessageProcessor` and `A2uiSurface` (0.16.1), outside Composer's application shell. It has none of these:
- the canvas;
- the governed host;
- the trace;
- the Playground.

A real browser then performs every action in the cases: it types each carried value and presses the rendered button. The dispatched payload is compared with the one Composer records for the same case.

| Case | Rendered | Upstream hosts | Actions matching Composer's payload |
|---|---|---|---|
| `hotel-search-private` | yes | 9 | 1 / 1 |
| `hotel-results-repeated` | yes | 15 | 4 / 4 (each card's own item id) |
| `hotel-results-confirm` | yes | 5 | 2 / 2 (the confirm button inside the dialog) |
| `estimate-review-repeated` | yes | 17 | 4 / 4 |
| `estimate-review-blocked` | yes | 6 | 1 / 1 |
| `project-setup-inputs` | yes | 9 | 2 / 2 (typed values) |
| `conversion-review-confirm` | yes | 7 | 3 / 3 |
| **Total** | **7 / 7** | | **17 / 17; no page or console errors** |

What this does and does not prove:
- **Independent of Composer:**
  - message processing;
  - data binding;
  - repeated-item scoping;
  - the action payload. The name, surface, source component and context all come from upstream code.
- **Still Composer's:** the visuals, which come from Composer's Astryx adapter registry.
  - No independent upstream renderer can draw Astryx or shadcn/ui components.
  - Upstream's own basic catalog would draw only its basic components, so it would show that upstream can render basic components, not that it can render Composer's surfaces.
- **The private value:** the synthetic value `SYNTH-PRIVATE-0000` reaches the dispatched payload in clear, as A2UI specifies. Only Composer's record redacts it (`[sensitive]`). Composer's redaction is therefore local to its trace, and it is not a property of the transport. Decision 119 records that requirement.

To reproduce:

```bash
bash docs/repositioning/p2a/independent-host/run.sh /tmp/p2a-host
```

A screenshot is in `shots/independent-host.png`.

### 4. The P0 conformance baseline, re-run

`bash docs/repositioning/protocol-check/p0/run.sh WORK` at the same upstream pin. The checks validate what Composer emits, which P2a does not change. They are headless, so they say nothing about visual fidelity; §1 and §3 cover that.

### 5. Results

All on this branch's final code, with every app rebuilt from it.

| Check | Result |
|---|---|
| Unit tests | 1 812 pass across 12 packages, including `a2ui-ingest` (10), `composer-core` (622) and `apps/composer` (762) |
| Typecheck, contracts sync and drift | Clean |
| Default build, artifact check | Builds; 29 files clean of all 56 experimental markers |
| Smoke (`composer-smoke`) | 49 / 49 |
| Agent mode (`composer-agent`) | 49 / 49 |
| Root suite (`apps/web`) | 106 passed; 4 skipped, which are manual by design (`BENCH`, `RECORD_*`) |
| Experimental suite | 227 / 227, including the fidelity spec |
| Fidelity, 0.10 → 0.16.1 | 26 / 26 screenshots byte-identical; 26 / 26 accessibility trees identical |
| Interaction screenshots, 0.10 → 0.16.1 | 43 / 43 identical |
| Independent upstream host | 7 / 7 rendered; 17 / 17 actions match; no errors |
| P0 baseline | **baseline unchanged**: every check's controls trustworthy; conformance as committed (catalog-schema fail 2 and n/a 2; spec-runner pass 33 and error 33; python-a2ui-core pass 28, fail 17 and n/a 7; web-core pass 35; dart-a2ui-lint pass 4; mcp-transport pass 48) |

**One intermittent agent-mode failure.** The test "decisions are operable by keyboard, and focus is never dropped to the body" failed once while other suites shared the machine. It has a timing gap: it reads focus once, while the view moves focus after the decision's promise resolves. The view contains no renderer code. It then passed:
- 49 / 49 in the full agent suite;
- 10 / 10 on a quiet machine, and 20 / 20 under CPU load, on each of 0.10 and 0.16.1.

Polling in the test would remove the gap. That is a test change outside this PR.

## Limitations

- **Accessibility values.** If Composer ever emits `accessibility` values, 0.16 hosts will take `role="group"` and an `aria-label`. An adapter that names itself would then be named twice. Any adapter that names its own element should pass `accessibilityRef`. Nothing emits such values today. This belongs in P1a's catalog work.
- **`reuseBasic` is gone.** A registry can no longer reuse upstream's basic components. All three registries were already fully custom.
- **Visual independence.** As §3 says, an independent host can only prove the protocol behaviour, not the visuals.
- **The pin.** 0.16.1 is the version used here, not a freshly verified release-gate pin. Decision 117's release gate re-verifies the upstream pin after P2b.

## Recommended P1a scope

Emit A2UI 1.0 catalogs alongside 0.9.1, without changing 0.9.1 output.
- **Catalog derivation:** dspack-emit's 1.0 catalog, already produced for P0, becomes a governed export beside 0.9.1. It is versioned by path, and the 0.9.1 bytes are unchanged.
- **Accessibility:** decide, per component, whether the catalog declares `accessibility`, and pass `accessibilityRef` in each adapter that names its own element.
- **Acceptance:**
  - the P0 1.0 catalog rows pass all five checks;
  - the 0.9.1 rows and goldens are byte-identical;
  - the fidelity harness shows no difference.
- **Not in P1a:** 1.0 messages (P1b), dual-version actions and AG-UI (P2b).
