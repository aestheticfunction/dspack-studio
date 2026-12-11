# The reviewer's 53 attribution cases, before and after C-A1-1

- **Before:** the reviewer's own output at `14af99f`, [`a1-review/evidence/out/p1-attribution.txt`](../../../a1-review/evidence/out/p1-attribution.txt).
- **After:** the same probe, [`p1-attribution.mts.txt`](p1-attribution.mts.txt), run at the correction; its output is [`p1-attribution-after.txt`](p1-attribution-after.txt).
  The script is the reviewer's, with one change: its import points at this tree's `composer-core`.
- **Expected** is the reviewer's own judgement of each case ("honest"), unchanged.
- **The reviewer's narrowed column** was the reviewer's reference version of the correction. In every case the corrected code now gives the same answer, so the after-output flags no case.

**15 cases corrected, 38 unchanged.** Every corrected case was one the reviewer flagged, and every flagged case is corrected.

| # | Group | Case | Played and named, before | After | Expected | Next Keep, after |
|---|---|---|---|---|---|---|
| 1 | G genuine | one refinement, kept, unchanged | ex.chat-1 named after ex.plan | unchanged | sample | “Plan comparison (demo replay)”, record example-replay of ex.plan “Plan comparison” |
| 2 | G genuine | two generations: (refined), then (refined 2) | ex.chat-2 named after ex.plan | unchanged | sample | “Plan comparison (demo replay)”, record example-replay of ex.plan “Plan comparison” |
| 3 | G genuine | three generations | ex.chat-3 named after ex.plan | unchanged | sample | “Plan comparison (demo replay)”, record example-replay of ex.plan “Plan comparison” |
| 4 | G genuine | a second generation whose record names the first kept screen | ex.chat-2 named after ex.plan | unchanged | sample | “Plan comparison (demo replay)”, record example-replay of ex.plan “Plan comparison” |
| 5 | G genuine | legacy sentence, unchanged | ex.chat-1 named after ex.plan | unchanged | sample | “Plan comparison (demo replay)”, record example-replay of ex.plan “Plan comparison” |
| 6 | G genuine | key order differs, nothing else | ex.chat-1 named after ex.plan | unchanged | sample | “Plan comparison (demo replay)”, record example-replay of ex.plan “Plan comparison” |
| 7 | D first text | first text reworded, marker kept: “Choose your own plan (refined)” | ex.chat-1 as itself | unchanged | itself | “Plan comparison (demo replay) (demo replay)”, record example-replay of ex.chat-1 “Plan comparison (demo replay)” |
| 8 | D first text | first text: marker removed (now equal to the sample) | ex.chat-1 named after ex.plan | unchanged | sample (same content) | “Plan comparison (demo replay)”, record example-replay of ex.plan “Plan comparison” |
| 9 | D first text | first text: marker number changed to (refined 7) | ex.chat-1 named after ex.plan | unchanged | cannot be told from seven refinements | “Plan comparison (demo replay)”, record example-replay of ex.plan “Plan comparison” |
| 10 | D first text | first text: a second marker typed after the first | ex.chat-1 as itself | unchanged | itself | “Plan comparison (demo replay) (demo replay)”, record example-replay of ex.chat-1 “Plan comparison (demo replay)” |
| 11 | D first text | first text: marker in other letters, “(Refined)” | ex.chat-1 as itself | unchanged | itself | “Plan comparison (demo replay) (demo replay)”, record example-replay of ex.chat-1 “Plan comparison (demo replay)” |
| 12 | D later text | third text “Continue (edited)” | ex.chat-1 as itself | unchanged | itself | “Plan comparison (demo replay) (demo replay)”, record example-replay of ex.chat-1 “Plan comparison (demo replay)” |
| 13 | D later text | third text “Continue (refined)” | ex.chat-1 named after ex.plan | **ex.chat-1 as itself** | itself | “Plan comparison (demo replay) (demo replay)”, record example-replay of ex.chat-1 “Plan comparison (demo replay)” |
| 14 | D later text | third text “Continue (refined 3)” | ex.chat-1 named after ex.plan | **ex.chat-1 as itself** | itself | “Plan comparison (demo replay) (demo replay)”, record example-replay of ex.chat-1 “Plan comparison (demo replay)” |
| 15 | D later text | second text “Popular (refined)” | ex.chat-1 named after ex.plan | **ex.chat-1 as itself** | itself | “Plan comparison (demo replay) (demo replay)”, record example-replay of ex.chat-1 “Plan comparison (demo replay)” |
| 16 | D later text | every text given a marker | ex.chat-1 named after ex.plan | **ex.chat-1 as itself** | itself | “Plan comparison (demo replay) (demo replay)”, record example-replay of ex.chat-1 “Plan comparison (demo replay)” |
| 17 | D later text | no scripted marker at all, only “Continue (refined)” | ex.chat-1 named after ex.plan | **ex.chat-1 as itself** | itself | “Plan comparison (demo replay) (demo replay)”, record example-replay of ex.chat-1 “Plan comparison (demo replay)” |
| 18 | D property | a label “Continue (refined)” | ex.chat-1 named after ex.plan | **ex.chat-1 as itself** | itself | “Plan comparison (demo replay) (demo replay)”, record example-replay of ex.chat-1 “Plan comparison (demo replay)” |
| 19 | D property | a variant “secondary (refined)” | ex.chat-1 named after ex.plan | **ex.chat-1 as itself** | itself | “Plan comparison (demo replay) (demo replay)”, record example-replay of ex.chat-1 “Plan comparison (demo replay)” |
| 20 | D property | a component's id “go (refined 2)” | ex.chat-1 named after ex.plan | **ex.chat-1 as itself** | itself | “Plan comparison (demo replay) (demo replay)”, record example-replay of ex.chat-1 “Plan comparison (demo replay)” |
| 21 | D property | the component name “button (refined)” | ex.chat-1 named after ex.plan | **ex.chat-1 as itself** | itself | “Plan comparison (demo replay) (demo replay)”, record example-replay of ex.chat-1 “Plan comparison (demo replay)” |
| 22 | D top id | a top-level id “refined” on a surface that has text | ex.chat-1 named after ex.plan | **ex.chat-1 as itself** | itself | “Plan comparison (demo replay) (demo replay)”, record example-replay of ex.chat-1 “Plan comparison (demo replay)” |
| 23 | D top id | a top-level id “refined 4” on a surface that has text | ex.chat-1 named after ex.plan | **ex.chat-1 as itself** | itself | “Plan comparison (demo replay) (demo replay)”, record example-replay of ex.chat-1 “Plan comparison (demo replay)” |
| 24 | D top id | a top-level id “mine” on a surface that has text | ex.chat-1 as itself | unchanged | itself | “Plan comparison (demo replay) (demo replay)”, record example-replay of ex.chat-1 “Plan comparison (demo replay)” |
| 25 | D structure | a new text node “New (refined)” added | ex.chat-1 as itself | unchanged | itself | “Plan comparison (demo replay) (demo replay)”, record example-replay of ex.chat-1 “Plan comparison (demo replay)” |
| 26 | D structure | the second node removed | ex.chat-1 as itself | unchanged | itself | “Plan comparison (demo replay) (demo replay)”, record example-replay of ex.chat-1 “Plan comparison (demo replay)” |
| 27 | R sample has it | sample's second text is “Olive oil (refined)”; kept replay unchanged | ex.chat-1 named after ex.plan | unchanged | sample | “Plan comparison (demo replay)”, record example-replay of ex.plan “Plan comparison” |
| 28 | R sample has it | … the designer changes it to “Olive oil” | ex.chat-1 named after ex.plan | **ex.chat-1 as itself** | itself | “Plan comparison (demo replay) (demo replay)”, record example-replay of ex.chat-1 “Plan comparison (demo replay)” |
| 29 | R sample has it | … the designer changes it to “Olive oil (refined 2)” | ex.chat-1 named after ex.plan | **ex.chat-1 as itself** | itself | “Plan comparison (demo replay) (demo replay)”, record example-replay of ex.chat-1 “Plan comparison (demo replay)” |
| 30 | N no text | sample has no text and no top-level id; one refinement | ex.chat-1 named after ex.plan | unchanged | sample | “Plan comparison (demo replay)”, record example-replay of ex.plan “Plan comparison” |
| 31 | N no text | … two generations (id “refined 2”) | ex.chat-2 named after ex.plan | unchanged | sample | “Plan comparison (demo replay)”, record example-replay of ex.plan “Plan comparison” |
| 32 | N no text | sample has no text but a top-level id “orig”; one refinement overwrites it | ex.chat-1 as itself | unchanged | sample (scripted change only) | “Plan comparison (demo replay) (demo replay)”, record example-replay of ex.chat-1 “Plan comparison (demo replay)” |
| 33 | N no text | sample has no text; the designer sets id “refined 9” by hand | ex.chat-1 named after ex.plan | unchanged | cannot be told from nine refinements | “Plan comparison (demo replay)”, record example-replay of ex.plan “Plan comparison” |
| 34 | S source | the source is missing | ex.chat-1 as itself | unchanged | itself | “Plan comparison (demo replay) (demo replay)”, record example-replay of ex.chat-1 “Plan comparison (demo replay)” |
| 35 | S source | the source was renamed, same surface | ex.chat-1 named after ex.plan | unchanged | sample, under its new name | “Pricing tiers (demo replay)”, record example-replay of ex.plan “Pricing tiers” |
| 36 | S source | the source id now holds another surface | ex.chat-1 as itself | unchanged | itself | “Plan comparison (demo replay) (demo replay)”, record example-replay of ex.chat-1 “Plan comparison (demo replay)” |
| 37 | S source | the source changed by a marker-shaped ending only (“Continue (refined)”) | ex.chat-1 named after ex.plan | **ex.chat-1 as itself** | itself | “Plan comparison (demo replay) (demo replay)”, record example-replay of ex.chat-1 “Plan comparison (demo replay)” |
| 38 | S source | a structured copy is the last of the purpose, unchanged | ex.plan as itself | unchanged | the sample is played | “Plan comparison (demo replay)”, record example-replay of ex.plan “Plan comparison” |
| 39 | S source | a structured copy is the last, changed | ex.plan as itself | unchanged | the sample is played | “Plan comparison (demo replay)”, record example-replay of ex.plan “Plan comparison” |
| 40 | S source | only copies of the purpose exist | nothing | unchanged | nothing to play | — |
| 41 | S source | legacy sentence, edited | ex.chat-1 as itself | unchanged | itself | “Plan comparison (demo replay) (demo replay)”, record example-replay of ex.chat-1 “Plan comparison (demo replay)” |
| 42 | S source | legacy sentence, edited by a marker-shaped ending | ex.chat-1 named after ex.plan | **ex.chat-1 as itself** | itself | “Plan comparison (demo replay) (demo replay)”, record example-replay of ex.chat-1 “Plan comparison (demo replay)” |
| 43 | S source | legacy sentence, no marker at all (a pre-A1 copy), unchanged | ex.chat-1 named after ex.plan | unchanged | sample (same content) | “Plan comparison (demo replay)”, record example-replay of ex.plan “Plan comparison” |
| 44 | S source | ordinary duplicate: no record, same surface | ex.chat-1 as itself | unchanged | itself | “Plan comparison (demo replay) (demo replay)”, record example-replay of ex.chat-1 “Plan comparison (demo replay)” |
| 45 | S source | malformed record, no sentence | ex.chat-1 as itself | unchanged | itself (the record is unreadable) | “Plan comparison (demo replay) (demo replay)”, record example-replay of ex.chat-1 “Plan comparison (demo replay)” |
| 46 | S source | malformed record beside a legacy sentence | ex.chat-1 named after ex.plan | unchanged | sample (read from the sentence) | “Plan comparison (demo replay)”, record example-replay of ex.plan “Plan comparison” |
| 47 | S source | a kept replay's record names a copy with the same surface | ex.chat-2 named after ex.plan | unchanged | see the note | “Plan comparison (demo replay)”, record example-replay of ex.plan “Plan comparison” |
| 48 | S cycle | two kept replays that name each other | ex.b named after ex.a | unchanged | ends | “Plan comparison (demo replay) (demo replay)”, record example-replay of ex.a “Plan comparison (demo replay)” |
| 49 | S cycle | a kept replay that names itself | ex.chat-1 as itself | unchanged | itself | “Plan comparison (demo replay) (demo replay)”, record example-replay of ex.chat-1 “Plan comparison (demo replay)” |
| 50 | S cycle | a cycle of three with the sample outside it | ex.c named after ex.a | unchanged | ends | “Plan comparison (demo replay) (demo replay)”, record example-replay of ex.a “Plan comparison (demo replay)” |
| 51 | S cross | the record names another purpose's example with the same surface | ex.chat-1 named after ex.other | unchanged | see the note | “Another purpose's example (demo replay)”, record example-replay of ex.other “Another purpose's example” |
| 52 | S cross | another purpose's copy is last in the contract | ex.plan as itself | unchanged | the sample is played | “Plan comparison (demo replay)”, record example-replay of ex.plan “Plan comparison” |
| 53 | S cross | another purpose's kept replay names this purpose's sample | ex.chat-1 named after ex.plan | unchanged | this purpose's own | “Plan comparison (demo replay)”, record example-replay of ex.plan “Plan comparison” |
