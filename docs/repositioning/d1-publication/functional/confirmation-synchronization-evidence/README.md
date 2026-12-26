# The test synchronization correction of CSA-1: evidence

Evidence for [../CONFIRMATION-FOUNDATION.md](../CONFIRMATION-FOUNDATION.md), sections 28 to 31. The two earlier evidence directories are unchanged. The build is the experimental artifact of `d00030c5`, whose application source is that of the failed head `6cae3e87`, unless a line says otherwise.

| | What |
|---|---|
| `failed-ci/` | CI run 51883693694, attempt 1, as GitHub gave it; my account, written before this correction; the measurements of the focus. Its own checksums are in it |
| `assertion.diff` | The whole change to the tests |
| `after/` | The revised tests, by key and by pointer; `where-the-focus-ends.jsonl`: what has the focus after each of the 45 acts |
| `slow-processor/` | Old and revised, the processor slowed 6 and 20 times once the act is pressed. **Both pass** |
| `slow-frames/` | Old and revised, each frame 100 ms later. **The old one fails as CI did** |
| `no-focus-restoration/` | The revised tests on a disposable build that never makes the deferred focus move; its one change |
| `production/`, `baseline/`, `tools/` | A read-only reading before the push; every manifest from a clean extract; the scripts, with this session's paths |
