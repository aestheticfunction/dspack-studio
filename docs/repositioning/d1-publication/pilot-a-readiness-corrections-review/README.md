# Independent acceptance review of the Pilot A readiness corrections (PR #206)

The review of candidate `50241c054f9b3752d9bcbfc434ee2ade2aa553f3` against `main` at `e6f30935deb5c6f1ae29f87bdfb0a55168fcc1dd`, made on 28 December 2026 and kept on its own documentation branch, apart from the candidate. **Disposition: ACCEPT.** The review, its findings and what it did not do are in [REVIEW.md](REVIEW.md).

Nothing here changes the candidate. This branch starts from `main` and adds this folder only; the candidate's own records (`functional/PILOT-A-READINESS-CORRECTIONS.md`, `pilot-a/ONE-TAB.md` and the rest) are named by path and are on the candidate, not on this branch. The probes were run from an untracked copy inside a scratch checkout of the candidate and are kept here as they were run.

| | |
|---|---|
| [REVIEW.md](REVIEW.md) | The disposition, the identities, each of the six review priorities, integrity and isolation, the findings by kind |
| [skills.md](skills.md) | gstack, pstack and tstack: the revisions read, the files' hashes, and what was applied |
| [ci/](ci/) | CI run 52216685161: `runs.txt` (both attempts, their jobs and steps, the artifact, what each checked out and counted), the `test` job's log of each attempt as GitHub served it, and the one file of the failure artifact (`artifact/error-context.md`) |
| [probes/](probes/) | `rp.cjs`, `xt.py`, `diffbox.py`: the real-pointer probe. `rv-readiness.spec.ts`: RV1 to RV4. `serve.mjs`, the two Playwright wrappers and the build script (as `.txt`). Paths in them are this session's |
| [outputs/pointer/](outputs/pointer/) | One file for each real-pointer run (build, place, A2UI version), `summary.txt`, and a capture of the shadcn/ui rule list open |
| [outputs/](outputs/) | The candidate's specs on this review's build; the same specs on `main` (failing first); RV1 to RV4 on both; the stored form compared; the two negative controls and the diffs as applied; guards, unit tests and type check; the diff's scope; the manifests; the default artifacts compared; the identities |
| [outputs/production/](outputs/production/) | Production read by GET: Cloudflare's deployments, versions and bindings; the served files against the record. The account id appears nowhere |
| `SHA256SUMS` | Every file here but itself |

## The probes, in one line each

| | |
|---|---|
| Pointer | Each of the two fields operated by a real pointer (X server, XTEST) in a headed browser: the Sample, an Astryx project and a shadcn/ui project, at A2UI 0.9.1 and 1.0, on the candidate; four of those on `main` |
| RV1 | Edits applied late: four choices made before any is applied; the last is shown and stored |
| RV2 | Keys other than the arrows: a letter, Home, End, PageUp, Alt+ArrowDown and Enter |
| RV3 | The stored form and an untouched draft's checks, `main` against the candidate |
| RV4 | What the inspector says of the shadcn/ui text field and Long text field, and what the canvas lets a person do to each |

## To run a probe again

Build the three artifacts of a commit in one folder (`probes/build-three.sh.txt`), serve one (`node probes/serve.mjs <artifact folder> <port>`), then:

- the pointer: `xvfb-run -a -s "-screen 0 1440x1000x24" node probes/rp.cjs <label> <port> <sample|astryx|shadcn> <0.9.1|1.0> <folder for captures>`
- RV1 to RV4: copy `probes/rv-readiness.spec.ts` into the build folder's `e2e/` and run Playwright with `probes/rv-probe.config.mts.txt` (`SPECS=rv-readiness.spec.ts WPORT=<port>`).

Chromium on Linux throughout. Every value is synthetic, in disposable browser contexts.
