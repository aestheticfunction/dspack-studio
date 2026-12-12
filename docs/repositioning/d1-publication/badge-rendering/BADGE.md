# A2-0: the shadcn/ui Badge's four variants, drawn

**Authorized** at A1's integration ([../v6/ACCEPTANCE.md](../v6/ACCEPTANCE.md), section 17; decision F2-B in
[../functional/ROADMAP.md](../functional/ROADMAP.md), sections 7.5 and 7.6), as its own production PR before F2 and
separate from it. Built on `main` at `7c57bcd`. It stops for the owner's acceptance.

## 1. The finding

The shadcn/ui contract declares Badge's `variant` as `default`, `secondary`, `outline` and `destructive`
(`packages/contracts/shadcn-v3.dspack.json`), and the catalog emits those four values. The shadcn/ui renderer's
`BadgeRender` knew only the neutral catalog's fourteen variants (`neutral`, `success`, `warning` and so on). A value it
did not recognise fell back to `neutral`, so **all four of shadcn/ui's treatments were drawn as one grey pill**. The
V6c Design system page measured this: it showed one treatment and the note that the renderer draws them alike.

**What the variants mean in shadcn/ui** (its Badge component, which the contract describes):

| Variant | shadcn/ui's treatment | Meaning |
|---|---|---|
| `default` | Primary fill, primary-foreground text, light shadow | The ordinary, emphasised label |
| `secondary` | Secondary fill, secondary-foreground text | A quieter label |
| `outline` | No fill, the border colour, foreground text | The quietest label |
| `destructive` | Destructive fill, white text, light shadow; in dark, the fill at 60% | An error or a problem needing attention |

## 2. How many Badges production draws

F2's plan said the default build draws "all eight" Badges of the four packaged examples alike. Building this showed it
draws **two**. The four examples author eight Badges, but:

| Example | Badges authored | Drawn in the default build | Why |
|---|---|---|---|
| `ex.order-detail-summary` | 1, `secondary` | **1**: "Delivered" | |
| `ex.import-run-status` | 1, `destructive` | **1**: "Needs attention" | |
| `ex.support-ticket-queue` | 3 | 0 | Emitted as table-cell text, not as Badge components |
| `ex.workspace-members-directory` | 3 | 0 | Not emitted under the current profile (its pagination is a profile casualty) |

The same holds in both A2UI versions (0.9.1 and 1.0). F2's plan and the roadmap are corrected
([../f2/F2-IMPLEMENTATION.md](../f2/F2-IMPLEMENTATION.md), section 3; [../functional/ROADMAP.md](../functional/ROADMAP.md),
section 7.6). Before this correction, "Delivered" and "Needs attention" were drawn identically, so a problem badge
looked like a quiet status badge.

## 3. The correction

`packages/shadcn-renderers/src/components/BadgeRender.tsx` gains four keys, shadcn/ui's own classes, ahead of the
neutral fourteen, which are unchanged:

```ts
default: "border-transparent bg-primary text-primary-foreground shadow",
secondary: "border-transparent bg-secondary text-secondary-foreground",
outline: "border-border bg-transparent text-foreground",
destructive: "border-transparent bg-destructive text-destructive-foreground shadow in-data-[mode=dark]:bg-destructive/60",
```

- **No key collides** with the neutral catalog's fourteen, so the Astryx-on-shadcn path (`apps/web`) and every neutral
  variant draw as before.
- **`outline` names its border colour.** The package's stylesheet has no Tailwind preflight, so a border with no colour
  would take the text colour, not the theme's border.
- **`destructive` in dark** is softened to 60%, as shadcn/ui itself does. Unmodified, white text on the theme's dark
  `--destructive` is 2.77:1, below AA; at 60% it is 6.23:1 over the page and 5.74:1 over a card.
- **An omitted variant** still draws as `neutral` (secondary-looking), not shadcn/ui's `default`. No shipped surface
  omits it, and the parity suite's default-fidelity test against the neutral catalog requires `neutral`. Recorded as a
  limitation (section 7).

