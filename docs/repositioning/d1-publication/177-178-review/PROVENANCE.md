# Provenance of this review

This folder is the independent targeted review of #177 (F1, mobile canvas containment) and #178 (dialog and button
rendering), preserved unedited. Every file here except this one is byte-identical to the review commit.

| | |
|---|---|
| Review | [REVIEW.md](REVIEW.md) and [F2-PREREQUISITE.md](F2-PREREQUISITE.md), with 54 files of [evidence/](evidence/) (measurements, mutation runs, CI totals, the trial merge's suites and the scripts that produced them) and 16 [screens/](screens/), whose hashes are in [evidence/screens.sha256](evidence/screens.sha256) |
| Reviewed heads | #177 at `eb643d3bbe19134938f5561ebe7eee72af8b73b6` (CI run [48089522557](https://github.com/aestheticfunction/dspack-studio/actions/runs/48089522557)) and #178 at `056a275c2ea2441733fdc2fd0f43a58ab7bdc629` (CI run [48098902826](https://github.com/aestheticfunction/dspack-studio/actions/runs/48098902826)), both from `main` at `264c435` |
| Review branch | `claude/af-composer-d1-critique-kt764z` |
| Review commit | `e9fa0f54997eeef2c34e830699a6b5a43647a133` (parent `5493710`, the L1 to L4 review; it adds only this folder, 72 files) |
| Brought onto `main`'s line | Carried by #178, the second of the two integrations, after `main` (with #177's merge, `9343c87`) was merged into it: `git checkout e9fa0f5 -- docs/repositioning/d1-publication/177-178-review`, each of the 72 files then checked against the commit's blob, then this file |
| Decision | **Accepted** by the product owner. #177 without conditions; #178 subject to its documentation condition (section 3.1 of the review), which [../dialog-rendering/DIALOG.md](../dialog-rendering/DIALOG.md) now meets. The direction of F2-PREREQUISITE.md is accepted and the owner's F2 decisions are recorded in DIALOG.md section 4.1. The refinements are recorded as nonblocking maintenance, with no CI cycle started for them alone: #177's in [../f1/ACCEPTANCE.md](../f1/ACCEPTANCE.md), #178's in DIALOG.md section 13 |

The blobs, as `git hash-object` reports them here and `git rev-parse e9fa0f5:<path>` in the review commit:

