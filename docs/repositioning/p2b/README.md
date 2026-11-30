# P2b: dual-version rendering (A2UI 0.9.1 and 1.0)

**Status:** implemented on `claude/vibrant-shannon-v2fuf0` as a draft, for the product owner's acceptance. Nothing is merged or deployed.
- 0.9.1 stays the default and the only version any public build renders.
- 1.0 is opt-in, inside the existing experimental workspace (`NEXT_PUBLIC_COMPOSER_EXPERIMENTAL=1`).

**Evidence:** [evidence/manifest.json](evidence/manifest.json), the reconciled counts by category; [evidence/visual-comparison.json](evidence/visual-comparison.json); and the screenshots under [evidence/](evidence/). The conformance results are in [../protocol-check/p0/README.md](../protocol-check/p0/README.md#p2b-results-renderer-generated-10-actions).

## What changed, by layer

| Layer | Change |
|---|---|
| **AG-UI packages** ([AGUI-CORE-UPGRADE.md](AGUI-CORE-UPGRADE.md)) | `@ag-ui/core`, `client` and `encoder` move to 1.0.5, in a separate commit; the toolkit stays 0.0.4. The 0.9.1 replay corpus encodes and replays byte-identically. |
| **Canvas** (`packages/a2ui-ingest`) | Renders one explicitly selected version (`a2uiVersion`, default 0.9.1). The catalog's declared version and every message's envelope must be that version; missing, unsupported or mixed versions are refused with the reason, and nothing is rendered. 1.0 catalogs load through `@a2ui/web_core`'s own 1.0 loader. `onActionMessage` returns the renderer-to-agent message as web_core writes it, in the surface's version. The 0.9.1 path is unchanged: same builder, same cache key, same processor, same DOM. |
| **Companion resolution** | A 1.0 catalog's `common_types.json` references must name definitions the renderer has. A companion must be the document those references resolve to (its `$id` beside the catalog's), and every definition used must equal the renderer's 1.0 definition. dspack-emit's companions pass for both references; a 0.9 or edited copy is refused. |
| **Governed host** (`packages/composer-core`) | Approval pins name the A2UI version their check gated (`Pins.messageVersion`), so a 0.9.1 check never authorizes 1.0 instances. A session is one version: a surface is never replaced by one of another version (`mixed-version`). `actMessage` accepts the renderer's own message only in the current surface's version (`wrong-version`) and only as one action envelope (`malformed`), then applies every existing refusal. |
| **Renderers** (`packages/shadcn-renderers`) | Native Spinner and Skeleton with the approved accessibility mapping (below). This is the one change the default build shows: shadcn/ui v3 surfaces draw these two natively instead of through the wireframe fallback. |
| **AG-UI adapter** (`packages/agui-bridge`) | Every operation in one delivery must declare the same supported version (v0.9, v0.9.1, 1.0); otherwise the toolkit's error envelope is sent with the reason. No fork, no new transport, and no use of the toolkit's 0.9-only generation helpers. |
| **Replay** (`packages/replay`) | `a2uiVersionAt` reads the declared version, never inferring it, and refuses mixed, undeclared and unsupported versions. The 16 fixtures of the 0.9.1 corpus are unchanged. Two separate 1.0 fixtures, `fixtures/v1_0/` (hotel booking; convert an estimate), are recorded through one governed host at 1.0 and the bridge's delivery. |
| **Experimental workspace** (`apps/composer/experimental`) | An A2UI version selector, defaulting to 0.9.1; switching starts new single-version sessions. Library and Playground render, check and govern at the selected version, and the Playground's host receives the renderer's own 1.0 message. A new Corpus destination shows every surface of both references, plus labelled accessibility probes, at the selected version. |

## Accessibility: Spinner and Skeleton

