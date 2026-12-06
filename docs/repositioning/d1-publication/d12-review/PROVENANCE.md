# Provenance of this review

This folder is the independent designer-first review of D1.2, preserved unedited. Every file here except this one is
byte-identical to the review commit.

| | |
|---|---|
| Review | [REVIEW.md](REVIEW.md), with its 16 [screens/](screens/) |
| Reviewed head | `32489d9fc0f0c7b5cce152eb5ca4e1c8fe6b3c4f` (PR #165), base `3667e86635ba805a16138d20d648c5adff347a40` |
| CI on the reviewed head | Run [47538398137](https://github.com/aestheticfunction/dspack-studio/actions/runs/47538398137), `pull_request`, attempt 1: success |
| Review branch | `claude/af-composer-d1-critique-kt764z` |
| Review commit | `492111952317a569990a341ebf347823af1b31ee` (parent `2313862`; it adds only this folder) |
| Brought onto the D1.3a branch | `git show 4921119:<path>` for each of its 17 files, each checked against the commit's blob, then this file |
| Verdict | ACCEPT, accepted by the product owner |

The blobs, as `git hash-object` reports them here and `git rev-parse 4921119:<path>` in the review commit:

| File | Blob |
|---|---|
| `REVIEW.md` | `62a6cc84ff9b88609b39a3683b452b1c74c9c72a` |
| `screens/01-agents-not-asked-1280.jpg` | `c90934d48ac41e46859731c4c600c46c799888f0` |
| `screens/02-answer-full-key-1280.jpg` | `8f4f5f171f41f839fa0e0bd2a98eb2ffc80b7c8b` |
| `screens/03-find-only-screens-in-place-not-eligible.jpg` | `958646d5b7515b1d911f40f6fe5c43d181ea9a89` |
| `screens/04-v5-selected-not-reviewed-v4-still-offered-1280.jpg` | `5f14cd1c4dfa33d0f5773f54f8a582c2d534b132` |
| `screens/05-a2ui-1.0-nothing-offered-1280.jpg` | `60861bc71746980f7365e728a4eb186d8ca1c6ab` |
| `screens/06-asking-another-identity-1280.jpg` | `747281af9c71262cea43a1de10313cf9352b655a` |
| `screens/07-records-unreadable-answer-not-called-current-1280.jpg` | `d0376e73ec9256c7e5a6e03183fa030792f097f7` |
| `screens/08-lost-answer-earlier-one-dated-1280.jpg` | `312360cfe1a7a6c1c6f27b982b9f82e3294737c6` |
| `screens/09-demonstration-changed-nothing-shown-1280.jpg` | `35a2fe8c1087bdcb01c0d8eb806684837b82ff61` |
| `screens/10-opened-exactly-v5-from-agents-1440.jpg` | `bfad5426b04575c473ddce8e537963080bf23d6e` |
| `screens/11-different-v5-on-this-device-not-opened.jpg` | `cb77a390c2adade51355d8eada3e0baa45e1a225` |
| `screens/14-publish-dialog-observed-elsewhere.jpg` | `99d1caa4f26f177537a10a6c05640096b18a53e1` |
| `screens/15-records-and-answer-disagree-within-one-ask-1280.jpg` | `246b5946cd54e94f77e446e04e69992f98d11efb` |
| `screens/20-agents-820.jpg` | `b3c16430eba0d30002545b6f79e3854fed078ba5` |
| `screens/21-agents-390.jpg` | `36d2cc2efa345324e8e58d144b9f8742bc0b73ae` |
| `screens/21b-agents-390-task.jpg` | `c9f545d74eabb5c81987949d3ae5f1b81f3a63c0` |

The review was written in its own session by a different reviewer from the one who implemented D1.2. Its findings,
figures and judgments stand as written; they describe the reviewed head.

Two of the review's own statements are kept apart in the acceptance record, as the review keeps them apart: eight of
its nine source mutations (M1, M2 and M4 to M9) were run and caught by unit tests; the ninth (M3) was not caught by unit
tests, and the browser assertion that covers it was read, not run under the mutation.

What the owner decided, how D1.2 was integrated and verified in production, and how the review's refinements were
dispositioned are in [../d12/ACCEPTANCE.md](../d12/ACCEPTANCE.md).
