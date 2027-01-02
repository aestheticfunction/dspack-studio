"use client";

/**
 * V1: one application bar (docs/repositioning/d1-publication/v1-v3/PLAN.md, section 4; NAVIGATION.md, alternative A).
 * Experimental build only: the shell loads it behind the literal flag check, so a default build keeps its header.
 *
 * One grid, in sentence case, with four kinds of item drawn differently:
 * - the project's identity: the Projects crumb, then the project's chip (its name; where its work is kept and what it
 *   draws with);
 * - the project's three places (V4, places.ts): Build, Compositions and Design system. Build's views (Create, Surfaces,
 *   Preview, Flows) and Design system's (Catalog, Governance, Checks, Repository) are reached from the place's own
 *   toolbar in the page (place-bar.tsx), not from a second row here;
 * - V6a: the project's Export is in the chip's popover (project-chip.tsx), with the project's details;
 * - the application's settings, set apart.
 *
 * The Sample's chip and its three destinations are the sample workspace's own (library.tsx). The bar holds their
 * places, `#cl-header-id` and `#cl-header-slot`, and draws them in the same style.
 *
 * Layout follows measurement, never a fixed width (V1.1): one row when everything fits at its natural width; otherwise
 * the identity and the utilities on the first row and the destinations on a second, which scrolls sideways inside the
 * bar only. Where even the first row does not fit, the words that have an icon or a name of their own give way (the
 * mark's word, Export's and Settings' words, the chip's design system), and then the mark, which repeats Projects, with
 * the decorative slash and the wider gaps. The chip keeps room for where the work is kept; only its name truncates. The
 * bar is sticky only while it takes at most a fifth of the window's height (V1.11).
 */
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { useComposer } from "../../app/state";
import { AfMark } from "../../app/ui";
import { barModel, type BarDestination, type BarInput } from "./bar-model";
import { leaveSentence } from "./journeys/model";
import { atRisk, useDiscardVersion } from "./journeys/unkept";
import { CHIP_CSS, ProjectChip } from "./project-chip";
import { ExternalChanges } from "./external-changes";
import { focusLater } from "./focus-later";

export interface AppBarProps {
  /** What the shell knows; the bar's model is derived from it (bar-model.ts). */
  input: BarInput;
  /** Projects, from the mark or the crumb. */
  onProjects: () => void;
  onNavigate: (id: string) => void;
  onSettings: () => void;
  onExport: () => void;
}

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * Whether the shell has restored the view a reload left, or found none to restore. Until then the bar may still change
 * context on its own, so it says so (`data-settled`), and a test or a person's script waits for it. Set once per page.
 * It is ordinary state, not an external store's forced update, so it renders with the restored view, never before it.
 */
let settledNow = false;
const settledListeners = new Set<() => void>();
export function markSettled() {
  if (settledNow) return;
  settledNow = true;
  settledListeners.forEach((l) => l());
}
const subscribeSettled = (l: () => void) => {
  settledListeners.add(l);
  return () => void settledListeners.delete(l);
};

/**
 * The workspace's places in the bar come and go with its context, and the bar may load after the workspace does; each
 * change is said once, after the commit, so the workspace finds them (library.tsx).
 */
let slotsQueued = false;
const slotChanged = () => {
  if (slotsQueued) return;
  slotsQueued = true;
  queueMicrotask(() => {
    slotsQueued = false;
    document.dispatchEvent(new Event("ab:slots"));
  });
};

