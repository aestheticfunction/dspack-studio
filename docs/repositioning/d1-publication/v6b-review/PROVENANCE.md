# Provenance of this review

This folder is the independent acceptance review of V6b and the complete creative path (pull request #180), preserved
unedited. Every file here except this one is byte-identical to the review branch: the review commit's files, and
twenty-four output files the review session left out of that commit and added afterwards (`bace600`), each matching the
hash the review recorded.

| | |
|---|---|
| Review | [REVIEW.md](REVIEW.md), with its 48 [screens/](screens/) and 25 files of [evidence/](evidence/): the scripts used, as `.txt`, and `SHA256SUMS` |
| Reviewed head | #180 at `46318631308f6d7c26443c7021bd701e62d25ba5`, on `main` at `82a0f394dd885d973cabb143c1a1051b7becd1f9`; CI run [48334898225](https://github.com/aestheticfunction/dspack-studio/actions/runs/48334898225) |
| Review branch | `claude/af-composer-d1-critique-kt764z` |
| Review commit | `a688afc3c5f37aa03990281527c02a7c350d620b` (parent `f2a778a`, the targeted final acceptance of V5); it adds only this folder, 74 files |
| Brought onto #180's branch | `git checkout a688afc -- docs/repositioning/d1-publication/v6b-review` on `4631863`, each of the 74 files then checked against the commit's blob, then this file. It travels in a documentation commit of its own, before M1's correction |
| Decision | **Accepted with its stated conditions** by the product owner. M1 (what Try again repeats and replaces) and the retry's focus are corrected before integration, and their correction goes to a targeted independent acceptance. B1 (the phone toolbar, the review's revised option B) follows the merge and comes before V6c's feature work. B2 (structured provenance as `x-source`) is approved in direction and scheduled after V6, before conversion and Pilot A's save and restore. B3 to B6 and the review's refinements are closed before V6's final acceptance. The decisions are recorded in [../v6/ACCEPTANCE.md](../v6/ACCEPTANCE.md) |

## Recovered afterwards: the 24 output files

`evidence/SHA256SUMS` lists 96 files. Seventy-two were committed with the review; the other 24, everything under
`evidence/out/`, were not: the repository's `.gitignore` ignores every directory named `out/` (its third line, for
Next.js's build output), so `git add` in the review session passed over them without a warning. The V5 final review
lost its output files the same way ([../v5-final-review/PROVENANCE.md](../v5-final-review/PROVENANCE.md)).

The review session added them, unchanged, in `bace600f9ba38988f7e08f4aa58c0665dd28444e` on the review branch (parent
`6ca47fb`, the targeted acceptance of M1). They were brought here with `git checkout bace600 -- <each file>` in the
documentation commit that preserved that targeted review, on the branch after #180's merge (`28cf4cb`). Each blob
equals `bace600`'s, and `sha256sum -c evidence/SHA256SUMS`, run in this folder, verifies all 96 files against the
manifest committed with the review (its blob is the same as in the review commit).

They are the raw output the review cites by name (`p10-draft-semantics.txt` for M1, `p19-mobile-chrome.txt` for B1,
and so on). Their recorded hashes:

