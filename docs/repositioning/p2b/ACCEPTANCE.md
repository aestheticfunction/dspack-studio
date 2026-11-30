# P2b: acceptance, merge and production verification

## The decision

- **P2b is accepted.** The product owner accepted it after an independent review and a follow-up review of its remediation (verdict: ACCEPT). That verdict satisfies the conditions set by the original review (ACCEPT WITH CONDITIONS, reviewed head `ec44df4`).
- **The findings are preserved.**
  - The original review's findings, and how each was resolved and verified, are in [REVIEW-REMEDIATION.md](REVIEW-REMEDIATION.md).
  - The follow-up review's residual findings are below.
- **Merged.** [aestheticfunction/dspack-studio#152](https://github.com/aestheticfunction/dspack-studio/pull/152) was merged at the independently reviewed head, under the owner's explicit authorization.
  - Reviewed head: `00c908d035383408ef34e9d4c800553d871e3cb2`.
  - Merge commit `f223ac88340bb4badf6aabc635f8f0ca0ca698ec`, a merge commit with parents `0a1c106` (main) and `00c908d`. Its tree is identical to the reviewed head's.

## Production verification (2026-11-30, 13:00 to 13:20 UTC)

The Worker rows describe the state at verification. What changed afterwards is in "Worker versions after the verification", below.

| Check | Result |
|---|---|
| Main CI on `f223ac8` | All green. Unit and typecheck pass; exhibit 106 passed, 4 skipped; Composer hosted/demo 50 of 50; agent mode 82 of 82; experimental (0.9.1 and 1.0) 344 of 344. |
| Workers Builds | Build `a6ac8c6d` for `f223ac8` produced Worker version `49664371` (number 375, uploaded 13:00:52 UTC, deployed 13:00:53 UTC). At verification it was both the active deployment (100%) and the latest upload. |
| `HOSTED_AI` | `"off"` on `49664371`, which at verification was both the active and the latest version (`BETA_OPERATOR_LOG` is `"off"` too). |
| Public hosted generation | Unavailable. `GET /api/models` returns `["scripted"]`; `POST /api/propose` returns 503 `unavailable`. The `production-hosted-ai-off` job confirmed this repeatedly over its watch. |
| Production serves the merged artifact | 22 of the 30 default-artifact files are byte-identical to a local build of the merged tree. The rest carry the build's own identity: the build-id directory, the HTML naming it, and entry chunks that differ only in two path-derived module ids and load the same lazy chunks. |
| Default artifact isolation | Clean of all 73 markers, the 17 P2b markers included, both locally and in every file production served. |
| A2UI 0.9.1 public default; experimental isolation | `composer-p2b-default.spec.ts`, run against production, passes: there is no version selector, Library or Corpus; the Spinner is drawn by wireframe; no native Spinner or Skeleton slot exists. |
| Production smoke | 32 of 33. The one failure, "first run ... loads clean", has exactly two causes, each accepted as a separate exception (below). |
| protocol-p0 on main | 28 pinned upstream files and the MCP schema verified. Controls hold in all six validators (catalog-schema, spec-runner, python-a2ui-core, web-core, dart-a2ui-lint, mcp-transport). `baseline.p2b.json` is unchanged. |

### Worker versions after the verification

- **The preview upload.** Pushing this acceptance record (`3fde00d`) to `claude/vibrant-shannon-v2fuf0` made the Workers Builds integration upload version `efe16287` (number 376, 13:21:43 UTC), under the branch's preview alias. It was not deployed.
  - From then on, `efe16287` was the latest upload, and `49664371` stayed the active deployment at 100%.
  - `HOSTED_AI` is `"off"` on both (`BETA_OPERATOR_LOG` is `"off"` on both too).
- **Later pushes.** Every later push to this branch, this record's own commits included, uploads another undeployed preview version, and none changes the active deployment. Production is the version the main branch's build deployed, `49664371`, until the next merge to main.

### Smoke-test exceptions for this deployment

The two exceptions are distinct, and neither widens the smoke test, which is unchanged.

1. **The analytics beacon: the accepted environmental exception.** This environment's network proxy blocks `static.cloudflareinsights.com`, so the Cloudflare analytics beacon fails to load (`ERR_TUNNEL_CONNECTION_FAILED`). It is a property of the environment, not of the deployment.
2. **`/favicon.ico` 404: accepted by the owner as a nonblocking exception for this deployment only.**
   - Production has no `/favicon.ico`. A browser requests it, and the 404 appears as a console error that the test's console filter cannot attribute, because the message carries no URL. The test's request filter already expects a favicon failure.
   - P2b does not touch icon serving.
   - Recorded for final release preparation (below).

## Accepted residual findings, by milestone

Recorded without reopening P2b.

| Finding | Where it is resolved |
|---|---|
| A refusal's text can contain client-supplied values (for example an unknown action field's name). | Server-side authorization: the server's refusals never echo client-supplied values. |
| The packaged approval identity is implicit: packaged approved definitions count as approved for 0.9.1 at generation 0. | Server-side authorization: the server authority requires exact immutable hashes and an explicit authorization record for every approval. |
| After the version-switch notice is dismissed, focus is not placed deliberately. | Final accessibility preparation. |
| The rendering comparison normalizes React `useId` values with a pattern (`«r…»`). | Final verification: compare in a way that does not depend on React's identifier format. |
| No manual screen-reader evaluation (NVDA, JAWS or VoiceOver) of native Spinner and Skeleton. | Required before the default build activates them. |
| The pinned upstream A2UI specification (`36725ee`) has not been re-verified against the latest upstream. | Required before any public A2UI 1.0 release claim. |
| Production serves no `/favicon.ico`, so the first-run smoke check sees a 404 console error (accepted as a nonblocking exception for this deployment only, distinct from the analytics-beacon exception). | Final release preparation: serve a favicon, or account for the request explicitly in the smoke test. |

With this acceptance the protocol modernization milestone is closed. The next milestone begins with a separately scoped S0 architecture planning session. Nothing server-side was implemented. No infrastructure was provisioned, no Cloudflare permission was changed, and hosted AI stays off.
