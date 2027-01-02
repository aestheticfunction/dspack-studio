Increment 3 (H3) of the accepted pre-activation assessment. **Draft: waiting for a focused independent re-review of R-1, and for a designer's reading. Not to be merged, and nothing is deployed or activated.**

## R-1, from the independent review

The [review](`` https://github.com/aestheticfunction/dspack-studio/blob/659d9c30a34066e4f96fe02b9ed9b261561c9fd5/docs/repositioning/d1-publication/h3-disclosures-review/REVIEW.md) `` of `0b9917fd` returned **REVISE** for one defect: an Ollama model found by the local agent, with no address saved in Settings, was said to be at "the address in Settings", while the agent used its own. **Corrected in words only.** Unless an address is saved, New screen, New journey, the outline editor, Try again, Change it and Settings now name the agent's own address. Routing and `state.tsx` are unchanged, and the default build is still `main`'s but for generated names.

A new spec runs the built page against the real agent with stub model servers: 6 of its 8 cases failed before the change, the 2 with a saved address being controls, and all 8 pass after. The review's own probes find no false sentence.

The redesigned interface now says what is saved, what is sent and to whom, and that visits are measured. One artifact serves public Composer (hosted AI off) and the pilot (on): the pilot-only paragraph shows only where `/api/models` speaks for the caller. The public site's present artifact is the same program as `main`'s. H4 (#209) is merged into the branch, its Worker unchanged.

## What is sent is now said before every press

- **New screen and New journey**, above the button.
- **The outline editor**, above "Create the journey and draft its steps". A ready-made outline opened from the Build page sent without the words; that was missed at first.
- **A draft's Try again and Change it**, for the model the press will use, which is not always the one chosen. The draft's own model is used while it is offered, and the local agent takes the provider chosen now. So a local draft can go to **another** local model, and an Ollama draft with no local model chosen goes to **the agent's own** Ollama address. Which model is used is unchanged; only the words are new.

`state.tsx` is not edited, so the routing is written out a second time in `disclosure.ts`; the page tests hold the two together by comparing the words with what is posted.

## One change of layout to look at

The words make the draft's bar about 223 px tall at 390 px. On a narrow window where words and bar pass 30% of the height (390 × 667, not 390 × 844), **the bar no longer sticks**: it stays directly under the screen, as it already does on short windows. Existing tests found two faults before this push, focused controls covered at 320 × 720 and the discard button moving under the finger; both are corrected.

## One thing the verified facts did not hold

**Screens a person keeps are sent to the model, with the requests that made them.** A test reads this from what the page posts, and it passes on `main` too: nothing about sending changed, only what is said.

## Accepted by the owner, 1 January

The revised layout, the Ollama wording, the hosted-model fallback, the additional privacy corrections, the kept-screens sentence and the pilot's paragraph about its own record, which now says "request and refusal counts".

## Carried forward, not changed

- A notice in `state.tsx` says a local model "runs on your machine": a release correction to coordinate with SW-1 (#211). A trial merge with #211 is clean.
- A draft's Technical details name the model reference it was made with, whichever provider got the request.
- "This device only" in the application bar.

## CI

| Run | Head | Result |
|---|---|---|
| [53077533406](https://github.com/aestheticfunction/dspack-studio/actions/runs/53077533406) | `a07810ed` | **Failed** on `usefulness-sheet.spec.ts`, inherited from `main`; test-only correction, shown before it was pushed |
| [53083672919](https://github.com/aestheticfunction/dspack-studio/actions/runs/53083672919) | `657c911b` | **Passed**, first attempt; before H4 merged |
| [53157041748](https://github.com/aestheticfunction/dspack-studio/actions/runs/53157041748) | `0b9917fd` | **Passed**, first attempt, merged into `main` at `a59efe3f` (H4 included). The review then found R-1 |
| [53195182700](https://github.com/aestheticfunction/dspack-studio/actions/runs/53195182700) | `f6d9068f` | R-1 corrected. **Passed**, first attempt, merged into `main` at `a59efe3f`. Redesigned 2,365 passed and 5 skipped; real-agent, redesigned and local-only, 18 passed (the 8 new R-1 cases among them); smoke 294, agent 91, local-only 97, exhibit 111 and 4 skipped; `protocol-p0` passed |

## Not done, and not claimed

- **The designer's reading.** [reading.md](``` https://github.com/aestheticfunction/dspack-studio/blob/claude/keen-feynman-twmhuo/docs/repositioning/d1-publication/functional/disclosures-evidence/reading.md) ```
- **The owner's look at the signed-in pilot for `cloudflareinsights`.**
- What the analytics tag sends was not read: its script's host is blocked in the session.
- No screen reader, real device or live site.
- The record in the branch was written before run 53195182700 and does not hold its result.

Record, facts table and evidence: [DISCLOSURES.md](https://github.com/aestheticfunction/dspack-studio/blob/claude/keen-feynman-twmhuo/docs/repositioning/d1-publication/functional/DISCLOSURES.md).

https://claude.ai/code/session_013DBMAe6P4Qi5R3EW5oiEfa


---
_Generated by [Claude Code](https://claude.ai/code)_
