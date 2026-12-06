# D1 methodology record: gstack, pstack and tstack

**Revised after the independent critique** ([REVISION.md](REVISION.md)). The critique applied the same three collections at the same commits (its section 13). The rows below changed where it showed the first version applied a principle loosely: model-the-domain (one forced line where there are five machines), subtract-before-you-add (now the first increment, D1.1a) and the D1.0 scope (R25).

The owner asked for selective use of three published skill collections, read as instructions inside this session. Nothing was installed, no hook, integration or telemetry was set up, and no additional model call, subagent, council or paid inference was used. Every skill below was read from a clone at a recorded commit, in the session's scratch directory.

| Collection | Repository | Commit read |
|---|---|---|
| gstack | `github.com/garrytan/gstack` | `e4a69b0b52ec875c17594be28ec7e1a5fd8b0781` |
| pstack | `github.com/cursor/plugins`, folder `pstack` | `4d5593ed7f5d978ab643800443aad3d8c131d289` |
| tstack | `github.com/t3dotgg/tstack` | `11e37a74d0a6868c121cd0910ab2b3bd9873b92a` |

S0 recorded that tstack could not be read then. It can now; the commit above is what was read.

## Applied

| Skill | Collection | What was used | Where |
|---|---|---|---|
| `design-review` | gstack | First impression format; trunk test (six questions per screen); goodwill reservoir with its published weights; the audit checklist's categories (hierarchy, typography, spacing, interaction states, responsive, content). **Report-only**: its "then fixes them" half was not used | [AUDIT.md](AUDIT.md) sections 2, 4, 5 |
| `plan-design-review` | gstack | Its design principles (empty states are features, every screen has a hierarchy, edge cases are experiences, subtraction default, trust at the pixel level); the seven passes as rating dimensions (information architecture, interaction states, journey, AI-slop risk, design system, responsive and accessibility, unresolved decisions); the interaction-state table; the "decision needed / if deferred" table | AUDIT.md section 6; [WIREFRAMES.md](WIREFRAMES.md) state table; [PLAN.md](PLAN.md) owner decisions |
| `office-hours` | gstack | Phase 3, premise challenge (stated premises the owner can accept or reject); Phase 4, alternatives with the required minimal-viable, ideal and lateral options, each with effort, risk, pros, cons and reuse | [PRODUCT.md](PRODUCT.md) premises; [DIRECTION.md](DIRECTION.md) |
| `plan-ceo-review` | gstack | Read for scope posture only: it was used to test whether D1 should be larger, and the answer is recorded as rejected scope (a release system, certification in Composer) | DIRECTION.md, "Rejected" |
| `principle-experience-first` | pstack | Every control must be justified; tighten the core loop; prototype in throwaway HTML before production code | The recommendation; D1.1 is one loop |
| `principle-subtract-before-you-add` | pstack | Remove duplication before adding the publication surface. *Corrected (R25):* inside the experimental Library, the duplicated project navigation, banners, second scope label and overlapping status places go in D1.1a; in the default build, the separate cleanup (PD9) covers only the repeated banner, Preview and Flows, and engineering terms. Neither removes the default build's own navigation | PLAN.md, D1.1a and PD9 |
| `principle-boundary-discipline` | pstack | Authority stays at the server boundary: the interface shows server answers, it never computes eligibility or publication itself; browser-local state is never presented as server state | [PUBLICATION.md](PUBLICATION.md) rules |
| `principle-model-the-domain` | pstack | *Revised:* five small state machines joined by keys (content, checks, approval, publication, offer and task), not one forced line; the principle's own "do not force it" applies | PUBLICATION.md section 4 |
| `principle-sequence-verifiable-units` | pstack | D1.1 split into D1.1a (no authority) and D1.1b (local test authority), each ending in a state a designer can evaluate | PLAN.md section 2 |
| `principle-exhaust-the-design-space` | pstack | Three competing directions compared before one is chosen | DIRECTION.md |
| `in-your-own-words` | pstack | The product definition restates the goal in the designer's words before proposing anything | PRODUCT.md, section 1 |
| `file-pr` | tstack | Only its description rule: open with the problem in plain words, then the change, no inventory. Its rule to end with a model name was **not** followed: this repository's standing instruction forbids model identifiers in PRs | The draft PR |

