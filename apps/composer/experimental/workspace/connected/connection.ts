/**
 * The connection to the local test authority, for one page (D1.1b): the last answers the runner relayed, each kept
 * with the time it arrived; what this page sent and could not confirm; the authority's checks this session ran; and
 * what agents' keys were told when asked. Nothing here is stored on the device: a reload asks the authority again.
 *
 * Trust and recovery (PD20; critique §6.7):
 *   - loading: nothing is drawn from the authority until it has answered;
 *   - stale: a read that goes unanswered keeps the last answer, dated, and marks it old; writes wait;
 *   - partial: a multi-call action says what happened and what did not ("stored, but its checks did not run");
 *   - refused: the closed code's sentence (codes.ts), never a cause the page cannot establish;
 *   - uncertain: a write whose answer was lost is "outcome not known", never "nothing changed". "Check now" settles it
 *     from an authoritative read before anything is sent again (PUBLICATION.md §3, "Reconciling a lost write").
 *
 * An uncertain write (D1.1b remediation, B1 and B2):
 *   - names exactly what it was sent for: the version's id, number and content hash, its A2UI version, the group a
 *     Publish named and the publication a Stop publishing named; Check now reads that and nothing else;
 *   - is one per version: no other write for that version is sent until Check now has read it (reads still are);
 *   - is read only in the demonstration and as the person it was sent under; after a reset or a person switch its
 *     outcome stays unknown, and the other demonstration's answers are never applied to this page;
 *   - is settled in words about what is true now, never about which request caused it or whether a retry is safe;
 *   - survives an A2UI switch (one connection per page) and a reload (this tab's session storage only).
 *
 * No new idempotency and no new authority architecture: every write is one existing route, and every reconciliation
 * is one existing read.
 */
import { runnerClient, type Answer, type RunnerClient, type SessionKey } from "./client";
import { refusalSentence, type CodeContext } from "./codes";
import { approvalOf, capitalized, identityKey, liveKey, openWithdrawals, pendingWhat, recordsOf, recordText, slugOf, timeOf, type Ask, type AuthorityState, type KeyKind, type Observation, type Pending, type Protocol, type PublicationRecord, type Publications, type RunnerSession, type StoredDefinition, type Uncertain, type ValidationRecord } from "./model";

type Json = Record<string, any>;

export interface ConnectionState {
  /** The first read has finished (answered or not). */
  started: boolean;
  session: RunnerSession | null;
  definitions: StoredDefinition[] | null;
  authority: AuthorityState | null;
  publications: Publications | null;
  /** When the answers shown were received. */
  readAt: string | null;
  /** The latest read went unanswered: what is shown is from `since`. */
  stale: { since: string } | null;
  /** The latest read was refused, with this code (for instance while the runner seeds). */
  refused: string | null;
  /** The demonstration was reset, or the test person changed, after this page loaded. */
  sessionChanged: boolean;
  /** The authority's checks run in this session, by `id@version:sha:protocol`. They cannot be read back later. */
  validations: Record<string, ValidationRecord>;
  /** Writes whose outcome is not known, and multi-call actions that stopped part way, by `id@version`. */
  pending: Record<string, Pending>;
  /**
   * Writes whose outcome was not known when this tab last loaded, sent in another demonstration or as another person:
   * said, never settled (nothing can be read for them here), and they hold nothing back.
   */
  earlier: Uncertain[];
  /** This tab can’t keep an unresolved write across a reload (no session storage): said beside the write. */
  unkept: boolean;
  /** What agents' keys were told, newest first, each with the live publication set it was asked under. */
  observations: Array<Observation & { liveKey: string }>;
  /**
   * The latest ask for each agent group, test key and A2UI version, by `group|key|protocol` (D1.2): being asked, answered,
   * no answer, or refused. An answer is held only for the identity it was asked for. In this page only; no history.
   */
  asks: Record<string, Ask>;
  /** What is being asked or sent now, if anything. */
  busy: string | null;
}

