# Provenance of this review

This folder is the final independent review of the D1.3a remediation, with its visual-direction critique, preserved
unedited. Every file here except this one is byte-identical to the review commit.

| | |
|---|---|
| Review | [REVIEW.md](REVIEW.md), with its 17 [screens/](screens/) |
| Reviewed head | `c53edeba2bf21a52c0cba26bcd655dcdf258352d` (PR #166), base `c8039f6b6e12f531ade96b605b7d374f71b464c6` |
| CI on the reviewed head | Run [47610566476](https://github.com/aestheticfunction/dspack-studio/actions/runs/47610566476), `pull_request`: `test` and `protocol-p0` succeeded |
| Review branch | `claude/af-composer-d1-critique-kt764z` |
| Review commit | `5164661c4d8d3f3c037ecaac1068c0441091fb98` (parent `d0a1cd3`; it adds only this folder) |
| Brought onto `main`'s line | `git show 5164661:<path>` for each of its 18 files, each checked against the commit's blob, then this file |
| Decisions | A. D1.3a remediation: **ACCEPT**. B. Visual direction: Direction B, incrementally, with the adjustments of its section B6. Both accepted by the product owner in "D1.3a final acceptance and visual foundations V1–V3" |

The blobs, as `git hash-object` reports them here and `git rev-parse 5164661:<path>` in the review commit:

| File | Blob |
|---|---|
| `REVIEW.md` | `5a3106792318c1748461a81de28ccfbb4deede4a` |
| `screens/r01-c1-purpose-required-1440.jpg` | `c4920ade1335c95d0051383027c31b71033049f0` |
| `screens/r02-c3-promotion-report-1440.jpg` | `d308b115c9673859a8d7eb2723393fb1db3efa53` |
| `screens/r03-c2-remove-them-done-1440.jpg` | `11f465c91572b8e5f7ad632ba6b69e0b1b0729ba` |
| `screens/r04-c4-approve-in-a-project-1440.jpg` | `4769726265d391efad15be32f31475631421f386` |
| `screens/r05-c5-text-edited-1440.jpg` | `224fd8d0674622bffc7cead98f04634129910d53` |
| `screens/r06-c6-wireframes-light-workspace-1440.jpg` | `cafa28b940ab58c4bfdf17fb182d3e25d55540dd` |
| `screens/r07-c6-wireframes-dark-workspace-1440.jpg` | `d9228e84324065f0ddc92dfb0cb26a2cdd75ed0a` |
| `screens/v01-current-editor-1440.jpg` | `f86a25eb5718a013ff001ff3ad72aadd62baff5c` |
| `screens/v02-current-editor-820.jpg` | `fff516f5d9da1ddc89d03e27e2d717dd87117bd0` |
| `screens/v03-prototype-a-one-bar-1440.jpg` | `2685c860ec618246931867a6debfc6939af18c25` |
| `screens/v04-prototype-b-gallery-1440.jpg` | `0c65fe75ed15210592fdc2221e52c3a81b39a083` |
| `screens/v05-prototype-b-document-1440.jpg` | `86d0b46b449487711603b0c83c97ec532b82d175` |
| `screens/v06-prototype-b-document-820.jpg` | `b2c34b06b5c963144ceabe7e1383f2e05e9d17ce` |
| `screens/v07-prototype-b-document-390.jpg` | `bf8844d6ab6b137cc603347e82149320afeabd2c` |
| `screens/v08-prototype-b-gallery-390.jpg` | `19a143d93d8ef71c64a27c81d0cd558609fd088d` |
| `screens/v09-prototype-bar-1366-long-name-overlap.jpg` | `c475d37fa728933d7f2b55cbea2121ab02865668` |
| `screens/v10-prototype-bar-390-current-destination-hidden.jpg` | `7b5f49958bbaeddefab37aa1f759b7d41a028822` |

The review was written in its own session by a different reviewer from the one who implemented D1.3a and its
remediation. Its findings, figures and judgments stand as written; they describe the reviewed head and the static
prototypes, not anything built after them.

What the owner accepted from it, and how D1.3a was integrated and verified, is in
[../d13a/ACCEPTANCE.md](../d13a/ACCEPTANCE.md).
