/**
 * Which A2UI protocol version a canvas renders, read from what it is given and never inferred (P2b).
 *
 * A canvas renders exactly one version, selected explicitly by its caller; 0.9.1 is the default, so callers that
 * name none keep today's behaviour. Its catalog and every message it processes must be of that version:
 *  - a message's version is its envelope's `version` field (`v0.9` and `v0.9.1` are the 0.9.1 line, `1.0` is 1.0);
 *  - a catalog's is the `protocolVersion` it declares. A 1.0 catalog declares `"1.0"`; documents published before
 *    1.0 declare none, which is the 0.9.1 line.
 * A message with no version, an unsupported one, or a stream that mixes versions is refused with the reason, and
 * nothing of it is rendered. `@a2ui/web_core` itself would process 0.8, 0.9, 0.9.1 and 1.0; this boundary decides
 * which of them Composer accepts.
 */

export type RenderVersion = "0.9.1" | "1.0";

/** The versions a canvas can be asked to render. Anything else is refused, never guessed. */
export const RENDER_VERSIONS: readonly RenderVersion[] = ["0.9.1", "1.0"];

/** Message envelope `version` -> the catalog line it is rendered with. */
const ENVELOPES: Readonly<Record<string, RenderVersion>> = { "v0.9": "0.9.1", "v0.9.1": "0.9.1", "1.0": "1.0" };

/** What a refusal is about: the selected version, the catalog, or the messages. */
export type RefusalScope = "selection" | "catalog" | "messages";
export type VersionCheck = { ok: true; version: RenderVersion } | { ok: false; reason: string; about: RefusalScope };

const refused = (reason: string, about: RefusalScope = "messages"): VersionCheck => ({ ok: false, reason, about });

export function isRenderVersion(v: unknown): v is RenderVersion {
  return typeof v === "string" && (RENDER_VERSIONS as readonly string[]).includes(v);
}

/** The version of a message stream: every message must declare the same supported version. */
export function messagesVersion(messages: readonly unknown[]): VersionCheck | null {
  if (messages.length === 0) return null;
  let version: RenderVersion | undefined;
  let envelope: string | undefined;
  for (const [i, m] of messages.entries()) {
    const declared = m && typeof m === "object" && !Array.isArray(m) ? (m as Record<string, unknown>).version : undefined;
    if (declared === undefined) return refused(`message ${i + 1} declares no A2UI version`);
    const v = typeof declared === "string" && Object.prototype.hasOwnProperty.call(ENVELOPES, declared) ? ENVELOPES[declared] : undefined;
    if (!v) return refused(`message ${i + 1} declares A2UI version ${JSON.stringify(declared)}, which this renderer does not support (supported: ${Object.keys(ENVELOPES).join(", ")})`);
    if (version && v !== version) return refused(`the messages mix A2UI versions: message ${i + 1} is ${JSON.stringify(declared)}, earlier ones ${JSON.stringify(envelope)}`);
    version = v;
    envelope = declared as string;
  }
  return { ok: true, version: version! };
}

/** The version of a catalog document, from the `protocolVersion` it declares. */
export function catalogVersion(catalog: Record<string, unknown>): VersionCheck {
  const declared = catalog.protocolVersion;
  if (declared === undefined) return { ok: true, version: "0.9.1" };
  if (declared === "1.0") return { ok: true, version: "1.0" };
  return refused(`the catalog declares protocol version ${JSON.stringify(declared)}, which this renderer does not support`, "catalog");
}

/**
 * Whether a canvas selected for `selected` may render this catalog and these messages. Null when there is nothing
 * to render yet (no messages).
 */
export function checkVersions(selected: unknown, catalog: Record<string, unknown>, messages: readonly unknown[]): VersionCheck | null {
  if (!isRenderVersion(selected)) return refused(`A2UI version ${JSON.stringify(selected)} was selected, which this renderer does not support (supported: ${RENDER_VERSIONS.join(", ")})`, "selection");
  const c = catalogVersion(catalog);
  if (!c.ok) return c;
  if (c.version !== selected) return refused(`the catalog is A2UI ${c.version}, but this canvas renders ${selected}`, "catalog");
  const m = messagesVersion(messages);
  if (m === null) return null;
  if (!m.ok) return m;
  if (m.version !== selected) return refused(`the messages are A2UI ${m.version}, but this canvas renders ${selected}`);
  return m;
}