export interface Outcome {
  tone: "ok" | "warn" | "bad";
  text: string;
  /** The raw code, for Technical details only. */
  code?: string;
  /** No answer arrived from the runner: the notice is superseded once the authority answers again (N8). */
  disconnected?: boolean;
}

export interface Target {
  id: string;
  version: number;
  name: string;
  sha: string;
}

const now = () => new Date().toISOString();
const vkey = (id: string, version: number) => `${id}@${version}`;
export const validationKey = (t: { id: string; version: number; sha: string }, p: Protocol) => `${t.id}@${t.version}:${t.sha}:${p}`;
const sameSession = (a: SessionKey | null, b: SessionKey | null) => !!a && !!b && a.instance === b.instance && a.personGeneration === b.personGeneration;

/** This tab's session storage: what keeps an unresolved write across a reload, and nothing else (no journal, no key). */
export type TabStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;
const UNRESOLVED = "composer.experimental.workspace.connected.unresolved";
const UNRESOLVED_SCHEMA = "composer.experimental.workspace/unresolved";
/** At most this many are kept: each is one write a person sent and lost, so a handful at most. */
const KEEP = 20;
function tabStorage(): TabStorage | null {
  try {
    return typeof sessionStorage === "undefined" ? null : sessionStorage;
  } catch {
    return null;
  }
}
function readUnresolved(store: TabStorage | null): Uncertain[] {
  try {
    const raw = store?.getItem(UNRESOLVED);
    if (!raw) return [];
    const r = JSON.parse(raw) as { schema?: string; markers?: unknown };
    if (r.schema !== UNRESOLVED_SCHEMA || !Array.isArray(r.markers)) return [];
    // Only markers of the shape this page writes; anything else is not read as one.
    return (r.markers as Uncertain[]).filter((m) => m && m.kind === "uncertain" && typeof m.at === "string" && typeof m.target?.id === "string" && typeof m.target.version === "number" && typeof m.target.sha === "string" && typeof m.session?.instance === "string" && typeof m.session.personGeneration === "number");
  } catch {
    return [];
  }
}

export class Connection {
  private state: ConnectionState = { started: false, session: null, definitions: null, authority: null, publications: null, readAt: null, stale: null, refused: null, sessionChanged: false, validations: {}, pending: {}, earlier: [], unkept: false, observations: [], asks: {}, busy: null };
  private listeners = new Set<() => void>();
  /** The demonstration and person generation this page loaded under: every write names them. */
  private key: SessionKey | null = null;
  /** Unresolved writes read back from this tab after a reload, until the first answer says whose session this is. */
  private restored: Uncertain[];

  constructor(
    private readonly client: RunnerClient = runnerClient(),
    private readonly storage: TabStorage | null = tabStorage(),
  ) {
    this.restored = readUnresolved(storage);
    if (!storage) this.state.unkept = true;
  }

  subscribe = (f: () => void) => {
    this.listeners.add(f);
    return () => void this.listeners.delete(f);
  };
  snapshot = () => this.state;
  private set(patch: Partial<ConnectionState>) {
    this.state = { ...this.state, ...patch };
    for (const f of this.listeners) f();
  }
  private ctx(t: Partial<Target>, p?: Protocol): CodeContext {
    return { name: t.name, version: t.version, protocol: p, roles: this.state.session?.roles };
  }

  // ---- Reads --------------------------------------------------------------------------------------------

