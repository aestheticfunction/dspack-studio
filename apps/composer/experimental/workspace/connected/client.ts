/**
 * The page's only way to the local test authority (D1.1b; PUBLICATION.md §6, boundaries 2, 3 and 6): same-origin
 * relative requests to the runner's own API, `/runner/v1/…`. There is no address setting and no other host. The page
 * never holds a token or a key: the runner signs for the test person the harness chose, and asks agents' questions
 * with keys it keeps.
 *
 * Every write names the demonstration and the person generation the page loaded under, so a page left open across
 * a reset or a person switch is refused (`runner-session-changed`) instead of acting as someone it does not show.
 *
 * An answer is one of three things, kept apart because they mean different things after a write:
 *   - `ok`: the authority answered and accepted;
 *   - `refused`: it answered with a closed code (or the runner refused before anything was sent);
 *   - `lost`: no answer arrived. After a write this is never "nothing changed": the outcome is not known.
 */

type Json = Record<string, any>;

export type Answer<T = Json> = { kind: "ok"; status: number; result: T } | { kind: "refused"; status: number; code: string } | { kind: "lost" };

export interface SessionKey {
  instance: string;
  personGeneration: number;
}

export type ReadName = "session" | "definitions" | "authority" | "publications";

/** The runner's entries the page may name. The runner checks each again: this list grants nothing by itself. */
type WriteName = "send" | "validate" | "approve" | "withdraw" | "restore" | "publish" | "stop-publishing" | "observe";

const BASE = "/runner/v1/";
/** Long enough for the authority's checks (a validation renders every example); a write that takes longer is "not known". */
const TIMEOUT_MS = 45_000;

const segment = (s: string | number) => encodeURIComponent(String(s));

function pathOf(name: WriteName, p: { composition?: string; version?: number; publication?: string }): { method: "POST" | "DELETE"; path: string } {
  switch (name) {
    case "send":
      return { method: "POST", path: "candidates" };
    case "validate":
    case "approve":
    case "withdraw":
    case "restore": {
      const tail = { validate: "validations", approve: "approvals", withdraw: "withdrawals", restore: "restorations" }[name];
      return { method: "POST", path: `definitions/${segment(p.composition!)}/${segment(p.version!)}/${tail}` };
    }
    case "publish":
      return { method: "POST", path: "publications" };
    case "stop-publishing":
      return { method: "DELETE", path: `publications/${segment(p.publication!)}` };
    case "observe":
      return { method: "POST", path: "observations" };
  }
}

async function call(method: "GET" | "POST" | "DELETE", path: string, body: Json | undefined, key: SessionKey | null, fetchImpl: typeof fetch): Promise<Answer> {
  const headers: Record<string, string> = { "X-Composer-Runner": "1" };
  if (key) {
    headers["X-Runner-Instance"] = key.instance;
    headers["X-Runner-Person"] = String(key.personGeneration);
  }
  if (body !== undefined) headers["content-type"] = "application/json";
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), TIMEOUT_MS);
  try {
    const r = await fetchImpl(BASE + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), credentials: "same-origin", cache: "no-store", redirect: "error", signal: abort.signal });
    let json: Json;
    try {
      json = await r.json();
    } catch {
      return { kind: "lost" };
    }
    if (json && json.ok === true) return { kind: "ok", status: r.status, result: json.result as Json };
    const code = typeof json?.refusal?.code === "string" ? (json.refusal.code as string) : "unrecognized";
    return { kind: "refused", status: r.status, code };
  } catch {
    // No answer: the connection closed, the runner stopped, or the time ran out.
    return { kind: "lost" };
  } finally {
    clearTimeout(timer);
  }
}

export interface RunnerClient {
  read(name: ReadName): Promise<Answer>;
  write(name: WriteName, key: SessionKey, params: { composition?: string; version?: number; publication?: string }, body?: Json): Promise<Answer>;
}

export function runnerClient(fetchImpl: typeof fetch = (...a) => fetch(...a)): RunnerClient {
  return {
    read: (name) => call("GET", name, undefined, null, fetchImpl),
    write: (name, key, params, body) => {
      const { method, path } = pathOf(name, params);
      return call(method, path, method === "DELETE" ? undefined : body, key, fetchImpl);
    },
  };
}