## 4. Contrast, light and dark

Text against its own badge fill, with the theme's tokens as computed in the browser:

| Variant | Light | Dark |
|---|---|---|
| `default` | ≥ 13.98:1 | ≥ 13.98:1 |
| `secondary` | ≥ 14.26:1 | ≥ 14.26:1 |
| `outline` | ≥ 19:1 (text on the surface beneath) | ≥ 19:1 |
| `destructive` | 4.56:1 | 6.23:1 over the page, 5.74:1 over a card (the 60% fill) |

axe's `color-contrast` rule, run on the Badges only, passes in both appearances for the two shipped Badges and for all
four variants (`e2e/composer-badge-rendering.spec.ts`).

## 5. Tests, failing first

| Commit | What | Against the code before the fix | With the fix |
|---|---|---|---|
| `c36587e` | Unit tests in `packages/shadcn-renderers/src/shadcn-v3-surface.test.tsx`: the contract declares exactly the four; they draw four different badges with shadcn/ui's classes; outline has no fill and the border colour; destructive softens in dark; the neutral fourteen stay distinct and the omitted variant equals `neutral`; and, in both A2UI versions, the shipped "Needs attention" is destructive and "Delivered" secondary | **7 failed**, 16 passed | All pass (51 of 51 in the package) |
| `c36587e`, `8157e04` | Browser tests in `e2e/composer-badge-rendering.spec.ts` (default build, the product project), light and dark: the two shipped Badges painted in the theme's secondary and destructive (60% in dark); all four variants as four distinct looks, each the theme's own colour; axe contrast clean. `8157e04` waits for the canvas-mode colour transition to finish before measuring, and compares dark destructive with the 60% mix | **4 failed** (light: destructive painted as secondary; four variants, one look) | 4 passed |
| `c36587e` | `e2e/composer-v6c.spec.ts`: the Design system's shadcn/ui Badge page now shows **four** treatments, Default, Secondary, Outline and Destructive in contract order, with no "draws them alike" note, and the specimens stay inert (4 roots, nothing focusable, no live region, nothing not inert or not hidden). This assertion change was recorded in advance in F2's plan | Failed (1 treatment) | Passes |

The fix itself is `ac822af`. No existing assertion other than the V6c Badge page's was changed, and none was removed.

## 6. Evidence

Screens in [screens/](screens/), each as `before-` and `after-`, taken from the default build (Preview) and the
experimental build (Design system):

| Screen | Before | After |
|---|---|---|
| `preview-order-detail-summary-{light,dark}` | "Delivered", grey | "Delivered", secondary (unchanged look: `secondary` was already close to `neutral`) |
| `preview-import-run-status-{light,dark}` | "Needs attention", grey | "Needs attention", destructive red; softened in dark |
| `preview-four-variants-{light,dark}` | Four grey pills | Four treatments: primary, secondary, outline, destructive. The project is a copy of `ex.order-detail-summary` with its header Badge replaced by one of each variant, imported for the test and the screen only |
| `design-system-badge-{light,dark}-1440` | One treatment and the note that the renderer draws them alike | Four treatments. The specimens are always drawn on a light canvas, so the dark screen shows the same specimens in the dark shell |
| `design-system-astryx-badge-dark-1440` | (not taken; nothing in Astryx changed) | Astryx's Badge page, still fourteen treatments |

The capture script is [evidence/badge-shots.spec.ts](evidence/badge-shots.spec.ts) with its config. It was run from
`e2e/` (its imports are relative to that folder) and is kept here as a record; it is not part of any suite.

## 7. Boundaries and limitations

**Unchanged:** the catalog, the shadcn/ui contract and profile, the emitter, the protocol, the governance runtime
(`r1a-3`), the authority and its pins. Renderer code is not part of `toolchainSha256`, so no approval is re-checked and
approval standing is unchanged.

