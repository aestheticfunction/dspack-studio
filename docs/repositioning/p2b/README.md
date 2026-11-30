# P2b: dual-version rendering (A2UI 0.9.1 and 1.0)

**Status:** accepted and merged (#152, merge commit `f223ac8`), and verified in production: see [ACCEPTANCE.md](ACCEPTANCE.md). An independent review (accept with conditions) was remediated, as recorded in [REVIEW-REMEDIATION.md](REVIEW-REMEDIATION.md); its follow-up review accepted the remediation.
- 0.9.1 stays the default and the only version any public build renders.
- 1.0 is opt-in, inside the existing experimental workspace (`NEXT_PUBLIC_COMPOSER_EXPERIMENTAL=1`).
- A person approves each A2UI version separately; a check is evidence, never an approval.

**What a default build changes:** no rendering. The version boundaries (canvas and AG-UI adapter) now refuse a stream with no version, an unsupported one or two lines, in every build; everything Composer emits declares `v0.9`, so nothing shipped is affected. Details in [REVIEW-REMEDIATION.md](REVIEW-REMEDIATION.md#what-a-default-build-changes-exactly-n7).

**Evidence:** [evidence/manifest.json](evidence/manifest.json), the reconciled counts by category; [evidence/visual-comparison.json](evidence/visual-comparison.json); and the screenshots under [evidence/](evidence/). The conformance results are in [../protocol-check/p0/README.md](../protocol-check/p0/README.md#p2b-results-renderer-generated-10-actions).

## What changed, by layer

| Layer | Change |
|---|---|
| **AG-UI packages** ([AGUI-CORE-UPGRADE.md](AGUI-CORE-UPGRADE.md)) | `@ag-ui/core`, `client` and `encoder` move to 1.0.5, in a separate commit; the toolkit stays 0.0.4. The 0.9.1 replay corpus encodes and replays byte-identically. |
| **Supported versions** (`packages/a2ui-versions`) | The one definition every boundary reads: the lines 0.9.1 and 1.0, and the envelope spellings `v0.9` and `v0.9.1` (both the 0.9.1 line, as its schemas allow) and `1.0`. Composer writes `v0.9`. |
| **Canvas** (`packages/a2ui-ingest`) | Renders one explicitly selected version (`a2uiVersion`, default 0.9.1). The catalog's declared version and every message's envelope must be that version; missing, unsupported or mixed versions are refused with the reason, and nothing is rendered. **This check applies in every build, the default included.** 1.0 catalogs load through `@a2ui/web_core`'s own 1.0 loader. `onActionMessage` returns the renderer-to-agent message as web_core writes it, in the surface's version. The 0.9.1 path is unchanged: same builder, same cache key, same processor, same DOM. |
| **Companion resolution** | A 1.0 catalog's `common_types.json` references must name definitions the renderer has. A companion must be the document those references resolve to (its `$id` beside the catalog's), and every definition used must equal the renderer's 1.0 definition. dspack-emit's companions pass for both references; a 0.9 or edited copy is refused. |
| **Governed host** (`packages/composer-core`) | Approval pins name the A2UI version their check gated (`Pins.messageVersion`), so a 0.9.1 check never authorizes 1.0 instances, and `approve` refuses one before it can replace a valid approval. A session is one version: a surface is never replaced by one of another version (`mixed-version`). A surface shown before a withdrawal never becomes actionable again. `actMessage` accepts the renderer's own message only in the current surface's line (`wrong-version`) and only with the fields an issued surface produces (`malformed` otherwise, naming the field and never its value), then applies every existing refusal. |
| **Renderers** (`packages/shadcn-renderers`) | Native Spinner and Skeleton with the approved accessibility mapping (below), still under reduced motion. **Activated only by the experimental build** (`@dspack-studio/shadcn-renderers/native-loading`): the default build draws them through the wireframe fallback, as before P2b. |
| **AG-UI adapter** (`packages/agui-bridge`) | Every operation in one delivery must declare the same supported version (v0.9, v0.9.1, 1.0); otherwise the toolkit's error envelope is sent with the reason. No fork, no new transport, and no use of the toolkit's 0.9-only generation helpers. |
| **Replay** (`packages/replay`) | `a2uiVersionAt` reads the declared version, never inferring it, and refuses mixed, undeclared and unsupported versions. The 16 fixtures of the 0.9.1 corpus are unchanged. Two separate 1.0 fixtures, `fixtures/v1_0/` (hotel booking; convert an estimate), are recorded through one governed host at 1.0 and the bridge's delivery. |
| **Experimental workspace** (`apps/composer/experimental`) | An A2UI version selector, defaulting to 0.9.1; switching starts new single-version sessions, keeps the destination and focus, and says what was reset. Library and Playground render, check and govern at the selected version, and the Playground's host receives the renderer's own 1.0 message. Check records are kept per version. Agents may use a version only where a person approved it for the version in use (**Approve v{n} for A2UI {version}**). A new Corpus destination shows every surface of both references, plus labelled accessibility probes, at the selected version. |

## Accessibility: Spinner and Skeleton

The mapping is the same in both versions, read from the accessibility tree in Chromium:
- **Spinner:** shadcn/ui's status icon, the element `accessibilityRef` names.
  - With no label, it is announced as `status "Loading"`.
  - A label the surface gives replaces it: 0.9.1 `aria-label`, 1.0 `@accessibility.label`. `ex.orders-table-loading` gives `status "Loading orders"` in both versions: one name, on one element, with no second status.
- **Hidden** (0.9.1 `aria-hidden`, 1.0 `@accessibility.hidden`) goes on the Spinner's status element and on the Skeleton's placeholder itself. A Skeleton the surface does not hide gets nothing added.
- **1.0 host wrapper:** web_core's host binding also marks the component's `display: contents` host `aria-hidden` and `inert`. The tree is the same, hidden in both versions.
- **axe:** no violations on any of the seven governed cases at 1.0, or on the probes.
- **Reduced motion:** neither animates (`motion-reduce:animate-none`). The Spinner stays a visible arc with its status name, the Skeleton a static placeholder. Measured from computed styles in the browser, not from a frozen screenshot.

**Not done:** a manual screen-reader evaluation with NVDA, JAWS or VoiceOver. The evidence above is automated: the accessibility tree, attributes, axe and computed styles. Until a person confirms with a real screen reader that each Spinner is announced once, only the experimental build activates them.

## Rendering: 0.9.1 and 1.0 with identical fixtures and viewports

**Method:**
- each version in its own fresh browser context, at the same viewport and with the same fixture;
- the rendered surface element captured before axe runs, with CSS animation frozen;
- DOM compared with per-session surface ids normalized (and, since the review remediation, React's `useId` values).
- Since the review remediation, pixels are decoded in Node and must be identical or differ by at most two colour levels on at most 0.1% of a surface (antialiased edges rasterized under parallel load), with a control that a one-character change is detected. The table below is the comparison as recorded.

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

The existing journey specs run at 1.0 as the Playwright project `composer-experimental-a2ui-1.0`: 97 of 97 pass, before and after the review remediation. Since the remediation, each 1.0 test starts from a person's 1.0 approval of the packaged Hotel results v1, recorded through the Library once per worker (`e2e/a2ui-version.ts`), as each 0.9.1 test starts from its packaged 0.9.1 approval. The legacy-migration tests opt out of that approval: they are about a device with no authorization record. They cover:
- the Interactive Playground, the hotel journey and Convert an estimate to a project;
- typed, private and carried inputs, and validation refusals;
- confirmation, cancellation, and failed, pending, unknown and reconciled outcomes;
- duplicate refusal and approval withdrawal;
- discovery and the authority across tabs;
- the six appearances, phone width and keyboard.

The default project, the historical 0.9.1 behaviour, passes unchanged.

## Decisions (made by the product owner)

1. **Native Spinner and Skeleton:** kept, and gated to the experimental build until the manual screen-reader evaluation is done.
2. **Authoring at 1.0:** supported. A check stores its record naming the version it gated; records of both versions coexist. A person approves each version separately.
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