export function AppBar({ input, onProjects: leave, onNavigate, onSettings, onExport }: AppBarProps) {
  const model = barModel(input);
  const onProjects = useLeaveGuard(model.context === "project", leave);
  const view = input.view;
  const [settled, setSettled] = useState(settledNow);
  useEffect(() => {
    if (settledNow) setSettled(true);
    return subscribeSettled(() => setSettled(true));
  }, []);
  const ref = useRef<HTMLElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  useBarFit(ref, strip, view);
  // F-1: whose changes in another tab are said: the Sample's while it is shown, else the open project's. An example is not kept.
  const { activeProject, isExample } = useComposer();
  const open = model.context === "sample" ? null : activeProject && !isExample ? { id: activeProject.id, name: activeProject.name } : undefined;
  // A destination opens at its own top (V1.11). The bar is sticky, so it can be pressed far down a long page, and the
  // window would otherwise keep that offset and open the next destination part-way down. The reload's restore is not
  // a press, so nothing moves until the bar has settled.
  const place = `${model.context}:${view}`;
  const lastPlace = useRef(place);
  useIsoLayoutEffect(() => {
    if (lastPlace.current === place) return;
    lastPlace.current = place;
    if (settledNow) window.scrollTo(0, 0);
  }, [place]);
  const current = (id: string) => (view === id ? ("page" as const) : undefined);
  const link = (d: BarDestination) => (
    <button key={d.id} className="ab__link" aria-current={d.current ? "page" : undefined} onClick={() => {
          // A5: which place was pressed, even the one already shown, so a view inside it (a project's Agents) can return to its start.
          document.dispatchEvent(new CustomEvent("ab:place", { detail: d.to }));
          onNavigate(d.to);
        }} data-testid={`nav-${d.id}`}>
      {d.label}
    </button>
  );
  return (
    <>
    <header className="af-top ab" ref={ref} data-testid="app-bar" data-context={model.context} data-settled={settled ? "true" : "false"} data-rows="1">
      <style>{BAR_CSS + CHIP_CSS}</style>
      <div className="ab__id">
        <button className="ab__mark" onClick={onProjects.go} data-testid="brand-home" aria-label="Aesthetic Function Composer — projects home" title="Projects">
          <AfMark decorative />
          <span className="ab__word ab__brandword">Composer</span>
        </button>
        <button className="ab__crumb" aria-current={current("projects")} onClick={onProjects.go} data-testid="nav-projects" ref={onProjects.crumb}>
          Projects
        </button>
        {model.context !== "projects" && (
          <span className="ab__sep" aria-hidden="true">
            /
          </span>
        )}
        {model.context === "project" && (
          <ProjectChip
            name={model.name}
            title={model.title}
            kept={model.kept}
            system={model.system}
            agent={input.agent}
            exportable={model.exportable}
            onExport={onExport}
            onConnect={() => onNavigate("connect")}
            onProjects={onProjects.go}
          />
        )}
        {/* The Sample's chip is its workspace's: the scope label, and in the local demonstration who is signed in. */}
        {model.context === "sample" && <span className="ab-chip" id="cl-header-id" data-bar-item="" ref={slotChanged} />}
      </div>
      {model.context !== "projects" && (
        <nav className="ab__dest" aria-label="Primary">
          {model.context === "project" && model.places.map(link)}
          {/* The workspace's place: the Sample's destinations, and the live region that says a version switch. */}
          <div key="slot" id="cl-header-slot" className="ab__slot" ref={slotChanged} />
        </nav>
      )}
      <div className="ab__util">
        <button className="ab__btn ab__btn--settings" aria-current={current("settings")} onClick={onSettings} aria-label="Settings" data-testid="nav-settings">
          <Glyph>
            <circle cx="8" cy="8" r="2.2" />
            <path d="M8 1.8v1.6M8 12.6v1.6M1.8 8h1.6M12.6 8h1.6M3.6 3.6l1.15 1.15M11.25 11.25l1.15 1.15M3.6 12.4l1.15-1.15M11.25 4.75l1.15-1.15" />
          </Glyph>
          <span className="ab__word">Settings</span>
        </button>
      </div>
      {onProjects.question}
    </header>
    <ExternalChanges project={open} strip={strip} />
    </>
  );
}

/**
 * V5.0 D5: Build's results are kept in memory until someone keeps them. Leaving the project with some not kept asks
 * once, in place, with staying as the safe choice; reloading or closing the tab asks for the browser's own warning, and
 * only while something is not kept.
 */