The mapping is the same in both versions, read from the accessibility tree in Chromium:
- **Spinner:** shadcn/ui's status icon, the element `accessibilityRef` names.
  - With no label, it is announced as `status "Loading"`.
  - A label the surface gives replaces it: 0.9.1 `aria-label`, 1.0 `@accessibility.label`. `ex.orders-table-loading` gives `status "Loading orders"` in both versions: one name, on one element, with no second status.
- **Hidden** (0.9.1 `aria-hidden`, 1.0 `@accessibility.hidden`) goes on the Spinner's status element and on the Skeleton's placeholder itself. A Skeleton the surface does not hide gets nothing added.
- **1.0 host wrapper:** web_core's host binding also marks the component's `display: contents` host `aria-hidden` and `inert`. The tree is the same, hidden in both versions.
- **axe:** no violations on any of the seven governed cases at 1.0, or on the probes.

**Not done:** a manual screen-reader evaluation with NVDA, JAWS or VoiceOver. The evidence above is automated: the accessibility tree, attributes and axe. A person should confirm with a real screen reader that each Spinner is announced once, before the default build is changed.

## Rendering: 0.9.1 and 1.0 with identical fixtures and viewports

**Method:**
- each version in its own fresh browser context, at the same viewport and with the same fixture;
- the rendered surface element captured before axe runs, with CSS animation frozen;
- DOM compared with per-session surface ids normalized.

| Subject | Compared | Identical DOM and pixels | Explained differences |
|---|---|---|---|
| Seven governed cases, 1280 px and 390 px | 14 | 14 | none |
| Reference corpus, shadcn/ui v3 and Astryx, 1280 px | 17 rendered, plus 3 declared casualties refused at both versions | 16 | 1 |
| Accessibility probes | 5 | 3 | 2 (same pixels) |

The differences are explained, not hidden. The spec asserts each one is the only difference:
1. **Nested child references** (shadcn/ui Tabs `sections[].child`).
   - 0.9.1 hands a render the authored id. At 1.0, web_core's loader knows from the catalog schema that the value is a reference and resolves it to the child's node id (`a2ui-nN`).
   - `buildChild` renders either. Only the wireframe fallback, which prints values as text, shows the difference; no native render in either reference reads a nested reference.
   - **A future native Tabs must accept both.**
2. **Hidden components:** the 1.0 host wrapper is also `aria-hidden` and `inert`, as above.

## Journeys at 1.0

The existing journey specs run unchanged at 1.0 as the Playwright project `composer-experimental-a2ui-1.0`: 97 of 97 pass. They cover:
- the Interactive Playground, the hotel journey and Convert an estimate to a project;
- typed, private and carried inputs, and validation refusals;
- confirmation, cancellation, and failed, pending, unknown and reconciled outcomes;
- duplicate refusal and approval withdrawal;
- discovery and the authority across tabs;
- the six appearances, phone width and keyboard.

The default project, the historical 0.9.1 behaviour, passes unchanged.

## Decisions for the product owner

1. **Native Spinner and Skeleton in the default build.**
   - This is the one visible default change: shadcn/ui v3 surfaces draw them natively instead of as wireframe, and Preview's wireframe count for that catalog drops by two.
   - It is a commit of its own, and can be kept, gated to the experimental build, or dropped.
   - Recommendation: keep it, after the manual screen-reader check.
2. **Authoring at 1.0.** It works, and a check stores its record naming the version it gated; the Library checks again whenever it loads at 0.9.1.
   - A first version paused authoring at 1.0. That paused every journey that approves or corrects on the device, and protected nothing, so it was reversed.
3. **Nested child references at 1.0:** adopt web_core's resolution as it is, and require any future native component that reads a nested reference to accept a node id.

## Not in P2b

Not done, and not claimed:
- production server-side authorization;
- public composition publication;
- external agent execution or real tool integration;
- live model planning or paid inference;
- OpenUI export;
- any public 1.0 default.

The AG-UI toolkit does not support A2UI 1.0 (0.0.5 is the latest), and nothing here claims it does. Composer's adapter carries 1.0 operations in the toolkit's version-neutral envelope.
