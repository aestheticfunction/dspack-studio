# Inspector Interaction Safety, targeted revisions: a repeated tap at the control's edge (F-6; IS-TR-1), and the record (IS-TR-2)

Evidence for [../INSPECTOR-SAFETY.md](../INSPECTOR-SAFETY.md), sections 41 onward. Every value in it is synthetic. Nothing here is run by any
suite. "Before" is the experimental artifact of the reviewed head, `8124f74` (whose application code is `55e6d8c`'s). The three earlier evidence directories and the preserved
review are not edited.

| Directory | What |
|---|---|
| `reach/` | How far this Chromium moves a tap to a button near it, by contact width and direction, on a page with nothing of this application |
| `failing-first/` | The edge-tap tests (E1 to E5) before the correction, both versions; `summary.txt` has the assertion each failed on and the first tap that acted |
| `passing/` | `sweep/`: where the buttons come to rest over window sizes, page scrolls and text widths, here, at the reviewed head (`*-before-*`) and with two of the controls; `routes/`: every route of the earlier baseline measured again at 13 sizes; `pictures/`. The spec itself is in `regression/` and `repeated/` |
| `review-probes/` | The independent review's own probes, **unedited**, run from a copy outside the repository on the corrected build: its taps at the edge (`finger-*`), its map (`map-*`), repeated, keyboard and aimed presses, its scroll between the presses (`scroll-*`), its moment after the press (`moment-*`, also at the reviewed head and with three of the controls); `both-builds/`: its aimed and repeated taps, three or four times each at the reviewed head and here; `summary.txt` by the review's own scripts |
| `review-walk/` | The keyboard walk of the review of PR 199 with the confirmation open, unedited; `summary.txt` |
| `observation/` | The inspector's own three controls, whose placement is accepted, tapped twice from just outside their edge. Measured only (section 49) |
| `controls/` | Each negative control's one change (`*.diff`) and its runs in both versions; `*-all-menu-tests-*`: the two the edge tests did not catch, with every test of the menu's and the canvas's confirmations |
| `repeated/` | The whole spec three more times in each version |
| `regression/` | Every suite, complete |
| `isolation/` | The three artifacts of the head against those of `8124f74`, and the default against `main`'s; the builds and the deployment guards |
| `identity/` | Every checksum manifest verified from a clean extract, the review's among them |
| `production/` | Read-only production readings (GET only), before and after |
| `record/` | What IS-TR-2 was checked against: CI's job logs, at the intermediate heads before the review and at this revision's |
| `tools/` | The scripts used. They name this session's scratch directory, and earlier `tools/` for what is unchanged |
