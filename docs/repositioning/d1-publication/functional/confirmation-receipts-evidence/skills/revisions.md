# Skill packs: revisions, and what was actually applied (CSA-3)

Read as text on 27 December 2026, from shallow clones outside the repository. **Nothing was installed, and no script, hook or tool of any pack was
run.** Where a pack's text and the authorization differ, the authorization decided; those places are named below.

| Pack | Source | Revision | Committed |
|---|---|---|---|
| gstack | `github.com/garrytan/gstack` | `61a22f75b3cd08a6397c23e428f82d90549636ca` | 2026-12-27T12:06:11Z |
| pstack | `github.com/cursor/plugins`, `pstack/` | `3f7f415a493a0d5d42c8a178469f0146e8e7f6a1` | 2026-12-24T08:11:33Z |
| tstack | `github.com/t3dotgg/tstack` | `b4260d887cf22bd26617cdf86847138577d46414` | 2026-12-14T05:15:07Z |

gstack is newer than the revision the CSA-2 review read (`e5d29ccd`); pstack and tstack were read at the revisions above for the first time in CSA-3's
record. The files read, with their SHA-256:

```
83b147a9d2cdde2717f7cca3e6ff96af557b4cc53fb813e947b3452e40ae4957  gstack/review/gate-integrity.md
3d6c482e341974cfcb8d19ebf66fb1d4274d8673af35e36d3c231a6aa9e03f25  pstack/skills/principle-prove-it-works/SKILL.md
4248d03e22365207d2e5f90c9542720f80a88a6b42fd542ef88dde3cf9f9223f  pstack/skills/blast-radius/SKILL.md
42afc1a2c7176363b6410cfde06a9fd3e96f5022ba86bdb8de4838ad65c2442d  pstack/skills/principle-test-behavior-not-implementation/SKILL.md
9f00a7c67bf82603af2e80f56e9ce63f1516a1b4339365b79cf786d9d9055465  tstack/skills/takeover/SKILL.md
47845d55b7fadc34205e7f58ed79188b14bd2110bf057cd48c65fd458d0cdb04  tstack/skills/full-stop/SKILL.md
```

## What was applied, and where it shows

| Text | What it asks | How it was applied here | Where |
|---|---|---|---|
| gstack `review/gate-integrity.md` (RH-1, RH-2, RH-3, RH-4) | A test, a threshold or a check is not removed, skipped or relaxed to get a pass; a claim names the kind of evidence it has; no placeholder is committed | The candidate's diff was read for each: no test is removed, skipped or focused; the only edit to an existing test file or configuration is the new spec's name added to two `testMatch` lists; no threshold, workflow or guard is edited. In the results every row says whether it was driven in the page, at unit level, or not at all, and one is never given for another (the id in use: unit level and a negative control; a screen that is gone: not driven) | Results, "Existing tests and guards" and "Not measured"; [isolation/what-changed.txt](../isolation/what-changed.txt) |
| pstack `principle-prove-it-works` | Check the real thing, not a proxy; when a check fails, suspect how it was observed before the system; script the check | Every claim about the page is from the built artifact served as files, the same bytes a deployment would hold. The first run's 32 failures were sorted into what the spec observed wrongly and what the page did wrongly, and both lists are kept. The runs are scripts whose outputs are in this directory | [found/](../found/), [passing/](../passing/), [tools/](../tools/) |
| pstack `blast-radius` | Find what a change breaks somewhere else, and prove the one or two facts its safety depends on by running code | The two facts: the default artifact holds none of it (built and compared file by file with main's), and what is stored is what was stored (the draft's bytes and every stored key, before and after). Elsewhere: the outline's rows gained a focus target and a test id, so every spec that uses the outline was run | [isolation/](../isolation/), R7 in the spec, [regression/](../regression/) |
| pstack `principle-test-behavior-not-implementation` | Assert what a user can observe; a test must fail when the behavior breaks and pass when only the internals change | The browser spec reads the list, the stored draft, the focus and what a press reaches; it names no function. Each new protection has a negative control: a build with that protection taken out, against which the test that claims it fails | [controls/](../controls/) |
| tstack `skills/takeover` | Resolve a handoff to the actual code and current head; treat the handoff as context, not proof; do not overwrite unrelated work | CSA-2's closure was taken over as a branch: its head was fetched, merged without rewriting, and compared tree to tree; its manifests were verified from a clean extract rather than taken from its record | Section 1; [baseline/](../baseline/) |
| tstack `skills/full-stop` | Finish end to end until the pull request is ready for the person to merge; never merge | Applied in its limits only: one draft pull request, no merge, no auto-merge. **Not applied:** its leave to rebase and force-push, and to go on fixing after a failed check: the authorization says one CI run and a stop for a decision | Results, "State" |

## What was not used

No other file of the three packs was read for this increment. gstack's `/review`, `/ship` and `gstack-gate-diff` were not run: the gate-integrity
reading above was done by hand over `git diff`. No pack's wording was copied into the application, the tests or the record.
