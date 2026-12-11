/**
 * V6 close, B4: where a floating toast goes so that it covers nothing that matters.
 *
 * The toast's own place is the window's foot (bottom right from 900 px, centred below). From there it moves, in this
 * order, to the first place where it covers nothing it must not:
 *
 * 1. up, over any bar stuck to the window's foot (the journey's dock, Walk through's bar, the move bar) and over the
 *    focused control;
 * 2. from 900 px, left, beside the Inspector, and up from there if it must;
 * 3. to the window's top.
 *
 * What it must not cover: an element marked `data-toast-avoid` (those bars and the Inspectors) and the focused control,
 * unless that "control" is a container larger than much of the window (a focused scroll region), which no place could
 * avoid. When no place is clear it takes the one that covers least, and the focused control counts most.
 *
 * While a draft is on Build's stage the toast is not placed here at all: it is said in the draft's Keep bar
 * (toast-dock.ts), in room of its own.
 */

export interface ToastPlace {
  /** px above its own place at the foot. */
  lift: number;
  /** px left of its own place, from 900 px. */
  shift: number;
  /** At the window's top instead of its foot. */
  top: boolean;
}

interface Box {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

const GAP = 8;
const EDGE = 16;
const WIDE = 900;

const overlap = (a: Box, b: Box) => {
  const h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
  const w = Math.min(a.right, b.right) - Math.max(a.left, b.left);
  return h > 0 && w > 0 ? h * w : 0;
};

/** The toast's place, given the element as it is now drawn at `now`. */
export function placeToast(el: HTMLElement, now: ToastPlace): ToastPlace {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const r = el.getBoundingClientRect();
  if (!r.width || !r.height) return now;
  const wide = vw >= WIDE;
  const h = r.height;
  const w = r.width;
  // Its own place, worked back from where it is drawn now.
  const base = now.top ? vh - EDGE : r.bottom + now.lift;
  const ownRight = wide ? r.right + now.shift : r.right;
  const ownLeft = ownRight - w;
  const topEdge = now.top ? r.top : EDGE;

  const view = (b: Box): Box | null => {
    const c = { top: Math.max(0, b.top), bottom: Math.min(vh, b.bottom), left: Math.max(0, b.left), right: Math.min(vw, b.right) };
    return c.bottom > c.top && c.right > c.left ? c : null;
  };
  const avoid: Box[] = [];
  for (const a of document.querySelectorAll<HTMLElement>("[data-toast-avoid]")) {
    if (a.hidden || !a.getClientRects().length || el.contains(a)) continue;
    const b = view(a.getBoundingClientRect());
    if (b) avoid.push(b);
  }
  let focused: Box | null = null;
  const active = document.activeElement as HTMLElement | null;
  if (active && active !== document.body && active !== document.documentElement && !el.contains(active)) {
    const b = view(active.getBoundingClientRect());
    if (b && (b.bottom - b.top) * (b.right - b.left) < vw * vh * 0.4) focused = b;
  }

  const boxOf = (p: ToastPlace): Box => {
    const right = wide ? ownRight - p.shift : ownRight;
    const left = wide ? right - w : ownLeft;
    const bottom = p.top ? topEdge + h : base - p.lift;
    return { top: bottom - h, bottom, left, right };
  };
  const cost = (p: ToastPlace) => {
    const b = boxOf(p);
    let c = 0;
    for (const a of avoid) c += overlap(b, a);
    if (focused) c += overlap(b, focused) * 100;
    return c;
  };
  const obstacles = () => (focused ? [...avoid, focused] : avoid);
  const lifted = (shift: number): ToastPlace | null => {
    let lift = 0;
    for (let i = 0; i < 8; i++) {
      const b = boxOf({ lift, shift, top: false });
      if (b.top < EDGE) return null;
      const hits = obstacles().filter((a) => overlap(b, a) > 0);
      if (!hits.length) return { lift, shift, top: false };
      lift = Math.max(lift, ...hits.map((a) => Math.ceil(base - a.top + GAP)));
    }
    return null;
  };

  const tries: ToastPlace[] = [];
  const own = lifted(0);
  if (own) return own;
  const shifts: number[] = [];
  if (wide)
    for (const a of obstacles()) {
      const shift = Math.ceil(ownRight - a.left + EDGE);
      if (shift > 0 && ownLeft - shift >= EDGE) shifts.push(shift);
    }
  for (const shift of [...new Set(shifts)].sort((a, b) => a - b)) {
    const p = lifted(shift);
    if (p) return p;
  }
  tries.push({ lift: 0, shift: 0, top: true });
  for (const shift of shifts) tries.push({ lift: 0, shift, top: true });
  tries.push({ lift: 0, shift: 0, top: false });
  let best = tries[0];
  let least = Infinity;
  for (const p of tries) {
    const c = cost(p);
    if (c === 0) return p;
    if (c < least) {
      least = c;
      best = p;
    }
  }
  return best;
}