| File | SHA-256 recorded in `evidence/SHA256SUMS` |
|---|---|
| `evidence/out/ci-48334898225-extract.txt` | `cb48074ba91791c5b7240063c589259d3545e3a93d22ba120ebe45a3f5a90ce4` |
| `evidence/out/isolation-default-artifact.txt` | `48fb6f1a2ed5f4c04230332a2c1945e2a7df3a4ef9d236cdc7df2d5721f1c143` |
| `evidence/out/local-v6b-a11y-specs.txt` | `93be8739f27e68e0356ccf13ba644b04f0a4bb27570ed5b614b9d376ccf4938c` |
| `evidence/out/p10-draft-semantics.txt` | `efea89f5591ad86deef4ee8063385f15358bf0707aa61255b42a752326c51c80` |
| `evidence/out/p11-arrival-leaving-requests.txt` | `d856e358b915d99f80d46cb890373d706fe2b3675eb5f4c9e69d9daf246ba35a` |
| `evidence/out/p12-deferred-focus.txt` | `2c075f24f772c75dfbca97cfb03cc9b266956e9ee28034af1af490ce311e2c90` |
| `evidence/out/p13-journey-model.txt` | `c6fac2b3842e274ac3455643902f13f1af6bfe51432b17e12399e34fb2b311f5` |
| `evidence/out/p14-step-drafting-fail2.txt` | `60efc4a1f5e4ec47cc1131c0b540a24a1127dccebd06880e8ffaa938c7ad58bc` |
| `evidence/out/p14-step-drafting-ok.txt` | `1b38dd2ed30692c732caa06735168dec816dbacb9aace4f433a423ce695e33da` |
| `evidence/out/p15-journey-nomodel-b.txt` | `127973aa963f9cf09c47c95095ff37c558027c9e6476fa6a26b73f3be710b450` |
| `evidence/out/p15-journey-nomodel.txt` | `f0cf321d96cc4493dc6d56798ab6c9ac9019b2b1c881fb270b2bdfebd41bf931` |
| `evidence/out/p16-used-in-reuse.txt` | `dfe508f2185a207d43d045d2e3ced78571b18a47aaaccca1c46074be97c6b847` |
| `evidence/out/p17-reuse-handoff.txt` | `7752366ed24f8cf02896855ed1c33c2bbdcc7b0ed1a9115263890d0f4024048b` |
| `evidence/out/p18-no-model-matching.txt` | `164b02222ee796118a9459e92ad13cbd4f945d2e52cb4c8706b454945dc1d881` |
| `evidence/out/p19-mobile-chrome.txt` | `c3e87edf6bf768a074c03c75a28e1fa57ce10e9844aa1838418cee51f57d3993` |
| `evidence/out/p20-keep-bar-astryx.txt` | `88ab57777c68a1e0e59a769c53dd848188714ef591ee9c44925c8231a9967cd2` |
| `evidence/out/p20-keep-bar-shadcn.txt` | `2680cf85f5504672ad068170ed4c8ed833e9cb8c17492e888a7188685d63e3cd` |
| `evidence/out/p21-provenance.txt` | `723ee78f95d4952fe05ab7f517662cabc8ec6fa6a9847c506f04f4782d424a0f` |
| `evidence/out/p22-model-context.txt` | `8f3abcb9e41912573018160e3fd0f4fef585e9f735fdb206ed1557e74af116ef` |
| `evidence/out/p23-visual-pass-light.txt` | `92bd30755edadb7575f243e17873c6271bd97ef4f641f2a665f0603e10161dc1` |
| `evidence/out/p23-visual-pass.txt` | `dd72110482a09ae68900eb9e85c320acd3a73fb8ee6e29de1a5c928b7ffad8d2` |
| `evidence/out/p24-stage-scroll-region-v5-vs-v6b.txt` | `3221bbcf27cdbe2579588ea3027a6b61aa00c595c4eed3ddca5a3d26ff010726` |
| `evidence/out/p25-both-a2ui-versions.txt` | `647adeb5bfb9e874a04d6f1c156c5cd6f7032947f6f3edf1cb39cf39d032f17c` |
| `evidence/out/p26-thumbnails.txt` | `5e1cf2de68c6aeaf19e151d4fef7b47ad10699f75cff6eb2ae9ce0ad30e17459` |

A review that keeps raw output beside its scripts should name that folder something other than `out`.

## The files here

The blobs, as `git hash-object` reports them here and `git rev-parse a688afc:<path>` in the review commit:

