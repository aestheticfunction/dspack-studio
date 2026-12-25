# Evidence for the Consolidated Confirmation Safety Assessment

Scratch probes and raw observations (one JSON line per case). Built artifacts of `2cbb171`, loopback only, disposable data. Not part of any suite.

| File | What it holds |
|---|---|
| `inv`, `near`, `edge` | The earlier reviews' probes re-run: IS-RL-11 to 13; N-9 and structure; IS-RL-16 |
| `L` | The connected dialogs in the local-only build, 390 × 844 (IS-RL-14) |
| `P` | Pinched to 2: every confirmation at 5 places, 2 sizes; six taps, acting clicks recorded and stopped (CS-1) |
| `R` | Pinched, two taps for real (CS-1) |
| `N`, `N2` | Pinched first, then the menu, then its item twice; `N2` under full phone emulation (CS-1) |
| `K` | Keyboard: Enter and Space twice, Enter held, Escape, where focus goes (CS-4) |
| `M` | Motion on: the acting button's box over 90 frames (PDS-RL-11) |
| `A`, `W` | The acting button pressed again; what a second press on "Remove step" changed (CS-3) |
| `S` | The safe button pressed again |
| `X`, `U` | Removals that never ask, pressed twice; Undo afterwards (CS-2) |
| `D` | Default build: journey delete (CS-5) |
| `B` | A field still being edited, and two questions open at once |

`zz-ccsa.spec.ts` holds P, K, M, A, X; `zz-b.spec.ts` holds R, N, S, U, D, B, W. Copy them with `zzlib.ts` into `e2e/`, set `CC_PART`, and run with `zz.config.ts` (paths in it name the scratch folder).
