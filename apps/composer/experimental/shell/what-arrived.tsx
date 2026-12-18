"use client";

/**
 * A6.3b: What arrived (A6.3-ARCHITECTURE.md 11.3 and 11.4; A6.3-D10, D11).
 *
 * One dialog, the shell's wide variant, built only from the project's restore record (words.ts `arrivedOf`). Its
 * sections appear in the architecture's order and only under their conditions. What did not arrive and what is kept but
 * cannot be opened are said in the open; the technical details are a closed disclosure, open when anything did not
 * arrive. It states historical facts about the restore; whether anything is approved now is this device's authority's to
 * say, elsewhere. Focus starts on the title; it returns to what opened it, or to the chip when that is gone.
 */
import type { ReactNode } from "react";
import type { RestoreRecord } from "../workspace/storage";
import { restoreDate } from "../portability/report";
import { ARRIVED, arrivedOf } from "../portability/words";
import { Modal } from "./shell-ui";

export function WhatArrivedDialog({ record, label, onClose, returnTo }: { record: RestoreRecord; label: string | null; onClose: () => void; returnTo?: () => HTMLElement | null }) {
  const a = arrivedOf(record, label, restoreDate(record.at));
  return (
    <Modal title={a.title} description={a.lead} onClose={onClose} testId="what-arrived" wide focusTitle returnTo={returnTo}>
      <style>{ARRIVED_CSS}</style>
      <div data-testid="what-arrived-body" data-partial={a.partial ? "true" : "false"}>
        <Section heading={ARRIVED.arrived} id="wa-arrived" testId="wa-arrived">
          <ul className="wa__list">
            {a.arrived.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </Section>
        {a.beforeAgents && (
          <Section heading={ARRIVED.beforeAgents} id="wa-agents" testId="wa-before-agents">
            {a.beforeAgents.map((s) => (
              <p key={s} className="wa__text">
                {s}
              </p>
            ))}
          </Section>
        )}
        {a.kept && (
          <Section heading={ARRIVED.kept} id="wa-kept" testId="wa-kept">
            {a.kept.map((s) => (
              <p key={s} className="wa__text">
                {s}
              </p>
            ))}
          </Section>
        )}
        {a.didNotArrive && (
          <Section heading={ARRIVED.didNotArrive} id="wa-refused" testId="wa-did-not-arrive" tone="alert">
            {a.didNotArrive.map((s, i) => (
              <p key={i} className="wa__text">
                {s}
              </p>
            ))}
          </Section>
        )}
        {a.designSystem && (
          <Section heading={ARRIVED.designSystem} id="wa-system" testId="wa-design-system">
            <p className="wa__text">{a.designSystem}</p>
          </Section>
        )}
        <details className="wa__details" open={a.partial} data-testid="wa-details">
          <summary>{ARRIVED.details}</summary>
          <ul className="wa__facts">
            {a.details.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ul>
        </details>
      </div>
      <div className="sh-dialog__actions">
        <button className="sh-btn sh-btn--primary" onClick={onClose} data-testid="what-arrived-close">
          {ARRIVED.close}
        </button>
      </div>
    </Modal>
  );
}

function Section({ heading, id, testId, tone, children }: { heading: string; id: string; testId: string; tone?: "alert"; children: ReactNode }) {
  return (
    <section className={`wa__box${tone ? " wa__box--alert" : ""}`} aria-labelledby={id} data-testid={testId}>
      <h3 className="wa__h" id={id}>
        {heading}
      </h3>
      {children}
    </section>
  );
}

/** Nothing is carried by colour alone: every box has a heading in words. */
export const ARRIVED_CSS = `
.wa__box { margin: 0 0 14px; }
.wa__box--alert { padding: 10px 12px; border: 1px solid var(--err-line, var(--line)); border-left: 3px solid var(--err); border-radius: 6px; }
.wa__h { margin: 0 0 4px; font-size: 14px; font-weight: 600; color: var(--fg); }
.wa__text { margin: 0 0 6px; overflow-wrap: anywhere; }
.wa__list { margin: 0; padding-left: 1.2em; display: grid; gap: 2px; }
.wa__details { margin: 4px 0 0; }
.wa__details summary { min-height: 24px; padding: 4px 0; box-sizing: border-box; cursor: pointer; color: var(--fg); font-weight: 500; }
.wa__details summary:focus-visible { outline: 2px solid var(--green-bright); outline-offset: 2px; }
.wa__facts { margin: 6px 0 0; padding-left: 1.2em; display: grid; gap: 4px; font-size: 13px; overflow-wrap: anywhere; word-break: break-word; }
@media (forced-colors: active) { .wa__box--alert { border-color: CanvasText; } }
`;