function useLeaveGuard(inProject: boolean, leave: () => void) {
  const { buildTurns, contract } = useComposer();
  useDiscardVersion();
  const risky = inProject ? atRisk(buildTurns, contract).length : 0;
  const [asking, setAsking] = useState<number | null>(null);
  const crumb = useRef<HTMLButtonElement | null>(null);
  const stay = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    if (risky === 0) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [risky]);
  useEffect(() => {
    if (risky === 0) setAsking(null);
  }, [risky]);
  useEffect(() => {
    if (asking !== null) stay.current?.focus();
  }, [asking]);
  const close = () => {
    setAsking(null);
    focusLater(() => crumb.current, { frames: 1 });
  };
  // The question sits just below the bar, where it was asked; the bar may scroll away, so its place is measured.
  const go = () => (risky > 0 ? setAsking(Math.max(0, crumb.current?.closest("header")?.getBoundingClientRect().bottom ?? 58) + 6) : leave());
  const question = asking !== null ? (
    <div
      className="ab-leave"
      style={{ ["--ab-leave-top" as string]: `${asking}px` }}
      role="alertdialog"
      aria-labelledby="ab-leave-text"
      data-testid="leave-unkept"
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.preventDefault();
          close();
        }
      }}
    >
      <p id="ab-leave-text">{leaveSentence(risky)}</p>
      <div className="ab-leave__actions">
        <button ref={stay} type="button" className="ab-leave__btn ab-leave__btn--primary" onClick={close} data-testid="leave-stay">
          Stay
        </button>
        <button
          type="button"
          className="ab-leave__btn"
          onClick={() => {
            setAsking(null);
            leave();
          }}
          data-testid="leave-anyway"
        >
          {risky === 1 ? "Leave without it" : "Leave without them"}
        </button>
      </div>
    </div>
  ) : null;
  return { go, crumb, question };
}

/** A 16 × 16 glyph in the workspace's stroke, decorative: the button carries the name. */
function Glyph({ children }: { children: ReactNode }) {
  return (
    <svg className="ab__ico" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      {children}
    </svg>
  );
}

/**
 * Fit the bar to its content (V1.1), keep it sticky only while it is short enough (V1.11), and keep the destination row
 * honest (V1.4): the current destination in view, a focused one wholly in view and clear of the edge's fade, and each
 * edge marked only when more lies beyond it.
 */