  /**
   * Ask the authority again: the stored definitions, its state and the publications, and then who is signed in. The
   * session is read last, so a reset or a person switch during the reads shows in it: answers read under another
   * demonstration or person are never applied to this page (B2).
   */
  async refresh(attempt = 0): Promise<boolean> {
    // The first read has no session to compare with yet: the session is read before the others as well, and the
    // answers are used only if both say the same demonstration and person.
    const first = this.key ? null : await this.client.read("session");
    const names = ["definitions", "authority", "publications"] as const;
    const reads = await Promise.all(names.map((n) => this.client.read(n)));
    const answers = [...reads, await this.client.read("session")];
    const lost = answers.some((a) => a.kind === "lost");
    const refused = answers.find((a): a is Extract<Answer, { kind: "refused" }> => a.kind === "refused");
    if (lost || refused) {
      // Keep the last answers, dated; never restyle them as current.
      this.set({ started: true, stale: { since: this.state.readAt ?? now() }, refused: refused?.code ?? null });
      return false;
    }
    const [definitions, authority, publications, session] = answers.map((a) => (a as Extract<Answer, { kind: "ok" }>).result) as [Json, AuthorityState, Publications, RunnerSession];
    const answered = { instance: session.instance, personGeneration: session.personGeneration };
    if (!this.key) {
      const before = first?.kind === "ok" ? (first.result as RunnerSession) : null;
      if (!before || !sameSession({ instance: before.instance, personGeneration: before.personGeneration }, answered)) {
        // It changed while this page read: read again, a few times at most, never mixing two demonstrations.
        if (attempt < 2) return this.refresh(attempt + 1);
        this.set({ started: true, stale: { since: this.state.readAt ?? now() }, refused: null });
        return false;
      }
      this.key = answered;
      this.adoptRestored();
    } else if (this.state.sessionChanged || !sameSession(this.key, answered)) {
      // Another demonstration, or another person: this page stops here, showing what it last read under its own.
      this.set({ started: true, stale: null, refused: null, sessionChanged: true });
      return true;
    }
    this.set({ started: true, session, definitions: definitions.definitions as StoredDefinition[], authority, publications, readAt: now(), stale: null, refused: null });
    return true;
  }

  /** After a reload: an unresolved write from this demonstration and person is pending again; any other is said only. */
  private adoptRestored() {
    if (this.restored.length === 0) return;
    const pending = { ...this.state.pending };
    const earlier: Uncertain[] = [];
    for (const m of this.restored) {
      if (sameSession(m.session, this.key)) pending[vkey(m.target.id, m.target.version)] = { ...m, restored: true };
      else earlier.push(m);
    }
    this.restored = [];
    this.set({ pending, earlier });
  }

  /** What this tab keeps across a reload: every unresolved write, this session's and earlier ones. */
  private keep() {
    const markers = [...this.state.earlier, ...Object.values(this.state.pending).filter((p): p is Uncertain => p.kind === "uncertain")].slice(-KEEP);
    try {
      if (markers.length === 0) this.storage?.removeItem(UNRESOLVED);
      else this.storage?.setItem(UNRESOLVED, JSON.stringify({ schema: UNRESOLVED_SCHEMA, markers: markers.map(({ restored: _r, ...m }) => m) }));
    } catch {
      // Kept for this page only: the marker is still held here, and the page says it won't survive a reload.
      if (!this.state.unkept) this.set({ unkept: true });
    }
  }

  private async write(name: Parameters<RunnerClient["write"]>[0], params: { composition?: string; version?: number; publication?: string }, body?: Json): Promise<Answer> {
    if (!this.key) return { kind: "refused", status: 0, code: "runner-session-changed" };
    const a = await this.client.write(name, this.key, params, body);
    if (a.kind === "refused" && a.code === "runner-session-changed") this.set({ sessionChanged: true });
    return a;
  }

  private pendingFor(t: { id: string; version: number }, p: Pending | null) {
    const pending = { ...this.state.pending };
    if (p) pending[vkey(t.id, t.version)] = p;
    else delete pending[vkey(t.id, t.version)];
    this.set({ pending });
    this.keep();
  }

  /** A write whose answer was lost, with everything it named (B1). */
  private lost(t: Target, action: Uncertain["action"], extra: Partial<Pick<Uncertain, "protocol" | "audience" | "publicationId">> = {}) {
    this.pendingFor(t, { kind: "uncertain", action, at: now(), target: { id: t.id, version: t.version, sha: t.sha }, session: { ...this.key! }, ...extra });
  }

  /** For Send, which makes a draft final before it writes: refused first, so nothing changes (B1, B3). */
  unresolvedFor(t: { id: string; version: number }): Outcome | null {
    return this.unresolved(t);
  }

