# Provenance of this review

This folder is the final targeted independent acceptance review of C-A1-2 (pull request #186 at `7daa49f`),
preserved unedited. Every file here except this one is byte-identical to the review commit.

| | |
|---|---|
| Review | [REVIEW.md](REVIEW.md), with its 14 [screens/](screens/) and 37 files of [evidence/](evidence/): 26 raw outputs under `evidence/out/`, 10 scripts as `.txt` under `evidence/scripts/`, and `SHA256SUMS` |
| Reviewed head | #186 at `7daa49f13fa144d0d30c0926401324055c601793`, on `main` at `e3160cfba05e0be3b3447b697389dc8dcfeed7ca`; CI run [48892419001](https://github.com/aestheticfunction/dspack-studio/actions/runs/48892419001) |
| Review branch | `claude/af-composer-d1-critique-kt764z` |
| Review commit | `edb7d4becc27bf8687b9c559e0ddd8aa5952f013` (parent `25a7917`, the review of `0256a79`); it adds only this folder, 52 files, and changes nothing else |
| Brought onto the next PR's branch | `git checkout edb7d4b -- docs/repositioning/d1-publication/a1-c-a1-2-review`, then each of the 52 files checked against the review commit's blob (`git hash-object` against `git rev-parse edb7d4b:<path>`): all equal. Then this file was added. It travels with the next authorized PR (the Badge correction), not in a documentation-only CI cycle |
| Verified | `sha256sum -c evidence/SHA256SUMS`, run in this folder: all 51 listed files match (the manifest lists every file but itself) |
| Decision | **Accepted** by the product owner without conditions. C-A1-2 is closed and A1 is accepted in full. #186 merged at its accepted head by merge commit `7c57bcd72250fd8b07ab1c213f205fe8e27a0313`. The review's six refinements are recorded as nonblocking observations (O-1 to O-6 in [../functional/A1.md](../functional/A1.md), section 16); none is implemented |

## The ignored directory, checked

The repository's `.gitignore` ignores every directory named `out/` (its third line). That rule matches this review's
`evidence/out/` (`git check-ignore --no-index -v` names `.gitignore:3:out/`). Nothing was lost: the review commit holds
all 26 files under `evidence/out/`, `git checkout <commit> -- <folder>` writes and stages tracked files whatever the
ignore rules say, and `git diff --cached --name-only` listed all 52 files before the commit.

## The files here

The blobs, as `git hash-object` reports them here and `git rev-parse edb7d4b:<path>` in the review commit:

| File | Blob |
|---|---|
| `REVIEW.md` | `2f477faedd25ae4a2c71b1a57273f58f55a05aa3` |
| `evidence/SHA256SUMS` | `0bb6910c8b933450173cb24490d26022706159ec` |
| `evidence/out/artifact-compare.txt` | `15d6733243794a6df409f3ada16b794e88a71fbc` |
| `evidence/out/boundaries-static.txt` | `0ef18c4a5b6d8bb5c3d004fb20d0a631def13b78` |
| `evidence/out/ci-48892419001-extract.txt` | `089bd7355a72df37ecffe7f762984cc8e419bd3c` |
| `evidence/out/ci-step-isolation.txt` | `f9313f799ff0da08b51ea5087c8c41afe6db0cf0` |
| `evidence/out/n1-unit-test-at-head.txt` | `9775562e4cdb094b9a047574a70de9aa7a5c3625` |
| `evidence/out/new-tests-at-0256a79-failing-first.txt` | `9d8f4fc5a75f36d6112dc8fa07e49feb27e4fdc7` |
| `evidence/out/new-tests-at-7daa49f.txt` | `457c6d63e8894b446d0f1ff46085fc2bb2b5a59d` |
| `evidence/out/p11-connected-agent-7daa49f.txt` | `a41e34ee6b8623314d19bbfc823dd300d566bc4c` |
| `evidence/out/p11-connected-agent-e3160cf.txt` | `dcc33d7b1d301840a5a9529ef12fa6537a01306e` |
| `evidence/out/p14-default-asis-agent-7daa49f.txt` | `211b62a0d0c84199d1597a0e14c1373f521b5735` |
| `evidence/out/p14-default-asis-agent-e3160cf.txt` | `6c7edcc17c4fe9e41fa2149f86a5aab7a1bbc3fc` |
| `evidence/out/p14-default-drop-agent-7daa49f-check.txt` | `fde0145a757ec8bba45e3f97e6e1c8e5e64a187b` |
| `evidence/out/p14-default-drop-agent-7daa49f-second-check.txt` | `a3edffbf9e806b46956c1ed9c731a57dcbb6c9de` |
| `evidence/out/p14-default-drop-agent-7daa49f-sizes.txt` | `d853b7ef9a0cfb102d6f7b04219704b614c45b98` |
| `evidence/out/p15-exp-asis-agent-7daa49f.txt` | `62b32a6710ca6de6815966862062557ad76d573b` |
| `evidence/out/p15-exp-asis-agent-e3160cf.txt` | `7c74fc778b17455ffac091d7c60610a8df25ee61` |
| `evidence/out/p15-exp-drop-agent-7daa49f-persist-check.txt` | `80282ac3f646dad3a0b35aede7782d6dde31657f` |
| `evidence/out/p15-exp-drop-agent-7daa49f-sizes.txt` | `dfaa6ad975b95c14214fcdb218ccb69228ee21aa` |
| `evidence/out/p15-local-asis-agent-7daa49f.txt` | `53c76d8c371dab4ab6d41763d59242d4e89708fd` |
| `evidence/out/p15-local-asis-agent-e3160cf.txt` | `46f0baaafdb0d73a4f2cb3f2b9fe3a8c2662a65c` |
| `evidence/out/p15-local-drop-agent-7daa49f.txt` | `1f803f5d2b6015bcc60283f60a0ee1ac566ae995` |
| `evidence/out/p16-exp-toast-over-warning-narrow-desktop.txt` | `5e275b52e999aebeb27f325f094d4dd2e536cbc6` |
| `evidence/out/p16-exp-toast-over-warning.txt` | `bdcd2754ae6e0d49d3f3ef36de9d341d39ea70a4` |
| `evidence/out/p17-n1.txt` | `d8aee1da5208ab0380b422389ea688755b19d0cd` |
| `evidence/out/p18-exp-warning-with-keep-bar-and-failure.txt` | `30d22772eb100af0f1d2c6efb16f3620bb84dffc` |
| `evidence/out/preserved-review.txt` | `f5d90e76a1794f9c79f316a787a353a56ac5f8a4` |
| `evidence/scripts/build.sh.txt` | `396c2499628ba7aaa031759d7918ce71f3dcb42e` |
| `evidence/scripts/compare-artifacts.cjs.txt` | `42de0588da7dcc54198ab27ddda1fd601a866c3a` |
| `evidence/scripts/lib.cjs.txt` | `69406a0377441940413287063bd0fdf2b0403c69` |
| `evidence/scripts/p11-connected.cjs.txt` | `77f91c0216f2e78ecaef3b2c2db86d3bff79cccc` |
| `evidence/scripts/p14-default-warning.cjs.txt` | `49e30c1c6381b985a74b010ea97c9b60396ef7d0` |
| `evidence/scripts/p15-experimental-warning.cjs.txt` | `6440b6e43b416fb0d18182750394d2bedbacc178` |
| `evidence/scripts/p16-toast-over-warning.cjs.txt` | `df476ac9c914d9175cb684943fc900a3aae424b0` |
| `evidence/scripts/p17-n1.mts.txt` | `7599a33277647d31d2f5765a19aaf436bedcce7b` |
| `evidence/scripts/p18-warning-with-keep-bar-and-failure.cjs.txt` | `348048bdadfd6616c5430065c136bc472b583e79` |
| `evidence/scripts/serve.mjs.txt` | `28694b670b28118b0ad8442f865ae769dc094869` |
| `screens/01-default-1440x900-agent-e3160cf-warning-on-saved-line.png` | `f24466b49f38e952b2e33f5dcd2cc6bfe529816f` |
| `screens/02-default-390x844-agent-e3160cf-warning-on-saved-line.png` | `b2bdb9e8a766fa6cab1fd88793dd305ec4d25d8f` |
| `screens/03-default-320x568-agent-e3160cf-warning-on-saved-line.png` | `0d4a50ec2e6663bfce8a84bcf679ea138465c878` |
| `screens/04-default-1440x900-agent-e3160cf-after-check-what-was-saved.png` | `0d7f5b2fcc4a977b44917441243a05a0013446a8` |
| `screens/05-default-1440x900-agent-7daa49f-compatible-no-warning.png` | `872af098dca707812e6c27b39b9a97004f19e6d1` |
| `screens/06-experimental-1440x900-agent-e3160cf-toast-and-warning.png` | `0f917827af7ec1452ebbc153e718458440ac3c6f` |
| `screens/07-experimental-390x844-agent-e3160cf-toast-and-warning.png` | `c34952fa3556a0eb161c8852dc2b2873787f8051` |
| `screens/08-experimental-320x568-agent-e3160cf-toast-and-warning.png` | `e011079fecb4f0dfeb418ce6781e1fefbdeeb9c9` |
| `screens/09-experimental-640x512-agent-e3160cf-toast-and-warning.png` | `7b7d71bb99c296b8964faa98f9b62eeecce5be1c` |
| `screens/10-experimental-1440x900-agent-e3160cf-after-check-what-was-saved.png` | `46a7d2edd2dbca370fb8b1d4c687069b13b90844` |
| `screens/11-experimental-1440x900-agent-7daa49f-compatible-no-warning.png` | `a58886188fdfccd275c610de5d68f7fdd196f323` |
| `screens/12-local-only-390x844-agent-e3160cf-toast-and-warning.png` | `d97f59a7aa50141a427d93ff773ca76d46f19b8d` |
| `screens/13-experimental-900x700-toast-over-warning-edge.png` | `dfa847e8cb92c327db56c7f40e3388a787e7a6d8` |
| `screens/14-experimental-390x844-failure-notice-beside-warning.png` | `90a5b40a9ba7504166d02746f6950cec4df37f9f` |