function useBarFit(ref: RefObject<HTMLElement | null>, strip: RefObject<HTMLDivElement | null>, view: string) {
  useIsoLayoutEffect(() => {
    const bar = ref.current;
    if (!bar) return;
    const root = document.documentElement;
    const nav = () => bar.querySelector<HTMLElement>(".ab__dest");
    /** An element's width at its content's natural size, whatever the grid gives it now. */
    const natural = (el: HTMLElement | null) => {
      if (!el) return 0;
      const saved = el.style.cssText;
      el.style.cssText += ";width:max-content;flex:none;overflow:visible;max-width:none";
      const w = el.getBoundingClientRect().width;
      el.style.cssText = saved;
      return w;
    };
    /**
     * The identity row's width without the chip, as it is drawn: the chip is measured inside the row at the row's
     * natural size, where its own maximum width still holds (a long name is drawn at 240 px, not at its full length).
     */
    const besideChip = (id: HTMLElement | null, chip: HTMLElement | null) => {
      if (!id) return 0;
      const saved = id.style.cssText;
      id.style.cssText += ";width:max-content;flex:none;overflow:visible;max-width:none";
      const w = id.getBoundingClientRect().width - (chip ? chip.getBoundingClientRect().width : 0);
      id.style.cssText = saved;
      return w;
    };
    /** How far the destination row is scrolled, said on its edges. */
    const edges = () => {
      const n = nav();
      if (!n) return;
      const more = n.scrollWidth - n.clientWidth;
      const mark = (name: string, on: boolean) => (on ? n.setAttribute(name, "true") : n.removeAttribute(name));
      mark("data-more-start", more > 1 && n.scrollLeft > 1);
      mark("data-more-end", more > 1 && n.scrollLeft < more - 1);
    };
    /** Bring a destination wholly into view, clear of a fading edge when there is more beyond it. */
    const reveal = (el: HTMLElement | null) => {
      const n = nav();
      if (!n || !el || !n.contains(el)) return;
      const clear = 32;
      const box = n.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      if (r.left < box.left + clear) n.scrollLeft -= box.left + clear - r.left;
      else if (r.right > box.right - clear) n.scrollLeft += r.right - (box.right - clear);
      edges();
    };
    let fitting = false;
    const fit = () => {
      if (fitting) return;
      fitting = true;
      const id = bar.querySelector<HTMLElement>(".ab__id");
      const util = bar.querySelector<HTMLElement>(".ab__util");
      const dest = nav();
      bar.removeAttribute("data-compact");
      bar.dataset.rows = "1";
      const style = getComputedStyle(bar);
      const width = bar.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
      const gap = parseFloat(style.columnGap) || 0;
      const idW = natural(id);
      const utilW = natural(util);
      const destW = natural(dest);
      if (idW + destW + utilW + (dest ? 2 : 1) * gap > width + 0.5) {
        if (dest) bar.dataset.rows = "2";
        // The first row: the words give way first, then the mark, which repeats Projects. The chip keeps room for
        // where the work is kept (V1.8); its name truncates.
        if (idW + utilW + gap > width + 0.5) {
          bar.dataset.compact = "words";
          const kept = bar.querySelector<HTMLElement>(".ab-chip__kept");
          const chip = bar.querySelector<HTMLElement>(".ab-chip");
          const chipFloor = kept && chip ? natural(kept) + chipChrome(chip) : 0;
          if (besideChip(id, chip) + chipFloor + natural(util) + gap > width + 0.5) bar.dataset.compact = "tight";
        }
      }
      bar.dataset.fitWidth = String(bar.clientWidth);
      const height = bar.getBoundingClientRect().height;
      const sticky = height <= window.innerHeight / 5;
      bar.dataset.sticky = sticky ? "on" : "off";
      // F-1: what is said of other tabs stays in view under the bar while the two together leave most of the window.
      const said = strip.current;
      const more = said?.dataset.on ? said.getBoundingClientRect().height : 0;
      const stays = more > 0 && (sticky ? height : 0) + more <= window.innerHeight / 3;
      if (said) said.dataset.sticky = stays ? "on" : "off";
      const top = (sticky ? height : 0) + (stays ? more : 0);
      // Focus is kept clear of a sticky bar (WCAG 2.2 SC 2.4.11), and sticky content below it starts under it.
      root.style.scrollPaddingTop = top > 0 ? `${Math.round(top) + 8}px` : "";
      root.style.setProperty("--ab-bar", sticky ? `${Math.round(height)}px` : "0px");
      root.style.setProperty("--ab-offset", `${Math.round(top)}px`);
      reveal(dest?.querySelector<HTMLElement>('[aria-current="page"]') ?? null);
      edges();
      fitting = false;
    };
    fit();
    let lastWidth = bar.clientWidth;
    let lastHeight = window.innerHeight;
    const resize = new ResizeObserver(() => {
      if (bar.clientWidth === lastWidth && window.innerHeight === lastHeight) return;
      lastWidth = bar.clientWidth;
      lastHeight = window.innerHeight;
      fit();
    });
    resize.observe(bar);
    // F-1: what is said of other tabs comes, goes and folds.
    let lastSaid = 0;
    const saidResize = new ResizeObserver(() => {
      const now = strip.current?.getBoundingClientRect().height ?? 0;
      if (now === lastSaid) return;
      lastSaid = now;
      fit();
    });
    if (strip.current) saidResize.observe(strip.current);
    const onWindow = () => {
      if (window.innerHeight === lastHeight && bar.clientWidth === lastWidth) return;
      lastWidth = bar.clientWidth;
      lastHeight = window.innerHeight;
      fit();
    };
    window.addEventListener("resize", onWindow);
    // What the bar holds can change without a resize: the workspace fills its places, a project is renamed.
    const content = new MutationObserver((records) => {
      if (records.every((r) => r.type === "attributes" && r.target === bar)) return;
      fit();
    });
    content.observe(bar, { childList: true, subtree: true, characterData: true });
    // Keyboard focus only: a press focuses its button too, and scrolling the row between press and release would move
    // the button from under the pointer and lose the click. A pressed destination is revealed once it is current.
    const onFocus = (e: FocusEvent) => {
      const el = e.target as HTMLElement;
      let keyboard = true;
      try {
        keyboard = el.matches(":focus-visible");
      } catch {
        /* a browser without :focus-visible reveals every focus */
      }
      if (keyboard) reveal(el);
    };
    bar.addEventListener("focusin", onFocus);
    const onScroll = () => edges();
    let scroller = nav();
    scroller?.addEventListener("scroll", onScroll, { passive: true });
    const renav = new MutationObserver(() => {
      const next = nav();
      if (next === scroller) return;
      scroller?.removeEventListener("scroll", onScroll);
      scroller = next;
      scroller?.addEventListener("scroll", onScroll, { passive: true });
    });
    renav.observe(bar, { childList: true });
    // The faces load after the first paint, with different widths.
    void document.fonts?.ready.then(() => fit());
    return () => {
      resize.disconnect();
      saidResize.disconnect();
      content.disconnect();
      renav.disconnect();
      window.removeEventListener("resize", onWindow);
      bar.removeEventListener("focusin", onFocus);
      scroller?.removeEventListener("scroll", onScroll);
      root.style.scrollPaddingTop = "";
      root.style.removeProperty("--ab-bar");
      root.style.removeProperty("--ab-offset");
    };
  }, []);
  // A new destination is opened: it is the current one, in view.
  useIsoLayoutEffect(() => {
    const bar = ref.current;
    const n = bar?.querySelector<HTMLElement>(".ab__dest");
    const on = n?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!n || !on) return;
    const box = n.getBoundingClientRect();
    const r = on.getBoundingClientRect();
    const clear = 32;
    if (r.left < box.left + clear) n.scrollLeft -= box.left + clear - r.left;
    else if (r.right > box.right - clear) n.scrollLeft += r.right - (box.right - clear);
    n.dispatchEvent(new Event("scroll"));
  }, [view]);
}

