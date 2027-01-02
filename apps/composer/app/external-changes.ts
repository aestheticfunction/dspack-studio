/**
 * F-1 (docs/repositioning/d1-publication/functional/EXTERNAL-CHANGES.md): **for as long as a page is open, it knows when another tab or
 * window changed the project it has open, and whether this page's own saved work is still there.** SW-1 (page-writes.ts) refuses
 * a write from a page that is out of date, and looked at what it had written for one second. This looks for as long as the page
 * lives, without being edited again.
 *
 * - **It detects. It prevents nothing, and writes nothing.** A tab that was busy, and a tab still showing an interface from before
 *   SW-1, can still replace what this page saved. What this adds is that the page says so.
 * - **What is compared is what is stored with what this page last read or wrote**, as SW-1 compares it, so this page's own writes are
 *   never taken for another's. The browser's `storage` event only says when to look. It can come late (a busy tab) or not at all
 *   (a suspended tab, a page the browser kept for its Back button), so the page also looks whenever it is returned to. While a
 *   browser has stopped the page, nothing here runs, and nothing is said until it runs again.
 * - **Changed is one thing, and not kept is another.** Of every item this page changed (a journey, a screen, a composition) it
 *   keeps which fields it changed, and what they were before. Stored again as they were before, this page's change is gone:
 *   that is known, and said. Stored as this page left them: kept. Anything else was changed in both, and is not called either.
 * - **The tab that replaced another's change says so too**, when that tab's write reaches it after its own: the other tab may be
 *   closed, or suspended, and this is the one the person is looking at.
 * - **Not looked at:** when a project was last opened; other projects; what a page shows (selection, panels, the last view); block
 *   information and the other records beside compositions, which no writer stores from a page's copy.
 *
 * Only the experimental build has this module: page-writes.ts and the experimental interface name it, and nothing else does
 * (page-writes.ts says why it is here and not in the experimental directory). It imports nothing.
 */

/** projects.ts's key for the list of projects, which it does not export. */
const LIST = "composer.projects.v1";

export type Kind = "journeys" | "screens" | "design system" | "drafts" | "approved";
/** The Sample's compositions are the workspace's own unscoped records (context.ts); it is no project, and this is its id here. */
export const SAMPLE = "";

const KINDS: readonly Kind[] = ["journeys", "screens", "design system", "drafts", "approved"];
type Compositions = "drafts" | "approved";
/** Where a project's compositions are kept is the experimental workspace's to say (context.ts), and is not written here. */
let compositionKeys: ((project: string) => Record<Compositions, string>) | null = null;
function keyOf(project: string, kind: Kind): string | null {
  if (kind === "drafts" || kind === "approved") return compositionKeys?.(project)[kind] ?? null;
  if (project === SAMPLE) return null;
  return `composer.project.${kind === "journeys" ? "flows" : kind === "screens" ? "examples" : "vocab"}.${project}`;
}

/** The stored text, null when there is none, and undefined when storage refuses the read: then nothing is concluded. */
type Text = string | null | undefined;
function textOf(key: string): Text {
  try {
    return typeof window === "undefined" ? undefined : window.localStorage.getItem(key);
  } catch {
    return undefined;
  }
}

/* ------------------------------------------------------------------ items, field by field */

interface Item {
  name: string;
  fields: ReadonlyMap<string, string>;
}
type Items = ReadonlyMap<string, Item>;