  /** One unresolved write per version (B1): nothing else is sent for it until Check now has read the authority. */
  private unresolved(t: { id: string; version: number }): Outcome | null {
    const p = this.state.pending[vkey(t.id, t.version)];
    if (p?.kind !== "uncertain") return null;
    return { tone: "bad", text: `Not sent: ${pendingWhat(p)} was sent at ${timeOf(p.at)} and no answer came. Check now reads the authority first.` };
  }

  private async busyWith<T>(what: string, f: () => Promise<T>): Promise<T> {
    this.set({ busy: what });
    try {
      return await f();
    } finally {
      this.set({ busy: null });
    }
  }

  // ---- Send for approval (PD18): the final definition, then the authority's checks for the A2UI version in view -----

  /** The second call of Send, and "Run the authority's checks": evidence, never an approval (AUTH-4). */
  async validate(t: Target, p: Protocol): Promise<Outcome & { record?: ValidationRecord }> {
    const a = await this.write("validate", { composition: t.id, version: t.version }, { definitionSha256: t.sha, protocolVersion: p });
    if (a.kind === "ok") {
      const record = { validationId: a.result.validationId as string, ok: a.result.ok === true, at: now() };
      this.set({ validations: { ...this.state.validations, [validationKey(t, p)]: record } });
      const failing = ((a.result.scenarios as Json[] | undefined) ?? []).filter((s) => !s.matches).length;
      return record.ok
        ? { tone: "ok", text: `The authority’s checks for A2UI ${p} pass for v${t.version}.`, record }
        : { tone: "bad", text: `The authority’s checks for A2UI ${p} fail for v${t.version}${failing ? `: ${failing} example${failing === 1 ? "" : "s"} behave${failing === 1 ? "s" : ""} differently there` : ""}. v${t.version} is stored and can’t change; start v${t.version + 1} from it to fix it.`, record };
    }
    if (a.kind === "lost") return { tone: "warn", text: `The authority’s checks for A2UI ${p} were asked for, and no answer came. Their result can’t be read back: run them again.` };
    return { tone: "bad", text: refusalSentence(a.code, this.ctx(t, p)), code: a.code };
  }

  /**
   * Send a final definition. The device has already made it final (it can't change); this stores that exact content on
   * the authority under its number, then runs the authority's checks for `p`. Two calls: either can stop.
   */
  send(t: Target, definition: Json, p: Protocol, next: number): Promise<Outcome & { conflict?: boolean; stored?: boolean }> {
    return this.busyWith("send", async () => {
      const held = this.unresolved(t);
      if (held) return held;
      const a = await this.write("send", {}, { definition });
      if (a.kind === "lost") {
        this.lost(t, "send", { protocol: p });
        await this.refresh();
        return { tone: "warn", text: `v${t.version} was sent, and no answer came: whether the authority stored it is not known. Check now reads the authority’s list.` };
      }
      if (a.kind === "refused") {
        await this.refresh();
        return { tone: "bad", text: refusalSentence(a.code, { ...this.ctx(t), next }), code: a.code, conflict: a.code === "version-conflict" };
      }
      if (a.result.definitionSha256 !== t.sha) {
        // Never expected: the authority's parse of the final form differs from the device's. Said, never hidden.
        await this.refresh();
        return { tone: "bad", text: `The authority stored v${t.version}, but with a different content hash than this device computed. Compare them under Technical details before going on.`, stored: true };
      }
      const checks = await this.validate(t, p);
      await this.refresh();
      if (!checks.record) {
        this.pendingFor(t, { kind: "partial", protocol: p, at: now() });
        // Refused: they did not run. No answer: whether they ran isn't known, and their result can't be read back (B2).
        return { tone: "warn", text: `v${t.version} is stored on the authority${checks.code ? ", but its checks did not run" : ""}. ${checks.text}`, code: checks.code, stored: true };
      }
      this.pendingFor(t, null);
      return checks.record.ok
        ? { tone: "ok", text: `Sent: v${t.version} is stored on the authority and can’t change. Its checks for A2UI ${p} pass there. It is not approved yet.`, stored: true }
        : { tone: "bad", text: `v${t.version} is stored on the authority, and its checks for A2UI ${p} fail there. It can’t change; start v${t.version + 1} from it to fix it.`, stored: true };
    });
  }

