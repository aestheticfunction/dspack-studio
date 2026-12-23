# Limits of this review

## What it did not establish

- **One browser, emulated input.** Everything was run in one Chromium build (158, by Playwright 1.61.1) at emulated
  window sizes, with a mouse and taps produced by the browser's own input pipeline. No real device, no other browser
  engine and no screen reader was used. That is A8, retained in full and not begun. In particular: on a real phone a
  double tap may zoom or select a word before the page sees a second tap; a real phone's viewport changes height as
  the browser's own bars come and go; and Safari does not focus a button on a click. Each bears on IR-RL-9 and on F-5,
  and none can be read from here.
- **F-5's cause is attributed, not isolated.** The three heads of the pull request give the same places and `main`
  differs, and the scroll padding (I4-D1) is the one thing in the pull request that changes where the browser brings a
  focused control. I did not build the head without the scroll padding to show it.
- **F-5's extent.** I pressed Remove… for the states and for one data field of one composition, at sixteen window
  sizes, the first eight at every sixth pixel and the second eight at every third and only for the state with
  dependents. Other compositions, other lengths of the removing button's label (a state with one dependent, or with
  ten), other languages or text sizes, and browser zoom will move the band. The real double press was made at two
  sizes. I did not look for the same fault in the confirmations outside the inspector's scrolling panel (withdraw,
  restore, promote, discard, approve): the Publish tab was not shown in the composition used, and those confirmations
  are not in a panel that the browser scrolls when they take focus. They are not cleared by this review.
- **IR-RL-9's extent.** Repeated presses were made on fourteen controls in up to four placements, not on every control
  at every pixel. The inventory (one held press on every control that can be placed against the bar) shows what stands
  under the pointer after the move, by reading the page, not by pressing a second time. The band in which a second
  press reaches another control was measured on seven controls at two sizes.
- **Text selection** was tried in two fields (Summary and the new field's example value), with a double click, a
  triple click and a dragged press of 120 px, with the mouse only. In the single-line field a dragged press of this
  kind selects nothing at 390 × 844 and at 768 × 1024, at the head and at `main` alike and clear of the bar included,
  and selects normally at 844 × 390 at both. I did not find out why, and since the two builds agree in every case I
  drew no conclusion from it. Selection by touch (a long press, handles) was not tried.
- **The window's blur during a press** (TR3-D2) could not be exercised in a headless browser. My mutant that removes
  it survives the candidate's tests. It is read from the source, not observed.
- **Three of my ten mutants survive** the candidate's tests (the blur path, `pointercancel`, touch and pen tracking).
  I showed by other means that the second is not a fault at the head; the first and third are read from the source and
  from Chromium's behaviour as observed (a tap focuses after its release).
- **The comparison builds are mine.** The artifacts of `a520dda`, `143e516` and `main` used for comparison are the
  ones I built for the earlier reviews, kept in scratch space; they were not rebuilt.
- **CI was read, not rerun.** Run 50954818539 was read through GitHub's API and its log. My own complete experimental
  run is the independent check.
- **The V5 drawing budget** is a ratio of timings on a shared machine. My runs show whether the head differs from
  `a520dda` on this machine; they do not reproduce CI's reading.
- **Production** was read by GET requests at the start and the end. I cannot see what was served between. My first two
  reads at the end were made with a scratch directory that did not exist, so the public pages' bodies were not kept
  and their lines read empty; the Cloudflare part agreed with the start. I read a third time with the directory in
  place, and that is the one published.

## My own errors

- **F-5 was missed by both my earlier reviews.** The original review accepted the scroll padding at `143e516` without
  pressing any control that opens a confirmation near the bar. The second review pressed Remove… with a mouse only to
  see whether its click was delivered, and stopped there. The hazard was in `main` throughout and was widened by the
  head each of those reviews examined. It was found here only because this review was asked what a second press does.
- **My probe's first run of repeated presses disabled its own target.** The Later button moves a state down; after the
  first trial the state was last and Later was disabled, so 30 later "trials" at the head pressed a disabled control.
  They are labelled "not a trial" in the summary and are not counted. The probe was corrected to select another state,
  and Later was run again alone (36 trials). The comparison runs at the earlier builds used the corrected probe.
- **My summary first counted 36 trials as removals that were not.** Where the first click opened an element's own
  inspector, the lists it compared were no longer shown. Corrected before any figure was used; the count is 0.
- **My first try at a real double press assumed Undo would bring a removed state back.** It does not, so the later
  trials of that smoke run pressed on a composition already changed. Nothing from that run is published. The parts
  that replaced it (CX and CXT) make a fresh composition for every trial.
- **My probe's dragged selection was an artifact as first written.** It followed a triple click in the same field; a
  selection left by one trial comes back when the field is focused again, and a press on selected text drags the text
  and selects nothing new. The `drag` rows of `outputs/repeat/selection-at-*-summary.txt` are therefore not evidence
  of anything and I do not use them. A separate part (TD) collapses the selection while the field has focus, waits,
  and reads the field at each stage; section 7 rests on that.
- **The probe changed while the review ran.** Four versions of `zz-review-tr3.spec.ts` produced the outputs under
  `outputs/repeat/`. The differences between each version and the published one are in
  `outputs/repeat/probe-versions/`: the first produced the inventory, the repeated presses, the taps and the selection
  at the head; the second the confirmations at the four builds and the double presses; the third the comparisons at
  the earlier builds, the second group of sizes, the repeated use and Later; the published one the dragged selection.
  `outputs/alone-progress.txt` is the raw log. Its first line for each run names the default copy of the probe, and a
  bracketed line says where a later copy was run; between 09:49 and 10:39 UTC two runs wrote to it at once, so a start
  line there is not always followed by its own result, and each run's own output file is the authority. Later versions
  add parts and options and correct the Later case; no part was changed after its published output was produced,
  except as stated above. The published probe was not run again in full.
- **Runs that shared the machine.** The inventory, the repeated presses, the taps, the selection and the confirmation
  sweeps at the head ran while the keyboard probes were running, and some comparison runs ran beside one another. The
  candidate's spec at the head ran while I made four short runs of my own. All of these passed or gave the same
  figures at every repetition. The runs whose result depends on timing (the second review's pointer probes, the focus
  restoration, the V5 budget, the complete experimental suite) were run alone.
- **A background run stopped at its time limit** during the original probe's pairwise search, with two of eight tests
  done. The interrupted output is kept (`outputs/probe/interrupted/`) and the search was run again in full.
- **A slip in my own checkout.** While preparing a scratch tree I ran an index command in the wrong directory, which
  unstaged the review branch's index. I restored it at once and checked that every tracked file equals the branch's
  head. Nothing was committed or pushed in that state, and pull request #199's branch was never checked out there.

## What was and was not touched

- **Not touched:** pull request #199, its branch `claude/brave-ramanujan-9dup9k`, `main`, production, and my two
  earlier reviews as published.
- **Read only:** GitHub (the pull request, its commits, CI's run, jobs and logs) and Cloudflare (the Composer Worker's
  deployments, versions, settings and the database's size, by GET requests).
- **In scratch space only, never committed:** worktrees of the repository at `eebbb07` (to run the tests, to build,
  and to build the mutants), each restored to the head's source after every mutant; the artifacts built from them; and
  the probes while they ran.
- **Published:** this directory, on the reviewer's own branch `claude/gallant-ramanujan-ysz280`, in a commit that adds
  only this directory. No pull request was opened for it.
