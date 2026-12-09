# V6.0: the owner's acceptance and the clarifications reconciled

The product owner accepted the V6.0 product direction and approved decisions O1 to O7. This record carries that
acceptance, the clarifications the owner asked to be reconciled before implementation, and where each was made. The
specification itself is [V6.0.md](V6.0.md). Its evidence is [EXPLORATION.md](EXPLORATION.md), [screens/](screens/),
[current/](current/) and [prototypes/](prototypes/).

## 1. The owner's decisions

| Decision | |
|---|---|
| V5's integration | Accepted ([../v5/ACCEPTANCE.md](../v5/ACCEPTANCE.md)) |
| V6.0 | **Accepted as the design baseline**: the specification, exploration and prototype evidence at `c74875d` on `claude/vibrant-shannon-v2fuf0`. V6 remains the last major visual milestone before capability expansion and Pilot A |
| O1 | A draft artboard with one Keep / Discard bar, and a contextual New… dialog |
| O2 | Make it my screen, keeping the example's provenance |
| O3 | Real governed component specimens, with honest Drawn, Wireframe and Gap states |
| O4 | "Rules" as the designer-facing name for Governance in the experimental Design system |
| O5 | The selected journey step remembered on the device only |
| O6 | Export moves into the project chip's popover |
| O7 | Five separately identifiable implementation pull requests |
| Integration of these documents | No separate CI cycle. They travel into V6a as separate documentation commits, with this record as their provenance |
| V6a | **Authorized**: the shared shell (section 4) |
| The sequence | V6a, V6b, V6c, V6d, V6e, then the close, as [V6.0.md](V6.0.md) section 17 proposed. Each increment is separately identifiable and needs acceptance before integration |
| Reviews | An independent review after V6b and at the close. The other increments take the owner's acceptance on their own verification evidence, unless a material architectural, accessibility, privacy or governance issue warrants one. No comprehensive review is commissioned automatically for small increments |
| V6e beside V6c | Allowed, without stacked branches: each from `main` |
| V5's workspace | Not reopened |

## 2. The clarifications, and where they were made

