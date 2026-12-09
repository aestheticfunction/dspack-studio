/**
 * V6a: the shared Thumbnail's own rules (thumbnail.tsx). Each site keeps its frame's size and scale in its own class
 * (bw-thumb, bs-thumb, cg-thumb, sc-frame, sc-thumb); these rules are what every thumbnail has in common: the honest
 * states, the corner tag, the skeleton, and a dialog framed whole over a dimmed page.
 *
 * No imports, so the shell's and the workspace's stylesheets can both include it.
 */
export const THUMBNAIL_CSS = `
.th { position: relative; overflow: hidden; container-type: inline-size; }
.th__scale { pointer-events: none; }
.th[data-thumb-fit="dialog"] [data-thumb-dialog] { position: relative; z-index: 1; box-shadow: 0 0 0 4000px rgba(10, 12, 8, .38); }
.th__tag { position: absolute; z-index: 2; top: 6px; left: 6px; max-width: calc(100% - 12px); padding: 2px 7px; font-family: var(--sans); font-size: 11px; font-weight: 500; line-height: 1.4; color: var(--fg); background: color-mix(in srgb, var(--bg-1) 92%, transparent); border: 1px dashed var(--fg-faint); border-radius: 4px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.th__state { position: absolute; inset: 0; display: grid; place-content: center; gap: 2px; padding: 10px 12px; text-align: center; font-family: var(--sans); background: var(--bg-2); }
.th__state--refused { background: repeating-linear-gradient(135deg, var(--bg-2) 0 8px, color-mix(in srgb, var(--fg-faint) 16%, var(--bg-2)) 8px 9px); }
.th__words { font-size: 13px; font-weight: 600; line-height: 1.3; color: var(--fg); }
.th__detail { font-size: 12px; line-height: 1.4; color: var(--fg-dim); }
.th__skeleton { position: absolute; inset: 14% 12%; border-radius: 8px; background: color-mix(in srgb, var(--fg-faint) 16%, transparent); animation: th-pulse 1.4s ease-in-out infinite; }
@keyframes th-pulse { 50% { opacity: .45; } }
@container (max-width: 139px) {
  .th__words, .th__detail { display: none; }
}
@container (max-width: 119px) {
  .th__tag { display: none; }
}
@media (prefers-reduced-motion: reduce) { .th__skeleton { animation: none; } }
@media (forced-colors: active) { .th__tag { border: 1px solid CanvasText; } }
`;
