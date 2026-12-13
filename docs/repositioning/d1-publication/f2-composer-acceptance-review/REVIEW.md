# F2 in Composer: consolidated independent acceptance review

**Verdict: ready for product-owner merge authorization.**

No blocking finding. One should-fix is a real regression that F2 introduces at phone widths, in one shipped example.
It does not need to hold the merge, and I recommend closing it before the experimental workspace is used on a phone.
Whether to require it first is the owner's call (section 15, S1).

This is a read-only review. The candidate was not modified, nothing was merged, deployed or activated, no hosted AI was
used, and no C5c or A3 work was started. No model was called: every draft came from the scripted adapter.

---

## 1. Identities and environment

| Item | Value | How verified |
|---|---|---|
| Candidate | `aestheticfunction/dspack-studio` PR #188, open, draft, head `d736c066b34a724f1308aee81e3654f8c800bb14` | `gh api` and `git ls-remote` of `refs/pull/188/head` at the start, mid-way and at the end; unchanged each time |
| Base | `07b6cdf1ac16de861835c18805f774ceae00b9a0` = `main` | `gh api` |
| Exact-head CI | Run 49018040007, success, first attempt. `protocol-p0` success; `test` success (every working step); `production-hosted-ai-off` skipped, as expected on a PR | `gh api`; job logs downloaded and read (`evidence/out/ci-jobs.json`, `ci-extract.txt`) |
| Emitter | `@aestheticfunction/dspack-emit@0.10.0`, as accepted in `../f2-emitter-rc-review/` | Registry tarball compared file by file with the installed copy: 0 differences |
| Generator | `@aestheticfunction/dspack-gen@0.7.1` | Registry tarball against the candidate accepted in `../f2-g1-generator-review/`: one file differs, `CHANGELOG.md` (the dated heading). Installed copy against the registry: 0 differences |
| Record | `f2/F2-IMPLEMENTATION.md` section 16; `functional/ROADMAP.md` 7.12; `f2/evidence/t3-resume/`, `f2/evidence/bb1/` | Read after my own runs |

Environment: Linux 6.18, Node v22.23.5, pnpm 10.25.0, Playwright 1.61.1 with the container's Chromium
(Chrome for Testing 158.0.8127.36) through `executablePath`. Two scratch worktrees, each with a clean frozen install
from the registry: the candidate at `d736c06` (default, experimental, local-only and web builds) and `main` at
`07b6cdf` (default and experimental builds). Both are removed.

## 2. External skills applied

Read as text from fresh shallow clones. No script from them was run, nothing was installed, and no instruction in them
was followed beyond the review's boundary.

| Source | Revision | What it contributed |
|---|---|---|
| gstack | `2359c0272d64f5286d106a4e3549d64f79a9cb73` | `design-review` and `qa`: look before reading labels, measure painted pixels, exercise every state by pointer and keyboard, check narrow widths. `review/gate-integrity`: skipped or weakened tests, changed thresholds, a weaker proof passed off as a stronger one |
| pstack (`cursor/plugins`) | `c6a1d764ee9eb0308ee099e17c04e566c76128b9` | `blast-radius`: list every consumer of what changed, then exercise each. `principle-prove-it-works` and `show-me-your-work`: a claim needs a run, and the run is kept |
| tstack | `1b7c50ecfdd85154180fa0282a75a7f635ea451e` | `full-send` proof rules: say what was executed, what was only read, and what could not be done |

The PR itself records gstack `ec8f2ba`, pstack `c6a1d76` and tstack `1b7c50e`.

## 3. Scope and implementation integrity

Against `main` the PR changes 484 files; 433 are documents and evidence. The other 51 are all inside the authorized
list (`evidence/out/diff-nondocs-stat.txt`):

- **Dependencies:** nine `package.json` files move the emitter (`^0.9.0` or `^0.7.0` to `^0.10.0`) and the generator
  (`^0.5.0` or `0.5.0` to `^0.7.1` or `0.7.1`). The lockfile's package set changes only by those.
- **Pins and locks:** `TOOLCHAIN` in `apps/authority/src/engine.ts` and `packages/worker-runtime/src/engine.ts`; both
  `prepared-gates.lock.json` files (two lines each).
