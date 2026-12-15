# A6.1 evidence

Evidence for [../A6.1.md](../A6.1.md). Every file is the output of a command run for A6.1, with terminal colour codes
removed; `SHA256SUMS` covers every other file here.

| Folder | What it holds |
|---|---|
| `baseline/` | The identities verified at the start, at `2e8f105` (`main`, the A6a closure, the architecture checkpoint, A6a's final review, main CI, toolchain, production), and the preserved records' checksums |
| `skills/` | The gstack, pstack and tstack revisions read as text, with the hashes of the files used |
| `failing-first/` | The A6.1 tests run against the unchanged source: the first run (`unit-failing-first.txt`, 42 failed, 27 passed), the same after the two assertion corrections (`unit-failing-first-corrected.txt`, 42 and 27), the eligibility-word and gallery tests added with the implementation (`unit-unread-against-baseline.txt`, 3 of 6 failing), and the browser spec against the unchanged experimental build (`browser-failing-first.txt`, 10 failed, 4 passed; F6 rerun in `browser-failing-first-f6.txt`) |
| `passing/` | The same tests and the regressions at the A6.1 head: units, typecheck, the A6.1 browser spec at both A2UI versions, the targeted experimental regressions (230 of 230), the first full experimental run that I stopped after 41 passing tests, the full run on three workers (945 passed, 5 skipped, 1 failed) and the failed test's rerun (6 of 6) (section 9 of the record) |
| `ci/` | The exact-head CI job logs of run 49602072144 at `f3e8b02` (`test` and `protocol-p0`), as served by the GitHub API, timestamps and colour codes removed (section 9 of the record) |
| `isolation/` | The default artifact against `main`'s (`default-artifact-comparison.txt`), the first candidate's runtime rename and its cause (`default-artifact-first-candidate.txt`), the protected boundaries against `main` (`protected-boundaries.txt`), the experimental and local-only checks (`experimental-and-local.txt`) and production, read-only, before and after the pull request's Workers Builds checks (`production.txt`) |

Browser runs used the container's Chromium through a symlink directory (`PLAYWRIGHT_BROWSERS_PATH`), because the
installed Playwright expects another revision; nothing was installed. `--trace off` throughout.
