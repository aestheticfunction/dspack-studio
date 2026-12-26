"use client";

/**
 * A6.3b: the restores that did not finish, as rows under the Projects header (A6.3-ARCHITECTURE.md 6, 11.2, 11.4;
 * A6.3b.md RD-1, RD-2, RD-8).
 *
 * The rows are derived from the journals and the project list each time Projects is shown (sweepRestores), never from
 * memory, so they are found again after a reload. Each is a `role="group"` named for what it is; its buttons are real
 * buttons whose names say the whole outcome. Without Web Locks a row explains and offers Check again only (RD-2).
 * Nothing here removes anything by itself: removal is the designer's, confirmed once, in Projects.
 */
import type { Box } from "../confirm/place";
import { pressedBox } from "../confirm/pressed";
import type { RecoveryRow } from "../portability/restore";
import { RESTORE, rowLabel, rowSentence } from "../portability/words";

export type RowAction = { kind: "check" } | { kind: "finish"; id: string; name: string } | { kind: "remove"; id: string; name: string } | { kind: "unlist"; id: string; name: string };

export function RestoreRows({ rows, lockable, busy, act }: { rows: RecoveryRow[]; lockable: boolean; busy: boolean; act: (a: RowAction, pressed: Box | null) => void }) {
  if (rows.length === 0) return null;
  return (
    <div className="ph-rows" data-testid="restore-rows">
      {rows.map((r, i) => {
        const id = "id" in r ? r.id : "";
        const name = "name" in r ? r.name : "";
        const named = (verb: string) => (name ? `${verb} “${name}”` : verb);
        const finishable = (r.kind === "did-not-finish" && r.actions) || (r.kind === "orphan" && lockable);
        const removable = finishable || (r.kind === "unreadable-journal" && r.removable && lockable);
        const text = rowSentence(r) + (r.kind === "orphan" && !lockable ? ` ${RESTORE.noLocksRow}` : "");
        return (
          <div key={`${r.kind}:${id}:${i}`} className="ph-row" role="group" aria-label={rowLabel(r)} data-testid={`restore-row-${r.kind}`} data-id={id || undefined}>
            <p className="ph-row__text">{text}</p>
            <div className="ph-row__actions">
              {finishable && (
                <button className="sh-btn sh-btn--primary" disabled={busy} onClick={() => act({ kind: "finish", id, name }, null)} aria-label={named(RESTORE.finish)} data-testid={`restore-finish-${id}`}>
                  {RESTORE.finish}
                </button>
              )}
              {removable && (
                <button className="sh-btn" disabled={busy} onClick={(e) => act({ kind: "remove", id, name }, pressedBox(e))} aria-label={name ? `${RESTORE.remove} from “${name}”` : RESTORE.remove} data-testid={`restore-remove-${id}`}>
                  {RESTORE.remove}
                </button>
              )}
              {r.kind === "content-missing" && (
                <button className="sh-btn" disabled={busy} onClick={(e) => act({ kind: "unlist", id, name }, pressedBox(e))} aria-label={name ? `Remove “${name}” from the list` : RESTORE.removeFromList} data-testid={`restore-unlist-${id}`}>
                  {RESTORE.removeFromList}
                </button>
              )}
              {!finishable && r.kind !== "content-missing" && (
                <button className="sh-btn" disabled={busy} onClick={() => act({ kind: "check" }, null)} aria-label={name ? `${RESTORE.checkAgain} whether “${name}” was added` : RESTORE.checkAgain} data-testid="restore-check-again">
                  {RESTORE.checkAgain}
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** Rows wrap their buttons under the sentence on a narrow screen; 24 px targets at least (the shell's buttons are 40). */
export const ROWS_CSS = `
.ph-rows { display: grid; gap: 8px; margin: 12px 0 0; }
.ph-row { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px 16px; padding: 10px 12px; border: 1px solid var(--line); border-left: 3px solid var(--warn, var(--fg-dim)); border-radius: 6px; background: var(--bg-1); }
.ph-row__text { flex: 1 1 28ch; margin: 0; color: var(--fg-body); font-size: 14px; overflow-wrap: anywhere; }
.ph-row__actions { display: flex; flex-wrap: wrap; gap: 8px; }
.ph__status { margin: 12px 0 0; font-size: 14px; color: var(--fg-body); }
.ph__status:empty { display: none; }
.ph__alert { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; margin: 12px 0 0; }
.ph__alert-text { flex: 1 1 28ch; }
.ph__alert .ph__error { margin: 0; }
.ph__next { margin: 4px 0 0; font-size: 14px; color: var(--fg-body); }
@media (max-width: 480px) { .ph-row__actions { width: 100%; } .ph-row__actions .sh-btn { flex: 1 1 auto; } }
@media (forced-colors: active) { .ph-row { border-color: CanvasText; } }
`;
