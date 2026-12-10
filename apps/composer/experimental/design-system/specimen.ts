/**
 * V6c: a component's specimen, through the gates every screen goes through (docs/repositioning/d1-publication/v6/V6.0.md,
 * section 6; criterion 9). A specimen is drawn only when its surface passes:
 *
 * - every emission gate, by the path Build's screens are drawn with (the browser's emit: the catalog and its instance
 *   checks, `browserEmit`, as `drawScreen` calls it), so nothing the catalog cannot represent is drawn; and
 * - every rule the design system sets for every screen (the rules no intent limits, such as "no toaster in a surface"
 *   or "an alert dialog has a cancel"), so a component its rules forbid on any screen is never pictured.
 *
 * Rules an intent sets for a whole screen ("a destructive screen contains an alert dialog") are about a screen with that
 * purpose; a specimen has none, so they are listed on the component's page under Rules that apply and do not refuse its
 * picture. A specimen comes from a worked example that passes all of them in its own screen. Nothing is relaxed to make
 * a picture: where no candidate passes, the specimen says it is not drawn and why.
 *
 * Emitting compiles the catalog once per call, so every component's specimen is emitted in one call, a round per
 * candidate depth (`specimensOf`), and cached.
 */
import type { ComposerFinding } from "@dspack-studio/composer-core";
import { browserEmit, lintOneSurface } from "../../app/validation";
import type { Drawn } from "../shell/journeys/canvas";
import { candidateSurface, specimenCandidates, withVariant, type SpecimenCandidate } from "./model";

type Json = Record<string, unknown>;

export type Specimen =
  | { ok: true; drawn: Extract<Drawn, { ok: true }>; surface: Json; candidate: SpecimenCandidate; key: string }
  | { ok: false; why: string; detail: string };

/** The contract with only the rules that apply to every screen, once per contract. */
const everyScreen = new WeakMap<object, Record<string, unknown>>();
function everyScreenContract(contract: Record<string, unknown>): Record<string, unknown> {
  let c = everyScreen.get(contract);
  if (!c) {
    const rules = (Array.isArray(contract.rules) ? contract.rules : []).filter((r) => !(r && typeof r === "object" && (r as Json).appliesTo));
    everyScreen.set(contract, (c = { ...contract, rules }));
  }
  return c;
}

/** The first error the rules for every screen find in a surface, or null. */
function ruleRefusal(contract: Record<string, unknown>, key: string, surface: Json): ComposerFinding | null {
  return lintOneSurface(key, surface, everyScreenContract(contract)).find((f) => f.severity === "error") ?? null;
}

const caches = new WeakMap<object, WeakMap<object, Map<string, Specimen>>>();
function cacheFor(contract: object, profile: object): Map<string, Specimen> {
  let byProfile = caches.get(contract);
  if (!byProfile) caches.set(contract, (byProfile = new WeakMap()));
  let cache = byProfile.get(profile);
  if (!cache) byProfile.set(profile, (cache = new Map()));
  return cache;
}

export interface SpecimenRequest {
  id: string;
  variant?: string;
}

const keyOf = (r: SpecimenRequest) => `${r.id}\u0000${r.variant ?? ""}`;

/**
 * The specimens for several components (or one component's variants) at once, each the first candidate that passes the
 * gates, or why none does. Cached per contract, profile, component and variant.
 */
export function specimensOf(contract: Record<string, unknown> | null | undefined, profile: Record<string, unknown> | null | undefined, requests: readonly SpecimenRequest[]): Map<string, Specimen> {
  const out = new Map<string, Specimen>();
  if (!contract || !profile) {
    for (const r of requests) out.set(keyOf(r), { ok: false, why: "The design system is not loaded yet.", detail: "" });
    return out;
  }
  const cache = cacheFor(contract, profile);
  type Pending = { request: SpecimenRequest; candidates: SpecimenCandidate[]; n: number; first: { why: string; detail: string } | null };
  let pending: Pending[] = [];
  for (const r of requests) {
    const hit = cache.get(keyOf(r));
    if (hit) out.set(keyOf(r), hit);
    else if (!pending.some((p) => keyOf(p.request) === keyOf(r))) pending.push({ request: r, candidates: specimenCandidates(contract, r.id), n: 0, first: null });
  }
  const settle = (p: Pending, s: Specimen) => {
    cache.set(keyOf(p.request), s);
    out.set(keyOf(p.request), s);
  };
  while (pending.length > 0) {
    // This round's candidate for each: the rules for every screen first, then one emit for all that pass them.
    const round: Array<{ p: Pending; surface: Json; key: string; candidate: SpecimenCandidate }> = [];
    for (const p of pending) {
      while (p.n < p.candidates.length) {
        const candidate = p.candidates[p.n]!;
        const base = candidateSurface(contract, candidate);
        const surface = p.request.variant ? withVariant(base, candidate.at, p.request.variant) : base;
        const key = `ds:${p.request.id}:${p.n}:${p.request.variant ?? ""}`;
        p.n++;
        const refused = ruleRefusal(contract, key, surface);
        if (refused) {
          p.first ??= { why: "Its rules don’t allow it on a screen, so it is not drawn.", detail: refused.message };
          continue;
        }
        round.push({ p, surface, key, candidate });
        break;
      }
    }
    const emitted = round.length ? browserEmit(contract, profile, round.map((r) => ({ name: r.key, surface: r.surface }))) : null;
    for (const r of round) {
      const s = emitted?.surfaces.find((x) => x.name === r.key);
      if (s?.messages && s.messages.length) settle(r.p, { ok: true, drawn: { ok: true, emitted: { messages: s.messages, catalog: emitted!.catalog } }, surface: r.surface, candidate: r.candidate, key: r.key });
      else {
        const reason = String(s?.error ?? "");
        const casualty = /is a declared casualty/.test(reason);
        r.p.first ??= { why: casualty ? "The catalog cannot represent it, so it is not drawn." : "On its own it doesn’t pass the catalog’s checks, so it is not drawn.", detail: reason };
      }
    }
    const next: Pending[] = [];
    for (const p of pending) {
      if (out.has(keyOf(p.request))) continue;
      if (p.n >= p.candidates.length) settle(p, { ok: false, ...(p.first ?? { why: "There is nothing to draw.", detail: "" }) });
      else next.push(p);
    }
    pending = next;
  }
  return out;
}

/** One component's specimen (or one variant's). */
export function specimenOf(contract: Record<string, unknown> | null | undefined, profile: Record<string, unknown> | null | undefined, id: string, variant?: string): Specimen {
  return specimensOf(contract, profile, [{ id, variant }]).get(keyOf({ id, variant }))!;
}

export const specimenKey = keyOf;
