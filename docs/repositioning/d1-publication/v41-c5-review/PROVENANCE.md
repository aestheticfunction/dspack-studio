# Provenance of this review

This folder is the independent checkpoint review of V4.1 (pull request #171), C5a and C5b (pull request #172) and the
V5 exploration, preserved unedited. Every file here except this one is byte-identical to the review commit.

| | |
|---|---|
| Review | [REVIEW.md](REVIEW.md), with its 58 [screens/](screens/) and 23 files of [evidence/](evidence/) (measurements, axe results and the scripts that produced them) |
| Reviewed heads | #171 at `c4d3ba337acac2654078f7a1a69cc074ed64cfd6` (CI run [47841495436](https://github.com/aestheticfunction/dspack-studio/actions/runs/47841495436)); #172 at `67ea305a81e54c4a1e622ca28d4c49cdec4bbd7c` (CI run [47859484360](https://github.com/aestheticfunction/dspack-studio/actions/runs/47859484360)), stacked on #171's head |
| Review branch | `claude/af-composer-d1-critique-kt764z` |
| Review commit | `5e7e0e93721df825c567d5932d17360a78d716d8` (parent `71dca82`, the V4 review; it adds only this folder, 82 files) |
| Brought onto #171's line | `git checkout 5e7e0e9 -- docs/repositioning/d1-publication/v41-c5-review`, each of the 82 files then checked against the commit's blob, then this file |
| Decision | **Accepted with conditions** by the product owner. A1 (where V4.1's record places the Build-to-Compositions sentence) is corrected before #171 merges; B1 (the stylesheet layers named in C5's record) before #172 merges, together with a clarification that the bound Select's behaviour is preserved architecturally and by unit tests but is not reachable through Composer's supported composition input model. A2, A3 and B2 become V5 acceptance criteria. B3 and B4 go into the C5c note and the renderer work. B5, a screen-reader evaluation in at least two screen readers, is required before any default-build activation and before the design-tool pilot. The layer-order correction is authorized as its own production pull request, starting from `@layer properties, theme, reset, astryx-base, utilities;` and following the six guards of section 5.4. The rediscovery test's larger time budget is accepted |

The blobs, as `git hash-object` reports them here and `git rev-parse 5e7e0e9:<path>` in the review commit:

| File | Blob |
|---|---|
| `REVIEW.md` | `28874be3205639f4cd106ce88efba80525d48c81` |
| `evidence/layer-experiment.json` | `565ac549164da37f5b5b627bb761b48e72cebedb` |
| `evidence/scripts/c5-c01.cjs` | `c577db01a24283be5d7c886b65b5629a028188c8` |
| `evidence/scripts/c5-c02.cjs` | `106987063b36a63d25ce09f02fa1411454ad5d6e` |
| `evidence/scripts/c5-c03.cjs` | `075002b5be573369ff05e544f5df168562380dcd` |
| `evidence/scripts/c5-c04.cjs` | `32dc70744d877a71b05e835ecfa1291a183fe437` |
| `evidence/scripts/c5-c05.cjs` | `dedb87f597ca45dfe22fa09a5dce52438f942ccd` |
| `evidence/scripts/c5-c06.cjs` | `6822c60e893102c3b29d31a54d33ad23dd8464fc` |
| `evidence/scripts/c5-cmp.py` | `00818d7632ba1c1be39843faa00198bf71e15bcb` |
| `evidence/scripts/c5-l01.cjs` | `d8708755780b0e58b467e8448c2610b58e11f339` |
| `evidence/scripts/c5-l02.cjs` | `05d8ef7d39d168ac40834fccd08760926cbf80ab` |
| `evidence/scripts/c5-l03.cjs` | `e5fe727a058f874e6ecd4fe1c300c6ece98eaf6c` |
| `evidence/scripts/c5-lib.cjs` | `28090fad1ddf2e84dc2778324273d3269da802bf` |
| `evidence/scripts/c5-v01.cjs` | `20b3345a61a30c2f1e7de5941c5c8f82925dd82c` |
| `evidence/scripts/c5-v02.cjs` | `de0b580ae4a826366528156e8b8fb93e4d43bc2c` |
| `evidence/scripts/v41-lib.cjs` | `ad8c6762c0c35386923f48c51cd77ef8c37893ec` |
| `evidence/scripts/v41-p01.cjs` | `446a9c2fe6dc424a1e844cb17f7c71d5151cf2f1` |
| `evidence/scripts/v41-p02.cjs` | `f3f52b2ca980decc6ef64a8c6a4bd982bb18f114` |
| `evidence/scripts/v41-p03.cjs` | `089bc4f2a33891e52954cca34da071d7d271bcbe` |
| `evidence/scripts/v41-p04.cjs` | `44d32bacc5b7210f460716b7e349c1d77c708fc2` |
| `evidence/scripts/v41-x41.cjs` | `4e1bc26f87648c5f57af4df7feb33629f4931c2b` |
| `evidence/v41-axe-default.json` | `3ee4afddef947a6869c28005a65bcd20902d984f` |
| `evidence/v41-axe-neutral-light.json` | `7e5e247287071bb8198175f784f125abf151c91b` |
| `evidence/v5-prototype-metrics.json` | `f401a7c07b721fc236e22a75c1d04c1be0f57a2b` |
| `screens/c5-after-build-result-still-wireframe-1440.jpg` | `b86d328cb9533f1751cbbf0d65710a6cf0a17cb0` |
| `screens/c5-after-corpus-expense-report-form-10.jpg` | `152eb28bb94695e838ae2d4b8f981e9960051188` |
| `screens/c5-after-corpus-notification-preferences-091.jpg` | `61613c18e6217855b522c480f2a275f3c9465751` |
| `screens/c5-after-corpus-notification-preferences-10.jpg` | `61613c18e6217855b522c480f2a275f3c9465751` |
| `screens/c5-after-form-390.jpg` | `12fd1bbf972d0ab6672b1f1005a9446dd7109a22` |
| `screens/c5-after-form-canvas-1440.jpg` | `e7cc83885410d7017605781d94804c9469d614d2` |
| `screens/c5-after-form-workspace-1440.jpg` | `7455d494cc40b63d6d801fac83f697a0b9412ab4` |
| `screens/c5-after-gallery-1440.jpg` | `fded6d09a49cfe20884d94df35253e9cf29e03e5` |
| `screens/c5-after-insert-list-1440.jpg` | `c642990fa59e7271915801bd6afa74798002afe0` |
| `screens/c5-after-pressed-select-1440.jpg` | `d257ba79ffe8103ed0df67c7aabb3616f2fdd6b5` |
| `screens/c5-after-pressed-switch-1440.jpg` | `47da6b251469445b7c797e49de049410cfd7a396` |
| `screens/c5-after-switch-focus-ring.jpg` | `ea55c21c0f60fae3763592e9902dea057888def9` |
| `screens/c5-before-corpus-expense-report-form-10.jpg` | `cdf9115e8068334f0b4cff35bdc47a9b326273cb` |
| `screens/c5-before-corpus-notification-preferences-091.jpg` | `804c089db8c22d5e09e3a1b10539e529298e2c16` |
| `screens/c5-before-corpus-notification-preferences-10.jpg` | `804c089db8c22d5e09e3a1b10539e529298e2c16` |
| `screens/c5-before-form-390.jpg` | `3f7f0e7f84598b030d78f9f471869a937750a040` |
| `screens/c5-before-form-canvas-1440.jpg` | `07f3230f0c1e869f3f52c8f23bf023ae1068254a` |
| `screens/c5-before-form-workspace-1440.jpg` | `49971a7ab9dea3f4b1b8583c239ab4db67ff54aa` |
| `screens/c5-before-gallery-1440.jpg` | `047d2403ea016b559a5b8dba4c89d36f4cb3abdb` |
| `screens/c5-before-insert-list-1440.jpg` | `e05494399f1d6d0db654bde223d37630ed064edb` |
| `screens/layer-build-first-shadcn-after.jpg` | `707e3a00d623e30cf9dea10a0a4f829ab224be92` |
| `screens/layer-build-first-shadcn-before.jpg` | `c5c1c7d7ae6fed2718ca1c66192b2a4490e28a9a` |
| `screens/layer-composition-canvas-astryx-after.jpg` | `e6ca2d8aaa1244725d76f5ff81f6f0f853e4b6e2` |
| `screens/layer-composition-canvas-astryx-before.jpg` | `e6ca2d8aaa1244725d76f5ff81f6f0f853e4b6e2` |
| `screens/layer-composition-canvas-shadcn-after.jpg` | `c4675a43278ebf44424aaa8f9eca13eb269502a5` |
| `screens/layer-composition-canvas-shadcn-before.jpg` | `ccc490380799cc25c26c6983e2451a80c4a56720` |
| `screens/layer-expense-report-after.jpg` | `a3bef79c39f0c2c49ebe81ac16ec6260762237c1` |
| `screens/layer-expense-report-before.jpg` | `bb44fd26ddd53388cc5f12720ff7f1b3f5395e6f` |
| `screens/layer-gallery-sample-astryx-after.jpg` | `ba47c7427a42eb2aabdfb582e3f8d4e7a7f7f383` |
| `screens/layer-gallery-sample-astryx-before.jpg` | `ba47c7427a42eb2aabdfb582e3f8d4e7a7f7f383` |
| `screens/v41-build-first-astryx-1440.jpg` | `95965092d5e166290cff3c496be46a455cf2852c` |
| `screens/v41-build-first-shadcn-1440.jpg` | `6d25ec4aec0c18db71d3cc4b71aca88c05ee5720` |
| `screens/v41-build-first-shadcn-390.jpg` | `b274654b02b4f8b74e362d6da996ec56d5e16c6f` |
| `screens/v41-build-result-astryx-1440.jpg` | `177991a25cafd2b90de7a14244c2df7f3f3e2c1b` |
| `screens/v41-build-result-shadcn-1440.jpg` | `f62367ae501065f4e3ea627c704fc0d4a287d7a2` |
| `screens/v41-build-result-shadcn-390.jpg` | `b429531d2787f9b130973c0e695f37b2c97336d0` |
| `screens/v41-build-typed-result-shadcn-1440.jpg` | `7edc87e4ffe7fd44eb00bbcb03829df18e6cb1a2` |
| `screens/v41-compositions-empty-1440.jpg` | `026982fb91dc8cc81cbee3f75a4b8be7e50899cc` |
| `screens/v41-from-block-empty-1440.jpg` | `51d28c7e23222162304ee25af280705cd4f5fa54` |
| `screens/v41-light-build-result-390.jpg` | `0a857e795ebdd63436e5a14d471adff03c68fb3e` |
| `screens/v41-light-projects-first-1440.jpg` | `dd9d3b779bd4f58c151f78a07ccfd720f6de3992` |
| `screens/v41-projects-first-1440.jpg` | `1acd9518be04f57e0233323ae03447daa621a04f` |
| `screens/v41-projects-first-390.jpg` | `4163be3554d5ecdbb2670bf3695d50dac5413d1e` |
| `screens/v41-projects-first-820.jpg` | `938480acd3f2f4bac291d953a7fded9e83f056fb` |
| `screens/v41-projects-with-project-1440.jpg` | `051ddc7e9d27b84d5402b781ac67b75c524172dc` |
| `screens/v41-walkthrough-1-1440.jpg` | `914ce92f23c42588b4159ea04a122574826dd53f` |
| `screens/v41-walkthrough-2-1440.jpg` | `3c4c773edf6f2fe1c9f85663a818418ba69b4b15` |
| `screens/v41-walkthrough-3-1440.jpg` | `fc4af79006825446ecb48c235574930cbb548dc0` |
| `screens/v5-a-storyboard-1024.jpg` | `7ff38c9a5a90684a98d8400e8779438ef98dbaf4` |
| `screens/v5-a-storyboard-1440.jpg` | `f8248bb2e52ee4388e2f825cea64c590bbfb0827` |
| `screens/v5-a-storyboard-390.jpg` | `14912f62c1375582eb3eeea84342e1bbeea955b8` |
| `screens/v5-a-storyboard-820.jpg` | `b8210780734cf49a38fb64574fe2de281c05ca49` |
| `screens/v5-a-storyboard-9steps-1440.jpg` | `efde2141049d2e2a60fb33a943156070374c2d41` |
| `screens/v5-a-storyboard-9steps-390.jpg` | `8c6d57962834866a363ece67f4f4465945415973` |
| `screens/v5-a-walk-1440.jpg` | `a22f3cec496dbc158d4f2cc27f40b5a171d144c0` |
| `screens/v5-a-walk-390.jpg` | `e3f35b4d54b91f6ca105cc7d34c8f4673bd5a1a9` |
| `screens/v5-ref-compositions-1024.jpg` | `68fce99b40f497f1855d1673a48834b8bb647453` |
| `screens/v5-ref-compositions-820.jpg` | `ceb77525e48420e38d8a1b797bb78bec0ea6ea38` |
