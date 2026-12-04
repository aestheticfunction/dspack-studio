# Composer repositioning

Records for the repositioning of Composer from a governed static-surface workbench into an environment for authoring, governing, testing and publishing agent-ready compositions.

| Document | What it is |
|---|---|
| [R0-REVIEW.md](R0-REVIEW.md) | **Start here.** The independent review of R0, accepted by the owner with conditions: findings, the immutable-instance architecture, the canvas-first workspace, the A2UI 1.0 track, M1 to R1a, decisions and the remediation handoff |
| [R0-REPORT.md](R0-REPORT.md) | The M0 report: what was done, what was verified, what was still assumed. Corrections from the review are marked in place |
| [PROPOSAL.md](PROPOSAL.md) | The approved proposal (revision 2): assessment, strategy, architecture, UX, roadmap, decision analysis |
| [DECISIONS.md](DECISIONS.md) | The owner's decisions D1 to D16 with their conditions, the R0 decisions, and the decisions from the independent review |
| [adr/](adr/) | ADR drafts R1 to R4 |
| [BASELINE.md](BASELINE.md) | The deterministic baseline, run twice |
| [PROTOCOL.md](PROTOCOL.md) | Offline check of Composer's A2UI output against the upstream validator ([scripts](protocol-check/)) |
| [HOSTED-AI-AVAILABILITY.md](HOSTED-AI-AVAILABILITY.md) | Why production offers only demo replay |
| [EXAMPLE-INTEGRITY.md](EXAMPLE-INTEGRITY.md) | Replays saved under the wrong request: audit, detector, remedy |
| [M0-TRUST-FIXES.md](M0-TRUST-FIXES.md) | The four fixes and their pull requests |
| [INTEGRATION.md](INTEGRATION.md) | Combined verification of #113 to #117: dependencies, conflicts, merge order, results |
| [UX-EXPLORATION.md](UX-EXPLORATION.md) | Three workspace approaches compared ([clickable source](prototypes/composer-explorations.html)) |
| [prototypes/composer-workspace.html](prototypes/composer-workspace.html) | The approved direction: one canvas-first workspace, as a standalone design reference (not product code); what is real, simulated and staged is listed on the page |
| [LIVE-EVALUATION-PROPOSAL.md](LIVE-EVALUATION-PROPOSAL.md) | A costed pilot; nothing run |
| [ASTRYX-D5B.md](ASTRYX-D5B.md) | Astryx for the hotel vertical, and what a contract extension would take |
| [M1-SCOPE.md](M1-SCOPE.md) | M1 as updated at R0 (not authorized) |
| [M1-WORKSPACE.md](M1-WORKSPACE.md) | The M1 workspace: experimental storage, version coexistence and the Composition Library, with the review corrections |
| [DESIGNER-FIRST-PROPOSAL.md](DESIGNER-FIRST-PROPOSAL.md) | The designer-first refinement, approved; D0 implements it ([m1/d0/README.md](m1/d0/README.md), with the [usability script](m1/d0/USABILITY-SCRIPT.md)) |
| [THEME-INTEGRATION-PROPOSAL.md](THEME-INTEGRATION-PROPOSAL.md) | Workspace themes through the shared theme compiler: a plan, not authorized |
| [m1/authoring/README.md](m1/authoring/README.md) | Composition authoring A1 to A4: draft, edit, check, approve on this device; with the [authoring walkthrough](m1/authoring/AUTHORING-WALKTHROUGH.md) |
| [m1/appearance/README.md](m1/appearance/README.md) | Workspace appearances through the shared theme compiler (T1 to T4): Neutral dark, Neutral light, Custom and the workspace choices; the canvas unchanged |
| [m1/interaction/README.md](m1/interaction/README.md) | Interaction authoring: Structure, canvas selection, and what a person types and what pressing sends, on a draft |
| [m1/withdrawal/README.md](m1/withdrawal/README.md) | Approval withdrawal on this device (decision 34): withdraw and restore an approval without changing the definition |
| [m1/template/README.md](m1/template/README.md) | Visual template editing (B1 to B5): what elements show, identity, insert, move and remove, undo |
| [m1/promotion/README.md](m1/promotion/README.md) | Block promotion: a packaged block becomes a new draft composition; unresolved interactions block approval |
| [m1/safeguards/README.md](m1/safeguards/README.md) | Authorization and sensitive-data requirements before agent-facing discovery, with a narrow implementation |
| [m1/refinement/README.md](m1/refinement/README.md) | Professional authoring refinement: Structure rows and icons, the grouped toolbar, the component picker, side by side from 1280 px, version menu |
| [m1/states/README.md](m1/states/README.md) | State, transition and dialog authoring: states and conditions, what actions do, dialogs; the next-state proposal |
| [m1/transitions/README.md](m1/transitions/README.md) | Transition intent (schema 0.3): intended next states, state titles and descriptions, reachability evidence |
| [m1/discovery/README.md](m1/discovery/README.md) | Local agent-facing discovery: eligible exact versions, exact-version resolution, the eight demonstrations; the server-side authorization proposal |
| [m1/playground/README.md](m1/playground/README.md) | The Interactive Playground, refined after the independent review: declared tasks, a truthful start with the route to fixes, Conversation and Trace, Experience and Inspect with Test conditions, ended screens as records, private values cleared after use, the loop back to the Library |
| [s0/README.md](s0/README.md) | S0: the server-side authorization plan (architecture, threat model, data model, API, recovery, privacy, cost, increments S1 to S3), with its [runtime probe](s0/runtime-probe/README.md). Accepted 2026-11-30 with refinements (decisions 122 to 137); nothing implemented or provisioned |
| [s1a/README.md](s1a/README.md) | S1a: the engine in the Worker runtime (validators compiled at startup, results identical to Node), the authority's shared rules in composer-core, the permanent Worker-runtime test, and the startup gate, met after the gate preparation moved to build time. Accepted and merged 2026-12-01 (`f8355cd`) |
| [s1b/README.md](s1b/README.md) | S1b: the local server authority (Worker, one Durable Object per project, D1 directory, toolchain epochs), remediated after the independent security review ([review/REVIEW.md](s1b/review/REVIEW.md)) and accepted after its follow-up ([review/FOLLOW-UP.md](s1b/review/FOLLOW-UP.md)). Merged 2026-12-01 (`21fb2a2`, tree identical to the reviewed `c0a9dce`); decisions 138 to 150. Local only: not deployed or provisioned |
| [s1c/README.md](s1c/README.md) | S1c: publication (O5, AUTH-11) and scoped agent credentials (O13, ID-4, ID-7), the derived build identity, the enforced drain floor, the barrier and tenant-level build policy, and N4. Local only; decisions 151 to 159. **Accepted** and merged as `b547831` (decisions 160 to 165); the review, its probes and their provenance are in `s1c/review/` |
| [s2a/README.md](s2a/README.md) | S2a: the host's acceptance rules as pure functions (`judgeAction`, `judgeSettle`) and the task rules in composer-core (`@dspack-studio/composer-core/tasks`), behaviour identical; N8 disposition; goldens recorded before the extraction, host-versus-pure equivalence and failing-first evidence; decisions 166 to 170. **Accepted** and merged as `57bd911` (decisions 171 to 175); the review, its probes and their provenance are in `s2a/review/` |
| [s2b/README.md](s2b/README.md) | S2b: durable execution in the authority, local and synthetic: sessions, surfaces, tools, action acceptance, commitments with a business-operation lock, an execution outbox, synthetic adapters with recovery and reconciliation, a person's settlement, completeness from server records, and AG-UI delivery. Design recorded before implementation ([s2b/DESIGN.md](s2b/DESIGN.md)); decisions 176 to 187. Reviewed independently (CHANGES REQUIRED) and remediated ([s2b/remediation/README.md](s2b/remediation/README.md)); decisions 188 to 192. A draft; not deployed |
| [s3/README.md](s3/README.md) | S3: authenticated discovery of compositions and tasks, exact-reference checks and task readiness (`ready` apart from `executable`, which needs a reviewed confirmation contract), a read-only MCP endpoint (2026-07-28, stateless HTTP), and an independent agent with the upstream A2UI renderer that performed both tasks in both A2UI versions, as JSON and AG-UI. Transcripts validated by the official MCP, A2UI and AG-UI validators; upstream pins reverified ([s3/PINS.md](s3/PINS.md)); decisions 201 to 209. Independently reviewed: accepted with one readiness condition, preserved in [s3/review/](s3/review/) and corrected in [s3/remediation/README.md](s3/remediation/README.md) (decisions 210 to 212). The correction was accepted by a final diff-only review, preserved in [s3/final-review/](s3/final-review/); merged to `main` and verified in production, after a failed first build and the product owner's retry (section 19; decisions 213 to 215). The authority is not deployed |
