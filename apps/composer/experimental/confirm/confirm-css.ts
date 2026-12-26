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
.cf-said { margin: 8px 0; padding: 10px 12px; box-sizing: border-box; border: 1px solid var(--line); border-radius: 6px; font-size: 14px; line-height: 1.5; color: var(--fg-body); overflow-wrap: anywhere; }
.cf-said--over { position: fixed; z-index: 60; margin: 0; background: var(--bg-1); }
.cf-said:focus { outline: none; }
.cf-said:focus-visible { outline: 2px solid var(--fg-dim); outline-offset: 1px; }
`;