  /** "Run the authority's checks", on its own (after a partial send, or before approving). */
  runChecks(t: Target, p: Protocol): Promise<Outcome> {
    return this.busyWith("validate", async () => {
      const held = this.unresolved(t);
      if (held) return held;
      const r = await this.validate(t, p);
      if (r.record) this.pendingFor(t, null);
      await this.refresh();
      return r;
    });
  }

  // ---- Approve, withdraw, restore (per A2UI version; withdrawal covers every one) -------------------------

  /** Approve for `p`: the authority's checks first (this session's, or run now), then the approval at the generation read. */
  approve(t: Target, p: Protocol): Promise<Outcome> {
    return this.busyWith("approve", async () => {
      const held = this.unresolved(t);
      if (held) return held;
      if (!(await this.refresh())) return { tone: "bad", text: "Can’t reach the authority, so nothing was sent. Try again." };
      const standing = approvalOf(this.state.authority, t.id, t.version, t.sha, p);
      if (standing?.state === "approved") return { tone: "ok", text: `v${t.version} is already approved for A2UI ${p} on the authority.` };
      let record: ValidationRecord | undefined = this.state.validations[validationKey(t, p)];
      if (!record?.ok) {
        const r = await this.validate(t, p);
        if (!r.record) return r;
        if (!r.record.ok) return r;
        record = r.record;
        await this.refresh();
      }
      const a = await this.write("approve", { composition: t.id, version: t.version }, { definitionSha256: t.sha, protocolVersion: p, validationId: record.validationId, expectedGeneration: this.state.authority!.generation });
      if (a.kind === "lost") {
        this.lost(t, "approve", { protocol: p });
        return { tone: "warn", text: `Approval of v${t.version} for A2UI ${p} sent · outcome not known. Check now reads the authority’s state before anything is sent again.` };
      }
      if (a.kind === "refused") {
        if (a.code === "not-validated" || a.code === "stale-validation") {
          const validations = { ...this.state.validations };
          delete validations[validationKey(t, p)];
          this.set({ validations });
        }
        await this.refresh();
        return { tone: "bad", text: refusalSentence(a.code, this.ctx(t, p)), code: a.code };
      }
      await this.refresh();
      return { tone: "ok", text: `Approved for A2UI ${p} on the authority: v${t.version}, exactly this content. A2UI ${p === "1.0" ? "0.9.1" : "1.0"} is approved separately. Nothing is published.` };
    });
  }

  withdraw(t: Target, reasonCode: string): Promise<Outcome> {
    return this.busyWith("withdraw", async () => {
      const held = this.unresolved(t);
      if (held) return held;
      const before = recordsOf(this.state.publications, t.id, t.version, t.sha).filter((r) => r.state === "live");
      const a = await this.write("withdraw", { composition: t.id, version: t.version }, { definitionSha256: t.sha, reasonCode });
      if (a.kind === "lost") {
        this.lost(t, "withdraw");
        return { tone: "warn", text: `Withdrawal of v${t.version} sent · outcome not known. Check now reads the authority’s state.` };
      }
      if (a.kind === "refused") {
        await this.refresh();
        return { tone: "bad", text: refusalSentence(a.code, this.ctx(t)), code: a.code };
      }
      await this.refresh();
      for (const g of new Set(before.map((r) => `${slugOf(this.state.publications, r.audienceId)}|${r.protocolVersion}`))) {
        const [slug, p] = g.split("|");
        if (slug) await this.observe(slug, "full", p as Protocol, false);
      }
      const ended = a.result.publicationsEnded as number | undefined;
      return { tone: "ok", text: `v${t.version}’s approval is withdrawn on the authority, in every A2UI version.${a.result.changed === false ? " It already was." : ended ? ` ${ended === 1 ? "1 publication ended with it; it doesn’t come back by itself." : `${ended} publications ended with it; they don’t come back by themselves.`}` : " It had no publications."}` };
    });
  }

