"use client";

/**
 * V1 (docs/repositioning/d1-publication/v1-v3/PLAN.md, V1.10): the Sample leaves the application bar, and its entry
 * becomes a section of its own on the Projects page, in the same change. It sits after the designer's own projects and
 * before the read-only examples, and is neither: the Astryx sample is synthetic, kept on this device, and has its own
 * Playground and Agents.
 *
 * Its place (`#projects-sample-slot`) is made here, just before the examples, not in the Projects page's markup: that
 * markup is the default build's too, and V1 leaves the default artifact byte for byte as it was. The place is checked
 * after every render, so a Projects page drawn again (a reload's restore, a return from a project) gets it back.
 */
import { useEffect, useLayoutEffect, useState } from "react";
import { createPortal } from "react-dom";

export function SampleEntry({ onOpen, onPlayground }: { onOpen: () => void; onPlayground: () => void }) {
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  useLayoutEffect(() => {
    const examples = document.querySelector('[data-testid="examples-section"]');
    if (!examples?.parentElement) return;
    if (slot?.isConnected && slot.nextElementSibling === examples) return;
    const host = slot ?? document.createElement("div");
    host.id = "projects-sample-slot";
    examples.parentElement.insertBefore(host, examples);
    if (host !== slot) setSlot(host);
  });
  useEffect(() => () => slot?.remove(), [slot]);
  if (!slot) return null;
  return createPortal(
    <section aria-labelledby="sample-h" style={{ marginTop: "clamp(32px,5vw,56px)" }} data-testid="projects-library-entry">
      <h2 id="sample-h" className="af-h2" style={{ marginBottom: 6 }}>
        Sample
      </h2>
      <p className="af-lead" style={{ marginTop: 0, fontSize: 14 }}>
        A synthetic workspace to try things in. It is not one of your projects, and not an example.
      </p>
      <div className="af-grid" style={{ marginTop: 14 }}>
        <div className="af-card" style={{ cursor: "default" }}>
          <span className="af-card__k">Sample · experimental · this device only</span>
          <span className="af-card__title">Astryx sample</span>
          <span className="af-card__desc">
            Screen designs to try with different data, a Playground to walk a journey with a simulated agent, and what
            agents could use.
          </span>
          <div className="af-btn-row" style={{ marginTop: 4 }}>
            <button className="st-btn" onClick={onOpen} data-testid="nav-library">
              Open the Sample
            </button>
            <button className="st-btn st-btn--dashed" onClick={onPlayground} data-testid="projects-playground-entry">
              Try a journey in the Playground
            </button>
          </div>
        </div>
      </div>
    </section>,
    slot,
  );
}
