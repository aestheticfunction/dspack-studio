/**
 * What the hosted endpoint said about hosted AI for the person using this page (A7, H-5). Experimental builds only: the
 * default build has no caller, so none of this is in its artifact.
 *
 * Pilot A's Worker answers `/api/models` for the caller, with the model's name and the time its session ends, or with why
 * hosted AI is not there; and it refuses a request with a code and words. Those words are shown as they are, but only for
 * the codes below. Anything else an endpoint returns (a proxy's page, a stack trace) stays behind the general sentence.
 * The public Worker sends none of this, and the page then says what it always has.
 */
import { useSyncExternalStore } from "react";

export type HostedAccess = { available: true; label: string; until?: number } | { available: false; message: string };

/** The refusals written for the person reading them: worker/pilot/refusals.mjs, and a model's own refusal. */
const SAID = [
  "sign-in-required", "unavailable", "no-session", "session-closed", "session-expired", "revoked", "session-budget",
  "participant-budget", "day-budget", "pilot-budget", "pilot-ended", "paused", "rate-limited", "declined",
];

export const SIGNED_OUT = "Your sign-in has expired. Keep any draft you want, then reload this page to sign in again.";

let access: HostedAccess | null = null;
const said = new Set<string>();
const readers = new Set<() => void>();

const words = (body: Record<string, unknown> | undefined): string | undefined =>
  typeof body?.error === "string" && SAID.includes(body.error) && typeof body.message === "string" && body.message ? body.message : undefined;

/** The `hosted` part of `/api/models`, or null where the endpoint has none. */
export function noteHostedAccess(hosted: unknown): void {
  const h = hosted && typeof hosted === "object" ? (hosted as Record<string, unknown>) : undefined;
  const message = words(h);
  access =
    h?.available === true && typeof h.label === "string" && h.label
      ? { available: true, label: h.label, ...(typeof h.until === "number" ? { until: h.until } : {}) }
      : h?.available === false && message
        ? { available: false, message }
        : null;
  readers.forEach((read) => read());
}

/** A refused `/api/propose`. Only where the endpoint speaks for the caller: elsewhere its words are the pipeline's. */
export function noteRefusal(body: Record<string, unknown> | undefined): void {
  const message = access ? words(body) : undefined;
  if (message) said.add(message);
}
/** Access answers a request whose sign-in has ended with a redirect to its own page: stop there, and see it as that. */
export const fetchHere = (url: string, init: RequestInit): Promise<Response> => fetch(url, { ...init, redirect: "manual" });
/** Returns what to say about it. */
export function noteSignedOut(): string {
  said.add(SIGNED_OUT);
  return SIGNED_OUT;
}

/** The refusal in a failed run's own error, which carries the adapter's name before it; or undefined. */
export const refusalIn = (error: string | undefined): string | undefined => (error ? [...said].find((message) => error.includes(message)) : undefined);

/** "Claude Haiku", or the model the endpoint names. */
export const hostedLabel = (): string => (access?.available ? access.label : "Claude Haiku");

export const useHostedAccess = (): HostedAccess | null =>
  useSyncExternalStore(
    (read) => (readers.add(read), () => void readers.delete(read)),
    () => access,
    () => null,
  );
