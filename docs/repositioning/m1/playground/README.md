# M1 Interactive Playground (decisions 91 to 95)

**Status:** implemented for the product owner's evaluation, 2026-11-28. **Not merged or deployed.** Experimental build only. Local and synthetic: no model, no endpoint, no external tool, and nothing is booked, paid or published.

The Playground is where a designer experiences an agent-driven journey on the approved compositions, the way a person would meet it, and inspects what happened when they want to. It reuses everything that exists:
- the Library and its compositions;
- exact-version discovery and resolution;
- the one eligibility gate (`agentEligibility`);
- the governed host;
- input and data bindings;
- declared actions and transition intent;
- the commitment journal;
- the A2UI emission and Composer's own canvas.

## The workspace

Library and Playground are two destinations of one frame (header: **Library · Playground**). The Playground keeps the canvas-first layout and panel conventions:
- **Conversation** (left): your requests, the simulated agent's messages, and each step in words, each with **Inspect**.
- **The rendered composition** (centre): the latest agent message above it, then any open reservation or refusal, then the governed screen. On a phone the simulation controls fold into one disclosure, so the screen comes first.
- **Inspector** (right):
  - **Now**: composition and exact version, state and why, governance, authorization, last action, transition, simulated tool, commitment.
  - The selected step.
  - **Why this version**, with other versions that are never given to the agent.
  - The simulated reservation.
  - A test withdrawal.
  - **Technical details**, closed: exact reference, surface, pins, the redacted event, the A2UI creation batch, and the machine-readable trace.
- **Test in Playground**: on an eligible approved version in the Library, and on each eligible entry in the Agents view.

## How it works

| Piece | File | What it does |
|---|---|---|
| Simulated agent | `apps/composer/experimental/workspace/simulator.ts` | Scripted tasks only. A request names one by its words, or it is refused with the tasks it can run. Each step names the composition it needs and what it must declare. The agent chooses from `agentCatalog` (eligible descriptors only), the newest version that meets the step, or the pinned one when launched from the Library. Synthetic tools: `search_hotels`, `hold_choice`, `reserve_hotel` |
| Session | `apps/composer/experimental/workspace/session.ts` | One governed host per session (composer-core `createHost`, plus a new `include` for a composition resolved later). It authorizes, shows, acts, settles and records |
| View | `apps/composer/experimental/workspace/playground.tsx` | The workspace above. Real events from the canvas go to the session |
| Discovery | `apps/composer/experimental/workspace/discovery.ts` | Adds `agentCatalog` (what an agent is given) and `authorizeReference` (shared by `resolve` and the session). `discover` and `resolve` are unchanged |

**State and transitions.**
- The next screen is chosen only by the data the simulated tool returns, through the existing state selection.
- An action's `leadsTo` is compared with what happened, never followed. The comparison reads:
  - **Matches intended transition**;
  - **Does not match intended transition**;
  - **No transition intention declared** (also said when the next screen is another composition, since intent names states within one composition);
  - **Transition refused by applicable rules**.
- An example chosen in the controls is marked **Isolated example, not a transition**, and nothing on it runs.

**The local acceptance boundary (decision 94).**
- **Actions:** before each one, the authority is read and the exact version evaluated. The host then accepts or refuses it in the same synchronous step, with nothing awaited in between.
- **New screens:** checked before a screen is shown, and again once it is prepared. A tool's answer is presented only through the same check, so a withdrawal while a tool runs or a screen renders means that screen is never exposed.
- **After a withdrawal:** the session's host refuses that composition for the rest of the session. Nothing restores it in the session, and nothing else is used in its place. An accepted commitment can still be reconciled by its key.
- **Unavailable authority:** new actions are refused.
- **Limit:** two tabs are not atomic. An action read as authorized here can be accepted at the instant another tab withdraws.

**Private values.**
- Only redacted events are recorded (`host.redact`), and the trace export is built from those records.
- The search tool reads destination, dates and guests only.
- The host never carries a private value into a replacement.
- Sessions are not persisted. Only commitment metadata is kept.

## The hotel journey

Hotel search v1 is historical and ineligible. Its private field is unmasked, and it is never changed.

1. **Correct Hotel search** through the existing authoring: create draft v2, mask the field, run the checks, approve it on this device.
2. Optionally, approve **Hotel results v2** (the packaged draft) with Choose intended to lead to Confirm and Back to Ready.
3. In the Playground, start **Reserve a hotel**.
4. The agent discovers and resolves the eligible **Hotel search v2**, and says why. v1 is listed as "never given to the agent".
5. Type the travel details. Invalid input (12 guests) is refused by the host, and what you typed stays. Dates the tool rejects lead back to the search in its Invalid state, with your non-private values carried and focus kept.
6. **Search hotels**: the agent discovers and resolves **Hotel results** and shows three synthetic hotels.
7. **Choose Hotel Miradouro**: the second card's own payload (`h-102`) is checked by the host. The data chooses **Confirm**, which matches the intent when v2 is used.
8. **Back to results** (cancel) or **Reserve Hotel Miradouro**: a commitment is kept before anything runs, pending, then succeeded (simulated).
9. Inspect the action, the state, the transition and the settlement in the inspector. The machine-readable trace is under Technical details.

## Screenshots

