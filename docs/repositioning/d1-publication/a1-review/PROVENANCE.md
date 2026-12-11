# Provenance of this review

This folder is the focused independent acceptance review of A1, structured provenance (pull request #186), preserved
unedited. Every file here except this one is byte-identical to the review commit.

| | |
|---|---|
| Review | [REVIEW.md](REVIEW.md), with its 4 [screens/](screens/) and 37 files of [evidence/](evidence/): 23 raw outputs under `evidence/out/`, 13 scripts as `.txt` under `evidence/scripts/`, and `SHA256SUMS` |
| Reviewed head | #186 at `14af99fab1bb4681a99b44fe9adbd648c2c4da3f`, on `main` at `e3160cfba05e0be3b3447b697389dc8dcfeed7ca`; CI run [48822668527](https://github.com/aestheticfunction/dspack-studio/actions/runs/48822668527) |
| Review branch | `claude/af-composer-d1-critique-kt764z` |
| Review commit | `10de1f1108e7417b17b6646980066bbb938cd705` (parent `ea9319e`, the C-1 review); it adds only this folder, 42 files, and changes nothing else |
| Brought onto #186's branch | `git checkout 10de1f1 -- docs/repositioning/d1-publication/a1-review`, then each of the 42 files checked against the review commit's blob (`git hash-object` against `git rev-parse 10de1f1:<path>`): all equal. Then this file was added. It travels in the same push as the C-A1-1 correction |
| Verified | `sha256sum -c evidence/SHA256SUMS`, run in this folder: all 41 listed files match (the manifest lists every file but itself) |
| Decision | **Accepted** by the product owner, subject to closing the one condition, C-A1-1 (replay attribution). The owner also authorized the review's recommended warning for a connected agent that does not retain the record (section 3.4). Both are corrected on #186 (see [../functional/A1.md](../functional/A1.md), section 14) and go to a targeted independent acceptance. #186 is not merged until the owner authorizes it |

## The ignored directory, checked

The repository's `.gitignore` ignores every directory named `out/` (its third line). That rule matches this review's
`evidence/out/` (`git check-ignore --no-index -v` names `.gitignore:3:out/`). Nothing was lost: the review commit holds
all 23 files under `evidence/out/`, `git checkout <commit> -- <folder>` writes and stages tracked files whatever the
ignore rules say, and `git diff --cached --name-only` listed all 42 files before the commit.

## The files here

The blobs, as `git hash-object` reports them here and `git rev-parse 10de1f1:<path>` in the review commit:

| File | Blob |
|---|---|
| `REVIEW.md` | `5a5c059fa0ee7d6863ed503643ee7697990558dd` |
| `evidence/SHA256SUMS` | `72bc713dda9b767d6231745e26b54cea9a822df7` |
| `evidence/out/a1-specs-head-and-base.txt` | `2b7f7f79ff3e51ea414d14c9fe84d21823dd5e8d` |
| `evidence/out/artifact-compare.txt` | `d4b92c910c9f5eaa1300813990535c57e240fc1e` |
| `evidence/out/badge-in-examples.txt` | `1eb7ec7e6eda9e804b6609854c03d6570fa73c61` |
| `evidence/out/boundaries-static.txt` | `379c978a1f607f1735262caba9670116a680d950` |
| `evidence/out/ci-48822668527-extract.txt` | `55b7bdd1d9efe17883e9b6efdccb73976c84d31b` |
| `evidence/out/failing-first-agent-at-e3160cf.txt` | `eb56f1bfb6f8c6cdff186c60dd96a5534f10235a` |
| `evidence/out/failing-first-core-at-e3160cf.txt` | `de81fa537fa9628cbafca38632bf4b7f638f86ad` |
| `evidence/out/p1-attribution.txt` | `fa023d3c6938e9f0a92c9fb57ea8ad2f74e28f5f` |
| `evidence/out/p2-replay-ui-14af99f.txt` | `39116ce4d085a0c9a37bf04a882d59d53f619834` |
| `evidence/out/p2-replay-ui-e3160cf.txt` | `ad6185174d784455022c65ddf71d8d6e76512169` |
| `evidence/out/p3-core-boundaries.txt` | `c2d4710e39d8904f964d15d7c625c201c1fa6fbc` |
| `evidence/out/p4-workspace-14af99f.txt` | `5e815eca8ea4fce4a69ca30ea2340f906959c7bf` |
| `evidence/out/p4-workspace-context-e3160cf.txt` | `925e3b0976a1e4e2ac5fbd279d20ba63f2f8dd6a` |
| `evidence/out/p5-agent-14af99f.txt` | `03d2b06d08e3409b0bf96f327262848bd32ef363` |
| `evidence/out/p5-agent-e3160cf.txt` | `aa2219f262c632b411010b1fbb2db19a531fbe4c` |
| `evidence/out/p6-connected-agent-14af99f.txt` | `0f68d3005b224c4b7106669e4c9b29899483c137` |
| `evidence/out/p6-connected-agent-e3160cf.txt` | `4b5c66d602d4e9638d32b211aaf4f35c8114cb17` |
| `evidence/out/p7-export-import.txt` | `4a8bf9b2db11158252b3adddb25dc3e2071becb3` |
| `evidence/out/p7-exported-project.json` | `5c0fb45a4a98fba43fd94cd4c2316e2e4a936647` |
| `evidence/out/p8-source-changes.txt` | `940945469892338edfddf623e7b42fabac46b814` |
| `evidence/out/p9-older-editor.txt` | `cd7c0745025b61f599a3dd95a0111565cb5a189e` |
| `evidence/out/test-integrity.txt` | `64a0e553479247d00b90cdbcdb3da8e387a012c4` |
| `evidence/out/unit-tests-at-head.txt` | `4be2fa984e35c9a3d3f3b5462435fe7adc40e6bb` |
| `evidence/scripts/build.sh.txt` | `37aca2082c1f8ee1c19fc2fe88688a071ac1a6a1` |
| `evidence/scripts/compare-artifacts.cjs.txt` | `42de0588da7dcc54198ab27ddda1fd601a866c3a` |
| `evidence/scripts/lib.cjs.txt` | `a733af764ec60e45feefbe176a01c1df21458974` |
| `evidence/scripts/p1-attribution.mts.txt` | `51ad925ebd97cd9561de0831f3874294639d946b` |
| `evidence/scripts/p2-replay-ui.cjs.txt` | `94e50e6149e8255868267e1b7f2362f3e4050167` |
| `evidence/scripts/p3-core-boundaries.mts.txt` | `f481dee0e7d8efb2e87eac90711e1171d9d6d2ad` |
| `evidence/scripts/p4-workspace.cjs.txt` | `085069927e6d2f8aa2318afa0a9ef603528c77c1` |
| `evidence/scripts/p5-agent.mts.txt` | `d7d3f51d878ffdefe7ee8db6b8fd1c237affc429` |
| `evidence/scripts/p6-connected.cjs.txt` | `405c8742dbd0108e6e5a5e6875e3b8782fe8dc0b` |
| `evidence/scripts/p7-export-import.cjs.txt` | `410a4288f1c8c8509a742f90464b4666a81b7723` |
| `evidence/scripts/p8-source-changes.mts.txt` | `3c42ff7bed8a4127cf6a9ef9030a223b95440741` |
| `evidence/scripts/p9-older-editor.cjs.txt` | `41fbd4c59018f32873139bbb6c6cca557b169cad` |
| `evidence/scripts/serve.mjs.txt` | `28694b670b28118b0ad8442f865ae769dc094869` |
| `screens/01-marker-edit-named-after-sample-14af99f.png` | `d12e6f4a427aff49c451ec45b41b65b20c569159` |
| `screens/02-reworded-heading-named-as-itself-14af99f.png` | `7393fb43436efda4564bc661755fe551bdd1d2b6` |
| `screens/03-reworded-heading-named-after-sample-e3160cf.png` | `0c14b8e3dcf6cb1511a1f3b232344c770e7155b8` |
| `screens/04-inspector-14af99f.png` | `5f7c77a53acf0a8c06e7c9a9573c17d2a6114944` |