/** The chip's own padding and border around its text, and (V6a) its caret and the gap before it. */
function chipChrome(chip: HTMLElement) {
  const s = getComputedStyle(chip);
  const caret = chip.querySelector(".ab-chip__caret");
  const beside = caret ? caret.getBoundingClientRect().width + (parseFloat(s.columnGap) || 0) : 0;
  return parseFloat(s.paddingLeft) + parseFloat(s.paddingRight) + parseFloat(s.borderLeftWidth) + parseFloat(s.borderRightWidth) + beside;
}

/**
 * The bar's rules. Composer's own tokens only (globals.css): the bar is chrome, drawn in the workspace's appearance.
 * `.af-top` keeps the shell's layer and its opaque background (af-ui.css); everything else is the bar's.
 */
const BAR_CSS = `
.ab-leave { position: fixed; z-index: 60; top: var(--ab-leave-top, 64px); left: max(16px, env(safe-area-inset-left, 0px)); width: min(380px, calc(100vw - 32px)); box-sizing: border-box; padding: 14px 16px; background: var(--bg-1); border: 1px solid var(--line); border-radius: 8px; box-shadow: var(--shadow-menu, 0 16px 48px rgba(0,0,0,.45)); color: var(--fg-body); }
.ab-leave p { margin: 0; line-height: 1.5; color: var(--fg); }
.ab-leave__actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
.ab-leave__btn { min-height: 40px; padding: 0 14px; border: 1px solid var(--line); border-radius: 6px; background: transparent; color: var(--fg-body); cursor: pointer; }
.ab-leave__btn:hover { border-color: var(--fg-faint); color: var(--fg); }
.ab-leave__btn--primary { background: var(--green); border-color: var(--green); color: var(--on-accent, #10120c); font-weight: 600; }
.af-top.ab { position: static; display: grid; grid-template-columns: auto minmax(0, 1fr) auto; grid-template-areas: "id dest util"; align-items: center; column-gap: 16px; padding: 6px max(16px, env(safe-area-inset-right, 0px)) 6px max(16px, env(safe-area-inset-left, 0px)); font-family: var(--sans); font-size: 14px; line-height: 1.3; color: var(--fg-body); }
.af-top.ab[data-sticky="on"] { position: sticky; top: 0; }
.ab[data-rows="2"] { grid-template-columns: minmax(0, 1fr) auto; grid-template-areas: "id util" "dest dest"; padding-block: 4px 3px; }
.ab :focus-visible { outline: 2px solid var(--green-bright); outline-offset: -2px; }
.ab button { font: inherit; }
.ab__id { grid-area: id; display: flex; align-items: center; gap: 6px; min-width: 0; }
.ab__mark { display: inline-flex; align-items: center; gap: 10px; flex: none; min-height: 44px; min-width: 44px; padding: 0 8px 0 0; background: none; border: 0; border-radius: 6px; color: var(--fg); cursor: pointer; }
.ab__mark:hover .af-brand__mark { color: var(--green-bright); }
.ab__brandword { font-family: var(--hl); font-size: 15px; font-weight: 600; letter-spacing: 0.02em; text-transform: uppercase; white-space: nowrap; }
.ab__crumb { flex: none; min-height: 44px; padding: 0 8px; background: none; border: 0; border-radius: 4px; color: var(--fg-dim); white-space: nowrap; cursor: pointer; position: relative; }
.ab__crumb:hover, .ab__link:hover:not([disabled]), .ab__btn:hover { color: var(--fg); }
.ab__sep { flex: none; color: var(--fg-dim); }
.ab-chip { display: inline-flex; flex: 0 1 auto; min-width: 0; max-width: 240px; min-height: 44px; padding: 3px 12px; border: 1px solid var(--line); border-radius: 6px; background: var(--bg-1); }
.ab-chip__in { display: flex; flex-direction: column; justify-content: center; min-width: 0; line-height: 1.25; }
.ab-chip__name, .ab-chip__meta { display: block; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ab-chip__name { font-size: 13px; font-weight: 600; color: var(--fg); }
.ab-chip__meta { font-size: 12px; color: var(--fg-dim); }
.ab-chip__kept { color: var(--fg-body); }
.ab-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
.ab__dest { grid-area: dest; display: flex; align-items: center; gap: 2px; min-width: 0; overflow-x: auto; overflow-y: hidden; scrollbar-width: none; overscroll-behavior-x: contain; }
.ab__dest::-webkit-scrollbar { display: none; }
.ab__dest[data-more-start] { mask-image: linear-gradient(to right, transparent, #000 32px); }
.ab__dest[data-more-end] { mask-image: linear-gradient(to left, transparent, #000 32px); }
.ab__dest[data-more-start][data-more-end] { mask-image: linear-gradient(to right, transparent, #000 32px, #000 calc(100% - 32px), transparent); }
.ab__slot { display: contents; }
.ab__link { position: relative; display: inline-flex; align-items: center; flex: none; min-height: 44px; padding: 0 10px; background: none; border: 0; border-radius: 4px; color: var(--fg-dim); white-space: nowrap; cursor: pointer; }
.ab__link[aria-current="page"], .ab__crumb[aria-current="page"], .ab__btn[aria-current="page"] { color: var(--fg); }
.ab__link[aria-current="page"]::after, .ab__crumb[aria-current="page"]::after, .ab__btn[aria-current="page"]::after { content: ""; position: absolute; left: 10px; right: 10px; bottom: 6px; height: 2px; border-radius: 1px; background: var(--green-bright); }
.ab__link[disabled] { opacity: 0.45; cursor: not-allowed; }
.ab__util { grid-area: util; display: flex; align-items: center; gap: 4px; }
.ab__btn { position: relative; display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-height: 44px; min-width: 44px; padding: 0 10px; background: none; border: 0; border-radius: 6px; color: var(--fg-dim); white-space: nowrap; cursor: pointer; }
.ab__vr { width: 1px; height: 24px; margin: 0 4px; background: var(--line); flex: none; }
.ab__ico { display: none; width: 18px; height: 18px; flex: none; fill: none; stroke: currentColor; stroke-width: 1.4; stroke-linecap: round; stroke-linejoin: round; }
.ab[data-compact] .ab__word, .ab[data-compact] .ab-chip__system { display: none; }
.ab[data-compact] .ab__ico { display: block; }
.ab[data-compact] .ab__btn { padding: 0; }
.ab[data-compact] .ab__vr { margin: 0; }
.ab[data-compact] .ab__mark { padding: 0; justify-content: center; }
.ab[data-compact] .ab-chip { padding-inline: 10px; }
.ab[data-compact="tight"] { column-gap: 8px; }
.ab[data-compact="tight"] .ab__mark, .ab[data-compact="tight"] .ab__sep { display: none; }
.ab[data-compact="tight"] .ab__crumb { padding: 0 6px 0 0; }
.ab[data-compact="tight"] .ab__util { gap: 0; }
@media (prefers-reduced-motion: reduce) { .ab * { transition: none !important; } }
@media (forced-colors: active) { .ab__link[aria-current="page"]::after, .ab__crumb[aria-current="page"]::after, .ab__btn[aria-current="page"]::after { background: CanvasText; } .ab-chip { border-color: CanvasText; } }
`;