/** JSON with its keys in order, so that the same content written by another version of Composer reads the same. */
function stable(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(stable).join(",")}]`;
  if (v && typeof v === "object")
    return `{${Object.entries(v as Record<string, unknown>)
      .filter(([, x]) => x !== undefined)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
      .map(([k, x]) => `${JSON.stringify(k)}:${stable(x)}`)
      .join(",")}}`;
  return JSON.stringify(v) ?? "null";
}

type Loose = Record<string, unknown> & { id?: unknown; version?: unknown; name?: unknown };
/** What a record holds, one by one. Null when it cannot be told: the text is not what any version of Composer stores. */
function itemsOf(kind: Kind, text: Text): Items | null {
  const out = new Map<string, Item>();
  if (text === null) return out;
  if (text === undefined || kind === "design system") return null;
  try {
    const parsed = JSON.parse(text) as unknown;
    const data = (parsed as { data?: { drafts?: unknown; approved?: unknown } } | null)?.data;
    const list = kind === "drafts" ? data?.drafts : kind === "approved" ? data?.approved : parsed;
    if (!Array.isArray(list)) return null;
    for (const entry of list as Loose[]) {
      if (!entry || typeof entry !== "object" || typeof entry.id !== "string") continue;
      const id = kind === "drafts" || kind === "approved" ? `${entry.id}@${String(entry.version)}` : entry.id;
      const name = typeof entry.name === "string" && entry.name.trim() ? entry.name.trim() : entry.id;
      out.set(id, { name, fields: new Map(Object.entries(entry).filter(([, v]) => v !== undefined).map(([k, v]) => [k, stable(v)])) });
    }
    return out;
  } catch {
    return null;
  }
}

/** What this page changed of one item: how it left it, and what each field it changed had been before. */
interface Own {
  now: Item | null;
  before: Map<string, Set<string | undefined>>;
  added: boolean;
}
/** Enough to recognize an older version of a field that is edited for a long time; past that, a change is only not called lost. */
const REMEMBERED = 200;
type Standing = "kept" | "not-kept" | "back" | "unsure";

/** Whether what this page did to an item is in what is stored now. */
function standing(own: Own, stored: Item | undefined): Standing {
  if (!own.now) return stored ? "back" : "kept";
  if (!stored) return "not-kept";
  let unsure = false;
  for (const [field, before] of own.before) {
    const is = stored.fields.get(field);
    if (is === own.now.fields.get(field)) continue;
    if (before.has(is)) return "not-kept";
    unsure = true;
  }
  return unsure ? "unsure" : "kept";
}

/* ------------------------------------------------------------------ what this page knows of a project */

interface Rec {
  kind: Kind;
  key: string;
  /** What this page last read or last wrote. Undefined: it could not be read, and nothing is compared with it. */
  held: Text;
  /** What `held` holds, once it was asked for: each save is compared with it. */
  items?: Items | null;
  own: Map<string, Own>;
  /** Another tab's text differed from `held`, which was this. It stays so until this page reads the record again, or the other takes it back. */
  flagged: { held: Text } | null;
  /** Texts this page has read, the latest last: a change built on one of them replaced nothing. */
  read: Text[];
  /** What the browser said another tab wrote, and has not been looked at yet: the latest. */
  arrived: { text: Text } | null;
  /** What this page seems to have written over: it is said only once nothing more of it came for a moment (`SURE_MS`). */
  seems: { text: Text; from: number } | null;
  /** This page has written it since it last read it. */
  written: boolean;
  /** This page shows what it holds of it, and does not read it again by itself. */
  shown: boolean;
}

/** One thing said by name. `id` is for this module; the words are external-words.ts's. */
export interface Named {
  kind: Kind;
  id: string;
  name: string;
}
interface Known {
  recs: Map<Kind, Rec>;
  /** The project's name as this page has it, and whether the list had the project when it was opened. */
  name: string | null;
  listed: boolean;
  /** Said until put away: the page has read the record again since, so nothing else shows that they happened. */
  notKept: Map<string, Named>;
  back: Map<string, Named>;
  overwrote: Map<string, Named>;
}

/** What to say of one project. Null: nothing. */
export interface ExternalChange {
  removed: boolean;
  /** Its name in the list now, when another tab renamed it. */
  renamed: string | null;
  /** What another tab changed since this page read it. */
  changed: readonly Kind[];
  /** What of that is still shown here as it was: a change to it here is refused until the page is reloaded. */
  stale: readonly Kind[];
  /** This page's own saved changes that are not in what is stored. */
  notKept: readonly Named[];
  /** What this page removed, and is stored again. */
  back: readonly Named[];
  /** Changed here and there: which of the two is stored was not told. */
  unsure: readonly Named[];
  /** Another tab's saved changes that this page's own save replaced. */
  overwrote: readonly Named[];
}

const projects = new Map<string, Known>();
const snapshots = new Map<string, ExternalChange | null>();
const listeners = new Set<() => void>();
const at = (n: Named) => `${n.kind} ${n.id}`;

function knownOf(project: string): Known {
  let k = projects.get(project);
  if (!k) projects.set(project, (k = { recs: new Map(), name: null, listed: false, notKept: new Map(), back: new Map(), overwrote: new Map() }));
  return k;
}
/** Null: there is no such record, or it is not known yet where it is. */
function recOf(known: Known, project: string, kind: Kind): Rec | null {
  let r = known.recs.get(kind) ?? null;
  const key = r ? r.key : keyOf(project, kind);
  if (!r && key !== null) known.recs.set(kind, (r = { kind, key, held: undefined, own: new Map(), flagged: null, read: [], arrived: null, seems: null, written: false, shown: false }));
  return r;
}

/** The project's entry in the list as stored now: null when it is not there, undefined when that cannot be told. */
function entryOf(project: string): { name: string } | null | undefined {
  const text = textOf(LIST);
  if (typeof text !== "string") return undefined;
  try {
    const all = JSON.parse(text) as unknown;
    if (!Array.isArray(all)) return undefined;
    const found = (all as Loose[]).find((p) => !!p && typeof p === "object" && p.id === project);
    return found ? { name: typeof found.name === "string" ? found.name : "" } : null;
  } catch {
    return undefined;
  }
}

/* ------------------------------------------------------------------ what this page does */

/** This page is about to read these records again: what is not kept of its own work is said by name from here on, until put away. */
function carry(project: string, known: Known, kinds: readonly Kind[]): void {
  compare(known);
  const state = stateOf(project, known);
  for (const n of state?.notKept ?? []) if (kinds.includes(n.kind)) known.notKept.set(at(n), n);
  for (const n of state?.back ?? []) if (kinds.includes(n.kind)) known.back.set(at(n), n);
}
function reads(r: Rec, text: Text): void {
  const items = r.own.size > 0 ? itemsOf(r.kind, text) : null;
  for (const [id, own] of r.own) if (items && standing(own, items.get(id)) !== "kept") r.own.delete(id);
  r.held = text;
  r.items = undefined;
  r.flagged = null;
  r.arrived = null;
  r.seems = null;
  r.written = false;
  r.read = [...r.read.filter((t) => t !== text), text].slice(-4);
}

/**
 * The project is being opened: what is stored now is what this page reads of it. Its compositions are read by their workspace, each
 * time that opens, so here they are only what to compare with; they count as shown while it is open (`compositionsShown`).
 */
export function opened(project: string): void {
  listen();
  const known = knownOf(project);
  carry(project, known, KINDS);
  for (const kind of KINDS) {
    const r = recOf(known, project, kind);
    if (!r) continue;
    reads(r, textOf(r.key));
    if (kind !== "drafts" && kind !== "approved") r.shown = true;
  }
  const entry = entryOf(project);
  known.listed = !!entry;
  known.name = entry?.name ?? null;
  look();
}

/** The workspace says where compositions are kept. Those of a project that is open already are compared with what is stored from now on. */
export function watchCompositions(keys: (project: string) => Record<Compositions, string>): void {
  compositionKeys = keys;
  for (const [project, known] of projects)
    for (const kind of ["drafts", "approved"] as const) {
      if (known.recs.has(kind)) continue;
      const r = recOf(known, project, kind)!;
      reads(r, textOf(r.key));
    }
}

/** The workspace has read the compositions of a project, or of the Sample: the two texts it read. */
export function compositionsRead(project: string, texts: { drafts: Text; versions: Text }): void {
  listen();
  const known = knownOf(project);
  carry(project, known, ["drafts", "approved"]);
  for (const [kind, text] of [["drafts", texts.drafts], ["approved", texts.versions]] as const) {
    const r = recOf(known, project, kind);
    if (r) reads(r, text);
  }
  look();
}
/** The workspace shows a project's compositions, from what it read, until the returned function is called. */
export function compositionsShown(project: string): () => void {
  const set = (shown: boolean) => {
    const known = knownOf(project);
    for (const kind of ["drafts", "approved"] as const) {
      const r = recOf(known, project, kind);
      if (r) r.shown = shown;
    }
    publish();
  };
  set(true);
  return () => set(false);
}

/** This page has just written the record, and nothing was awaited since: what it changed is its own from here on. */
export function wroteHere(project: string, kind: Kind, text: Text): void {
  const known = knownOf(project);
  const r = recOf(known, project, kind);
  if (!r || text === undefined || text === r.held) return;
  const [was, is] = [r.items === undefined ? itemsOf(kind, r.held) : r.items, itemsOf(kind, text)];
  if (was && is)
    for (const id of new Set([...was.keys(), ...is.keys()])) {
      const [b, n] = [was.get(id), is.get(id)];
      const fields = [...new Set([...(b?.fields.keys() ?? []), ...(n?.fields.keys() ?? [])])].filter((f) => b?.fields.get(f) !== n?.fields.get(f));
      if (fields.length === 0) continue;
      const own: Own = r.own.get(id) ?? { now: null, before: new Map(), added: !b };
      if (b && n)
        for (const f of fields) {
          const before = own.before.get(f) ?? new Set<string | undefined>();
          if (before.size < REMEMBERED) before.add(b.fields.get(f));
          own.before.set(f, before);
        }
      own.now = n ?? null;
      r.own.set(id, own);
      // Done again here: what was said of it before is answered.
      known.notKept.delete(`${kind} ${id}`);
      known.back.delete(`${kind} ${id}`);
    }
  r.held = text;
  r.items = is;
  r.written = true;
  publish();
}

/** This page has just renamed the project, or removed it: neither is another tab's doing. */
export function renamedHere(project: string, name: string): void {
  const known = projects.get(project);
  if (known) known.name = name;
  publish();
}
export function removedHere(project: string): void {
  projects.delete(project);
  publish();
}

/* ------------------------------------------------------------------ looking */

/** What another tab wrote, and this page's own later write replaced: what it held that is not in this page's. */
function replaced(r: Rec, theirs: Text): Named[] {
  const [t, m] = [itemsOf(r.kind, theirs), itemsOf(r.kind, r.held)];
  if (!t || !m) return [];
  const out: Named[] = [];
  for (const id of new Set([...t.keys(), ...m.keys()])) {
    const [a, b, own] = [t.get(id), m.get(id), r.own.get(id)];
    // This page removed it, or added it: that is the whole difference.
    if (!b && own && !own.now) continue;
    if (!a && own?.added) continue;
    // A field this page changed, and the other still had as it was before, is this page's change and not the other's.
    const lost = !a || !b || [...new Set([...a.fields.keys(), ...b.fields.keys()])].some((f) => a.fields.get(f) !== b.fields.get(f) && !own?.before.get(f)?.has(a.fields.get(f)));
    if (lost) out.push({ kind: r.kind, id, name: (a ?? b)!.name });
  }
  return out;
}

function compare(known: Known): void {
  for (const r of known.recs.values()) {
    const now = textOf(r.key);
    const arrived = r.arrived;
    r.arrived = null;
    if (now === undefined || r.held === undefined) continue;
    if (!arrived && r.seems && Date.now() >= r.seems.from) {
      for (const n of replaced(r, r.seems.text)) known.overwrote.set(at(n), n);
      r.seems = null;
    }
    if (now !== r.held) {
      r.flagged ??= { held: r.held };
      continue;
    }
    // As this page left it. If this page wrote since it was flagged (an approval keeps another tab's versions and shows none of
    // them), it still has not read what changed.
    if (r.flagged && r.flagged.held === r.held) r.flagged = null;
    // What is stored is this page's own, and it had not read what the other tab wrote: this page's write came after, over it. Or the
    // other tab took it back, and the browser has not said so yet: that is waited for.
    if (arrived) r.seems = r.written && !r.read.includes(arrived.text) ? { text: arrived.text, from: Date.now() + SURE_MS } : null;
    if (r.seems) soon(SURE_MS + 10);
  }
}
/** Compares everything this page knows with what is stored now, and says what came of it. Writes nothing. */
export function look(): void {
  for (const known of projects.values()) compare(known);
  publish();
}

function stateOf(project: string, known: Known): ExternalChange | null {
  const entry = project === SAMPLE ? undefined : entryOf(project);
  const removed = known.listed && entry === null;
  const [notKept, back, unsure] = [new Map(known.notKept), new Map(known.back), new Map<string, Named>()];
  const changed: Kind[] = [];
  const stale: Kind[] = [];
  // A draft that is also finalized is superseded by the version: loading leaves it out (runtime.ts).
  const [drafts, approved] = [known.recs.get("drafts"), known.recs.get("approved")];
  const finalized = approved && (drafts?.flagged || approved.flagged) ? itemsOf("approved", textOf(approved.key)) : null;
  for (const r of known.recs.values()) {
    if (!r.flagged) continue;
    changed.push(r.kind);
    if (r.shown) stale.push(r.kind);
    if (removed) continue;
    const items = itemsOf(r.kind, textOf(r.key));
    if (items)
      for (const [id, own] of r.own) {
        const n: Named = { kind: r.kind, id, name: (own.now ?? items.get(id))?.name ?? id };
        const s = standing(own, items.get(id));
        if (s === "not-kept") notKept.set(at(n), n);
        if (s === "back" && !(r.kind === "drafts" && finalized?.has(id))) back.set(at(n), n);
        if (s === "unsure") unsure.set(at(n), n);
      }
  }
  // A draft changed here that another tab finalized meanwhile: what is stored of it counts for nothing.
  if (!removed && approved?.flagged && drafts && finalized)
    for (const [id, own] of drafts.own) if (own.now && finalized.has(id)) notKept.set(`drafts ${id}`, { kind: "drafts", id, name: own.now.name });
  const renamed = entry && known.name !== null && entry.name !== known.name ? entry.name : null;
  if (!removed && !renamed && changed.length === 0 && notKept.size === 0 && back.size === 0 && known.overwrote.size === 0) return null;
  const list = (m: Map<string, Named>) => [...m.values()];
  return { removed, renamed, changed: KINDS.filter((k) => changed.includes(k)), stale: KINDS.filter((k) => stale.includes(k)), notKept: list(notKept), back: list(back), unsure: list(unsure), overwrote: list(known.overwrote) };
}

/** A new snapshot only when something differs, so that a look that finds nothing new draws nothing again. */
function publish(): void {
  let any = false;
  for (const project of new Set([...projects.keys(), ...snapshots.keys()])) {
    const known = projects.get(project);
    const next = known ? stateOf(project, known) : null;
    if (JSON.stringify(next) === JSON.stringify(snapshots.get(project) ?? null)) continue;
    snapshots.set(project, next);
    any = true;
  }
  if (any) for (const l of [...listeners]) l();
}

export const externalChange = (project: string | null): ExternalChange | null => (project === null ? null : (snapshots.get(project) ?? null));
export function onExternalChange(listener: () => void): () => void {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}
/** What is no longer so, and was only still said, is put away: nothing that is still so is (`stateOf` says it again). */
export function putAway(project: string): void {
  const known = projects.get(project);
  if (!known) return;
  known.notKept.clear();
  known.back.clear();
  known.overwrote.clear();
  publish();
}

/* ------------------------------------------------------------------ when to look */

/** After the events that are already waiting, so that several writes of one action are looked at together. */
const AFTER_MS = 30;
/** How long another tab's write is waited on before this page says that it wrote over it. */
const SURE_MS = 300;
const waiting = new Set<number>();
function soon(ms: number): void {
  if (waiting.has(ms)) return;
  waiting.add(ms);
  setTimeout(() => {
    waiting.delete(ms);
    look();
  }, ms);
}

let listening = false;
function listen(): void {
  if (listening || typeof window === "undefined" || typeof window.addEventListener !== "function") return;
  listening = true;
  // Another tab wrote, or cleared, something: only this browser's other tabs cause it, never this page.
  window.addEventListener("storage", (e: StorageEvent) => {
    let ours = e.key === null || e.key === LIST;
    for (const known of projects.values()) for (const r of known.recs.values()) if (r.key === e.key) (r.arrived = { text: e.newValue }), (ours = true);
    if (ours) soon(AFTER_MS);
  });
  // Whenever the page is returned to: what happened while it was hidden, suspended or kept may never have been said to it.
  window.addEventListener("focus", look);
  window.addEventListener("pageshow", look);
  if (typeof document === "undefined") return;
  document.addEventListener("visibilitychange", () => void (document.visibilityState !== "hidden" && look()));
  document.addEventListener("resume", look);
}
