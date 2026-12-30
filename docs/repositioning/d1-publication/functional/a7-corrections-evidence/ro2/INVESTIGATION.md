# RO-2 "Ask again keeps keyboard focus while it asks, and says so": bounded, read-only investigation

29 December 2026, 18:20 to 19:15 UTC. Candidate `eeebc8e1`, baseline `main` `92c73fa2`. All instrumentation was outside the repository. No RO-2 correction is committed.
Test: `e2e/composer-v6d.spec.ts:102`, failing at line 131.

## 1. Answer

**A synchronization race in the test, on a state that is real but very short. Inherited from `main`; not a regression from #207. The application did what it should in every traced press.**

The button says "Checking…" for about 5 to 22 ms. The test presses Enter without waiting for its own sampler to have started. Normally the sampler starts 2 to 7 ms *after* the press and its
first look lands inside the state by luck. When the test runner is late, the first look comes after the answer is back, and nothing is left to see.

| Confidence | In | Why |
|---|---|---|
| Very high | The mechanism | Every traced miss, 42 of 42, is one of the two routes in section 3. Every traced run with a look inside the state saw it. Fixing the order makes it certain either way: 80 of 80 missed, 80 of 80 seen |
| High | That a race of this kind is what failed in CI, four times | Same line, same words sampled, focus kept, both builds. **Not proven:** CI kept no timing, so it cannot say which route it was |
| Likely, not proven | The two early local failures with a log | The same signature |
| Not known | The first failure (A4) | Its record gives the test but not the line |

## 2. The questions

| Question | Answer |
|---|---|
| Is the key received and acted on? | **Yes, in every traced press.** Keydown, then click |
| Does discovery start? | **Yes, always.** 48 hashes on each press |
| Is the state set, drawn and exposed? | **Set: always**, 2.5 ms after the key at the median, 10 ms at most in normal drawing. **Drawn: in all 48 traces at normal drawing**, for 1 to 3 frames; in only 23 of 48 with drawing slowed. **Exposed: yes while it stands:** held open, the browser's accessibility tree reads "Checking…", unavailable, focusable, focused |
| Does the sampler start and end when intended? | **It does not start when intended.** Its comment says "every frame from the key press". Nothing orders the two: it began from 25 ms before the key to 39 ms after. It ends as intended, about 1.5 s after the answer |
| Absent, too brief, or missed? | **Too brief to rely on, and missed through synchronization. Never absent** |
| Could a person lose feedback, or repeat an action? | See section 5. No harmful repeat. The feedback is real but too short to notice |

## 3. Why it is so short, and the two ways to miss it

The evaluation itself takes about 4 to 12 ms. After an input, Chromium puts off other work until it has drawn, for about 50 ms at most. That is what usually stretches the state to the next frame.
With that rule switched off, the same sampler missed 37 of 40; with it on, 0 of 40. It is the browser's rule, not a promise of the application.

| Route | What happens | Seen when |
|---|---|---|
| **A. The sampler starts too late** | The answer is back before the first look | Only the test runner slowed: 9 of 24 traced, all by this route |
| **B. The sampler starts first, and no frame is drawn in time** | The browser stops waiting after about 50 ms, the evaluation ends, and the next frame finds "Ask again" | Drawing slowed, the sampler usually first: 33 of 88 traced, all by this route |

How narrow it is with nothing arranged: the first look came with 2.9 to 20.5 ms to spare, and under 5 ms in 4 of 23.

## 4. Reproduction

Both A2UI versions, half each. The two builds ran side by side under the same conditions. "Unchanged" means no instrument in the test or the page.

| | Condition | Candidate | `main` |
|---|---|---|---|
| **Natural** | Nothing arranged, unchanged | 0 of 16 failed | 0 of 16 failed |
| Natural, traced | Nothing arranged | 0 of 12 | 0 of 12 |
| Loaded evenly, traced | 12 busy threads, two workers as in CI | 0 of 18 | 0 of 18 |
| **Arranged from outside, unchanged** | **Only the test runner slowed** | **7 of 12 failed** | **7 of 12 failed** |
| Arranged from outside, unchanged | Only drawing slowed, or paused | 2 of 56 failed | 1 of 56 failed |

**No failure came up naturally or under even load.** The arranged ones use processor scheduling and pauses only; nothing in the page, the application or the test. All 17 give CI's exact result: line 131, only "Ask again", focus kept.
That CI's shared machine is sometimes late in this way is plausible and was not measured.