**Confirmation contracts.** The authority's reviewed confirmation contracts (`apps/authority/src/confirmation-contracts.ts`)
are Astryx Sample definitions, drawn by the Astryx renderer; none uses the shadcn/ui renderer and none contains a
Badge. No Badge appears in the authority's source, in `composer-core`'s source (only in test fixtures that use it as a
component name) or in the confirmation contracts' README, so this
correction cannot reach a governed confirmation surface, and no renderer review those contracts require is triggered.

**Astryx and the web app.** Astryx uses its own renderer package; its Design system Badge page still shows fourteen
treatments. `apps/web` uses the shadcn renderer with the neutral catalog, and its fourteen treatments are pinned
unchanged by the unit tests and its suite (109 passed, 4 skipped, as before).

**Limitations:**

- An omitted `variant` draws as `neutral`, not shadcn/ui's `default` (section 3).
- Only two Badges are drawn by the packaged examples; the other six wait on the profile and the table rendering, which
  are catalog work, not this correction.
- Checked in Chromium only.

**An input for F2, not changed here.** The shadcn/ui Button's `destructive` variant uses the same unmodified dark pair,
2.77:1. F2's destructive treatment should be checked in dark ([../f2/F2-IMPLEMENTATION.md](../f2/F2-IMPLEMENTATION.md),
section 3).

## 8. Checks run locally

| Check | Result |
|---|---|
| `shadcn-renderers` unit tests, both A2UI versions | 51 of 51 |
| `shadcn-form-renderers` | 37 of 37 |
| Composer unit tests | 1,320 of 1,320 |
| Types (`shadcn-renderers`) | Clean |
| Default build | Built; `check-default-artifact`: 30 files clean of 98 markers |
| Smoke and product suites (with the new spec) | 87 of 87 |
| Experimental: `composer-v6c` | 32 of 32 |
| Experimental: renderer fidelity, blocks accessibility, C5, V5 drawing, V6a, A1 | 65 of 65 |
| `apps/web` build and suite | 109 passed, 4 skipped |

The full regression is left to exact-head CI.

## 9. Accepted, merged and closed

The owner accepted A2-0 at `ee37c16` with no further independent review. aestheticfunction/dspack-studio#187 merged
by merge commit `07b6cdf`, pinned to the accepted head, and was verified on `main` and in production
([../v6/ACCEPTANCE.md](../v6/ACCEPTANCE.md), section 18; evidence in `evidence/a20-merge-*.txt`):

- **Main CI** (run 48918516011) passed every check: smoke and product 87, experimental 810 (3 skipped), local-only 59,
  shadcn-renderers' 51 unit tests.
- **Production** redeployed automatically and serves the Badge rules (`bg-destructive/60` among them); smoke 31 of 32,
  the one failure the accepted beacon exception; the canvas containment, dialog rendering and Badge rendering specs 21
  of 21 against production.
- **Unchanged:** the default artifact clean of all 98 markers, hosted AI off, the authority absent, only the local-only
  build carrying the runner.

**The omitted-variant limitation stays** (section 7), for future catalog and renderer work: a Badge with no `variant`
draws as `neutral`, not shadcn/ui's `default`. No shipped screen omits it. It is not changed now.

**A separate rendering accessibility observation, not part of A2-0.** Wireframe text is faint on the default build's
light canvases. It shows in this correction's own screens:
[screens/after-preview-import-run-status-light.png](screens/after-preview-import-run-status-light.png), the Progress
wireframe's "PROGRESS / Rows processed / 74".

- **The cause.** The wireframe renderer draws its text in `var(--fg, inherit)`
  (`packages/wireframe-renderers/src/registry.tsx`). In the default build, `--fg` is the page's own light text colour
  for its dark theme (`apps/composer/app/globals.css`), so the wireframe inherits it on Preview's white canvas.
- **Measured** on that screen: the text's pixels against white are about 1.2:1 to 1.3:1, far below 4.5:1.
- **Avatar's wireframe** uses the same rule and is presumably affected the same way; it was not measured separately.
- **The experimental canvases are not affected.** They reset `--fg` to `currentColor`.

It is recorded, not corrected. It does not reopen V6 and does not widen A2-0. Its correction is a renderer change with
its own authorization.
