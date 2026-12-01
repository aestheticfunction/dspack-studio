/**
 * Shared steps for the S1c tests: a project with a publisher, an audience, an approved packaged definition, a
 * publication, a credential, and an agent's request. Everything goes through the authority's own routes.
 */
import { approvePackaged, standing, type Person, type Tenant, type World } from "./world";

export const DAY = 86_400_000;

export async function publisherProject(w: World, name: string, roles = ["viewer", "author", "approver", "publisher"]) {
  const t = await w.tenant(name);
  const p = await t.project(name);
  const owner = await t.person("owner");
  for (const role of roles) await t.grant(p, owner, role);
  return { t, p, owner };
}

export async function audience(w: World, t: Tenant, p: string, who: Person, slug: string): Promise<string> {
  const r = await w.call(who, "POST", t.path(p, "audiences"), { slug });
  if (r.status !== 200) throw new Error(`audience: ${r.text}`);
  return r.json.result.audienceId;
}

/** A packaged definition approved at one A2UI version, and what a publication of it restates. */
export async function approved(w: World, t: Tenant, p: string, who: Person, composition = "hotel-results", version = 1, protocol = "0.9.1") {
  const a = await approvePackaged(w, t, p, who, composition, version, protocol);
  if (a.approval.status !== 200) throw new Error(`approve: ${a.approval.text}`);
  return { composition, version, definitionSha256: a.sha, protocolVersion: protocol, approvalId: a.approval.json.result.approvalId as string, approvalGeneration: a.approval.json.result.generation as number };
}

export type Publishable = Awaited<ReturnType<typeof approved>>;

export const publish = (w: World, t: Tenant, p: string, who: Person, what: Publishable, audienceId: string, extra: Record<string, unknown> = {}) => w.call(who, "POST", t.path(p, "publications"), { ...what, audienceId, ...extra });

export async function publications(w: World, t: Tenant, p: string, who: Person) {
  const r = await w.call(who, "GET", t.path(p, "publications"));
  return r.json.result as { audiences: Array<{ audienceId: string; slug: string }>; publications: Array<{ publicationId: string; state: string; revokeReason: string | null; approvalId: string; audienceId: string; protocolVersion: string; toolchainEpoch: number }> };
}

export const stateOf = async (w: World, t: Tenant, p: string, who: Person, publicationId: string) => (await publications(w, t, p, who)).publications.find((x) => x.publicationId === publicationId);

export async function issue(w: World, t: Tenant, p: string, who: Person, body: Record<string, unknown>) {
  return w.call(who, "POST", t.path(p, "credentials"), body);
}

/** A live credential for an audience, issued by `who`: its full text (shown once) and its id. */
export async function credential(w: World, t: Tenant, p: string, who: Person, audienceId: string, o: { scopes?: string[]; expiresInMs?: number; label?: string } = {}) {
  const r = await issue(w, t, p, who, { label: o.label ?? "agent", audienceId, scopes: o.scopes ?? ["discover"], expiresAt: Date.now() + (o.expiresInMs ?? 30 * DAY) });
  if (r.status !== 200) throw new Error(`issue: ${r.text}`);
  return { text: r.json.result.credential as string, credentialId: r.json.result.credentialId as string, result: r.json.result, response: r.text };
}

/** An agent's request: only the credential, as `Authorization: Bearer`. */
export const agent = (w: World, credentialText: string | null, headers: Record<string, string> = {}) =>
  w.a.request("GET", "/agent/v1/whoami", { headers: { ...(credentialText !== null ? { Authorization: `Bearer ${credentialText}` } : {}), ...headers } });

export { standing };
