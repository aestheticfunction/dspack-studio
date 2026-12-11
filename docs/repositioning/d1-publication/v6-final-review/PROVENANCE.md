# Provenance of this review

This folder is the independent final product and design review of V6 (pull request #185, the V6 close), preserved
unedited. Every file here except this one is byte-identical to the review commit.

| | |
|---|---|
| Review | [REVIEW.md](REVIEW.md), with its 34 [screens/](screens/) (28 captures and six contact sheets) and 57 files of [evidence/](evidence/): 30 raw outputs under `evidence/out/`, 26 scripts as `.txt` under `evidence/scripts/`, and `SHA256SUMS` |
| Reviewed head | #185 at `69183f474eafaeeba11b032206e9c41ceb050a62`, on `main` at `ed8c481930110d7276941330a884d2a3412465d4`; CI run [48714068132](https://github.com/aestheticfunction/dspack-studio/actions/runs/48714068132) |
| Review branch | `claude/af-composer-d1-critique-kt764z` |
| Review commit | `2efce6c2d6df77109d4eb95a1fea285b3fccc857` (parent `bace600`, the recovered evidence of the two earlier V6b reviews); it adds only this folder, 92 files, and changes nothing else |
| Brought onto #185's branch | `git checkout 2efce6c -- docs/repositioning/d1-publication/v6-final-review` on the close's branch at `69183f4`, then each of the 92 files checked against the review commit's blob (`git hash-object` against `git rev-parse 2efce6c:<path>`): all equal. Then this file was added. It travels in the same push as the C-1 correction, as the owner directed |
| Verified | `sha256sum -c evidence/SHA256SUMS`, run in this folder: all 91 listed files match (the manifest lists every file but itself). The manifest's blob is the review commit's |
| Decision | **The verdict and product assessment are accepted** by the product owner. The one bounded condition, C-1, is corrected on #185 (see [../v6/V6-CLOSE-RECORD.md](../v6/V6-CLOSE-RECORD.md), section C-1) and goes to a targeted independent acceptance. K is accepted as a documented limitation; N-1 to N-9 are kept as nonblocking observations; the review's additions to the manual scripts are made ([../v6/V6-SAFARI.md](../v6/V6-SAFARI.md), [../v6/V6-VOICEOVER.md](../v6/V6-VOICEOVER.md)). #185 is not merged until the owner authorizes it |

## The ignored directory, checked

The repository's `.gitignore` ignores every directory named `out/` (its third line, for Next.js's build output). That
rule matches this review's `evidence/out/` (`git check-ignore --no-index -v` names `.gitignore:3:out/`), and it is how
two earlier reviews lost their raw outputs (see [../v6b-review/PROVENANCE.md](../v6b-review/PROVENANCE.md)).

Here nothing was lost. The review commit itself holds all 30 files under `evidence/out/` (`git ls-tree 2efce6c`), and
`git checkout <commit> -- <folder>` writes and stages a tracked file whatever the ignore rules say: `git diff --cached
--name-only` listed all 92 files before the commit, and `git ls-files` lists them after it. A plain `git add` of
new files under `evidence/out/` would have passed over them without a warning.

## The files here

The blobs, as `git hash-object` reports them here and `git rev-parse 2efce6c:<path>` in the review commit:

