# Provenance of this review

This folder is the independent visual checkpoint review of V1 to V3 (pull request #167), preserved unedited. Every
file here except this one is byte-identical to the review commit.

| | |
|---|---|
| Review | [REVIEW.md](REVIEW.md), with its 26 [screens/](screens/) |
| Reviewed head | `df6e3f29887995a255d59ec4ed8ee5536c19cd75` (PR #167), base `62402e36003f39d299ad86342d4f6244812cb1e5` |
| CI on the reviewed head | Run [47681725837](https://github.com/aestheticfunction/dspack-studio/actions/runs/47681725837), `pull_request`: `test` and `protocol-p0` succeeded |
| Review branch | `claude/af-composer-d1-critique-kt764z` |
| Review commit | `f2ddd497651181d741bce0bf91b01f62985c2c28` (parent `5164661`; it adds only this folder) |
| Brought onto `main`'s line | `git show f2ddd49:<path>` for each of its 27 files, each checked against the commit's blob, then this file |
| Decision | **Accept with conditions** (C1 to C4, its section 5.2). Accepted by the product owner, who authorized the integration of #167 at the reviewed head, then V4.0 (the four conditions) and V4 |

The blobs, as `git hash-object` reports them here and `git rev-parse f2ddd49:<path>` in the review commit:

| File | Blob |
|---|---|
| `REVIEW.md` | `8e0f5e316c9367869ca4d51a8f9bfa23f65089b8` |
| `screens/01-projects-first-visit-1440.jpg` | `a9e137847f3c4a0725f6dd4f2bc67b3b9276ba52` |
| `screens/02-sample-at-rest-1440.jpg` | `19340a565814b2cad383fc858903243e5e00cb07` |
| `screens/03-sample-version-menu-1440.jpg` | `9f8d441d5a5cf3c2873cc8cb286192b6eed52853` |
| `screens/04-shadcn-draft-checks-pass-1440.jpg` | `380560e06f0502088f84a886ce83557f2bb84bc6` |
| `screens/05-status-opens-approval-1440.jpg` | `aa1bbd5bfed63d92c2ac768f98acbe14b1c76966` |
| `screens/06-shadcn-approved-1440.jpg` | `ee0d53d2dc6fac6352854ace6474dc735dbce68e` |
| `screens/07-approved-version-menu-1440.jpg` | `ccf52c976af7b7e3360783a165bbac102a440c3d` |
| `screens/08-withdraw-confirm-1440.jpg` | `f14f48c12c946902fb3314ae7612bb933d8169c2` |
| `screens/09-astryx-refused-1440.jpg` | `073c417551fcc09bb688c46316226fc0a6137171` |
| `screens/10-astryx-what-fails-1440.jpg` | `9d0ccb38ff758c008fdcca211fa54ee34dc2c194` |
| `screens/11-draft-1024-inspector-open.jpg` | `183ddd6993c479c344e7d395cd27be86d13f15d8` |
| `screens/12-local-connected-1440.jpg` | `6496ede276009bfa7064763c1a72a7ead5622048` |
| `screens/13-local-publish-panel-1440.jpg` | `e987a4b0a1d4159b8a5e2aeace53c7e8ae296773` |
| `screens/14-build-1440.jpg` | `fb86813bf17afd432c21d4bd076733e35c5334c7` |
| `screens/15-surfaces-1440.jpg` | `d1abc8a395801f3278eb0350bf425325a6fbfb34` |
| `screens/16-flows-1440.jpg` | `ba5aa4640fcce65e7111ae108b83b5cf0261cc96` |
| `screens/17-project-checks-1440.jpg` | `1efc63f973810e4454263e4c74e7f56354027147` |
| `screens/18-sample-agents-1440.jpg` | `12aa4694663838a3971c1d5fff570d1fc9f7edcf` |
| `screens/19-light-shadcn-draft-1440.jpg` | `5da26c2a9b4e0aebc5df255c423e53a8609cf278` |
| `screens/20-light-shadcn-approved-1280.jpg` | `a168fe721d3c93562230b4ca11c5576f9cc22dc6` |
| `screens/21-dark-shadcn-draft-1024.jpg` | `3a392a80c55a06e070e89134a3c23b937ff903e2` |
| `screens/22-light-astryx-refused-820.jpg` | `feaf4ad2a71907da5f035807786961a6d986e429` |
| `screens/23-dark-sample-390.jpg` | `79e4187982b0a6fd99511d8d9666e9a96a46b000` |
| `screens/24-light-shadcn-draft-390.jpg` | `9f98f9b8acfeb6a0ad87819d85d913aeded24a1c` |
| `screens/25-dark-astryx-refused-390.jpg` | `d3e2c0fbed003a7c8d22bd7e0ae3dbc0bdfec379` |
| `screens/26-local-connected-390.jpg` | `cee61962f78e8b7701789cd0ad8dd2b836428ad1` |

The review was written in its own session by a different reviewer from the one who implemented V1 to V3. Its
findings, figures and judgments stand as written; they describe the reviewed head, not anything built after it.

What the owner accepted from it, and how V1 to V3 were integrated and verified, is in
[../v1-v3/ACCEPTANCE.md](../v1-v3/ACCEPTANCE.md).
