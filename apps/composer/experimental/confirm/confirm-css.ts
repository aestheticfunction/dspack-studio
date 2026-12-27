/**
 * How a question in place, and the words that follow it, are drawn (question.tsx). Colours come from the page's own variables. The columns are put.ts's
 * once the question is placed; these are for one asked by a key from elsewhere, and after the window changes size.
 */
export const confirmCss = `
.cf.cf { display: grid; grid-template-columns: minmax(0, 1fr) 36px fit-content(calc(100% - 132px)); gap: 8px 0; align-items: start; min-width: 0; box-sizing: border-box; overflow-wrap: anywhere; }
.cf > * { grid-column: 1 / -1; min-width: 0; box-sizing: border-box; }
.cf > button { white-space: normal; max-width: 100%; }
.cf__words { grid-row: 1; display: grid; gap: 6px; min-width: 0; }
.cf__title { margin: 0; font-size: 14px; font-weight: 600; line-height: 1.45; color: var(--fg); }
.cf__what { display: grid; gap: 6px; min-width: 0; font-size: 14px; line-height: 1.5; color: var(--fg-body); }
.cf__what :is(p, ul) { margin: 0; }
.cf__where { grid-row: 2; margin: 0; font-size: 13px; line-height: 1.4; color: var(--fg); }
.cf > .cf__act { grid-row: 3; grid-column: 1; justify-self: start; text-align: left; }
.cf > .cf__keep { grid-row: 3; grid-column: 3; justify-self: stretch; }
.cf > .cf__ghost { grid-row: 3; grid-column: 3; visibility: hidden; height: 0; min-height: 0; padding-block: 0; border-block: 0; }
/* The safe choice's column is as wide as the control may be (.cf-asks, below): the two buttons stand the same whatever opened the question. */
/* With the words above, a button that takes more lines grows up from the row, not down past the safe choice and out of view. */
.cf[data-form="over"] > :is(.cf__act, .cf__keep) { align-self: end; }
.cf[data-swapped] { grid-template-columns: fit-content(calc(100% - 132px)) 36px minmax(0, 1fr); }
/* Less tall, where the window has no room for that: the acting button has at least half the row (put.ts). */
.cf[data-even] { grid-template-columns: minmax(0, 1fr) 36px fit-content(calc(50% - 18px)); }
.cf[data-even][data-swapped] { grid-template-columns: fit-content(calc(50% - 18px)) 36px minmax(0, 1fr); }
.cf[data-swapped] > .cf__act { grid-column: 3; justify-self: end; }
.cf[data-swapped] > :is(.cf__keep, .cf__ghost) { grid-column: 1; }
.cf[data-form="under"] > :is(.cf__act, .cf__keep) { grid-row: 1; }
.cf[data-form="under"] > .cf__words { grid-row: 3; }
.cf[data-form="apart"] > .cf__keep { grid-row: 1; }
.cf[data-form="apart"] > .cf__words { grid-row: 3; }
.cf[data-form="apart"] > .cf__act { grid-row: 4; }
.cf[data-form="apart-over"] > .cf__act { grid-row: 2; }
.cf[data-form="apart-over"] > .cf__where { grid-row: 3; }
.cf[data-form="apart-over"] > .cf__keep { grid-row: 4; }
.cf[data-form]:not([data-form="over"]) > .cf__ghost, .cf[data-form="over"][style*="grid-template-columns"] > .cf__ghost { display: none; }
/* A control that its question replaces leaves room beside it for the acting button, however narrow the panel: its words take a second line. */
.cf-asks.cf-asks { max-inline-size: calc(100% - 132px); white-space: normal; }
/* The same question in a modal dialog (dialog.tsx). Its place and its form are put-dialog.ts's; these are for when the window has changed size since. */
.cfd[open] { display: flex; flex-direction: column; gap: 14px; box-sizing: border-box; width: min(460px, calc(100vw - 32px)); max-width: none; max-height: calc(100dvh - 16px); padding: 16px 18px; overflow: hidden; color: var(--fg-body); background: var(--bg-1); border: 1px solid var(--line); border-top: 2px solid var(--fg-dim); border-radius: 8px; box-shadow: var(--shadow-menu, 0 16px 48px rgba(0,0,0,.45)); font-family: var(--sans); font-size: 14px; line-height: 1.5; overflow-wrap: anywhere; }
.cfd::backdrop { background: rgba(0, 0, 0, 0.5); }
.cfd:focus { outline: none; }
.cfd__words { flex: 1 1 auto; min-height: 0; overflow: auto; }
.cfd__words[data-cut] { margin-inline: -18px; padding-inline: 18px; border-bottom: 1px solid var(--line); }
.cfd__words:focus-visible { outline: 2px solid var(--green-bright); outline-offset: -2px; }
.cfd__title { margin: 0; font-family: var(--sans); font-size: 16px; font-weight: 600; line-height: 1.35; color: var(--fg); text-transform: none; letter-spacing: 0; }
.cfd__what { margin-top: 8px; }
.cfd__what > :first-child { margin-top: 0; }
.cfd__what > :last-child { margin-bottom: 0; }
.cfd > .cf__where { flex: none; }
.cfd__answers { flex: none; display: flex; flex-flow: row wrap; justify-content: space-between; align-items: flex-end; gap: 12px 36px; min-width: 0; }
.cfd__answers > button { flex: 0 1 auto; box-sizing: border-box; min-width: min-content; max-width: 100%; height: auto; padding-block: 6px; white-space: normal; overflow-wrap: normal; text-align: center; }
.cfd[data-form^="row"] .cfd__answers { flex-wrap: nowrap; }
.cfd[data-form="row-swapped"] .cfd__answers { flex-direction: row-reverse; }
.cfd[data-form^="stack"] .cfd__answers { flex-flow: column nowrap; align-items: stretch; }
.cfd[data-form="stack-swapped"] .cfd__answers { flex-flow: column-reverse nowrap; }
.cfd[data-form="stack-swapped"] > .cf__where { order: 1; }
@media (max-width: 900px) { .cfd__answers > button { min-height: 44px; } }
.cf-said { margin: 8px 0; padding: 10px 12px; box-sizing: border-box; border: 1px solid var(--line); border-radius: 6px; font-size: 14px; line-height: 1.5; color: var(--fg-body); overflow-wrap: anywhere; }
.cf-said--over { position: fixed; z-index: 60; margin: 0; background: var(--bg-1); }
.cf-said:focus { outline: none; }
.cf-said:focus-visible { outline: 2px solid var(--fg-dim); outline-offset: 1px; }
/* A receipt, where a removed item stood (receipt.tsx). Its least height, how far down its words start and which side Put back is on are receipt-place.ts's. */
.cf-rc { --cf-rc-pad: 10px; display: flex; flex-flow: row-reverse nowrap; align-items: flex-start; gap: 8px 12px; box-sizing: border-box; min-width: 0; padding: var(--cf-rc-pad) 12px; border: 1px dashed var(--line); border-radius: 6px; font-family: var(--sans); font-size: 14px; line-height: 1.5; color: var(--fg-body); overflow-wrap: anywhere; }
.cf-rc[data-side="right"] { flex-direction: row; }
.cf-rc[data-form="below"] { flex-flow: column nowrap; }
.cf-rc__said { flex: 1 1 0; min-width: 0; display: grid; gap: 4px; align-content: start; }
.cf-rc[data-form="below"] > .cf-rc__said { flex: none; }
.cf-rc__words, .cf-rc__refused { margin: 0; }
.cf-rc__words:focus { outline: none; }
.cf-rc__words:focus-visible { outline: 2px solid var(--fg-dim); outline-offset: 2px; border-radius: 2px; }
.cf-rc__note { color: var(--fg-dim); }
.cf-rc__refused { color: var(--fg); font-weight: 600; }
.cf-rc > .cf-rc__back { flex: none; align-self: flex-start; white-space: nowrap; }
@media (max-width: 900px) { .cf-rc > .cf-rc__back { min-height: 44px; } }
`;