  restore(t: Target, p: Protocol): Promise<Outcome> {
    return this.busyWith("restore", async () => {
      const held = this.unresolved(t);
      if (held) return held;
      if (!(await this.refresh())) return { tone: "bad", text: "Can’t reach the authority, so nothing was sent. Try again." };
      const open = openWithdrawals(this.state.authority, t.id, t.version);
      if (open.length === 0) return { tone: "ok", text: refusalSentence("not-withdrawn") };
      // A restoration needs checks begun after the withdrawal: always run them now.
      const r = await this.validate(t, p);
      if (!r.record || !r.record.ok) return r.record ? { tone: "bad", text: `Not restored: ${r.text}` } : r;
      const a = await this.write("restore", { composition: t.id, version: t.version }, { definitionSha256: t.sha, protocolVersion: p, validationId: r.record.validationId, withdrawalIds: open.map((w) => w.withdrawalId) });
      if (a.kind === "lost") {
        this.lost(t, "restore", { protocol: p });
        return { tone: "warn", text: `Restoration of v${t.version} for A2UI ${p} sent · outcome not known. Check now reads the authority’s state before anything is sent again.` };
      }
      await this.refresh();
      if (a.kind === "refused") return { tone: "bad", text: refusalSentence(a.code, this.ctx(t, p)), code: a.code };
      return { tone: "ok", text: `v${t.version}’s approval is restored for A2UI ${p} only. A2UI ${p === "1.0" ? "0.9.1" : "1.0"} stays voided until it is approved again. Nothing is published again by this.` };
    });
  }

  // ---- Publish and stop publishing ------------------------------------------------------------------------

  publish(t: Target, p: Protocol, slug: string): Promise<Outcome> {
    return this.busyWith("publish", async () => {
      const held = this.unresolved(t);
      if (held) return held;
      if (!(await this.refresh())) return { tone: "bad", text: "Can’t reach the authority, so nothing was sent. Try again." };
      const audience = this.state.publications?.audiences.find((a) => a.slug === slug);
      const standing = approvalOf(this.state.authority, t.id, t.version, t.sha, p);
      if (!audience) return { tone: "bad", text: `The authority has no agent group ${slug} now.` };
      if (standing?.state !== "approved" || !standing.approvalId || standing.generation === undefined) return { tone: "bad", text: `v${t.version} is not approved for A2UI ${p} on the authority now, so it can’t be published. Composer read it again.` };
      const a = await this.write("publish", {}, { composition: t.id, version: t.version, definitionSha256: t.sha, protocolVersion: p, approvalId: standing.approvalId, approvalGeneration: standing.generation, audienceId: audience.audienceId });
      if (a.kind === "lost") {
        this.lost(t, "publish", { protocol: p, audience: { id: audience.audienceId, slug } });
        return { tone: "warn", text: `Publication of v${t.version} to ${slug} for A2UI ${p} sent · outcome not known. Check now reads ${slug}’s publication records.` };
      }
      await this.refresh();
      if (a.kind === "refused") return { tone: "bad", text: refusalSentence(a.code, this.ctx(t, p)), code: a.code };
      await this.observe(slug, "full", p, false);
      return { tone: "ok", text: `Published v${t.version} to ${slug} for A2UI ${p}${a.result.changed === false ? " (it already was)" : ""}. What its agents get is below, as asked just now.` };
    });
  }