| | |
|---|---|
| ![](01-start.png) | ![](02-search.png) |
| 1. A clear starting point | 2. Hotel search v2 discovered; v1 never given to the agent |
| ![](03-invalid-input.png) | ![](04-results.png) |
| 3. Invalid input refused; what was typed stays | 4. Hotel results resolved; three synthetic hotels |
| ![](05-confirm-matches.png) | ![](06-does-not-match.png) |
| 5. The second card's choice; matches the intended transition | 6. Unexpected next data: does not match the intent; the data decides |
| ![](07-refused-transition.png) | ![](08-reserved.png) |
| 7. Unacceptable data: transition refused by the rules | 8. Reserved (simulated): pending, then succeeded |
| ![](09-duplicate-conflict.png) | ![](10-governed-refusal.png) |
| 9. Pressed again: duplicate; a conflicting outcome refused | 10. One hotel: refused by the review rule; the search stays |
| ![](11-empty.png) | ![](12-isolated-example.png) |
| 11. No hotels: the empty state | 12. An isolated example: marked, nothing on it runs |
| ![](13-no-eligible-version.png) | ![](14-unknown.png) |
| 13. No eligible Hotel search: the task cannot run; nothing substituted | 14. Outcome unknown: reconcile by key |
| ![](15-pending-after-reload.png) | ![](16-withdrawn-while-shown.png) |
| 15. Pending, kept across a reload, settle-only | 16. Withdrawn while shown: nothing on it runs |
| ![](17-reconciled-after-withdrawal.png) | ![](21-1024.png) |
| 17. Withdrawn from another tab while pending; still reconciled | 1024 px with the inspector |
| ![](18-phone-canvas.png) | ![](19-phone-inspector.png) |
| 390 px: the canvas first | 390 px: the inspector sheet |
| ![](20-phone-conversation.png) | ![](22-neutral-light.png) |
| 390 px: the conversation sheet | Neutral light appearance: the chrome changes, the composition does not |

## Evaluating it yourself

Build and serve the experimental build:

```bash
pnpm --filter composer build:experimental
```

```bash
COMPOSER_OUT_DIR=out-experimental PORT=3315 node e2e/serve-composer.mjs
```

Open http://localhost:3315, choose **Library**, then follow these steps.

1. **Fix the private field.** Choose Hotel search, then Create draft. In the Inspector, use the fix for the private field (mask it), run the checks and approve.
2. **Optional: intent.** Choose Hotel results v2 Draft and open Structure. In the Inspector, edit states and tick Choose → Confirm and Back → Ready, then run the checks and approve.
3. **Start the journey.** Choose **Playground** in the header, then **Start "Reserve a hotel"** (or type "reserve a hotel in Lisbon"). Try "book a flight" to see an unsupported request refused.
4. **Run the journey.** Type a destination, dates in the form YYYY-MM-DD and guests. Try 12 guests, or check-out before check-in.
5. **Try each destination:**
   - Lisbon (three hotels);
   - Porto (two);
   - Sintra (one: refused by the review rule);
   - Faro (none: the empty state).
6. **Try the Simulated tools menu:**
   - unexpected next data;
   - unacceptable data;
   - reservation fails, unknown, or stays pending.
7. **Isolated examples:** show one composition example on its own, then return to the journey.
8. **Authorization:** in the Inspector, under Test authorization, withdraw the shown version. Or withdraw it in the Library in another tab: the Playground applies it at once.
9. **Reload while a reservation is pending:** start again, and the reservation is offered for reconciliation.

## Evidence

**Unit tests:**
- `session.test.ts` (16):
  - unsupported request;
  - the agent catalog holds no excluded version, reason or draft;
  - no eligible version, no substitute;
  - the journey with validation, repeated-item payloads, carried values and stale surfaces;
  - governed refusal and empty results;
  - matches, does not match, and refused transitions;
  - duplicate and conflict;
  - failed then retried with a new key;
  - unknown then reconciled;
  - pending across a reload;
  - withdrawal after resolution, while shown, while a tool runs or a screen is prepared, and while pending;
  - stale after a restoration elsewhere;
  - unavailable authority;
  - redaction across records, trace and storage.
- composer-core `host.test.ts`: three tests for `include`.

**Browser** (`e2e/composer-playground.spec.ts`, 10):
- the journey;
- the scenarios;
- no eligible version, and Test in Playground;
- the consequential outcomes and the reload;
- withdrawal in this tab and from another;
- axe, keyboard and no horizontal overflow at 1440, 1280, 1024 and 390 px;
- the six appearances leave the rendered composition unchanged.

**Failing first:** the test for a withdrawal while a reservation is pending failed on the first implementation. It skipped re-evaluating a screen that was already inactive. It passes now.

## Limitations

- **Local and synthetic.** One browser. The simulated agent runs scripted tasks only, and its tools are fixtures. The commitment journal is not transaction-safe. Cross-tab acceptance is not atomic.
- **Eligibility on this device.** It is evaluated here, against this tab's checks. The server-side boundary (decision 90) is the direction for external consumption and is not implemented.
- **No live model and no completeness check.** Nothing judges whether a task is complete beyond the scripted steps.
- **One scripted task**, using the two hotel compositions. Other eligible compositions can be launched, and the agent says it has no task for them.
- **Sessions are not kept** across a reload. Only open commitments are.