| Clarification | Where V6.0 now says it |
|---|---|
| **Relevance before completeness.** A suggested example must match; with none close enough the step waits and says why; no unrelated example is substituted; Change is easy | Section 4; section 1, V6-A3; criterion 5; test 5. What "closely enough" means is V6b's to define and test first: today's replay chooses by intent alone and has no closeness measure |
| A suggested example is clearly distinct from a screen made for the request | Section 4: "Suggested example · ‹system›" on the card, strip and Inspector, never a draft's outline |
| A selected worked example is an example, not a draft | Section 3.1 (Draft and Example rows); criterion 1 |
| **Make it my screen** makes a distinct, editable screen, leaves the example unchanged, and keeps the source's identity and ancestry through a reload | Section 4; criterion 5; test 5 |
| If the record cannot carry that provenance reliably, it is not silently left out: the bounded storage decision comes to the owner before any shared schema change | Section 4 (it replaces the earlier "the line is left out" rule) |
| **Specimens show what the project's catalog and renderer support.** Six source Button variants are never shown as six distinct treatments while the profile collapses them; the page may explain the mapping; F2 keeps them distinct later | Section 6 (the component page); criterion 10; tests 8 to 11. shadcn/ui's Button today draws three treatments for six variants, read from the profile |
| Counts and Drawn, Wireframe and Gap come from the actual project, not the prototype | Status line; section 6 (the toolbar); criterion 9 |
| **A refused draft** keeps every rendering, validation and privacy boundary; it is drawn only as far as the existing safe path permits, otherwise an honest refused or unavailable state; no gate is bypassed | Section 3.3; criterion 3; test 3 |
| New… keeps the request through generation, failure and cancellation | Section 3.4; new criterion 29; test 29 |
| Try again never silently destroys work when a request fails | Section 3.2 (Try again); section 3.1 (Draft, unavailable); criterion 29 |
| The sticky phone Keep bar never hides the artboard's content or a focused control | Section 12 (widths); criterion 25; tests 25 and 26 |
| Export stays easy to find by keyboard, pointer and touch | Section 9 (the chip's popover); criterion 18; tests 17 and 18 |
| Toasts never take focus and never hide an unresolved failure | Section 9 (the notice's kinds); criterion 17; tests 17 and 18 |
| A dialog's thumbnail cannot manage focus, run an action or cause any other side effect | Section 8, invariant 6; criterion 14; tests 14 and 15 |
| Move to step N and accessible Overview reordering approved; **Alt+← and Alt+→ dropped**, because they move through browser history | Section 10; section 12 (keyboard); section 1, V6-E1; criteria 21 and 22; tests 21 to 23. Overview's keyboard move starts from a Move control, so the arrow keys keep V5's meaning outside a move |
| The conversion's place is reserved in Reuse, with **no disabled or misleading control and no permanent copy about the unfinished feature** | Section 5 (the "comes later" line is removed); test 7 |

## 3. Every change to V6.0.md since the accepted baseline

All in [V6.0.md](V6.0.md); the baseline text is at `c74875d`.

| Section | Change |
|---|---|
| Status | Accepted; the baseline named; the prototypes' numbers said to be illustrative |
| 1 | V6-A3, V6-B2 and V6-E1 restated as above |
| 3.1 | Drafts come only from a model; an example is never a draft; an unavailable attempt keeps the earlier draft |
| 3.2 | Try again replaces a draft only when a new one arrives |
| 3.3 | A refused draft is drawn only as far as the existing path permits; no gate is bypassed |
| 3.4 | The request is never lost |
| 4 | Relevance before completeness; the distinct Suggested example; Make it my screen's provenance, and the owner's storage decision if it cannot be kept |
| 5 | No conversion control or copy |
| 6 | Counts computed from the project; one specimen per drawn treatment, naming the variants it stands for |
| 8 | Invariant 6 adds "no side effects" |
| 9 | Toasts never hide failures and never cover the Keep bar; failures are never toasts; Export stays discoverable |
| 10 | No Alt+arrow shortcuts; Overview's keyboard move starts from Move |
| 12 | The sticky Keep bar reserves its height and keeps focus clear; no browser-reserved shortcut |
| 13 | Criteria 1, 3, 5, 9, 10, 14, 17, 18, 21, 22 and 25 amended; criterion 29 added |
| 14 | Tests 3, 5, 7, 8 to 11, 14 and 15, 17 and 18, 21 to 23, and 25 and 26 amended; test 29 added |
| 15 | The owner's approval of O1 to O7 recorded |
| 17 | The sequence and the review policy as approved |

## 4. V6a, as authorized

The shared shell. Its record is [V6a.md](V6a.md).

- One shared Thumbnail across every existing thumbnail site, with whole-dialog fitting and honest states. Every
  existing thumbnail guarantee is kept, and later specimens and Agents cards reuse it rather than adding another.
- The notice's kinds and the transient confirmation.
- The project chip's details and Export.
- Heading and chrome simplification.
- Refinements R1 to R3.
- V5's performance thresholds and deterministic gates are unchanged.
- Focused failing-first tests, inspection in a real browser, representative screens, and the experimental, default
  and local artifact boundaries and governance behaviour verified.
- A draft pull request with exact-head CI, then a stop for acceptance.

## 5. What this acceptance does not authorize

- **C5c.** #176 stays a planning-only draft until its architectural acceptance. The authority's runtime version,
  the profile overlay, compatibility and the wire representations remain material decisions.
- **F2's implementation.** Its product direction stands; its technical design, the emitter release and the
  authority's toolchain pin transition need explicit authorization.
- **The conversion**, which follows V6 and F2.
- **Pilot A's save and restore**, which stays bounded and never transfers approval standing.
- These are prepared for one coordinated architectural acceptance at the appropriate checkpoint, not reopened during
  V6a.
- Model delegation, tooling installation, paid inference, participant recruitment, public activation of the
  experimental build, or an authority deployment.
- Any change to the unrelated staged files in the main checkout.

## 6. The roadmap

The three tracks are accepted in principle: Track A (Pilot A's prerequisites and designer evaluation), Track C
(capabilities, catalog expansion and portability) and Track B (live agents, the authority and Pilot B). Neither C5c,
catalog expansion nor repository import is a prerequisite for Pilot A. Astryx and shadcn/ui expansion, DSPack import
and export, and importing existing design-system repositories stay explicitly sequenced. After V6, no major visual
milestone begins without evidence from real users. The roadmap's text is on #176.
