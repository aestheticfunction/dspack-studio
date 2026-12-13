# F2-G1 evidence: the generator release candidate (dspack-gen 0.7.1)

The record is [F2-IMPLEMENTATION.md, section 14](../../F2-IMPLEMENTATION.md). Everything here was produced with
scripted adapters and deterministic probes: no model, no paid inference. Browser runs are Chromium emulation only.
Nothing in the scratch copies is committed to this repository.

| Folder | What | Read first |
|---|---|---|
| `assessment/` | dspack-gen 0.5.0, 0.6.0 and 0.7.0 from clean installs: dependency trees, exports, built-file differences, the probe and its comparisons, and the packed candidate against published 0.7.0 | `outcomes.txt`, `compare-0.5.0-0.7.0.txt`, `packed-candidate-vs-0.7.0.txt` |
| `candidate/` | aestheticfunction/dspack-gen#62 at `b0df6bb`: the failing-first run on dspack-emit 0.9.0, the passing suite, the pack test, the CI-equivalent steps, the packed file hashes | `failing-first-emit-0.9.0.txt`, `packed-0.7.1-file-hashes.txt` |
| `composer/` | Scratch S1 (`main` + generator 0.7.0) and S2 (the F2 branch + the packed candidate): unit suites, type checks, the resolved dependency tree, prepared gates, the toolchain-transition rehearsal and its source, lint agreement | `resolved-tree.txt`, `transition.txt`, `prepare-gates.txt` |
| `block-bench/` | What changes in `results.json`, attributed to the toolchain or to F2's contract; the request deltas and the compared content; its suite on the candidate's toolchain | `attribution.txt`, `request-deltas.txt`, `content-diff.txt` |
| `browser/` | S2 in a browser: the default build and its artifact check, the smoke project, agent mode, and eight experimental specs. Pass and fail lines only | `smoke.txt`, `experimental-subset.txt` |

Identities:

| | |
|---|---|
| Candidate | `b0df6bba16a5e19cbb750f2acbc86ecf5e8bc2d3` on `claude/emit-0.10-compat`; base `3cf66d5` |
| Exact-head CI | Run 48985917752: `test` and `demo-e2e` succeed |
| Packed candidate | `aestheticfunction-dspack-gen-0.7.1.tgz`, SHA-256 `8bc0b160453f4a4229818d74eb8adc4cc15744caa85f347669deb6b27968b2a6`, 98 files |
| Composer | Scratch copies of `07b6cdf` (S1) and `c1723ae` (S2) |
| Published emitter | `@aestheticfunction/dspack-emit@0.10.0`, SHA-256 `8d2fcb208aedb9c77144311f2829e45cb028657b42ec2d98a4e2b61c0ac43826` |

The probe's raw outputs (15 JSON files, about 16 MB) are not kept here; `assessment/probe/` regenerates them.
