# D1.1b: final acceptance, integration and production verification

**Accepted.** The product owner accepted the final independent diff-only review of the D1.1b remediation with its
verdict, ACCEPT ("Final D1.1b acceptance and bounded D1.2 implementation"). Blockers B1 to B4 are closed. No further
D1.1b review or remediation is required, and D1.1b is not reopened for the limitations below. The review is preserved
unedited in [../d11b-review/remediation-review/](../d11b-review/remediation-review/), with its provenance.

## 1. What the final review established

These are the review's own findings ([REVIEW.md](../d11b-review/remediation-review/REVIEW.md)), restated so that the
acceptance names what it rests on. They describe the accepted head, `63c5874`.

| Item | Finding |
|---|---|
| B1 to B4 | Each **closed**, independently, against the real runner. N1, N3, N4, N8, N12 and N15 done as authorized. No material merge blocker was demonstrated |
| B1, five multi-group cases | Publish to concierge-staging lost before and after forwarding; Stop lost before and after forwarding; Stop lost after forwarding with a new publication from another tab. Each "Check now" read the targeted record alone and said the current state in current-state words; each case sent exactly one write |
| One group named | The status sentence, its Stop publishing action and the dialog name the same group, the one asked most recently; no Stop beside the sentence where that group has not exactly one live record |
| Busy and unresolved writes | One unresolved write per version: every write control and handler refuses, reads stay allowed, nothing is queued. With a Publish held in flight for four seconds, one `POST publications` was sent |
| B2, session continuity | Reset, person switch, reload, A2UI switch, another version and back: across a reset or person switch the outcome stays unknown and nothing is read; across a reload in the same demonstration and person "Check now" settles it; no retry in any case |
| B3, private input | A masked private-input draft, at A2UI 0.9.1 and 1.0, is never offered Send or "Send as vN", and nothing is written or stored; the device approval and simulation still work |
| B4, protocol-specific discovery | "Offered" and the offered versions count an entry only for the A2UI version asked and the exact composition, number and hash. Five cases matched the raw discovery answer |
| N1, clipboard | Inside the harness frame, the approval request was copied and read back at the harness's top level; the frame may write to the clipboard, for the product's origin only, and may not read it |
| N12 | 160 session reads raced against 40 person switches: no answer paired one person's roles with another's name or generation, and none was `runner-unavailable` |
| Mutation controls | The reviewer applied four of the five unit-level mutations (audience, publication id, session, protocol filter) and saw each caught (2, 1, 2 and 2 tests). The fifth, the unmasked-only predicate, is caught by three browser tests only, which the reviewer accepted |
| The twelve-step journey | Completed against the corrected build, every step read back from the authority; only the corrected sentences differ; no session, act or settlement request |
| Exact-head CI | Run 47523344248: 43 local-runner browser tests, 936 Composer unit tests, 35 runner tests, authority 418 passed and 3 skipped, experimental browser suite 407 passed, the default artifact clean of 89 markers, the isolation check; interoperability, both protocol-validator steps and the conformance report succeeded |

### Accepted limitations, not blocking

The owner accepted these as they stand:

1. **Earlier-session markers can't be dismissed.** They stay listed for the life of the tab, bounded and truthful.
2. **Unresolved-write tracking is tab-scoped.** A second tab does not know about the first tab's unresolved write.
   Anything stronger is server-side idempotency, which is out of scope.
3. **At most 20 markers** are kept, the most recent.
4. **Malformed, hand-edited storage is not fully validated.** A restored marker's group is not shape-checked; it is not
   reachable through the product.
5. **The intermittent `withdrawal.test.ts` failure** is pre-existing; the test is unchanged.

**Future client hardening, recorded and not scheduled:** validating the shape of every restored marker (malformed
storage handling), and a control to dismiss an earlier-session marker. Neither is part of D1.2, and D1.1b is not
reopened for either.

## 2. Integration