| File | Blob |
|---|---|
| `REVIEW.md` | `0d79ce52397278ce957b583d9fac10f5c5b9c343` |
| `evidence/SHA256SUMS` | `7e9ad95c1ab0e524b1a9190c203810519c873d41` |
| `evidence/scripts/build-all.sh.txt` | `4ae50a2fc8e49ed178012cc1007aed4117a06c75` |
| `evidence/scripts/f01.cjs.txt` | `ec977f0d59388fe01701bb77be95095d2fdeb296` |
| `evidence/scripts/f02.cjs.txt` | `37007096716e3fa684c1158ba2b832ae71150049` |
| `evidence/scripts/f03.cjs.txt` | `f4760d82d9746e72619d98ba052409f6e8b688b1` |
| `evidence/scripts/f04.cjs.txt` | `ad763d3a8afb199ddd682681bf4adfd72da52bbd` |
| `evidence/scripts/lib.cjs.txt` | `174b57bc36f473c4618750a2a3cc4b3fc569549f` |
| `evidence/scripts/p10.cjs.txt` | `adbe93aaf8e2d50d15041f9d8076cac2476cabb3` |
| `evidence/scripts/p11.cjs.txt` | `077b05510b43039dbbcdf5101a6c6204bb991c23` |
| `evidence/scripts/p12.cjs.txt` | `74282756da871716bae6c259b9f673c66953cc13` |
| `evidence/scripts/p13.cjs.txt` | `9be0265a7718ebfec9f5cd104e032f91ef00f307` |
| `evidence/scripts/p14.cjs.txt` | `90af9f44252c7b21cede56dd073189454f50d021` |
| `evidence/scripts/p15.cjs.txt` | `9ad8060b3c3afbd5494c5dbb01fb0abe485c4ea2` |
| `evidence/scripts/p16.cjs.txt` | `6137e949d916a58691f72e56be518d7129fb6450` |
| `evidence/scripts/p17.cjs.txt` | `5d3b1062a92616f199da5618b65d901b610044d2` |
| `evidence/scripts/p18.cjs.txt` | `79b615830f564a5dd72b60cb929b60aea2bcd55e` |
| `evidence/scripts/p19.cjs.txt` | `a1fa718a694555d607ce6157b00f3c3eeac473d3` |
| `evidence/scripts/p20.cjs.txt` | `275192c2c2434357ed64848bc5255a63d9a90940` |
| `evidence/scripts/p21.cjs.txt` | `0cc290add9a1a8e11b0f19488d95757d60c6499b` |
| `evidence/scripts/p22.cjs.txt` | `ce6ecdcbdd91c623a70f1c28ea5dbaa74696e26d` |
| `evidence/scripts/p23.cjs.txt` | `a1d68fbfba88e99d2f5d3eca9820010fca48c5fc` |
| `evidence/scripts/p24.cjs.txt` | `d211c4cdf38c25e3117f6de5909434e3a5cd83d9` |
| `evidence/scripts/p25.cjs.txt` | `789227630999c02bd7d4bc06c4ee2760703ded64` |
| `evidence/scripts/p26.cjs.txt` | `0386fba0c79111834954200b8219f05fc20f981a` |
| `evidence/scripts/serve.mjs.txt` | `28694b670b28118b0ad8442f865ae769dc094869` |
| `screens/f01-model-1440-5-build-scrolled.jpg` | `98559d36fc5f1243e8a645e8da44ac2cedfc59ba` |
| `screens/f01-nomodel-1440-3-build-first.jpg` | `3aaee069938f2e10a854b67e42dde5da51dcbfae` |
| `screens/f01-nomodel-390-3-build-first.jpg` | `2af857ceca724733db89855300b270758d05c2f4` |
| `screens/f02-nomodel-1440-01-example-open.jpg` | `536495c81ef5485894374880f11c57cc3a1d7b36` |
| `screens/f02-nomodel-1440-02-make-mine-ask.jpg` | `ab38d86dc15fa0617911acfc2a8751865d0a633b` |
| `screens/f02-nomodel-1440-03-make-mine-done.jpg` | `b54298dc11bc3ed115479726b8ccf7780f067b13` |
| `screens/f02-nomodel-1440-04-new-dialog.jpg` | `9198fd70107213dd6eb399c8c2bcfb83c0474ea4` |
| `screens/f02-nomodel-1440-05-ask-unrelated.jpg` | `e65d1341084ce08398713e4d01f54347615235c8` |
| `screens/f02-nomodel-1440-06-ask-close.jpg` | `578829584ef8f44a5a56f3225630fea4a25aa4e3` |
| `screens/f02-nomodel-1440-07-new-journey-dialog.jpg` | `5c32e7003405f84ef7c293c05ce75f2f874aa812` |
| `screens/f02-nomodel-1440-08-journey-outlined.jpg` | `41da00d38567f4429f31ee2c7a13c035a1dbca12` |
| `screens/f03-nomodel-outline-2.jpg` | `e79c4da2e4246481f4f25a458cadabbc68f46e21` |
| `screens/f04-model-1440-0.9.1-01-describe-dialog.jpg` | `96204540791416031df586e9fd1f2728970bb80c` |
| `screens/f04-model-1440-0.9.1-03-draft.jpg` | `459c01900d7753d4f8bbcd4b068c55753b41edbe` |
| `screens/f04-model-1440-0.9.1-05-change-done.jpg` | `688a869f3e34210a5d0b644f2521e276a9f5922b` |
| `screens/f04-model-1440-0.9.1-07-refused-emit.jpg` | `e922edaa220d140850a241e890dac33f27d8716d` |
| `screens/f04-model-1440-0.9.1-08-refused-rule.jpg` | `bfee502b9fe2ab8ab1e55ef65296b4a9fc62419e` |
| `screens/f04-model-390-0.9.1-03-draft.jpg` | `85ff21ef53bfc746677f2c79572cdefeba755b9b` |
| `screens/p10-a-retry-of-change.jpg` | `2f0e0a5e0666b1467fe2c3b3bd9b528efcf07759` |
| `screens/p10-c-passed-then-refused.jpg` | `9f568938ce769f8600bab4a8cc0ddcfd1ab4d9b7` |
| `screens/p10-e-duplicate-names.jpg` | `1cf07ea76022f5d379cf9532e6acb616976baf29` |
| `screens/p11-d-leaving.jpg` | `ce05415da35571659bb07aa39bfe593b23b626e9` |
| `screens/p13-journey-model-1440-02-outline.jpg` | `791053a45c6720bbd3a6b6e2e35cf5c9a2b61643` |
| `screens/p13-journey-model-1440-04-after-drafting.jpg` | `79f40d63b44c8edbbf8debafb356fd8562b9e096` |
| `screens/p13-journey-model-1440-07-journey.jpg` | `8354098db80f8f28fb5dcb8d5ff94c31a9bd396b` |
| `screens/p15-nomodel-1440-01-outline-from-list.jpg` | `bca7e03f568bf65d0fa55711ae51ed84f6a3cc7d` |
| `screens/p15-nomodel-1440-07-created.jpg` | `e7e6df3554dc5cfe5b4cc354757cc6a698266113` |
| `screens/p16-compositions-new.jpg` | `bd6de2f7baedf75f71e1705de235dc659bf3ab89` |
| `screens/p16-copy-reuse.jpg` | `b9d93f0c61cbc05bb9322ced2cda5612f6250a8f` |
| `screens/p16-used-in-example.jpg` | `2c9582788b89cee594fbcc4b3777ae45c5e73ffb` |
| `screens/p19-320x568-storyboard-edit.jpg` | `7b38169fa742a5e723f0c04cc671232f19657033` |
| `screens/p19-390x844-storyboard-edit.jpg` | `38db464206a7403cf4292338ba221c0b43744d66` |
| `screens/p19-390x844-storyboard-walk.jpg` | `3d3bf74982f335dbeaa11ef2abe0575a2dca0a22` |
| `screens/p19-640x512-storyboard-edit.jpg` | `f1ffba4e6b11e1954d5cb6bd6e6a5b7b7660674b` |
| `screens/p19-844x390-storyboard-edit.jpg` | `e89edcfd99aeadff1eb392743d4abe0e984a7e36` |
| `screens/p20-astryx-dark-390x844-short-draft.jpg` | `826d43df27e443a622ac35f38deac89c11d2a664` |
| `screens/p20-shadcn-dark-320x568-draft.jpg` | `7742203f4f92ddb56a5730e4177eb858c93519cd` |
| `screens/p20-shadcn-dark-390x844-draft.jpg` | `d00f1be17522035a92d8d88aaa40f06781f8a901` |
| `screens/p20-shadcn-dark-390x844-focused.jpg` | `7b6fbd63cad98981f5b61e0aceb1c05e2642c87b` |
| `screens/p20-shadcn-dark-640x512-draft.jpg` | `053530787a390719d319f920fb4c6cd0960a178c` |
| `screens/p21-replay-with-copies.jpg` | `eeef805fbb6e4734a7011a66cf5b884bb1a02384` |
| `screens/p23-1024-dark-03-draft.jpg` | `88933a362269dc570f13ce0ab01bcf7cc50e5eef` |
| `screens/p23-1440-light-01-first-visit.jpg` | `9497040806e7e0f37da76fab34dfd7187aa11739` |
| `screens/p23-1440-light-02-new-dialog.jpg` | `6bf86278d2e9a046e9e24657aac25e0bfe02b900` |
| `screens/p23-1440-light-04-second-draft.jpg` | `98ce9e1e8f25631ba4394d207e46b2f883f3b391` |
| `screens/p23-390-light-03-draft.jpg` | `0d96f12124dfb9e09b234bf6c361745d41a5803c` |
| `screens/p23-390-light-04-draft-inspector.jpg` | `aeb4e28447f9bf49b3728451eb2d73217d087e36` |
| `screens/p23-820-dark-03-draft.jpg` | `c6f7321180b1bbda7bec84a7e47d38a5ee00941a` |