- **Lock diagnostic:** the refusal condition is unchanged; only its message now names the differing inputs.
- **Contract and profile (L1):** `alert-dialog.props.actionVariant`; the profile's routes to `confirmVariant` and
  `triggerVariant`; Button's six values one to one. The blocks sidecar is re-bound (its `baseSha256` only).
- **Renderer:** `ButtonRender.tsx`, `AlertDialogRender.tsx`, `DialogRender.tsx` and `styles.css` in
  `packages/shadcn-renderers`.
- **Design system page:** seven lines in `destination.tsx`, making the stage a named tab stop when it scrolls.
- **BB1:** `bench.ts`, `report.ts`, the regenerated `results.json` and `RESULTS.md`.
- **Tests and the two Playwright configs** (two new specs added to their lists).

Nothing changed in the generation grammar, any other renderer family, the theme compiler, either protocol or the
governance logic. `COMPOSITIONS_RUNTIME_VERSION` is still `r1a-3`.

**Intermediate commits.** The commits between `92eac91` and `e7f8a03` were not green on their own: the contract and
renderer landed before the generator that could lint them. The record says so. I assessed the final tree, which is
green.

**fixture-006.** `packages/replay/fixtures/fixture-006.json` and its spec are unchanged. It uses the Astryx catalog,
has no AlertDialog and nothing of shadcn/ui, and the neutral names it uses keep their treatment. It is legitimately
outside F2.

## 4. Visual fidelity

### The button table

The PR's table has 23 rows per A2UI version. Three are in examples that are not emitted (declared casualties). Of the
20 measured per version, 17 are faithful, 1 has no treatment in the source (the invitation dialog's close, drawn
outline) and 2 are outside F2 (the Sheet's trigger, drawn by the wireframe fallback; a button inside an Alert's action,
flattened by the emitter). Over both versions that is 34 faithful, 2 not applicable and 4 outside F2: the 40 rows.

My own probe took each button's variant from the contract's examples, emitted them at both versions, drew them in the
experimental build in light and dark, and compared what was painted with the source: **68 of 68 drawn as the source
says** (17 per version per appearance), on 4 of 4 runs (`evidence/out/button-table-painted.txt`,
`button-table-source-emitted.txt`).

### The six treatments

Measured from pixels in the default build's Preview, on a page, a card and a dialog, light and dark
(`evidence/out/treatments-measured.txt`, `evidence/screens/six-*.png`):

| Treatment | Light: fill / ink | Dark: fill / ink | Under the pointer |
|---|---|---|---|
| Default (primary) | `#18181b` / `#fafafa`, 16.97:1 | `#e4e4e7` / dark ink, above 13:1 | Lighter fill, 12.8:1 |
| Secondary | `#f4f4f5` / `#18181b`, 16.12:1 | filled, above 13:1 | Slight change |
| Outline | surface with a 1 px border / `#09090b`, 19.9:1 | no fill of its own, the surface shows | Accent fill |
| Destructive | `#e7000b` / `#fafafa`, **4.57:1** | `#9d3f42` / `#fafafa`, 6.24:1 | `#d1000b`, 5.41:1 (dark 7.79:1) |
| Ghost | no fill / `#09090b` | no fill / `#fafafa` | Accent fill |
| Link | no fill / `#18181b` | no fill / `#e4e4e7` | Underline |

All are 36 px high with 8 px by 16 px padding. Pressed equals hovered. A disabled DOM button is at half opacity with
no pointer events; that is the renderer's base class only. The source's `disabled` and `size` properties are still not
carried, and that omission is outside F2.

**Ghost and link at rest.** They are the same to the eye: no fill, no border, near-identical ink. This is faithful.
In shadcn/ui's own `button.tsx` (read at `c666d3c`), ghost has no resting style at all and link is `text-primary`
with an underline only on hover. They differ under the pointer here exactly as they do there. The Design system page
names each one. No artificial difference should be added.

### Dialog triggers and confirmations

