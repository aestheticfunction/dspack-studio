# V4.1 and C5: acceptance, A1 and B1, integration and production verification

**Accepted with conditions.** The product owner accepted the independent checkpoint review of V4.1 (pull request #171),
C5a and C5b (pull request #172) and the V5 exploration, with conditions. The review is preserved unedited, with its 58
screenshots, its measurements and its scripts, in [../v41-c5-review/](../v41-c5-review/), in its own commit, with
[its provenance](../v41-c5-review/PROVENANCE.md).

## 1. The owner's decisions

| Decision | |
|---|---|
| V4.1 and C5 | **Accepted with conditions.** A1 is corrected before #171 merges and B1 before #172 merges |
| A1 | V4.1's record says where the Build-to-Compositions sentence really is: at the top of Build's working view, under its heading and above the request box, not "under Build's results" (section 3) |
| B1 | C5's record names the stylesheet's real layers and the corrected statement, which is subject to the correction's own record. It also says that the bound Select's behaviour is preserved architecturally and by unit tests, but is not reachable through Composer's supported composition input model. Recorded in C5's record on #172 |
| Integration | #171 first, then #172 retargeted to `main`, its scope verified and its exact head green before it merges. After each: main CI, the existing automatic deployment, default-artifact isolation, hosted AI remaining off and the authority's absence |
| Carried forward | A2 (the walkthrough keeps its card in view and moves focus), A3 (an empty Build press says why) and B2 (Build draws with the workspace registry) become V5 acceptance criteria. B3 and B4 go into the C5c note and the renderer work. **B5**, a screen-reader evaluation in at least two screen readers, is required before any default-build activation and before the design-tool pilot |
| The stylesheet's layer order | **Authorized as its own production pull request**, starting from `@layer properties, theme, reset, astryx-base, utilities;`, following the six guards of the review's section 5.4, with targeted independent acceptance before it merges. It is a rendering-fidelity correction, not an activation of the experimental workspace. It is integrated before V5's visual baseline is set |
| The agent rediscovery test | The larger time budget is accepted. No further work on it |
| V5 | Direction A, with C's step descriptions and outline view. V5.0 settles the review's domain and layout points, and the rules for making a Build screen into a composition, before implementation |
| V6 | Directly after V5. The C5c note is prepared during V5's review, as planning only |
| Pilots | Two: a design-tool pilot (A) and a live-agent pilot (B), with separate prerequisites. Approving A does not authorize B. External evaluation stays deferred |

Not authorized, and not done: V6 implementation, C5c implementation, public activation of the experimental workspace,
authority deployment, automatic merging of the stylesheet correction or of V5, additional tooling, other models,
paid inference and participants.

## 2. What the review established

**#171, V4.1: accept with conditions, no merge blockers** ([REVIEW.md](../v41-c5-review/REVIEW.md), section 3). K2, K3
and K5 from the V4 review are met. K4 is met in substance and misdescribed in one place (A1).

**#172, C5a and C5b: accept with conditions, no merge blockers** (section 4). The read-only marking is valid for each
role (section 4.3); whether screen readers announce it was not tested (B5).

**The stylesheet's layer order** (section 5): the built order is `properties < theme < utilities < reset <
astryx-base`, so Astryx's reset wins over shadcn/ui's utilities. The statement C5's record proposed creates three empty
layers, leaves `astryx-base` above the utilities and moves `properties` above them too; it works in Chromium by
accident. `@layer properties, theme, reset, astryx-base, utilities;` names the five real layers and moves only
`utilities`. The correction changes sizes as well as paint, which is why section 5.4 sets six guards.

## 3. A1

V4.1's record ([V4.1.md](V4.1.md)) said, in the K4 row and in section 3, that the bridge sentence sits "under Build's
results". It is drawn in the working view's header (`build-studio.tsx`, `data-testid="build-bridge"`), under the
heading and its note on results, and above the request box. Both places now say so. Section 3 also records what the
review measured: K5 scrolls a new result to the top, which moves the sentence about 190 px above the visible area at
the moment a result arrives. The sentence is not moved: V5 replaces it with a real action, under the conversion rules
V5.0 sets.
