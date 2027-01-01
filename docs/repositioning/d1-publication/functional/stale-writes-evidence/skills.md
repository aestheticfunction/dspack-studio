# Skill packs read

Read as text on 1 January 2027 from `raw.githubusercontent.com`, default branches. Nothing was installed and nothing of theirs was run.

```
eeb868e2dfebee528d730a67d7b17498fac4bb85dec2e38bc5c5176aca4d5d2f  pstack/skills/tdd/SKILL.md
2e5625d686b657e0b607c329fd8043bf50261b808239308fe4c6776e2817e95a  pstack/skills/principle-separate-before-serializing-shared-state/SKILL.md
3d6c482e341974cfcb8d19ebf66fb1d4274d8673af35e36d3c231a6aa9e03f25  pstack/skills/principle-prove-it-works/SKILL.md
83b147a9d2cdde2717f7cca3e6ff96af557b4cc53fb813e947b3452e40ae4957  gstack/review/gate-integrity.md
47845d55b7fadc34205e7f58ed79188b14bd2110bf057cd48c65fd458d0cdb04  tstack/skills/full-stop/SKILL.md
```

All five have the SHA-256 that the review of A7 recorded on 29 December 2026.

| Read | Where it shows |
|---|---|
| tdd | The tests were written and failed against `main` before any product code changed |
| separate before serializing | The list is one shared object by need, so it is serialized. Compositions, journeys and screens are also whole records written by every tab. Giving each its own key would be the structural answer; it is a new stored format, which the assignment excludes |
| prove it works | The lock was measured before it was relied on, and that is how the difference between Chromium and the headless shell was found |
| gate integrity | RH-1, RH-5: the thirteen and the five changed results are named with the decision for each, and a control was found that could not fail. RH-13: no suppression was added |
| full stop | Its guardrails only: no merge. The assignment decides the rest: a draft pull request, one CI run, no rerun |
