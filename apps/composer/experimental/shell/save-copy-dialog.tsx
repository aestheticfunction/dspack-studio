"use client";

/**
 * A6.3b: Save a copy (A6.3-ARCHITECTURE.md 11.1 and 11.4; A6.3-D8, D9; A6.3b.md RD-9).
 *
 * The dialog shows the prepared copy and nothing else: its counts, qualifications and notes are the prepared object's
 * own, and the bytes downloaded are that object's text (save-copy.ts). Every qualification and note is said, expanded,
 * above the button, in a `role="note"` region present when the dialog opens. A project the saver stops on gets no copy:
 * an alert says why, and the one separately chosen fallback is today's export, said to have no compositions at all.
 *
 * At the press the copy's inputs are compared once more (A6.3-D8): if the project changed, nothing downloads, the summary
 * is replaced and the button must be pressed again. Cancel and Escape download nothing. Focus starts on the title.
 */
import { useEffect, useRef, useState } from "react";
import { PROJECT_EXPORT_VERSION } from "../../app/project-portability";
import { browserSaveDeps, downloadCopy, inputsOf, prepareCopy, type Prepared, type SaveDeps } from "../portability/save-copy";
import { compositionsCount, journeysCount, noteSentence, qualificationSentence, SAVE, stopSentence } from "../portability/words";
import { Modal } from "./shell-ui";

/** "12 KB", "4.7 MB": the size the browser will hand over. */
export const sizeOf = (bytes: number): string => (bytes < 1024 ? `${bytes} bytes` : bytes < 1024 * 1024 ? `${Math.round(bytes / 1024)} KB` : `${(bytes / (1024 * 1024)).toFixed(1)} MB`);

export interface SaveCopyDialogProps {
  projectId: string;
  /** The project's name, for the title until the copy is prepared. */
  name: string;
  onClose: () => void;
  /** Said once the copy was handed to the browser. */
  onSaved: (sentence: string) => void;
  /** Where focus goes when what opened the dialog is gone (the chip, the card's menu button). */
  returnTo?: () => HTMLElement | null;
  /** For tests: the storage and references the copy is made from. */
  deps?: SaveDeps | null;
}