| File | Blob |
|---|---|
| `F2-PREREQUISITE.md` | `255094d64dda75e5e899a300b91edc1678da467c` |
| `REVIEW.md` | `483021aa8a3fab2b2589de5f24111dd915ec37f2` |
| `evidence/axe.txt` | `ad12ac3b191fa4ee074d2efeea708c304c2ff824` |
| `evidence/ci-48089522557-totals.txt` | `78ce1503d2a83a24f8dc9e70ac450ddf4bde0c16` |
| `evidence/ci-48098902826-totals.txt` | `4fb747a6eae924371c76d15b8d8da97d100c9c0e` |
| `evidence/combo-default-suite.txt` | `4fc3ffe9b9e81d9f359d637fd6d2cf7e2283f0b3` |
| `evidence/combo-exp-suite.txt` | `caa39a95ed205a66e798d428193970528c212558` |
| `evidence/d01-behaviour.txt` | `398adff8e5a9318f1d995203688c3b0fc1b1758a` |
| `evidence/d02-focus.txt` | `8b7b9611f2326358827bd613268c6c6e9f4a9aff` |
| `evidence/d03-dlg.tsv` | `3c5d49cb3363dfa582dd35023555948e4bc77804` |
| `evidence/d03-main.tsv` | `6c117161a9125e27de25b7b05dbe418bb7c2c639` |
| `evidence/d04-journey.txt` | `ccc7c34c60137105e871b78c38243208e3c47ae7` |
| `evidence/d06-thumbnails.txt` | `61dd6ee9778b1dfcd835986d9aab342e0ff4533e` |
| `evidence/escape-in-corpus.txt` | `2aef73f0dd5894217dff3bb2914c73571ffa150b` |
| `evidence/exhibit-buttons.txt` | `a09b736b09d71b5ed3f03c4ad2d52728460e3604` |
| `evidence/f01-combo-dsf1.tsv` | `62afb6f6ac9b3ebf54440744fbd96932298bcb3f` |
| `evidence/f01-combo-summary.txt` | `3662bb4447adf7506e0759cc0c53f57b61a97935` |
| `evidence/f01-dlg-dsf1-narrow.tsv` | `5182f3b65183f87c91300873781073ea806ba8e0` |
| `evidence/f01-f1-dsf1.5.tsv` | `fea2e0edc2faa32817f7447582ca51b50e2c6e10` |
| `evidence/f01-f1-dsf1.tsv` | `d09350a49ddb5dedbe85184c9dcc1fe01b1d767c` |
| `evidence/f01-f1-dsf2.625.tsv` | `d7df1778efbb9bbc874ae3bce13fd1924c91848f` |
| `evidence/f01-f1-dsf3.tsv` | `4cd1641e3970e8123683fabaa75cc59e7b3d0d09` |
| `evidence/f01-main-dsf1.tsv` | `e4b32ce3d4965e35b12c629a4ea6cae2c31ccde5` |
| `evidence/f01-summary.txt` | `71f501cb0fd0d32ac8ffc5ddf588e4ac3744e67d` |
| `evidence/f02-reach.txt` | `8a6696c1d8c5cf957db0040ee9536ff677dc2cba` |
| `evidence/f03-touch.txt` | `df980615b7d0ddc41891b30a65d61cfae373f4bb` |
| `evidence/f04-dynamic.txt` | `709db6fe5449b2d2f303fdddaa397f831dd01691` |
| `evidence/f05-focus-on-fit.txt` | `79e884bab461537f889478c8cb8ce9b95af82814` |
| `evidence/merge-conflict.diff` | `bff9eedc54211ac6fb644bd48a0b46d9e7f03511` |
| `evidence/mt-combo-v5.txt` | `75bbb2decf18fd4a495f5385a4718ce820269c62` |
| `evidence/mt-main-v5.txt` | `15797c40bcf004152cacbc3eb10c4046aad542d0` |
| `evidence/mut-dlg.txt` | `c9a9bd1f3f9b9d145d95d991db4dca6ac48b5997` |
| `evidence/mut-f1.txt` | `8f382bb9c29d44f223bef360f0e295ef5f907326` |
| `evidence/screens.sha256` | `9c0566c94fc954a9e1451b5b4513f789c5c91130` |
| `evidence/scripts/a01.cjs.txt` | `ea0004b51f46797c6d6f865b7a49da858fe2bae7` |
| `evidence/scripts/build-all.sh.txt` | `7fc8294ecafd0c59be43a8a2e5af19c3ac04d311` |
| `evidence/scripts/d01.cjs.txt` | `8bc3c1802a013dc14332077d7524ee71b548788a` |
| `evidence/scripts/d02.cjs.txt` | `6c581b4edb5c91d25859d98ec818a61198401ce2` |
| `evidence/scripts/d03.cjs.txt` | `5f2268b5e88fe7c8359eb4021199c0a40f94b602` |
| `evidence/scripts/d04.cjs.txt` | `ae7f6b59f205a8b2a7da431d8b5b65fce689f8fd` |
| `evidence/scripts/d06.cjs.txt` | `5e15d253cf8fc1fd1e8a58ad08f0ca4e8f7679dd` |
| `evidence/scripts/f01.cjs.txt` | `9b89a423d8bb12d0b4ec04a9acc3387cc75e33fb` |
| `evidence/scripts/f02.cjs.txt` | `b1fd121fdc18ac58739ed8567ee2db8a11a4bb6e` |
| `evidence/scripts/f03.cjs.txt` | `6feaa01a894b8e5e59378c072dcb42fb3e722e08` |
| `evidence/scripts/f04.cjs.txt` | `40ab8c30aa4d59266f13c2948644bff49880ee35` |
| `evidence/scripts/f05.cjs.txt` | `73c78e084636afff4b7f0b1ad389c2e5133c4380` |
| `evidence/scripts/lib.cjs.txt` | `711c2bed1c14a66800a7e4ea05788e56f0e73148` |
| `evidence/scripts/mut-dlg.py.txt` | `152542d09dad846ca773d3da77760b8e9576309e` |
| `evidence/scripts/mut-f1.py.txt` | `e20b575b8f825b47a440d317dc6669de4d038786` |
| `evidence/scripts/v01.cjs.txt` | `1403f40b7901203059dfdb9a3086afea8fb7806e` |
| `evidence/scripts/v02.cjs.txt` | `78c098b5ea7847e83ad55f1f50df2df281bdafa6` |
| `evidence/scripts/w01.cjs.txt` | `df79a460f196a27fd647ba47d4d1f35d20e2942d` |
| `evidence/unit-shadcn-renderers.txt` | `c9091b8ced3536207098cb9cbe44e5382e8bdd75` |
| `evidence/versions.txt` | `c1aecdc07e39778a5d342808b6a1d3cf39ddcf4d` |
| `evidence/web-combo.sha` | `b8d13f0ea007d7b16513770f0403026859e12081` |
| `evidence/web-main.sha` | `34d90cd4af1163b229b685ec2b172faee5c8b6e1` |
| `screens/dlg-1440-focus-Send.jpg` | `94f05edd85cc9b85878e287f9066099b51300f9a` |
| `screens/dlg-1440-invite-dismissed.jpg` | `afe8f2b68c49c29d344da9662a07302fd849a134` |
| `screens/dlg-1440-invite-open.jpg` | `516c4f2885506d24ef9cff19ea033cb087bb3632` |
| `screens/dlg-combo-320-invite.jpg` | `398d4dcd3484460bbae8fadf01b75243ecf53bc8` |
| `screens/dlg-dlg-390-invite.jpg` | `b30082a0bb6aeb122630162bb0e15d78a14ad2a3` |
| `screens/dlg-journey-step2.jpg` | `3c389b10615732a22c9fdce85c48698e331413ff` |
| `screens/exp-dlgx-starter-invite.png` | `6be4a83942f1b93b2330ec94324b858a39c2346c` |
| `screens/exp-mainx-starter-invite.png` | `ebf0f20dd39c3bb97fec4412932b0ffcf3e3ea00` |
| `screens/f1-build-390-turn1.jpg` | `50361418525202f3d4a8efc6aeec6be63edb7f1d` |
| `screens/f1-kbd-390-delete-project-confirmation-last-tab.jpg` | `3cba7fcd1fe4fef3bb686d8a266716ccb948a145` |
| `screens/f1-kbd-390-expense-report-form-last-tab.jpg` | `187193e29294ab84238927a37b21425b0c45bfa3` |
| `screens/f1-kbd-390-order-detail-frame-focused.jpg` | `426108cdc3514cfce61eec9c7555caef21403c03` |
| `screens/f1-touch-390-delete-project-swiped.jpg` | `a3ec5e6fce1b5b41e6dd097c1f2af62886650981` |
| `screens/focus-dlg-cancel.png` | `a744a1e6bda0460c2aeeb8747b25f6b8637e9e4c` |
| `screens/focus-dlg-send-invitations.png` | `c9cc1d2875afbb2ba1e27dd062300a640351e206` |
| `screens/ver-combox-1.0-invite.jpg` | `95c3df635e43c547a7e917520a2f5854ddee8dab` |