  stopPublishing(t: Target, record: PublicationRecord): Promise<Outcome> {
    return this.busyWith("stop-publishing", async () => {
      const held = this.unresolved(t);
      if (held) return held;
      const slug = slugOf(this.state.publications, record.audienceId) ?? "the group";
      const a = await this.write("stop-publishing", { publication: record.publicationId });
      if (a.kind === "lost") {
        this.lost(t, "stop-publishing", { protocol: record.protocolVersion, audience: { id: record.audienceId, slug }, publicationId: record.publicationId });
        return { tone: "warn", text: `Stop publishing v${t.version} to ${slug} for A2UI ${record.protocolVersion} sent · outcome not known. Check now reads that publication’s record.` };
      }
      await this.refresh();
      if (a.kind === "refused") return { tone: "bad", text: refusalSentence(a.code, this.ctx(t, record.protocolVersion)), code: a.code };
      await this.observe(slug, "full", record.protocolVersion, false);
      return { tone: "ok", text: `Stopped publishing v${t.version} to ${slug} for A2UI ${record.protocolVersion}. Its approval stands; publishing again makes a new record.` };
    });
  }

  // ---- What agents get (asked by the runner with a key it keeps) -------------------------------------------

  private asked(i: { group: string; key: KeyKind; protocol: Protocol }, result: Ask["result"], code?: string) {
    this.set({ asks: { ...this.state.asks, [identityKey(i)]: { ...i, at: now(), result, ...(code ? { code } : {}) } } });
  }

  async observe(slug: string, key: KeyKind, p: Protocol, own = true): Promise<Outcome> {
    const identity = { group: slug, key, protocol: p };
    const run = async (): Promise<Outcome> => {
      this.asked(identity, "asking");
      const a = await this.write("observe", {}, { protocolVersion: p, group: slug, key });
      // No answer: read again, so that if the runner is still not answering, every earlier answer is marked old (AC11).
      if (a.kind === "lost") await this.refresh();
      // N3: no answer arrived; whether the runner asked the authority is not known.
      if (a.kind === "lost") {
        this.asked(identity, "lost");
        return { tone: "bad", text: "No answer arrived from the runner. Earlier answers stay as they were, dated.", disconnected: true };
      }
      if (a.kind !== "ok") {
        this.asked(identity, "refused", a.code);
        return { tone: "bad", text: refusalSentence(a.code), code: a.code };
      }
      const o = a.result as Observation;
      // Held for the identity it answers (the runner names the group, key and A2UI version it asked with), replacing
      // only that identity's earlier answer.
      const observations = [{ ...o, liveKey: liveKey(this.state.publications) }, ...this.state.observations.filter((x) => !(x.group === o.group && x.key.kind === o.key.kind && x.protocolVersion === o.protocolVersion))];
      this.set({ observations });
      this.asked(identity, "answered");
      return { tone: "ok", text: `Asked with the test key ${o.key.label}, in A2UI ${p}.` };
    };
    return own ? this.busyWith("observe", run) : run();
  }

  /**
   * The Agents view's Ask now (D1.2): the publication records read again, then the group's agents asked, so that the
   * records and the answer shown beside them are from the same moment, though from separate requests. One ask at a
   * time: while anything is being asked or sent, nothing more is sent.
   */
  ask(slug: string, key: KeyKind, p: Protocol): Promise<Outcome> {
    if (this.state.busy !== null) return Promise.resolve({ tone: "warn", text: "Something is being asked or sent now. Ask again when it has finished." });
    return this.busyWith("observe", async () => {
      this.asked({ group: slug, key, protocol: p }, "asking");
      await this.refresh();
      return this.observe(slug, key, p, false);
    });
  }

  // ---- Reconciliation: "Check now" (PUBLICATION.md §3) ------------------------------------------------------