## Inspected and deferred

| Skill | Collection | Why deferred |
|---|---|---|
| `design-shotgun`, `design-consultation`, `design-html` | gstack | They generate mockups or design systems through gstack's own designer binary and model calls. Not installed; paid inference is not authorized. The wireframes here are low-fidelity text instead |
| `plan-design-review` Step 0.5 (mockups) and per-issue questions | gstack | Mockups need the same binary. Its rule to ask the user once per issue and stop was replaced by the owner-decision list, because the owner asked for autonomous planning and a single checkpoint |
| `plan-design-review` "Design Outside Voices", `office-hours` Phase 3.5 | gstack | They call another model for a second opinion. Not authorized; the owner's next checkpoint is an independent design critique |
| `autoplan` | gstack | Runs several reviews in a pipeline with auto-decisions; the owner decides here |
| `plan-eng-review`, `spec` | gstack | Engineering and ticket planning. Due when the owner approves an increment, not before |
| `qa`, `devex-review`, `plan-devex-review` | gstack | QA fixes bugs (not authorized); developer experience is not D1's user |
| `ship`, `land-and-deploy`, `canary`, `review`, `document-release` and the rest | gstack | Release and engineering workflows; no implementation or release is authorized |
| `interrogate`, `arena`, `swarm` | pstack | Multi-model or parallel agents |
| `reframe` | pstack | Its method requires opening and confirming external links for 8 to 12 terms; the vocabulary decision is left to the owner and the design critique |
| `principle-attack-the-premise` | pstack | It applies after repeated failed fixes; none exist. The premise check itself was done with office-hours |
| `statechart` | pstack | Model-checks TLA+ or Lean; there is no formal model to check in a planning phase |
| `architect` | pstack | Types and module structure; implementation is not authorized |
| `council` | tstack | Three models from three providers: additional model calls |
| `babysit-pr`, `full-send`, `full-stop`, `takeover`, `sol-loop`, `modernize`, `leaving-pr-comments` | tstack | PR monitoring, release and code-modernization workflows. Not invoked because none is needed for planning |

## D1.3a

Read again from the same clones, at the same commits; nothing installed, no hook, telemetry, additional model call,
subagent, delegated reader, council or paid inference ([d13a/DESIGN.md](d13a/DESIGN.md), section 1).

| Skill | Collection | Where |
|---|---|---|
| `office-hours` | gstack | Premises checked against the code, and alternatives for navigation and for the sample's place (DESIGN sections 2 and 3) |
| `plan-design-review` | gstack | The seven passes over the design, "What already exists" and "Not in scope" (DESIGN sections 2 to 11) |
| `design-review` | gstack | After implementation, report only ([d13a/README.md](d13a/README.md)) |
| `principle-experience-first`, `principle-subtract-before-you-add`, `principle-model-the-domain`, `principle-boundary-discipline`, `principle-sequence-verifiable-units`, `principle-prove-it-works` | pstack | One context type decides storage, binding and features; no record format or migration that moves bytes; units in order, each verified in the real build (DESIGN sections 4, 5 and 10) |

## Where the methods disagreed with this project's rules

- gstack's reviews assume they may fix what they find and ask one question per issue. Here the owner asked for report-only work and a single decision point, so findings are reported and decisions are listed.
- gstack's checklist pushes toward a distinctive visual identity. Composer's typography (IBM Plex Sans and Mono, Oswald for headings) and Astryx's rendering come from the shared themes, which the owner asked to keep unless a problem is demonstrated. None was, so no visual change is proposed.
- tstack's `file-pr` asks for the model's name in the PR description; this repository forbids model identifiers in PRs, commits and code.

## Disclosure carried from the critique

The critique reports that its session started eight read-only reader passes of the same model, early in its review, to gather quotations from the repository; seven reported, the eighth was stopped; they formed no part of the design position, and the reviewer re-checked the claims the major findings rest on ([REVISION.md](REVISION.md), section 1). The owner accepted the critique with that disclosure. From here on, no additional model calls or delegated subagents are authorized (decision 219), and this revision used none.
