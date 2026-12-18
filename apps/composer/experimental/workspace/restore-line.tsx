"use client";

/**
 * A6.3b: the Compositions line about a restore (A6.3-ARCHITECTURE.md 11.3 and 11.4; A6.3-D11).
 *
 * One line above the gallery of a project made by a restore: when it was restored, how many compositions arrived, and how
 * many have a version approved **on this device now**, which the caller reads from the device's authority at display;
 * the restore record never says what is approved (historical facts and current approval stay distinct). What arrived
 * opens the report; Dismiss writes the device preference and hides the line, while the chip's item remains.
 *
 * It is a `role="status"` on its first appearance after a restore only; afterwards a plain region, so it is not announced
 * again on every visit. It sits in the page's flow and adds no sticky element.
 */
import { useEffect, useMemo, useState } from "react";
import { dismissLine, isFresh, lineDismissed, markAnnounced, restoreDate, restoreRecordOf } from "../portability/report";
import { ARRIVED, compositionsLine, RESTORE } from "../portability/words";
import { WhatArrivedDialog } from "../shell/what-arrived";

export function RestoreLine({ projectId, label, approvedOf, onDismissed }: { projectId: string; label: string; approvedOf: (ids: string[]) => number | null; onDismissed?: () => void }) {
  const record = useMemo(() => restoreRecordOf(projectId), [projectId]);
  const [hidden, setHidden] = useState(() => !record || lineDismissed(projectId, record));
  const [live] = useState(() => isFresh(projectId));
  const [report, setReport] = useState(false);
  useEffect(() => markAnnounced(projectId), [projectId]);
  if (!record || record.section !== "restored") return null;
  const date = restoreDate(record.at);
  return (
    <>
      {!hidden && (
        <div className="cg-restored" role={live ? "status" : undefined} data-testid="restore-line" data-live={live ? "true" : "false"}>
          <p className="cg-restored__text">{compositionsLine(record, approvedOf(record.compositions.map((c) => c.composition)), date)}</p>
          <div className="cg-restored__actions">
            <button className="sh-btn" onClick={() => setReport(true)} data-testid="restore-line-report">
              {ARRIVED.line}
            </button>
            <button
              className="sh-btn sh-btn--quiet"
              onClick={() => {
                dismissLine(projectId, new Date());
                setHidden(true);
                onDismissed?.();
              }}
              data-testid="restore-line-dismiss"
            >
              {RESTORE.dismiss}
            </button>
          </div>
        </div>
      )}
      {report && <WhatArrivedDialog record={record} label={label} onClose={() => setReport(false)} />}
    </>
  );
}

export const RESTORE_LINE_CSS = `
.cg-restored { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px 16px; margin: 0 0 12px; padding: 10px 12px; border: 1px solid var(--line); border-radius: 6px; background: var(--bg-1); }
.cg-restored__text { flex: 1 1 32ch; margin: 0; color: var(--fg-body); font-size: 14px; overflow-wrap: anywhere; }
.cg-restored__actions { display: flex; flex-wrap: wrap; gap: 8px; }
@media (max-width: 480px) { .cg-restored__actions { width: 100%; } .cg-restored__actions .sh-btn { flex: 1 1 auto; } }
@media (forced-colors: active) { .cg-restored { border-color: CanvasText; } }
`;