  /**
   * Read the authority for a write whose answer was lost, and say what its records show now about exactly what that
   * write named (B1). It says what is true now, never which request caused it, and never that sending again is safe
   * (B2). It reads nothing under another demonstration or person: there the outcome stays unknown.
   */
  checkNow(t: { id: string; version: number }): Promise<Outcome> {
    return this.busyWith("check", async () => {
      const pending = this.state.pending[vkey(t.id, t.version)];
      if (!pending || pending.kind !== "uncertain") {
        await this.refresh();
        return { tone: "ok", text: "Read again from the authority." };
      }
      const unknown: Outcome = { tone: "warn", text: `The demonstration was reset, or the test person changed, after ${pendingWhat(pending)} was sent. Its outcome stays unknown: Composer doesn’t read it from another demonstration or as another person.` };
      if (this.state.sessionChanged || !sameSession(pending.session, this.key)) return unknown;
      if (!(await this.refresh())) return { tone: "warn", text: "Still no answer from the authority. The outcome stays not known; nothing is sent again." };
      if (this.state.sessionChanged) return unknown;
      const settle = (text: string): Outcome => {
        this.pendingFor(t, null);
        return { tone: "ok", text };
      };
      const { id, version: v, sha } = pending.target;
      const p = pending.protocol;
      const a2ui = p ? ` for A2UI ${p}` : "";
      switch (pending.action) {
        case "send": {
          const stored = this.state.definitions?.find((d) => d.composition === id && d.version === v);
          if (stored && stored.definitionSha256 === sha) {
            // Stored: its checks are a second call, whose answer could not have arrived either.
            this.pendingFor(t, { kind: "partial", protocol: p ?? "0.9.1", at: now() });
            return { tone: "ok", text: `The authority now stores v${v} with exactly this content. Its checks${a2ui} haven’t run in this session.` };
          }
          return settle(stored ? `The authority now stores a different v${v}, not this content.` : `The authority doesn’t store a v${v} now.`);
        }
        case "approve":
          return settle(approvalOf(this.state.authority, id, v, sha, p!)?.state === "approved" ? `v${v} is now approved${a2ui} on the authority.` : `v${v} isn’t approved${a2ui} on the authority now.`);
        case "withdraw": {
          if (openWithdrawals(this.state.authority, id, v).length === 0) return settle(`v${v}’s approval isn’t withdrawn on the authority now.`);
          const live = recordsOf(this.state.publications, id, v, sha).filter((r) => r.state === "live").length;
          return settle(`v${v}’s approval is now withdrawn on the authority. ${live === 0 ? `No live publication of v${v} is recorded now.` : `${live} live publication${live === 1 ? " of v" + v + " is" : "s of v" + v + " are"} recorded now.`}`);
        }
        case "restore":
          if (approvalOf(this.state.authority, id, v, sha, p!)?.state === "approved") return settle(`v${v} is now approved${a2ui} on the authority.`);
          return settle(openWithdrawals(this.state.authority, id, v).length > 0 ? `v${v}’s approval is still withdrawn on the authority.` : `v${v} isn’t approved${a2ui} on the authority now.`);
        case "publish": {
          const to = pending.audience!;
          const live = recordsOf(this.state.publications, id, v, sha).filter((r) => r.state === "live" && r.protocolVersion === p && r.audienceId === to.id);
          return settle(live.length > 0 ? `The records now show v${v} published to ${to.slug}${a2ui}.` : `No live publication of v${v} to ${to.slug}${a2ui} is currently recorded.`);
        }
        case "stop-publishing": {
          const to = pending.audience!;
          const what = `the targeted publication of v${v} to ${to.slug}${a2ui}`;
          const record = this.state.publications?.publications.find((r) => r.publicationId === pending.publicationId);
          const said = !record ? `The publication records don’t show ${what} now.` : record.state === "live" ? `${capitalized(what)} is still live.` : `${capitalized(what)} is now ended (${recordText(record)}).`;
          // Another publication to the same group is another record: said apart, never read as this one.
          const other = recordsOf(this.state.publications, id, v, sha).some((r) => r.state === "live" && r.protocolVersion === p && r.audienceId === to.id && r.publicationId !== pending.publicationId);
          return settle(other ? `${said} A different publication of v${v} to ${to.slug}${a2ui} is live now.` : said);
        }
        case "validate":
          return settle("The authority’s checks can’t be read back. Run them again.");
      }
    });
  }

  /** The session key this page writes under, for tests of the page's own requests. */
  sessionKey(): SessionKey | null {
    return this.key ? { ...this.key } : null;
  }
}
