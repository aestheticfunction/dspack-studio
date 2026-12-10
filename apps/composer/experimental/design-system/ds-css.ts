/**
 * V6c: Design system's own rules, over the workspace frame it shares with Build (../shell/journeys/workspace-css.ts:
 * the toolbar, the panels, the three layouts and the sheets). Every class here is `ds-`; nothing reaches the default
 * build, which never mounts the destination.
 */
export const DS_CSS = `
.ds { --bw-panel-l: 264px; --bw-panel-r: 340px; }

/* The rail: Find, the destination's views and the catalog's categories, Export catalog, then Technical details. */
.ds-rail { display: flex; flex-direction: column; gap: 14px; }
.ds-find { display: flex; flex-direction: column; gap: 4px; }
.ds-find input { box-sizing: border-box; width: 100%; min-height: var(--bw-target); padding: 0 10px; font: inherit; color: var(--fg); background: var(--bg); border: 1px solid var(--line); border-radius: 6px; }
.ds-nav { display: flex; flex-direction: column; gap: 2px; margin: 0; padding: 0; list-style: none; }
.ds-nav__item { display: flex; align-items: center; justify-content: space-between; gap: 8px; box-sizing: border-box; width: 100%; min-height: var(--bw-target); padding: 4px 10px; border: 0; border-radius: 6px; background: transparent; font: inherit; color: var(--fg-body); text-align: left; cursor: pointer; }
.ds-nav__item:hover { background: var(--bg-2); color: var(--fg); }
.ds-nav__item[aria-current="page"], .ds-nav__item[aria-current="true"] { background: var(--bg-2); color: var(--fg); font-weight: 600; box-shadow: inset 2px 0 0 var(--green-bright); }
.ds-nav__item--sub { padding-left: 22px; font-size: 13px; }
.ds-nav__count { flex: none; font-size: 12px; font-weight: 400; color: var(--fg-dim); font-variant-numeric: tabular-nums; }
.ds-nav__status { flex: none; font-size: 12px; font-weight: 400; color: var(--fg-dim); }
/* A status is said in words, in a text colour that reads in every appearance; its tone is the dot or rule beside it. */
.ds-nav__status[data-tone="warn"], .ds-nav__status[data-tone="ok"] { color: var(--fg-body); }
.ds-nav__status[data-tone="warn"]::before { content: ""; display: inline-block; width: 7px; height: 7px; margin-right: 5px; border-radius: 50%; vertical-align: 1px; background: var(--warn); }
.ds-nav__status[data-tone="ok"]::before { content: ""; display: inline-block; width: 7px; height: 7px; margin-right: 5px; border-radius: 50%; vertical-align: 1px; background: var(--ok); }
.ds-rail .pl__export { margin: 0; width: 100%; justify-content: center; min-height: var(--bw-target); }
.ds-older summary { cursor: pointer; font-size: 13px; color: var(--fg-dim); min-height: 32px; display: flex; align-items: center; }
.ds-older ul { list-style: none; margin: 6px 0 0; padding: 0; display: flex; flex-direction: column; gap: 6px; }
.ds-older p { margin: 4px 0 0; font-size: 12px; line-height: 1.45; color: var(--fg-dim); }

/* The stage. */
.ds-stage { padding: 18px max(16px, env(safe-area-inset-right, 0px)) 28px max(16px, env(safe-area-inset-left, 0px)); }
.ds-stage__in { width: 100%; max-width: 1180px; margin: 0 auto; min-width: 0; }
.ds-lead { margin: 0 0 12px; font-size: 14px; line-height: 1.5; color: var(--fg-body); max-width: 72ch; }
.ds-note { margin: 16px 0 0; font-size: 13px; line-height: 1.5; color: var(--fg-dim); max-width: 72ch; }
.ds-filters { display: flex; flex-wrap: wrap; gap: 6px; margin: 0 0 16px; }
.ds-filters .bw-tool { font-weight: 500; }
.ds-filters .bw-tool span { color: var(--fg-dim); font-variant-numeric: tabular-nums; }

/* The gallery: a card is its specimen, its name (the card's one control, stretched over it) and its state. */
.ds-gallery { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 188px), 1fr)); gap: 16px; }
.ds-card { position: relative; display: flex; flex-direction: column; gap: 6px; min-width: 0; padding: 8px 8px 10px; border: 1px solid var(--line); border-radius: 8px; background: var(--bg); }
.ds-card:hover { border-color: var(--fg-faint); }
.ds-card:has(.ds-card__open:focus-visible) { outline: 2px solid var(--green-bright); outline-offset: 2px; }
.ds-card__open { margin: 2px 0 0; padding: 0; border: 0; background: none; font: inherit; font-size: 14px; font-weight: 600; color: var(--fg); text-align: left; cursor: pointer; overflow-wrap: anywhere; }
.ds-card__open::after { content: ""; position: absolute; inset: 0; border-radius: 8px; }
.ds-card__open:focus-visible { outline: none; }
.ds-card__meta { font-size: 12px; line-height: 1.4; color: var(--fg-dim); }
.ds-hide { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
.ds-card__why { margin-top: 2px; font-size: 12px; line-height: 1.45; color: var(--fg-body); display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
.ds-state { font-weight: 600; color: var(--fg-body); }
.ds-state[data-state="wireframe"] { color: var(--fg-dim); }
.ds-state[data-state="gap"] { color: var(--fg-body); }
.ds-state[data-state="unverified"] { color: var(--fg-dim); font-style: italic; }
.ds-gap details { margin-top: 6px; font-size: 12px; color: var(--fg-dim); }
.ds-gap details summary { cursor: pointer; }
.ds-state[data-state="gap"]::before { content: ""; display: inline-block; width: 7px; height: 7px; margin-right: 5px; border-radius: 50%; vertical-align: 1px; background: var(--warn); }
.ds-empty { margin: 24px 0; font-size: 14px; color: var(--fg-dim); }

/* A specimen: the component drawn by the project's renderer through the shared Thumbnail, centred in its frame. */
.ds-spec { width: 100%; aspect-ratio: 4 / 3; border: 1px solid var(--line-soft); border-radius: 6px; background: var(--bg-2); }
.ds-spec__scale { box-sizing: border-box; width: 250%; min-height: 250%; padding: 24px; display: grid; place-items: center; transform: scale(0.4); transform-origin: top left; }
.ds-spec__scale > * { max-width: 100%; }
.ds-card[data-state="wireframe"] .ds-spec { border-style: dashed; }

/* A component's page: one specimen per treatment the project draws. */
.ds-treatments { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 280px), 1fr)); gap: 16px; }
.ds-treatment { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.ds-treatment .ds-spec { aspect-ratio: 16 / 10; }
.ds-treatment .ds-spec__scale { width: 166.667%; min-height: 166.667%; transform: scale(0.6); }
.ds-treatment__variants { margin: 0; font-size: 13px; font-weight: 600; color: var(--fg); }
.ds-treatment__words { margin: 0; font-size: 12px; line-height: 1.45; color: var(--fg-dim); }
.ds-gap { margin: 0 0 16px; padding: 12px 14px; border: 1px dashed var(--fg-faint); border-radius: 8px; background: var(--bg-1); max-width: 72ch; }
.ds-gap p { margin: 0 0 6px; line-height: 1.5; }
.ds-gap p:last-child { margin-bottom: 0; }

/* The Inspector. */
.ds-section { margin: 0 0 18px; }
.ds-section p { margin: 0; font-size: 14px; line-height: 1.5; }
.ds-section ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
.ds-rule { font-size: 13px; line-height: 1.45; }
.ds-rule__how { display: block; font-size: 12px; color: var(--fg-dim); }
.ds-technical summary, .ds-more summary { cursor: pointer; font-size: 13px; font-weight: 600; color: var(--fg-body); min-height: 32px; display: flex; align-items: center; }
.ds-technical { border-top: 1px solid var(--line-soft); padding-top: 8px; }
.ds-field { display: block; margin: 10px 0; }
.ds-field span { display: block; font-size: 12px; font-weight: 600; color: var(--fg-dim); margin-bottom: 4px; }
.ds-field textarea, .ds-add input:not([type="checkbox"]), .ds-add select { box-sizing: border-box; width: 100%; min-height: 44px; padding: 6px 8px; font: inherit; font-size: 13px; color: var(--fg); background: var(--bg); border: 1px solid var(--line); border-radius: 4px; }
.ds-props { width: 100%; border-collapse: collapse; font-size: 12px; table-layout: fixed; }
.ds-props td, .ds-props th { padding: 6px 4px; border-top: 1px solid var(--line-soft); vertical-align: top; text-align: left; overflow-wrap: anywhere; }
.ds-props th { font-weight: 600; color: var(--fg-dim); border-top: 0; }
.ds-props code, .ds-mono { font-family: var(--mono); font-size: 12px; }
.ds-add { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin-top: 10px; }
.ds-add > :nth-child(3), .ds-add > label, .ds-add > button { grid-column: 1 / -1; }
.ds-add label { font-size: 12px; color: var(--fg-dim); display: flex; gap: 8px; align-items: center; min-height: 44px; }
.ds-add input[type="checkbox"] { width: 18px; height: 18px; margin: 0; accent-color: var(--green-bright); }
.ds-saved { font-size: 12px; color: var(--fg-dim); margin: 8px 0 0; }

/* Rules and Checks. */
.ds-group { margin: 0 0 22px; }
.ds-h2 { font-family: var(--sans); font-size: 15px; font-weight: 600; color: var(--fg); margin: 0 0 8px; text-transform: none; letter-spacing: 0; }
.ds-cards { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; max-width: 860px; }
.ds-group > .ds-intent { max-width: 860px; }
/* Every disclosure shows that it opens: a small triangle, turned when open (its summary is a flex row, which drops the
   browser's own marker). */
.ds :is(.ds-older, .ds-technical, .ds-more, .ds-all) > summary { list-style: none; }
.ds :is(.ds-older, .ds-technical, .ds-more, .ds-all) > summary::-webkit-details-marker { display: none; }
.ds :is(.ds-older, .ds-technical, .ds-more, .ds-all) > summary::before,
.ds-intent__name::before { content: ""; flex: none; display: inline-block; width: 0; height: 0; margin-right: 8px; border-left: 5px solid currentColor; border-top: 4px solid transparent; border-bottom: 4px solid transparent; vertical-align: 1px; transition: transform 0.12s; }
.ds :is(.ds-older, .ds-technical, .ds-more, .ds-all)[open] > summary::before,
.ds-intent[open] > summary .ds-intent__name::before { transform: rotate(90deg); }
@media (prefers-reduced-motion: reduce) { .ds :is(.ds-older, .ds-technical, .ds-more, .ds-all) > summary::before, .ds-intent__name::before { transition: none; } }
.ds-intent { border: 1px solid var(--line); border-radius: 8px; background: var(--bg); }
.ds-intent > summary { list-style: none; cursor: pointer; display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 2px 12px; padding: 12px 14px; min-height: 44px; }
.ds-intent > summary::-webkit-details-marker { display: none; }
.ds-intent__name { font-weight: 600; color: var(--fg); }
.ds-intent__count { font-size: 12px; color: var(--fg-dim); white-space: nowrap; }
.ds-intent__gist { grid-column: 1 / -1; padding-left: 13px; font-size: 13px; line-height: 1.45; color: var(--fg-dim); }
.ds-intent__body { padding: 0 14px 14px; border-top: 1px solid var(--line-soft); }
.ds-intent__body > p { margin: 10px 0; font-size: 14px; line-height: 1.5; max-width: 72ch; }
.ds-rules { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
.ds-rules > li { padding: 10px 12px; border: 1px solid var(--line-soft); border-radius: 6px; background: var(--bg-1); }
.ds-rules > li[data-focus="true"] { border-color: var(--green-bright); }
.ds-rules p { margin: 0; font-size: 14px; line-height: 1.5; }
.ds-sev { display: inline-block; margin-top: 4px; font-size: 12px; color: var(--fg-dim); }
.ds-sev[data-severity="must"], .ds-sev[data-severity="should"] { color: var(--fg-body); }
.ds-sev[data-severity="must"]::before, .ds-sev[data-severity="should"]::before { content: ""; display: inline-block; width: 7px; height: 7px; margin-right: 6px; border-radius: 50%; vertical-align: 1px; }
.ds-sev[data-severity="must"]::before { background: var(--err); }
.ds-sev[data-severity="should"]::before { background: var(--warn); }
.ds-more { margin-top: 6px; }
.ds-more pre { margin: 6px 0 0; padding: 8px; max-height: 220px; overflow: auto; font-family: var(--mono); font-size: 11px; line-height: 1.45; white-space: pre-wrap; overflow-wrap: anywhere; background: var(--bg); border: 1px solid var(--line-soft); border-radius: 4px; }
.ds-outcome { margin: 0 0 14px; padding: 14px 16px; border: 1px solid var(--line); border-radius: 8px; background: var(--bg-1); max-width: 860px; }
.ds-outcome[data-tone="ok"] { border-color: var(--ok); }
.ds-outcome[data-tone="warn"] { border-color: var(--warn); }
.ds-outcome[data-tone="err"] { border-color: var(--err); }
.ds-outcome__big { margin: 0 0 4px; font-size: 16px; font-weight: 600; color: var(--fg); }
.ds-outcome p { margin: 0; line-height: 1.5; }
.ds-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin: 0 0 16px; }
.ds-finding { padding: 10px 12px; border: 1px solid var(--line-soft); border-left-width: 3px; border-radius: 6px; background: var(--bg); }
.ds-finding[data-severity="error"] { border-left-color: var(--err); }
.ds-finding[data-severity="warn"] { border-left-color: var(--warn); }
.ds-finding__where { display: block; font-size: 12px; color: var(--fg-dim); margin-bottom: 2px; }
.ds-finding p { margin: 0; font-size: 14px; line-height: 1.5; overflow-wrap: anywhere; }
.ds-all { margin-top: 16px; max-width: 100%; }
.ds-all > summary { cursor: pointer; font-size: 13px; font-weight: 600; color: var(--fg-body); min-height: 44px; display: flex; align-items: center; }
.ds-gate-line { font-family: var(--mono); font-size: 12px; margin: 6px 0; overflow-wrap: anywhere; }
.ds-gate-line { color: var(--fg-body); padding-left: 8px; border-left: 3px solid var(--line); }
.ds-gate-line[data-ok="true"] { border-left-color: var(--ok); }
.ds-gate-line[data-ok="false"] { border-left-color: var(--err); color: var(--fg); }
.ds-table { width: 100%; border-collapse: collapse; font-size: 13px; overflow-wrap: anywhere; }
.ds-table th { text-align: left; font-family: var(--mono); font-size: 11px; text-transform: uppercase; color: var(--fg-dim); padding: 4px 8px; }
.ds-table td { padding: 6px 8px; border-top: 1px solid var(--line-soft); vertical-align: top; }

.ds :is(a, button, summary, input, textarea, select):not([data-project-canvas] *):focus-visible { outline: 2px solid var(--green-bright); outline-offset: 2px; }
/* On a phone, two specimens a row, so a screenful shows several components; a treatment is a shorter strip. */
.ds[data-layout="narrow"] .ds-gallery { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
.ds[data-layout="narrow"] .ds-card__why { -webkit-line-clamp: 2; }
.ds[data-layout="narrow"] .ds-treatment .ds-spec { aspect-ratio: 2 / 1; }
@media (forced-colors: active) { .ds-nav__item[aria-current] { outline: 2px solid CanvasText; outline-offset: -2px; } .ds-card { border: 1px solid CanvasText; } }
`;