export function SaveCopyDialog({ projectId, name, onClose, onSaved, returnTo, deps: given }: SaveCopyDialogProps) {
  const deps = useRef<SaveDeps | null>(given === undefined ? browserSaveDeps() : given);
  const [prepared, setPrepared] = useState<Prepared | null>(null);
  const [changed, setChanged] = useState(false);
  const [busy, setBusy] = useState(false);

  const prepare = async () => {
    const d = deps.current;
    if (!d) return setPrepared({ kind: "unavailable", why: "vocabulary" });
    setPrepared(await prepareCopy(projectId, d));
  };
  useEffect(() => {
    void prepare();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId]);

  /** A6.3-D8: the inputs at the press are those the copy was made from, or nothing downloads. */
  const hand = async (text: string, filename: string, inputs: string) => {
    const d = deps.current;
    if (!d || busy) return;
    setBusy(true);
    try {
      if (inputsOf(projectId, d.base) !== inputs) {
        setChanged(true);
        await prepare();
        return;
      }
      downloadCopy(text, filename);
      onSaved(SAVE.saved(title));
      onClose();
    } finally {
      setBusy(false);
    }
  };

  const title = prepared && prepared.kind !== "unavailable" ? prepared.name : name;
  const p = prepared;
  return (
    <Modal title={SAVE.title(title)} description={p && (p.kind === "ready" || p.kind === "blocked") ? SAVE.lead : undefined} onClose={onClose} testId="save-copy-dialog" wide focusTitle returnTo={returnTo}>
      <style>{SAVE_CSS}</style>
      {!p && (
        <p className="sc__status" role="status" aria-busy="true" data-testid="save-preparing">
          Preparing the copy…
        </p>
      )}
      {changed && p?.kind !== "unsettled" && (
        <p className="sc__changed" role="status" data-testid="save-changed">
          {SAVE.changed}
        </p>
      )}

      {p?.kind === "unavailable" && (
        <>
          <p className="sc__text" role="alert" data-testid="save-unavailable" data-why={p.why}>
            {SAVE.unavailable[p.why]}
          </p>
          <div className="sh-dialog__actions">
            <button className="sh-btn" onClick={onClose}>
              Close
            </button>
          </div>
        </>
      )}

      {p?.kind === "unsettled" && (
        <>
          <p className="sc__text" role="alert" data-testid="save-unsettled">
            {SAVE.unsettled}
          </p>
          <div className="sh-dialog__actions">
            <button className="sh-btn" onClick={onClose}>
              {SAVE.cancel}
            </button>
            <button
              className="sh-btn sh-btn--primary"
              onClick={() => {
                setPrepared(null);
                void prepare();
              }}
              data-testid="save-retry"
            >
              Try again
            </button>
          </div>
        </>
      )}

      {p?.kind === "ready" && (
        <div data-testid="save-ready" data-bytes={p.bytes}>
          <section className="sc__box" aria-labelledby="sc-in">
            <h3 className="sc__h" id="sc-in">
              {SAVE.inHeading}
            </h3>
            <ul className="sc__list" data-testid="save-in">
              <li data-testid="save-screens">{SAVE.screensKept(p.counts.screens)}</li>
              {p.counts.designSystemExamples > 0 && <li data-testid="save-examples">{SAVE.examples(p.counts.designSystemExamples)}</li>}
              <li>{journeysCount(p.counts.journeys)}</li>
              <li data-testid="save-compositions">{compositionsCount(p.counts.compositions, p.counts.finalized, p.counts.drafts)}</li>
            </ul>
          </section>
          <section className="sc__box" aria-labelledby="sc-out">
            <h3 className="sc__h" id="sc-out">
              {SAVE.notInHeading}
            </h3>
            <ul className="sc__list" data-testid="save-not-in">
              {SAVE.notIn.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </section>
          {p.counts.compositions > 0 && (
            <section className="sc__box" aria-labelledby="sc-older">
              <h3 className="sc__h" id="sc-older">
                {SAVE.olderHeading}
              </h3>
              <p className="sc__text" data-testid="save-older">
                {SAVE.older}
              </p>
            </section>
          )}
          {p.qualifications.length + p.notes.length > 0 && (
            <section className="sc__box sc__box--note" role="note" aria-labelledby="sc-before" data-testid="save-before">
              <h3 className="sc__h" id="sc-before">
                {SAVE.beforeHeading}
              </h3>
              <ul className="sc__list">
                {p.qualifications.map((q, i) => (
                  <li key={`q${i}`} data-code={q.code}>
                    {qualificationSentence(q, p.names)}
                  </li>
                ))}
                {p.notes.map((n, i) => (
                  <li key={`n${i}`} data-code={n.code}>
                    {noteSentence(n, p.names)}
                  </li>
                ))}
              </ul>
            </section>
          )}
          <details className="sc__details" open={p.qualifications.length + p.notes.length > 0} data-testid="save-details">
            <summary>{SAVE.details}</summary>
            <dl className="sc__facts">
              <Fact term="File name" value={p.filename} />
              <Fact term="Size" value={sizeOf(p.bytes)} />
              <Fact term="Format" value={`composerProjectExport ${PROJECT_EXPORT_VERSION}`} />
              {p.details && (
                <>
                  <Fact term="Design system" value={p.details.label} />
                  <Fact term="Packaged digest" value={p.details.baseSha256} code />
                  <Fact term="Hash form" value={p.details.hashForm} code />
                  <Fact term="Earlier digests" value={p.details.previousBases.length ? p.details.previousBases.join(", ") : "None"} code={p.details.previousBases.length > 0} />
                  {p.details.incomplete && <Fact term="History" value="Incomplete" />}
                </>
              )}
            </dl>
          </details>
          <div className="sh-dialog__actions">
            <button className="sh-btn" onClick={onClose} data-testid="save-cancel">
              {SAVE.cancel}
            </button>
            <button className="sh-btn sh-btn--primary" onClick={() => void hand(p.text, p.filename, p.inputs)} disabled={busy} data-testid="save-confirm">
              {SAVE.save}
            </button>
          </div>
        </div>
      )}

      {p?.kind === "blocked" && (
        <div data-testid="save-blocked">
          <div className="sc__box sc__box--alert" role="alert" data-testid="save-blocked-alert">
            <h3 className="sc__h">{SAVE.blockedHeading}</h3>
            {p.stops.map((s, i) => (
              <p key={i} className="sc__text" data-code={s.code}>
                {stopSentence(s, p.names)}
              </p>
            ))}
            <p className="sc__text">{SAVE.blockedNothing}</p>
            <p className="sc__text">{SAVE.blockedKept}</p>
          </div>
          <section className="sc__box" aria-labelledby="sc-fallback" data-testid="save-fallback">
            <h3 className="sc__h" id="sc-fallback">
              {SAVE.fallbackHeading}
            </h3>
            <p className="sc__text">{SAVE.fallback}</p>
          </section>
          <details className="sc__details" data-testid="save-details">
            <summary>{SAVE.details}</summary>
            <dl className="sc__facts">
              {p.stops.map((s, i) => (
                <Fact key={i} term="Stopped by" value={`${s.code}${"record" in s ? ` (${s.record})` : ""}${"status" in s ? `: ${s.status}` : ""}${"rule" in s ? `: ${s.rule}` : ""}${"composition" in s ? ` · ${s.composition}${"version" in s ? ` v${s.version}` : ""}` : ""}`} code />
              ))}
              <Fact term="Records read" value="versions, drafts, promotions, conversions" />
              <Fact term="Fallback file" value={`${p.fallback.filename}, ${sizeOf(p.fallback.bytes)}`} />
            </dl>
          </details>
          <div className="sh-dialog__actions">
            <button className="sh-btn" onClick={onClose} data-testid="save-cancel">
              {SAVE.cancel}
            </button>
            <button className="sh-btn" onClick={() => void hand(p.fallback.text, p.fallback.filename, p.inputs)} disabled={busy} data-testid="save-fallback-confirm">
              {SAVE.fallbackAction}
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}

function Fact({ term, value, code }: { term: string; value: string; code?: boolean }) {
  return (
    <div>
      <dt>{term}</dt>
      <dd>{code ? <code>{value}</code> : value}</dd>
    </div>
  );
}

/** Composer's own tokens. Nothing is carried by colour alone: every box has a heading in words. */
export const SAVE_CSS = `
.sc__status, .sc__changed { margin: 0 0 12px; color: var(--fg-body); }
.sc__changed { padding: 8px 12px; border: 1px solid var(--line); border-left: 3px solid var(--warn, var(--fg-dim)); border-radius: 6px; }
.sc__box { margin: 0 0 14px; }
.sc__box--note { padding: 10px 12px; border: 1px solid var(--line); border-left: 3px solid var(--warn, var(--fg-dim)); border-radius: 6px; background: var(--bg-2); }
.sc__box--alert { padding: 10px 12px; border: 1px solid var(--err-line, var(--line)); border-left: 3px solid var(--err); border-radius: 6px; background: var(--err-soft, transparent); }
.sc__h { margin: 0 0 4px; font-size: 14px; font-weight: 600; color: var(--fg); }
.sc__text { margin: 0 0 6px; overflow-wrap: anywhere; }
.sc__list { margin: 0; padding-left: 1.2em; display: grid; gap: 2px; overflow-wrap: anywhere; }
.sc__details { margin: 4px 0 0; }
.sc__details summary { min-height: 24px; padding: 4px 0; box-sizing: border-box; cursor: pointer; color: var(--fg); font-weight: 500; }
.sc__details summary:focus-visible { outline: 2px solid var(--green-bright); outline-offset: 2px; }
.sc__facts { margin: 6px 0 0; display: grid; gap: 4px; font-size: 13px; }
.sc__facts div { display: grid; grid-template-columns: 9em minmax(0, 1fr); gap: 8px; }
.sc__facts dt { color: var(--fg-dim); }
.sc__facts dd { margin: 0; overflow-wrap: anywhere; }
.sc__facts code { font-size: 12px; word-break: break-all; }
@media (max-width: 480px) { .sc__facts div { grid-template-columns: minmax(0, 1fr); gap: 0; } }
@media (forced-colors: active) { .sc__box--note, .sc__box--alert, .sc__changed { border-color: CanvasText; } }
`;