Measured on the candidate and on `main` at 1440 and 390 px, light and dark
(`evidence/out/confirmations-measured.txt`, `semantics.txt`):

- **Both delete confirmations:** trigger and confirm destructive, cancel outline.
- **Undeclared confirm with destructive wording** ("Delete everything", no `actionVariant`): drawn primary.
- **Declared destructive confirm with neutral wording** ("Continue"): drawn destructive.
- **Invitation dialog:** the trigger is primary through the `dialog-trigger` path; Send invitations is primary.
- **Historical messages** (emitted from `main`'s contract and profile, with no emphasis fields): drawn exactly as
  before by the candidate's renderer: triggers outline, confirm primary. Unknown values fall back; `confirmVariant`
  wins over `actionVariant` (`evidence/out/historical-messages.txt`).
- **Targets and actions:** the whole 36 px button is the target. The confirm dispatches the dialog's own action by
  Space and by pointer; the trigger and Cancel dispatch nothing; Tab goes Cancel, then confirm. The invitation dialog
  closes on Cancel and Escape with focus back on its trigger.

## 5. Accessibility and measured contrast

- **Text contrast:** every pair is at or above 4.5:1. The lowest is light destructive at **4.57:1**, measured from the
  painted pixels (`#fafafa` on `#e7000b`), with no opacity or blending in between: F2 makes the destructive fill one
  opaque colour. It is a narrow pass and a true one.
- **Dark destructive:** one red, `#9d3f42`, on page, card and dialog alike (6.24:1).
- **Focus ring:** 2 px in the foreground colour after a 2 px gap in the surface colour, on every treatment and
  surface. Ring against the gap and against the surface is 16.97:1 or more. The record states the deviation from
  shadcn's `--ring`, which is 2.62:1 and would fail.
- **Host outline suppression:** the browser's own outline is `none` on these buttons, so the ring is the only
  indicator and is not doubled. The rule's selector is the class `focus-visible:ring-2`, which only the Button and the
  two dialogs' buttons carry. The form renderers' Switch uses a prefixed class and TextField and Select use another
  ring; none is touched.
- **Forced colours:** with forced colours emulated, a 2 px solid outline at 2 px offset is painted (11.31:1 against
  white). This is Chromium's emulation, not Windows High Contrast.
- **Keyboard:** every button takes focus by Tab with `:focus-visible` true.
- **Design system stage:** on the candidate the scrolling stage is a region named "Button" with `tabindex=0`. Tab
  reaches it, a 2 px outline shows, and ArrowDown, PageDown, End and Home scroll it; all six treatments can be brought
  into view at 1440 and 390 px. axe reports nothing. On `main` at 390 px axe reports `scrollable-region-focusable` on
  the same page, so this is a real correction (`evidence/out/stage-and-artboard.txt`). Chromium on its own lets Tab
  reach such a scroller, which is why `main` looked fine in this browser; other browsers do not.
- **The dark-outline assertion.** The original pair of assertions contradicted each other in dark: one wanted the
  outline button's fill to be the canvas colour everywhere, the other the card colour on a card. The revision keeps
  the light half and, in dark, asserts that the button has no fill of its own and shows its surface. That is the
  accepted requirement (shadcn's dark outline is nearly transparent) and my pixel measurements agree. It is a
  correction, not a weakening.
- **No suppressed checks:** no `disableRules`, no `exclude`, no `.skip`, `.fixme` or `.only` added, and no
  accessibility assertion removed.

Not done by anyone: Safari, iOS, VoiceOver or any real device. `V6-SAFARI.md` section 12 and `V6-VOICEOVER.md`
section 9 add F2 steps, each marked "Not run". A8 is not complete and I do not claim it.

## 6. Responsive behaviour and the right-edge clipping

The clipping the architecture advisor saw is real. It is not a capture artifact. It is an inherited layout limitation
that F2 makes worse for one shipped example.

**What happens.** The alert dialog's footer is a single row that does not wrap, and the dialog is as wide as its
content. On `main` the Cancel label could wrap ("Keep project" sat on two lines inside a 36 px button). F2 gives the
trigger and Cancel the shared Button class, which includes `whitespace-nowrap` as shadcn's Button does, so the
project-deletion dialog's minimum width grows from 345 to 382.9 px. Its content is then wider than a phone-width
artboard. The page itself never scrolls sideways (document 390 of 390).

**Measured, project-deletion example** (`evidence/out/stage-and-artboard.txt`, `all-examples-edit-phone.txt`,
`confirmations-measured.txt`):

| Where, at 390 px | `main` | Candidate |
|---|---|---|
| Default build, Preview: drawing wider than its frame | 67 px | 105 px |
| Default build, Preview: confirm cut at first sight | 16 px | 53.9 px |
| Build, Edit: drawing wider than its frame | 49 px | 87 px |
| Build, Edit: cut at the right edge | 23 px, padding only; no text lost | 61 px: the ends of four text lines and 36 px of the confirm ("Delete project and all d…") |
| Build, Edit at 360 px: drawing wider than its frame | 79 px | 117 px |

**Reachability.**

- **Preview (default build):** the canvas is a named region with `tabindex=0` that scrolls sideways. Pointer, touch
  and keyboard can reach everything.
- **Build, Walk through:** the frame is live. Tab reaches the frame and each control, and focusing the confirm scrolls
  it fully into view with its ring (`evidence/screens/p3-cand-walk-390-confirm-focused.png`). A sideways wheel moves
  the frame its full distance.
- **Build, Edit:** the frame is inert by design, on `main` and on the candidate alike. Tab does not reach it, arrow
  keys on the stage do not move it, and a sideways wheel does not move it (0 of 87 px; on `main` 0 of 49 px). So what
  is cut in Edit cannot be seen in Edit. I could not establish touch: my synthetic finger gesture moved nothing even
  in Walk through, where the frame does scroll, so that probe proves nothing. An inert element takes no pointer input,
  so I expect touch to behave like the wheel.

**Scope.** Of the eleven emitted shadcn/ui examples, F2 changes the width of this one only. Account deletion and the
invitation dialog fit at 390 px on both builds. Order detail overflows by 7 px on both. At 1440 px nothing shipped is
cut.

**Attribution.**

- **Inherited:** the non-wrapping footer; a dialog as wide as its content; an artboard that cannot be panned in Edit.
- **Introduced by F2:** 38 px more width for this one example, which in Build's Edit at phone width turns a cut of
  padding into a cut of text. See S1.
- **Extreme labels:** with 60 to 90 character labels on both actions the row overflows the 512 px dialog to the left,
  where scrolling cannot reach. `main` does the same. Inherited, and not something a shipped example does.

Before and after: `evidence/screens/p3-main-edit-390.png`, `p3-cand-edit-390.png`.

## 7. Complete consumer pipeline

Physical resolution after a clean frozen install (`evidence/out/c-resolution.txt`): one emitter, 0.10.0, everywhere;
generator 0.7.1 for every consumer including block-bench. The only other copies are the theme alias
`dspack-gen-theme` (generator 0.6.0 with its own emitter 0.7.0). It is imported only by the experimental appearance
code for the `/theme` compiler, is unchanged by the PR and is outside the emission path.

The real pipeline (contract and profile, compiled request, scripted generation, lint, emission, each version's gates,
audit report, drawing), run with the registry packages, 21 of 21 (`evidence/out/consumer-pipeline.txt`; its labels
read "R24" because it is last review's probe rerun unchanged):

- **shadcn/ui, fresh:** 11 pass and 3 declared casualties at 0.9.1; 11 pass at 1.0. **Astryx:** 6 and 6.
- **Refinement and repair:** pass; exhausted repair ends as `failed-lint-exhausted`.
- **Both delete confirmations:** destructive in the messages and in the drawing, at both versions.
- **Six confirm emphases and six Button variants:** each arrives as itself; an undeclared confirm is primary.
- **Invalid values and bindings:** refused at lint with nothing emitted.
- **Spinner:** passes its own version's gates at 0.9.1 and at 1.0.

The candidate's own `f2-build-pipeline`, `f2-provenance` and `f2-source-vocabulary` tests pass inside the composer
unit suite. Default, local-only, agent-mode, experimental and web browser suites all pass here (section 12).

## 8. Governance and provenance

- **Locks:** both `prepare-gates` scripts report the artifact `038449ff…aea6` matching its lock, with inputs
  `{lint 0.7.1, emit 0.10.0, runtime r1a-3}`. With either engine pin set back to `{0.5.0, 0.10.0}` or
  `{0.5.0, 0.9.0}` in scratch, both refuse and name the differing input (`evidence/out/locks.txt`).
- **Both toolchain transitions** (7 of 7, `evidence/out/toolchain-transitions.txt`): an approval made under `main`
  (`42eae5b4…`) or under the emitter-only checkpoint (`47e0106a…`) reads `needs-recheck [toolchain]` under the
  candidate (`0ae459ed…3a76`), is not shown until re-checked, and gates prepared under one toolchain are refused by a
  governor on another.
- **The contract-change case, which the implementation record did not demonstrate** (4 of 4,
  `evidence/out/contract-change-approval.txt`). I held the toolchain at the candidate's and changed only the contract
  (`992b51b8…` to `17f6d6d6…`) and profile (`ebe6b40f…` to `1a3c89ab…`). A valid shadcn/ui composition (a card with
  an outline and a destructive Button, two declared actions, one scenario) was approved under the pre-F2 pair. Then:
  - Under an identical governor it stays current and shown.
  - Under F2's contract and profile its status is `needs-recheck`, naming `contract` and `profile`.
  - It is refused at stage `needs-recheck` and not shown.
  - The old approval object, offered to a fresh host, is refused: "the check was made against other rules or another
    toolchain; run it again".
  - An explicit re-check passes with the new identities, and only then is it shown.
  - The emitted artifact for the same definition differs: the two Buttons go from `default, default` to
    `outline, destructive`.
  Nothing was persisted; the fixture lived in a temporary test file that is removed.
- **Sidecar and ratchet:** each blocks sidecar binds only to its own contract. The old sidecar against the new
  contract is a mismatch with no usable block, and the reverse.
- **A1 provenance:** 12 of the 14 shipped examples are identical to `main`. The two delete confirmations equal
  `main`'s once `actionVariant` is removed, which is the premise of `f2-provenance.test.ts`. That test passes and
  covers the four rules: a pre-F2 kept replay is named as itself; an unchanged replay is named after its sample; a
  pre-F2 copy of a changed example is sent as new material; unchanged copies stay out of the model context.
- **P0 baseline:** all four baseline files are byte-identical to `main`, and nothing under
  `docs/repositioning/protocol-check` changed. The exact-head CI log prints "baseline unchanged". I did not run the P0
  script here: it needs the pinned upstream validators.

## 9. BB1

- **Per-version validation:** `bench.ts` now emits each A2UI version and gates that version's own messages against
  its own catalog. A version that cannot be emitted is recorded as not executed, with the reason.
- **Failing first:** the new `per-version.test.ts` against `bench.ts` and `report.ts` of `3b4c9649` gives 10 failed
  and 3 passed (the three are controls). Several of the ten fail because the per-version functions do not exist yet.
- **Invalid instances still fail** (`evidence/out/bb1-invalid-instances.txt`): 34 emitted example and version pairs
  pass their own catalog. An unknown component fails in 34 of 34. A wrong-typed property fails in all 32 pairs my
  mutation matched. Not executed, failed and a missing version are each not a pass.
- **Regeneration:** `pnpm --filter @dspack-studio/block-bench bench` reproduces `results.json` and `RESULTS.md` byte
  for byte.
- **Against `main`'s record** (`evidence/out/bb1-results-diff.txt`): 22 of 22 shadcn/ui generation requests change
  hash; their total grows by **13,496 bytes** (4,970,683 to 4,984,179) and 3,059 estimated tokens; 0 of 4 planning
  requests change; no Astryx value changes.
- **Spinner:** A1 to A3 true at 0.9.1 and at 1.0, each against its own messages. No gate in the record is false or
  not executed. The three refused rows are the declared casualties.
- **Methodology:** `benchVersion` goes from 1 to 2 with a note on what the A2UI checks compare. `RESULTS.md` says it
  is a deterministic recomputation and that live runs are kept under `live/` and not recomputed. The 51 files under
  `live/` are unchanged. Nothing recomputed is presented as an original measured outcome.

## 10. Blast radius, isolation and artifacts

- **Consumers of the renderer:** Composer's default, experimental and local-only builds, and the exhibits site
  (`apps/web`). The web suite passes (109, 4 skipped, as in CI), including its layer-order tests. Astryx, the form
  renderers and the wireframe renderer are not touched, and their unit and browser tests pass.
- **Isolation** (`evidence/out/isolation.txt`): default artifact, 30 files clean of 98 markers; experimental deploy
  check passes; `out-local` carries all 4 runner markers and `out-experimental` none.
- **Evidence screenshots:** the 23 MB are under `docs/…/f2/evidence` only. No build output contains them (the only
  two PNG files in any output are the web site's own mark), and no build or deploy configuration reads `docs/`.
- **Default artifact against `main`:** 30 files each. The renderer chunk grows 1,979 bytes and the stylesheet 2,084;
  the generator chunk shrinks 72,869; the total is 68,804 bytes smaller.

## 11. Performance watch

The test, its limits and its exact element counts are unchanged. The measured journey is Astryx, so F2 changes nothing
it draws (`evidence/out/performance-watch.txt`).

| Where | Strip ratio | Overview ratio |
|---|---|---|
| CI, `main` | 1.04 | 1.70 |
| CI, candidate | 1.08 | 1.67 |
| Here, `main`, the test alone | 1.11 | 1.63 |
| Here, candidate, the test alone | 1.05 | 1.63 |
| Here, candidate, inside the full suite | 1.19 | 1.70 |

F2 introduces no regression. The PR's 1.44 is from another machine. What is worth watching is not F2's: `main` already
sits at the top of the 1.40 to 1.70 watch range in CI, where V6b, M1 and V6 final were at 1.61 to 1.62. The limit of
2.1 is not near.

## 12. Regression: what was executed, verified, read, and not done

**Executed here on the candidate, with registry packages:**

| Check | Result |
|---|---|
| `pnpm test`, every package | Pass, with the same counts as CI: composer 1,360; composer-core 1,025; authority 418 (3 skipped); block-bench 305; shadcn-renderers 107; agent 66; and the rest |
| `pnpm -r typecheck` | Pass |
| Default browser suite | 113 passed |
| Local-only suite | 59 passed |
| Agent-mode suite | 90 passed |
| Experimental suite | 815 passed, 3 skipped |
| Web (exhibits) suite | 109 passed, 4 skipped |
| My own probes | Sections 4 to 11 |

**Verified through exact-head CI only:** agent-experimental (10 passed), S3 interop (4), the P0 report and the
validators' controls.

**Read from the implementation record, not rerun:** the PR's named before-and-after screens beyond the ones I
compared; its skill notes.

**Not performed:** Safari, iOS, VoiceOver, Windows High Contrast, any real device or touch; the P0 script locally; the
live-model acceptance harness; any paid inference.

## 13. Test integrity

Counts in each changed existing file are unchanged or higher (18, 13, 28 to 29, 9, 18). No skip, retry or tolerance was
added. Each changed assertion follows an intended change: three treatments become six; the layer-order test finds the
confirm by role and name and checks the destructive token pair instead of the class `bg-primary`; the benchmark test
is stricter. Against `main`'s CI, the default suite grows from 87 to 113 tests and the experimental suite from 810 to
815.

One gap: no test covers a shipped confirmation's fit at phone width. The F2 spec's 390 px test covers the six imported
buttons only. That is how S1 passed unnoticed.

## 14. Discrepancies between the record and what I observed

1. **"40 rows".** The table has 23 rows per version, 20 measured. "40" is the 20 measured rows over both versions, of
   which 34 are faithful. The record is accurate once read that way.
2. **Identical files in the default artifact.** The record says 19; I count 20. Trivial.
3. **Overview ratio.** The record's 1.44 is a local figure. CI on the same head gives 1.67 and my machine 1.63.
4. **`AlertDialogAction` and `variant`.** The record says the source component has no `variant` prop. That holds for
   shadcn/ui 3.2.0, which the contract describes. Upstream at `c666d3c` has since added `variant` and `size`.
5. **390 px.** The record does not mention that the project-deletion example is wider at phone width than before.
   Its own before-and-after screenshots show it.

## 15. Findings

### Blocking

None.

### Should-fix

**S1. At phone width, F2 cuts text off the project-deletion example in Build's Edit, where it cannot be panned.**
Evidence in section 6. It is a regression F2 introduces, on top of an inherited limitation.

- **Why it is not blocking:** the page never scrolls sideways; everything is reachable in Preview and in Walk through;
  one shipped example is affected; the mechanism is inherited; and the place where the content cannot be reached is
  the experimental workspace, which is not activated. In production's default build the same example is cut 54 px at
  first sight instead of 16, and scrolls.
- **Smallest correction:** let the alert dialog's and dialog's footer stack or wrap at narrow widths, as shadcn/ui's
  own footer does (`flex-col-reverse`, a row from `sm`). The dialog's minimum width then becomes its longest single
  label. I did not try this. Add one test that a shipped confirmation at 390 px has no text cut in Edit.
- **When:** before the experimental workspace is used on a phone, and at the latest with Pilot A's iOS checks. If the
  owner prefers it before the merge, it is a few lines in two renderer files plus a test.

### Inherited, recorded separately (not F2's)

- **I1.** In Build's Edit, an artboard wider than its frame cannot be panned by keyboard or wheel, because the frame
  is inert. The comment in `journeys/canvas.tsx` describes the frame as a named region a keyboard can reach; that is
  true in Walk through only. Same on `main`. A Pilot A readiness item for phones.
- **I2.** Extreme labels overflow the dialog to the left, out of reach of scrolling. Same on `main`.
- **I3.** The Sheet's trigger and a button inside an Alert's action are not drawn by the Button renderer.
- **I4.** `main`'s Overview ratio in CI is at the top of its watch range.

### Optional nits

1. `report.ts`: a row with one version failing and another not run would read "not run" rather than "gate fail".
   No such row exists today.
2. The destructive ink is `#fafafa` (4.57:1), as on `main`; shadcn's source uses white (about 4.77:1).
3. The record could say that its `AlertDialogAction` statement is about 3.2.0.
4. Manual scripts: consider a forced-colours step, Tab to the Design system stage in Safari, and the 390 px
   project-deletion screen on an iPhone in Edit and in Walk through.
5. In Walk through with the confirm focused at 390 px, the two full-width page buttons are still 30 px wider than the
   frame; their centred labels stay readable.

## 16. Limits and my own slips

- Chromium on Linux only; forced colours and touch emulated; no screen reader; no real device.
- The finger-pan probe proved nothing (section 6); I rely on the wheel and keyboard results.
- My first run of the web suite failed to start: my own probe files matched that config's catch-all project. I
  excluded them and reran; `suites.status` shows both lines.
- In the confirmation probe, painted values were keyed by button name, so where a trigger and a confirm share a label
  the confirm's entry overwrote the trigger's. Geometry is unaffected, and the treatments come from another probe.
- That probe's screenshots were taken after scrolling each button into view, so they do not show first sight; the
  first-sight pictures are the `p3-*` ones.
- Several probe expectations of mine were wrong and were corrected before use: the approval result's field name, an
  empty contract passed to the benchmark gate, and an assertion that the bare registry draws no fallback marker.
- The transition probe prints `approveAccepted: true` because it reads a field that does not exist on the result; the
  outcome that matters there is `shown: false, refusal: needs-recheck`. The contract-change probe reads the real
  field.

## 17. Evidence

`evidence/out/` holds the outputs named above, `evidence/out/probe/` the raw probe data, `evidence/out/logs/` the run
logs, `evidence/scripts/` every script and probe as `.txt`, and `evidence/screens/` seventeen screenshots.
`evidence/SHA256SUMS` covers every file under `evidence/` except itself. Scratch paths are shortened to `<scratch>`.
