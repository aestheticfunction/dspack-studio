# Provenance of this review

This folder is the targeted independent acceptance review of A1's correction batch (pull request #186 at `0256a79`),
preserved unedited. Every file here except this one is byte-identical to the review commit.

| | |
|---|---|
| Review | [REVIEW.md](REVIEW.md), with its 6 [screens/](screens/) and 35 files of [evidence/](evidence/): 19 raw outputs under `evidence/out/`, 15 scripts as `.txt` under `evidence/scripts/`, and `SHA256SUMS` |
| Reviewed head | #186 at `0256a79f91d29c214df69d549f8afb7f739d41a2`, on `main` at `e3160cfba05e0be3b3447b697389dc8dcfeed7ca`; CI run [48857924596](https://github.com/aestheticfunction/dspack-studio/actions/runs/48857924596) |
| Review branch | `claude/af-composer-d1-critique-kt764z` |
| Review commit | `25a7917d1f1bcc7e28b7bff72a5d55acab96e5b6` (parent `10de1f1`, the review of `14af99f`); it adds only this folder, 42 files, and changes nothing else |
| Brought onto #186's branch | `git checkout 25a7917 -- docs/repositioning/d1-publication/a1-c-a1-1-review`, then each of the 42 files checked against the review commit's blob (`git hash-object` against `git rev-parse 25a7917:<path>`): all equal. Then this file was added. It travels in the same push as the C-A1-2 correction |
| Verified | `sha256sum -c evidence/SHA256SUMS`, run in this folder: all 41 listed files match (the manifest lists every file but itself) |
| Decision | **Accepted** by the product owner. C-A1-1 is closed; structured provenance, replay attribution, exact model-context deduplication and mixed-version save reconciliation are accepted. One condition, C-A1-2 (the warning's visibility), is corrected on #186 before integration (see [../functional/A1.md](../functional/A1.md), section 15) and goes to a targeted acceptance. N-1 is accepted with one test and one line in the record; N-2 to N-5 stay nonblocking observations. #186 is not merged until the owner authorizes it |

## The ignored directory, checked

The repository's `.gitignore` ignores every directory named `out/` (its third line). That rule matches this review's
`evidence/out/` (`git check-ignore --no-index -v` names `.gitignore:3:out/`). Nothing was lost: the review commit holds
all 19 files under `evidence/out/`, `git checkout <commit> -- <folder>` writes and stages tracked files whatever the
ignore rules say, and `git diff --cached --name-only` listed all 42 files before the commit.

## The files here

The blobs, as `git hash-object` reports them here and `git rev-parse 25a7917:<path>` in the review commit:

| File | Blob |
|---|---|
| `REVIEW.md` | `98fe9156ee46bfd70557dca2b5bdcdf497a6cfa0` |
| `evidence/SHA256SUMS` | `a850fcda3ca6f19440d145793853146e42afdb8a` |
| `evidence/out/a1-agent-tests-head-and-14af99f.txt` | `0ba5345ad3bdbe1ecc4d3163316f3fd1ccb48f21` |
| `evidence/out/artifact-compare.txt` | `490a533674c2f6046fb5f7ba6f3281d773fc116d` |
| `evidence/out/boundaries-static.txt` | `7389c2656b974d63428c41cec2153a389a7248d8` |
| `evidence/out/ci-48857924596-extract.txt` | `c1b94f890ab98e78630d6cb92791b0cfce643377` |
| `evidence/out/failing-first-core-at-14af99f.txt` | `f735a57d647f849aa64a874416f92def16b1b370` |
| `evidence/out/p1-attribution-0256a79.txt` | `36576c98d7a1176b4d2be00cb6b79cc0e48ec118` |
| `evidence/out/p1-compare-14af99f-0256a79.txt` | `ce4fa35b091dc6c69eb096d0eefc422bad41297d` |
| `evidence/out/p10-marker.txt` | `95f331f0ba5fbcecbbe4bc28906a258ecbfecde8` |
| `evidence/out/p10b-line-breaks.txt` | `f54157ac8baed6941e16b07d86e50293b28202a1` |
| `evidence/out/p11-connected-14af99f-build-agent-0256a79.txt` | `eeaeae71af6ae1fbfba683f683c3898988fe7ad2` |
| `evidence/out/p11-connected-agent-0256a79.txt` | `6d8c24241b3b4b6f01c944baae7ffa203de8ca72` |
| `evidence/out/p11-connected-agent-e3160cf.txt` | `00e6cac4194a45ed8d8de56696891b72f587e4b4` |
| `evidence/out/p12-experimental-connected.txt` | `73383768a19bc7a36e2745f0cf354f24ef095d7f` |
| `evidence/out/p13-notice-in-view.txt` | `985eefca622a8653691603a253a2b877a76a0b87` |
| `evidence/out/p2-replay-ui-0256a79.txt` | `62c45f434f996d6cdb32b48391c8857b89db6337` |
| `evidence/out/p3-core-boundaries-0256a79.txt` | `c2d4710e39d8904f964d15d7c625c201c1fa6fbc` |
| `evidence/out/p5-agent-0256a79.txt` | `cd584189351fc3a5823b7437f9714c062872ad38` |
| `evidence/out/pr-evidence-compared.txt` | `639d95739a77a68b0f539913901efea09d0f8fc3` |
| `evidence/out/preserved-review-check.txt` | `82c2fcafa44ee1c36552bb277b1c3fd7a99bc88f` |
| `evidence/scripts/build.sh.txt` | `dcb41b07fb6f1b1ba64a0888e0403cb66d8616a7` |
| `evidence/scripts/compare-artifacts.cjs.txt` | `42de0588da7dcc54198ab27ddda1fd601a866c3a` |
| `evidence/scripts/lib.cjs.txt` | `cba225a9ecf75d01822d1246e1f5256a57cf3ce9` |
| `evidence/scripts/old-agent-adapter-14af99f.mts.txt` | `354268c225cec2aa11216741ca4561ef21d22d93` |
| `evidence/scripts/old-browser-adapter-14af99f.mts.txt` | `ade9baf7889e32c4d9e47bf7924ca2553088a46c` |
| `evidence/scripts/p1-attribution.mts.txt` | `51ad925ebd97cd9561de0831f3874294639d946b` |
| `evidence/scripts/p10-marker.mts.txt` | `ccfac94149838638e5ec9f51b6ffd8501553b6ba` |
| `evidence/scripts/p10b-line-breaks.cjs.txt` | `8e49ba17d6c716b11857508fc9efd53b80f66a6c` |
| `evidence/scripts/p11-connected.cjs.txt` | `ff4deffcc8329bfdc2b7a6426d036fe613b1ed13` |
| `evidence/scripts/p12-experimental-connected.cjs.txt` | `33d8a222b7b8eb999b0f15927838aa13a431f11d` |
| `evidence/scripts/p13-notice-in-view.cjs.txt` | `c112dde46b6ee0f399a53bcc3af09465d02e882d` |
| `evidence/scripts/p2-replay-ui.cjs.txt` | `ca908a6bb7a956da930576aa7c1c140299a7f83a` |
| `evidence/scripts/p3-core-boundaries.mts.txt` | `f481dee0e7d8efb2e87eac90711e1171d9d6d2ad` |
| `evidence/scripts/p5-agent.mts.txt` | `d7d3f51d878ffdefe7ee8db6b8fd1c237affc429` |
| `evidence/scripts/serve.mjs.txt` | `28694b670b28118b0ad8442f865ae769dc094869` |
| `screens/01-default-after-keep-warning-out-of-view-0256a79.png` | `fdd2fc809a50461ba58a90f1ffbdad0ca4123a85` |
| `screens/02-default-scrolled-to-top-warning-there-0256a79.png` | `47b60335304fbfb1782349f9df1b8944eaa7d317` |
| `screens/03-default-phone-after-keep-0256a79.png` | `70f0270ef59b983320d766dbb63d73a7be4bff20` |
| `screens/04-experimental-older-agent-no-warning-0256a79.png` | `808c4a4bae92f743ab0f7f86f0d4986cb6695141` |
| `screens/05-experimental-project-details-no-warning-0256a79.png` | `f1ceda09635a5e31b3c5be9b89e8df47dc25444e` |
| `screens/06-marker-edit-named-as-itself-0256a79.png` | `6c75383b87cc4479769ba8b0abc2a6b001a4b972` |
