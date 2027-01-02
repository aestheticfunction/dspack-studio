/**
 * V5: Build's workspace stylesheet. It follows Compositions' frame (library.tsx, `.cl`): the same panel widths, the
 * same three layouts, the same sheets at narrow widths, the same stage surface, so the two places read as one tool.
 * Every class is `bw-`; nothing here reaches the default build, which never mounts the workspace.
 */
import { STAGE } from "../../workspace/appearance";
import { THUMBNAIL_CSS } from "../../workspace/thumbnail-css";

export const WORKSPACE_CSS = `
.bw { --bw-panel-l: 280px; --bw-panel-r: 340px; --bw-target: 32px; display: flex; flex-direction: column; color: var(--fg-body); font-family: var(--sans); font-size: 14px; min-width: 0; }
.bw[data-layout="narrow"] { --bw-target: 44px; }
.bw[data-frame="fixed"] { height: calc(100dvh - var(--bw-top, 60px)); min-height: 0; overflow: hidden; }

/* The toolbar: the name first, the panel toggles last. */
.bw-toolbar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; min-height: 48px; padding: 6px max(16px, env(safe-area-inset-right, 0px)) 6px max(16px, env(safe-area-inset-left, 0px)); border-bottom: 1px solid var(--line-soft); background: var(--bg); position: relative; z-index: 6; }
.bw[data-frame="flow"] .bw-toolbar { position: sticky; top: var(--ab-offset, 0px); }
/* As Compositions' toolbar (library.tsx): on a narrow, short screen it scrolls with the page, so it never covers the
   control that has focus (SC 2.4.11; the blocks a11y spec at 640 x 512 and 320 x 256). */
.bw[data-layout="narrow"][data-frame="flow"] .bw-toolbar { position: static; }
.bw-toolbar__name { min-width: 0; flex: 0 1 auto; display: flex; align-items: baseline; gap: 4px 10px; }
.bw-toolbar__meta { flex: none; font-size: 12px; color: var(--fg-dim); white-space: nowrap; }
/* The close's screens: on a narrow screen a long name takes the row's room and its meta goes under it, so the panel
   toggles stay on the toolbar's one row. Nothing is hidden for it. */
.bw[data-layout="narrow"] .bw-toolbar:not([data-compact]) > .bw-toolbar__name { flex: 1 1 0; flex-wrap: wrap; }
.bw-toolbar__title:focus { outline: none; }
.bw-toolbar__title:focus-visible { outline: 2px solid var(--green-bright); outline-offset: 2px; }
.bw-toolbar__title { margin: 0; font-family: var(--sans); font-size: 16px; font-weight: 600; line-height: 1.3; color: var(--fg); text-transform: none; letter-spacing: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.bw-spacer { flex: 1 1 auto; }
.bw-toolbar__panels { display: inline-flex; gap: 4px; margin-left: auto; }
/* V5-2 and V5-4: after the name, the switch between Edit and Walk through; in Walk through its label; the focus stops,
   a group of their own, before the panel toggles. B1 replaces V5's two narrow rows with one compact row (below). */
.bw-mode { display: inline-flex; flex: none; }
.bw-mode .bw-tool { border-radius: 0; }
.bw-mode .bw-tool:first-child { border-radius: 4px 0 0 4px; }
.bw-mode .bw-tool:last-child { border-radius: 0 4px 4px 0; margin-left: -1px; }
/* Walk through's label: it says nothing is sent, always; B1, it also shows and hides the introduction. */
.bw-walk-label { flex: none; margin: 0; display: inline-flex; align-items: center; gap: 4px; min-height: var(--bw-target); padding: 0 10px; border: 1px solid var(--green); border-radius: 999px; background: transparent; color: var(--green-bright); font: inherit; font-size: 12px; line-height: 1.2; white-space: nowrap; cursor: pointer; }
.bw-walk-label:hover { background: var(--bg-1); }
.bw-walk-label[aria-expanded="true"] .bw-chevron { transform: rotate(180deg); }
.bw-chevron { flex: none; }
.bw-stops { display: inline-flex; flex-wrap: wrap; gap: 4px; }
.bw-stops .bw-tool { padding: 0 8px; }

/* B1, the compact journey toolbar (V6b review, section 5.3): one row of the name block, View, the mode switch and the
   Inspector, wherever V5's row would wrap. The name block is the list's opener: its button lies under the journey's
   name (the h1) and the step line (an h2), and covers the block; the headings let a press through to it. Where the
   row has no room, the controls move under the name together, rather than any control shrinking. */
.bw-toolbar[data-compact] { gap: 4px; padding-block: 4px; }
.bw-toolbar__name--opener { position: relative; flex: 1 1 112px; min-width: 112px; min-height: var(--bw-target); box-sizing: border-box; display: flex; flex-direction: column; justify-content: center; align-items: stretch; gap: 0; padding: 3px 6px; cursor: pointer; }
.bw-opener { position: absolute; inset: 0; z-index: 0; margin: 0; padding: 0; border: 1px solid var(--line); border-radius: 6px; background: transparent; color: inherit; font: inherit; cursor: pointer; }
.bw-toolbar__name--opener:hover > .bw-opener { border-color: var(--fg-faint); background: var(--bg-1); }
.bw-opener[aria-expanded="true"] { background: var(--bg-2); border-color: var(--fg-dim); }
.bw-opener:focus-visible { outline: 2px solid var(--green-bright); outline-offset: 2px; }
.bw-toolbar__name--opener > :not(.bw-opener) { position: relative; z-index: 1; min-width: 0; pointer-events: none; }
.bw-toolbar__row { display: flex; align-items: center; gap: 4px; min-width: 0; color: var(--fg-dim); }
.bw-toolbar__name--opener .bw-toolbar__title { flex: 0 1 auto; min-width: 0; font-size: 14px; line-height: 18px; }
.bw-toolbar__name--opener .bw-toolbar__meta { font-size: 12px; line-height: 16px; overflow: hidden; text-overflow: ellipsis; }
.bw-toolbar__line:not(:empty) + .bw-toolbar__meta { display: none; }
.bw-toolbar__line .bw-line__head { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 12px; line-height: 16px; color: var(--fg-body); }
.bw-toolbar__line .bw-line__name { font-weight: 500; }
.bw-toolbar__line .bw-line__count { margin-right: 3px; font-variant-numeric: tabular-nums; }
.bw-toolbar__line .bw-line__head:focus { outline: none; }
.bw-toolbar__line .bw-line__head:focus-visible { outline: 2px solid var(--green-bright); outline-offset: 1px; border-radius: 2px; }
.bw-toolbar__controls { flex: none; display: flex; align-items: center; gap: 4px; min-width: 0; }
.bw-toolbar__controls .bw-tool { padding: 0 8px; }
.bw-toolbar[data-compact] + .bw-body .bw-journey__main { padding-top: 8px; }
.bw-view { position: relative; flex: none; }
.bw-view__pop { left: 0; right: auto; min-width: 200px; }
.bw-view__item { gap: 10px; min-height: var(--bw-target); }
.bw-view__check { flex: none; width: 1em; color: var(--green-bright); }
.bw-view__name { flex: 1 1 auto; }
.bw-view__key { flex: none; font-family: var(--mono, monospace); font-size: 11px; color: var(--fg-dim); padding: 1px 5px; border: 1px solid var(--line); border-radius: 3px; }

/* Tools and links, as Compositions draws them. */
.bw-tool { display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-height: var(--bw-target); min-width: var(--bw-target); padding: 0 10px; font: inherit; font-size: 13px; font-weight: 500; color: var(--fg-body); background: transparent; border: 1px solid var(--line); border-radius: 4px; cursor: pointer; white-space: nowrap; }
.bw-tool:hover { border-color: var(--fg-faint); color: var(--fg); }
.bw-tool[aria-pressed="true"], .bw-tool[aria-expanded="true"] { background: var(--bg-2); border-color: var(--fg-dim); color: var(--fg); }
.bw-tool:disabled, .bw-tool[aria-disabled="true"], .bw .sh-btn[aria-disabled="true"] { opacity: 0.6; cursor: not-allowed; }
.bw-tool--icon { padding: 0; }
.bw-link { background: none; border: 0; padding: 0; color: var(--green-bright); font: inherit; text-align: left; text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }
/* The workspace's own controls only: a drawn screen keeps its design system's focus indicator (blocks a11y, SC 1.4.11). */
.bw :is(button, summary, input, textarea, [tabindex]):not([data-project-canvas] *):focus-visible { outline: 2px solid var(--green-bright); outline-offset: 2px; }

/* The body: list, stage, Inspector. */
.bw-body { position: relative; flex: 1; display: grid; grid-template-columns: minmax(0, 1fr); min-height: 0; }
.bw[data-layout="wide"] .bw-body, .bw[data-layout="medium"] .bw-body { grid-template-columns: auto minmax(0, 1fr) auto; grid-template-rows: minmax(0, 1fr); }
.bw-panel { background: var(--bg-1); border-color: var(--line); border-style: solid; border-width: 0; padding: 14px 16px; overflow: auto; min-width: 0; min-height: 0; outline: none; }
.bw-panel[hidden] { display: none; }
.bw-panel--list { width: var(--bw-panel-l); border-right-width: 1px; grid-column: 1; grid-row: 1; }
.bw-panel--inspector { width: var(--bw-panel-r); border-left-width: 1px; grid-column: 3; grid-row: 1; }
.bw-stage { grid-column: 2; grid-row: 1; min-width: 0; min-height: 0; overflow: auto; position: relative; display: flex; flex-direction: column; }
.bw[data-layout="narrow"] .bw-stage { grid-column: 1; }
.bw[data-layout="narrow"][data-frame="flow"] .bw-stage { overflow: visible; }
.bw[data-layout="narrow"] .bw-panel { position: fixed; z-index: 30; box-shadow: var(--shadow-menu); }
.bw[data-layout="narrow"] .bw-panel--list { inset: 0 auto 0 0; width: min(88vw, 380px); padding-left: max(16px, env(safe-area-inset-left, 0px)); }
.bw[data-layout="narrow"] .bw-panel--inspector { inset: auto 0 0 0; width: 100%; height: min(82dvh, 680px); border-left-width: 0; border-top-width: 1px; border-radius: 12px 12px 0 0; padding-bottom: max(16px, env(safe-area-inset-bottom, 0px)); box-sizing: border-box; }
.bw-scrim { position: fixed; inset: 0; z-index: 25; background: rgba(0, 0, 0, 0.5); }
.bw-panel__head { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 8px; }
.bw-panel__head--end { justify-content: flex-end; }
.bw-h { font-family: var(--sans); font-weight: 600; font-size: 16px; color: var(--fg); margin: 0; text-transform: none; letter-spacing: 0; outline: none; }
.bw-label { display: block; font-family: var(--sans); font-size: 12px; font-weight: 600; color: var(--fg-dim); margin: 0 0 6px; padding: 0; text-transform: none; letter-spacing: 0; }
.bw-dim { color: var(--fg-dim); font-size: 14px; line-height: 1.5; margin: 6px 0; }
.bw-big { font-size: 16px; font-weight: 600; color: var(--fg); margin: 4px 0 2px; overflow-wrap: anywhere; }
.bw-warn { color: var(--warn); font-size: 14px; line-height: 1.5; margin: 8px 0; }
.bw-error { color: var(--err); font-size: 13px; margin: 4px 0 0; }
.bw-not-saved { color: var(--err); }
/* A3: the conversion dialog's report. Plain lists under plain headings; the dialog itself scrolls. */
.bw-convert__said { margin: 0 0 8px; color: var(--fg-dim); font-size: 13px; }
.bw-convert__body { display: grid; gap: 14px; }
.bw-convert__body p { margin: 0; }
.bw-convert__h { margin: 0 0 4px; font-family: var(--sans); font-size: 13px; font-weight: 600; color: var(--fg); text-transform: none; letter-spacing: 0; }
.bw-convert__list { margin: 0; padding: 0 0 0 18px; display: grid; gap: 4px; overflow-wrap: anywhere; }
.bw-convert__already { padding: 10px 12px; border: 1px solid var(--line-soft); border-left: 3px solid var(--green-deep); border-radius: 4px; display: grid; gap: 6px; }
.bw-convert__offer { color: var(--fg); }
[data-testid="bw-convert-refused"] .bw-convert__h { color: var(--warn); }
.bw-convert__body .bw-technical { margin-top: 4px; }
/* The report can be longer than a phone is tall: its buttons stay in view at the foot of the dialog while it scrolls. */
.bw-convert__actions { position: sticky; bottom: -22px; margin: 16px -24px -22px; padding: 12px 24px 22px; background: var(--bg-1); border-top: 1px solid var(--line-soft); }
@media (max-width: 480px) { .bw-convert__actions { bottom: -18px; margin: 16px -16px -18px; padding: 12px 16px 18px; } }
.bw-body p { overflow-wrap: anywhere; }

/* The list. */
.bw-new { position: relative; display: flex; gap: 6px; margin: 4px 0 14px; }
.bw-new__open { flex: 1 1 auto; }
.bw-help { flex: none; font-weight: 600; }
.bw-help-panel { margin: -6px 0 14px; padding: 10px 12px; border: 1px solid var(--line); border-radius: 6px; background: var(--bg); font-size: 13px; }
.bw-help-panel p, .bw-empty p { margin: 0 0 8px; line-height: 1.5; }
.bw-help-panel p:last-child { margin-bottom: 0; }
.bw-help-panel strong { color: var(--fg); font-weight: 600; }
.bw-group { margin: 0 0 14px; }
.bw-group__title { margin: 0 0 6px; font-family: var(--sans); font-size: 12px; font-weight: 600; color: var(--fg-dim); text-transform: none; letter-spacing: 0; }
.bw-group--unkept .bw-group__title { color: var(--warn); }
.bw-items { list-style: none; margin: 0; padding: 0; display: grid; gap: 2px; }
.bw-item { display: flex; align-items: stretch; gap: 4px; min-width: 0; }
.bw-item__go { flex: 1 1 auto; min-width: 0; display: flex; align-items: center; gap: 10px; min-height: var(--bw-target); padding: 6px 8px; text-align: left; font: inherit; color: var(--fg-body); background: transparent; border: 1px solid transparent; border-radius: 4px; cursor: pointer; }
.bw-item__go:hover { background: var(--bg-2); color: var(--fg); }
.bw-item__go[aria-current] { background: var(--bg-2); border-color: var(--fg-faint); color: var(--fg); }
.bw-item__text { display: grid; gap: 1px; min-width: 0; }
.bw-item__go > .bw-item__name, .bw-item__go > .bw-item__meta { display: block; }
.bw-item--turn .bw-item__go, .bw-item:not(.bw-item--screen) .bw-item__go { flex-direction: column; align-items: flex-start; gap: 1px; justify-content: center; }
.bw-item__name { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 100%; color: inherit; }
.bw-item__meta { font-size: 12px; color: var(--fg-dim); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 100%; }
.bw-item__meta--warn { color: var(--warn); }
.bw-item__actions { display: inline-flex; align-items: center; gap: 4px; flex: none; }
.bw-item__thumb { flex: none; width: 56px; }
.bw-empty { margin: 6px 0 16px; padding: 12px; border: 1px dashed var(--line); border-radius: 6px; }
.bw-empty p { margin: 0 0 8px; line-height: 1.5; }
.bw-empty p:last-child { margin-bottom: 0; }
.bw-empty strong { color: var(--fg); font-weight: 600; }
.bw-empty__lead { color: var(--fg); font-weight: 600; }
.bw-examples { margin: 6px 0 0; }
.bw-examples > summary { cursor: pointer; min-height: var(--bw-target); display: flex; align-items: center; font-size: 13px; color: var(--fg-dim); }
.bw-examples > summary:hover { color: var(--fg); }
.bw-examples[open] > summary { margin-bottom: 6px; }

/* Thumbnails: the screen, drawn live, scaled, inert. */
.bw-lazy { width: 100%; min-width: 0; }
.bw-thumb { position: relative; width: 100%; aspect-ratio: 16 / 10; overflow: hidden; border: 1px solid var(--line); border-radius: 3px; background: var(--bg-2); }
.bw-thumb__scale { width: 500%; min-height: 500%; padding: 24px; transform: scale(0.2); transform-origin: top left; pointer-events: none; box-sizing: border-box; }
.bw-thumb__blank { position: absolute; inset: 0; background: var(--bg-2); }
.bw-thumb__blank--refused { background: repeating-linear-gradient(135deg, transparent 0 8px, color-mix(in srgb, var(--fg-faint) 16%, transparent) 8px 9px); }
.bw-thumb__sentence { margin: 0; padding: 6px 8px; font-size: 11px; line-height: 1.35; color: var(--fg-dim); }
.bw-screen-card .bw-thumb__scale, .bw-pick .bw-thumb__scale { width: 400%; min-height: 400%; transform: scale(0.25); }

/* A wireframe part inside a native canvas draws with the canvas's own ink (library.tsx, .cl-frame). */
.bw [data-project-canvas][data-design-system] > *, .bw [data-project-canvas][data-astryx-canvas] > * { --fg: currentColor; --line: color-mix(in srgb, currentColor 32%, transparent); --bg-1: color-mix(in srgb, currentColor 5%, transparent); }

/* The stage: whatever it shows sits on the stage surface, Home included. */
.bw-stage { background: ${STAGE}; }
.bw-board { flex: 1 0 auto; padding: 14px max(16px, env(safe-area-inset-right, 0px)) 32px max(16px, env(safe-area-inset-left, 0px)); min-width: 0; }
.bw-board--empty { max-width: 560px; margin: 0 auto; }
/* V5-2: a journey fills the stage; its board scrolls, and the dock (the strip, or Screen's fold) stays at the bottom. In
   the flowing frame (a short window) the page scrolls instead, and the dock sticks to the window's bottom. */
.bw-stage[data-showing="journey"] { overflow: hidden; }
.bw[data-frame="flow"] .bw-stage[data-showing="journey"] { overflow: visible; }
.bw-journey { display: flex; flex-direction: column; flex: 1 1 auto; min-height: 0; min-width: 0; }
.bw-journey__main { flex: 1 1 auto; min-height: 0; min-width: 0; overflow: auto; padding: 14px max(16px, env(safe-area-inset-right, 0px)) 24px max(16px, env(safe-area-inset-left, 0px)); }
.bw[data-frame="flow"] .bw-journey__main { overflow: visible; }
.bw-line { max-width: var(--bw-board, 760px); margin: 0 auto 10px; display: flex; flex-wrap: wrap; align-items: baseline; gap: 2px 10px; font-size: 13px; line-height: 1.4; color: var(--fg-body); }
.bw-line__head { margin: 0; display: flex; flex-wrap: wrap; align-items: baseline; gap: 2px 10px; font: inherit; color: inherit; text-transform: none; letter-spacing: 0; }
.bw-line > .bw-line__sentence { margin: 0; }
.bw-line__what { color: var(--fg-dim); }
.bw-line__name { color: var(--fg); font-weight: 600; }
.bw-line__screen { color: var(--fg-dim); }
.bw-line__screen::before { content: "Screen: "; }
.bw-line__sentence { flex-basis: 100%; color: var(--fg-body); }
.bw-journey .bw-line { --bw-board: 560px; }
.bw-journey[data-stop="screen"] .bw-line { --bw-board: 760px; }
.bw-sr { position: absolute !important; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0 0 0 0); clip-path: inset(50%); white-space: nowrap; border: 0; }

/* The dock: the strip and "+ Add a step", or Screen's fold. */
.bw-dock { flex: none; display: flex; align-items: center; gap: 8px; min-width: 0; padding: 8px max(16px, env(safe-area-inset-right, 0px)) 8px max(16px, env(safe-area-inset-left, 0px)); border-top: 1px solid var(--line); background: var(--bg-1); }
.bw[data-frame="flow"] .bw-dock { position: sticky; bottom: 0; z-index: 4; }
.bw-strip { position: relative; flex: 1 1 auto; min-width: 0; display: flex; gap: 8px; padding: 3px; overflow-x: auto; overflow-y: hidden; overscroll-behavior-x: contain; scrollbar-width: thin; border-radius: 6px; }
.bw-add { flex: none; }
.bw-card { flex: none; width: 150px; box-sizing: border-box; display: grid; grid-template-columns: minmax(0, 1fr); align-content: start; gap: 4px; padding: 5px; border: 1px solid var(--line); border-radius: 6px; background: var(--bg); color: var(--fg-body); font-size: 12px; line-height: 1.35; cursor: pointer; min-width: 0; }
.bw-card:hover { border-color: var(--fg-faint); }
.bw-card[aria-selected="true"] { border-color: var(--green-bright); box-shadow: inset 0 0 0 1px var(--green-bright); }
.bw-card[data-state="waiting"] .bw-thumb { border-style: dashed; }
.bw-card__title { display: flex; align-items: baseline; gap: 6px; min-width: 0; }
.bw-card__n { flex: none; color: var(--fg-dim); font-weight: 600; font-variant-numeric: tabular-nums; }
.bw-card__name { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--fg); font-weight: 600; }
.bw-card__sentence { color: var(--fg-body); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.bw-card__state { min-height: 1.35em; color: var(--fg-dim); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.bw-card__state--removed, .bw-card__state--refused { color: var(--warn); }
.bw-card__source { color: var(--fg-dim); font-size: 11px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
/* V6e (criterion 23): under the strip, how many steps lie beyond each end. Visual only; the cards say their position. */
.bw-strip-wrap { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.bw-strip-wrap > .bw-strip { flex: none; }
.bw-strip__beyond { display: flex; align-items: center; gap: 8px; min-height: 16px; padding: 0 4px; font-size: 11px; line-height: 16px; color: var(--fg-dim); font-variant-numeric: tabular-nums; white-space: nowrap; }
.bw-strip__earlier::before { content: "← "; }
.bw-strip__later::after { content: " →"; }
.bw-fold { flex: 1 1 auto; display: flex; align-items: center; gap: 8px; min-width: 0; }
.bw-fold__where { flex: 1 1 auto; min-width: 0; margin: 0; text-align: center; font-size: 13px; color: var(--fg); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

/* V5-4: Walk through. The experience, one screen at a time: no strip, no Inspector, a quiet bar under the artboard. */
.bw-walk__intro { max-width: 560px; margin: 0 auto 12px; padding: 10px 12px; border: 1px solid var(--line); border-radius: 6px; background: var(--bg-1); font-size: 13px; line-height: 1.5; color: var(--fg-body); }
.bw-walk__note { position: sticky; bottom: 8px; z-index: 2; max-width: 560px; margin: 12px auto 0; display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 10px 12px; border: 1px solid var(--line); border-radius: 6px; background: var(--bg-2); box-shadow: var(--shadow-menu); font-size: 13px; line-height: 1.5; color: var(--fg-body); }
.bw-walk__note p { margin: 0; min-width: 0; }
.bw-walk__note strong { color: var(--fg); }
.bw-walkbar__where { margin: 0; font-size: 13px; color: var(--fg-dim); white-space: nowrap; }
.bw-walk__end { max-width: 440px; margin: 8vh auto 0; padding: 20px 22px; border: 1px solid var(--line); border-radius: 10px; background: var(--bg-1); color: var(--fg-body); }
.bw-walk__end-head { margin: 0 0 8px; font-family: var(--sans); font-size: 18px; font-weight: 600; line-height: 1.3; color: var(--fg); text-transform: none; letter-spacing: 0; outline: none; }
.bw-walk__end p { margin: 0 0 12px; font-size: 14px; line-height: 1.5; }
.bw-walk__steps { margin: 0 0 16px; padding-left: 1.6em; list-style: decimal; font-size: 13px; line-height: 1.6; }
.bw-walk__steps li { display: list-item; }

/* Overview: every step as a card, or as Outline. */
.bw-overview-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; margin: 0 0 12px; }
.bw-overview { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(176px, calc(50% - 4px)), 1fr)); gap: 8px; padding: 3px; border-radius: 6px; }
.bw-overview .bw-card { width: auto; position: relative; -webkit-user-select: none; user-select: none; }
/* V6e (criterion 22): a card being moved, and where it would go: a bar before or after the card at that place. */
.bw-overview[data-moving="drag"] { cursor: grabbing; }
.bw-overview[data-moving="drag"] .bw-card { cursor: grabbing; }
.bw-card[data-lifted] { border-style: dashed; background: var(--bg-1); }
.bw-card[data-drop]::before { content: ""; position: absolute; top: -2px; bottom: -2px; width: 4px; border-radius: 2px; background: var(--green-bright); pointer-events: none; }
.bw-card[data-drop="before"]::before { left: -7px; }
.bw-card[data-drop="after"]::before { right: -7px; }
.bw-overview-moves { display: grid; gap: 8px; }
.bw-moving { position: sticky; bottom: 0; z-index: 3; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px 12px; padding: 10px 12px; border: 1px solid var(--line); border-radius: 6px; background: var(--bg-2); box-shadow: var(--shadow-menu); font-size: 13px; line-height: 1.5; color: var(--fg-body); }
.bw-moving__text { margin: 0; min-width: 0; flex: 1 1 260px; }
.bw-moving__text strong { color: var(--fg); }
.bw-moving__actions { display: flex; flex-wrap: wrap; gap: 8px; }
.bw-overview-moveto { margin: 0 0 12px; padding: 10px 12px; border: 1px solid var(--line); border-radius: 6px; background: var(--bg-1); }
.bw-outline { list-style: none; margin: 0 auto; padding: 0; display: grid; gap: 4px; max-width: 760px; }
.bw-outline__row { width: 100%; display: grid; grid-template-columns: 2.2em minmax(0, 1fr) auto; align-items: baseline; gap: 4px 12px; min-height: var(--bw-target); padding: 8px 10px; text-align: left; font: inherit; color: var(--fg-body); background: var(--bg); border: 1px solid var(--line); border-radius: 6px; cursor: pointer; }
.bw-outline__row:hover { border-color: var(--fg-faint); }
.bw-outline__row[aria-current] { border-color: var(--green-bright); box-shadow: inset 0 0 0 1px var(--green-bright); }
.bw-outline__n { color: var(--fg-dim); font-weight: 600; font-variant-numeric: tabular-nums; }
.bw-outline__text { display: grid; gap: 2px; min-width: 0; }
.bw-outline__name { color: var(--fg); font-weight: 600; }
.bw-outline__sentence { font-size: 13px; color: var(--fg-body); }
.bw-outline__state { font-size: 12px; color: var(--fg-dim); text-align: right; }
.bw-outline__state--removed, .bw-outline__state--refused { color: var(--warn); }
.bw-artboard { max-width: var(--bw-board, 760px); margin: 0 auto; min-width: 0; }
.bw-artboard__wire { margin: 0 0 8px; padding: 6px 10px; border: 1px dashed var(--line); border-radius: 4px; font-size: 12px; line-height: 1.45; color: var(--fg-dim); }
.bw-canvas { border: 1px solid var(--line); border-radius: 4px; padding: clamp(10px, 2.2vw, 22px); color: #111; box-shadow: var(--shadow-menu); max-width: 100%; box-sizing: border-box; }
.bw-screen { min-width: 0; }
.bw-artboard__refused, .bw-artboard--state { border: 1px solid var(--line); border-left: 4px solid var(--fg-faint); border-radius: 4px; padding: 14px 16px; background: var(--bg-1); display: grid; gap: 8px; }
.bw-artboard--state { max-width: var(--bw-board, 560px); }
.bw-artboard__refused p, .bw-artboard--state p { margin: 0; line-height: 1.5; }
.bw-artboard__lead { color: var(--fg); font-weight: 600; }
.bw-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px; }
.bw-actions--first { margin-top: 0; }
.bw-remove-step { margin-top: 10px; }

/* V6e (criterion 21): Position, in the step's Inspector; and Overview's Move to… on touch. */
.bw-position__where { margin: 0 0 8px; font-size: 14px; color: var(--fg); font-variant-numeric: tabular-nums; }
.bw-position__said { margin: 8px 0 0; min-height: 1.4em; font-size: 13px; line-height: 1.4; color: var(--fg-dim); }
.bw-position__said:empty { min-height: 0; margin: 0; }
.bw-moveto { display: grid; gap: 4px; }
.bw-moveto__label { font-size: 13px; color: var(--fg-body); }
.bw-moveto__row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.bw-moveto__field.bw-input { width: 4.5em; flex: none; text-align: center; font-variant-numeric: tabular-nums; }
.bw-moveto__of { color: var(--fg-dim); font-size: 13px; white-space: nowrap; }
.bw[data-layout="narrow"] .bw-moveto .sh-btn, .bw[data-layout="narrow"] .bw-position .sh-btn { min-height: var(--bw-target); }

/* The Inspector. */
.bw-field-group { margin: 16px 0 0; padding-top: 12px; border-top: 1px solid var(--line-soft); }
.bw-field { display: grid; gap: 4px; margin: 12px 0 0; }
.bw-input { width: 100%; box-sizing: border-box; min-height: var(--bw-target); padding: 6px 8px; font: inherit; color: var(--fg); background: var(--bg); border: 1px solid var(--line); border-radius: 4px; }
.bw-input::placeholder { color: var(--fg-faint); }
.bw-input[aria-invalid="true"] { border-color: var(--err); }
.bw-input--area { resize: vertical; line-height: 1.45; }
.bw-uses { list-style: none; margin: 0; padding: 0; display: grid; gap: 6px; }
.bw-confirm { margin: 14px 0 0; padding: 10px 12px; border: 1px solid var(--err-line); border-radius: 6px; background: var(--err-soft); }
.bw-confirm p { margin: 0; line-height: 1.5; }
.bw-panel--inspector > .sh-btn { margin-top: 14px; }
.bw-technical { margin: 16px 0 0; font-size: 13px; }
.bw-technical > summary { cursor: pointer; color: var(--fg-dim); min-height: var(--bw-target); display: flex; align-items: center; }
.bw-technical > summary:hover { color: var(--fg); }
.bw-dl { display: grid; grid-template-columns: max-content minmax(0, 1fr); gap: 4px 12px; margin: 6px 0 0; }
.bw-dl dt { color: var(--fg-dim); }
.bw-dl dd { margin: 0; overflow-wrap: anywhere; }
.bw-step-screen { display: grid; gap: 6px; }
/* V5-3: what moves a step on. */
.bw-moves__rows { list-style: none; margin: 6px 0 0; padding: 0; display: grid; gap: 2px; }
.bw-check { display: flex; align-items: flex-start; gap: 10px; min-height: var(--bw-target); padding: 6px 0; box-sizing: border-box; line-height: 1.45; color: var(--fg); cursor: pointer; }
.bw-check input { flex: none; width: 18px; height: 18px; margin: 1px 0 0; accent-color: var(--green-bright); cursor: pointer; }
.bw-moves__where { color: var(--fg-dim); font-size: 13px; }
.bw-stale { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin: 8px 0 0; padding: 8px 10px; border: 1px dashed var(--line); border-radius: 6px; }
.bw-stale p { margin: 0; min-width: 0; line-height: 1.45; color: var(--fg-body); }
.bw-stale .sh-btn { flex: none; }
.bw-plain { list-style: none; margin: 0; padding: 0; display: grid; gap: 2px; }
.bw-older__lead { margin: 0 0 6px; color: var(--fg-dim); }
.bw-older { gap: 8px; }
.bw-older .bw-link { min-height: var(--bw-target); display: inline-flex; align-items: center; }
.bw-older__holds { display: block; color: var(--fg-dim); }
.bw-state { margin: 0; font-weight: 600; color: var(--fg); }
.bw-state--warn { color: var(--warn); }
.bw-screen-card { display: flex; align-items: center; gap: 10px; width: 100%; padding: 8px; text-align: left; font: inherit; color: var(--fg-body); background: var(--bg); border: 1px solid var(--line); border-radius: 6px; cursor: pointer; }
.bw-screen-card:hover { border-color: var(--fg-faint); }
.bw-screen-card__thumb { flex: none; width: 72px; }
.bw-screen-card__text { display: grid; gap: 1px; min-width: 0; }

/* The screen picker. */
.bw-pick { list-style: none; margin: 8px 0 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: 8px; max-height: min(50dvh, 420px); overflow: auto; }
.bw-pick__item { display: grid; gap: 6px; width: 100%; padding: 8px; text-align: left; font: inherit; color: var(--fg-body); background: var(--bg); border: 1px solid var(--line); border-radius: 6px; cursor: pointer; }
.bw-pick__item:hover { border-color: var(--fg-faint); color: var(--fg); }
.bw-pick__item[aria-current] { border-color: var(--green); }
.bw-pick .bw-item__thumb { width: 100%; }
.bw-examples--pick { margin-top: 12px; }


/* ------------------------------------------------ V6b ------------------------------------------------ */

.bw-hint { display: block; margin: 6px 0 0; font-size: 13px; line-height: 1.5; color: var(--fg-dim); }
.bw-mono { font-family: var(--mono); font-size: 12px; overflow-wrap: anywhere; }
.bw-quote { margin: 0; padding: 6px 10px; border-left: 3px solid var(--line); color: var(--fg); line-height: 1.5; overflow-wrap: anywhere; }
.bw-panel__title { margin: 0; font-family: var(--sans); font-size: 16px; font-weight: 600; color: var(--fg); text-transform: none; letter-spacing: 0; }
.bw-section { margin: 4px 0 0; }
.bw-why { border-top: 0; padding-top: 0; margin-top: 10px; padding: 10px 12px; border: 1px solid var(--line); border-left: 4px solid var(--warn); border-radius: 6px; background: var(--bg); }
.bw-why .bw-label { color: var(--warn); }
.bw-danger:not([aria-disabled="true"]):hover { color: var(--err); border-color: var(--err); }
.bw-input--quiet { min-height: var(--bw-target); width: auto; max-width: 100%; border-color: var(--line-soft); background: transparent; }
.bw-field-group--journey { margin-top: 0; padding-top: 0; border-top: 0; }
.bw-overview-wrap { min-width: 0; }

/* Home: the examples as a gallery, what to describe, the outlines. */
.bw-home { flex: 1 0 auto; width: 100%; max-width: 1040px; margin: 0 auto; box-sizing: border-box; padding: 20px max(16px, env(safe-area-inset-right, 0px)) 40px max(16px, env(safe-area-inset-left, 0px)); display: grid; gap: 28px; align-content: start; }
.bw-home__section { min-width: 0; }
.bw-home__head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px 12px; }
.bw-home__h { margin: 0; font-family: var(--sans); font-size: 18px; font-weight: 600; line-height: 1.3; color: var(--fg); text-transform: none; letter-spacing: 0; text-wrap: balance; }
.bw-home__sub { margin: 6px 0 12px; max-width: 66ch; font-size: 14px; line-height: 1.5; color: var(--fg-body); }
.bw-home__unavailable { margin-top: 12px; font-size: 13px; color: var(--fg-dim); }
.bw-home__describe { padding: 20px 22px; border: 1px solid var(--line); border-radius: 12px; background: var(--bg-1); }
.bw-home__describe .bw-home__sub { margin-bottom: 14px; }
.bw-home__h--lead { font-size: 22px; letter-spacing: -0.01em; }
.bw-home__actions { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 10px; }
.bw-home__actions--after { margin-top: 2px; }
.bw-home__note { margin: 6px 0 0; max-width: 66ch; font-size: 14px; line-height: 1.5; color: var(--fg); }

/* The gallery: a card per example or outline, its name the one control. */
.bw-gallery { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(min(220px, 100%), 1fr)); gap: 12px; }
.bw-gallery--small { grid-template-columns: repeat(auto-fill, minmax(min(160px, 100%), 1fr)); gap: 8px; }
.bw-gallery--journeys { grid-template-columns: repeat(auto-fill, minmax(min(260px, 100%), 1fr)); }
.bw-gcard { position: relative; display: grid; gap: 8px; align-content: start; min-width: 0; padding: 8px; border: 1px solid var(--line); border-radius: 8px; background: var(--bg); }
.bw-gcard:hover, .bw-gcard:focus-within { border-color: var(--fg-faint); }
.bw-gcard__body { display: grid; gap: 2px; min-width: 0; }
.bw-gcard__go { padding: 0; margin: 0; border: 0; background: none; font: inherit; font-weight: 600; color: var(--fg); text-align: left; cursor: pointer; overflow-wrap: anywhere; }
/* The whole card is the name's target; the name stays the one control, so Tab meets each card once. */
.bw-gcard__go::after { content: ""; position: absolute; inset: 0; border-radius: 8px; }
.bw .bw-gcard__go:focus-visible { outline: none; }
.bw-gcard:has(.bw-gcard__go:focus-visible) { outline: 2px solid var(--green-bright); outline-offset: 2px; }
.bw-gcard__meta { font-size: 12px; line-height: 1.4; color: var(--fg-dim); }
.bw-gcard--journey { padding: 12px 14px; }
.bw-trail { list-style: none; margin: 6px 0 0; padding: 0; display: flex; flex-wrap: wrap; gap: 4px 0; font-size: 12px; color: var(--fg-body); }
.bw-trail li { display: inline-flex; align-items: center; }
.bw-trail li + li::before { content: "→"; margin: 0 6px; color: var(--fg-faint); }

/* New…: a dialog over Build, a sheet from the bottom on a phone. */
/* V6b: New… is drawn outside .bw, so it sets its own target size: 44 px on a phone, as Build's controls were (V4.1). */
.bw-modal { --bw-target: 32px; }
.bw-modal { position: fixed; inset: 0; z-index: 60; display: grid; place-items: start center; padding: max(6vh, 16px) max(16px, env(safe-area-inset-right, 0px)) 16px max(16px, env(safe-area-inset-left, 0px)); box-sizing: border-box; overflow: auto; }
.bw-modal__scrim { position: fixed; inset: 0; background: rgba(0, 0, 0, 0.5); }
.bw-modal__dialog { position: relative; width: min(720px, 100%); box-sizing: border-box; padding: 18px 20px 20px; border: 1px solid var(--line); border-radius: 12px; background: var(--bg-1); color: var(--fg-body); box-shadow: var(--shadow-menu, 0 12px 32px rgba(0,0,0,.35)); font-family: var(--sans); font-size: 14px; outline: none; display: grid; gap: 14px; }
.bw-modal__head { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.bw-modal__title { margin: 0; font-family: var(--sans); font-size: 18px; font-weight: 600; color: var(--fg); text-transform: none; letter-spacing: 0; }
.bw-modal :is(button, summary, input, textarea, select, [tabindex]):focus-visible { outline: 2px solid var(--green-bright); outline-offset: 2px; }
.bw-kind { display: inline-flex; justify-self: start; padding: 3px; gap: 2px; border: 1px solid var(--line); border-radius: 8px; background: var(--bg); }
.bw-kind > button { min-height: var(--bw-target); padding: 0 14px; border: 0; border-radius: 6px; background: transparent; font: inherit; font-size: 13px; font-weight: 500; color: var(--fg-body); cursor: pointer; }
.bw-kind > button[aria-checked="true"] { background: var(--bg-2); color: var(--fg); box-shadow: inset 0 0 0 1px var(--fg-faint); }
.bw-compose { border: 1px solid var(--line); border-radius: 10px; background: var(--bg); }
.bw-compose:focus-within { border-color: var(--fg-faint); }
.bw-prompt { display: block; width: 100%; box-sizing: border-box; min-height: 84px; padding: 12px 14px 6px; border: 0; background: transparent; resize: vertical; font: inherit; font-size: 15px; line-height: 1.5; color: var(--fg); }
.bw-prompt::placeholder { color: var(--fg-faint); }
.bw .bw-prompt:focus-visible, .bw-modal .bw-prompt:focus-visible { outline: none; }
.bw-compose__bar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding: 6px 8px 8px 10px; }
.bw-model { display: inline-flex; min-width: 0; }
.bw-new__note { margin: 0; font-size: 13px; line-height: 1.5; color: var(--fg-body); }
.bw-new__note--none { padding: 8px 12px; border: 1px solid var(--line); border-left: 4px solid var(--warn); border-radius: 6px; background: var(--bg); }
.bw-new__nomodel { margin: 0; }
/* The close's screens: what sits under the request box lines up with the request's own text. */
.bw-compose > :is(.bw-new__note, .bw-new__nomodel, .bw-options) { margin-inline: 14px; }
.bw-compose > .bw-options { margin-bottom: 4px; }
.bw-compose > .bw-new__note--none { margin-bottom: 8px; }
.bw-new__sends { margin: 4px 14px 2px; padding-top: 8px; border-top: 1px solid var(--line-soft); font-size: 12px; line-height: 1.45; color: var(--fg-dim); }
.bw-new__kept { margin: 0 14px 8px; font-size: 12px; line-height: 1.45; color: var(--fg-dim); }

.bw-new__section { display: grid; gap: 8px; min-width: 0; }
.bw-new__h { margin: 0; font-family: var(--sans); font-size: 13px; font-weight: 600; color: var(--fg-dim); text-transform: none; letter-spacing: 0; }
.bw-options { font-size: 13px; }
.bw-options__summary { cursor: pointer; color: var(--fg-dim); min-height: var(--bw-target); display: inline-flex; align-items: center; }
.bw-options__summary:hover { color: var(--fg); }
.bw-options__body { padding: 4px 0 0; }
.bw-modal .bw-gcard .bw-thumb__sentence { display: none; }
@media (max-width: 640px) {
  .bw-modal { place-items: end stretch; padding: 0; --bw-target: 44px; }
  .bw-modal .bw-new__nomodel .bw-link { min-height: var(--bw-target); display: inline-flex; align-items: center; }
  .bw-modal__dialog { width: 100%; max-height: 92dvh; overflow: auto; border-radius: 14px 14px 0 0; padding-bottom: max(20px, env(safe-area-inset-bottom, 0px)); padding-left: max(16px, env(safe-area-inset-left, 0px)); padding-right: max(16px, env(safe-area-inset-right, 0px)); }
}

/* The guided first build's card. */
.bw-tour { display: flex; flex-wrap: wrap; align-items: flex-start; gap: 8px 14px; padding: 12px 14px; border: 1px solid var(--green); border-radius: 8px; background: var(--bg); }
.bw-stage > .bw-tour { margin: 14px max(16px, env(safe-area-inset-right, 0px)) 0 max(16px, env(safe-area-inset-left, 0px)); }
.bw-tour__count { flex: none; margin: 2px 0 0; font-size: 12px; font-weight: 600; color: var(--green-bright); white-space: nowrap; }
.bw-tour__body { flex: 1 1 240px; min-width: 0; }
.bw-tour__title { margin: 0; font-weight: 600; color: var(--fg); outline: none; }
.bw-tour__text { margin: 4px 0 0; max-width: 66ch; font-size: 13px; line-height: 1.5; color: var(--fg-body); }
.bw-tour__actions { flex: none; display: flex; flex-wrap: wrap; gap: 8px; }

/* A draft: its pill and words over the artboard, its one bar under it. */
.bw-draft { flex: 1 0 auto; display: flex; flex-direction: column; min-width: 0; outline: none; padding: 14px max(16px, env(safe-area-inset-right, 0px)) 0 max(16px, env(safe-area-inset-left, 0px)); }
.bw-draft:focus-visible { box-shadow: inset 0 0 0 2px var(--green-bright); }
.bw-draft__head { width: 100%; max-width: var(--bw-board, 760px); margin: 0 auto 10px; display: flex; flex-wrap: wrap; align-items: center; gap: 4px 10px; font-size: 13px; line-height: 1.4; }
.bw-draft__caption { margin: 0; min-width: 0; color: var(--fg-body); overflow-wrap: anywhere; }
.bw-draft__outcome { margin: 0; color: var(--fg-dim); }
/* V6b: on the stage (darker than --bg in a light appearance) the warning colour is not 4.5:1, so a warning line is body
   text with a rule in the warning colour beside it; the appearance tests guarantee --fg-body and --fg there. */
.bw-draft__replay { margin: 0; flex-basis: 100%; color: var(--fg-body); font-size: 13px; padding-left: 8px; border-left: 3px solid var(--warn); }
.bw-change { display: grid; gap: 8px; justify-items: start; }
.bw-why__rules { margin: 6px 0 8px; display: grid; gap: 4px; color: var(--fg-body); }
.bw-why__rule-name { font-weight: 600; color: var(--fg); }
.bw-why__rules .bw-why__rule-name { display: block; }
.bw-audit { white-space: pre-wrap; font-size: 11px; max-height: 220px; overflow: auto; color: var(--fg-dim); }
.bw-change > textarea { width: 100%; resize: vertical; }
.bw-draft__outcome--passed { color: var(--green-bright); }
.bw-draft__outcome--refused { color: var(--fg); padding-left: 8px; border-left: 3px solid var(--warn); }
.bw-draft__asked { color: var(--fg-dim); overflow-wrap: anywhere; }
.bw-draft > .bw-artboard { width: 100%; }
/* Not kept: a dashed outline around the drawn draft, warning-coloured when it did not pass. */
.bw-draft .bw-canvas { outline: 2px dashed var(--fg-faint); outline-offset: 4px; }
.bw-draft[data-state="refused"] .bw-canvas { outline-color: var(--warn); }
.bw-draft [data-testid^="build-canvas-"] { scroll-margin-bottom: calc(var(--v6-keep-bar, 64px) + 12px); }
.bw-pill { display: inline-flex; align-items: center; min-height: 22px; padding: 0 9px; border: 1px dashed var(--fg-faint); border-radius: 999px; font-size: 12px; font-weight: 600; color: var(--fg); background: var(--bg-1); white-space: nowrap; }
.bw-pill--refused, .bw-pill--unavailable { border-color: var(--warn); color: var(--warn); }
.bw-pill--drafting { border-style: dotted; color: var(--fg-dim); }
/* The Keep bar sticks to the stage's bottom (the window's, in the flowing frame) and never covers what it follows. */
.bw-keep { position: sticky; bottom: 0; z-index: 5; margin: 16px calc(-1 * max(16px, env(safe-area-inset-left, 0px))) 0; padding: 0 max(16px, env(safe-area-inset-right, 0px)) 0 max(16px, env(safe-area-inset-left, 0px)); background: var(--bg-1); border-top: 1px solid var(--line); }
.bw-keep__failed { max-width: var(--bw-board, 760px); margin: 10px auto 0; padding: 8px 12px; border: 1px solid var(--line); border-left: 4px solid var(--warn); border-radius: 6px; background: var(--bg); font-size: 13px; line-height: 1.5; color: var(--fg-body); }
/* V6 close, A3: a try that is ready and not shown, in the bar's sentence; its Show is a full target. */
.bw-keep-bar__ready .bw-link { min-height: var(--bw-target); display: inline-flex; align-items: center; vertical-align: middle; }
/* B4: the toast is said here, above the bar's buttons, while there is one; empty, it takes no room. */
.bw-keep__toast { max-width: var(--bw-board, 760px); margin: 0 auto; }
.bw-keep__toast:empty { display: none; }
.bw-keep[data-loose] { position: static; }
.bw-keep__sends { max-width: var(--bw-board, 760px); margin: 0 auto; padding-top: 8px; font-size: 12px; line-height: 1.45; color: var(--fg-dim); }
.bw-change__sends { margin: 0; font-size: 12px; line-height: 1.45; color: var(--fg-dim); }
.bw-keep-bar__wait { font-size: 13px; color: var(--fg-dim); }
.bw-keep-bar { max-width: var(--bw-board, 760px); margin: 0 auto; display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding: 10px 0 max(10px, env(safe-area-inset-bottom, 0px)); }
.bw-keep-bar__text { margin: 0; min-width: 0; flex: 1 1 200px; font-size: 13px; line-height: 1.45; color: var(--fg-body); }
.bw-keep-bar .bw-spacer { flex: 0 0 0; }
.bw-stage:has(.bw-keep) { scroll-padding-bottom: calc(var(--v6-keep-bar, 64px) + 8px); }
html:has(.bw[data-frame="flow"] .bw-keep) { scroll-padding-bottom: calc(var(--v6-keep-bar, 64px) + 8px); }
@media (max-width: 480px) {
  .bw-keep-bar__text { flex-basis: 100%; }
  .bw-keep-bar .sh-btn { flex: 1 1 auto; }
}
/* A short window (a zoomed desktop, a phone on its side) has no room for it: the bar stays under the artboard, after
   its last content, as the header scrolls away on a short window (af-ui.css). Stuck there, with the application bar
   it took a third of 640 x 512 and covered the artboard's lower fields. */
@media (max-height: 600px) {
  .bw-keep { position: static; }
}

/* An example: its band, then its two actions' forms, then the artboard. */
.bw-board--example { display: grid; gap: 12px; align-content: start; }
.bw-example-band { width: 100%; max-width: var(--bw-board, 760px); margin: 0 auto; box-sizing: border-box; display: flex; flex-wrap: wrap; align-items: center; gap: 8px 14px; padding: 10px 14px; border: 1px solid var(--line); border-radius: 8px; background: var(--bg-1); }
.bw-example-band__text { flex: 1 1 260px; margin: 0; min-width: 0; font-size: 13px; line-height: 1.5; color: var(--fg-body); }
.bw-example-band .bw-actions { margin: 0; }
.bw-example-asked { width: 100%; max-width: var(--bw-board, 760px); margin: 0 auto; box-sizing: border-box; padding: 8px 14px; border-left: 4px solid var(--fg-faint); background: var(--bg-1); border-radius: 4px; font-size: 13px; line-height: 1.5; color: var(--fg-body); }
.bw-inline-form { width: 100%; max-width: var(--bw-board, 760px); margin: 0 auto; box-sizing: border-box; padding: 12px 14px; border: 1px solid var(--line); border-radius: 8px; background: var(--bg); }
.bw-inline-form__title { margin: 0; font-weight: 600; color: var(--fg); }
.bw-inline-form__row { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(220px, 100%), 1fr)); gap: 0 12px; }
.bw-inline-form .bw-actions { margin-top: 12px; }

/* An outline, edited before its journey is created. */
.bw-plan { flex: 1 0 auto; width: 100%; max-width: 860px; margin: 0 auto; box-sizing: border-box; padding: 18px max(16px, env(safe-area-inset-right, 0px)) 32px max(16px, env(safe-area-inset-left, 0px)); }
.bw-plan__h { margin: 0; font-family: var(--sans); font-size: 18px; font-weight: 600; color: var(--fg); text-transform: none; letter-spacing: 0; outline: none; }
.bw-plan__h:focus-visible { outline: 2px solid var(--green-bright); outline-offset: 2px; }
.bw-plan__name { max-width: 420px; }
.bw-plan__steps { list-style: none; margin: 16px 0 0; padding: 0; display: grid; gap: 10px; counter-reset: none; }
.bw-ostep { display: grid; grid-template-columns: 2em minmax(0, 1fr) auto; grid-template-areas: "n fields actions" ". screen screen"; gap: 8px 10px; padding: 12px; border: 1px solid var(--line); border-radius: 8px; background: var(--bg); }
.bw-ostep__n { grid-area: n; padding-top: 8px; font-weight: 600; color: var(--fg-dim); font-variant-numeric: tabular-nums; }
.bw-ostep__fields { grid-area: fields; display: grid; gap: 6px; min-width: 0; }
.bw-ostep__title { font-weight: 600; }
.bw-ostep__actions { grid-area: actions; display: flex; gap: 4px; align-items: flex-start; }
.bw-ostep__screen { grid-area: screen; display: flex; flex-wrap: wrap; align-items: center; gap: 8px 10px; min-width: 0; padding-top: 8px; border-top: 1px dashed var(--line-soft); }
.bw-ostep__pick { display: flex; align-items: center; gap: 10px; flex: 1 1 240px; min-width: 0; }
.bw-ostep__thumb { flex: none; width: 88px; }
.bw-ostep__wait { flex: 1 1 240px; min-width: 0; }
.bw-ostep__words { margin: 0; font-size: 13px; line-height: 1.45; color: var(--fg); }
.bw-ostep__wait .bw-hint { margin-top: 2px; }
.bw-plan__foot { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 16px; }
.bw-plan__sends { margin: 16px 0 0; padding-top: 8px; border-top: 1px solid var(--line-soft); font-size: 12px; line-height: 1.45; color: var(--fg-dim); }
.bw-plan__sends + .bw-plan__foot { margin-top: 10px; }
.bw-plan__kept { margin: 8px 0 0; font-size: 12px; line-height: 1.45; color: var(--fg-dim); }
@media (max-width: 480px) {
  .bw-ostep { grid-template-columns: minmax(0, 1fr); grid-template-areas: "n" "fields" "actions" "screen"; }
  .bw-ostep__n { padding-top: 0; }
}

@media (max-width: 480px) {
  .bw-toolbar { padding-block: 4px; }
  .bw-walkbar .bw-tool { padding: 0 8px; }
  .bw-add__words { display: none; }
  .bw-outline__row { grid-template-columns: 2em minmax(0, 1fr); }
  .bw-outline__state { grid-column: 2; text-align: left; }
  .bw-pick { grid-template-columns: minmax(0, 1fr); }
}
@media (prefers-reduced-motion: reduce) {
  .bw * { scroll-behavior: auto !important; transition: none !important; }
}
` + THUMBNAIL_CSS;
