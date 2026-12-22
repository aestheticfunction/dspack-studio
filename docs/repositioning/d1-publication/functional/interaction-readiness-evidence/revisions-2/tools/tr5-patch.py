# TR-5: the record's marked additions beside what stands (section 24.5). Each an append; nothing removed or reworded.
import sys
p = "docs/repositioning/d1-publication/functional/INTERACTION-READINESS.md"
s = open(p, encoding="utf-8").read()
edits = [
  # R-5, beside TR1-D2
  ("and a field partly under a bar is the same obstruction to a pointer user who is about to type |",
   "and a field partly under a bar is the same obstruction to a pointer user who is about to type. *Corrected at the second targeted revisions (section 24.5, R-5): TR1-D2 considered only fields. With a control that acts on a click, the move made a frame after a mouse press took the control from under the pointer before the release, and the click was lost (F-2, at `a520dda`), as the guidance step had since `143e516` (F-3). Since `81f3af79` no move is made while a pointer's press is under way; it is made once the press is over (TR3-D1, section 25)* |"),
  # IR-RL-8, beside 22.6
  ("  JSON field (eight rows) is not. At a short viewport it may be taller than the room between the tabs and the bar;\n  then its top is kept and the rest shown as far as it goes.\n",
   "  JSON field (eight rows) is not. At a short viewport it may be taller than the room between the tabs and the bar;\n  then its top is kept and the rest shown as far as it goes. *Added at the second targeted revisions (section 24.5): the\n  second review exercised `example-json`: cleared wherever it fits at every size the increment names and at the two\n  landscape sizes; under about 350 px of height its top is kept and the line being edited is shown. Not reopened;\n  still not exercised by this increment's tests (section 24.6)*\n"),
  # R-3 and R-4, beside 23.3's P6 bullet
  ("  the browser did not move it. It does not overlap the bar, so TR1-D1 does not act (as written); it is wholly shown,\n  and its focus indicator is its border colour, inside its box.\n",
   "  the browser did not move it. It does not overlap the bar, so TR1-D1 does not act (as written); it is wholly shown,\n  and its focus indicator is its border colour, inside its box. *Corrected at the second targeted revisions (section\n  24.5, R-3 and R-4): the field's focus indicator is not its border colour alone. Focused from the keyboard it also\n  carries the global `:focus-visible` outline (2 px, solid, offset 2 px), whose lower side lies 2 to 4 px below the\n  box; at that position (gap 1.67 px) the ring's lower side is wholly under the bar, three sides and the border colour\n  in view. The case meets the criteria as written (I4-AC2, TR1-AC1) and is one of a band (N-5: nine positions at\n  360 × 800 and at 390 × 844, eight at 320 × 568 and at 768 × 1024; section 25.6). \"Each field, and Summary's hint,\n  ends at least 8 px above the bar but one\" is true of P6's 63 positions only: a pixel at a time, the state's\n  description is left inside the 8 px line at those positions (N-5, unchanged), and Summary's hint was hidden under\n  the bar at one position at each landscape size (F-4, corrected by TR-4; section 25)*\n"),
  # R-4, beside 23.10's I4-AC2/AC3 row
  ("| **Not met at `143e516`; met at the revised head** at 390, 360 and 768 px, and at 800 × 360 and 844 × 390 |",
   "| **Not met at `143e516`; met at the revised head** at 390, 360 and 768 px, and at 800 × 360 and 844 × 390. *Corrected at the second targeted revisions (section 24.5, R-4): at the revised head (`a520dda`) I4-AC3 is met but for F-4, Summary's hint under the bar at one whole-pixel position at each landscape size (corrected by TR-4, P8); and a control pressed with a mouse near the bar was moved before the release (F-2, F-3; corrected by TR-3, P9). Sections 25.4 and 25.11* |"),
  # Amendments beside 24.4's criteria, after observing (section 25.10)
  ("Tab from it reaches `edit-summary` partly under the bar, and it is cleared with its hint shown (P11) |",
   "Tab from it reaches `edit-summary` partly under the bar, and it is cleared with its hint shown (P11). *Amended after observing (section 25.10, E-15): as first written P11 placed Summary where the browser's own scroll cleared it, so it did not depend on the module; it now places Summary with its first line above the scroll padding and its box across the bar, both asserted* |"),
  ("NC-P4 (TR3-D2 removed) fails P11; NC-P5 (the wait ends at the next frame, not at the release) fails P9 |",
   "NC-P4 (TR3-D2 removed) fails P11; NC-P5 (the wait ends at the next frame, not at the release) fails P9. *Amended after observing (section 25.10, E-15): NC-P4 survived P11 as first written, and is caught by P11 as corrected* |"),
  ("the keyboard rows are the same. Departures recorded, not hidden |",
   "the keyboard rows are the same. Departures recorded, not hidden. *Observed (section 25.3): met but for 24 double-click rows a version, delivered at `main`, lost at `a520dda` and at the candidate (IR-RL-9)* |"),
]
for a, b in edits:
    n = s.count(a)
    if n != 1:
        sys.exit(f"expected one occurrence, found {n}: {a[:70]!r}")
    s = s.replace(a, b)
open(p, "w", encoding="utf-8").write(s)
print("applied", len(edits))
