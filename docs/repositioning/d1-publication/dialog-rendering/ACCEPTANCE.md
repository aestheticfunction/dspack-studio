# Dialog and button rendering: acceptance, integration and production verification

The dialog and button rendering correction (#178) was accepted by the product owner on the independent targeted
review ([../177-178-review/REVIEW.md](../177-178-review/REVIEW.md), section 3). It was merged after F1 (#177), at a
head that carries the review's condition, and verified on `main` and in production. This record carries the owner's
decisions, the merge, the verification and what is left for maintenance. The record of the correction itself is
[DIALOG.md](DIALOG.md), and F1's is [../f1/ACCEPTANCE.md](../f1/ACCEPTANCE.md).

## 1. The owner's decisions

| Decision | |
|---|---|
| #178 | **Accepted** at `056a275`, subject to the review's one condition on the record: DIALOG.md says the exhibit (`apps/web`) draws through the same registry, how its artifact changes, and that it deploys only by manual dispatch. Met in DIALOG.md sections 2.4 and 9 (`34942c5`) |
| Order | #177 first, then #178, brought up to date with `main` once. Both correction specs stay in the smoke configuration |
| F2, button emphasis | The owner's decisions are recorded in DIALOG.md section 4.1. Planning only: no F2 implementation has started |
| The review's five refinements | **Nonblocking maintenance** (section 4). No CI cycle is started for them alone |
| The exhibit | Not deployed separately. Its artifact changes as DIALOG.md section 9 says, and nothing a visitor sees changes |

## 2. Integration

| | |
|---|---|
| Brought up to date | `b56aca4` merged `main` (with #177, `9343c87`) into the correction. One line overlapped, in `playwright.composer-smoke.config.ts`; both specs were kept. `ee238dd` preserved the review, `34942c5` met its condition and recorded the F2 decisions, and `b1d6686` recorded F1's acceptance and production verification. All three are documentation only |
| Merged head | `b1d6686e6daaebac8f0c789cffdb3f8fc628da78`, pinned with `sha` on the merge call. Its code is the accepted head's, `056a275`, with `main` merged in |
| Exact-head CI on `b1d6686` | Run [48135150856](https://github.com/aestheticfunction/dspack-studio/actions/runs/48135150856): `test` and `protocol-p0` succeeded, none flaky. The smoke configuration passed 81 of 81, the 17 tests of the two correction specs (`composer-dialog-rendering.spec.ts`, 7, and `composer-canvas-containment.spec.ts`, 10) among them; the experimental suite 526 passed and 3 skipped; the local demonstration 56; the replay suite 109 passed and 4 skipped; agent mode 82. Workers Builds succeeded; `production-hosted-ai-off` is skipped on pull requests by design. The accepted head's run was 48098902826 |
| Merge | `e2ef6c780fb163e3cb423c98b0ddb2956eb6f432`, 2026-12-08 19:20 UTC, a merge commit. Its parents are `9343c87` (then `main`) and `b1d6686`; its tree is `b1d6686`'s (`aa0c21c`) |
| Automated review | None on #178 |

## 3. Verification on `main` and in production

**Main CI on the merge commit** (run [48140974091](https://github.com/aestheticfunction/dspack-studio/actions/runs/48140974091)):

| Job | Result |
|---|---|
| `test` | Succeeded, none flaky. Unit tests in every package; the replay suite 109 passed and 4 skipped; the smoke configuration 81 of 81, both correction specs among them; agent mode 82; the experimental suite 526 passed and 3 skipped; the local demonstration 56. The same counts as the merged head's run |
| `protocol-p0` | Succeeded: the historical A2UI protocol baselines are unchanged |
| `production-hosted-ai-off` | Succeeded |
| Workers Builds (`dspack-studio-composer`) | Succeeded |

**Production.** This is the normal automatic deployment of the default Composer. Every check was read-only.

| Check | Result |
|---|---|
| Deployment | One new deployment, `6fd95b80-3f01-42c3-9a63-6db94e35e39a` (2026-12-08 19:23 UTC), serving version `3e7a68b3-8691-48f6-bab5-43eb2030fa45` at 100%. The previous, `00f62f22-a4bc-4a0a-b1f5-e32d66afc927` (18:21 UTC, version `406de197`), was #177's. The version uploaded between them (`3a851f3f`, 18:53 UTC) is the preview upload of #178's branch and was never deployed |
| `HOSTED_AI` | `"off"` (plain text) on the active version, as is `BETA_OPERATOR_LOG` |
| Hosted generation | Unavailable. `/api/models` answers `{"models":["scripted"]}`; the smoke's hosted-generation checks passed |
| What production serves | The page's 15 references, then every file of a default build of the merge commit fetched from production ([evidence/17-production-served.txt](evidence/17-production-served.txt)). 22 files are byte-identical, among them the chunk that holds `DialogRender` and `ButtonRender` (`201.7f9e4e5bacbdea57.js`, 684,561 bytes), the three stylesheets, the webpack runtime and the six fonts. The three pages differ by the build id, and the files named by it are absent. `main-app` differs only in one build-dependent module id, and the page chunk loads the same module (46145) under the id 39060 rather than 68028: the build-dependent difference recorded since D1.1b, the same as at F1 |
| Default artifact | `check-default-artifact` on a default build of the merge commit: "30 files clean of 98 markers" |
| Markers in what production serves | Every script production serves, entry and on demand, scanned for the experimental markers: none |
| The correction in production | Both correction specs run read-only against the deployed site (configuration in [evidence/production-corrections.config.ts.txt](evidence/production-corrections.config.ts.txt)): 17 of 17 passed ([evidence/18-production-corrections.txt](evidence/18-production-corrections.txt)). The invitation dialog draws its trigger, description, close control and action, each named; Send invitations dispatches `send_invitations` and the close control dispatches nothing; Cancel and Escape close it and return focus to the trigger; a journey moves on through the dialog's own action; a button the catalog calls default is not drawn as the primary one; every button drawn differently keeps its text legible (axe color-contrast); the delete-project confirmation is unchanged. F1's ten containment checks pass alongside |
| A2UI 0.9.1 | Still the default. Production serves the default build of the merge commit, and the smoke's default-build checks passed |
| Isolation | The default and deployable experimental artifacts carry no runner marker; the local-only artifact carries all four and nothing deployed serves it (CI's isolation step on the merge commit; the scan above) |
| Production smoke | 31 passed, 1 failed: the clean-load test, with one console error, `net::ERR_TUNNEL_CONNECTION_FAILED` ([evidence/19-production-smoke.txt](evidence/19-production-smoke.txt)). Loading production in a browser here fails exactly two requests: the Cloudflare Web Analytics beacon (`static.cloudflareinsights.com`), which this session's egress proxy refuses, and the default build's probe of a local agent at `localhost:8787`, which the test expects. The beacon is the accepted environmental exception ([../d11b/ACCEPTANCE.md](../d11b/ACCEPTANCE.md), section 3), as at F1. Nothing was widened to hide it |
| No authority | No authority Worker (the account's scripts are `af-site`, `dspack-studio`, `dspack-studio-composer` and `regular-superhero`). No D1 database. No authority Durable Object namespace (the one namespace is `af-site`'s). No Workers route, and no custom domain for one: `composer.aesthetic-function.com` is the Composer Worker's, as before. The active version's bindings are `AI`, `ASSETS`, `BETA_OPERATOR_LOG`, `HOSTED_AI` and `PROPOSE_RATE_LIMIT`, as at F1 |

Nothing was changed in Cloudflare. The experimental build was not activated, and the exhibit was not deployed.

## 4. Nonblocking maintenance

DIALOG.md section 13 keeps the review's five refinements (M1 to M5) with where each goes. Two of them are for V5's
integration (#175), which verifies them on its own branch: focus after a journey step advances by keyboard (M2), and
Escape on the trigger of an open dialog in Walk through (M4). M5, the dialog 19 px wider than its frame at 320 px, is
contained by F1, merged first; #175's integration checks it again in its workspace. M1 belongs to F2's change set and
M3 to the shared thumbnail mechanism planned for V6.0.