**Induced, with the order made certain** (10 presses in each case, build and version; the same on both builds and versions):

| Order | Words seen |
|---|---|
| Sampler first, frames as they come | 40 of 40 |
| Sampler first, frames 200 ms late | 0 of 40 |
| Sampler after the answer | 0 of 40 |
| Sampler first, the work made to take 120 ms (probe only) | 40 of 40 |

**The seven occurrences.** Read again in the records and kept logs: A4 (local), A6.3b (local), L-2 (local), and CI runs 50604274911, 51509795151, 52216685161 and 52505885283. In all six with a log, line 131 failed and
focus was kept. None holds timing. Five were at A2UI 0.9.1 and two at 1.0; the traces show no difference between versions. An earlier review had measured 5 to 21 ms and left open whether the state "never appeared"; that is now answered. The test, its helpers, the
panel and the discovery code are identical on both builds.

## 5. What a person meets

- **Repeated actions: safe.** While it says "Checking…", three further presses (Enter, Space, click) start nothing. Four quick Enters asked once. Enter held down asks again each time the answer is back: 8 presses, 8 evaluations.
  They only read; stored data was identical before and after, and focus stayed.
- **Sighted designer:** one to three frames is too short to notice. If the answer is the same, nothing visibly confirms that asking happened. If asking ever takes long, the words do stay.
- **Screen-reader user:** the name and state are exposed while they stand, but probably too briefly to be spoken, and **no live region says that it has finished** (0 of 136 traced presses). No real screen reader was tried.

This is a small, genuine feedback gap, the same on `main`. **It does not cause RO-2 and correcting the test does not address it.** Nothing is lost or wrongly done. **Pilot A: no new condition.** I recommend it for A8, with a real
screen reader: whether "asked again, nothing changed" should be said once the answer is back. That would be a design decision, not a longer "Checking…".

## 6. The smallest correction, tried in scratch only

**Test only, one test, no application change** ([ev/ro2-correction.diff](ev/ro2-correction.diff)):

1. The watcher is in place before Enter is pressed. This closes route A.
2. The button's words are read whenever they change, instead of once a frame. This closes route B.

Step 1 alone is not enough: with drawing slowed and the sampler usually first, 33 of 88 were missed.

Every assertion is kept as written. The 1.5 s window and the focus check at each frame are kept. No retry, longer timeout or held state.

| | Before | After |
|---|---|---|
| Only the test runner slowed | 14 of 24 failed | 0 of 24 |
| Only drawing slowed | 1 of 72 failed | 0 of 36 |
| Drawing paused | 2 of 40 failed | 0 of 40 |
| Normal, `main` | 0 of 16 | 0 of 16 |
| The whole file, both versions | | 44 of 44 pass |

| Negative control (a build with one fault), at both versions | Unchanged test | Corrected test |
|---|---|---|
| Never says or marks that it is checking | fails | fails |
| Says "Checking…" but is not marked unavailable | fails | fails |
| Marked unavailable but says nothing | fails | fails |
| Really disabled, so focus is lost | fails, on focus | fails, on focus |
| The press does nothing | fails | fails |
| Never comes back | fails | fails |

**Consequence to accept: the corrected test proves that the button said so, not that a frame showed it.** The old test appeared to prove that a frame showed it, but it depended on timing. A test that proves drawing would have to hold the evaluation open, which your brief rules out.

## 7. Recommended disposition

- **RO-2: cause established (test synchronization, inherited). Close it when a correction is merged.** Until then it can fail any CI run.
- Authorize the test correction as its own commit.
- Carry the feedback gap to A8 as a nonblocking observation.
- Before a push: the test at both versions, the two slowed conditions and the six controls, on the committed change.

## 8. Limits

One container with 4 processors, emulated headless Chromium of a newer build than CI's (1243; the repository pins 1228). Chromium's draw-first rule was identified by switching it off, on this build only.
Some traces ran while Q2's suite was using part of the machine. One first probe failed because Playwright refuses to click an unavailable button; it was redone with a plain mouse press. A first attempt to slow the runner did not take hold; its 24 runs all passed and are kept as `light-onebusy`.

## 9. Files

`ev/`: every log, trace (`obs-*.jsonl`) and the correction. Probes: `ro2-probe.spec.ts`, `ro2-order.spec.ts`, `ro2-light.spec.ts`. Conditions: `starve.py` (drawing), `starve-runner.py` (test runner), `stall.py` (drawing paused). Summaries: `stat.py`, `light.py`, `order.py`.