| File | Blob |
|---|---|
| `REVIEW.md` | `d7af5eac5c26139155bf53334b74730fe5581d09` |
| `evidence/SHA256SUMS` | `82455797af871e485649f8653b74162586f4a335` |
| `evidence/out/c1-a2.txt` | `8308fe4966817f0452ec3cffa7616fc7698d2646` |
| `evidence/out/c1-a3a4.txt` | `aed801a2384eba64847603ad056f242c1052f3a4` |
| `evidence/out/c1-rb.txt` | `86eba56e4160e936b05e7c391f85c4bf090b36ae` |
| `evidence/out/c10-c2-repository-base.txt` | `71b704aa4da000789aa659c5418cb1bad7f64cdc` |
| `evidence/out/c10-c2-repository.txt` | `a712506aee5e29249fa29b2029b26e7fc015601b` |
| `evidence/out/c11-small-checks.txt` | `0d97cb227f366ff5f29965ab8b56eecc292c60b2` |
| `evidence/out/c12-linger-first-path.txt` | `00401ae322172a15d3663025dc980f54ba2eb19f` |
| `evidence/out/c13-approval-to-eligibility.txt` | `63fa5c6e0edc806b54c4fdd623d877758f0b6e4b` |
| `evidence/out/c2-k-c1.txt` | `46919c371592e2b66d389a044b94cd729dcf1b20` |
| `evidence/out/c2-t.txt` | `2c1f3e639dbf464e644a2f567b15dae375db32dc` |
| `evidence/out/c2-u1.txt` | `a073adc4d08b73749b5db286edc11b36741e17df` |
| `evidence/out/c3-both.txt` | `a57ad5a5ce888271bf09b232ba05514c96939164` |
| `evidence/out/c3-toast-hold.txt` | `de46cc3c2c17a49ac16499ed9c5aac3c6a162a5b` |
| `evidence/out/c4-toast-linger.txt` | `d0c548b7dc7c96b6e0c84a380179475fe0d70936` |
| `evidence/out/c5-toast-follow.txt` | `05ddeb1440702f01b3fd742ab87806004bdbecfc` |
| `evidence/out/c6-toast-trigger.txt` | `2fe01ab21dad3f0ceb6149d437d7dfb4690b4fb6` |
| `evidence/out/c7-c1-reach.txt` | `be1e23f1f590f674bc5db91d7da05ac9d7e950ad` |
| `evidence/out/c8-unavailable.txt` | `060189a9ffae9fd329d58d106f76b31a00261a57` |
| `evidence/out/c9-a1-a5.txt` | `92b164125d96afde6afaa123265da09123cf73ea` |
| `evidence/out/c9-a2ui-1.0.txt` | `2cfe1d84e1047c30b7e4b2222b87219d3109cd12` |
| `evidence/out/ci-48714068132-extract.txt` | `4753731162059e3be352565ea40d568ef5ff55a4` |
| `evidence/out/close-spec-against-base-failed.txt` | `2ba03f6bd393f979f4333eb45f0671ddfb81004f` |
| `evidence/out/close-spec-against-base.txt` | `84efc73e678401b72b12f55da59becadace49e81` |
| `evidence/out/close-spec-all.txt` | `523105bedfba3247de58b1fc266ea1f3e840fdeb` |
| `evidence/out/default-artifact-compare.txt` | `db97c0190f2cb52fef25eec19c85afb06186c5f3` |
| `evidence/out/first-impression-notes.txt` | `a0806d41e84d7c668b81353b79cc60f0da0c2d41` |
| `evidence/out/v1-1024-light.txt` | `20af1c05fcef845ceb33be8866416dfc38f99672` |
| `evidence/out/v1-1440-light.txt` | `20af1c05fcef845ceb33be8866416dfc38f99672` |
| `evidence/out/v1-390-light.txt` | `7c3456a20a012bab8a8ac12960c17072d27e91a0` |
| `evidence/out/v1-820-dark.txt` | `d2f1797b77c1a505a469ea11ce674af46ae39e28` |
| `evidence/scripts/build.sh.txt` | `7380e8887db8939a0e783829d939182af1a7f711` |
| `evidence/scripts/c1.cjs.txt` | `47ecbe0a4efca84138e13927b078e11128cd12b1` |
| `evidence/scripts/c10.cjs.txt` | `5ad9647247f10756d56178b3d316f9382cf4fd80` |
| `evidence/scripts/c11.cjs.txt` | `2b0fa591b84d2c652325eae53f193256601eb8b0` |
| `evidence/scripts/c12.cjs.txt` | `c93164077bae77f82803bd53b5d3658bfacbe1ab` |
| `evidence/scripts/c13.cjs.txt` | `c87d7f050301b6c8e620a0e2505e5e5bd3ed69e1` |
| `evidence/scripts/c2.cjs.txt` | `38bcd8678d86f2935a3305db773943b0fef1af87` |
| `evidence/scripts/c3.cjs.txt` | `3073ce4712f5f5c323ca1443abdd09ab80b0b3da` |
| `evidence/scripts/c4.cjs.txt` | `73399a9eec41f6650e8cc710ea8ad2272493ba53` |
| `evidence/scripts/c5.cjs.txt` | `3e4568ecdd2ea67b9498051e8fed266cb5537223` |
| `evidence/scripts/c6.cjs.txt` | `25a5dc75ca4727eb83d39c90d17d7702de3312c4` |
| `evidence/scripts/c7.cjs.txt` | `e030a78a1a17a76b07d9aed1ed907e25ca68ba3b` |
| `evidence/scripts/c8.cjs.txt` | `7926986371a6f2f357f3e6ba451f7aad99c3bd97` |
| `evidence/scripts/c9.cjs.txt` | `47e09aa32709e878a67dbcb8d2ef171f1045564d` |
| `evidence/scripts/dump.cjs.txt` | `70041d5feb699ee0c53ec32291f1b59088cc0987` |
| `evidence/scripts/f01.cjs.txt` | `f8f8e88c52fce0435ebd4c45a6faa68427b616f5` |
| `evidence/scripts/f02.cjs.txt` | `351a4135df6623e3a1f67b17bdaa042657dc3b11` |
| `evidence/scripts/lib.cjs.txt` | `b96962270350d75670894ccdee21a8ce51012bcf` |
| `evidence/scripts/serve.mjs.txt` | `28694b670b28118b0ad8442f865ae769dc094869` |
| `evidence/scripts/v1.cjs.txt` | `4c9aa63106c08baada942854d66125fe4d4a8317` |
| `evidence/scripts/w1.cjs.txt` | `c346117659d0099e47651763d00e250a06260dfe` |
| `evidence/scripts/w2.cjs.txt` | `4a22eaa394d4a472ef049f7f54200c9f88e11d93` |
| `evidence/scripts/w3.cjs.txt` | `9d60ebed9e81dd4f40adf21d8bb0e03d07e2f25a` |
| `evidence/scripts/w4.cjs.txt` | `57152a1e1b82bc866a090d2a6c9fab5553b95f2c` |
| `evidence/scripts/w5.cjs.txt` | `4689543fc824cc04d26cc821056afb27a921bac9` |
| `evidence/scripts/w6.cjs.txt` | `af01bef5b825a59652696a845c03c46fc67eaeda` |
| `screens/01-landing-1440-dark.jpg` | `1c5beb172182cdb20b7089872ff530075834039b` |
| `screens/02-landing-390-light.jpg` | `515d6ac268cedbee5e0602821055ce42cb024fcd` |
| `screens/03-build-first-visit-no-model-1440-dark.jpg` | `fd55f3e437fa6db8eddfe3eed25d007214008a9f` |
| `screens/04-build-first-visit-model-1440-light.jpg` | `5540635789eb3f26396687b5094d4e3cabde7fe9` |
| `screens/05-build-first-visit-no-model-390-dark.jpg` | `de3e1cc3ea99eebd70db2558b675b2a7819660ff` |
| `screens/06-two-tries-1440-dark.jpg` | `e9d073651b7a2fddb8a273a78ead923d576d610d` |
| `screens/07-draft-1440-light.jpg` | `fca8f607a83348cac091297062ce9a6e0ace8e6c` |
| `screens/08-refused-rule-1440-dark.jpg` | `6058f89a5e467d90e51d9f3a7ed690c08a148609` |
| `screens/09-refused-not-drawn-1440-dark.jpg` | `a98a1401a5dce5898a092921ca2c9613648cd178` |
| `screens/10-unavailable-1440-dark.jpg` | `161b5d22d5316c5b95e1039161fa77932caf9e24` |
| `screens/11-not-drafted-1440-dark.jpg` | `c0d5fbbdcdfba5b4c5c6d81039d6e95f28dafdc4` |
| `screens/12-journey-storyboard-14-steps-1440-dark.jpg` | `88de0f8201ec8da7f8b869e1d3f1f53c70ba895a` |
| `screens/13-journey-overview-dragging-1440-dark.jpg` | `ec7d46223f410ce9455b7e42fb799cb690f7f64a` |
| `screens/14-walk-through-390-light.jpg` | `9cad961e98bd2fa42198489cd5af1f4b1c042cf8` |
| `screens/15-journey-storyboard-1024-light.jpg` | `42d3314fd783cb626e3ad5a01738945c706f9479` |
| `screens/16-design-system-1440-dark.jpg` | `9c40e78f7831a64857685d805a95e589a09536fc` |
| `screens/17-reuse-new-composition-1440-dark.jpg` | `398892bbe243a8a531fd3b7d4a43006c2a12be97` |
| `screens/18-compositions-withdraw-confirmation-1440-dark.jpg` | `d6fe9004234dca988872cf0fa03e0f16b54e596a` |
| `screens/19-agents-after-withdrawal-1440-dark.jpg` | `503d4ff2f72df9b1b8462f1a9ea22453945a634c` |
| `screens/20-playground-1440-light.jpg` | `fe641da3fd9cf6a6bc0b2be8ceb5dc5763b1dda0` |
| `screens/21-publish-tab-local-artifact-1440-dark.jpg` | `5f440a57b15f15ddbfa72e127768157e87bdffdc` |
| `screens/22-finding-kept-notice-lingers.png` | `c7d88e442b4eafe4f53d1169b8d40b97525647f1` |
| `screens/23-finding-opened-notice-lingers-refused-1440.jpg` | `b60289b6479aa78c0d5cbb38f49101d39a82d761` |
| `screens/24-keep-bar-short-windows-and-phone.jpg` | `1e7d6af66edbb246e2fac5d4b83f59b7910d80dd` |
| `screens/25-stage-keyboard-focus-1440.jpg` | `bec3e781a2665df379d67da88bb246a344e8ff5b` |
| `screens/26-repository-390-head.jpg` | `8b97407c5ac4da73fed1ed5b07cbb8a0f5587014` |
| `screens/27-repository-390-base.jpg` | `54d533835b553f050fc3da434130186cce3dc377` |
| `screens/28-connect-page-older-style-1440.jpg` | `30fbfa7569d1eb979404697eac2aa945784fef5f` |
| `screens/3x-sheet-1024-light.jpg` | `6bc9e6299f171e2c3295d4bba8cda818da8baa3c` |
| `screens/3x-sheet-1440-light.jpg` | `bc1a7281b0de36d264753ea0b8a9a4d73e876f92` |
| `screens/3x-sheet-390-light.jpg` | `8c1ec733bf3f32e655345bcb9b7b8a4bafdc111f` |
| `screens/3x-sheet-820-dark.jpg` | `40460b1218047682ccbef253c7db5c0c44b57710` |
| `screens/3y-sheet-implementation-screens-desktop.jpg` | `55333633c0a83032ac20100cf02c30509e9648f0` |
| `screens/3z-sheet-implementation-screens-phone.jpg` | `11ad38d00f734fed60d5d2f23c1ef3fb98a9687c` |
