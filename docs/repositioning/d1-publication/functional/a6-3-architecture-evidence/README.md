# A6.3 architecture checkpoint: research evidence

Evidence for [../A6.3-ARCHITECTURE.md](../A6.3-ARCHITECTURE.md). **Research only.** Nothing here is production
source, nothing here is an acceptance test, and none of it is imported by the application. No production file was
changed to produce it.

| Folder | Holds |
|---|---|
| `identity/` | The scripts that verified the baseline and the preserved records, with their outputs; the production lookup; the head this evidence was produced at |
| `skills/` | The skill packs read as text: revisions, files, contributions, conflicts |
| `prototype/` | A disposable prototype of the staged restore, the save preview and a synthetic-project seeder, with the bundler that packs them together with the application's real modules |
| `browser/` | Eight experiments in the pre-installed Chromium, each a script and the output it wrote |
| `concepts/` | Screenshots of the integrated experimental build as it is (`current-*`) and of interaction concepts drawn inside it (`concept-*`), with the script that made them |

## What is real and what is not

- **Real:** Chromium 158.0.8127.88, headless, Linux; its `localStorage`, IndexedDB and Web Locks; several tabs in
  one context; tabs closed, reloaded and crashed; the browser process killed and restarted on a persistent profile;
  the application's own modules (`planRestore`, `buildCompositionsSection`, `addProjectEntry`, `readRecord`,
  `writeRecord`, `loadLibrary`, `approveVersion`, the registry's writers, the device authority); in experiment 05
  and in `concepts/`, the built default and experimental artifacts themselves.
- **Simulated:** lines marked `SIMULATED` patch `Storage.prototype` to make one call fail. The output says which.
- **A prototype:** `prototype/restore.ts` and `prototype/save.ts` are what a restore and a save preview *might* be.
  They were written for these experiments, by the author of the record, and reviewed by no one.
- **Synthetic:** every project. Compositions are the repository's fixtures, repeated to reach a size.
- **Not exercised:** Safari, Firefox, iOS, a screen reader, a real download or file chooser.

## Running an experiment again

Nothing needs installing. With the workspace's dependencies present:

```
cd docs/repositioning/d1-publication/functional/a6-3-architecture-evidence/prototype
node build.mjs /tmp/a63/real.js
cd ../browser
A63_BUNDLE=/tmp/a63/real.js node 01-roundtrip-and-sizes.mjs
```

Each script rewrites its own `.txt`. Counts in the multi-tab experiments and all timings vary from run to run; the
committed outputs are the runs the record cites. Experiment 05 also needs the two built artifacts, `out-default` and
`out-experimental`, in the folder named by `A63_BUILDS`; `concepts/capture.mjs` needs the experimental one, named by
`A63_BUILD`. They were made with the application's own `build` and `build:experimental` scripts at this branch's
head and copied out of the repository. The bundle and the built artifacts are not committed, and the build outputs
were removed from the working tree afterwards.

## Checksums

`SHA256SUMS` lists every other file in this folder. From this folder: `sha256sum -c SHA256SUMS`.
