# V6 closure

**V6 is closed.** It was the final major visual milestone. The owner accepted V6 and the C-1 correction at
`c61a24bd4f0c4397cb123decaf7ff253fe858a75` with no remaining merge conditions; #185 merged as
`e3160cfba05e0be3b3447b697389dc8dcfeed7ca`, and the integration was verified on `main` and in production (section 3).

**No V7 is proposed.** Visual changes from here are driven by functional requirements or by what actual users show.
The functional roadmap that follows is [../functional/ROADMAP.md](../functional/ROADMAP.md).

---

## 1. What V6 was

V6 made Composer's experimental workspace one coherent creative application on V5's accepted journey model: a shared
shell and thumbnail, a creative path in Build, a visual Design system, the Sample's other destinations in the same
shell, long-journey organization, and a close that settled every carried item. Its specification and accepted design
baseline are [V6.0.md](V6.0.md); every acceptance is in [ACCEPTANCE.md](ACCEPTANCE.md).

All of it is in the **experimental** build, which is not publicly activated. The production default build's
application was unchanged by V6: each merge's check found what production serves identical to a clean local default
build of the merge apart from build-dependent ids and chunk names, and clean of every experimental and local-only
marker.

## 2. The increments

| Increment | PR | Accepted head | Exact-head CI | Merge | Independent review | Record |
|---|---|---|---|---|---|---|
| V6a, the shared shell | aestheticfunction/dspack-studio#179 | `efff42b` | 48244709248 | `82a0f39` | Not required | [V6a.md](V6a.md) |
| V6b, the creative path | aestheticfunction/dspack-studio#180 | `5884276` | 48401376086 | `28cf4cb` | `a688afc` ([../v6b-review/](../v6b-review/REVIEW.md)); M1 `6ca47fb` ([../v6b-m1-review/](../v6b-m1-review/REVIEW.md)) | [V6b.md](V6b.md) |
| B1, the compact toolbar | aestheticfunction/dspack-studio#181 | `4b1c4a9` | 48458109709 | `4b3d955` | Not required | [B1.md](B1.md) |
| V6c, Design system | aestheticfunction/dspack-studio#182 | `2bffb23` | 48580012185 | `bbffc92` | Not required; three owner checks | [V6c.md](V6c.md), [V6c-COVERAGE.md](V6c-COVERAGE.md) |
| V6d, Sample, Playground, Agents, Publish | aestheticfunction/dspack-studio#183 | `1d19e8f` | 48638558097 | `e256f46` | Not required | [V6d.md](V6d.md) |
| V6e, long journeys | aestheticfunction/dspack-studio#184 | `850db47` | 48665285319 | `ed8c481` | Not required | [V6e.md](V6e.md) |
| The V6 close, with C-1 | aestheticfunction/dspack-studio#185 | `c61a24b` | 48767502400 | `e3160cf` | Final `2efce6c` of `69183f4` ([../v6-final-review/](../v6-final-review/REVIEW.md)); C-1 `ea9319e` of `c61a24b` ([../v6-c1-review/](../v6-c1-review/REVIEW.md)) | [V6-CLOSE.md](V6-CLOSE.md), [V6-CLOSE-RECORD.md](V6-CLOSE-RECORD.md) |

Every review is preserved unedited with its evidence and a PROVENANCE.md, ignored `out/` directories included. The C-1
review was preserved after the merge, in the documentation increment that carries this page, so the accepted head did
not change to include it.

## 3. The integration, verified

The merge commit's tree, `71298f1a…`, is identical to the accepted head's.