| | |
|---|---|
| Pull request | #164, marked ready and merged with a merge commit, pinned to the accepted head (`sha` on the merge call) |
| Accepted head | `63c58745d91c0d0150bc6124351aa6a8f1a90982`, verified unchanged before merging, with its base `5bc4effff6858cde163fa9b6ff53efe43a3713ea` and its checks (run [47523344248](https://github.com/aestheticfunction/dspack-studio/actions/runs/47523344248)) |
| File scope | 131 files, as reviewed: `apps/composer` (18), `apps/composer-runner` (15), `apps/authority/test/boundaries.test.ts` (the one authorized allowlist test), `e2e/composer-local.spec.ts`, `playwright.composer-local.config.ts`, `.github/workflows/ci.yml`, `pnpm-lock.yaml`, and 93 under `docs/`. Nothing under `apps/authority/src` or `packages` |
| Merge commit | `3667e86635ba805a16138d20d648c5adff347a40`, parents `5bc4eff` and `63c5874`, merged 2026-12-05 14:28 UTC |
| Tree | `1d5a12e0513fc5819a6377bc9e67d0f9c696e8bb`, identical to the accepted head's tree: the merge added nothing |

## 3. Verification on `main` and in production

**Main CI on the merge commit** (run [47530701124](https://github.com/aestheticfunction/dspack-studio/actions/runs/47530701124)):

| Job | Result |
|---|---|
| `test` | Succeeded, with every count identical to the accepted head's run 47523344248 (only durations differ): the workspaces' unit tests (Composer 936, Composer core 937, the runner 35, authority 418 passed and 3 skipped, the interop suite then 4 of 4 under `S3_INTEROP=1`, and the rest), typecheck and builds, then the browser suites: default 106 passed and 4 skipped, Composer smoke 50, agent mode 82, experimental 407 passed and 3 skipped; the default artifact "30 files clean of 89 markers"; the isolation check "out-local carries all 4 runner markers; out-experimental carries none"; the local-runner suite 43 passed |
| `protocol-p0` | Succeeded: the historical A2UI protocol baselines are unchanged |
| `production-hosted-ai-off` | Succeeded |
| Workers Builds (`dspack-studio-composer`) | Succeeded |

**Production** (the normal automatic deployment of the default Composer; read-only checks):

| Check | Result |
|---|---|
| Deployment | One new deployment, `2c8163d0-a3b4-4781-a09e-7543577c4747` (2026-12-05 14:37 UTC), serving version `ea2a16c3-b339-4288-ac37-c815a73ad6b3` (number 451) at 100% |
| `HOSTED_AI` | `"off"` (plain text) on the active version, which is also the latest version |
| Hosted generation | Unavailable, as before: `production-hosted-ai-off` succeeded on the merge commit, and the smoke's hosted-generation checks passed |
| What production serves | Of the nine scripts and stylesheets the page loads, seven are byte-identical to a default build of the merged tree. The other two, the page chunk and `main-app`, differ only in build-dependent module ids (the page chunk loads the same module under id 39060 rather than 1833), and `index.html` only in those chunks' names and the build id. The default artifact check passes on that build: "30 files clean of 89 markers" |
| Markers in what production serves | None of the 89 default-artifact markers (86 literal strings and 3 block ids), the four runner markers among them, appears in the served page, its scripts or stylesheets |
| A2UI 0.9.1 | Still the default: the default build renders A2UI 0.9.1 alone (the A2UI version selector, a marker, is absent from what production serves; the smoke's default-build checks passed) |
| Historical protocol baselines | Unchanged: `protocol-p0` succeeded on the merge commit |
| Isolation | The default and deployable experimental artifacts carry no runner marker; the local-only artifact carries all four and is served by nothing deployed (CI's isolation step on the merge commit; the marker scan above) |
| Production smoke | 31 passed, 1 failed: the clean-load test, on one console error, `net::ERR_TUNNEL_CONNECTION_FAILED`. The only unexpected failed request is `static.cloudflareinsights.com`, the Cloudflare Web Analytics beacon, which this session's egress proxy refuses: the previously accepted environmental exception ([../d11a/ACCEPTANCE.md](../d11a/ACCEPTANCE.md), section 3). Nothing was widened to hide it |
| No authority | No authority Worker (the account's scripts are `af-site`, `dspack-studio`, `dspack-studio-composer` and `regular-superhero`); no D1 database; no authority Durable Object namespace (the one namespace is `af-site`'s); no route (every zone's Workers routes are empty) and no custom domain for one (the custom domains serve `af-site`, `dspack-studio-composer`, `dspack-studio` and `regular-superhero`); the Composer version's bindings are `AI`, `ASSETS`, `BETA_OPERATOR_LOG`, `HOSTED_AI` and `PROPOSE_RATE_LIMIT` |

Nothing was changed in Cloudflare.

## 4. What follows

The owner's decision authorized, conditionally on this verification, a bounded D1.2 on the existing local synthetic
authority. D1.2 began only after every check above passed. Its record is [../d12/README.md](../d12/README.md).
