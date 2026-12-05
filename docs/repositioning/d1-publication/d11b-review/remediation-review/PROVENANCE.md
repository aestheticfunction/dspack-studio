# Provenance of this review

This folder is the final independent review of the D1.1b remediation, preserved unedited. Every file here except
this one is byte-identical to the review commit.

| | |
|---|---|
| Review | [REVIEW.md](REVIEW.md), with its five [screens/](screens/) |
| Reviewed head | `63c58745d91c0d0150bc6124351aa6a8f1a90982` (PR #164), base `5bc4effff6858cde163fa9b6ff53efe43a3713ea` |
| CI on the reviewed head | Run [47523344248](https://github.com/aestheticfunction/dspack-studio/actions/runs/47523344248), attempt 1: `test` and `protocol-p0` succeeded |
| Previously reviewed head | `edc731dd176b3c2f9a5005b307a5b60c8a9174ce` (the review in the folder above, [../PROVENANCE.md](../PROVENANCE.md)) |
| Review branch | `claude/af-composer-d1-critique-kt764z` |
| Review commit | `2313862b67a1fbeeca8dfdb719cf13cbd0f6d171` (parent `6b545f7`; it adds only this folder) |
| Brought onto the D1.2 branch | `git show 2313862:<path>` for each of its six files, each checked against the commit's blob, then this file |
| Verdict | ACCEPT, accepted by the product owner |

The blobs, as `git hash-object` reports them here and `git rev-parse 2313862:<path>` in the review commit:

| File | Blob |
|---|---|
| `REVIEW.md` | `9570d18a192c83aac54bed27a5c6fedc851f38c5` |
| `screens/01-two-groups-named.png` | `dd802b92fcea25b86e29996552b0c820b025025f` |
| `screens/02-unresolved-write-guard.png` | `0b0fe069f2ae055a9f64b0f5a5085c2c662dfd51` |
| `screens/03-new-publish-after-reset.png` | `8b4a58ad57ad9d46b01a67431758a96940653f0e` |
| `screens/04-masked-draft-no-send.png` | `6aad7f275add3f0482ef99ea51a2f2cb708ac1fe` |
| `screens/05-not-offered-in-1.0.png` | `77c4dc8ad80f9c6fd11b0906b87276abc3d15378` |

The review was written in its own session by a different reviewer from the one who implemented D1.1b. Its findings,
figures and judgments stand as written; they describe the reviewed head.

What the owner decided, and how D1.1b was integrated and verified in production, is in
[../../d11b/ACCEPTANCE.md](../../d11b/ACCEPTANCE.md).