**Main CI on the merge commit** (run [48789448679](https://github.com/aestheticfunction/dspack-studio/actions/runs/48789448679); excerpt in [evidence/v6-close-merge-main-ci.txt](evidence/v6-close-merge-main-ci.txt)):

| Job | Result |
|---|---|
| `test` | Succeeded, none flaky. Composer's unit tests 1,302; the authority 418 passed, 3 skipped; composer-core 949. The replay suite 109 passed, 4 skipped; the smoke configuration (the default build) 81 of 81; agent mode 82; the experimental suite 807 passed, 3 skipped; the local demonstration 59. `check-default-artifact`: "30 files clean of 98 markers"; the isolation step: the local-only artifact carries all four runner markers, the deployable experimental artifact none |
| `protocol-p0` | Succeeded |
| `production-hosted-ai-off` | Succeeded |
| Workers Builds (`dspack-studio-composer`) | Succeeded |
| The V5 budget | Counts exactly 6 / 12 and 6 / 20 mounted; stage elements 531 / 831 and 598 / 1,368, exactly the close's re-recorded baselines. Strip **1.02** and Overview **1.66**, both inside their watch ranges (section 7) |

**Production.** The normal automatic deployment of the default Composer. Every check was read-only; nothing was changed
in Cloudflare.

| Check | Result |
|---|---|
| Deployment | One new deployment, `e8e71dab-3e09-4180-bcb2-b49a889161e6` (2026-12-11 13:13 UTC), serving version `a346d589-9ccf-4bef-9f98-854e294ffb98` at 100%, triggered by its upload. The previous, `7f0be3c7`, was V6e's ([evidence/v6-close-merge-production-cloudflare.txt](evidence/v6-close-merge-production-cloudflare.txt)) |
| `HOSTED_AI` | `"off"` (plain text) on the active version, as is `BETA_OPERATOR_LOG` |
| Hosted generation | Unavailable: `/api/models` answers `{"models":["scripted"]}` |
| What production serves | 16 files compared with a default build of the merge commit's tree, built in a separate clean worktree: 13 byte-identical; the page differs by its per-build ids and the names of two chunks, the same files production has served since #182's merge ([evidence/v6-close-merge-production-served.txt](evidence/v6-close-merge-production-served.txt)) |
| Default artifact | "30 files clean of 98 markers" on the local default build; "16 files clean of 98 markers" over the files production serves |
| Local-only artifact | CI's isolation step on the merge commit, as above. Never deployed |
| Existing production corrections | F1's containment and #178's dialog and button rendering specs, read-only against the deployed site: 17 of 17 ([evidence/v6-close-merge-production-corrections.txt](evidence/v6-close-merge-production-corrections.txt)) |
| Production smoke | 31 passed, 1 failed: the clean-load test, with the Cloudflare Web Analytics beacon's `net::ERR_TUNNEL_CONNECTION_FAILED`, which this session's egress proxy refuses ([evidence/v6-close-merge-production-smoke.txt](evidence/v6-close-merge-production-smoke.txt)). The accepted environmental exception ([../d11b/ACCEPTANCE.md](../d11b/ACCEPTANCE.md), section 3); nothing was widened to hide it |
| No authority | No authority Worker (the scripts are `af-site`, `dspack-studio`, `dspack-studio-composer` and `regular-superhero`), no D1 database, no authority Durable Object namespace (the one namespace is `af-site`'s), no Workers route. The active version's bindings are `AI`, `ASSETS`, `BETA_OPERATOR_LOG`, `HOSTED_AI` and `PROPOSE_RATE_LIMIT` |
| Experimental workspace | Not activated: its deploy workflow is dispatch-only and was not run |

## 4. What a designer meets, in the experimental workspace

- **Projects** as the front door, with the Sample beside a designer's own projects; the project chip holds its details
  and Export.
- **Build:** a first visit that leads with describing a screen or journey when a model is connected, and with working
  examples when none is; the New… dialog; drafts on an artboard with one Keep and Discard bar; Try again that keeps
  every useful draft and never takes focus, text or scroll; refusals that say what is wrong and what to do; examples
  that are labelled as examples, with Make it my screen and Use in a journey.
- **Journeys** on V5's model (Overview, Storyboard, Screen, Outline, Walk through), with a compact toolbar, Move to
  step N, keyboard and pointer reordering in Overview, and the selected step remembered on this device.
- **Design system:** a gallery of real governed specimens, honest about Drawn, Wireframe and Gap; Rules and Checks in
  the designer's words, with the technical record one disclosure deeper.
- **Compositions** with the shared thumbnail; in the Sample, Playground, Agents and connected Publish (local-only) in
  the same shell.
- **Notices** that inform without covering actionable content or interrupting work.

## 5. Accepted limitations

From [V6-CLOSE-RECORD.md](V6-CLOSE-RECORD.md), section 9, and the owner's acceptances:

- **K**, the compact Keep bar: not done; accepted as a documented limitation, not to be redesigned.
- Checked in **Chromium only**, with **no screen reader**. Axe and live-region text assertions are not presented as
  screen-reader testing.
- A drag in Overview works with mouse and pen; on touch, the move is Move to….
- The remembered step and drafts are on this device only, by design.
- Tabs keeps its honest wireframe until native Tabs exists.
- A rule that applies to a whole category shows its general wording on a component's page.
- Hosted generation stays off in production; every model answer in the tests and screens is synthetic.
- **V6 closed with today's shadcn/ui buttons.** F2 was not merged before the close, so the closing screens show the
  emphasis production draws today ([../f2/F2.md](../f2/F2.md), section 9).

## 6. Observations carried forward

The final review's nine nonblocking observations, and one from the C-1 review. None is a condition; each is for user
evaluation or for the functional work that touches it.

| # | Observation | Goes to |
|---|---|---|
| N-1 | A notice can sit over the panel toggles | User evaluation |
| N-2 | Older wording remains in an own project's Compositions empty state and New composition: "older pages", "block" and "From a block", "Catalog or Governance" | The conversion (A3), which rewrites that entry point |
| N-3 | Connect and Repository are styled in upper case | User evaluation |
| N-4 | The Tooltip gap card speaks in catalog terms | Catalog expansion (Track C) |
| N-5 | Cancelling New composition from Reuse leaves focus on the page body | The conversion (A3), which replaces that action |
| N-6 | Out-of-catalog reply wording; a planner that names no purpose shows a default purpose | Model access (A7) and user evaluation |
| N-7 | "Not kept" appears in four places | User evaluation |
| N-8 | Walk through's heading reads "Step 1 of 6, · Step A" | Readiness verification (A8), with the VoiceOver script |
| N-9 | An own project has no route to Playground or Agents | **Elevated to a product requirement**: [../functional/PROJECT-AGENTS.md](../functional/PROJECT-AGENTS.md), roadmap step A5 |
| **N-10** | **Focus when a notice changes its dock.** When a notice joins the Keep bar while focus is inside the notice (its button), focus falls to the page body. The same happens at `69183f4`, before C-1's correction, so C-1 did not introduce it ([../v6-c1-review/REVIEW.md](../v6-c1-review/REVIEW.md), case I) | Readiness verification (A8): step 6.7 of the Safari script records what Safari does; a correction, if needed, with the next work that touches notices |

## 7. Performance

The V5 budget on the merge commit, measured against the close's re-recorded baselines (531 / 831 and 598 / 1,368, with
the 1.25 tolerance): row 8 of the performance watch ([V6.0.md](V6.0.md), section 16).

| Merge | Run | Strip | Overview | Counts | In range |
|---|---|---|---|---|---|
| `e3160cf` (#185, the V6 close) | 48789448679 | 1.02 | 1.66 | 6 / 12, 6 / 20; elements 531 / 831, 598 / 1,368 | Yes |

The watch continues for the remaining relevant merges from runs that happen anyway; no CI run is started for it. The
thresholds, the timing method and the exact mounted counts are unchanged.

## 8. Pilot A readiness

None of these is met yet, and none of the manual scripts has been run.

1. Structured provenance ([../functional/STRUCTURED-PROVENANCE.md](../functional/STRUCTURED-PROVENANCE.md)).
2. F2 and renderer fidelity ([../f2/F2.md](../f2/F2.md)).
3. Screen-to-composition conversion ([../v5/CONVERSION.md](../v5/CONVERSION.md)), central to the product proposition.
4. Save and restore ([../pilot-a/SAVE-AND-RESTORE.md](../pilot-a/SAVE-AND-RESTORE.md)).
5. Appropriate model access.
6. Real Safari, VoiceOver and iOS touch verification ([V6-SAFARI.md](V6-SAFARI.md), [V6-VOICEOVER.md](V6-VOICEOVER.md)),
   each run and recorded by a person; the storage observations recorded separately, over days.

The functional roadmap adds two steps the integrated code showed are needed: declaring data fields in compositions,
and an own project's Agents view. Both are explained in [../functional/ROADMAP.md](../functional/ROADMAP.md).

## 9. Boundaries kept

No paid inference, no authority deployment, no public activation of the experimental workspace, no participant
recruitment, no change to the authority, the runner, the contracts, the emitter or the pins. The local runner stayed
synthetic, loopback-only and undeployable. The unrelated staged changes in the main checkout were not touched.
