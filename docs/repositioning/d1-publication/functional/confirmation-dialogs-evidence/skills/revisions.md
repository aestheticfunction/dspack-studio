# Skill packs applied, and what was read

Read as text from shallow clones outside the repository. Nothing was installed or executed. The checksum of each file read is in [read.sha256](read.sha256).

| Pack | Revision | Read | What it changed here |
|---|---|---|---|
| gstack | `0a9cd85dd270defecb7d510a47b7c0b024500517` (1.115.0.0) | `review/gate-integrity.md` | No existing test was edited to pass. A test of the existing suite that failed (Shift+Tab from Cancel) changed the dialog, not the test. What was not run is listed as not verified. `plan-design-review` was searched, not followed |
| pstack | `cursor/plugins` at `3f7f415a493a0d5d42c8a178469f0146e8e7f6a1` (0.15.51) | `tdd`; `blast-radius`; `principle-fix-root-causes`; `principle-test-behavior-not-implementation`; `principle-boundary-discipline`; `principle-subtract-before-you-add` | Tests first, failing at `main` for the stated reason; every caller of the four dialogs listed before one was changed; CF-N4's cause named before its correction; the tests press and look, and read no component; the shared module knows no domain; the dialogs' own markup and styles were removed as the shared one replaced them |
| tstack | `b4260d887cf22bd26617cdf86847138577d46414` | `full-stop`; `file-pr` | Stop at the gate, never merge; the problem first in the pull request. Where it advises a ready pull request and tending it, the owner's instruction stands: a draft, one CI run, stop |
